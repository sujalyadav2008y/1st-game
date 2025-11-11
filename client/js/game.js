// === CORE GAME ENGINE (Three.js) ===

class Game {
  constructor(roomData) {
    this.roomData = roomData;
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.clock = null;
    
    // Managers
    this.weaponManager = null;
    this.playerManager = null;
    this.powerUpManager = null;
    
    // Game state
    this.players = new Map();
    this.localPlayer = null;
    this.currentWeapon = 'v-rifle';
    this.paused = false;
    this.matchStarted = false;
    
    // Input state
    this.keys = {};
    this.mouse = { x: 0, y: 0, locked: false };
    
    // Performance
    this.lastUpdate = Date.now();
    this.updateRate = 1000 / 60; // 60 FPS
    
    // Footstep timing
    this.lastFootstep = 0;
    this.footstepInterval = 400; // ms between footsteps
  }

  // Initialize game
  async init() {
    console.log('🎮 Initializing game engine...');
    
    this.setupRenderer();
    this.setupScene();
    this.setupCamera();
    this.setupLights();
    await this.setupMap();
    this.setupLocalPlayer();
    this.setupWeaponManager();
    this.setupPlayerManager();
    this.setupPowerUpManager();
    this.setupControls();
    this.setupUI();
    
    // Start game loop
    this.animate();
    
    console.log('✅ Game engine initialized');
  }

  // Setup Three.js renderer
  setupRenderer() {
    const canvas = document.getElementById('gameCanvas');
    
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: window.devicePixelRatio < 2, // Disable on high-DPI for performance
      powerPreference: 'high-performance'
    });
    
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5)); // Cap for performance
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    
    // Handle window resize
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  // Setup scene
  setupScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87ceeb); // Sky blue
    this.scene.fog = new THREE.Fog(0x87ceeb, 50, 200);
    
    this.clock = new THREE.Clock();
  }

  // Setup camera (first-person)
  setupCamera() {
    this.camera = new THREE.PerspectiveCamera(
      75, // FOV
      window.innerWidth / window.innerHeight,
      0.1, // Near plane
      1000 // Far plane
    );
    
    this.camera.position.set(0, GAME_CONSTANTS.PLAYER.HEIGHT, 0);
  }

  // Setup lights
  setupLights() {
    // Ambient light
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    this.scene.add(ambientLight);
    
    // Directional light (sun)
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(50, 100, 50);
    directionalLight.castShadow = true;
    directionalLight.shadow.camera.left = -100;
    directionalLight.shadow.camera.right = 100;
    directionalLight.shadow.camera.top = 100;
    directionalLight.shadow.camera.bottom = -100;
    directionalLight.shadow.mapSize.width = 2048;
    directionalLight.shadow.mapSize.height = 2048;
    this.scene.add(directionalLight);
  }

  // Setup map based on selected map
  async setupMap() {
    const mapConfig = GAME_CONSTANTS.MAPS[this.roomData.map] || GAME_CONSTANTS.MAPS['neon_arena'];
    console.log('Loading map:', mapConfig.name);
    
    // Ground
    const groundGeometry = new THREE.PlaneGeometry(mapConfig.size, mapConfig.size);
    const groundMaterial = new THREE.MeshStandardMaterial({
      color: mapConfig.theme === 'futuristic' ? 0x1a1a2e : 
             mapConfig.theme === 'industrial' ? 0x4a4a4a :
             0xc2946a, // desert color
      roughness: 0.8,
      metalness: 0.2
    });
    
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);
    
    // Add obstacles/cover
    this.generateMapObstacles(mapConfig);
    
    // Skybox gradient
    this.scene.background = new THREE.Color(
      mapConfig.theme === 'futuristic' ? 0x1a1a3e :
      mapConfig.theme === 'industrial' ? 0x87a8a8 :
      0xffa64d // desert sky
    );
  }

  // Generate map obstacles
  generateMapObstacles(mapConfig) {
    const obstacleCount = 20;
    const colors = {
      futuristic: [0x00d9ff, 0xff4655, 0xffaa00],
      industrial: [0x5a5a5a, 0x7a7a7a, 0x4a4a4a],
      desert: [0xc2946a, 0xa87a5a, 0x8a6a4a]
    };
    
    const themeColors = colors[mapConfig.theme] || colors.futuristic;
    
    for (let i = 0; i < obstacleCount; i++) {
      const width = 2 + Math.random() * 3;
      const height = 2 + Math.random() * 4;
      const depth = 2 + Math.random() * 3;
      
      const geometry = new THREE.BoxGeometry(width, height, depth);
      const material = new THREE.MeshStandardMaterial({
        color: themeColors[Math.floor(Math.random() * themeColors.length)],
        roughness: 0.7,
        metalness: 0.3
      });
      
      const obstacle = new THREE.Mesh(geometry, material);
      
      // Random position within map bounds
      obstacle.position.set(
        (Math.random() - 0.5) * (mapConfig.size * 0.8),
        height / 2,
        (Math.random() - 0.5) * (mapConfig.size * 0.8)
      );
      
      obstacle.castShadow = true;
      obstacle.receiveShadow = true;
      
      // Add to scene and collision array
      this.scene.add(obstacle);
    }
  }

  // Setup local player
  setupLocalPlayer() {
    // Get spawn point from map
    const mapConfig = GAME_CONSTANTS.MAPS[this.roomData.map] || GAME_CONSTANTS.MAPS['neon_arena'];
    const spawnPoint = mapConfig.spawnPoints[0]; // Use first spawn point
    
    this.localPlayer = {
      position: new THREE.Vector3(spawnPoint.x, spawnPoint.y, spawnPoint.z),
      rotation: new THREE.Euler(0, 0, 0, 'YPE'),
      velocity: new THREE.Vector3(0, 0, 0),
      health: GAME_CONSTANTS.PLAYER.MAX_HEALTH,
      armor: 0, // Add armor stat
      isAlive: true,
      isGrounded: true,
      isCrouching: false,
      isSprinting: false,
      weapon: this.currentWeapon,
      ammo: GAME_CONSTANTS.WEAPONS[this.currentWeapon].magazineSize,
      totalAmmo: GAME_CONSTANTS.WEAPONS[this.currentWeapon].maxAmmo,
      isReloading: false,
      kills: 0,
      deaths: 0
    };
    
    // Set camera to player position
    this.camera.position.copy(this.localPlayer.position);
  }

  // Setup weapon manager
  setupWeaponManager() {
    if (typeof WeaponManager !== 'undefined') {
      this.weaponManager = new WeaponManager(this.camera, this.scene);
      console.log('✅ Weapon manager initialized');
    } else {
      console.warn('⚠️ WeaponManager not available');
    }
  }

  // Setup player manager
  setupPlayerManager() {
    if (typeof PlayerManager !== 'undefined') {
      this.playerManager = new PlayerManager(this.scene);
      console.log('✅ Player manager initialized');
    } else {
      console.warn('⚠️ PlayerManager not available');
    }
  }

  // Setup power-up manager
  setupPowerUpManager() {
    if (typeof PowerUpManager !== 'undefined') {
      this.powerUpManager = new PowerUpManager(this.scene);
      const mapConfig = GAME_CONSTANTS.MAPS[this.roomData.map] || GAME_CONSTANTS.MAPS['neon_arena'];
      this.powerUpManager.spawnPowerUps(mapConfig.size);
      console.log('✅ Power-up manager initialized');
    } else {
      console.warn('⚠️ PowerUpManager not available');
    }
  }

  // Setup controls
  setupControls() {
    // Keyboard input
    document.addEventListener('keydown', (e) => {
      this.keys[e.key.toLowerCase()] = true;
      
      // Reload
      if (e.key.toLowerCase() === 'r' && !this.localPlayer.isReloading) {
        this.reload();
      }
      
      // Weapon switching (1-5 keys)
      const weaponKeys = {
        '1': 'boomer-12',
        '2': 'v-rifle',
        '3': 'blitz-9',
        '4': 'spectra-one',
        '5': 'iron-six'
      };
      
      if (weaponKeys[e.key]) {
        this.switchWeapon(weaponKeys[e.key]);
      }
    });
    
    document.addEventListener('keyup', (e) => {
      this.keys[e.key.toLowerCase()] = false;
    });
    
    // Mouse input - FIXED
    document.addEventListener('mousemove', (e) => {
      if (!document.pointerLockElement) return;
      
      const sensitivity = window.settingsManager ? settingsManager.getSensitivityMultiplier() : 1;
      const invertY = window.settingsManager ? settingsManager.isYInverted() : false;
      
      // Better sensitivity calculation
      const baseSensitivity = 0.001;
      const adjustedSensitivity = baseSensitivity * sensitivity;
      
      // Horizontal rotation (yaw)
      this.localPlayer.rotation.y -= e.movementX * adjustedSensitivity;
      
      // Vertical rotation (pitch)
      const yMovement = invertY ? e.movementY : -e.movementY;
      this.localPlayer.rotation.x += yMovement * adjustedSensitivity;
      
      // Clamp vertical rotation to prevent flipping
      this.localPlayer.rotation.x = Math.max(-Math.PI / 2.2, Math.min(Math.PI / 2.2, this.localPlayer.rotation.x));
    });
    
    // Mouse click (shoot)
    document.addEventListener('mousedown', (e) => {
      if (!document.pointerLockElement || !GameState.inGame || this.paused) return;
      
      if (e.button === 0) { // Left click - shoot
        this.shoot();
      } else if (e.button === 2) { // Right click - ADS
        if (this.weaponManager) {
          this.weaponManager.toggleADS();
        }
      }
    });
    
    // Prevent context menu on right click
    document.addEventListener('contextmenu', (e) => {
      if (document.pointerLockElement) {
        e.preventDefault();
      }
    });
  }

  // Setup UI updates
  setupUI() {
    this.updateHealthUI();
    this.updateAmmoUI();
    this.updateWeaponUI();
    
    // Initialize audio manager
    if (window.audioManager) {
      audioManager.init();
      audioManager.startBackgroundMusic();
    }
    
    // Show tutorial overlay if not dismissed
    const dontShowTutorial = localStorage.getItem('dontShowTutorial');
    if (!dontShowTutorial) {
      this.showTutorial();
    } else {
      // Auto-lock pointer after a moment
      setTimeout(() => {
        document.getElementById('gameCanvas').requestPointerLock();
      }, 500);
    }
  }

  // Show tutorial overlay
  showTutorial() {
    const tutorial = document.getElementById('tutorialOverlay');
    if (!tutorial) return;
    
    tutorial.classList.remove('hidden');
    
    document.getElementById('closeTutorialBtn').addEventListener('click', () => {
      const dontShow = document.getElementById('dontShowAgain').checked;
      if (dontShow) {
        localStorage.setItem('dontShowTutorial', 'true');
      }
      tutorial.classList.add('hidden');
      
      // Request pointer lock
      setTimeout(() => {
        document.getElementById('gameCanvas').requestPointerLock();
      }, 100);
    });
  }

  // Update player movement - IMPROVED PHYSICS
  updateMovement(deltaTime) {
    if (!this.localPlayer.isAlive || this.paused) return;
    
    // Get speed multiplier from power-ups
    const speedBonus = this.powerUpManager ? this.powerUpManager.getBonusMultiplier('speed') : 1;
    
    const moveSpeed = GAME_CONSTANTS.PLAYER.MOVE_SPEED * deltaTime * speedBonus;
    const sprintMultiplier = this.keys['shift'] ? GAME_CONSTANTS.PLAYER.SPRINT_MULTIPLIER : 1;
    const crouchMultiplier = this.keys['control'] || this.keys['c'] ? GAME_CONSTANTS.PLAYER.CROUCH_SPEED_MULTIPLIER : 1;
    
    const speed = moveSpeed * sprintMultiplier * crouchMultiplier;
    
    // Calculate movement direction based on camera orientation
    const forward = new THREE.Vector3();
    const right = new THREE.Vector3();
    
    // Get forward direction (ignore Y component for ground movement)
    this.camera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();
    
    // Get right direction
    right.crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
    
    // Apply movement based on keys
    const movement = new THREE.Vector3();
    
    if (this.keys['w']) movement.add(forward.clone().multiplyScalar(speed));
    if (this.keys['s']) movement.add(forward.clone().multiplyScalar(-speed));
    if (this.keys['a']) movement.add(right.clone().multiplyScalar(-speed));
    if (this.keys['d']) movement.add(right.clone().multiplyScalar(speed));
    
    // Jump
    if (this.keys[' '] && this.localPlayer.isGrounded) {
      this.localPlayer.velocity.y = GAME_CONSTANTS.PLAYER.JUMP_FORCE;
      this.localPlayer.isGrounded = false;
      console.log('🦘 Jumped!');
    }
    
    // Apply gravity (more realistic)
    const gravity = 25; // Stronger gravity
    if (!this.localPlayer.isGrounded) {
      this.localPlayer.velocity.y -= gravity * deltaTime;
    }
    
    // Apply horizontal movement
    this.localPlayer.position.add(movement);
    
    // Apply vertical velocity
    this.localPlayer.position.y += this.localPlayer.velocity.y * deltaTime;
    
    // Play footstep sounds when moving on ground
    if (movement.length() > 0 && this.localPlayer.isGrounded) {
      const now = Date.now();
      const footstepSpeed = this.keys['shift'] ? this.footstepInterval * 0.7 : this.footstepInterval;
      
      if (now - this.lastFootstep > footstepSpeed) {
        if (window.audioManager) {
          audioManager.createFootstep();
        }
        this.lastFootstep = now;
      }
    }
    
    // Ground collision (improved)
    const groundLevel = GAME_CONSTANTS.PLAYER.HEIGHT;
    if (this.localPlayer.position.y <= groundLevel) {
      this.localPlayer.position.y = groundLevel;
      this.localPlayer.velocity.y = 0;
      
      if (!this.localPlayer.isGrounded) {
        console.log('Landed on ground');
      }
      this.localPlayer.isGrounded = true;
    } else {
      this.localPlayer.isGrounded = false;
    }
    
    // Prevent falling through world
    if (this.localPlayer.position.y < -10) {
      console.warn('Player fell through world, respawning...');
      this.respawnPlayer();
    }
    
    // Update camera - FIXED
    this.camera.position.copy(this.localPlayer.position);
    
    // Apply rotation to camera using quaternion for stability
    this.camera.rotation.order = 'YXZ'; // Yaw-Pitch-Roll order
    this.camera.rotation.y = this.localPlayer.rotation.y;
    this.camera.rotation.x = this.localPlayer.rotation.x;
    this.camera.rotation.z = 0; // No roll
    
    // Check power-up collisions
    if (this.powerUpManager) {
      const effects = this.powerUpManager.checkCollisions(this.localPlayer.position);
      if (effects.length > 0) {
        this.powerUpManager.applyEffects(effects, this.localPlayer);
        this.updateHealthUI();
        this.updateAmmoUI();
      }
    }
    
    // Send position to server (throttled)
    if (Date.now() - this.lastUpdate > this.updateRate) {
      networkManager.sendMovement(
        this.localPlayer.position,
        this.localPlayer.rotation,
        this.localPlayer.velocity,
        {
          walking: movement.length() > 0,
          sprinting: this.keys['shift'],
          crouching: this.keys['control'] || this.keys['c'],
          jumping: !this.localPlayer.isGrounded
        }
      );
      this.lastUpdate = Date.now();
    }
  }

  // Respawn player at spawn point
  respawnPlayer() {
    const mapConfig = GAME_CONSTANTS.MAPS[this.roomData.map] || GAME_CONSTANTS.MAPS['neon_arena'];
    const spawnPoint = mapConfig.spawnPoints[Math.floor(Math.random() * mapConfig.spawnPoints.length)];
    
    this.localPlayer.position.set(spawnPoint.x, spawnPoint.y, spawnPoint.z);
    this.localPlayer.velocity.set(0, 0, 0);
    this.localPlayer.health = GAME_CONSTANTS.PLAYER.MAX_HEALTH;
    this.localPlayer.isAlive = true;
    
    this.updateHealthUI();
  }

  // Shoot weapon - COMPLETELY FIXED
  shoot() {
    if (!this.localPlayer.isAlive) {
      console.log('Cannot shoot: Player is dead');
      return;
    }
    
    if (this.localPlayer.isReloading) {
      console.log('Cannot shoot: Reloading');
      return;
    }
    
    if (this.localPlayer.ammo <= 0) {
      console.log('Cannot shoot: Out of ammo');
      // Auto reload if out of ammo
      if (this.localPlayer.totalAmmo > 0) {
        this.reload();
      }
      return;
    }
    
    console.log('🔫 Shooting!', {
      weapon: this.currentWeapon,
      ammo: this.localPlayer.ammo,
      position: this.camera.position,
      rotation: this.camera.rotation
    });
    
    // Reduce ammo
    this.localPlayer.ammo--;
    this.updateAmmoUI();
    
    // Play gunshot sound
    if (window.audioManager) {
      audioManager.playWeaponSound(this.currentWeapon);
    }
    
    // Get weapon config
    const weapon = GAME_CONSTANTS.WEAPONS[this.currentWeapon];
    
    // Calculate shoot direction
    const direction = new THREE.Vector3(0, 0, -1);
    direction.applyQuaternion(this.camera.quaternion);
    direction.normalize();
    
    console.log('Shoot direction:', direction);
    
    // Use weapon manager for visual effects if available
    if (this.weaponManager) {
      const result = this.weaponManager.fire();
      
      if (result && result.hit) {
        console.log('✅ Hit detected locally!');
        if (window.uiManager) {
          uiManager.showHitMarker();
        }
        if (window.audioManager) {
          audioManager.createHitSound();
        }
      }
    } else {
      console.warn('⚠️ Weapon manager not available, using fallback shooting');
      
      // Create simple muzzle flash manually
      this.createSimpleMuzzleFlash();
    }
    
    // ALWAYS send shoot event to server
    if (networkManager && networkManager.socket) {
      console.log('📡 Sending shoot event to server');
      networkManager.sendShoot(
        this.currentWeapon,
        direction,
        this.camera.position
      );
    } else {
      console.error('❌ Cannot send shoot event - network manager not ready');
    }
    
    // Apply recoil
    this.applyRecoil(weapon);
  }

  // Create simple muzzle flash (fallback)
  createSimpleMuzzleFlash() {
    const flashGeometry = new THREE.SphereGeometry(0.1, 8, 8);
    const flashMaterial = new THREE.MeshBasicMaterial({
      color: 0xffff00,
      transparent: true,
      opacity: 1
    });
    const flash = new THREE.Mesh(flashGeometry, flashMaterial);
    
    // Position in front of camera
    const flashPos = new THREE.Vector3(0, -0.2, -0.5);
    flashPos.applyQuaternion(this.camera.quaternion);
    flashPos.add(this.camera.position);
    
    flash.position.copy(flashPos);
    this.scene.add(flash);
    
    // Remove after 50ms
    setTimeout(() => {
      this.scene.remove(flash);
      flashGeometry.dispose();
      flashMaterial.dispose();
    }, 50);
  }

  // Apply recoil
  applyRecoil(weapon) {
    const recoilAmount = weapon.spread * 5;
    this.localPlayer.rotation.x -= recoilAmount * (Math.random() * 0.3 + 0.2);
    this.localPlayer.rotation.y += (Math.random() - 0.5) * recoilAmount * 0.3;
  }

  // Reload weapon
  reload() {
    if (this.localPlayer.isReloading || this.localPlayer.ammo === GAME_CONSTANTS.WEAPONS[this.currentWeapon].magazineSize) {
      return;
    }
    
    // Play reload sound
    if (window.audioManager) {
      audioManager.createReloadSound();
    }
    
    if (this.weaponManager) {
      const success = this.weaponManager.reload();
      if (success) {
        this.localPlayer.isReloading = true;
        console.log('Reloading...');
        networkManager.sendReload();
        
        const weapon = GAME_CONSTANTS.WEAPONS[this.currentWeapon];
        setTimeout(() => {
          const weaponInfo = this.weaponManager.getCurrentWeaponInfo();
          if (weaponInfo) {
            this.localPlayer.ammo = weaponInfo.ammo.current;
            this.localPlayer.totalAmmo = weaponInfo.ammo.total;
          }
          this.localPlayer.isReloading = false;
          this.updateAmmoUI();
          console.log('Reload complete');
          
          // Play reload complete sound
          if (window.audioManager) {
            audioManager.createReloadSound();
          }
        }, weapon.reloadTime * 1000);
      }
    } else {
      // Fallback
      this.localPlayer.isReloading = true;
      const weapon = GAME_CONSTANTS.WEAPONS[this.currentWeapon];
      
      console.log('Reloading...');
      networkManager.sendReload();
      
      setTimeout(() => {
        const ammoNeeded = weapon.magazineSize - this.localPlayer.ammo;
        const ammoToReload = Math.min(ammoNeeded, this.localPlayer.totalAmmo);
        
        this.localPlayer.ammo += ammoToReload;
        this.localPlayer.totalAmmo -= ammoToReload;
        this.localPlayer.isReloading = false;
        
        this.updateAmmoUI();
        console.log('Reload complete');
        
        if (window.audioManager) {
          audioManager.createReloadSound();
        }
      }, weapon.reloadTime * 1000);
    }
  }

  // Switch weapon
  switchWeapon(weaponId) {
    if (this.currentWeapon === weaponId || this.localPlayer.isReloading) return;
    
    this.currentWeapon = weaponId;
    this.localPlayer.weapon = weaponId;
    
    if (this.weaponManager) {
      this.weaponManager.switchWeapon(weaponId);
      const weaponInfo = this.weaponManager.getCurrentWeaponInfo();
      if (weaponInfo) {
        this.localPlayer.ammo = weaponInfo.ammo.current;
        this.localPlayer.totalAmmo = weaponInfo.ammo.total;
      }
    } else {
      const weapon = GAME_CONSTANTS.WEAPONS[weaponId];
      this.localPlayer.ammo = weapon.magazineSize;
      this.localPlayer.totalAmmo = weapon.maxAmmo;
    }
    
    this.updateWeaponUI();
    this.updateAmmoUI();
    
    networkManager.sendWeaponSwitch(weaponId);
    console.log(`Switched to ${GAME_CONSTANTS.WEAPONS[weaponId].name}`);
  }

  // Update UI elements
  updateHealthUI() {
    const healthPercent = (this.localPlayer.health / GAME_CONSTANTS.PLAYER.MAX_HEALTH) * 100;
    document.getElementById('healthFill').style.width = `${healthPercent}%`;
    document.getElementById('healthText').textContent = Math.round(this.localPlayer.health);
  }

  updateAmmoUI() {
    document.getElementById('ammoCount').textContent = `${this.localPlayer.ammo} / ${this.localPlayer.totalAmmo}`;
  }

  updateWeaponUI() {
    const weapon = GAME_CONSTANTS.WEAPONS[this.currentWeapon];
    document.getElementById('weaponName').textContent = weapon.name.toUpperCase();
  }

  // Toggle pause
  togglePause() {
    this.paused = !this.paused;
    const escapeMenu = document.getElementById('escapeMenu');
    
    if (this.paused) {
      escapeMenu.classList.remove('hidden');
      document.exitPointerLock();
    } else {
      escapeMenu.classList.add('hidden');
      document.getElementById('gameCanvas').requestPointerLock();
    }
  }

  // Leave game
  leaveGame() {
    networkManager.leaveRoom();
    document.getElementById('gameCanvas').classList.remove('active');
    document.getElementById('gameHUD').classList.add('hidden');
    ScreenManager.showScreen('mainMenu');
    GameState.inGame = false;
    this.cleanup();
  }

  // Animation loop
  animate() {
    if (!this.paused) {
      requestAnimationFrame(() => this.animate());
      
      const deltaTime = this.clock.getDelta();
      
      // Update player movement
      this.updateMovement(deltaTime);
      
      // Update weapon manager
      if (this.weaponManager) {
        this.weaponManager.update(deltaTime);
      }
      
      // Update remote players
      if (this.playerManager) {
        this.playerManager.update(deltaTime);
      }
      
      // Update power-ups
      if (this.powerUpManager) {
        this.powerUpManager.update(deltaTime);
      }
      
      // Update minimap
      if (window.uiManager) {
        const mapConfig = GAME_CONSTANTS.MAPS[this.roomData.map] || GAME_CONSTANTS.MAPS['neon_arena'];
        uiManager.updateMinimap(this.localPlayer, this.playerManager ? this.playerManager.players : new Map(), mapConfig.size);
      }
      
      // Render scene
      this.renderer.render(this.scene, this.camera);
    } else {
      requestAnimationFrame(() => this.animate());
    }
  }

  // Cleanup
  cleanup() {
    console.log('🧹 Cleaning up game...');
    
    // Stop background music
    if (window.audioManager) {
      audioManager.stopBackgroundMusic();
    }
    
    // Dispose weapon manager
    if (this.weaponManager) {
      this.weaponManager.dispose();
      this.weaponManager = null;
    }
    
    // Dispose player manager
    if (this.playerManager) {
      this.playerManager.clear();
      this.playerManager = null;
    }
    
    // Dispose power-up manager
    if (this.powerUpManager) {
      this.powerUpManager.clear();
      this.powerUpManager = null;
    }
    
    // Dispose renderer
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer = null;
    }
    
    // Clear scene
    if (this.scene) {
      this.scene.traverse((object) => {
        if (object.geometry) object.geometry.dispose();
        if (object.material) {
          if (Array.isArray(object.material)) {
            object.material.forEach(material => material.dispose());
          } else {
            object.material.dispose();
          }
        }
      });
      this.scene.clear();
      this.scene = null;
    }
    
    // Release pointer lock
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }
    
    console.log('✅ Cleanup complete');
  }

  // Network event handlers
  addPlayer(data) {
    console.log('Adding remote player:', data);
    if (this.playerManager) {
      this.playerManager.addPlayer({
        id: data.playerId,
        name: data.playerData.name,
        position: data.playerData.position || { x: 0, y: 2, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        health: GAME_CONSTANTS.PLAYER.MAX_HEALTH
      });
    }
    this.players.set(data.playerId, data);
  }

  removePlayer(playerId) {
    console.log('Removing remote player:', playerId);
    if (this.playerManager) {
      this.playerManager.removePlayer(playerId);
    }
    this.players.delete(playerId);
  }

  updateGameState(state) {
    // Update game state from server
    console.log('Game state update:', state);
  }

  updatePlayerPosition(data) {
    // Update remote player position
    if (this.playerManager) {
      this.playerManager.updatePlayerPosition(data);
    }
    
    const player = this.players.get(data.playerId);
    if (player) {
      player.position = data.position;
      player.rotation = data.rotation;
    }
  }

  handleRemoteShot(data) {
    console.log('Remote player shot:', data);
    // Show bullet tracer for remote player
    if (this.playerManager) {
      const player = this.playerManager.getPlayer(data.playerId);
      if (player && player.mesh) {
        // Create simple muzzle flash
        const flashGeometry = new THREE.SphereGeometry(0.2, 8, 8);
        const flashMaterial = new THREE.MeshBasicMaterial({ color: 0xffff00 });
        const flash = new THREE.Mesh(flashGeometry, flashMaterial);
        flash.position.copy(player.mesh.position);
        flash.position.y += 1.5;
        this.scene.add(flash);
        
        setTimeout(() => {
          this.scene.remove(flash);
          flashGeometry.dispose();
          flashMaterial.dispose();
        }, 100);
      }
    }
  }

  handlePlayerHit(data) {
    if (data.victimId === networkManager.socket.id) {
      this.localPlayer.health = data.newHealth;
      this.updateHealthUI();
      
      // Show damage indicator
      if (window.uiManager) {
        uiManager.showDamageIndicator({ x: 0, y: 0, z: 1 });
      }
    }
  }

  handlePlayerDeath(data) {
    if (data.victimId === networkManager.socket.id) {
      this.localPlayer.isAlive = false;
      this.localPlayer.deaths++;
      
      console.log('💀 You died!');
      
      // Play death sound
      if (window.audioManager) {
        audioManager.createDeathSound();
      }
      
      // Respawn after delay
      setTimeout(() => {
        this.localPlayer.isAlive = true;
        this.localPlayer.health = GAME_CONSTANTS.PLAYER.MAX_HEALTH;
        this.updateHealthUI();
        console.log('✨ Respawned');
      }, GAME_CONSTANTS.RESPAWN_TIME);
    }
    
    if (data.attackerId === networkManager.socket.id) {
      this.localPlayer.kills++;
      console.log('🎯 You got a kill!');
      
      // Show hit marker
      if (window.uiManager) {
        uiManager.showHitMarker();
      }
      
      // Play kill sound
      if (window.audioManager) {
        audioManager.createKillSound();
      }
    }
  }

  handlePlayerRespawn(data) {
    console.log('Player respawned:', data);
  }

  startMatch(data) {
    console.log('Match starting with data:', data);
    this.matchStarted = true;
  }

  endMatch(data) {
    console.log('Match ended:', data);
    this.matchStarted = false;
    
    // Calculate player stats
    const results = {
      won: data.winner === networkManager.socket.id,
      kills: this.localPlayer.kills,
      deaths: this.localPlayer.deaths,
      xpGained: 0,
      rpChange: 0,
      newRank: null
    };
    
    // Show results
    if (window.menuManager) {
      menuManager.showMatchResults(results);
    }
  }
}