/**
 * src/arena/zones/zone-06-skyline-vista.js
 * Zone 06: Exterior Skyline Vista, Prism Campus Below, Phase 2 Emerald Constellation
 * & Orbital Compute Satellites for The Prism Penthouse.
 *
 * Strictly exterior: R = 27.1m .. 410m, Y = -45m .. +310m (ZERO overlap with R <= 24.5m interior).
 * Performance budget: 9-13 draw calls, ~14.5k triangles, 0 real Three.js lights, 0 per-frame GC.
 * Native ES Module (.js) — zero external assets, zero real trademarks.
 */

import * as ThreeFallback from 'three';

const ZONE_ID = 'zone-06-skyline-vista';
const TAU = Math.PI * 2;
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

// Deterministic PRNG so skyline silhouette is 100% consistent and art-directed every load
function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Lightweight geometry merger (position + normal + uv + optional extra vec4 attribute)
function mergeSimpleGeometries(THREE, parts) {
  let totalVerts = 0;
  let totalIndices = 0;
  const hasMeta = parts.some((p) => !!p.meta);

  for (let i = 0; i < parts.length; i++) {
    const g = parts[i].geo;
    const pos = g.getAttribute('position');
    totalVerts += pos.count;
    totalIndices += g.index ? g.index.count : pos.count;
  }

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const metas = hasMeta ? new Float32Array(totalVerts * 4) : null;
  const indices = new Uint32Array(totalIndices);

  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  const normalMat = new THREE.Matrix3();

  let vOffset = 0;
  let iOffset = 0;

  for (let pIdx = 0; pIdx < parts.length; pIdx++) {
    const { geo, matrix, meta } = parts[pIdx];
    const pos = geo.getAttribute('position');
    let norm = geo.getAttribute('normal');
    if (!norm) {
      geo.computeVertexNormals();
      norm = geo.getAttribute('normal');
    }
    const uv = geo.getAttribute('uv');
    if (matrix) normalMat.getNormalMatrix(matrix);

    const mx = meta ? meta[0] : 0;
    const my = meta ? meta[1] : 0;
    const mz = meta ? meta[2] : 0;
    const mw = meta ? meta[3] : 0;

    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      if (matrix) v.applyMatrix4(matrix);
      const o3 = (vOffset + i) * 3;
      positions[o3] = v.x;
      positions[o3 + 1] = v.y;
      positions[o3 + 2] = v.z;

      n.fromBufferAttribute(norm, i);
      if (matrix) n.applyMatrix3(normalMat).normalize();
      normals[o3] = n.x;
      normals[o3 + 1] = n.y;
      normals[o3 + 2] = n.z;

      const o2 = (vOffset + i) * 2;
      if (uv) {
        uvs[o2] = uv.getX(i);
        uvs[o2 + 1] = uv.getY(i);
      }

      if (metas) {
        const o4 = (vOffset + i) * 4;
        metas[o4] = mx;
        metas[o4 + 1] = my;
        metas[o4 + 2] = mz;
        metas[o4 + 3] = mw;
      }
    }

    if (geo.index) {
      const idx = geo.index;
      for (let i = 0; i < idx.count; i++) {
        indices[iOffset + i] = idx.getX(i) + vOffset;
      }
      iOffset += idx.count;
    } else {
      for (let i = 0; i < pos.count; i++) {
        indices[iOffset + i] = vOffset + i;
      }
      iOffset += pos.count;
    }

    vOffset += pos.count;
    geo.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  if (metas) {
    merged.setAttribute('aPartMeta', new THREE.BufferAttribute(metas, 4));
  }
  merged.setIndex(new THREE.BufferAttribute(indices, 1));
  return merged;
}

// ============================================================================
// 1. MASTER PROCEDURAL SKY DOME (Storm Clouds, Lightning, P2 Aurora & Wafer Eclipse)
// ============================================================================

const SKY_VERT = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKY_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uPhase2;
  uniform float uVictory;
  uniform float uDefeat;
  uniform float uDefeatedRatio;
  uniform float uLightning;
  uniform vec3 uLightningDir;
  uniform float uDebugSky;
  uniform float uPulse;

  varying vec3 vWorldDir;

  float hash21(vec2 p) {
    p = fract(p * vec2(234.34, 435.345));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
  }

  float noise2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.52;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += amp * noise2(p);
      p = rot * p * 2.04 + vec2(11.7, 5.3);
      amp *= 0.5;
    }
    return v;
  }

  // Equilateral triangular circuit grid for P2 Silicon Constellation
  float triGrid(vec2 p, float thickness) {
    p.y *= 1.1547005; // 2 / sqrt(3)
    p.x -= p.y * 0.5;
    vec2 f = fract(p);
    float d1 = min(f.x, 1.0 - f.x);
    float d2 = min(f.y, 1.0 - f.y);
    float d3 = abs(f.x + f.y - 1.0) * 0.7071;
    float d = min(min(d1, d2), d3);
    return 1.0 - smoothstep(thickness * 0.5, thickness * 1.8, d);
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    float y = dir.y;
    float az = atan(dir.x, -dir.z); // 0 = North (-Z)

    // --- Base Atmospheric Gradient in True Linear HDR (P1 -> P2 -> Victory -> Defeat) ---
    // Calibrated for Three.js ACESFilmic + SRGBColorSpace: deep midnight slate (#060B14 -> #0C1626 -> #161C28)
    vec3 p1Zenith = vec3(0.003, 0.006, 0.016);
    vec3 p1Mid    = vec3(0.007, 0.015, 0.036);
    vec3 p1Horiz  = vec3(0.014, 0.018, 0.030); // Deep midnight slate horizon (#191F2C sRGB — zero grey-olive wash!)

    vec3 p2Zenith = vec3(0.002, 0.012, 0.010);
    vec3 p2Mid    = vec3(0.005, 0.038, 0.026);
    vec3 p2Horiz  = vec3(0.012, 0.088, 0.048);

    vec3 vicZenith = vec3(0.004, 0.009, 0.022);
    vec3 vicMid    = vec3(0.011, 0.024, 0.048);
    vec3 vicHoriz  = vec3(0.028, 0.042, 0.068);

    vec3 zenithCol = mix(p1Zenith, p2Zenith, uPhase2);
    vec3 midCol    = mix(p1Mid, p2Mid, uPhase2);
    vec3 horizCol  = mix(p1Horiz, p2Horiz, uPhase2);

    zenithCol = mix(zenithCol, vicZenith, uVictory);
    midCol    = mix(midCol, vicMid, uVictory);
    horizCol  = mix(horizCol, vicHoriz, uVictory);

    // Subtle warm-amber/red executive takeover haze on Defeat
    horizCol = mix(horizCol, vec3(0.18, 0.07, 0.06), uDefeat * 0.65);

    float hMask = smoothstep(-0.10, 0.24, y);
    float zMask = smoothstep(0.16, 0.85, y);
    vec3 col = mix(horizCol, midCol, hMask);
    col = mix(col, zenithCol, zMask);

    // Below-horizon fog floor (deep midnight obsidian seam beneath terrain)
    if (y < -0.01) {
      vec3 abyssCol = mix(vec3(0.004, 0.008, 0.016), vec3(0.004, 0.022, 0.016), uPhase2);
      col = mix(col, abyssCol, smoothstep(-0.01, -0.18, y));
    }

    // Subtle warm Silicon Valley sodium rim right along horizon + glittering distant Bay shoreline lights
    float horizonBand = exp(-abs(y - 0.008) * 24.0);
    float urbanWarmth = (0.45 + 0.55 * (0.5 + 0.5 * sin(az * 2.0 + 0.6))) * (1.0 - uPhase2 * 0.65) * (1.0 - uVictory * 0.75);
    col += vec3(0.075, 0.036, 0.012) * horizonBand * urbanWarmth;

    // Distant glittering Silicon Valley / East Bay shoreline bokeh city lights hugging y in [-0.035, +0.024]
    if (y > -0.04 && y < 0.032) {
      vec2 shoreUv = vec2(az * 240.0, (y + 0.04) * 340.0);
      vec2 sCellId = floor(shoreUv);
      vec2 sLocal = fract(shoreUv) - 0.5;
      float sCell = hash21(sCellId);
      float sDot = smoothstep(0.32, 0.04, length(sLocal));
      float sSpark = smoothstep(0.72, 0.96, sCell) * sDot * exp(-abs(y + 0.004) * 75.0);
      vec3 shoreCol = mix(vec3(1.10, 0.62, 0.18), vec3(0.45, 0.80, 1.25), step(0.86, sCell));
      col += shoreCol * sSpark * (0.78 - uVictory * 0.45);
    }

    float campusUpGlow = exp(-abs(y - 0.035) * 11.0) * (0.28 + 0.72 * uPhase2) * (1.0 - uVictory * 0.85) * (1.0 - uDefeatedRatio * 0.35 * (1.0 - uPhase2));
    col += vec3(0.012, 0.125, 0.055) * campusUpGlow;

    // --- Upper Sky Projection for Clouds, Stars, Constellation & Wafer Eclipse ---
    float upY = max(y, 0.04);
    vec2 skyPlane = dir.xz / (upY + 0.28);

    // Vortex swirl in Phase 2 directly above the open skylight
    float rSky = length(skyPlane);
    float swirlAngle = uPhase2 * (1.6 / (0.45 + rSky * 0.85)) + uPhase2 * uTime * 0.14;
    float cs = cos(swirlAngle);
    float sn = sin(swirlAngle);
    vec2 swirledPlane = mat2(cs, -sn, sn, cs) * skyPlane;

    // --- Crisp Starfield (visible in Victory, high breaks, and P2 zenith eye) ---
    if (y > 0.02) {
      vec2 starUv = dir.xz / (y + 0.45) * 42.0;
      vec2 starCell = floor(starUv);
      vec2 starF = fract(starUv) - 0.5;
      float sRand = hash21(starCell);
      if (sRand > 0.965) {
        float dStar = length(starF);
        float twinkle = 0.65 + 0.35 * sin(uTime * (2.0 + sRand * 5.0) + sRand * 80.0);
        float star = smoothstep(0.16, 0.02, dStar) * twinkle;
        float starVis = clamp(uVictory * 1.15 + uPhase2 * smoothstep(0.25, 0.78, y) * 0.8 + 0.18, 0.0, 1.0);
        col += mix(vec3(0.75, 0.88, 1.0), vec3(0.45, 1.0, 0.72), uPhase2 * 0.55) * star * starVis * 0.85;
      }
    }

    // --- Phase 2: Iridescent Silicon Wafer Eclipse & Neural Constellation ---
    if (uPhase2 > 0.01 && y > 0.03) {
      // Hero Silicon Wafer Eclipse positioned cleanly in upper-NW sky gap right above skyline (~15.5 deg elev)
      // so it hangs menacingly in EVERY Phase 2 gameplay shot between the left holo & North Jumbotron!
      vec3 eclipseCenter = normalize(vec3(-0.32, 0.26, -0.91));
      vec3 eUp = normalize(cross(vec3(1.0, 0.0, 0.0), eclipseCenter));
      vec3 eRight = normalize(cross(eclipseCenter, eUp));
      float eDot = dot(dir, eclipseCenter);
      float eAngle = acos(clamp(eDot, -0.99999, 0.99999));
      vec2 eLocal = vec2(dot(dir, eRight), dot(dir, eUp));
      float ePhi = atan(eLocal.y, eLocal.x);

      // Dark obsidian wafer core & razor emerald-gold corona ring
      float coreMask = smoothstep(0.095, 0.078, eAngle);
      float corona = exp(-abs(eAngle - 0.095) * 38.0);
      float outerHalo = exp(-abs(eAngle - 0.165) * 22.0) * (0.65 + 0.35 * sin(ePhi * 12.0 - uTime * 1.8));
      float dieTicks = smoothstep(0.86, 0.98, abs(sin(ePhi * 18.0 + uTime * 0.35))) * exp(-abs(eAngle - 0.130) * 30.0);

      // Secondary zenith Singularity Halo directly overhead through @71's retracted skylight!
      float zAng = acos(clamp(y, -0.99999, 0.99999));
      float zenithHalo = exp(-abs(zAng - 0.24) * 28.0) * (0.7 + 0.3 * sin(az * 12.0 + uTime * 2.2));

      // Thin-film wafer iridescence (#E6B84C -> #4CFF1A -> #00F0A8)
      float iridPhase = ePhi * 2.0 + eAngle * 18.0 - uTime * 0.7;
      vec3 iridCol = vec3(
        0.55 + 0.45 * cos(iridPhase + 0.4),
        0.85 + 0.15 * cos(iridPhase + 2.2),
        0.40 + 0.45 * cos(iridPhase + 4.0)
      );
      vec3 waferGold = vec3(0.95, 0.74, 0.28);
      vec3 emeraldBright = vec3(0.24, 1.38, 0.42);

      col = mix(col, vec3(0.006, 0.012, 0.015), coreMask * uPhase2 * 0.94);
      col += mix(emeraldBright, waferGold * 1.35, 0.48) * corona * uPhase2 * (1.20 + uPulse * 0.32);
      col += iridCol * outerHalo * uPhase2 * 0.60;
      col += waferGold * dieTicks * uPhase2 * 0.85;
      col += mix(emeraldBright, waferGold, 0.35) * zenithHalo * uPhase2 * 0.95;

      // Triangulated Silicon Neural Constellation across upper dome
      float gridFade = smoothstep(0.08, 0.45, y) * (1.0 - smoothstep(0.95, 1.0, y) * 0.25);
      vec2 gridCoord = swirledPlane * 2.15 + vec2(0.0, uTime * 0.03);
      float lines = triGrid(gridCoord, 0.028);
      float packet = smoothstep(0.75, 0.98, sin(rSky * 4.5 - uTime * 2.4 + az * 3.0));
      vec3 constCol = mix(vec3(0.10, 0.95, 0.45), vec3(0.45, 1.55, 0.65), packet);
      col += constCol * lines * gridFade * uPhase2 * (0.34 + 0.42 * packet);

      // Vertical Ray-Traced Emerald-Cyan Aurora Curtains around horizon
      float auroraBand = smoothstep(0.03, 0.20, y) * smoothstep(0.62, 0.22, y);
      float curtainWave = sin(az * 5.0 + uTime * 0.55 + fbm(vec2(az * 2.0, uTime * 0.12)) * 4.0);
      float curtainRays = pow(max(0.0001, 0.5 + 0.5 * sin(az * 26.0 - uTime * 1.1 + curtainWave * 2.2)), 3.0);
      float auroraIntensity = smoothstep(-0.15, 0.85, curtainWave) * (0.45 + 0.55 * curtainRays) * auroraBand;
      vec3 auroraCol = mix(vec3(0.08, 1.15, 0.42), vec3(0.04, 0.95, 0.88), smoothstep(0.10, 0.42, y));
      col += auroraCol * auroraIntensity * uPhase2 * 0.52;
    }

    // --- Billowing Multi-Layer Nocturnal Storm Clouds ---
    if (y > -0.02) {
      vec2 cUv1 = swirledPlane * 1.15 + vec2(uTime * 0.028, uTime * 0.016);
      vec2 cUv2 = swirledPlane * 2.35 - vec2(uTime * 0.042, -uTime * 0.022);
      float n1 = fbm(cUv1);
      float n2 = fbm(cUv2 + n1 * 0.65);
      float cloudRaw = n1 * 0.62 + n2 * 0.38;

      // In Phase 2, storm clouds tear open into a massive eye above the penthouse skylight!
      float eyeTear = uPhase2 * smoothstep(0.32, 0.78, y) * 0.58;
      // On Victory, clouds thin out into quiet high streaks
      float vicThin = uVictory * 0.34;
      float cloudDens = smoothstep(0.38 + eyeTear + vicThin, 0.78 + eyeTear * 0.5, cloudRaw);
      cloudDens *= smoothstep(-0.01, 0.12, y);

      // Edge rim & underside lighting
      float edgeRim = smoothstep(0.42, 0.68, n2) * cloudDens;
      vec3 cloudDark = mix(vec3(0.018, 0.026, 0.042), vec3(0.008, 0.030, 0.020), uPhase2);
      vec3 cloudRimP1 = mix(vec3(0.16, 0.21, 0.30), vec3(0.32, 0.21, 0.12), exp(-y * 5.0));
      vec3 cloudRimP2 = vec3(0.16, 0.78, 0.42);
      vec3 cloudLit = mix(cloudRimP1, cloudRimP2, uPhase2);
      cloudLit = mix(cloudLit, vec3(0.18, 0.26, 0.36), uVictory);

      // Eye-wall emerald glow ring in Phase 2
      float eyeWall = uPhase2 * exp(-abs(y - 0.52) * 8.5) * cloudDens;
      cloudLit += vec3(0.22, 1.25, 0.45) * eyeWall * 0.75;

      // Dynamic Sheet-Lightning Illumination + Dual-Branch Forked Bolt inside storm cloudbanks!
      float lDot = max(dot(dir, normalize(uLightningDir)), 0.0001);
      float lGlow = pow(lDot, 4.5) * uLightning;
      float lVeins = smoothstep(0.56, 0.72, n2) * pow(lDot, 9.0) * uLightning;
      vec3 lColor = mix(vec3(0.68, 0.92, 1.35), vec3(0.45, 1.65, 0.85), uPhase2);

      // Crisp jagged dual-branch forked bolt near uLightningDir during peak crack
      float lAz = atan(uLightningDir.x, -uLightningDir.z);
      float dAz = atan(sin(az - lAz), cos(az - lAz));
      float snapT = floor((uLightningDir.x - uLightningDir.z) * 61.0); // one shape for each strike, not another one 12 times a second
      float jagged = (noise2(vec2(y * 16.0, snapT)) - 0.5) * 0.045
                   + (noise2(vec2(y * 42.0, snapT + 3.1)) - 0.5) * 0.016;
      float boltTrunk = exp(-abs(dAz - jagged) * 210.0) * smoothstep(0.01, 0.08, y) * smoothstep(0.56, 0.28, y);
      float forkOff = (0.34 - y) * 0.28 + (noise2(vec2(y * 28.0, snapT + 7.7)) - 0.5) * 0.02;
      float boltFork = exp(-abs(dAz - jagged - forkOff) * 260.0) * smoothstep(0.08, 0.14, y) * smoothstep(0.36, 0.30, y) * 0.72;
      float boltActive = smoothstep(0.42, 1.05, uLightning);
      float boltGlow = max(boltTrunk, boltFork) * boltActive;

      vec3 cloudCol = mix(cloudDark, cloudLit, edgeRim * 0.78) + lColor * (lGlow * 0.85 + lVeins * 1.45);

      col = mix(col, cloudCol, cloudDens * 0.86);
      // Sky-scatter bounce + jagged bolt flash
      col += lColor * lGlow * 0.22 * (1.0 - cloudDens * 0.5);
      col += mix(vec3(1.4, 1.85, 2.3), vec3(0.95, 2.3, 1.45), uPhase2) * boltGlow * 1.6;
    }

    // --- Run 10+ / Kyle QA Secret Wireframe Debug Skybox ---
    if (uDebugSky > 0.01 && y > 0.0) {
      float debugGrid = triGrid(skyPlane * 3.6, 0.018);
      float latLine = 1.0 - smoothstep(0.006, 0.018, abs(fract(y * 8.0) - 0.5));
      float dbgMask = clamp(debugGrid * 0.65 + latLine * 0.35, 0.0, 1.0) * smoothstep(0.0, 0.22, y);
      vec3 dbgCol = mix(vec3(0.15, 1.35, 0.65), vec3(0.25, 0.85, 1.45), 0.5 + 0.5 * sin(az * 4.0 + uTime));
      col += dbgCol * dbgMask * uDebugSky * 0.38;
    }

    col = min(col, vec3(2.4));
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function createSkyDome(THREE) {
  const geo = new THREE.SphereGeometry(390, 48, 32);
  const uniforms = {
    uTime: { value: 0 },
    uPhase2: { value: 0 },
    uVictory: { value: 0 },
    uDefeat: { value: 0 },
    uDefeatedRatio: { value: 0 },
    uLightning: { value: 0 },
    uLightningDir: { value: new THREE.Vector3(0.45, 0.42, -0.78).normalize() },
    uDebugSky: { value: 0 },
    uPulse: { value: 0 },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: SKY_VERT,
    fragmentShader: SKY_FRAG,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'zone06-sky-dome';
  // The sky's clouds are costly per pixel and mostly behind walls: drawn after everything solid, only what shows is computed
  mesh.renderOrder = 1000;
  mesh.frustumCulled = false;
  return { mesh, uniforms, geo, mat };
}

// ============================================================================
// 2. SILICON VALLEY BASIN, SANTA CRUZ MOUNTAINS & SF BAY SHIMMER PLANE
// ============================================================================

const VALLEY_VERT = /* glsl */ `
  varying vec3 vWorldPos;
  varying float vElev;
  varying float vRadial;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vElev = position.y;
    vRadial = length(position.xz);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const VALLEY_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uPhase2;
  uniform float uVictory;
  uniform float uDefeatedRatio;
  uniform float uLightning;

  varying vec3 vWorldPos;
  varying float vElev;
  varying float vRadial;

  float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.5);
    return fract(p.x * p.y);
  }

  void main() {
    vec2 xz = vWorldPos.xz;
    float az = atan(xz.x, -xz.y); // 0 = North (-Z), +PI/2 = East (+X)

    // San Francisco Bay water region: East-Northeast sector beyond R = 138m
    float bayAzMask = smoothstep(-0.75, -0.20, az) * smoothstep(1.38, 0.82, az);
    float bayRadMask = smoothstep(128.0, 152.0, vRadial) * smoothstep(325.0, 290.0, vRadial);
    float isBay = bayAzMask * bayRadMask * smoothstep(-32.0, -35.8, vElev);

    // Base ground obsidian-charcoal terrain
    vec3 groundCol = mix(vec3(0.015, 0.020, 0.032), vec3(0.010, 0.030, 0.022), uPhase2);

    // --- Silicon Valley Street Grid & Urban Carpet (R = 42..265m) ---
    float cityMask = smoothstep(42.0, 62.0, vRadial) * smoothstep(275.0, 215.0, vRadial) * (1.0 - isBay) * smoothstep(-28.0, -35.0, vElev);
    vec2 gridA = abs(fract(xz * 0.055) - 0.5);
    vec2 gridB = abs(fract((xz + vec2(17.0, 9.0)) * 0.022) - 0.5);
    float streets = max(1.0 - smoothstep(0.02, 0.075, min(gridA.x, gridA.y)), 1.0 - smoothstep(0.015, 0.055, min(gridB.x, gridB.y)));
    float blockRand = hash21(floor(xz * 0.055));
    float lotDots = smoothstep(0.68, 0.92, blockRand) * (1.0 - smoothstep(0.18, 0.32, length(fract(xz * 0.055) - 0.5)));

    vec3 sodiumWarm = vec3(0.62, 0.34, 0.11);
    vec3 coolOffice = vec3(0.28, 0.48, 0.72);
    vec3 urbanLight = mix(sodiumWarm, coolOffice, smoothstep(0.5, 0.9, hash21(floor(xz * 0.022))));
    float dimFactor = 1.0 - uVictory * 0.55;
    groundCol += urbanLight * (streets * 0.42 + lotDots * 0.38) * cityMask * dimFactor;

    // --- Prism Campus Ground Plaza Triangular Pathways (R = 30..124m) ---
    float campusMask = smoothstep(30.0, 44.0, vRadial) * smoothstep(130.0, 98.0, vRadial);
    vec2 triP = xz * 0.07;
    triP.y *= 1.1547;
    triP.x -= triP.y * 0.5;
    vec2 tf = fract(triP);
    float td = min(min(min(tf.x, 1.0 - tf.x), min(tf.y, 1.0 - tf.y)), abs(tf.x + tf.y - 1.0) * 0.7071);
    float campusLines = 1.0 - smoothstep(0.018, 0.055, td);
    float campusAlive = clamp((1.0 - uDefeatedRatio * 0.78) + uPhase2 * 0.85, 0.0, 1.2) * (1.0 - uVictory * 0.9);
    groundCol += vec3(0.08, 0.85, 0.36) * campusLines * campusMask * campusAlive * (0.35 + 0.55 * uPhase2);

    // --- San Francisco Bay Shimmering Water ---
    if (isBay > 0.01) {
      float wave1 = sin(xz.x * 0.24 + uTime * 1.4 + sin(xz.y * 0.16 - uTime * 0.9));
      float wave2 = sin(xz.y * 0.31 - uTime * 1.7 + xz.x * 0.12);
      float ripple = 0.5 + 0.5 * (wave1 * 0.55 + wave2 * 0.45);
      float glint = pow(max(ripple, 0.0001), 6.0);
      vec3 waterBase = mix(vec3(0.012, 0.026, 0.052), vec3(0.008, 0.052, 0.042), uPhase2);
      vec3 reflCol = mix(vec3(0.28, 0.38, 0.56), vec3(0.14, 0.95, 0.58), uPhase2);
      // Warm amber East Bay shoreline reflection shimmer
      float shoreGlow = smoothstep(180.0, 295.0, vRadial) * (1.0 - uVictory * 0.5);
      vec3 waterCol = waterBase + reflCol * glint * (0.42 + uLightning * 0.95) + vec3(0.35, 0.20, 0.08) * shoreGlow * (0.25 + 0.45 * glint);
      groundCol = mix(groundCol, waterCol, isBay);
    }

    // --- Santa Cruz Mountain Ridges & Lightning Rim ---
    float mountainMask = smoothstep(-30.0, 10.0, vElev);
    vec3 ridgeRim = mix(vec3(0.08, 0.12, 0.20), vec3(0.08, 0.38, 0.22), uPhase2);
    groundCol += ridgeRim * mountainMask * (0.25 + uLightning * 0.55);

    // --- Seamless Horizon Fog Blend into Sky Dome (True Linear Deep Midnight Slate!) ---
    float fogT = smoothstep(195.0, 370.0, vRadial);
    vec3 fogCol = mix(vec3(0.012, 0.016, 0.028), vec3(0.010, 0.075, 0.042), uPhase2);
    fogCol = mix(fogCol, vec3(0.022, 0.034, 0.056), uVictory);
    groundCol = mix(groundCol, fogCol, fogT);

    gl_FragColor = vec4(min(groundCol, vec3(2.0)), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function createValleyTerrain(THREE) {
  const segsAz = 72;
  const segsR = 18;
  const rInner = 27.5;
  const rOuter = 375.0;

  const vertCount = (segsAz + 1) * (segsR + 1);
  const positions = new Float32Array(vertCount * 3);
  const normals = new Float32Array(vertCount * 3);
  const indices = [];

  for (let ri = 0; ri <= segsR; ri++) {
    const t = ri / segsR;
    // Non-linear radial distribution: tighter near campus, wider toward mountain ring
    const r = lerp(rInner, rOuter, Math.pow(t, 1.38));

    for (let ai = 0; ai <= segsAz; ai++) {
      const a = (ai / segsAz) * TAU;
      const x = Math.sin(a) * r;
      const z = -Math.cos(a) * r;

      let y = -36.0;
      // Slight Bay depression to the East/NE
      const az = Math.atan2(x, -z);
      const bayDip = smoothstep(-0.7, -0.15, az) * smoothstep(1.35, 0.85, az) * smoothstep(130, 155, r) * smoothstep(330, 290, r);
      y -= bayDip * 0.8;

      // Santa Cruz Mountains & Diablo Foothills around the rim (R > 240m), lower across Bay gap
      if (r > 238) {
        const mT = smoothstep(238, 365, r);
        const ridgeNoise =
          Math.sin(a * 5.0 + 0.7) * 0.45 +
          Math.sin(a * 11.0 - 1.4) * 0.28 +
          Math.cos(a * 19.0 + 2.1) * 0.16 +
          Math.sin(a * 31.0) * 0.08;
        // Lower hills on the East Bay gap, taller Santa Cruz range West/South
        const westBoost = 0.65 + 0.65 * smoothstep(-0.3, -2.2, az) + 0.5 * smoothstep(1.6, 2.8, az);
        const ridgeHeight = Math.max(0, (0.62 + ridgeNoise) * 58.0 * westBoost * (1.0 - bayDip * 0.78));
        y += mT * ridgeHeight;
      }

      const idx = ri * (segsAz + 1) + ai;
      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = z;
      normals[idx * 3] = 0;
      normals[idx * 3 + 1] = 1;
      normals[idx * 3 + 2] = 0;
    }
  }

  for (let ri = 0; ri < segsR; ri++) {
    for (let ai = 0; ai < segsAz; ai++) {
      const a = ri * (segsAz + 1) + ai;
      const b = a + 1;
      const c = a + (segsAz + 1);
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const uniforms = {
    uTime: { value: 0 },
    uPhase2: { value: 0 },
    uVictory: { value: 0 },
    uDefeatedRatio: { value: 0 },
    uLightning: { value: 0 },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: VALLEY_VERT,
    fragmentShader: VALLEY_FRAG,
    fog: false,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'zone06-valley-terrain';
  return { mesh, uniforms, geo, mat };
}

// ============================================================================
// 3. PRISM CAMPUS MEGA-HQ & SILICON VALLEY SKYLINE TOWERS (Single InstancedMesh)
// ============================================================================

const TOWER_VERT = /* glsl */ `
  attribute vec4 aMeta; // x = sectorIndex (0..9 campus, 12+ outer city), y = style (0=tower, 1=prismHall, 2=spire), z = seed, w = heightMeters

  varying vec3 vWorldPos;
  varying vec3 vWorldNorm;
  varying vec3 vLocalPos;
  varying vec4 vMeta;

  void main() {
    vMeta = aMeta;
    vLocalPos = position;

    mat4 instMat = mat4(1.0);
    #ifdef USE_INSTANCING
      instMat = instanceMatrix;
    #endif

    vec4 localWorld = instMat * vec4(position, 1.0);
    vec4 wp = modelMatrix * localWorld;
    vWorldPos = wp.xyz;

    mat3 normMat = mat3(modelMatrix) * mat3(instMat);
    vWorldNorm = normalize(normMat * normal);

    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const TOWER_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uPhase2;
  uniform float uVictory;
  uniform float uDefeatedCount;
  uniform float uLightning;
  uniform vec3 uLightningDir;

  varying vec3 vWorldPos;
  varying vec3 vWorldNorm;
  varying vec3 vLocalPos;
  varying vec4 vMeta;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  void main() {
    float sector = vMeta.x;
    float style  = vMeta.y;
    float seed   = vMeta.z;
    float hMeters = max(vMeta.w, 8.0);

    vec3 N = normalize(vWorldNorm);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float ndv = max(dot(N, V), 0.0);
    float fresnel = pow(max(1.0 - ndv, 0.0001), 3.0);

    bool isCampus = sector < 10.5;
    bool isRoof = N.y > 0.65;

    // Dark obsidian architectural facade with vertical sky-to-city reflection gradient
    float vGrad = clamp(vLocalPos.y + 0.5, 0.0, 1.0);
    vec3 baseCol = isCampus ? vec3(0.022, 0.028, 0.036) : vec3(0.018, 0.023, 0.035);
    vec3 lowBounce = mix(vec3(0.14, 0.08, 0.04), vec3(0.04, 0.22, 0.12), uPhase2) * (1.0 - vGrad);
    vec3 skyRefl = mix(vec3(0.09, 0.14, 0.22), vec3(0.06, 0.36, 0.20), uPhase2) * (0.45 + 0.55 * vGrad);
    vec3 col = baseCol + (skyRefl + lowBounce) * fresnel * 0.78;

    // Sector power-down state for Prism Campus as employees are defeated!
    float sectorLit = 1.0;
    if (isCampus) {
      // Smoothly power down sector as uDefeatedCount crosses sector + 0.5
      sectorLit = 1.0 - smoothstep(sector + 0.15, sector + 0.95, uDefeatedCount);
      sectorLit *= (1.0 - uVictory * 0.95);
    } else {
      sectorLit = 1.0 - uVictory * 0.45;
    }

    // Procedural high-rise architectural window ribbons on vertical walls (fine-grained skyscraper density!)
    if (!isRoof) {
      float floorCount = max(9.0, floor(hMeters * 0.85));
      float vNorm = clamp(vLocalPos.y + 0.5, 0.0, 1.0);
      float fCoord = vNorm * floorCount;
      float fIdx = floor(fCoord);
      float fFrac = fract(fCoord);

      // Horizontal angle around unit prism for crisp fine-grained curtain-wall glass bays
      float sideAngle = atan(vLocalPos.x, vLocalPos.z);
      float bayCoord = (sideAngle / 6.283185 + 0.5) * (style > 0.5 && style < 1.5 ? 36.0 : 24.0);
      float bayIdx = floor(bayCoord);
      float bayFrac = fract(bayCoord);

      float winBand = smoothstep(0.22, 0.32, fFrac) * smoothstep(0.80, 0.70, fFrac);
      float bayWindow = smoothstep(0.14, 0.24, bayFrac) * smoothstep(0.86, 0.76, bayFrac);
      float winMask = winBand * bayWindow;

      float cellR = hash21(vec2(fIdx + seed * 37.0, bayIdx + seed * 19.0));
      float floorR = hash21(vec2(fIdx, seed * 73.0));
      float litThresh = isCampus ? 0.36 : 0.48;
      float isOn = step(litThresh, cellR * 0.62 + floorR * 0.38);

      // Office colors: warm tungsten executive glow, cool blue dev monitors, subtle Verdant lab strips
      vec3 warmWin = vec3(0.95, 0.62, 0.26);
      vec3 coolWin = vec3(0.42, 0.70, 0.98);
      vec3 emWin   = vec3(0.22, 1.05, 0.40);
      vec3 winCol  = mix(warmWin, coolWin, step(0.48, hash21(vec2(fIdx * 1.7, seed * 11.0))));
      if (isCampus && hash21(vec2(fIdx, seed * 5.1)) > 0.76) {
        winCol = emWin;
      }

      // Faint emergency strip even on powered-down campus floors
      float emergencyStrip = isCampus ? (1.0 - sectorLit) * step(0.94, cellR) * 0.14 : 0.0;
      float winIntensity = (isOn * sectorLit * (isCampus ? 0.66 : 0.54) + emergencyStrip);
      col += winCol * winMask * winIntensity;

      // Razor-thin vertical emerald architectural edge spines & crisp roofline crown (zero muddy bloom!)
      if (isCampus) {
        float cornerEdge = pow(max(1.0 - abs(fract(bayCoord / 4.0) - 0.5) * 2.0, 0.0001), 22.0);
        float dataPulse = 0.60 + 0.40 * sin(vNorm * 14.0 - uTime * 3.4 + seed * 20.0);
        float crownBar = smoothstep(0.972, 0.996, vNorm) * 0.78;
        float spinePower = (0.30 * sectorLit + 0.10 + uPhase2 * 0.85 * dataPulse) * (1.0 - uVictory * 0.85);
        col += vec3(0.18, 1.15, 0.42) * max(cornerEdge, crownBar) * spinePower;
      }
    } else {
      // Faceted Geodesic Triangular Prism Campus Roof Skylights (Apex & Vertex iconic halls!)
      if (isCampus) {
        float rRoof = length(vLocalPos.xz);
        float roofTrim = smoothstep(0.42, 0.49, rRoof);
        vec2 gp = vLocalPos.xz * 7.5;
        gp.y *= 1.1547;
        gp.x -= gp.y * 0.5;
        vec2 gf = fract(gp);
        float gd = min(min(min(gf.x, 1.0 - gf.x), min(gf.y, 1.0 - gf.y)), abs(gf.x + gf.y - 1.0) * 0.7071);
        float geodesicMesh = 1.0 - smoothstep(0.025, 0.085, gd);
        float roofGlow = max(roofTrim * 0.85, geodesicMesh * 0.55);
        float roofAlive = (sectorLit * 0.55 + uPhase2 * 0.82) * (1.0 - uVictory * 0.88);
        col += vec3(0.18, 1.08, 0.44) * roofGlow * roofAlive;
      }
    }

    // Dynamic storm lightning rim flash on building silhouettes
    float lFlash = max(dot(N, normalize(uLightningDir)), 0.0) * uLightning;
    vec3 lCol = mix(vec3(0.55, 0.82, 1.2), vec3(0.35, 1.35, 0.65), uPhase2);
    col += lCol * lFlash * (0.28 + 0.55 * fresnel);

    // Distance atmospheric perspective matching sky horizon (True Linear Deep Midnight Slate!)
    float dist = length(vWorldPos.xz);
    float fogT = smoothstep(125.0, 350.0, dist);
    vec3 fogCol = mix(vec3(0.012, 0.016, 0.028), vec3(0.010, 0.072, 0.040), uPhase2);
    fogCol = mix(fogCol, vec3(0.020, 0.032, 0.052), uVictory);
    col = mix(col, fogCol, fogT * 0.78);

    gl_FragColor = vec4(min(col, vec3(2.2)), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function createCampusAndSkyline(THREE) {
  const rng = makeRng(42072);
  // 6-sided tapered prism base geometry (reads crisp as triangular/hexagonal Silicon Gothic monoliths)
  const geo = new THREE.CylinderGeometry(0.46, 0.52, 1.0, 6, 1, false);

  const placements = [];
  const beacons = []; // { x, y, z, kind, phase }

  const groundY = -36.0;

  // --- TIER A1: Iconic "Apex" & "Vertex" Wide Triangular Prism Campus Halls (R = 58..92m) ---
  const heroHalls = [
    { az: -0.78, r: 66, w: 30, d: 28, topY: -8.0, sector: 0 },  // Apex Hall NW
    { az: 0.72,  r: 68, w: 32, d: 28, topY: -7.5, sector: 1 },  // Vertex Hall NE
    { az: -2.25, r: 74, w: 28, d: 26, topY: -9.5, sector: 2 },  // South-West Lab
    { az: 2.30,  r: 72, w: 30, d: 26, topY: -9.0, sector: 3 },  // South-East Foundry
    { az: 1.52,  r: 76, w: 24, d: 24, topY: -10.5, sector: 4 }, // East Cooling Campus
    { az: -1.55, r: 78, w: 24, d: 24, topY: -10.0, sector: 5 }, // West Executive Annex
  ];

  for (let i = 0; i < heroHalls.length; i++) {
    const h = heroHalls[i];
    const x = Math.sin(h.az) * h.r;
    const z = -Math.cos(h.az) * h.r;
    const height = h.topY - groundY;
    placements.push({
      x, y: groundY + height * 0.5, z,
      sx: h.w, sy: height, sz: h.d,
      ry: h.az + Math.PI / 6,
      sector: h.sector,
      style: 1,
      seed: rng(),
      height,
    });
    beacons.push({ x, y: h.topY + 1.1, z, kind: 1, phase: rng() * TAU }); // Emerald prism crown
  }

  // --- TIER A2: Monumental Flanking Prism Campus Obsidian Towers (frame every window!) ---
  // Carefully avoid direct North Jumbotron center (az ~ 0) while framing NE, NW, E, W, SE, SW dramatically
  const heroTowers = [
    { az: 0.44,  r: 102, w: 15, d: 15, topY: 16.5, sector: 0 },
    { az: -0.46, r: 106, w: 16, d: 14, topY: 19.0, sector: 1 },
    { az: 1.05,  r: 96,  w: 14, d: 14, topY: 11.5, sector: 2 },
    { az: -1.08, r: 98,  w: 15, d: 13, topY: 13.5, sector: 3 },
    { az: 1.88,  r: 104, w: 16, d: 15, topY: 15.0, sector: 4 },
    { az: -1.92, r: 108, w: 15, d: 15, topY: 17.5, sector: 5 },
    { az: 2.62,  r: 98,  w: 16, d: 14, topY: 14.0, sector: 6 },
    { az: -2.65, r: 102, w: 14, d: 15, topY: 12.5, sector: 7 },
    { az: 0.18,  r: 124, w: 13, d: 13, topY: 22.0, sector: 8 },
    { az: -0.20, r: 128, w: 14, d: 14, topY: 24.5, sector: 9 },
    { az: 3.05,  r: 118, w: 15, d: 14, topY: 18.0, sector: 8 },
    { az: 1.38,  r: 116, w: 13, d: 13, topY: 8.5,  sector: 6 },
    { az: -1.36, r: 114, w: 14, d: 13, topY: 9.5,  sector: 7 },
    { az: 2.18,  r: 120, w: 14, d: 13, topY: 10.5, sector: 9 },
    { az: -2.28, r: 122, w: 14, d: 13, topY: 11.0, sector: 9 },
  ];

  for (let i = 0; i < heroTowers.length; i++) {
    const t = heroTowers[i];
    const x = Math.sin(t.az) * t.r;
    const z = -Math.cos(t.az) * t.r;
    const height = t.topY - groundY;
    placements.push({
      x, y: groundY + height * 0.5, z,
      sx: t.w, sy: height, sz: t.d,
      ry: t.az + (i % 2) * 0.52,
      sector: t.sector,
      style: 0,
      seed: rng(),
      height,
    });
    beacons.push({ x, y: t.topY + 1.2, z, kind: 0, phase: rng() * TAU }); // Red aviation strobe
  }

  // Mid-ring campus support blocks (sectors 0..9)
  for (let i = 0; i < 14; i++) {
    const az = (i / 14) * TAU + (rng() - 0.5) * 0.22;
    const r = 82 + rng() * 38;
    const topY = -12 + rng() * 14;
    const height = topY - groundY;
    const x = Math.sin(az) * r;
    const z = -Math.cos(az) * r;
    placements.push({
      x, y: groundY + height * 0.5, z,
      sx: 10 + rng() * 8,
      sy: height,
      sz: 10 + rng() * 8,
      ry: rng() * TAU,
      sector: i % 10,
      style: 0,
      seed: rng(),
      height,
    });
  }

  // --- TIER B: Distant Silicon Valley & Bayfront Skyline Clusters (R = 132..262m) ---
  const cityClusters = [
    { azCenter: -0.62, spread: 0.45, count: 24, rMin: 142, rMax: 235, maxTop: 22 }, // NW Bayfront
    { azCenter: 0.58,  spread: 0.40, count: 18, rMin: 140, rMax: 210, maxTop: 18 }, // NE Shore
    { azCenter: 2.35,  spread: 0.65, count: 34, rMin: 145, rMax: 255, maxTop: 26 }, // SE Downtown Silicon Valley
    { azCenter: -2.40, spread: 0.65, count: 32, rMin: 145, rMax: 255, maxTop: 20 }, // SW Tech Corridor
    { azCenter: -1.52, spread: 0.48, count: 20, rMin: 140, rMax: 240, maxTop: 14 }, // West Foothills
  ];

  for (let c = 0; c < cityClusters.length; c++) {
    const cl = cityClusters[c];
    for (let i = 0; i < cl.count; i++) {
      const az = cl.azCenter + (rng() - 0.5) * 2.0 * cl.spread;
      // Keep Bay water open in East-NE (az in [-0.15, 0.85] beyond R = 148)
      const r = lerp(cl.rMin, cl.rMax, rng());
      if (az > -0.15 && az < 0.85 && r > 142) continue;

      const falloff = 1.0 - Math.abs((az - cl.azCenter) / cl.spread) * 0.45;
      const topY = -20 + rng() * (cl.maxTop + 20) * falloff;
      const height = Math.max(10, topY - groundY);
      const x = Math.sin(az) * r;
      const z = -Math.cos(az) * r;
      const w = 9 + rng() * 11;
      const d = 9 + rng() * 11;

      placements.push({
        x, y: groundY + height * 0.5, z,
        sx: w, sy: height, sz: d,
        ry: rng() * TAU,
        sector: 15, // outer city (never campus-sector-dimmed)
        style: 0,
        seed: rng(),
        height,
      });

      if (topY > 3.5 && beacons.length < 88) {
        beacons.push({ x, y: topY + 0.9, z, kind: 0, phase: rng() * TAU });
      }
    }
  }

  // Hidden Lore Wink: Sunny's 24-Hour Pancake House warm amber beacon by Hwy 101!
  beacons.push({ x: -112, y: -32.2, z: 96, kind: 2, phase: 0.4 });

  // Build InstancedMesh
  const count = placements.length;
  const metaArray = new Float32Array(count * 4);
  const uniforms = {
    uTime: { value: 0 },
    uPhase2: { value: 0 },
    uVictory: { value: 0 },
    uDefeatedCount: { value: 0 },
    uLightning: { value: 0 },
    uLightningDir: { value: new THREE.Vector3(0.45, 0.42, -0.78).normalize() },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: TOWER_VERT,
    fragmentShader: TOWER_FRAG,
    fog: false,
  });

  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.name = 'zone06-campus-skyline';
  mesh.frustumCulled = false;

  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const p = placements[i];
    dummy.position.set(p.x, p.y, p.z);
    dummy.rotation.set(0, p.ry, 0);
    dummy.scale.set(p.sx, p.sy, p.sz);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);

    const o4 = i * 4;
    metaArray[o4] = p.sector;
    metaArray[o4 + 1] = p.style;
    metaArray[o4 + 2] = p.seed;
    metaArray[o4 + 3] = p.height;
  }
  mesh.instanceMatrix.needsUpdate = true;
  geo.setAttribute('aMeta', new THREE.InstancedBufferAttribute(metaArray, 4));

  return { mesh, uniforms, geo, mat, beacons };
}

// ============================================================================
// 4. ROOFTOP AVIATION STROBES & CAMPUS CROWN BEACONS (InstancedMesh)
// ============================================================================

const BEACON_VERT = /* glsl */ `
  attribute vec4 aMeta; // x = kind (0=red strobe, 1=emerald crown, 2=amber diner), y = phase
  varying vec4 vMeta;
  void main() {
    vMeta = aMeta;
    mat4 instMat = mat4(1.0);
    #ifdef USE_INSTANCING
      instMat = instanceMatrix;
    #endif
    gl_Position = projectionMatrix * modelViewMatrix * instMat * vec4(position, 1.0);
  }
`;

const BEACON_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uPhase2;
  uniform float uVictory;
  varying vec4 vMeta;
  void main() {
    float kind = vMeta.x;
    float phase = vMeta.y;
    vec3 col;
    float intensity = 1.0;

    if (kind < 0.5) {
      // Aviation red warning pulse
      float blink = smoothstep(0.45, 0.96, sin(uTime * 2.1 + phase));
      col = vec3(1.65, 0.16, 0.22);
      intensity = 0.25 + 1.15 * blink;
    } else if (kind < 1.5) {
      // Verdant Prism Campus crown beacon
      float breathe = 0.7 + 0.3 * sin(uTime * 1.8 + phase);
      col = vec3(0.28, 1.55, 0.45);
      intensity = breathe * (0.85 + uPhase2 * 0.75) * (1.0 - uVictory * 0.82);
    } else {
      // Warm amber roadside diner wink
      col = vec3(1.55, 0.88, 0.28);
      intensity = 0.92 + 0.08 * sin(uTime * 2.0);
    }

    gl_FragColor = vec4(col * intensity, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function createBeacons(THREE, beacons) {
  const geo = new THREE.OctahedronGeometry(0.85, 0);
  const count = Math.max(1, beacons.length);
  const metaArr = new Float32Array(count * 4);
  const uniforms = {
    uTime: { value: 0 },
    uPhase2: { value: 0 },
    uVictory: { value: 0 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: BEACON_VERT,
    fragmentShader: BEACON_FRAG,
    fog: false,
  });

  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.name = 'zone06-rooftop-beacons';
  mesh.frustumCulled = false;

  const dummy = new THREE.Object3D();
  for (let i = 0; i < beacons.length; i++) {
    const b = beacons[i];
    dummy.position.set(b.x, b.y, b.z);
    const sc = b.kind === 1 ? 1.45 : b.kind === 2 ? 1.8 : 0.95;
    dummy.scale.set(sc, sc * 0.75, sc);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    metaArr[i * 4] = b.kind;
    metaArr[i * 4 + 1] = b.phase;
  }
  mesh.instanceMatrix.needsUpdate = true;
  geo.setAttribute('aMeta', new THREE.InstancedBufferAttribute(metaArr, 4));
  return { mesh, uniforms, geo, mat };
}

// ============================================================================
// 5. IMMEDIATE EXTERIOR CANTILEVER LEDGE & SKY-BUTTRESS FINS (R = 27.2..33.5m)
// ============================================================================

const LEDGE_VERT = /* glsl */ `
  attribute vec4 aPartMeta; // x = 0 metal, 1 emissive strip
  varying vec3 vWorldPos;
  varying vec3 vWorldNorm;
  varying float vIsEmissive;
  void main() {
    vIsEmissive = aPartMeta.x;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vWorldNorm = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const LEDGE_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uPhase2;
  uniform float uVictory;
  uniform float uLightning;
  varying vec3 vWorldPos;
  varying vec3 vWorldNorm;
  varying float vIsEmissive;

  void main() {
    vec3 N = normalize(vWorldNorm);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float fresnel = pow(max(1.0 - max(dot(N, V), 0.0), 0.0001), 3.0);

    if (vIsEmissive > 0.5) {
      float scan = 0.72 + 0.28 * sin(vWorldPos.y * 0.45 - uTime * 3.4);
      vec3 em = mix(vec3(0.22, 1.25, 0.42), vec3(0.18, 1.75, 0.85), uPhase2);
      float alive = (0.75 + uPhase2 * 0.7) * (1.0 - uVictory * 0.72);
      gl_FragColor = vec4(em * scan * alive, 1.0);
    } else {
      vec3 darkMetal = vec3(0.032, 0.038, 0.048);
      vec3 rimCol = mix(vec3(0.16, 0.24, 0.36), vec3(0.14, 0.65, 0.36), uPhase2);
      vec3 col = darkMetal + rimCol * fresnel * (0.7 + uLightning * 0.8);
      // Depth fade down the abyss fins
      float depthFade = smoothstep(-25.0, -2.0, vWorldPos.y);
      col *= (0.35 + 0.65 * depthFade);
      gl_FragColor = vec4(col, 1.0);
    }
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function createExteriorLedge(THREE) {
  const parts = [];
  const mat4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3();
  const euler = new THREE.Euler();

  // Outer 12-sided architectural perimeter overhang ring strictly outside R >= 27.2m
  const segments = 12;
  const ringR = 28.6;
  const segLen = 2 * ringR * Math.sin(Math.PI / segments) * 1.04;

  for (let i = 0; i < segments; i++) {
    const angle = (i / segments) * TAU;
    const mx = Math.sin(angle) * ringR;
    const mz = -Math.cos(angle) * ringR;

    // Cantilever obsidian terrace deck edge (Y = -0.65)
    euler.set(0, -angle, 0);
    q.setFromEuler(euler);
    pos.set(mx, -0.65, mz);
    scl.set(1, 1, 1);
    mat4.compose(pos, q, scl);
    parts.push({ geo: new THREE.BoxGeometry(segLen, 0.9, 2.2), matrix: mat4.clone(), meta: [0, 0, 0, 0] });

    // Thin outer emerald edge trim
    pos.set(Math.sin(angle) * (ringR + 1.12), -0.45, -Math.cos(angle) * (ringR + 1.12));
    mat4.compose(pos, q, scl);
    parts.push({ geo: new THREE.BoxGeometry(segLen * 0.96, 0.14, 0.14), matrix: mat4.clone(), meta: [1, 0, 0, 0] });

    // Plunging sky-buttress fin (Y = -1..-24m) at vertex angle
    const finAngle = angle + Math.PI / segments;
    const fx = Math.sin(finAngle) * 29.8;
    const fz = -Math.cos(finAngle) * 29.8;
    euler.set(0, -finAngle, 0);
    q.setFromEuler(euler);
    pos.set(fx, -12.5, fz);
    mat4.compose(pos, q, scl);
    parts.push({ geo: new THREE.BoxGeometry(0.95, 23.0, 2.8), matrix: mat4.clone(), meta: [0, 0, 0, 0] });

    // Vertical emerald fin LED spine
    pos.set(Math.sin(finAngle) * 31.25, -11.5, -Math.cos(finAngle) * 31.25);
    mat4.compose(pos, q, scl);
    parts.push({ geo: new THREE.BoxGeometry(0.16, 20.5, 0.18), matrix: mat4.clone(), meta: [1, 0, 0, 0] });
  }

  const geo = mergeSimpleGeometries(THREE, parts);
  const uniforms = {
    uTime: { value: 0 },
    uPhase2: { value: 0 },
    uVictory: { value: 0 },
    uLightning: { value: 0 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: LEDGE_VERT,
    fragmentShader: LEDGE_FRAG,
    fog: false,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'zone06-exterior-ledge';
  return { mesh, uniforms, geo, mat };
}

// ============================================================================
// 6. LOW-ALTITUDE SWIRLING CLOUD DECK & ABYSS MIST (InstancedMesh)
// ============================================================================

const CLOUD_DECK_VERT = /* glsl */ `
  attribute vec4 aMeta; // x = seed, y = speed, z = baseAlpha
  varying vec2 vUv;
  varying vec4 vMeta;
  varying vec3 vWorldPos;
  void main() {
    vUv = uv;
    vMeta = aMeta;
    mat4 instMat = mat4(1.0);
    #ifdef USE_INSTANCING
      instMat = instanceMatrix;
    #endif
    vec4 wp = modelMatrix * instMat * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const CLOUD_DECK_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uPhase2;
  uniform float uVictory;
  uniform float uLightning;

  varying vec2 vUv;
  varying vec4 vMeta;
  varying vec3 vWorldPos;

  float hash21(vec2 p) {
    p = fract(p * vec2(234.34, 435.345));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
  }
  float noise2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    vec2 centered = vUv * 2.0 - 1.0;
    float radial = smoothstep(1.0, 0.18, length(centered));
    vec2 p = vUv * 3.2 + vec2(uTime * vMeta.y, uTime * vMeta.y * 0.4) + vMeta.x * 13.0;
    float n = noise2(p) * 0.65 + noise2(p * 2.2 - uTime * 0.05) * 0.35;
    float alpha = radial * smoothstep(0.32, 0.85, n) * vMeta.z * (1.0 - uVictory * 0.45);
    if (alpha < 0.01) discard;

    vec3 p1Mist = vec3(0.09, 0.12, 0.18);
    vec3 p2Mist = vec3(0.06, 0.36, 0.22);
    vec3 col = mix(p1Mist, p2Mist, uPhase2);
    col += mix(vec3(0.35, 0.55, 0.85), vec3(0.25, 0.95, 0.55), uPhase2) * uLightning * 0.45;
    gl_FragColor = vec4(col, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function createCloudDeck(THREE) {
  const rng = makeRng(72006);
  const geo = new THREE.PlaneGeometry(1, 1);
  geo.rotateX(-Math.PI * 0.5);

  const count = 24;
  const metaArr = new Float32Array(count * 4);
  const uniforms = {
    uTime: { value: 0 },
    uPhase2: { value: 0 },
    uVictory: { value: 0 },
    uLightning: { value: 0 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: CLOUD_DECK_VERT,
    fragmentShader: CLOUD_DECK_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
  });

  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.name = 'zone06-cloud-deck';
  mesh.frustumCulled = false;

  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TAU + (rng() - 0.5) * 0.3;
    const r = 58 + rng() * 140;
    const y = -13 - rng() * 16;
    const sc = 48 + rng() * 68;
    dummy.position.set(Math.sin(a) * r, y, -Math.cos(a) * r);
    dummy.rotation.set(0, rng() * TAU, 0);
    dummy.scale.set(sc, 1, sc * (0.7 + rng() * 0.5));
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);

    metaArr[i * 4] = rng();
    metaArr[i * 4 + 1] = 0.015 + rng() * 0.025;
    metaArr[i * 4 + 2] = 0.18 + rng() * 0.16;
  }
  mesh.instanceMatrix.needsUpdate = true;
  geo.setAttribute('aMeta', new THREE.InstancedBufferAttribute(metaArr, 4));
  return { mesh, uniforms, geo, mat };
}

// ============================================================================
// 7. HIGHWAY TRAFFIC STREAMS & DEPARTING EMPLOYEE HEADLIGHT CONVOYS
// ============================================================================

const TRAFFIC_VERT = /* glsl */ `
  attribute vec4 aMeta; // x = routeRadius (0 = JS-driven departing car), y = baseAngle, z = angularSpeed, w = colorType (0=headlight gold, 1=taillight red)
  uniform float uTime;
  varying float vColorType;
  varying float vAlpha;

  void main() {
    vColorType = aMeta.w;
    vAlpha = 1.0;

    if (aMeta.x > 0.5) {
      // GPU-animated sweeping Silicon Valley freeway arc
      float rad = aMeta.x;
      float ang = aMeta.y + uTime * aMeta.z;
      float dirSign = aMeta.z >= 0.0 ? 1.0 : -1.0;
      vec3 center = vec3(sin(ang) * rad, -35.1, -cos(ang) * rad);
      vec3 tangent = normalize(vec3(cos(ang) * dirSign, 0.0, sin(ang) * dirSign));
      vec3 side = vec3(-tangent.z, 0.0, tangent.x);

      vec3 worldOffset = tangent * position.z * 3.4 + side * position.x * 0.85 + vec3(0.0, position.y * 0.55, 0.0);
      vec4 wp = modelMatrix * vec4(center + worldOffset, 1.0);
      gl_Position = projectionMatrix * viewMatrix * wp;
    } else {
      // JS-driven departing employee car from Prism Campus parking exit!
      mat4 instMat = mat4(1.0);
      #ifdef USE_INSTANCING
        instMat = instanceMatrix;
      #endif
      gl_Position = projectionMatrix * modelViewMatrix * instMat * vec4(position, 1.0);
    }
  }
`;

const TRAFFIC_FRAG = /* glsl */ `
  uniform float uVictory;
  varying float vColorType;
  varying float vAlpha;
  void main() {
    vec3 headCol = vec3(1.55, 1.22, 0.65);
    vec3 tailCol = vec3(1.55, 0.16, 0.22);
    vec3 col = mix(headCol, tailCol, vColorType);
    col *= (1.0 - uVictory * 0.45);
    gl_FragColor = vec4(col, vAlpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function createHighwayTraffic(THREE) {
  const rng = makeRng(101280);
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const freewayCount = 196;
  const maxDepartingCars = 12; // 2 light bars per car (front headlights + rear taillights)
  const totalCount = freewayCount + maxDepartingCars * 2;

  const metaArr = new Float32Array(totalCount * 4);
  const uniforms = {
    uTime: { value: 0 },
    uVictory: { value: 0 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: TRAFFIC_VERT,
    fragmentShader: TRAFFIC_FRAG,
    fog: false,
  });

  const mesh = new THREE.InstancedMesh(geo, mat, totalCount);
  mesh.name = 'zone06-highway-traffic';
  mesh.frustumCulled = false;

  const zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
  const idMat = new THREE.Matrix4();

  // 4 curved valley highway rings (North-West / South-West / South-East corridors)
  const lanes = [
    { r: 126, speed: 0.048, type: 0 },
    { r: 130, speed: -0.045, type: 1 },
    { r: 174, speed: 0.036, type: 0 },
    { r: 178, speed: -0.034, type: 1 },
  ];

  const dummyTraffic = new THREE.Object3D();
  for (let i = 0; i < freewayCount; i++) {
    const lane = lanes[i % lanes.length];
    const rad = lane.r + (rng() - 0.5) * 1.4;
    const ang = rng() * TAU;
    const spd = lane.speed * (0.85 + rng() * 0.35);
    const dirSign = spd >= 0 ? 1 : -1;
    // Place true exterior starting matrix so CPU bounds & software rasterizers NEVER see boxes at (0,0,0)!
    dummyTraffic.position.set(Math.sin(ang) * rad, -35.1, -Math.cos(ang) * rad);
    dummyTraffic.rotation.set(0, Math.atan2(Math.cos(ang) * dirSign, Math.sin(ang) * dirSign), 0);
    dummyTraffic.scale.set(0.85, 0.55, 3.4);
    dummyTraffic.updateMatrix();
    mesh.setMatrixAt(i, dummyTraffic.matrix);

    const o4 = i * 4;
    metaArr[o4] = rad;
    metaArr[o4 + 1] = ang;
    metaArr[o4 + 2] = spd;
    metaArr[o4 + 3] = lane.type;
  }

  // Departing employee cars (initially parked/hidden until employee defeated)
  const departingCars = [];
  for (let c = 0; c < maxDepartingCars; c++) {
    const baseIdx = freewayCount + c * 2;
    mesh.setMatrixAt(baseIdx, zeroMat);
    mesh.setMatrixAt(baseIdx + 1, zeroMat);
    metaArr[baseIdx * 4 + 3] = 0; // headlights
    metaArr[(baseIdx + 1) * 4 + 3] = 1; // taillights
    departingCars.push({
      active: false,
      t: 0,
      azStart: -1.15 + (c % 5) * 0.42, // exits campus ramp toward highway
      headIdx: baseIdx,
      tailIdx: baseIdx + 1,
    });
  }

  mesh.instanceMatrix.needsUpdate = true;
  geo.setAttribute('aMeta', new THREE.InstancedBufferAttribute(metaArr, 4));

  const _carPos = new THREE.Vector3();
  const _carQuat = new THREE.Quaternion();
  const _carScale = new THREE.Vector3();
  const _carMat = new THREE.Matrix4();
  const _carEuler = new THREE.Euler();

  function launchCar(slotIndex) {
    const idx = slotIndex >= 0 ? slotIndex % maxDepartingCars : departingCars.findIndex((c) => !c.active);
    const car = departingCars[idx >= 0 ? idx : 0];
    car.active = true;
    car.t = 0;
  }

  function updateDepartingCars(dt) {
    let dirty = false;
    for (let i = 0; i < departingCars.length; i++) {
      const car = departingCars[i];
      if (!car.active) continue;
      car.t += dt;
      if (car.t > 24.0) {
        car.active = false;
        mesh.setMatrixAt(car.headIdx, zeroMat);
        mesh.setMatrixAt(car.tailIdx, zeroMat);
        dirty = true;
        continue;
      }

      // Smooth accelerating curve out of Prism Campus garage (R=48m) onto Hwy 101 (R=174m -> 285m)
      const p = clamp01(car.t / 22.0);
      const ease = p * p * (2.2 - 1.2 * p);
      const r = lerp(46.0, 275.0, ease);
      const az = car.azStart + ease * 1.45;
      const x = Math.sin(az) * r;
      const z = -Math.cos(az) * r;

      // Tangent heading
      const p2 = clamp01(p + 0.01);
      const ease2 = p2 * p2 * (2.2 - 1.2 * p2);
      const r2 = lerp(46.0, 275.0, ease2);
      const az2 = car.azStart + ease2 * 1.45;
      const dx = Math.sin(az2) * r2 - x;
      const dz = -Math.cos(az2) * r2 - z;
      const yaw = Math.atan2(dx, dz);

      _carEuler.set(0, yaw, 0);
      _carQuat.setFromEuler(_carEuler);

      // Headlights (front)
      const fx = Math.sin(yaw);
      const fz = Math.cos(yaw);
      _carPos.set(x + fx * 1.7, -34.9, z + fz * 1.7);
      _carScale.set(1.5, 0.55, 3.6);
      _carMat.compose(_carPos, _carQuat, _carScale);
      mesh.setMatrixAt(car.headIdx, _carMat);

      // Taillights (rear)
      _carPos.set(x - fx * 1.8, -34.9, z - fz * 1.8);
      _carScale.set(1.4, 0.50, 2.2);
      _carMat.compose(_carPos, _carQuat, _carScale);
      mesh.setMatrixAt(car.tailIdx, _carMat);
      dirty = true;
    }
    if (dirty) mesh.instanceMatrix.needsUpdate = true;
  }

  function resetCars() {
    for (let i = 0; i < departingCars.length; i++) {
      departingCars[i].active = false;
      departingCars[i].t = 0;
      mesh.setMatrixAt(departingCars[i].headIdx, zeroMat);
      mesh.setMatrixAt(departingCars[i].tailIdx, zeroMat);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  return { mesh, uniforms, geo, mat, launchCar, updateDepartingCars, resetCars };
}

// ============================================================================
// 8. COLOSSAL EXTERIOR $VRDT EXPONENTIAL STOCK SKY-HOLOGRAMS
// ============================================================================

const HOLO_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const HOLO_FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uTime;
  uniform float uPhase2;
  uniform float uSurge;
  uniform float uGlitch;
  uniform float uVictory;

  varying vec2 vUv;
  varying vec3 vWorldPos;

  float hash11(float p) {
    return fract(sin(p * 127.1) * 43758.5453);
  }

  void main() {
    vec2 uv = vUv;

    // Horizontal chromatic scanline glitch when Mercer takes heavy damage ("KEY-MAN RISK!")
    if (uGlitch > 0.01) {
      float band = floor(uv.y * 28.0);
      float jit = sin(band * 12.9 + uTime * 3.0) * 0.022 * uGlitch;
      uv.x = clamp(uv.x + jit, 0.0, 1.0);
    }

    vec4 tex = texture2D(uMap, uv);
    if (tex.a < 0.02) discard;

    // Fine holographic CRT scanlines + vertical energy sweep
    float scan = 0.84 + 0.16 * clamp(1.4 - fwidth(vUv.y) * 90.0, 0.0, 1.0) * sin(uv.y * 240.0 + uTime * 3.0);
    float sweep = exp(-abs(fract(uv.y - uTime * 0.22) - 0.5) * 14.0);

    // Edge vignette fade so hologram floats seamlessly in the storm sky
    float edgeX = smoothstep(0.0, 0.06, vUv.x) * smoothstep(1.0, 0.94, vUv.x);
    float edgeY = smoothstep(0.0, 0.08, vUv.y) * smoothstep(1.0, 0.92, vUv.y);
    float mask = edgeX * edgeY;

    vec3 col = tex.rgb * (0.94 + uPhase2 * 0.24 + uSurge * 0.48 + sweep * 0.26) * scan;
    // Crimson market-volatility flash during boss stagger/hit
    if (uGlitch > 0.01) {
      col = mix(col, vec3(1.85, 0.20, 0.28) * (0.6 + 0.4 * tex.a), uGlitch * 0.72);
    }

    float alpha = tex.a * mask * (0.82 - uVictory * 0.12);
    gl_FragColor = vec4(min(col, vec3(2.3)), alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function createStockSkyHolograms(THREE) {
  const hasDom = typeof document !== 'undefined' && typeof document.createElement === 'function';
  let canvas = null;
  let ctx2d = null;
  let texture = null;

  if (hasDom) {
    canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 512;
    ctx2d = canvas.getContext('2d');
    texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
  } else {
    // Headless fallback 2x2 data texture
    const data = new Uint8Array([0, 255, 110, 255, 0, 255, 110, 255, 0, 255, 110, 255, 0, 255, 110, 255]);
    texture = new THREE.DataTexture(data, 2, 2);
    texture.needsUpdate = true;
  }

  let lastDrawKey = '';

  function redrawCanvas(valuationT, defeatedCount, totalEmployees, phase, glitchMode, victoryMode, debugMode, marketMeta = null) {
    if (!ctx2d || !texture) return;
    const ratingLabel = marketMeta?.ratingLabel || '';
    const liveHeadline = marketMeta?.headline || '';
    const tradingHalted = Boolean(marketMeta?.tradingHalted);
    const liveDelta = typeof marketMeta?.deltaPct === 'number' ? marketMeta.deltaPct : null;
    const key = `${valuationT.toFixed(2)}|${defeatedCount}|${phase}|${glitchMode ? 1 : 0}|${victoryMode ? 1 : 0}|${debugMode ? 1 : 0}|${ratingLabel}|${liveHeadline}|${tradingHalted ? 1 : 0}|${liveDelta !== null ? liveDelta.toFixed(1) : 'x'}`;
    if (key === lastDrawKey) return;
    lastDrawKey = key;

    const W = 1024;
    const H = 512;
    ctx2d.clearRect(0, 0, W, H);

    const isAlert = glitchMode || tradingHalted;
    const accent = isAlert ? '#ff334b' : (phase === 2 ? '#00ffa8' : '#4cff1a');
    const accentDim = isAlert ? 'rgba(255,51,75,0.22)' : 'rgba(76,255,26,0.18)';

    // Subtle translucent obsidian holo backdrop
    const bgGrad = ctx2d.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, isAlert ? 'rgba(42,6,12,0.52)' : 'rgba(4,24,14,0.48)');
    bgGrad.addColorStop(1, 'rgba(3,12,10,0.20)');
    ctx2d.fillStyle = bgGrad;
    ctx2d.fillRect(16, 16, W - 32, H - 32);

    // Outer chamfered holo frame
    ctx2d.strokeStyle = accent;
    ctx2d.lineWidth = 4;
    ctx2d.strokeRect(18, 18, W - 36, H - 36);

    // Subtle holographic gridlines (NO Y-AXIS NUMBERS — key parody gag!)
    ctx2d.strokeStyle = accentDim;
    ctx2d.lineWidth = 1.5;
    for (let x = 70; x < W - 40; x += 82) {
      ctx2d.beginPath();
      ctx2d.moveTo(x, 128);
      ctx2d.lineTo(x, 428);
      ctx2d.stroke();
    }
    for (let y = 148; y <= 428; y += 56) {
      ctx2d.beginPath();
      ctx2d.moveTo(46, y);
      ctx2d.lineTo(W - 46, y);
      ctx2d.stroke();
    }

    // Geometric Verdant Prism Emblem (top-left)
    ctx2d.save();
    ctx2d.translate(72, 74);
    ctx2d.strokeStyle = accent;
    ctx2d.lineWidth = 4;
    ctx2d.beginPath();
    ctx2d.moveTo(0, -30);
    ctx2d.lineTo(28, 22);
    ctx2d.lineTo(-28, 22);
    ctx2d.closePath();
    ctx2d.stroke();
    ctx2d.fillStyle = accent;
    ctx2d.beginPath();
    ctx2d.arc(0, 6, 5, 0, TAU);
    ctx2d.fill();
    ctx2d.restore();

    // Header Title & Live Ticker Valuation
    ctx2d.fillStyle = '#e8fff0';
    ctx2d.font = '700 42px "Space Grotesk", "Inter", system-ui, sans-serif';
    ctx2d.fillText('$VRDT  //  VERDANT SILICON', 118, 84);

    // Optional live Market Engine showmanship rating badge
    if (ratingLabel) {
      ctx2d.fillStyle = isAlert ? 'rgba(255,51,75,0.22)' : 'rgba(76,255,26,0.18)';
      ctx2d.fillRect(118, 96, 300, 28);
      ctx2d.strokeStyle = accent;
      ctx2d.lineWidth = 1.5;
      ctx2d.strokeRect(118, 96, 300, 28);
      ctx2d.fillStyle = isAlert ? '#ff99a8' : '#d6ffe0';
      ctx2d.font = '700 17px "JetBrains Mono", monospace';
      ctx2d.fillText(`RATING: ${ratingLabel.slice(0, 22)}`, 128, 116);
    }

    ctx2d.textAlign = 'right';
    ctx2d.fillStyle = accent;
    ctx2d.font = '800 56px "JetBrains Mono", monospace';
    const valStr = valuationT >= 9.95 ? `$${valuationT.toFixed(1)}T` : `$${valuationT.toFixed(2)}T`;
    ctx2d.fillText(valStr, W - 44, 90);

    // Sub-badge
    ctx2d.font = '600 22px "JetBrains Mono", monospace';
    const pctVal = liveDelta !== null ? liveDelta : (defeatedCount * 4.2 + (phase === 2 ? 42.0 : 0));
    const deltaPct = tradingHalted
      ? 'TRADING HALTED  //  KEY-MAN RISK!'
      : (isAlert ? '-1.5%  KEY-MAN RISK!' : `${pctVal >= 0 ? '+' : ''}${pctVal.toFixed(1)}%  ▲  ALL-HANDS SYNERGY`);
    ctx2d.fillStyle = isAlert ? '#ff6b7d' : '#a8ffbf';
    ctx2d.fillText(deltaPct, W - 44, 122);
    ctx2d.textAlign = 'left';

    // Exponential Axis-less Hockey-Stick Bar Chart + Glowing Curve!
    const bars = 12;
    const boost = clamp01(defeatedCount / Math.max(1, totalEmployees)) * 0.45 + (phase === 2 ? 0.55 : 0);
    const pts = [];

    for (let i = 0; i < bars; i++) {
      const t = i / (bars - 1);
      // Exponential hockey stick curve!
      const expH = Math.pow(t, 2.75) * (185 + boost * 100) + 16;
      const bx = 66 + i * 76;
      const bh = Math.min(282, isAlert && i === bars - 1 ? expH * 0.68 : expH);
      const by = 426 - bh;

      const barGrad = ctx2d.createLinearGradient(0, by, 0, 426);
      barGrad.addColorStop(0, isAlert ? 'rgba(255,60,80,0.85)' : 'rgba(76,255,26,0.82)');
      barGrad.addColorStop(1, 'rgba(0,120,55,0.12)');
      ctx2d.fillStyle = barGrad;
      ctx2d.fillRect(bx, by, 44, bh);

      ctx2d.strokeStyle = accent;
      ctx2d.lineWidth = 2;
      ctx2d.strokeRect(bx, by, 44, bh);

      pts.push([bx + 22, by]);
    }

    // Glowing Hockey-Stick Trendline
    ctx2d.strokeStyle = '#ffffff';
    ctx2d.lineWidth = 5;
    ctx2d.shadowColor = accent;
    ctx2d.shadowBlur = 16;
    ctx2d.beginPath();
    for (let i = 0; i < pts.length; i++) {
      if (i === 0) ctx2d.moveTo(pts[i][0], pts[i][1]);
      else ctx2d.lineTo(pts[i][0], pts[i][1]);
    }
    ctx2d.stroke();
    ctx2d.shadowBlur = 0;

    // Blazing peak node
    const peak = pts[pts.length - 1];
    ctx2d.fillStyle = '#ffffff';
    ctx2d.beginPath();
    ctx2d.arc(peak[0], peak[1], 10, 0, TAU);
    ctx2d.fill();

    // Footer ticker caption (live market-engine headline OR corporate satire fallback!)
    const remaining = Math.max(0, totalEmployees - defeatedCount);
    ctx2d.fillStyle = isAlert ? '#ff99a8' : '#b8ffcb';
    ctx2d.font = '600 21px "JetBrains Mono", monospace';
    let footer = liveHeadline
      ? `${liveHeadline.slice(0, 74).toUpperCase()}`
      : `HEADCOUNT REMAINING: ${remaining}  •  NO Y-AXIS  •  "THE MORE YOU CUT, THE MORE YOU SAVE"`;
    if (debugMode) {
      footer = `60.0 FPS  •  RAY-TRACE: ULTRA  •  4x PHANTOM-FRAME VALUATION  •  QA OVERRIDE`;
    } else if (victoryMode) {
      footer = `HEADCOUNT: 1 (CEO)  •  OPERATING MARGIN: 100.0%  •  YOU'RE THE ONLY ONE HERE`;
    } else if (isAlert && !liveHeadline) {
      footer = `ALERT: EXECUTIVE STAGGER DETECTED  •  BOARD CONFIDENCE DIPPING  •  HOLD THE LINE`;
    } else if (phase === 2 && !liveHeadline) {
      footer = `135 kW LIQUID OVERCLOCK ACTIVE  •  4x PHANTOM-FRAME VALUATION  •  PRISMVERSE LIVE`;
    }
    ctx2d.fillText(footer, 46, 474);

    texture.needsUpdate = true;
  }

  // Build 3 gently curved exterior holographic panels flanking NE, NW, and SE vistas
  // (Leaving North Z=-22 Jumbotron corridor 100% clear while framing EVERY panorama!)
  function makeCurvedPanel(width, height, curveAngle) {
    const segs = 8;
    const g = new THREE.PlaneGeometry(width, height, segs, 1);
    const pos = g.getAttribute('position');
    const radius = width / curveAngle;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const a = x / radius;
      pos.setX(i, Math.sin(a) * radius);
      pos.setZ(i, radius - Math.cos(a) * radius);
    }
    g.computeVertexNormals();
    return g;
  }

  const panelSpecs = [
    { az: 0.60,  r: 90, y: 20.2, w: 32, h: 16 }, // NE Hero Vista (framed cleanly inside NE panoramic bay above mezzanine!)
    { az: -0.60, r: 90, y: 20.2, w: 32, h: 16 }, // NW Hero Vista (framed cleanly inside NW panoramic bay above mezzanine!)
    { az: 2.52,  r: 98, y: 17.5, w: 32, h: 16 }, // SE Vista (visible when turning South/East!)
  ];

  const parts = [];
  const mat4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const pVec = new THREE.Vector3();
  const sVec = new THREE.Vector3(1, 1, 1);
  const eul = new THREE.Euler();

  for (let i = 0; i < panelSpecs.length; i++) {
    const sp = panelSpecs[i];
    const pGeo = makeCurvedPanel(sp.w, sp.h, 0.34);
    pVec.set(Math.sin(sp.az) * sp.r, sp.y, -Math.cos(sp.az) * sp.r);
    // Face inward toward arena center (0, sp.y, 0)
    eul.set(0, -sp.az, 0);
    q.setFromEuler(eul);
    mat4.compose(pVec, q, sVec);
    parts.push({ geo: pGeo, matrix: mat4.clone() });
  }

  const geo = mergeSimpleGeometries(THREE, parts);
  const uniforms = {
    uMap: { value: texture },
    uTime: { value: 0 },
    uPhase2: { value: 0 },
    uSurge: { value: 0 },
    uGlitch: { value: 0 },
    uVictory: { value: 0 },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: HOLO_VERT,
    fragmentShader: HOLO_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: false,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'zone06-stock-holograms';
  mesh.renderOrder = 2;

  redrawCanvas(4.2, 0, 10, 1, false, false, false);

  return { mesh, uniforms, geo, mat, texture, redrawCanvas };
}

// ============================================================================
// 9. WEATHER PARTICLES: STORM RAIN -> P2 TIME-FREEZE -> RISING EMERALD EMBERS
// ============================================================================

const WEATHER_VERT = /* glsl */ `
  attribute vec4 aMeta; // x = azimuth, y = radius, z = yPhase, w = speedScale
  uniform float uTime;
  uniform float uPhase2;
  uniform float uVictory;

  varying float vMode; // 0 = rain, 1 = frozen, 2 = rising ember
  varying float vAlpha;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    float az = aMeta.x;
    float rad = aMeta.y;
    float ySeed = aMeta.z;
    float spd = aMeta.w;

    // Continuous velocity metamorphosis:
    // P1 (0..0.25): fast downward storm rain
    // Transition (0.25..0.55): dramatic time-dilation freeze in mid-air!
    // P2 (0.55..1.0): rising ionized emerald-gold thermal embers!
    float freezeT = smoothstep(0.18, 0.45, uPhase2);
    float riseT   = smoothstep(0.48, 0.88, uPhase2);
    vMode = freezeT + riseT;

    float ySpan = 42.0;
    float rainFall = fract(ySeed - uTime * (0.72 * spd) * (1.0 - freezeT * 0.94));
    float emberRise = fract(ySeed + uTime * (0.22 * spd));
    float yNorm = mix(rainFall, emberRise, riseT);
    float yPos = -6.0 + yNorm * ySpan;

    // Gentle orbital updraft spiral for P2 rising embers; wind slant for P1 rain
    float windDrift = (1.0 - freezeT) * (1.0 - yNorm) * 0.14;
    float emberSwirl = riseT * (uTime * 0.14 * spd + sin(uTime * 1.6 + ySeed * 25.0) * 0.04);
    float finalAz = az + windDrift + emberSwirl;

    vec3 center = vec3(sin(finalAz) * rad, yPos, -cos(finalAz) * rad);

    // Billboard facing camera horizontally
    vec3 toCam = normalize(vec3(cameraPosition.x - center.x, 0.0, cameraPosition.z - center.z));
    vec3 right = vec3(-toCam.z, 0.0, toCam.x);
    vec3 up = normalize(vec3(0.16 * (1.0 - freezeT), 1.0, 0.06 * (1.0 - freezeT)));

    // Elongated rain streak in P1 -> tiny crystalline droplet in freeze -> sleek glowing ember spark in P2
    float wScale = mix(0.055, 0.14, riseT);
    float hScale = mix(2.25, 0.20, freezeT);
    hScale = mix(hScale, 0.22, riseT);

    vec3 worldPos = center + right * position.x * wScale + up * position.y * hScale;
    vAlpha = smoothstep(0.0, 0.12, yNorm) * smoothstep(1.0, 0.86, yNorm);
    vAlpha *= (1.0 - uVictory * 0.55);

    gl_Position = projectionMatrix * viewMatrix * vec4(worldPos, 1.0);
  }
`;

const WEATHER_FRAG = /* glsl */ `
  uniform float uLightning;
  uniform float uPhase2;
  uniform float uVictory;
  varying float vMode;
  varying float vAlpha;
  varying vec2 vUv;

  void main() {
    vec2 c = vUv * 2.0 - 1.0;
    float core = exp(-dot(c, c) * 3.8);
    if (core < 0.04) discard;

    vec3 rainCol  = mix(vec3(0.42, 0.68, 0.92), vec3(0.45, 1.15, 0.72), 0.35 + uLightning * 0.45);
    vec3 frozeCol = vec3(0.85, 1.45, 1.15);
    vec3 emberCol = mix(vec3(0.28, 1.65, 0.48), vec3(1.45, 1.12, 0.32), smoothstep(0.35, 0.95, core));

    vec3 col = mix(rainCol, frozeCol, clamp(vMode, 0.0, 1.0));
    col = mix(col, emberCol, clamp(vMode - 1.0, 0.0, 1.0));
    col = mix(col, vec3(0.75, 0.88, 0.95), uVictory * 0.65);

    float opacity = mix(0.36 + uLightning * 0.28, 0.88, clamp(vMode * 0.5, 0.0, 1.0));
    gl_FragColor = vec4(col, core * vAlpha * opacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function createWeatherParticles(THREE) {
  const rng = makeRng(99072);
  const geo = new THREE.PlaneGeometry(1, 1);
  const count = 460;
  const metaArr = new Float32Array(count * 4);

  const uniforms = {
    uTime: { value: 0 },
    uPhase2: { value: 0 },
    uVictory: { value: 0 },
    uLightning: { value: 0 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: WEATHER_VERT,
    fragmentShader: WEATHER_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: false,
  });

  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.name = 'zone06-weather-rain-embers';
  mesh.frustumCulled = false;

  const dummyW = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const az = rng() * TAU;
    const rad = 27.6 + rng() * 32.0; // Strictly exterior R >= 27.6m!
    const ySeed = rng();
    const spd = 0.72 + rng() * 0.62;
    // Set true exterior starting transform so CPU bounds & software rasterizers NEVER see quads at (0,0,0)!
    dummyW.position.set(Math.sin(az) * rad, -6.0 + ySeed * 42.0, -Math.cos(az) * rad);
    dummyW.rotation.set(0, -az, 0);
    dummyW.scale.set(0.065, 2.35, 1.0);
    dummyW.updateMatrix();
    mesh.setMatrixAt(i, dummyW.matrix);

    const o4 = i * 4;
    metaArr[o4] = az;
    metaArr[o4 + 1] = rad;
    metaArr[o4 + 2] = ySeed;
    metaArr[o4 + 3] = spd;
  }
  mesh.instanceMatrix.needsUpdate = true;
  geo.setAttribute('aMeta', new THREE.InstancedBufferAttribute(metaArr, 4));
  return { mesh, uniforms, geo, mat };
}

// ============================================================================
// 10. PHASE 2 ORBITAL COMPUTE SATELLITES (6 Sculptural Instanced Satellites)
// ============================================================================

const SAT_VERT = /* glsl */ `
  attribute vec4 aPartMeta; // x = 0 hull, 1 gold wafer wing, 2 emerald core
  varying vec3 vWorldPos;
  varying vec3 vWorldNorm;
  varying float vPartKind;

  void main() {
    vPartKind = aPartMeta.x;
    mat4 instMat = mat4(1.0);
    #ifdef USE_INSTANCING
      instMat = instanceMatrix;
    #endif
    vec4 wp = modelMatrix * instMat * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vWorldNorm = normalize((mat3(modelMatrix) * mat3(instMat)) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SAT_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uPhase2;
  uniform float uStrikePulse;

  varying vec3 vWorldPos;
  varying vec3 vWorldNorm;
  varying float vPartKind;

  void main() {
    vec3 N = normalize(vWorldNorm);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float fresnel = pow(max(1.0 - max(dot(N, V), 0.0), 0.0001), 2.6);

    vec3 col;
    if (vPartKind > 1.5) {
      // Blazing emerald compute reactor core
      float pulse = 1.0 + 0.35 * sin(uTime * 5.0 + vWorldPos.x * 0.1) + uStrikePulse * 0.9;
      col = vec3(0.32, 1.85, 0.58) * pulse;
    } else if (vPartKind > 0.5) {
      // Iridescent golden silicon-wafer radiator wings
      vec3 gold = vec3(0.92, 0.68, 0.24);
      vec3 irid = vec3(0.25, 1.15, 0.68);
      col = mix(gold * 0.55, irid, fresnel * 0.78) + vec3(0.18, 0.55, 0.28) * 0.45;
    } else {
      // Anodized titanium triangular command chassis
      col = vec3(0.08, 0.10, 0.14) + vec3(0.24, 0.85, 0.48) * fresnel * 0.85;
    }

    gl_FragColor = vec4(min(col, vec3(2.4)), uPhase2);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function createOrbitalSatellites(THREE) {
  const parts = [];
  const m = new THREE.Matrix4();

  // Central sleek triangular command prism
  parts.push({ geo: new THREE.CylinderGeometry(1.1, 2.2, 5.2, 3, 1), matrix: m.clone(), meta: [0, 0, 0, 0] });
  // Lower compute core emitter lens
  m.makeTranslation(0, -2.7, 0);
  parts.push({ geo: new THREE.OctahedronGeometry(1.35, 1), matrix: m.clone(), meta: [2, 0, 0, 0] });
  // Equatorial halo ring
  const ringGeo = new THREE.TorusGeometry(3.2, 0.22, 6, 18);
  ringGeo.rotateX(Math.PI * 0.5);
  m.makeTranslation(0, 0.2, 0);
  parts.push({ geo: ringGeo, matrix: m.clone(), meta: [2, 0, 0, 0] });
  // Twin articulated golden silicon-wafer radiator wings
  m.makeTranslation(-5.6, 0.4, 0);
  parts.push({ geo: new THREE.BoxGeometry(6.8, 0.24, 2.6), matrix: m.clone(), meta: [1, 0, 0, 0] });
  m.makeTranslation(5.6, 0.4, 0);
  parts.push({ geo: new THREE.BoxGeometry(6.8, 0.24, 2.6), matrix: m.clone(), meta: [1, 0, 0, 0] });
  // Dorsal antenna fin
  m.makeTranslation(0, 3.4, 0);
  parts.push({ geo: new THREE.ConeGeometry(0.45, 2.6, 4), matrix: m.clone(), meta: [0, 0, 0, 0] });

  const geo = mergeSimpleGeometries(THREE, parts);
  const count = 6;
  const uniforms = {
    uTime: { value: 0 },
    uPhase2: { value: 0 },
    uStrikePulse: { value: 0 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: SAT_VERT,
    fragmentShader: SAT_FRAG,
    transparent: true,
    depthWrite: true,
    fog: false,
  });

  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.name = 'zone06-orbital-satellites';
  mesh.frustumCulled = false;
  mesh.visible = false;

  const satPositions = Array.from({ length: count }, () => new THREE.Vector3());
  const _pos = new THREE.Vector3();
  const _quat = new THREE.Quaternion();
  const _scl = new THREE.Vector3();
  const _mat = new THREE.Matrix4();
  const _look = new THREE.Matrix4();
  const _target = new THREE.Vector3(0, 2, 0);
  const _up = new THREE.Vector3(0, 1, 0);

  // Initialize starting orbital matrices cleanly high above clouds so frame-0 bounds never sit at (0,0,0)
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TAU;
    _pos.set(Math.sin(a) * 135.0, 175.0, -Math.cos(a) * 135.0);
    satPositions[i].copy(_pos);
    _scl.set(0.35, 0.35, 0.35);
    _mat.compose(_pos, _quat, _scl);
    mesh.setMatrixAt(i, _mat);
  }
  mesh.instanceMatrix.needsUpdate = true;

  function updateSatellites(elapsed, phase2Progress, strikeActive, strikeTarget) {
    if (phase2Progress <= 0.01 && !strikeActive) {
      mesh.visible = false;
      return;
    }
    mesh.visible = true;
    const visT = smoothstep(0.02, 0.92, Math.max(phase2Progress, strikeActive ? 0.85 : 0));

    for (let i = 0; i < count; i++) {
      const baseAz = (i / count) * TAU + elapsed * 0.085;
      const orbitR = lerp(135.0, 68.0 + (i % 2) * 18.0, visT);
      const orbitY = lerp(175.0, 46.0 + (i % 2) * 14.0, visT) + Math.sin(elapsed * 0.9 + i * 1.1) * 2.2;

      _pos.set(Math.sin(baseAz) * orbitR, orbitY, -Math.cos(baseAz) * orbitR);
      satPositions[i].copy(_pos);

      if (strikeActive && strikeTarget) {
        _target.set(strikeTarget.x, 1.0, strikeTarget.z);
      } else {
        _target.set(0, 4.0, 0);
      }
      _look.lookAt(_pos, _target, _up);
      _quat.setFromRotationMatrix(_look);

      const scale = lerp(0.35, 1.35, visT);
      _scl.set(scale, scale, scale);
      _mat.compose(_pos, _quat, _scl);
      mesh.setMatrixAt(i, _mat);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  return { mesh, uniforms, geo, mat, satPositions, updateSatellites };
}

// ============================================================================
// 11. ORBITAL CONSTELLATION TETHERS & CONVERGING LASER STRIKE BEAMS (1 Draw Call!)
// ============================================================================

const BEAM_VERT = /* glsl */ `
  attribute vec4 aBeamMeta; // x = beamKind (0=constellation, 1=horizon tether, 2=orbital strike), y = intensity, z = phase
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec4 vMeta;

  void main() {
    vUv = uv;
    vMeta = aBeamMeta;
    mat4 instMat = mat4(1.0);
    #ifdef USE_INSTANCING
      instMat = instanceMatrix;
    #endif
    vec4 mvPos = modelViewMatrix * instMat * vec4(position, 1.0);
    vNormalView = normalize(normalMatrix * mat3(instMat) * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const BEAM_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uPhase2;
  uniform vec3 uStrikeColor;

  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec4 vMeta;

  void main() {
    float intensity = vMeta.y;
    if (intensity <= 0.005) discard;

    float kind = vMeta.x;
    float ndvBeam = max(abs(dot(normalize(vNormalView), normalize(vViewDir))), 0.0001);
    float edgeSoft = pow(ndvBeam, kind > 1.5 ? 1.4 : 1.1);
    float endFade = smoothstep(0.0, 0.08, vUv.y) * smoothstep(1.0, 0.92, vUv.y);
    float flow = 0.68 + 0.32 * sin(vUv.y * 28.0 - uTime * (kind > 1.5 ? 18.0 : 6.0) + vMeta.z);

    vec3 col;
    if (kind > 1.5) {
      // Converging Orbital Strike Laser (white-hot core -> emerald/custom sheath)
      col = mix(uStrikeColor * 1.4, vec3(1.8, 2.2, 1.9), pow(max(edgeSoft, 0.0001), 2.4));
    } else if (kind > 0.5) {
      // Horizon tether beam
      col = vec3(0.18, 1.35, 0.55);
    } else {
      // Inter-satellite constellation chord
      col = vec3(0.24, 1.45, 0.95);
    }

    float alpha = edgeSoft * endFade * flow * intensity;
    gl_FragColor = vec4(min(col, vec3(2.4)), clamp(alpha, 0.0, 0.95));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function createOrbitalBeams(THREE) {
  // Unit open cylinder along Y from -0.5 to +0.5
  const geo = new THREE.CylinderGeometry(1.0, 1.0, 1.0, 10, 1, true);
  // 6 constellation chords + 6 horizon tethers + 2 main strike beams + 6 converging satellite feeder beams = 20 beams (1 draw call!)
  const count = 20;
  const metaArr = new Float32Array(count * 4);
  const metaAttr = new THREE.InstancedBufferAttribute(metaArr, 4);
  geo.setAttribute('aBeamMeta', metaAttr);

  const uniforms = {
    uTime: { value: 0 },
    uPhase2: { value: 0 },
    uStrikeColor: { value: new THREE.Color(0x4cff1a) },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: BEAM_VERT,
    fragmentShader: BEAM_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: false,
  });

  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.name = 'zone06-orbital-beams';
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.renderOrder = 3;

  const _mid = new THREE.Vector3();
  const _dir = new THREE.Vector3();
  const _quat = new THREE.Quaternion();
  const _scl = new THREE.Vector3();
  const _mat = new THREE.Matrix4();
  const _yAxis = new THREE.Vector3(0, 1, 0);
  const _end = new THREE.Vector3();
  const _start = new THREE.Vector3();
  const _zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < count; i++) {
    mesh.setMatrixAt(i, _zeroMat);
  }
  mesh.instanceMatrix.needsUpdate = true;

  function setBeamInstance(idx, pA, pB, radius, kind, intensity, phase) {
    if (intensity <= 0.005) {
      mesh.setMatrixAt(idx, _zeroMat);
      metaArr[idx * 4 + 1] = 0;
      return;
    }
    _mid.addVectors(pA, pB).multiplyScalar(0.5);
    _dir.subVectors(pB, pA);
    const len = _dir.length();
    if (len < 0.01) {
      mesh.setMatrixAt(idx, _zeroMat);
      metaArr[idx * 4 + 1] = 0;
      return;
    }
    _dir.divideScalar(len);
    _quat.setFromUnitVectors(_yAxis, _dir);
    _scl.set(radius, len, radius);
    _mat.compose(_mid, _quat, _scl);
    mesh.setMatrixAt(idx, _mat);

    const o4 = idx * 4;
    metaArr[o4] = kind;
    metaArr[o4 + 1] = intensity;
    metaArr[o4 + 2] = phase;
  }

  function updateBeams(satPositions, phase2Progress, strikeState) {
    const beamVis = smoothstep(0.28, 0.92, phase2Progress);
    const strikeOn = strikeState.remaining > 0;

    if (beamVis <= 0.005 && !strikeOn) {
      mesh.visible = false;
      return;
    }
    mesh.visible = true;

    // 0..5: Satellite-to-satellite hexagonal orbital constellation chords
    for (let i = 0; i < 6; i++) {
      const a = satPositions[i];
      const b = satPositions[(i + 1) % 6];
      setBeamInstance(i, a, b, 0.38, 0, beamVis * 0.58, i * 1.05);
    }

    // 6..11: Exterior horizon laser tethers anchoring satellites down to outer Prism Campus spires (R = 128m)
    for (let i = 0; i < 6; i++) {
      const a = satPositions[i];
      const az = Math.atan2(a.x, -a.z);
      _end.set(Math.sin(az) * 138.0, -34.0, -Math.cos(az) * 138.0);
      setBeamInstance(6 + i, a, _end, 0.55, 1, beamVis * 0.44, i * 0.8 + 2.0);
    }

    // 12..19: On-demand Converging Orbital Strike Laser + 6 Satellite Feeder Beams!
    if (strikeOn) {
      const prog = 1.0 - strikeState.remaining / Math.max(0.05, strikeState.duration);
      const env = smoothstep(0.0, 0.14, prog) * smoothstep(1.0, 0.72, prog);
      _start.set(strikeState.x * 0.35, 92.0, strikeState.z * 0.35);
      _end.set(strikeState.x, 0.2, strikeState.z);
      setBeamInstance(12, _start, _end, 0.95 * (0.7 + 0.5 * env), 2, env * 0.98, 0.0);
      setBeamInstance(13, _start, _end, 2.85 * (0.7 + 0.5 * env), 2, env * 0.42, 1.5);
      // 6 feeder laser conduits converging from every orbital satellite into the focal nexus!
      for (let i = 0; i < 6; i++) {
        setBeamInstance(14 + i, satPositions[i], _start, 0.42 * (0.65 + 0.45 * env), 2, env * 0.78, i * 0.9);
      }
    } else {
      for (let i = 12; i < 20; i++) {
        setBeamInstance(i, _start, _end, 0, 2, 0, 0);
      }
    }

    mesh.instanceMatrix.needsUpdate = true;
    metaAttr.needsUpdate = true;
  }

  return { mesh, uniforms, geo, mat, updateBeams };
}

// ============================================================================
// 12. SECRET RUN 3+ / COMPLIANCE AUDITOR: SURVEILLANCE HELICOPTERS + SEARCHLIGHTS
// ============================================================================

const HELI_VERT = /* glsl */ `
  attribute vec4 aPartMeta; // x = 0 dark hull, 1 searchlight cone, 2 red/blue strobe
  varying vec2 vUv;
  varying float vKind;
  varying vec3 vNormalView;
  varying vec3 vViewDir;

  void main() {
    vUv = uv;
    vKind = aPartMeta.x;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormalView = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const HELI_FRAG = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  varying float vKind;
  varying vec3 vNormalView;
  varying vec3 vViewDir;

  void main() {
    if (vKind > 1.5) {
      float flash = 0.5 + 0.5 * sin(uTime * 3.0);
      vec3 col = mix(vec3(1.7, 0.15, 0.22), vec3(0.25, 0.75, 1.8), flash);
      gl_FragColor = vec4(col, 0.95);
    } else if (vKind > 0.5) {
      // Sweeping volumetric amber-white compliance searchlight cone
      float edge = pow(max(abs(dot(normalize(vNormalView), normalize(vViewDir))), 0.0001), 1.5);
      float fade = smoothstep(0.0, 0.85, vUv.y);
      gl_FragColor = vec4(vec3(1.15, 0.95, 0.62), edge * fade * 0.24);
    } else {
      gl_FragColor = vec4(vec3(0.05, 0.06, 0.08), 0.98);
    }
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function createAuditorHelicopters(THREE) {
  // Single merged group of 2 helicopters in opposite orbit, animated cleanly via group.rotation.y!
  const parts = [];
  const mat4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3(1, 1, 1);
  const e = new THREE.Euler();

  for (let h = 0; h < 2; h++) {
    const az = h * Math.PI + 0.5;
    const r = h === 0 ? 112 : 128;
    const y = h === 0 ? 22 : 29;
    const hx = Math.sin(az) * r;
    const hz = -Math.cos(az) * r;

    // Fuselage
    e.set(0, -az + Math.PI * 0.5, 0);
    q.setFromEuler(e);
    p.set(hx, y, hz);
    mat4.compose(p, q, s);
    parts.push({ geo: new THREE.BoxGeometry(2.2, 1.8, 5.8), matrix: mat4.clone(), meta: [0, 0, 0, 0] });

    // Tail boom
    const tx = hx + Math.cos(az) * 4.5;
    const tz = hz + Math.sin(az) * 4.5;
    p.set(tx, y + 0.3, tz);
    mat4.compose(p, q, s);
    parts.push({ geo: new THREE.BoxGeometry(0.55, 0.55, 4.8), matrix: mat4.clone(), meta: [0, 0, 0, 0] });

    // Rotor blur disk
    p.set(hx, y + 1.35, hz);
    mat4.compose(p, q, s);
    parts.push({ geo: new THREE.CylinderGeometry(4.4, 4.4, 0.08, 12), matrix: mat4.clone(), meta: [0, 0, 0, 0] });

    // Strobe beacon
    p.set(hx, y - 1.15, hz);
    mat4.compose(p, q, s);
    parts.push({ geo: new THREE.OctahedronGeometry(0.65, 0), matrix: mat4.clone(), meta: [2, 0, 0, 0] });

    // Volumetric searchlight cone aimed inward toward penthouse exterior!
    const coneLen = 78.0;
    const coneGeo = new THREE.ConeGeometry(11.0, coneLen, 12, 1, true);
    // Point cone from helicopter toward penthouse rim
    const dirToArena = new THREE.Vector3(-hx, -y + 6.0, -hz).normalize();
    const midCone = new THREE.Vector3(hx, y - 1.0, hz).addScaledVector(dirToArena, coneLen * 0.5);
    const cq = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dirToArena);
    mat4.compose(midCone, cq, s);
    parts.push({ geo: coneGeo, matrix: mat4.clone(), meta: [1, 0, 0, 0] });
  }

  const geo = mergeSimpleGeometries(THREE, parts);
  const uniforms = { uTime: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: HELI_VERT,
    fragmentShader: HELI_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'zone06-secret-auditor-helis';
  mesh.visible = false;
  return { mesh, uniforms, geo, mat };
}

// ============================================================================
// 13. SECRET RUN 6+ / HANK BUILDING OPS: SWAYING WINDOW-WASHER GONDOLA
// ============================================================================

const GONDOLA_VERT = /* glsl */ `
  attribute vec4 aPartMeta; // x = 0 brushed metal, 1 hazard yellow, 2 amber strobe
  varying float vKind;
  varying vec3 vLocalPos;
  varying vec3 vWorldNorm;

  void main() {
    vKind = aPartMeta.x;
    vLocalPos = position;
    vWorldNorm = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const GONDOLA_FRAG = /* glsl */ `
  uniform float uTime;
  varying float vKind;
  varying vec3 vLocalPos;
  varying vec3 vWorldNorm;

  void main() {
    vec3 N = normalize(vWorldNorm);
    float light = 0.45 + 0.55 * max(dot(N, normalize(vec3(0.3, 0.8, 0.4))), 0.0);

    if (vKind > 1.5) {
      float strobe = 0.75 + 0.45 * sin(uTime * 3.0);
      gl_FragColor = vec4(vec3(1.6, 0.92, 0.14) * strobe, 1.0);
    } else if (vKind > 0.5) {
      // Diagonal black-and-yellow OSHA hazard stripe bumper
      float stripe = step(0.5, fract((vLocalPos.x + vLocalPos.y) * 2.4));
      vec3 col = mix(vec3(0.05, 0.05, 0.06), vec3(0.95, 0.72, 0.08), stripe);
      gl_FragColor = vec4(col * light, 1.0);
    } else {
      gl_FragColor = vec4(vec3(0.18, 0.21, 0.25) * light, 1.0);
    }
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function createHankGondola(THREE) {
  const parts = [];
  const m = new THREE.Matrix4();

  // Platform deck (4.8m wide x 1.3m deep)
  parts.push({ geo: new THREE.BoxGeometry(4.8, 0.22, 1.35), matrix: m.clone(), meta: [0, 0, 0, 0] });
  // Hazard-striped safety bumper skirt
  m.makeTranslation(0, 0.36, 0);
  parts.push({ geo: new THREE.BoxGeometry(4.92, 0.38, 1.44), matrix: m.clone(), meta: [1, 0, 0, 0] });
  // Guardrail posts & top rail
  for (const sx of [-2.3, 0, 2.3]) {
    for (const sz of [-0.62, 0.62]) {
      m.makeTranslation(sx, 0.72, sz);
      parts.push({ geo: new THREE.BoxGeometry(0.09, 1.25, 0.09), matrix: m.clone(), meta: [0, 0, 0, 0] });
    }
  }
  m.makeTranslation(0, 1.32, -0.62);
  parts.push({ geo: new THREE.BoxGeometry(4.75, 0.08, 0.08), matrix: m.clone(), meta: [0, 0, 0, 0] });
  m.makeTranslation(0, 1.32, 0.62);
  parts.push({ geo: new THREE.BoxGeometry(4.75, 0.08, 0.08), matrix: m.clone(), meta: [0, 0, 0, 0] });

  // Twin steel suspension cables rising up above roof (18m tall)
  m.makeTranslation(-2.15, 9.6, 0);
  parts.push({ geo: new THREE.CylinderGeometry(0.035, 0.035, 19.0, 6), matrix: m.clone(), meta: [0, 0, 0, 0] });
  m.makeTranslation(2.15, 9.6, 0);
  parts.push({ geo: new THREE.CylinderGeometry(0.035, 0.035, 19.0, 6), matrix: m.clone(), meta: [0, 0, 0, 0] });

  // Yellow mop/squeegee bucket + blinking amber beacons on corners
  m.makeTranslation(-1.1, 0.42, 0.1);
  parts.push({ geo: new THREE.CylinderGeometry(0.28, 0.22, 0.55, 8), matrix: m.clone(), meta: [1, 0, 0, 0] });
  m.makeTranslation(-2.3, 1.48, -0.62);
  parts.push({ geo: new THREE.OctahedronGeometry(0.18, 0), matrix: m.clone(), meta: [2, 0, 0, 0] });
  m.makeTranslation(2.3, 1.48, -0.62);
  parts.push({ geo: new THREE.OctahedronGeometry(0.18, 0), matrix: m.clone(), meta: [2, 0, 0, 0] });

  const geo = mergeSimpleGeometries(THREE, parts);
  const uniforms = { uTime: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: GONDOLA_VERT,
    fragmentShader: GONDOLA_FRAG,
    fog: false,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'zone06-secret-hank-gondola';
  // Positioned cleanly outside East-Northeast glass curtain wall (R = 28.1m > 27.0m!)
  const az = 1.02;
  mesh.position.set(Math.sin(az) * 28.1, 4.6, -Math.cos(az) * 28.1);
  mesh.rotation.y = -az;
  mesh.visible = false;
  return { mesh, uniforms, geo, mat };
}

// ============================================================================
// MAIN ZONE PLUGIN FACTORY
// ============================================================================

export function createZone(ctx = {}) {
  const THREE = ctx.THREE || ThreeFallback;
  const group = new THREE.Group();
  group.name = ZONE_ID;

  // Build all visual layers
  const sky = createSkyDome(THREE);
  const valley = createValleyTerrain(THREE);
  const skyline = createCampusAndSkyline(THREE);
  const beacons = createBeacons(THREE, skyline.beacons);
  const ledge = createExteriorLedge(THREE);
  const clouds = createCloudDeck(THREE);
  const traffic = createHighwayTraffic(THREE);
  const holo = createStockSkyHolograms(THREE);
  const weather = createWeatherParticles(THREE);
  const satellites = createOrbitalSatellites(THREE);
  const beams = createOrbitalBeams(THREE);
  const auditorHelis = createAuditorHelicopters(THREE);
  const hankGondola = createHankGondola(THREE);

  group.add(
    sky.mesh,
    valley.mesh,
    skyline.mesh,
    beacons.mesh,
    ledge.mesh,
    clouds.mesh,
    traffic.mesh,
    holo.mesh,
    weather.mesh,
    satellites.mesh,
    beams.mesh,
    auditorHelis.mesh,
    hankGondola.mesh,
  );

  // Internal state (zero per-frame allocations)
  let elapsed = 0;
  let phase = 1;
  let phase2Progress = 0;
  let targetPhase2 = 0;
  let manualPhase2Override = false;

  let victoryMode = 0;
  let targetVictory = 0;
  let manualVictoryOverride = false;
  let defeatMode = 0;
  let targetDefeat = 0;
  let manualDefeatOverride = false;

  let defeatedCount = 0;
  let totalEmployees = 10;
  let runNumber = 1;
  let currentEmpId = '';

  let stockValuationT = 4.2;
  let stockSurge = 0;
  let stockGlitch = 0;
  const marketMeta = {
    ratingLabel: '',
    headline: '',
    tradingHalted: false,
    deltaPct: null,
  };
  let lastMarketRedraw = -10;
  let celebratedTenT = false;
  const busUnsubs = [];

  // Storm lightning system (automatic distant rolls + cinematic triggers)
  let lightningIntensity = 0;
  let lightningWant = 0; // where it's swelling to: a bolt lights up over five or six pictures and fades over forty
  let nextAutoLightning = 5.5;
  const rng = makeRng(202672);

  // Orbital strike beam state (for @84 cinematic, @49 Sky-Beam, @50 Supernova)
  const strikeState = {
    x: 0,
    z: 0,
    duration: 2.0,
    remaining: 0,
  };

  // Run 3/6/10 secret exterior overrides
  let forcedSecret = null; // null | 'none' | 'auditor' | 'hank' | 'kyle'
  let debugSkyTarget = 0;
  let debugSkyVal = 0;
  let lastDepartedCount = 0;
  let gondolaShock = 0;
  let gondolaSwing = 0;

  function computeActiveSecrets() {
    const idLower = String(currentEmpId || '').toLowerCase().replace(/-/g, '_');
    const auditorOn = forcedSecret === 'auditor' || (forcedSecret !== 'none' && (runNumber >= 3 || idLower.includes('quinn') || idLower.includes('auditor') || idLower.includes('compliance') || idLower.includes('emp_11')));
    const hankOn = forcedSecret === 'hank' || (forcedSecret !== 'none' && (runNumber >= 6 || idLower.includes('hank') || idLower.includes('ops') || idLower.includes('emp_12')));
    const kyleOn = forcedSecret === 'kyle' || (forcedSecret !== 'none' && (runNumber >= 10 || idLower.includes('kyle') || idLower.includes('qa') || idLower.includes('emp_13')));
    return { auditorOn, hankOn, kyleOn };
  }

  function syncSecretsVisibility() {
    const { auditorOn, hankOn, kyleOn } = computeActiveSecrets();
    auditorHelis.mesh.visible = auditorOn && victoryMode < 0.85;
    hankGondola.mesh.visible = hankOn;
    debugSkyTarget = kyleOn ? 1.0 : 0.0;
  }

  function refreshStockHologram() {
    const { kyleOn } = computeActiveSecrets();
    holo.redrawCanvas(
      stockValuationT,
      defeatedCount,
      totalEmployees,
      phase2Progress > 0.5 ? 2 : phase,
      stockGlitch > 0.15,
      victoryMode > 0.5,
      kyleOn,
      marketMeta,
    );
  }

  // ---- Exposed Cinematic & Combat Hooks ----
  const hooks = {
    /** Continuous 0..1 Phase 2 sky/constellation/satellite/rain-inversion driver (used by @84) */
    setPhase2Progress(t) {
      const clamped = clamp01(Number(t) || 0);
      manualPhase2Override = clamped > 0.001 && clamped < 0.999;
      phase2Progress = clamped;
      targetPhase2 = clamped;
      phase = clamped >= 0.5 ? 2 : 1;
      if (clamped > 0.85 && stockValuationT < 9.95) {
        stockValuationT = 10.0;
        stockSurge = Math.max(stockSurge, 1.0);
      }
      refreshStockHologram();
    },

    /** Direct sync for progressive campus dimming & departing cars (called by arena-manager) */
    setDefeatedCount(count, total = 10) {
      const prev = defeatedCount;
      defeatedCount = Math.max(0, Number(count) || 0);
      if (typeof total === 'number' && total > 0) totalEmployees = total;
      if (defeatedCount > prev) {
        for (let k = prev; k < defeatedCount; k++) {
          traffic.launchCar(k);
        }
        lastDepartedCount = defeatedCount;
        stockValuationT = Math.min(10.0, 4.2 * Math.pow(1.042, defeatedCount));
        stockSurge = 1.0;
      } else if (defeatedCount === 0) {
        lastDepartedCount = 0;
        stockValuationT = 4.2;
        traffic.resetCars();
      }
      refreshStockHologram();
    },

    /** Releases manual Phase 2 cinematic override back to gameplay state tracking */
    releasePhase2Override() {
      manualPhase2Override = false;
    },

    /** Triggers an immediate dramatic storm lightning crack across clouds & skyline */
    triggerLightningFlash(intensity = 1.0, azimuthRad = null) {
      lightningWant = Math.max(lightningWant, lightningIntensity, clamp01(intensity) * 1.15);
      if (lightningIntensity > 0.12) return; // one is still fading: it glows on where it is, it doesn't jump across the sky
      const az = azimuthRad !== null && azimuthRad !== undefined ? azimuthRad : (rng() - 0.5) * TAU;
      const elev = 0.28 + rng() * 0.32;
      const horiz = Math.cos(elev);
      sky.uniforms.uLightningDir.value.set(Math.sin(az) * horiz, Math.sin(elev), -Math.cos(az) * horiz).normalize();
      skyline.uniforms.uLightningDir.value.copy(sky.uniforms.uLightningDir.value);
    },

    /** Fires a converging orbital satellite laser beam onto (targetX, targetZ) */
    triggerOrbitalStrike(targetX = 0, targetZ = 0, duration = 2.2, colorHex = 0x4cff1a) {
      strikeState.x = Number(targetX) || 0;
      strikeState.z = Number(targetZ) || 0;
      strikeState.duration = Math.max(0.2, Number(duration) || 2.2);
      strikeState.remaining = strikeState.duration;
      beams.uniforms.uStrikeColor.value.setHex(colorHex);
      satellites.uniforms.uStrikePulse.value = 1.0;
    },

    /** Updates exterior $VRDT sky-hologram valuation & fires an emerald surge pulse */
    setStockValuation(trillions, surgePulse = 0.85) {
      stockValuationT = Math.max(0.1, Number(trillions) || 4.2);
      stockSurge = Math.max(stockSurge, clamp01(surgePulse));
      refreshStockHologram();
    },

    /** Triggers "KEY-MAN RISK!" crimson glitch flash on the exterior sky-holograms */
    triggerStockDip(intensity = 1.0) {
      stockGlitch = Math.max(stockGlitch, clamp01(intensity));
      refreshStockHologram();
    },

    /** Launches a departing employee headlight convoy out of the Prism Campus garage */
    launchDepartingCar(index = -1) {
      traffic.launchCar(index);
    },

    /** Smoothly shifts sky & campus to haunted lonely pre-dawn Victory mood ("You're the only one here.") */
    setVictoryMode(t) {
      const clamped = clamp01(Number(t) || 0);
      manualVictoryOverride = clamped > 0.001;
      targetVictory = clamped;
      victoryMode = clamped;
      if (victoryMode > 0.5) {
        stockValuationT = Math.max(stockValuationT, 10.0);
      }
      syncSecretsVisibility();
      refreshStockHologram();
    },

    /** Smoothly shifts horizon haze to executive takeover Defeat mood */
    setDefeatMode(t) {
      const clamped = clamp01(Number(t) || 0);
      manualDefeatOverride = clamped > 0.001;
      targetDefeat = clamped;
      defeatMode = clamped;
    },

    /** Forces a Run 3/6/10 secret exterior state ('none' | 'auditor' | 'hank' | 'kyle' | null) */
    setSecretExterior(mode) {
      forcedSecret = mode || null;
      syncSecretsVisibility();
      refreshStockHologram();
    },

    /** Live diagnostic summary for QA / balance / integration checks */
    getTelemetry() {
      const secrets = computeActiveSecrets();
      let activeDraws = 9;
      if (satellites.mesh.visible) activeDraws++;
      if (beams.mesh.visible) activeDraws++;
      if (auditorHelis.mesh.visible) activeDraws++;
      if (hankGondola.mesh.visible) activeDraws++;
      return {
        zoneId: ZONE_ID,
        drawCallsEstimate: activeDraws,
        phase,
        phase2Progress,
        victoryMode,
        defeatMode,
        defeatedCount,
        stockValuationT,
        runNumber,
        activeSecrets: secrets,
      };
    },
  };

  // ---- Standard ArenaZone Lifecycle ----
  function update(dt, state = {}) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
    elapsed += safeDt;

    // Sync state from arena-manager
    if (typeof state.totalEmployees === 'number' && state.totalEmployees > 0) {
      totalEmployees = state.totalEmployees;
    }
    if (typeof state.runNumber === 'number' && state.runNumber !== runNumber) {
      runNumber = state.runNumber;
      syncSecretsVisibility();
      refreshStockHologram();
    }
    if (state.empId && state.empId !== currentEmpId) {
      currentEmpId = state.empId;
      syncSecretsVisibility();
      refreshStockHologram();
    }
    if (typeof state.defeatedCount === 'number' && state.defeatedCount !== defeatedCount) {
      const prev = defeatedCount;
      defeatedCount = state.defeatedCount;
      if (defeatedCount > prev) {
        for (let k = prev; k < defeatedCount; k++) {
          traffic.launchCar(k);
        }
        lastDepartedCount = defeatedCount;
        stockValuationT = Math.min(10.0, 4.2 * Math.pow(1.042, defeatedCount));
        stockSurge = 1.0;
        refreshStockHologram();
      }
    }

    // Mode tracking (victory / defeat / phase2) — respects explicit cinematic overrides from @86/@87!
    if (!manualVictoryOverride && !manualDefeatOverride) {
      if (state.mode === 'victory') {
        targetVictory = 1.0;
        targetDefeat = 0.0;
      } else if (state.mode === 'defeat') {
        targetDefeat = 1.0;
        targetVictory = 0.0;
      } else {
        targetVictory = 0.0;
        targetDefeat = 0.0;
      }
    }

    if (!manualPhase2Override) {
      if (typeof state.phaseProgress === 'number') {
        targetPhase2 = clamp01(state.phaseProgress);
      } else if (state.phase === 2) {
        targetPhase2 = 1.0;
      } else if (state.phase === 1) {
        targetPhase2 = 0.0;
      }
      phase2Progress = lerp(phase2Progress, targetPhase2, 1.0 - Math.exp(-safeDt * 3.5));
      phase = phase2Progress > 0.5 ? 2 : 1;
    }

    victoryMode = lerp(victoryMode, targetVictory, 1.0 - Math.exp(-safeDt * 2.0));
    defeatMode = lerp(defeatMode, targetDefeat, 1.0 - Math.exp(-safeDt * 3.0));
    debugSkyVal = lerp(debugSkyVal, debugSkyTarget, 1.0 - Math.exp(-safeDt * 2.5));

    // Decay transient pulses
    if (stockSurge > 0) stockSurge = Math.max(0, stockSurge - safeDt * 0.9);
    if (stockGlitch > 0) {
      const wasGlitching = stockGlitch > 0.15;
      stockGlitch = Math.max(0, stockGlitch - safeDt * 0.85);
      if (wasGlitching && stockGlitch <= 0.15) {
        refreshStockHologram();
      }
    }

    // Automatic ambient storm lightning (quieter in Victory, more frequent in Phase 2)
    nextAutoLightning -= safeDt;
    if (nextAutoLightning <= 0 && victoryMode < 0.4) {
      hooks.triggerLightningFlash(0.55 + rng() * 0.45 + phase2Progress * 0.35);
      nextAutoLightning = lerp(6.5, 3.2, phase2Progress) + rng() * 5.0;
    }
    if (lightningWant > lightningIntensity) {
      lightningIntensity = Math.min(lightningWant, lightningIntensity + safeDt * 9);
      if (lightningIntensity >= lightningWant) lightningWant = 0;
    } else if (lightningIntensity > 0) {
      lightningWant = 0;
      lightningIntensity = Math.max(0, lightningIntensity * Math.exp(-safeDt * 3.2) - safeDt * 0.12);
    }

    // Orbital strike timer
    if (strikeState.remaining > 0) {
      strikeState.remaining = Math.max(0, strikeState.remaining - safeDt);
      satellites.uniforms.uStrikePulse.value = clamp01(strikeState.remaining / Math.max(0.1, strikeState.duration));
    } else {
      satellites.uniforms.uStrikePulse.value = 0;
    }

    const defeatedRatio = clamp01(defeatedCount / Math.max(1, totalEmployees));
    const pulse = 0.5 + 0.5 * Math.sin(elapsed * 2.4);

    // Update all uniforms (zero allocations)
    sky.uniforms.uTime.value = elapsed;
    sky.uniforms.uPhase2.value = phase2Progress;
    sky.uniforms.uVictory.value = victoryMode;
    sky.uniforms.uDefeat.value = defeatMode;
    sky.uniforms.uDefeatedRatio.value = defeatedRatio;
    sky.uniforms.uLightning.value = lightningIntensity;
    sky.uniforms.uDebugSky.value = debugSkyVal;
    sky.uniforms.uPulse.value = pulse;

    valley.uniforms.uTime.value = elapsed;
    valley.uniforms.uPhase2.value = phase2Progress;
    valley.uniforms.uVictory.value = victoryMode;
    valley.uniforms.uDefeatedRatio.value = defeatedRatio;
    valley.uniforms.uLightning.value = lightningIntensity;

    skyline.uniforms.uTime.value = elapsed;
    skyline.uniforms.uPhase2.value = phase2Progress;
    skyline.uniforms.uVictory.value = victoryMode;
    skyline.uniforms.uDefeatedCount.value = defeatedCount;
    skyline.uniforms.uLightning.value = lightningIntensity;

    beacons.uniforms.uTime.value = elapsed;
    beacons.uniforms.uPhase2.value = phase2Progress;
    beacons.uniforms.uVictory.value = victoryMode;

    ledge.uniforms.uTime.value = elapsed;
    ledge.uniforms.uPhase2.value = phase2Progress;
    ledge.uniforms.uVictory.value = victoryMode;
    ledge.uniforms.uLightning.value = lightningIntensity;

    clouds.uniforms.uTime.value = elapsed;
    clouds.uniforms.uPhase2.value = phase2Progress;
    clouds.uniforms.uVictory.value = victoryMode;
    clouds.uniforms.uLightning.value = lightningIntensity;

    traffic.uniforms.uTime.value = elapsed;
    traffic.uniforms.uVictory.value = victoryMode;
    traffic.updateDepartingCars(safeDt);

    holo.uniforms.uTime.value = elapsed;
    holo.uniforms.uPhase2.value = phase2Progress;
    // The screens swell into green or red over a few pictures instead of switching
    const holoSwell = 1 - Math.exp(-safeDt * 9);
    holo.uniforms.uSurge.value += (stockSurge - holo.uniforms.uSurge.value) * holoSwell;
    holo.uniforms.uGlitch.value += (stockGlitch - holo.uniforms.uGlitch.value) * holoSwell;
    holo.uniforms.uVictory.value = victoryMode;

    weather.uniforms.uTime.value = elapsed;
    weather.uniforms.uPhase2.value = phase2Progress;
    weather.uniforms.uVictory.value = victoryMode;
    weather.uniforms.uLightning.value = lightningIntensity;

    // Phase 2 Orbital Compute Satellites & Beams (ensure satellites stay crisp during mid-transform @84 strike!)
    satellites.uniforms.uTime.value = elapsed;
    satellites.uniforms.uPhase2.value = Math.max(phase2Progress, strikeState.remaining > 0 ? 0.92 : 0);
    satellites.updateSatellites(elapsed, phase2Progress, strikeState.remaining > 0, strikeState);

    beams.uniforms.uTime.value = elapsed;
    beams.uniforms.uPhase2.value = phase2Progress;
    beams.updateBeams(satellites.satPositions, phase2Progress, strikeState);

    // Run 3+ Surveillance Helicopters circling smoothly with subtle hover bob
    if (auditorHelis.mesh.visible) {
      auditorHelis.uniforms.uTime.value = elapsed;
      auditorHelis.mesh.rotation.y = elapsed * 0.14;
      auditorHelis.mesh.position.y = Math.sin(elapsed * 0.8) * 1.1;
    }

    // Run 6+ Hank's Exterior Window-Washer Gondola swaying in storm wind & reacting to arena shockwaves!
    if (gondolaShock > 0) gondolaShock = Math.max(0, gondolaShock - safeDt * 1.6);
    if (hankGondola.mesh.visible) {
      hankGondola.uniforms.uTime.value = elapsed;
      const gust = 1.0 + phase2Progress * 0.85 + gondolaShock * 3.2;
      gondolaSwing += safeDt * (1.35 + gondolaShock * 2.5); // added up, so a shock swings it faster without making it jump
      hankGondola.mesh.rotation.z = Math.sin(gondolaSwing) * 0.048 * gust;
      hankGondola.mesh.rotation.x = Math.cos(elapsed * 0.95) * 0.028 * gust;
      hankGondola.mesh.position.y = 4.6 + Math.sin(elapsed * 0.65) * 0.35 + Math.sin(elapsed * 6.5) * gondolaShock * 0.25;
    }
  }

  function onPhaseChange(nextPhase, progress) {
    phase = nextPhase === 2 ? 2 : 1;
    if (typeof progress === 'number') {
      manualPhase2Override = false;
      targetPhase2 = clamp01(progress);
      phase2Progress = targetPhase2;
    } else {
      manualPhase2Override = false;
      targetPhase2 = phase === 2 ? 1.0 : 0.0;
    }
    if (phase === 2) {
      stockValuationT = 10.0;
      stockSurge = 1.0;
      hooks.triggerLightningFlash(1.35);
    }
    refreshStockHologram();
  }

  function onEmployeeArrive(empInfo) {
    currentEmpId = empInfo?.id || empInfo?.name || '';
    // Back to Phase 1 fresh storm for each new challenger!
    manualPhase2Override = false;
    phase = 1;
    targetPhase2 = 0;
    syncSecretsVisibility();
    refreshStockHologram();
  }

  function onEmployeeDefeated(empInfo, nextDefeatedCount) {
    const count = typeof nextDefeatedCount === 'number' ? nextDefeatedCount : defeatedCount + 1;
    defeatedCount = count;
    if (count > lastDepartedCount) {
      traffic.launchCar(count - 1);
      lastDepartedCount = count;
    }
    // $VRDT jumps +4.2% every time you fire someone!
    stockValuationT = Math.min(10.0, 4.2 * Math.pow(1.042, defeatedCount));
    stockSurge = 1.0;
    hooks.triggerLightningFlash(0.85);
    refreshStockHologram();
  }

  function onImpact(evt) {
    if (!evt) return;
    const power = Number(evt.power) || 0;
    gondolaShock = Math.min(1.2, gondolaShock + Math.min(0.9, power * 0.35));
    // Massive Phase 2 attacks & skybeams trigger synchronized exterior orbital/lightning reactions!
    if (evt.kind === 'orbital' || evt.kind === 'skybeam' || evt.kind === 'supernova') {
      hooks.triggerOrbitalStrike(evt.x || 0, evt.z || 0, evt.kind === 'supernova' ? 3.2 : 1.8);
      hooks.triggerLightningFlash(1.2);
    } else if (power >= 1.4) {
      hooks.triggerLightningFlash(Math.min(1.0, power * 0.45));
      stockSurge = Math.max(stockSurge, 0.45);
    }
  }

  function onBossHit(dmg) {
    if ((Number(dmg) || 0) >= 8) {
      hooks.triggerStockDip(Math.min(1.0, (Number(dmg) || 10) / 30));
    }
  }

  function onRunChange(nextRun) {
    runNumber = Math.max(1, Number(nextRun) || 1);
    syncSecretsVisibility();
    refreshStockHologram();
  }

  function reset(opts = {}) {
    manualPhase2Override = false;
    manualVictoryOverride = false;
    manualDefeatOverride = false;
    phase = 1;
    phase2Progress = 0;
    targetPhase2 = 0;
    victoryMode = 0;
    targetVictory = 0;
    defeatMode = 0;
    targetDefeat = 0;
    strikeState.remaining = 0;
    stockGlitch = 0;
    stockSurge = 0;
    marketMeta.tradingHalted = false;

    if (typeof opts.runNumber === 'number') {
      runNumber = Math.max(1, opts.runNumber);
    }
    if (!opts.keepScars) {
      defeatedCount = 0;
      lastDepartedCount = 0;
      stockValuationT = 4.2;
      marketMeta.ratingLabel = '';
      marketMeta.headline = '';
      marketMeta.deltaPct = null;
      celebratedTenT = false;
      traffic.resetCars();
    }
    syncSecretsVisibility();
    refreshStockHologram();
  }

  // ---- Optional EventBus Studio Synergies (Market Engine + P2 Attacks + Secrets) ----
  const bus = ctx.bus;
  if (bus && typeof bus.on === 'function') {
    const sub = (ev, fn) => {
      const off = bus.on(ev, fn);
      if (typeof off === 'function') busUnsubs.push(off);
    };

    sub('market:update', (snap) => {
      if (!snap) return;
      if (typeof snap.marketCapT === 'number') stockValuationT = snap.marketCapT;
      if (typeof snap.deltaPct === 'number') marketMeta.deltaPct = snap.deltaPct;
      if (snap.rating?.label) marketMeta.ratingLabel = String(snap.rating.label);
      if (snap.headline) marketMeta.headline = String(snap.headline);
      const prevHalted = marketMeta.tradingHalted;
      marketMeta.tradingHalted = Boolean(snap.tradingHalted);
      if (marketMeta.tradingHalted && !prevHalted) {
        stockGlitch = 1.0;
      }
      if (snap.crossedTenTrillion && !celebratedTenT) {
        celebratedTenT = true;
        stockSurge = 1.0;
        hooks.triggerLightningFlash(1.45);
      }
      if (elapsed - lastMarketRedraw >= 0.35 || marketMeta.tradingHalted !== prevHalted) {
        lastMarketRedraw = elapsed;
        refreshStockHologram();
      }
    });

    sub('market:headline', (ev) => {
      if (!ev) return;
      if (ev.text) marketMeta.headline = String(ev.text);
      if (ev.sentiment === 'negative' || ev.sentiment === 'crash') {
        stockGlitch = Math.max(stockGlitch, 0.85);
      } else {
        stockSurge = Math.max(stockSurge, 0.9);
      }
      refreshStockHologram();
    });

    sub('market:rating_up', (ev) => {
      if (!ev) return;
      if (ev.label) marketMeta.ratingLabel = String(ev.label);
      stockSurge = 1.0;
      if ((ev.tierIndex || 0) >= 3) {
        hooks.triggerLightningFlash(1.1);
      }
      refreshStockHologram();
    });

    sub('boss:attack:active', (ev) => {
      const id = String(ev?.attackId || '').toLowerCase();
      if (id.includes('skybeam') || id.includes('stock_skybeam')) {
        const tx = ev?.targetPos?.x ?? ev?.boss?.x ?? 0;
        const tz = ev?.targetPos?.z ?? ev?.boss?.z ?? 0;
        hooks.triggerOrbitalStrike(tx, tz, 2.4, 0x4cff1a);
        stockSurge = 1.0;
      } else if (id.includes('supernova')) {
        hooks.triggerOrbitalStrike(ev?.boss?.x ?? 0, ev?.boss?.z ?? 0, 3.2, 0x00ffa8);
        hooks.triggerLightningFlash(1.45);
      } else if (id.includes('meteor')) {
        hooks.triggerLightningFlash(1.15);
      }
    });

    sub('boss:staggered', () => {
      marketMeta.tradingHalted = true;
      hooks.triggerStockDip(1.0);
    });

    sub('emp:hit', (ev) => {
      if (ev?.isRollCatch || ev?.isCounter) {
        stockSurge = Math.max(stockSurge, 0.95);
        hooks.triggerLightningFlash(0.65);
      }
    });

    sub('arena:interactive', (ev) => {
      const k = String(ev?.kind || '').toLowerCase();
      if (k.includes('qa_devkit')) {
        hooks.setSecretExterior('kyle');
        hooks.triggerLightningFlash(1.1);
      } else if (k.includes('oven') || k.includes('thermal_burst')) {
        gondolaShock = Math.min(1.2, gondolaShock + 0.9);
        hooks.triggerLightningFlash(1.0);
      }
    });

    sub('meta:secret', (ev) => {
      const sid = String(ev?.secretId || ev?.employeeId || '').toLowerCase();
      if (sid.includes('auditor') || sid.includes('quinn')) hooks.setSecretExterior('auditor');
      else if (sid.includes('hank')) hooks.setSecretExterior('hank');
      else if (sid.includes('kyle')) hooks.setSecretExterior('kyle');
    });
  }

  function dispose() {
    for (let i = 0; i < busUnsubs.length; i++) {
      try { busUnsubs[i](); } catch (_) {}
    }
    busUnsubs.length = 0;
    const items = [
      sky, valley, skyline, beacons, ledge, clouds,
      traffic, holo, weather, satellites, beams, auditorHelis, hankGondola,
    ];
    for (let i = 0; i < items.length; i++) {
      if (items[i].geo) items[i].geo.dispose();
      if (items[i].mat) items[i].mat.dispose();
    }
    if (holo.texture) holo.texture.dispose();
  }

  const zone = {
    id: ZONE_ID,
    group,
    destructibles: [],
    anchors: {
      skylineHeroNE: { pos: [56, 14, -68], lookAt: [0, 6, 0] },
      skylineHeroNW: { pos: [-60, 14, -66], lookAt: [0, 6, 0] },
      skylightZenith: { pos: [0, 96, 0], lookAt: [0, 0, 0] },
      orbitalRingFocal: { pos: [0, 62, -62], lookAt: [0, 4, 0] },
    },
    hooks,
    // Convenience direct aliases for cinematics (@84, @86, @87) & attacks (@49, @50)
    ...hooks,
    update,
    onPhaseChange,
    onEmployeeArrive,
    onEmployeeDefeated,
    onImpact,
    onBossHit,
    onRunChange,
    reset,
    dispose,
  };

  return zone;
}

export const createZone06SkylineVista = createZone;
export default createZone;
