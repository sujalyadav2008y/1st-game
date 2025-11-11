// === FIREBASE AUTHENTICATION & DATABASE ===

console.log('📦 Loading auth.js...');

// Check if Firebase is loaded
if (typeof firebase === 'undefined') {
  console.error('❌ Firebase library not loaded! Make sure Firebase scripts are loaded before auth.js');
  alert('Firebase library not loaded. Check your internet connection and refresh the page.');
}

// Firebase configuration (Replace with your Firebase project config)
window.firebaseConfig = {
  apiKey: "AIzaSyBoKF1IdcJ0TLmm_Q2FM8espIcisrcSt_8",
  authDomain: "indigame-99647.firebaseapp.com",
  databaseURL: "https://indigame-99647-default-rtdb.asia-southeast1.firebasedatabase.app/",
  projectId: "indigame-99647",
  storageBucket: "indigame-99647.firebasestorage.app",
  messagingSenderId: "725837623113",
  appId: "1:725837623113:web:e0a7f26a1b203127a5f498"
};

console.log('🔧 Firebase config loaded');

// Initialize Firebase
window.firebaseApp = null;
window.auth = null;
window.database = null;

try {
  console.log('🔄 Initializing Firebase...');
  window.firebaseApp = firebase.initializeApp(window.firebaseConfig);
  window.auth = firebase.auth();
  window.database = firebase.database();
  console.log('✅ Firebase initialized successfully');
  console.log('Auth object:', window.auth);
} catch (error) {
  console.error('❌ Firebase initialization failed:', error);
  console.error('Error code:', error.code);
  console.error('Error message:', error.message);
  
  if (error.code === 'app/duplicate-app') {
    console.log('⚠️ Firebase already initialized, using existing instance');
    window.firebaseApp = firebase.app();
    window.auth = firebase.auth();
    window.database = firebase.database();
  }
}

// Auth Manager Class
class AuthManager {
  constructor() {
    this.currentUser = null;
    this.playerData = null;
    console.log('🔧 AuthManager constructor called');
  }

  // Anonymous login
  async login(playerName) {
    console.log('🔐 Attempting login for:', playerName);
    
    if (!window.auth) {
      console.error('❌ window.auth is null');
      throw new Error('Firebase Auth not initialized. Please refresh the page.');
    }
    
    try {
      console.log('📡 Calling signInAnonymously...');
      
      // Sign in anonymously
      const userCredential = await window.auth.signInAnonymously();
      this.currentUser = userCredential.user;
      
      console.log('✅ Anonymous auth successful, UID:', this.currentUser.uid);
      
      // Check if player data exists
      const snapshot = await window.database.ref(`players/${this.currentUser.uid}`).once('value');
      
      if (snapshot.exists()) {
        // Load existing player data
        this.playerData = snapshot.val();
        this.playerData.name = playerName; // Update name
        await this.savePlayerData();
        console.log('✅ Loaded existing player data');
      } else {
        // Create new player data
        this.playerData = {
          uid: this.currentUser.uid,
          name: playerName,
          xp: 0,
          rp: 0,
          rankTier: 'Bronze I',
          wins: 0,
          losses: 0,
          kills: 0,
          deaths: 0,
          kdRatio: 0,
          gamesPlayed: 0,
          createdAt: Date.now(),
          lastLogin: Date.now()
        };
        await this.savePlayerData();
        console.log('✅ Created new player data');
      }
      
      // Update last login
      this.playerData.lastLogin = Date.now();
      await this.savePlayerData();
      
      return this.playerData;
    } catch (error) {
      console.error('❌ Login error:', error);
      console.error('Error code:', error.code);
      console.error('Error message:', error.message);
      
      // Provide helpful error messages
      if (error.code === 'auth/operation-not-allowed') {
        throw new Error('Anonymous authentication is not enabled in Firebase Console. Go to Authentication > Sign-in method > Enable Anonymous.');
      } else if (error.code === 'auth/invalid-api-key') {
        throw new Error('Invalid Firebase API key. Please check your configuration in auth.js');
      } else if (error.code === 'auth/network-request-failed') {
        throw new Error('Network error. Please check your internet connection.');
      }
      
      throw error;
    }
  }

  // Save player data to Firebase
  async savePlayerData() {
    if (!this.currentUser || !this.playerData) return;
    
    try {
      await window.database.ref(`players/${this.currentUser.uid}`).set(this.playerData);
      console.log('💾 Player data saved');
    } catch (error) {
      console.error('❌ Save error:', error);
    }
  }

  // Update player stats after match
  async updateStats(matchData) {
    if (!this.playerData) return;
    
    const { kills, deaths, won, isRanked } = matchData;
    
    // Update kills/deaths
    this.playerData.kills += kills;
    this.playerData.deaths += deaths;
    this.playerData.kdRatio = this.playerData.deaths > 0 
      ? (this.playerData.kills / this.playerData.deaths).toFixed(2)
      : this.playerData.kills.toFixed(2);
    
    // Update wins/losses
    if (won) {
      this.playerData.wins++;
      this.playerData.xp += GAME_CONSTANTS.REWARDS.WIN.xp;
      if (isRanked) {
        this.playerData.rp += GAME_CONSTANTS.REWARDS.WIN.rp;
      }
    } else {
      this.playerData.losses++;
      this.playerData.xp += GAME_CONSTANTS.REWARDS.LOSS.xp;
      if (isRanked) {
        this.playerData.rp = Math.max(0, this.playerData.rp + GAME_CONSTANTS.REWARDS.LOSS.rp);
      }
    }
    
    // Add kill XP/RP
    this.playerData.xp += kills * GAME_CONSTANTS.REWARDS.KILL.xp;
    if (isRanked) {
      this.playerData.rp += kills * GAME_CONSTANTS.REWARDS.KILL.rp;
    }
    
    // Update rank tier
    this.updateRankTier();
    
    this.playerData.gamesPlayed++;
    
    await this.savePlayerData();
  }

  // Update rank tier based on RP
  updateRankTier() {
    const ranks = GAME_CONSTANTS.RANKS;
    let newRank = ranks[0];
    
    for (let i = ranks.length - 1; i >= 0; i--) {
      if (this.playerData.rp >= ranks[i].rpRequired) {
        newRank = ranks[i];
        break;
      }
    }
    
    this.playerData.rankTier = newRank.tier;
  }

  // Get leaderboard data
  async getLeaderboard(sortBy = 'rp', limit = 100) {
    try {
      const snapshot = await window.database.ref('players')
        .orderByChild(sortBy)
        .limitToLast(limit)
        .once('value');
      
      const players = [];
      snapshot.forEach(child => {
        players.push(child.val());
      });
      
      // Sort descending
      players.reverse();
      
      return players;
    } catch (error) {
      console.error('Leaderboard error:', error);
      return [];
    }
  }

  // Logout
  async logout() {
    try {
      await window.auth.signOut();
      this.currentUser = null;
      this.playerData = null;
    } catch (error) {
      console.error('Logout error:', error);
    }
  }
}

// Create global auth manager instance
console.log('🔧 Creating AuthManager instance...');
window.authManager = new AuthManager();
console.log('✅ AuthManager created:', typeof window.authManager);

// Also create shorthand references
var authManager = window.authManager;
var auth = window.auth;
var database = window.database;

console.log('📦 auth.js loaded successfully');