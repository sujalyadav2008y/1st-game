// === SHARED GAME CONSTANTS ===
// Used by both client and server

var GAME_CONSTANTS = {
  // Game Settings
  TICK_RATE: 60,
  MAX_PLAYERS_PER_ROOM: 16,
  RESPAWN_TIME: 3000, // ms
  MATCH_DURATION: 600000, // 10 minutes
  
  // Player Stats
  PLAYER: {
    MAX_HEALTH: 100,
    MOVE_SPEED: 5,
    SPRINT_MULTIPLIER: 1.5,
    JUMP_FORCE: 8,
    CROUCH_SPEED_MULTIPLIER: 0.5,
    HEIGHT: 1.8,
    RADIUS: 0.5
  },
  
  // Weapons Configuration
  WEAPONS: {
    'boomer-12': {
      name: 'Boomer-12',
      type: 'shotgun',
      damage: 20, // per pellet
      pellets: 8,
      fireRate: 1.2, // shots per second
      reloadTime: 2.5,
      magazineSize: 6,
      maxAmmo: 24,
      range: 15,
      spread: 0.15,
      hipfireAccuracy: 0.7,
      adsAccuracy: 0.85
    },
    'v-rifle': {
      name: 'V-Rifle',
      type: 'assault',
      damage: 25,
      fireRate: 9, // shots per second
      reloadTime: 2.2,
      magazineSize: 30,
      maxAmmo: 120,
      range: 50,
      spread: 0.05,
      hipfireAccuracy: 0.75,
      adsAccuracy: 0.95
    },
    'blitz-9': {
      name: 'Blitz-9',
      type: 'smg',
      damage: 18,
      fireRate: 15,
      reloadTime: 1.8,
      magazineSize: 25,
      maxAmmo: 100,
      range: 30,
      spread: 0.08,
      hipfireAccuracy: 0.8,
      adsAccuracy: 0.9
    },
    'spectra-one': {
      name: 'Spectra-One',
      type: 'sniper',
      damage: 80,
      fireRate: 0.8,
      reloadTime: 3.5,
      magazineSize: 5,
      maxAmmo: 20,
      range: 100,
      spread: 0.01,
      hipfireAccuracy: 0.3,
      adsAccuracy: 0.99
    },
    'iron-six': {
      name: 'Iron-Six',
      type: 'revolver',
      damage: 55,
      fireRate: 2,
      reloadTime: 2.0,
      magazineSize: 6,
      maxAmmo: 24,
      range: 40,
      spread: 0.04,
      hipfireAccuracy: 0.7,
      adsAccuracy: 0.95
    }
  },
  
  // Maps
  MAPS: {
    'neon_arena': {
      name: 'Neon Arena',
      size: 100,
      spawnPoints: [
        { x: -40, y: 2, z: -40 },
        { x: 40, y: 2, z: 40 },
        { x: -40, y: 2, z: 40 },
        { x: 40, y: 2, z: -40 },
        { x: 0, y: 2, z: -45 },
        { x: 0, y: 2, z: 45 },
        { x: -45, y: 2, z: 0 },
        { x: 45, y: 2, z: 0 }
      ],
      theme: 'futuristic'
    },
    'sunset_port': {
      name: 'Sunset Port',
      size: 120,
      spawnPoints: [
        { x: -50, y: 2, z: -50 },
        { x: 50, y: 2, z: 50 },
        { x: -50, y: 2, z: 50 },
        { x: 50, y: 2, z: -50 },
        { x: 0, y: 2, z: -55 },
        { x: 0, y: 2, z: 55 }
      ],
      theme: 'industrial'
    },
    'crimson_valley': {
      name: 'Crimson Valley',
      size: 150,
      spawnPoints: [
        { x: -60, y: 2, z: -60 },
        { x: 60, y: 2, z: 60 },
        { x: -60, y: 2, z: 60 },
        { x: 60, y: 2, z: -60 },
        { x: 0, y: 2, z: -70 },
        { x: 0, y: 2, z: 70 }
      ],
      theme: 'desert'
    }
  },
  
  // Rank System
  RANKS: [
    { tier: 'Bronze I', rpRequired: 0, icon: '🥉' },
    { tier: 'Bronze II', rpRequired: 100, icon: '🥉' },
    { tier: 'Bronze III', rpRequired: 200, icon: '🥉' },
    { tier: 'Silver I', rpRequired: 350, icon: '🥈' },
    { tier: 'Silver II', rpRequired: 500, icon: '🥈' },
    { tier: 'Silver III', rpRequired: 700, icon: '🥈' },
    { tier: 'Gold I', rpRequired: 950, icon: '🥇' },
    { tier: 'Gold II', rpRequired: 1250, icon: '🥇' },
    { tier: 'Gold III', rpRequired: 1600, icon: '🥇' },
    { tier: 'Platinum I', rpRequired: 2000, icon: '💎' },
    { tier: 'Platinum II', rpRequired: 2500, icon: '💎' },
    { tier: 'Platinum III', rpRequired: 3100, icon: '💎' },
    { tier: 'Diamond I', rpRequired: 3800, icon: '💠' },
    { tier: 'Diamond II', rpRequired: 4600, icon: '💠' },
    { tier: 'Diamond III', rpRequired: 5500, icon: '💠' },
    { tier: 'Elite', rpRequired: 6500, icon: '⭐' },
    { tier: 'Champion', rpRequired: 8000, icon: '👑' },
    { tier: 'Unreal', rpRequired: 10000, icon: '🔥' }
  ],
  
  // Game Modes
  GAME_MODES: {
    RANKED: 'ranked',
    UNRANKED: 'unranked',
    DEATHMATCH: 'deathmatch',
    CUSTOM: 'custom'
  },
  
  // XP & RP Rewards
  REWARDS: {
    KILL: { xp: 100, rp: 10 },
    WIN: { xp: 500, rp: 25 },
    LOSS: { xp: 100, rp: -15 },
    ASSIST: { xp: 50, rp: 5 },
    HEADSHOT: { xp: 50, rp: 5 }
  },
  
  // Network Events
  EVENTS: {
    // Client -> Server
    PLAYER_MOVE: 'playerMove',
    PLAYER_SHOOT: 'playerShoot',
    PLAYER_RELOAD: 'playerReload',
    PLAYER_WEAPON_SWITCH: 'playerWeaponSwitch',
    PLAYER_JUMP: 'playerJump',
    PLAYER_CROUCH: 'playerCrouch',
    
    // Server -> Client
    GAME_STATE: 'gameState',
    PLAYER_HIT: 'playerHit',
    PLAYER_DEATH: 'playerDeath',
    PLAYER_RESPAWN: 'playerRespawn',
    MATCH_START: 'matchStart',
    MATCH_END: 'matchEnd',
    
    // Room Management
    ROOM_JOIN: 'roomJoin',
    ROOM_LEAVE: 'roomLeave',
    ROOM_CREATE: 'roomCreate',
    ROOM_LIST: 'roomList',
    
    // Matchmaking
    QUEUE_JOIN: 'queueJoin',
    QUEUE_LEAVE: 'queueLeave',
    MATCH_FOUND: 'matchFound'
  }
};

// Export for Node.js (server-side)
if (typeof module !== 'undefined' && module.exports) {
  module.exports = GAME_CONSTANTS;
}
// Make it globally available in browser
if (typeof window !== 'undefined') {
  window.GAME_CONSTANTS = GAME_CONSTANTS;
}