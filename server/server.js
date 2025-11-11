// === PROJECT V-LITE GAME SERVER ===
const express = require('express');
const http = require('http');
const socketIO = require('socket.io');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

// Import game constants
const GAME_CONSTANTS = require('../shared/constants.js');

// Initialize Express
const app = express();
const server = http.createServer(app);
const io = socketIO(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../client')));

// Server state
const serverState = {
  players: new Map(),
  rooms: new Map(),
  matchmakingQueues: {
    ranked: [],
    unranked: [],
    deathmatch: []
  }
};

// Generate room code
function generateRoomCode() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

// Room Manager
class Room {
  constructor(id, hostId, config) {
    this.id = id;
    this.code = generateRoomCode();
    this.hostId = hostId;
    this.players = new Map();
    this.config = config; // { name, map, maxPlayers, password, gameMode }
    this.gameState = {
      started: false,
      startTime: null,
      scores: new Map(),
      kills: new Map()
    };
  }

  addPlayer(playerId, playerData) {
    if (this.players.size >= this.config.maxPlayers) {
      return { success: false, error: 'Room is full' };
    }

    this.players.set(playerId, {
      id: playerId,
      name: playerData.name,
      rankTier: playerData.rankTier,
      health: GAME_CONSTANTS.PLAYER.MAX_HEALTH,
      position: { x: 0, y: 2, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      kills: 0,
      deaths: 0,
      score: 0
    });

    this.gameState.scores.set(playerId, 0);
    this.gameState.kills.set(playerId, { kills: 0, deaths: 0 });

    return { success: true };
  }

  removePlayer(playerId) {
    this.players.delete(playerId);
    this.gameState.scores.delete(playerId);
    this.gameState.kills.delete(playerId);

    // If host left, assign new host or close room
    if (playerId === this.hostId && this.players.size > 0) {
      this.hostId = Array.from(this.players.keys())[0];
    }
  }

  startMatch() {
    this.gameState.started = true;
    this.gameState.startTime = Date.now();
  }

  endMatch() {
    this.gameState.started = false;
    
    // Calculate results
    const results = {
      players: Array.from(this.players.values()).map(p => ({
        id: p.id,
        name: p.name,
        kills: p.kills,
        deaths: p.deaths,
        score: p.score
      })).sort((a, b) => b.score - a.score)
    };

    return results;
  }

  handlePlayerHit(victimId, attackerId, damage) {
    const victim = this.players.get(victimId);
    const attacker = this.players.get(attackerId);

    if (!victim || !attacker) return null;

    victim.health = Math.max(0, victim.health - damage);

    if (victim.health === 0) {
      // Player died
      victim.deaths++;
      attacker.kills++;
      attacker.score += 100;

      // Reset victim health
      setTimeout(() => {
        if (this.players.has(victimId)) {
          this.players.get(victimId).health = GAME_CONSTANTS.PLAYER.MAX_HEALTH;
        }
      }, GAME_CONSTANTS.RESPAWN_TIME);

      return {
        type: 'death',
        victimId,
        attackerId,
        victimName: victim.name,
        attackerName: attacker.name
      };
    }

    return {
      type: 'hit',
      victimId,
      attackerId,
      damage,
      newHealth: victim.health
    };
  }
}

// Socket.io Connection Handler
io.on('connection', (socket) => {
  console.log(`✅ Player connected: ${socket.id}`);

  // Broadcast online count
  io.emit('onlineCount', io.engine.clientsCount);

  // Register player
  socket.on('registerPlayer', (data) => {
    serverState.players.set(socket.id, {
      id: socket.id,
      uid: data.uid,
      name: data.name,
      rankTier: data.rankTier,
      rp: data.rp,
      currentRoom: null
    });

    console.log(`Player registered: ${data.name} (${socket.id})`);
  });

  // Join matchmaking queue
  socket.on(GAME_CONSTANTS.EVENTS.QUEUE_JOIN, (data) => {
    const { gameMode, playerData } = data;
    const queue = serverState.matchmakingQueues[gameMode];

    if (!queue) {
      socket.emit('error', { message: 'Invalid game mode' });
      return;
    }

    // Add to queue
    queue.push({
      socketId: socket.id,
      playerData,
      joinTime: Date.now()
    });

    console.log(`Player ${playerData.name} joined ${gameMode} queue`);

    // Try to match players
    if (queue.length >= 2) {
      // Create match with available players
      const matchPlayers = queue.splice(0, Math.min(8, queue.length));
      
      const roomId = `match_${Date.now()}`;
      const room = new Room(roomId, matchPlayers[0].socketId, {
        name: `${gameMode.toUpperCase()} Match`,
        map: 'neon_arena',
        maxPlayers: 8,
        password: '',
        gameMode
      });

      serverState.rooms.set(roomId, room);

      // Add all players to room and notify
      matchPlayers.forEach(player => {
        const playerSocket = io.sockets.sockets.get(player.socketId);
        if (playerSocket) {
          room.addPlayer(player.socketId, player.playerData);
          playerSocket.join(roomId);
          
          serverState.players.get(player.socketId).currentRoom = roomId;
          
          playerSocket.emit(GAME_CONSTANTS.EVENTS.MATCH_FOUND, {
            roomId,
            roomCode: room.code,
            map: room.config.map,
            gameMode: room.config.gameMode
          });
        }
      });

      // Broadcast match start
      setTimeout(() => {
        room.startMatch();
        io.to(roomId).emit(GAME_CONSTANTS.EVENTS.MATCH_START, {
          map: room.config.map,
          players: Array.from(room.players.values())
        });
      }, 5000);

      console.log(`Match created: ${roomId} with ${matchPlayers.length} players`);
    }
  });

  // Leave queue
  socket.on(GAME_CONSTANTS.EVENTS.QUEUE_LEAVE, () => {
    Object.values(serverState.matchmakingQueues).forEach(queue => {
      const index = queue.findIndex(p => p.socketId === socket.id);
      if (index !== -1) {
        queue.splice(index, 1);
      }
    });
  });

  // Create custom room
  socket.on(GAME_CONSTANTS.EVENTS.ROOM_CREATE, (data) => {
    const roomId = `custom_${Date.now()}`;
    const room = new Room(roomId, socket.id, {
      name: data.roomName || 'Custom Room',
      map: data.map || 'neon_arena',
      maxPlayers: data.maxPlayers || 8,
      password: data.password || '',
      gameMode: 'custom'
    });

    serverState.rooms.set(roomId, room);
    
    const player = serverState.players.get(socket.id);
    room.addPlayer(socket.id, player);
    
    socket.join(roomId);
    player.currentRoom = roomId;

    socket.emit('roomCreated', {
      roomId,
      roomCode: room.code,
      map: room.config.map
    });

    console.log(`Room created: ${room.code} by ${player.name}`);
  });

  // Join room by code
  socket.on(GAME_CONSTANTS.EVENTS.ROOM_JOIN, (data) => {
    const { roomCode, password } = data;
    
    // Find room by code
    let targetRoom = null;
    for (const room of serverState.rooms.values()) {
      if (room.code === roomCode) {
        targetRoom = room;
        break;
      }
    }

    if (!targetRoom) {
      socket.emit('roomError', { message: 'Room not found' });
      return;
    }

    if (targetRoom.config.password && targetRoom.config.password !== password) {
      socket.emit('roomError', { message: 'Incorrect password' });
      return;
    }

    const player = serverState.players.get(socket.id);
    const result = targetRoom.addPlayer(socket.id, player);

    if (!result.success) {
      socket.emit('roomError', { message: result.error });
      return;
    }

    socket.join(targetRoom.id);
    player.currentRoom = targetRoom.id;

    socket.emit('roomJoined', {
      roomId: targetRoom.id,
      roomCode: targetRoom.code,
      map: targetRoom.config.map
    });

    // Notify other players
    socket.to(targetRoom.id).emit('playerJoined', {
      playerId: socket.id,
      playerData: player
    });

    console.log(`Player ${player.name} joined room ${targetRoom.code}`);
  });

  // Leave room
  socket.on(GAME_CONSTANTS.EVENTS.ROOM_LEAVE, (data) => {
    handlePlayerLeaveRoom(socket);
  });

  // Player movement
  socket.on(GAME_CONSTANTS.EVENTS.PLAYER_MOVE, (data) => {
    const player = serverState.players.get(socket.id);
    if (!player || !player.currentRoom) return;

    const room = serverState.rooms.get(player.currentRoom);
    if (!room) return;

    const roomPlayer = room.players.get(socket.id);
    if (roomPlayer) {
      roomPlayer.position = data.position;
      roomPlayer.rotation = data.rotation;
    }

    // Broadcast to other players in room
    socket.to(player.currentRoom).emit('playerMoved', {
      playerId: socket.id,
      position: data.position,
      rotation: data.rotation,
      velocity: data.velocity,
      actions: data.actions
    });
  });

  // Player shoot
  socket.on(GAME_CONSTANTS.EVENTS.PLAYER_SHOOT, (data) => {
    const player = serverState.players.get(socket.id);
    if (!player || !player.currentRoom) return;

    const room = serverState.rooms.get(player.currentRoom);
    if (!room) return;

    // Broadcast to other players
    socket.to(player.currentRoom).emit('playerShot', {
      playerId: socket.id,
      weaponId: data.weaponId,
      direction: data.direction,
      origin: data.origin
    });

    // Server-side hit detection
    const weapon = GAME_CONSTANTS.WEAPONS[data.weaponId];
    if (!weapon) return;

    // Check if ray hits any player
    room.players.forEach((targetPlayer, targetId) => {
      if (targetId === socket.id || !targetPlayer.health || targetPlayer.health <= 0) return;

      // Simple distance-based hit detection
      const dx = targetPlayer.position.x - data.origin.x;
      const dy = targetPlayer.position.y - data.origin.y;
      const dz = targetPlayer.position.z - data.origin.z;
      const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);

      // Calculate if bullet would hit (simplified)
      const dirMagnitude = Math.sqrt(
        data.direction.x * data.direction.x +
        data.direction.y * data.direction.y +
        data.direction.z * data.direction.z
      );
      
      const normalizedDir = {
        x: data.direction.x / dirMagnitude,
        y: data.direction.y / dirMagnitude,
        z: data.direction.z / dirMagnitude
      };

      // Check if target is in shooting direction
      const toTarget = { x: dx, y: dy, z: dz };
      const toTargetMag = distance;
      const normalizedToTarget = {
        x: toTarget.x / toTargetMag,
        y: toTarget.y / toTargetMag,
        z: toTarget.z / toTargetMag
      };

      // Dot product to check direction
      const dot = 
        normalizedDir.x * normalizedToTarget.x +
        normalizedDir.y * normalizedToTarget.y +
        normalizedDir.z * normalizedToTarget.z;

      // If pointing at target and within range
      if (dot > 0.95 && distance < weapon.range && distance < 50) {
        // Hit detected!
        const result = room.handlePlayerHit(targetId, socket.id, weapon.damage);
        
        if (result) {
          if (result.type === 'death') {
            // Player died
            io.to(player.currentRoom).emit(GAME_CONSTANTS.EVENTS.PLAYER_DEATH, {
              victimId: result.victimId,
              attackerId: result.attackerId,
              victimName: result.victimName,
              attackerName: result.attackerName
            });

            // Respawn after delay
            setTimeout(() => {
              const respawnRoom = serverState.rooms.get(player.currentRoom);
              if (respawnRoom && respawnRoom.players.has(targetId)) {
                const spawnPoints = GAME_CONSTANTS.MAPS[respawnRoom.config.map].spawnPoints;
                const spawnPoint = spawnPoints[Math.floor(Math.random() * spawnPoints.length)];
                
                respawnRoom.players.get(targetId).health = GAME_CONSTANTS.PLAYER.MAX_HEALTH;
                respawnRoom.players.get(targetId).position = spawnPoint;
                
                io.to(player.currentRoom).emit(GAME_CONSTANTS.EVENTS.PLAYER_RESPAWN, {
                  playerId: targetId,
                  position: spawnPoint
                });
              }
            }, GAME_CONSTANTS.RESPAWN_TIME);
          } else {
            // Player hit but not dead
            io.to(player.currentRoom).emit(GAME_CONSTANTS.EVENTS.PLAYER_HIT, {
              victimId: result.victimId,
              attackerId: result.attackerId,
              damage: result.damage,
              newHealth: result.newHealth
            });
          }
        }
      }
    });
  });

  // Disconnect
  socket.on('disconnect', () => {
    console.log(`❌ Player disconnected: ${socket.id}`);
    handlePlayerLeaveRoom(socket);
    serverState.players.delete(socket.id);
    io.emit('onlineCount', io.engine.clientsCount);
  });

  // Helper: Handle player leaving room
  function handlePlayerLeaveRoom(socket) {
    const player = serverState.players.get(socket.id);
    if (!player || !player.currentRoom) return;

    const room = serverState.rooms.get(player.currentRoom);
    if (!room) return;

    room.removePlayer(socket.id);
    socket.leave(room.id);

    // Notify other players
    socket.to(room.id).emit('playerLeft', {
      playerId: socket.id,
      playerName: player.name
    });

    player.currentRoom = null;

    // Delete room if empty
    if (room.players.size === 0) {
      serverState.rooms.delete(room.id);
      console.log(`Room ${room.code} closed (empty)`);
    }
  }
});

// API Routes
app.get('/api/status', (req, res) => {
  res.json({
    online: io.engine.clientsCount,
    rooms: serverState.rooms.size,
    players: serverState.players.size
  });
});

// Serve client
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../client/index.html'));
});

// Start server
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`🚀 Project V-Lite Server running on port ${PORT}`);
  console.log(`📡 WebSocket server ready`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  server.close(() => {
    console.log('HTTP server closed');
  });
});