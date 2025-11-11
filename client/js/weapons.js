// === WEAPONS SYSTEM ===

class Weapon {
  constructor(weaponId) {
    this.id = weaponId;
    this.config = GAME_CONSTANTS.WEAPONS[weaponId];
    this.currentAmmo = this.config.magazineSize;
    this.totalAmmo = this.config.maxAmmo;
    this.isReloading = false;
    this.lastFireTime = 0;
    this.isADS = false; // Aim Down Sights
    
    // Create weapon mesh (will try to load custom model first)
    this.mesh = null;
    this.loadWeaponModel();
  }

  // Load weapon model (async)
  async loadWeaponModel() {
    console.log(`🔫 Loading model for ${this.id}`);
    
    // Try to load custom model if model loader is available
    if (window.modelLoader && modelLoader.loader) {
      try {
        const customModel = await modelLoader.loadWeaponModel(this.id);
        if (customModel) {
          this.mesh = customModel;
          console.log(`✅ Custom model loaded for ${this.id}`);
          return;
        }
      } catch (error) {
        console.warn(`⚠️ Could not load custom model for ${this.id}, using fallback`);
      }
    }
    
    // Fallback to procedural geometry
    if (window.modelLoader) {
      this.mesh = modelLoader.createFallbackWeapon(this.id);
    } else {
      this.mesh = this.createWeaponMesh(); // Old method
    }
    
    console.log(`✅ Fallback model created for ${this.id}`);
  }

  // Create simple weapon mesh - IMPROVED & VISIBLE
  createWeaponMesh() {
    const group = new THREE.Group();
    
    // Make weapon more visible with better colors and size
    // Weapon body (main gun shape)
    const bodyGeometry = new THREE.BoxGeometry(0.15, 0.15, 0.6);
    const bodyMaterial = new THREE.MeshStandardMaterial({
      color: 0x2a2a2a,
      metalness: 0.9,
      roughness: 0.2,
      emissive: 0x1a1a1a,
      emissiveIntensity: 0.2
    });
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.position.z = -0.3;
    group.add(body);
    
    // Barrel (cylinder)
    const barrelGeometry = new THREE.CylinderGeometry(0.025, 0.025, 0.4, 8);
    const barrelMaterial = new THREE.MeshStandardMaterial({
      color: 0x0a0a0a,
      metalness: 1.0,
      roughness: 0.1
    });
    const barrel = new THREE.Mesh(barrelGeometry, barrelMaterial);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0, -0.5);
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
    
    // Sight (small box on top)
    const sightGeometry = new THREE.BoxGeometry(0.03, 0.03, 0.05);
    const sightMaterial = new THREE.MeshStandardMaterial({
      color: 0xff0000,
      emissive: 0xff0000,
      emissiveIntensity: 0.5
    });
    const sight = new THREE.Mesh(sightGeometry, sightMaterial);
    sight.position.set(0, 0.1, -0.3);
    group.add(sight);
    
    // Position weapon in front of camera (visible to player)
    // Right-handed position
    group.position.set(0.25, -0.2, -0.4);
    group.rotation.y = -0.1; // Slight angle for better view
    
    return group;
  }

  // Check if weapon can fire
  canFire() {
    const now = Date.now();
    const fireDelay = 1000 / this.config.fireRate;
    
    return !this.isReloading && 
           this.currentAmmo > 0 && 
           (now - this.lastFireTime) >= fireDelay;
  }

  // Fire weapon
  fire(camera, scene) {
    if (!this.canFire()) return null;
    
    this.lastFireTime = Date.now();
    this.currentAmmo--;
    
    // Calculate accuracy based on ADS and weapon config
    const accuracy = this.isADS ? this.config.adsAccuracy : this.config.hipfireAccuracy;
    const spread = this.config.spread * (1 - accuracy);
    
    // Create raycaster with spread
    const direction = new THREE.Vector3(0, 0, -1);
    direction.applyQuaternion(camera.quaternion);
    
    // Apply spread
    direction.x += (Math.random() - 0.5) * spread;
    direction.y += (Math.random() - 0.5) * spread;
    direction.normalize();
    
    const raycaster = new THREE.Raycaster();
    raycaster.set(camera.position, direction);
    raycaster.far = this.config.range;
    
    // Check for hits
    const intersects = raycaster.intersectObjects(scene.children, true);
    
    // Visual effects
    this.createMuzzleFlash(camera);
    this.createBulletTracer(camera.position, direction, scene);
    
    // Weapon recoil animation
    this.applyRecoil();
    
    // Return hit data if any
    if (intersects.length > 0) {
      const hit = intersects[0];
      
      // Create impact effect
      this.createImpactEffect(hit.point, scene);
      
      return {
        hit: true,
        point: hit.point,
        distance: hit.distance,
        object: hit.object,
        damage: this.calculateDamage(hit.distance)
      };
    }
    
    return { hit: false };
  }

  // Calculate damage based on distance
  calculateDamage(distance) {
    let damage = this.config.damage;
    
    // Damage falloff for non-sniper weapons
    if (this.config.type !== 'sniper') {
      const falloffStart = this.config.range * 0.5;
      if (distance > falloffStart) {
        const falloff = (distance - falloffStart) / (this.config.range - falloffStart);
        damage *= Math.max(0.5, 1 - falloff * 0.5);
      }
    }
    
    // Shotgun pellet damage
    if (this.config.type === 'shotgun') {
      damage *= this.config.pellets;
    }
    
    return Math.round(damage);
  }

  // Create muzzle flash effect
  createMuzzleFlash(camera) {
    const flashGeometry = new THREE.SphereGeometry(0.1, 8, 8);
    const flashMaterial = new THREE.MeshBasicMaterial({
      color: 0xffff00,
      transparent: true,
      opacity: 1
    });
    const flash = new THREE.Mesh(flashGeometry, flashMaterial);
    
    // Position at weapon barrel
    const barrelPosition = new THREE.Vector3(0.3, -0.2, -0.8);
    barrelPosition.applyQuaternion(camera.quaternion);
    barrelPosition.add(camera.position);
    
    flash.position.copy(barrelPosition);
    camera.parent.add(flash);
    
    // Fade out and remove
    const fadeOut = setInterval(() => {
      flash.material.opacity -= 0.2;
      if (flash.material.opacity <= 0) {
        clearInterval(fadeOut);
        camera.parent.remove(flash);
        flash.geometry.dispose();
        flash.material.dispose();
      }
    }, 20);
  }

  // Create bullet tracer
  createBulletTracer(origin, direction, scene) {
    const tracerGeometry = new THREE.BufferGeometry();
    const tracerMaterial = new THREE.LineBasicMaterial({
      color: 0xffff00,
      transparent: true,
      opacity: 0.8
    });
    
    const points = [
      origin.clone(),
      origin.clone().add(direction.clone().multiplyScalar(this.config.range))
    ];
    
    tracerGeometry.setFromPoints(points);
    const tracer = new THREE.Line(tracerGeometry, tracerMaterial);
    scene.add(tracer);
    
    // Remove after short time
    setTimeout(() => {
      scene.remove(tracer);
      tracerGeometry.dispose();
      tracerMaterial.dispose();
    }, 50);
  }

  // Create impact effect
  createImpactEffect(point, scene) {
    // Create spark particles
    const particleCount = 5;
    const particles = new THREE.Group();
    
    for (let i = 0; i < particleCount; i++) {
      const particleGeometry = new THREE.SphereGeometry(0.02, 4, 4);
      const particleMaterial = new THREE.MeshBasicMaterial({
        color: 0xff8800
      });
      const particle = new THREE.Mesh(particleGeometry, particleMaterial);
      
      particle.position.copy(point);
      particle.velocity = new THREE.Vector3(
        (Math.random() - 0.5) * 2,
        Math.random() * 2,
        (Math.random() - 0.5) * 2
      );
      
      particles.add(particle);
    }
    
    scene.add(particles);
    
    // Animate particles
    let life = 20;
    const animateParticles = setInterval(() => {
      life--;
      particles.children.forEach(particle => {
        particle.position.add(particle.velocity.clone().multiplyScalar(0.05));
        particle.velocity.y -= 0.1; // Gravity
      });
      
      if (life <= 0) {
        clearInterval(animateParticles);
        scene.remove(particles);
        particles.children.forEach(particle => {
          particle.geometry.dispose();
          particle.material.dispose();
        });
      }
    }, 20);
  }

  // Apply weapon recoil
  applyRecoil() {
    if (!this.mesh) return;
    
    const recoilAmount = this.config.spread * 0.5;
    
    // Kick back animation
    this.mesh.position.z += recoilAmount;
    
    // Return to normal position
    setTimeout(() => {
      this.mesh.position.z -= recoilAmount;
    }, 50);
  }

  // Reload weapon
  reload() {
    if (this.isReloading || this.currentAmmo === this.config.magazineSize) {
      return false;
    }
    
    this.isReloading = true;
    
    setTimeout(() => {
      const ammoNeeded = this.config.magazineSize - this.currentAmmo;
      const ammoToReload = Math.min(ammoNeeded, this.totalAmmo);
      
      this.currentAmmo += ammoToReload;
      this.totalAmmo -= ammoToReload;
      this.isReloading = false;
    }, this.config.reloadTime * 1000);
    
    return true;
  }

  // Toggle ADS
  toggleADS(camera) {
    this.isADS = !this.isADS;
    
    if (this.isADS) {
      // Move weapon closer and center when aiming
      this.mesh.position.set(0, -0.1, -0.3);
      camera.fov = 60; // Zoom in
    } else {
      // Return to hip fire position
      this.mesh.position.set(0.3, -0.2, -0.5);
      camera.fov = 75; // Normal FOV
    }
    
    camera.updateProjectionMatrix();
  }

  // Update weapon (called every frame)
  update(deltaTime) {
    // Weapon sway or idle animation can be added here
    if (!this.isReloading && this.mesh) {
      // Simple breathing animation
      this.mesh.position.y = -0.2 + Math.sin(Date.now() * 0.002) * 0.01;
    }
  }

  // Get ammo info
  getAmmoInfo() {
    return {
      current: this.currentAmmo,
      total: this.totalAmmo,
      magazine: this.config.magazineSize
    };
  }

  // Dispose weapon
  dispose() {
    if (this.mesh) {
      this.mesh.traverse((child) => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) child.material.dispose();
      });
    }
  }
}

// Weapon Manager - Manages player's weapon inventory
class WeaponManager {
  constructor(camera, scene) {
    this.camera = camera;
    this.scene = scene;
    this.weapons = new Map();
    this.currentWeapon = null;
    
    // Initialize default weapons
    this.initializeWeapons();
  }

  // Initialize all weapons
  initializeWeapons() {
    const weaponIds = Object.keys(GAME_CONSTANTS.WEAPONS);
    
    weaponIds.forEach(weaponId => {
      const weapon = new Weapon(weaponId);
      this.weapons.set(weaponId, weapon);
    });
    
    // Set default weapon
    this.switchWeapon('v-rifle');
  }

  // Switch to weapon - FIXED
  switchWeapon(weaponId) {
    if (!this.weapons.has(weaponId)) {
      console.error('Weapon not found:', weaponId);
      return false;
    }
    
    console.log('🔫 Switching to weapon:', weaponId);
    
    // Remove current weapon from camera
    if (this.currentWeapon && this.currentWeapon.mesh) {
      this.camera.remove(this.currentWeapon.mesh);
      console.log('Removed old weapon from camera');
    }
    
    // Set new weapon
    this.currentWeapon = this.weapons.get(weaponId);
    
    // Add to camera
    if (this.currentWeapon.mesh) {
      this.camera.add(this.currentWeapon.mesh);
      console.log('✅ Added weapon mesh to camera:', weaponId);
      console.log('Weapon position:', this.currentWeapon.mesh.position);
      console.log('Camera children:', this.camera.children.length);
    } else {
      console.error('❌ Weapon mesh is null!');
    }
    
    return true;
  }

  // Fire current weapon
  fire() {
    if (!this.currentWeapon) return null;
    return this.currentWeapon.fire(this.camera, this.scene);
  }

  // Reload current weapon
  reload() {
    if (!this.currentWeapon) return false;
    return this.currentWeapon.reload();
  }

  // Toggle ADS
  toggleADS() {
    if (!this.currentWeapon) return;
    this.currentWeapon.toggleADS(this.camera);
  }

  // Update weapons
  update(deltaTime) {
    if (this.currentWeapon) {
      this.currentWeapon.update(deltaTime);
    }
  }

  // Get current weapon info
  getCurrentWeaponInfo() {
    if (!this.currentWeapon) return null;
    
    return {
      id: this.currentWeapon.id,
      name: this.currentWeapon.config.name,
      ammo: this.currentWeapon.getAmmoInfo(),
      isReloading: this.currentWeapon.isReloading
    };
  }

  // Dispose all weapons
  dispose() {
    this.weapons.forEach(weapon => {
      weapon.dispose();
    });
    this.weapons.clear();
    this.currentWeapon = null;
  }
}