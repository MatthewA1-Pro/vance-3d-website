import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { gsap } from 'gsap';
import Lenis from '@studio-freight/lenis';

class VanceVerse {
  constructor() {
    this.canvas = document.getElementById('experience-canvas');
    this.loader = document.getElementById('loader');

    // Device detection for responsive optimization
    this.isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    this.isTablet = /(iPad|tablet|playbook|silk)|(android(?!.*mobile))/i.test(navigator.userAgent);
    this.screenWidth = window.innerWidth;
    this.screenHeight = window.innerHeight;
    this.isSmallScreen = this.screenWidth < 768;
    this.isMediumScreen = this.screenWidth >= 768 && this.screenWidth < 1024;
    this.isLargeScreen = this.screenWidth >= 1024;

    // Scroll state
    this.scrollY = 0;
    this.targetScrollY = 0;
    this.scrollProgress = 0;

    this.initLenis();
    this.init();
    this.setupEventListeners();
    this.animate();
  }

  initLenis() {
    this.lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      direction: 'vertical',
      gestureDirection: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 1,
      smoothTouch: false,
      touchMultiplier: 2,
      infinite: true,
    });

    this.lenis.on('scroll', ({ scroll, limit, velocity, direction, progress }) => {
      if (this.wireframeStarted) {
        this.targetScrollY = scroll;
      }
    });

    const scrollFn = (time) => {
      this.lenis.raf(time);
      requestAnimationFrame(scrollFn);
    };
    requestAnimationFrame(scrollFn);
  }

  init() {
    // Scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#000000');
    this.scene.fog = new THREE.FogExp2('#000000', 0.0005);

    // Renderer - Optimized for device type
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: !this.isMobile, // Disable antialiasing on mobile for performance
      alpha: false,
      powerPreference: this.isMobile ? 'low-power' : 'high-performance'
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    // Limit pixel ratio on mobile to improve performance
    const maxPixelRatio = this.isMobile ? 1.5 : 2;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, maxPixelRatio));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.8;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    // Camera
    this.camera = new THREE.PerspectiveCamera(
      50,
      window.innerWidth / window.innerHeight,
      0.1,
      10000
    );
    this.scene.add(this.camera);

    // Lights
    this.setupLights();

    // Load assets
    this.loadAssets();
  }

  setupLights() {
    // Group hero lights for easy switching
    this.heroLights = new THREE.Group();
    this.scene.add(this.heroLights);

    // Group White House/Rooms lights
    this.whiteHouseLights = new THREE.Group();
    this.whiteHouseLights.visible = false;
    this.scene.add(this.whiteHouseLights);

    // Adjust lighting intensity based on device
    const lightMultiplier = this.isMobile ? 0.85 : 1.0;

    // --- HERO LIGHTS ---
    // Strong ambient for bold model visibility
    const ambient = new THREE.AmbientLight(0xffffff, 1.2 * lightMultiplier);
    this.heroLights.add(ambient);

    // Key light for bold appearance
    const key = new THREE.DirectionalLight(0xffffff, 2.8 * lightMultiplier);
    key.position.set(100, 100, 100);
    this.heroLights.add(key);

    // Fill light
    const fill = new THREE.DirectionalLight(0x8899ff, 1.0 * lightMultiplier);
    fill.position.set(-50, 50, -50);
    this.heroLights.add(fill);

    // Dramatic rim light
    const rimIntensity = this.isMobile ? 3000 : 4000;
    this.rim = new THREE.SpotLight(0x00ffff, rimIntensity, 1000, 0.5, 0.8);
    this.rim.position.set(50, 80, 150);
    this.heroLights.add(this.rim);

    // --- WHITE HOUSE LIGHTS ---
    // More natural, atmospheric light for the rooms
    const whAmbient = new THREE.AmbientLight(0xffffff, 0.8 * lightMultiplier);
    this.whiteHouseLights.add(whAmbient);

    const whKey = new THREE.DirectionalLight(0xffffff, 1.5 * lightMultiplier);
    whKey.position.set(0, 100, -500);
    this.whiteHouseLights.add(whKey);
  }

  loadAssets() {
    const loader = new GLTFLoader();
    const texLoader = new THREE.TextureLoader();

    // Load meme textures
    this.memeTextures = [
      texLoader.load('./vwance_fb.png'),
      texLoader.load('./unnamed_1.jpg'),
      texLoader.load('./vwance.png'),
      texLoader.load('./unnamed.jpg')
    ];

    // Mouse tracking for interactive model
    this.mouse = { x: 0, y: 0 };
    this.targetRotation = { x: 0, y: 0 };
    this.currentRotation = { x: 0, y: 0 };

    // Intro state
    this.introProgress = 0;
    this.isIntroComplete = false;
    this.wireframeStarted = false;

    // Load character
    loader.load('./model_vance.glb', (gltf) => {
      this.character = gltf.scene;
      // Responsive model scaling based on screen size
      let modelScale = 185;
      let modelY = -120;

      if (this.isSmallScreen) {
        modelScale = 140; // Smaller on mobile for better framing
        modelY = -100;
      } else if (this.isMediumScreen) {
        modelScale = 160; // Medium size for tablets
        modelY = -110;
      }

      this.character.scale.set(modelScale, modelScale, modelScale);
      this.character.position.set(0, modelY, 0);
      this.baseModelScale = modelScale; // Store for later use
      this.baseModelY = modelY;

      // Store original materials and create wireframe version
      this.originalMaterials = new Map();
      this.character.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;

          // Store original material
          this.originalMaterials.set(child, child.material.clone());

          // Create wireframe material for intro with emissive support
          // BRIGHTER initial state for more obvious effect
          const wireframeMat = new THREE.MeshBasicMaterial({
            color: 0x00ffff,
            wireframe: true,
            transparent: true,
            opacity: 1.0, // Full opacity
            emissive: new THREE.Color(0x00ffff),
            emissiveIntensity: 0.5 // Start with some glow
          });
          child.material = wireframeMat;
        }
      });

      this.scene.add(this.character);
      this.createParticleSystem();
      this.createEnvironments();
      this.hideLoader();
      this.startIntro();
    });
  }

  createParticleSystem() {
    // Reduce particle count on mobile for better performance
    const particleCount = this.isMobile ? 500 : 1000;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const velocities = [];

    for (let i = 0; i < particleCount; i++) {
      // Start particles at origin
      positions[i * 3] = (Math.random() - 0.5) * 50;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 100;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 50;

      // Random velocities for explosion effect
      velocities.push({
        x: (Math.random() - 0.5) * 2,
        y: (Math.random() - 0.5) * 2,
        z: (Math.random() - 0.5) * 2
      });
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const material = new THREE.PointsMaterial({
      color: 0x00ffff,
      size: 2,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending
    });

    this.particles = new THREE.Points(geometry, material);
    this.particleVelocities = velocities;
    this.scene.add(this.particles);

    // Create ambient floating particles for atmosphere - reduce on mobile
    const ambientCount = this.isMobile ? 250 : 500;
    const ambientGeometry = new THREE.BufferGeometry();
    const ambientPositions = new Float32Array(ambientCount * 3);
    const ambientVelocities = [];

    for (let i = 0; i < ambientCount; i++) {
      ambientPositions[i * 3] = (Math.random() - 0.5) * 500;
      ambientPositions[i * 3 + 1] = (Math.random() - 0.5) * 300;
      ambientPositions[i * 3 + 2] = (Math.random() - 0.5) * 500;

      ambientVelocities.push({
        x: (Math.random() - 0.5) * 0.2,
        y: (Math.random() - 0.5) * 0.2,
        z: (Math.random() - 0.5) * 0.2
      });
    }

    ambientGeometry.setAttribute('position', new THREE.BufferAttribute(ambientPositions, 3));

    const ambientMaterial = new THREE.PointsMaterial({
      color: 0x00ffff,
      size: 1.5,
      transparent: true,
      opacity: 0.3,
      blending: THREE.AdditiveBlending
    });

    this.ambientParticles = new THREE.Points(ambientGeometry, ambientMaterial);
    this.ambientVelocities = ambientVelocities;
    this.scene.add(this.ambientParticles);
  }

  createEnvironments() {
    // Container for all environments
    this.environments = new THREE.Group();
    this.scene.add(this.environments);

    // White House Passage - positioned for camera stage 6
    this.whiteHouse = this.createWhiteHouse();
    this.environments.add(this.whiteHouse);

    // Oval Office - positioned for camera stage 7
    this.ovalOffice = this.createRoom(-1600, 0x3a3a3a, 0xffaa00, 'oval');
    this.environments.add(this.ovalOffice);

    // Mission Room - positioned for camera stage 8
    this.missionRoom = this.createRoom(-2400, 0x2a2a35, 0x4466ff, 'mission');
    this.environments.add(this.missionRoom);

    // Hall of Memes - positioned for camera stage 9
    this.hallOfMemes = this.createHallOfMemes();
    this.environments.add(this.hallOfMemes);
  }

  createWhiteHouse() {
    const group = new THREE.Group();
    group.position.z = -600;

    // Main structure - BRIGHTENED
    const facade = new THREE.Mesh(
      new THREE.BoxGeometry(800, 400, 50),
      new THREE.MeshStandardMaterial({
        color: 0x4a4a4a, // Lighter gray
        roughness: 0.4,
        metalness: 0.2,
        transparent: true,
        opacity: 1
      })
    );
    group.add(facade);

    // Columns
    for (let i = -6; i <= 6; i++) {
      const column = new THREE.Mesh(
        new THREE.CylinderGeometry(12, 12, 400, 16),
        new THREE.MeshStandardMaterial({
          color: 0x666666, // Brighter columns
          emissive: 0x00ffff,
          emissiveIntensity: 0.3,
          transparent: true,
          opacity: 1
        })
      );
      column.position.set(i * 60, 0, 40);
      group.add(column);
    }

    // Portal light - INCREASED
    const portalLight = new THREE.PointLight(0x00ffff, 400, 600);
    portalLight.position.set(0, 0, 80);
    group.add(portalLight);

    return group;
  }

  createRoom(zPos, floorColor, lightColor, name) {
    const group = new THREE.Group();
    group.position.z = zPos;
    group.userData.name = name;

    // Floor - BRIGHTENED
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(1200, 1200),
      new THREE.MeshStandardMaterial({
        color: floorColor,
        roughness: 0.6,
        transparent: true,
        opacity: 1
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -120;
    group.add(floor);

    // Walls - BRIGHTENED
    const wallMat = new THREE.MeshStandardMaterial({
      color: floorColor,
      roughness: 0.7,
      transparent: true,
      opacity: 1
    });

    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(1200, 500, 20),
      wallMat
    );
    backWall.position.set(0, 130, -300);
    group.add(backWall);

    const leftWall = new THREE.Mesh(
      new THREE.BoxGeometry(20, 500, 600),
      wallMat
    );
    leftWall.position.set(-600, 130, 0);
    group.add(leftWall);

    const rightWall = leftWall.clone();
    rightWall.position.x = 600;
    group.add(rightWall);

    // Ceiling
    const ceiling = floor.clone();
    ceiling.position.y = 380;
    group.add(ceiling);

    // Room light - SIGNIFICANTLY INCREASED for showroom brightness
    const light = new THREE.PointLight(lightColor, 300, 800);
    light.position.set(0, 200, 0);
    group.add(light);

    return group;
  }

  createHallOfMemes() {
    const group = new THREE.Group();
    group.position.z = -3500; // Aligned with camera stage 9

    // Corridor - BRIGHTENED
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0x2a2a2a,
      transparent: true,
      opacity: 1
    });

    const leftWall = new THREE.Mesh(
      new THREE.BoxGeometry(20, 400, 2500),
      wallMat
    );
    leftWall.position.set(-200, 100, -600);
    group.add(leftWall);

    const rightWall = leftWall.clone();
    rightWall.position.x = 200;
    group.add(rightWall);

    // Meme frames
    this.memeTextures.forEach((texture, i) => {
      const frameGroup = new THREE.Group();

      const plane = new THREE.Mesh(
        new THREE.PlaneGeometry(60, 45),
        new THREE.MeshStandardMaterial({
          map: texture,
          roughness: 0.1,
          metalness: 0.3,
          transparent: true,
          opacity: 1
        })
      );

      const border = new THREE.Mesh(
        new THREE.BoxGeometry(66, 51, 3),
        new THREE.MeshStandardMaterial({
          color: 0x000000,
          metalness: 0.9,
          roughness: 0.1,
          transparent: true,
          opacity: 1
        })
      );
      border.position.z = -2;

      // INCREASED spotlight for better visibility
      const spotlight = new THREE.SpotLight(0xffffff, 500, 200, 0.5, 0.8);
      spotlight.position.set(0, 50, 60);
      spotlight.target = plane;

      frameGroup.add(plane, border, spotlight);

      const side = i % 2 === 0 ? -190 : 190;
      frameGroup.position.set(side, 0, -i * 250);
      frameGroup.rotation.y = i % 2 === 0 ? Math.PI / 2 : -Math.PI / 2;

      group.add(frameGroup);
    });

    return group;
  }

  setupEventListeners() {
    // Mouse tracking for model interaction
    window.addEventListener('mousemove', (e) => {
      // Normalize mouse position to -1 to 1
      this.mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      this.mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;

      // Calculate target rotation based on mouse (subtle movement)
      this.targetRotation.y = this.mouse.x * 0.3;
      this.targetRotation.x = this.mouse.y * 0.2;
    });

    // Lenis handles the scroll now, so we just need to ensure wireframe state
    // but we can still keep a small multiplier if needed for velocity
    window.addEventListener('wheel', (e) => {
      if (!this.wireframeStarted) {
        e.preventDefault();
      }
    }, { passive: false });

    // Touch is also handled by native scroll/Lenis
    // But we prevent it early if intro not ready
    window.addEventListener('touchmove', (e) => {
      if (!this.wireframeStarted) {
        e.preventDefault();
      }
    }, { passive: false });

    // Resize with device detection update
    window.addEventListener('resize', () => {
      // Update screen size tracking
      this.screenWidth = window.innerWidth;
      this.screenHeight = window.innerHeight;
      this.isSmallScreen = this.screenWidth < 768;
      this.isMediumScreen = this.screenWidth >= 768 && this.screenWidth < 1024;
      this.isLargeScreen = this.screenWidth >= 1024;

      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);

      // Update pixel ratio on resize
      const maxPixelRatio = this.isMobile ? 1.5 : 2;
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, maxPixelRatio));
    });
  }

  // Cinematic intro animation - IGLOO.INC STYLE
  startIntro() {
    // REMOVED dimension measurements - not in igloo style

    // Faster intro - 5 seconds total like igloo
    const introAnimation = () => {
      if (this.introProgress < 1) {
        this.introProgress += 0.008; // 5 seconds total (1 / 0.008 / 60fps ≈ 5s)

        // Enable wireframe and scrolling at 40% (2 seconds in)
        if (this.introProgress > 0.4 && !this.wireframeStarted) {
          this.wireframeStarted = true;
          // Update scroll text immediately
          const scrollText = document.getElementById('scroll-text');
          if (scrollText) {
            scrollText.textContent = 'SCROLL TO ASCEND';
          }
        }

        // Start transition at 60% (3 seconds in)
        if (this.introProgress > 0.6 && this.introProgress < 0.65 && !this.transitionStarted) {
          this.startIglooTransition();
          this.transitionStarted = true;
        }

        requestAnimationFrame(introAnimation);
      } else {
        this.isIntroComplete = true;
      }
    };

    this.transitionStarted = false;
    requestAnimationFrame(introAnimation);
  }

  // IGLOO.INC STYLE - Edge-glow wireframe transition (DRAMATIC VERSION)
  startIglooTransition() {
    if (!this.character) return;

    let transitionProgress = 0;
    const transitionDuration = 2000; // 2 seconds like igloo
    const startTime = Date.now();

    const transitionAnimation = () => {
      const elapsed = Date.now() - startTime;
      transitionProgress = Math.min(elapsed / transitionDuration, 1);

      // Smooth easing
      const eased = this.smoothEase(transitionProgress);

      // DRAMATIC WIREFRAME GLOW - Much more obvious
      this.character.traverse((child) => {
        if (child.isMesh && this.originalMaterials.has(child)) {
          const wireframeMat = child.material;
          const originalMat = this.originalMaterials.get(child);

          if (wireframeMat.wireframe) {
            // Extended glow phase (0-50% instead of 0-30%)
            if (transitionProgress < 0.5) {
              const glowIntensity = transitionProgress / 0.5;

              // MUCH MORE INTENSE GLOW
              wireframeMat.emissive = new THREE.Color(0x00ffff);
              wireframeMat.emissiveIntensity = glowIntensity * 8; // 4x more intense!
              wireframeMat.opacity = 1;

              // Make wireframe lines thicker during glow
              wireframeMat.wireframeLinewidth = 2 + glowIntensity * 2;

              // Add pulsing effect for extra drama
              const pulse = Math.sin(transitionProgress * Math.PI * 8) * 0.3;
              wireframeMat.emissiveIntensity += pulse * 4;
            } else {
              // Faster fade out for dramatic transition
              const fadeProgress = (transitionProgress - 0.5) / 0.5;
              wireframeMat.emissiveIntensity = (1 - fadeProgress) * 8;
              wireframeMat.opacity = 1 - fadeProgress;
              wireframeMat.wireframeLinewidth = 2;
            }

            // Switch to solid at 60% (later for more glow time)
            if (transitionProgress > 0.6) {
              child.material = originalMat.clone();
              child.material.transparent = true;
              child.material.opacity = 0;
            }
          }

          // Fade in solid material
          if (!child.material.wireframe) {
            if (transitionProgress > 0.6) {
              const solidProgress = (transitionProgress - 0.6) / 0.4;
              child.material.opacity = solidProgress;
            }
          }
        }
      });

      if (transitionProgress < 1) {
        requestAnimationFrame(transitionAnimation);
      } else {
        // Finalize materials
        this.character.traverse((child) => {
          if (child.isMesh && this.originalMaterials.has(child)) {
            const originalMat = this.originalMaterials.get(child);
            child.material = originalMat;
            child.material.transparent = false;
            child.material.opacity = 1;
          }
        });
      }
    };

    requestAnimationFrame(transitionAnimation);
  }

  // Premium smooth easing function (better than easeInOut)
  smoothEase(t) {
    // Cubic bezier-like easing for ultra-smooth premium feel
    return t * t * (3 - 2 * t);
  }

  // Show dimension measurements (HUD overlay)
  showDimensions() {
    const dimensionsEl = document.getElementById('dimensions');
    if (dimensionsEl) {
      dimensionsEl.classList.remove('hidden');
    }
  }

  // Hide dimension measurements
  hideDimensions() {
    const dimensionsEl = document.getElementById('dimensions');
    if (dimensionsEl) {
      dimensionsEl.classList.add('hidden');
    }
  }

  hideLoader() {
    gsap.to(this.loader, {
      opacity: 0,
      duration: 1.5,
      delay: 0.5,
      ease: 'power2.out',
      onComplete: () => {
        this.loader.style.display = 'none';
      }
    });
  }

  update() {
    // REFINE DAMPING - Ultra-premium "weighted" feel (0.012 for extremely smooth convergence)
    const dampingFactor = this.isMobile ? 0.015 : 0.012;
    this.scrollY += (this.targetScrollY - this.scrollY) * dampingFactor;

    // TRUE INFINITE LOOP - modulo wrapping
    const maxScroll = 10000;

    // Wrap scroll seamlessly
    if (this.targetScrollY > maxScroll) {
      this.targetScrollY = this.targetScrollY % maxScroll;
      this.scrollY = this.scrollY % maxScroll;
    }
    if (this.targetScrollY < 0) {
      this.targetScrollY = maxScroll + (this.targetScrollY % maxScroll);
      this.scrollY = maxScroll + (this.scrollY % maxScroll);
    }

    // Calculate progress (0-1) - closed loop
    this.scrollProgress = (this.scrollY % maxScroll) / maxScroll;

    // Camera animation based on scroll
    this.updateCamera();

    // Update visibility
    this.updateVisibility();

    // Update lighting based on location
    this.updateLighting();

    // Update UI
    this.updateUI();

    // Mouse interaction (only in hero, after intro)
    if (this.character && this.scrollProgress < 0.15 && this.isIntroComplete) {
      const time = Date.now() * 0.001;

      // Smooth damped rotation following mouse
      this.currentRotation.x += (this.targetRotation.x - this.currentRotation.x) * 0.05;
      this.currentRotation.y += (this.targetRotation.y - this.currentRotation.y) * 0.05;

      // Add subtle auto-rotation when mouse is idle
      const autoRotation = Math.sin(time * 0.3) * 0.1;

      this.character.rotation.x = this.currentRotation.x;
      this.character.rotation.y = this.currentRotation.y + autoRotation;

      // Enhanced floating motion with figure-8 pattern (responsive)
      const floatY = Math.sin(time * 0.8) * 3;
      const floatX = Math.sin(time * 0.5) * 1.5;
      this.character.position.y = this.baseModelY + floatY;
      this.character.position.x = floatX;

      // Subtle pulsing scale for "breathing" effect (responsive)
      const pulseScale = 1 + Math.sin(time * 0.6) * 0.01;
      const scaledSize = this.baseModelScale * pulseScale;
      this.character.scale.set(scaledSize, scaledSize, scaledSize);
    } else if (this.character && this.scrollProgress < 0.15) {
      // Reset position during intro
      this.character.position.x = 0;
    }

    // Animate ambient particles continuously
    if (this.ambientParticles) {
      const positions = this.ambientParticles.geometry.attributes.position.array;
      for (let i = 0; i < this.ambientVelocities.length; i++) {
        positions[i * 3] += this.ambientVelocities[i].x;
        positions[i * 3 + 1] += this.ambientVelocities[i].y;
        positions[i * 3 + 2] += this.ambientVelocities[i].z;

        // Wrap particles around when they go out of bounds
        if (Math.abs(positions[i * 3]) > 250) positions[i * 3] *= -1;
        if (Math.abs(positions[i * 3 + 1]) > 150) positions[i * 3 + 1] *= -1;
        if (Math.abs(positions[i * 3 + 2]) > 250) positions[i * 3 + 2] *= -1;
      }
      this.ambientParticles.geometry.attributes.position.needsUpdate = true;

      // Pulse ambient particle opacity
      const time = Date.now() * 0.001;
      this.ambientParticles.material.opacity = 0.2 + Math.sin(time * 0.5) * 0.1;
    }
  }

  updateLighting() {
    const p = this.scrollProgress;

    // Switch to White House lighting after mouth portal
    if (p > 0.35 && p < 0.95) {
      this.heroLights.visible = false;
      this.whiteHouseLights.visible = true;
    } else {
      this.heroLights.visible = true;
      this.whiteHouseLights.visible = false;
    }
  }

  updateCamera() {
    const p = this.scrollProgress;

    // IGLOO.INC STYLE - SMOOTH CAMERA SPLINE
    // Using continuous curve-based movement instead of discrete stages

    if (p < 0.12) {
      // Stage 1: HERO INTRO - Responsive camera positioning
      const t = this.easeInOut(p / 0.12);

      // Adjust camera distance based on screen size
      let startZ = 340;
      let zoomAmount = 90;
      let cameraY = -20;

      if (this.isSmallScreen) {
        startZ = 280;
        zoomAmount = 70;
        cameraY = -10;
      } else if (this.isMediumScreen) {
        startZ = 310;
        zoomAmount = 80;
        cameraY = -15;
      }

      this.camera.position.set(
        0,
        cameraY,
        startZ - t * zoomAmount
      );
      this.camera.lookAt(0, cameraY, 0);

      if (this.character && this.baseModelScale) {
        this.character.scale.set(this.baseModelScale, this.baseModelScale, this.baseModelScale);
      }
    }
    else if (p < 0.22) {
      // Stage 2: SLOW ZOOM TO FACE
      const t = this.easeInOut((p - 0.12) / 0.10);
      this.camera.position.set(
        0,
        20 + t * 15,
        220 - t * 120
      );
      this.camera.lookAt(0, 30 + t * 5, 0);
    }
    else if (p < 0.28) {
      // Stage 3: ALIGN WITH MOUTH
      const t = this.easeInOut((p - 0.22) / 0.06);
      this.camera.position.set(
        0,
        35 + t * 3,
        100 - t * 50
      );
      this.camera.lookAt(0, 38, 0);
    }
    else if (p < 0.35) {
      // Stage 4: MOUTH PORTAL ENTRY
      const t = this.easeInOut((p - 0.28) / 0.07);

      this.camera.position.set(
        0,
        38,
        50 - t * 150
      );
      this.camera.lookAt(0, 38, -150);

      if (this.character && this.baseModelScale) {
        const scaleMultiplier = Math.pow(t, 4) * 160;
        const scale = this.baseModelScale + (this.baseModelScale * scaleMultiplier);
        this.character.scale.set(scale, scale, scale);
      }
    }
    else if (p < 0.42) {
      // Stage 5: EMERGENCE INTO WHITE HOUSE
      const t = this.easeInOut((p - 0.35) / 0.07);

      this.camera.position.set(
        0,
        38 - t * 48,
        -100 - t * 400
      );
      this.camera.lookAt(0, 0, -600);

      if (this.character && this.baseModelScale) {
        this.character.scale.set(this.baseModelScale, this.baseModelScale, this.baseModelScale);
      }
    }
    else if (p < 0.58) {
      // Stage 6: WHITE HOUSE PASSAGE
      const t = this.easeInOut((p - 0.42) / 0.16);
      this.camera.position.set(
        0,
        -10,
        -500 - t * 700
      );
      this.camera.lookAt(0, 0, -900 - t * 700);
    }
    else if (p < 0.70) {
      // Stage 7: OVAL OFFICE
      const t = this.easeInOut((p - 0.58) / 0.12);
      this.camera.position.set(
        0,
        0,
        -1200 - t * 600
      );
      this.camera.lookAt(0, 0, -1600 - t * 600);
    }
    else if (p < 0.82) {
      // Stage 8: MISSION ROOM
      const t = this.easeInOut((p - 0.70) / 0.12);
      this.camera.position.set(
        0,
        0,
        -1800 - t * 900
      );
      this.camera.lookAt(0, 0, -2400 - t * 900);
    }
    else if (p < 0.94) {
      // Stage 9: HALL OF MEMES
      const t = this.easeInOut((p - 0.82) / 0.12);
      this.camera.position.set(
        0,
        0,
        -2700 - t * 2000
      );
      this.camera.lookAt(0, 0, -3500 - t * 2000);
    }
    else {
      // Stage 10: SEAMLESS LOOP BACK TO START
      const t = this.easeInOut((p - 0.94) / 0.06);

      this.camera.position.set(
        0,
        0 + t * -20,
        -4700 + t * 5040
      );
      this.camera.lookAt(0, -20, 0);

      if (this.character && this.baseModelScale) {
        this.character.scale.set(this.baseModelScale, this.baseModelScale, this.baseModelScale);
      }
    }
  }

  // Smooth easing function for cinematic motion
  easeInOut(t) {
    return t < 0.5
      ? 2 * t * t
      : -1 + (4 - 2 * t) * t;
  }

  updateVisibility() {
    const p = this.scrollProgress;

    // IGLOO.INC STYLE - Distance-based visibility with smooth fades
    // Character visibility with smooth opacity fade
    if (this.character) {
      if (p < 0.35) {
        this.character.visible = true;
        this.character.traverse(child => {
          if (child.material) {
            child.material.transparent = true;
            child.material.opacity = Math.min(1, 1 - (p - 0.25) * 10);
          }
        });
      } else if (p > 0.92) {
        this.character.visible = true;
        this.character.traverse(child => {
          if (child.material) {
            child.material.transparent = true;
            child.material.opacity = Math.min(1, (p - 0.92) * 12.5);
          }
        });
      } else {
        this.character.visible = false;
      }
    }

    // White House - Extended visibility range
    if (this.whiteHouse) {
      if (p > 0.35 && p < 0.62) {
        this.whiteHouse.visible = true;
        let opacity = 1;
        if (p < 0.40) opacity = (p - 0.35) / 0.05; // Fade in
        if (p > 0.57) opacity = 1 - (p - 0.57) / 0.05; // Fade out
        this.whiteHouse.traverse(child => {
          if (child.material && child.material.opacity !== undefined) {
            child.material.transparent = true;
            child.material.opacity = opacity;
          }
        });
      } else {
        this.whiteHouse.visible = false;
      }
    }

    // Oval Office - Aligned with camera stage 7
    if (this.ovalOffice) {
      if (p > 0.55 && p < 0.74) {
        this.ovalOffice.visible = true;
        let opacity = 1;
        if (p < 0.58) opacity = (p - 0.55) / 0.03;
        if (p > 0.71) opacity = 1 - (p - 0.71) / 0.03;
        this.ovalOffice.traverse(child => {
          if (child.material && child.material.opacity !== undefined) {
            child.material.transparent = true;
            child.material.opacity = opacity;
          }
        });
      } else {
        this.ovalOffice.visible = false;
      }
    }

    // Mission Room - Aligned with camera stage 8
    if (this.missionRoom) {
      if (p > 0.68 && p < 0.86) {
        this.missionRoom.visible = true;
        let opacity = 1;
        if (p < 0.70) opacity = (p - 0.68) / 0.02;
        if (p > 0.83) opacity = 1 - (p - 0.83) / 0.03;
        this.missionRoom.traverse(child => {
          if (child.material && child.material.opacity !== undefined) {
            child.material.transparent = true;
            child.material.opacity = opacity;
          }
        });
      } else {
        this.missionRoom.visible = false;
      }
    }

    // Hall of Memes - Aligned with camera stage 9 - CRITICAL FIX
    if (this.hallOfMemes) {
      if (p > 0.78 && p < 0.96) {
        this.hallOfMemes.visible = true;
        let opacity = 1;
        if (p < 0.82) opacity = (p - 0.78) / 0.04;
        if (p > 0.93) opacity = 1 - (p - 0.93) / 0.03;
        this.hallOfMemes.traverse(child => {
          if (child.material && child.material.opacity !== undefined) {
            child.material.transparent = true;
            child.material.opacity = opacity;
          }
        });
      } else {
        this.hallOfMemes.visible = false;
      }
    }
  }

  updateUI() {
    const p = this.scrollProgress;

    // Hero HUD - only visible at the very start
    const heroHud = document.getElementById('hero-hud');
    if (heroHud) {
      if (p < 0.15) {
        heroHud.classList.remove('hidden');
      } else {
        heroHud.classList.add('hidden');
      }
    }

    // UI zones - aligned with NEW camera path
    const zones = [
      { id: 'room-1', start: 0.58, end: 0.70 },  // Oval Office
      { id: 'room-2', start: 0.70, end: 0.82 },  // Mission Room
      { id: 'room-3', start: 0.82, end: 0.94 }   // Hall of Memes
    ];

    zones.forEach(zone => {
      const el = document.getElementById(zone.id);
      if (el) {
        if (p >= zone.start && p <= zone.end) {
          el.classList.add('active');
          el.classList.remove('hidden');
        } else {
          el.classList.remove('active');
        }
      }
    });

    // Scroll notifier - only show at very start
    const notifier = document.querySelector('.scroll-notifier');
    if (notifier) {
      notifier.style.opacity = p < 0.02 ? '0.6' : '0';
    }
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    this.update();
    this.renderer.render(this.scene, this.camera);
  }
}

// Initialize
new VanceVerse();
