/* ==========================================================================
   NAKAYA — PHD-LEVEL REAL-TIME 3D WEBGL ARCHITECTURE
   1. Full-Viewport Scroll-Reactive GLSL Shader Atmosphere (#ambient3d)
   2. Hero Procedural-PMREM 24K Gold Kinetic Astrolabe & 360° Drag Orbit (#hero3d)
   100% local Three.js — zero CDN dependency, works on http://, https://, file://
   ========================================================================== */

(() => {
  'use strict';

  const THREE = window.THREE;
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function damp(cur, tgt, lambda, dt) {
    return cur + (tgt - cur) * (1 - Math.exp(-lambda * dt));
  }

  /* ---------- World Palette Registry for Scroll-Reactive 3D Lighting ---------- */
  const WORLD_THEMES = {
    home: { a: [0.96, 0.82, 0.42], b: [0.06, 0.72, 0.51] },
    worlds: { a: [0.96, 0.82, 0.42], b: [0.14, 0.80, 0.58] },
    cosmetics: { a: [0.96, 0.45, 0.71], b: [1.0, 0.85, 0.72] },
    spices: { a: [0.98, 0.75, 0.14], b: [0.95, 0.38, 0.12] },
    clothing: { a: [0.38, 0.65, 0.98], b: [0.95, 0.25, 0.37] },
    'malu-ambul': { a: [0.98, 0.57, 0.24], b: [0.88, 0.68, 0.24] },
    polos: { a: [0.98, 0.80, 0.08], b: [0.13, 0.77, 0.37] },
    advance: { a: [0.96, 0.82, 0.42], b: [0.96, 0.62, 0.04] },
    order: { a: [0.15, 0.82, 0.45], b: [0.96, 0.82, 0.42] },
  };

  let targetColorA = [...WORLD_THEMES.home.a];
  let targetColorB = [...WORLD_THEMES.home.b];
  let curColorA = [...WORLD_THEMES.home.a];
  let curColorB = [...WORLD_THEMES.home.b];

  window.NAKAYA_3D = Object.freeze({
    setTheme(worldId) {
      const t = WORLD_THEMES[worldId] || WORLD_THEMES.home;
      targetColorA = [...t.a];
      targetColorB = [...t.b];
    },
  });

  /* ---------- Procedural Studio HDR Environment Map (PMREM) ---------- */
  function createLuxuryStudioEnv(renderer) {
    if (!THREE || typeof THREE.PMREMGenerator !== 'function') return null;
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      pmrem.compileEquirectangularShader();

      const envScene = new THREE.Scene();
      envScene.background = new THREE.Color(0x04110c);

      const addPanel = (color, pos, scale, rotY = 0, rotX = 0) => {
        const mesh = new THREE.Mesh(
          new THREE.PlaneGeometry(scale[0], scale[1]),
          new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })
        );
        mesh.position.set(pos[0], pos[1], pos[2]);
        mesh.rotation.set(rotX, rotY, 0);
        envScene.add(mesh);
      };

      // Warm champagne overhead key light panel
      addPanel(0xfff4cf, [0, 8, 2], [14, 14], 0, Math.PI / 2);
      // Warm 24K gold right softbox
      addPanel(0xffd269, [9, 2, 4], [10, 12], -Math.PI / 2.2, 0);
      // Luxury emerald left bounce
      addPanel(0x14b885, [-9, -1, 3], [10, 10], Math.PI / 2.2, 0);
      // Rose-gold rear rim light
      addPanel(0xf9a8d4, [-4, 4, -8], [10, 8], 0.3, 0);
      // Crisp white specular accent strip
      addPanel(0xffffff, [4, 6, 7], [6, 3], -0.4, 0.3);

      const envRT = pmrem.fromScene(envScene, 0.04);
      pmrem.dispose();
      return envRT.texture;
    } catch {
      return null;
    }
  }

  /* ========================================================================
     1. FULL-VIEWPORT PERSISTENT GLSL VOLUMETRIC BOKEH PARTICLE FIELD
     ======================================================================== */
  (function initAmbientField() {
    const ambCanvas = document.getElementById('ambient3d');
    if (!THREE || !ambCanvas || prefersReduced) return;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas: ambCanvas,
        antialias: false,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(dpr);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.z = 22;

    const isMobile = window.innerWidth < 768;
    const count = isMobile ? 160 : 380;
    const positions = new Float32Array(count * 3);
    const scales = new Float32Array(count);
    const seeds = new Float32Array(count);
    const mixes = new Float32Array(count);

    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 44;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 30;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 26 - 4;
      scales[i] = 0.5 + Math.random() * 1.9;
      seeds[i] = Math.random() * Math.PI * 2;
      mixes[i] = Math.random();
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
    geo.setAttribute('aMix', new THREE.BufferAttribute(mixes, 1));

    const uniforms = {
      uTime: { value: 0 },
      uScroll: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uColorA: { value: new THREE.Color(curColorA[0], curColorA[1], curColorA[2]) },
      uColorB: { value: new THREE.Color(curColorB[0], curColorB[1], curColorB[2]) },
      uPixelRatio: { value: dpr },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        uniform float uTime;
        uniform float uScroll;
        uniform vec2 uMouse;
        uniform float uPixelRatio;
        attribute float aScale;
        attribute float aSeed;
        attribute float aMix;
        varying float vMix;
        varying float vAlpha;

        void main() {
          vec3 p = position;
          float t = uTime * 0.34 + aSeed;
          p.x += sin(t * 0.9 + p.y * 0.14) * 0.95 + uMouse.x * (0.8 + aMix * 1.4);
          p.y += cos(t * 0.72 + p.x * 0.12) * 0.85 + uMouse.y * (0.6 + aMix * 1.0);
          p.y = mod(p.y + uScroll * 0.008 + 15.0, 30.0) - 15.0;
          p.z += sin(t * 0.5 + aSeed) * 1.2;

          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;

          float pulse = 0.65 + 0.35 * sin(uTime * 1.6 + aSeed * 3.0);
          gl_PointSize = aScale * pulse * uPixelRatio * (155.0 / max(1.0, -mv.z));
          vMix = aMix;
          vAlpha = smoothstep(-28.0, -4.0, mv.z) * (0.28 + 0.34 * pulse);
        }
      `,
      fragmentShader: `
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        varying float vMix;
        varying float vAlpha;

        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          if (d > 0.5) discard;
          float core = smoothstep(0.5, 0.04, d);
          float halo = pow(core, 2.1);
          vec3 col = mix(uColorA, uColorB, vMix);
          gl_FragColor = vec4(col, halo * vAlpha);
        }
      `,
    });

    const points = new THREE.Points(geo, mat);
    scene.add(points);

    let mx = 0;
    let my = 0;
    let tmx = 0;
    let tmy = 0;

    window.addEventListener(
      'pointermove',
      (e) => {
        tmx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
        tmy = -(e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      },
      { passive: true }
    );

    function resize() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
    }
    resize();
    window.addEventListener('resize', resize, { passive: true });

    let prev = performance.now() * 0.001;
    function tickAmbient(nowMs) {
      requestAnimationFrame(tickAmbient);
      if (document.hidden) return;

      const now = nowMs * 0.001;
      const dt = Math.min(0.05, Math.max(0.001, now - prev));
      prev = now;

      mx = damp(mx, tmx, 3.2, dt);
      my = damp(my, tmy, 3.2, dt);

      for (let i = 0; i < 3; i += 1) {
        curColorA[i] = damp(curColorA[i], targetColorA[i], 3.0, dt);
        curColorB[i] = damp(curColorB[i], targetColorB[i], 3.0, dt);
      }

      uniforms.uTime.value += dt;
      uniforms.uScroll.value = window.scrollY;
      uniforms.uMouse.value.set(mx, my);
      uniforms.uColorA.value.setRGB(curColorA[0], curColorA[1], curColorA[2]);
      uniforms.uColorB.value.setRGB(curColorB[0], curColorB[1], curColorB[2]);

      points.rotation.y = mx * 0.09;
      points.rotation.x = my * 0.06;
      renderer.render(scene, camera);
    }

    requestAnimationFrame(tickAmbient);
  })();

  /* ========================================================================
     2. HERO INTERACTIVE 3D ASTROLABE, PMREM GOLD & 360° DRAG ORBIT STAGE
     ======================================================================== */
  const stage = document.getElementById('stage3d');
  const canvas = document.getElementById('hero3d');
  const coin = document.getElementById('holoCoin');
  const jewels = [...document.querySelectorAll('#holoOrbit .orbit-jewel')];
  const labelEl = document.getElementById('orbLabel');
  if (!stage) return;

  /* ---------- Interactive Hover HUD on 5 Orbiting Category Jewels ---------- */
  let pausedOrbit = false;
  let activeJewelIdx = -1;

  jewels.forEach((j, idx) => {
    j.addEventListener('pointerenter', () => {
      pausedOrbit = true;
      activeJewelIdx = idx;
      if (labelEl) {
        labelEl.textContent = `${j.getAttribute('data-label') || ''} →`;
        labelEl.classList.add('is-shown');
      }
    });
    j.addEventListener('pointerleave', () => {
      pausedOrbit = false;
      activeJewelIdx = -1;
      if (labelEl) labelEl.classList.remove('is-shown');
    });
  });

  /* ---------- Interactive Pointer Tilt + 360° Drag-to-Orbit Physics ---------- */
  let targetX = 0;
  let targetY = 0;
  let curX = 0;
  let curY = 0;

  let dragging = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragMoved = false;
  let dragVelX = 0;
  let dragSpinY = 0;
  let dragSpinX = 0;
  let targetSpinX = 0;

  stage.addEventListener('pointerdown', (e) => {
    if (e.target.closest('a, button')) return;
    dragging = true;
    dragMoved = false;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    stage.classList.add('is-dragging');
    stage.setPointerCapture?.(e.pointerId);
  });

  stage.addEventListener('pointermove', (e) => {
    const r = stage.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return;

    if (dragging) {
      const dx = e.clientX - dragStartX;
      const dy = e.clientY - dragStartY;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) dragMoved = true;
      dragVelX = dx * 0.011;
      targetSpinX = Math.max(-0.55, Math.min(0.55, targetSpinX + dy * 0.005));
    }

    const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
    const ny = ((e.clientY - r.top) / r.height) * 2 - 1;
    targetY = nx * 18;
    targetX = -ny * 14;
  });

  function endDrag() {
    dragging = false;
    stage.classList.remove('is-dragging');
  }

  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);
  stage.addEventListener('pointerleave', () => {
    endDrag();
    targetX = 0;
    targetY = 0;
    targetSpinX = 0;
  });

  // Prevent accidental click right after dragging
  stage.addEventListener(
    'click',
    (e) => {
      if (dragMoved) {
        e.preventDefault();
        dragMoved = false;
      }
    },
    true
  );

  /* ---------- Real-Time Three.js PBR Metallic Astrolabe Scene ---------- */
  let threeRender = null;

  if (THREE && canvas) {
    try {
      const renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      if (THREE.SRGBColorSpace) renderer.outputColorSpace = THREE.SRGBColorSpace;
      if (THREE.ACESFilmicToneMapping) {
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.24;
      }

      const scene = new THREE.Scene();
      const envTex = createLuxuryStudioEnv(renderer);
      if (envTex) scene.environment = envTex;

      const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
      camera.position.set(0, 0, 7.6);

      // Balanced 4-point cinema lighting
      scene.add(new THREE.AmbientLight(0xfff1cc, 0.95));
      const key = new THREE.DirectionalLight(0xffe49c, 2.8);
      key.position.set(5, 6, 7);
      scene.add(key);

      const roseRim = new THREE.PointLight(0xf472b6, 2.6, 20);
      roseRim.position.set(-4.6, 2.8, 3.2);
      scene.add(roseRim);

      const emeraldRim = new THREE.PointLight(0x10b981, 2.8, 22);
      emeraldRim.position.set(4.6, -2.8, 3.5);
      scene.add(emeraldRim);

      const royalRim = new THREE.PointLight(0x60a5fa, 1.8, 18);
      royalRim.position.set(0, -4.5, 4);
      scene.add(royalRim);

      const root = new THREE.Group();
      scene.add(root);

      // Materials: 24K Brushed Gold, Rose-Champagne, Deep Emerald Crystal
      const gold24k = new THREE.MeshStandardMaterial({
        color: 0xf7cf65,
        metalness: 0.96,
        roughness: 0.16,
        envMapIntensity: 1.45,
      });

      const champagneGold = new THREE.MeshStandardMaterial({
        color: 0xffe8a8,
        metalness: 0.94,
        roughness: 0.22,
        envMapIntensity: 1.35,
      });

      const emeraldGem = new THREE.MeshStandardMaterial({
        color: 0x059669,
        emissive: 0x022c22,
        emissiveIntensity: 0.7,
        metalness: 0.35,
        roughness: 0.12,
        envMapIntensity: 1.6,
      });

      const wireGold = new THREE.MeshBasicMaterial({
        color: 0xf5d06a,
        wireframe: true,
        transparent: true,
        opacity: 0.22,
      });

      // Outer Engraved Astrolabe Ring + 12 Precision Golden Compass Studs
      const outerGroup = new THREE.Group();
      const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(2.58, 0.024, 24, 160), gold24k);
      outerGroup.add(ringOuter);

      const studGeo = new THREE.OctahedronGeometry(0.068, 0);
      for (let i = 0; i < 12; i += 1) {
        const a = (i / 12) * Math.PI * 2;
        const stud = new THREE.Mesh(studGeo, i % 3 === 0 ? champagneGold : emeraldGem);
        stud.position.set(Math.cos(a) * 2.58, Math.sin(a) * 2.58, 0);
        stud.rotation.z = a;
        outerGroup.add(stud);
      }
      outerGroup.rotation.set(1.22, -0.26, 0);
      root.add(outerGroup);

      // Middle Counter-Rotating Equatorial Gold Gimbal
      const ringMid = new THREE.Mesh(new THREE.TorusGeometry(2.12, 0.028, 24, 150), champagneGold);
      ringMid.rotation.set(1.04, 0.36, 0);
      root.add(ringMid);

      // Inner Precision Gyroscope Ring
      const ringInner = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.018, 20, 128), gold24k);
      ringInner.rotation.set(0.52, 0.88, 0);
      root.add(ringInner);

      // Subtle Sculpted 3D Filigree Wireframe Geodesic Shell behind medallion
      const cage = new THREE.Mesh(new THREE.IcosahedronGeometry(1.52, 1), wireGold);
      root.add(cage);

      // Sculpted Floating 24K Gold & Emerald Diamond Crystals (Keplerian Orbits)
      const crystals = [];
      const gemGeoLarge = new THREE.OctahedronGeometry(0.115, 0);
      const gemGeoSmall = new THREE.OctahedronGeometry(0.072, 0);

      for (let i = 0; i < 16; i += 1) {
        const isEmerald = i % 4 === 0;
        const m = new THREE.Mesh(
          i % 2 === 0 ? gemGeoLarge : gemGeoSmall,
          isEmerald ? emeraldGem : gold24k
        );
        const ang = (i / 16) * Math.PI * 2;
        const rad = 1.82 + (i % 4) * 0.34;
        m.userData = {
          ang,
          rad,
          incl: (Math.random() - 0.5) * 1.45,
          spd: (i % 2 === 0 ? 1 : -1) * (0.24 + Math.random() * 0.32),
          spin: 0.7 + Math.random() * 1.1,
        };
        root.add(m);
        crystals.push(m);
      }

      // Custom-Shader Twinkling Golden Starlight Dust Cloud
      const pCount = 260;
      const pPos = new Float32Array(pCount * 3);
      const pSizes = new Float32Array(pCount);
      const pSeeds = new Float32Array(pCount);

      for (let i = 0; i < pCount; i += 1) {
        const r = 1.35 + Math.random() * 2.75;
        const th = Math.random() * Math.PI * 2;
        const ph = (Math.random() - 0.5) * Math.PI;
        pPos[i * 3] = r * Math.cos(th) * Math.cos(ph);
        pPos[i * 3 + 1] = r * Math.sin(ph);
        pPos[i * 3 + 2] = r * Math.sin(th) * Math.cos(ph);
        pSizes[i] = 0.6 + Math.random() * 1.6;
        pSeeds[i] = Math.random() * Math.PI * 2;
      }

      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
      pGeo.setAttribute('aSize', new THREE.BufferAttribute(pSizes, 1));
      pGeo.setAttribute('aSeed', new THREE.BufferAttribute(pSeeds, 1));

      const pUniforms = {
        uTime: { value: 0 },
        uRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      };

      const pMat = new THREE.ShaderMaterial({
        uniforms: pUniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: `
          uniform float uTime;
          uniform float uRatio;
          attribute float aSize;
          attribute float aSeed;
          varying float vGlow;
          void main() {
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            gl_Position = projectionMatrix * mv;
            float tw = 0.5 + 0.5 * sin(uTime * 2.4 + aSeed * 5.0);
            gl_PointSize = aSize * (0.7 + 0.6 * tw) * uRatio * (42.0 / max(1.0, -mv.z));
            vGlow = 0.45 + 0.55 * tw;
          }
        `,
        fragmentShader: `
          varying float vGlow;
          void main() {
            float d = length(gl_PointCoord - vec2(0.5));
            if (d > 0.5) discard;
            float s = pow(smoothstep(0.5, 0.02, d), 2.0);
            vec3 col = mix(vec3(0.96, 0.81, 0.42), vec3(1.0, 0.97, 0.85), s);
            gl_FragColor = vec4(col, s * vGlow * 0.92);
          }
        `,
      });

      const starDust = new THREE.Points(pGeo, pMat);
      root.add(starDust);

      function resize() {
        const rect = stage.getBoundingClientRect();
        const w = Math.max(240, rect.width);
        const h = Math.max(240, rect.height);
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      }
      resize();
      window.addEventListener('resize', resize, { passive: true });

      stage.classList.add('has-webgl');

      threeRender = (elapsed, rxDeg, ryDeg, spinY, spinX) => {
        outerGroup.rotation.z = -elapsed * 0.24 - spinY * 0.65;
        ringMid.rotation.z = elapsed * 0.34 + spinY * 0.9;
        ringInner.rotation.z = -elapsed * 0.29 + spinY * 0.5;
        cage.rotation.y = elapsed * 0.14 + spinY * 0.5;
        cage.rotation.x = elapsed * 0.08 + spinX * 0.4;
        starDust.rotation.y = elapsed * 0.08 + spinY * 0.35;
        pUniforms.uTime.value = elapsed;

        // Subtle dynamic orbit light sweep
        roseRim.position.x = Math.cos(elapsed * 0.45) * 4.8;
        emeraldRim.position.x = Math.sin(elapsed * 0.38) * 4.8;

        for (let i = 0; i < crystals.length; i += 1) {
          const c = crystals[i];
          const u = c.userData;
          const a = u.ang + elapsed * u.spd + spinY * 0.45;
          c.position.set(
            Math.cos(a) * u.rad,
            u.incl + Math.sin(elapsed * 1.45 + i) * 0.18,
            Math.sin(a) * u.rad * 0.68
          );
          c.rotation.x = elapsed * u.spin;
          c.rotation.y = elapsed * u.spin * 1.3;
        }

        root.rotation.x = rxDeg * 0.017 + spinX;
        root.rotation.y = ryDeg * 0.017 + spinY * 0.35;
        renderer.render(scene, camera);
      };
    } catch {
      threeRender = null;
    }
  }

  /* ---------- Pause Off-Screen to Save GPU & Battery ---------- */
  let visible = true;
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.04 }
    );
    io.observe(stage);
  }

  /* ---------- Unified 60/120fps Hero Orbit & Astrolabe Loop ---------- */
  let prev = performance.now() * 0.001;
  let elapsed = 0;
  let orbitAngle = 0;

  function tick(nowMs) {
    requestAnimationFrame(tick);
    if (!visible || document.hidden) return;

    const now = nowMs * 0.001;
    const dt = Math.min(0.05, Math.max(0.001, now - prev));
    prev = now;

    const speed = prefersReduced ? 0.06 : 1;
    elapsed += dt * speed;

    // Smooth inertia decay for 360° drag spin
    if (!dragging) {
      dragVelX = damp(dragVelX, 0, 4.5, dt);
    }
    dragSpinY += dragVelX;
    dragSpinX = damp(dragSpinX, targetSpinX, 6.0, dt);

    if (!pausedOrbit && !dragging) {
      orbitAngle += dt * 0.38 * speed;
    }
    orbitAngle += dragVelX * 0.85;

    curX = damp(curX, targetX, 6.2, dt);
    curY = damp(curY, targetY, 6.2, dt);

    // Central Sculpted 3D Golden NAKAYA Medallion with real perspective float
    if (coin) {
      const floatY = Math.sin(elapsed * 1.45) * 8;
      const swayY = Math.sin(elapsed * 0.7) * 12 + curY + dragVelX * 90;
      const swayX = Math.cos(elapsed * 0.55) * 5.5 + curX - dragSpinX * 18;
      coin.style.transform = `translate3d(-50%, calc(-50% + ${floatY.toFixed(2)}px), 28px) rotateX(${swayX.toFixed(2)}deg) rotateY(${swayY.toFixed(2)}deg)`;
    }

    // 5 Orbiting 3D Category Medallions with true Z-depth layering
    const rect = stage.getBoundingClientRect();
    const rx = Math.max(106, rect.width * 0.375);
    const ry = Math.max(68, rect.height * 0.245);

    for (let idx = 0; idx < jewels.length; idx += 1) {
      const j = jewels[idx];
      const a = orbitAngle + (idx / jewels.length) * Math.PI * 2;
      const x = Math.cos(a) * rx;
      const z = Math.sin(a); // -1 (back) to +1 (front)
      const y = z * ry + Math.sin(elapsed * 1.65 + idx) * 4.5;
      const isHovered = idx === activeJewelIdx;
      const scale = (0.82 + (z + 1) * 0.145) * (isHovered ? 1.12 : 1);
      const alpha = isHovered ? 1 : 0.6 + (z + 1) * 0.2;
      j.style.transform = `translate3d(calc(-50% + ${x.toFixed(1)}px), calc(-50% + ${y.toFixed(1)}px), ${(z * 70 + (isHovered ? 35 : 0)).toFixed(1)}px) scale(${scale.toFixed(3)})`;
      j.style.opacity = alpha.toFixed(3);
      j.style.zIndex = isHovered ? '14' : z >= 0 ? '9' : '3';
    }

    if (threeRender) {
      threeRender(elapsed, curX, curY, dragSpinY, dragSpinX);
    }
  }

  stage.classList.add('is-live');
  requestAnimationFrame(tick);
})();
