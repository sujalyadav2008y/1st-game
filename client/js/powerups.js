// === POWER-UPS SYSTEM ===

class PowerUp {
  constructor(type, position, scene) {
    this.type = type;
    this.position = position;
    this.active = true;
    this.respawnTime = 15000; // 15 seconds
    
    // Create visual mesh
    this.mesh = this.createMesh(type);
    this.mesh.position.set(position.x, position.y, position.z);
    scene.add(this.mesh);
    
    // Animate rotation
    this.rotationSpeed = 0.02;
    this.bobSpeed = 0.002;
    this.bobAmount = 0.3;
    this.time = 0;
  }

  createMesh(type) {
    const group = new THREE.Group();
    
    // Define power-up properties
    const configs = {
      health: {
        color: 0x00ff88,
        geometry: new THREE.BoxGeometry(0.5, 0.5, 0.5),
        icon: '❤️'
      },
      armor: {
        color: 0x00d9ff,
        geometry: new THREE.OctahedronGeometry(0.4, 0),
        icon: '🛡️'
      },
      speed: {
        color: 0xffaa00,
        geometry: new THREE.TorusGeometry(0.3, 0.1, 8, 16),
        icon: '⚡'
      },
      damage: {
        color: 0xff4655,
        geometry: new THREE.TetrahedronGeometry(0.5, 0),
        icon: '💥'
      },
      ammo: {
        color: 0xffd700,
        geometry: new THREE.CylinderGeometry(0.2, 0.2, 0.6, 8),
        icon: '📦'
      }
    };
    
    const config = configs[type] || configs.health;
    
    // Create main mesh
    const material = new THREE.MeshStandardMaterial({
      color: config.color,
      emissive: config.color,
      emissiveIntensity: 0.5,
      metalness: 0.8,
      roughness: 0.2
    });
    
    const powerUpMesh = new THREE.Mesh(config.geometry, material);
    group.add(powerUpMesh);
    
    // Add glow ring
    const ringGeometry = new THREE.TorusGeometry(0.6, 0.05, 8, 32);
    const ringMaterial = new THREE.MeshBasicMaterial({
      color: config.color,
      transparent: true,
      opacity: 0.5
    });
    const ring = new THREE.Mesh(ringGeometry, ringMaterial);
    ring.rotation.x = Math.PI / 2;
    group.add(ring);
    
    return group;
  }

  update(deltaTime) {
    if (!this.active || !this.mesh) return;
    
    // Rotate
    this.mesh.rotation.y += this.rotationSpeed;
    
    // Bob up and down
    this.time += this.bobSpeed;
    this.mesh.position.y = this.position.y + Math.sin(this.time * 100) * this.bobAmount;
  }

  collect(player) {
    if (!this.active) return null;
    
    this.active = false;
    this.mesh.visible = false;
    
    // Respawn after delay
    setTimeout(() => {
      this.active = true;
      this.mesh.visible = true;
    }, this.respawnTime);
    
    // Return effect
    const effects = {
      health: { type: 'health', value: 50 },
      armor: { type: 'armor', value: 50 },
      speed: { type: 'speed', duration: 10000, multiplier: 1.5 },
      damage: { type: 'damage', duration: 10000, multiplier: 1.5 },
      ammo: { type: 'ammo', value: 100 }
    };
    
    return effects[this.type] || effects.health;
  }

  destroy(scene) {
    if (this.mesh) {
      scene.remove(this.mesh);
      this.mesh.traverse((child) => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) child.material.dispose();
      });
    }
  }
}

class PowerUpManager {
  constructor(scene) {
    this.scene = scene;
    this.powerUps = [];
    this.activeBoni = new Map(); // Active bonuses on player
  }

  // Spawn power-ups on map
  spawnPowerUps(mapSize) {
    const types = ['health', 'armor', 'speed', 'damage', 'ammo'];
    const count = 10;
    
    for (let i = 0; i < count; i++) {
      const type = types[Math.floor(Math.random() * types.length)];
      const position = {
        x: (Math.random() - 0.5) * mapSize * 0.8,
        y: 1,
        z: (Math.random() - 0.5) * mapSize * 0.8
      };
      
      const powerUp = new PowerUp(type, position, this.scene);
      this.powerUps.push(powerUp);
    }
    
    console.log(`✨ Spawned ${count} power-ups`);
  }

  // Check if player is near a power-up
  checkCollisions(playerPosition) {
    const collectDistance = 2;
    const collected = [];
    
    this.powerUps.forEach(powerUp => {
      if (!powerUp.active) return;
      
      const dx = playerPosition.x - powerUp.position.x;
      const dy = playerPosition.y - powerUp.position.y;
      const dz = playerPosition.z - powerUp.position.z;
      const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
      
      if (distance < collectDistance) {
        const effect = powerUp.collect();
        if (effect) {
          collected.push(effect);
        }
      }
    });
    
    return collected;
  }

  // Apply power-up effects
  applyEffects(effects, player) {
    effects.forEach(effect => {
      switch (effect.type) {
        case 'health':
          player.health = Math.min(GAME_CONSTANTS.PLAYER.MAX_HEALTH, player.health + effect.value);
          if (window.uiManager) {
            uiManager.showNotification(`+${effect.value} Health`, 'success');
          }
          break;
          
        case 'armor':
          player.armor = (player.armor || 0) + effect.value;
          if (window.uiManager) {
            uiManager.showNotification(`+${effect.value} Armor`, 'success');
          }
          break;
          
        case 'speed':
          this.activateTempBonus('speed', effect.duration, effect.multiplier);
          if (window.uiManager) {
            uiManager.showNotification('⚡ Speed Boost!', 'success');
          }
          break;
          
        case 'damage':
          this.activateTempBonus('damage', effect.duration, effect.multiplier);
          if (window.uiManager) {
            uiManager.showNotification('💥 Damage Boost!', 'success');
          }
          break;
          
        case 'ammo':
          player.totalAmmo += effect.value;
          if (window.uiManager) {
            uiManager.showNotification(`+${effect.value} Ammo`, 'success');
          }
          break;
      }
    });
  }

  // Activate temporary bonus
  activateTempBonus(type, duration, multiplier) {
    // Clear existing bonus of same type
    if (this.activeBoni.has(type)) {
      clearTimeout(this.activeBoni.get(type).timeout);
    }
    
    const bonus = {
      multiplier,
      timeout: setTimeout(() => {
        this.activeBoni.delete(type);
        if (window.uiManager) {
          uiManager.showNotification(`${type} boost ended`, 'info');
        }
      }, duration)
    };
    
    this.activeBoni.set(type, bonus);
  }

  // Get active bonus multiplier
  getBonusMultiplier(type) {
    const bonus = this.activeBoni.get(type);
    return bonus ? bonus.multiplier : 1;
  }

  // Update all power-ups
  update(deltaTime) {
    this.powerUps.forEach(powerUp => {
      powerUp.update(deltaTime);
    });
  }

  // Clear all power-ups
  clear() {
    this.powerUps.forEach(powerUp => {
      powerUp.destroy(this.scene);
    });
    this.powerUps = [];
    
    // Clear all active bonuses
    this.activeBoni.forEach(bonus => {
      clearTimeout(bonus.timeout);
    });
    this.activeBoni.clear();
  }
}

// Make available globally
window.PowerUpManager = PowerUpManager;
console.log('✨ powerups.js loaded');