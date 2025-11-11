// === NETWORK MANAGER - Socket.io Client ===

class NetworkManager {
  constructor() {
    this.socket = null;
    this.connected = false;
    this.playerData = null;
    this.currentRoom = null;
    this.players = new Map(); // Other players in the room
    this.serverURL = window.location.hostname === 'localhost' 
      ? 'http://localhost:3000' 
      : 'https://your-server-url.com'; // Update with your server URL
  }

  // Connect to server
  async connect() {
    return new Promise((resolve, reject) => {
      try {
        this.socket = io(this.serverURL, {
          transports: ['websocket', 'polling'],
          reconnection: true,
          reconnectionDelay: 1000,
          reconnectionAttempts: 5
        });

        this.socket.on('connect', () => {
          console.log('✅ Connected to game server');
          this.connected = true;
          GameState.serverConnected = true;
          resolve();
        });

        this.socket.on('disconnect', () => {
          console.log('❌ Disconnected from server');
          this.connected = false;
          GameState.serverConnected = false;
        });

        this.socket.on('connect_error', (error) => {
          console.error('Connection error:', error);
          reject(error);
        });

        // Setup game event listeners
        this.setupEventListeners();

        // Timeout fallback
        setTimeout(() => {
          if (!this.connected) {
            reject(new Error('Connection timeout'));
          }
        }, 10000);
      } catch (error) {
        reject(error);
      }
    });
  }

  // Setup socket event listeners
  setupEventListeners() {
    // Player joined room
    this.socket.on('playerJoined', (data) => {
      console.log('Player joined:', data);
      this.players.set(data.playerId, data.playerData);
      if (gameInstance) gameInstance.addPlayer(data);
    });

    // Player left room
    this.socket.on('playerLeft', (data) => {
      console.log('Player left:', data);
      this.players.delete(data.playerId);
      if (gameInstance) gameInstance.removePlayer(data.playerId);
    });

    // Game state update from server
    this.socket.on(GAME_CONSTANTS.EVENTS.GAME_STATE, (state) => {
      if (gameInstance) gameInstance.updateGameState(state);
    });

    // Player movement update
    this.socket.on('playerMoved', (data) => {
      if (gameInstance && data.playerId !== this.socket.id) {
        gameInstance.updatePlayerPosition(data);
      }
    });

    // Player shot
    this.socket.on('playerShot', (data) => {
      if (gameInstance && data.playerId !== this.socket.id) {
        gameInstance.handleRemoteShot(data);
      }
    });

    // Player hit
    this.socket.on(GAME_CONSTANTS.EVENTS.PLAYER_HIT, (data) => {
      if (gameInstance) {
        gameInstance.handlePlayerHit(data);
      }
    });

    // Player death
    this.socket.on(GAME_CONSTANTS.EVENTS.PLAYER_DEATH, (data) => {
      if (gameInstance) {
        gameInstance.handlePlayerDeath(data);
        
        // Update kill feed
        const killFeed = document.getElementById('killFeed');
        const killItem = document.createElement('div');
        killItem.className = 'kill-item';
        killItem.textContent = `${data.killerName} eliminated ${data.victimName}`;
        killFeed.prepend(killItem);
        
        // Remove after 5 seconds
        setTimeout(() => killItem.remove(), 5000);
      }
    });

    // Player respawn
    this.socket.on(GAME_CONSTANTS.EVENTS.PLAYER_RESPAWN, (data) => {
      if (gameInstance) {
        gameInstance.handlePlayerRespawn(data);
      }
    });

    // Match start
    this.socket.on(GAME_CONSTANTS.EVENTS.MATCH_START, (data) => {
      console.log('Match starting:', data);
      if (gameInstance) gameInstance.startMatch(data);
    });

    // Match end
    this.socket.on(GAME_CONSTANTS.EVENTS.MATCH_END, (data) => {
      console.log('Match ended:', data);
      if (gameInstance) gameInstance.endMatch(data);
    });

    // Match found (matchmaking)
    this.socket.on(GAME_CONSTANTS.EVENTS.MATCH_FOUND, (data) => {
      console.log('Match found!', data);
      this.joinRoom(data.roomId);
    });

    // Room created
    this.socket.on('roomCreated', (data) => {
      console.log('Room created:', data);
      this.currentRoom = data;
      alert(`Room created! Code: ${data.roomCode}\nShare this code with friends.`);
      this.startGame(data);
    });

    // Room joined
    this.socket.on('roomJoined', (data) => {
      console.log('Joined room:', data);
      this.currentRoom = data;
      this.startGame(data);
    });

    // Room error
    this.socket.on('roomError', (error) => {
      console.error('Room error:', error);
      alert(error.message);
    });

    // Online players count
    this.socket.on('onlineCount', (count) => {
      document.getElementById('onlineCount').textContent = count;
    });
  }

  // Register player with server
  registerPlayer(playerData) {
    if (!this.connected) {
      console.error('Not connected to server');
      return;
    }
    
    this.playerData = playerData;
    this.socket.emit('registerPlayer', {
      uid: playerData.uid,
      name: playerData.name,
      rankTier: playerData.rankTier,
      rp: playerData.rp
    });
  }

  // Join matchmaking queue
  joinQueue(gameMode) {
    if (!this.connected || !this.playerData) return;
    
    console.log('Joining queue:', gameMode);
    this.socket.emit(GAME_CONSTANTS.EVENTS.QUEUE_JOIN, {
      gameMode,
      playerData: this.playerData
    });
  }

  // Leave matchmaking queue
  leaveQueue() {
    if (!this.connected) return;
    
    console.log('Leaving queue');
    this.socket.emit(GAME_CONSTANTS.EVENTS.QUEUE_LEAVE);
  }

  // Create custom room
  createRoom(roomData) {
    if (!this.connected || !this.playerData) return;
    
    console.log('Creating room:', roomData);
    this.socket.emit(GAME_CONSTANTS.EVENTS.ROOM_CREATE, {
      ...roomData,
      hostId: this.socket.id,
      hostName: this.playerData.name
    });
  }

  // Join room by code
  joinRoom(roomCode, password = '') {
    if (!this.connected || !this.playerData) return;
    
    console.log('Joining room:', roomCode);
    this.socket.emit(GAME_CONSTANTS.EVENTS.ROOM_JOIN, {
      roomCode,
      password,
      playerData: this.playerData
    });
  }

  // Leave current room
  leaveRoom() {
    if (!this.connected || !this.currentRoom) return;
    
    console.log('Leaving room');
    this.socket.emit(GAME_CONSTANTS.EVENTS.ROOM_LEAVE, {
      roomId: this.currentRoom.roomId
    });
    
    this.currentRoom = null;
    this.players.clear();
  }

  // Send player movement
  sendMovement(position, rotation, velocity, actions) {
    if (!this.connected || !this.currentRoom) return;
    
    this.socket.emit(GAME_CONSTANTS.EVENTS.PLAYER_MOVE, {
      position: { x: position.x, y: position.y, z: position.z },
      rotation: { x: rotation.x, y: rotation.y, z: rotation.z },
      velocity: { x: velocity.x, y: velocity.y, z: velocity.z },
      actions, // { walking, sprinting, crouching, jumping }
      timestamp: Date.now()
    });
  }

  // Send shoot event
  sendShoot(weaponId, direction, origin) {
    if (!this.connected || !this.currentRoom) return;
    
    this.socket.emit(GAME_CONSTANTS.EVENTS.PLAYER_SHOOT, {
      weaponId,
      direction: { x: direction.x, y: direction.y, z: direction.z },
      origin: { x: origin.x, y: origin.y, z: origin.z },
      timestamp: Date.now()
    });
  }

  // Send reload event
  sendReload() {
    if (!this.connected || !this.currentRoom) return;
    
    this.socket.emit(GAME_CONSTANTS.EVENTS.PLAYER_RELOAD, {
      timestamp: Date.now()
    });
  }

  // Send weapon switch
  sendWeaponSwitch(weaponId) {
    if (!this.connected || !this.currentRoom) return;
    
    this.socket.emit(GAME_CONSTANTS.EVENTS.PLAYER_WEAPON_SWITCH, {
      weaponId,
      timestamp: Date.now()
    });
  }

  // Start game (transition to game screen)
  startGame(roomData) {
    console.log('Starting game with room:', roomData);
    
    // Hide all screens
    ScreenManager.hideAllScreens();
    
    // Show game canvas and HUD
    document.getElementById('gameCanvas').classList.add('active');
    document.getElementById('gameHUD').classList.remove('hidden');
    
    GameState.inGame = true;
    
    // Initialize game instance (will be created in game.js)
    if (typeof Game !== 'undefined') {
      window.gameInstance = new Game(roomData);
      gameInstance.init();
    }
  }

  // Disconnect
  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.connected = false;
    }
  }
}

// Create global network manager instance
var networkManager = new NetworkManager();

// Make sure it's globally accessible
if (typeof window !== 'undefined') {
  window.networkManager = networkManager;
}