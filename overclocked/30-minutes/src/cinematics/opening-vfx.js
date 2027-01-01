/**
 * src/cinematics/opening-vfx.js
 * Disposable, low-draw-call AAA 3D props & VFX created exclusively for the Opening
 * Directed Scene (scene-opening.js) and 100% disposed on exit/skip.
 *
 * Includes:
 *   1. Holographic Keynote Glass Slate (beside Exec Desk): live CanvasTexture showing
 *      $VRDT hockey-stick valuation soaring to $10.0T while HEADCOUNT plunges to 1 (crown).
 *      Instantly communicates the premise WITHOUT reading!
 *   2. Desk Keynote Terminate Pulse Ring (ripples across obsidian desk on clicker press).
 *   3. Cathedral Volumetric Skylight God-Ray Shaft (custom Fresnel soft-edge GLSL shader).
 *   4. Executive Chair Caster Spark Ribbon (InstancedMesh zero-GC spark pool).
 *   5. West Elevator Boss Fog-Gate Shimmer + Volumetric Backlit Door Mist.
 *
 * Pure Native ES Module (.js) — receives THREE via ctx.THREE (zero top-level Three import).
 * Owned by Session 83 (@cinematics).
 */

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(e0, e1, x) {
  const t = clamp((x - e0) / Math.max(1e-6, e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Create the complete disposable 3D rig for the Opening Cinematic.
 * Safely no-ops if ctx.THREE or ctx.scene is unavailable (e.g. headless Node tests).
 */
export function createOpeningVFX(THREE, scene, opts = {}) {
  if (!THREE || !scene) {
    return {
      update() {},
      triggerDeskPulse() {},
      triggerElevatorGate() {},
      emitCasterSparks() {},
      setChartProgress() {},
      setSkylightIntensity() {},
      dispose() {},
    };
  }

  const root = new THREE.Group();
  root.name = 'cinematic_opening_vfx_root';
  scene.add(root);

  const disposables = [];
  const track = (item) => {
    if (item) disposables.push(item);
    return item;
  };

  const runNumber = opts.runNumber || 1;
  const isUsurper = Boolean(opts.isUsurper);
  const usurperName = opts.usurperName || '';
  const deskCenter = opts.deskCenter || [0, 0, -19.0];
  const bossSpawn = opts.bossSpawn || [0, 0, -6.0];
  const elevatorDoor = opts.elevatorDoor || [-18.9, 0, 0];

  // -------------------------------------------------------------------------
  // 1. HOLOGRAPHIC KEYNOTE SLATE ($VRDT Hockey Stick + Headcount 10 -> 1)
  // Sized & positioned tightly beside Jett's left shoulder (camera right)
  // above the desk rim so 100% of the chart stays inside the 38° keynote lens!
  // -------------------------------------------------------------------------
  const holoGroup = new THREE.Group();
  holoGroup.position.set(deskCenter[0] + 1.02, 1.56, deskCenter[2] - 0.38);
  holoGroup.rotation.y = -0.22;
  root.add(holoGroup);

  let holoCanvas = null;
  let holoCtx = null;
  let holoTex = null;
  let holoMat = null;
  let holoBorderMat = null;
  let lastDrawPhase = -1;

  if (typeof document !== 'undefined') {
    holoCanvas = document.createElement('canvas');
    holoCanvas.width = 512;
    holoCanvas.height = 300;
    holoCtx = holoCanvas.getContext('2d');
    holoTex = track(new THREE.CanvasTexture(holoCanvas));
    if (THREE.SRGBColorSpace) holoTex.colorSpace = THREE.SRGBColorSpace;
  }

  const holoGeo = track(new THREE.PlaneGeometry(1.08, 0.64));
  holoMat = track(
    new THREE.MeshBasicMaterial({
      map: holoTex || null,
      color: holoTex ? 0xffffff : 0x4cff1a,
      transparent: true,
      opacity: 0.94,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.NormalBlending,
    })
  );
  const holoMesh = new THREE.Mesh(holoGeo, holoMat);
  holoMesh.renderOrder = 12;
  holoGroup.add(holoMesh);

  // Subtle glowing projector pedestal beam underneath the slate
  const holoBeamGeo = track(new THREE.ConeGeometry(0.42, 0.58, 16, 1, true));
  const holoBeamMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x4cff1a,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const holoBeam = new THREE.Mesh(holoBeamGeo, holoBeamMat);
  holoBeam.position.set(0, -0.58, 0);
  holoBeam.rotation.x = Math.PI;
  holoGroup.add(holoBeam);

  // Crisp glowing outer hairline frame
  const frameGeo = track(new THREE.EdgesGeometry(holoGeo));
  holoBorderMat = track(
    new THREE.LineBasicMaterial({
      color: 0x4cff1a,
      transparent: true,
      opacity: 0.72,
    })
  );
  holoGroup.add(new THREE.LineSegments(frameGeo, holoBorderMat));

  function drawHoloSlate(layoffProgress, timeSec) {
    if (!holoCtx || !holoTex) return;
    const c = holoCtx;
    const w = 512;
    const h = 300;
    const p = clamp(layoffProgress, 0, 1);

    c.clearRect(0, 0, w, h);

    // Sleek obsidian translucent glass backing
    const bg = c.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, 'rgba(9, 14, 18, 0.90)');
    bg.addColorStop(1, 'rgba(13, 24, 20, 0.86)');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);

    // Subtle scanlines
    c.fillStyle = 'rgba(76, 255, 26, 0.04)';
    for (let y = 0; y < h; y += 6) c.fillRect(0, y, w, 2);

    // Top Header Bar
    c.fillStyle = 'rgba(76, 255, 26, 0.14)';
    c.fillRect(0, 0, w, 40);
    c.fillStyle = '#4CFF1A';
    c.font = '700 17px Inter, system-ui, sans-serif';
    c.fillText('▲ VERDANT SILICON  |  $VRDT', 16, 26);

    c.fillStyle = p > 0.35 ? '#FF3B5C' : '#94A3B8';
    c.font = '700 14px Inter, system-ui, sans-serif';
    const badgeText =
      runNumber >= 10
        ? `JIRA-0001 · RUN #${runNumber}`
        : isUsurper
          ? `ACTING CEO ALERT`
          : p > 0.35
            ? '● RESTRUCTURING LIVE'
            : '● Q4 ALL-HANDS';
    c.fillText(badgeText, 305, 25);

    // Left Panel: Axis-less Exponential Hockey-Stick Chart ($4.2T -> $10.0T!)
    c.strokeStyle = 'rgba(76, 255, 26, 0.28)';
    c.lineWidth = 1.5;
    c.strokeRect(16, 54, 232, 224);

    const valT = lerp(4.2, 10.0, smoothstep(0.05, 0.85, p));
    c.fillStyle = '#E2F8E8';
    c.font = '800 28px Inter, system-ui, sans-serif';
    c.fillText(`$${valT.toFixed(1)}T`, 28, 90);
    c.fillStyle = '#4CFF1A';
    c.font = '700 13px Inter, system-ui, sans-serif';
    c.fillText(p > 0.2 ? '▲ +138% VALUATION' : '▲ TARGET ROADMAP', 28, 110);

    // Bars (intentionally ZERO Y-axis numbers!)
    const bars = [0.12, 0.17, 0.24, 0.36, lerp(0.45, 0.96, smoothstep(0.0, 0.9, p))];
    const baseBottom = 258;
    const maxBarH = 128;
    for (let i = 0; i < bars.length; i++) {
      const bh = bars[i] * maxBarH;
      const bx = 32 + i * 40;
      const isHero = i === bars.length - 1;
      c.fillStyle = isHero ? '#4CFF1A' : 'rgba(76, 255, 26, 0.42)';
      c.fillRect(bx, baseBottom - bh, 26, bh);
      if (isHero && p > 0.1) {
        c.fillStyle = 'rgba(255, 255, 255, 0.55)';
        c.fillRect(bx, baseBottom - bh, 26, 4);
      }
    }
    c.fillStyle = 'rgba(180, 200, 190, 0.55)';
    c.font = '600 10px Inter, system-ui, sans-serif';
    c.fillText('*NO Y-AXIS NEEDED', 28, 273);

    // Right Panel: VISUAL HEADCOUNT DROP (10 Icons -> 9 Slash Red -> 1 Crown!)
    const rightBorder = p > 0.35 ? 'rgba(255, 42, 75, 0.65)' : 'rgba(76, 255, 26, 0.28)';
    c.strokeStyle = rightBorder;
    c.strokeRect(264, 54, 232, 224);

    c.fillStyle = '#CBD5E1';
    c.font = '700 13px Inter, system-ui, sans-serif';
    c.fillText('WORKFORCE HEADCOUNT', 278, 78);

    const aliveEmployees = Math.max(1, Math.round(lerp(10, 1, smoothstep(0.1, 0.72, p))));
    c.fillStyle = p > 0.25 ? '#FF2A4B' : '#4CFF1A';
    c.font = '900 42px Inter, system-ui, sans-serif';
    c.fillText(p > 0.72 ? '1' : `${aliveEmployees}00%`, 278, 126);

    if (p > 0.65) {
      c.fillStyle = '#F5B841';
      c.font = '800 16px Inter, system-ui, sans-serif';
      c.fillText('(JUST ME)', 318, 122);
    }

    // 10 crisp silhouette pills (row of 5 x 2) — instant non-verbal story!
    for (let i = 0; i < 10; i++) {
      const col = i % 5;
      const row = Math.floor(i / 5);
      const cx = 294 + col * 41;
      const cy = 170 + row * 44;
      const fired = p > 0.14 + i * 0.055;

      // Head + shoulders icon
      c.fillStyle = fired ? 'rgba(255, 42, 75, 0.28)' : '#4CFF1A';
      c.beginPath();
      c.arc(cx, cy - 8, 6.5, 0, Math.PI * 2);
      c.fill();
      c.beginPath();
      c.roundRect?.(cx - 10, cy + 1, 20, 11, 4);
      if (!c.roundRect) c.fillRect(cx - 10, cy + 1, 20, 11);
      c.fill();

      // Big crisp crimson X over each laid-off employee!
      if (fired) {
        c.strokeStyle = '#FF2A4B';
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(cx - 11, cy - 14);
        c.lineTo(cx + 11, cy + 12);
        c.moveTo(cx + 11, cy - 14);
        c.lineTo(cx - 11, cy + 12);
        c.stroke();
      }
    }

    // Dramatic red stamp overlay once triggered
    if (p > 0.45) {
      const pulse = 0.78 + Math.sin(timeSec * 14) * 0.22;
      c.save();
      c.translate(380, 224);
      c.rotate(-0.11);
      c.strokeStyle = `rgba(255, 42, 75, ${pulse.toFixed(2)})`;
      c.lineWidth = 3;
      c.fillStyle = 'rgba(20, 6, 10, 0.85)';
      c.fillRect(-94, -18, 188, 34);
      c.strokeRect(-94, -18, 188, 34);
      c.fillStyle = '#FF3B5C';
      c.font = '900 18px Inter, system-ui, sans-serif';
      c.textAlign = 'center';
      c.fillText('ALL LAID OFF', 0, 6);
      c.restore();
    }

    // Run-aware Easter Egg footer ticker (Run 2 Acting CEO / Run 10+ Kyle QA)
    if (runNumber >= 10) {
      c.fillStyle = 'rgba(34, 211, 238, 0.22)';
      c.fillRect(16, 279, 480, 17);
      c.fillStyle = '#22D3EE';
      c.font = '700 11px Inter, system-ui, sans-serif';
      c.fillText('● QA SPLIT TIMER DETECTED — KYLE (BOX-HEAD) CONNECTED TO WORKLINK', 24, 291);
    } else if (isUsurper && usurperName) {
      c.fillStyle = 'rgba(245, 184, 65, 0.22)';
      c.fillRect(16, 279, 480, 17);
      c.fillStyle = '#F5B841';
      c.font = '700 11px Inter, system-ui, sans-serif';
      c.fillText(`★ ELEVATOR EXPRESS: ACTING CEO ${usurperName.toUpperCase()} INBOUND`, 24, 291);
    }

    holoTex.needsUpdate = true;
  }

  drawHoloSlate(0, 0);

  // -------------------------------------------------------------------------
  // 2. DESK TERMINATE PULSE RING (Expands across the desk on layoff click!)
  // -------------------------------------------------------------------------
  const pulseRingGeo = track(new THREE.RingGeometry(0.18, 0.34, 48));
  const pulseRingMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x4cff1a,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const pulseRing = new THREE.Mesh(pulseRingGeo, pulseRingMat);
  pulseRing.rotation.x = -Math.PI * 0.5;
  pulseRing.position.set(deskCenter[0], 1.02, deskCenter[2] + 0.3);
  root.add(pulseRing);
  let pulseAge = -1;

  // -------------------------------------------------------------------------
  // 3. CATHEDRAL VOLUMETRIC SKYLIGHT GOD-RAY SHAFT (Custom Fresnel GLSL)
  // Illuminates Jett's throne at bossCombatSpawn as he spins into the arena!
  // -------------------------------------------------------------------------
  const shaftGeo = track(new THREE.CylinderGeometry(1.75, 4.4, 13.8, 32, 1, true));
  const shaftMat = track(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 0 },
        uColorTop: { value: new THREE.Color(0x88ffb8) },
        uColorBot: { value: new THREE.Color(0x28d800) },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vUv = uv;
          vNormal = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mv.xyz;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uIntensity;
        uniform vec3 uColorTop;
        uniform vec3 uColorBot;
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vec3 N = normalize(vNormal);
          vec3 V = normalize(vViewPos);
          float edge = pow(abs(dot(N, V)), 1.65);
          float vFade = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.32, vUv.y);
          float streak = 0.82 + 0.18 * sin(vUv.x * 25.1327 + uTime * 0.75);
          float alpha = edge * vFade * streak * uIntensity * 0.24;
          vec3 col = mix(uColorBot, uColorTop, vUv.y);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    })
  );
  const shaftMesh = new THREE.Mesh(shaftGeo, shaftMat);
  shaftMesh.position.set(bossSpawn[0], 6.9, bossSpawn[2]);
  shaftMesh.renderOrder = 8;
  root.add(shaftMesh);

  // Subtle floor emerald aura ring beneath Boss Spawn during the dramatic reveal
  const floorHaloGeo = track(new THREE.RingGeometry(1.15, 2.35, 3)); // Equilateral triangle!
  const floorHaloMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x4cff1a,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const floorHalo = new THREE.Mesh(floorHaloGeo, floorHaloMat);
  floorHalo.rotation.x = -Math.PI * 0.5;
  floorHalo.rotation.z = Math.PI / 6;
  floorHalo.position.set(bossSpawn[0], 0.028, bossSpawn[2]);
  root.add(floorHalo);

  // -------------------------------------------------------------------------
  // 4. EXECUTIVE CASTER SPARK POOL (InstancedMesh, Zero Per-Frame GC!)
  // -------------------------------------------------------------------------
  const MAX_SPARKS = 64;
  const sparkGeo = track(new THREE.BoxGeometry(0.032, 0.032, 0.22));
  const sparkMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xffd27a,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const sparkInst = new THREE.InstancedMesh(sparkGeo, sparkMat, MAX_SPARKS);
  sparkInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  sparkInst.frustumCulled = false;
  root.add(sparkInst);

  const sparks = Array.from({ length: MAX_SPARKS }, () => ({
    alive: false,
    age: 0,
    life: 0.45,
    x: 0,
    y: -10,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
  }));
  let sparkCursor = 0;

  const _dummyObj = new THREE.Object3D();
  const _colorScratch = new THREE.Color();
  const _lookVec = new THREE.Vector3();

  // Hide all instances initially
  _dummyObj.position.set(0, -100, 0);
  _dummyObj.scale.set(0.0001, 0.0001, 0.0001);
  _dummyObj.updateMatrix();
  for (let i = 0; i < MAX_SPARKS; i++) {
    sparkInst.setMatrixAt(i, _dummyObj.matrix);
    _colorScratch.setHex(i % 3 === 0 ? 0x4cff1a : 0xffbe55);
    sparkInst.setColorAt?.(i, _colorScratch);
  }
  sparkInst.instanceMatrix.needsUpdate = true;
  if (sparkInst.instanceColor) sparkInst.instanceColor.needsUpdate = true;

  function emitCasterSparks(x, z, dirX, dirZ, count = 4) {
    for (let k = 0; k < count; k++) {
      const s = sparks[sparkCursor];
      sparkCursor = (sparkCursor + 1) % MAX_SPARKS;
      const spread = (Math.random() - 0.5) * 2.2;
      const ang = Math.atan2(dirZ, dirX) + Math.PI + spread * 0.45;
      const spd = 2.4 + Math.random() * 4.4;
      s.alive = true;
      s.age = 0;
      s.life = 0.28 + Math.random() * 0.34;
      s.x = x + (Math.random() - 0.5) * 0.55;
      s.y = 0.08 + Math.random() * 0.06;
      s.z = z + (Math.random() - 0.5) * 0.55;
      s.vx = Math.cos(ang) * spd;
      s.vy = 1.1 + Math.random() * 2.3;
      s.vz = Math.sin(ang) * spd;
    }
  }

  // -------------------------------------------------------------------------
  // 5. WEST ELEVATOR BOSS FOG-GATE SHIMMER & BACKLIT MIST CURTAIN
  // -------------------------------------------------------------------------
  const gateGeo = track(new THREE.PlaneGeometry(3.4, 3.6));
  const gateMat = track(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uAlpha: { value: 0 },
        uColorA: { value: new THREE.Color(0x4cff1a) },
        uColorB: { value: new THREE.Color(0xf2c96b) },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uAlpha;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        varying vec2 vUv;
        void main() {
          float w1 = sin(vUv.y * 14.0 - uTime * 3.8 + sin(vUv.x * 8.0 + uTime * 1.4));
          float w2 = cos(vUv.x * 11.0 + uTime * 2.4);
          float mist = 0.5 + 0.5 * (w1 * 0.6 + w2 * 0.4);
          float edgeX = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x);
          float edgeY = smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
          vec3 col = mix(uColorA, uColorB, clamp(vUv.y * 0.8 + mist * 0.35, 0.0, 1.0));
          float a = edgeX * edgeY * (0.28 + 0.52 * mist) * uAlpha;
          gl_FragColor = vec4(col, a);
        }
      `,
    })
  );
  const gateMesh = new THREE.Mesh(gateGeo, gateMat);
  gateMesh.position.set(elevatorDoor[0] + 0.25, 1.82, elevatorDoor[2]);
  gateMesh.rotation.y = Math.PI * 0.5;
  gateMesh.renderOrder = 10;
  root.add(gateMesh);

  // -------------------------------------------------------------------------
  // 6. INSTANCED FLUTTERING PINK-SLIP TERMINATION NOTICES (32 Pooled Slips!)
  // Erupt gently from the Exec Desk on the exact layoff clicker drop and
  // drift through the emerald skylight beam — instant non-verbal storytelling!
  // -------------------------------------------------------------------------
  const MAX_SLIPS = 32;
  const slipGeo = track(new THREE.PlaneGeometry(0.11, 0.15));
  const slipMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xff9eb5,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
    })
  );
  const slipInst = new THREE.InstancedMesh(slipGeo, slipMat, MAX_SLIPS);
  slipInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  slipInst.frustumCulled = false;
  root.add(slipInst);

  const slips = Array.from({ length: MAX_SLIPS }, () => ({
    alive: false,
    age: 0,
    life: 5.2,
    x: 0,
    y: -10,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    rx: 0,
    ry: 0,
    rz: 0,
    wobble: Math.random() * Math.PI * 2,
  }));

  _dummyObj.position.set(0, -100, 0);
  _dummyObj.scale.set(0.0001, 0.0001, 0.0001);
  _dummyObj.updateMatrix();
  for (let i = 0; i < MAX_SLIPS; i++) {
    slipInst.setMatrixAt(i, _dummyObj.matrix);
    _colorScratch.setHex(i % 4 === 0 ? 0xff4c75 : 0xffb3c6);
    slipInst.setColorAt?.(i, _colorScratch);
  }
  slipInst.instanceMatrix.needsUpdate = true;
  if (slipInst.instanceColor) slipInst.instanceColor.needsUpdate = true;

  function burstPinkSlips(originX, originY, originZ) {
    for (let i = 0; i < MAX_SLIPS; i++) {
      const sl = slips[i];
      // Launch in twin lateral plumes flanking Jett (never blocking his face/glasses!)
      const side = i % 2 === 0 ? 1 : -1;
      const spread = (Math.random() - 0.5) * 0.8;
      sl.alive = true;
      sl.age = 0;
      sl.life = 4.4 + Math.random() * 2.2;
      sl.x = originX + side * (0.95 + Math.random() * 1.35);
      sl.y = originY + 0.08 + Math.random() * 0.3;
      sl.z = originZ + 0.25 + (Math.random() - 0.5) * 0.7;
      sl.vx = side * (1.1 + Math.random() * 2.1);
      sl.vy = 1.35 + Math.random() * 1.9;
      sl.vz = 0.8 + spread + Math.random() * 1.6;
      sl.rx = Math.random() * Math.PI;
      sl.ry = Math.random() * Math.PI;
      sl.rz = Math.random() * Math.PI;
    }
  }

  let gateTargetAlpha = 0;
  let gateAlpha = 0;
  let chartProgress = 0;
  let chartOpacity = 1.0;
  let skylightTarget = 0;
  let skylightCurrent = 0;
  let elapsed = 0;

  return {
    root,

    setChartProgress(layoffProgress, visibility = 1.0) {
      chartProgress = clamp(layoffProgress, 0, 1);
      chartOpacity = clamp(visibility, 0, 1);
    },

    triggerDeskPulse() {
      pulseAge = 0;
      burstPinkSlips(deskCenter[0], 1.05, deskCenter[2] + 0.35);
    },

    setSkylightIntensity(intensity) {
      skylightTarget = clamp(intensity, 0, 1);
    },

    triggerElevatorGate(alpha = 0.85) {
      gateTargetAlpha = clamp(alpha, 0, 1);
    },

    emitCasterSparks,

    update(dt) {
      const safeDt = clamp(dt || 0, 0, 0.1);
      elapsed += safeDt;

      // Update holographic keynote slate smoothly (throttled redraw for 0ms perf)
      holoGroup.visible = chartOpacity > 0.01;
      if (holoGroup.visible) {
        holoGroup.position.y = 1.56 + Math.sin(elapsed * 2.2) * 0.02;
        holoMat.opacity = 0.94 * chartOpacity;
        holoBeamMat.opacity = 0.14 * chartOpacity;
        holoBorderMat.opacity = 0.72 * chartOpacity;
        const quantPhase = Math.round(chartProgress * 28) + (chartProgress > 0.45 ? Math.floor(elapsed * 8) : 0);
        if (quantPhase !== lastDrawPhase) {
          lastDrawPhase = quantPhase;
          drawHoloSlate(chartProgress, elapsed);
        }
      }

      // Desk terminate pulse ring expansion
      if (pulseAge >= 0) {
        pulseAge += safeDt;
        const u = clamp(pulseAge / 1.05, 0, 1);
        const s = 1 + u * 15.5;
        pulseRing.scale.set(s, s, 1);
        pulseRingMat.opacity = (1 - u) * (1 - u) * 0.82;
        if (u >= 1) {
          pulseAge = -1;
          pulseRingMat.opacity = 0;
        }
      }

      // Volumetric skylight shaft & triangular floor halo
      skylightCurrent = lerp(skylightCurrent, skylightTarget, clamp(safeDt * 4.5, 0, 1));
      shaftMesh.visible = skylightCurrent > 0.01;
      shaftMat.uniforms.uTime.value = elapsed;
      shaftMat.uniforms.uIntensity.value = skylightCurrent;

      floorHalo.visible = skylightCurrent > 0.01;
      floorHaloMat.opacity = skylightCurrent * 0.48;
      floorHalo.rotation.z = Math.PI / 6 + elapsed * 0.22;

      // Elevator boss fog-gate shimmer
      gateAlpha = lerp(gateAlpha, gateTargetAlpha, clamp(safeDt * 5.0, 0, 1));
      gateMesh.visible = gateAlpha > 0.01;
      gateMat.uniforms.uTime.value = elapsed;
      gateMat.uniforms.uAlpha.value = gateAlpha;

      // Update instanced caster sparks
      let dirty = false;
      for (let i = 0; i < MAX_SPARKS; i++) {
        const s = sparks[i];
        if (!s.alive) continue;
        dirty = true;
        s.age += safeDt;
        if (s.age >= s.life) {
          s.alive = false;
          _dummyObj.position.set(0, -100, 0);
          _dummyObj.scale.set(0.0001, 0.0001, 0.0001);
          _dummyObj.updateMatrix();
          sparkInst.setMatrixAt(i, _dummyObj.matrix);
          continue;
        }
        s.vy -= 9.8 * safeDt;
        s.x += s.vx * safeDt;
        s.y += s.vy * safeDt;
        s.z += s.vz * safeDt;
        if (s.y < 0.02) {
          s.y = 0.02;
          s.vy = Math.abs(s.vy) * 0.32;
          s.vx *= 0.72;
          s.vz *= 0.72;
        }
        const lifeRem = 1 - s.age / s.life;
        _dummyObj.position.set(s.x, s.y, s.z);
        _lookVec.set(s.x + s.vx, s.y + s.vy, s.z + s.vz);
        _dummyObj.lookAt(_lookVec);
        _dummyObj.scale.set(lifeRem, lifeRem, 0.6 + lifeRem * 1.3);
        _dummyObj.updateMatrix();
        sparkInst.setMatrixAt(i, _dummyObj.matrix);
      }
      if (dirty) sparkInst.instanceMatrix.needsUpdate = true;

      // Update fluttering pink-slip termination notices
      let slipDirty = false;
      for (let i = 0; i < MAX_SLIPS; i++) {
        const sl = slips[i];
        if (!sl.alive) continue;
        slipDirty = true;
        sl.age += safeDt;
        if (sl.age >= sl.life) {
          sl.alive = false;
          _dummyObj.position.set(0, -100, 0);
          _dummyObj.scale.set(0.0001, 0.0001, 0.0001);
          _dummyObj.updateMatrix();
          slipInst.setMatrixAt(i, _dummyObj.matrix);
          continue;
        }
        // Soft aerodynamic paper flutter & slow descent
        sl.vy = Math.max(-0.55, sl.vy - 2.4 * safeDt);
        sl.vx *= 1 - Math.min(0.6, safeDt * 0.9);
        sl.vz *= 1 - Math.min(0.6, safeDt * 0.85);
        sl.x += (sl.vx + Math.sin(elapsed * 3.1 + sl.wobble) * 0.35) * safeDt;
        sl.y = Math.max(0.03, sl.y + sl.vy * safeDt);
        sl.z += (sl.vz + Math.cos(elapsed * 2.6 + sl.wobble) * 0.3) * safeDt;
        sl.rx += (sl.y > 0.05 ? 2.1 : 0) * safeDt;
        sl.ry += (sl.y > 0.05 ? 1.6 : 0) * safeDt;
        const fade = sl.age > sl.life - 0.8 ? clamp((sl.life - sl.age) / 0.8, 0, 1) : 1;
        _dummyObj.position.set(sl.x, sl.y, sl.z);
        _dummyObj.rotation.set(sl.rx, sl.ry, sl.rz);
        _dummyObj.scale.set(fade, fade, fade);
        _dummyObj.updateMatrix();
        slipInst.setMatrixAt(i, _dummyObj.matrix);
      }
      if (slipDirty) slipInst.instanceMatrix.needsUpdate = true;
    },

    dispose() {
      if (root.parent) root.parent.remove(root);
      for (const item of disposables) {
        try {
          item?.dispose?.();
        } catch {
          // ignore
        }
      }
      disposables.length = 0;
    },
  };
}

export default createOpeningVFX;
