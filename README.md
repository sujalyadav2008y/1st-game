# 🎮 Project V-Lite

**A lightweight, browser-based multiplayer FPS game inspired by Valorant and Fortnite.**

Built with Three.js, Socket.io, and Firebase for competitive online gameplay that runs smoothly on low-end PCs.

---

## ✨ Features

### Core Gameplay
- ✅ **Online Multiplayer** - Real-time matches with Socket.io
- ✅ **Multiple Game Modes** - Ranked, Unranked, Deathmatch, Custom Rooms
- ✅ **5 Unique Weapons** - Shotgun, Rifle, SMG, Sniper, Revolver
- ✅ **3 Maps** - Neon Arena, Sunset Port, Crimson Valley
- ✅ **Competitive Ranking** - 18 rank tiers from Bronze to Unreal

### Technical Features
- 🎨 Cartoon-style graphics optimized for performance
- 🌐 Browser-based (no installation required)
- 📱 Responsive UI design
- 🔥 Firebase authentication & database
- ⚡ Optimized for low-end hardware
- 🎯 Server-authoritative netcode

---

## 🚀 Quick Start

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn
- Firebase account (free tier works)

### Installation

1. **Clone or download this project**

2. **Install dependencies**
```bash
npm install
```

3. **Configure Firebase**

Create a Firebase project at [console.firebase.google.com](https://console.firebase.google.com)

Enable:
- Authentication (Anonymous)
- Realtime Database

Copy your Firebase config and update `client/js/auth.js`:

```javascript
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  databaseURL: "https://YOUR_PROJECT.firebaseio.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};
```

4. **Update server URL**

In `client/js/network.js`, update the server URL:

```javascript
this.serverURL = window.location.hostname === 'localhost' 
  ? 'http://localhost:3000' 
  : 'https://your-deployed-server.com';
```

5. **Start the server**
```bash
npm start
```

6. **Open in browser**
```
http://localhost:3000
```

---

## 📁 Project Structure

```
project-v-lite/
├── client/                 # Frontend files
│   ├── index.html         # Main HTML
│   ├── css/
│   │   ├── main.css       # Core styles
│   │   └── menu.css       # Menu styles
│   ├── js/
│   │   ├── main.js        # Initialization
│   │   ├── auth.js        # Firebase auth
│   │   ├── game.js        # Three.js game engine
│   │   ├── network.js     # Socket.io client
│   │   ├── menu.js        # Menu management
│   │   └── ui.js          # UI helpers
│   └── assets/            # Game assets
├── server/
│   ├── server.js          # Main server
│   └── ...                # Server modules
├── shared/
│   └── constants.js       # Shared game constants
└── package.json
```

---

## 🎮 Game Controls

### Movement
- **W, A, S, D** - Move
- **Space** - Jump
- **Shift** - Sprint
- **Ctrl / C** - Crouch

### Combat
- **Left Click** - Shoot
- **R** - Reload
- **1-5** - Switch weapons
  - 1: Boomer-12 (Shotgun)
  - 2: V-Rifle (Assault Rifle)
  - 3: Blitz-9 (SMG)
  - 4: Spectra-One (Sniper)
  - 5: Iron-Six (Revolver)

### UI
- **Tab** - Show scoreboard (hold)
- **Esc** - Pause menu

---

## 🎯 Game Modes

### Ranked
- Competitive mode with RP (Rank Points)
- Win/lose RP based on performance
- Matchmaking based on rank tier
- 18 rank tiers: Bronze → Silver → Gold → Platinum → Diamond → Elite → Champion → Unreal

### Unranked
- Casual gameplay without rank consequences
- Still earn XP for progression
- Faster matchmaking

### Deathmatch
- Free-for-all combat
- First to reach kill limit wins
- Fast-paced action

### Custom Game
- Create private rooms with friends
- Share 6-character room code
- Optional password protection
- Choose map and max players
- No XP/RP rewards

---

## 🗺️ Maps

### Neon Arena
- **Theme**: Futuristic cyberpunk
- **Size**: Medium (100x100)
- **Style**: Bright neon colors
- **Best for**: Fast-paced combat

### Sunset Port
- **Theme**: Industrial dockyard
- **Size**: Large (120x120)
- **Style**: Urban warfare
- **Best for**: Strategic gameplay

### Crimson Valley
- **Theme**: Desert canyon
- **Size**: Extra Large (150x150)
- **Style**: Open spaces
- **Best for**: Long-range combat

---

## 🔫 Weapons

### Boomer-12 (Shotgun)
- **Damage**: 20 per pellet × 8 pellets
- **Fire Rate**: 1.2 shots/sec
- **Range**: Short (15m effective)
- **Magazine**: 6 shots
- **Best for**: Close combat

### V-Rifle (Assault Rifle)
- **Damage**: 25 per shot
- **Fire Rate**: 9 shots/sec
- **Range**: Medium-Long (50m)
- **Magazine**: 30 shots
- **Best for**: Versatile combat

### Blitz-9 (SMG)
- **Damage**: 18 per shot
- **Fire Rate**: 15 shots/sec
- **Range**: Short-Medium (30m)
- **Magazine**: 25 shots
- **Best for**: Run and gun

### Spectra-One (Sniper)
- **Damage**: 80 per shot
- **Fire Rate**: 0.8 shots/sec
- **Range**: Long (100m)
- **Magazine**: 5 shots
- **Best for**: Long-range eliminations

### Iron-Six (Revolver)
- **Damage**: 55 per shot
- **Fire Rate**: 2 shots/sec
- **Range**: Medium (40m)
- **Magazine**: 6 shots
- **Best for**: High damage precision

---

## 🏆 Progression System

### XP (Experience Points)
- Earned in all game modes
- Unlocks cosmetics and features
- Per kill: +100 XP
- Per win: +500 XP
- Per loss: +100 XP
- Per assist: +50 XP
- Headshot bonus: +50 XP

### RP (Rank Points)
- Only in Ranked mode
- Determines your rank tier
- Win: +25 RP
- Loss: -15 RP
- Per kill: +10 RP
- Headshot bonus: +5 RP

### Rank Tiers
1. Bronze I-III (0-200 RP)
2. Silver I-III (350-700 RP)
3. Gold I-III (950-1600 RP)
4. Platinum I-III (2000-3100 RP)
5. Diamond I-III (3800-5500 RP)
6. Elite (6500 RP)
7. Champion (8000 RP)
8. Unreal (10000+ RP)

---

## 🔧 Configuration

### Firebase Security Rules
Set these rules in your Firebase Realtime Database:

```json
{
  "rules": {
    "players": {
      "$uid": {
        ".read": true,
        ".write": "$uid === auth.uid"
      }
    }
  }
}
```

### Environment Variables
Create a `.env` file in the root directory:

```env
PORT=3000
NODE_ENV=production
FIREBASE_ADMIN_KEY=your_firebase_admin_key_here
```

---

## 🚀 Deployment

### Deploy to Vercel (Recommended)

1. Install Vercel CLI:
```bash
npm i -g vercel
```

2. Deploy:
```bash
vercel
```

3. Follow the prompts

### Deploy to Heroku

1. Create `Procfile`:
```
web: node server/server.js
```

2. Deploy:
```bash
heroku create your-app-name
git push heroku main
```

### Deploy to Firebase Hosting

1. Install Firebase CLI:
```bash
npm install -g firebase-tools
```

2. Initialize:
```bash
firebase init
```

3. Deploy:
```bash
firebase deploy
```

---

## ⚡ Performance Optimization

### Client-Side
- Pixel ratio capped at 1.5 for high-DPI displays
- Disabled antialiasing on high-DPI displays
- Fog distance optimization
- Shadow map resolution balanced at 2048x2048
- Simplified geometry for obstacles

### Server-Side
- Connection pooling
- Room cleanup for empty rooms
- Tick rate optimized at 60Hz
- Matchmaking queue optimization

### Network
- WebSocket for real-time communication
- Position updates throttled to 60 FPS
- Lag compensation techniques
- Client-side prediction

---

## 🐛 Troubleshooting

### Game won't connect to server
- Check if server is running on correct port
- Verify Firebase configuration
- Check browser console for errors
- Ensure WebSocket is not blocked by firewall

### Low FPS
- Lower graphics quality in settings (once implemented)
- Close other browser tabs
- Update graphics drivers
- Reduce pixel ratio in code

### Can't join room
- Verify room code is correct (case-insensitive)
- Check if room has password
- Ensure room is not full
- Try creating a new room

### Firebase authentication error
- Verify Firebase config is correct
- Enable Anonymous Authentication in Firebase Console
- Check Firebase project quotas

---

## 📝 Development Roadmap

### Phase 1 (Current) ✅
- [x] Core FPS mechanics
- [x] Multiplayer networking
- [x] Basic weapons
- [x] Three maps
- [x] Ranking system

### Phase 2 (In Progress)
- [ ] Sound effects and music
- [ ] Improved graphics/shaders
- [ ] More weapons
- [ ] Character customization
- [ ] Settings menu

### Phase 3 (Planned)
- [ ] Mobile support
- [ ] Abilities/special powers
- [ ] Team modes
- [ ] Tournament system
- [ ] Replay system

---

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

MIT License - feel free to use this project for learning or commercial purposes.

---

## 🙏 Acknowledgments

- Three.js for 3D rendering
- Socket.io for real-time networking
- Firebase for authentication and database
- Valorant & Fortnite for inspiration

---

## 📞 Support

Having issues? Create an issue on GitHub or contact the development team.

**Happy Gaming! 🎮**