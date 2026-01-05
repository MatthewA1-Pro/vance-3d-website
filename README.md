# VANCEVERSE - 3D Interactive Experience

A cinematic 3D web experience featuring JD Vance with wireframe intro, mouse interaction, and seamless infinite scrolling.

## 🎬 Features

### Cinematic Wireframe Intro
- **Wireframe reveal**: Model starts as cyan skeletal mesh
- **Dimension measurements**: Animated height, width, depth indicators
- **Dramatic transition**: 2-second crossfade from wireframe to solid with camera zoom
- **Scan line effect**: Animated scanning line during intro

### Interactive Experience
- **Mouse interaction**: Model responds to mouse movement (static, no auto-rotation)
- **Premium scrolling**: Ultra-smooth igloo.inc-style scrolling
- **Seamless loop**: Endless experience with no beginning or end
- **Mouth portal**: Camera physically passes through model's mouth
- **Multiple rooms**: White House, Oval Office, Mission Room, Hall of Memes

### Technical
- Built with Three.js and Vite
- Optimized for desktop and mobile
- 60fps smooth animations
- Responsive design

## 🚀 Quick Start

### Development
```bash
npm install
npm run dev
```

### Build for Production
```bash
npm run build
```

This creates a `dist` folder ready for deployment.

## 📦 Deployment to Netlify

### Option 1: Drag & Drop (Easiest)
1. Run `npm run build`
2. Go to https://app.netlify.com/drop
3. Drag the `dist` folder
4. Done! Your site is live

### Option 2: Git Integration
1. Push to GitHub
2. Connect repository to Netlify
3. Build settings:
   - Build command: `npm run build`
   - Publish directory: `dist`

## 📁 Project Structure

```
vance-3d-website/
├── public/
│   ├── model_vance.glb    # 3D character model
│   ├── unnamed.jpg         # Meme texture 1
│   ├── unnamed_1.jpg       # Meme texture 2
│   ├── vwance.png          # Meme texture 3
│   └── vwance_fb.png       # Meme texture 4
├── main.js                 # Main application logic
├── style.css               # Styles and animations
├── index.html              # HTML structure
├── package.json            # Dependencies
└── netlify.toml            # Netlify configuration
```

## 🎮 Controls

- **Mouse**: Move mouse to rotate model (hero scene only)
- **Scroll**: Scroll to navigate through the experience
- **Touch**: Swipe on mobile devices

## 🎨 Intro Sequence

1. **0-60%**: Wireframe model with dimension measurements
2. **60-85%**: Dramatic 2-second transition with camera zoom
3. **85-100%**: Solid model with mouse interaction enabled
4. **100%**: Scroll enabled, full experience unlocked

## 🔧 Configuration

### Scroll Speed
Adjust in `main.js`:
```javascript
this.scrollY += (this.targetScrollY - this.scrollY) * 0.012; // Damping
this.targetScrollY += e.deltaY * 0.08; // Scroll multiplier
```

### Transition Duration
Adjust in `main.js`:
```javascript
const transitionDuration = 2000; // milliseconds
```

## 📱 Browser Support

- Chrome (recommended)
- Firefox
- Safari
- Edge

## 🎯 Performance

- Optimized 3D models
- Efficient texture loading
- Smooth 60fps animations
- Mobile-optimized

## 📄 License

Private project for VANCEVERSE

---

**Built with ❤️ using Three.js**
