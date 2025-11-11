// === SETTINGS MANAGER ===

class SettingsManager {
  constructor() {
    this.settings = this.loadSettings();
    this.setupEventListeners();
    console.log('⚙️ Settings Manager initialized');
  }

  // Default settings
  getDefaultSettings() {
    return {
      audio: {
        masterVolume: 0.7,
        sfxVolume: 0.8,
        musicVolume: 0.3,
        enabled: true
      },
      graphics: {
        quality: 'medium',
        fov: 75,
        showFps: false
      },
      controls: {
        sensitivity: 5,
        invertY: false
      }
    };
  }

  // Load settings from localStorage
  loadSettings() {
    const saved = localStorage.getItem('gameSettings');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to load settings:', e);
      }
    }
    return this.getDefaultSettings();
  }

  // Save settings to localStorage
  saveSettings() {
    try {
      localStorage.setItem('gameSettings', JSON.stringify(this.settings));
      console.log('✅ Settings saved');
      return true;
    } catch (e) {
      console.error('❌ Failed to save settings:', e);
      return false;
    }
  }

  // Apply settings to game
  applySettings() {
    // Audio settings
    if (window.audioManager) {
      audioManager.setMasterVolume(this.settings.audio.masterVolume);
      audioManager.setSFXVolume(this.settings.audio.sfxVolume);
      audioManager.setMusicVolume(this.settings.audio.musicVolume);
      
      if (!this.settings.audio.enabled) {
        audioManager.stopBackgroundMusic();
      }
    }

    // Graphics settings
    if (window.gameInstance && gameInstance.camera) {
      gameInstance.camera.fov = this.settings.graphics.fov;
      gameInstance.camera.updateProjectionMatrix();
    }

    // FPS counter
    if (this.settings.graphics.showFps) {
      this.showFpsCounter();
    } else {
      this.hideFpsCounter();
    }

    console.log('✅ Settings applied');
  }

  // Setup event listeners for settings UI
  setupEventListeners() {
    // Wait for DOM to be ready
    document.addEventListener('DOMContentLoaded', () => {
      this.bindUIElements();
    });
  }

  bindUIElements() {
    // Master Volume
    const masterSlider = document.getElementById('masterVolumeSlider');
    const masterValue = document.getElementById('masterVolumeValue');
    if (masterSlider && masterValue) {
      masterSlider.value = this.settings.audio.masterVolume * 100;
      masterValue.textContent = Math.round(this.settings.audio.masterVolume * 100) + '%';
      
      masterSlider.addEventListener('input', (e) => {
        const value = e.target.value / 100;
        this.settings.audio.masterVolume = value;
        masterValue.textContent = Math.round(value * 100) + '%';
        if (window.audioManager) {
          audioManager.setMasterVolume(value);
        }
      });
    }

    // SFX Volume
    const sfxSlider = document.getElementById('sfxVolumeSlider');
    const sfxValue = document.getElementById('sfxVolumeValue');
    if (sfxSlider && sfxValue) {
      sfxSlider.value = this.settings.audio.sfxVolume * 100;
      sfxValue.textContent = Math.round(this.settings.audio.sfxVolume * 100) + '%';
      
      sfxSlider.addEventListener('input', (e) => {
        const value = e.target.value / 100;
        this.settings.audio.sfxVolume = value;
        sfxValue.textContent = Math.round(value * 100) + '%';
        if (window.audioManager) {
          audioManager.setSFXVolume(value);
        }
      });
    }

    // Music Volume
    const musicSlider = document.getElementById('musicVolumeSlider');
    const musicValue = document.getElementById('musicVolumeValue');
    if (musicSlider && musicValue) {
      musicSlider.value = this.settings.audio.musicVolume * 100;
      musicValue.textContent = Math.round(this.settings.audio.musicVolume * 100) + '%';
      
      musicSlider.addEventListener('input', (e) => {
        const value = e.target.value / 100;
        this.settings.audio.musicVolume = value;
        musicValue.textContent = Math.round(value * 100) + '%';
        if (window.audioManager) {
          audioManager.setMusicVolume(value);
        }
      });
    }

    // Audio Toggle
    const audioToggle = document.getElementById('audioToggle');
    if (audioToggle) {
      audioToggle.checked = this.settings.audio.enabled;
      audioToggle.addEventListener('change', (e) => {
        this.settings.audio.enabled = e.target.checked;
        if (window.audioManager) {
          if (e.target.checked) {
            audioManager.enabled = true;
            audioManager.startBackgroundMusic();
          } else {
            audioManager.stopBackgroundMusic();
            audioManager.enabled = false;
          }
        }
      });
    }

    // Graphics Quality
    const qualitySelect = document.getElementById('graphicsQuality');
    if (qualitySelect) {
      qualitySelect.value = this.settings.graphics.quality;
      qualitySelect.addEventListener('change', (e) => {
        this.settings.graphics.quality = e.target.value;
        this.applyGraphicsQuality(e.target.value);
      });
    }

    // FOV
    const fovSlider = document.getElementById('fovSlider');
    const fovValue = document.getElementById('fovValue');
    if (fovSlider && fovValue) {
      fovSlider.value = this.settings.graphics.fov;
      fovValue.textContent = this.settings.graphics.fov + '°';
      
      fovSlider.addEventListener('input', (e) => {
        const value = parseInt(e.target.value);
        this.settings.graphics.fov = value;
        fovValue.textContent = value + '°';
        
        if (window.gameInstance && gameInstance.camera) {
          gameInstance.camera.fov = value;
          gameInstance.camera.updateProjectionMatrix();
        }
      });
    }

    // Show FPS
    const fpsToggle = document.getElementById('showFpsToggle');
    if (fpsToggle) {
      fpsToggle.checked = this.settings.graphics.showFps;
      fpsToggle.addEventListener('change', (e) => {
        this.settings.graphics.showFps = e.target.checked;
        if (e.target.checked) {
          this.showFpsCounter();
        } else {
          this.hideFpsCounter();
        }
      });
    }

    // Mouse Sensitivity
    const sensitivitySlider = document.getElementById('sensitivitySlider');
    const sensitivityValue = document.getElementById('sensitivityValue');
    if (sensitivitySlider && sensitivityValue) {
      sensitivitySlider.value = this.settings.controls.sensitivity;
      sensitivityValue.textContent = this.settings.controls.sensitivity;
      
      sensitivitySlider.addEventListener('input', (e) => {
        const value = parseInt(e.target.value);
        this.settings.controls.sensitivity = value;
        sensitivityValue.textContent = value;
      });
    }

    // Invert Y
    const invertYToggle = document.getElementById('invertYToggle');
    if (invertYToggle) {
      invertYToggle.checked = this.settings.controls.invertY;
      invertYToggle.addEventListener('change', (e) => {
        this.settings.controls.invertY = e.target.checked;
      });
    }

    // Reset Button
    const resetBtn = document.getElementById('resetSettingsBtn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (confirm('Reset all settings to default?')) {
          this.resetSettings();
        }
      });
    }

    // Save Button
    const saveBtn = document.getElementById('saveSettingsBtn');
    if (saveBtn) {
      saveBtn.addEventListener('click', () => {
        this.saveSettings();
        this.applySettings();
        ScreenManager.showScreen('mainMenu');
        if (window.uiManager) {
          uiManager.showNotification('Settings saved!', 'success');
        }
      });
    }
  }

  // Apply graphics quality
  applyGraphicsQuality(quality) {
    if (!window.gameInstance || !gameInstance.renderer) return;

    const settings = {
      low: { pixelRatio: 1, shadows: false, antialias: false },
      medium: { pixelRatio: 1.25, shadows: true, antialias: false },
      high: { pixelRatio: 1.5, shadows: true, antialias: true }
    };

    const config = settings[quality];
    if (config) {
      gameInstance.renderer.setPixelRatio(Math.min(window.devicePixelRatio, config.pixelRatio));
      gameInstance.renderer.shadowMap.enabled = config.shadows;
      console.log(`Graphics quality set to: ${quality}`);
    }
  }

  // Show FPS counter
  showFpsCounter() {
    if (document.getElementById('fpsCounter')) return;

    const fpsCounter = document.createElement('div');
    fpsCounter.id = 'fpsCounter';
    fpsCounter.style.cssText = `
      position: fixed;
      top: 10px;
      right: 10px;
      background: rgba(0, 0, 0, 0.7);
      color: #00ff88;
      padding: 5px 10px;
      border-radius: 5px;
      font-family: monospace;
      font-size: 14px;
      z-index: 10000;
      pointer-events: none;
    `;
    fpsCounter.textContent = 'FPS: --';
    document.body.appendChild(fpsCounter);

    let lastTime = performance.now();
    let frames = 0;

    const updateFPS = () => {
      frames++;
      const now = performance.now();
      if (now >= lastTime + 1000) {
        fpsCounter.textContent = `FPS: ${frames}`;
        frames = 0;
        lastTime = now;
      }
      if (this.settings.graphics.showFps) {
        requestAnimationFrame(updateFPS);
      }
    };

    updateFPS();
  }

  // Hide FPS counter
  hideFpsCounter() {
    const fpsCounter = document.getElementById('fpsCounter');
    if (fpsCounter) {
      fpsCounter.remove();
    }
  }

  // Reset to default settings
  resetSettings() {
    this.settings = this.getDefaultSettings();
    this.bindUIElements();
    this.applySettings();
    this.saveSettings();
    if (window.uiManager) {
      uiManager.showNotification('Settings reset to default', 'info');
    }
  }

  // Get mouse sensitivity multiplier
  getSensitivityMultiplier() {
    return this.settings.controls.sensitivity / 5; // Normalize to 1.0 at default
  }

  // Check if Y-axis is inverted
  isYInverted() {
    return this.settings.controls.invertY;
  }
}

// Create global settings manager
window.settingsManager = new SettingsManager();
var settingsManager = window.settingsManager;

console.log('⚙️ settings.js loaded');