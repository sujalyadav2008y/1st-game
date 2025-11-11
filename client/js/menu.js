// === MENU MANAGER ===

class MenuManager {
  constructor() {
    this.searchingForMatch = false;
    this.currentGameMode = null;
  }

  // Start matchmaking
  startMatchmaking(gameMode) {
    if (this.searchingForMatch) {
      console.log('Already searching for match');
      return;
    }

    this.searchingForMatch = true;
    this.currentGameMode = gameMode;

    // Show searching UI (you can add a modal here)
    const btn = document.querySelector(`.${gameMode}-btn`);
    if (btn) {
      btn.textContent = '🔍 SEARCHING...';
      btn.disabled = true;
    }

    // Join queue
    networkManager.joinQueue(gameMode);

    console.log(`Started matchmaking for ${gameMode}`);

    // Add cancel button functionality
    setTimeout(() => {
      if (this.searchingForMatch && btn) {
        // Create cancel option
        const cancelDiv = document.createElement('div');
        cancelDiv.style.cssText = 'position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); background: rgba(0,0,0,0.9); padding: 40px; border-radius: 15px; text-align: center; z-index: 10000;';
        cancelDiv.innerHTML = `
          <h2 style="color: #00d9ff; margin-bottom: 20px;">🔍 Searching for ${gameMode.toUpperCase()} match...</h2>
          <p style="color: #8892b0; margin-bottom: 30px;">Please wait while we find players</p>
          <button id="cancelSearchBtn" class="btn-secondary">CANCEL</button>
        `;
        document.body.appendChild(cancelDiv);

        document.getElementById('cancelSearchBtn').addEventListener('click', () => {
          this.cancelMatchmaking();
          cancelDiv.remove();
        });
      }
    }, 100);
  }

  // Cancel matchmaking
  cancelMatchmaking() {
    if (!this.searchingForMatch) return;

    this.searchingForMatch = false;
    networkManager.leaveQueue();

    // Reset button
    const btns = document.querySelectorAll('.menu-btn');
    btns.forEach(btn => {
      btn.disabled = false;
      if (btn.classList.contains('ranked-btn')) {
        btn.querySelector('.btn-label').textContent = 'RANKED';
      } else if (btn.classList.contains('casual-btn')) {
        btn.querySelector('.btn-label').textContent = 'UNRANKED';
      } else if (btn.classList.contains('deathmatch-btn')) {
        btn.querySelector('.btn-label').textContent = 'DEATHMATCH';
      }
    });

    console.log('Matchmaking cancelled');
  }

  // Create custom room
  createCustomRoom() {
    const roomName = document.getElementById('roomName').value.trim();
    const roomPassword = document.getElementById('roomPassword').value;
    const roomMap = document.getElementById('roomMap').value;
    const maxPlayers = parseInt(document.getElementById('maxPlayers').value);

    if (!roomName || roomName.length < 3) {
      alert('Please enter a room name (at least 3 characters)');
      return;
    }

    if (maxPlayers < 2 || maxPlayers > 16) {
      alert('Max players must be between 2 and 16');
      return;
    }

    const roomData = {
      roomName,
      password: roomPassword,
      map: roomMap,
      maxPlayers
    };

    networkManager.createRoom(roomData);
  }

  // Join custom room
  joinCustomRoom() {
    const roomCode = document.getElementById('joinRoomCode').value.trim().toUpperCase();
    const password = document.getElementById('joinRoomPassword').value;

    if (!roomCode || roomCode.length !== 6) {
      alert('Please enter a valid 6-character room code');
      return;
    }

    networkManager.joinRoom(roomCode, password);
  }

  // Show leaderboard
  async showLeaderboard() {
    ScreenManager.showScreen('leaderboardScreen');

    // Load leaderboard data
    const leaderboard = await authManager.getLeaderboard('rp', 100);
    this.displayLeaderboard(leaderboard);

    // Setup filter buttons
    const filterBtns = document.querySelectorAll('.filter-btn');
    filterBtns.forEach(btn => {
      btn.addEventListener('click', async () => {
        // Update active button
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        // Load filtered data
        const sortBy = btn.dataset.filter;
        const data = await authManager.getLeaderboard(sortBy, 100);
        this.displayLeaderboard(data);
      });
    });
  }

  // Display leaderboard data
  displayLeaderboard(players) {
    const tbody = document.getElementById('leaderboardBody');
    tbody.innerHTML = '';

    if (!players || players.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6">No data available</td></tr>';
      return;
    }

    players.forEach((player, index) => {
      const rank = GAME_CONSTANTS.RANKS.find(r => r.tier === player.rankTier) || GAME_CONSTANTS.RANKS[0];
      
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${index + 1}</td>
        <td>${this.escapeHtml(player.name)}</td>
        <td>${rank.icon} ${rank.tier}</td>
        <td>${player.rp || 0}</td>
        <td>${player.wins || 0}</td>
        <td>${player.kdRatio || '0.00'}</td>
      `;
      
      tbody.appendChild(row);
    });
  }

  // Escape HTML to prevent XSS
  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  // Update player stats display
  updatePlayerDisplay(playerData) {
    if (!playerData) return;

    document.getElementById('playerDisplayName').textContent = playerData.name;
    document.getElementById('playerXP').textContent = playerData.xp;
    document.getElementById('playerRP').textContent = playerData.rp;
    document.getElementById('playerWins').textContent = playerData.wins;
    document.getElementById('playerKD').textContent = playerData.kdRatio;

    const rank = GAME_CONSTANTS.RANKS.find(r => r.tier === playerData.rankTier) || GAME_CONSTANTS.RANKS[0];
    document.getElementById('rankIcon').textContent = rank.icon;
    document.getElementById('rankText').textContent = rank.tier;
  }

  // Show post-match results
  showMatchResults(results) {
    const { won, kills, deaths, xpGained, rpChange, newRank } = results;

    // Create results modal
    const modal = document.createElement('div');
    modal.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0,0,0,0.95);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 10000;
    `;

    const resultClass = won ? 'victory' : 'defeat';
    const resultColor = won ? '#00ff88' : '#ff4655';
    const resultText = won ? '🎉 VICTORY' : '💀 DEFEAT';

    modal.innerHTML = `
      <div style="background: linear-gradient(135deg, rgba(10, 14, 39, 0.95), rgba(5, 8, 21, 0.98)); padding: 50px; border-radius: 20px; border: 3px solid ${resultColor}; text-align: center; min-width: 500px;">
        <h1 style="color: ${resultColor}; font-size: 3rem; margin-bottom: 30px;">${resultText}</h1>
        
        <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px; margin-bottom: 30px;">
          <div style="background: rgba(255,255,255,0.05); padding: 20px; border-radius: 10px;">
            <div style="color: #8892b0; margin-bottom: 10px;">KILLS</div>
            <div style="color: white; font-size: 2rem; font-weight: bold;">${kills}</div>
          </div>
          <div style="background: rgba(255,255,255,0.05); padding: 20px; border-radius: 10px;">
            <div style="color: #8892b0; margin-bottom: 10px;">DEATHS</div>
            <div style="color: white; font-size: 2rem; font-weight: bold;">${deaths}</div>
          </div>
          <div style="background: rgba(255,255,255,0.05); padding: 20px; border-radius: 10px;">
            <div style="color: #8892b0; margin-bottom: 10px;">XP GAINED</div>
            <div style="color: #ffaa00; font-size: 2rem; font-weight: bold;">+${xpGained}</div>
          </div>
          <div style="background: rgba(255,255,255,0.05); padding: 20px; border-radius: 10px;">
            <div style="color: #8892b0; margin-bottom: 10px;">RP ${rpChange >= 0 ? 'GAINED' : 'LOST'}</div>
            <div style="color: ${rpChange >= 0 ? '#00ff88' : '#ff4655'}; font-size: 2rem; font-weight: bold;">${rpChange >= 0 ? '+' : ''}${rpChange}</div>
          </div>
        </div>

        ${newRank ? `<div style="background: linear-gradient(90deg, rgba(255, 170, 0, 0.2), rgba(0, 217, 255, 0.2)); padding: 20px; border-radius: 10px; margin-bottom: 30px; border: 2px solid #ffaa00;">
          <div style="color: #ffaa00; font-size: 1.5rem; margin-bottom: 10px;">🎖️ RANK UP!</div>
          <div style="color: white; font-size: 1.8rem; font-weight: bold;">${newRank}</div>
        </div>` : ''}

        <button id="returnToMenuBtn" class="btn-primary" style="width: 100%; padding: 20px; font-size: 1.2rem;">RETURN TO MENU</button>
      </div>
    `;

    document.body.appendChild(modal);

    document.getElementById('returnToMenuBtn').addEventListener('click', () => {
      modal.remove();
      
      // Return to main menu
      document.getElementById('gameCanvas').classList.remove('active');
      document.getElementById('gameHUD').classList.add('hidden');
      ScreenManager.showScreen('mainMenu');
      GameState.inGame = false;

      // Update player display
      if (authManager.playerData) {
        this.updatePlayerDisplay(authManager.playerData);
      }

      // Clean up game instance
      if (window.gameInstance) {
        window.gameInstance.cleanup();
        window.gameInstance = null;
      }
    });
  }
}

// Create global menu manager instance
var menuManager = new MenuManager();

// Make sure it's globally accessible
if (typeof window !== 'undefined') {
  window.menuManager = menuManager;
}