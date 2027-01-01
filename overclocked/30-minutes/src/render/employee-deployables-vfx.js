/**
 * src/render/employee-deployables-vfx.js
 * Owner: Session 55 (@employees)
 *
 * Pooled, low-draw-call Three.js 3D scene manager & VFX bridge for ALL Employee
 * Tactical Deployables & Interactive Combat Props across the 13-employee roster:
 *   - Priya (#04 DevOps): Hex Alert Mines (3-state arming/armed/tripped LEDs + floor
 *     perimeter ring + SEV-1 warning beam), Cyan Fiber-Optic Tripwire Links with
 *     zipping light packets, Curved SEV-0 Pager Ping Arc shooting from smashed mine
 *     straight to Priya's hip pager, & MULTI-REGION OUTAGE double-cascade pulse!
 *   - Quinn Hale (#11 Secret A): Exhibit A/B/C crimson-gold audit detonation seals
 *     & live Red-Tape Chain Tether connecting Quinn to Jett's rolly chair (+ snap confetti!).
 *   - Hank (#12 Secret B): Gleaming ice-cyan Fresh Wax Strip floor slicks & smashable
 *     yellow 'WET FLOOR — DO NOT ROLL' A-frame hazard pylons (tumbling physics on smash!).
 *   - Darius (#07 Security): Faceted cyan digital-grid Chaff Firewall smoke dome.
 *   - Elena (#06 Graphics): Translucent cyan-magenta wireframe Compute-Shader Clones.
 *   - Kyle (#13 Secret C): Pooled InstancedMesh bouncing RGB mechanical keycaps.
 *
 * Designed for drop-in integration in src/main.js (single update() call consumes BOTH
 * sim events AND empState.visualFlags declaratively!). Budget: <= 16 draw calls.
 */

import * as DefaultTHREE from 'three';

const MAX_MINES = 4;
const MAX_TETHERS = 6;
const MAX_PING_ARCS = 4;
const MAX_BURSTS = 6;
const MAX_SPARKS = 96;
const MAX_KEYCAPS = 48;
const MAX_GENERIC_PROPS = 10;

const COLOR_EMERALD = 0x00e5a0;
const COLOR_AMBER = 0xffa818;
const COLOR_CRIMSON = 0xff2238;
const COLOR_CYAN = 0x00e5ff;
const COLOR_GOLD = 0xf0be48;
const COLOR_MAGENTA = 0xff4d94;

/**
 * Create a crisp procedural canvas texture for Hank's Wet-Floor pylon (offline, zero assets).
 */
function createWetFloorTexture(THREE) {
  if (typeof document === 'undefined') return null;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 192;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#f2c618';
    ctx.fillRect(0, 0, 128, 192);
    ctx.strokeStyle = '#181a1f';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 112, 176);
    // Warning triangle
    ctx.fillStyle = '#181a1f';
    ctx.beginPath();
    ctx.moveTo(64, 30);
    ctx.lineTo(100, 92);
    ctx.lineTo(28, 92);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f2c618';
    ctx.fillRect(60, 48, 8, 22);
    ctx.fillRect(60, 76, 8, 8);
    ctx.fillStyle = '#181a1f';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('WET FLOOR', 64, 124);
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('DO NOT ROLL', 64, 148);
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  } catch {
    return null;
  }
}

/**
 * Create the unified Employee Deployables 3D VFX Manager.
 * @param {object} [options]
 * @param {any} [options.THREE] - Optional Three.js module override
 * @param {any} [options.scene] - Three.js Scene to attach root group to
 * @returns {object} Manager instance
 */
export function createEmployeeDeployablesVFX(sceneOrOpts = null, maybeScene = null, maybeOpts = null) {
  // Support both createEmployeeDeployablesVFX(THREE, scene, opts) and createEmployeeDeployablesVFX(scene, opts)
  let THREE = DefaultTHREE;
  let scene = null;
  let opts = {};

  if (sceneOrOpts && typeof sceneOrOpts.Group === 'function') {
    THREE = sceneOrOpts;
    scene = maybeScene;
    opts = maybeOpts || {};
  } else if (sceneOrOpts && typeof sceneOrOpts.add === 'function') {
    scene = sceneOrOpts;
    opts = maybeScene || {};
    if (opts.THREE) THREE = opts.THREE;
  } else if (sceneOrOpts && typeof sceneOrOpts === 'object') {
    opts = sceneOrOpts;
    if (opts.THREE) THREE = opts.THREE;
    scene = opts.scene || null;
  }

  const root = new THREE.Group();
  root.name = 'EmployeeDeployablesVFX';
  if (scene && typeof scene.add === 'function') {
    scene.add(root);
  }

  // Scratch objects — ZERO per-frame allocations in update()
  const _vA = new THREE.Vector3();
  const _vB = new THREE.Vector3();
  const _vMid = new THREE.Vector3();
  const _vDir = new THREE.Vector3();
  const _up = new THREE.Vector3(0, 1, 0);
  const _quat = new THREE.Quaternion();
  const _mat4 = new THREE.Matrix4();
  const _scale = new THREE.Vector3(1, 1, 1);
  const _color = new THREE.Color();

  // Track geometries/materials for guaranteed clean dispose()
  const ownedGeos = [];
  const ownedMats = [];
  const ownedTex = [];

  function trackGeo(g) { ownedGeos.push(g); return g; }
  function trackMat(m) { ownedMats.push(m); return m; }

  // ============================================================================
  // SHARED GEOMETRIES & MATERIALS (Low draw-call footprint!)
  // ============================================================================
  const geoHexBody = trackGeo(new THREE.CylinderGeometry(0.24, 0.29, 0.10, 6));
  const geoTrimCollar = trackGeo(new THREE.CylinderGeometry(0.26, 0.26, 0.025, 6));
  const geoStrobeDome = trackGeo(new THREE.SphereGeometry(0.115, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5));
  const geoUnitRing = trackGeo(new THREE.RingGeometry(0.92, 1.0, 32));
  geoUnitRing.rotateX(-Math.PI * 0.5);
  const geoBlastRing = trackGeo(new THREE.RingGeometry(0.88, 1.0, 32));
  geoBlastRing.rotateX(-Math.PI * 0.5);
  const geoWarnBeam = trackGeo(new THREE.CylinderGeometry(0.06, 0.22, 1.35, 10, 1, true));
  const geoUnitTube = trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 1.0, 6, 1, true));
  const geoPacket = trackGeo(new THREE.OctahedronGeometry(0.055, 0));
  const geoBlastDome = trackGeo(new THREE.SphereGeometry(1.0, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5));
  const geoSpark = trackGeo(new THREE.BoxGeometry(0.07, 0.07, 0.18));
  const geoKeycap = trackGeo(new THREE.BoxGeometry(0.085, 0.045, 0.085));
  const geoOutageHalo = trackGeo(new THREE.TorusGeometry(0.42, 0.024, 8, 24));
  geoOutageHalo.rotateX(Math.PI * 0.5);

  const matMineMetal = trackMat(new THREE.MeshStandardMaterial({
    color: 0x222933, roughness: 0.28, metalness: 0.86,
  }));
  const matCopperTrim = trackMat(new THREE.MeshStandardMaterial({
    color: 0xc97b42, roughness: 0.30, metalness: 0.88,
  }));

  // ============================================================================
  // 1. PRIYA HEX ALERT MINE POOL (MAX_MINES = 4)
  // ============================================================================
  const mineSlots = [];
  for (let i = 0; i < MAX_MINES; i++) {
    const group = new THREE.Group();
    group.visible = false;

    const body = new THREE.Mesh(geoHexBody, matMineMetal);
    body.position.y = 0.05;
    const collar = new THREE.Mesh(geoTrimCollar, matCopperTrim);
    collar.position.y = 0.085;

    const domeMat = trackMat(new THREE.MeshStandardMaterial({
      color: COLOR_EMERALD, emissive: COLOR_EMERALD, emissiveIntensity: 2.2, roughness: 0.18, metalness: 0.2,
    }));
    const dome = new THREE.Mesh(geoStrobeDome, domeMat);
    dome.position.y = 0.10;

    const ringMat = trackMat(new THREE.MeshBasicMaterial({
      color: COLOR_AMBER, transparent: true, opacity: 0.48, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    }));
    const triggerRing = new THREE.Mesh(geoUnitRing, ringMat);
    triggerRing.position.y = 0.025;

    const blastMat = trackMat(new THREE.MeshBasicMaterial({
      color: COLOR_CRIMSON, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    }));
    const blastRing = new THREE.Mesh(geoBlastRing, blastMat);
    blastRing.position.y = 0.028;

    const beamMat = trackMat(new THREE.MeshBasicMaterial({
      color: COLOR_CRIMSON, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    }));
    const warnBeam = new THREE.Mesh(geoWarnBeam, beamMat);
    warnBeam.position.y = 0.72;
    warnBeam.visible = false;

    group.add(body, collar, dome, triggerRing, blastRing, warnBeam);
    root.add(group);

    mineSlots.push({
      id: null,
      active: false,
      state: 'arming',
      x: 0,
      z: 0,
      triggerRadius: 1.85,
      blastRadius: 2.65,
      age: 0,
      lastSeenFrame: -1,
      group,
      domeMat,
      ringMat,
      blastMat,
      beamMat,
      triggerRing,
      blastRing,
      warnBeam,
    });
  }

  // ============================================================================
  // 2. CYAN FIBER-OPTIC TRIPWIRE LINK POOL (MAX_TETHERS = 6)
  // ============================================================================
  const tetherSlots = [];
  for (let i = 0; i < MAX_TETHERS; i++) {
    const group = new THREE.Group();
    group.visible = false;

    const beamMat = trackMat(new THREE.MeshBasicMaterial({
      color: COLOR_CYAN, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    const beam = new THREE.Mesh(geoUnitTube, beamMat);

    const packetMat = trackMat(new THREE.MeshBasicMaterial({
      color: 0xffffff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    const packets = [
      new THREE.Mesh(geoPacket, packetMat),
      new THREE.Mesh(geoPacket, packetMat),
      new THREE.Mesh(geoPacket, packetMat),
    ];
    group.add(beam, packets[0], packets[1], packets[2]);
    root.add(group);

    tetherSlots.push({
      id: null,
      active: false,
      kind: 'fiber_tether', // 'fiber_tether' | 'red_tape_tether'
      ax: 0, ay: 0.14, az: 0,
      bx: 0, by: 0.14, bz: 0,
      alertLevel: 'armed',
      lastSeenFrame: -1,
      group,
      beam,
      beamMat,
      packets,
      packetMat,
    });
  }

  // ============================================================================
  // 3. SEV-0 PAGER PING ARCS (Real 3D Ribbon Mesh — works in WebGL2 ANGLE & 3D preview!)
  // ============================================================================
  const ARC_SEGMENTS = 14;
  const pingArcSlots = [];
  for (let i = 0; i < MAX_PING_ARCS; i++) {
    // Ribbon strip: (ARC_SEGMENTS + 1) * 2 vertices, ARC_SEGMENTS * 2 triangles
    const vertCount = (ARC_SEGMENTS + 1) * 2;
    const positions = new Float32Array(vertCount * 3);
    const indices = [];
    for (let s = 0; s < ARC_SEGMENTS; s++) {
      const a = s * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
    const geo = trackGeo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setIndex(indices);
    const mat = trackMat(new THREE.MeshBasicMaterial({
      color: COLOR_CRIMSON, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    }));
    const line = new THREE.Mesh(geo, mat);
    line.visible = false;
    line.frustumCulled = false;

    const pulseMat = trackMat(new THREE.MeshBasicMaterial({
      color: COLOR_CRIMSON, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    const pulseOrb = new THREE.Mesh(geoPacket, pulseMat);
    pulseOrb.visible = false;

    root.add(line, pulseOrb);
    pingArcSlots.push({
      active: false,
      age: 0,
      duration: 0.65,
      fromX: 0, fromY: 0.2, fromZ: 0,
      toX: 0, toY: 1.05, toZ: 0,
      isCascade: false,
      positions,
      geo,
      mat,
      line,
      pulseOrb,
      pulseMat,
    });
  }

  // Multi-Region Outage overhead alert halo over Priya during pager_stun!
  const outageHaloMat = trackMat(new THREE.MeshBasicMaterial({
    color: COLOR_CRIMSON, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  const outageHalo = new THREE.Mesh(geoOutageHalo, outageHaloMat);
  outageHalo.visible = false;
  root.add(outageHalo);
  let outageHaloTimer = 0;
  let outageHaloIsCascade = false;

  // ============================================================================
  // 4. BLAST SHOCKWAVE DOMES & RINGS (Detonations & Mine Shatters!)
  // ============================================================================
  const burstSlots = [];
  for (let i = 0; i < MAX_BURSTS; i++) {
    const group = new THREE.Group();
    group.visible = false;
    const domeMat = trackMat(new THREE.MeshBasicMaterial({
      color: COLOR_AMBER, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    }));
    const dome = new THREE.Mesh(geoBlastDome, domeMat);
    const ringMat = trackMat(new THREE.MeshBasicMaterial({
      color: COLOR_CRIMSON, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    }));
    const ring = new THREE.Mesh(geoBlastRing, ringMat);
    ring.position.y = 0.04;
    group.add(dome, ring);
    root.add(group);

    burstSlots.push({
      active: false,
      age: 0,
      duration: 0.45,
      maxRadius: 2.8,
      group,
      dome,
      domeMat,
      ring,
      ringMat,
    });
  }

  // ============================================================================
  // 5. INSTANCED SPARKS & BOUNCING RGB KEYCAPS (2 draw calls total!)
  // ============================================================================
  const sparkMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0xffffff, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  const sparkMesh = new THREE.InstancedMesh(geoSpark, sparkMat, MAX_SPARKS);
  sparkMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  sparkMesh.frustumCulled = false;
  sparkMesh.count = 0;
  root.add(sparkMesh);

  const sparks = Array.from({ length: MAX_SPARKS }, () => ({
    active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, age: 0, life: 0.5, color: COLOR_AMBER,
  }));
  let sparkCursor = 0;

  const keycapMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.35, metalness: 0.25, emissive: 0x00e5a0, emissiveIntensity: 0.6,
  }));
  const keycapMesh = new THREE.InstancedMesh(geoKeycap, keycapMat, MAX_KEYCAPS);
  keycapMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  keycapMesh.frustumCulled = false;
  keycapMesh.count = 0;
  root.add(keycapMesh);

  const keycaps = Array.from({ length: MAX_KEYCAPS }, () => ({
    active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, rz: 0, vr: 0, age: 0, life: 2.0, color: COLOR_EMERALD,
  }));
  let keycapCursor = 0;

  // ============================================================================
  // 6. GENERIC ROSTER DEPLOYABLES (Quinn Seals, Hank Wax/Pylon, Darius Chaff, Elena Clones)
  // ============================================================================
  const wetFloorTex = createWetFloorTexture(THREE);
  if (wetFloorTex) ownedTex.push(wetFloorTex);

  const genericProps = [];

  function spawnGenericProp(kind, id, x, z, optsProp = {}) {
    // Reuse or evict oldest if at cap
    const existing = genericProps.find((p) => p.id === id);
    if (existing) {
      existing.group.position.set(x, 0, z);
      existing.age = 0;
      return existing;
    }
    if (genericProps.length >= MAX_GENERIC_PROPS) {
      const oldest = genericProps.shift();
      if (oldest) {
        root.remove(oldest.group);
        disposeGroup(oldest.group);
      }
    }

    const group = new THREE.Group();
    group.position.set(x, 0, z);
    let duration = optsProp.duration ?? 8.0;
    let updateFn = null;

    if (kind === 'red_tape_seal') {
      const r = optsProp.radius || 2.6;
      const outerMat = new THREE.MeshBasicMaterial({
        color: COLOR_CRIMSON, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
      });
      const innerMat = new THREE.MeshBasicMaterial({
        color: COLOR_GOLD, transparent: true, opacity: 0.58, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
      });
      const outer = new THREE.Mesh(new THREE.RingGeometry(r - 0.14, r, 24), outerMat);
      outer.rotation.x = -Math.PI * 0.5;
      outer.position.y = 0.032;
      const inner = new THREE.Mesh(new THREE.RingGeometry(r * 0.50, r * 0.58, 6), innerMat);
      inner.rotation.x = -Math.PI * 0.5;
      inner.position.y = 0.036;
      group.add(outer, inner);
      duration = optsProp.duration ?? 4.5;
      updateFn = (dt, age) => {
        inner.rotation.z += dt * 2.4;
        outerMat.opacity = 0.45 + 0.38 * Math.sin(age * 16);
      };
    } else if (kind === 'fresh_wax_strip' || kind === 'wax_strip') {
      const w = optsProp.width || 2.4;
      const l = optsProp.length || 5.0;
      const waxMat = new THREE.MeshStandardMaterial({
        color: 0xb8f4ff, roughness: 0.04, metalness: 0.78, emissive: 0x38d8ff, emissiveIntensity: 0.3,
        transparent: true, opacity: 0.46, depthWrite: false,
      });
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, l), waxMat);
      plane.rotation.x = -Math.PI * 0.5;
      plane.position.y = 0.022;
      if (optsProp.yaw) group.rotation.y = optsProp.yaw;
      group.add(plane);
      duration = optsProp.duration ?? 11.0;
      updateFn = (_dt, age) => {
        const fade = age > duration - 1.5 ? Math.max(0, (duration - age) / 1.5) : 1;
        waxMat.opacity = (0.36 + 0.12 * Math.sin(age * 5)) * fade;
      };
    } else if (kind === 'wet_floor_pylon') {
      const pMat = wetFloorTex
        ? new THREE.MeshStandardMaterial({ map: wetFloorTex, roughness: 0.42, metalness: 0.08 })
        : new THREE.MeshStandardMaterial({ color: 0xf2c618, roughness: 0.42, metalness: 0.08 });
      const front = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.74, 0.036), pMat);
      front.position.set(0, 0.36, 0.14);
      front.rotation.x = -0.32;
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.74, 0.036), pMat);
      back.position.set(0, 0.36, -0.14);
      back.rotation.x = 0.32;
      group.add(front, back);
      duration = optsProp.duration ?? 18.0;
    } else if (kind === 'chaff_smoke') {
      const cMat = new THREE.MeshBasicMaterial({
        color: COLOR_CYAN, wireframe: true, transparent: true, opacity: 0.52, blending: THREE.AdditiveBlending, depthWrite: false,
      });
      const dome = new THREE.Mesh(new THREE.IcosahedronGeometry(1.55, 1), cMat);
      dome.position.y = 1.05;
      group.add(dome);
      duration = optsProp.duration ?? 2.2;
      updateFn = (dt, age) => {
        dome.rotation.y += dt * 1.6;
        dome.scale.setScalar(1 + age * 0.42);
        cMat.opacity = Math.max(0, 0.52 * (1 - age / duration));
      };
    } else if (kind === 'compute_clone') {
      const cloneMat = new THREE.MeshBasicMaterial({
        color: COLOR_CYAN, wireframe: true, transparent: true, opacity: 0.58, blending: THREE.AdditiveBlending, depthWrite: false,
      });
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.24, 1.35, 8), cloneMat);
      torso.position.y = 0.9;
      const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 1), cloneMat);
      head.position.y = 1.68;
      group.add(torso, head);
      duration = optsProp.duration ?? 1.4;
      updateFn = (dt, age) => {
        group.rotation.y += dt * 0.8;
        cloneMat.opacity = Math.max(0, 0.58 * (1 - age / duration));
      };
    } else {
      const fallbackMat = new THREE.MeshBasicMaterial({
        color: COLOR_EMERALD, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false,
      });
      const oct = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), fallbackMat);
      oct.position.y = 0.35;
      group.add(oct);
      duration = optsProp.duration ?? 4.0;
      updateFn = (dt) => { oct.rotation.y += dt * 3; };
    }

    root.add(group);
    const entry = { id, kind, group, age: 0, duration, updateFn };
    genericProps.push(entry);
    return entry;
  }

  function disposeGroup(g) {
    g.traverse((o) => {
      if (o.isMesh) {
        if (o.geometry && !ownedGeos.includes(o.geometry)) o.geometry.dispose();
        if (Array.isArray(o.material)) {
          o.material.forEach((m) => { if (!ownedMats.includes(m)) m.dispose(); });
        } else if (o.material && !ownedMats.includes(o.material)) {
          o.material.dispose();
        }
      }
    });
  }

  // ============================================================================
  // SPAWNERS FOR BURSTS, SPARKS, PAGER PING ARCS & KEYCAPS
  // ============================================================================
  function spawnBurst(x, z, maxRadius = 2.8, colorHex = COLOR_AMBER, ringHex = COLOR_CRIMSON, duration = 0.45) {
    const slot = burstSlots.find((s) => !s.active) || burstSlots[0];
    slot.active = true;
    slot.age = 0;
    slot.duration = duration;
    slot.maxRadius = maxRadius;
    slot.group.position.set(x, 0.02, z);
    slot.group.visible = true;
    slot.domeMat.color.setHex(colorHex);
    slot.ringMat.color.setHex(ringHex);
  }

  function spawnSparkBurst(x, y, z, count = 16, colorHex = COLOR_AMBER, speed = 5.5) {
    for (let i = 0; i < count; i++) {
      const sp = sparks[sparkCursor];
      sparkCursor = (sparkCursor + 1) % MAX_SPARKS;
      const ang = (i / count) * Math.PI * 2 + (i * 0.37);
      const spd = speed * (0.45 + ((i * 19) % 10) * 0.08);
      sp.active = true;
      sp.x = x;
      sp.y = y;
      sp.z = z;
      sp.vx = Math.cos(ang) * spd;
      sp.vy = 2.2 + ((i * 13) % 10) * 0.35;
      sp.vz = Math.sin(ang) * spd;
      sp.age = 0;
      sp.life = 0.38 + ((i * 7) % 10) * 0.03;
      sp.color = colorHex;
    }
  }

  function spawnKeycapBurst(x, z, count = 14) {
    const palette = [COLOR_EMERALD, COLOR_CYAN, COLOR_MAGENTA, COLOR_GOLD];
    for (let i = 0; i < count; i++) {
      const kc = keycaps[keycapCursor];
      keycapCursor = (keycapCursor + 1) % MAX_KEYCAPS;
      const ang = (i / count) * Math.PI * 2 + i * 0.5;
      const spd = 2.4 + ((i * 17) % 10) * 0.4;
      kc.active = true;
      kc.x = x;
      kc.y = 0.85;
      kc.z = z;
      kc.vx = Math.cos(ang) * spd;
      kc.vy = 2.6 + ((i * 11) % 10) * 0.28;
      kc.vz = Math.sin(ang) * spd;
      kc.rx = i; kc.ry = i * 0.7; kc.rz = 0;
      kc.vr = 6 + (i % 5) * 2;
      kc.age = 0;
      kc.life = 2.2;
      kc.color = palette[i % palette.length];
    }
  }

  function triggerPagerPingArc(fromX, fromZ, toX, toZ, isCascade = false) {
    const slot = pingArcSlots.find((s) => !s.active) || pingArcSlots[0];
    slot.active = true;
    slot.age = 0;
    slot.duration = isCascade ? 0.95 : 0.65;
    slot.fromX = fromX;
    slot.fromY = 0.16;
    slot.fromZ = fromZ;
    slot.toX = toX;
    slot.toY = 0.98;
    slot.toZ = toZ;
    slot.isCascade = isCascade;
    slot.mat.color.setHex(isCascade ? 0xff1144 : COLOR_CRIMSON);
    slot.pulseMat.color.setHex(isCascade ? 0xffee55 : COLOR_CRIMSON);
    slot.line.visible = true;
    slot.pulseOrb.visible = true;

    outageHaloTimer = Math.max(outageHaloTimer, isCascade ? 1.35 : 0.85);
    outageHaloIsCascade = outageHaloIsCascade || isCascade;
  }

  // ============================================================================
  // EVENT & STATE SYNC HANDLERS
  // ============================================================================
  let frameCounter = 0;
  let elapsedTime = 0;
  let lastEmpPos = { x: 0, z: 6 };
  let lastBossPos = { x: 0, z: -6 };

  function upsertMine(id, x, z, state = 'arming', triggerRadius = 1.85, blastRadius = 2.65) {
    let slot = mineSlots.find((m) => m.active && m.id === id);
    if (!slot) {
      slot = mineSlots.find((m) => !m.active) || mineSlots[0];
      slot.id = id;
      slot.active = true;
      slot.age = 0;
      slot.group.visible = true;
    }
    slot.x = x;
    slot.z = z;
    slot.state = state;
    slot.triggerRadius = triggerRadius;
    slot.blastRadius = blastRadius;
    slot.lastSeenFrame = frameCounter;
    slot.group.position.set(x, 0, z);
    slot.triggerRing.scale.set(triggerRadius, 1, triggerRadius);
    slot.blastRing.scale.set(blastRadius, 1, blastRadius);
    return slot;
  }

  function removeMine(id) {
    const slot = mineSlots.find((m) => m.active && m.id === id);
    if (slot) {
      slot.active = false;
      slot.id = null;
      slot.group.visible = false;
    }
    return slot;
  }

  function upsertTether(id, ax, ay, az, bx, by, bz, kind = 'fiber_tether', alertLevel = 'armed') {
    let slot = tetherSlots.find((t) => t.active && t.id === id);
    if (!slot) {
      slot = tetherSlots.find((t) => !t.active) || tetherSlots[0];
      slot.id = id;
      slot.active = true;
      slot.group.visible = true;
    }
    slot.kind = kind;
    slot.ax = ax; slot.ay = ay; slot.az = az;
    slot.bx = bx; slot.by = by; slot.bz = bz;
    slot.alertLevel = alertLevel;
    slot.lastSeenFrame = frameCounter;
    return slot;
  }

  function handleEvent(ev, empState = null, bossState = null) {
    if (!ev || !ev.type) return;
    const ex = empState?.x ?? lastEmpPos.x;
    const ez = empState?.z ?? lastEmpPos.z;
    const bx = bossState?.x ?? lastBossPos.x;
    const bz = bossState?.z ?? lastBossPos.z;

    const px = ev.x ?? ev.pos?.x ?? ex;
    const pz = ev.z ?? ev.pos?.z ?? ez;

    switch (ev.type) {
      case 'employee_deploy':
      case 'world:hazard:spawn': {
        if (ev.kind === 'alert_mine') {
          upsertMine(ev.id || `mine_${frameCounter}`, px, pz, 'arming', ev.triggerRadius || 1.85, ev.blastRadius || ev.radius || 2.65);
          spawnSparkBurst(px, 0.12, pz, 8, COLOR_EMERALD, 3.2);
        } else if (ev.kind === 'fiber_tether' && ev.from && ev.to) {
          upsertTether(ev.id || `teth_${frameCounter}`, ev.from.x, ev.from.y ?? 0.14, ev.from.z, ev.to.x, ev.to.y ?? 0.14, ev.to.z, 'fiber_tether', 'armed');
        } else if (ev.kind === 'keycap_burst') {
          spawnKeycapBurst(px, pz, 14);
        } else if (ev.kind) {
          spawnGenericProp(ev.kind, ev.id || `${ev.kind}_${frameCounter}`, px, pz, ev);
        }
        break;
      }

      case 'employee_hazard_armed': {
        const slot = mineSlots.find((m) => m.active && m.id === ev.id);
        if (slot) slot.state = 'armed';
        break;
      }

      case 'employee_hazard_tripped': {
        const slot = mineSlots.find((m) => m.active && m.id === ev.id);
        if (slot) slot.state = 'tripped';
        spawnSparkBurst(px, 0.18, pz, 6, COLOR_CRIMSON, 2.8);
        break;
      }

      case 'employee_hazard_detonate':
      case 'world:hazard:detonate': {
        if (ev.kind === 'alert_mine' || String(ev.id || '').includes('mine')) {
          removeMine(ev.id);
          spawnBurst(px, pz, ev.radius || 2.7, COLOR_AMBER, COLOR_CRIMSON, 0.48);
          spawnSparkBurst(px, 0.25, pz, 22, COLOR_AMBER, 6.8);
        }
        break;
      }

      case 'employee_hazard_destroyed': {
        removeMine(ev.id);
        // Boss smashed Priya's mine! Cyan/emerald shatter + dramatic red SEV-0 radio arc to Priya's hip pager!
        spawnBurst(px, pz, 1.9, COLOR_CYAN, COLOR_EMERALD, 0.36);
        spawnSparkBurst(px, 0.20, pz, 18, COLOR_CYAN, 6.0);
        triggerPagerPingArc(px, pz, ex, ez, Boolean(ev.wasLinked));
        break;
      }

      case 'employee_hazard_expired': {
        removeMine(ev.id);
        break;
      }

      case 'priya_pager_stun': {
        outageHaloTimer = Math.max(outageHaloTimer, ev.duration || (ev.cascade ? 1.35 : 0.85));
        outageHaloIsCascade = outageHaloIsCascade || Boolean(ev.cascade);
        if (ev.cascade) {
          spawnBurst(ex, ez, 2.4, COLOR_CRIMSON, COLOR_GOLD, 0.55);
          spawnSparkBurst(ex, 1.0, ez, 24, COLOR_CRIMSON, 5.2);
        }
        break;
      }

      case 'emp:tether_break': {
        // Quinn's Red-Tape Chain snapped! Confetti spark burst between Quinn and Jett!
        const mx = (ex + bx) * 0.5;
        const mz = (ez + bz) * 0.5;
        spawnSparkBurst(mx, 1.0, mz, 24, COLOR_CRIMSON, 6.4);
        spawnBurst(mx, mz, 2.2, COLOR_GOLD, COLOR_CRIMSON, 0.4);
        for (const t of tetherSlots) {
          if (t.active && t.kind === 'red_tape_tether') {
            t.active = false;
            t.group.visible = false;
          }
        }
        break;
      }

      case 'hank:buffer-sweep':
      case 'hazard:clear': {
        if (ev.polishFloor) {
          spawnGenericProp('fresh_wax_strip', `wax_${Math.round(px)}_${Math.round(pz)}`, px, pz, {
            yaw: empState?.yaw ?? 0,
            duration: 10.0,
          });
        }
        break;
      }

      default:
        break;
    }
  }

  /**
   * Declaratively sync visualFlags (so even without manual event piping, Priya's mines,
   * cyan Fiber Tripwires, pager-stun halo, and Quinn's Red-Tape Tether render 100% accurately!).
   */
  function syncFromSimState(empState, bossState) {
    if (!empState) return;
    lastEmpPos.x = empState.x ?? lastEmpPos.x;
    lastEmpPos.z = empState.z ?? lastEmpPos.z;
    if (bossState) {
      lastBossPos.x = bossState.x ?? lastBossPos.x;
      lastBossPos.z = bossState.z ?? lastBossPos.z;
    }

    const vf = empState.visualFlags;
    if (!vf) return;

    // Sync Priya's active Alert Mines declaratively
    if (Array.isArray(vf.mines)) {
      for (let i = 0; i < vf.mines.length; i++) {
        const m = vf.mines[i];
        upsertMine(m.id, m.x, m.z, m.state || 'armed', m.radius || 1.85, m.blastRadius || 2.65);
      }
      for (let i = 0; i < mineSlots.length; i++) {
        const slot = mineSlots[i];
        if (slot.active && slot.lastSeenFrame !== frameCounter) {
          slot.active = false;
          slot.id = null;
          slot.group.visible = false;
        }
      }
    }

    // Sync Priya's active cyan Fiber-Optic Tripwire Links declaratively
    if (Array.isArray(vf.tethers)) {
      for (let i = 0; i < vf.tethers.length; i++) {
        const t = vf.tethers[i];
        upsertTether(t.id, t.ax, 0.14, t.az, t.bx, 0.14, t.bz, 'fiber_tether', t.alertLevel || 'armed');
      }
      for (let i = 0; i < tetherSlots.length; i++) {
        const slot = tetherSlots[i];
        if (slot.active && slot.kind === 'fiber_tether' && slot.lastSeenFrame !== frameCounter) {
          slot.active = false;
          slot.id = null;
          slot.group.visible = false;
        }
      }
    }

    // Sync Quinn's live Red-Tape Boss Tether beam if active
    if (vf.tetherActive && bossState) {
      upsertTether('quinn_red_tape', empState.x, 1.05, empState.z, bossState.x, 1.0, bossState.z, 'red_tape_tether', 'crit');
    } else {
      for (let i = 0; i < tetherSlots.length; i++) {
        const slot = tetherSlots[i];
        if (slot.active && slot.kind === 'red_tape_tether') {
          slot.active = false;
          slot.group.visible = false;
        }
      }
    }

    // Keep pager-stun overhead alert pulse synchronized
    if (vf.pagerFlash) {
      outageHaloTimer = Math.max(outageHaloTimer, 0.15);
    }
  }

  // ============================================================================
  // PER-FRAME ANIMATION UPDATE (Zero GC!)
  // ============================================================================
  function update(dt, empState = null, bossState = null, frameEvents = null) {
    const safeDt = Math.min(Math.max(Number(dt) || 1 / 60, 0), 0.1);
    elapsedTime += safeDt;
    frameCounter++;

    if (Array.isArray(frameEvents)) {
      for (let i = 0; i < frameEvents.length; i++) {
        handleEvent(frameEvents[i], empState, bossState);
      }
    }

    if (empState) {
      syncFromSimState(empState, bossState);
    }

    // 1. Animate Alert Mines (3-state arming/armed/tripped readability!)
    for (let i = 0; i < mineSlots.length; i++) {
      const m = mineSlots[i];
      if (!m.active) continue;
      m.age += safeDt;
      m.triggerRing.rotation.y += safeDt * (m.state === 'tripped' ? 4.5 : 1.1);

      if (m.state === 'arming') {
        const p = Math.min(1, m.age / 0.45);
        m.domeMat.color.setHex(COLOR_EMERALD);
        m.domeMat.emissive.setHex(COLOR_EMERALD);
        m.domeMat.emissiveIntensity = 1.5 + p * 1.6;
        m.ringMat.color.setHex(COLOR_EMERALD);
        m.ringMat.opacity = 0.25 + p * 0.3;
        m.blastMat.opacity = 0;
        m.warnBeam.visible = false;
      } else if (m.state === 'tripped') {
        const strobe = Math.sin(elapsedTime * 36) > 0 ? 1 : 0.2;
        m.domeMat.color.setHex(COLOR_CRIMSON);
        m.domeMat.emissive.setHex(COLOR_CRIMSON);
        m.domeMat.emissiveIntensity = 2.0 + strobe * 4.5;
        m.ringMat.color.setHex(COLOR_CRIMSON);
        m.ringMat.opacity = 0.55 + strobe * 0.4;
        m.blastMat.opacity = 0.45 + strobe * 0.35;
        m.warnBeam.visible = true;
        m.beamMat.opacity = 0.16 + strobe * 0.16;
      } else {
        // armed
        const pulse = 0.5 + 0.5 * Math.sin(elapsedTime * 11 + i * 1.7);
        m.domeMat.color.setHex(COLOR_AMBER);
        m.domeMat.emissive.setHex(COLOR_AMBER);
        m.domeMat.emissiveIntensity = 1.4 + pulse * 2.4;
        m.ringMat.color.setHex(COLOR_AMBER);
        m.ringMat.opacity = 0.28 + pulse * 0.28;
        m.blastMat.opacity = 0;
        m.warnBeam.visible = false;
      }
    }

    // 2. Animate Fiber-Optic Tripwire Links & Red-Tape Tethers
    for (let i = 0; i < tetherSlots.length; i++) {
      const t = tetherSlots[i];
      if (!t.active) continue;
      _vA.set(t.ax, t.ay, t.az);
      _vB.set(t.bx, t.by, t.bz);
      _vDir.subVectors(_vB, _vA);
      const len = _vDir.length();
      if (len < 0.05) {
        t.group.visible = false;
        continue;
      }
      t.group.visible = true;
      _vMid.addVectors(_vA, _vB).multiplyScalar(0.5);
      _vDir.multiplyScalar(1 / len);
      _quat.setFromUnitVectors(_up, _vDir);

      t.beam.position.copy(_vMid);
      t.beam.quaternion.copy(_quat);
      t.beam.scale.set(1, len, 1);

      const isCrit = t.alertLevel === 'crit' || t.kind === 'red_tape_tether';
      t.beamMat.color.setHex(isCrit ? COLOR_CRIMSON : COLOR_CYAN);
      t.beamMat.opacity = 0.52 + 0.32 * Math.sin(elapsedTime * (isCrit ? 24 : 9) + i);

      // Traveling optical light-packets along the fiber cable!
      for (let p = 0; p < t.packets.length; p++) {
        const u = (elapsedTime * (isCrit ? 2.4 : 1.1) + p / t.packets.length) % 1;
        t.packets[p].position.lerpVectors(_vA, _vB, u);
        t.packets[p].rotation.y = elapsedTime * 5;
      }
      t.packetMat.color.setHex(isCrit ? COLOR_GOLD : 0xc8ffff);
    }

    // 3. Animate Curved SEV-0 Pager Ping Arcs (mine -> Priya's hip pager!)
    for (let i = 0; i < pingArcSlots.length; i++) {
      const a = pingArcSlots[i];
      if (!a.active) continue;
      a.age += safeDt;
      if (a.age >= a.duration) {
        a.active = false;
        a.line.visible = false;
        a.pulseOrb.visible = false;
        continue;
      }
      // Track Priya's live hip position as the 3D ribbon arc zaps her pager!
      a.toX = lastEmpPos.x;
      a.toZ = lastEmpPos.z;
      const u = a.age / a.duration;
      const archH = a.isCascade ? 2.1 : 1.55;
      const halfThick = a.isCascade ? 0.042 : 0.030;

      for (let s = 0; s <= ARC_SEGMENTS; s++) {
        const frac = s / ARC_SEGMENTS;
        const x = a.fromX + (a.toX - a.fromX) * frac;
        const z = a.fromZ + (a.toZ - a.fromZ) * frac;
        const y = a.fromY + (a.toY - a.fromY) * frac + Math.sin(frac * Math.PI) * archH;
        const taper = Math.sin(frac * Math.PI) * 0.65 + 0.35;
        const dy = halfThick * taper;
        const idx = s * 6;
        a.positions[idx] = x;
        a.positions[idx + 1] = y + dy;
        a.positions[idx + 2] = z;
        a.positions[idx + 3] = x;
        a.positions[idx + 4] = y - dy;
        a.positions[idx + 5] = z;
      }
      a.geo.attributes.position.needsUpdate = true;
      a.mat.opacity = Math.max(0, (1 - u) * 0.92);

      // Signal orb races along the arc into Priya's hip pager!
      const orbU = Math.min(1, u * 1.65);
      a.pulseOrb.position.set(
        a.fromX + (a.toX - a.fromX) * orbU,
        a.fromY + (a.toY - a.fromY) * orbU + Math.sin(orbU * Math.PI) * archH,
        a.fromZ + (a.toZ - a.fromZ) * orbU
      );
      a.pulseOrb.scale.setScalar(a.isCascade ? 1.45 : 1.15);
      a.pulseOrb.rotation.y += safeDt * 12;
    }

    // 4. Overhead Pager-Stun / MULTI-REGION OUTAGE Pulse Halo
    if (outageHaloTimer > 0) {
      outageHaloTimer = Math.max(0, outageHaloTimer - safeDt);
      outageHalo.visible = true;
      const pulse = 0.5 + 0.5 * Math.sin(elapsedTime * 28);
      outageHalo.position.set(lastEmpPos.x, 1.98 + pulse * 0.06, lastEmpPos.z);
      outageHalo.scale.setScalar((outageHaloIsCascade ? 1.05 : 0.85) + pulse * 0.12);
      outageHaloMat.color.setHex(outageHaloIsCascade ? COLOR_CRIMSON : COLOR_AMBER);
      outageHaloMat.opacity = 0.4 + pulse * 0.55;
      if (outageHaloTimer <= 0) {
        outageHalo.visible = false;
        outageHaloIsCascade = false;
      }
    }

    // 5. Animate Shockwave Bursts
    for (let i = 0; i < burstSlots.length; i++) {
      const b = burstSlots[i];
      if (!b.active) continue;
      b.age += safeDt;
      if (b.age >= b.duration) {
        b.active = false;
        b.group.visible = false;
        continue;
      }
      const u = b.age / b.duration;
      const eased = 1 - Math.pow(1 - u, 3);
      const r = 0.35 + eased * b.maxRadius;
      b.dome.scale.set(r, r * (1 - u * 0.35), r);
      b.ring.scale.set(r * 1.15, 1, r * 1.15);
      b.domeMat.opacity = 0.52 * (1 - u);
      b.ringMat.opacity = 0.85 * (1 - u);
    }

    // 6. Animate Pooled Instanced Sparks
    let activeSparkCount = 0;
    for (let i = 0; i < MAX_SPARKS; i++) {
      const sp = sparks[i];
      if (!sp.active) continue;
      sp.age += safeDt;
      if (sp.age >= sp.life) {
        sp.active = false;
        continue;
      }
      sp.vy -= 14.0 * safeDt;
      sp.x += sp.vx * safeDt;
      sp.y = Math.max(0.03, sp.y + sp.vy * safeDt);
      sp.z += sp.vz * safeDt;
      const s = 1 - sp.age / sp.life;
      _vA.set(sp.x, sp.y, sp.z);
      _scale.set(s, s, s);
      _quat.identity();
      _mat4.compose(_vA, _quat, _scale);
      sparkMesh.setMatrixAt(activeSparkCount, _mat4);
      _color.setHex(sp.color);
      sparkMesh.setColorAt(activeSparkCount, _color);
      activeSparkCount++;
    }
    sparkMesh.count = activeSparkCount;
    if (activeSparkCount > 0) {
      sparkMesh.instanceMatrix.needsUpdate = true;
      if (sparkMesh.instanceColor) sparkMesh.instanceColor.needsUpdate = true;
    }

    // 7. Animate Pooled Instanced RGB Keycaps
    let activeKeycapCount = 0;
    for (let i = 0; i < MAX_KEYCAPS; i++) {
      const kc = keycaps[i];
      if (!kc.active) continue;
      kc.age += safeDt;
      if (kc.age >= kc.life) {
        kc.active = false;
        continue;
      }
      kc.vy -= 12.5 * safeDt;
      kc.x += kc.vx * safeDt;
      kc.y += kc.vy * safeDt;
      kc.z += kc.vz * safeDt;
      if (kc.y <= 0.03) {
        kc.y = 0.03;
        kc.vy = Math.abs(kc.vy) * 0.42;
        kc.vx *= 0.72;
        kc.vz *= 0.72;
      }
      kc.rx += kc.vr * safeDt;
      kc.ry += kc.vr * 0.7 * safeDt;
      const fade = kc.age > kc.life - 0.4 ? Math.max(0, (kc.life - kc.age) / 0.4) : 1;
      _vA.set(kc.x, kc.y, kc.z);
      _scale.set(fade, fade, fade);
      _quat.setFromAxisAngle(_up, kc.ry);
      _mat4.compose(_vA, _quat, _scale);
      keycapMesh.setMatrixAt(activeKeycapCount, _mat4);
      _color.setHex(kc.color);
      keycapMesh.setColorAt(activeKeycapCount, _color);
      activeKeycapCount++;
    }
    keycapMesh.count = activeKeycapCount;
    if (activeKeycapCount > 0) {
      keycapMesh.instanceMatrix.needsUpdate = true;
      if (keycapMesh.instanceColor) keycapMesh.instanceColor.needsUpdate = true;
    }

    // 8. Animate Generic Roster Deployables
    for (let i = genericProps.length - 1; i >= 0; i--) {
      const p = genericProps[i];
      p.age += safeDt;
      if (p.age >= p.duration) {
        root.remove(p.group);
        disposeGroup(p.group);
        genericProps.splice(i, 1);
      } else if (p.updateFn) {
        p.updateFn(safeDt, p.age);
      }
    }
  }

  function clear() {
    for (const m of mineSlots) { m.active = false; m.id = null; m.group.visible = false; }
    for (const t of tetherSlots) { t.active = false; t.id = null; t.group.visible = false; }
    for (const a of pingArcSlots) { a.active = false; a.line.visible = false; a.pulseOrb.visible = false; }
    for (const b of burstSlots) { b.active = false; b.group.visible = false; }
    for (const s of sparks) s.active = false;
    for (const k of keycaps) k.active = false;
    sparkMesh.count = 0;
    keycapMesh.count = 0;
    outageHaloTimer = 0;
    outageHaloIsCascade = false;
    outageHalo.visible = false;
    while (genericProps.length > 0) {
      const p = genericProps.pop();
      root.remove(p.group);
      disposeGroup(p.group);
    }
  }

  function getStats() {
    let activeMines = 0;
    let activeTethers = 0;
    let activeArcs = 0;
    for (const m of mineSlots) if (m.active) activeMines++;
    for (const t of tetherSlots) if (t.active) activeTethers++;
    for (const a of pingArcSlots) if (a.active) activeArcs++;
    return {
      activeMines,
      activeTethers,
      activeArcs,
      activeSparks: sparkMesh.count,
      activeKeycaps: keycapMesh.count,
      genericProps: genericProps.length,
    };
  }

  function dispose() {
    clear();
    if (root.parent) root.parent.remove(root);
    for (const g of ownedGeos) g.dispose?.();
    for (const m of ownedMats) m.dispose?.();
    for (const t of ownedTex) t.dispose?.();
    ownedGeos.length = 0;
    ownedMats.length = 0;
    ownedTex.length = 0;
  }

  return {
    root,
    handleEvent,
    syncFromSimState,
    triggerPagerPingArc,
    spawnBurst,
    spawnSparkBurst,
    spawnKeycapBurst,
    update,
    clear,
    getStats,
    dispose,
  };
}

export default createEmployeeDeployablesVFX;
