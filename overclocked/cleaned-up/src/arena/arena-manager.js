/**
 * src/arena/arena-manager.js
 * Dept 7 Lead (@66) — The Prism Penthouse Arena Manager.
 *
 * Builds the core Prism Penthouse architecture (instanced chamfered equilateral
 * triangular obsidian marble floor, analytical GLSL silicon-wafer circuit inlay
 * & impact-ripple shader, Phase 2 levitating floor + liquid-cooled emerald
 * server-core abyss, 12-sided panoramic titanium/glass perimeter shell),
 * normalizes @74's procedural PBR material & lighting suite, fault-tolerantly
 * loads all 7 arena zones (@67-@73) + @81 inworld-graphics, and bridges pure-sim
 * EventBus events to live arena reactions and @82-@87 cinematic hooks.
 */

import * as THREE from 'three';
import {
  ARENA_CONSTANTS,
  ARENA_RADIUS,
  ARENA_WALL_RADIUS,
  FLOOR_RADIUS,
  GLASS_WALL_RADIUS,
  CEILING_HEIGHT,
  FLOOR_TRI_SIDE,
  FLOOR_TRI_HEIGHT,
  ARENA_ANCHORS,
  ZONE_BOUNDS,
  INITIAL_DESTRUCTIBLES,
  getFloorTriangles,
  clampToArena,
  createArenaSimState,
  damageDestructiblesInRadius,
  getArenaDestructionStats,
} from './arena-layout.js';
import { EVENTS } from '../contracts/events.js';
import { floorFirst } from '../render/floor-order.js';

export const ZONE_FILES = Object.freeze([
  { id: 'zone-01-exec-desk', alias: 'zone_01_exec_desk', path: './zones/zone-01-exec-desk.js' },
  { id: 'zone-02-kitchen-oven', alias: 'zone_02_kitchen_oven', path: './zones/zone-02-kitchen-oven.js' },
  { id: 'zone-03-elevator-atrium', alias: 'zone_03_elevator_atrium', path: './zones/zone-03-elevator-atrium.js' },
  { id: 'zone-04-boardroom-stage', alias: 'zone_04_boardroom_stage', path: './zones/zone-04-boardroom-stage.js' },
  { id: 'zone-05-ceiling-gantry', alias: 'zone_05_ceiling_gantry', path: './zones/zone-05-ceiling-gantry.js' },
  { id: 'zone-06-skyline-vista', alias: 'zone_06_skyline_vista', path: './zones/zone-06-skyline-vista.js' },
  { id: 'zone-07-destruction-state', alias: 'zone_07_destruction_state', path: './zones/zone-07-destruction-state.js' },
]);

// Reusable scratch objects — ZERO per-frame allocations inside update()
const _dummy = new THREE.Object3D();
const _tmpColor = new THREE.Color();
const _colorAmber = new THREE.Color(0xffb56b);
const _colorEmerald = new THREE.Color(0x4cff1a);
const _colorCyan = new THREE.Color(0x00f0a8);
const _colorCold = new THREE.Color(0x1b2630);
const _colorVictory = new THREE.Color(0x3a4a58);

// ---------------------------------------------------------------------------
// PROCEDURAL FALLBACK MATERIALS & LIGHTING (active only if @74 materials.js is WIP)
// ---------------------------------------------------------------------------

function makeFallbackMarbleTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0d1015';
  ctx.fillRect(0, 0, size, size);

  // Subtle dark marble tonal variation
  for (let i = 0; i < 65; i++) {
    const x = (i * 97) % size;
    const y = (i * 53) % size;
    const r = 40 + (i % 5) * 28;
    const grad = ctx.createRadialGradient(x, y, 4, x, y, r);
    grad.addColorStop(0, i % 2 === 0 ? 'rgba(32, 39, 48, 0.24)' : 'rgba(18, 22, 28, 0.22)');
    grad.addColorStop(1, 'rgba(13, 16, 21, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  // Fine obsidian veins (warm subtle gold/silver wisps)
  ctx.lineWidth = 1.2;
  for (let v = 0; v < 14; v++) {
    ctx.beginPath();
    let vx = (v * 73) % size;
    let vy = 0;
    ctx.moveTo(vx, vy);
    for (let step = 0; step < 12; step++) {
      vx += Math.sin(v * 2.1 + step * 0.9) * 26;
      vy += size / 12;
      ctx.lineTo(vx, vy);
    }
    ctx.strokeStyle = v % 3 === 0 ? 'rgba(210, 175, 110, 0.12)' : 'rgba(130, 150, 175, 0.14)';
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createFallbackMaterials(renderer) {
  const marbleMap = typeof document !== 'undefined' ? makeFallbackMarbleTexture() : null;

  const obsidianMarble = new THREE.MeshStandardMaterial({
    color: 0x10141b,
    map: marbleMap,
    roughness: 0.22,
    metalness: 0.18,
    envMapIntensity: 1.35,
  });
  const obsidianFloorTile = new THREE.MeshStandardMaterial({
    color: 0x11151d,
    map: marbleMap,
    roughness: 0.25,
    metalness: 0.2,
    envMapIntensity: 1.25,
  });
  const brushedTitanium = new THREE.MeshStandardMaterial({
    color: 0x2d343e,
    roughness: 0.28,
    metalness: 0.88,
    envMapIntensity: 1.4,
  });
  const darkTitanium = new THREE.MeshStandardMaterial({
    color: 0x181d24,
    roughness: 0.36,
    metalness: 0.82,
    envMapIntensity: 1.2,
  });
  const chrome = new THREE.MeshStandardMaterial({
    color: 0xd0d8e2,
    roughness: 0.12,
    metalness: 0.96,
    envMapIntensity: 1.6,
  });
  const siliconWafer = new THREE.MeshStandardMaterial({
    color: 0xe6b84c,
    emissive: 0x1e3814,
    emissiveIntensity: 0.45,
    roughness: 0.14,
    metalness: 0.92,
    envMapIntensity: 1.8,
  });
  const copperHeatpipe = new THREE.MeshStandardMaterial({
    color: 0xd4773b,
    roughness: 0.24,
    metalness: 0.9,
    envMapIntensity: 1.4,
  });
  const quiltedLeather = new THREE.MeshStandardMaterial({
    color: 0x121418,
    roughness: 0.34,
    metalness: 0.08,
    envMapIntensity: 1.2,
  });
  const darkWalnut = new THREE.MeshStandardMaterial({
    color: 0x382217,
    roughness: 0.42,
    metalness: 0.06,
  });
  const matteCharcoal = new THREE.MeshStandardMaterial({
    color: 0x161a20,
    roughness: 0.78,
    metalness: 0.12,
  });
  const cardboardBox = new THREE.MeshStandardMaterial({
    color: 0xa68356,
    roughness: 0.88,
    metalness: 0.02,
  });
  const architecturalGlass = new THREE.MeshStandardMaterial({
    color: 0x13202d,
    roughness: 0.07,
    metalness: 0.22,
    transparent: true,
    opacity: 0.24,
    envMapIntensity: 1.6,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const emeraldEmissive = new THREE.MeshStandardMaterial({
    color: 0x0b2010,
    emissive: 0x4cff1a,
    emissiveIntensity: 1.9,
    roughness: 0.25,
    metalness: 0.3,
  });
  const emeraldGlowSubtle = new THREE.MeshStandardMaterial({
    color: 0x0a1a0e,
    emissive: 0x28d800,
    emissiveIntensity: 0.95,
    roughness: 0.35,
    metalness: 0.2,
  });
  const amberEmissive = new THREE.MeshStandardMaterial({
    color: 0x2a1808,
    emissive: 0xffb56b,
    emissiveIntensity: 1.5,
    roughness: 0.25,
    metalness: 0.2,
  });
  const crimsonEmissive = new THREE.MeshStandardMaterial({
    color: 0x2a0810,
    emissive: 0xff2a4b,
    emissiveIntensity: 1.8,
    roughness: 0.25,
    metalness: 0.2,
  });
  const coolantFluid = new THREE.MeshStandardMaterial({
    color: 0x00e090,
    emissive: 0x00f0a8,
    emissiveIntensity: 1.25,
    roughness: 0.1,
    metalness: 0.1,
    transparent: true,
    opacity: 0.78,
  });

  let rigLights = null;

  return {
    obsidianMarble,
    obsidianFloorTile,
    floorPrism: obsidianFloorTile,
    brushedTitanium,
    darkTitanium,
    anodizedObsidian: darkTitanium,
    serverRackMetal: darkTitanium,
    chrome,
    chromeSteel: chrome,
    siliconWafer,
    goldenWafer: siliconWafer,
    copperHeatpipe,
    brushedBrass: siliconWafer,
    quiltedLeather,
    smoothLeather: quiltedLeather,
    darkWalnut,
    matteCharcoal,
    acousticCharcoal: matteCharcoal,
    cardboardBox,
    pinkSlipPaper: new THREE.MeshStandardMaterial({ color: 0xf4b6c2, roughness: 0.85, metalness: 0.0, side: THREE.DoubleSide }),
    architecturalGlass,
    vaultGlass: architecturalGlass,
    frostedGlass: architecturalGlass,
    emeraldEmissive,
    emeraldGlowSubtle,
    emeraldDimEmissive: emeraldGlowSubtle,
    amberEmissive,
    amberOvenEmissive: amberEmissive,
    crimsonEmissive,
    coolantFluid,
    circuitObsidian: obsidianMarble,
    holoEmerald: coolantFluid,
    textures: { marbleDiffuse: marbleMap },

    applyEnvironment(scene, r = renderer) {
      if (!r || !scene) return;
      try {
        const pmrem = new THREE.PMREMGenerator(r);
        const envScene = new THREE.Scene();
        envScene.background = new THREE.Color(0x090d14);
        // Overhead skylight panel + warm horizon cove + emerald rim strips
        const skyPanel = new THREE.Mesh(
          new THREE.PlaneGeometry(18, 18),
          new THREE.MeshBasicMaterial({ color: 0xd8e6ff })
        );
        skyPanel.position.set(0, 12, 0);
        skyPanel.rotation.x = Math.PI / 2;
        envScene.add(skyPanel);

        const warmStrip = new THREE.Mesh(
          new THREE.BoxGeometry(24, 2, 1),
          new THREE.MeshBasicMaterial({ color: 0xffb56b })
        );
        warmStrip.position.set(0, 3, -14);
        envScene.add(warmStrip);

        const emeraldStrip = new THREE.Mesh(
          new THREE.BoxGeometry(24, 1.5, 1),
          new THREE.MeshBasicMaterial({ color: 0x4cff1a })
        );
        emeraldStrip.position.set(0, 2, 14);
        envScene.add(emeraldStrip);

        const rt = pmrem.fromScene(envScene, 0.04);
        scene.environment = rt.texture;
        pmrem.dispose();
      } catch (_) {
        // Ignore in headless/minimal contexts
      }
    },

    createLightRig(scene) {
      const group = new THREE.Group();
      group.name = 'arena-fallback-lights';

      const hemi = new THREE.HemisphereLight(0x6e85a8, 0x161210, 0.75);
      group.add(hemi);

      const key = new THREE.DirectionalLight(0xfff1dc, 2.2);
      key.position.set(8, 22, 10);
      key.castShadow = true;
      key.shadow.mapSize.set(2048, 2048);
      key.shadow.camera.near = 2;
      key.shadow.camera.far = 65;
      const d = 24;
      key.shadow.camera.left = -d;
      key.shadow.camera.right = d;
      key.shadow.camera.top = d;
      key.shadow.camera.bottom = -d;
      key.shadow.bias = -0.0005;
      key.shadow.normalBias = 0.02;
      group.add(key);

      const warmRim = new THREE.DirectionalLight(0xffb56b, 0.95);
      warmRim.position.set(-16, 10, -14);
      group.add(warmRim);

      const emeraldFill = new THREE.PointLight(0x4cff1a, 0.8, 38, 1.6);
      emeraldFill.position.set(0, 5.5, 0);
      group.add(emeraldFill);

      const impactFlash = new THREE.PointLight(0x4cff1a, 0, 22, 1.8);
      impactFlash.position.set(0, 2.5, 0);
      group.add(impactFlash);

      scene.add(group);
      rigLights = { group, hemi, key, warmRim, emeraldFill, impactFlash, flashTimer: 0 };
      return rigLights;
    },

    updateLighting(dt, state) {
      if (!rigLights) return;
      const p = state.phaseProgress || 0;
      const defeatedRatio = Math.min(1, (state.defeatedCount || 0) / Math.max(1, state.totalEmployees || 10));
      const vic = state.victoryProgress || 0;

      // Smooth P1 warm-luxury -> P2 overclocked emerald storm -> Victory lonely spotlight
      rigLights.key.intensity = THREE.MathUtils.lerp(2.2, 1.55, p) * (1 - vic * 0.45);
      rigLights.key.color.setHex(0xfff1dc).lerp(_colorCyan, p * 0.45).lerp(_colorVictory, vic * 0.5);
      rigLights.warmRim.intensity = THREE.MathUtils.lerp(0.95 * (1 - defeatedRatio * 0.55), 0.1, p) * (1 - vic);
      rigLights.emeraldFill.intensity = THREE.MathUtils.lerp(0.85, 3.6, p) * (1 - vic * 0.85);
      rigLights.hemi.intensity = THREE.MathUtils.lerp(0.75, 0.48, p) * (1 - vic * 0.5);

      if (rigLights.flashTimer > 0) {
        rigLights.flashTimer = Math.max(0, rigLights.flashTimer - dt);
        rigLights.impactFlash.intensity *= Math.exp(-dt * 12);
        if (rigLights.flashTimer <= 0) rigLights.impactFlash.intensity = 0;
      }
    },

    flashImpact(colorHex = 0x4cff1a, intensity = 5.0, pos = null) {
      if (!rigLights) return;
      rigLights.impactFlash.color.setHex(colorHex);
      rigLights.impactFlash.intensity = Math.min(10, intensity);
      if (pos) {
        rigLights.impactFlash.position.set(pos.x || 0, Math.max(1.2, (pos.y || 0) + 1.4), pos.z || 0);
      }
      rigLights.flashTimer = 0.25;
    },

    dispose() {
      if (marbleMap) marbleMap.dispose();
    },
  };
}

/**
 * Normalizes @74's materials suite with full bi-directional aliases so EVERY
 * arena zone works regardless of whether it reads arena-spec.md keys or @74 keys.
 */
function normalizeMaterialsSuite(raw, fallback) {
  if (!raw || typeof raw !== 'object') return fallback;
  const m = Object.assign({}, fallback, raw);

  // Bi-directional PBR material aliases (per @2 Art Director sync)
  m.obsidianFloorTile = m.obsidianFloorTile || m.floorPrism || m.obsidianMarble || fallback.obsidianFloorTile;
  m.floorPrism = m.floorPrism || m.obsidianFloorTile;
  m.obsidianMarble = m.obsidianMarble || m.obsidianFloorTile || fallback.obsidianMarble;
  m.darkTitanium = m.darkTitanium || m.anodizedObsidian || m.serverRackMetal || fallback.darkTitanium;
  m.anodizedObsidian = m.anodizedObsidian || m.darkTitanium;
  m.serverRackMetal = m.serverRackMetal || m.darkTitanium;
  m.chrome = m.chrome || m.chromeSteel || fallback.chrome;
  m.chromeSteel = m.chromeSteel || m.chrome;
  m.siliconWafer = m.siliconWafer || m.goldenWafer || fallback.siliconWafer;
  m.goldenWafer = m.goldenWafer || m.siliconWafer;
  m.amberEmissive = m.amberEmissive || m.amberOvenEmissive || fallback.amberEmissive;
  m.amberOvenEmissive = m.amberOvenEmissive || m.amberEmissive;
  m.emeraldGlowSubtle = m.emeraldGlowSubtle || m.emeraldDimEmissive || m.emeraldEmissive || fallback.emeraldGlowSubtle;
  m.emeraldDimEmissive = m.emeraldDimEmissive || m.emeraldGlowSubtle;
  m.matteCharcoal = m.matteCharcoal || m.acousticCharcoal || fallback.matteCharcoal;
  m.acousticCharcoal = m.acousticCharcoal || m.matteCharcoal;
  m.vaultGlass = m.vaultGlass || m.architecturalGlass || fallback.architecturalGlass;
  m.frostedGlass = m.frostedGlass || m.architecturalGlass || fallback.architecturalGlass;
  m.brushedBrass = m.brushedBrass || m.siliconWafer || fallback.siliconWafer;
  m.smoothLeather = m.smoothLeather || m.quiltedLeather || fallback.quiltedLeather;
  m.circuitObsidian = m.circuitObsidian || m.obsidianMarble;
  m.holoEmerald = m.holoEmerald || m.coolantFluid || fallback.coolantFluid;

  return m;
}

// ---------------------------------------------------------------------------
// CUSTOM GLSL SILICON-WAFER FLOOR CIRCUIT INLAY & IMPACT RIPPLE SHADER
// ---------------------------------------------------------------------------

function createFloorCircuitInlayMesh() {
  const uniforms = {
    uTime: { value: 0 },
    uPhase: { value: 0 },
    uDefeatedRatio: { value: 0 },
    uVictory: { value: 0 },
    uBossHpRatio: { value: 1.0 },
    uBossPos: { value: new THREE.Vector3(0, 0, -6) },
    uEmpPos: { value: new THREE.Vector3(0, 0, 8) },
    uTriSide: { value: FLOOR_TRI_SIDE },
    uArenaRadius: { value: ARENA_WALL_RADIUS },
    uImpacts: {
      value: [
        new THREE.Vector4(0, 0, -99, 0),
        new THREE.Vector4(0, 0, -99, 0),
        new THREE.Vector4(0, 0, -99, 0),
        new THREE.Vector4(0, 0, -99, 0),
      ],
    },
  };

  const vertexShader = /* glsl */ `
    varying vec3 vWorldPos;
    void main() {
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorldPos = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `;

  const fragmentShader = /* glsl */ `
    uniform float uTime;
    uniform float uPhase;
    uniform float uDefeatedRatio;
    uniform float uVictory;
    uniform float uBossHpRatio;
    uniform vec3 uBossPos;
    uniform vec3 uEmpPos;
    uniform float uTriSide;
    uniform float uArenaRadius;
    uniform vec4 uImpacts[4];

    varying vec3 vWorldPos;

    // A line is never thinner than the picture point that has to show it: further back it gets wider and fainter by the same
    // amount (the picture adds light by its square, so by the root). Thinner ones came and went from point to point as soon
    // as the camera moved. d: distance to the line, a..b: where it ends up close, w: how much floor one picture point covers.
    float softLine(float d, float a, float b, float w) {
      float s = max(b, a + w);
      return (1.0 - smoothstep(a, s, d)) * sqrt((a + b) / (a + s));
    }

    // Equilateral triangle lattice (point-North, side = s). x: the lines, y: the glow around them
    vec2 triLattice(vec2 p, float s, vec2 px, vec2 py) {
      float h = s * 0.86602540378;
      const vec2 n1 = vec2(0.86602540378, 0.5);
      const vec2 n2 = vec2(-0.86602540378, 0.5);
      vec3 d = abs(fract(vec3(p.y, dot(p, n1), dot(p, n2)) / h + 0.5) - 0.5) * h;
      vec3 gx = vec3(px.y, dot(px, n1), dot(px, n2));
      vec3 gy = vec3(py.y, dot(py, n1), dot(py, n2));
      vec3 w = sqrt(gx * gx + gy * gy);
      vec3 e = max(vec3(0.038), 0.010 + w);
      vec3 l = (1.0 - smoothstep(vec3(0.010), e, d)) * sqrt(0.048 / (0.010 + e));
      vec3 g = max(vec3(0.04545), w * 0.7);
      vec3 o = exp(-d / g) * sqrt(0.04545 / g);
      return vec2(max(l.x, max(l.y, l.z)), max(o.x, max(o.y, o.z)));
    }

    // Signed distance to a point-North (-Z) equilateral triangle centered at origin
    float sdEquilateralTriNorth(vec2 p, float r) {
      vec2 q = vec2(p.x, -p.y);
      const float k = 1.73205080757;
      q.x = abs(q.x) - r;
      q.y = q.y + r / k;
      if (q.x + k * q.y > 0.0) q = vec2(q.x - k * q.y, -k * q.x - q.y) * 0.5;
      q.x -= clamp(q.x, -2.0 * r, 0.0);
      return -length(q) * sign(q.y);
    }

    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    void main() {
      vec2 p = vWorldPos.xz;
      vec2 px = dFdx(p);
      vec2 py = dFdy(p);
      float r = length(p);
      float wr = length(vec2(dot(px, p), dot(py, p))) / max(r, 0.001); // towards the middle
      float sOuter = sdEquilateralTriNorth(p, 5.2);
      float sInner = sdEquilateralTriNorth(p, 3.1);
      float sCore  = sdEquilateralTriNorth(p, 1.35);
      float wOuter = length(vec2(dFdx(sOuter), dFdy(sOuter)));
      float wInner = length(vec2(dFdx(sInner), dFdy(sInner)));
      float wCore  = length(vec2(dFdx(sCore), dFdy(sCore)));
      if (r > 23.8) discard;
      float ang = atan(p.y, p.x);

      // 1. Equilateral triangle lattice seams (exact 3.0m grid shared with @47)
      // Keep seams razor-sharp without flooding dark obsidian marble in green wash!
      vec2 tri = triLattice(p, uTriSide, px, py);
      float triLine = tri.x;
      float triGlow = tri.y * (0.05 + 0.32 * uPhase);

      // 2. Central Verdant Prism Seal (nested triangles + silicon bus lanes + rotating reticle)
      float sealLines =
        softLine(abs(sOuter), 0.020, 0.068, wOuter) * 0.85 +
        softLine(abs(sInner), 0.018, 0.055, wInner) * 0.62 +
        softLine(abs(sCore), 0.016, 0.048, wCore) * 0.72;

      // Rotating wafer-compass tick ring inside central seal
      // (two steady speeds, one fades into the other: a speed that changes raced through dozens of turns at half health)
      float ticks = mix(smoothstep(0.88, 0.98, cos((ang + uTime * 0.18) * 24.0)), smoothstep(0.88, 0.98, cos((ang + uTime * 1.03) * 24.0)), uPhase) * softLine(abs(r - 4.35), 0.05, 0.18, wr);
      float outerTicks = smoothstep(0.92, 0.99, cos((ang - uTime * 0.08) * 36.0)) * softLine(abs(r - 17.2), 0.05, 0.18, wr);

      // Concentric wafer rings (R=6.0m inner compass, R=12.0m mid, R=17.6m arena boundary!)
      float ringInner = softLine(abs(r - 6.0), 0.018, 0.055, wr);
      float ringMid   = softLine(abs(r - 12.0), 0.016, 0.048, wr);
      float ringWall  = softLine(abs(r - uArenaRadius), 0.030, 0.11, wr);
      float wallHalo  = exp(-abs(r - uArenaRadius) * 4.5) * (0.16 + 0.36 * uPhase);

      // Cardinal axis traces (N/E/S/W)
      float axisX = softLine(abs(p.x), 0.015, 0.042, length(vec2(px.x, py.x))) * smoothstep(3.2, 5.5, r) * (1.0 - smoothstep(17.5, 19.0, r));
      float axisZ = softLine(abs(p.y), 0.015, 0.042, length(vec2(px.y, py.y))) * smoothstep(3.2, 5.5, r) * (1.0 - smoothstep(17.5, 19.0, r));
      float axes = max(axisX, axisZ) * 0.36;

      // 3. Reactive diegetic circuit wake-up directly beneath Jett Mercer & Challenger!
      // Tight, refined trace illumination so boss/employee silhouettes POP on dark marble!
      vec2 toBoss = p - uBossPos.xz;
      float bossDist = length(toBoss);
      float bossWake = exp(-bossDist * 0.68) * (0.12 + 1.15 * triLine);
      float bossRing = softLine(abs(bossDist - (1.22 + 0.30 * uPhase)), 0.025, 0.095, length(vec2(dot(px, toBoss), dot(py, toBoss))) / max(bossDist, 0.001)) * 0.42;

      float empDist = length(p - uEmpPos.xz);
      float empWake = exp(-empDist * 0.82) * (0.08 + 0.78 * triLine);

      // Imminent Phase 2 threshold heartbeat when Boss HP drops from 62% -> 50%
      float p2Warning = smoothstep(0.64, 0.50, uBossHpRatio) * (1.0 - uPhase);
      float warnBeat = pow(0.5 + 0.5 * sin(uTime * 7.0 - r * 0.9), 4.0) * p2Warning;

      // Traveling silicon-data pulse outward from center + P2 voltage crackle
      float pulseWave = 0.5 + 0.5 * mix(sin(r * 0.85 - uTime * 1.4), sin(r * 0.85 - uTime * 5.2), uPhase);
      pulseWave = pow(pulseWave, 4.0);
      // Each patch swells and fades over more than half a second. (They used to be thrown on and off eleven times a second, all over the floor.)
      float ct = uTime * 1.5;
      vec2 cc = floor(p * 1.4) + floor(ct);
      float crackle = uPhase * triLine * mix(smoothstep(0.76, 0.96, hash21(cc)), smoothstep(0.76, 0.96, hash21(cc + 1.0)), smoothstep(0.0, 1.0, fract(ct)));

      // Combat impact shockwave ripples along the circuit grid
      float impactEnergy = 0.0;
      for (int i = 0; i < 4; i++) {
        vec4 imp = uImpacts[i];
        float age = uTime - imp.z;
        if (age >= 0.0 && age < 1.35) {
          float waveR = age * 14.5;
          float dWave = abs(length(p - imp.xy) - waveR);
          float env = (1.0 - age / 1.35) * smoothstep(0.0, 0.08, age + 0.012) * imp.w; // swells over five pictures
          float ring = exp(-dWave * 2.8) * env;
          impactEnergy += ring * (0.28 + 1.45 * triLine);
        }
      }

      // Color palette: P1 refined dark-luxury gold-brass + subtle emerald -> P2 razor electric emerald + cyan
      vec3 p1Brass   = vec3(0.92, 0.72, 0.34);
      vec3 p1Emerald = vec3(0.16, 0.82, 0.24);
      vec3 p2Emerald = vec3(0.28, 0.96, 0.14);
      vec3 p2Cyan    = vec3(0.02, 0.90, 0.68);
      vec3 empWarm   = vec3(0.95, 0.65, 0.32);
      vec3 impactCol = vec3(0.55, 0.98, 0.42);

      float outerFade = 1.0 - smoothstep(19.5, 23.6, r);
      float emptyDim = mix(1.0, 0.32, uDefeatedRatio * smoothstep(8.0, 18.0, r));
      float vicDim = 1.0 - uVictory * 0.74;

      vec3 gridCol = mix(p1Brass * 0.65 + p1Emerald * 0.35, mix(p2Emerald, p2Cyan, 0.38), uPhase);
      vec3 sealCol = mix(p1Brass, p2Emerald, uPhase * 0.78);
      vec3 wallCol = mix(p1Brass * 0.88, p2Cyan, uPhase);
      vec3 bossCol = mix(p1Brass * 0.5 + p1Emerald * 0.5, p2Cyan, uPhase * 0.72);

      float gridIntensity = (triLine * (0.14 + 0.36 * uPhase + 0.18 * pulseWave * (0.25 + uPhase)) + triGlow * 0.24);
      vec3 col = vec3(0.0);
      col += gridCol * gridIntensity;
      col += sealCol * (sealLines * (0.44 + 0.42 * uPhase) + (ringInner * 0.38 + ringMid * 0.20 + axes + ticks * 0.36 + outerTicks * 0.28));
      col += wallCol * (ringWall * (0.62 + 0.42 * uPhase) + wallHalo * 0.32);
      col += bossCol * (bossWake * 0.34 + bossRing * 0.32);
      col += mix(empWarm, p2Cyan, uPhase * 0.35) * (empWake * 0.20);
      col += p2Emerald * (warnBeat * (0.20 + 0.75 * triLine) + crackle * 0.72);
      col += impactCol * impactEnergy * 0.95;

      col *= outerFade * emptyDim * vicDim;

      float alpha = clamp(length(col) * 0.82, 0.0, 0.82);
      if (alpha < 0.004) discard;
      gl_FragColor = vec4(col, alpha);
    }
  `;

  const geo = new THREE.CircleGeometry(23.8, 72);
  geo.rotateX(-Math.PI / 2);

  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'prism-floor-circuit-inlay';
  mesh.position.y = ARENA_CONSTANTS.Y_INLAY;
  mesh.renderOrder = 1;
  return { mesh, uniforms, dispose: () => { geo.dispose(); mat.dispose(); } };
}

// ---------------------------------------------------------------------------
// EQUILATERAL TRIANGULAR OBSIDIAN MARBLE FLOOR (InstancedMesh, 1 draw call!)
// ---------------------------------------------------------------------------

function createTriangularTileGeometry(side = FLOOR_TRI_SIDE, thickness = 0.16) {
  const s = side * 0.972; // slight 2.8% chamfer seam reveals glowing sub-layer!
  const h = s * Math.sqrt(3) * 0.5;
  const half = s * 0.5;

  // Triangle centered at its centroid (0, 0) in 2D shape space, apex pointing +Y in shape
  // After rotateX(Math.PI/2), +Y in shape maps to +Z; so apex pointing -Y in shape maps to -Z (North)!
  const shape = new THREE.Shape();
  shape.moveTo(0, - (2 / 3) * h);
  shape.lineTo(-half, (1 / 3) * h);
  shape.lineTo(half, (1 / 3) * h);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.022,
    bevelSegments: 1,
  });

  // Orient so top flat face sits flush at Y = 0 and extrudes downward to -thickness
  geo.rotateX(Math.PI / 2);
  geo.translate(0, -0.018, 0);
  geo.computeVertexNormals();
  // The bevel is two centimetres wide, less than a picture point from a few metres on. At its full slope it caught the lamps
  // as a row of white dots that ran along every seam when the camera moved. Its light now leans only a little.
  const n = geo.attributes.normal;
  const v = new THREE.Vector3();
  for (let i = 0; i < n.count; i++) {
    const y = n.getY(i);
    if (y < 0.2 || y > 0.98) continue;
    v.set(n.getX(i) * 0.25, y * 0.25 + 0.75, n.getZ(i) * 0.25).normalize();
    n.setXYZ(i, v.x, v.y, v.z);
  }
  return geo;
}

// ---------------------------------------------------------------------------
// ARENA MANAGER CLASS
// ---------------------------------------------------------------------------

export class ArenaManager {
  /**
   * @param {object} opts
   * @param {THREE.Scene} opts.scene
   * @param {THREE.WebGLRenderer|null} [opts.renderer]
   * @param {object|null} [opts.bus]  // EventBus from src/contracts/events.js
   * @param {object|null} [opts.materials] // optional pre-loaded @74 materials
   * @param {object|null} [opts.inworldGraphics] // optional pre-loaded @81 inworldGraphics
   */
  constructor(opts = {}) {
    this.scene = opts.scene || null;
    const rawRenderer = opts.renderer || null;
    this.renderer = rawRenderer?.webgl || rawRenderer?.renderer || rawRenderer || null;
    // What lies on the floor is drawn from the bottom up, in one order that the camera can't change
    this.renderer?.setTransparentSort?.(floorFirst(this.renderer));
    this.bus = opts.bus || null;
    this._providedMaterials = opts.materials || null;
    this._providedInworldGraphics = opts.inworldGraphics || null;
    this._availableFiles = Array.isArray(opts.availableFiles) ? new Set(opts.availableFiles) : null;
    this._createLights = opts.createLights !== undefined ? Boolean(opts.createLights) : 'auto';

    this.root = new THREE.Group();
    this.root.name = 'prism-penthouse-arena';

    this.coreGroup = new THREE.Group();
    this.coreGroup.name = 'prism-penthouse-core';
    this.root.add(this.coreGroup);

    this.zonesGroup = new THREE.Group();
    this.zonesGroup.name = 'prism-penthouse-zones';
    this.root.add(this.zonesGroup);

    this.materials = null;
    this._fallbackMaterials = null;
    this._lightingRig = null;
    this.inworldGraphics = null;

    /** @type {Map<string, any>} */
    this.zones = new Map();
    this.zoneErrors = [];
    this.loadedZoneIds = [];
    this.destructibleBindings = new Map(); // propId -> { zone, spec }
    this.anchors = { ...ARENA_ANCHORS };

    // Pure-sim mirror state (keeps destruction telemetry even if sim runs externally)
    this.simArena = createArenaSimState(1);

    // Runtime visual state
    this.state = {
      elapsed: 0,
      phase: 1,
      targetPhaseProgress: 0,
      phaseProgress: 0,
      skylightOpen: 0,
      defeatedCount: 0,
      totalEmployees: 10,
      runNumber: 1,
      victoryProgress: 0,
      defeatProgress: 0,
      mode: 'combat',
      bossPos: { x: 0, y: 0, z: -6 },
      bossHpRatio: 1,
      empPos: { x: 0, y: 0, z: 8 },
      empHpRatio: 1,
      empId: null,
      empName: '',
      shakeIntensity: 0,
      stockPrice: 420.69,
    };

    // Core visual refs
    this._floorTilesMesh = null;
    this._floorCells = [];
    this._floorTileSeeds = [];
    this._floorTileNeedsUpdate = true;
    this._circuitInlay = null;
    this._abyssGroup = null;
    this._abyssRings = [];
    this._abyssCore = null;
    this._columnStripMat = null;
    this._coveStripMat = null;
    this._columnWashUniforms = null;
    this._p2ShardsMesh = null;
    this._p2ShardSeeds = [];
    this._wallShieldMesh = null;
    this._wallShieldUniforms = null;
    this._wallShieldTimer = 0;
    this._jumbotronExternal = null;
    this._pendingBroadcastTex = null;
    this._impactCursor = 0;
    this._impactHistory = [];
    this._busUnsubs = [];
    this._disposables = [];
    this._initialized = false;
  }

  /**
   * Async initialization: loads @74 materials, @81 inworld graphics, builds the
   * Prism Penthouse core architecture, and fault-tolerantly mounts all 7 zones.
   */
  async init() {
    if (this._initialized) return this;
    this._initialized = true;

    if (this.scene && !this.root.parent) {
      this.scene.add(this.root);
    }

    // 0. Optionally load src/manifest.json in browser so WIP modules never cause 404 console errors
    if (!this._availableFiles && typeof fetch === 'function' && typeof window !== 'undefined') {
      try {
        const manifestUrl = new URL('../manifest.json', import.meta.url);
        const resp = await fetch(manifestUrl, { cache: 'no-store' });
        if (resp.ok) {
          const manifest = await resp.json();
          if (Array.isArray(manifest?.files)) {
            this._availableFiles = new Set(manifest.files);
          }
        }
      } catch (_) {
        // Manifest optional — fallback to direct import
      }
    }

    // 1. Load @74 materials & lighting suite (with AAA procedural fallback)
    this._fallbackMaterials = createFallbackMaterials(this.renderer);
    let rawMaterials = this._providedMaterials;
    let materialsMod = null;
    if (!rawMaterials) {
      try {
        materialsMod = await import('./materials.js');
        if (typeof materialsMod.getArenaMaterials === 'function') {
          rawMaterials = materialsMod.getArenaMaterials(THREE, this.renderer);
        } else if (typeof materialsMod.createArenaMaterials === 'function') {
          rawMaterials = materialsMod.createArenaMaterials(THREE, this.renderer);
        } else if (materialsMod.default && typeof materialsMod.default === 'function') {
          rawMaterials = materialsMod.default(THREE, this.renderer);
        }
      } catch (err) {
        this._recordError('materials.js', err);
      }
    }

    this.materials = normalizeMaterialsSuite(rawMaterials, this._fallbackMaterials);
    this._materialsMod = materialsMod;

    // Apply PMREM environment map & arena lighting rig
    this._setupEnvironmentAndLighting();

    // 2. Optional @81 inworld-graphics module (for all screens, charts, badges, displays)
    this.inworldGraphics = this._providedInworldGraphics;
    if (!this.inworldGraphics && this._hasModuleFile('ui/inworld-graphics.js')) {
      try {
        this.inworldGraphics = await import('../ui/inworld-graphics.js');
      } catch (_) {
        this.inworldGraphics = null;
      }
    }

    // 3. Build Core Prism Penthouse Architecture (floor tiles, circuit shader, P2 abyss, glass/titanium shell)
    this._buildPenthouseCore();

    // 4. Fault-tolerantly load all 7 Arena Zones in parallel
    await this._loadAllZones();

    // 5. Optional @2 standalone 3D Jumbotron Wall (ONLY if Zone 01 didn't already mount one)
    await this._maybeLoadExternalJumbotron();

    // 6. Bind EventBus if provided at construction
    if (this.bus) {
      this.bindEventBus(this.bus);
    }

    // Apply pending broadcast texture if already provided before init completed
    if (this._pendingBroadcastTex) {
      this.setBroadcastTexture(this._pendingBroadcastTex);
    }

    return this;
  }

  _hasModuleFile(srcRelPath) {
    if (!this._availableFiles) return true;
    return this._availableFiles.has(srcRelPath);
  }

  _sceneHasDirectionalLight() {
    if (!this.scene) return false;
    let found = false;
    this.scene.traverse((obj) => {
      if (obj && obj.isDirectionalLight) found = true;
    });
    return found;
  }

  _setupEnvironmentAndLighting() {
    if (!this.scene) return;
    try {
      const m = this.materials;
      const mod = this._materialsMod;

      // Avoid regenerating PMREM env map if @12 renderer already attached one
      if (!this.scene.environment) {
        if (typeof m.applyEnvironment === 'function') {
          m.applyEnvironment(this.scene, this.renderer);
        } else if (mod && typeof mod.createPenthouseEnvMap === 'function' && this.renderer) {
          const env = mod.createPenthouseEnvMap(this.renderer, 1);
          if (env) this.scene.environment = env.texture || env;
        } else if (this._fallbackMaterials) {
          this._fallbackMaterials.applyEnvironment(this.scene, this.renderer);
        }
      }

      // Avoid double-lighting / double shadow maps when @12 src/core/renderer.js already owns the key/rim rig!
      const shouldCreateLights =
        this._createLights === true ||
        (this._createLights === 'auto' && !this._sceneHasDirectionalLight());

      if (shouldCreateLights) {
        if (typeof m.createLightRig === 'function') {
          this._lightingRig = m.createLightRig(this.scene, { renderer: this.renderer });
        } else if (mod && typeof mod.createArenaLightingRig === 'function') {
          this._lightingRig = mod.createArenaLightingRig(this.scene, this.renderer);
        } else if (this._fallbackMaterials) {
          this._lightingRig = this._fallbackMaterials.createLightRig(this.scene);
        }
      }

      // Subtle atmospheric depth fog so skyline vista reads with rich dark-luxury depth
      if (!this.scene.fog) {
        this.scene.fog = new THREE.FogExp2(0x090d14, 0.0042);
      }
    } catch (err) {
      this._recordError('lighting-rig', err);
    }
  }

  // -------------------------------------------------------------------------
  // CORE PENTHOUSE ARCHITECTURE BUILDERS
  // -------------------------------------------------------------------------

  _buildPenthouseCore() {
    this._buildSubFloorAbyss();
    this._buildTriangularMarbleFloor();
    this._buildFloorCircuitInlay();
    this._buildPerimeterPenthouseShell();
    this._buildPhase2FloatingShards();
    this._buildPerimeterImpactShield();
  }

  _buildSubFloorAbyss() {
    const abyss = new THREE.Group();
    abyss.name = 'p2-server-core-abyss';

    // Deep obsidian floor pit + concentric liquid-cooled emerald energy rings (merged into 1 InstancedMesh!)
    const pitGeo = new THREE.CylinderGeometry(FLOOR_RADIUS, FLOOR_RADIUS, 0.4, 24);
    const pitMat = new THREE.MeshBasicMaterial({ color: 0x04080a });
    const pit = new THREE.Mesh(pitGeo, pitMat);
    pit.position.y = -ARENA_CONSTANTS.ABYSS_DEPTH;
    abyss.add(pit);
    this._disposables.push(pitGeo, pitMat);

    // 4 concentric liquid-cooled glowing emerald energy rings in 1 single InstancedMesh (1 DC instead of 4!)
    const ringRadii = [5.2, 11.4, 17.6, 22.0];
    const rGeo = new THREE.TorusGeometry(1.0, 0.018, 8, 48);
    rGeo.rotateX(Math.PI / 2);
    const rMat = new THREE.MeshStandardMaterial({
      color: 0x051a0c,
      emissive: 0x26e868,
      emissiveIntensity: 1.6,
      roughness: 0.2,
      metalness: 0.4,
    });
    const ringInst = new THREE.InstancedMesh(rGeo, rMat, ringRadii.length);
    ringInst.name = 'p2-abyss-coolant-rings';
    for (let i = 0; i < ringRadii.length; i++) {
      const r = ringRadii[i];
      _dummy.position.set(0, -1.6 - i * 0.35, 0);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(r, 8.5, r);
      _dummy.updateMatrix();
      ringInst.setMatrixAt(i, _dummy.matrix);
      _tmpColor.setHex(i % 2 === 0 ? 0x4cff1a : 0x00f0a8);
      ringInst.setColorAt(i, _tmpColor);
    }
    ringInst.instanceMatrix.needsUpdate = true;
    if (ringInst.instanceColor) ringInst.instanceColor.needsUpdate = true;
    abyss.add(ringInst);
    this._abyssRings = [ringInst];
    this._disposables.push(rGeo, rMat);

    // 6 radiating liquid-cooled silicon bus conduits under the floor (1 InstancedMesh)
    const busGeo = new THREE.BoxGeometry(0.45, 0.18, 22.0);
    const busMat = new THREE.MeshStandardMaterial({
      color: 0x1a120a,
      emissive: 0x20a840,
      emissiveIntensity: 0.2,
      roughness: 0.3,
      metalness: 0.85,
    });
    const busInst = new THREE.InstancedMesh(busGeo, busMat, 6);
    for (let i = 0; i < 6; i++) {
      const ang = (i * Math.PI) / 3;
      _dummy.position.set(Math.sin(ang) * 11.0, -1.1, Math.cos(ang) * 11.0);
      _dummy.rotation.set(0, ang, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      busInst.setMatrixAt(i, _dummy.matrix);
    }
    busInst.instanceMatrix.needsUpdate = true;
    abyss.add(busInst);
    this._abyssBusMat = busMat;
    this._disposables.push(busGeo, busMat);

    // Central hexagonal reactor core beneath (0, 0, 0)
    const coreGeo = new THREE.CylinderGeometry(2.6, 3.4, 2.2, 6);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x07180c,
      emissive: 0x4cff1a,
      emissiveIntensity: 0.25,
      roughness: 0.18,
      metalness: 0.6,
    });
    const core = new THREE.Mesh(coreGeo, coreMat);
    core.position.y = -2.2;
    abyss.add(core);
    this._abyssCore = core;
    this._disposables.push(coreGeo, coreMat);

    // Hidden in Phase 1 (floor is flush!) -> 0 draw calls in Phase 1; ignites smoothly in Phase 2!
    abyss.visible = false;
    this._abyssGroup = abyss;
    this.coreGroup.add(abyss);
  }

  _buildTriangularMarbleFloor() {
    // Sub-floor dark mirror backing directly beneath the inner combat arena (zero light-leak gaps in P1)
    const underGeo = new THREE.CircleGeometry(FLOOR_RADIUS, 36);
    underGeo.rotateX(-Math.PI / 2);
    const underMat = new THREE.MeshStandardMaterial({
      color: 0x070a0e,
      emissive: 0x0b2812,
      emissiveIntensity: 0.18,
      roughness: 0.25,
      metalness: 0.5,
    });
    const underMesh = new THREE.Mesh(underGeo, underMat);
    underMesh.position.y = -0.17;
    underMesh.receiveShadow = true;
    this._underFloorMat = underMat;
    this.coreGroup.add(underMesh);
    this._disposables.push(underGeo, underMat);

    // Instanced chamfered equilateral triangular obsidian marble floor tiles
    const cells = getFloorTriangles(FLOOR_RADIUS - 0.6);
    this._floorCells = cells;
    this._floorTileSeeds = cells.map((c, idx) => {
      const h = Math.sin(idx * 12.9898 + c.col * 78.233 + c.row * 37.719) * 43758.5453;
      return h - Math.floor(h);
    });

    const tileGeo = createTriangularTileGeometry(FLOOR_TRI_SIDE, 0.16);
    // Calibrate Nero Marquina dark-luxury honed obsidian marble so speculars pop cleanly
    // without flooding the floor in neon-green bounce wash (keeps P1/P2 silhouettes & telegraphs crystal-clear!)
    const baseMat = this.materials.obsidianMarble || this.materials.obsidianFloorTile;
    const tileMat = baseMat.clone();
    tileMat.vertexColors = false;
    tileMat.color.setHex(0x0d1016);
    tileMat.roughness = 0.38;
    tileMat.metalness = 0.14;
    tileMat.envMapIntensity = 0.48;
    if (tileMat.emissive) tileMat.emissiveIntensity = 0;

    const inst = new THREE.InstancedMesh(tileGeo, tileMat, cells.length);
    inst.name = 'prism-triangular-floor-tiles';
    inst.receiveShadow = true;
    inst.castShadow = false;

    // Subtle hand-laid Nero Marquina marble brightness variation per tile
    for (let i = 0; i < cells.length; i++) {
      const seed = this._floorTileSeeds[i];
      const v = 0.68 + seed * 0.24;
      _tmpColor.setRGB(v * 0.92, v * 0.95, v);
      inst.setColorAt(i, _tmpColor);
    }
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;

    this._floorTilesMesh = inst;
    this._updateFloorTileMatrices(0, 0);
    this.coreGroup.add(inst);
    this._disposables.push(tileGeo, tileMat);
  }

  _updateFloorTileMatrices(phaseProgress, elapsed) {
    const inst = this._floorTilesMesh;
    if (!inst) return;
    const cells = this._floorCells;
    const seeds = this._floorTileSeeds;
    const hasImpact = this._impactHistory.length > 0;

    for (let i = 0; i < cells.length; i++) {
      const cell = cells[i];
      const seed = seeds[i];
      let y = 0;
      let tiltX = 0;
      let tiltZ = 0;
      let scale = 1.0;

      // Phase 2 dramatic floor separation on the outer ring (R = 13.5..23.5m)
      // Center combat circle (R < 13.5m) stays rock-flat so combat footing is 100% readable!
      if (phaseProgress > 0.005 && cell.dist > 13.2) {
        const outerFactor = THREE.MathUtils.smoothstep(cell.dist, 13.2, 18.8) * phaseProgress;
        const wave = Math.sin(elapsed * (1.2 + seed * 0.9) + cell.dist * 0.45 + seed * 6.283);
        // The slabs SINK, they never rise: every warning ring and floor mark lies 1 to 8 cm above y = 0, and a slab
        // that rises through it cuts it into triangles that change with every picture (that was the flickering).
        // That holds for the corners of a tilted slab too: they reach 3.6 cm up and down from its middle, so the middle
        // stays between -4.4 cm and -13 cm. The floor underneath (-0.17) never shows on top.
        y -= outerFactor * (0.066 + 0.02 * seed + 0.022 * wave);
        tiltX = outerFactor * Math.sin(elapsed * 0.9 + seed * 5.1) * 0.015;
        tiltZ = outerFactor * Math.cos(elapsed * 1.1 + seed * 3.7) * 0.015;
        scale = 1.0 - outerFactor * 0.07; // widens glowing abyss seams!
      }

      // Subtle tactile floor tile ripple on heavy combat slams
      if (hasImpact) {
        for (let k = 0; k < this._impactHistory.length; k++) {
          const imp = this._impactHistory[k];
          const age = elapsed - imp.time;
          if (age < 0 || age > 0.85) continue;
          const dist = Math.hypot(cell.cx - imp.x, cell.cz - imp.z);
          const waveR = age * 15.0;
          const delta = Math.abs(dist - waveR);
          if (delta < 2.2) {
            const amp = (1 - delta / 2.2) * (1 - age / 0.85) * Math.min(0.1, 0.04 * imp.power);
            y -= Math.sin((1 - delta / 2.2) * Math.PI) * amp; // pressed down, never up through the marks
          }
        }
      }

      _dummy.position.set(cell.cx, Math.max(y, -0.13), cell.cz);
      _dummy.rotation.set(tiltX, cell.pointsNorth ? 0 : Math.PI, tiltZ);
      _dummy.scale.set(scale, 1, scale);
      _dummy.updateMatrix();
      inst.setMatrixAt(i, _dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
  }

  _buildFloorCircuitInlay() {
    this._circuitInlay = createFloorCircuitInlayMesh();
    this.coreGroup.add(this._circuitInlay.mesh);
    this._disposables.push(this._circuitInlay);
  }

  _buildPerimeterPenthouseShell() {
    const shell = new THREE.Group();
    shell.name = 'penthouse-perimeter-shell';

    const sides = 12;
    const R = GLASS_WALL_RADIUS; // 24.0m
    const H = CEILING_HEIGHT;    // 14.0m
    const titaniumMat = this.materials.brushedTitanium;
    const darkMetalMat = this.materials.darkTitanium || this.materials.anodizedObsidian;
    const glassMat = this.materials.architecturalGlass;

    // Reactive architectural LED materials (warm amber P1 -> emerald P2 -> dim on victory)
    this._columnStripMat = new THREE.MeshStandardMaterial({
      color: 0x1a1510,
      emissive: 0xffb56b,
      emissiveIntensity: 1.4,
      roughness: 0.2,
      metalness: 0.3,
    });
    this._coveStripMat = new THREE.MeshStandardMaterial({
      color: 0x1a1510,
      emissive: 0xffb56b,
      emissiveIntensity: 1.15,
      roughness: 0.25,
      metalness: 0.2,
    });
    this._disposables.push(this._columnStripMat, this._coveStripMat);

    // Compute 12 perimeter column positions (skip North Jumbotron center & West Elevator door)
    const columnMatrices = [];
    const stripMatrices = [];
    const braceMatrices = [];
    const glassMatrices = [];
    const curbMatrices = [];
    const coveMatrices = [];

    const segWidth = 2 * R * Math.sin(Math.PI / sides);

    for (let i = 0; i < sides; i++) {
      // Vertex angle: 0 = South (+Z), PI = North (-Z), -PI/2 = West (-X), +PI/2 = East (+X)
      const ang = (i / sides) * Math.PI * 2;
      const nextAng = ((i + 1) / sides) * Math.PI * 2;
      const midAng = (ang + nextAng) * 0.5;

      const vx = Math.sin(ang) * R;
      const vz = Math.cos(ang) * R;

      // Keep all 4 cardinal hero bays unobstructed (North Jumbotron, East GPU Oven,
      // South Boardroom Stage, West Glass Elevator) so the 8 diagonal columns
      // (30/60/120/150/210/240/300/330 deg) frame every zone like grand pilasters!
      const inNorthJumbotronCol = Math.abs(vx) < 9.5 && vz < -18.0;
      const inWestElevatorCol = vx < -19.0 && Math.abs(vz) < 4.2;
      const inEastOvenCol = vx > 19.0 && Math.abs(vz) < 4.2;
      const inSouthBoardroomCol = vz > 19.0 && Math.abs(vx) < 4.2;

      if (!inNorthJumbotronCol && !inWestElevatorCol && !inEastOvenCol && !inSouthBoardroomCol) {
        // Tapered angled structural titanium column
        _dummy.position.set(vx, H * 0.5, vz);
        _dummy.rotation.set(0, ang, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        columnMatrices.push(_dummy.matrix.clone());

        // Recessed inner vertical LED light rib facing arena center
        const ix = Math.sin(ang) * (R - 0.34);
        const iz = Math.cos(ang) * (R - 0.34);
        _dummy.position.set(ix, H * 0.5, iz);
        _dummy.rotation.set(0, ang, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        stripMatrices.push(_dummy.matrix.clone());
      }

      // Segment midpoint (for glass wall panel, floor curb, cove light strip, diagonal prism braces)
      const mx = Math.sin(midAng) * (R * Math.cos(Math.PI / sides));
      const mz = Math.cos(midAng) * (R * Math.cos(Math.PI / sides));

      const isNorthJumbotronBay = Math.abs(mx) < 10.5 && mz < -17.5;
      const isWestElevatorBay = mx < -18.5 && Math.abs(mz) < 5.5;

      // Floor perimeter obsidian plinth curb & cove LED strip (skip West elevator threshold)
      if (!isWestElevatorBay) {
        _dummy.position.set(mx, 0.11, mz);
        _dummy.rotation.set(0, midAng, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        curbMatrices.push(_dummy.matrix.clone());

        const cmx = Math.sin(midAng) * (R * Math.cos(Math.PI / sides) - 0.36);
        const cmz = Math.cos(midAng) * (R * Math.cos(Math.PI / sides) - 0.36);
        _dummy.position.set(cmx, 0.18, cmz);
        _dummy.rotation.set(0, midAng, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        coveMatrices.push(_dummy.matrix.clone());
      }

      // Smoked architectural glass curtain wall & diagonal architectural truss (skip North Jumbotron & West Elevator)
      if (!isNorthJumbotronBay && !isWestElevatorBay) {
        _dummy.position.set(mx, H * 0.5, mz);
        _dummy.rotation.set(0, midAng, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        glassMatrices.push(_dummy.matrix.clone());

        // Subtle high-rise structural transom beam at Y = 9.4m
        _dummy.position.set(mx, 9.4, mz);
        _dummy.rotation.set(0, midAng, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        braceMatrices.push(_dummy.matrix.clone());
      }
    }

    // 1. Structural columns InstancedMesh (1 draw call; no shadow cast at R=24m perimeter saves shadow pass!)
    if (columnMatrices.length > 0) {
      const colGeo = new THREE.BoxGeometry(0.55, H, 0.72);
      const colInst = new THREE.InstancedMesh(colGeo, titaniumMat, columnMatrices.length);
      colInst.name = 'penthouse-columns';
      colInst.castShadow = false;
      colInst.receiveShadow = true;
      columnMatrices.forEach((mat, i) => colInst.setMatrixAt(i, mat));
      colInst.instanceMatrix.needsUpdate = true;
      shell.add(colInst);
      this._disposables.push(colGeo);
    }

    // 2. Column LED light ribs + Grazing Architectural Uplight Washes (2 draw calls, 0 real lights!)
    if (stripMatrices.length > 0) {
      const stripGeo = new THREE.BoxGeometry(0.08, H - 0.8, 0.06);
      const stripInst = new THREE.InstancedMesh(stripGeo, this._columnStripMat, stripMatrices.length);
      stripInst.name = 'penthouse-column-leds';
      stripMatrices.forEach((mat, i) => stripInst.setMatrixAt(i, mat));
      stripInst.instanceMatrix.needsUpdate = true;
      shell.add(stripInst);
      this._disposables.push(stripGeo);

      // Soft additive architectural grazing uplight curtains climbing each column
      const washUniforms = {
        uTime: { value: 0 },
        uPhase: { value: 0 },
        uDefeatedRatio: { value: 0 },
        uVictory: { value: 0 },
      };
      const washGeo = new THREE.PlaneGeometry(1.75, H - 1.2);
      const washMat = new THREE.ShaderMaterial({
        uniforms: washUniforms,
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          varying float vInstNorm;
          void main() {
            vUv = uv;
            vInstNorm = float(gl_InstanceID) / 10.0;
            vec4 worldPos = modelMatrix * instanceMatrix * vec4(position, 1.0);
            gl_Position = projectionMatrix * viewMatrix * worldPos;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform float uPhase;
          uniform float uDefeatedRatio;
          uniform float uVictory;
          varying vec2 vUv;
          varying float vInstNorm;
          void main() {
            float horiz = exp(-pow((vUv.x - 0.5) * 4.2, 2.0));
            float vert = pow(1.0 - vUv.y, 1.55) * smoothstep(0.0, 0.08, vUv.y);
            // Columns progressively power down as employees are defeated (keeps P2 surging!)
            float alive = mix(smoothstep(uDefeatedRatio - 0.14, uDefeatedRatio + 0.06, vInstNorm), 1.0, uPhase);
            float pulse = 0.88 + 0.14 * sin(uTime * 3.2 + vUv.y * 5.0 + vInstNorm * 6.283);
            vec3 p1Amber = vec3(1.0, 0.69, 0.36);
            vec3 p2Em    = mix(vec3(0.28, 1.0, 0.14), vec3(0.0, 0.94, 0.68), vUv.y);
            vec3 col = mix(p1Amber, p2Em, uPhase) * horiz * vert * pulse * (0.28 + 0.42 * uPhase);
            col *= mix(0.18, 1.0, alive) * (1.0 - uVictory * 0.85);
            float a = clamp(length(col) * 0.85, 0.0, 0.65);
            if (a < 0.004) discard;
            gl_FragColor = vec4(col, a);
          }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      });
      const washInst = new THREE.InstancedMesh(washGeo, washMat, stripMatrices.length);
      washInst.name = 'penthouse-column-uplight-washes';
      stripMatrices.forEach((mat, i) => washInst.setMatrixAt(i, mat));
      washInst.instanceMatrix.needsUpdate = true;
      washInst.renderOrder = 2;
      shell.add(washInst);
      this._columnWashUniforms = washUniforms;
      this._disposables.push(washGeo, washMat);
    }

    // 3. Floor curb plinth InstancedMesh (1 draw call)
    if (curbMatrices.length > 0) {
      const curbGeo = new THREE.BoxGeometry(segWidth + 0.4, 0.22, 0.8);
      const curbInst = new THREE.InstancedMesh(curbGeo, darkMetalMat, curbMatrices.length);
      curbInst.name = 'penthouse-perimeter-curb';
      curbInst.receiveShadow = true;
      curbMatrices.forEach((mat, i) => curbInst.setMatrixAt(i, mat));
      curbInst.instanceMatrix.needsUpdate = true;
      shell.add(curbInst);
      this._disposables.push(curbGeo);
    }

    // 4. Cove LED strips InstancedMesh (1 draw call)
    if (coveMatrices.length > 0) {
      const coveGeo = new THREE.BoxGeometry(segWidth - 0.5, 0.05, 0.06);
      const coveInst = new THREE.InstancedMesh(coveGeo, this._coveStripMat, coveMatrices.length);
      coveInst.name = 'penthouse-cove-leds';
      coveMatrices.forEach((mat, i) => coveInst.setMatrixAt(i, mat));
      coveInst.instanceMatrix.needsUpdate = true;
      shell.add(coveInst);
      this._disposables.push(coveGeo);
    }

    // 5. High-rise transom beams InstancedMesh (1 draw call)
    if (braceMatrices.length > 0) {
      const braceGeo = new THREE.BoxGeometry(segWidth + 0.1, 0.22, 0.34);
      const braceInst = new THREE.InstancedMesh(braceGeo, darkMetalMat, braceMatrices.length);
      braceInst.name = 'penthouse-transoms';
      braceMatrices.forEach((mat, i) => braceInst.setMatrixAt(i, mat));
      braceInst.instanceMatrix.needsUpdate = true;
      shell.add(braceInst);
      this._disposables.push(braceGeo);
    }

    // 6. Panoramic smoked glass curtain wall InstancedMesh (1 draw call)
    if (glassMatrices.length > 0) {
      const glassGeo = new THREE.PlaneGeometry(segWidth - 0.2, H - 0.4);
      const glassInst = new THREE.InstancedMesh(glassGeo, glassMat, glassMatrices.length);
      glassInst.name = 'penthouse-curtain-glass';
      glassMatrices.forEach((mat, i) => glassInst.setMatrixAt(i, mat));
      glassInst.instanceMatrix.needsUpdate = true;
      shell.add(glassInst);
      this._disposables.push(glassGeo);
    }

    // 7. Continuous upper architectural crown ring tying walls to @71 ceiling soffit (1 draw call)
    const crownGeo = new THREE.TorusGeometry(R - 0.15, 0.36, 8, sides);
    crownGeo.rotateX(Math.PI / 2);
    crownGeo.rotateY(Math.PI / sides);
    const crown = new THREE.Mesh(crownGeo, darkMetalMat);
    crown.position.y = H - 0.25;
    crown.name = 'penthouse-upper-crown';
    shell.add(crown);
    this._disposables.push(crownGeo);

    this.coreGroup.add(shell);
  }

  /**
   * Phase 2 zero-gravity orbiting obsidian & emerald-veined monolith shards
   * around the outer perimeter (R=18.8..22.6m, strictly outside clean combat circle
   * & North Jumbotron sightline). Hidden in Phase 1 (0 draw calls in P1!).
   */
  _buildPhase2FloatingShards() {
    const shardCount = 42;
    const shardGeo = new THREE.OctahedronGeometry(0.55, 0);
    // Elongate into dramatic architectural monolith crystal slivers
    shardGeo.scale(0.58, 1.95, 0.42);
    const shardMat = new THREE.MeshStandardMaterial({
      color: 0x0c1318,
      emissive: 0x1ee860,
      emissiveIntensity: 0.9,
      roughness: 0.22,
      metalness: 0.82,
      envMapIntensity: 1.5,
    });
    const inst = new THREE.InstancedMesh(shardGeo, shardMat, shardCount);
    inst.name = 'p2-floating-obsidian-shards';
    inst.visible = false;

    this._p2ShardSeeds = [];
    for (let i = 0; i < shardCount; i++) {
      // Distribute around 360 deg, skipping direct North Jumbotron center (-28..+28 deg around -Z)
      let ang = (i / shardCount) * Math.PI * 2;
      const vx = Math.sin(ang);
      const vz = Math.cos(ang);
      if (vz < -0.82 && Math.abs(vx) < 0.48) {
        ang += Math.PI * 0.45;
      }
      const h1 = Math.sin(i * 19.37 + 1.1) * 43758.5453;
      const r1 = h1 - Math.floor(h1);
      const h2 = Math.sin(i * 47.11 + 3.7) * 29173.1234;
      const r2 = h2 - Math.floor(h2);

      this._p2ShardSeeds.push({
        baseAngle: ang,
        radius: 18.8 + r1 * 3.4,
        targetY: 2.2 + r2 * 7.6,
        orbitSpeed: (i % 2 === 0 ? 1 : -1) * (0.06 + r1 * 0.09),
        bobPhase: r2 * Math.PI * 2,
        spinSpeed: 0.4 + r1 * 0.9,
        scale: 0.55 + r2 * 0.95,
      });

      _tmpColor.setHex(i % 4 === 0 ? 0x20f088 : i % 3 === 0 ? 0x1e2832 : 0x10161e);
      inst.setColorAt(i, _tmpColor);
    }
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;

    this._p2ShardsMesh = inst;
    this.coreGroup.add(inst);
    this._disposables.push(shardGeo, shardMat);
  }

  /**
   * Diegetic Holographic Perimeter Impact Shield (at R = ARENA_WALL_RADIUS = 17.6m).
   * Flares cleanly at the exact azimuth of a wall impact or heavy edge slam with a
   * hexagonal hard-light ripple, then hides completely (0 draw calls when idle!).
   */
  _buildPerimeterImpactShield() {
    const arcLen = Math.PI * 0.24; // ~43-degree curved hard-light arc
    const geo = new THREE.CylinderGeometry(
      ARENA_WALL_RADIUS,
      ARENA_WALL_RADIUS,
      4.4,
      24,
      1,
      true,
      -arcLen * 0.5,
      arcLen
    );
    const uniforms = {
      uTime: { value: 0 },
      uIntensity: { value: 0 },
      uPhase: { value: 0 },
      uColor: { value: new THREE.Color(0x4cff1a) },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uIntensity;
        uniform float uPhase;
        uniform vec3 uColor;
        varying vec2 vUv;

        // Crisp procedural triangular/hex grid for Verdant hard-light barrier
        float prismGrid(vec2 uv) {
          vec2 p = uv * vec2(14.0, 6.0);
          float d0 = abs(fract(p.y) - 0.5);
          float d1 = abs(fract(p.x * 0.866 + p.y * 0.5) - 0.5);
          float d2 = abs(fract(-p.x * 0.866 + p.y * 0.5) - 0.5);
          float e = min(d0, min(d1, d2));
          return 1.0 - smoothstep(0.03, 0.10, e);
        }

        void main() {
          vec2 d = (vUv - vec2(0.5, 0.35)) * vec2(2.2, 2.0);
          float rad = length(d);
          float ripple = exp(-abs(rad - (1.0 - uIntensity) * 1.35) * 6.5);
          float core = exp(-rad * rad * 2.6);
          float edgeFade = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x)
                         * smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
          float grid = prismGrid(vUv + vec2(0.0, uTime * 0.35));
          float energy = (core * 0.55 + ripple * 0.95) * (0.35 + 1.15 * grid) * edgeFade * uIntensity;
          if (energy < 0.008) discard;
          vec3 col = mix(uColor, vec3(0.02, 0.96, 0.72), uPhase * 0.45) * (1.1 + 0.8 * ripple);
          gl_FragColor = vec4(col * energy, clamp(energy * 0.9, 0.0, 0.85));
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = 'prism-perimeter-impact-shield';
    mesh.position.y = 2.25;
    mesh.visible = false;
    mesh.renderOrder = 3;
    this._wallShieldMesh = mesh;
    this._wallShieldUniforms = uniforms;
    this.coreGroup.add(mesh);
    this._disposables.push(geo, mat);
  }

  /** Flares the curved R=17.6m hard-light perimeter barrier at world point (x, z). */
  triggerWallRipple(x, z, colorHex = 0x4cff1a, strength = 1.0) {
    if (!this._wallShieldMesh || !this._wallShieldUniforms) return;
    // CylinderGeometry theta=0 is +Z; atan2(x, z) matches Three.js Y-rotation directly!
    const az = Math.atan2(x || 0, z || 1);
    this._wallShieldMesh.rotation.y = az;
    this._wallShieldMesh.visible = true;
    this._wallShieldTimer = Math.min(1.0, Math.max(this._wallShieldTimer, 0.85 * Math.min(1.4, strength)));
    this._wallShieldUniforms.uColor.value.setHex(colorHex);
    this._wallShieldUniforms.uIntensity.value = Math.min(1.0, strength);
  }

  _updatePhase2FloatingShards(phaseProgress, elapsed, victoryProgress) {
    const inst = this._p2ShardsMesh;
    if (!inst) return;
    const active = phaseProgress > 0.02 && victoryProgress < 0.85;
    inst.visible = active;
    if (!active) return;

    const lift = THREE.MathUtils.smoothstep(phaseProgress, 0.02, 0.95) * (1 - victoryProgress);
    inst.material.emissiveIntensity = (0.65 + 1.35 * lift) * (0.85 + 0.2 * Math.sin(elapsed * 3.6));

    for (let i = 0; i < this._p2ShardSeeds.length; i++) {
      const sd = this._p2ShardSeeds[i];
      const ang = sd.baseAngle + elapsed * sd.orbitSpeed;
      const x = Math.sin(ang) * sd.radius;
      const z = Math.cos(ang) * sd.radius;
      const bob = Math.sin(elapsed * 1.4 + sd.bobPhase) * 0.45;
      const y = THREE.MathUtils.lerp(-1.8, sd.targetY + bob, lift);
      const sc = sd.scale * (0.25 + 0.75 * lift);

      _dummy.position.set(x, y, z);
      _dummy.rotation.set(
        elapsed * sd.spinSpeed * 0.5 + sd.bobPhase,
        ang + elapsed * sd.spinSpeed,
        Math.sin(elapsed * 0.8 + sd.bobPhase) * 0.35
      );
      _dummy.scale.set(sc, sc, sc);
      _dummy.updateMatrix();
      inst.setMatrixAt(i, _dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
  }

  // -------------------------------------------------------------------------
  // FAULT-TOLERANT ZONE LOADER (Supports BOTH createZone(ctx) & ArenaZoneDescriptor!)
  // -------------------------------------------------------------------------

  async _loadAllZones() {
    const layoutApi = {
      ARENA_CONSTANTS,
      ARENA_RADIUS,
      ARENA_WALL_RADIUS,
      FLOOR_RADIUS,
      GLASS_WALL_RADIUS,
      CEILING_HEIGHT,
      FLOOR_TRI_SIDE,
      FLOOR_TRI_HEIGHT,
      ARENA_ANCHORS,
      ZONE_BOUNDS,
      INITIAL_DESTRUCTIBLES,
      getFloorTriangles,
      clampToArena,
    };

    const emit = (eventName, payload) => {
      if (this.bus && typeof this.bus.emit === 'function') {
        this.bus.emit(eventName, payload);
      }
      if (eventName === 'arena:zoneHazard' || eventName === EVENTS.ARENA_INTERACTIVE) {
        this._handleZoneInteractive(payload);
      }
    };

    const ctx = {
      THREE,
      scene: this.scene,
      renderer: this.renderer,
      materials: this.materials,
      inworldGraphics: this.inworldGraphics,
      layout: layoutApi,
      bus: this.bus,
      emit,
      arenaManager: this,
    };

    const results = await Promise.all(
      ZONE_FILES.map(async (entry) => {
        const rel = `arena/zones/${entry.id}.js`;
        if (!this._hasModuleFile(rel)) {
          return { entry, ok: false, skipped: true };
        }
        try {
          const mod = await import(entry.path);
          return { entry, ok: true, mod };
        } catch (err) {
          return { entry, ok: false, err };
        }
      })
    );

    for (const res of results) {
      const { entry } = res;
      if (res.skipped) continue;
      if (!res.ok) {
        const msg = res.err?.message || String(res.err);
        const isMissing = msg.includes('404') || msg.includes('Failed to fetch') || msg.includes('ERR_MODULE_NOT_FOUND');
        if (!isMissing) this._recordError(entry.id, res.err);
        continue;
      }

      try {
        const mod = res.mod;
        let instance = null;

        // Support Pattern A: export function createZone(ctx) / export default function(ctx)
        const factory =
          (typeof mod.createZone === 'function' && mod.createZone) ||
          (typeof mod.default === 'function' && mod.default) ||
          (typeof mod.create === 'function' && mod.create) ||
          (typeof mod.buildZone === 'function' && mod.buildZone);

        if (factory) {
          instance = factory(ctx);
        } else {
          // Support Pattern B: src/contracts/arena.js ArenaZoneDescriptor { id, name, props, buildVisuals(ctx) }
          const desc = mod.default || mod.zone || mod.ZONE;
          if (desc && typeof desc.buildVisuals === 'function') {
            instance = desc.buildVisuals(ctx);
            if (instance && !instance.id) instance.id = desc.id || entry.id;
            if (instance && !instance.destructibles && Array.isArray(desc.props)) {
              instance.destructibles = desc.props;
            }
          }
        }

        if (!instance || !instance.group) {
          this._recordError(entry.id, new Error('Zone returned no THREE.Group'));
          continue;
        }

        const zoneId = entry.id;
        instance.id = zoneId;
        // Perf gate (@97/@12): keep shadow-map pass strictly for hero combat silhouettes
        // (Boss + Chair + Employee + attacks) by disabling castShadow on perimeter zone architecture
        // while preserving receiveShadow for crisp grounding shadows!
        instance.group.traverse((obj) => {
          if (obj && (obj.isMesh || obj.isInstancedMesh)) {
            obj.castShadow = false;
          }
        });
        this.zonesGroup.add(instance.group);
        // Store strictly ONE canonical key per zone in this.zones (getZone() handles underscore aliases!)
        this.zones.set(zoneId, instance);
        this.loadedZoneIds.push(zoneId);

        // Merge custom anchors exposed by zone
        if (instance.anchors && typeof instance.anchors === 'object') {
          Object.assign(this.anchors, instance.anchors);
        }

        // Index destructibles exposed by zone
        const dList = instance.destructibles || instance.props || [];
        if (Array.isArray(dList)) {
          for (const d of dList) {
            if (d && d.id) {
              this.destructibleBindings.set(d.id, { zone: instance, spec: d });
            }
          }
        }
      } catch (err) {
        this._recordError(entry.id, err);
      }
    }
  }

  async _maybeLoadExternalJumbotron() {
    // Mount @2's unified 3D North Jumbotron LED Wall unless Zone 01 explicitly owns it
    const z1 = this.zones.get('zone-01-exec-desk');
    const zone1OwnsJumbotron = Boolean(z1 && z1.hooks?.ownsJumbotron === true);
    if (zone1OwnsJumbotron || !this._hasModuleFile('render/jumbotron-wall.js')) return;

    try {
      const mod = await import('../render/jumbotron-wall.js');
      const factory = mod.createJumbotronWall || mod.default;
      if (typeof factory === 'function') {
        const j = factory({
          broadcastTexture: this._pendingBroadcastTex || null,
          materials: this.materials,
          inworldGraphics: this.inworldGraphics,
        });
        if (j && j.group) {
          this._jumbotronExternal = j;
          this.zonesGroup.add(j.group);
        }
      }
    } catch (_) {
      // Optional module — Zone 01 handles it if present
    }
  }

  // -------------------------------------------------------------------------
  // EVENT BUS BRIDGE (Pure Sim -> Prism Penthouse Visuals & Destruction)
  // -------------------------------------------------------------------------

  bindEventBus(bus) {
    this._unbindEventBus();
    if (!bus || typeof bus.on !== 'function') return;
    this.bus = bus;

    const sub = (ev, fn) => {
      const off = bus.on(ev, fn);
      if (typeof off === 'function') this._busUnsubs.push(off);
    };

    sub(EVENTS.RUN_STARTED, (ev) => {
      this.reset({ keepScars: false, runNumber: ev?.runNumber || 1 });
    });

    sub(EVENTS.WAVE_STARTED, (ev) => {
      // Between employees in the SAME run: return room to Phase 1, KEEP scars & dark desks!
      this.setPhase(1, false);
      this.state.empId = ev?.employee?.id || null;
      this.state.empName = ev?.employee?.name || '';
      this.openElevator(ev?.employee || ev);
      if (this._jumbotronExternal && typeof this._jumbotronExternal.setActiveFighter === 'function') {
        try { this._jumbotronExternal.setActiveFighter(this.state.empId, ev?.employee); } catch (_) {}
      }
      this._forEachZone((z) => {
        if (typeof z.onEmployeeArrive === 'function') z.onEmployeeArrive(ev?.employee || ev);
      });
    });

    sub(EVENTS.WAVE_CLEARED, (ev) => {
      const nextCount = typeof ev?.defeatedCount === 'number'
        ? ev.defeatedCount
        : this.state.defeatedCount + 1;
      this.setDefeatedCount(nextCount, ev?.totalWaves || this.state.totalEmployees);
      if (this._jumbotronExternal && typeof this._jumbotronExternal.markEmployeeDefeated === 'function') {
        try { this._jumbotronExternal.markEmployeeDefeated(ev?.employee?.id || this.state.empId); } catch (_) {}
      }
      this._forEachZone((z) => {
        if (typeof z.onEmployeeDefeated === 'function') {
          z.onEmployeeDefeated(ev?.employee || ev, nextCount);
        }
      });
    });

    sub(EVENTS.EMP_DEAD, (ev) => {
      this.triggerImpact({
        x: ev?.pos?.x || 0,
        y: ev?.pos?.y || 0,
        z: ev?.pos?.z || 0,
        radius: 4.0,
        power: 1.5,
        kind: 'finisher',
      });
    });

    sub(EVENTS.BOSS_PHASE_SHIFT_TRIGGERED, () => {
      this.setPhase(2, false);
    });

    sub(EVENTS.BOSS_PHASE_SHIFT_COMPLETE, () => {
      this.setPhaseProgress(1);
    });

    sub(EVENTS.BOSS_HIT, (ev) => {
      this._forEachZone((z) => {
        if (typeof z.onBossHit === 'function') z.onBossHit(ev?.damage || 0, ev?.pos);
      });
    });

    sub(EVENTS.EMP_HIT, (ev) => {
      if (ev?.pos) {
        this.triggerImpact({
          x: ev.pos.x,
          y: ev.pos.y || 0,
          z: ev.pos.z,
          radius: 2.8,
          power: Math.min(2.0, (ev.damage || 30) / 30),
          kind: 'slash',
          dirX: ev.dir?.x || 0,
          dirZ: ev.dir?.z || 0,
        });
      }
    });

    sub(EVENTS.VFX_BURST, (ev) => {
      if (!ev?.pos) return;
      this.triggerImpact({
        x: ev.pos.x,
        y: ev.pos.y || 0,
        z: ev.pos.z,
        radius: (ev.scale || 1) * 3.0,
        power: ev.scale || 1.0,
        kind: ev.kind || 'slam',
        dirX: ev.dir?.x || 0,
        dirZ: ev.dir?.z || 0,
        quiet: !this._isNewHit(ev.kind, ev.pos.x, ev.pos.z),
      });
    });

    sub(EVENTS.HAZARD_DETONATE, (ev) => {
      if (!ev?.pos) return;
      this.triggerImpact({
        x: ev.pos.x,
        y: 0,
        z: ev.pos.z,
        radius: ev.radius || 4.0,
        power: 1.6,
        kind: ev.kind || 'fire',
      });
    });

    sub(EVENTS.PROP_DAMAGED, (ev) => {
      this._routePropEvent('damaged', ev);
    });

    sub(EVENTS.PROP_DESTROYED, (ev) => {
      this._routePropEvent('destroyed', ev);
    });

    sub(EVENTS.STATE_CHANGED, (ev) => {
      const next = ev?.next || '';
      if (next === 'CINEMATIC_VICTORY' || next === 'VICTORY') {
        this.state.mode = 'victory';
        this.setVictoryMode(1);
      } else if (next === 'CINEMATIC_DEFEAT' || next === 'DEFEAT') {
        this.state.mode = 'defeat';
        this.setDefeatMode(1);
      } else if (next === 'FIGHTING' || next === 'FIGHT') {
        this.state.mode = 'combat';
        this.setVictoryMode(0);
        this.setDefeatMode(0);
      } else if (next === 'MENU') {
        this.state.mode = 'menu';
      }
    });

    // Hank's Building Ops secret boss: floor buffer polishes battle scars mid-fight!
    sub('hank:buffer-sweep', (ev) => {
      this.clearScarsInRadius(ev?.x || 0, ev?.z || 0, ev?.radius || 4.5);
    });
    sub('hazard:clear', (ev) => {
      this.clearScarsInRadius(ev?.x || 0, ev?.z || 0, ev?.radius || 4.5);
    });
  }

  _unbindEventBus() {
    for (const off of this._busUnsubs) {
      try { off(); } catch (_) {}
    }
    this._busUnsubs = [];
  }

  _routePropEvent(type, ev) {
    if (!ev) return;
    const propId = ev.propId || ev.id;
    const binding = propId ? this.destructibleBindings.get(propId) : null;
    if (binding) {
      try {
        if (type === 'damaged') {
          if (typeof binding.spec.onDamage === 'function') binding.spec.onDamage(ev.damage || 25, ev.pos, ev.impulse);
          if (typeof binding.zone.onPropDamaged === 'function') binding.zone.onPropDamaged(ev);
        } else {
          binding.spec.destroyed = true;
          if (typeof binding.spec.onDestroy === 'function') binding.spec.onDestroy(ev.pos, ev.impulse);
          if (typeof binding.zone.onPropDestroyed === 'function') binding.zone.onPropDestroyed(ev);
        }
      } catch (err) {
        this._recordError(binding.zone.id, err);
      }
    } else {
      // Broadcast to matching zoneId
      const z = ev.zoneId ? this.zones.get(ev.zoneId) : null;
      if (z) {
        try {
          if (type === 'damaged' && typeof z.onPropDamaged === 'function') z.onPropDamaged(ev);
          if (type === 'destroyed' && typeof z.onPropDestroyed === 'function') z.onPropDestroyed(ev);
        } catch (err) {
          this._recordError(z.id, err);
        }
      }
    }
  }

  _handleZoneInteractive(payload) {
    if (!payload) return;
    if (payload.kind === 'thermal_burst' || payload.kind === 'gpu_oven_thermal_burst') {
      this.triggerImpact({
        x: payload.x ?? 18.0,
        y: 0.5,
        z: payload.z ?? 0,
        radius: payload.radius || 5.8,
        power: 2.2,
        kind: 'fire',
      });
    } else if (payload.kind === 'boardroom_chair_barrage') {
      this.triggerWallRipple(0, 17.6, 0xffb56b, 1.0);
      this.triggerImpact({ x: 0, y: 0.6, z: 16.4, radius: 5.5, power: 1.6, kind: 'slam' });
    } else if (payload.kind === 'market_correction') {
      this.setStockValuation(3.15, -1.0);
      this.triggerWallRipple(-16.5, -3.5, 0xe6b84c, 1.0);
      if (this._jumbotronExternal && typeof this._jumbotronExternal.triggerGlitch === 'function') {
        try { this._jumbotronExternal.triggerGlitch(0.85); } catch (_) {}
      }
    } else if (payload.kind === 'secret_jacket_13') {
      this.triggerWallRipple(0, -17.6, 0x4cff1a, 1.2);
      if (this.materials && typeof this.materials.triggerSurge === 'function') {
        try { this.materials.triggerSurge(1.4, 0x4cff1a); } catch (_) {}
      }
      if (this.bus && typeof this.bus.emit === 'function') {
        this.bus.emit('arena:secret-jacket-13', payload);
      }
    }
  }

  // -------------------------------------------------------------------------
  // PER-FRAME UPDATE (ZERO GC ALLOCATIONS)
  // -------------------------------------------------------------------------

  update(dt, externalSimState = null) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
    const s = this.state;
    s.elapsed += safeDt;

    // Sync from pure-sim snapshot if provided by src/main.js
    if (externalSimState) {
      if (typeof externalSimState.phase === 'number') {
        s.phase = externalSimState.phase;
        // Only when it changes: a scene that holds the room in the other form isn't pulled back a little every picture.
        if (this._simPhase !== externalSimState.phase) {
          this._simPhase = externalSimState.phase;
          if (!this._manualPhaseOverride) s.targetPhaseProgress = externalSimState.phase >= 2 ? 1 : 0;
        }
      }
      if (externalSimState.boss) {
        s.bossPos.x = externalSimState.boss.x ?? s.bossPos.x;
        s.bossPos.y = externalSimState.boss.y ?? s.bossPos.y;
        s.bossPos.z = externalSimState.boss.z ?? s.bossPos.z;
        if (externalSimState.boss.maxHp > 0) {
          s.bossHpRatio = externalSimState.boss.hp / externalSimState.boss.maxHp;
        }
      }
      if (externalSimState.employee) {
        s.empPos.x = externalSimState.employee.x ?? s.empPos.x;
        s.empPos.y = externalSimState.employee.y ?? s.empPos.y;
        s.empPos.z = externalSimState.employee.z ?? s.empPos.z;
        if (externalSimState.employee.maxHp > 0) {
          s.empHpRatio = externalSimState.employee.hp / externalSimState.employee.maxHp;
        }
        s.empId = externalSimState.employee.id ?? s.empId;
        s.empName = externalSimState.employee.name ?? s.empName;
      }
      if (typeof externalSimState.defeatedCount === 'number' && externalSimState.defeatedCount !== s.defeatedCount) {
        this.setDefeatedCount(externalSimState.defeatedCount, externalSimState.totalEmployees || s.totalEmployees);
      }
      if (typeof externalSimState.runNumber === 'number') {
        s.runNumber = externalSimState.runNumber;
      }
    }

    // Smoothly approach target Phase 2 progress when not manually scrubbed by @84 cinematic
    if (!this._manualPhaseOverride) {
      const diff = s.targetPhaseProgress - s.phaseProgress;
      if (Math.abs(diff) > 0.0005) {
        s.phaseProgress = THREE.MathUtils.clamp(s.phaseProgress + THREE.MathUtils.clamp(diff, -safeDt * 1.3, safeDt * 1.3), 0, 1);
      } else {
        s.phaseProgress = s.targetPhaseProgress;
      }
    }

    this._easeMoods(safeDt);

    const p = s.phaseProgress;
    const defeatedRatio = Math.min(1, s.defeatedCount / Math.max(1, s.totalEmployees));

    // 1. Update floor circuit GLSL shader uniforms (including live Boss & Challenger positions!)
    if (this._circuitInlay) {
      const u = this._circuitInlay.uniforms;
      u.uTime.value = s.elapsed;
      u.uPhase.value = p;
      u.uDefeatedRatio.value = defeatedRatio;
      u.uVictory.value = s.victoryProgress;
      u.uBossHpRatio.value = s.bossHpRatio;
      u.uBossPos.value.set(s.bossPos.x, s.bossPos.y, s.bossPos.z);
      u.uEmpPos.value.set(s.empPos.x, s.empPos.y, s.empPos.z);
    }

    // 1b. Update grazing column uplight washes & Phase 2 zero-gravity obsidian shards
    if (this._columnWashUniforms) {
      this._columnWashUniforms.uTime.value = s.elapsed;
      this._columnWashUniforms.uPhase.value = p;
      this._columnWashUniforms.uDefeatedRatio.value = defeatedRatio;
      this._columnWashUniforms.uVictory.value = s.victoryProgress;
    }
    this._updatePhase2FloatingShards(p, s.elapsed, s.victoryProgress);

    // 1c. Decay holographic perimeter impact shield (hides to 0 DC once faded!)
    if (this._wallShieldTimer > 0 && this._wallShieldMesh && this._wallShieldUniforms) {
      this._wallShieldTimer = Math.max(0, this._wallShieldTimer - safeDt * 1.15);
      this._wallShieldUniforms.uTime.value = s.elapsed;
      this._wallShieldUniforms.uPhase.value = p;
      this._wallShieldUniforms.uIntensity.value = this._wallShieldTimer;
      if (this._wallShieldTimer <= 0.005) {
        this._wallShieldMesh.visible = false;
      }
    }

    // 2. Update instanced triangular marble tiles (only when P2 is active or impact ripple active)
    this._pruneImpacts(s.elapsed);
    if (p > 0.005 || this._impactHistory.length > 0 || this._floorTileNeedsUpdate) {
      this._updateFloorTileMatrices(p, s.elapsed);
      this._floorTileNeedsUpdate = p > 0.005 || this._impactHistory.length > 0;
    }

    // 3. Update sub-floor emerald server-core abyss glow (visible ONLY in Phase 2 -> 0 DC in P1!)
    if (this._abyssGroup) {
      const showAbyss = p > 0.015;
      this._abyssGroup.visible = showAbyss;
      if (showAbyss && this._abyssRings.length > 0) {
        const pulse = 0.85 + 0.15 * Math.sin(s.elapsed * 3.6);
        this._abyssRings[0].material.emissiveIntensity = (0.2 + p * 1.9) * pulse * (1 - s.victoryProgress * 0.7);
        if (this._abyssCore) {
          this._abyssCore.rotation.y = s.elapsed * (0.25 + p * 1.4);
          this._abyssCore.material.emissiveIntensity = (0.25 + p * 2.4) * pulse;
        }
        if (this._abyssBusMat) {
          this._abyssBusMat.emissiveIntensity = (0.2 + p * 1.6) * pulse;
        }
      }
      if (this._underFloorMat) {
        this._underFloorMat.emissiveIntensity = 0.04 + p * 0.75;
      }
    }

    // 4. Update architectural perimeter LED strips (warm luxury P1 -> surging emerald P2 -> dim on KOs/Victory)
    if (this._columnStripMat && this._coveStripMat) {
      const p2Pulse = 0.85 + 0.25 * Math.sin(s.elapsed * 4.5);
      _tmpColor.copy(_colorAmber).lerp(_colorEmerald, p).lerp(_colorCold, s.victoryProgress * 0.85);
      this._columnStripMat.emissive.copy(_tmpColor);
      this._columnStripMat.emissiveIntensity =
        THREE.MathUtils.lerp(1.35 * (1 - defeatedRatio * 0.45), 2.5 * p2Pulse, p) * (1 - s.victoryProgress * 0.78);

      this._coveStripMat.emissive.copy(_tmpColor);
      this._coveStripMat.emissiveIntensity =
        THREE.MathUtils.lerp(1.1 * (1 - defeatedRatio * 0.5), 2.2 * p2Pulse, p) * (1 - s.victoryProgress * 0.82);
    }

    // 5. Update fog color smoothly for P1 / P2 / Victory
    if (this.scene && this.scene.fog && this.scene.fog.color) {
      this.scene.fog.color.setHex(0x090d14).lerp(_colorCyan, p * 0.08).lerp(_colorCold, s.victoryProgress * 0.3);
    }

    // 6. Update @74 lighting & materials rig
    try {
      if (this.materials && typeof this.materials.updateLighting === 'function') {
        this.materials.updateLighting(safeDt, s);
      } else if (this._lightingRig && typeof this._lightingRig.update === 'function') {
        this._lightingRig.update(safeDt, s);
      }
    } catch (err) {
      this._recordError('lighting-update', err);
    }

    // 7. Update all loaded zones (fault-isolated per zone). In a quiet fight their slow idle motion takes turns,
    // half of the zones per picture; while anything breaks, changes form or plays a scene all of them move every picture.
    this._zoneTurn = ((this._zoneTurn || 0) + 1) % 2;
    this._zoneHot = Math.max(0, (this._zoneHot || 0) - safeDt);
    const quiet =
      externalSimState?.gameState === 'FIGHTING' && safeDt < 0.022 && this._zoneHot <= 0 &&
      (s.phaseProgress < 0.001 || s.phaseProgress > 0.999);
    let turn = 0;
    this._forEachZone((z) => {
      if (typeof z.update === 'function') {
        const owed = (z._owedDt || 0) + safeDt;
        if (quiet && turn++ % 2 !== this._zoneTurn) {
          z._owedDt = owed;
          return;
        }
        z._owedDt = 0;
        z.update(owed, s);
      }
    });

    // 8. Update external Jumbotron if mounted
    if (this._jumbotronExternal && typeof this._jumbotronExternal.update === 'function') {
      try {
        this._jumbotronExternal.update(safeDt, s);
      } catch (err) {
        this._recordError('jumbotron-wall', err);
      }
    }
  }

  // -------------------------------------------------------------------------
  // PUBLIC CINEMATIC, COMBAT & INTEGRATION HOOKS
  // -------------------------------------------------------------------------

  /** Smoothly or continuously scrub Phase 1 <-> Phase 2 transformation (0..1). Used by @84 cinematic! */
  setPhaseProgress(progress, manualOverride = true, jump = false) {
    const want = THREE.MathUtils.clamp(Number(progress) || 0, 0, 1);
    // The whole room changes at most this fast, also when a scene is skipped: no picture in which everything is suddenly green or dark.
    const room = jump ? 1 : Math.min(0.08, Math.max(0, this.state.elapsed - (this._phaseSetAt ?? 0)) * 1.7);
    this._phaseSetAt = this.state.elapsed;
    const t = this.state.phaseProgress + THREE.MathUtils.clamp(want - this.state.phaseProgress, -room, room);
    this._manualPhaseOverride = manualOverride && want > 0 && want < 1;
    this.state.phaseProgress = t;
    this.state.targetPhaseProgress = want >= 0.5 ? 1 : 0;
    this.state.phase = want >= 0.5 ? 2 : 1;
    this._applyPhaseBlend(t);
  }

  _applyPhaseBlend(t) {
    this._floorTileNeedsUpdate = true;

    this.setSkylightOpen(t);
    if (this.materials && typeof this.materials.setPhaseBlend === 'function') {
      try { this.materials.setPhaseBlend(t); } catch (_) {}
    }
    if (t > 0.1 && this.state.targetPhaseProgress > 0.5 && this._jumbotronExternal && typeof this._jumbotronExternal.triggerGlitch === 'function') {
      try { this._jumbotronExternal.triggerGlitch(Math.min(1, t)); } catch (_) {}
    }
    this._forEachZone((z) => {
      if (typeof z.onPhaseChange === 'function') z.onPhaseChange(this.state.phase, t);
      if (typeof z.setPhase2Progress === 'function') z.setPhase2Progress(t);
      if (typeof z.hooks?.setPhase2Progress === 'function') z.hooks.setPhase2Progress(t);
      if (typeof z.onPhase2 === 'function') z.onPhase2(t >= 0.5, t);
    });
  }

  /** Alias for @84/@86 cinematics: setPhase2Transform(t) -> setPhaseProgress(t). */
  setPhase2Transform(progress) {
    this.setPhaseProgress(progress, true);
  }

  /** Alias for @86 Victory cinematic: dims architectural office lighting smoothly (0..1). */
  setOfficeDim(ratio = 1) {
    this._dimWant = THREE.MathUtils.clamp(Number(ratio) || 0, 0, 1);
  }

  _applyOfficeDim(t) {
    this._dimNow = t;
    const total = Math.max(1, this.state.totalEmployees || 10);
    const equivDefeated = Math.round(t * total);
    if (equivDefeated > this.state.defeatedCount) {
      this.setDefeatedCount(equivDefeated, total);
    }
    if (this.materials && typeof this.materials.setDefeatedRatio === 'function') {
      try { this.materials.setDefeatedRatio(t); } catch (_) {}
    }
    this._forEachZone((z) => {
      if (typeof z.setOfficeDim === 'function') z.setOfficeDim(t);
      else if (typeof z.hooks?.setOfficeDim === 'function') z.hooks.setOfficeDim(t);
    });
  }

  /** Alias for @85 Fight Beats cinematic: continuously sets West Elevator door opening (0..1). */
  setElevatorDoor(openAmount = 1) {
    const t = THREE.MathUtils.clamp(Number(openAmount) || 0, 0, 1);
    const z3 = this.zones.get('zone-03-elevator-atrium');
    if (!z3) return;
    try {
      if (typeof z3.setDoorOpen === 'function') z3.setDoorOpen(t);
      else if (typeof z3.hooks?.setDoorOpen === 'function') z3.hooks.setDoorOpen(t);
      else if (typeof z3.setElevatorDoor === 'function') z3.setElevatorDoor(t);
      else if (t >= 0.5) this.openElevator(null);
      else this.closeElevator();
    } catch (err) {
      this._recordError('zone-03-elevator-atrium', err);
    }
  }

  /** Trigger Phase 1 or Phase 2 (animated transition unless instant=true). */
  setPhase(phase, instant = false) {
    const p = phase >= 2 ? 2 : 1;
    this._manualPhaseOverride = false;
    this.state.phase = p;
    this.state.targetPhaseProgress = p === 2 ? 1 : 0;
    if (instant && (this.state.mode === 'menu' || this.state.elapsed < 3)) {
      this.state.phaseProgress = this.state.targetPhaseProgress;
      this.setPhaseProgress(this.state.phaseProgress, false, true);
    } else {
      this._forEachZone((z) => {
        if (typeof z.onPhaseChange === 'function') z.onPhaseChange(p, this.state.phaseProgress);
        if (typeof z.onPhase2 === 'function') z.onPhase2(p === 2, this.state.phaseProgress);
      });
    }
  }

  /** Directly scrub @71 retractable triangular skylight (0 = closed, 1 = fully open). */
  setSkylightOpen(amount) {
    const t = THREE.MathUtils.clamp(Number(amount) || 0, 0, 1);
    this.state.skylightOpen = t;
    const z5 = this.zones.get('zone-05-ceiling-gantry');
    if (z5) {
      try {
        if (typeof z5.setSkylightOpen === 'function') z5.setSkylightOpen(t);
        else if (typeof z5.hooks?.setSkylightOpen === 'function') z5.hooks.setSkylightOpen(t);
      } catch (err) {
        this._recordError('zone-05-ceiling-gantry', err);
      }
    }
  }

  /** Updates progressive office emptying across all zones (dark desks, departing cars, dimming lights). */
  setDefeatedCount(count, total = 10) {
    this.state.defeatedCount = Math.max(0, count | 0);
    this.state.totalEmployees = Math.max(1, total | 0);
    this.simArena.defeatedCount = this.state.defeatedCount;
    if (this.materials && typeof this.materials.setDefeatedCount === 'function') {
      try { this.materials.setDefeatedCount(this.state.defeatedCount, this.state.totalEmployees); } catch (_) {}
    }
    this._forEachZone((z) => {
      if (typeof z.setDefeatedCount === 'function') z.setDefeatedCount(this.state.defeatedCount, this.state.totalEmployees);
    });
  }

  /** Victory cinematography mood (0..1): lonely pre-dawn dark wrecked penthouse, single spotlight. */
  setVictoryMode(t = 1) {
    this._victoryWant = THREE.MathUtils.clamp(Number(t) || 0, 0, 1);
  }

  /** The room goes from one mood to the next in about a second instead of from one picture to the next. */
  _easeMoods(dt) {
    const s = this.state;
    const step = dt * 1.3;
    if (this._victoryWant !== undefined && this._victoryWant !== (s.victoryProgress || 0)) {
      const v = s.victoryProgress || 0;
      this._applyVictoryMode(v + THREE.MathUtils.clamp(this._victoryWant - v, -step, step));
    }
    if (this._defeatWant !== undefined && this._defeatWant !== (s.defeatProgress || 0)) {
      const d = s.defeatProgress || 0;
      this._applyDefeatMode(d + THREE.MathUtils.clamp(this._defeatWant - d, -step, step), this._defeatWinner);
    }
    if (this._dimWant !== undefined && this._dimWant !== this._dimNow) {
      const o = this._dimNow ?? 0;
      this._applyOfficeDim(o + THREE.MathUtils.clamp(this._dimWant - o, -step, step));
    }
    // While the blend runs by itself, light and skylight run along with it
    if (!this._manualPhaseOverride && s.phaseProgress !== this._phaseShown) {
      if (this._phaseShown !== undefined && Math.abs(s.phaseProgress - this._phaseShown) < 0.2 && s.elapsed !== this._phaseSetAt) {
        this._applyPhaseBlend(s.phaseProgress);
      }
      this._phaseShown = s.phaseProgress;
    }
  }

  _applyVictoryMode(v) {
    const turned = v > 0.25 !== (this.state.victoryProgress || 0) > 0.25 || v === this._victoryWant;
    this.state.victoryProgress = v;
    if (this.materials && typeof this.materials.setCinematicMode === 'function') {
      try { this.materials.setCinematicMode(v > 0.5 ? 'victory' : 'normal'); } catch (_) {}
    }
    if (this._jumbotronExternal && typeof this._jumbotronExternal.setSoloVictory === 'function') {
      try { this._jumbotronExternal.setSoloVictory(v > 0.5); } catch (_) {}
    }
    this._forEachZone((z) => {
      if (!turned && z === this.zones.get('zone-04-boardroom-stage')) return; // it only knows on and off, and redraws its panels each time
      if (typeof z.setVictoryMode === 'function') z.setVictoryMode(v);
      else if (typeof z.hooks?.setVictoryMode === 'function') z.hooks.setVictoryMode(v);
    });
  }

  /** Defeat Chair-Takeover cinematography mood (0..1). */
  setDefeatMode(t = 1, winnerEmp = null) {
    this._defeatWant = THREE.MathUtils.clamp(Number(t) || 0, 0, 1);
    if (winnerEmp) this._defeatWinner = winnerEmp;
  }

  _applyDefeatMode(d, winnerEmp = null) {
    const turned = d > 0.25 !== (this.state.defeatProgress || 0) > 0.25 || d === this._defeatWant;
    this.state.defeatProgress = d;
    if (this.materials && typeof this.materials.setCinematicMode === 'function') {
      try { this.materials.setCinematicMode(d > 0.5 ? 'defeat' : 'normal'); } catch (_) {}
    }
    if (this._jumbotronExternal && typeof this._jumbotronExternal.setTakeover === 'function') {
      try { this._jumbotronExternal.setTakeover(d > 0.5 ? (winnerEmp || this.state.empName || 'New CEO') : null); } catch (_) {}
    }
    this._forEachZone((z) => {
      if (!turned && z === this.zones.get('zone-04-boardroom-stage')) return;
      if (typeof z.setDefeatMode === 'function') z.setDefeatMode(d);
      else if (typeof z.hooks?.setDefeatMode === 'function') z.hooks.setDefeatMode(d);
    });
  }

  /** Binds WorkLink UI controllers (@75/@76/@77) into the 3D North Jumbotron Wall. */
  bindJumbotronUI(uiHandles) {
    if (this._jumbotronExternal && typeof this._jumbotronExternal.bindUI === 'function') {
      try { this._jumbotronExternal.bindUI(uiHandles); } catch (_) {}
    }
    const z1 = this.zones.get('zone-01-exec-desk');
    if (z1) {
      try {
        if (typeof z1.bindUI === 'function') z1.bindUI(uiHandles);
        else if (typeof z1.hooks?.bindUI === 'function') z1.hooks.bindUI(uiHandles);
      } catch (_) {}
    }
  }

  /** Opens West Glass Executive Elevator (@69) for an incoming employee. */
  openElevator(empInfo) {
    const z3 = this.zones.get('zone-03-elevator-atrium');
    if (!z3) return;
    try {
      if (typeof z3.openElevator === 'function') z3.openElevator(empInfo);
      else if (typeof z3.hooks?.openElevator === 'function') z3.hooks.openElevator(empInfo);
    } catch (err) {
      this._recordError('zone-03-elevator-atrium', err);
    }
  }

  closeElevator() {
    const z3 = this.zones.get('zone-03-elevator-atrium');
    if (!z3) return;
    try {
      if (typeof z3.closeElevator === 'function') z3.closeElevator();
      else if (typeof z3.hooks?.closeElevator === 'function') z3.hooks.closeElevator();
    } catch (err) {
      this._recordError('zone-03-elevator-atrium', err);
    }
  }

  /** Dispatches @71's overhead server-rack drop gantry visual cue for @36's Server Rack Drop attack. */
  dispatchRackDrop(x, z) {
    const z5 = this.zones.get('zone-05-ceiling-gantry');
    if (!z5) return;
    try {
      if (typeof z5.dispatchRackDrop === 'function') z5.dispatchRackDrop(x, z);
      else if (typeof z5.hooks?.dispatchRackDrop === 'function') z5.hooks.dispatchRackDrop(x, z);
    } catch (err) {
      this._recordError('zone-05-ceiling-gantry', err);
    }
  }

  /** Triggers @68 East Kitchen Oven synergy when @26 casts The Oven Pull! */
  triggerOvenPullSynergy(payload) {
    const z2 = this.zones.get('zone-02-kitchen-oven');
    if (!z2) return null;
    try {
      if (typeof z2.hooks?.triggerOvenPullSynergy === 'function') {
        return z2.hooks.triggerOvenPullSynergy(payload);
      }
    } catch (err) {
      this._recordError('zone-02-kitchen-oven', err);
    }
    return null;
  }

  /** Triggers exterior storm lightning (@72) + subtle interior flash. */
  triggerLightning(intensity = 1.0, azimuthRad = undefined) {
    const z6 = this.zones.get('zone-06-skyline-vista');
    if (z6) {
      try {
        if (typeof z6.triggerLightningFlash === 'function') z6.triggerLightningFlash(intensity, azimuthRad);
        else if (typeof z6.hooks?.triggerLightningFlash === 'function') z6.hooks.triggerLightningFlash(intensity, azimuthRad);
      } catch (err) {
        this._recordError('zone-06-skyline-vista', err);
      }
    }
    if (this.materials && typeof this.materials.flashImpact === 'function') {
      this.materials.flashImpact(0xc8ecff, 3.2 * intensity, { x: 0, y: 11, z: 0 });
    }
  }

  /** Triggers @72 orbital compute satellite strike visual tether (for @49 Stock-Split Sky-Beam / @50 Supernova). */
  triggerOrbitalStrike(x, z, duration = 2.0) {
    const z6 = this.zones.get('zone-06-skyline-vista');
    if (!z6) return;
    try {
      if (typeof z6.triggerOrbitalStrike === 'function') z6.triggerOrbitalStrike(x, z, duration);
      else if (typeof z6.hooks?.triggerOrbitalStrike === 'function') z6.hooks.triggerOrbitalStrike(x, z, duration);
    } catch (err) {
      this._recordError('zone-06-skyline-vista', err);
    }
  }

  /**
   * Registers a physical/combat impact in the Prism Penthouse:
   * - Emits an expanding circuit-grid shockwave ripple on the marble floor
   * - Ripples nearby triangular floor tiles
   * - Fires pooled impact light flash
   * - Damages destructible perimeter props (and triggers interactive hazards like GPU Oven burst!)
   * - Notifies all zones (e.g. @73 battle scars, @71 chandelier sway, @70 chair scatter!)
   */
  /**
   * Only a real hit shakes the floor and lights up the room. What an attack tells its own figures ('id:name', often in every
   * picture) doesn't, nor does the same hit again at the same place within a quarter of a second: there are four floor waves
   * at a time, and each new one used to wipe out a running one.
   */
  _isNewHit(kind, x, z) {
    const k = String(kind || 'slam').toLowerCase();
    if (k === 'telegraph') return false;
    if ((k.includes(':') || k.startsWith('flat_org_')) &&
      (!/slam|impact|deton|erupt|explo|crash|land|shatter|quake|strike|burst|hit/.test(k) || /windup|charge|tick|pulse|hold|warn|tele|start|recover|cancel|trail/.test(k))) return false;
    const t = this.state.elapsed;
    const last = (this._lastHits ||= []);
    for (const h of last) {
      if (h.k !== k || t < h.t || t - h.t >= 0.25 || Math.hypot(h.x - x, h.z - z) >= 2) continue;
      h.t = t; // as long as it keeps coming it is one hit
      return false;
    }
    last.push({ k, x, z, t });
    if (last.length > 12) last.shift();
    return true;
  }

  triggerImpact(evt) {
    if (!evt) return;
    const quiet = Boolean(evt.quiet);
    const x = evt.x ?? 0;
    const y = evt.y ?? 0;
    const z = evt.z ?? 0;
    const radius = evt.radius ?? 3.0;
    const power = evt.power ?? 1.0;
    const kind = evt.kind || 'slam';

    // 1. Floor shader shockwave ring slot
    if (this._circuitInlay && !quiet) {
      // The wave that has faded the most makes room
      const waves = this._circuitInlay.uniforms.uImpacts.value;
      const left = (w) => { const age = this.state.elapsed - w.z; return age < 0 || age > 1.35 ? 0 : (1 - age / 1.35) * w.w; };
      let slot = 0;
      for (let i = 1; i < 4; i++) if (left(waves[i]) < left(waves[slot])) slot = i;
      waves[slot].set(x, z, this.state.elapsed, Math.min(2.2, power));
    }

    // 2. Floor tile ripple history
    this._zoneHot = 2.5;
    if (!quiet) {
      this._impactHistory.push({ x, z, time: this.state.elapsed, power });
      if (this._impactHistory.length > 6) this._impactHistory.shift();
      this._floorTileNeedsUpdate = true;
    }

    // 3. Pooled impact light flash + Jumbotron screen impact pulse
    if (!quiet && this.materials && typeof this.materials.flashImpact === 'function') {
      const col = kind === 'fire' || kind === 'oven' ? 0xff5a1f : kind === 'grab' ? 0xff2a4b : 0x4cff1a;
      this.materials.flashImpact(col, 3.5 * Math.min(2.0, power), { x, y, z });
    }
    if (!quiet && this._jumbotronExternal && typeof this._jumbotronExternal.triggerImpactFlash === 'function') {
      try { this._jumbotronExternal.triggerImpactFlash(Math.min(1, power * 0.55)); } catch (_) {}
    }

    // 4. Mirror pure-sim perimeter prop destruction + diegetic wall ripple when impacting near perimeter
    if (!quiet && Math.hypot(x, z) + radius >= 15.6) {
      const rippleCol = kind === 'fire' || kind === 'oven' ? 0xff5a1f : kind === 'grab' ? 0xff2a4b : 0x4cff1a;
      this.triggerWallRipple(x, z, rippleCol, Math.min(1.0, 0.55 + power * 0.35));
    }
    if (Math.hypot(x, z) + radius >= 15.0) {
      const dmgRes = damageDestructiblesInRadius(this.simArena, x, z, radius, 32 * power, 1.0);
      for (const p of dmgRes.damaged) {
        this._routePropEvent('damaged', { propId: p.id, zoneId: p.zoneId, hp: p.hp, maxHp: p.maxHp, pos: { x: p.x, y: 0.8, z: p.z }, damage: 32 * power });
      }
      for (const p of dmgRes.destroyed) {
        this._routePropEvent('destroyed', { propId: p.id, zoneId: p.zoneId, pos: { x: p.x, y: 0.8, z: p.z }, interactiveTrigger: p.hazardOnDestroy?.kind || null });
      }
      for (const h of dmgRes.triggeredHazards) {
        if (this.bus) this.bus.emit(EVENTS.ARENA_INTERACTIVE, h);
      }
    }

    // 5. Notify all zones (@73 decals/scars, @71 chandelier pendulum, @70 chair impulse, etc.)
    if (quiet) return; // no scar either: dozens of them on one spot made a white plate
    this._forEachZone((zone) => {
      if (typeof zone.onImpact === 'function') {
        zone.onImpact({ x, y, z, radius, power, kind, dirX: evt.dirX || 0, dirZ: evt.dirZ || 0 });
      }
    });
  }

  /** Clears battle scars in a radius (used by @63 Hank's Building Ops Floor Buffer!). */
  clearScarsInRadius(x, z, radius = 4.5) {
    const z7 = this.zones.get('zone-07-destruction-state');
    if (!z7) return;
    try {
      if (typeof z7.clearScarsInRadius === 'function') z7.clearScarsInRadius(x, z, radius);
      else if (typeof z7.hooks?.clearScarsInRadius === 'function') z7.hooks.clearScarsInRadius(x, z, radius);
    } catch (err) {
      this._recordError('zone-07-destruction-state', err);
    }
  }

  get group() {
    return this.root;
  }

  /** Binds @12/@14's live broadcast camera WebGLRenderTarget texture onto the North 3D Jumbotron! */
  setBroadcastTexture(threeTexture) {
    if (!threeTexture || threeTexture === this._pendingBroadcastTex && this._broadcastApplied) return;
    this._pendingBroadcastTex = threeTexture;
    this._broadcastApplied = true;
    const z1 = this.zones.get('zone-01-exec-desk');
    if (z1) {
      try {
        if (typeof z1.setBroadcastTexture === 'function') z1.setBroadcastTexture(threeTexture);
        else if (typeof z1.hooks?.setBroadcastTexture === 'function') z1.hooks.setBroadcastTexture(threeTexture);
      } catch (err) {
        this._recordError('zone-01-exec-desk', err);
      }
    }
    if (this._jumbotronExternal && typeof this._jumbotronExternal.setBroadcastTexture === 'function') {
      try { this._jumbotronExternal.setBroadcastTexture(threeTexture); } catch (err) {
        this._recordError('jumbotron-wall', err);
      }
    }
  }

  /** Updates the WorkLink 1:1 meeting chrome rendered on the North 3D Jumbotron Wall. */
  updateWorkLinkChrome(worklinkState) {
    const z1 = this.zones.get('zone-01-exec-desk');
    if (z1) {
      try {
        if (typeof z1.updateWorkLinkChrome === 'function') z1.updateWorkLinkChrome(worklinkState);
        else if (typeof z1.hooks?.updateWorkLinkChrome === 'function') z1.hooks.updateWorkLinkChrome(worklinkState);
      } catch (err) {
        this._recordError('zone-01-exec-desk', err);
      }
    }
    if (this._jumbotronExternal && typeof this._jumbotronExternal.updateWorkLinkChrome === 'function') {
      this._jumbotronExternal.updateWorkLinkChrome(worklinkState);
    }
  }

  /** Updates reactive $VRDT stock valuation displays across North desk & exterior spire. */
  setStockValuation(trillions, surgePulse = 0) {
    this.state.stockPrice = trillions * 100;
    this._forEachZone((z) => {
      if (typeof z.setStockValuation === 'function') z.setStockValuation(trillions, surgePulse);
      else if (typeof z.hooks?.setStockValuation === 'function') z.hooks.setStockValuation(trillions, surgePulse);
    });
  }

  /** Resets arena state. Use keepScars=true between waves in same run; keepScars=false on new run! */
  reset(opts = {}) {
    const keepScars = Boolean(opts.keepScars);
    const runNumber = opts.runNumber || this.state.runNumber || 1;
    this.state.runNumber = runNumber;
    this.state.victoryProgress = 0;
    this.state.defeatProgress = 0;
    this.state.mode = 'combat';
    this.setPhase(1, true);

    if (!keepScars) {
      this.state.defeatedCount = 0;
      this.simArena = createArenaSimState(runNumber);
      this._impactHistory = [];
    }

    this._forEachZone((z) => {
      if (typeof z.reset === 'function') z.reset({ keepScars, runNumber });
      if (typeof z.onRunChange === 'function' && !keepScars) z.onRunChange(runNumber);
    });
  }

  getAnchors() {
    return this.anchors;
  }

  getZone(id) {
    if (!id) return null;
    return this.zones.get(id) || this.zones.get(String(id).replace(/_/g, '-')) || null;
  }

  getLoadedZoneIds() {
    return [...this.loadedZoneIds];
  }

  getDestructionStats() {
    const z7 = this.zones.get('zone-07-destruction-state');
    if (z7 && typeof z7.getStats === 'function') {
      try {
        return { ...getArenaDestructionStats(this.simArena), ...z7.getStats() };
      } catch (_) {}
    }
    return getArenaDestructionStats(this.simArena);
  }

  getStats() {
    return {
      loadedZones: [...this.loadedZoneIds],
      errors: [...this.zoneErrors],
      phase: this.state.phase,
      phaseProgress: this.state.phaseProgress,
      defeatedCount: this.state.defeatedCount,
      destruction: this.getDestructionStats(),
    };
  }

  dispose() {
    this._unbindEventBus();
    this._forEachZone((z) => {
      if (typeof z.dispose === 'function') z.dispose();
    });
    this.zones.clear();
    for (const d of this._disposables) {
      try { if (d && typeof d.dispose === 'function') d.dispose(); } catch (_) {}
    }
    this._disposables = [];
    if (this._fallbackMaterials) this._fallbackMaterials.dispose();
    if (this.root.parent) this.root.parent.remove(this.root);
  }

  // -------------------------------------------------------------------------
  // INTERNAL HELPERS
  // -------------------------------------------------------------------------

  _pruneImpacts(now) {
    while (this._impactHistory.length > 0 && now - this._impactHistory[0].time > 0.9) {
      this._impactHistory.shift();
    }
  }

  _forEachZone(fn) {
    const seen = new Set();
    for (const z of this.zones.values()) {
      if (!z || seen.has(z)) continue;
      seen.add(z);
      try {
        fn(z);
      } catch (err) {
        this._recordError(z.id || 'zone', err);
      }
    }
  }

  _recordError(source, err) {
    const msg = `[ArenaManager:${source}] ${err?.message || String(err)}`;
    if (!this.zoneErrors.includes(msg)) {
      this.zoneErrors.push(msg);
      if (this.zoneErrors.length > 40) this.zoneErrors.shift();
      if (typeof console !== 'undefined' && console.warn) {
        console.warn(msg, err);
      }
    }
  }
}

export function createArenaManager(opts = {}) {
  return new ArenaManager(opts);
}

export default createArenaManager;
