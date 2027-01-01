/**
 * OVERCLOCKED: THE LAST ALL-HANDS
 * src/render/facilities-grid-vfx.js
 *
 * Ultra-low-draw-call (<= 3 draw calls peak, 0 extra real lights, 0 per-frame GC)
 * 3D Penthouse 480V Power Grid & Hank Facilities Combat VFX:
 *  1. 6 Perimeter 480V Circuit-Breaker Beacon Strips (1 InstancedMesh DC) mirroring B-1..B-6 load
 *  2. Dynamic 480V Busbar Arc-Flash & Panel Short-Circuit Lightning Web (1 LineSegments DC)
 *  3. Pooled 96-particle Spark / Ice-Cyan Fresh-Wax Caster Drift / Yellow Pylon Shard System (1 InstancedMesh DC)
 *  4. Non-destructive Penthouse Emergency Brownout lighting flicker modulator (restores exact baseline!)
 *
 * Owner: Session 63 (@employees / Go-Further Systems)
 * Accepts (THREE, scene, opts) — ZERO top-level Three.js or DOM imports (100% Node 24 & Browser safe!).
 */

const BEACON_ANGLES = [
  -Math.PI / 2,            // B-1 North Exec Desk (-Z)
  0,                       // B-2 East Keynote Kitchen (+X)
  Math.PI,                 // B-3 West Glass Elevator (-X)
  -Math.PI / 4,            // B-4 NE Main Skylight Bus
  Math.PI / 2,             // B-5 South Boardroom (+Z)
  (Math.PI * 3) / 4,       // B-6 SW Basement HVAC Conduit
];

const MAX_BOLT_SEGMENTS = 48; // 48 line segments = 96 vertices
const MAX_PARTICLES = 96;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

/**
 * Create the 3D Facilities Grid & Hank Electrical/Wax VFX rig.
 *
 * @param {any} THREE - Three.js namespace
 * @param {any} scene - THREE.Scene
 * @param {object} [opts]
 * @param {any} [opts.facilitiesGrid] - FacilitiesGridSystem instance
 * @param {any} [opts.eventBus] - EventBus instance
 * @param {number} [opts.arenaRadius=17.4]
 */
export function createFacilitiesGridVFX(THREE, scene, opts = {}) {
  const grid = opts.facilitiesGrid || null;
  const bus = opts.eventBus || null;
  const radius = Number(opts.arenaRadius ?? 17.4);

  const root = new THREE.Group();
  root.name = 'facilities_grid_vfx';
  if (scene && typeof scene.add === 'function') {
    scene.add(root);
  }

  // Pre-allocated scratch math objects (ZERO per-frame GC!)
  const tmpMat = new THREE.Matrix4();
  const tmpPos = new THREE.Vector3();
  const tmpQuat = new THREE.Quaternion();
  const tmpEuler = new THREE.Euler(0, 0, 0, 'YXZ');
  const tmpScale = new THREE.Vector3(1, 1, 1);
  const tmpColor = new THREE.Color();

  // -------------------------------------------------------------------------
  // 1. 6 Perimeter Circuit-Breaker Emergency Beacon Strips (1 InstancedMesh DC)
  // -------------------------------------------------------------------------
  const beaconGeo = new THREE.BoxGeometry(0.18, 1.55, 0.14);
  const beaconMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.82,
  });
  const beaconMesh = new THREE.InstancedMesh(beaconGeo, beaconMat, 6);
  beaconMesh.name = 'facilities_breaker_beacons';
  beaconMesh.frustumCulled = false;

  const beaconPositions = [];
  for (let i = 0; i < 6; i++) {
    const ang = BEACON_ANGLES[i];
    const x = Math.cos(ang) * radius;
    const z = Math.sin(ang) * radius;
    const y = 4.6;
    beaconPositions.push({ x, y, z });
    tmpPos.set(x, y, z);
    tmpEuler.set(0, -ang + Math.PI / 2, 0);
    tmpQuat.setFromEuler(tmpEuler);
    tmpScale.set(1, 1, 1);
    tmpMat.compose(tmpPos, tmpQuat, tmpScale);
    beaconMesh.setMatrixAt(i, tmpMat);
    tmpColor.setHex(0x00d97e);
    beaconMesh.setColorAt(i, tmpColor);
  }
  beaconMesh.instanceMatrix.needsUpdate = true;
  if (beaconMesh.instanceColor) beaconMesh.instanceColor.needsUpdate = true;
  root.add(beaconMesh);

  // -------------------------------------------------------------------------
  // 2. 480V Busbar Arc-Flash & Short-Circuit Lightning Web (1 LineSegments DC)
  // -------------------------------------------------------------------------
  const boltPositions = new Float32Array(MAX_BOLT_SEGMENTS * 2 * 3);
  const boltGeo = new THREE.BufferGeometry();
  const boltAttr = new THREE.BufferAttribute(boltPositions, 3);
  if (typeof boltAttr.setUsage === 'function' && THREE.DynamicDrawUsage !== undefined) {
    boltAttr.setUsage(THREE.DynamicDrawUsage);
  }
  boltGeo.setAttribute('position', boltAttr);
  boltGeo.setDrawRange(0, 0);
  const boltMat = new THREE.LineBasicMaterial({
    color: 0x56f0ff,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const boltLines = new THREE.LineSegments(boltGeo, boltMat);
  boltLines.name = 'facilities_480v_arcs';
  boltLines.frustumCulled = false;
  boltLines.visible = false;
  root.add(boltLines);

  // -------------------------------------------------------------------------
  // 3. Pooled 96-Particle Spark / Wax Drift / Yellow Pylon Shards (1 DC)
  // -------------------------------------------------------------------------
  const partGeo = new THREE.BoxGeometry(0.11, 0.11, 0.24);
  const partMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.92,
  });
  const partMesh = new THREE.InstancedMesh(partGeo, partMat, MAX_PARTICLES);
  partMesh.name = 'facilities_particles';
  partMesh.frustumCulled = false;

  const particles = Array.from({ length: MAX_PARTICLES }, () => ({
    active: false,
    x: 0,
    y: -50,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    rx: 0,
    ry: 0,
    rz: 0,
    vr: 0,
    scale: 1,
    gravity: 14,
    age: 0,
    life: 0.6,
    colorHex: 0x56f0ff,
  }));
  let particleCursor = 0;

  // Hide all instances initially
  tmpPos.set(0, -100, 0);
  tmpQuat.identity();
  tmpScale.set(0.0001, 0.0001, 0.0001);
  tmpMat.compose(tmpPos, tmpQuat, tmpScale);
  for (let i = 0; i < MAX_PARTICLES; i++) {
    partMesh.setMatrixAt(i, tmpMat);
    tmpColor.setHex(0xffffff);
    partMesh.setColorAt(i, tmpColor);
  }
  partMesh.instanceMatrix.needsUpdate = true;
  if (partMesh.instanceColor) partMesh.instanceColor.needsUpdate = true;
  root.add(partMesh);

  // Deterministic lightweight visual PRNG (zero Math.random jitter issues in tests)
  let rngState = 0x63f4c1a7;
  function rand() {
    rngState = (Math.imul(rngState, 1664525) + 1013904223) >>> 0;
    return rngState / 4294967296;
  }

  function spawnParticle(x, y, z, vx, vy, vz, colorHex, scale = 1, life = 0.65, gravity = 14) {
    const p = particles[particleCursor];
    particleCursor = (particleCursor + 1) % MAX_PARTICLES;
    p.active = true;
    p.x = x;
    p.y = y;
    p.z = z;
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.rx = rand() * Math.PI * 2;
    p.ry = rand() * Math.PI * 2;
    p.rz = rand() * Math.PI * 2;
    p.vr = (rand() - 0.5) * 14;
    p.scale = scale;
    p.gravity = gravity;
    p.age = 0;
    p.life = life;
    p.colorHex = colorHex;
  }

  function spawnShortCircuitBurst(x, z) {
    shortCircuitTimer = 1.45;
    shortCircuitPos.x = Number(x) || 0;
    shortCircuitPos.z = Number(z) || 0;
    for (let i = 0; i < 28; i++) {
      const a = rand() * Math.PI * 2;
      const spd = 3.0 + rand() * 8.5;
      const col = i % 3 === 0 ? 0xffb824 : 0x56f0ff;
      spawnParticle(
        shortCircuitPos.x + (rand() - 0.5) * 0.5,
        0.95 + rand() * 0.6,
        shortCircuitPos.z + (rand() - 0.5) * 0.5,
        Math.cos(a) * spd,
        2.5 + rand() * 5.8,
        Math.sin(a) * spd,
        col,
        0.9 + rand() * 0.7,
        0.45 + rand() * 0.45,
        15
      );
    }
  }

  function spawnPylonShatter(x, z) {
    const px = Number(x) || 0;
    const pz = Number(z) || 0;
    for (let i = 0; i < 18; i++) {
      const a = rand() * Math.PI * 2;
      const spd = 2.4 + rand() * 6.5;
      const col = i % 4 === 0 ? 0x181b20 : 0xf2c618; // OSHA yellow plastic & black stencil shards!
      spawnParticle(
        px + (rand() - 0.5) * 0.35,
        0.35 + rand() * 0.45,
        pz + (rand() - 0.5) * 0.35,
        Math.cos(a) * spd,
        3.0 + rand() * 5.2,
        Math.sin(a) * spd,
        col,
        1.15 + rand() * 0.8,
        0.75 + rand() * 0.55,
        18
      );
    }
  }

  function spawnWaxCasterSparks(boss) {
    const bx = Number(boss?.x ?? 0);
    const bz = Number(boss?.z ?? 0);
    const spd = Math.hypot(Number(boss?.vx ?? 0), Number(boss?.vz ?? 0));
    if (spd < 0.6) return;
    for (let i = 0; i < 3; i++) {
      const a = rand() * Math.PI * 2;
      const col = i === 0 ? 0xffffff : 0x56f0ff;
      spawnParticle(
        bx + Math.cos(a) * 0.55,
        0.08,
        bz + Math.sin(a) * 0.55,
        -Number(boss?.vx ?? 0) * 0.4 + (rand() - 0.5) * 2.2,
        0.9 + rand() * 1.6,
        -Number(boss?.vz ?? 0) * 0.4 + (rand() - 0.5) * 2.2,
        col,
        0.65 + rand() * 0.45,
        0.32 + rand() * 0.25,
        6
      );
    }
  }

  // -------------------------------------------------------------------------
  // 4. Non-Destructive Scene Light Brownout Modulator
  // -------------------------------------------------------------------------
  /** @type {Map<any, number>} */
  const baselineLights = new Map();
  let lightsModified = false;

  function captureBaselineLights() {
    if (!scene || typeof scene.traverse !== 'function' || baselineLights.size > 0) return;
    scene.traverse((obj) => {
      // Pooled lamps are left alone: they copy the dimmed source each picture.
      if (obj && (obj.isLight || obj.isPointLight) && !obj.poolSlot && typeof obj.intensity === 'number' && Number.isFinite(obj.intensity)) {
        baselineLights.set(obj, obj.intensity);
      }
    });
  }

  function applyLightMultiplier(mult) {
    if (mult >= 0.995) {
      if (!lightsModified) return;
      for (const [light, base] of baselineLights.entries()) {
        light.intensity = base;
      }
      lightsModified = false;
      return;
    }
    captureBaselineLights();
    for (const [light, base] of baselineLights.entries()) {
      light.intensity = base * mult;
    }
    lightsModified = true;
  }

  // Event subscriptions
  let elapsed = 0;
  let shortCircuitTimer = 0;
  let brownout = 0; // 0 lit .. 1 dark
  const shortCircuitPos = { x: 0, z: 0 };
  let waxEmitAccum = 0;
  const unsubs = [];

  if (bus && typeof bus.on === 'function') {
    const sub = (ev, fn) => {
      const off = bus.on(ev, (p) => {
        try { fn(p || {}); } catch { /* isolated */ }
      });
      if (typeof off === 'function') unsubs.push(off);
    };
    sub('hank:panel-short-circuit', (p) => spawnShortCircuitBurst(p.x, p.z));
    sub('hank:pylon-smashed', (p) => spawnPylonShatter(p.x, p.z));
    sub('facilities:brownout', () => {
      // Initial overhead spark shower at Breaker B-4 column
      const bp = beaconPositions[3];
      for (let i = 0; i < 14; i++) {
        spawnParticle(
          bp.x, bp.y + 0.4, bp.z,
          (rand() - 0.5) * 6, 1.0 + rand() * 4, (rand() - 0.5) * 6,
          i % 2 === 0 ? 0xfb923c : 0x56f0ff,
          0.95, 0.55 + rand() * 0.4, 14
        );
      }
    });
  }

  function writeJaggedBolt(segCursor, ax, ay, az, bx, by, bz, steps, jitter) {
    let cursor = segCursor;
    let prevX = ax;
    let prevY = ay;
    let prevZ = az;
    for (let s = 1; s <= steps && cursor < MAX_BOLT_SEGMENTS; s++) {
      const t = s / steps;
      const edgeFade = s === steps ? 0 : 1;
      const nx = ax + (bx - ax) * t + (rand() - 0.5) * jitter * edgeFade;
      const ny = ay + (by - ay) * t + (rand() - 0.5) * jitter * edgeFade;
      const nz = az + (bz - az) * t + (rand() - 0.5) * jitter * edgeFade;
      const base = cursor * 6;
      boltPositions[base] = prevX;
      boltPositions[base + 1] = prevY;
      boltPositions[base + 2] = prevZ;
      boltPositions[base + 3] = nx;
      boltPositions[base + 4] = ny;
      boltPositions[base + 5] = nz;
      prevX = nx;
      prevY = ny;
      prevZ = nz;
      cursor++;
    }
    return cursor;
  }

  function update(dt, bossState = null) {
    const safeDt = clamp(Number(dt) || 1 / 60, 0, 0.05);
    elapsed += safeDt;
    if (shortCircuitTimer > 0) shortCircuitTimer = Math.max(0, shortCircuitTimer - safeDt);

    const snap = grid ? grid.getHudSnapshot() : null;
    const mods = grid ? grid.getBossPhysicsModifiers() : null;
    const inBrownout = Boolean(snap?.inBrownout);

    // 1. Update 6 Perimeter Circuit-Breaker Beacon colors
    const breakers = snap?.breakers;
    let colorDirty = false;
    for (let i = 0; i < 6; i++) {
      const b = breakers?.[i];
      const pct = b?.pct ?? 25;
      const tripped = Boolean(b?.tripped || inBrownout);
      if (tripped) {
        const pulse = 0.5 + 0.5 * Math.sin(elapsed * 5 + i);
        tmpColor.setRGB(1.0, 0.18 + pulse * 0.42, 0.14);
      } else if (pct >= 72) {
        const pulse = 0.5 + 0.5 * Math.sin(elapsed * 4 + i);
        tmpColor.setRGB(0.98, 0.52 + pulse * 0.35, 0.14);
      } else {
        tmpColor.setHex(0x0a5e3c);
      }
      beaconMesh.setColorAt(i, tmpColor);
      colorDirty = true;
    }
    if (colorDirty && beaconMesh.instanceColor) {
      beaconMesh.instanceColor.needsUpdate = true;
    }

    // 2. Update 480V Arc-Flash Lightning Lines
    let segCount = 0;
    if (inBrownout) {
      // Crackle 3 arcs between ceiling gantry & tripped perimeter breaker columns!
      for (let b = 0; b < 3; b++) {
        const bp = beaconPositions[(b * 2 + Math.floor(elapsed * 2)) % 6];
        segCount = writeJaggedBolt(segCount, bp.x, bp.y + 0.7, bp.z, bp.x * 0.35, 12.2, bp.z * 0.35, 6, 1.15);
      }
    }
    if (shortCircuitTimer > 0) {
      // Radial electric crown around Hank's shorted 480V panel!
      for (let k = 0; k < 4; k++) {
        const a = elapsed * 9 + (k * Math.PI) / 2;
        const ex = shortCircuitPos.x + Math.cos(a) * 1.85;
        const ez = shortCircuitPos.z + Math.sin(a) * 1.85;
        segCount = writeJaggedBolt(
          segCount,
          shortCircuitPos.x,
          1.15,
          shortCircuitPos.z,
          ex,
          0.35 + (k % 2) * 1.1,
          ez,
          5,
          0.42
        );
      }
    }
    boltLines.visible = segCount > 0;
    if (segCount > 0) {
      boltGeo.setDrawRange(0, segCount * 2);
      boltAttr.needsUpdate = true;
      boltMat.color.setHex(shortCircuitTimer > 0 ? 0xffd046 : 0x56f0ff);
    }

    // 3. Emit Fresh-Wax Caster Drift shimmer sparks under P1 Boss
    if (mods?.onFreshWax && bossState) {
      waxEmitAccum += safeDt;
      if (waxEmitAccum >= 0.05) {
        waxEmitAccum = 0;
        spawnWaxCasterSparks(bossState);
      }
    }

    // 4. Integrate pooled particles
    let anyActive = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = particles[i];
      if (!p.active) continue;
      p.age += safeDt;
      if (p.age >= p.life) {
        p.active = false;
        tmpPos.set(0, -100, 0);
        tmpQuat.identity();
        tmpScale.set(0.0001, 0.0001, 0.0001);
        tmpMat.compose(tmpPos, tmpQuat, tmpScale);
        partMesh.setMatrixAt(i, tmpMat);
        anyActive = true;
        continue;
      }
      p.vy -= p.gravity * safeDt;
      p.x += p.vx * safeDt;
      p.y += p.vy * safeDt;
      p.z += p.vz * safeDt;
      if (p.y < 0.05) {
        p.y = 0.05;
        p.vy = Math.abs(p.vy) * 0.38;
        p.vx *= 0.72;
        p.vz *= 0.72;
      }
      p.rx += p.vr * safeDt;
      p.ry += p.vr * 0.7 * safeDt;
      const fade = 1 - p.age / p.life;
      const sc = Math.max(0.01, p.scale * fade);
      tmpPos.set(p.x, p.y, p.z);
      tmpEuler.set(p.rx, p.ry, p.rz);
      tmpQuat.setFromEuler(tmpEuler);
      tmpScale.set(sc, sc, sc);
      tmpMat.compose(tmpPos, tmpQuat, tmpScale);
      partMesh.setMatrixAt(i, tmpMat);
      tmpColor.setHex(p.colorHex);
      partMesh.setColorAt(i, tmpColor);
      anyActive = true;
    }
    if (anyActive) {
      partMesh.instanceMatrix.needsUpdate = true;
      if (partMesh.instanceColor) partMesh.instanceColor.needsUpdate = true;
    }

    // 5. Flicker Penthouse lights smoothly during Brownout (restores exact baseline when clear!)
    // The room gets dark in half a second and light again in one; it used to flicker nine times a second.
    brownout = inBrownout ? Math.min(1, brownout + safeDt * 2.0) : Math.max(0, brownout - safeDt * 1.1);
    const soft = brownout * brownout * (3 - 2 * brownout);
    applyLightMultiplier(soft > 0.001 ? Math.min(0.994, 1 - soft * (0.5 + 0.03 * Math.sin(elapsed * 2.5))) : 1.0);
  }

  function dispose() {
    applyLightMultiplier(1.0);
    for (const off of unsubs) {
      try { off(); } catch { /* noop */ }
    }
    unsubs.length = 0;
    if (root.parent) root.parent.remove(root);
    beaconGeo.dispose();
    beaconMat.dispose();
    boltGeo.dispose();
    boltMat.dispose();
    partGeo.dispose();
    partMat.dispose();
    baselineLights.clear();
  }

  return {
    root,
    update,
    spawnShortCircuitBurst,
    spawnPylonShatter,
    spawnWaxCasterSparks,
    dispose,
  };
}

export default createFacilitiesGridVFX;
