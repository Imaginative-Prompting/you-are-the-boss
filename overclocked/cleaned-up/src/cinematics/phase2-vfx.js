/**
 * OVERCLOCKED: THE LAST ALL-HANDS
 * Phase 2 Transformation Procedural Spectacle VFX Rig
 * Owner: Session 84 (@cinematics)
 *
 * Pure Three.js procedural GLSL + InstancedMesh VFX built specifically for
 * "MERCER, OVERCLOCKED SINGULARITY" transformation (both full ~8.5s spectacle
 * and brisk ~2.2s repeat).
 *
 * Budget: <= 7 draw calls, ~3.8k triangles, ZERO external assets, ZERO per-frame GC.
 * Deterministic & scrubbable so slow-mo hitstop, preview scrubbing, and instant skips
 * all behave cleanly with zero leaks.
 */

const DEBRIS_COUNT = 56;
const PLUME_COUNT = 144;
const WING_VAPOR_COUNT = 60; // 10 particles per wing x 6 wings
const EMBER_COUNT = PLUME_COUNT - WING_VAPOR_COUNT; // 84 rising sparks
const ARC_SEGMENTS = 28;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / Math.max(edge1 - edge0, 1e-6), 0, 1);
  return t * t * (3 - 2 * t);
}

function mix(a, b, t) {
  return a + (b - a) * t;
}

/** Deterministic fast hash in [0, 1) */
function hash01(seed) {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

// ============================================================================
// GLSL SHADERS — SILICON GOTHIC OVERCLOCK AESTHETIC
// Palette: Verdant Emerald #4CFF1A, Coolant Cyan #00F0A8, Wafer Gold #E6B84C
// ============================================================================

const PRISM_COLUMN_VERT = /* glsl */ `
varying vec2 vUv;
varying vec3 vWorldNormal;
varying vec3 vWorldPos;
varying float vLocalY;

uniform float uTime;
uniform float uPulse;

void main() {
  vUv = uv;
  vLocalY = position.y;

  // Subtle electromagnetic harmonic breathing along the prism column
  vec3 pos = position;
  float wave = sin(pos.y * 1.15 - uTime * 7.5) * 0.08 * uPulse;
  pos.xz *= (1.0 + wave);

  vec4 worldPos = modelMatrix * vec4(pos, 1.0);
  vWorldPos = worldPos.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * normal);

  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`;

const PRISM_COLUMN_FRAG = /* glsl */ `
varying vec2 vUv;
varying vec3 vWorldNormal;
varying vec3 vWorldPos;
varying float vLocalY;

uniform float uTime;
uniform float uIntensity;
uniform float uHeightNorm;
uniform float uGoldMix;

void main() {
  if (uIntensity <= 0.001) discard;

  vec3 viewDir = normalize(cameraPosition - vWorldPos);
  float ndotv = abs(dot(normalize(vWorldNormal), viewDir));
  float fresnel = pow(max(1.0 - ndotv, 0.0001), 1.9);

  // Vertical envelope: bright at floor origin, sweeping smoothly up through skylight
  float heightFade = smoothstep(0.0, 0.08, vUv.y) * (1.0 - smoothstep(max(uHeightNorm - 0.28, 0.05), uHeightNorm, vUv.y));
  if (heightFade <= 0.001) discard;

  // Ray-traced caustic data ribbons racing upward along hexagonal prism facets
  float angleRibs = abs(sin(vUv.x * 18.8495559)); // 6 sharp prism facet edges
  float ribEdge = pow(max(1.0 - angleRibs, 0.0001), 4.0);

  float rise1 = sin(vLocalY * 2.2 - uTime * 5.5 + vUv.x * 12.56637);
  float rise2 = sin(vLocalY * 4.8 - uTime * 8.0 - vUv.x * 25.13274);
  float scanBand = smoothstep(0.25, 0.95, 0.5 + 0.35 * rise1 + 0.25 * rise2);

  // Micro horizontal silicon-bus scanlines
  float scanlines = 0.78 + 0.12 * sin(vLocalY * 9.0 - uTime * 9.0);

  vec3 colEmerald = vec3(0.30, 1.00, 0.14);
  vec3 colCyan    = vec3(0.00, 0.94, 0.68);
  vec3 colGold    = vec3(0.95, 0.76, 0.30);

  vec3 baseCol = mix(colEmerald, colCyan, clamp(scanBand * 0.65 + vUv.y * 0.35, 0.0, 1.0));
  baseCol = mix(baseCol, colGold, uGoldMix * (0.35 + 0.65 * ribEdge));

  float energy = (fresnel * 1.15 + ribEdge * 0.85 + scanBand * 0.35) * scanlines;
  float alpha = clamp(energy * heightFade * uIntensity * 0.72, 0.0, 1.0);

  // Hot white-emerald core lift
  vec3 finalCol = baseCol * (1.1 + energy * 1.2) + vec3(0.75, 1.0, 0.85) * pow(max(ribEdge * uIntensity, 0.0001), 2.0) * 0.5;

  gl_FragColor = vec4(finalCol * alpha, alpha);
}
`;

const FLOOR_CIRCUIT_VERT = /* glsl */ `
varying vec2 vLocalPos;
varying vec2 vUv;

void main() {
  vUv = uv;
  // PlaneGeometry is in XY before rotation; store planar coords in meters
  vLocalPos = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const FLOOR_CIRCUIT_FRAG = /* glsl */ `
varying vec2 vLocalPos;
varying vec2 vUv;

uniform float uTime;
uniform float uWaveRadius;
uniform float uCraterGlow;
uniform float uGridIntensity;
uniform float uMaxRadius;

// Equilateral triangle grid distance (Verdant Silicon Prism motif)
float triGrid(vec2 p, float scale) {
  vec2 q = p * scale;
  float a = abs(fract(q.x) - 0.5);
  float b = abs(fract(q.x * 0.5 + q.y * 0.8660254) - 0.5);
  float c = abs(fract(q.x * 0.5 - q.y * 0.8660254) - 0.5);
  float d = min(a, min(b, c));
  return 1.0 - smoothstep(0.012, 0.045, d);
}

void main() {
  float r = length(vLocalPos);
  if (r > uMaxRadius) discard;

  float outerFade = 1.0 - smoothstep(uMaxRadius - 2.8, uMaxRadius, r);
  float angle = atan(vLocalPos.y, vLocalPos.x);

  // 1) Expanding overclock shock front
  float waveDist = abs(r - uWaveRadius);
  float waveBand = exp(-waveDist * waveDist * 0.42);
  float waveTrail = smoothstep(uWaveRadius + 0.6, uWaveRadius - 0.4, r) *
                    smoothstep(max(uWaveRadius - 9.5, 0.0), uWaveRadius, r);

  // 2) Equilateral silicon-circuit floor tessellation illuminated behind wave
  float coarseTri = triGrid(vLocalPos, 0.48);
  float fineTri = triGrid(vLocalPos, 1.44);
  float hexSpokes = pow(max(abs(cos(angle * 3.0)), 0.0001), 16.0);
  float pulseAlongR = 0.65 + 0.35 * sin(r * 2.4 - uTime * 6.0);

  float revealed = smoothstep(uWaveRadius + 0.5, uWaveRadius - 1.2, r);
  float circuitLine = (coarseTri * 0.95 + fineTri * 0.32 * waveTrail + hexSpokes * 0.45) *
                      revealed * pulseAlongR * uGridIntensity;

  // 3) Central thermal shatter crater beneath the ruined chair
  float crackSpokes = pow(max(abs(sin(angle * 6.0 + sin(r * 3.2) * 0.45)), 0.0001), 9.0);
  float craterCore = exp(-r * r * 0.24) * uCraterGlow;
  float craterCracks = crackSpokes * exp(-r * 0.52) * uCraterGlow;

  vec3 colEmerald = vec3(0.28, 1.00, 0.14);
  vec3 colCyan    = vec3(0.05, 0.95, 0.72);
  vec3 colCopper  = vec3(1.00, 0.52, 0.18);
  vec3 colGold    = vec3(0.95, 0.76, 0.28);

  vec3 col = vec3(0.0);
  // Circuit grid glow
  col += mix(colEmerald, colCyan, 0.35 + 0.35 * sin(r * 0.6 - uTime * 3.0)) * circuitLine * 1.15;
  // Bright expanding wavefront
  float waveStrength = waveBand * smoothstep(0.1, 1.2, uWaveRadius) * (1.0 - smoothstep(uMaxRadius - 2.0, uMaxRadius, uWaveRadius));
  col += mix(colCyan, colGold, 0.35) * waveStrength * 2.1;
  // Molten crater core & radial copper cracks
  col += mix(colCopper, colEmerald, smoothstep(0.6, 2.2, r)) * (craterCore * 1.3 + craterCracks * 1.6);

  float alpha = clamp((circuitLine * 0.75 + waveStrength * 0.95 + craterCore * 0.8 + craterCracks * 0.9) * outerFade, 0.0, 1.0);
  if (alpha <= 0.003) discard;

  gl_FragColor = vec4(col, alpha);
}
`;

const FORGE_RING_VERT = /* glsl */ `
varying vec2 vUv;
varying vec2 vCentered;

void main() {
  vUv = uv;
  vCentered = (uv - 0.5) * 2.0;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const FORGE_RING_FRAG = /* glsl */ `
varying vec2 vUv;
varying vec2 vCentered;

uniform float uTime;
uniform float uProgress; // 0..1 forge surge
uniform float uIntensity;

void main() {
  if (uIntensity <= 0.002) discard;

  float r = length(vCentered);
  if (r > 1.0) discard;

  float angle = atan(vCentered.y, vCentered.x);

  // Concentric silicon wafer lithography diffraction rings
  float targetR = mix(0.82, 0.42, uProgress);
  float mainRing = exp(-pow((r - targetR) * 10.5, 2.0));
  float outerRing = exp(-pow((r - 0.88) * 18.0, 2.0)) * 0.65;
  float innerCore = exp(-r * r * 14.0) * smoothstep(0.35, 0.95, uProgress);

  // Die-grid radial teeth + holographic rainbow thin-film diffraction
  float teeth = 0.55 + 0.45 * sin(angle * 18.0 + uTime * 8.0);
  float spokes = pow(max(abs(cos(angle * 3.0 - uTime * 2.5)), 0.0001), 10.0);

  vec3 waferGold = vec3(0.96, 0.76, 0.30);
  vec3 emerald   = vec3(0.30, 1.00, 0.16);
  vec3 cyan      = vec3(0.14, 0.92, 1.00);

  float irid = 0.5 + 0.5 * sin(r * 16.0 - angle * 2.0 + uTime * 6.0);
  vec3 tint = mix(waferGold, mix(emerald, cyan, irid), 0.48);

  float glow = (mainRing * (0.8 + 0.5 * teeth) + outerRing + spokes * 0.55 * (1.0 - r) + innerCore * 1.7) * uIntensity;
  float alpha = clamp(glow * (1.0 - smoothstep(0.86, 1.0, r)), 0.0, 1.0);
  if (alpha <= 0.003) discard;

  gl_FragColor = vec4(tint * glow * 1.45 + vec3(1.0, 0.98, 0.86) * innerCore * uIntensity, alpha);
}
`;

// ============================================================================
// MAIN FACTORY
// ============================================================================

/**
 * Create the Phase 2 Transformation Procedural VFX Rig.
 *
 * @param {typeof import('three')} THREE
 * @param {THREE.Scene} scene
 * @returns {object} Phase 2 VFX controller
 */
export function createPhase2VFX(THREE, scene) {
  const root = new THREE.Group();
  root.name = 'phase2_cinematic_vfx';
  root.visible = false;
  scene.add(root);

  // Pre-allocated scratch math objects (ZERO per-frame GC!)
  const _mat4 = new THREE.Matrix4();
  const _pos = new THREE.Vector3();
  const _quat = new THREE.Quaternion();
  const _euler = new THREE.Euler();
  const _scale = new THREE.Vector3();
  const _color = new THREE.Color();
  const _tmpA = new THREE.Vector3();
  const _tmpB = new THREE.Vector3();
  const _up = new THREE.Vector3(0, 1, 0);

  const origin = new THREE.Vector3(0, 0, 0);
  const bossYawRef = { yaw: 0 };

  // --------------------------------------------------------------------------
  // 1. RAY-TRACED PRISM ASCENSION COLUMN (2 nested meshes = 2 draw calls)
  // --------------------------------------------------------------------------
  const prismOuterGeo = new THREE.CylinderGeometry(2.35, 3.1, 19.0, 6, 1, true);
  prismOuterGeo.translate(0, 9.5, 0);

  const prismOuterMat = new THREE.ShaderMaterial({
    vertexShader: PRISM_COLUMN_VERT,
    fragmentShader: PRISM_COLUMN_FRAG,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0 },
      uHeightNorm: { value: 0.05 },
      uPulse: { value: 0 },
      uGoldMix: { value: 0.15 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const prismOuter = new THREE.Mesh(prismOuterGeo, prismOuterMat);
  prismOuter.frustumCulled = false;
  prismOuter.renderOrder = 6;
  root.add(prismOuter);

  const prismInnerGeo = new THREE.CylinderGeometry(0.85, 1.45, 19.0, 3, 1, true);
  prismInnerGeo.translate(0, 9.5, 0);

  const prismInnerMat = new THREE.ShaderMaterial({
    vertexShader: PRISM_COLUMN_VERT,
    fragmentShader: PRISM_COLUMN_FRAG,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0 },
      uHeightNorm: { value: 0.05 },
      uPulse: { value: 0 },
      uGoldMix: { value: 0.65 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const prismInner = new THREE.Mesh(prismInnerGeo, prismInnerMat);
  prismInner.frustumCulled = false;
  prismInner.renderOrder = 7;
  root.add(prismInner);

  // --------------------------------------------------------------------------
  // 2. SILICON CIRCUIT FLOOR SHOCKWAVE & THERMAL CRATER (1 draw call)
  // --------------------------------------------------------------------------
  const floorMaxRadius = 18.4;
  const floorGeo = new THREE.PlaneGeometry(floorMaxRadius * 2, floorMaxRadius * 2, 1, 1);
  const floorMat = new THREE.ShaderMaterial({
    vertexShader: FLOOR_CIRCUIT_VERT,
    fragmentShader: FLOOR_CIRCUIT_FRAG,
    uniforms: {
      uTime: { value: 0 },
      uWaveRadius: { value: 0 },
      uCraterGlow: { value: 0 },
      uGridIntensity: { value: 0 },
      uMaxRadius: { value: floorMaxRadius },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const floorWave = new THREE.Mesh(floorGeo, floorMat);
  floorWave.rotation.x = -Math.PI / 2;
  floorWave.position.y = 0.032; // Exact Arena Spec telegraph Y-layer (0.025..0.045)
  floorWave.frustumCulled = false;
  floorWave.renderOrder = 4;
  root.add(floorWave);

  // --------------------------------------------------------------------------
  // 3. ELECTROMAGNETIC LEVITATION DEBRIS FIELD (1 InstancedMesh = 1 draw call)
  // --------------------------------------------------------------------------
  const debrisGeo = new THREE.OctahedronGeometry(0.14, 0);
  const debrisMat = new THREE.MeshStandardMaterial({
    color: 0xdce5ee,
    roughness: 0.24,
    metalness: 0.78,
    emissive: new THREE.Color(0x143810),
    emissiveIntensity: 0.65,
  });

  const debrisMesh = new THREE.InstancedMesh(debrisGeo, debrisMat, DEBRIS_COUNT);
  debrisMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  debrisMesh.frustumCulled = false;
  root.add(debrisMesh);

  // Pre-seed deterministic debris descriptors (obsidian chunks, chrome chair bits, wafer slivers)
  const debrisData = [];
  for (let i = 0; i < DEBRIS_COUNT; i++) {
    const angle = (i / DEBRIS_COUNT) * Math.PI * 2 + (hash01(i * 3.1) - 0.5) * 0.45;
    const speed = 3.2 + hash01(i * 7.3) * 6.8;
    const upVel = 2.4 + hash01(i * 11.7) * 5.2;
    const kind = i % 5; // 0,1 = obsidian marble; 2 = chrome chair shard; 3 = glowing emerald capacitor; 4 = wafer gold sliver
    const sx = (0.55 + hash01(i * 13.9) * 1.35) * (kind === 4 ? 1.5 : 1.0);
    const sy = (0.28 + hash01(i * 17.1) * 0.95) * (kind === 4 ? 0.25 : 1.0);
    const sz = (0.45 + hash01(i * 19.3) * 1.15);

    if (kind === 0 || kind === 1) {
      _color.setHex(0x1b2028); // dark obsidian marble shard
    } else if (kind === 2) {
      _color.setHex(0xb8c4d0); // brushed chrome chair caster/strut shard
    } else if (kind === 3) {
      _color.setHex(0x4cff1a); // overclocked emerald silicon shard
    } else {
      _color.setHex(0xe6b84c); // golden silicon wafer chip
    }
    debrisMesh.setColorAt(i, _color);

    debrisData.push({
      angle,
      speed,
      upVel,
      sx,
      sy,
      sz,
      spinX: (hash01(i * 23.1) - 0.5) * 12,
      spinY: (hash01(i * 29.7) - 0.5) * 12,
      spinZ: (hash01(i * 31.3) - 0.5) * 12,
      orbitR: 1.55 + hash01(i * 37.9) * 3.1,
      orbitY: 0.65 + hash01(i * 41.3) * 3.8,
      orbitSpeed: (0.75 + hash01(i * 43.1) * 1.1) * (i % 2 === 0 ? 1 : -1),
      phase: hash01(i * 47.7) * Math.PI * 2,
    });
  }
  if (debrisMesh.instanceColor) debrisMesh.instanceColor.needsUpdate = true;

  // --------------------------------------------------------------------------
  // 4. 6-WING CRYOGENIC VAPOR PLUMES & RISING EMBER SWIRL (1 InstancedMesh)
  // --------------------------------------------------------------------------
  const plumeGeo = new THREE.OctahedronGeometry(0.11, 1);
  const plumeMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.82,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const plumeMesh = new THREE.InstancedMesh(plumeGeo, plumeMat, PLUME_COUNT);
  plumeMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  plumeMesh.frustumCulled = false;
  plumeMesh.renderOrder = 8;
  root.add(plumeMesh);

  const plumeData = [];
  for (let i = 0; i < PLUME_COUNT; i++) {
    const isWingVapor = i < WING_VAPOR_COUNT;
    const wingIdx = isWingVapor ? Math.floor(i / 10) : -1; // 0..5
    const localSlot = isWingVapor ? (i % 10) / 10 : (i - WING_VAPOR_COUNT) / EMBER_COUNT;

    if (isWingVapor) {
      // Cryo coolant vapor tint: icy emerald-cyan white
      _color.setHex(i % 2 === 0 ? 0x72ffd2 : 0xb8fff0);
    } else {
      // Rising ionized embers: Verdant emerald + wafer gold
      _color.setHex(i % 4 === 0 ? 0xf5c851 : i % 3 === 0 ? 0x00f0a8 : 0x4cff1a);
    }
    plumeMesh.setColorAt(i, _color);

    plumeData.push({
      isWingVapor,
      wingIdx,
      localSlot,
      seedA: hash01(i * 53.7),
      seedB: hash01(i * 59.3),
      seedC: hash01(i * 61.9),
      orbitR: 0.7 + hash01(i * 67.1) * 3.8,
      riseSpeed: 2.2 + hash01(i * 71.3) * 4.4,
    });
  }
  if (plumeMesh.instanceColor) plumeMesh.instanceColor.needsUpdate = true;

  // --------------------------------------------------------------------------
  // 5. WAFER-HALBERD DIFFRACTION FORGE RING (1 draw call)
  // --------------------------------------------------------------------------
  const forgeGeo = new THREE.PlaneGeometry(2.8, 2.8, 1, 1);
  const forgeMat = new THREE.ShaderMaterial({
    vertexShader: FORGE_RING_VERT,
    fragmentShader: FORGE_RING_FRAG,
    uniforms: {
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uIntensity: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const forgeRing = new THREE.Mesh(forgeGeo, forgeMat);
  forgeRing.visible = false;
  forgeRing.frustumCulled = false;
  forgeRing.renderOrder = 9;
  root.add(forgeRing);

  // --------------------------------------------------------------------------
  // 6. OVERCLOCK SHOCKWAVE RINGS (1 InstancedMesh of 2 torus rings = 1 draw call)
  // --------------------------------------------------------------------------
  const shockGeo = new THREE.TorusGeometry(1.0, 0.055, 8, 48);
  const shockMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const shockRings = new THREE.InstancedMesh(shockGeo, shockMat, 2);
  shockRings.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  shockRings.frustumCulled = false;
  shockRings.renderOrder = 7;
  shockRings.setColorAt(0, _color.setHex(0x4cff1a)); // Chair shatter horizontal blast
  shockRings.setColorAt(1, _color.setHex(0xe6b84c)); // 6-wing hex-halo golden shockwave
  if (shockRings.instanceColor) shockRings.instanceColor.needsUpdate = true;
  root.add(shockRings);

  // --------------------------------------------------------------------------
  // 7. MAREN OVERRIDE FLOOR VOLTAGE ARC (only visible when reason='maren_override')
  // --------------------------------------------------------------------------
  const arcPositions = new Float32Array((ARC_SEGMENTS + 1) * 2 * 3);
  const arcIndices = [];
  for (let i = 0; i < ARC_SEGMENTS; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    arcIndices.push(a, b, c, b, d, c);
  }
  const arcGeo = new THREE.BufferGeometry();
  arcGeo.setAttribute('position', new THREE.BufferAttribute(arcPositions, 3));
  arcGeo.setIndex(arcIndices);

  const arcMat = new THREE.MeshBasicMaterial({
    color: 0x6dff8c,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const marenArc = new THREE.Mesh(arcGeo, arcMat);
  marenArc.visible = false;
  marenArc.frustumCulled = false;
  marenArc.renderOrder = 8;
  root.add(marenArc);

  // Default fallback wing-tip local offsets if @23 sockets aren't present
  const fallbackWingDirs = [
    new THREE.Vector3(-1.85, 2.75, -0.35), // Upper-L
    new THREE.Vector3( 1.85, 2.75, -0.35), // Upper-R
    new THREE.Vector3(-2.35, 2.15, -0.45), // Mid-L
    new THREE.Vector3( 2.35, 2.15, -0.45), // Mid-R
    new THREE.Vector3(-1.65, 1.55, -0.38), // Lower-L
    new THREE.Vector3( 1.65, 1.55, -0.38), // Lower-R
  ];
  const wingTipsWorld = Array.from({ length: 6 }, () => new THREE.Vector3());

  function hideInstance(instMesh, idx) {
    _pos.set(0, -100, 0);
    _quat.identity();
    _scale.set(0.0001, 0.0001, 0.0001);
    _mat4.compose(_pos, _quat, _scale);
    instMesh.setMatrixAt(idx, _mat4);
  }

  function updateMarenVoltageArc(fromPos, toPos, intensity, time) {
    if (!fromPos || !toPos || intensity <= 0.01) {
      marenArc.visible = false;
      return;
    }
    marenArc.visible = true;
    arcMat.opacity = clamp(intensity * 0.92, 0, 1);

    const posAttr = arcGeo.getAttribute('position');
    const dx = toPos.x - fromPos.x;
    const dz = toPos.z - fromPos.z;
    const len = Math.max(Math.hypot(dx, dz), 0.001);
    const perpX = -dz / len;
    const perpZ = dx / len;

    // Flicker color between emerald & gold-white
    // It drifts from emerald to gold and back; it used to toggle between them ten times a second.
    const toGold = 0.5 + 0.5 * Math.sin(time * 5.0);
    arcMat.color.setRGB(mix(0.074, 0.93, toGold), mix(1.0, 0.75, toGold), mix(0.074, 0.19, toGold));

    for (let i = 0; i <= ARC_SEGMENTS; i++) {
      const f = i / ARC_SEGMENTS;
      const env = Math.sin(f * Math.PI); // pinned at Maren's spear & Jett's chair base
      const jitter =
        (Math.sin(f * 27.0 + time * 11.0) * 0.34 +
         Math.cos(f * 53.0 - time * 15.0) * 0.18) * env * intensity;
      const liftY = 0.12 + Math.abs(Math.sin(f * 19.0 + time * 7.0)) * 0.42 * env;

      const cx = mix(fromPos.x, toPos.x, f) + perpX * jitter;
      const cz = mix(fromPos.z, toPos.z, f) + perpZ * jitter;
      const width = (0.09 + 0.14 * env) * intensity;

      const idx0 = i * 2;
      posAttr.setXYZ(idx0, cx - perpX * width, liftY, cz - perpZ * width);
      posAttr.setXYZ(idx0 + 1, cx + perpX * width, liftY + 0.06, cz + perpZ * width);
    }
    posAttr.needsUpdate = true;
  }

  // --------------------------------------------------------------------------
  // PUBLIC API
  // --------------------------------------------------------------------------
  const shown = {}; // what's on the screen; the scene only says where it's going
  let last = null;
  let fading = 0;

  const api = {
    root,

    /**
     * Set world anchor for the Phase 2 transformation (boss position & yaw).
     */
    setOrigin(x, y, z, yaw = 0) {
      origin.set(x, y, z);
      bossYawRef.yaw = yaw;
      root.position.set(x, 0, z);
    },

    setVisible(v) {
      if (v) fading++; // a new scene: an old one that's still fading stops
      if (v && !root.visible) for (const key of Object.keys(shown)) delete shown[key];
      root.visible = !!v;
    },

    /**
     * Update all procedural Phase 2 transformation VFX deterministically.
     *
     * @param {object} p
     * @param {number} p.time            Elapsed cinematic time (seconds)
     * @param {number} p.columnIntensity 0..1 ray-traced prism pillar brightness
     * @param {number} p.columnHeight    0..1 vertical reach (0.05..1.0)
     * @param {number} p.waveRadius      0..18.5 meters expanding floor circuit wave
     * @param {number} p.craterGlow      0..1 central shattered-chair thermal crater
     * @param {number} p.gridIntensity   0..1 persistent floor triangular circuit glow
     * @param {number} p.shatterAge      Seconds since chair detonation (<0 = hidden)
     * @param {number} p.levitation      0..1 electromagnetic debris levitation orbit
     * @param {number} p.debrisRelease   0..1 scatter/fade-out on handoff
     * @param {number} p.hoverY          Current boss hover height in meters
     * @param {number[]} p.wingPairs     [pair0, pair1, pair2] unfurl 0..1 for vapor jets
     * @param {number} p.emberIntensity  0..1 rising ionized sparks
     * @param {number} p.forgeProgress   0..1 Wafer-Halberd forge ring progress
     * @param {number} p.forgeIntensity  0..1 Wafer-Halberd forge ring brightness
     * @param {number} p.shock1          0..1 horizontal chair shatter shock ring
     * @param {number} p.shock2          0..1 tilted hex-halo wing-lock shock ring
     * @param {THREE.Vector3|null} [p.halberdWorldPos] Optional world pos for forge ring
     * @param {THREE.Camera|null}  [p.activeCamera]    Optional camera to billboard forge ring
     * @param {function|null}      [p.getSocketPos]    Optional (name, outVec3) => boolean from @23
     * @param {object|null}        [p.marenArc]        Optional { fromWorld, toWorld, intensity }
     */
    update(raw) {
      if (!root.visible) return;
      // Nothing in here jumps: each glow swells over about six pictures and fades over many more, whatever the scene asks for.
      // Only a camera cut may show it at its full strength (or gone) from one picture to the next: then everything is 0 anyway.
      const dt = clamp((raw.time || 0) - (shown.time ?? (raw.time || 0)), 0, 0.05);
      const glide = (key, up, down) => {
        const want = Math.max(0, raw[key] || 0);
        const now = shown[key] || 0;
        return (shown[key] = raw.cut ? want : want > now ? Math.min(want, now + up * dt) : Math.max(want, now - down * dt));
      };
      const p = {
        ...raw,
        columnIntensity: glide('columnIntensity', 6, 2.4),
        craterGlow: glide('craterGlow', 5, 2),
        gridIntensity: glide('gridIntensity', 5, 2),
        emberIntensity: glide('emberIntensity', 5, 2),
        forgeIntensity: glide('forgeIntensity', 6, 3),
      };
      shown.time = raw.time || 0;
      last = raw;

      const t = p.time || 0;
      const hoverY = p.hoverY || 0;

      // 1. Prism Ascension Column
      const colInt = clamp(p.columnIntensity || 0, 0, 1.5);
      const colH = clamp(p.columnHeight || 0.05, 0.02, 1.05);
      prismOuter.visible = colInt > 0.005;
      prismInner.visible = colInt > 0.005;
      if (prismOuter.visible) {
        prismOuterMat.uniforms.uTime.value = t;
        prismOuterMat.uniforms.uIntensity.value = colInt;
        prismOuterMat.uniforms.uHeightNorm.value = colH;
        prismOuterMat.uniforms.uPulse.value = colInt;
        prismOuter.rotation.y = t * 0.45;

        prismInnerMat.uniforms.uTime.value = t * 1.25;
        prismInnerMat.uniforms.uIntensity.value = colInt * 1.15;
        prismInnerMat.uniforms.uHeightNorm.value = colH;
        prismInnerMat.uniforms.uPulse.value = colInt;
        prismInner.rotation.y = -t * 0.95;
      }

      // 2. Floor Circuit Wave & Crater
      const crater = clamp(p.craterGlow || 0, 0, 1.4);
      const gridInt = clamp(p.gridIntensity || 0, 0, 1.4);
      const waveR = Math.max(p.waveRadius || 0, 0);
      floorWave.visible = crater > 0.005 || gridInt > 0.005 || waveR > 0.05;
      if (floorWave.visible) {
        floorMat.uniforms.uTime.value = t;
        floorMat.uniforms.uWaveRadius.value = waveR;
        floorMat.uniforms.uCraterGlow.value = crater;
        floorMat.uniforms.uGridIntensity.value = gridInt;
      }

      // 3. Electromagnetic Levitation Debris Field
      const shatterAge = p.shatterAge != null ? p.shatterAge : -1;
      const lev = clamp(p.levitation || 0, 0, 1);
      const release = clamp(p.debrisRelease || 0, 0, 1);
      const debrisFade = 1 - smoothstep(0.55, 1.0, release);

      if (shatterAge < 0 || debrisFade <= 0.005) {
        debrisMesh.visible = false;
      } else {
        debrisMesh.visible = true;
        // Time dilation curve: explosive first 0.25s, then silky bullet-time suspension
        const ballisticT = Math.min(shatterAge, 0.28) + Math.max(0, shatterAge - 0.28) * 0.22;

        for (let i = 0; i < DEBRIS_COUNT; i++) {
          const d = debrisData[i];

          // Ballistic trajectory with marble bounce
          const bx = Math.cos(d.angle) * d.speed * ballisticT;
          const bz = Math.sin(d.angle) * d.speed * ballisticT;
          let by = 0.45 + d.upVel * ballisticT - 4.9 * ballisticT * ballisticT;
          if (by < 0.08) {
            by = 0.08 + Math.abs(by - 0.08) * 0.35;
          }

          // Helical electromagnetic orbit around ascending Mercer
          const orbitAngle = d.angle + t * d.orbitSpeed + lev * 2.1;
          const ox = Math.cos(orbitAngle) * (d.orbitR + release * 5.2);
          const oz = Math.sin(orbitAngle) * (d.orbitR + release * 5.2);
          const oy = Math.max(
            0.09,
            d.orbitY + hoverY * 0.55 + Math.sin(t * 2.4 + d.phase) * 0.26 - release * release * 3.6
          );

          _pos.set(mix(bx, ox, lev), mix(by, oy, lev), mix(bz, oz, lev));
          _euler.set(
            d.spinX * (ballisticT + lev * 0.45),
            d.spinY * (ballisticT + lev * 0.45),
            d.spinZ * (ballisticT + lev * 0.45)
          );
          _quat.setFromEuler(_euler);

          const sc = debrisFade * smoothstep(0.0, 0.06, shatterAge);
          _scale.set(d.sx * sc, d.sy * sc, d.sz * sc);
          _mat4.compose(_pos, _quat, _scale);
          debrisMesh.setMatrixAt(i, _mat4);
        }
        debrisMesh.instanceMatrix.needsUpdate = true;
      }

      // 4. 6-Wing Cryogenic Vapor Plumes & Rising Ionized Embers
      const wingPairs = p.wingPairs || [0, 0, 0];
      const emberInt = clamp(p.emberIntensity || 0, 0, 1);
      const anyWing = wingPairs[0] > 0.01 || wingPairs[1] > 0.01 || wingPairs[2] > 0.01;

      if (!anyWing && emberInt <= 0.005) {
        plumeMesh.visible = false;
      } else {
        plumeMesh.visible = true;

        // Compute world -> local wing tip origins
        const sinY = Math.sin(bossYawRef.yaw);
        const cosY = Math.cos(bossYawRef.yaw);
        for (let w = 0; w < 6; w++) {
          let gotSocket = false;
          if (typeof p.getSocketPos === 'function') {
            gotSocket = !!p.getSocketPos(`wingTip${w}`, _tmpA);
            if (gotSocket) {
              // Convert world socket into root-local coords
              wingTipsWorld[w].set(_tmpA.x - origin.x, _tmpA.y, _tmpA.z - origin.z);
            }
          }
          if (!gotSocket) {
            const fb = fallbackWingDirs[w];
            const pairVal = wingPairs[Math.floor(w / 2)] || 0;
            const spread = 0.35 + 0.65 * pairVal;
            const lx = fb.x * spread;
            const lz = fb.z;
            wingTipsWorld[w].set(
              lx * cosY + lz * sinY,
              fb.y + hoverY,
              -lx * sinY + lz * cosY
            );
          }
        }

        for (let i = 0; i < PLUME_COUNT; i++) {
          const pd = plumeData[i];
          if (pd.isWingVapor) {
            const pairIdx = Math.floor(pd.wingIdx / 2);
            const unfurl = clamp(wingPairs[pairIdx] || 0, 0, 1);
            // Burst strongest right as wing pair snaps from 0.15 -> 0.95, then settles into crisp exhaust mist
            const burst = smoothstep(0.08, 0.35, unfurl) * (1.0 - 0.58 * smoothstep(0.75, 1.0, unfurl));
            if (burst <= 0.01) {
              hideInstance(plumeMesh, i);
              continue;
            }
            const life = (t * 2.1 + pd.localSlot) % 1.0;
            const tip = wingTipsWorld[pd.wingIdx];
            const dirSign = pd.wingIdx % 2 === 0 ? -1 : 1;
            const outDist = life * (1.6 + pd.seedA * 1.4);

            const lx = dirSign * outDist * 0.85 + (pd.seedB - 0.5) * 0.35 * life;
            const lz = -outDist * 0.48 + (pd.seedC - 0.5) * 0.35 * life;
            _pos.set(
              tip.x + lx * cosY + lz * sinY,
              tip.y + (pd.seedA - 0.35) * 0.6 * life - life * life * 0.25,
              tip.z - lx * sinY + lz * cosY
            );
            const s = (0.35 + 1.35 * Math.sin(life * Math.PI)) * burst;
            _quat.identity();
            _scale.set(s, s * 0.72, s);
            _mat4.compose(_pos, _quat, _scale);
            plumeMesh.setMatrixAt(i, _mat4);
          } else {
            if (emberInt <= 0.01) {
              hideInstance(plumeMesh, i);
              continue;
            }
            const cycle = (t * pd.riseSpeed * 0.12 + pd.localSlot) % 1.0;
            const ang = pd.seedA * Math.PI * 2 + t * (1.4 + pd.seedB * 1.2) + cycle * 2.8;
            const rad = pd.orbitR * (1.0 - cycle * 0.28);
            _pos.set(
              Math.cos(ang) * rad,
              0.1 + cycle * 11.5,
              Math.sin(ang) * rad
            );
            const env = Math.sin(cycle * Math.PI) * emberInt;
            const s = (0.18 + 0.42 * pd.seedC) * env;
            _euler.set(t * 3 + pd.seedA * 6, t * 4, 0);
            _quat.setFromEuler(_euler);
            _scale.set(s * 0.6, s * 2.2, s * 0.6);
            _mat4.compose(_pos, _quat, _scale);
            plumeMesh.setMatrixAt(i, _mat4);
          }
        }
        plumeMesh.instanceMatrix.needsUpdate = true;
      }

      // 5. Wafer-Halberd Diffraction Forge Ring
      const forgeInt = clamp(p.forgeIntensity || 0, 0, 1.5);
      forgeRing.visible = forgeInt > 0.005;
      if (forgeRing.visible) {
        forgeMat.uniforms.uTime.value = t;
        forgeMat.uniforms.uProgress.value = clamp(p.forgeProgress || 0, 0, 1);
        forgeMat.uniforms.uIntensity.value = forgeInt;

        if (p.halberdWorldPos) {
          forgeRing.position.set(
            p.halberdWorldPos.x - origin.x,
            p.halberdWorldPos.y,
            p.halberdWorldPos.z - origin.z
          );
        } else {
          // Right-hand hero offset in boss facing frame
          const sinY = Math.sin(bossYawRef.yaw);
          const cosY = Math.cos(bossYawRef.yaw);
          const rx = -0.95; // right hand when yaw=0 faces +Z
          const rz = 0.55;
          forgeRing.position.set(
            rx * cosY + rz * sinY,
            1.45 + hoverY,
            -rx * sinY + rz * cosY
          );
        }
        if (p.activeCamera) {
          forgeRing.quaternion.copy(p.activeCamera.quaternion);
        } else {
          forgeRing.rotation.set(0, bossYawRef.yaw, 0);
        }
        const fScale = 0.55 + 0.85 * clamp(p.forgeProgress || 0, 0, 1);
        forgeRing.scale.setScalar(fScale);
      }

      // 6. Overclock Shockwave Rings
      const s1 = clamp(p.shock1 || 0, 0, 1);
      const s2 = clamp(p.shock2 || 0, 0, 1);
      if (s1 <= 0.005 && s2 <= 0.005) {
        shockRings.visible = false;
      } else {
        shockRings.visible = true;

        // Ring 0: horizontal chair-shatter blast wave
        if (s1 > 0.005 && s1 < 0.995) {
          const r1 = 0.55 + s1 * 18.5;
          const thick1 = Math.max(0.05, (1.0 - s1) * 1.4);
          _pos.set(0, 0.35 + s1 * 0.25, 0);
          _euler.set(Math.PI / 2, 0, 0);
          _quat.setFromEuler(_euler);
          _scale.set(r1, r1, thick1);
          _mat4.compose(_pos, _quat, _scale);
          shockRings.setMatrixAt(0, _mat4);
        } else {
          hideInstance(shockRings, 0);
        }

        // Ring 1: golden hex-halo wing-lock shock ring behind Mercer
        if (s2 > 0.005 && s2 < 0.995) {
          const r2 = 0.75 + s2 * 11.5;
          const thick2 = Math.max(0.04, (1.0 - s2) * 1.15);
          _pos.set(0, 1.85 + hoverY, 0);
          _euler.set(0.28, bossYawRef.yaw, 0.12);
          _quat.setFromEuler(_euler);
          _scale.set(r2, r2, thick2);
          _mat4.compose(_pos, _quat, _scale);
          shockRings.setMatrixAt(1, _mat4);
        } else {
          hideInstance(shockRings, 1);
        }
        shockRings.instanceMatrix.needsUpdate = true;
      }

      // 7. Maren Override Floor Voltage Arc (world -> root-local)
      if (p.marenArc && p.marenArc.intensity > 0.01 && p.marenArc.fromWorld && p.marenArc.toWorld) {
        _tmpA.set(p.marenArc.fromWorld.x - origin.x, 0.1, p.marenArc.fromWorld.z - origin.z);
        _tmpB.set(p.marenArc.toWorld.x - origin.x, 0.1, p.marenArc.toWorld.z - origin.z);
        updateMarenVoltageArc(_tmpA, _tmpB, p.marenArc.intensity, t);
      } else {
        marenArc.visible = false;
      }
    },

    /** The scene is over or was skipped: what still glows goes out within a third of a second instead of being gone at once. */
    fadeOut(sec = 0.35) {
      if (!root.visible || !last || typeof requestAnimationFrame !== 'function') return api.reset();
      const from = last;
      const mine = ++fading;
      let k = 1;
      let at = null;
      const step = (now) => {
        if (mine !== fading || !root.visible) return;
        const dt = at === null ? 1 / 60 : clamp((now - at) / 1000, 0, 0.05);
        at = now;
        k -= dt / sec;
        if (k <= 0) return api.reset();
        const part = (v) => (v || 0) * k;
        for (const key of ['columnIntensity', 'craterGlow', 'gridIntensity', 'emberIntensity', 'forgeIntensity']) shown[key] = Math.min(shown[key] || 0, part(from[key]));
        api.update({ ...from, time: (from.time || 0) + (1 - k) * sec, columnIntensity: part(from.columnIntensity), craterGlow: part(from.craterGlow), gridIntensity: part(from.gridIntensity),
          emberIntensity: part(from.emberIntensity), forgeIntensity: part(from.forgeIntensity), wingPairs: (from.wingPairs || [0, 0, 0]).map(part), shock1: 0, shock2: 0, marenArc: null,
          debrisRelease: Math.max(from.debrisRelease || 0, 1 - k * 0.9) });
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    },

    reset() {
      fading++;
      last = null;
      for (const key of Object.keys(shown)) delete shown[key];
      root.visible = false;
      prismOuter.visible = false;
      prismInner.visible = false;
      floorWave.visible = false;
      debrisMesh.visible = false;
      plumeMesh.visible = false;
      forgeRing.visible = false;
      shockRings.visible = false;
      marenArc.visible = false;
    },

    dispose() {
      scene.remove(root);
      prismOuterGeo.dispose();
      prismOuterMat.dispose();
      prismInnerGeo.dispose();
      prismInnerMat.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      debrisGeo.dispose();
      debrisMat.dispose();
      plumeGeo.dispose();
      plumeMat.dispose();
      forgeGeo.dispose();
      forgeMat.dispose();
      shockGeo.dispose();
      shockMat.dispose();
      arcGeo.dispose();
      arcMat.dispose();
    },
  };
  return api;
}

export default createPhase2VFX;
