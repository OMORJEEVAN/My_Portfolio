/**
 * ARIT PATRA — 3D SCROLLYTELLING & WEBGL ENGINE
 * Inspired by GenoTrace (DNA Zoom), HALION (Cybernetic Chip HUD), & KIN (Particle Field)
 */

(function () {
  'use strict';

  // ==========================================================================
  // 1. STATE & GLOBAL VARIABLES
  // ==========================================================================
  const canvas = document.getElementById('webgl-canvas');
  let scene, camera, renderer;
  let dnaGroup, chipGroup, particleCloud, neuralSynapses;
  let particlesGeometry, particlesMaterial;

  // Mouse & Scroll Tracking
  const mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };
  let scrollProgress = 0;
  let targetScrollProgress = 0;

  // Sound Engine (Web Audio API)
  let audioCtx = null;
  let isAudioActive = false;
  let ambientOsc1 = null, ambientOsc2 = null, masterGain = null;

  // ==========================================================================
  // 2. THREE.JS INITIALIZATION
  // ==========================================================================
  function initThree() {
    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x03060a, 0.022);

    camera = new THREE.PerspectiveCamera(
      45,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );
    camera.position.set(0, 0, 24);

    renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // Lights
    const ambientLight = new THREE.AmbientLight(0x1a2638, 1.5);
    scene.add(ambientLight);

    const amberLight = new THREE.PointLight(0xff7a29, 3.5, 60);
    amberLight.position.set(10, 8, 12);
    scene.add(amberLight);

    const cyanLight = new THREE.PointLight(0x00e5ff, 4.0, 60);
    cyanLight.position.set(-10, -5, 12);
    scene.add(cyanLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
    dirLight.position.set(0, 15, 20);
    scene.add(dirLight);

    // Build the 3D Objects
    createDnaHelix();
    createCyberneticChip();
    createParticleCloud();

    // Event Listeners
    window.addEventListener('resize', onWindowResize);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('scroll', onScroll, { passive: true });

    onScroll(); // initialize scroll state
  }

  // ==========================================================================
  // 3. OBJECT 1: DNA HELIX (GenoTrace Tribute)
  // ==========================================================================
  function createDnaHelix() {
    dnaGroup = new THREE.Group();

    const pairCount = 55;
    const radius = 3.2;
    const pitch = 0.52;
    const sphereGeo = new THREE.SphereGeometry(0.18, 16, 16);

    // Glowing materials
    const amberMat = new THREE.MeshStandardMaterial({
      color: 0xff7b29,
      emissive: 0xff5500,
      emissiveIntensity: 0.9,
      roughness: 0.2,
      metalness: 0.8
    });

    const cyanMat = new THREE.MeshStandardMaterial({
      color: 0x00e5ff,
      emissive: 0x0088cc,
      emissiveIntensity: 0.9,
      roughness: 0.2,
      metalness: 0.8
    });

    const rungMat = new THREE.MeshStandardMaterial({
      color: 0x243548,
      emissive: 0x112233,
      emissiveIntensity: 0.4,
      roughness: 0.4,
      metalness: 0.5
    });

    for (let i = 0; i < pairCount; i++) {
      const angle = i * 0.38;
      const y = (i - pairCount / 2) * pitch;

      const x1 = Math.cos(angle) * radius;
      const z1 = Math.sin(angle) * radius;

      const x2 = Math.cos(angle + Math.PI) * radius;
      const z2 = Math.sin(angle + Math.PI) * radius;

      // Base 1 (Amber Strand)
      const b1 = new THREE.Mesh(sphereGeo, amberMat);
      b1.position.set(x1, y, z1);
      dnaGroup.add(b1);

      // Base 2 (Cyan Strand)
      const b2 = new THREE.Mesh(sphereGeo, cyanMat);
      b2.position.set(x2, y, z2);
      dnaGroup.add(b2);

      // Connecting Base-pair Rung Cylinder
      const p1 = new THREE.Vector3(x1, y, z1);
      const p2 = new THREE.Vector3(x2, y, z2);
      const dist = p1.distanceTo(p2);
      const rungGeo = new THREE.CylinderGeometry(0.04, 0.04, dist, 8);
      const rung = new THREE.Mesh(rungGeo, rungMat);

      // Position & align cylinder between p1 and p2
      rung.position.copy(p1).add(p2).multiplyScalar(0.5);
      rung.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        p2.clone().sub(p1).normalize()
      );
      dnaGroup.add(rung);
    }

    dnaGroup.position.set(3.5, 0, 0);
    dnaGroup.rotation.z = 0.35;
    scene.add(dnaGroup);
  }

  // ==========================================================================
  // 4. OBJECT 2: CYBERNETIC CHIP / NEURAL HUD (Halion Tribute)
  // ==========================================================================
  function createCyberneticChip() {
    chipGroup = new THREE.Group();

    // 1. Transparent Glass Prism Body
    const boxGeo = new THREE.BoxGeometry(6.5, 8.5, 0.6);
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x051322,
      emissive: 0x010811,
      roughness: 0.08,
      metalness: 0.1,
      transmission: 0.88,
      transparent: true,
      opacity: 0.75,
      ior: 1.52,
      reflectivity: 0.95
    });
    const chipBody = new THREE.Mesh(boxGeo, glassMat);
    chipGroup.add(chipBody);

    // 2. Beveled Metallic Outer Frame
    const edgesGeo = new THREE.EdgesGeometry(boxGeo);
    const edgesMat = new THREE.LineBasicMaterial({
      color: 0x00e5ff,
      linewidth: 2,
      transparent: true,
      opacity: 0.65
    });
    const frame = new THREE.LineSegments(edgesGeo, edgesMat);
    chipGroup.add(frame);

    // 3. Central Circular Quantum Neural Circuit (Halion emblem)
    const ringGeo1 = new THREE.TorusGeometry(1.6, 0.05, 16, 64);
    const ringMat1 = new THREE.MeshStandardMaterial({
      color: 0x00e5ff,
      emissive: 0x00e5ff,
      emissiveIntensity: 1.2,
      roughness: 0.2
    });
    const ring1 = new THREE.Mesh(ringGeo1, ringMat1);
    chipGroup.add(ring1);

    const ringGeo2 = new THREE.TorusGeometry(2.2, 0.03, 16, 64);
    const ringMat2 = new THREE.MeshStandardMaterial({
      color: 0xff8438,
      emissive: 0xff5500,
      emissiveIntensity: 0.8
    });
    const ring2 = new THREE.Mesh(ringGeo2, ringMat2);
    chipGroup.add(ring2);

    // 4. Micro-Pins / Neural Bus Traces radiating outward
    const traceMat = new THREE.LineBasicMaterial({
      color: 0x00e5ff,
      transparent: true,
      opacity: 0.45
    });
    const traceCount = 24;
    for (let i = 0; i < traceCount; i++) {
      const angle = (i / traceCount) * Math.PI * 2;
      const rInner = 2.3;
      const rOuter = 3.6 + (i % 3) * 0.4;
      const points = [
        new THREE.Vector3(Math.cos(angle) * rInner, Math.sin(angle) * rInner, 0.05),
        new THREE.Vector3(Math.cos(angle) * rOuter, Math.sin(angle) * rOuter, 0.05)
      ];
      const traceGeo = new THREE.BufferGeometry().setFromPoints(points);
      const traceLine = new THREE.Line(traceGeo, traceMat);
      chipGroup.add(traceLine);
    }

    chipGroup.position.set(0, 0, -15); // Starts hidden behind scene
    chipGroup.scale.set(0.01, 0.01, 0.01);
    scene.add(chipGroup);
  }

  // ==========================================================================
  // 5. OBJECT 3: NEURAL POINT-CLOUD MATRIX (Kin Tribute)
  // ==========================================================================
  function createParticleCloud() {
    const particleCount = 2800;
    particlesGeometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const originalPositions = new Float32Array(particleCount * 3);

    const color1 = new THREE.Color(0x00e5ff); // Cyan
    const color2 = new THREE.Color(0xff8438); // Amber
    const color3 = new THREE.Color(0xa855f7); // Violet

    for (let i = 0; i < particleCount; i++) {
      // Golden Spiral distribution forming a volumetric brain/connectome sphere
      const phi = Math.acos(-1 + (2 * i) / particleCount);
      const theta = Math.sqrt(particleCount * Math.PI) * phi;
      const r = 9 + (Math.random() - 0.5) * 5.5;

      const x = r * Math.sin(phi) * Math.cos(theta);
      const y = (r * Math.sin(phi) * Math.sin(theta)) * 0.75; // flatten slightly like a brain
      const z = r * Math.cos(phi);

      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;

      originalPositions[i * 3] = x;
      originalPositions[i * 3 + 1] = y;
      originalPositions[i * 3 + 2] = z;

      // Color interpolation
      const t = Math.random();
      const c = t < 0.5 ? color1.clone().lerp(color2, t * 2) : color2.clone().lerp(color3, (t - 0.5) * 2);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    particlesGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    particlesGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    particlesGeometry.userData.originalPositions = originalPositions;

    // Particle sprite texture generated programmatically
    const pCanvas = document.createElement('canvas');
    pCanvas.width = 32;
    pCanvas.height = 32;
    const pCtx = pCanvas.getContext('2d');
    const grad = pCtx.createRadialGradient(16, 16, 0, 16, 16, 16);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.3, 'rgba(0,229,255,0.7)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    pCtx.fillStyle = grad;
    pCtx.fillRect(0, 0, 32, 32);

    const pTexture = new THREE.CanvasTexture(pCanvas);

    particlesMaterial = new THREE.PointsMaterial({
      size: 0.35,
      map: pTexture,
      transparent: true,
      vertexColors: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.05
    });

    particleCloud = new THREE.Points(particlesGeometry, particlesMaterial);
    particleCloud.position.set(0, 0, -30);
    scene.add(particleCloud);
  }

  // ==========================================================================
  // 6. SCROLL & CAMERA INTERPOLATION ENGINE
  // ==========================================================================
  function onScroll() {
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    targetScrollProgress = docHeight > 0 ? window.scrollY / docHeight : 0;
  }

  function updateScrollytelling(progress) {
    const spatialHud = document.getElementById('spatial-hud');
    const spineFill = document.getElementById('spine-fill');
    const spineSteps = document.querySelectorAll('.spine-step');
    const navLinks = document.querySelectorAll('.nav-link');

    // Update spine indicator fill
    if (spineFill) {
      spineFill.style.height = `${progress * 100}%`;
    }

    // Determine current active section step (0 to 4)
    let currentStep = 0;
    if (progress < 0.18) currentStep = 0;
    else if (progress < 0.42) currentStep = 1;
    else if (progress < 0.68) currentStep = 2;
    else if (progress < 0.88) currentStep = 3;
    else currentStep = 4;

    spineSteps.forEach((step, idx) => {
      step.classList.toggle('active', idx === currentStep);
    });

    navLinks.forEach((link) => {
      const stage = parseInt(link.getAttribute('data-stage'), 10);
      link.classList.toggle('active', stage === currentStep);
    });

    // ------------------------------------------------------------------------
    // STAGE TRANSITIONS IN 3D
    // ------------------------------------------------------------------------

    // STAGE 0: GENOME INTRO (progress 0.0 -> 0.22)
    if (progress < 0.25) {
      const p = progress / 0.25;

      // DNA in primary focus
      dnaGroup.visible = true;
      dnaGroup.scale.set(1 - p * 0.4, 1 - p * 0.4, 1 - p * 0.4);
      dnaGroup.position.set(3.5 - p * 6, -p * 2, -p * 15);
      dnaGroup.rotation.y = scrollProgress * 4;

      // Chip hidden
      chipGroup.scale.set(0.01, 0.01, 0.01);
      chipGroup.position.set(0, 0, -25);
      if (spatialHud) spatialHud.classList.remove('visible');

      // Particle cloud faint
      particlesMaterial.opacity = 0.08 + p * 0.1;
      particleCloud.position.set(0, 0, -25);

      // Camera
      camera.position.set(0, 0, 24 - p * 8);
      camera.lookAt(0, 0, 0);
    }
    // STAGE 1: NEUROTECH & CHIP HUD (progress 0.25 -> 0.50)
    else if (progress < 0.50) {
      const p = (progress - 0.25) / 0.25;

      // DNA fades away to background
      dnaGroup.visible = true;
      dnaGroup.position.set(-3.5 - p * 8, -2 - p * 4, -15 - p * 20);

      // Cybernetic Chip zooms into macro focus (Halion Style)
      chipGroup.visible = true;
      const chipScale = THREE.MathUtils.lerp(0.01, 1.25, Math.min(p * 1.5, 1));
      chipGroup.scale.set(chipScale, chipScale, chipScale);
      const targetX = window.innerWidth > 1024 ? 4.8 : 0;
      chipGroup.position.set(
        THREE.MathUtils.lerp(0, targetX, p),
        0,
        THREE.MathUtils.lerp(-15, 6, Math.min(p * 1.2, 1))
      );
      chipGroup.rotation.y = 0.4 + p * 0.8;
      chipGroup.rotation.x = 0.2 - p * 0.3;

      // Show Halion-style 3D HUD Callouts when chip is docked
      if (spatialHud) {
        if (p > 0.3 && p < 0.95) {
          spatialHud.classList.add('visible');
        } else {
          spatialHud.classList.remove('visible');
        }
      }

      particlesMaterial.opacity = 0.18 + p * 0.2;
      camera.position.set(0, 0, 16);
      camera.lookAt(0, 0, 0);
    }
    // STAGE 2: PROJECTS & PARTICLE MATRIX (progress 0.50 -> 0.75)
    else if (progress < 0.75) {
      const p = (progress - 0.50) / 0.25;

      if (spatialHud) spatialHud.classList.remove('visible');

      // Chip dissolves into the distance
      chipGroup.position.set(2.5 + p * 6, p * 4, 6 - p * 25);
      chipGroup.scale.set(
        Math.max(0.01, 1.25 - p * 1.2),
        Math.max(0.01, 1.25 - p * 1.2),
        Math.max(0.01, 1.25 - p * 1.2)
      );

      // Particle Cloud explodes into the foreground (Kin Style)
      particleCloud.visible = true;
      particlesMaterial.opacity = THREE.MathUtils.lerp(0.38, 0.75, p);
      particleCloud.position.set(0, 0, THREE.MathUtils.lerp(-20, 2, p));
      particleCloud.rotation.y = p * 1.8;

      camera.position.set(0, 0, 16);
      camera.lookAt(0, 0, 0);
    }
    // STAGE 3 & 4: SKILLS & TERMINAL (progress 0.75 -> 1.0)
    else {
      const p = (progress - 0.75) / 0.25;

      if (spatialHud) spatialHud.classList.remove('visible');

      // Vast ambient neural connectome floating in background
      particleCloud.visible = true;
      particlesMaterial.opacity = 0.65 - p * 0.2;
      particleCloud.position.set(0, -p * 3, 2 - p * 6);
      particleCloud.rotation.y = 1.8 + p * 1.2;

      dnaGroup.visible = false;
      chipGroup.visible = false;

      camera.position.set(0, -p * 2, 16);
      camera.lookAt(0, 0, 0);
    }
  }

  // ==========================================================================
  // 7. ANIMATION LOOP & PARTICLE INTERACTIVITY
  // ==========================================================================
  let clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);

    const delta = clock.getDelta();
    const elapsedTime = clock.getElapsedTime();

    // Smooth Lerp on scroll
    scrollProgress += (targetScrollProgress - scrollProgress) * 0.065;
    updateScrollytelling(scrollProgress);

    // Mouse parallax lerp
    mouse.x += (mouse.targetX - mouse.x) * 0.05;
    mouse.y += (mouse.targetY - mouse.y) * 0.05;

    // Apply gentle mouse parallax to camera
    camera.position.x += (mouse.x * 1.8 - camera.position.x) * 0.03;
    camera.position.y += (-mouse.y * 1.2 - camera.position.y) * 0.03;

    // Continuous idle animations
    if (dnaGroup && dnaGroup.visible) {
      dnaGroup.rotation.y += delta * 0.35;
    }

    if (chipGroup && chipGroup.visible) {
      chipGroup.rotation.z = Math.sin(elapsedTime * 0.8) * 0.04;
    }

    if (particleCloud && particleCloud.visible) {
      particleCloud.rotation.x = Math.sin(elapsedTime * 0.2) * 0.1;
      particleCloud.rotation.z = Math.cos(elapsedTime * 0.25) * 0.08;

      // Subtle dynamic particle wave simulation
      const positions = particlesGeometry.attributes.position.array;
      const originals = particlesGeometry.userData.originalPositions;
      for (let i = 0; i < positions.length; i += 3) {
        const ox = originals[i];
        const oy = originals[i + 1];
        const oz = originals[i + 2];
        const wave = Math.sin(elapsedTime * 1.5 + ox * 0.2 + oy * 0.2) * 0.35;
        positions[i] = ox + (mouse.x * 0.5);
        positions[i + 1] = oy + wave;
        positions[i + 2] = oz;
      }
      particlesGeometry.attributes.position.needsUpdate = true;
    }

    renderer.render(scene, camera);
  }

  // ==========================================================================
  // 8. EVENT HANDLERS
  // ==========================================================================
  function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  }

  function onMouseMove(e) {
    mouse.targetX = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.targetY = (e.clientY / window.innerHeight) * 2 - 1;
  }

  // ==========================================================================
  // 9. SYSTEM CLOCK & TELEMETRY
  // ==========================================================================
  function startClock() {
    const clockEl = document.getElementById('hud-clock');
    if (!clockEl) return;

    function tick() {
      const now = new Date();
      // Indian Standard Time
      const options = { timeZone: 'Asia/Kolkata', hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' };
      const timeStr = now.toLocaleTimeString('en-GB', options);
      clockEl.textContent = `${timeStr} IST`;
    }
    tick();
    setInterval(tick, 1000);
  }

  // ==========================================================================
  // 10. WEB AUDIO API SYNTHESIZER
  // ==========================================================================
  function setupAudio() {
    const audioBtn = document.getElementById('audio-toggle');
    if (!audioBtn) return;

    audioBtn.addEventListener('click', () => {
      if (!isAudioActive) {
        initSynth();
        isAudioActive = true;
        audioBtn.classList.add('highlight');
        audioBtn.querySelector('.btn-text').textContent = 'AUDIO [ON]';
        playBleep(880, 0.12);
      } else {
        stopSynth();
        isAudioActive = false;
        audioBtn.classList.remove('highlight');
        audioBtn.querySelector('.btn-text').textContent = 'AUDIO [OFF]';
      }
    });
  }

  function initSynth() {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AudioContext();

      // Master gain
      masterGain = audioCtx.createGain();
      masterGain.gain.setValueAtTime(0.06, audioCtx.currentTime);
      masterGain.connect(audioCtx.destination);

      // Ambient low-frequency binaural drone (55Hz & 57Hz)
      ambientOsc1 = audioCtx.createOscillator();
      ambientOsc1.type = 'sine';
      ambientOsc1.frequency.setValueAtTime(55, audioCtx.currentTime);

      ambientOsc2 = audioCtx.createOscillator();
      ambientOsc2.type = 'sine';
      ambientOsc2.frequency.setValueAtTime(57.5, audioCtx.currentTime);

      const filter = audioCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(320, audioCtx.currentTime);

      ambientOsc1.connect(filter);
      ambientOsc2.connect(filter);
      filter.connect(masterGain);

      ambientOsc1.start();
      ambientOsc2.start();
    } catch (err) {
      console.warn('Web Audio not supported or blocked by browser:', err);
    }
  }

  function stopSynth() {
    if (audioCtx) {
      audioCtx.close();
      audioCtx = null;
    }
  }

  function playBleep(freq, duration) {
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    g.gain.setValueAtTime(0.08, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
    osc.connect(g);
    g.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  }

  // ==========================================================================
  // 11. INTERACTIVE CYBERPUNK TERMINAL
  // ==========================================================================
  function setupTerminal() {
    const input = document.getElementById('terminal-input');
    const body = document.getElementById('terminal-body');
    if (!input || !body) return;

    const COMMANDS = {
      help: `Available commands:
  - <span class="highlight">bio</span>: Summary of academic & research background
  - <span class="highlight">projects</span>: Highlighted technical deployments & repos
  - <span class="highlight">interests</span>: Focus areas in AI, Genetics & Neuroscience
  - <span class="highlight">skills</span>: Technical and biological toolchain
  - <span class="highlight">github</span>: Link to GitHub (@OMORJEEVAN)
  - <span class="highlight">contact</span>: Direct communication channels
  - <span class="highlight">clear</span>: Clear terminal window`,

      bio: `Arit Patra
  Institution: Indian Institute of Technology (IIT) Kharagpur
  Department: Biotechnology and Biochemical Engineering
  Mission: Integrating Machine Learning & Systems Architecture with In-Vitro Biology.`,

      interests: `Core Research Vectors:
  1. In-Vitro Biological Neural Networks (Live neurons on Microelectrode Arrays)
  2. Genetic Manipulation & CRISPR editing sequence modeling
  3. Long-Context NLP, Graph Neural Networks, and RAG architectures
  4. Cryptographic zero-trust systems & low-latency API backends`,

      projects: `Featured Projects:
  1. <strong class="highlight">doom-neuron</strong>: Biological neurons trained to play Doom (In-Vitro ML)
  2. <strong class="highlight">KDSH NLP Coherence Engine</strong>: Global consistency across long documents
  3. <strong class="highlight">VaultDesk</strong>: Zero-telemetry desktop cryptographic password vault
  4. <strong class="highlight">TigerRAG</strong>: Modular retrieval augmented generation engine
  5. <strong class="highlight">open-iit</strong>: Predictive Right-Party Contact optimization`,

      skills: `Stack:
  - Languages: Python (Async, C-Ext), TypeScript, C++, JavaScript
  - Deep Learning: PyTorch, Hugging Face, Transformers, Scikit-Learn
  - Bio: MEA Electrophysiology, Biopython, CRISPR Target Modeling
  - Infra: REST APIs, Argon2id, Docker, Git, Linux`,

      github: `GitHub: <a href="https://github.com/OMORJEEVAN" target="_blank" style="color:#00e5ff">https://github.com/OMORJEEVAN</a>`,

      contact: `Direct Transmission:
  Email: <a href="mailto:aritpatra.iitkgp@gmail.com" style="color:#00e5ff">aritpatra.iitkgp@gmail.com</a>
  GitHub: <a href="https://github.com/OMORJEEVAN" target="_blank" style="color:#00e5ff">@OMORJEEVAN</a>
  Location: IIT Kharagpur, India`
    };

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const cmd = input.value.trim().toLowerCase();
        if (!cmd) return;

        // Print entered command
        const cmdLine = document.createElement('div');
        cmdLine.className = 'terminal-line mono prompt-line';
        cmdLine.innerHTML = `<span class="prompt-user">arit@kgp:~$</span> <span>${escapeHtml(cmd)}</span>`;
        body.insertBefore(cmdLine, input.parentElement);

        if (cmd === 'clear') {
          // Clear all except current prompt
          const lines = body.querySelectorAll('.terminal-line:not(.prompt-line)');
          lines.forEach((l) => l.remove());
        } else if (COMMANDS[cmd]) {
          const respLine = document.createElement('div');
          respLine.className = 'terminal-line mono output';
          respLine.innerHTML = COMMANDS[cmd].replace(/\n/g, '<br>');
          body.insertBefore(respLine, input.parentElement);
        } else {
          const errLine = document.createElement('div');
          errLine.className = 'terminal-line mono output error';
          errLine.textContent = `bash: command not found: ${cmd}. Type 'help' for command list.`;
          body.insertBefore(errLine, input.parentElement);
        }

        input.value = '';
        body.scrollTop = body.scrollHeight;

        if (isAudioActive) {
          playBleep(520, 0.05);
        }
      }
    });

    function escapeHtml(str) {
      return str.replace(/[&<>'"]/g, (tag) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        "'": '&#39;',
        '"': '&quot;'
      }[tag] || tag));
    }
  }

  // ==========================================================================
  // 12. COPY EMAIL CLIPBOARD
  // ==========================================================================
  function setupCopyEmail() {
    const copyBtn = document.getElementById('copy-email-btn');
    if (!copyBtn) return;

    copyBtn.addEventListener('click', () => {
      const email = 'aritpatra.iitkgp@gmail.com';
      navigator.clipboard.writeText(email).then(() => {
        const originalVal = copyBtn.querySelector('.badge-val').textContent;
        copyBtn.querySelector('.badge-val').textContent = 'COPIED TO CLIPBOARD!';
        copyBtn.querySelector('.copy-icon').textContent = '✅';
        setTimeout(() => {
          copyBtn.querySelector('.badge-val').textContent = originalVal;
          copyBtn.querySelector('.copy-icon').textContent = '📋';
        }, 2000);
      }).catch(() => {
        window.location.href = `mailto:${email}`;
      });
    });
  }

  // ==========================================================================
  // INITIALIZATION ON DOM READY
  // ==========================================================================
  window.addEventListener('DOMContentLoaded', () => {
    initThree();
    animate();
    startClock();
    setupAudio();
    setupTerminal();
    setupCopyEmail();
  });

})();
