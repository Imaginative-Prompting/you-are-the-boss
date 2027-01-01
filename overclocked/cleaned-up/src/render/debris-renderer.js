/**
 * OVERCLOCKED: THE LAST ALL-HANDS — Triple-A 3D Rigid Debris, Jacket Vault Scatter,
 * Phase 2 Zero-G Rubble Ascension, Wall-Splat Glass Fractures & Caster Skid Renderer.
 *
 * Owner: Session 15 (@engine — Bonus AAA Physics Polish)
 *
 * Performance & Architecture:
 * - Renders up to 240 live 3D rigid-body tumbling chunks in ONLY 4 InstancedMesh draw calls:
 *     1. Obsidian / Marble architectural fragments
 *     2. Refractive Emerald-Edge Tempered Glass & Silicon shards
 *     3. Brushed Chrome & Titanium hardware / chair / server-rack plates
 *     4. Glossy Black Biker Leather Jackets (12-Jacket Vault explosion!)
 * - Plus 1 InstancedMesh for Executive Chair metallic-emerald caster drift skid marks
 *   (placed at y = 0.011, inside arena-layout's anti-Z-fighting scar band)
 * - Plus pooled Perimeter Wall-Splat Glass Fracture spiderweb decals!
 * - Zero per-frame GC allocation: writes directly from PhysicsWorld.debrisPool into
 *   Three.js InstancedMesh.instanceMatrix.array Float32Arrays.
 * - Plug-and-play: accepts an existing PhysicsWorld OR spins up a lightweight visual
 *   PhysicsWorld automatically when only `{ scene, bus }` are provided!
 */

import * as THREE from 'three';
import { WORLD, EVENTS } from '../contracts/index.js';
import { PhysicsWorld } from '../core/physics.js';

const MAX_OBS = 120;
const MAX_GLASS = 100;
const MAX_METAL = 90;
const MAX_JACKETS = 24;
const MAX_SKIDS = 120;
const MAX_WALL_CRACKS = 8;

const Y_SKID = 0.011; // Safe layer inside arena-layout Y_SCARS_MIN..Y_SCARS_MAX (0.009..0.016)

// ---------------------------------------------------------------------------
// Procedural High-Craft Geometries (Zero External Assets, Zero NaN Vertices)
// ---------------------------------------------------------------------------

/** Faceted angular obsidian/marble rubble chunk with crisp bevel planes. */
function createObsidianChunkGeometry() {
  const geo = new THREE.DodecahedronGeometry(0.55, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    // Deterministic sculptural facet asymmetry so rubble looks fractured, not spherical
    const s = 0.84 + 0.28 * Math.sin(x * 7.1 + y * 5.3 - z * 6.7);
    pos.setXYZ(i, x * s * 1.15, y * s * 0.72, z * s * 0.95);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Razor-thin jagged glass / silicon wafer shard. */
function createGlassShardGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(-0.45, -0.22);
  shape.lineTo(0.12, -0.42);
  shape.lineTo(0.56, -0.05);
  shape.lineTo(0.24, 0.44);
  shape.lineTo(-0.32, 0.31);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 1,
  });
  geo.center();
  geo.rotateX(Math.PI * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/** Chamfered metallic hardware bracket / chair spoke / server fin plate. */
function createMetalPlateGeometry() {
  const geo = new THREE.BoxGeometry(1.0, 0.24, 0.65);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Iconic miniature Glossy Black Café-Racer Biker Leather Jacket silhouette!
 * Crafted as a single merged BufferGeometry (torso + flared sleeves + collar + lapel ridges)
 * so 12 fluttering leather jackets render in ONE draw call!
 */
function createLeatherJacketGeometry() {
  const parts = [];

  const pushBox = (w, h, d, tx, ty, tz, rx = 0, ry = 0, rz = 0) => {
    const g = new THREE.BoxGeometry(w, h, d);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz));
    m.compose(new THREE.Vector3(tx, ty, tz), q, new THREE.Vector3(1, 1, 1));
    g.applyMatrix4(m);
    parts.push(g);
  };

  // Sculpted tapered biker torso (quilted shoulders + sleek waist)
  pushBox(0.54, 0.62, 0.20, 0, 0, 0);
  // Left & Right flared café-racer sleeves (slightly outstretched for mid-air tumble!)
  pushBox(0.20, 0.54, 0.16, -0.38, 0.04, 0.02, 0, 0, 0.38);
  pushBox(0.20, 0.54, 0.16, 0.38, 0.04, 0.02, 0, 0, -0.38);
  // Band snap-tab collar
  pushBox(0.26, 0.11, 0.18, 0, 0.35, 0.01);
  // Center front zipper rib & twin quilted shoulder pads
  pushBox(0.04, 0.60, 0.23, 0, 0.0, 0.01);
  pushBox(0.22, 0.10, 0.23, -0.22, 0.27, 0);
  pushBox(0.22, 0.10, 0.23, 0.22, 0.27, 0);

  // Merge non-indexed attributes cleanly into a single draw-call geometry
  let totalVerts = 0;
  const nonIndexed = parts.map((g) => {
    const ni = g.index ? g.toNonIndexed() : g;
    totalVerts += ni.attributes.position.count;
    return ni;
  });

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  let offset = 0;
  for (let i = 0; i < nonIndexed.length; i++) {
    const p = nonIndexed[i].attributes.position.array;
    const n = nonIndexed[i].attributes.normal.array;
    positions.set(p, offset);
    normals.set(n, offset);
    offset += p.length;
    nonIndexed[i].dispose();
  }
  for (let i = 0; i < parts.length; i++) parts[i].dispose();

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.computeBoundingSphere();
  return merged;
}

/** Procedural canvas texture for tempered-glass spiderweb wall-splat impacts (browser-safe). */
function createGlassCrackTexture() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, 256, 256);
  const cx = 128;
  const cy = 128;

  // Radial emerald-white stress halo
  const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 118);
  grad.addColorStop(0, 'rgba(210, 255, 235, 0.92)');
  grad.addColorStop(0.22, 'rgba(80, 255, 170, 0.45)');
  grad.addColorStop(0.65, 'rgba(20, 220, 120, 0.14)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Concentric spiderweb rings
  ctx.strokeStyle = 'rgba(225, 255, 240, 0.85)';
  for (let r = 18; r <= 96; r += 20) {
    ctx.lineWidth = r < 40 ? 2.0 : 1.1;
    ctx.beginPath();
    for (let k = 0; k <= 14; k++) {
      const a = (k / 14) * Math.PI * 2;
      const jitter = 1 + 0.12 * Math.sin(k * 3.7 + r);
      const x = cx + Math.cos(a) * r * jitter;
      const y = cy + Math.sin(a) * r * jitter;
      if (k === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Jagged radial fracture rays
  const rays = 15;
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2 + Math.sin(i * 4.1) * 0.12;
    const len = 72 + (i % 3) * 20;
    ctx.lineWidth = i % 2 === 0 ? 2.2 : 1.2;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(90, 255, 175, 0.9)' : 'rgba(240, 255, 250, 0.85)';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    const midR = len * 0.5;
    ctx.lineTo(
      cx + Math.cos(a + 0.08) * midR,
      cy + Math.sin(a + 0.08) * midR
    );
    ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// ---------------------------------------------------------------------------
// DebrisRenderer Class
// ---------------------------------------------------------------------------

export class DebrisRenderer {
  /**
   * @param {object} opts
   * @param {THREE.Scene} opts.scene
   * @param {PhysicsWorld | null} [opts.physics] Optional authoritative PhysicsWorld
   * @param {import('../contracts/events.js').EventBus | null} [opts.bus]
   * @param {number} [opts.maxDebris=240]
   */
  constructor(opts = {}) {
    this.scene = opts.scene || null;
    this.ownsPhysics = !opts.physics;
    this.physics = opts.physics || new PhysicsWorld({
      maxDebris: opts.maxDebris ?? 240,
      arenaRadius: WORLD.ARENA_WALL_RADIUS,
      floorRadius: WORLD.ARENA_RADIUS,
      ceilingHeight: WORLD.CEILING_HEIGHT,
    });
    this.bus = null;
    this._unsubs = [];

    this.group = new THREE.Group();
    this.group.name = 'PhysicsDebrisRenderer';

    // 1. Four Zero-GC InstancedMesh Debris Batches
    this._obsGeo = createObsidianChunkGeometry();
    this._obsMat = new THREE.MeshStandardMaterial({
      color: 0x182028,
      roughness: 0.32,
      metalness: 0.25,
      emissive: 0x052818,
      emissiveIntensity: 0.28,
    });
    this.obsidianMesh = new THREE.InstancedMesh(this._obsGeo, this._obsMat, MAX_OBS);
    this.obsidianMesh.count = 0;
    this.obsidianMesh.frustumCulled = false;
    this.obsidianMesh.castShadow = true;
    this.obsidianMesh.receiveShadow = true;
    this.obsidianMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    this._glassGeo = createGlassShardGeometry();
    this._glassMat = new THREE.MeshStandardMaterial({
      color: 0x8effd2,
      roughness: 0.08,
      metalness: 0.15,
      emissive: 0x16d984,
      emissiveIntensity: 0.72,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
    });
    this.glassMesh = new THREE.InstancedMesh(this._glassGeo, this._glassMat, MAX_GLASS);
    this.glassMesh.count = 0;
    this.glassMesh.frustumCulled = false;
    this.glassMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    this._metalGeo = createMetalPlateGeometry();
    this._metalMat = new THREE.MeshStandardMaterial({
      color: 0x9aa9b8,
      roughness: 0.22,
      metalness: 0.92,
      emissive: 0x082a1a,
      emissiveIntensity: 0.18,
    });
    this.metalMesh = new THREE.InstancedMesh(this._metalGeo, this._metalMat, MAX_METAL);
    this.metalMesh.count = 0;
    this.metalMesh.frustumCulled = false;
    this.metalMesh.castShadow = true;
    this.metalMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    this._jacketGeo = createLeatherJacketGeometry();
    this._jacketMat = new THREE.MeshStandardMaterial({
      color: 0x121417,
      roughness: 0.24,      // Signature glossy café-racer biker leather sheen!
      metalness: 0.28,
      emissive: 0x04120c,
      emissiveIntensity: 0.22,
    });
    this.jacketMesh = new THREE.InstancedMesh(this._jacketGeo, this._jacketMat, MAX_JACKETS);
    this.jacketMesh.count = 0;
    this.jacketMesh.frustumCulled = false;
    this.jacketMesh.castShadow = true;
    this.jacketMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    this.group.add(this.obsidianMesh, this.glassMesh, this.metalMesh, this.jacketMesh);

    // 2. Executive Chair Caster Drift Skid Marks (1 Draw Call Instanced Pool!)
    this._skidGeo = new THREE.PlaneGeometry(0.14, 0.72);
    this._skidGeo.rotateX(-Math.PI * 0.5);
    this._skidMat = new THREE.MeshBasicMaterial({
      color: 0x2cff9c,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.skidMesh = new THREE.InstancedMesh(this._skidGeo, this._skidMat, MAX_SKIDS);
    this.skidMesh.count = 0;
    this.skidMesh.frustumCulled = false;
    this.skidMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.group.add(this.skidMesh);

    this._skids = new Array(MAX_SKIDS);
    for (let i = 0; i < MAX_SKIDS; i++) {
      this._skids[i] = { active: false, x: 0, z: 0, yaw: 0, len: 0.6, age: 0, maxAge: 14.0 };
    }
    this._skidCursor = 0;
    this._lastSkidPos = { x: 0, z: 0, valid: false };
    this._skidTimer = 0;

    // 3. Pooled Perimeter Glass Wall-Splat Fracture Decals
    this._crackTex = createGlassCrackTexture();
    this._crackGeo = new THREE.PlaneGeometry(3.2, 3.2);
    this._wallCracks = [];
    for (let i = 0; i < MAX_WALL_CRACKS; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: this._crackTex,
        color: 0xb8ffe0,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(this._crackGeo, mat);
      mesh.visible = false;
      this.group.add(mesh);
      this._wallCracks.push({ mesh, mat, active: false, age: 0, maxAge: 12.0 });
    }
    this._crackCursor = 0;

    // Zero-GC scratch objects
    this._tmpMat = new THREE.Matrix4();
    this._tmpPos = new THREE.Vector3();
    this._tmpQuat = new THREE.Quaternion();
    this._tmpScale = new THREE.Vector3();
    this._tmpEuler = new THREE.Euler();

    this._zeroGTimer = 0;
    this._zeroGCenter = { x: 0, y: 1.5, z: 0 };
    this._jacketVaultBurstDone = false;

    if (this.scene) this.scene.add(this.group);
    if (opts.bus) this.bindEventBus(opts.bus);
  }

  /** Attach studio EventBus so combat hits, chair shatter, prop breaks & oven blasts drive live 3D debris! */
  bindEventBus(bus) {
    this.unbindEventBus();
    if (!bus || typeof bus.on !== 'function') return;
    this.bus = bus;

    const add = (ev, fn) => {
      const unsub = bus.on(ev, fn);
      if (typeof unsub === 'function') this._unsubs.push(unsub);
    };

    // Destructible props -> tailored chunk burst (plus the iconic 12-Leather-Jacket explosion!)
    add(EVENTS.PROP_DESTROYED, (p) => {
      const pos = p?.pos || { x: 0, y: 1, z: 0 };
      const propId = String(p?.propId || '');
      if (propId.includes('jacket') || p?.interactiveTrigger === 'jacket_scatter') {
        this.spawnJacketVaultBurst(pos);
      } else if (propId.includes('oven') || p?.interactiveTrigger === 'gpu_oven_thermal_burst') {
        this.physics.spawnDebrisBurst({ origin: pos, count: 16, material: 'metal', spreadSpeed: 11.5, scale: 1.25 });
        this.physics.spawnDebrisBurst({ origin: pos, count: 14, material: 'glass', spreadSpeed: 13.0, scale: 1.15 });
        this.physics.pulseDebris(pos, 10, { radialVel: 9, liftVel: 7, swirlVel: 3 });
      } else if (propId.includes('monitor') || propId.includes('glass') || propId.includes('teleprompter') || propId.includes('award')) {
        this.physics.spawnDebrisBurst({ origin: pos, count: 14, material: 'glass', spreadSpeed: 9.5, scale: 1.05 });
      } else if (propId.includes('chair') || propId.includes('rack') || propId.includes('spatula')) {
        this.physics.spawnDebrisBurst({ origin: pos, count: 10, material: 'metal', spreadSpeed: 8.5, scale: 1.0 });
      } else {
        this.physics.spawnDebrisBurst({ origin: pos, count: 12, material: 'obsidian', spreadSpeed: 8.0, scale: 1.1 });
      }
    });

    // Heavy boss impacts chip the obsidian marble floor & blast surrounding rubble
    add(EVENTS.EMP_HIT, (p) => {
      const pos = p?.pos || { x: 0, y: 1, z: 0 };
      const dmg = p?.damage ?? 60;
      if (dmg >= 85 || p?.isRollCatch) {
        this.physics.spawnDebrisBurst({
          origin: { x: pos.x, y: 0.25, z: pos.z },
          count: p?.isRollCatch ? 10 : 7,
          material: p?.isRollCatch ? 'glass' : 'obsidian',
          spreadSpeed: 7.5,
          scale: 0.85,
        });
        this.physics.pulseDebris(pos, 6.5, { radialVel: 6, liftVel: 4.5, swirlVel: 1.5 });
      }
      // Wall-splat check if heavy blow knocks employee near the 17.6m glass ring
      const r = Math.hypot(pos.x, pos.z);
      if (r >= 14.5 && dmg >= 70) {
        this.spawnWallSplat(pos);
      }
    });

    // Command grab slam -> explosive marble crater burst!
    add(EVENTS.BOSS_GRAB_SLAM, (p) => {
      const pos = p?.employee ? { x: p.employee.x ?? 0, y: 0.3, z: p.employee.z ?? 0 } : { x: 0, y: 0.3, z: 0 };
      this.physics.spawnDebrisBurst({ origin: pos, count: 16, material: 'obsidian', spreadSpeed: 10.5, scale: 1.15 });
      this.physics.spawnDebrisBurst({ origin: pos, count: 8, material: 'glass', spreadSpeed: 12.0, scale: 0.9 });
      this.physics.pulseDebris(pos, 9.0, { radialVel: 9.5, liftVel: 7.5, swirlVel: 2 });
    });

    // Hazard detonation (Coolant ignite, Oven thermal burst, Matrix Meteor, Supernova)
    add(EVENTS.HAZARD_DETONATE, (p) => {
      const pos = p?.pos || { x: 0, y: 0.4, z: 0 };
      const r = p?.radius ?? 5;
      this.physics.spawnDebrisBurst({ origin: pos, count: 10, material: 'obsidian', spreadSpeed: 9.0, scale: 0.95 });
      this.physics.pulseDebris(pos, Math.max(6, r * 1.5), { radialVel: 8.5, liftVel: 6.5, swirlVel: 2.5 });
    });

    // PHASE 2 ASCENSION: Executive Chair shatters + ALL rubble levitates in emerald zero-G!
    add('boss:phase2:shatter', (p) => {
      const b = p?.boss;
      const origin = { x: b?.x ?? 0, y: 0.7, z: b?.z ?? 0 };
      this.triggerPhase2ChairShatter(origin);
    });

    add(EVENTS.BOSS_PHASE_SHIFT_COMPLETE, () => {
      this.endPhase2ZeroG();
    });

    // Physics wall-splat event -> instant perimeter glass fracture & inward glass shower!
    add('physics:wall_splat', (p) => {
      if (p?.point) this.spawnWallSplat(p.point);
    });

    // Reset transient skid marks & cracks on new run
    add(EVENTS.RUN_STARTED, () => {
      this.reset({ clearDebris: true });
    });
  }

  unbindEventBus() {
    for (let i = 0; i < this._unsubs.length; i++) {
      try { this._unsubs[i](); } catch (_e) {}
    }
    this._unsubs.length = 0;
    this.bus = null;
  }

  /** Signature Comedy Physics Moment: Shatter the Glass Vault into 12 fluttering Black Biker Leather Jackets! */
  spawnJacketVaultBurst(origin = { x: 0, y: 2.0, z: -20.0 }) {
    this._jacketVaultBurstDone = true;
    this.physics.spawnDebrisBurst({
      origin,
      count: 16,
      material: 'glass',
      spreadSpeed: 11.0,
      scale: 1.15,
      maxAge: 28,
    });
    // 12 identical glossy black leather jackets bursting into the combat floor!
    const toCenterX = -origin.x;
    const toCenterZ = -origin.z;
    const d = Math.hypot(toCenterX, toCenterZ) || 1;
    this.physics.spawnDebrisBurst({
      origin: { x: origin.x, y: Math.max(1.6, origin.y ?? 2.0), z: origin.z },
      count: 12,
      material: 'jacket',
      baseVel: { x: (toCenterX / d) * 6.5, y: 5.5, z: (toCenterZ / d) * 6.5 },
      spreadSpeed: 5.2,
      scale: 1.1,
      maxAge: 45,
    });
  }

  /** Shatter Jett Mercer's Executive Rolly Chair and levitate ALL room rubble into Zero-G! */
  triggerPhase2ChairShatter(origin = { x: 0, y: 0.8, z: 0 }) {
    this._zeroGCenter = { x: origin.x, y: 2.2, z: origin.z };
    this._zeroGTimer = 1.4; // long enough for his rise; back on the floor before the scene cuts to the call

    // 5 chrome casters + hydraulic piston + obsidian backrest chunks orbiting cleanly in hero frame!
    this.physics.spawnDebrisBurst({
      origin,
      count: 18,
      material: 'metal',
      baseVel: { x: 0, y: 3.4, z: 0 },
      spreadSpeed: 4.4,
      scale: 1.2,
      maxAge: 32,
    });
    this.physics.spawnDebrisBurst({
      origin,
      count: 16,
      material: 'obsidian',
      baseVel: { x: 0, y: 2.8, z: 0 },
      spreadSpeed: 4.0,
      scale: 1.15,
      maxAge: 32,
    });
    // Switch physics world into dramatic Zero-G levitation vortex!
    this.physics.setDebrisGravity(0.45);
    this.physics.pulseDebris(origin, 22.0, { radialVel: 0.8, liftVel: 3.2, swirlVel: 5.5 });
  }

  /** Drop gravity back to 28 m/s^2 so all floating Phase 2 rubble crashes down dramatically! */
  endPhase2ZeroG() {
    this._zeroGTimer = 0;
    this.physics.setDebrisGravity(this.physics.arena.gravity);
  }

  /** Spawn a tempered-glass spiderweb fracture on the 18m perimeter glass wall + inward glass shards. */
  spawnWallSplat(worldPos) {
    const px = worldPos?.x ?? 0;
    const pz = worldPos?.z ?? WORLD.ARENA_RADIUS;
    const dist = Math.hypot(px, pz) || 1;
    const nx = -px / dist;
    const nz = -pz / dist;
    const wallR = WORLD.ARENA_RADIUS - 0.08;
    const wx = (px / dist) * wallR;
    const wz = (pz / dist) * wallR;
    const wy = Math.max(1.3, Math.min(3.5, worldPos?.y ?? 1.6));

    const slot = this._wallCracks[this._crackCursor];
    this._crackCursor = (this._crackCursor + 1) % MAX_WALL_CRACKS;
    slot.active = true;
    slot.age = 0;
    slot.mesh.visible = true;
    slot.mesh.position.set(wx, wy, wz);
    slot.mesh.lookAt(wx + nx * 4, wy, wz + nz * 4);
    slot.mesh.rotation.z = (this._crackCursor * 1.13) % (Math.PI * 2);
    slot.mat.opacity = 0.92;

    this.physics.spawnDebrisBurst({
      origin: { x: wx + nx * 0.4, y: wy, z: wz + nz * 0.4 },
      count: 12,
      material: 'glass',
      baseVel: { x: nx * 8.0, y: 3.5, z: nz * 8.0 },
      spreadSpeed: 6.5,
      scale: 0.95,
    });
  }

  /** Lay down twin executive-chair caster drift skid marks on polished marble. */
  _recordChairSkid(boss, dt) {
    if (!boss || boss.phase === 2) {
      this._lastSkidPos.valid = false;
      return;
    }
    const bx = boss.x ?? boss.pos?.x ?? 0;
    const bz = boss.z ?? boss.pos?.z ?? 0;
    const vx = boss.vx ?? boss.vel?.x ?? 0;
    const vz = boss.vz ?? boss.vel?.z ?? 0;
    const speed = Math.hypot(vx, vz);
    const slip = boss.casterSlip ?? 0;
    const isDrifting = Boolean(boss.drifting || slip > 1.8 || (boss.sparkIntensity ?? 0) > 0.25 || speed > 5.8);

    if (!isDrifting || speed < 1.8) {
      this._lastSkidPos.valid = false;
      return;
    }

    this._skidTimer += dt;
    if (this._skidTimer < 0.024) return;
    this._skidTimer = 0;

    const travelYaw = Math.atan2(vx, vz);
    const rightX = Math.cos(travelYaw);
    const rightZ = -Math.sin(travelYaw);
    const segLen = Math.min(1.25, Math.max(0.48, speed * 0.14));

    // Twin rear-caster drift arcs (±0.38m wheel track)
    for (let side = -1; side <= 1; side += 2) {
      const sk = this._skids[this._skidCursor];
      this._skidCursor = (this._skidCursor + 1) % MAX_SKIDS;
      sk.active = true;
      sk.x = bx + rightX * (0.38 * side);
      sk.z = bz + rightZ * (0.38 * side);
      sk.yaw = travelYaw;
      sk.len = segLen;
      sk.age = 0;
      sk.maxAge = 14.0;
    }
    this._lastSkidPos.x = bx;
    this._lastSkidPos.z = bz;
    this._lastSkidPos.valid = true;
  }

  /**
   * Per-frame update. Advances owned physics debris (if not externally stepped)
   * and syncs all 4 zero-GC GPU InstancedMeshes + skid marks + wall fracture decals.
   */
  update(dt, state = {}) {
    if (!Number.isFinite(dt) || dt <= 0) return;
    const safeDt = Math.min(dt, 0.05);

    // Maintain Phase 2 Zero-G electromagnetic swirl while active
    if (this._zeroGTimer > 0) {
      this._zeroGTimer -= safeDt;
      if (this._zeroGTimer <= 0) {
        this.endPhase2ZeroG();
      } else {
        // Gentle orbital ring spring keeping shattered rubble & jackets right in hero camera view!
        const cx = state.boss?.x ?? this._zeroGCenter.x;
        const cz = state.boss?.z ?? this._zeroGCenter.z;
        const pool = this.physics.debrisPool;
        for (let i = 0; i < pool.length; i++) {
          const d = pool[i];
          if (!d.active) continue;
          const dx = d.x - cx;
          const dz = d.z - cz;
          const dist = Math.hypot(dx, dz) || 0.5;
          if (dist < 22) {
            const desiredR = 3.2 + (d.slot % 7) * 0.65;
            const desiredY = 1.4 + (d.slot % 5) * 0.58;
            const radialErr = desiredR - dist;
            const nx = dx / dist;
            const nz = dz / dist;
            d.vx += (nx * radialErr * 3.8 - nz * 4.6) * safeDt;
            d.vz += (nz * radialErr * 3.8 + nx * 4.6) * safeDt;
            d.vy += (desiredY - d.y) * 4.2 * safeDt;
            const damp = Math.exp(-1.8 * safeDt);
            d.vx *= damp;
            d.vy *= damp;
            d.vz *= damp;
          }
        }
      }
    }

    if (this.ownsPhysics) {
      this.physics.stepDebris(safeDt);
    }

    // Check chair caster skids
    if (state.boss) {
      this._recordChairSkid(state.boss, safeDt);
    }

    // Zero-GC matrix sync for all 4 physical debris classes
    const obsCount = this.physics.writeDebrisMatricesByFilter(
      this.obsidianMesh.instanceMatrix.array,
      (d) => d.material === 'obsidian' || d.material === 'marble' || d.material === 'cardboard',
      MAX_OBS
    );
    this.obsidianMesh.count = obsCount;
    if (obsCount > 0) this.obsidianMesh.instanceMatrix.needsUpdate = true;

    const glassCount = this.physics.writeDebrisMatricesByFilter(
      this.glassMesh.instanceMatrix.array,
      (d) => d.material === 'glass' || d.material === 'silicon' || d.material === 'emerald',
      MAX_GLASS
    );
    this.glassMesh.count = glassCount;
    if (glassCount > 0) this.glassMesh.instanceMatrix.needsUpdate = true;

    const metalCount = this.physics.writeDebrisMatricesByFilter(
      this.metalMesh.instanceMatrix.array,
      (d) => d.material === 'metal' || d.material === 'chrome',
      MAX_METAL
    );
    this.metalMesh.count = metalCount;
    if (metalCount > 0) this.metalMesh.instanceMatrix.needsUpdate = true;

    const jacketCount = this.physics.writeDebrisMatricesByFilter(
      this.jacketMesh.instanceMatrix.array,
      (d) => d.material === 'jacket',
      MAX_JACKETS
    );
    this.jacketMesh.count = jacketCount;
    if (jacketCount > 0) this.jacketMesh.instanceMatrix.needsUpdate = true;

    // Update caster drift skid marks instanced mesh
    let skidWrite = 0;
    for (let i = 0; i < MAX_SKIDS; i++) {
      const sk = this._skids[i];
      if (!sk.active) continue;
      sk.age += safeDt;
      if (sk.age >= sk.maxAge) {
        sk.active = false;
        continue;
      }
      const fade = 1 - sk.age / sk.maxAge;
      this._tmpPos.set(sk.x, Y_SKID, sk.z);
      this._tmpEuler.set(0, sk.yaw, 0);
      this._tmpQuat.setFromEuler(this._tmpEuler);
      this._tmpScale.set(0.4 + 0.6 * fade, 1, sk.len);
      this._tmpMat.compose(this._tmpPos, this._tmpQuat, this._tmpScale);
      this.skidMesh.setMatrixAt(skidWrite++, this._tmpMat);
    }
    this.skidMesh.count = skidWrite;
    if (skidWrite > 0) this.skidMesh.instanceMatrix.needsUpdate = true;

    // Update perimeter glass wall-splat fracture decals
    for (let i = 0; i < MAX_WALL_CRACKS; i++) {
      const wc = this._wallCracks[i];
      if (!wc.active) continue;
      wc.age += safeDt;
      if (wc.age >= wc.maxAge) {
        wc.active = false;
        wc.mesh.visible = false;
        continue;
      }
      const remain = 1 - wc.age / wc.maxAge;
      wc.mat.opacity = Math.min(0.9, remain * 1.4);
    }
  }

  reset({ clearDebris = true } = {}) {
    if (clearDebris) this.physics.clearDebris();
    this._zeroGTimer = 0;
    this._jacketVaultBurstDone = false;
    this.physics.setDebrisGravity(this.physics.arena.gravity);
    for (let i = 0; i < MAX_SKIDS; i++) this._skids[i].active = false;
    this.skidMesh.count = 0;
    for (let i = 0; i < MAX_WALL_CRACKS; i++) {
      this._wallCracks[i].active = false;
      this._wallCracks[i].mesh.visible = false;
    }
    this.obsidianMesh.count = 0;
    this.glassMesh.count = 0;
    this.metalMesh.count = 0;
    this.jacketMesh.count = 0;
  }

  getStats() {
    return {
      activeDebris: this.physics.getActiveDebrisCount(),
      obsidian: this.obsidianMesh.count,
      glass: this.glassMesh.count,
      metal: this.metalMesh.count,
      jackets: this.jacketMesh.count,
      skids: this.skidMesh.count,
      zeroGActive: this._zeroGTimer > 0,
      drawCalls: (this.obsidianMesh.count > 0 ? 1 : 0) +
        (this.glassMesh.count > 0 ? 1 : 0) +
        (this.metalMesh.count > 0 ? 1 : 0) +
        (this.jacketMesh.count > 0 ? 1 : 0) +
        (this.skidMesh.count > 0 ? 1 : 0) +
        this._wallCracks.filter((c) => c.active).length,
    };
  }

  dispose() {
    this.unbindEventBus();
    if (this.scene && this.group.parent === this.scene) {
      this.scene.remove(this.group);
    }
    this._obsGeo.dispose();
    this._obsMat.dispose();
    this._glassGeo.dispose();
    this._glassMat.dispose();
    this._metalGeo.dispose();
    this._metalMat.dispose();
    this._jacketGeo.dispose();
    this._jacketMat.dispose();
    this._skidGeo.dispose();
    this._skidMat.dispose();
    this._crackGeo.dispose();
    if (this._crackTex) this._crackTex.dispose();
    for (let i = 0; i < this._wallCracks.length; i++) {
      this._wallCracks[i].mat.dispose();
    }
  }
}

export function createDebrisRenderer(opts = {}) {
  return new DebrisRenderer(opts);
}

export default DebrisRenderer;
