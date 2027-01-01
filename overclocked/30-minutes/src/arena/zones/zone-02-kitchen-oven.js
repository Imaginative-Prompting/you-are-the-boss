/**
 * src/arena/zones/zone-02-kitchen-oven.js
 * ZONE 02 (EAST): THE KEYNOTE KITCHEN ISLAND & GLOWING EMERALD GPU OVEN
 * Owner: Session 68 (@arena, Dept 7)
 *
 * Pure Native ES Module (.js) — ZERO top-level Three.js or DOM imports so headless Node
 * simulation (createArenaRegistry) can safely inspect props without loading WebGL.
 *
 * Spatial Contract (notes/arena-spec.md & src/arena/arena-layout.js):
 *  - East sector: X = +17.65 .. +23.05, Z = -6.5 .. +6.5, Y = 0 .. 4.75
 *  - Clean combat circle clearance: min X = 17.65m (> CLEAN_COMBAT_RADIUS 16.8m)
 *  - Glass curtain wall clearance: every static vertex strictly R = hypot(x,z) <= 23.45m (< 23.8m mullions)
 *  - Budget: 11 draw calls idle / 13 in Phase 2 / 14 peak burst, ~12k tris, 0 extra real lights, 0 per-frame GC.
 */

export const ZONE_ID = 'zone-02-kitchen-oven';
export const ZONE_NAME = 'Keynote Kitchen Island & Emerald GPU Oven';

/**
 * Pure-sim destructible prop definitions aligned 1:1 with src/arena/arena-layout.js
 * and @6's locked soulslike-combat-spec.md damage scale.
 */
export const ZONE_PROPS = Object.freeze([
  {
    id: 'east-kitchen-island',
    zoneId: ZONE_ID,
    kind: 'marble',
    x: 18.2,
    y: 0,
    z: 0,
    radius: 2.4,
    height: 1.1,
    maxHp: 140,
    blocksMovement: false,
    interactiveEffect: 'wireframe_glitch',
  },
  {
    id: 'east-gpu-oven',
    zoneId: ZONE_ID,
    kind: 'oven',
    x: 19.6,
    y: 0,
    z: 0,
    radius: 2.4,
    height: 2.6,
    maxHp: 110,
    blocksMovement: false,
    interactiveEffect: 'gpu_oven_thermal_burst',
    hazardOnDestroy: {
      kind: 'thermal_burst',
      x: 17.4,
      z: 0,
      radius: 5.8,
      damageToEmployee: 78,
      damageToBoss: 55,
      poiseDamage: 45,
      knockback: 11.0,
      label: 'GPU OVEN THERMAL DETONATION',
    },
  },
  {
    id: 'east-espresso-station',
    zoneId: ZONE_ID,
    kind: 'glass',
    x: 18.4,
    y: 0,
    z: -4.2,
    radius: 1.5,
    height: 1.65,
    maxHp: 60,
    blocksMovement: false,
    interactiveEffect: 'espresso_spray',
  },
  {
    id: 'east-spatula-rack',
    zoneId: ZONE_ID,
    kind: 'metal',
    x: 18.4,
    y: 0,
    z: 4.2,
    radius: 1.5,
    height: 1.55,
    maxHp: 60,
    blocksMovement: false,
    interactiveEffect: 'spatula_fountain',
  },
]);

const PROP_ID_ALIASES = Object.freeze({
  'east-gpu-oven': 'east-gpu-oven',
  'kitchen_gpu_oven': 'east-gpu-oven',
  'east-kitchen-island': 'east-kitchen-island',
  'kitchen_island': 'east-kitchen-island',
  'east-espresso-station': 'east-espresso-station',
  'east-spatula-rack': 'east-spatula-rack',
});

// ---------------------------------------------------------------------------
// LIGHTWEIGHT ZERO-DEPENDENCY BUFFER GEOMETRY MERGERS
// ---------------------------------------------------------------------------

function mergeGeometries(THREE, geometries, channelValues = null) {
  if (!geometries || geometries.length === 0) {
    return new THREE.BufferGeometry();
  }
  const normalized = [];
  const channels = [];
  let totalVerts = 0;

  for (let i = 0; i < geometries.length; i++) {
    const raw = geometries[i];
    if (!raw || !raw.attributes || !raw.attributes.position) continue;
    const g = raw.index ? raw.toNonIndexed() : raw.clone();
    if (!g.attributes.normal) g.computeVertexNormals();
    const count = g.attributes.position.count;
    if (!g.attributes.uv) {
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    }
    normalized.push(g);
    channels.push(channelValues ? channelValues[i] : 0);
    totalVerts += count;
  }

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const aChannel = channelValues ? new Float32Array(totalVerts) : null;

  let vOffset = 0;
  for (let i = 0; i < normalized.length; i++) {
    const g = normalized[i];
    const count = g.attributes.position.count;
    positions.set(g.attributes.position.array.subarray(0, count * 3), vOffset * 3);
    normals.set(g.attributes.normal.array.subarray(0, count * 3), vOffset * 3);
    uvs.set(g.attributes.uv.array.subarray(0, count * 2), vOffset * 2);
    if (aChannel) {
      aChannel.fill(channels[i], vOffset, vOffset + count);
    }
    vOffset += count;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  if (aChannel) {
    merged.setAttribute('aChannel', new THREE.BufferAttribute(aChannel, 1));
  }
  merged.computeBoundingSphere();
  return merged;
}

function placedGeo(THREE, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')),
    new THREE.Vector3(sx, sy, sz),
  );
  geo.applyMatrix4(m);
  return geo;
}

function wingGeo(THREE, geo, pivotX, pivotZ, wingYaw, lx, ly, lz, lrx = 0, lry = 0, lrz = 0) {
  const localM = new THREE.Matrix4().compose(
    new THREE.Vector3(lx, ly, lz),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(lrx, lry, lrz, 'YXZ')),
    new THREE.Vector3(1, 1, 1),
  );
  const worldM = new THREE.Matrix4().compose(
    new THREE.Vector3(pivotX, 0, pivotZ),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(0, wingYaw, 0)),
    new THREE.Vector3(1, 1, 1),
  );
  worldM.multiply(localM);
  geo.applyMatrix4(worldM);
  return geo;
}

// ---------------------------------------------------------------------------
// PROCEDURAL CANVAS TEXTURES (SUPERBOARD, FALLBACK OVEN DISPLAY, HOLOGRAM TAG)
// ---------------------------------------------------------------------------

/**
 * Generates high-detail 256x256 albedo + emissive textures for the 50-lb VGX-9000 Superboard
 * so the entire baking GPU superboard renders in ONE crisp draw call!
 */
function createSuperboardTextures(THREE) {
  if (typeof document === 'undefined') return { map: null, emissiveMap: null };
  const make = (emissiveOnly) => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');

    // Base silicon-gold PCB or pure dark emissive mask
    ctx.fillStyle = emissiveOnly ? '#000000' : '#b88b32';
    ctx.fillRect(0, 0, 256, 256);

    // Etched gold micro-traces across board
    ctx.strokeStyle = emissiveOnly ? '#1c5a18' : '#e8c468';
    ctx.lineWidth = 2;
    for (let i = 16; i < 248; i += 14) {
      ctx.beginPath();
      ctx.moveTo(12, i);
      ctx.lineTo(244, i);
      ctx.stroke();
    }

    // 2x4 VGX-9000 GPU Die Modules with glowing emerald cores & PrismLink bridges
    for (let gx = 0; gx < 2; gx++) {
      for (let gz = 0; gz < 4; gz++) {
        const x = 32 + gx * 108;
        const y = 20 + gz * 56;
        // Obsidian anodized shroud
        ctx.fillStyle = emissiveOnly ? '#082010' : '#161d22';
        ctx.fillRect(x, y, 84, 44);
        // Emerald glowing die bezel
        ctx.strokeStyle = '#4cff2a';
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 4, y + 4, 76, 36);
        // Center silicon die shimmer
        ctx.fillStyle = emissiveOnly ? '#38ff24' : '#28c838';
        ctx.fillRect(x + 18, y + 12, 48, 20);
      }
    }

    // Center gold busbar spine & silkscreen
    ctx.fillStyle = emissiveOnly ? '#38aa20' : '#f2d27a';
    ctx.fillRect(120, 14, 16, 228);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  };
  return { map: make(false), emissiveMap: make(true) };
}

function createLocalOvenDisplay(THREE) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;

  let currentMode = 'ready';
  let blinkPhase = 0;
  let lastDrawKey = '';

  const MODES = {
    ready: { label: 'BAKING', temp: 450, watts: 1200, color: '#4cff1a', sub: 'PRISM-X1000  |  1200W  |  KEYPULSE ROAST' },
    preheat: { label: 'THERMAL THROTTLE', temp: 620, watts: 2400, color: '#ff8a24', sub: 'CORE UNSTABLE  |  2400W  |  DOOR AJAR' },
    overclock: { label: 'OVERCLOCKED ROAST!', temp: 880, watts: 4800, color: '#68ff2e', sub: '50 LBS PURE COMPUTE  |  READY TO SHIP' },
    burst: { label: 'THERMAL BURST!', temp: 999, watts: 9999, color: '#ff3b4e', sub: 'PRISMVERSE DIGITAL TWIN // RENDER FAULT' },
    phase2: { label: 'WIREFRAME SIM // OMNIGRID', temp: 1024, watts: 135000, color: '#00f5b8', sub: '135 kW CRYO-FORGE  |  NOT A REAL KITCHEN' },
  };

  function draw(runNum = 1) {
    const preset = MODES[currentMode] || MODES.ready;
    const pulse = Math.sin(blinkPhase * 6.0) > 0 ? 1 : 0;
    const key = `${currentMode}|${runNum}|${pulse}`;
    if (key === lastDrawKey) return;
    lastDrawKey = key;

    ctx.fillStyle = '#060a09';
    ctx.fillRect(0, 0, 512, 128);
    ctx.fillStyle = 'rgba(76, 255, 26, 0.05)';
    for (let y = 0; y < 128; y += 4) ctx.fillRect(0, y, 512, 1);

    ctx.strokeStyle = preset.color;
    ctx.lineWidth = 3;
    ctx.strokeRect(5, 5, 502, 118);

    // Prism emblem triangle
    ctx.fillStyle = preset.color;
    ctx.beginPath();
    ctx.moveTo(34, 22);
    ctx.lineTo(54, 60);
    ctx.lineTo(14, 60);
    ctx.closePath();
    ctx.fill();

    // Temp
    ctx.font = 'bold 44px "JetBrains Mono", monospace';
    ctx.fillStyle = '#f2fff5';
    ctx.fillText(`${preset.temp}\u00B0F`, 68, 59);

    // Status pill
    ctx.fillStyle = pulse || currentMode === 'ready' ? preset.color : '#222b26';
    ctx.fillRect(236, 18, 258, 44);
    ctx.fillStyle = pulse || currentMode === 'ready' ? '#070b0a' : preset.color;
    ctx.font = `bold ${preset.label.length > 20 ? 16 : 20}px "Space Grotesk", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(preset.label, 365, 47);
    ctx.textAlign = 'left';

    ctx.fillStyle = preset.color;
    ctx.font = 'bold 16px "JetBrains Mono", monospace';
    const sub = runNum >= 6 && currentMode === 'ready'
      ? `RUN #${runNum}  |  1200W  |  100% REAL MARBLE*`
      : preset.sub;
    ctx.fillText(sub, 18, 102);

    texture.needsUpdate = true;
  }

  draw(1);

  return {
    texture,
    setMode(m) {
      currentMode = MODES[m] ? m : 'ready';
      lastDrawKey = '';
      draw(1);
    },
    update(dt, state) {
      blinkPhase += dt || 0.016;
      draw(state && state.runNumber ? state.runNumber : 1);
    },
    dispose() {
      texture.dispose();
    },
  };
}

function createLocalDigitalTwinTagTexture(THREE) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  ctx.clearRect(0, 0, 512, 128);
  ctx.fillStyle = 'rgba(5, 22, 14, 0.86)';
  ctx.fillRect(10, 14, 492, 100);
  ctx.fillStyle = 'rgba(76, 255, 100, 0.09)';
  for (let y = 16; y < 114; y += 4) ctx.fillRect(12, y, 488, 1);

  ctx.strokeStyle = '#4cff58';
  ctx.lineWidth = 4;
  const b = 18;
  ctx.beginPath(); ctx.moveTo(10, 14 + b); ctx.lineTo(10, 14); ctx.lineTo(10 + b, 14); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(502 - b, 14); ctx.lineTo(502, 14); ctx.lineTo(502, 14 + b); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(10, 114 - b); ctx.lineTo(10, 114); ctx.lineTo(10 + b, 114); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(502 - b, 114); ctx.lineTo(502, 114); ctx.lineTo(502, 114 - b); ctx.stroke();

  ctx.fillStyle = '#4cff58';
  ctx.font = 'bold 21px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('[ PRISMVERSE DIGITAL TWIN ]', 256, 54);
  ctx.fillStyle = '#dcffe6';
  ctx.font = 'bold 23px "Space Grotesk", "Inter", sans-serif';
  ctx.fillText('REAL-TIME PATH-TRACED \u2014 NOT REAL', 256, 92);

  texture.needsUpdate = true;
  return texture;
}

// ---------------------------------------------------------------------------
// CUSTOM GLSL SHADERS (1: UNIFIED HDR EMISSIVE CHANNELS, 2: WIREFRAME TWIN)
// ---------------------------------------------------------------------------

/**
 * Renders ALL static kitchen emissives (Channel 0: emerald LEDs & hood halo,
 * Channel 1: molten oven heating coils & core, Channel 2: warm amber espresso flasks)
 * in ONE SINGLE DRAW CALL with independent P1->P2 color transitions & HDR selective bloom!
 */
function createUnifiedEmissiveMaterial(THREE) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPhase: { value: 0 },
      uAlive: { value: 1.0 },
      uOvenHeat: { value: 1.0 }, // 1.0 idle, 1.5 preheat, 2.2 synergy/burst
      uEmeraldCol: { value: new THREE.Color(0x4cff1a) },
      uCryoCol: { value: new THREE.Color(0x00f5cc) },
      uOvenCol: { value: new THREE.Color(0xff6418) },
      uAmberCol: { value: new THREE.Color(0xffb54c) },
    },
    vertexShader: /* glsl */ `
      attribute float aChannel;
      varying float vChannel;
      varying vec3 vWorldPos;
      void main() {
        vChannel = aChannel;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uPhase;
      uniform float uAlive;
      uniform float uOvenHeat;
      uniform vec3 uEmeraldCol;
      uniform vec3 uCryoCol;
      uniform vec3 uOvenCol;
      uniform vec3 uAmberCol;
      varying float vChannel;
      varying vec3 vWorldPos;

      void main() {
        float pulse = 0.78 + 0.22 * sin(uTime * (2.8 + uPhase * 3.2) + vWorldPos.z * 0.9);
        vec3 col;
        if (vChannel < 0.5) {
          // Channel 0: Emerald trim, range hood triangular halo, P2 coolant manifolds
          float wave = 0.85 + 0.15 * sin(vWorldPos.z * 2.4 - uTime * 3.6);
          col = mix(uEmeraldCol, uCryoCol, uPhase) * (1.55 + uPhase * 0.95) * pulse * wave * uAlive;
        } else if (vChannel < 1.5) {
          // Channel 1: Molten GPU Oven heating coils & deep core reactor plate
          float boil = 0.82 + 0.18 * sin(uTime * 5.2 + vWorldPos.y * 6.0);
          col = mix(uOvenCol, uCryoCol, uPhase * 0.88) * (1.85 * uOvenHeat + uPhase * 0.7) * boil * (0.45 + 0.55 * uAlive);
        } else {
          // Channel 2: Warm amber Employee Espresso Flask rings & bar glow
          col = mix(uAmberCol, uCryoCol, uPhase * 0.45) * 1.45 * pulse * uAlive;
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    toneMapped: false,
  });
}

function createWireframeDigitalTwinMaterial(THREE) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uReveal: { value: 0 },
      uGlitch: { value: 0 },
      uColorA: { value: new THREE.Color(0x4cff38) },
      uColorB: { value: new THREE.Color(0x00f0b5) },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uGlitch;
      varying vec3 vWorldPos;
      void main() {
        vec3 pos = position;
        if (uGlitch > 0.01) {
          float band = sin(pos.y * 16.0 + uTime * 42.0);
          pos.z += step(0.72, band) * uGlitch * 0.055 * sin(uTime * 67.0);
        }
        vec4 worldPos = modelMatrix * vec4(pos, 1.0);
        vWorldPos = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uReveal;
      uniform float uGlitch;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec3 vWorldPos;
      void main() {
        if (uReveal <= 0.005) discard;
        float scan = 0.55 + 0.45 * sin(vWorldPos.y * 12.0 - uTime * 5.2 + vWorldPos.z * 0.8);
        float pulseBand = smoothstep(0.84, 1.0, sin(vWorldPos.y * 1.4 - uTime * 2.4));
        vec3 col = mix(uColorA, uColorB, clamp(scan * 0.65 + pulseBand * 0.5, 0.0, 1.0));
        col *= (1.2 + pulseBand * 1.25 + uGlitch * 0.9);
        float alpha = clamp(uReveal * (0.48 + 0.52 * scan) + pulseBand * uReveal * 0.35, 0.0, 0.95);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    wireframe: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
}

// ---------------------------------------------------------------------------
// PROCEDURAL SPATULA GEOMETRY (INSTANCED x24 BOUQUETS)
// ---------------------------------------------------------------------------

function buildSpatulaGeometry(THREE) {
  const parts = [
    placedGeo(THREE, new THREE.CylinderGeometry(0.014, 0.017, 0.22, 6), 0, 0.11, 0),
    placedGeo(THREE, new THREE.TorusGeometry(0.016, 0.004, 5, 8), 0, 0.005, 0),
    placedGeo(THREE, new THREE.BoxGeometry(0.014, 0.12, 0.006), 0, 0.27, 0.012, 0.22, 0, 0),
    placedGeo(THREE, new THREE.BoxGeometry(0.092, 0.022, 0.005), 0, 0.34, 0.028, 0.08, 0, 0),
    placedGeo(THREE, new THREE.BoxGeometry(0.096, 0.024, 0.005), 0, 0.455, 0.036, 0.08, 0, 0),
    placedGeo(THREE, new THREE.BoxGeometry(0.018, 0.11, 0.005), -0.037, 0.398, 0.032, 0.08, 0, 0),
    placedGeo(THREE, new THREE.BoxGeometry(0.016, 0.11, 0.005), 0.0, 0.398, 0.032, 0.08, 0, 0),
    placedGeo(THREE, new THREE.BoxGeometry(0.018, 0.11, 0.005), 0.037, 0.398, 0.032, 0.08, 0, 0),
  ];
  return mergeGeometries(THREE, parts);
}

function pickMaterial(THREE, materials, keys, fallbackSpec, ownedMaterials) {
  if (materials) {
    for (let i = 0; i < keys.length; i++) {
      const m = materials[keys[i]];
      if (m) return m;
    }
  }
  const mat = new THREE.MeshStandardMaterial(fallbackSpec);
  ownedMaterials.push(mat);
  return mat;
}

// ---------------------------------------------------------------------------
// MAIN ZONE FACTORY (COMPATIBLE WITH arena-manager.js & contracts/arena.js)
// ---------------------------------------------------------------------------

export function createZone(ctx = {}) {
  const THREE = ctx.THREE || (typeof globalThis !== 'undefined' ? globalThis.THREE : null);
  if (!THREE) {
    throw new Error('[zone-02-kitchen-oven] createZone requires ctx.THREE');
  }

  const materials = ctx.materials || {};
  const inworldGraphics = ctx.inworldGraphics || null;
  const emit = typeof ctx.emit === 'function'
    ? ctx.emit
    : (ctx.bus && typeof ctx.bus.emit === 'function'
      ? (ev, payload) => ctx.bus.emit(ev, payload)
      : () => {});

  const group = new THREE.Group();
  group.name = ZONE_ID;

  const ownedGeometries = [];
  const ownedMaterials = [];
  const ownedTextures = [];
  const trackGeo = (g) => { ownedGeometries.push(g); return g; };
  const trackMat = (m) => { ownedMaterials.push(m); return m; };

  // -------------------------------------------------------------------------
  // 1. RESOLVE SHARED PBR MATERIALS FROM @74 (WITH PROCEDURAL FALLBACKS)
  // -------------------------------------------------------------------------
  const matWalnut = pickMaterial(THREE, materials, ['darkWalnut'], {
    color: 0x3b2416, roughness: 0.42, metalness: 0.08,
  }, ownedMaterials);

  const matMarble = pickMaterial(THREE, materials, ['obsidianMarble', 'obsidianFloorTile'], {
    color: 0x12161c, roughness: 0.22, metalness: 0.12,
  }, ownedMaterials);

  const matTitanium = pickMaterial(THREE, materials, ['brushedTitanium', 'chromeSteel', 'chrome'], {
    color: 0x9aa4b0, roughness: 0.26, metalness: 0.88,
  }, ownedMaterials);

  const matCopper = pickMaterial(THREE, materials, ['copperHeatpipe', 'brushedBrass'], {
    color: 0xc9783e, roughness: 0.24, metalness: 0.9,
  }, ownedMaterials);

  // Dedicated smoked oven-window glass (depthWrite: false, opacity: 0.24) so the glowing coils
  // and 50-lb VGX-9000 Superboard ALWAYS shine clearly through the glass in WebGL2!
  const matOvenGlass = trackMat(new THREE.MeshStandardMaterial({
    color: 0x182b24,
    roughness: 0.06,
    metalness: 0.22,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  }));

  const matUnifiedEmissive = trackMat(createUnifiedEmissiveMaterial(THREE));
  const matWireframeTwin = trackMat(createWireframeDigitalTwinMaterial(THREE));

  const matSpatula = trackMat(new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.18, metalness: 0.94,
  }));

  const matDebris = trackMat(new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.42, metalness: 0.25,
  }));

  // -------------------------------------------------------------------------
  // 2. STATIC ARCHITECTURAL MERGED MESHES (5 DRAW CALLS FOR ENTIRE KITCHEN!)
  //    Every static vertex verified: X in [17.65, 23.05], Y in [0, 4.74], R <= 23.45m
  // -------------------------------------------------------------------------
  const walnutParts = [];
  const marbleParts = [];
  const metalParts = [];
  const copperParts = [];
  const emissiveParts = [];
  const emissiveChannels = [];
  const wireframeParts = [];

  const pushEmissive = (geo, channel) => {
    emissiveParts.push(geo);
    emissiveChannels.push(channel);
  };

  // --- A. FRONT WATERFALL KEYNOTE KITCHEN ISLAND (X = 17.68..19.32, Z = -4.25..+4.25, Y = 0..1.08) ---
  walnutParts.push(placedGeo(THREE, new THREE.BoxGeometry(1.36, 0.16, 8.0), 18.52, 0.08, 0));
  walnutParts.push(placedGeo(THREE, new THREE.BoxGeometry(1.48, 0.80, 8.1), 18.50, 0.56, 0));
  for (let i = -9; i <= 9; i++) {
    walnutParts.push(placedGeo(THREE, new THREE.BoxGeometry(0.055, 0.78, 0.11), 17.74, 0.56, i * 0.41));
  }
  // Glowing emerald recessed toe-kick & prismatic chevron front inlay (Channel 0)
  pushEmissive(placedGeo(THREE, new THREE.BoxGeometry(0.06, 0.055, 8.05), 17.80, 0.09, 0), 0);
  pushEmissive(placedGeo(THREE, new THREE.BoxGeometry(1.42, 0.055, 0.06), 18.50, 0.09, -4.02), 0);
  pushEmissive(placedGeo(THREE, new THREE.BoxGeometry(1.42, 0.055, 0.06), 18.50, 0.09, 4.02), 0);
  // Subtle glowing triangular Verdant Silicon badge inlaid on center front of island
  pushEmissive(placedGeo(THREE, new THREE.BoxGeometry(0.03, 0.04, 0.75), 17.70, 0.72, -0.32, 0.52, 0, 0), 0);
  pushEmissive(placedGeo(THREE, new THREE.BoxGeometry(0.03, 0.04, 0.75), 17.70, 0.72, 0.32, -0.52, 0, 0), 0);

  // Obsidian-marble cantilevered waterfall countertop + waterfall end flanks
  marbleParts.push(placedGeo(THREE, new THREE.BoxGeometry(1.64, 0.13, 8.48), 18.50, 1.02, 0));
  marbleParts.push(placedGeo(THREE, new THREE.BoxGeometry(1.64, 0.96, 0.15), 18.50, 0.48, -4.17));
  marbleParts.push(placedGeo(THREE, new THREE.BoxGeometry(1.64, 0.96, 0.15), 18.50, 0.48, 4.17));
  copperParts.push(placedGeo(THREE, new THREE.BoxGeometry(0.04, 0.035, 8.42), 17.68, 0.955, 0));

  // Illuminated center keynote presentation hot-pad + draped quilted oven mitts
  marbleParts.push(placedGeo(THREE, new THREE.BoxGeometry(1.05, 0.03, 1.85), 18.48, 1.095, 0));
  pushEmissive(placedGeo(THREE, new THREE.BoxGeometry(1.09, 0.018, 1.89), 18.48, 1.088, 0), 0);
  walnutParts.push(placedGeo(THREE, new THREE.BoxGeometry(0.24, 0.06, 0.34), 18.24, 1.115, 1.25, 0, 0.32, 0));
  walnutParts.push(placedGeo(THREE, new THREE.BoxGeometry(0.24, 0.06, 0.34), 18.47, 1.115, 1.48, 0, -0.45, 0));

  // Undermount brushed-titanium sink + iconic gooseneck chrome faucet (Z = -1.75)
  metalParts.push(placedGeo(THREE, new THREE.BoxGeometry(0.76, 0.04, 1.04), 18.55, 1.09, -1.75));
  metalParts.push(placedGeo(THREE, new THREE.CylinderGeometry(0.022, 0.028, 0.34, 8), 18.96, 1.26, -1.75));
  metalParts.push(placedGeo(THREE, new THREE.TorusGeometry(0.11, 0.018, 6, 10, Math.PI), 18.85, 1.43, -1.75));
  metalParts.push(placedGeo(THREE, new THREE.CylinderGeometry(0.017, 0.021, 0.09, 8), 18.74, 1.39, -1.75));
  copperParts.push(placedGeo(THREE, new THREE.CylinderGeometry(0.008, 0.01, 0.11, 6), 18.96, 1.16, -1.67, 1.15, 0, 0));

  wireframeParts.push(placedGeo(THREE, new THREE.BoxGeometry(1.70, 1.10, 8.54, 4, 3, 10), 18.50, 0.55, 0));

  // --- B. NORTH ISLAND END: EXECUTIVE ESPRESSO-FLASK STATION ('east-espresso-station') ---
  metalParts.push(placedGeo(THREE, new THREE.BoxGeometry(0.68, 0.54, 0.92), 18.58, 1.35, -3.55));
  metalParts.push(placedGeo(THREE, new THREE.BoxGeometry(0.42, 0.16, 0.86), 18.30, 1.50, -3.55));
  metalParts.push(placedGeo(THREE, new THREE.BoxGeometry(0.26, 0.06, 0.82), 18.22, 1.12, -3.55));
  copperParts.push(placedGeo(THREE, new THREE.CylinderGeometry(0.012, 0.012, 0.28, 6), 18.18, 1.34, -3.22, 0, 0, 0.32));
  copperParts.push(placedGeo(THREE, new THREE.CylinderGeometry(0.012, 0.012, 0.28, 6), 18.18, 1.34, -3.88, 0, 0, 0.32));
  copperParts.push(placedGeo(THREE, new THREE.CylinderGeometry(0.052, 0.045, 0.07, 8), 18.24, 1.38, -3.40));
  copperParts.push(placedGeo(THREE, new THREE.CylinderGeometry(0.052, 0.045, 0.07, 8), 18.24, 1.38, -3.70));
  // 4 glowing amber Employee Espresso Flasks lined up on top warmer deck (Channel 2!)
  for (let f = 0; f < 4; f++) {
    const fz = -3.85 + f * 0.20;
    metalParts.push(placedGeo(THREE, new THREE.CylinderGeometry(0.042, 0.046, 0.18, 8), 18.62, 1.71, fz));
    pushEmissive(placedGeo(THREE, new THREE.CylinderGeometry(0.045, 0.045, 0.032, 8), 18.62, 1.74, fz), 2);
  }
  pushEmissive(placedGeo(THREE, new THREE.BoxGeometry(0.025, 0.045, 0.56), 18.23, 1.54, -3.55), 2);
  wireframeParts.push(placedGeo(THREE, new THREE.BoxGeometry(0.74, 0.72, 1.0, 2, 2, 3), 18.52, 1.45, -3.55));

  // --- C. SOUTH ISLAND END: ICONIC BOUQUET OF SPATULAS CROCKS, OIL TINS & SALT CELLAR ('east-spatula-rack') ---
  // Three grand flared ceramic/titanium crocks holding our iconic 30-spatula bouquet (+ Golden Keynote Spatula!)
  const crockCenters = [
    { x: 18.50, z: 3.18, r: 0.17, h: 0.34 },
    { x: 18.28, z: 3.66, r: 0.20, h: 0.38 },
    { x: 18.62, z: 3.98, r: 0.16, h: 0.31 },
  ];
  for (let c = 0; c < crockCenters.length; c++) {
    const ck = crockCenters[c];
    metalParts.push(placedGeo(THREE, new THREE.CylinderGeometry(ck.r * 1.12, ck.r * 0.85, ck.h, 12), ck.x, 1.085 + ck.h * 0.5, ck.z));
    copperParts.push(placedGeo(THREE, new THREE.TorusGeometry(ck.r * 1.10, 0.016, 6, 12), ck.x, 1.085 + ck.h - 0.02, ck.z, Math.PI * 0.5, 0, 0));
    pushEmissive(placedGeo(THREE, new THREE.TorusGeometry(ck.r * 0.88, 0.010, 5, 12), ck.x, 1.11, ck.z, Math.PI * 0.5, 0, 0), 0);
  }
  // Artisanal copper olive oil tins & earthenware salt cellar (exact keynote kitchen digital-twin gag!)
  copperParts.push(placedGeo(THREE, new THREE.CylinderGeometry(0.072, 0.072, 0.29, 8), 18.18, 1.23, 2.66));
  copperParts.push(placedGeo(THREE, new THREE.CylinderGeometry(0.062, 0.062, 0.24, 8), 18.38, 1.205, 2.48));
  walnutParts.push(placedGeo(THREE, new THREE.CylinderGeometry(0.092, 0.080, 0.14, 10), 18.15, 1.155, 2.25));

  // --- D. OVERHEAD PRISMATIC KEYNOTE RANGE HOOD & STUDIO KEY-LIGHTS (Folded into static metal/emissive!) ---
  metalParts.push(placedGeo(THREE, new THREE.BoxGeometry(1.42, 0.22, 4.55), 18.52, 3.38, 0));
  metalParts.push(placedGeo(THREE, new THREE.BoxGeometry(0.92, 0.42, 3.45), 18.60, 3.68, 0));
  const strutCoords = [[-0.32, -1.55], [-0.32, 1.55], [0.42, -1.55], [0.42, 1.55]];
  for (let i = 0; i < strutCoords.length; i++) {
    metalParts.push(placedGeo(THREE, new THREE.CylinderGeometry(0.032, 0.032, 0.88, 6), 18.52 + strutCoords[i][0], 4.30, strutCoords[i][1]));
  }
  // Dual angled KeyPulse broadcast studio lamps aimed right at the GPU oven!
  metalParts.push(placedGeo(THREE, new THREE.CylinderGeometry(0.14, 0.19, 0.26, 8), 17.86, 3.30, -1.25, 0, 0, -0.65));
  metalParts.push(placedGeo(THREE, new THREE.CylinderGeometry(0.14, 0.19, 0.26, 8), 17.86, 3.30, 1.25, 0, 0, -0.65));
  pushEmissive(placedGeo(THREE, new THREE.BoxGeometry(1.24, 0.045, 4.25), 18.52, 3.26, 0), 0);
  pushEmissive(placedGeo(THREE, new THREE.CylinderGeometry(0.12, 0.12, 0.04, 8), 17.77, 3.21, -1.25, 0, 0, -0.65), 0);
  pushEmissive(placedGeo(THREE, new THREE.CylinderGeometry(0.12, 0.12, 0.04, 8), 17.77, 3.21, 1.25, 0, 0, -0.65), 0);
  wireframeParts.push(placedGeo(THREE, new THREE.BoxGeometry(1.48, 0.68, 4.62, 3, 2, 6), 18.54, 3.55, 0));

  // --- E. REAR 3-BAY CURVED NEOCLASSICAL KEYNOTE ALCOVE & EMERALD GPU OVEN (X = 20.5..22.95, R <= 23.4m!) ---
  marbleParts.push(placedGeo(THREE, new THREE.BoxGeometry(2.30, 0.56, 4.90), 21.72, 0.28, 0));
  walnutParts.push(placedGeo(THREE, new THREE.BoxGeometry(2.20, 3.85, 0.86), 21.78, 2.48, -2.02));
  walnutParts.push(placedGeo(THREE, new THREE.BoxGeometry(2.20, 3.85, 0.86), 21.78, 2.48, 2.02));
  walnutParts.push(placedGeo(THREE, new THREE.BoxGeometry(2.25, 1.18, 4.96), 21.76, 3.66, 0));
  // Architectural stepped triangular prism pediment crown (strictly X = 20.75..22.75, ZERO glass-wall overhang!)
  walnutParts.push(placedGeo(THREE, new THREE.BoxGeometry(2.05, 0.26, 3.90), 21.75, 4.38, 0));
  walnutParts.push(placedGeo(THREE, new THREE.BoxGeometry(1.65, 0.22, 2.45), 21.75, 4.60, 0));
  // Rear wall backing behind oven cavity (X = 22.65..22.95)
  walnutParts.push(placedGeo(THREE, new THREE.BoxGeometry(0.30, 2.55, 3.30), 22.80, 1.82, 0));

  // Exposed heavy-duty naked copper liquid-cooling busbars arching boldly over the hearth (P2 foreshadow!)
  for (let b = 0; b < 4; b++) {
    const zOff = -1.18 + b * 0.785;
    copperParts.push(placedGeo(THREE, new THREE.CylinderGeometry(0.072, 0.072, 1.50, 8), 20.66, 3.62, zOff));
    copperParts.push(placedGeo(THREE, new THREE.TorusGeometry(0.18, 0.068, 6, 8, Math.PI * 0.5), 20.84, 4.35, zOff, 0, 0, Math.PI * 0.5));
    // Copper quick-disconnect manifold collars
    metalParts.push(placedGeo(THREE, new THREE.CylinderGeometry(0.095, 0.095, 0.11, 8), 20.66, 3.38, zOff));
    metalParts.push(placedGeo(THREE, new THREE.CylinderGeometry(0.095, 0.095, 0.11, 8), 20.66, 3.95, zOff));
  }
  copperParts.push(placedGeo(THREE, new THREE.BoxGeometry(0.16, 0.16, 4.15), 20.62, 3.16, 0));
  pushEmissive(placedGeo(THREE, new THREE.CylinderGeometry(0.042, 0.042, 4.05, 8), 20.56, 3.38, 0, Math.PI * 0.5, 0, 0), 0);
  pushEmissive(placedGeo(THREE, new THREE.CylinderGeometry(0.042, 0.042, 4.05, 8), 20.56, 3.95, 0, Math.PI * 0.5, 0, 0), 0);
  // Vertical glowing emerald prism light-pipes framing the left & right walnut hearth piers!
  pushEmissive(placedGeo(THREE, new THREE.BoxGeometry(0.055, 3.45, 0.065), 20.68, 2.38, -1.62), 0);
  pushEmissive(placedGeo(THREE, new THREE.BoxGeometry(0.055, 3.45, 0.065), 20.68, 2.38, 1.62), 0);

  // Built-in Double-Wide Emerald GPU Oven Stainless Chassis & Cavity
  metalParts.push(placedGeo(THREE, new THREE.BoxGeometry(0.32, 0.16, 3.12), 20.62, 0.64, 0));
  metalParts.push(placedGeo(THREE, new THREE.BoxGeometry(0.36, 0.68, 3.12), 20.64, 2.58, 0));
  metalParts.push(placedGeo(THREE, new THREE.BoxGeometry(0.32, 1.62, 0.28), 20.62, 1.48, -1.42));
  metalParts.push(placedGeo(THREE, new THREE.BoxGeometry(0.32, 1.62, 0.28), 20.62, 1.48, 1.42));
  // Upper fascia thermal exhaust louvers
  for (let lv = 0; lv < 3; lv++) {
    metalParts.push(placedGeo(THREE, new THREE.BoxGeometry(0.06, 0.025, 2.75), 20.44, 2.83 + lv * 0.055, 0));
  }
  // Cavity walls & copper rack rails
  metalParts.push(placedGeo(THREE, new THREE.BoxGeometry(1.92, 0.06, 2.56), 21.62, 0.72, 0));
  metalParts.push(placedGeo(THREE, new THREE.BoxGeometry(1.92, 0.06, 2.56), 21.62, 2.22, 0));
  metalParts.push(placedGeo(THREE, new THREE.BoxGeometry(1.92, 1.52, 0.06), 21.62, 1.47, -1.27));
  metalParts.push(placedGeo(THREE, new THREE.BoxGeometry(1.92, 1.52, 0.06), 21.62, 1.47, 1.27));
  copperParts.push(placedGeo(THREE, new THREE.BoxGeometry(1.78, 0.03, 0.05), 21.58, 1.38, -1.20));
  copperParts.push(placedGeo(THREE, new THREE.BoxGeometry(1.78, 0.03, 0.05), 21.58, 1.38, 1.20));
  // 6 chunky rotary temperature dials flanking digital fascia readout
  const knobZs = [-1.32, -1.08, -0.84, 0.84, 1.08, 1.32];
  for (let k = 0; k < knobZs.length; k++) {
    metalParts.push(placedGeo(THREE, new THREE.CylinderGeometry(0.062, 0.068, 0.09, 10), 20.44, 2.56, knobZs[k], 0, 0, Math.PI * 0.5));
    copperParts.push(placedGeo(THREE, new THREE.TorusGeometry(0.068, 0.011, 6, 10), 20.47, 2.56, knobZs[k], 0, Math.PI * 0.5, 0));
  }
  // Serpentine molten heating coils inside oven cavity + radiant side diffuser bars + deep core hearth plate (Channel 1!)
  for (let zc = -0.98; zc <= 0.99; zc += 0.39) {
    pushEmissive(placedGeo(THREE, new THREE.CylinderGeometry(0.036, 0.036, 1.66, 6), 21.58, 2.12, zc, 0, 0, Math.PI * 0.5), 1);
    pushEmissive(placedGeo(THREE, new THREE.CylinderGeometry(0.036, 0.036, 1.66, 6), 21.58, 0.82, zc, 0, 0, Math.PI * 0.5), 1);
  }
  // Radiant side cavity glow rails + lower hearth exhaust slit so oven reads unmistakably from 25m away!
  pushEmissive(placedGeo(THREE, new THREE.BoxGeometry(1.65, 0.08, 0.06), 21.55, 1.48, -1.21), 1);
  pushEmissive(placedGeo(THREE, new THREE.BoxGeometry(1.65, 0.08, 0.06), 21.55, 1.48, 1.21), 1);
  pushEmissive(placedGeo(THREE, new THREE.BoxGeometry(0.08, 1.32, 2.34), 22.54, 1.47, 0), 1);
  pushEmissive(placedGeo(THREE, new THREE.BoxGeometry(0.06, 0.07, 2.65), 20.54, 0.52, 0), 1);

  wireframeParts.push(placedGeo(THREE, new THREE.BoxGeometry(2.36, 4.42, 5.02, 4, 6, 6), 21.75, 2.21, 0));

  // --- F. FLANKING ANGLED WALNUT & MARBLE CABINET WINGS (Tightly contoured inside R <= 23.40m!) ---
  const wings = [
    { px: 21.55, pz: -2.42, yaw: 0.31, dir: -1 },
    { px: 21.55, pz: 2.42, yaw: -0.31, dir: 1 },
  ];
  for (let w = 0; w < wings.length; w++) {
    const wg = wings[w];
    const zMid = wg.dir * 1.90;
    walnutParts.push(wingGeo(THREE, new THREE.BoxGeometry(1.30, 0.92, 3.75), wg.px, wg.pz, wg.yaw, 0.12, 0.46, zMid));
    marbleParts.push(wingGeo(THREE, new THREE.BoxGeometry(1.40, 0.10, 3.82), wg.px, wg.pz, wg.yaw, 0.10, 0.97, zMid));
    marbleParts.push(wingGeo(THREE, new THREE.BoxGeometry(0.14, 1.38, 3.76), wg.px, wg.pz, wg.yaw, 0.68, 1.68, zMid));
    // Upper floating walnut display cabinetry with bespoke neoclassical brass/titanium door-frame millwork!
    walnutParts.push(wingGeo(THREE, new THREE.BoxGeometry(0.92, 1.45, 3.75), wg.px, wg.pz, wg.yaw, 0.28, 3.45, zMid));
    for (let d = 0; d < 3; d++) {
      const dz = wg.dir * (0.68 + d * 1.18);
      // Recessed bevelled brass door-panel frame & vertical sleek brushed-titanium pull handle
      copperParts.push(wingGeo(THREE, new THREE.BoxGeometry(0.03, 1.16, 0.035), wg.px, wg.pz, wg.yaw, -0.19, 3.45, dz - 0.46));
      copperParts.push(wingGeo(THREE, new THREE.BoxGeometry(0.03, 1.16, 0.035), wg.px, wg.pz, wg.yaw, -0.19, 3.45, dz + 0.46));
      copperParts.push(wingGeo(THREE, new THREE.BoxGeometry(0.03, 0.035, 0.95), wg.px, wg.pz, wg.yaw, -0.19, 4.02, dz));
      copperParts.push(wingGeo(THREE, new THREE.BoxGeometry(0.03, 0.035, 0.95), wg.px, wg.pz, wg.yaw, -0.19, 2.88, dz));
      metalParts.push(wingGeo(THREE, new THREE.BoxGeometry(0.045, 0.34, 0.028), wg.px, wg.pz, wg.yaw, -0.21, 3.18, dz - wg.dir * 0.36));
    }
    // Crown molding lip along upper cabinet top
    copperParts.push(wingGeo(THREE, new THREE.BoxGeometry(0.06, 0.055, 3.78), wg.px, wg.pz, wg.yaw, -0.18, 4.18, zMid));
    walnutParts.push(wingGeo(THREE, new THREE.BoxGeometry(0.55, 0.08, 3.50), wg.px, wg.pz, wg.yaw, 0.40, 1.82, zMid));
    pushEmissive(wingGeo(THREE, new THREE.BoxGeometry(0.06, 0.04, 3.55), wg.px, wg.pz, wg.yaw, -0.10, 2.71, zMid), 0);
    for (let s = 0; s < 3; s++) {
      const sz = wg.dir * (0.72 + s * 1.12);
      metalParts.push(wingGeo(THREE, new THREE.BoxGeometry(0.28, 0.18, 0.60), wg.px, wg.pz, wg.yaw, 0.36, 1.96, sz));
      pushEmissive(wingGeo(THREE, new THREE.BoxGeometry(0.03, 0.05, 0.52), wg.px, wg.pz, wg.yaw, 0.21, 1.96, sz), 0);
      copperParts.push(wingGeo(THREE, new THREE.CylinderGeometry(0.12, 0.15, 0.28, 8), wg.px, wg.pz, wg.yaw, 0.12, 1.16, sz + wg.dir * 0.20));
    }
    wireframeParts.push(wingGeo(THREE, new THREE.BoxGeometry(1.42, 4.10, 3.82, 3, 5, 5), wg.px, wg.pz, wg.yaw, 0.14, 2.05, zMid));
  }

  // Create our 5 core static meshes (5 draw calls for the ENTIRE luxury architectural kitchen!)
  const walnutMesh = new THREE.Mesh(trackGeo(mergeGeometries(THREE, walnutParts)), matWalnut);
  walnutMesh.castShadow = true;
  walnutMesh.receiveShadow = true;

  const marbleMesh = new THREE.Mesh(trackGeo(mergeGeometries(THREE, marbleParts)), matMarble);
  marbleMesh.castShadow = true;
  marbleMesh.receiveShadow = true;

  const metalMesh = new THREE.Mesh(trackGeo(mergeGeometries(THREE, metalParts)), matTitanium);
  metalMesh.castShadow = true;
  metalMesh.receiveShadow = true;

  const copperMesh = new THREE.Mesh(trackGeo(mergeGeometries(THREE, copperParts)), matCopper);
  copperMesh.castShadow = true;

  const emissiveUnifiedMesh = new THREE.Mesh(
    trackGeo(mergeGeometries(THREE, emissiveParts, emissiveChannels)),
    matUnifiedEmissive,
  );

  group.add(walnutMesh, marbleMesh, metalMesh, copperMesh, emissiveUnifiedMesh);

  // Conditional Wireframe Digital-Twin Overlay (hidden when idle!)
  const wireframeShellMesh = new THREE.Mesh(trackGeo(mergeGeometries(THREE, wireframeParts)), matWireframeTwin);
  wireframeShellMesh.visible = false;
  wireframeShellMesh.renderOrder = 3;
  group.add(wireframeShellMesh);

  // -------------------------------------------------------------------------
  // 3. HINGED REINFORCED GPU OVEN DOOR (2 DCs — pivots open & blasts off!)
  // -------------------------------------------------------------------------
  const ovenDoorGroup = new THREE.Group();
  const OVEN_DOOR_HOME = new THREE.Vector3(20.47, 0.72, 0);
  ovenDoorGroup.position.copy(OVEN_DOOR_HOME);

  const doorFrameParts = [
    placedGeo(THREE, new THREE.BoxGeometry(0.09, 0.17, 2.58), 0, 0.085, 0),
    placedGeo(THREE, new THREE.BoxGeometry(0.09, 0.22, 2.58), 0, 1.38, 0),
    placedGeo(THREE, new THREE.BoxGeometry(0.09, 1.48, 0.26), 0, 0.74, -1.16),
    placedGeo(THREE, new THREE.BoxGeometry(0.09, 1.48, 0.26), 0, 0.74, 1.16),
    placedGeo(THREE, new THREE.CylinderGeometry(0.032, 0.032, 2.18, 10), -0.16, 1.36, 0, Math.PI * 0.5, 0, 0),
    placedGeo(THREE, new THREE.CylinderGeometry(0.024, 0.028, 0.14, 8), -0.08, 1.36, -0.92, 0, 0, Math.PI * 0.5),
    placedGeo(THREE, new THREE.CylinderGeometry(0.024, 0.028, 0.14, 8), -0.08, 1.36, 0.92, 0, 0, Math.PI * 0.5),
  ];
  const doorFrameMesh = new THREE.Mesh(trackGeo(mergeGeometries(THREE, doorFrameParts)), matTitanium);
  doorFrameMesh.castShadow = true;

  const doorGlassMesh = new THREE.Mesh(
    trackGeo(placedGeo(THREE, new THREE.BoxGeometry(0.035, 1.12, 2.10), 0.01, 0.74, 0)),
    matOvenGlass,
  );
  doorGlassMesh.renderOrder = 2;
  ovenDoorGroup.add(doorFrameMesh, doorGlassMesh);
  group.add(ovenDoorGroup);

  // -------------------------------------------------------------------------
  // 4. ANIMATED HERO PROP: 50-LB BAKING VGX-9000 SUPERBOARD TRAY (1 SINGLE DC!)
  // -------------------------------------------------------------------------
  const superboardTex = createSuperboardTextures(THREE);
  if (superboardTex.map) ownedTextures.push(superboardTex.map);
  if (superboardTex.emissiveMap) ownedTextures.push(superboardTex.emissiveMap);

  const matSuperboard = trackMat(new THREE.MeshStandardMaterial({
    color: superboardTex.map ? 0xffffff : 0xe6b84c,
    map: superboardTex.map,
    emissive: new THREE.Color(0x4cff2a),
    emissiveMap: superboardTex.emissiveMap,
    emissiveIntensity: 1.85,
    roughness: 0.20,
    metalness: 0.88,
  }));

  const sbParts = [
    placedGeo(THREE, new THREE.BoxGeometry(1.24, 0.074, 2.08), 0, 0, 0),
    placedGeo(THREE, new THREE.TorusGeometry(0.10, 0.025, 6, 10, Math.PI), 0, 0.035, -1.08, 0, Math.PI * 0.5, 0),
    placedGeo(THREE, new THREE.TorusGeometry(0.10, 0.025, 6, 10, Math.PI), 0, 0.035, 1.08, 0, Math.PI * 0.5, 0),
  ];
  for (let gx = 0; gx < 2; gx++) {
    for (let gz = 0; gz < 4; gz++) {
      sbParts.push(placedGeo(THREE, new THREE.BoxGeometry(0.39, 0.13, 0.37), -0.28 + gx * 0.56, 0.095, -0.72 + gz * 0.48));
    }
  }
  const SUPERBOARD_HOME = new THREE.Vector3(21.45, 1.46, 0);
  const superboardMesh = new THREE.Mesh(trackGeo(mergeGeometries(THREE, sbParts)), matSuperboard);
  superboardMesh.position.copy(SUPERBOARD_HOME);
  superboardMesh.rotation.z = 0.13; // Tilted slightly toward -X so the 8 glowing GPU dies showcase through the oven glass!
  group.add(superboardMesh);

  // -------------------------------------------------------------------------
  // 5. LIVE DIGITAL OVEN FASCIA DISPLAY (@81 + fallback) & PRISMVERSE HOLO TAG
  // -------------------------------------------------------------------------
  let ovenDisplayCtrl = null;
  if (inworldGraphics && typeof inworldGraphics.createOvenDisplay === 'function') {
    try {
      ovenDisplayCtrl = inworldGraphics.createOvenDisplay({ width: 512, height: 128 });
    } catch (_) {
      ovenDisplayCtrl = null;
    }
  }
  if (!ovenDisplayCtrl) {
    ovenDisplayCtrl = createLocalOvenDisplay(THREE);
  }

  const ovenDisplayMat = trackMat(new THREE.MeshBasicMaterial({
    map: ovenDisplayCtrl ? ovenDisplayCtrl.texture : null,
    color: ovenDisplayCtrl ? 0xffffff : 0x4cff1a,
    toneMapped: false,
  }));
  const ovenDisplayMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.42, 0.36)), ovenDisplayMat);
  ovenDisplayMesh.position.set(20.44, 2.57, 0);
  ovenDisplayMesh.rotation.y = -Math.PI * 0.5;
  group.add(ovenDisplayMesh);

  // Floating Holographic "[PRISMVERSE DIGITAL TWIN — NOT REAL]" Billboard (hidden when idle!)
  let holoTagTex = null;
  if (inworldGraphics && typeof inworldGraphics.getPrismVerseWireframeTagTexture === 'function') {
    try {
      const res = inworldGraphics.getPrismVerseWireframeTagTexture();
      holoTagTex = res && res.isTexture ? res : (res && res.texture ? res.texture : null);
    } catch (_) {
      holoTagTex = null;
    }
  }
  if (!holoTagTex) {
    holoTagTex = createLocalDigitalTwinTagTexture(THREE);
    if (holoTagTex) ownedTextures.push(holoTagTex);
  }

  const holoTagMat = trackMat(new THREE.MeshBasicMaterial({
    map: holoTagTex,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
    toneMapped: false,
  }));
  const holoTagMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.0, 0.75)), holoTagMat);
  // Sits 14cm forward of the range hood canopy so the dark HUD backing crisply masks wireframe lines behind text!
  holoTagMesh.position.set(17.56, 3.66, 0);
  holoTagMesh.rotation.y = -Math.PI * 0.5;
  holoTagMesh.visible = false;
  holoTagMesh.renderOrder = 6;
  group.add(holoTagMesh);

  // -------------------------------------------------------------------------
  // 6. INSTANCED BALLISTIC PROPS: 30 ICONIC SPATULAS (1 GOLDEN!) + 44 DEBRIS
  // -------------------------------------------------------------------------
  const SPATULA_COUNT = 30;
  const GOLDEN_SPATULA_INDEX = 13;
  const spatulaMesh = new THREE.InstancedMesh(trackGeo(buildSpatulaGeometry(THREE)), matSpatula, SPATULA_COUNT);
  spatulaMesh.castShadow = true;
  spatulaMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

  const spatulas = [];
  const tmpColor = new THREE.Color();
  for (let i = 0; i < SPATULA_COUNT; i++) {
    const ck = crockCenters[i % crockCenters.length];
    const isGolden = i === GOLDEN_SPATULA_INDEX;
    const angle = (i / SPATULA_COUNT) * Math.PI * 2 * 2.6 + (i % 3) * 0.65;
    const radial = isGolden ? 0.0 : 0.032 + ((i * 7) % 10) * 0.011;
    const homeX = ck.x + Math.cos(angle) * radial;
    const homeY = isGolden ? 1.28 : 1.18 + ((i * 3) % 5) * 0.022;
    const homeZ = ck.z + Math.sin(angle) * radial;
    // Bold flared bouquet silhouette — theatrical 1.48x keynote scale (1.82x for the Golden Keynote Spatula!)
    const tiltX = isGolden ? 0.04 : Math.sin(angle) * (0.20 + (i % 4) * 0.095);
    const tiltZ = isGolden ? -0.05 : -Math.cos(angle) * (0.20 + (i % 4) * 0.095);
    const scale = isGolden ? 1.82 : 1.36 + (i % 5) * 0.085;

    spatulas.push({
      homePos: new THREE.Vector3(homeX, homeY, homeZ),
      homeRot: new THREE.Euler(tiltX, angle, tiltZ),
      pos: new THREE.Vector3(homeX, homeY, homeZ),
      rot: new THREE.Euler(tiltX, angle, tiltZ),
      vel: new THREE.Vector3(),
      angVel: new THREE.Vector3(),
      scale,
      launched: false,
      settled: false,
    });

    tmpColor.setHex(isGolden ? 0xffd23f : i % 5 === 0 ? 0x8ef5a8 : 0xe2eaf2);
    spatulaMesh.setColorAt(i, tmpColor);
  }
  if (spatulaMesh.instanceColor) spatulaMesh.instanceColor.needsUpdate = true;
  group.add(spatulaMesh);

  const DEBRIS_COUNT = 44;
  const debrisMesh = new THREE.InstancedMesh(trackGeo(new THREE.DodecahedronGeometry(0.16, 0)), matDebris, DEBRIS_COUNT);
  debrisMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

  const debrisPool = [];
  for (let i = 0; i < DEBRIS_COUNT; i++) {
    debrisPool.push({
      active: false,
      settled: false,
      pos: new THREE.Vector3(0, -10, 0),
      vel: new THREE.Vector3(),
      rot: new THREE.Euler(),
      angVel: new THREE.Vector3(),
      sx: 1,
      sy: 1,
      sz: 1,
    });
    tmpColor.setHex(i % 4 === 0 ? 0x202630 : i % 4 === 1 ? 0x4b2f1e : i % 4 === 2 ? 0xc87d40 : 0x4cff42);
    debrisMesh.setColorAt(i, tmpColor);
  }
  if (debrisMesh.instanceColor) debrisMesh.instanceColor.needsUpdate = true;
  group.add(debrisMesh);

  // -------------------------------------------------------------------------
  // 7. POOLED THERMAL BURST VFX: STEAM / EMBER PLUMES + EXPANDING SHOCKWAVE RING
  // -------------------------------------------------------------------------
  const VFX_COUNT = 40;
  const vfxMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  }));
  const vfxMesh = new THREE.InstancedMesh(trackGeo(new THREE.OctahedronGeometry(0.24, 1)), vfxMat, VFX_COUNT);
  vfxMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

  const vfxPool = [];
  for (let i = 0; i < VFX_COUNT; i++) {
    vfxPool.push({
      active: false,
      age: 0,
      life: 1,
      pos: new THREE.Vector3(0, -20, 0),
      vel: new THREE.Vector3(),
      rot: new THREE.Euler(),
      startScale: 0.3,
      endScale: 1.5,
    });
    tmpColor.setHex(0x4cff38);
    vfxMesh.setColorAt(i, tmpColor);
  }
  if (vfxMesh.instanceColor) vfxMesh.instanceColor.needsUpdate = true;
  group.add(vfxMesh);

  const shockwaveMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0x56ff32,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  }));
  const shockwaveRingMesh = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.72, 1.0, 36)), shockwaveMat);
  shockwaveRingMesh.rotation.x = -Math.PI * 0.5;
  shockwaveRingMesh.position.set(17.4, 0.04, 0);
  shockwaveRingMesh.visible = false;
  shockwaveRingMesh.renderOrder = 5;
  group.add(shockwaveRingMesh);

  // -------------------------------------------------------------------------
  // 8. STATE, PHYSICS & INTERACTION LOGIC (ZERO PER-FRAME ALLOCATIONS!)
  // -------------------------------------------------------------------------
  const scratchMat4 = new THREE.Matrix4();
  const scratchQuat = new THREE.Quaternion();
  const scratchPos = new THREE.Vector3();
  const scratchScale = new THREE.Vector3();
  const scratchColorA = new THREE.Color();
  const scratchColorB = new THREE.Color();
  const ZERO_SCALE = new THREE.Vector3(0, 0, 0);
  const BURST_CENTER = new THREE.Vector3(17.4, 0.9, 0);

  let elapsedTime = 0;
  let currentPhase = 1;
  let phaseProgress = 0;
  let defeatedCount = 0;
  let runNumber = 1;
  let goldenSpatulaFound = false;
  let synergyCount = 0;
  let lastDisplayMode = 'ready';

  let glitchTimer = 0;
  let glitchMax = 0.8;
  let holoTagTimer = 0;
  let synergyTimer = 0;
  let rattleTimer = 0;
  let shockwaveTimer = 0;
  const shockwaveDuration = 1.15;
  let ambientSteamTimer = 0;
  let debrisCursor = 0;
  let vfxCursor = 0;

  let ovenStage = 0; // 0 = intact, 1 = preheated/ajar, 2 = detonated/smashed
  let ovenDoorAngle = 0;
  let ovenDoorTargetAngle = 0;
  let ovenDoorDetached = false;
  const ovenDoorVel = new THREE.Vector3();
  const ovenDoorAngVel = new THREE.Vector3();

  let superboardDetached = false;
  let superboardSlide = 0;
  const superboardVel = new THREE.Vector3();
  const superboardAngVel = new THREE.Vector3();

  let rngState = 682026;
  function rand() {
    rngState = (rngState * 1664525 + 1013904223) >>> 0;
    return rngState / 4294967296;
  }

  function spawnVfxPuff(x, y, z, vx, vy, vz, life, startScale, endScale, colorHex) {
    const idx = vfxCursor;
    vfxCursor = (vfxCursor + 1) % VFX_COUNT;
    const p = vfxPool[idx];
    p.active = true;
    p.age = 0;
    p.life = life;
    p.pos.set(x, y, z);
    p.vel.set(vx, vy, vz);
    p.rot.set(rand() * 6.28, rand() * 6.28, rand() * 6.28);
    p.startScale = startScale;
    p.endScale = endScale;
    tmpColor.setHex(colorHex);
    vfxMesh.setColorAt(idx, tmpColor);
    if (vfxMesh.instanceColor) vfxMesh.instanceColor.needsUpdate = true;
  }

  function spawnDebrisBurst(x, y, z, count, dirX, dirZ, speed, colorHex) {
    for (let i = 0; i < count; i++) {
      const idx = debrisCursor;
      debrisCursor = (debrisCursor + 1) % DEBRIS_COUNT;
      const d = debrisPool[idx];
      d.active = true;
      d.settled = false;
      d.pos.set(x + (rand() - 0.5) * 0.9, y + rand() * 0.6, z + (rand() - 0.5) * 0.9);
      const spreadAngle = (rand() - 0.5) * 2.2;
      const baseDirX = dirX !== 0 || dirZ !== 0 ? dirX : -1;
      const baseDirZ = dirX !== 0 || dirZ !== 0 ? dirZ : (rand() - 0.5);
      const cosA = Math.cos(spreadAngle);
      const sinA = Math.sin(spreadAngle);
      d.vel.set(
        (baseDirX * cosA - baseDirZ * sinA) * speed * (0.45 + rand() * 0.85),
        3.2 + rand() * 6.5,
        (baseDirX * sinA + baseDirZ * cosA) * speed * (0.45 + rand() * 0.85),
      );
      d.rot.set(rand() * 6.28, rand() * 6.28, rand() * 6.28);
      d.angVel.set((rand() - 0.5) * 14, (rand() - 0.5) * 14, (rand() - 0.5) * 14);
      d.sx = 0.55 + rand() * 1.1;
      d.sy = 0.35 + rand() * 0.85;
      d.sz = 0.55 + rand() * 1.1;
      tmpColor.setHex(colorHex);
      debrisMesh.setColorAt(idx, tmpColor);
    }
    if (debrisMesh.instanceColor) debrisMesh.instanceColor.needsUpdate = true;
  }

  function launchSpatulaFountain(power = 1.0, dirX = -1, dirZ = 0) {
    let anyNew = false;
    for (let i = 0; i < SPATULA_COUNT; i++) {
      const sp = spatulas[i];
      if (sp.launched && sp.settled) continue;
      sp.launched = true;
      sp.settled = false;
      anyNew = true;
      const a = rand() * Math.PI * 2;
      const spd = (3.0 + rand() * 5.8) * power;
      sp.vel.set(
        dirX * (2.5 + rand() * 4.0) * power + Math.cos(a) * spd * 0.55,
        4.8 + rand() * 6.2 * power,
        dirZ * (1.8 + rand() * 3.0) * power + Math.sin(a) * spd * 0.75,
      );
      sp.angVel.set((rand() - 0.5) * 18, (rand() - 0.5) * 16, (rand() - 0.5) * 18);
    }
    if (anyNew && !goldenSpatulaFound) {
      goldenSpatulaFound = true;
      emit('meta:secret', {
        secretId: 'golden_spatula_bouquet',
        zoneId: ZONE_ID,
        reason: 'Unleashed the Keynote Bouquet of Spatulas (including the Golden Spatula!)',
      });
      emit('worklink:chat', {
        speakerId: 'system',
        speakerName: 'WorkLink',
        role: 'Penthouse Cam',
        text: 'Wait — why were there twenty-four spatulas in his executive kitchen?',
        tag: 'easter_egg',
      });
    }
  }

  function triggerDigitalTwinGlitch(duration = 0.85, showTag = true) {
    glitchMax = Math.max(duration, 0.35);
    glitchTimer = Math.max(glitchTimer, duration);
    if (showTag) holoTagTimer = Math.max(holoTagTimer, duration + 1.4);
  }

  function triggerOvenPullSynergy(payload = {}) {
    synergyTimer = 2.6;
    synergyCount++;
    rattleTimer = 0.9;
    if (!ovenDoorDetached) ovenDoorTargetAngle = 1.46;
    triggerDigitalTwinGlitch(0.8, true);

    for (let i = 0; i < 14; i++) {
      spawnVfxPuff(
        20.3,
        1.15 + rand() * 0.85,
        (rand() - 0.5) * 1.4,
        -(4.2 + rand() * 6.5),
        0.6 + rand() * 2.4,
        (rand() - 0.5) * 3.2,
        0.7 + rand() * 0.55,
        0.32,
        1.65,
        i % 3 === 0 ? 0xff9a2e : 0x4cff38,
      );
    }
    if (materials && typeof materials.flashImpact === 'function') {
      materials.flashImpact(0x4cff1a, 3.4, BURST_CENTER);
    }
    emit('arena:interactive', {
      kind: 'oven_pull_synergy',
      zoneId: ZONE_ID,
      bonus: 'OVERCLOCKED ROAST',
      radiusMultiplier: 1.35,
      thermalBoost: 1.25,
      synergyCount,
      pos: { x: 19.6, y: 1.3, z: 0 },
      source: payload,
    });
    if (synergyCount === 2) {
      emit('meta:achievement', {
        id: 'chef_mercer',
        title: 'Fresh Out of the Oven',
        desc: 'Double-baked a 50-lb VGX-9000 directly out of the Prism Penthouse Keynote Oven.',
      });
      emit('worklink:chat', {
        speakerId: 'system',
        speakerName: 'WorkLink',
        role: 'Penthouse Cam',
        text: 'He just used the actual kitchen oven to overclock that board. Compliance is screaming.',
        tag: 'synergy',
      });
    }
    emit('audio:sfx', { id: 'p1_01_oven_telegraph', pos: { x: 19.6, y: 1.5, z: 0 }, volume: 0.95, pitch: 1.08 });
    return { bonus: 'OVERCLOCKED ROAST', radiusMultiplier: 1.35, thermalBoost: 1.25 };
  }

  function triggerThermalBurst(hitPos, dir) {
    if (ovenStage >= 2) return;
    ovenStage = 2;
    shockwaveTimer = shockwaveDuration;
    rattleTimer = 1.2;
    triggerDigitalTwinGlitch(2.3, true);

    ovenDoorDetached = true;
    // Launch clean arc OVER the 1.08m kitchen island onto the open marble combat floor (X ~ 14.8, zero clipping!)
    ovenDoorVel.set(-10.8, 5.8, (rand() - 0.5) * 3.4);
    ovenDoorAngVel.set(2.2, -3.4, 4.8);

    superboardDetached = true;
    superboardVel.set(-6.2, 4.2, (rand() - 0.5) * 1.8);
    superboardAngVel.set(1.2, 4.2, -2.5);

    launchSpatulaFountain(1.35, -1, 0);
    spawnDebrisBurst(19.6, 1.3, 0, 18, -1, 0, 8.5, 0xff7b29);
    spawnDebrisBurst(18.4, 1.0, 0, 10, -1, 0, 6.2, 0x1e252e);

    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const spd = 2.8 + rand() * 5.8;
      spawnVfxPuff(
        18.6 + (rand() - 0.5) * 1.6,
        0.5 + rand() * 1.3,
        (rand() - 0.5) * 2.2,
        Math.cos(a) * spd - 2.4,
        1.8 + rand() * 4.5,
        Math.sin(a) * spd,
        0.95 + rand() * 0.75,
        0.45,
        2.35,
        i % 2 === 0 ? 0x4cff32 : 0xff6e1a,
      );
    }

    if (materials && typeof materials.flashImpact === 'function') {
      materials.flashImpact(0xff7224, 5.0, BURST_CENTER);
    }

    const hazardPayload = {
      zoneId: ZONE_ID,
      propId: 'east-gpu-oven',
      kind: 'thermal_burst',
      x: 17.4,
      y: 0,
      z: 0,
      radius: 5.8,
      damageToEmployee: 78,
      damageToBoss: 55,
      poiseDamage: 45,
      knockback: 11.0,
      label: 'GPU OVEN THERMAL DETONATION',
    };
    emit('arena:zoneHazard', hazardPayload);
    emit('arena:interactive', {
      kind: 'gpu_oven_thermal_burst',
      zoneId: ZONE_ID,
      x: 17.4,
      z: 0,
      pos: { x: 17.4, y: 0, z: 0 },
      radius: 5.8,
      hazard: hazardPayload,
    });
    emit('fx:camera:trauma', { amount: 0.65, dir: { x: -1, y: 0, z: 0 }, fovKick: 4.5 });
    emit('audio:sfx', { id: 'env_oven_burst', pos: { x: 19.6, y: 1.4, z: 0 }, volume: 1.0, pitch: 0.96 });
    // Trigger Jett Mercer's real studio-voiced PrismVerse kitchen reveal line!
    const useAlt = (runNumber % 2) === 0;
    emit('dialogue:line', {
      speakerId: 'jett',
      lineId: useAlt ? 'boss_room_oven_alt' : 'boss_room_oven',
      voiceKey: useAlt ? 'boss_room_oven_alt' : 'boss_room_oven',
      text: useAlt
        ? 'Relax\u2014the kitchen was rendered in PrismVerse. Mostly.'
        : 'Surprise! The kitchen was rendered in real time! None of it is real!',
      priority: 2,
    });
    emit('worklink:chat', {
      speakerId: 'system',
      speakerName: 'WorkLink',
      role: 'Live Feed',
      text: 'Wait—when the kitchen oven blew up it glitched into PrismVerse wireframe?!',
      tag: 'digital_twin',
    });
  }

  // -------------------------------------------------------------------------
  // 9. DESTRUCTIBLE HANDLERS (SYNCED WITH arena-layout.js & arena-manager.js)
  // -------------------------------------------------------------------------
  const destructibles = [
    {
      id: 'east-kitchen-island',
      x: 18.2,
      z: 0,
      radius: 2.4,
      maxHp: 140,
      hp: 140,
      destroyed: false,
      onDamage(dmg, hitPos, dir) {
        rattleTimer = 0.65;
        triggerDigitalTwinGlitch(0.7, true);
        spawnDebrisBurst(18.2, 1.05, hitPos ? hitPos.z : 0, 5, dir ? dir.x : -1, dir ? dir.z : 0, 4.8, 0x1c222c);
      },
      onDestroy(hitPos, dir) {
        this.destroyed = true;
        triggerDigitalTwinGlitch(1.45, true);
        spawnDebrisBurst(18.2, 1.0, 0, 14, dir ? dir.x : -1, dir ? dir.z : 0, 7.2, 0x161d26);
        launchSpatulaFountain(0.85, dir ? dir.x : -1, dir ? dir.z : 0);
        emit('audio:sfx', { id: 'env_marble_crack', pos: { x: 18.2, y: 0.9, z: 0 }, volume: 0.9, pitch: 0.95 });
        emit('arena:propDestroyed', { id: 'east-kitchen-island', zoneId: ZONE_ID, x: 18.2, z: 0 });
      },
    },
    {
      id: 'east-gpu-oven',
      x: 19.6,
      z: 0,
      radius: 2.4,
      maxHp: 110,
      hp: 110,
      destroyed: false,
      onDamage() {
        rattleTimer = 0.7;
        triggerDigitalTwinGlitch(0.85, true);
        if (ovenStage === 0 && this.hp <= this.maxHp * 0.65) {
          ovenStage = 1;
          ovenDoorTargetAngle = 0.44;
          for (let i = 0; i < 8; i++) {
            spawnVfxPuff(20.3, 1.7, (rand() - 0.5) * 1.2, -2.5 - rand() * 2.5, 1.4 + rand() * 1.6, (rand() - 0.5) * 1.8, 0.85, 0.28, 1.25, 0xff7f24);
          }
          emit('audio:sfx', { id: 'p1_01_oven_telegraph', pos: { x: 19.6, y: 1.4, z: 0 }, volume: 0.85, pitch: 1.15 });
          emit('arena:interactive', { kind: 'oven_preheated', zoneId: ZONE_ID, pos: { x: 19.6, y: 1.4, z: 0 } });
        }
        spawnDebrisBurst(19.9, 1.5, 0, 4, -1, 0, 5.2, 0xc9783e);
      },
      onDestroy(hitPos, dir) {
        this.destroyed = true;
        triggerThermalBurst(hitPos, dir);
        emit('arena:propDestroyed', { id: 'east-gpu-oven', zoneId: ZONE_ID, x: 19.6, z: 0 });
      },
    },
    {
      id: 'east-espresso-station',
      x: 18.4,
      z: -4.2,
      radius: 1.5,
      maxHp: 60,
      hp: 60,
      destroyed: false,
      onDamage() {
        rattleTimer = 0.5;
        for (let i = 0; i < 5; i++) {
          spawnVfxPuff(18.4, 1.5, -3.6, -1.6 - rand() * 2.0, 1.5 + rand() * 2.2, (rand() - 0.5) * 1.5, 0.7, 0.18, 0.85, 0xffb84c);
        }
      },
      onDestroy(hitPos, dir) {
        this.destroyed = true;
        triggerDigitalTwinGlitch(0.65, false);
        spawnDebrisBurst(18.4, 1.35, -3.6, 9, dir ? dir.x : -1, dir ? dir.z : 0, 6.0, 0xd49b4a);
        for (let i = 0; i < 10; i++) {
          spawnVfxPuff(18.4, 1.4, -3.6, -2.2 - rand() * 3.0, 2.0 + rand() * 3.0, (rand() - 0.5) * 2.4, 0.9, 0.25, 1.35, 0xffa838);
        }
        emit('audio:sfx', { id: 'env_glass_shatter', pos: { x: 18.4, y: 1.3, z: -4.2 }, volume: 0.85, pitch: 1.08 });
        emit('arena:propDestroyed', { id: 'east-espresso-station', zoneId: ZONE_ID, x: 18.4, z: -4.2 });
      },
    },
    {
      id: 'east-spatula-rack',
      x: 18.4,
      z: 4.2,
      radius: 1.5,
      maxHp: 60,
      hp: 60,
      destroyed: false,
      onDamage() {
        rattleTimer = 0.85;
        launchSpatulaFountain(0.55, -1, 0.2);
      },
      onDestroy(hitPos, dir) {
        this.destroyed = true;
        launchSpatulaFountain(1.15, dir ? dir.x : -1, dir ? dir.z : 0.25);
        spawnDebrisBurst(18.4, 1.25, 3.7, 6, dir ? dir.x : -1, dir ? dir.z : 0, 5.5, 0x9faab6);
        emit('audio:sfx', { id: 'env_debris_metal', pos: { x: 18.4, y: 1.2, z: 4.2 }, volume: 0.92, pitch: 1.15 });
        emit('arena:propDestroyed', { id: 'east-spatula-rack', zoneId: ZONE_ID, x: 18.4, z: 4.2 });
      },
    },
  ];

  const destructibleById = new Map();
  for (let i = 0; i < destructibles.length; i++) {
    destructibleById.set(destructibles[i].id, destructibles[i]);
  }

  function applyPropDamageById(rawId, dmg, hitPos, dir) {
    const id = PROP_ID_ALIASES[rawId] || rawId;
    const prop = destructibleById.get(id);
    if (!prop || prop.destroyed) return false;
    prop.hp = Math.max(0, prop.hp - dmg);
    prop.onDamage(dmg, hitPos, dir);
    if (prop.hp <= 0) prop.onDestroy(hitPos, dir);
    return true;
  }

  const unsubs = [];
  if (ctx.bus && typeof ctx.bus.on === 'function') {
    unsubs.push(ctx.bus.on('arena:prop:damaged', (ev) => {
      if (!ev) return;
      const id = PROP_ID_ALIASES[ev.propId];
      if (!id) return;
      const prop = destructibleById.get(id);
      if (prop && !prop.destroyed) {
        prop.hp = typeof ev.hp === 'number' ? ev.hp : Math.max(0, prop.hp - 25);
        prop.onDamage(25, ev.pos, ev.impulse);
      }
    }));
    unsubs.push(ctx.bus.on('arena:prop:destroyed', (ev) => {
      if (!ev) return;
      const id = PROP_ID_ALIASES[ev.propId];
      if (!id) return;
      const prop = destructibleById.get(id);
      if (prop && !prop.destroyed) {
        prop.hp = 0;
        prop.onDestroy(ev.pos, ev.impulse);
      }
    }));
    unsubs.push(ctx.bus.on('boss:attack:active', (ev) => {
      if (!ev || !ev.attackId) return;
      if (String(ev.attackId).includes('oven') && ev.boss && ev.boss.x > 10.5 && Math.abs(ev.boss.z) < 9.5) {
        triggerOvenPullSynergy(ev);
      }
    }));
    unsubs.push(ctx.bus.on('fx:vfx:burst', (ev) => {
      if (!ev) return;
      if (ev.kind === 'p1_oven_pull:kitchen_tether') {
        triggerOvenPullSynergy(ev);
      }
    }));
  }

  // -------------------------------------------------------------------------
  // 10. INITIALIZE INSTANCE MATRICES CLEANLY BEFORE FIRST RENDER
  // -------------------------------------------------------------------------
  function syncSpatulaMatrices(rattleAmp) {
    for (let i = 0; i < SPATULA_COUNT; i++) {
      const sp = spatulas[i];
      scratchPos.copy(sp.pos);
      if (!sp.launched && rattleAmp > 0.001) {
        scratchPos.y += Math.abs(Math.sin(elapsedTime * 34.0 + i * 1.7)) * rattleAmp * 0.04;
      }
      scratchQuat.setFromEuler(sp.rot);
      scratchScale.setScalar(sp.scale);
      scratchMat4.compose(scratchPos, scratchQuat, scratchScale);
      spatulaMesh.setMatrixAt(i, scratchMat4);
    }
    spatulaMesh.instanceMatrix.needsUpdate = true;
  }

  function syncZeroPools() {
    scratchQuat.identity();
    scratchPos.set(0, -20, 0);
    scratchMat4.compose(scratchPos, scratchQuat, ZERO_SCALE);
    for (let i = 0; i < DEBRIS_COUNT; i++) debrisMesh.setMatrixAt(i, scratchMat4);
    debrisMesh.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < VFX_COUNT; i++) vfxMesh.setMatrixAt(i, scratchMat4);
    vfxMesh.instanceMatrix.needsUpdate = true;
  }

  syncSpatulaMatrices(0);
  syncZeroPools();

  // -------------------------------------------------------------------------
  // 11. PER-FRAME UPDATE LOOP (ZERO ALLOCATIONS, SILKY SMOOTH 60+ FPS)
  // -------------------------------------------------------------------------
  function update(dt, state = {}) {
    const step = Math.min(Math.max(dt || 0, 0), 0.05);
    elapsedTime += step;

    if (typeof state.phase === 'number') currentPhase = state.phase;
    if (typeof state.phaseProgress === 'number') {
      phaseProgress = state.phaseProgress;
    } else {
      const targetP = currentPhase >= 2 ? 1 : 0;
      phaseProgress += (targetP - phaseProgress) * Math.min(1, step * 3.0);
    }
    if (typeof state.defeatedCount === 'number') defeatedCount = state.defeatedCount;
    if (typeof state.runNumber === 'number') runNumber = state.runNumber;

    // 1. Unified HDR emissive shader uniforms (P1 warm luxury -> P2 cryo-forge + progressive dimming)
    const totalEmp = Math.max(1, state.totalEmployees || 10);
    const aliveFrac = Math.max(0.18, 1.0 - (defeatedCount / totalEmp) * 0.78);
    matUnifiedEmissive.uniforms.uTime.value = elapsedTime;
    matUnifiedEmissive.uniforms.uPhase.value = phaseProgress;
    matUnifiedEmissive.uniforms.uAlive.value = aliveFrac;
    matUnifiedEmissive.uniforms.uOvenHeat.value = ovenStage === 2 ? 2.1 : synergyTimer > 0 ? 2.2 : ovenStage === 1 ? 1.55 : 1.0;

    matSuperboard.emissiveIntensity = 1.65 + 0.55 * Math.sin(elapsedTime * 3.8) + (synergyTimer > 0 ? 1.4 : 0) + phaseProgress * 0.6;

    // 2. Hinged Oven Door & Baking Superboard Animation / Ballistics
    if (synergyTimer > 0) {
      synergyTimer = Math.max(0, synergyTimer - step);
      if (synergyTimer === 0 && !ovenDoorDetached) {
        ovenDoorTargetAngle = ovenStage === 1 ? 0.44 : 0.0;
      }
    }

    if (!ovenDoorDetached) {
      const rattleAngle = rattleTimer > 0 ? Math.sin(elapsedTime * 55.0) * rattleTimer * 0.06 : 0;
      ovenDoorAngle += (ovenDoorTargetAngle - ovenDoorAngle) * Math.min(1, step * 8.5);
      ovenDoorGroup.rotation.z = Math.max(0, ovenDoorAngle + rattleAngle);
    } else if (ovenDoorVel.lengthSq() > 0.0004 || ovenDoorGroup.position.y > 0.14) {
      ovenDoorVel.y -= 21.0 * step;
      ovenDoorGroup.position.addScaledVector(ovenDoorVel, step);
      ovenDoorGroup.rotation.x += ovenDoorAngVel.x * step;
      ovenDoorGroup.rotation.y += ovenDoorAngVel.y * step;
      ovenDoorGroup.rotation.z += ovenDoorAngVel.z * step;
      if (ovenDoorGroup.position.y < 0.14) {
        ovenDoorGroup.position.y = 0.14;
        ovenDoorVel.y = -ovenDoorVel.y * 0.34;
        ovenDoorVel.x *= 0.62;
        ovenDoorVel.z *= 0.62;
        ovenDoorAngVel.multiplyScalar(0.55);
        if (Math.abs(ovenDoorVel.y) < 0.45) ovenDoorVel.y = 0;
      }
    }

    if (!superboardDetached) {
      const slideTarget = synergyTimer > 0 ? 1.0 : ovenStage === 1 ? 0.18 : 0.0;
      superboardSlide += (slideTarget - superboardSlide) * Math.min(1, step * 6.5);
      superboardMesh.position.set(
        SUPERBOARD_HOME.x - superboardSlide * 1.48,
        SUPERBOARD_HOME.y + (synergyTimer > 0 ? Math.sin(elapsedTime * 9.0) * 0.03 : 0),
        SUPERBOARD_HOME.z,
      );
    } else if (superboardVel.lengthSq() > 0.0004 || superboardMesh.position.y > 0.12) {
      superboardVel.y -= 22.0 * step;
      superboardMesh.position.addScaledVector(superboardVel, step);
      superboardMesh.rotation.x += superboardAngVel.x * step;
      superboardMesh.rotation.y += superboardAngVel.y * step;
      superboardMesh.rotation.z += superboardAngVel.z * step;
      const floorH = superboardMesh.position.x > 17.6 && superboardMesh.position.x < 19.35 && Math.abs(superboardMesh.position.z) < 4.2 ? 1.14 : 0.12;
      if (superboardMesh.position.y < floorH) {
        superboardMesh.position.y = floorH;
        superboardVel.y = -superboardVel.y * 0.30;
        superboardVel.x *= 0.58;
        superboardVel.z *= 0.58;
        superboardAngVel.multiplyScalar(0.5);
        if (Math.abs(superboardVel.y) < 0.4) superboardVel.y = 0;
      }
    }

    // 3. PrismVerse Wireframe Digital-Twin Glitch & Phase 2 Reveal
    if (glitchTimer > 0) glitchTimer = Math.max(0, glitchTimer - step);
    const glitchNorm = glitchMax > 0 ? glitchTimer / glitchMax : 0;
    const run10Hint = runNumber >= 10 ? 0.14 + 0.08 * Math.sin(elapsedTime * 2.0) : 0;
    const p2WireReveal = phaseProgress * 0.72;
    const glitchFlicker = glitchNorm > 0 ? (0.55 + 0.45 * Math.sin(elapsedTime * 52.0)) * Math.min(1, glitchNorm * 1.4) : 0;
    const totalReveal = Math.min(1.0, Math.max(p2WireReveal, glitchFlicker, run10Hint));

    matWireframeTwin.uniforms.uTime.value = elapsedTime;
    matWireframeTwin.uniforms.uReveal.value = totalReveal;
    matWireframeTwin.uniforms.uGlitch.value = glitchNorm;
    wireframeShellMesh.visible = totalReveal > 0.015;

    if (holoTagTimer > 0) holoTagTimer = Math.max(0, holoTagTimer - step);
    const p2PeriodicTag = phaseProgress > 0.65 && Math.sin(elapsedTime * 0.85) > 0.35 ? 0.82 : 0;
    const tagAlpha = Math.max(Math.min(1, holoTagTimer * 1.1), p2PeriodicTag);
    if (tagAlpha > 0.02) {
      holoTagMesh.visible = true;
      holoTagMat.opacity = Math.min(0.95, tagAlpha * (0.90 + 0.10 * Math.sin(elapsedTime * 26.0)));
      holoTagMesh.position.y = 3.66 + Math.sin(elapsedTime * 2.6) * 0.07;
    } else {
      holoTagMesh.visible = false;
    }

    // 4. Live Digital Oven Fascia Display (@81 setMode + update)
    if (ovenDisplayCtrl) {
      const targetMode = ovenStage === 2
        ? 'burst'
        : synergyTimer > 0
          ? 'overclock'
          : ovenStage === 1
            ? 'preheat'
            : currentPhase >= 2
              ? 'phase2'
              : 'ready';
      if (targetMode !== lastDisplayMode) {
        lastDisplayMode = targetMode;
        if (typeof ovenDisplayCtrl.setMode === 'function') {
          try { ovenDisplayCtrl.setMode(targetMode); } catch (_) {}
        }
      }
      if (typeof ovenDisplayCtrl.update === 'function') {
        ovenDisplayCtrl.update(step, { phase: currentPhase, runNumber });
      }
    }

    // 5. Spatula Bouquet Physics & Rattle
    if (rattleTimer > 0) rattleTimer = Math.max(0, rattleTimer - step);
    let spatulasDirty = rattleTimer > 0;
    for (let i = 0; i < SPATULA_COUNT; i++) {
      const sp = spatulas[i];
      if (!sp.launched || sp.settled) continue;
      spatulasDirty = true;
      sp.vel.y -= 22.0 * step;
      sp.pos.addScaledVector(sp.vel, step);
      sp.rot.x += sp.angVel.x * step;
      sp.rot.y += sp.angVel.y * step;
      sp.rot.z += sp.angVel.z * step;
      if (sp.pos.y < 0.05) {
        sp.pos.y = 0.05;
        sp.vel.y = -sp.vel.y * 0.40;
        sp.vel.x *= 0.68;
        sp.vel.z *= 0.68;
        sp.angVel.multiplyScalar(0.58);
        if (Math.abs(sp.vel.y) < 0.35 && sp.vel.x * sp.vel.x + sp.vel.z * sp.vel.z < 0.04) {
          sp.vel.set(0, 0, 0);
          sp.angVel.set(0, 0, 0);
          sp.rot.x = Math.PI * 0.5;
          sp.settled = true;
        }
      }
    }
    if (spatulasDirty) syncSpatulaMatrices(rattleTimer);

    // 6. Breakable Debris Pool Physics
    let debrisDirty = false;
    for (let i = 0; i < DEBRIS_COUNT; i++) {
      const d = debrisPool[i];
      if (!d.active || d.settled) continue;
      debrisDirty = true;
      d.vel.y -= 23.0 * step;
      d.pos.addScaledVector(d.vel, step);
      d.rot.x += d.angVel.x * step;
      d.rot.y += d.angVel.y * step;
      d.rot.z += d.angVel.z * step;
      if (d.pos.y < 0.08) {
        d.pos.y = 0.08;
        d.vel.y = -d.vel.y * 0.36;
        d.vel.x *= 0.64;
        d.vel.z *= 0.64;
        d.angVel.multiplyScalar(0.55);
        if (Math.abs(d.vel.y) < 0.35 && d.vel.x * d.vel.x + d.vel.z * d.vel.z < 0.03) {
          d.settled = true;
        }
      }
      scratchQuat.setFromEuler(d.rot);
      scratchScale.set(d.sx, d.sy, d.sz);
      scratchMat4.compose(d.pos, scratchQuat, scratchScale);
      debrisMesh.setMatrixAt(i, scratchMat4);
    }
    if (debrisDirty) debrisMesh.instanceMatrix.needsUpdate = true;

    // 7. Ambient Oven Steam / P2 Plasma Sparks & Burst Plume VFX Pool
    ambientSteamTimer -= step;
    if (ambientSteamTimer <= 0) {
      ambientSteamTimer = currentPhase >= 2 ? 0.14 : ovenStage >= 1 ? 0.16 : 0.42;
      if (currentPhase >= 2) {
        spawnVfxPuff(
          19.2 + (rand() - 0.5) * 2.2,
          1.2 + rand() * 1.8,
          (rand() - 0.5) * 3.2,
          (rand() - 0.5) * 0.6,
          2.2 + rand() * 2.4,
          (rand() - 0.5) * 0.6,
          1.15,
          0.14,
          0.42,
          rand() > 0.3 ? 0x00ff9c : 0x00e5ff,
        );
      } else {
        const fromEspresso = rand() > 0.65 && !destructibleById.get('east-espresso-station').destroyed;
        spawnVfxPuff(
          fromEspresso ? 18.45 : 20.42,
          fromEspresso ? 1.65 : 2.15,
          fromEspresso ? -3.55 : (rand() - 0.5) * 1.4,
          -0.45 - rand() * 0.5,
          0.85 + rand() * 0.75,
          (rand() - 0.5) * 0.35,
          1.1,
          0.14,
          0.62,
          ovenStage >= 1 ? 0xff7b28 : 0x58ff62,
        );
      }
    }

    let vfxDirty = false;
    for (let i = 0; i < VFX_COUNT; i++) {
      const p = vfxPool[i];
      if (!p.active) continue;
      vfxDirty = true;
      p.age += step;
      if (p.age >= p.life) {
        p.active = false;
        scratchPos.set(0, -20, 0);
        scratchQuat.identity();
        scratchMat4.compose(scratchPos, scratchQuat, ZERO_SCALE);
        vfxMesh.setMatrixAt(i, scratchMat4);
        continue;
      }
      const t = p.age / p.life;
      p.pos.addScaledVector(p.vel, step);
      p.vel.multiplyScalar(1.0 - Math.min(0.95, step * 1.6));
      p.rot.x += step * 1.8;
      p.rot.y += step * 2.3;
      const envelope = Math.sin(t * Math.PI);
      const s = (p.startScale + (p.endScale - p.startScale) * t) * Math.max(0.01, envelope);
      scratchQuat.setFromEuler(p.rot);
      scratchScale.setScalar(s);
      scratchMat4.compose(p.pos, scratchQuat, scratchScale);
      vfxMesh.setMatrixAt(i, scratchMat4);
    }
    if (vfxDirty) vfxMesh.instanceMatrix.needsUpdate = true;

    // 8. Expanding 5.8m Ground Thermal Shockwave Ring + Stage-1 Diegetic Overheat Telegraph Ring!
    if (shockwaveTimer > 0) {
      shockwaveTimer = Math.max(0, shockwaveTimer - step);
      const prog = 1.0 - shockwaveTimer / shockwaveDuration;
      const eased = 1.0 - Math.pow(1.0 - prog, 2.4);
      const radius = 0.6 + eased * 5.8;
      shockwaveRingMesh.visible = true;
      shockwaveRingMesh.scale.set(radius, radius, 1);
      shockwaveMat.opacity = (1.0 - prog) * 0.92;
      scratchColorA.setHex(0xff741a);
      scratchColorB.setHex(0x4cff38);
      shockwaveMat.color.copy(scratchColorA).lerp(scratchColorB, prog);
    } else if (ovenStage === 1) {
      // Diegetic pulsing hazard perimeter so player clearly reads "Smash oven to detonate 5.8m thermal blast!"
      const warnPulse = 0.5 + 0.5 * Math.sin(elapsedTime * 7.5);
      shockwaveRingMesh.visible = true;
      shockwaveRingMesh.scale.set(5.8, 5.8, 1);
      shockwaveMat.opacity = 0.16 + warnPulse * 0.28;
      shockwaveMat.color.setHex(warnPulse > 0.65 ? 0xff4c1a : 0xff9426);
    } else {
      shockwaveRingMesh.visible = false;
    }
  }

  // -------------------------------------------------------------------------
  // 12. LIFECYCLE CALLBACKS & RESET
  // -------------------------------------------------------------------------
  function onPhaseChange(phase, progress) {
    currentPhase = phase;
    if (typeof progress === 'number') phaseProgress = progress;
    if (phase >= 2) {
      triggerDigitalTwinGlitch(1.6, true);
      rattleTimer = 1.0;
    }
  }

  function onEmployeeDefeated(empInfo, count) {
    if (typeof count === 'number') defeatedCount = count;
    else defeatedCount++;
  }

  function onRunChange(num) {
    if (typeof num === 'number' && num >= 1) runNumber = num;
  }

  function onImpact(evt) {
    if (!evt) return;
    const ix = typeof evt.x === 'number' ? evt.x : 0;
    const iz = typeof evt.z === 'number' ? evt.z : 0;
    const irad = typeof evt.radius === 'number' ? evt.radius : 2.5;
    const power = typeof evt.power === 'number' ? evt.power : 1.0;
    const dxToZone = ix - 19.0;
    const distSq = dxToZone * dxToZone + iz * iz;

    if (evt.kind && String(evt.kind).toLowerCase().includes('oven') && distSq < 110) {
      triggerOvenPullSynergy(evt);
    }
    if (distSq < 100) {
      const proximity = Math.max(0.2, 1.0 - Math.sqrt(distSq) / 10.0);
      rattleTimer = Math.max(rattleTimer, 0.55 * proximity * power);
    }

    const baseDmg = typeof evt.damage === 'number' ? evt.damage : 34 * power;
    const dir = { x: evt.dirX ?? -1, z: evt.dirZ ?? 0 };
    for (let i = 0; i < destructibles.length; i++) {
      const prop = destructibles[i];
      if (prop.destroyed) continue;
      const pdx = prop.x - ix;
      const pdz = prop.z - iz;
      const reach = irad + prop.radius;
      if (pdx * pdx + pdz * pdz <= reach * reach) {
        applyPropDamageById(prop.id, baseDmg, evt, dir);
      }
    }
  }

  function reset(opts = {}) {
    if (typeof opts.runNumber === 'number') runNumber = opts.runNumber;
    currentPhase = 1;
    phaseProgress = 0;
    defeatedCount = 0;
    ovenStage = 0;
    lastDisplayMode = 'ready';
    if (ovenDisplayCtrl && typeof ovenDisplayCtrl.setMode === 'function') {
      try { ovenDisplayCtrl.setMode('ready'); } catch (_) {}
    }
    glitchTimer = 0;
    holoTagTimer = 0;
    synergyTimer = 0;
    rattleTimer = 0;
    shockwaveTimer = 0;

    for (let i = 0; i < destructibles.length; i++) {
      destructibles[i].hp = destructibles[i].maxHp;
      destructibles[i].destroyed = false;
    }

    ovenDoorDetached = false;
    ovenDoorAngle = 0;
    ovenDoorTargetAngle = 0;
    ovenDoorGroup.position.copy(OVEN_DOOR_HOME);
    ovenDoorGroup.rotation.set(0, 0, 0);
    ovenDoorVel.set(0, 0, 0);
    ovenDoorAngVel.set(0, 0, 0);

    superboardDetached = false;
    superboardSlide = 0;
    superboardMesh.position.copy(SUPERBOARD_HOME);
    superboardMesh.rotation.set(0, 0, 0.13);
    superboardVel.set(0, 0, 0);
    superboardAngVel.set(0, 0, 0);

    for (let i = 0; i < SPATULA_COUNT; i++) {
      const sp = spatulas[i];
      sp.pos.copy(sp.homePos);
      sp.rot.copy(sp.homeRot);
      sp.vel.set(0, 0, 0);
      sp.angVel.set(0, 0, 0);
      sp.launched = false;
      sp.settled = false;
    }
    syncSpatulaMatrices(0);

    if (!opts.keepScars) {
      for (let i = 0; i < DEBRIS_COUNT; i++) {
        debrisPool[i].active = false;
        debrisPool[i].settled = false;
      }
      for (let i = 0; i < VFX_COUNT; i++) {
        vfxPool[i].active = false;
      }
      syncZeroPools();
    }

    wireframeShellMesh.visible = false;
    holoTagMesh.visible = false;
    shockwaveRingMesh.visible = false;
  }

  function dispose() {
    for (let i = 0; i < unsubs.length; i++) {
      try { unsubs[i](); } catch (_) {}
    }
    if (ovenDisplayCtrl && typeof ovenDisplayCtrl.dispose === 'function') {
      try { ovenDisplayCtrl.dispose(); } catch (_) {}
    }
    for (let i = 0; i < ownedGeometries.length; i++) ownedGeometries[i].dispose();
    for (let i = 0; i < ownedMaterials.length; i++) ownedMaterials[i].dispose();
    for (let i = 0; i < ownedTextures.length; i++) ownedTextures[i].dispose();
  }

  return {
    id: ZONE_ID,
    name: ZONE_NAME,
    group,
    destructibles,
    anchors: {
      kitchenIsland: { pos: [18.4, 1.08, 0], lookAt: [0, 1.2, 0] },
      kitchenOven: { pos: [20.4, 1.45, 0], lookAt: [0, 1.2, 0] },
      ovenBurstCenter: { pos: [17.4, 0, 0], lookAt: [0, 1.0, 0] },
      keynoteKitchenCam: { pos: [13.8, 2.25, 3.6], lookAt: [20.2, 1.65, 0] },
    },
    hooks: {
      triggerOvenPullSynergy,
      triggerThermalBurst,
      triggerDigitalTwinGlitch,
      launchSpatulaFountain,
      damageProp: applyPropDamageById,
      getOvenState() {
        const oven = destructibleById.get('east-gpu-oven');
        return {
          hp: oven.hp,
          maxHp: oven.maxHp,
          stage: ovenStage,
          destroyed: oven.destroyed,
          preheated: ovenStage >= 1,
          phase: currentPhase,
          phaseProgress,
          goldenSpatulaFound,
          position: { x: 19.6, y: 1.45, z: 0 },
          burstCenter: { x: 17.4, y: 0, z: 0 },
          burstRadius: 5.8,
        };
      },
    },
    update,
    onPhaseChange,
    onPhase2(active) { onPhaseChange(active ? 2 : 1, active ? 1 : 0); },
    onEmployeeArrive() {},
    onEmployeeDefeated,
    onPropDamaged(ev) {
      if (ev && ev.propId) applyPropDamageById(ev.propId, ev.damage || 30, ev.pos, ev.impulse);
    },
    onPropDestroyed(ev) {
      if (ev && ev.propId) applyPropDamageById(ev.propId, 9999, ev.pos, ev.impulse);
    },
    onImpact,
    onBossHit() {},
    onRunChange,
    reset,
    dispose,
  };
}

export default {
  id: ZONE_ID,
  name: ZONE_NAME,
  props: ZONE_PROPS,
  createZone,
  buildVisuals(ctx) {
    return createZone(ctx);
  },
};
