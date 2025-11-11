// === AUDIO SYSTEM ===

class AudioManager {
  constructor() {
    this.sounds = new Map();
    this.music = null;
    this.masterVolume = 0.7;
    this.sfxVolume = 0.8;
    this.musicVolume = 0.3;
    this.enabled = true;
    
    // Audio context for web audio API
    this.audioContext = null;
    
    console.log('🔊 Audio Manager initialized');
  }

  // Initialize audio context (must be called after user interaction)
  init() {
    if (this.audioContext) return;
    
    try {
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
      console.log('✅ Audio context created');
    } catch (error) {
      console.error('❌ Audio context creation failed:', error);
    }
  }

  // Create procedural sound effects (since we don't have audio files)
  createGunshot(weaponType) {
    if (!this.enabled || !this.audioContext) return;
    
    const ctx = this.audioContext;
    const now = ctx.currentTime;
    
    // Create oscillator for gunshot
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    // Different sounds for different weapons
    const configs = {
      shotgun: { freq: 80, decay: 0.3 },
      assault: { freq: 150, decay: 0.15 },
      smg: { freq: 200, decay: 0.08 },
      sniper: { freq: 100, decay: 0.4 },
      revolver: { freq: 120, decay: 0.25 }
    };
    
    const config = configs[weaponType] || configs.assault;
    
    // White noise for gunshot
    oscillator.type = 'sawtooth';
    oscillator.frequency.setValueAtTime(config.freq, now);
    oscillator.frequency.exponentialRampToValueAtTime(40, now + config.decay);
    
    // Envelope
    gainNode.gain.setValueAtTime(this.sfxVolume * this.masterVolume, now);
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + config.decay);
    
    oscillator.start(now);
    oscillator.stop(now + config.decay);
  }

  // Reload sound
  createReloadSound() {
    if (!this.enabled || !this.audioContext) return;
    
    const ctx = this.audioContext;
    const now = ctx.currentTime;
    
    // Click sound for reload
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    oscillator.type = 'square';
    oscillator.frequency.setValueAtTime(800, now);
    oscillator.frequency.setValueAtTime(400, now + 0.05);
    
    gainNode.gain.setValueAtTime(this.sfxVolume * this.masterVolume * 0.3, now);
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
    
    oscillator.start(now);
    oscillator.stop(now + 0.1);
  }

  // Footstep sound
  createFootstep() {
    if (!this.enabled || !this.audioContext) return;
    
    const ctx = this.audioContext;
    const now = ctx.currentTime;
    
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(100, now);
    
    gainNode.gain.setValueAtTime(this.sfxVolume * this.masterVolume * 0.1, now);
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
    
    oscillator.start(now);
    oscillator.stop(now + 0.1);
  }

  // Hit marker sound (ding)
  createHitSound() {
    if (!this.enabled || !this.audioContext) return;
    
    const ctx = this.audioContext;
    const now = ctx.currentTime;
    
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(1200, now);
    oscillator.frequency.exponentialRampToValueAtTime(800, now + 0.1);
    
    gainNode.gain.setValueAtTime(this.sfxVolume * this.masterVolume * 0.4, now);
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
    
    oscillator.start(now);
    oscillator.stop(now + 0.1);
  }

  // Kill sound
  createKillSound() {
    if (!this.enabled || !this.audioContext) return;
    
    const ctx = this.audioContext;
    const now = ctx.currentTime;
    
    // Play a sequence of tones
    [0, 0.1, 0.2].forEach((delay, i) => {
      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);
      
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(800 + (i * 200), now + delay);
      
      gainNode.gain.setValueAtTime(this.sfxVolume * this.masterVolume * 0.3, now + delay);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + delay + 0.15);
      
      oscillator.start(now + delay);
      oscillator.stop(now + delay + 0.15);
    });
  }

  // Death sound
  createDeathSound() {
    if (!this.enabled || !this.audioContext) return;
    
    const ctx = this.audioContext;
    const now = ctx.currentTime;
    
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    oscillator.type = 'sawtooth';
    oscillator.frequency.setValueAtTime(400, now);
    oscillator.frequency.exponentialRampToValueAtTime(50, now + 0.5);
    
    gainNode.gain.setValueAtTime(this.sfxVolume * this.masterVolume * 0.5, now);
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.5);
    
    oscillator.start(now);
    oscillator.stop(now + 0.5);
  }

  // UI click sound
  createClickSound() {
    if (!this.enabled || !this.audioContext) return;
    
    const ctx = this.audioContext;
    const now = ctx.currentTime;
    
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(600, now);
    
    gainNode.gain.setValueAtTime(this.sfxVolume * this.masterVolume * 0.2, now);
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.05);
    
    oscillator.start(now);
    oscillator.stop(now + 0.05);
  }

  // Background music (procedural ambient)
  startBackgroundMusic() {
    if (!this.enabled || !this.audioContext || this.music) return;
    
    const ctx = this.audioContext;
    
    // Create ambient pad sound
    const oscillator1 = ctx.createOscillator();
    const oscillator2 = ctx.createOscillator();
    const gainNode = ctx.createGain();
    
    oscillator1.connect(gainNode);
    oscillator2.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    oscillator1.type = 'sine';
    oscillator2.type = 'sine';
    
    oscillator1.frequency.value = 110; // A2
    oscillator2.frequency.value = 165; // E3
    
    gainNode.gain.value = this.musicVolume * this.masterVolume * 0.05;
    
    oscillator1.start();
    oscillator2.start();
    
    this.music = { oscillator1, oscillator2, gainNode };
    
    console.log('🎵 Background music started');
  }

  // Stop background music
  stopBackgroundMusic() {
    if (this.music) {
      this.music.oscillator1.stop();
      this.music.oscillator2.stop();
      this.music = null;
      console.log('🎵 Background music stopped');
    }
  }

  // Set volumes
  setMasterVolume(volume) {
    this.masterVolume = Math.max(0, Math.min(1, volume));
    if (this.music) {
      this.music.gainNode.gain.value = this.musicVolume * this.masterVolume * 0.05;
    }
  }

  setSFXVolume(volume) {
    this.sfxVolume = Math.max(0, Math.min(1, volume));
  }

  setMusicVolume(volume) {
    this.musicVolume = Math.max(0, Math.min(1, volume));
    if (this.music) {
      this.music.gainNode.gain.value = this.musicVolume * this.masterVolume * 0.05;
    }
  }

  // Toggle audio
  toggleAudio() {
    this.enabled = !this.enabled;
    if (!this.enabled) {
      this.stopBackgroundMusic();
    }
    return this.enabled;
  }

  // Play weapon sound based on weapon type
  playWeaponSound(weaponId) {
    const weaponTypes = {
      'boomer-12': 'shotgun',
      'v-rifle': 'assault',
      'blitz-9': 'smg',
      'spectra-one': 'sniper',
      'iron-six': 'revolver'
    };
    
    const type = weaponTypes[weaponId] || 'assault';
    this.createGunshot(type);
  }
}

// Create global audio manager
window.audioManager = new AudioManager();
var audioManager = window.audioManager;

console.log('🔊 audio.js loaded');