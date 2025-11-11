// === 3D MODEL LOADER ===
// Supports GLTF/GLB format (recommended for game models)

class ModelLoader {
  constructor() {
    this.loader = null;
    this.loadedModels = new Map();
    this.loading = new Map();
    
    console.log('📦 Model Loader initialized');
  }

  // Initialize GLTFLoader from CDN
  init() {
    return new Promise((resolve, reject) => {
      // Load GLTFLoader from CDN
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js';
      
      script.onload = () => {
        if (typeof THREE.GLTFLoader !== 'undefined') {
          this.loader = new THREE.GLTFLoader();
          console.log('✅ GLTFLoader ready');
          resolve();
        } else {
          reject(new Error('GLTFLoader not available'));
        }
      };
      
      script.onerror = () => {
        console.warn('⚠️ Could not load GLTFLoader, using simple geometries');
        resolve(); // Don't fail, just use fallback
      };
      
      document.head.appendChild(script);
    });
  }

  // Load a 3D model (GLTF/GLB format)
  async loadModel(modelPath, modelName) {
    // Check if already loaded
    if (this.loadedModels.has(modelName)) {
      console.log(`📦 Using cached model: ${modelName}`);
      return this.loadedModels.get(modelName).clone();
    }

    // Check if currently loading
    if (this.loading.has(modelName)) {
      console.log(`⏳ Waiting for model to load: ${modelName}`);
      return this.loading.get(modelName);
    }

    // If no loader, return null (will use fallback geometry)
    if (!this.loader) {
      console.warn(`⚠️ GLTFLoader not available, cannot load ${modelName}`);
      return null;
    }

    // Load the model
    const loadPromise = new Promise((resolve, reject) => {
      console.log(`📥 Loading model: ${modelPath}`);
      
      this.loader.load(
        modelPath,
        (gltf) => {
          console.log(`✅ Model loaded: ${modelName}`);
          const model = gltf.scene;
          
          // Optimize model
          this.optimizeModel(model);
          
          // Cache it
          this.loadedModels.set(modelName, model);
          this.loading.delete(modelName);
          
          resolve(model.clone());
        },
        (progress) => {
          const percent = (progress.loaded / progress.total) * 100;
          console.log(`Loading ${modelName}: ${percent.toFixed(0)}%`);
        },
        (error) => {
          console.error(`❌ Failed to load ${modelName}:`, error);
          this.loading.delete(modelName);
          reject(error);
        }
      );
    });

    this.loading.set(modelName, loadPromise);
    return loadPromise;
  }

  // Optimize loaded model
  optimizeModel(model) {
    model.traverse((child) => {
      if (child.isMesh) {
        // Enable shadows
        child.castShadow = true;
        child.receiveShadow = true;
        
        // Optimize materials
        if (child.material) {
          child.material.needsUpdate = true;
        }
      }
    });
  }

  // Load weapon model
  async loadWeaponModel(weaponId) {
    const weaponPaths = {
      'boomer-12': 'assets/models/weapons/shotgun.glb',
      'v-rifle': 'assets/models/weapons/rifle.glb',
      'blitz-9': 'assets/models/weapons/smg.glb',
      'spectra-one': 'assets/models/weapons/sniper.glb',
      'iron-six': 'assets/models/weapons/revolver.glb'
    };

    const path = weaponPaths[weaponId];
    if (!path) {
      console.warn(`No model path for weapon: ${weaponId}`);
      return null;
    }

    try {
      const model = await this.loadModel(path, `weapon_${weaponId}`);
      
      if (model) {
        // Scale and position weapon model
        model.scale.set(0.1, 0.1, 0.1); // Adjust based on your model
        model.position.set(0.25, -0.2, -0.4);
        model.rotation.y = -0.1;
      }
      
      return model;
    } catch (error) {
      console.error(`Failed to load weapon model ${weaponId}:`, error);
      return null;
    }
  }

  // Load player character model
  async loadPlayerModel(characterId = 'default') {
    const path = `assets/models/characters/${characterId}.glb`;
    
    try {
      const model = await this.loadModel(path, `character_${characterId}`);
      
      if (model) {
        // Scale player model
        model.scale.set(1, 1, 1);
      }
      
      return model;
    } catch (error) {
      console.error(`Failed to load character model ${characterId}:`, error);
      return null;
    }
  }

  // Create fallback weapon (simple geometry)
  createFallbackWeapon(weaponId) {
    const group = new THREE.Group();
    
    // Different shapes for different weapons
    const configs = {
      'boomer-12': { // Shotgun - wider, shorter
        bodySize: [0.2, 0.15, 0.5],
        barrelRadius: 0.04,
        barrelLength: 0.3,
        color: 0x8b4513
      },
      'v-rifle': { // Assault Rifle - balanced
        bodySize: [0.15, 0.15, 0.6],
        barrelRadius: 0.025,
        barrelLength: 0.4,
        color: 0x2a2a2a
      },
      'blitz-9': { // SMG - compact
        bodySize: [0.12, 0.12, 0.4],
        barrelRadius: 0.02,
        barrelLength: 0.25,
        color: 0x4a4a4a
      },
      'spectra-one': { // Sniper - long, thin
        bodySize: [0.12, 0.12, 0.7],
        barrelRadius: 0.02,
        barrelLength: 0.5,
        color: 0x1a1a1a
      },
      'iron-six': { // Revolver - compact, cylinder
        bodySize: [0.1, 0.15, 0.3],
        barrelRadius: 0.03,
        barrelLength: 0.2,
        color: 0x6a6a6a
      }
    };

    const config = configs[weaponId] || configs['v-rifle'];

    // Body
    const bodyGeometry = new THREE.BoxGeometry(...config.bodySize);
    const bodyMaterial = new THREE.MeshStandardMaterial({
      color: config.color,
      metalness: 0.9,
      roughness: 0.2
    });
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.position.z = -0.3;
    group.add(body);

    // Barrel
    const barrelGeometry = new THREE.CylinderGeometry(
      config.barrelRadius, 
      config.barrelRadius, 
      config.barrelLength, 
      8
    );
    const barrelMaterial = new THREE.MeshStandardMaterial({
      color: 0x0a0a0a,
      metalness: 1.0,
      roughness: 0.1
    });
    const barrel = new THREE.Mesh(barrelGeometry, barrelMaterial);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.z = -0.5;
    group.add(barrel);

    // Grip
    const gripGeometry = new THREE.BoxGeometry(0.08, 0.15, 0.08);
    const gripMaterial = new THREE.MeshStandardMaterial({
      color: 0x4a4a4a,
      roughness: 0.8
    });
    const grip = new THREE.Mesh(gripGeometry, gripMaterial);
    grip.position.set(0, -0.15, -0.1);
    group.add(grip);

    // Position
    group.position.set(0.25, -0.2, -0.4);
    group.rotation.y = -0.1;

    return group;
  }

  // Clear cache
  clearCache() {
    this.loadedModels.clear();
    this.loading.clear();
    console.log('🗑️ Model cache cleared');
  }
}

// Create global model loader
window.modelLoader = new ModelLoader();
var modelLoader = window.modelLoader;

console.log('📦 modelLoader.js loaded');