import * as THREE from 'three';
import { EVENTS } from '../contracts/events.js';
import { BOSS_PHASE, WORLD } from '../contracts/constants.js';
import {
  VFX_PALETTE,
  TELEGRAPH_SHAPES,
  TELEGRAPH_STYLES,
  DECAL_TYPES,
  createTelegraphMaterial,
  createBeamMaterial,
  createTrailMaterial,
  createShockwaveRingMaterial,
  createShockwaveDomeMaterial,
  createDecalMaterial,
  createHologramGhostMaterial,
  createEnergyShieldMaterial,
  createSiliconWaferMaterial,
  createOverclockAuraMaterial,
  createThermalFloorMaterial,
  createImpactFlareMaterial,
} from './shaders/vfx-shaders.js';
import { GPUParticleSystem, PARTICLE_STYLE } from './shaders/gpu-particles.js';
import { PenthouseAtmosphere } from './shaders/penthouse-atmosphere.js';
import { BossMotionVFX } from './shaders/boss-motion-vfx.js';
import { TacticalRingsVFX } from './shaders/tactical-rings-vfx.js';
import { DrawSleeper } from './draw-sleep.js';
import { SoftRig } from './soft-rig.js';
import './shader-savings.js';

export {
  VFX_PALETTE,
  PARTICLE_STYLE,
  TELEGRAPH_SHAPES,
  TELEGRAPH_STYLES,
  DECAL_TYPES,
  PenthouseAtmosphere,
  BossMotionVFX,
  TacticalRingsVFX,
  createTelegraphMaterial,
  createBeamMaterial,
  createTrailMaterial,
  createShockwaveRingMaterial,
  createShockwaveDomeMaterial,
  createDecalMaterial,
  createHologramGhostMaterial,
  createEnergyShieldMaterial,
  createSiliconWaferMaterial,
  createOverclockAuraMaterial,
  createThermalFloorMaterial,
  createImpactFlareMaterial,
};

/** Bundled shader catalog passed to attack/boss/arena plugins via ctx.shaders */
export const SHADER_CATALOG = Object.freeze({
  createTelegraphMaterial,
  createBeamMaterial,
  createTrailMaterial,
  createShockwaveRingMaterial,
  createShockwaveDomeMaterial,
  createDecalMaterial,
  createHologramGhostMaterial,
  createEnergyShieldMaterial,
  createSiliconWaferMaterial,
  createOverclockAuraMaterial,
  createThermalFloorMaterial,
  createImpactFlareMaterial,
});

// Pre-allocated scratch math objects (zero per-frame GC)
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vDir = new THREE.Vector3();
const _vSide = new THREE.Vector3();
const _vUp = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();

function readVec3(src, out, fallbackY = 0) {
  if (!src) {
    out.set(0, fallbackY, 0);
    return out;
  }
  out.set(
    Number(src.x ?? src[0] ?? 0),
    Number(src.y ?? src[1] ?? fallbackY),
    Number(src.z ?? src[2] ?? 0)
  );
  return out;
}

function extractCuePos(cue, fallbackY = 0.8) {
  if (!cue || typeof cue !== 'object') return { x: 0, y: fallbackY, z: 0 };
  if (cue.pos) return cue.pos;
  if (cue.meta?.pos) return cue.meta.pos;
  if (cue.x !== undefined || cue.z !== undefined) {
    return { x: Number(cue.x ?? 0), y: Number(cue.y ?? fallbackY), z: Number(cue.z ?? 0) };
  }
  if (cue.meta && (cue.meta.x !== undefined || cue.meta.z !== undefined)) {
    return { x: Number(cue.meta.x ?? 0), y: Number(cue.meta.y ?? fallbackY), z: Number(cue.meta.z ?? 0) };
  }
  if (cue.origin) return cue.origin;
  if (cue.start) return cue.start;
  return { x: 0, y: fallbackY, z: 0 };
}

function normalizeShape(shape) {
  if (typeof shape === 'number') return shape;
  const key = String(shape || 'circle').toLowerCase();
  if (key === 'box') return TELEGRAPH_SHAPES.rect;
  return TELEGRAPH_SHAPES[key] ?? 0;
}

function normalizeStyle(style, colorHex) {
  if (typeof style === 'number') return style;
  if (style) {
    const key = String(style).toLowerCase();
    if (key in TELEGRAPH_STYLES) return TELEGRAPH_STYLES[key];
  }
  if (typeof colorHex === 'string') {
    const c = colorHex.toLowerCase();
    if (c.includes('ff1') || c.includes('ff2') || c.includes('ff3') || c.includes('ff4') || c.includes('e01')) return TELEGRAPH_STYLES.crimson;
    if (c.includes('ff6') || c.includes('ff8') || c.includes('ff9') || c.includes('ffa')) return TELEGRAPH_STYLES.amber;
    if (c.includes('00e') || c.includes('00d') || c.includes('14e') || c.includes('0ff')) return TELEGRAPH_STYLES.cyan;
    if (c.includes('ffc') || c.includes('ffd') || c.includes('ffe')) return TELEGRAPH_STYLES.gold;
  }
  return TELEGRAPH_STYLES.emerald;
}

function detectRigUpdateMode(fn) {
  try {
    const src = Function.prototype.toString.call(fn).slice(0, 140);
    const m = src.match(/\(([^)]*)\)/);
    if (!m) return 'state_dt';
    const params = m[1].split(',').map((s) => s.trim().replace(/=.*$/, '').trim().toLowerCase());
    const p0 = params[0] || '';
    const p1 = params[1] || '';
    if (p0 === 'dt' || p0 === 'delta' || p0 === 'step' || p0 === 'dtsec') return 'dt_state';
    if (p1 === 'boss' || p1 === 'bossstate') return 'state_boss_dt';
    if (p0 === 'boss' || p0 === 'bossstate') return 'boss_dt_sim';
    return 'state_dt';
  } catch {
    return 'state_dt';
  }
}

/**
 * Dynamic ribbon trail (weapon slash, Wafer-Halberd arc, chair drift streak, projectile wake).
 */
class RibbonTrail {
  constructor(parent, options = {}) {
    this.maxPoints = Math.max(4, options.maxPoints ?? 22);
    this.fadeTime = options.fadeTime ?? 0.28;
    this.active = false;
    this.points = [];

    const vertCount = this.maxPoints * 2;
    this.positions = new Float32Array(vertCount * 3);
    this.uvs = new Float32Array(vertCount * 2);
    const indices = [];
    for (let i = 0; i < this.maxPoints - 1; i++) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }

    this.geo = new THREE.BufferGeometry();
    this.posAttr = new THREE.BufferAttribute(this.positions, 3).setUsage(THREE.DynamicDrawUsage);
    this.uvAttr = new THREE.BufferAttribute(this.uvs, 2).setUsage(THREE.DynamicDrawUsage);
    this.geo.setAttribute('position', this.posAttr);
    this.geo.setAttribute('uv', this.uvAttr);
    this.geo.setIndex(indices);
    this.geo.setDrawRange(0, 0);

    this.mat = createTrailMaterial({
      color: options.color ?? VFX_PALETTE.EMERALD,
      edgeColor: options.edgeColor ?? VFX_PALETTE.WHITE_GOLD,
      opacity: options.opacity ?? 0.95,
      intensity: options.intensity ?? 2.3,
    });

    this.mesh = new THREE.Mesh(this.geo, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 19;
    this.mesh.visible = false;
    parent.add(this.mesh);
  }

  setColors(color, edgeColor) {
    if (color !== undefined) this.mat.uniforms.uColor.value.set(color);
    if (edgeColor !== undefined) this.mat.uniforms.uEdgeColor.value.set(edgeColor);
  }

  push(basePos, tipPos) {
    this.active = true;
    this.points.unshift({
      bx: basePos.x, by: basePos.y, bz: basePos.z,
      tx: tipPos.x, ty: tipPos.y, tz: tipPos.z,
      age: 0,
    });
    if (this.points.length > this.maxPoints) {
      this.points.pop();
    }
  }

  pushCenter(pos, halfWidth = 0.35, upY = 0) {
    this.push(
      { x: pos.x, y: pos.y - halfWidth + upY, z: pos.z },
      { x: pos.x, y: pos.y + halfWidth + upY, z: pos.z }
    );
  }

  update(dt, time) {
    this.mat.uniforms.uTime.value = time;
    for (let i = this.points.length - 1; i >= 0; i--) {
      this.points[i].age += dt;
      if (this.points[i].age >= this.fadeTime) {
        this.points.splice(i, 1);
      }
    }

    const n = this.points.length;
    if (n < 2) {
      this.mesh.visible = false;
      this.geo.setDrawRange(0, 0);
      return;
    }

    this.mesh.visible = true;
    for (let i = 0; i < n; i++) {
      const pt = this.points[i];
      const v0 = i * 2;
      const p0 = v0 * 3;
      this.positions[p0] = pt.bx;
      this.positions[p0 + 1] = pt.by;
      this.positions[p0 + 2] = pt.bz;
      this.positions[p0 + 3] = pt.tx;
      this.positions[p0 + 4] = pt.ty;
      this.positions[p0 + 5] = pt.tz;

      const u = Math.min(1, Math.max(i / (n - 1), pt.age / this.fadeTime));
      const u0 = v0 * 2;
      this.uvs[u0] = u;
      this.uvs[u0 + 1] = 0;
      this.uvs[u0 + 2] = u;
      this.uvs[u0 + 3] = 1;
    }

    this.posAttr.needsUpdate = true;
    this.uvAttr.needsUpdate = true;
    this.geo.setDrawRange(0, (n - 1) * 6);
  }

  clear() {
    this.points.length = 0;
    this.mesh.visible = false;
    this.geo.setDrawRange(0, 0);
  }

  dispose() {
    this.mesh.parent?.remove(this.mesh);
    this.geo.dispose();
    this.mat.dispose();
  }
}

/**
 * Shared AAA VFX & Shader Manager for OVERCLOCKED: THE LAST ALL-HANDS.
 * Owns GPU particles, diegetic ground telegraphs, volumetric beams, jagged lightning arcs,
 * weapon/chair trails, shockwaves, persistent arena decals, dynamic impact lights,
 * sim projectile/hazard visuals, and fault-tolerant universal plugin visual hosting.
 */
export class VFXManager {
  constructor(scene, options = {}) {
    this.scene = scene;
    this.time = 0;
    this.phase = BOSS_PHASE.PHASE_1;
    this.arenaRadius = options.arenaRadius ?? WORLD.ARENA_RADIUS;
    this.ambientTimer = 0;
    this.skyStormTimer = 2.8;
    this.casterSparkTimer = 0;
    this.empTellTimer = 0;
    this._idSeq = 1;
    this._unsubs = [];
    this._rendererRef = options.renderer ?? null;
    this._lastCamera = null;

    this.root = new THREE.Group();
    this.root.name = 'vfx-root';
    scene.add(this.root);

    this.pluginRoot = new THREE.Group();
    this.pluginRoot.name = 'vfx-attack-plugins';
    this.root.add(this.pluginRoot);

    this.simVisualRoot = new THREE.Group();
    this.simVisualRoot.name = 'vfx-sim-entities';
    this.root.add(this.simVisualRoot);

    // Core GPU-instanced particles (3 draw calls total)
    this.particles = new GPUParticleSystem(scene, {
      maxGlow: options.maxGlow ?? 2048,
      maxSmoke: options.maxSmoke ?? 512,
      maxShards: options.maxShards ?? 512,
    });

    // Poster-grade Volumetric Skylight God-Rays + Reactive Triangular Floor Pulse + Boss Ground Mandala (3 draw calls!)
    this.atmosphere = options.enableAtmosphere !== false
      ? new PenthouseAtmosphere(this.root, { arenaRadius: this.arenaRadius })
      : null;

    // Volumetric Boss Slash Arcs + Employee Dodge Hologram Ghosts + Margit Hold-Delay Gleam + Drift/Wing Ribbons (0 DC idle!)
    this.motionVfx = options.enableMotionVfx !== false
      ? new BossMotionVFX(this.root)
      : null;

    // Diegetic Employee Stamina/Exhaustion/Espresso-Heal Ground Ring & Beacon (1-2 DC active, 0 hidden!)
    this.tacticalRings = options.enableTacticalRings !== false
      ? new TacticalRingsVFX(this.root)
      : null;

    // Screen/post feedback readouts automatically consumed by @12 renderer.attachVfx(vfx)
    this.screenFeedback = {
      flashColor: new THREE.Color(VFX_PALETTE.EMERALD),
      flashAlpha: 0,
      chromaticPulse: 0,
      vignettePulse: 0,
      phase2Intensity: 0,
    };

    // Reusable zero-GC render state passed to custom attack visual plugins
    this._pluginRenderState = {
      boss: null,
      target: null,
      employee: null,
      activeAttack: null,
      isActive: false,
      custom: null,
      scratch: null,
      projectiles: [],
      hazards: [],
      simState: null,
      time: 0,
    };

    this._initSharedGeometries();
    this._initTelegraphPool(options.maxTelegraphs ?? 32);
    this._initBeamPool(options.maxBeams ?? 16);
    this._initLightningPool(options.maxLightning ?? 12);
    this._initShockwavePool(options.maxShockwaves ?? 20);
    this._initFlarePool(options.maxFlares ?? 24);
    this._initDecalPool(options.maxDecals ?? 20);
    this._initFlashLights(options.maxFlashLights ?? 4);
    this._initSimVisualLibrary();

    // What can't be seen (opacity 0, no instance with a size) isn't sent to the graphics chip
    this.sleeper = new DrawSleeper(scene);

    /** @type {Set<RibbonTrail>} */
    this.trails = new Set();
    /** @type {Map<string, { id: string, plugin: any, ctx: any, rig: any, initialized: boolean, errorCount: number }>} */
    this.pluginVisuals = new Map();
    /** @type {Set<string>} */
    this.customHandledEntityIds = new Set();
  }

  /** Link @12 GameRenderer so major VFX impacts also trigger world-projected UV shockwaves & exposure flares. */
  attachRenderer(renderer) {
    this._rendererRef = renderer || null;
    if (renderer && typeof renderer.attachVfx === 'function') {
      renderer.attachVfx(this);
    }
  }

  // --------------------------------------------------------------------------
  // SHARED GEOMETRIES & PRE-ALLOCATED POOLS
  // --------------------------------------------------------------------------
  _initSharedGeometries() {
    // Horizontal unit quad in XZ plane with normal +Y and UV.y = 1 pointing along +Z!
    // Matches WORLD convention: yaw = 0 faces +Z, forward = (sin(yaw), 0, cos(yaw)).
    this.floorQuadGeo = new THREE.PlaneGeometry(1, 1);
    this.floorQuadGeo.rotateX(-Math.PI / 2);
    this.floorQuadGeo.rotateY(Math.PI);

    // Line/Rect quad anchored at origin (z in [0, 1]) extending forward along +Z
    this.floorLineGeo = new THREE.PlaneGeometry(1, 1);
    this.floorLineGeo.rotateX(-Math.PI / 2);
    this.floorLineGeo.rotateY(Math.PI);
    this.floorLineGeo.translate(0, 0, 0.5);

    // Open-ended unit cylinder along +Y (0..1) for volumetric beams
    this.beamCylGeo = new THREE.CylinderGeometry(1, 1, 1, 16, 1, true);
    this.beamCylGeo.translate(0, 0.5, 0);

    // Unit sphere for Fresnel shockwave domes
    this.domeGeo = new THREE.SphereGeometry(1, 24, 16);

    // Unit camera-facing billboard quad for flares
    this.billboardGeo = new THREE.PlaneGeometry(1, 1);
  }

  _initTelegraphPool(cap) {
    this.telegraphs = [];
    this.telegraphById = new Map();
    for (let i = 0; i < cap; i++) {
      const mat = createTelegraphMaterial();
      const mesh = new THREE.Mesh(this.floorQuadGeo, mat);
      mesh.visible = false;
      mesh.frustumCulled = false;
      mesh.renderOrder = 6;
      this.root.add(mesh);
      this.telegraphs.push({
        active: false,
        id: null,
        mesh,
        mat,
        age: 0,
        duration: 1,
        fadeOut: 0.16,
        stopping: false,
        stopAge: 0,
        manualProgress: false,
        delayPulse: false,
        followBoss: false,
        lockBeforeActiveSec: 0.15,
        offsetForward: 0,
        offsetRight: 0,
        shape: 0,
      });
    }
  }

  _initBeamPool(cap) {
    this.beams = [];
    this.beamById = new Map();
    for (let i = 0; i < cap; i++) {
      const mat = createBeamMaterial();
      const mesh = new THREE.Mesh(this.beamCylGeo, mat);
      mesh.visible = false;
      mesh.frustumCulled = false;
      mesh.renderOrder = 22;
      this.root.add(mesh);

      const capMat = createImpactFlareMaterial({ color: VFX_PALETTE.WHITE_GOLD, rimColor: VFX_PALETTE.EMERALD });
      const endFlare = new THREE.Mesh(this.billboardGeo, capMat);
      endFlare.visible = false;
      endFlare.frustumCulled = false;
      endFlare.renderOrder = 23;
      this.root.add(endFlare);

      this.beams.push({
        active: false,
        id: null,
        mesh,
        mat,
        endFlare,
        capMat,
        start: new THREE.Vector3(),
        end: new THREE.Vector3(),
        radius: 0.35,
        age: 0,
        duration: 0.6,
        fadeOut: 0.18,
        stopping: false,
        stopAge: 0,
        sparkTimer: 0,
        color: VFX_PALETTE.EMERALD,
      });
    }
  }

  _initLightningPool(cap) {
    this.lightningBolts = [];
    const SEGMENTS = 14;
    for (let i = 0; i < cap; i++) {
      const vertCount = (SEGMENTS + 1) * 2;
      const positions = new Float32Array(vertCount * 3);
      const uvs = new Float32Array(vertCount * 2);
      const indices = [];
      for (let s = 0; s < SEGMENTS; s++) {
        const a = s * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        indices.push(a, b, c, b, d, c);
      }
      for (let s = 0; s <= SEGMENTS; s++) {
        const u = s / SEGMENTS;
        uvs[s * 4] = u;
        uvs[s * 4 + 1] = 0;
        uvs[s * 4 + 2] = u;
        uvs[s * 4 + 3] = 1;
      }

      const geo = new THREE.BufferGeometry();
      const posAttr = new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('position', posAttr);
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geo.setIndex(indices);

      const mat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uColor: { value: new THREE.Color(VFX_PALETTE.CYAN) },
          uCoreColor: { value: new THREE.Color(VFX_PALETTE.WHITE_GOLD) },
          uOpacity: { value: 1.0 },
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor;
          uniform vec3 uCoreColor;
          uniform float uOpacity;
          varying vec2 vUv;
          void main() {
            float d = abs(vUv.y - 0.5) * 2.0;
            float core = exp(-d * d * 10.0);
            float glow = exp(-d * d * 2.2);
            float ends = smoothstep(0.0, 0.06, vUv.x) * smoothstep(1.0, 0.94, vUv.x);
            vec3 col = mix(uColor, uCoreColor, core) * (2.6 * glow + 1.8 * core);
            float a = clamp(glow * ends * uOpacity, 0.0, 1.0);
            if (a < 0.005) discard;
            gl_FragColor = vec4(col, a);
          }
        `,
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      mesh.frustumCulled = false;
      mesh.renderOrder = 24;
      this.root.add(mesh);

      this.lightningBolts.push({
        active: false,
        segments: SEGMENTS,
        positions,
        posAttr,
        geo,
        mat,
        mesh,
        start: new THREE.Vector3(),
        end: new THREE.Vector3(),
        width: 0.22,
        jitter: 0.7,
        age: 0,
        duration: 0.26,
        rejitterTimer: 0,
      });
    }
  }

  _initShockwavePool(cap) {
    this.shockwaves = [];
    for (let i = 0; i < cap; i++) {
      const ringMat = createShockwaveRingMaterial();
      const ringMesh = new THREE.Mesh(this.floorQuadGeo, ringMat);
      ringMesh.visible = false;
      ringMesh.frustumCulled = false;
      ringMesh.renderOrder = 18;
      this.root.add(ringMesh);

      const domeMat = createShockwaveDomeMaterial();
      const domeMesh = new THREE.Mesh(this.domeGeo, domeMat);
      domeMesh.visible = false;
      domeMesh.frustumCulled = false;
      domeMesh.renderOrder = 18;
      this.root.add(domeMesh);

      this.shockwaves.push({
        active: false,
        isDome: false,
        ringMesh,
        ringMat,
        domeMesh,
        domeMat,
        age: 0,
        duration: 0.55,
        startRadius: 0.6,
        endRadius: 8.0,
      });
    }
  }

  _initFlarePool(cap) {
    this.flares = [];
    for (let i = 0; i < cap; i++) {
      const mat = createImpactFlareMaterial();
      const mesh = new THREE.Mesh(this.billboardGeo, mat);
      mesh.visible = false;
      mesh.frustumCulled = false;
      mesh.renderOrder = 25;
      this.root.add(mesh);
      this.flares.push({
        active: false,
        mesh,
        mat,
        age: 0,
        duration: 0.22,
        startScale: 1.5,
        endScale: 3.4,
      });
    }
  }

  _initDecalPool(cap) {
    this.decals = [];
    this._decalCursor = 0;
    // One instanced mesh draws every floor scar. A slot keeps its own place, size and look, as before.
    this._decalMat = createDecalMaterial({ instanced: true });
    this._decalMesh = new THREE.InstancedMesh(this.floorQuadGeo.clone(), this._decalMat, cap);
    this._decalData = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this._decalColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this._decalMesh.geometry.setAttribute('aDecal', this._decalData);
    this._decalMesh.geometry.setAttribute('aDecalColor', this._decalColor);
    this._decalMesh.name = 'vfx-floor-scars';
    this._decalMesh.count = 0;
    this._decalMesh.frustumCulled = false;
    this._decalMesh.renderOrder = 3;
    this.root.add(this._decalMesh);
    for (let i = 0; i < cap; i++) {
      const mesh = new THREE.Object3D();
      mesh.visible = false;
      const mat = {
        uniforms: {
          uTime: { value: 0 },
          uAge: { value: 0 },
          uOpacity: { value: 1 },
          uType: { value: 0 },
          uIgnited: { value: 0 },
          uColor: { value: new THREE.Color() },
        },
      };
      this.decals.push({
        active: false,
        id: null,
        type: 0,
        mesh,
        mat,
        x: 0,
        z: 0,
        radius: 1.5,
        age: 0,
        duration: 24,
        persistent: false,
        ignited: false,
        igniteTimer: 0,
        sparkTimer: 0,
      });
    }
  }

  /** Hand the scars that are there to the one mesh that draws them, oldest first. */
  _writeDecalInstances() {
    const n = this.decals.length;
    const data = this._decalData.array;
    const col = this._decalColor.array;
    let k = 0;
    for (let i = 0; i < n; i++) {
      const d = this.decals[(this._decalCursor + i) % n];
      if (!d.active || !d.mesh.visible) continue;
      const u = d.mat.uniforms;
      d.mesh.updateMatrix();
      d.mesh.matrix.toArray(this._decalMesh.instanceMatrix.array, k * 16);
      data[k * 4] = u.uType.value;
      data[k * 4 + 1] = u.uAge.value;
      data[k * 4 + 2] = u.uOpacity.value;
      data[k * 4 + 3] = u.uIgnited.value;
      u.uColor.value.toArray(col, k * 3);
      k++;
    }
    this._decalMesh.count = k;
    this._decalMat.uniforms.uTime.value = this.time;
    if (k > 0) {
      this._decalMesh.instanceMatrix.needsUpdate = true;
      this._decalData.needsUpdate = true;
      this._decalColor.needsUpdate = true;
    }
  }

  _initFlashLights(cap) {
    this.flashLights = [];
    for (let i = 0; i < cap; i++) {
      const light = new THREE.PointLight(VFX_PALETTE.EMERALD, 0, 14, 1.8);
      light.visible = false;
      this.root.add(light);
      this.flashLights.push({
        active: false,
        light,
        age: 0,
        duration: 0.25,
        peakIntensity: 8,
      });
    }
  }

  _initSimVisualLibrary() {
    this.simMeshes = new Map();
    this._simGeos = {
      wafer: new THREE.CylinderGeometry(0.9, 0.9, 0.05, 24),
      crate: new THREE.BoxGeometry(0.75, 0.42, 0.95),
      meteor: new THREE.BoxGeometry(1.1, 1.1, 1.1),
      rack: new THREE.BoxGeometry(1.4, 3.2, 1.1),
      pillar: new THREE.BoxGeometry(1.1, 1.0, 1.1),
      halo: new THREE.TorusGeometry(0.85, 0.08, 10, 28),
      orb: new THREE.OctahedronGeometry(0.45, 1),
    };

    this._simMats = {
      wafer: createSiliconWaferMaterial({ dieScale: 10, emissiveBoost: 1.5 }),
      crate: new THREE.MeshStandardMaterial({
        color: 0x10181b,
        emissive: new THREE.Color(VFX_PALETTE.EMERALD),
        emissiveIntensity: 1.8,
        metalness: 0.85,
        roughness: 0.22,
      }),
      meteor: new THREE.MeshStandardMaterial({
        color: 0x0b1612,
        emissive: new THREE.Color(VFX_PALETTE.GOLD),
        emissiveIntensity: 2.1,
        metalness: 0.75,
        roughness: 0.2,
      }),
      rack: new THREE.MeshStandardMaterial({
        color: 0x0d1215,
        emissive: new THREE.Color(VFX_PALETTE.EMERALD),
        emissiveIntensity: 1.25,
        metalness: 0.9,
        roughness: 0.25,
      }),
      pillar: new THREE.MeshStandardMaterial({
        color: 0x072b1c,
        emissive: new THREE.Color(VFX_PALETTE.EMERALD),
        emissiveIntensity: 2.2,
        metalness: 0.5,
        roughness: 0.15,
      }),
      halo: createOverclockAuraMaterial({ color: VFX_PALETTE.EMERALD, hotColor: VFX_PALETTE.GOLD, intensity: 1.5 }),
      orb: createOverclockAuraMaterial({ color: VFX_PALETTE.CYAN, hotColor: VFX_PALETTE.WHITE_GOLD, intensity: 1.5 }),
    };
  }

  // --------------------------------------------------------------------------
  // TELEGRAPHS (DIEGETIC GROUND WARNINGS)
  // --------------------------------------------------------------------------

  /**
   * Some attacks send their warning anew with every step of the simulation. All of these are the same
   * warning: up to thirty used to lie on top of each other, burned out to white and took the slots of all others.
   */
  _sameTelegraph(opts) {
    if (!opts.attackId) return null;
    const ends = Number(opts.duration ?? 0.8);
    const shape = normalizeShape(opts.shape);
    const yaw = Number(opts.yaw ?? 0);
    const wide = shape === TELEGRAPH_SHAPES.rect ? Number(opts.width ?? 2.4) : Number(opts.radius ?? 3.5) * 2;
    readVec3(opts.pos ?? opts, _vA, 0.03);
    for (const t of this.telegraphs) {
      if (!t.active || t.attackId !== opts.attackId || t.shape !== shape) continue;
      if (Math.abs(t.mesh.scale.x - wide) > wide * 0.08) continue;
      if (t.age === 0 && Math.abs(t.duration - ends) > 0.05) continue; // sent together, but for another moment: two warnings
      if (Math.hypot(t.mesh.position.x - _vA.x, t.mesh.position.z - _vA.z) > 0.35) continue;
      const turn = Math.atan2(Math.sin(t.mesh.rotation.y - yaw), Math.cos(t.mesh.rotation.y - yaw));
      if (shape !== TELEGRAPH_SHAPES.circle && shape !== TELEGRAPH_SHAPES.ring && Math.abs(turn) > 0.2) continue;
      if (this.time - t.touched <= 0.1) return t;
      // the urgent version of the same mark takes over from the early one, instead of doubling its light
      if (!t.stopping && t.age > 0.25 && Math.abs(t.duration - t.age - ends) < 0.15) {
        t.stopping = true;
        t.stopAge = 0;
      }
    }
    return null;
  }

  spawnTelegraph(opts = {}) {
    const same = this._sameTelegraph(opts);
    if (same) {
      const pos = readVec3(opts.pos ?? opts, _vA, 0.03) || _vA;
      same.touched = this.time;
      same.mesh.position.x = pos.x;
      same.mesh.position.z = pos.z;
      same.mesh.rotation.y = Number(opts.yaw ?? same.mesh.rotation.y);
      if (same.stopping) { // still being sent: it goes on
        same.stopping = false;
        same.duration = same.age + Math.max(0.1, Number(opts.duration ?? 0.1));
      }
      const id = same.id;
      return {
        id,
        setProgress: () => {},
        setTransform: () => {},
        triggerSnap: () => { same.snapGoal = 1; },
        stop: () => this.removeTelegraph(id),
      };
    }

    let slot = null;
    if (opts.id && this.telegraphById.has(opts.id)) {
      slot = this.telegraphById.get(opts.id);
    } else {
      for (let i = 0; i < this.telegraphs.length; i++) {
        if (!this.telegraphs[i].active) {
          slot = this.telegraphs[i];
          break;
        }
      }
      if (!slot) slot = this.telegraphs[0];
    }

    const id = opts.id || `tel_${this._idSeq++}`;
    if (slot.id && slot.id !== id) this.telegraphById.delete(slot.id);

    const shape = normalizeShape(opts.shape);
    const style = normalizeStyle(opts.style, opts.color);
    // A warning is a third of the screen: it swells over five pictures (see _updateTelegraphs). One that is only refreshed stays lit.
    if (!slot.active || slot.id !== id) {
      slot.shown = 0;
      slot.mat.uniforms.uSnap.value = 0;
    }
    slot.snapGoal = 0;
    slot.active = true;
    slot.id = id;
    slot.attackId = opts.attackId || null;
    slot.touched = this.time;
    slot.age = 0;
    slot.duration = Math.max(0.1, Number(opts.duration ?? 0.8));
    slot.fadeOut = Math.max(0.28, Number(opts.fadeOut ?? 0.28));
    slot.stopping = false;
    slot.stopAge = 0;
    slot.manualProgress = Boolean(opts.manualProgress);
    slot.delayPulse = Boolean(opts.delayPulse);
    slot.followBoss = Boolean(opts.followBoss);
    slot.lockBeforeActiveSec = Number(opts.lockBeforeActiveSec ?? 0.15);
    slot.offsetForward = Number(opts.offsetForward ?? 0);
    slot.offsetRight = Number(opts.offsetRight ?? 0);
    slot.shape = shape;

    slot.mesh.geometry = shape === TELEGRAPH_SHAPES.rect ? this.floorLineGeo : this.floorQuadGeo;

    const u = slot.mat.uniforms;
    u.uShape.value = shape;
    u.uStyle.value = style;
    u.uProgress.value = Number(opts.progress ?? 0);
    slot.full = Number(opts.opacity ?? 1.0);
    u.uOpacity.value = slot.full * slot.shown;

    if (opts.color) {
      u.uColor.value.set(opts.color);
    } else if (opts.owner === 'employee') {
      u.uColor.value.set(VFX_PALETTE.VIOLET_EMP);
    } else {
      const defCol = style === 1 ? VFX_PALETTE.CRIMSON
        : style === 2 ? VFX_PALETTE.AMBER
        : style === 3 ? VFX_PALETTE.CYAN
        : style === 4 ? VFX_PALETTE.GOLD
        : VFX_PALETTE.EMERALD;
      u.uColor.value.set(defCol);
    }
    if (opts.secondaryColor) {
      u.uSecondaryColor.value.set(opts.secondaryColor);
    } else {
      u.uSecondaryColor.value.set(style === 1 ? VFX_PALETTE.GOLD : VFX_PALETTE.WHITE_GOLD);
    }

    const radius = Number(opts.radius ?? 3.5);
    const innerRadius = Number(opts.innerRadius ?? radius * 0.52);
    const width = Number(opts.width ?? 2.4);
    const length = Number(opts.length ?? 10.0);
    const angle = Number(opts.angle ?? Math.PI * 0.55);

    u.uInnerRatio.value = Math.min(0.92, Math.max(0.08, innerRadius / Math.max(0.1, radius)));
    u.uHalfAngle.value = Math.min(Math.PI, Math.max(0.08, angle * 0.5));
    u.uAspect.value = length / Math.max(0.25, width);

    if (shape === TELEGRAPH_SHAPES.rect) {
      slot.mesh.scale.set(width, 1, length);
    } else {
      slot.mesh.scale.set(radius * 2, 1, radius * 2);
    }

    readVec3(opts.pos ?? opts, _vA, 0.03);
    slot.mesh.position.set(_vA.x, Math.max(0.025, _vA.y), _vA.z);
    slot.mesh.rotation.set(0, Number(opts.yaw ?? 0), 0);
    slot.mesh.visible = true;

    this.telegraphById.set(id, slot);

    const self = this;
    return {
      id,
      setProgress(p) {
        slot.manualProgress = true;
        slot.mat.uniforms.uProgress.value = Math.max(0, Math.min(1, p));
      },
      setTransform(pos, yaw) {
        if (pos) {
          readVec3(pos, _vA, 0.03);
          slot.mesh.position.set(_vA.x, Math.max(0.025, _vA.y), _vA.z);
        }
        if (yaw !== undefined) slot.mesh.rotation.y = yaw;
      },
      triggerSnap() {
        slot.snapGoal = 1;
      },
      stop() {
        self.removeTelegraph(id);
      },
    };
  }

  removeTelegraph(id) {
    const slot = this.telegraphById.get(id);
    if (!slot || !slot.active || slot.stopping) return;
    slot.stopping = true;
    slot.stopAge = 0;
    slot.snapGoal = 1;
  }

  // --------------------------------------------------------------------------
  // VOLUMETRIC BEAMS & 3D JAGGED LIGHTNING BOLTS
  // --------------------------------------------------------------------------

  spawnBeam(opts = {}) {
    let slot = null;
    if (opts.id && this.beamById.has(opts.id)) {
      slot = this.beamById.get(opts.id);
    } else {
      for (let i = 0; i < this.beams.length; i++) {
        if (!this.beams[i].active) {
          slot = this.beams[i];
          break;
        }
      }
      if (!slot) slot = this.beams[0];
    }

    const id = opts.id || `beam_${this._idSeq++}`;
    if (slot.id && slot.id !== id) this.beamById.delete(slot.id);
    if (!slot.active || slot.id !== id) slot.lit = 0; // a new beam swells, one that is only refreshed stays lit

    slot.active = true;
    slot.id = id;
    slot.age = 0;
    slot.duration = Number(opts.duration ?? 0.75);
    slot.fadeOut = Math.max(0.3, Number(opts.fadeOut ?? 0.3));
    slot.stopping = false;
    slot.stopAge = 0;
    slot.radius = Number(opts.radius ?? 0.34);
    slot.color = opts.color ?? VFX_PALETTE.EMERALD;
    slot.sparkTimer = 0;

    readVec3(opts.start ?? { x: 0, y: 1.5, z: 0 }, slot.start, 1.4);
    readVec3(opts.end ?? { x: 0, y: 1.5, z: 12 }, slot.end, 1.4);

    slot.mat.uniforms.uColor.value.set(slot.color);
    slot.mat.uniforms.uCoreColor.value.set(opts.coreColor ?? VFX_PALETTE.WHITE_GOLD);
    slot.mat.uniforms.uIntensity.value = Number(opts.intensity ?? 1.8);
    slot.mat.uniforms.uScrollSpeed.value = Number(opts.scrollSpeed ?? 7.5);
    slot.mat.uniforms.uOpacity.value = slot.lit;

    slot.capMat.uniforms.uRimColor.value.set(slot.color);
    slot.capMat.uniforms.uColor.value.set(opts.coreColor ?? VFX_PALETTE.WHITE_GOLD);
    slot.capMat.uniforms.uProgress.value = 0.2 * slot.lit;

    this._orientBeam(slot);
    slot.mesh.visible = true;
    slot.endFlare.visible = true;
    this.beamById.set(id, slot);

    this.spawnFlashLight(slot.end, slot.color, 7.5, Math.min(0.4, slot.duration));

    const self = this;
    return {
      id,
      setEndpoints(start, end) {
        if (start) readVec3(start, slot.start, 1.4);
        if (end) readVec3(end, slot.end, 1.4);
        self._orientBeam(slot);
      },
      setRadius(r) {
        slot.radius = r;
        self._orientBeam(slot);
      },
      setIntensity(v) {
        slot.mat.uniforms.uIntensity.value = v;
      },
      stop() {
        slot.stopping = true;
        slot.stopAge = 0;
      },
    };
  }

  _orientBeam(slot) {
    _vDir.subVectors(slot.end, slot.start);
    const len = Math.max(0.05, _vDir.length());
    _vDir.divideScalar(len);
    _quat.setFromUnitVectors(_vUp, _vDir);

    slot.mesh.position.copy(slot.start);
    slot.mesh.quaternion.copy(_quat);
    slot.mesh.scale.set(slot.radius, len, slot.radius);

    slot.endFlare.position.copy(slot.end);
    const flareScale = Math.max(1.2, slot.radius * 5.2);
    slot.endFlare.scale.set(flareScale, flareScale, 1);
  }

  /** Pooled jagged 3D lightning ribbon between start and end (Coolant chain, Blink flush, P2 storm). */
  spawnLightningBolt(start, end, opts = {}) {
    let slot = null;
    for (let i = 0; i < this.lightningBolts.length; i++) {
      if (!this.lightningBolts[i].active) {
        slot = this.lightningBolts[i];
        break;
      }
    }
    if (!slot) slot = this.lightningBolts[0];

    readVec3(start, slot.start, 0.8);
    readVec3(end, slot.end, 0.8);
    slot.active = true;
    slot.age = 0;
    slot.duration = Math.max(0.08, Number(opts.duration ?? 0.28));
    slot.width = Number(opts.width ?? 0.26);
    slot.jitter = Number(opts.jitter ?? 0.72);
    slot.rejitterTimer = 0;
    slot.mat.uniforms.uColor.value.set(opts.color ?? VFX_PALETTE.CYAN);
    slot.mat.uniforms.uCoreColor.value.set(opts.coreColor ?? VFX_PALETTE.WHITE_GOLD);
    slot.mat.uniforms.uOpacity.value = 1.0;

    this._rebuildLightningRibbon(slot);
    slot.mesh.visible = true;
    this.spawnFlashLight(slot.end, opts.color ?? VFX_PALETTE.CYAN, 6.5, slot.duration);
  }

  _rebuildLightningRibbon(slot) {
    _vDir.subVectors(slot.end, slot.start);
    const len = Math.max(0.1, _vDir.length());
    _vDir.divideScalar(len);
    _vSide.crossVectors(_vDir, _vUp);
    if (_vSide.lengthSq() < 0.01) _vSide.set(1, 0, 0);
    else _vSide.normalize();

    const segs = slot.segments;
    const pos = slot.positions;
    const hw = slot.width * 0.5;
    for (let s = 0; s <= segs; s++) {
      const t = s / segs;
      const env = Math.sin(t * Math.PI); // pin endpoints, bow middle
      const jSide = (s === 0 || s === segs) ? 0 : (Math.random() - 0.5) * 2.0 * slot.jitter * env;
      const jUp = (s === 0 || s === segs) ? 0 : (Math.random() - 0.5) * 1.4 * slot.jitter * env;

      const cx = slot.start.x + (slot.end.x - slot.start.x) * t + _vSide.x * jSide;
      const cy = slot.start.y + (slot.end.y - slot.start.y) * t + jUp;
      const cz = slot.start.z + (slot.end.z - slot.start.z) * t + _vSide.z * jSide;

      const i0 = s * 6;
      pos[i0] = cx - _vSide.x * hw;
      pos[i0 + 1] = cy - hw * 0.6;
      pos[i0 + 2] = cz - _vSide.z * hw;
      pos[i0 + 3] = cx + _vSide.x * hw;
      pos[i0 + 4] = cy + hw * 0.6;
      pos[i0 + 5] = cz + _vSide.z * hw;
    }
    slot.posAttr.needsUpdate = true;
  }

  // --------------------------------------------------------------------------
  // RIBBON TRAILS
  // --------------------------------------------------------------------------

  createTrail(opts = {}) {
    const trail = new RibbonTrail(this.root, opts);
    this.trails.add(trail);
    return {
      push: (basePos, tipPos) => trail.push(basePos, tipPos),
      pushCenter: (pos, halfWidth, upY) => trail.pushCenter(pos, halfWidth, upY),
      setColors: (c, e) => trail.setColors(c, e),
      clear: () => trail.clear(),
      dispose: () => {
        trail.dispose();
        this.trails.delete(trail);
      },
    };
  }

  // --------------------------------------------------------------------------
  // SHOCKWAVES & IMPACT FLARES & DYNAMIC LIGHTS
  // --------------------------------------------------------------------------

  spawnShockwave(optsOrX = {}, z, radius, color, duration) {
    const opts = typeof optsOrX === 'number'
      ? { x: optsOrX, y: 0.08, z: Number(z ?? 0), endRadius: Number(radius ?? 8.0), color: color ?? VFX_PALETTE.EMERALD, duration: Number(duration ?? 0.45) }
      : (optsOrX || {});

    let slot = null;
    for (let i = 0; i < this.shockwaves.length; i++) {
      if (!this.shockwaves[i].active) {
        slot = this.shockwaves[i];
        break;
      }
    }
    if (!slot) slot = this.shockwaves[0];

    readVec3(opts.pos ?? opts, _vA, opts.dome ? 0.8 : 0.06);
    slot.active = true;
    slot.isDome = Boolean(opts.dome);
    slot.age = 0;
    slot.duration = Math.max(0.12, Number(opts.duration ?? 0.55));
    slot.startRadius = Number(opts.startRadius ?? 0.8);
    slot.endRadius = Number(opts.endRadius ?? opts.radius ?? 7.5);

    if (slot.isDome) {
      slot.ringMesh.visible = false;
      slot.domeMesh.visible = true;
      slot.domeMesh.position.copy(_vA);
      slot.domeMesh.scale.setScalar(slot.startRadius);
      slot.domeMat.uniforms.uColor.value.set(opts.color ?? VFX_PALETTE.EMERALD);
      slot.domeMat.uniforms.uRimColor.value.set(opts.coreColor ?? VFX_PALETTE.WHITE_GOLD);
      slot.domeMat.uniforms.uOpacity.value = Number(opts.opacity ?? 0.9);
      slot.domeMat.uniforms.uProgress.value = 0;
    } else {
      slot.domeMesh.visible = false;
      slot.ringMesh.visible = true;
      slot.ringMesh.position.set(_vA.x, Math.max(0.05, _vA.y), _vA.z);
      slot.ringMesh.scale.set(slot.endRadius * 2, 1, slot.endRadius * 2);
      slot.ringMat.uniforms.uColor.value.set(opts.color ?? VFX_PALETTE.EMERALD);
      slot.ringMat.uniforms.uCoreColor.value.set(opts.coreColor ?? VFX_PALETTE.WHITE_GOLD);
      slot.ringMat.uniforms.uThickness.value = Number(opts.thickness ?? 0.16);
      slot.ringMat.uniforms.uOpacity.value = Number(opts.opacity ?? 1.0);
      slot.ringMat.uniforms.uProgress.value = 0;
    }
  }

  /** Drop-in compatible burst helper: spawnBurst(x, y, z, color, scale) OR spawnBurst(cueObj). */
  spawnBurst(xOrOpts, y = 1.0, z = 0, color = VFX_PALETTE.EMERALD, scale = 1.0) {
    if (xOrOpts && typeof xOrOpts === 'object') {
      this.handleVfxCue(xOrOpts);
      return;
    }
    const pos = { x: Number(xOrOpts ?? 0), y: Number(y ?? 1.0), z: Number(z ?? 0) };
    const sc = Number(scale ?? 1.0);
    this.spawnHitImpact(pos, { heavy: sc >= 1.15, color: color ?? VFX_PALETTE.EMERALD });
  }

  spawnImpactFlare(pos, opts = {}) {
    let slot = null;
    for (let i = 0; i < this.flares.length; i++) {
      if (!this.flares[i].active) {
        slot = this.flares[i];
        break;
      }
    }
    if (!slot) slot = this.flares[0];

    readVec3(pos, _vA, 1.0);
    slot.active = true;
    slot.age = 0;
    slot.duration = Number(opts.duration ?? 0.22) * 1.6; // 6 pictures up, the rest down
    slot.startScale = Number(opts.startScale ?? 1.4);
    slot.endScale = Number(opts.endScale ?? 3.6);
    slot.mesh.position.copy(_vA);
    slot.mesh.scale.set(slot.startScale, slot.startScale, 1);
    slot.mat.uniforms.uColor.value.set(opts.color ?? VFX_PALETTE.WHITE_GOLD);
    slot.mat.uniforms.uRimColor.value.set(opts.rimColor ?? VFX_PALETTE.EMERALD);
    slot.mat.uniforms.uProgress.value = 0;
    slot.mesh.visible = true;
  }

  spawnFlashLight(pos, color = VFX_PALETTE.EMERALD, intensity = 10, duration = 0.28) {
    let slot = null;
    for (let i = 0; i < this.flashLights.length; i++) {
      if (!this.flashLights[i].active) {
        slot = this.flashLights[i];
        break;
      }
    }
    if (!slot) slot = this.flashLights[0];

    readVec3(pos, _vA, 1.2);
    slot.active = true;
    slot.age = 0;
    slot.duration = Math.max(0.08, duration);
    slot.peakIntensity = intensity;
    slot.light.position.set(_vA.x, Math.max(0.8, _vA.y), _vA.z);
    slot.light.color.set(color);
    slot.light.intensity = intensity;
    slot.light.visible = true;
  }

  // --------------------------------------------------------------------------
  // PERSISTENT ARENA DECALS (SCORCH, COOLANT PUDDLES, SKIDS, STAMPS, GLASS)
  // --------------------------------------------------------------------------

  spawnDecal(opts = {}) {
    const slot = this.decals[this._decalCursor];
    this._decalCursor = (this._decalCursor + 1) % this.decals.length;

    const type = typeof opts.type === 'number'
      ? opts.type
      : (DECAL_TYPES[String(opts.type || 'scorch').toLowerCase()] ?? 0);

    readVec3(opts.pos ?? opts, _vA, 0.018);
    const radius = Number(opts.radius ?? 2.0);
    const id = opts.id || `dec_${this._idSeq++}`;

    slot.active = true;
    slot.id = id;
    slot.type = type;
    slot.x = _vA.x;
    slot.z = _vA.z;
    slot.radius = radius;
    slot.age = 0;
    slot.duration = Number(opts.duration ?? (type === DECAL_TYPES.coolant ? 12.0 : 28.0));
    slot.persistent = Boolean(opts.persistent ?? (type === DECAL_TYPES.scorch || type === DECAL_TYPES.glass));
    slot.ignited = Boolean(opts.ignited);
    slot.igniteTimer = 0;
    slot.sparkTimer = 0;

    const defCol = type === DECAL_TYPES.coolant ? VFX_PALETTE.CYAN
      : type === DECAL_TYPES.terminated ? VFX_PALETTE.CRIMSON
      : type === DECAL_TYPES.skid ? VFX_PALETTE.AMBER
      : VFX_PALETTE.EMERALD;

    slot.mat.uniforms.uType.value = type;
    slot.mat.uniforms.uAge.value = 0;
    slot.mat.uniforms.uOpacity.value = Number(opts.opacity ?? 0.92);
    slot.mat.uniforms.uIgnited.value = slot.ignited ? 1.0 : 0.0;
    slot.mat.uniforms.uColor.value.set(opts.color ?? defCol);

    slot.mesh.position.set(_vA.x, 0.016 + (this._decalCursor * 0.0002), _vA.z);
    slot.mesh.rotation.set(0, Number(opts.yaw ?? (Math.random() * Math.PI * 2)), 0);
    const sx = opts.width ? opts.width : radius * 2;
    const sz = opts.length ? opts.length : radius * 2;
    slot.mesh.scale.set(sx, 1, sz);
    slot.mesh.visible = true;

    const self = this;
    return {
      id,
      ignite(igniteDuration = 3.2) {
        self._igniteDecalSlot(slot, igniteDuration);
      },
      remove() {
        slot.active = false;
        slot.mesh.visible = false;
      },
    };
  }

  _igniteDecalSlot(slot, duration = 3.2) {
    if (!slot.active || slot.ignited) return;
    slot.ignited = true;
    slot.igniteTimer = 0;
    slot.duration = Math.min(slot.duration, slot.age + duration);
    slot.mat.uniforms.uIgnited.value = 1.0;

    const center = { x: slot.x, y: 0.2, z: slot.z };
    this.spawnShockwave({ pos: center, endRadius: slot.radius * 1.45, duration: 0.42, color: VFX_PALETTE.CYAN, coreColor: VFX_PALETTE.EMERALD_HOT });
    this.spawnFlashLight(center, VFX_PALETTE.CYAN, 11, 0.4);
    for (let i = 0; i < 24; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * slot.radius * 0.85;
      this.particles.spawnGlow({
        x: slot.x + Math.cos(a) * r,
        y: 0.15,
        z: slot.z + Math.sin(a) * r,
        vx: (Math.random() - 0.5) * 4.0,
        vy: 3.5 + Math.random() * 5.5,
        vz: (Math.random() - 0.5) * 4.0,
        color: VFX_PALETTE.CYAN,
        colorEnd: VFX_PALETTE.EMERALD,
        size: 0.26,
        sizeEnd: 0.04,
        life: 0.45 + Math.random() * 0.35,
        style: PARTICLE_STYLE.SPARK,
        stretch: 0.85,
        intensity: 1.8,
        gravity: -7.5,
      });
    }
  }

  igniteCoolantNear(x, z, radius = 6.0) {
    let count = 0;
    let prev = null;
    for (let i = 0; i < this.decals.length; i++) {
      const d = this.decals[i];
      if (!d.active || d.type !== DECAL_TYPES.coolant || d.ignited) continue;
      const dist = Math.hypot(d.x - x, d.z - z);
      if (dist <= radius + d.radius) {
        this._igniteDecalSlot(d, 3.5);
        if (prev) {
          this.spawnLightningBolt({ x: prev.x, y: 0.45, z: prev.z }, { x: d.x, y: 0.45, z: d.z }, { color: VFX_PALETTE.CYAN, width: 0.28, duration: 0.35 });
        }
        prev = d;
        count++;
      }
    }
    return count;
  }

  // --------------------------------------------------------------------------
  // HIGH-LEVEL AAA VFX PRESETS (SOULSLIKE COMBAT READABILITY & SPECTACLE)
  // --------------------------------------------------------------------------

  /** Unmistakable delayed-swing "SNAP!" star glint right before active frames! */
  spawnReleaseGlint(pos, color = VFX_PALETTE.GOLD) {
    readVec3(pos, _vA, 1.45);
    this.spawnImpactFlare(_vA, {
      color: VFX_PALETTE.WHITE_GOLD,
      rimColor: color,
      startScale: 0.8,
      endScale: 3.8,
      duration: 0.2,
    });
    this.spawnFlashLight(_vA, color, 9, 0.16);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      this.particles.spawnGlow({
        x: _vA.x, y: _vA.y, z: _vA.z,
        vx: Math.cos(a) * 5.2,
        vy: (Math.random() - 0.5) * 3.0,
        vz: Math.sin(a) * 5.2,
        color: VFX_PALETTE.WHITE_GOLD,
        colorEnd: color,
        size: 0.18,
        sizeEnd: 0.02,
        life: 0.22,
        style: PARTICLE_STYLE.STAR,
        gravity: 0,
        intensity: 1.8,
      });
    }
  }

  /** Pressurized radiator steam vent (Thermal Throttle / post-ultimate recovery punish window). */
  spawnSteamVent(pos, scale = 1.0) {
    readVec3(pos, _vA, 1.1);
    const count = Math.round(12 * scale);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 1.2 + Math.random() * 2.8 * scale;
      this.particles.spawnSmoke({
        x: _vA.x + (Math.random() - 0.5) * 0.8,
        y: _vA.y + (Math.random() - 0.3) * 0.5,
        z: _vA.z + (Math.random() - 0.5) * 0.8,
        vx: Math.cos(a) * spd,
        vy: 1.6 + Math.random() * 2.2,
        vz: Math.sin(a) * spd,
        color: 0xaad8c8,
        size: 0.45 * scale,
        sizeEnd: 1.85 * scale,
        life: 0.85 + Math.random() * 0.4,
        opacity: 0.42,
      });
    }
  }

  /** Crisp optical blink / afterimage flash (Bandwidth Blink, 4x Phantom-Frame Gen, Dodge i-frames). */
  spawnBlinkFlash(pos, color = VFX_PALETTE.EMERALD) {
    readVec3(pos, _vA, 1.2);
    this.spawnImpactFlare(_vA, { color: VFX_PALETTE.WHITE_GOLD, rimColor: color, startScale: 1.2, endScale: 3.2, duration: 0.2 });
    this.spawnShockwave({ pos: { x: _vA.x, y: 0.12, z: _vA.z }, endRadius: 2.6, duration: 0.28, color });
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * Math.PI * 2;
      this.particles.spawnGlow({
        x: _vA.x + Math.cos(a) * 0.45,
        y: 0.3 + Math.random() * 1.8,
        z: _vA.z + Math.sin(a) * 0.45,
        vx: Math.cos(a) * 3.5,
        vy: 1.0 + Math.random() * 2.5,
        vz: Math.sin(a) * 3.5,
        color: VFX_PALETTE.CYAN,
        colorEnd: color,
        size: 0.2,
        sizeEnd: 0.03,
        life: 0.35 + Math.random() * 0.2,
        style: PARTICLE_STYLE.HEX,
        gravity: 0,
        intensity: 1.6,
      });
    }
  }

  spawnHitImpact(pos, opts = {}) {
    readVec3(pos, _vA, 1.15);
    const heavy = Boolean(opts.heavy || opts.isRollCatch || opts.crit);
    const color = opts.color ?? (opts.isRollCatch ? VFX_PALETTE.GOLD : heavy ? VFX_PALETTE.EMERALD : VFX_PALETTE.EMERALD_HOT);
    const count = heavy ? 34 : 18;

    this.spawnImpactFlare(_vA, {
      color: VFX_PALETTE.WHITE_GOLD,
      rimColor: color,
      startScale: heavy ? 1.8 : 1.0,
      endScale: heavy ? 4.4 : 2.3,
      duration: heavy ? 0.28 : 0.18,
    });
    this.spawnFlashLight(_vA, color, heavy ? 12 : 6, heavy ? 0.3 : 0.18);

    if (heavy) {
      this.spawnShockwave({
        pos: { x: _vA.x, y: 0.08, z: _vA.z },
        endRadius: opts.isRollCatch ? 5.2 : 3.8,
        duration: 0.36,
        color,
      });
      this.pulseScreen(color, 0.18, 0.45);
      this._triggerRendererRipple(_vA, opts.isRollCatch ? 0.85 : 0.55, 1.9);
      this.atmosphere?.triggerFloorPulse(_vA.x, _vA.z, color, opts.isRollCatch ? 1.2 : 0.75);
    }

    const dirX = opts.dir?.x ?? 0;
    const dirZ = opts.dir?.z ?? 0;

    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (heavy ? 6.5 : 4.2) + Math.random() * (heavy ? 11.0 : 6.5);
      this.particles.spawnGlow({
        x: _vA.x + (Math.random() - 0.5) * 0.3,
        y: _vA.y + (Math.random() - 0.5) * 0.3,
        z: _vA.z + (Math.random() - 0.5) * 0.3,
        vx: Math.cos(a) * spd + dirX * 5.0,
        vy: 1.5 + Math.random() * (heavy ? 7.5 : 4.5),
        vz: Math.sin(a) * spd + dirZ * 5.0,
        color: VFX_PALETTE.WHITE_GOLD,
        colorEnd: color,
        size: heavy ? 0.24 : 0.17,
        sizeEnd: 0.02,
        life: 0.32 + Math.random() * 0.38,
        style: PARTICLE_STYLE.SPARK,
        stretch: 0.95,
        intensity: heavy ? 1.9 : 1.5,
        gravity: -15.0,
        bounce: 0.55,
      });
    }
  }

  spawnBlockParry(pos, isParry = false) {
    readVec3(pos, _vA, 1.15);
    const col = isParry ? VFX_PALETTE.GOLD : VFX_PALETTE.CYAN;
    this.spawnImpactFlare(_vA, {
      color: VFX_PALETTE.WHITE_GOLD,
      rimColor: col,
      startScale: isParry ? 2.2 : 1.1,
      endScale: isParry ? 5.5 : 2.5,
      duration: isParry ? 0.32 : 0.18,
    });
    this.spawnFlashLight(_vA, col, isParry ? 14 : 7, isParry ? 0.35 : 0.2);

    if (isParry) {
      this.spawnShockwave({ pos: _vA, dome: true, startRadius: 0.5, endRadius: 4.2, duration: 0.38, color: VFX_PALETTE.GOLD });
      this.pulseScreen(VFX_PALETTE.GOLD, 0.26, 0.65);
      this._triggerRendererRipple(_vA, 0.95, 1.8);
    }

    const n = isParry ? 32 : 14;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 5.0 + Math.random() * (isParry ? 12.0 : 6.0);
      this.particles.spawnGlow({
        x: _vA.x, y: _vA.y, z: _vA.z,
        vx: Math.cos(a) * spd,
        vy: 1.0 + Math.random() * 6.5,
        vz: Math.sin(a) * spd,
        color: VFX_PALETTE.WHITE_GOLD,
        colorEnd: col,
        size: isParry ? 0.24 : 0.16,
        sizeEnd: 0.02,
        life: 0.35 + Math.random() * 0.25,
        style: i % 4 === 0 ? PARTICLE_STYLE.STAR : PARTICLE_STYLE.SPARK,
        stretch: i % 4 === 0 ? 0.0 : 0.9,
        intensity: 1.8,
        gravity: -12.0,
        bounce: 0.6,
      });
    }
  }

  spawnCasterSparks(pos, vel = null, intensity = 1.0) {
    readVec3(pos, _vA, 0.08);
    const count = Math.max(2, Math.round(5 * intensity));
    const vxBase = -(vel?.x ?? 0) * 0.65;
    const vzBase = -(vel?.z ?? 0) * 0.65;
    for (let i = 0; i < count; i++) {
      const spread = 2.8 * intensity;
      this.particles.spawnGlow({
        x: _vA.x + (Math.random() - 0.5) * 0.55,
        y: 0.06,
        z: _vA.z + (Math.random() - 0.5) * 0.55,
        vx: vxBase + (Math.random() - 0.5) * spread,
        vy: 0.8 + Math.random() * 2.6 * intensity,
        vz: vzBase + (Math.random() - 0.5) * spread,
        color: VFX_PALETTE.WHITE_GOLD,
        colorEnd: Math.random() > 0.35 ? VFX_PALETTE.AMBER : VFX_PALETTE.EMERALD,
        size: 0.14,
        sizeEnd: 0.02,
        life: 0.22 + Math.random() * 0.28,
        style: PARTICLE_STYLE.SPARK,
        stretch: 1.0,
        intensity: 1.6,
        gravity: -14.0,
        bounce: 0.65,
      });
    }
  }

  spawnGrabLock(pos, isSlam = false) {
    readVec3(pos, _vA, isSlam ? 0.15 : 1.1);
    this.spawnImpactFlare(_vA, {
      color: VFX_PALETTE.GOLD,
      rimColor: VFX_PALETTE.CRIMSON,
      startScale: isSlam ? 2.4 : 1.6,
      endScale: isSlam ? 4.4 : 3.0,
      duration: 0.5,
    });
    this.spawnFlashLight(_vA, VFX_PALETTE.CRIMSON, isSlam ? 11 : 7, 0.6);
    this.spawnShockwave({
      pos: { x: _vA.x, y: 0.06, z: _vA.z },
      endRadius: isSlam ? 7.5 : 3.2,
      duration: isSlam ? 0.5 : 0.3,
      color: VFX_PALETTE.CRIMSON,
      coreColor: VFX_PALETTE.GOLD,
    });
    if (isSlam) {
      this.spawnDecal({ pos: _vA, type: 'terminated', radius: 2.8, duration: 24, color: VFX_PALETTE.CRIMSON });
      this.spawnDecal({ pos: _vA, type: 'scorch', radius: 3.4, duration: 30, color: VFX_PALETTE.CRIMSON });
      this.pulseScreen(VFX_PALETTE.CRIMSON, 0.1, 0.8);
      this._triggerRendererRipple(_vA, 1.05, 1.6);
      this.spawnDebrisBurst(_vA, { count: 22, color: 0x1a2226, accent: VFX_PALETTE.CRIMSON, speed: 9.0 });
    }
  }

  spawnPhase2Ascension(pos) {
    readVec3(pos, _vA, 0.9);
    this.setPhase(BOSS_PHASE.PHASE_2);
    this.pulseScreen(VFX_PALETTE.EMERALD, 0.55, 1.0);
    this._triggerRendererRipple(_vA, 1.35, 1.25);
    this.atmosphere?.triggerFloorPulse(_vA.x, _vA.z, VFX_PALETTE.GOLD, 1.6);
    this.spawnFlashLight(_vA, VFX_PALETTE.EMERALD, 24, 0.95);

    this.spawnShockwave({ pos: _vA, dome: true, startRadius: 0.8, endRadius: 16.5, duration: 0.95, color: VFX_PALETTE.EMERALD, coreColor: VFX_PALETTE.GOLD });
    this.spawnShockwave({ pos: { x: _vA.x, y: 0.08, z: _vA.z }, endRadius: 16.0, duration: 0.78, color: VFX_PALETTE.EMERALD, coreColor: VFX_PALETTE.WHITE_GOLD, thickness: 0.22 });
    this.spawnShockwave({ pos: { x: _vA.x, y: 0.12, z: _vA.z }, endRadius: 11.5, duration: 0.55, color: VFX_PALETTE.GOLD, coreColor: VFX_PALETTE.WHITE_GOLD, thickness: 0.16 });

    // No beam here: the scene has its own column of light, and a second one hides him completely while he changes.

    // 4 crackling ascension lightning bolts radiating outward from the shattered chair
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + 0.4;
      this.spawnLightningBolt(
        { x: _vA.x, y: 1.5, z: _vA.z },
        { x: _vA.x + Math.cos(a) * 9.5, y: 0.2, z: _vA.z + Math.sin(a) * 9.5 },
        { color: VFX_PALETTE.EMERALD, coreColor: VFX_PALETTE.GOLD, width: 0.36, jitter: 1.1, duration: 0.45 }
      );
    }

    this.spawnDebrisBurst(_vA, { count: 48, color: 0x9aa8ad, accent: VFX_PALETTE.EMERALD, speed: 12.5, scale: 0.3 });
    this.spawnDecal({ pos: _vA, type: 'scorch', radius: 5.5, duration: 60, persistent: true, color: VFX_PALETTE.EMERALD });

    for (let i = 0; i < 90; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * 2.2;
      const spd = 2.0 + Math.random() * 11.0;
      this.particles.spawnGlow({
        x: _vA.x + Math.cos(a) * r,
        y: 0.2 + Math.random() * 1.4,
        z: _vA.z + Math.sin(a) * r,
        vx: Math.cos(a) * spd,
        vy: 5.5 + Math.random() * 12.0,
        vz: Math.sin(a) * spd,
        color: i % 3 === 0 ? VFX_PALETTE.GOLD : VFX_PALETTE.EMERALD_HOT,
        colorEnd: VFX_PALETTE.EMERALD,
        size: 0.28 + Math.random() * 0.22,
        sizeEnd: 0.04,
        life: 0.8 + Math.random() * 0.9,
        style: i % 3 === 0 ? PARTICLE_STYLE.HEX : PARTICLE_STYLE.SPARK,
        stretch: i % 3 === 0 ? 0.0 : 0.8,
        intensity: 1.8,
        gravity: -4.0,
        turbulence: 4.5,
      });
    }
  }

  /** Clear diegetic employee tells: exhausted, healing, heal_interrupted, dodge, learning, defeated. */
  spawnEmployeeTell(type, pos) {
    readVec3(pos, _vA, 1.1);
    if (type === 'exhausted') {
      this.particles.spawnSmoke({
        x: _vA.x + (Math.random() - 0.5) * 0.5,
        y: _vA.y + 0.55,
        z: _vA.z + (Math.random() - 0.5) * 0.5,
        vx: (Math.random() - 0.5) * 0.8,
        vy: 1.4,
        vz: (Math.random() - 0.5) * 0.8,
        color: 0xcc3344,
        size: 0.35,
        sizeEnd: 0.95,
        life: 0.65,
        opacity: 0.45,
      });
      for (let i = 0; i < 4; i++) {
        this.particles.spawnGlow({
          x: _vA.x + (Math.random() - 0.5) * 0.6,
          y: _vA.y + 0.4,
          z: _vA.z + (Math.random() - 0.5) * 0.6,
          vx: (Math.random() - 0.5) * 1.4,
          vy: 1.2 + Math.random() * 1.2,
          vz: (Math.random() - 0.5) * 1.4,
          color: VFX_PALETTE.CRIMSON,
          colorEnd: VFX_PALETTE.AMBER,
          size: 0.16,
          sizeEnd: 0.04,
          life: 0.45,
          style: PARTICLE_STYLE.ORB,
          gravity: -1.0,
          intensity: 1.5,
        });
      }
    } else if (type === 'healing') {
      for (let i = 0; i < 8; i++) {
        const a = this.time * 6.0 + (i / 8) * Math.PI * 2;
        this.particles.spawnGlow({
          x: _vA.x + Math.cos(a) * 0.65,
          y: 0.3 + Math.random() * 0.7,
          z: _vA.z + Math.sin(a) * 0.65,
          vx: -Math.sin(a) * 1.2,
          vy: 2.4 + Math.random() * 1.5,
          vz: Math.cos(a) * 1.2,
          color: VFX_PALETTE.GOLD,
          colorEnd: VFX_PALETTE.ESPRESSO,
          size: 0.22,
          sizeEnd: 0.05,
          life: 0.6,
          style: PARTICLE_STYLE.STAR,
          gravity: 0.4,
          intensity: 1.6,
        });
      }
    } else if (type === 'heal_interrupted') {
      this.spawnImpactFlare(_vA, { color: VFX_PALETTE.WHITE_GOLD, rimColor: VFX_PALETTE.AMBER, startScale: 1.6, endScale: 4.2 });
      this.spawnDebrisBurst(_vA, { count: 16, color: 0xeeeeee, accent: VFX_PALETTE.ESPRESSO, speed: 7.5, scale: 0.14 });
      this.pulseScreen(VFX_PALETTE.GOLD, 0.2, 0.45);
    } else if (type === 'dodge') {
      // Crisp silver-cyan dodge whoosh ring so player immediately reads i-frame rolls
      this.spawnShockwave({ pos: { x: _vA.x, y: 0.15, z: _vA.z }, endRadius: 1.6, duration: 0.24, color: VFX_PALETTE.CYAN, thickness: 0.12 });
      for (let i = 0; i < 6; i++) {
        this.particles.spawnGlow({
          x: _vA.x + (Math.random() - 0.5) * 0.5,
          y: 0.4 + Math.random() * 1.0,
          z: _vA.z + (Math.random() - 0.5) * 0.5,
          vx: (Math.random() - 0.5) * 2.5,
          vy: 0.5 + Math.random() * 1.2,
          vz: (Math.random() - 0.5) * 2.5,
          color: VFX_PALETTE.CYAN,
          colorEnd: VFX_PALETTE.WHITE_GOLD,
          size: 0.16,
          sizeEnd: 0.02,
          life: 0.24,
          style: PARTICLE_STYLE.SPARK,
          stretch: 0.7,
          gravity: 0,
          intensity: 1.5,
        });
      }
    } else if (type === 'learning') {
      this.spawnShockwave({ pos: { x: _vA.x, y: 1.85, z: _vA.z }, endRadius: 1.8, duration: 0.45, color: VFX_PALETTE.CYAN });
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        this.particles.spawnGlow({
          x: _vA.x + Math.cos(a) * 0.7,
          y: 1.85,
          z: _vA.z + Math.sin(a) * 0.7,
          vx: Math.cos(a) * 1.5,
          vy: 1.8,
          vz: Math.sin(a) * 1.5,
          color: VFX_PALETTE.CYAN,
          colorEnd: VFX_PALETTE.EMERALD,
          size: 0.18,
          sizeEnd: 0.03,
          life: 0.55,
          style: PARTICLE_STYLE.HEX,
          gravity: 0,
          intensity: 1.6,
        });
      }
    } else if (type === 'defeated') {
      this.spawnShockwave({ pos: { x: _vA.x, y: 0.1, z: _vA.z }, endRadius: 6.5, duration: 0.65, color: VFX_PALETTE.EMERALD, coreColor: VFX_PALETTE.WHITE_GOLD });
      this.spawnFlashLight(_vA, VFX_PALETTE.EMERALD, 14, 0.5);
      this.pulseScreen(VFX_PALETTE.EMERALD, 0.25, 0.6);
      this._triggerRendererRipple(_vA, 0.9, 1.5);
      for (let i = 0; i < 55; i++) {
        const a = Math.random() * Math.PI * 2;
        this.particles.spawnGlow({
          x: _vA.x + (Math.random() - 0.5) * 0.9,
          y: 0.2 + Math.random() * 1.6,
          z: _vA.z + (Math.random() - 0.5) * 0.9,
          vx: Math.cos(a) * (1.5 + Math.random() * 4.5),
          vy: 2.2 + Math.random() * 6.0,
          vz: Math.sin(a) * (1.5 + Math.random() * 4.5),
          color: VFX_PALETTE.EMERALD_HOT,
          colorEnd: VFX_PALETTE.CYAN,
          size: 0.22,
          sizeEnd: 0.03,
          life: 0.75 + Math.random() * 0.75,
          style: i % 2 === 0 ? PARTICLE_STYLE.HEX : PARTICLE_STYLE.STAR,
          gravity: 0.5,
          turbulence: 3.5,
          intensity: 1.6,
        });
      }
    }
  }

  spawnDebrisBurst(pos, opts = {}) {
    readVec3(pos, _vA, 0.8);
    const count = opts.count ?? 18;
    const speed = opts.speed ?? 8.0;
    const color = opts.color ?? 0x5c6e75;
    const accent = opts.accent ?? VFX_PALETTE.EMERALD;
    const scale = opts.scale ?? 0.2;

    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.85) * speed;
      const isAccent = i % 3 === 0;
      this.particles.spawnShard({
        x: _vA.x + (Math.random() - 0.5) * 0.6,
        y: Math.max(0.25, _vA.y + (Math.random() - 0.3) * 0.6),
        z: _vA.z + (Math.random() - 0.5) * 0.6,
        vx: Math.cos(a) * spd,
        vy: 2.5 + Math.random() * speed * 0.75,
        vz: Math.sin(a) * spd,
        color: isAccent ? accent : color,
        emissive: isAccent ? 0.65 : 0.08,
        scale: scale * (0.65 + Math.random() * 0.75),
        life: 1.0 + Math.random() * 1.1,
      });
    }
    for (let i = 0; i < Math.min(8, Math.ceil(count * 0.35)); i++) {
      // Dust, not a curtain: a ring that rolls outward along the floor. Eight dark puffs on one spot stood as a black patch over whoever was hit
      const a = Math.random() * Math.PI * 2, out = 1.9 + Math.random() * 1.3;
      this.particles.spawnSmoke({
        x: _vA.x + Math.cos(a) * 0.9,
        y: Math.max(0.25, Math.min(0.5, _vA.y)),
        z: _vA.z + Math.sin(a) * 0.9,
        vx: Math.cos(a) * out,
        vy: 0.3 + Math.random() * 0.5,
        vz: Math.sin(a) * out,
        color: 0x3a474c,
        size: 0.5,
        sizeEnd: 1.5,
        life: 0.8 + Math.random() * 0.4,
        opacity: 0.16,
      });
    }
  }

  spawnExplosion(pos, opts = {}) {
    readVec3(pos, _vA, 0.5);
    // One blow, one burst: a second one at the same spot in the same moment only burns the picture out
    const last = this._lastBlast;
    if (last && this.time >= last.t && this.time - last.t < 0.3 && Math.hypot(_vA.x - last.x, _vA.z - last.z) < 4) return;
    this._lastBlast = { t: this.time, x: _vA.x, z: _vA.z };
    const radius = opts.radius ?? 5.5;
    const color = opts.color ?? VFX_PALETTE.EMERALD;
    const core = opts.coreColor ?? VFX_PALETTE.GOLD;

    this.spawnShockwave({ pos: { x: _vA.x, y: 0.08, z: _vA.z }, endRadius: radius * 1.25, duration: 0.5, color, coreColor: core });
    this.atmosphere?.triggerFloorPulse(_vA.x, _vA.z, color, Math.min(1.5, radius * 0.2));
    if (radius >= 5.0) {
      this.spawnShockwave({ pos: _vA, dome: true, startRadius: 0.6, endRadius: radius * 0.9, duration: 0.45, color, coreColor: core });
      this._triggerRendererRipple(_vA, Math.min(1.2, radius * 0.12), 1.6);
    }
    this.spawnImpactFlare(_vA, { color: VFX_PALETTE.WHITE_GOLD, rimColor: color, startScale: 1.6, endScale: Math.min(5, radius * 0.8), duration: 0.34 });
    this.spawnFlashLight(_vA, color, 14, 0.42);
    this.spawnDecal({ pos: _vA, type: 'scorch', radius: radius * 0.62, color });
    this.spawnDebrisBurst(_vA, { count: Math.min(32, Math.round(radius * 4)), accent: color, speed: radius * 1.6 });

    for (let i = 0; i < 36; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 3.0 + Math.random() * radius * 2.2;
      this.particles.spawnGlow({
        x: _vA.x, y: _vA.y + 0.3, z: _vA.z,
        vx: Math.cos(a) * spd,
        vy: 2.5 + Math.random() * (radius * 1.4),
        vz: Math.sin(a) * spd,
        color: core,
        colorEnd: color,
        size: 0.28,
        sizeEnd: 0.03,
        life: 0.45 + Math.random() * 0.45,
        style: i % 4 === 0 ? PARTICLE_STYLE.HEX : PARTICLE_STYLE.SPARK,
        stretch: i % 4 === 0 ? 0.0 : 0.85,
        intensity: 1.8,
        gravity: -12.0,
        bounce: 0.5,
      });
    }
  }

  _triggerRendererRipple(worldPos, strength = 0.75, speed = 1.7) {
    if (this._rendererRef && typeof this._rendererRef.triggerWorldShockwave === 'function') {
      try {
        this._rendererRef.triggerWorldShockwave(worldPos, this._lastCamera, strength, speed);
      } catch { /* ignore */ }
    }
  }

  pulseScreen(color = VFX_PALETTE.EMERALD, alpha = 0.2, chromatic = 0.4) {
    this.screenFeedback.flashColor.set(color);
    this.screenFeedback.flashAlpha = Math.min(0.65, Math.max(this.screenFeedback.flashAlpha, alpha));
    this.screenFeedback.chromaticPulse = Math.min(1.0, Math.max(this.screenFeedback.chromaticPulse, chromatic));
  }

  getScreenFeedback() {
    return this.screenFeedback;
  }

  setPhase(phase) {
    this.phase = phase === BOSS_PHASE.PHASE_2 ? BOSS_PHASE.PHASE_2 : BOSS_PHASE.PHASE_1;
  }

  // --------------------------------------------------------------------------
  // UNIVERSAL FAULT-TOLERANT PLUGIN VISUAL HOST (ALL 24 P1/P2 ATTACKS!)
  // --------------------------------------------------------------------------

  registerPluginVisuals(id, plugin, extraCtx = {}) {
    if (!id || !plugin) return null;
    if (typeof plugin.createVisuals !== 'function' && typeof plugin.updateVisuals !== 'function') return null;
    if (this.pluginVisuals.has(id)) return this.pluginVisuals.get(id);

    const rootGroup = new THREE.Group();
    rootGroup.name = `plugin-vfx-${id}`;
    // Sleep until the attack is actually invoked (saves ~36 idle draw calls at 1920x1080!)
    rootGroup.visible = false;
    this.pluginRoot.add(rootGroup);

    const ctx = {
      THREE,
      scene: this.scene,
      parent: rootGroup,
      rootGroup,
      vfx: this,
      shaders: SHADER_CATALOG,
      palette: VFX_PALETTE,
      bossModel: extraCtx.bossModel ?? null,
      arenaManager: extraCtx.arenaManager ?? null,
      renderer: this._rendererRef,
      visualHandle: null,
      handle: null,
      markEntityHandled: (entityId) => this.customHandledEntityIds.add(entityId),
      unmarkEntityHandled: (entityId) => this.customHandledEntityIds.delete(entityId),
      ...extraCtx,
    };

    const rec = { id, plugin, ctx, rig: null, updateMode: 'state_dt', initialized: false, everActivated: false, lastActiveTime: -999, errorCount: 0 };
    try {
      if (typeof plugin.createVisuals === 'function') {
        const rig = plugin.createVisuals(THREE, ctx, plugin);
        if (rig && typeof rig === 'object') {
          rec.rig = rig;
          ctx.visualHandle = rig;
          ctx.handle = rig;
          if (typeof rig.update === 'function') {
            rec.updateMode = detectRigUpdateMode(rig.update);
          }
          // Auto-mount returned Object3D / rig.root / rig.group into pluginRoot if unattached
          const obj = rig.isObject3D ? rig : (rig.root || rig.group || rig.mesh || null);
          if (obj && obj.isObject3D && !obj.parent) {
            rootGroup.add(obj);
          }
        }
      }
      rec.initialized = true;
      try { rec.soft = new SoftRig(rootGroup, rec.rig); } catch (e) { rec.soft = null; console.warn(`[VFX] soft-rig failed for "${id}":`, e); }
      this.pluginVisuals.set(id, rec);
      return rec;
    } catch (err) {
      console.warn(`[VFX] Plugin createVisuals failed for "${id}":`, err);
      this.pluginRoot.remove(rootGroup);
      return null;
    }
  }

  /** Batch-mount all attacks from a P1 or P2 AttackRegistry (or plain Array/Map of definitions). */
  registerAttackRegistry(registry, extraCtx = {}) {
    if (!registry) return 0;
    const list = typeof registry.list === 'function'
      ? registry.list()
      : Array.isArray(registry)
      ? registry
      : (registry instanceof Map ? Array.from(registry.values()) : []);
    let mounted = 0;
    for (const atk of list) {
      if (atk && atk.id && (typeof atk.createVisuals === 'function' || typeof atk.updateVisuals === 'function')) {
        if (this.registerPluginVisuals(atk.id, atk, extraCtx)) mounted++;
      }
    }
    return mounted;
  }

  /** Update shared references (like P1/P2 bossModel) on all mounted attack visual contexts. */
  setPluginContextRefs(refs = {}) {
    for (const rec of this.pluginVisuals.values()) {
      Object.assign(rec.ctx, refs);
    }
  }

  unregisterPluginVisuals(id) {
    const rec = this.pluginVisuals.get(id);
    if (!rec) return;
    try {
      if (rec.rig && typeof rec.rig.dispose === 'function') {
        rec.rig.dispose();
      } else if (typeof rec.plugin.disposeVisuals === 'function') {
        rec.plugin.disposeVisuals(rec.rig || rec.ctx);
      }
    } catch (err) {
      console.warn(`[VFX] Plugin disposeVisuals failed for "${id}":`, err);
    }
    this.pluginRoot.remove(rec.ctx.rootGroup);
    this.pluginVisuals.delete(id);
  }

  // --------------------------------------------------------------------------
  // EVENT BUS AUTO-BRIDGE (CONNECTS SIM EVENTS -> AAA VFX AUTOMATICALLY)
  // --------------------------------------------------------------------------

  bindEventBus(bus) {
    if (!bus || typeof bus.on !== 'function') return;
    this.unbindEventBus();

    const sub = (ev, fn) => this._unsubs.push(bus.on(ev, fn));

    sub(EVENTS.TELEGRAPH_SPAWN, (p) => this.spawnTelegraph(p));
    sub(EVENTS.TELEGRAPH_REMOVE, (p) => p?.id && this.removeTelegraph(p.id));

    // At the scene's own shatter moment, not at the blow before it (that would sit in front of the close-up).
    sub('boss:phase2:shatter', (p) => {
      this.spawnPhase2Ascension(p?.boss ?? { x: 0, y: 0.9, z: 0 });
    });

    sub(EVENTS.BOSS_ATTACK_FEINT, (p) => {
      const pos = p?.boss ?? { x: 0, y: 1.0, z: 0 };
      this.spawnShockwave({ pos: { x: pos.x, y: 0.12, z: pos.z }, endRadius: 3.0, duration: 0.28, color: VFX_PALETTE.CYAN });
      this.spawnCasterSparks(pos, null, 2.0);
    });

    sub(EVENTS.BOSS_GRAB_CONNECT, (p) => this.spawnGrabLock(p?.employee ?? p?.boss, false));
    sub(EVENTS.BOSS_GRAB_SLAM, (p) => this.spawnGrabLock(p?.employee ?? p?.boss, true));

    sub(EVENTS.BOSS_HIT, (p) => {
      this.spawnHitImpact(p?.pos ?? { x: 0, y: 1.2, z: 0 }, { heavy: (p?.damage ?? 0) >= 80, color: VFX_PALETTE.CYAN });
    });

    sub(EVENTS.BOSS_STAGGERED, (p) => {
      const pos = p?.boss ?? { x: 0, y: 1.2, z: 0 };
      this.spawnShockwave({ pos, dome: true, startRadius: 0.6, endRadius: 5.5, duration: 0.5, color: VFX_PALETTE.AMBER });
      this.spawnSteamVent(pos, 1.4);
      this.pulseScreen(VFX_PALETTE.AMBER, 0.25, 0.55);
    });

    sub(EVENTS.WAVE_CLEARED, (p) => {
      if (p && p.totalWaves > 0) {
        this.atmosphere?.setOfficeEmptying((p.waveIndex + 1) / p.totalWaves);
      }
    });

    sub(EVENTS.EMP_DODGE, (p) => {
      if (p?.pos) {
        this.spawnEmployeeTell('dodge', p.pos);
        this.motionVfx?.spawnDodgeGhost(p.pos.x, p.pos.y || 0, p.pos.z, p.yaw || 0, VFX_PALETTE.CYAN);
      }
    });

    sub(EVENTS.EMP_HIT, (p) => {
      this.spawnHitImpact(p?.pos ?? { x: 0, y: 1.1, z: 0 }, {
        heavy: Boolean(p?.isRollCatch || p?.isCounter || (p?.damage ?? 0) >= 120),
        isRollCatch: Boolean(p?.isRollCatch),
        dir: p?.dir,
      });
    });

    sub(EVENTS.EMP_BLOCK, (p) => {
      this.spawnBlockParry(p?.pos ?? { x: 0, y: 1.1, z: 0 }, false);
      if (p?.guardBroken) {
        const gPos = p?.pos ?? { x: 0, y: 1.0, z: 0 };
        this.spawnShockwave({ pos: gPos, dome: true, endRadius: 4.8, duration: 0.44, color: VFX_PALETTE.CRIMSON, coreColor: VFX_PALETTE.GOLD });
        this.spawnDebrisBurst(gPos, { count: 16, color: VFX_PALETTE.CYAN, accent: VFX_PALETTE.GOLD, speed: 8.5, scale: 0.16 });
        this.pulseScreen(VFX_PALETTE.GOLD, 0.28, 0.7);
      }
    });

    sub(EVENTS.EMP_PARRY, (p) => this.spawnBlockParry(p?.pos ?? { x: 0, y: 1.1, z: 0 }, true));
    sub(EVENTS.EMP_EXHAUSTED, (p) => this.spawnEmployeeTell('exhausted', p?.pos ?? { x: 0, y: 1.1, z: 0 }));
    sub(EVENTS.EMP_HEAL_START, (p) => this.spawnEmployeeTell('healing', p?.pos ?? { x: 0, y: 1.0, z: 0 }));
    sub(EVENTS.EMP_HEAL_INTERRUPTED, (p) => this.spawnEmployeeTell('heal_interrupted', p?.pos ?? { x: 0, y: 1.1, z: 0 }));
    sub(EVENTS.EMP_DEAD, (p) => this.spawnEmployeeTell('defeated', p?.pos ?? { x: 0, y: 1.0, z: 0 }));
    sub(EVENTS.WORKLINK_LEARNING_UPDATE, (p) => {
      this.tacticalRings?.triggerAdaptPulse();
      if (p?.pos) this.spawnEmployeeTell('learning', p.pos);
    });

    sub(EVENTS.PROJECTILE_HIT, (p) => {
      this.spawnExplosion(p?.pos ?? { x: 0, y: 0.8, z: 0 }, { radius: 3.2, color: VFX_PALETTE.EMERALD });
    });

    sub(EVENTS.HAZARD_DETONATE, (p) => {
      const pos = p?.pos ?? { x: 0, y: 0.3, z: 0 };
      const r = Number(p?.radius ?? 4.5);
      const isCoolant = String(p?.kind || '').toLowerCase().includes('coolant');
      if (isCoolant) {
        this.igniteCoolantNear(pos.x, pos.z, r + 2.0);
      }
      this.spawnExplosion(pos, {
        radius: r,
        color: isCoolant ? VFX_PALETTE.CYAN : VFX_PALETTE.AMBER,
        coreColor: VFX_PALETTE.WHITE_GOLD,
      });
    });

    sub(EVENTS.PROP_DAMAGED, (p) => {
      this.spawnDebrisBurst(p?.pos ?? { x: 0, y: 0.8, z: 0 }, { count: 8, speed: 5.5, scale: 0.16 });
    });

    sub(EVENTS.PROP_DESTROYED, (p) => {
      const pos = p?.pos ?? { x: 0, y: 0.9, z: 0 };
      this.spawnDebrisBurst(pos, { count: 24, speed: 9.5, scale: 0.24 });
      this.spawnDecal({ pos, type: 'glass', radius: 2.2 });
    });

    sub(EVENTS.ARENA_INTERACTIVE, (p) => {
      const pos = p?.pos ?? { x: 15.5, y: 1.0, z: 0 };
      this.spawnExplosion(pos, { radius: 7.0, color: VFX_PALETTE.AMBER, coreColor: VFX_PALETTE.GOLD });
      this.pulseScreen(VFX_PALETTE.AMBER, 0.35, 0.7);
    });

    sub(EVENTS.VFX_BURST, (p) => this.handleVfxCue(p));
  }

  unbindEventBus() {
    for (const off of this._unsubs) {
      try { off(); } catch { /* ignore */ }
    }
    this._unsubs.length = 0;
  }

  /**
   * Handles declarative VFX cues emitted via ctx.emitVfx(kind, payload) or EVENTS.VFX_BURST.
   * Also forwards every cue to mounted custom attack visual rigs that expose an event handler!
   */
  handleVfxCue(cue = {}) {
    const rawKind = cue.kind || cue.type || '';
    const kind = String(rawKind).toLowerCase();
    const payload = cue.meta && typeof cue.meta === 'object' ? { ...cue, ...cue.meta } : cue;

    // 1. Forward to custom plugin visual rigs (e.g., Hockey-Stick crushed stub, Oven Pull, Skybeam!)
    if (rawKind && this.pluginVisuals.size > 0) {
      for (const rec of this.pluginVisuals.values()) {
        const fn = rec.rig?.handleVfxEvent || rec.rig?.onVfxEvent || rec.rig?.handleVfx || rec.rig?.onEvent
          || rec.plugin?.handleVfxEvent || rec.plugin?.onVfxEvent;
        if (typeof fn === 'function') {
          try {
            rec.everActivated = true;
            rec.lastActiveTime = this.time;
            rec.ctx.rootGroup.visible = true;
            fn.call(rec.rig || rec.plugin, rawKind, payload);
          } catch { /* isolate plugin event errors */ }
        }
      }
    }

    if (!kind || kind === 'broadcast_shot_hint') return;

    // 1b. What an attack tells its own figure ("id:name", flat_org_...) is no hit: that figure draws it. And the same cue at the
    // same place within a quarter of a second adds nothing but light: cues sent once per step set off 60 explosions a second.
    // (A name that comes wrapped in an object can't be read here at all; it used to end as a hit flash on Jett's own seat.)
    if (typeof rawKind !== 'string' || kind.includes(':') || kind.startsWith('flat_org_') || payload.internal === true) return;
    if (kind !== 'telegraph' && !kind.includes('reticle')) {
      const seen = (this._cueSeen ??= new Map());
      const at = payload.pos ?? payload;
      const key = `${kind}|${Math.round((Number(at.x) || 0) / 2)}|${Math.round((Number(at.z) || 0) / 2)}`;
      const last = seen.get(key);
      if (last !== undefined && this.time - last < 0.25 && this.time >= last) return;
      if (seen.size > 200) seen.clear();
      seen.set(key, this.time);
    }

    const pos = extractCuePos(payload, 0.8);
    const color = payload.color;
    const scale = Number(payload.scale ?? 1.0);

    // 2. Exact & keyword-family AAA VFX routing covering all 24 P1/P2 attacks
    if (kind === 'telegraph' || kind.includes('reticle')) {
      this.spawnTelegraph({ ...payload, pos });
      return;
    }

    if (kind === 'feint_glint') {
      this.spawnReleaseGlint(pos, VFX_PALETTE.CYAN);
      this.spawnBlinkFlash(pos, VFX_PALETTE.CYAN);
      return;
    }

    if (kind.includes('release_flash') || kind.includes('release_glint') || kind.includes('lock_flash')
      || kind.includes('inflection_flash') || kind.includes('split_tell') || kind.includes('whip_cue') || kind.includes('return_snap')) {
      this.spawnReleaseGlint(pos, color ?? VFX_PALETTE.GOLD);
      return;
    }

    if (kind.includes('steam_vent') || kind.includes('thermal_vent') || kind.includes('throttle')) {
      this.spawnSteamVent(pos, scale);
      return;
    }

    if (kind.includes('heal_intercept') || kind === 'flask_shatter') {
      this.spawnEmployeeTell('heal_interrupted', pos);
      return;
    }

    if (kind.includes('circuit_breaker') || kind.includes('stagger')) {
      this.spawnShockwave({ pos, dome: true, endRadius: 6.5 * scale, duration: 0.5, color: VFX_PALETTE.AMBER, coreColor: VFX_PALETTE.CRIMSON });
      this.spawnSteamVent(pos, 1.3);
      return;
    }

    if (kind === 'beam' || kind.includes('laser') || kind.includes('skybeam_ignite') || kind.includes('prism_beam') || kind.includes('sky_beam')) {
      const start = payload.start ?? (kind.includes('skybeam') || kind.includes('sky_beam') ? { x: pos.x, y: 22, z: pos.z } : pos);
      const end = payload.end ?? (kind.includes('skybeam') || kind.includes('sky_beam') ? { x: pos.x, y: 0.1, z: pos.z } : { x: pos.x, y: pos.y, z: pos.z + 14 });
      this.spawnBeam({
        start, end,
        radius: (payload.radius ?? 0.42) * scale,
        duration: payload.duration ?? 0.65,
        color: color ?? (kind.includes('sky') ? VFX_PALETTE.GOLD : VFX_PALETTE.EMERALD),
      });
      return;
    }

    if (kind.includes('chain_flash') || kind.includes('electric') || kind.includes('packet_flush') || kind.includes('coolant_ignite')) {
      this.igniteCoolantNear(pos.x ?? 0, pos.z ?? 0, (payload.radius ?? 7.0) * scale);
      if (payload.from && payload.to) {
        this.spawnLightningBolt(payload.from, payload.to, { color: color ?? VFX_PALETTE.CYAN, width: 0.3, duration: 0.32 });
      } else {
        this.spawnLightningBolt(
          { x: pos.x, y: (pos.y ?? 0) + 4.5, z: pos.z },
          { x: pos.x, y: 0.1, z: pos.z },
          { color: color ?? VFX_PALETTE.CYAN, width: 0.28, duration: 0.28 }
        );
      }
      this.spawnHitImpact(pos, { heavy: true, color: color ?? VFX_PALETTE.CYAN });
      return;
    }

    if (kind.includes('coolant_splash') || kind.includes('coolant_puddle') || kind === 'decal') {
      this.spawnDecal({
        pos,
        type: kind.includes('coolant') ? 'coolant' : (payload.decalType ?? 'scorch'),
        radius: (payload.radius ?? 2.8) * scale,
        duration: payload.duration ?? 14,
        color: color ?? (kind.includes('coolant') ? VFX_PALETTE.CYAN : VFX_PALETTE.EMERALD),
      });
      return;
    }

    if (kind.includes('blink') || kind.includes('echo') || kind.includes('frame_gen') || kind.includes('phantom')) {
      this.spawnBlinkFlash(pos, color ?? VFX_PALETTE.EMERALD);
      return;
    }

    if (kind.includes('grab_slam') || kind === 'terminated_slam') {
      this.spawnGrabLock(pos, true);
      return;
    }
    if (kind.includes('grab')) {
      this.spawnGrabLock(pos, false);
      return;
    }

    if (kind.includes('phase2') || kind.includes('ascension')) {
      this.spawnPhase2Ascension(pos);
      return;
    }

    if (kind.includes('caster_spark') || kind.includes('drift')) {
      this.spawnCasterSparks(pos, payload.dir ?? payload.vel, scale * 1.4);
      return;
    }

    if (kind.includes('shatter') || kind.includes('fracture') || kind.includes('ricochet') || kind.includes('glitch') || kind.includes('prop_break') || kind === 'shards') {
      this.spawnDebrisBurst(pos, {
        count: Math.round(20 * scale),
        color: kind.includes('wafer') ? VFX_PALETTE.GOLD : 0x99ddee,
        accent: kind.includes('wafer') ? VFX_PALETTE.EMERALD : VFX_PALETTE.CYAN,
        speed: 8.5 * scale,
      });
      this.spawnImpactFlare(pos, { rimColor: color ?? VFX_PALETTE.GOLD, startScale: 1.0, endScale: 2.8 });
      return;
    }

    if (kind.includes('supernova') || kind.includes('oven_pull') || kind.includes('slam') || kind.includes('erupt')
      || kind.includes('detonate') || kind.includes('geyser') || kind.includes('rupture') || kind.includes('meteor_impact')
      || kind.includes('missile_impact') || kind.includes('rack_drop') || kind.includes('plunge_burst')) {
      const isSuper = kind.includes('supernova');
      const isThermal = kind.includes('oven') || kind.includes('thermal') || kind.includes('quake');
      this.spawnExplosion(pos, {
        radius: (payload.radius ?? (isSuper ? 13.5 : 5.2)) * scale,
        color: color ?? (isSuper ? VFX_PALETTE.GOLD : isThermal ? VFX_PALETTE.AMBER : VFX_PALETTE.EMERALD),
        coreColor: VFX_PALETTE.WHITE_GOLD,
      });
      return;
    }

    if (kind.includes('ring') || kind.includes('shockwave') || kind.includes('sweep') || kind.includes('wave') || kind.includes('tier_up') || kind.includes('guidance')) {
      this.spawnShockwave({
        pos,
        endRadius: (payload.radius ?? 6.5) * scale,
        duration: payload.duration ?? 0.5,
        color: color ?? (kind.includes('thermal') ? VFX_PALETTE.AMBER : VFX_PALETTE.EMERALD),
        dome: Boolean(payload.dome),
      });
      return;
    }

    if (kind.includes('windup') || kind.includes('lock') || kind.includes('manifold') || kind.includes('busbar') || kind.includes('bar_spawn') || kind.includes('candle_plant')) {
      // Subtle converging charge motes so windup feels alive without visual clutter
      for (let i = 0; i < 8; i++) {
        const a = Math.random() * Math.PI * 2;
        const dist = 1.8 + Math.random() * 1.4;
        this.particles.spawnGlow({
          x: pos.x + Math.cos(a) * dist,
          y: Math.max(0.2, (pos.y ?? 0.8) + (Math.random() - 0.3) * 1.0),
          z: pos.z + Math.sin(a) * dist,
          vx: -Math.cos(a) * 3.2,
          vy: 0.6,
          vz: -Math.sin(a) * 3.2,
          color: color ?? VFX_PALETTE.EMERALD_HOT,
          colorEnd: VFX_PALETTE.GOLD,
          size: 0.16,
          sizeEnd: 0.03,
          life: 0.38,
          style: PARTICLE_STYLE.HEX,
          gravity: 0,
          intensity: 1.5,
        });
      }
      return;
    }

    if (kind === 'parry' || kind === 'block') {
      this.spawnBlockParry(pos, kind === 'parry');
      return;
    }

    if (kind === 'exhausted' || kind === 'healing' || kind === 'learning' || kind === 'defeated' || kind === 'dodge') {
      this.spawnEmployeeTell(kind, pos);
      return;
    }

    // Default crisp hit / spark burst
    this.spawnHitImpact(pos, {
      heavy: kind.includes('heavy') || kind.includes('roll_catch') || scale > 1.15,
      isRollCatch: kind.includes('roll_catch'),
      color: color ?? VFX_PALETTE.EMERALD,
      dir: payload.dir,
    });
  }

  // --------------------------------------------------------------------------
  // FRAME UPDATE & SIMULATION SYNC
  // --------------------------------------------------------------------------

  /**
   * Call once per rendered frame!
   * Flexible signature: supports update(dt), update(dt, simState), or update(dt, camera, simState).
   * @param {number} dt - frame delta seconds
   * @param {THREE.Camera | any} [cameraOrSim] - active camera OR simState
   * @param {any} [maybeSim] - GameEngine state when camera is arg 2
   */
  update(dt, cameraOrSim = null, maybeSim = null) {
    let camera = null;
    let simState = maybeSim;
    if (cameraOrSim) {
      if (cameraOrSim.isCamera) {
        camera = cameraOrSim;
      } else if (!simState) {
        simState = cameraOrSim;
      }
    }
    const step = Math.min(Math.max(dt, 0), 0.05);
    this.time += step;
    if (camera) this._lastCamera = camera;
    else camera = this._lastCamera;

    if (simState?.boss) {
      this.phase = simState.boss.phase === BOSS_PHASE.PHASE_2 ? BOSS_PHASE.PHASE_2 : BOSS_PHASE.PHASE_1;
    }

    // Screen feedback decay
    this.screenFeedback.flashAlpha = Math.max(0, this.screenFeedback.flashAlpha - step * 1.9);
    this.screenFeedback.chromaticPulse = Math.max(0, this.screenFeedback.chromaticPulse - step * 2.6);
    this.screenFeedback.vignettePulse = Math.max(0, this.screenFeedback.vignettePulse - step * 1.5);
    const targetP2 = this.phase === BOSS_PHASE.PHASE_2 ? 1.0 : 0.0;
    this.screenFeedback.phase2Intensity += (targetP2 - this.screenFeedback.phase2Intensity) * Math.min(1, step * 2.5);

    this.atmosphere?.update(step, simState, this.phase);
    this.motionVfx?.update(step, camera, simState, this);
    this.tacticalRings?.update(step, simState);
    this._updateTelegraphs(step, simState);
    this._updateBeams(step, camera);
    this._updateLightning(step);
    this._updateShockwaves(step);
    this._updateFlares(step, camera);
    this._updateDecals(step);
    this._writeDecalInstances();
    this._updateFlashLights(step);
    this._updateTrails(step);
    this._updateAmbient(step);

    if (simState) {
      this._syncCharacterAmbientVfx(simState, step);
    }

    // Update all mounted custom attack visual plugins (universal adapter!)
    if (this.pluginVisuals.size > 0) {
      const rs = this._pluginRenderState;
      const boss = simState?.boss ?? null;
      const emp = simState?.employee ?? null;
      const activeAtk = boss?.activeAttack ?? null;
      rs.boss = boss;
      rs.target = emp;
      rs.employee = emp;
      rs.activeAttack = activeAtk;
      rs.projectiles = simState?.projectiles ?? [];
      rs.hazards = simState?.hazards ?? [];
      rs.simState = simState;
      rs.time = this.time;

      for (const rec of this.pluginVisuals.values()) {
        if (rec.errorCount > 5) continue;
        const matches = Boolean(activeAtk && activeAtk.attackId === rec.id);
        if (matches) {
          rec.everActivated = true;
          rec.lastActiveTime = this.time;
          rec.ctx.rootGroup.visible = true;
        } else if (!rec.everActivated) {
          rec.ctx.rootGroup.visible = false;
          continue; // 0 CPU & 0 GPU draw calls for uncast attack visual rigs!
        } else if (this.time - rec.lastActiveTime > 16.0 && rs.hazards.length === 0 && rs.projectiles.length === 0) {
          rec.ctx.rootGroup.visible = false;
          continue;
        }
        rs.isActive = matches;
        rs.custom = matches ? (activeAtk.custom || null) : null;
        rs.scratch = rs.custom;
        rec.soft?.pre(); // nothing pops: see soft-rig.js
        try {
          if (rec.rig && typeof rec.rig.update === 'function') {
            if (rec.updateMode === 'dt_state') {
              rec.rig.update(step, rs, rec.ctx.bossModel || rec.ctx);
            } else if (rec.updateMode === 'state_boss_dt') {
              let subState = null;
              if (matches && activeAtk?.custom) {
                const c = activeAtk.custom;
                if (c.prisms || c.crates || c.stage || c.nodes) {
                  subState = c;
                } else {
                  for (const k in c) {
                    const v = c[k];
                    if (v && typeof v === 'object' && (v.prisms || v.crates || v.stage || v.nodes || v.subPhase)) {
                      subState = v;
                      break;
                    }
                  }
                }
              }
              rec.rig.update(subState, boss, step, rec.ctx.bossModel || camera);
            } else if (rec.updateMode === 'boss_dt_sim') {
              rec.rig.update(boss || rs, step, rs, rec.ctx);
            } else {
              rec.rig.update(rs, step, this);
            }
          } else if (typeof rec.plugin.updateVisuals === 'function') {
            const targetArg = rec.rig || rec.ctx;
            if (rec.rig && rec.ctx.bossModel && !rec.rig.bossModel) {
              rec.rig.bossModel = rec.ctx.bossModel;
            }
            rec.plugin.updateVisuals(THREE, targetArg, rs, step);
          }
        } catch (err) {
          rec.errorCount++;
          if (rec.errorCount === 1) {
            console.warn(`[VFX] Plugin updateVisuals error (${rec.id}):`, err);
          }
        }
        rec.soft?.post(step);
      }
    }

    // Only now, after the attacks have said which things they draw themselves: before, each new one stood there as a spare
    // disc or block for one picture
    if (simState) this._syncSimEntities(simState, step);

    // Shared animated sim shader uniforms
    this._simMats.wafer.uniforms.uTime.value = this.time;
    this._simMats.halo.uniforms.uTime.value = this.time;
    this._simMats.orb.uniforms.uTime.value = this.time;

    // Step GPU particle pools
    this.particles.update(step);
    this.sleeper.tick();
  }

  _updateTelegraphs(dt, simState) {
    // Sync live transform & progress directly from simState.telegraphs for 100% hitbox parity!
    if (Array.isArray(simState?.telegraphs) && simState.telegraphs.length > 0) {
      for (let k = 0; k < simState.telegraphs.length; k++) {
        const st = simState.telegraphs[k];
        if (!st || !st.id) continue;
        const slot = this.telegraphById.get(st.id);
        if (slot && slot.active && !slot.stopping) {
          slot.mesh.position.set(Number(st.x ?? slot.mesh.position.x), 0.03, Number(st.z ?? slot.mesh.position.z));
          if (st.yaw !== undefined) slot.mesh.rotation.y = st.yaw;
          if (st.duration > 0 && st.age !== undefined) {
            slot.mat.uniforms.uProgress.value = Math.min(1, Math.max(0, st.age / st.duration));
            slot.manualProgress = true;
          }
          slot.age = Number(st.age ?? slot.age);
          slot.duration = Math.max(0.1, Number(st.duration ?? slot.duration));
        }
      }
    }

    for (let i = 0; i < this.telegraphs.length; i++) {
      const t = this.telegraphs[i];
      if (!t.active) continue;
      t.age += dt;
      t.mat.uniforms.uTime.value = this.time;

      if (t.followBoss && simState?.boss && !t.stopping) {
        const remaining = t.duration - t.age;
        if (remaining > t.lockBeforeActiveSec) {
          const b = simState.boss;
          const sinY = Math.sin(b.yaw);
          const cosY = Math.cos(b.yaw);
          const px = b.x + sinY * t.offsetForward + cosY * t.offsetRight;
          const pz = b.z + cosY * t.offsetForward - sinY * t.offsetRight;
          t.mesh.position.set(px, 0.03, pz);
          t.mesh.rotation.y = b.yaw;
        }
      }

      t.shown = Math.min(1, (t.shown ?? 1) + dt * 12);
      if (t.snapGoal && t.mat.uniforms.uSnap.value < 1) t.mat.uniforms.uSnap.value = Math.min(1, t.mat.uniforms.uSnap.value + dt * 9);
      if (!t.stopping) {
        t.mat.uniforms.uOpacity.value = (t.full ?? 1) * t.shown;
        if (!t.manualProgress) {
          t.mat.uniforms.uProgress.value = Math.min(1, t.age / t.duration);
        }
        if (t.delayPulse && t.mat.uniforms.uProgress.value > 0.72) {
          const glow = t.mat.uniforms.uSnap;
          glow.value = Math.min(0.75, glow.value + dt * 4); // swells and stays: no blinking
        }
        if (t.age >= t.duration) {
          t.stopping = true;
          t.stopAge = 0;
          t.snapGoal = 1;
        }
      } else {
        t.stopAge += dt;
        const k = 1 - Math.min(1, t.stopAge / t.fadeOut);
        t.mat.uniforms.uOpacity.value = k * k * (3 - 2 * k) * (t.full ?? 1) * t.shown;
        if (t.stopAge >= t.fadeOut) {
          t.active = false;
          t.mesh.visible = false;
          if (t.id) this.telegraphById.delete(t.id);
        }
      }
    }
  }

  _updateBeams(dt, camera) {
    for (let i = 0; i < this.beams.length; i++) {
      const b = this.beams[i];
      if (!b.active) continue;
      b.age += dt;
      b.mat.uniforms.uTime.value = this.time;
      b.lit = Math.min(1, (b.lit ?? 1) + dt * 11);
      if (!b.stopping) {
        b.mat.uniforms.uOpacity.value = b.lit;
        b.capMat.uniforms.uProgress.value = 0.2 * b.lit;
      }

      if (camera) {
        b.endFlare.quaternion.copy(camera.quaternion);
      }

      b.sparkTimer += dt;
      if (!b.stopping && b.sparkTimer >= 0.03) {
        b.sparkTimer = 0;
        this.particles.spawnGlow({
          x: b.end.x + (Math.random() - 0.5) * 0.3,
          y: Math.max(0.1, b.end.y),
          z: b.end.z + (Math.random() - 0.5) * 0.3,
          vx: (Math.random() - 0.5) * 7.0,
          vy: 2.0 + Math.random() * 5.0,
          vz: (Math.random() - 0.5) * 7.0,
          color: VFX_PALETTE.WHITE_GOLD,
          colorEnd: b.color,
          size: 0.2,
          sizeEnd: 0.02,
          life: 0.25 + Math.random() * 0.2,
          style: PARTICLE_STYLE.SPARK,
          stretch: 0.9,
          intensity: 1.6,
          gravity: -14.0,
        });
      }

      if (!b.stopping && b.age >= b.duration) {
        b.stopping = true;
        b.stopAge = 0;
      }

      if (b.stopping) {
        b.stopAge += dt;
        const k = 1 - Math.min(1, b.stopAge / b.fadeOut);
        b.mat.uniforms.uOpacity.value = k * b.lit;
        b.capMat.uniforms.uProgress.value = 0.2 + 0.8 * (1 - k);
        if (b.stopAge >= b.fadeOut) {
          b.active = false;
          b.mesh.visible = false;
          b.endFlare.visible = false;
          if (b.id) this.beamById.delete(b.id);
        }
      }
    }
  }

  _updateLightning(dt) {
    for (let i = 0; i < this.lightningBolts.length; i++) {
      const lb = this.lightningBolts[i];
      if (!lb.active) continue;
      lb.age += dt;
      // One bolt, one shape: thrown into a new one 22 times a second it was a strobe
      const p = Math.min(1, lb.age / lb.duration);
      lb.mat.uniforms.uOpacity.value = Math.pow(1 - p, 1.4) * Math.min(1, lb.age / 0.05);
      if (p >= 1) {
        lb.active = false;
        lb.mesh.visible = false;
      }
    }
  }

  _updateShockwaves(dt) {
    for (let i = 0; i < this.shockwaves.length; i++) {
      const s = this.shockwaves[i];
      if (!s.active) continue;
      s.age += dt;
      const p = Math.min(1, s.age / s.duration);
      if (s.isDome) {
        s.domeMat.uniforms.uTime.value = this.time;
        s.domeMat.uniforms.uProgress.value = p;
        const eased = 1 - Math.pow(1 - p, 2.5);
        const r = s.startRadius + (s.endRadius - s.startRadius) * eased;
        s.domeMesh.scale.setScalar(r);
        if (p >= 1) {
          s.active = false;
          s.domeMesh.visible = false;
        }
      } else {
        s.ringMat.uniforms.uTime.value = this.time;
        s.ringMat.uniforms.uProgress.value = p;
        if (p >= 1) {
          s.active = false;
          s.ringMesh.visible = false;
        }
      }
    }
  }

  _updateFlares(dt, camera) {
    for (let i = 0; i < this.flares.length; i++) {
      const f = this.flares[i];
      if (!f.active) continue;
      f.age += dt;
      const p = Math.min(1, f.age / f.duration);
      f.mat.uniforms.uProgress.value = p;
      const sc = f.startScale + (f.endScale - f.startScale) * (1 - Math.pow(1 - p, 2));
      f.mesh.scale.set(sc, sc, 1);
      if (camera) f.mesh.quaternion.copy(camera.quaternion);
      if (p >= 1) {
        f.active = false;
        f.mesh.visible = false;
      }
    }
  }

  _updateDecals(dt) {
    for (let i = 0; i < this.decals.length; i++) {
      const d = this.decals[i];
      if (!d.active) continue;
      d.age += dt;
      d.mat.uniforms.uTime.value = this.time;
      d.mat.uniforms.uAge.value = d.age;
      // The oldest three are next to be overwritten: they fade beforehand, so that no scar vanishes when a new one is burned
      if ((i - this._decalCursor + this.decals.length) % this.decals.length < 3 && d.age > 1) {
        d.mat.uniforms.uOpacity.value = Math.max(0, d.mat.uniforms.uOpacity.value - dt * 0.7);
        if (d.persistent) continue;
      }

      if (d.ignited) {
        d.sparkTimer += dt;
        if (d.sparkTimer >= 0.06) {
          d.sparkTimer = 0;
          const a = Math.random() * Math.PI * 2;
          const r = Math.random() * d.radius * 0.8;
          this.particles.spawnGlow({
            x: d.x + Math.cos(a) * r,
            y: 0.1,
            z: d.z + Math.sin(a) * r,
            vx: (Math.random() - 0.5) * 1.4,
            vy: 2.5 + Math.random() * 2.5,
            vz: (Math.random() - 0.5) * 1.4,
            color: VFX_PALETTE.CYAN,
            colorEnd: VFX_PALETTE.EMERALD,
            size: 0.2,
            sizeEnd: 0.04,
            life: 0.42,
            style: PARTICLE_STYLE.SPARK,
            stretch: 0.7,
            intensity: 1.6,
            gravity: -2.0,
          });
        }
      }

      if (!d.persistent && d.age >= d.duration) {
        const fade = Math.max(0, 1 - (d.age - d.duration) / 1.5);
        d.mat.uniforms.uOpacity.value = fade * 0.9;
        if (fade <= 0.01) {
          d.active = false;
          d.mesh.visible = false;
        }
      }
    }
  }

  _updateFlashLights(dt) {
    for (let i = 0; i < this.flashLights.length; i++) {
      const fl = this.flashLights[i];
      if (!fl.active) continue;
      fl.age += dt;
      const p = Math.min(1, fl.age / fl.duration);
      fl.light.intensity = fl.peakIntensity * Math.pow(1 - p, 2.0);
      if (p >= 1) {
        fl.active = false;
        fl.light.intensity = 0;
        fl.light.visible = false;
      }
    }
  }

  _updateTrails(dt) {
    for (const trail of this.trails) {
      trail.update(dt, this.time);
    }
  }

  _updateAmbient(dt) {
    const isP2 = this.phase === BOSS_PHASE.PHASE_2;
    this.ambientTimer += dt;
    const interval = isP2 ? 0.045 : 0.12;
    if (this.ambientTimer >= interval) {
      this.ambientTimer = 0;
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * (this.arenaRadius * 1.15);
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;

      this.particles.spawnGlow({
        x,
        y: isP2 ? 0.4 + Math.random() * 6.0 : 0.8 + Math.random() * 8.0,
        z,
        vx: (Math.random() - 0.5) * (isP2 ? 1.4 : 0.35),
        vy: isP2 ? 1.6 + Math.random() * 2.2 : 0.25 + Math.random() * 0.45,
        vz: (Math.random() - 0.5) * (isP2 ? 1.4 : 0.35),
        color: isP2 ? (Math.random() > 0.35 ? VFX_PALETTE.EMERALD : VFX_PALETTE.GOLD) : VFX_PALETTE.EMERALD_HOT,
        colorEnd: isP2 ? VFX_PALETTE.CYAN : VFX_PALETTE.EMERALD_DEEP,
        size: isP2 ? 0.16 + Math.random() * 0.14 : 0.08 + Math.random() * 0.07,
        sizeEnd: 0.02,
        life: isP2 ? 1.8 + Math.random() * 1.2 : 2.6 + Math.random() * 1.6,
        style: isP2 ? PARTICLE_STYLE.HEX : PARTICLE_STYLE.ORB,
        gravity: 0,
        drag: 0.3,
        turbulence: isP2 ? 2.4 : 0.8,
        intensity: isP2 ? 2.2 : 1.15,
      });
    }

    // Phase 2 dramatic emerald storm lightning arcing across the retracted skylight!
    if (isP2) {
      this.skyStormTimer -= dt;
      if (this.skyStormTimer <= 0) {
        this.skyStormTimer = 2.6 + Math.random() * 3.2;
        const a1 = Math.random() * Math.PI * 2;
        const a2 = a1 + 1.1 + Math.random() * 1.8;
        const rad = this.arenaRadius * 0.95;
        this.spawnLightningBolt(
          { x: Math.cos(a1) * rad, y: 15.0 + Math.random() * 5.0, z: Math.sin(a1) * rad },
          { x: Math.cos(a2) * rad, y: 15.0 + Math.random() * 5.0, z: Math.sin(a2) * rad },
          { color: VFX_PALETTE.EMERALD, coreColor: VFX_PALETTE.CYAN, width: 0.42, jitter: 1.8, duration: 0.34 }
        );
      }
    }
  }

  _syncCharacterAmbientVfx(simState, dt) {
    const boss = simState.boss;
    if (boss) {
      this.casterSparkTimer += dt;
      const speed = Math.hypot(boss.vx ?? 0, boss.vz ?? 0);
      const angSpd = Math.abs(boss.angularVel ?? 0);

      if (boss.phase === BOSS_PHASE.PHASE_1) {
        if ((speed > 2.4 || angSpd > 2.6) && this.casterSparkTimer >= 0.055) {
          this.casterSparkTimer = 0;
          this.spawnCasterSparks(boss, { x: boss.vx, z: boss.vz }, Math.min(2.0, (speed + angSpd) * 0.22));
        }
      } else if (this.casterSparkTimer >= 0.045) {
        this.casterSparkTimer = 0;
        const side = Math.random() > 0.5 ? 1 : -1;
        const cosY = Math.cos(boss.yaw ?? 0);
        const sinY = Math.sin(boss.yaw ?? 0);
        this.particles.spawnGlow({
          x: boss.x + cosY * side * 1.2 - sinY * 0.5,
          y: (boss.y ?? 0.6) + 1.4,
          z: boss.z - sinY * side * 1.2 - cosY * 0.5,
          vx: (Math.random() - 0.5) * 1.4,
          vy: -2.2 - Math.random() * 1.5,
          vz: (Math.random() - 0.5) * 1.4,
          color: VFX_PALETTE.EMERALD_HOT,
          colorEnd: VFX_PALETTE.CYAN,
          size: 0.2,
          sizeEnd: 0.03,
          life: 0.38,
          style: PARTICLE_STYLE.SPARK,
          stretch: 0.75,
          intensity: 1.6,
          gravity: -1.5,
        });
      }
    }

    const emp = simState.employee;
    if (emp) {
      this.empTellTimer += dt;
      if (this.empTellTimer >= 0.16) {
        if (emp.isHealing) {
          this.empTellTimer = 0;
          this.spawnEmployeeTell('healing', emp);
        } else if (emp.isExhausted) {
          this.empTellTimer = 0;
          this.spawnEmployeeTell('exhausted', emp);
        }
      }
    }
  }

  _syncSimEntities(simState, dt) {
    const seen = new Set();

    const syncList = (list, isHazard) => {
      if (!Array.isArray(list)) return;
      for (let i = 0; i < list.length; i++) {
        const ent = list[i];
        const id = ent.id;
        if (!id || ent.drawnByAttack || this.customHandledEntityIds.has(id)) continue;
        seen.add(id);

        let rec = this.simMeshes.get(id);
        if (!rec) {
          rec = this._createSimEntityMesh(ent, isHazard);
          this.simMeshes.set(id, rec);
        }
        rec.age += dt;
        const px = Number(ent.x ?? ent.pos?.x ?? 0);
        const py = Number(ent.y ?? ent.pos?.y ?? (isHazard ? 0.04 : 1.0));
        const pz = Number(ent.z ?? ent.pos?.z ?? 0);
        rec.mesh.position.set(px, py, pz);

        if (rec.spinSpeed) {
          rec.mesh.rotation.y += rec.spinSpeed * dt;
        } else if (ent.yaw !== undefined) {
          rec.mesh.rotation.y = ent.yaw;
        }
        if (rec.tumble) {
          rec.mesh.rotation.x += 2.6 * dt;
          rec.mesh.rotation.z += 1.9 * dt;
        }
        if (rec.emitWake && Math.random() < 0.65) {
          this.particles.spawnGlow({
            x: px, y: py, z: pz,
            vx: (Math.random() - 0.5) * 1.2,
            vy: (Math.random() - 0.5) * 1.0,
            vz: (Math.random() - 0.5) * 1.2,
            color: rec.wakeColor,
            colorEnd: VFX_PALETTE.EMERALD_DEEP,
            size: 0.22,
            sizeEnd: 0.03,
            life: 0.28,
            style: PARTICLE_STYLE.ORB,
            gravity: 0,
            intensity: 1.5,
          });
        }
      }
    };

    syncList(simState.projectiles, false);
    syncList(simState.hazards, true);

    for (const [id, rec] of this.simMeshes) {
      if (!seen.has(id)) {
        this.simVisualRoot.remove(rec.mesh);
        if (rec.ownMat) rec.mesh.material.dispose();
        this.simMeshes.delete(id);
      }
    }
  }

  _createSimEntityMesh(ent, isHazard) {
    const tag = String(ent.visualTag || ent.kind || '').toLowerCase();
    const r = Number(ent.radius ?? 0.9);
    let mesh;
    let spinSpeed = 0;
    let tumble = false;
    let emitWake = !isHazard;
    let wakeColor = VFX_PALETTE.EMERALD;
    let ownMat = false;

    if (tag.includes('wafer') || tag.includes('discus')) {
      mesh = new THREE.Mesh(this._simGeos.wafer, this._simMats.wafer);
      mesh.scale.set(r, 1, r);
      spinSpeed = 14.0;
      wakeColor = VFX_PALETTE.GOLD;
    } else if (tag.includes('crate') || tag.includes('missile') || tag.includes('gpu')) {
      mesh = new THREE.Mesh(this._simGeos.crate, this._simMats.crate);
      spinSpeed = 4.0;
      wakeColor = VFX_PALETTE.EMERALD_HOT;
    } else if (tag.includes('meteor') || tag.includes('matrix') || tag.includes('cube')) {
      mesh = new THREE.Mesh(this._simGeos.meteor, this._simMats.meteor);
      mesh.scale.setScalar(Math.max(0.6, r * 0.7));
      tumble = true;
      wakeColor = VFX_PALETTE.GOLD;
    } else if (tag.includes('rack') || tag.includes('monolith')) {
      mesh = new THREE.Mesh(this._simGeos.rack, this._simMats.rack);
      mesh.scale.set(r * 0.9, 1, r * 0.9);
      emitWake = false;
    } else if (tag.includes('pillar') || tag.includes('hockey') || tag.includes('candle')) {
      mesh = new THREE.Mesh(this._simGeos.pillar, this._simMats.pillar);
      mesh.scale.set(r, Math.max(2.2, Number(ent.height ?? 3.2)), r);
      emitWake = false;
    } else if (tag.includes('halo') || tag.includes('saw')) {
      mesh = new THREE.Mesh(this._simGeos.halo, this._simMats.halo);
      mesh.rotation.x = Math.PI / 2;
      mesh.scale.setScalar(Math.max(0.7, r));
      spinSpeed = 10.0;
      wakeColor = VFX_PALETTE.GOLD;
    } else if (isHazard && (tag.includes('coolant') || tag.includes('puddle') || tag.includes('zone'))) {
      const mat = createDecalMaterial({ type: 'coolant', color: VFX_PALETTE.CYAN });
      mesh = new THREE.Mesh(this.floorQuadGeo, mat);
      mesh.scale.set(r * 2, 1, r * 2);
      ownMat = true;
      emitWake = false;
    } else {
      mesh = new THREE.Mesh(this._simGeos.orb, this._simMats.orb);
      mesh.scale.setScalar(Math.max(0.5, r));
      tumble = true;
      wakeColor = VFX_PALETTE.CYAN;
    }

    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.renderOrder = isHazard ? 4 : 15;
    this.simVisualRoot.add(mesh);
    return { mesh, age: 0, spinSpeed, tumble, emitWake, wakeColor, ownMat };
  }

  // --------------------------------------------------------------------------
  // RESET & DISPOSE
  // --------------------------------------------------------------------------

  getStats() {
    let activeTelegraphs = 0;
    for (let i = 0; i < this.telegraphs.length; i++) if (this.telegraphs[i].active) activeTelegraphs++;
    let activeBeams = 0;
    for (let i = 0; i < this.beams.length; i++) if (this.beams[i].active) activeBeams++;
    let activeLightning = 0;
    for (let i = 0; i < this.lightningBolts.length; i++) if (this.lightningBolts[i].active) activeLightning++;
    let activeDecals = 0;
    for (let i = 0; i < this.decals.length; i++) if (this.decals[i].active) activeDecals++;
    return {
      glowParticles: this.particles.glow.count,
      smokeParticles: this.particles.smoke.count,
      shardParticles: this.particles.shards.count,
      activeTelegraphs,
      activeBeams,
      activeLightning,
      activeDecals,
      mountedPlugins: this.pluginVisuals.size,
      simEntities: this.simMeshes.size,
    };
  }

  clear(options = {}) {
    this.reset(options);
  }

  reset(options = {}) {
    const preserveScars = Boolean(options.preserveScars);
    this.atmosphere?.reset();
    this.motionVfx?.reset();
    this.tacticalRings?.reset();
    for (const rec of this.pluginVisuals.values()) {
      rec.everActivated = false;
      rec.lastActiveTime = -999;
      rec.ctx.rootGroup.visible = false;
    }

    this.particles.clear();
    for (const t of this.telegraphs) {
      t.active = false;
      t.mesh.visible = false;
    }
    this.telegraphById.clear();

    for (const b of this.beams) {
      b.active = false;
      b.mesh.visible = false;
      b.endFlare.visible = false;
    }
    this.beamById.clear();

    for (const lb of this.lightningBolts) {
      lb.active = false;
      lb.mesh.visible = false;
    }

    for (const s of this.shockwaves) {
      s.active = false;
      s.ringMesh.visible = false;
      s.domeMesh.visible = false;
    }

    for (const f of this.flares) {
      f.active = false;
      f.mesh.visible = false;
    }

    for (const fl of this.flashLights) {
      fl.active = false;
      fl.light.intensity = 0;
      fl.light.visible = false;
    }

    for (const d of this.decals) {
      if (preserveScars && d.persistent) continue;
      d.active = false;
      d.mesh.visible = false;
    }

    for (const tr of this.trails) tr.clear();

    for (const [id, rec] of this.simMeshes) {
      this.simVisualRoot.remove(rec.mesh);
      if (rec.ownMat) rec.mesh.material.dispose();
    }
    this.simMeshes.clear();

    this.screenFeedback.flashAlpha = 0;
    this.screenFeedback.chromaticPulse = 0;
    this.screenFeedback.vignettePulse = 0;
    this.setPhase(BOSS_PHASE.PHASE_1);
  }

  dispose() {
    this.unbindEventBus();
    this.reset({ preserveScars: false });
    for (const id of Array.from(this.pluginVisuals.keys())) {
      this.unregisterPluginVisuals(id);
    }
    for (const tr of Array.from(this.trails)) {
      tr.dispose();
    }
    this.trails.clear();
    this.motionVfx?.dispose();
    this.tacticalRings?.dispose();
    this.atmosphere?.dispose();
    this.particles.dispose();

    this.floorQuadGeo.dispose();
    this.floorLineGeo.dispose();
    this.beamCylGeo.dispose();
    this.domeGeo.dispose();
    this.billboardGeo.dispose();

    for (const g of Object.values(this._simGeos)) g.dispose();
    for (const m of Object.values(this._simMats)) m.dispose();
    for (const t of this.telegraphs) t.mat.dispose();
    for (const b of this.beams) { b.mat.dispose(); b.capMat.dispose(); }
    for (const lb of this.lightningBolts) { lb.geo.dispose(); lb.mat.dispose(); }
    for (const s of this.shockwaves) { s.ringMat.dispose(); s.domeMat.dispose(); }
    for (const f of this.flares) f.mat.dispose();
    this._decalMat.dispose();
    this._decalMesh.dispose();

    this.scene.remove(this.root);
  }
}

export function createVFXManager(scene, options = {}) {
  return new VFXManager(scene, options);
}

export default VFXManager;
