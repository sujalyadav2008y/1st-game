// === MAIN GAME INITIALIZATION ===

// Global game state
const GameState = {
  isLoading: true,
  isLoggedIn: false,
  inGame: false,
  currentScreen: 'loading',
  serverConnected: false,
  assets: {
    loaded: 0,
    total: 10
  }
};

// Screen management
class ScreenManager {
  static showScreen(screenId) {
    // Hide all screens
    document.querySelectorAll('.screen').forEach(screen => {
      screen.classList.remove('active');
    });
    
    // Show target screen
    const targetScreen = document.getElementById(screenId);
    if (targetScreen) {
      targetScreen.classList.add('active');
      GameState.currentScreen = screenId;
    }
  }
  
  static hideAllScreens() {
    document.querySelectorAll('.screen').forEach(screen => {
      screen.classList.remove('active');
    });
  }
}

// Asset loader
class AssetLoader {
  constructor() {
    this.progressBar = document.getElementById('loadingProgress');
    this.loadingText = document.getElementById('loadingText');
  }
  
  updateProgress(loaded, total, message) {
    const percentage = (loaded / total) * 100;
    this.progressBar.style.width = `${percentage}%`;
    this.loadingText.textContent = message || `Loading... ${Math.round(percentage)}%`;
    GameState.assets.loaded = loaded;
    GameState.assets.total = total;
  }
  
  async loadAssets() {
    // Simulate asset loading (in production, load actual textures/sounds)
    const assets = [
      'Three.js Engine',
      'Game Physics',
      'Weapon Models',
      'Map Textures',
      'Sound Effects',
      'UI Elements',
      'Player Models',
      'Network Module',
      'Firebase Connection',
      'Game Constants'
    ];
    
    for (let i = 0; i < assets.length; i++) {
      await this.delay(300);
      this.updateProgress(i + 1, assets.length, `Loading ${assets[i]}...`);
    }
  }
  
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Initialize game
async function initializeGame() {
  console.log('🎮 Initializing Project V-Lite...');
  
  const loader = new AssetLoader();
  
  try {
    // Load assets
    await loader.loadAssets();
    
    // Initialize network connection (will be created in network.js)
    loader.updateProgress(GameState.assets.total, GameState.assets.total, 'Connecting to server...');
    await networkManager.connect();
    
    GameState.isLoading = false;
    loader.updateProgress(GameState.assets.total, GameState.assets.total, 'Ready!');
    
    // Wait a moment then show login screen
    await loader.delay(500);
    ScreenManager.showScreen('loginScreen');
    
    console.log('✅ Game initialized successfully');
  } catch (error) {
    console.error('❌ Failed to initialize game:', error);
    loader.loadingText.textContent = 'Error loading game. Please refresh.';
  }
}

// Login handler
function handleLogin() {
  console.log('🔐 Login button clicked');
  
  const playerName = document.getElementById('playerName').value.trim();
  
  if (!playerName || playerName.length < 2) {
    alert('Please enter a valid name (at least 2 characters)');
    return;
  }

  // Check if authManager exists
  console.log('Checking authManager:', typeof window.authManager, window.authManager);
  
  if (typeof window.authManager === 'undefined' || !window.authManager) {
    console.error('❌ AuthManager not initialized');
    console.error('window.authManager:', window.authManager);
    console.error('Available on window:', Object.keys(window).filter(k => k.includes('auth')));
    alert('Authentication system not ready. Please refresh the page and check the console for errors.');
    return;
  }

  // Check if Firebase is configured
  if (!window.auth) {
    console.error('❌ Firebase Auth not initialized');
    alert('Firebase Auth is not initialized. Check console for errors.');
    return;
  }
  
  if (window.firebaseConfig && window.firebaseConfig.apiKey === "YOUR_API_KEY_HERE") {
    console.error('❌ Firebase not configured');
    alert('⚠️ Firebase is not configured!\n\nPlease update client/js/auth.js with your Firebase configuration.\n\nSee README.md for instructions.');
    return;
  }
  
  // Disable button
  const loginBtn = document.getElementById('loginBtn');
  loginBtn.disabled = true;
  loginBtn.textContent = 'LOGGING IN...';
  
  console.log('🚀 Starting login process...');
  
  // Perform login
  window.authManager.login(playerName)
    .then(playerData => {
      console.log('✅ Logged in:', playerData);
      GameState.isLoggedIn = true;
      
      // Update UI with player data
      updatePlayerUI(playerData);
      
      // Show main menu
      ScreenManager.showScreen('mainMenu');
      
      // Register player with server
      if (window.networkManager) {
        window.networkManager.registerPlayer(playerData);
      }
    })
    .catch(error => {
      console.error('❌ Login failed:', error);
      let errorMsg = 'Login failed: ' + error.message;
      
      if (error.code === 'auth/operation-not-allowed') {
        errorMsg = '⚠️ Anonymous authentication is not enabled in Firebase.\n\nGo to Firebase Console → Authentication → Sign-in method → Enable Anonymous';
      }
      
      alert(errorMsg);
      loginBtn.disabled = false;
      loginBtn.textContent = 'PLAY NOW';
    });
}

// Update player UI
function updatePlayerUI(playerData) {
  document.getElementById('playerDisplayName').textContent = playerData.name;
  document.getElementById('playerXP').textContent = playerData.xp;
  document.getElementById('playerRP').textContent = playerData.rp;
  document.getElementById('playerWins').textContent = playerData.wins;
  document.getElementById('playerKD').textContent = playerData.kdRatio;
  
  // Update rank
  const rank = GAME_CONSTANTS.RANKS.find(r => r.tier === playerData.rankTier) || GAME_CONSTANTS.RANKS[0];
  document.getElementById('rankIcon').textContent = rank.icon;
  document.getElementById('rankText').textContent = rank.tier;
}

// Setup event listeners
function setupEventListeners() {
  // Add click sound to all buttons
  document.addEventListener('click', (e) => {
    if (e.target.tagName === 'BUTTON' && window.audioManager) {
      audioManager.createClickSound();
    }
  });
  
  // Login
  document.getElementById('loginBtn').addEventListener('click', handleLogin);
  document.getElementById('playerName').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleLogin();
  });
  
  // Main menu buttons
  document.getElementById('playRankedBtn').addEventListener('click', () => {
    menuManager.startMatchmaking('ranked');
  });
  
  document.getElementById('playUnrankedBtn').addEventListener('click', () => {
    menuManager.startMatchmaking('unranked');
  });
  
  document.getElementById('playDeathmatchBtn').addEventListener('click', () => {
    menuManager.startMatchmaking('deathmatch');
  });
  
  document.getElementById('customGameBtn').addEventListener('click', () => {
    ScreenManager.showScreen('customGameMenu');
  });
  
  document.getElementById('loadoutBtn').addEventListener('click', () => {
    // TODO: Implement loadout screen
    alert('Loadout screen coming soon!');
  });
  
  document.getElementById('leaderboardBtn').addEventListener('click', () => {
    menuManager.showLeaderboard();
  });
  
  document.getElementById('settingsBtn').addEventListener('click', () => {
    ScreenManager.showScreen('settingsScreen');
  });
  
  // Custom game buttons
  document.getElementById('createRoomBtn').addEventListener('click', () => {
    document.getElementById('roomCreation').classList.remove('hidden');
    document.getElementById('roomJoin').classList.add('hidden');
  });
  
  document.getElementById('joinRoomBtn').addEventListener('click', () => {
    document.getElementById('roomJoin').classList.remove('hidden');
    document.getElementById('roomCreation').classList.add('hidden');
  });
  
  document.getElementById('confirmCreateBtn').addEventListener('click', () => {
    menuManager.createCustomRoom();
  });
  
  document.getElementById('confirmJoinBtn').addEventListener('click', () => {
    menuManager.joinCustomRoom();
  });
  
  document.getElementById('backFromCustomBtn').addEventListener('click', () => {
    ScreenManager.showScreen('mainMenu');
  });
  
  document.getElementById('backFromLeaderboardBtn').addEventListener('click', () => {
    ScreenManager.showScreen('mainMenu');
  });
  
  // In-game ESC menu
  document.getElementById('resumeBtn').addEventListener('click', () => {
    if (gameInstance) gameInstance.togglePause();
  });
  
  document.getElementById('leaveGameBtn').addEventListener('click', () => {
    if (gameInstance) gameInstance.leaveGame();
  });
  
  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if (GameState.inGame) {
      if (e.key === 'Escape') {
        if (gameInstance) gameInstance.togglePause();
      } else if (e.key === 'Tab') {
        e.preventDefault();
        document.getElementById('scoreboard').classList.remove('hidden');
      }
    }
  });
  
  document.addEventListener('keyup', (e) => {
    if (GameState.inGame && e.key === 'Tab') {
      e.preventDefault();
      document.getElementById('scoreboard').classList.add('hidden');
    }
  });
  
  // Pointer lock for FPS controls
  document.getElementById('gameCanvas').addEventListener('click', () => {
    if (GameState.inGame && !document.pointerLockElement) {
      document.getElementById('gameCanvas').requestPointerLock();
    }
  });
}

// Start the game when page loads
window.addEventListener('DOMContentLoaded', () => {
  console.log('🚀 Project V-Lite Loading...');
  console.log('Checking dependencies:');
  console.log('- THREE:', typeof THREE !== 'undefined' ? '✅' : '❌');
  console.log('- io (Socket.io):', typeof io !== 'undefined' ? '✅' : '❌');
  console.log('- firebase:', typeof firebase !== 'undefined' ? '✅' : '❌');
  console.log('- GAME_CONSTANTS:', typeof GAME_CONSTANTS !== 'undefined' ? '✅' : '❌');
  console.log('- authManager:', typeof window.authManager !== 'undefined' ? '✅' : '❌');
  console.log('- networkManager:', typeof window.networkManager !== 'undefined' ? '✅' : '❌');
  
  setupEventListeners();
  initializeGame();
});

// Prevent accidental page close during game
window.addEventListener('beforeunload', (e) => {
  if (GameState.inGame) {
    e.preventDefault();
    e.returnValue = '';
  }
});