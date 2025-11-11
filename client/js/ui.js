// === UI HELPER FUNCTIONS ===

class UIManager {
  constructor() {
    this.notifications = [];
    this.setupNotificationSystem();
  }

  // Setup notification container
  setupNotificationSystem() {
    const container = document.createElement('div');
    container.id = 'notificationContainer';
    container.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      z-index: 9999;
      display: flex;
      flex-direction: column;
      gap: 10px;
      pointer-events: none;
    `;
    document.body.appendChild(container);
  }

  // Show notification
  showNotification(message, type = 'info', duration = 3000) {
    const container = document.getElementById('notificationContainer');
    if (!container) return;

    const colors = {
      info: '#00d9ff',
      success: '#00ff88',
      warning: '#ffaa00',
      error: '#ff4655'
    };

    const notification = document.createElement('div');
    notification.style.cssText = `
      background: rgba(10, 14, 39, 0.95);
      border-left: 4px solid ${colors[type]};
      padding: 15px 20px;
      border-radius: 8px;
      color: white;
      font-size: 14px;
      min-width: 250px;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.5);
      animation: slideInRight 0.3s ease;
      pointer-events: auto;
    `;
    notification.textContent = message;

    container.appendChild(notification);

    // Auto remove
    setTimeout(() => {
      notification.style.animation = 'slideOutRight 0.3s ease';
      setTimeout(() => {
        container.removeChild(notification);
      }, 300);
    }, duration);
  }

  // Update scoreboard
  updateScoreboard(players) {
    const tbody = document.getElementById('scoreboardBody');
    tbody.innerHTML = '';

    const sortedPlayers = Array.from(players.values()).sort((a, b) => b.score - a.score);

    sortedPlayers.forEach(player => {
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${this.escapeHtml(player.name)}</td>
        <td>${player.kills}</td>
        <td>${player.deaths}</td>
        <td>${player.score}</td>
      `;
      tbody.appendChild(row);
    });
  }

  // Add kill to kill feed
  addKillFeed(killerName, victimName, weaponName) {
    const killFeed = document.getElementById('killFeed');
    const killItem = document.createElement('div');
    killItem.className = 'kill-item';
    killItem.innerHTML = `
      <span style="color: #ff4655; font-weight: bold;">${this.escapeHtml(killerName)}</span>
      <span style="color: #8892b0;"> ${weaponName} </span>
      <span style="color: #00d9ff; font-weight: bold;">${this.escapeHtml(victimName)}</span>
    `;

    killFeed.insertBefore(killItem, killFeed.firstChild);

    // Remove after 5 seconds
    setTimeout(() => {
      killItem.style.opacity = '0';
      setTimeout(() => killItem.remove(), 300);
    }, 5000);

    // Keep only last 5 kills
    while (killFeed.children.length > 5) {
      killFeed.removeChild(killFeed.lastChild);
    }
  }

  // Update minimap
  updateMinimap(localPlayer, players, mapSize) {
    const canvas = document.getElementById('minimapCanvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw background
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw grid
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1;
    for (let i = 0; i < canvas.width; i += 30) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, canvas.height);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(canvas.width, i);
      ctx.stroke();
    }

    const scale = canvas.width / mapSize;

    // Draw other players
    players.forEach(player => {
      if (!player.isAlive) return;

      const x = (player.mesh.position.x + mapSize / 2) * scale;
      const z = (player.mesh.position.z + mapSize / 2) * scale;

      ctx.fillStyle = '#ff4655';
      ctx.beginPath();
      ctx.arc(x, z, 4, 0, Math.PI * 2);
      ctx.fill();
    });

    // Draw local player (always center)
    if (localPlayer) {
      const x = (localPlayer.position.x + mapSize / 2) * scale;
      const z = (localPlayer.position.z + mapSize / 2) * scale;

      ctx.fillStyle = '#00ff88';
      ctx.beginPath();
      ctx.arc(x, z, 5, 0, Math.PI * 2);
      ctx.fill();

      // Draw direction indicator
      ctx.strokeStyle = '#00ff88';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, z);
      const dirX = x + Math.sin(localPlayer.rotation.y) * 10;
      const dirZ = z + Math.cos(localPlayer.rotation.y) * 10;
      ctx.lineTo(dirX, dirZ);
      ctx.stroke();
    }
  }

  // Show damage indicator
  showDamageIndicator(direction) {
    const indicator = document.createElement('div');
    indicator.style.cssText = `
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: 100%;
      height: 100%;
      pointer-events: none;
      z-index: 99;
    `;

    const angle = Math.atan2(direction.x, direction.z);
    indicator.innerHTML = `
      <div style="
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%) rotate(${angle}rad);
        width: 200px;
        height: 200px;
        border: 3px solid rgba(255, 70, 85, 0.8);
        border-radius: 50%;
        animation: damageFlash 0.5s ease-out;
      "></div>
    `;

    document.body.appendChild(indicator);
    setTimeout(() => indicator.remove(), 500);
  }

  // Show hit marker
  showHitMarker() {
    const hitMarker = document.createElement('div');
    hitMarker.style.cssText = `
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: 30px;
      height: 30px;
      pointer-events: none;
      z-index: 100;
    `;
    hitMarker.innerHTML = `
      <div style="
        width: 100%;
        height: 100%;
        position: relative;
      ">
        <div style="position: absolute; top: 50%; left: 0; width: 100%; height: 2px; background: white; transform: translateY(-50%);"></div>
        <div style="position: absolute; left: 50%; top: 0; height: 100%; width: 2px; background: white; transform: translateX(-50%);"></div>
      </div>
    `;

    document.body.appendChild(hitMarker);
    setTimeout(() => hitMarker.remove(), 200);
  }

  // Show match timer
  updateMatchTimer(timeRemaining) {
    let timerElement = document.getElementById('matchTimer');
    
    if (!timerElement) {
      timerElement = document.createElement('div');
      timerElement.id = 'matchTimer';
      timerElement.style.cssText = `
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        background: rgba(0, 0, 0, 0.7);
        padding: 10px 30px;
        border-radius: 8px;
        border: 2px solid #00d9ff;
        font-size: 1.5rem;
        font-weight: bold;
        color: white;
        text-align: center;
        z-index: 100;
      `;
      document.getElementById('gameHUD').appendChild(timerElement);
    }

    const minutes = Math.floor(timeRemaining / 60000);
    const seconds = Math.floor((timeRemaining % 60000) / 1000);
    timerElement.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;

    // Change color when time is running out
    if (timeRemaining < 60000) {
      timerElement.style.borderColor = '#ff4655';
      timerElement.style.color = '#ff4655';
    }
  }

  // Escape HTML
  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  // Show loading overlay
  showLoading(message = 'Loading...') {
    let overlay = document.getElementById('loadingOverlay');
    
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'loadingOverlay';
      overlay.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.8);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 10000;
      `;
      document.body.appendChild(overlay);
    }

    overlay.innerHTML = `
      <div style="text-align: center;">
        <div style="
          width: 50px;
          height: 50px;
          border: 4px solid rgba(255, 255, 255, 0.3);
          border-top-color: #00d9ff;
          border-radius: 50%;
          animation: spin 1s linear infinite;
          margin: 0 auto 20px;
        "></div>
        <p style="color: white; font-size: 1.2rem;">${message}</p>
      </div>
    `;
  }

  // Hide loading overlay
  hideLoading() {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) {
      overlay.remove();
    }
  }
}

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
  @keyframes slideInRight {
    from {
      transform: translateX(100%);
      opacity: 0;
    }
    to {
      transform: translateX(0);
      opacity: 1;
    }
  }

  @keyframes slideOutRight {
    from {
      transform: translateX(0);
      opacity: 1;
    }
    to {
      transform: translateX(100%);
      opacity: 0;
    }
  }

  @keyframes damageFlash {
    0%, 100% {
      opacity: 0;
    }
    50% {
      opacity: 1;
    }
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
`;
document.head.appendChild(style);

// Create global UI manager instance
var uiManager = new UIManager();

// Make sure it's globally accessible
if (typeof window !== 'undefined') {
  window.uiManager = uiManager;
}