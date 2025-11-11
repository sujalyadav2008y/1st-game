// === PLAYER ENTITY CLASS ===

class PlayerEntity {
  constructor(data, scene) {
    this.id = data.id;
    this.name = data.name;
    this.scene = scene;
    
    // Create player mesh (simple capsule for now)
    this.mesh = this.createPlayerMesh();
    this.mesh.position.set(data.position.x, data.position.y, data.position.z);
    
    // Add to scene
    scene.add(this.mesh);
    
    // Create name tag
    this.nameTag = this.createNameTag();
    this.mesh.add(this.nameTag);
    
    // Player state
    this.health = data.health || GAME_CONSTANTS.PLAYER.MAX_HEALTH;
    this.isAlive = true;
    this.kills = 0;
    this.deaths = 0;
    
    // Interpolation for smooth movement
    this.targetPosition = new THREE.Vector3(data.position.x, data.position.y, data.position.z);
    this.targetRotation = new THREE.Euler(0, 0, 0);
  }

  // Create player mesh (simple representation)
  createPlayerMesh() {
    const group = new THREE.Group();
    
    // Body (capsule approximation)
    const bodyGeometry = new THREE.CylinderGeometry(0.3, 0.3, 1.5, 8);
    const bodyMaterial = new THREE.MeshStandardMaterial({
      color: this.getRandomPlayerColor(),
      roughness: 0.7,
      metalness: 0.3
    });
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.position.y = 0.75;
    body.castShadow = true;
    group.add(body);
    
    // Head
    const headGeometry = new THREE.SphereGeometry(0.25, 8, 8);
    const headMaterial = new THREE.MeshStandardMaterial({
      color: 0xffdbac, // Skin tone
      roughness: 0.8,
      metalness: 0.1
    });
    const head = new THREE.Mesh(headGeometry, headMaterial);
    head.position.y = 1.7;
    head.castShadow = true;
    group.add(head);
    
    return group;
  }

  // Get random player color
  getRandomPlayerColor() {
    const colors = [
      0xff4655, // Red
      0x00d9ff, // Cyan
      0xffaa00, // Orange
      0x00ff88, // Green
      0x9d4edd, // Purple
      0xffd60a  // Yellow
    ];
    return colors[Math.floor(Math.random() * colors.length)];
  }

  // Create name tag above player
  createNameTag() {
    // Create canvas for text
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    canvas.width = 256;
    canvas.height = 64;
    
    // Draw text
    context.fillStyle = 'rgba(0, 0, 0, 0.7)';
    context.fillRect(0, 0, canvas.width, canvas.height);
    
    context.font = 'bold 32px Arial';
    context.fillStyle = 'white';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(this.name, canvas.width / 2, canvas.height / 2);
    
    // Create texture from canvas
    const texture = new THREE.CanvasTexture(canvas);
    
    // Create sprite
    const spriteMaterial = new THREE.SpriteMaterial({ map: texture });
    const sprite = new THREE.Sprite(spriteMaterial);
    sprite.scale.set(2, 0.5, 1);
    sprite.position.y = 2.5;
    
    return sprite;
  }

  // Update player position (interpolated for smooth movement)
  updatePosition(newPosition, newRotation) {
    this.targetPosition.set(newPosition.x, newPosition.y, newPosition.z);
    if (newRotation) {
      this.targetRotation.set(newRotation.x, newRotation.y, newRotation.z);
    }
  }

  // Update (called every frame)
  update(deltaTime) {
    if (!this.isAlive) return;
    
    // Interpolate position for smooth movement
    this.mesh.position.lerp(this.targetPosition, 10 * deltaTime);
    
    // Interpolate rotation
    if (this.targetRotation) {
      this.mesh.rotation.y += (this.targetRotation.y - this.mesh.rotation.y) * 10 * deltaTime;
    }
    
    // Make name tag face camera
    if (this.nameTag) {
      this.nameTag.rotation.set(0, 0, 0);
    }
  }

  // Take damage
  takeDamage(amount) {
    this.health = Math.max(0, this.health - amount);
    
    // Visual feedback (flash red)
    const originalColor = this.mesh.children[0].material.color.getHex();
    this.mesh.children[0].material.color.setHex(0xff0000);
    
    setTimeout(() => {
      this.mesh.children[0].material.color.setHex(originalColor);
    }, 100);
    
    if (this.health === 0) {
      this.die();
    }
  }

  // Player death
  die() {
    this.isAlive = false;
    this.deaths++;
    
    // Death animation (fade out)
    this.mesh.traverse((child) => {
      if (child.material) {
        child.material.transparent = true;
        const fadeOut = setInterval(() => {
          child.material.opacity -= 0.1;
          if (child.material.opacity <= 0) {
            clearInterval(fadeOut);
            this.mesh.visible = false;
          }
        }, 50);
      }
    });
  }

  // Player respawn
  respawn(position) {
    this.isAlive = true;
    this.health = GAME_CONSTANTS.PLAYER.MAX_HEALTH;
    this.mesh.visible = true;
    this.mesh.position.set(position.x, position.y, position.z);
    
    // Reset opacity
    this.mesh.traverse((child) => {
      if (child.material) {
        child.material.transparent = false;
        child.material.opacity = 1;
      }
    });
  }

  // Remove from scene
  destroy() {
    if (this.mesh) {
      this.scene.remove(this.mesh);
      
      // Dispose of geometries and materials
      this.mesh.traverse((child) => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) {
          if (Array.isArray(child.material)) {
            child.material.forEach(material => material.dispose());
          } else {
            child.material.dispose();
          }
        }
      });
    }
  }
}

// Player Manager - Manages all remote players
class PlayerManager {
  constructor(scene) {
    this.scene = scene;
    this.players = new Map();
  }

  // Add player
  addPlayer(data) {
    if (this.players.has(data.id)) {
      console.warn('Player already exists:', data.id);
      return;
    }
    
    const player = new PlayerEntity(data, this.scene);
    this.players.set(data.id, player);
    
    console.log('Player added:', data.name);
  }

  // Remove player
  removePlayer(playerId) {
    const player = this.players.get(playerId);
    if (player) {
      player.destroy();
      this.players.delete(playerId);
      console.log('Player removed:', playerId);
    }
  }

  // Update player position
  updatePlayerPosition(data) {
    const player = this.players.get(data.playerId);
    if (player) {
      player.updatePosition(data.position, data.rotation);
    }
  }

  // Update all players (called every frame)
  update(deltaTime) {
    this.players.forEach(player => {
      player.update(deltaTime);
    });
  }

  // Get player by ID
  getPlayer(playerId) {
    return this.players.get(playerId);
  }

  // Clear all players
  clear() {
    this.players.forEach(player => {
      player.destroy();
    });
    this.players.clear();
  }
}