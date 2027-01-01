import * as THREE from 'three';

/**
 * Verdant Silicon canonical HDR-friendly VFX color palette.
 * Shared across telegraphs, particles, beams, trails, decals, and Phase 1 / Phase 2 effects.
 */
export const VFX_PALETTE = Object.freeze({
  EMERALD: 0x1aff7a,
  EMERALD_DEEP: 0x067a3e,
  EMERALD_HOT: 0xb8ffd8,
  GOLD: 0xffc845,
  AMBER: 0xff5a08,
  CRIMSON: 0xff081e,
  CRIMSON_HOT: 0xff6b7a,
  CYAN: 0x14e8ff,
  CYAN_DEEP: 0x006f99,
  WHITE_GOLD: 0xfff3c4,
  OBSIDIAN: 0x0c1114,
  VIOLET_EMP: 0x9b5cff,
  ESPRESSO: 0xe69b3a,
});

export const TELEGRAPH_SHAPES = Object.freeze({
  circle: 0,
  ring: 1,
  cone: 2,
  arc: 2,
  rect: 3,
  line: 3,
  triangle: 4,
  prism: 4,
});

export const TELEGRAPH_STYLES = Object.freeze({
  emerald: 0,
  standard: 0,
  crimson: 1,
  grab: 1,
  unblockable: 1,
  amber: 2,
  thermal: 2,
  oven: 2,
  cyan: 3,
  coolant: 3,
  gold: 4,
  singularity: 4,
  ultimate: 4,
});

export const DECAL_TYPES = Object.freeze({
  scorch: 0,
  crater: 0,
  coolant: 1,
  puddle: 1,
  skid: 2,
  terminated: 3,
  glass: 4,
  shatter: 4,
});

const GLSL_NOISE = /* glsl */ `
float vfxHash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float vfxNoise2D(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = vfxHash21(i);
  float b = vfxHash21(i + vec2(1.0, 0.0));
  float c = vfxHash21(i + vec2(0.0, 1.0));
  float d = vfxHash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float vfxFbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    v += a * vfxNoise2D(p);
    p = rot * p * 2.03 + vec2(17.1, 31.7);
    a *= 0.5;
  }
  return v;
}

// Fast equilateral triangular / silicon hex lattice edge factor (0 = interior, 1 = edge)
float vfxHexEdge(vec2 p) {
  vec2 r = vec2(1.0, 1.7320508);
  vec2 h = r * 0.5;
  vec2 a = mod(p, r) - h;
  vec2 b = mod(p - h, r) - h;
  vec2 gv = dot(a, a) < dot(b, b) ? a : b;
  float d = max(abs(gv.x), dot(abs(gv), normalize(r)));
  return smoothstep(0.42, 0.495, d);
}

// Diegetic Verdant Silicon circuit-trace overlay
float vfxCircuitGrid(vec2 p, float t) {
  vec2 cell = floor(p);
  vec2 f = fract(p);
  float h = vfxHash21(cell);
  float lineX = smoothstep(0.055, 0.0, abs(f.x - 0.5));
  float lineY = smoothstep(0.055, 0.0, abs(f.y - 0.5));
  float diag = smoothstep(0.06, 0.0, abs((f.x - f.y) * 0.707));
  float trace = (h < 0.35) ? max(lineX, lineY) : (h < 0.7 ? diag : lineX);
  float pulse = 0.55 + 0.45 * sin(t * 5.0 + h * 18.0 + dot(cell, vec2(0.7, 1.1)));
  float node = smoothstep(0.14, 0.06, length(f - 0.5)) * step(0.62, h);
  return (trace * 0.45 + node * 0.9) * pulse;
}

// Signed distance to equilateral triangle centered at origin (radius ~ 0.85)
float vfxSdEquilateralTriangle(vec2 p, float r) {
  const float k = 1.7320508;
  p.x = abs(p.x) - r;
  p.y = p.y + r / k;
  if (p.x + k * p.y > 0.0) p = vec2(p.x - k * p.y, -k * p.x - p.y) * 0.5;
  p.x -= clamp(p.x, -2.0 * r, 0.0);
  return -length(p) * sign(p.y);
}
`;

function styleColors(styleIndex, primaryOverride, secondaryOverride) {
  let primary = VFX_PALETTE.EMERALD;
  let secondary = VFX_PALETTE.EMERALD_HOT;
  if (styleIndex === 1) {
    primary = VFX_PALETTE.CRIMSON;
    secondary = VFX_PALETTE.GOLD;
  } else if (styleIndex === 2) {
    primary = VFX_PALETTE.AMBER;
    secondary = VFX_PALETTE.GOLD;
  } else if (styleIndex === 3) {
    primary = VFX_PALETTE.CYAN;
    secondary = VFX_PALETTE.EMERALD_HOT;
  } else if (styleIndex === 4) {
    primary = VFX_PALETTE.GOLD;
    secondary = VFX_PALETTE.EMERALD;
  }
  return {
    primary: new THREE.Color(primaryOverride ?? primary),
    secondary: new THREE.Color(secondaryOverride ?? secondary),
  };
}

/**
 * Diegetic Ground Telegraph ShaderMaterial.
 * Renders crisp, unmistakable soulslike boss attack warnings on the Prism Penthouse floor.
 * Supports circle, ring, cone/arc, rect/line, and prism triangle with progress fill + snap flash.
 */
export function createTelegraphMaterial(options = {}) {
  const shape = typeof options.shape === 'number'
    ? options.shape
    : (TELEGRAPH_SHAPES[options.shape] ?? 0);
  const style = typeof options.style === 'number'
    ? options.style
    : (TELEGRAPH_STYLES[options.style] ?? 0);
  const { primary, secondary } = styleColors(style, options.color, options.secondaryColor);

  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    uniforms: {
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uSnap: { value: 0 },
      uOpacity: { value: options.opacity ?? 1.0 },
      uShape: { value: shape },
      uStyle: { value: style },
      uInnerRatio: { value: options.innerRatio ?? 0.55 },
      uHalfAngle: { value: options.halfAngle ?? (Math.PI / 4) },
      uAspect: { value: options.aspect ?? 1.0 },
      uColor: { value: primary },
      uSecondaryColor: { value: secondary },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uProgress;
      uniform float uSnap;
      uniform float uOpacity;
      uniform float uShape;
      uniform float uStyle;
      uniform float uInnerRatio;
      uniform float uHalfAngle;
      uniform float uAspect;
      uniform vec3 uColor;
      uniform vec3 uSecondaryColor;

      varying vec2 vUv;
      varying vec3 vWorldPos;

      ${GLSL_NOISE}

      void main() {
        // Local coords in [-1, 1]
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        float angle = atan(p.x, p.y); // 0 along +Y in UV (+Z or -Z depending on plane rotation)

        float mask = 0.0;
        float border = 0.0;
        float fillWave = 0.0;
        float leadingEdge = 0.0;
        float chevronPattern = 0.0;

        float prog = clamp(uProgress, 0.0, 1.0);
        // Smooth aggressive acceleration near impact so timing reads clearly
        float fillR = mix(0.06, 1.0, pow(prog, 0.85));

        if (uShape < 0.5) {
          // 0: CIRCLE
          mask = 1.0 - smoothstep(0.97, 1.0, r);
          border = smoothstep(0.92, 0.96, r) * (1.0 - smoothstep(0.985, 1.0, r));
          // Precision tick marks around rim
          float ticks = step(0.55, sin(angle * 24.0 + uTime * 2.0));
          border += smoothstep(0.87, 0.91, r) * (1.0 - smoothstep(0.92, 0.94, r)) * ticks * 0.65;
          fillWave = (1.0 - smoothstep(fillR - 0.03, fillR + 0.01, r)) * mask;
          leadingEdge = smoothstep(0.055, 0.0, abs(r - fillR)) * mask;
        } else if (uShape < 1.5) {
          // 1: RING / ANNULUS
          float inner = clamp(uInnerRatio, 0.1, 0.92);
          float inMask = smoothstep(inner - 0.015, inner + 0.015, r);
          float outMask = 1.0 - smoothstep(0.975, 1.0, r);
          mask = inMask * outMask;
          float outB = smoothstep(0.93, 0.965, r) * outMask;
          float inB = smoothstep(inner + 0.04, inner + 0.01, r) * inMask;
          border = max(outB, inB);
          float bandR = mix(inner, 1.0, prog);
          fillWave = (1.0 - smoothstep(bandR - 0.02, bandR + 0.015, r)) * mask;
          leadingEdge = smoothstep(0.045, 0.0, abs(r - bandR)) * mask;
          chevronPattern = smoothstep(0.4, 0.8, sin(angle * 18.0 - uTime * 6.0)) * 0.25;
        } else if (uShape < 2.5) {
          // 2: CONE / ARC (origin at bottom center of UV? No, centered at origin for clean rotation!)
          float absA = abs(angle);
          float angularMask = 1.0 - smoothstep(uHalfAngle - 0.03, uHalfAngle + 0.015, absA);
          float radialMask = (1.0 - smoothstep(0.97, 1.0, r)) * smoothstep(0.04, 0.08, r);
          mask = angularMask * radialMask;
          float arcBorder = smoothstep(0.93, 0.97, r) * mask;
          float sideEdge = smoothstep(0.035, 0.0, abs(absA - uHalfAngle)) * radialMask;
          border = max(arcBorder, sideEdge);
          fillWave = (1.0 - smoothstep(fillR - 0.03, fillR + 0.01, r)) * mask;
          leadingEdge = smoothstep(0.05, 0.0, abs(r - fillR)) * mask;
        } else if (uShape < 3.5) {
          // 3: RECT / LINE LANE (travels from vUv.y = 0 -> 1)
          vec2 edgeDist = 1.0 - abs(p);
          float minEdge = min(edgeDist.x, edgeDist.y * max(1.0, uAspect * 0.25));
          mask = smoothstep(0.0, 0.03, edgeDist.x) * smoothstep(0.0, 0.02, edgeDist.y);
          float bx = 1.0 - smoothstep(0.03, 0.08, edgeDist.x);
          float by = 1.0 - smoothstep(0.02, 0.06, edgeDist.y);
          border = max(bx, by) * mask;
          fillWave = (1.0 - smoothstep(prog - 0.03, prog + 0.01, vUv.y)) * mask;
          leadingEdge = smoothstep(0.045, 0.0, abs(vUv.y - prog)) * mask;
          // Scrolling directional chevrons along the lane
          float ch = fract(vUv.y * max(3.0, uAspect * 1.4) - uTime * 2.8 - abs(p.x) * 0.55);
          chevronPattern = smoothstep(0.0, 0.15, ch) * (1.0 - smoothstep(0.15, 0.35, ch)) * 0.55;
        } else {
          // 4: TRIANGLE / PRISM TILE
          float sd = vfxSdEquilateralTriangle(p * 1.05, 0.82);
          mask = 1.0 - smoothstep(-0.02, 0.015, sd);
          border = smoothstep(-0.07, -0.02, sd) * mask;
          float fillSd = vfxSdEquilateralTriangle(p * 1.05, mix(0.08, 0.82, prog));
          fillWave = (1.0 - smoothstep(-0.02, 0.015, fillSd)) * mask;
          leadingEdge = smoothstep(0.04, 0.0, abs(fillSd)) * mask;
        }

        if (mask < 0.005) discard;

        // World-space diegetic hex & circuit patterns so telegraphs lock seamlessly to the floor!
        float hex = vfxHexEdge(vWorldPos.xz * 1.35);
        float circuit = vfxCircuitGrid(vWorldPos.xz * 0.9, uTime);

        // Style-specific accents
        float hazard = 0.0;
        if (uStyle > 0.5 && uStyle < 1.5) {
          // Crimson unblockable grab: crisp animated warning stripes!
          float stripes = sin((vWorldPos.x + vWorldPos.z) * 14.0 - uTime * 9.0);
          hazard = smoothstep(0.35, 0.75, stripes) * 0.45;
        } else if (uStyle > 1.5 && uStyle < 2.5) {
          // Thermal / Oven: rising heat shimmer noise
          hazard = vfxFbm(vWorldPos.xz * 1.8 - vec2(0.0, uTime * 1.5)) * 0.55;
        } else if (uStyle > 2.5 && uStyle < 3.5) {
          // Coolant: shimmering liquid caustic rings
          hazard = smoothstep(0.45, 0.8, vfxNoise2D(vWorldPos.xz * 2.4 + vec2(sin(uTime), cos(uTime))));
        } else if (uStyle > 3.5) {
          // Phase 2 Singularity gold-emerald fractal shimmer
          hazard = (hex * 0.7 + circuit * 0.8) * (0.85 + 0.15 * sin(uTime * 6.0));
        }

        // Urgent snap pulse right before active frames (prog > 0.88 or uSnap > 0)
        float preSnap = smoothstep(0.86, 0.98, prog);
        float snapPulse = max(uSnap, preSnap * 0.75); // brighter and stays so: it used to blink seven times a second

        // Compose layers
        float baseAlpha = 0.14 + hex * 0.14 + circuit * 0.16 + chevronPattern * 0.35 + hazard * 0.22;
        float fillAlpha = fillWave * (0.24 + circuit * 0.22 + preSnap * 0.16);
        // In the last moment the RIM glows hot. The area keeps its color: it's a third of the screen and used to burn out to white
        float totalIntensity = baseAlpha + fillAlpha + border * (1.35 + snapPulse * 0.4) + leadingEdge * 1.65 + snapPulse * 0.14;

        vec3 col = mix(uColor, uSecondaryColor, clamp(leadingEdge * 0.8 + border * (0.45 + snapPulse * 0.35), 0.0, 1.0));
        // HDR boost for crisp UnrealBloom pop on borders and snap edge
        col *= (1.05 + leadingEdge * (1.5 - snapPulse * 0.8) + border * (1.1 + snapPulse * 0.9) + snapPulse * 0.2);

        float alpha = clamp(totalIntensity * mask * uOpacity, 0.0, 1.0);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/**
 * Volumetric Laser / Energy Beam ShaderMaterial (applied to open-ended unit cylinder along +Y).
 */
export function createBeamMaterial(options = {}) {
  const color = new THREE.Color(options.color ?? VFX_PALETTE.EMERALD);
  const coreColor = new THREE.Color(options.coreColor ?? VFX_PALETTE.WHITE_GOLD);
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: options.intensity ?? 2.4 },
      uOpacity: { value: options.opacity ?? 1.0 },
      uScrollSpeed: { value: options.scrollSpeed ?? 6.5 },
      uColor: { value: color },
      uCoreColor: { value: coreColor },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uIntensity;
      uniform float uOpacity;
      uniform float uScrollSpeed;
      uniform vec3 uColor;
      uniform vec3 uCoreColor;

      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;

      ${GLSL_NOISE}

      void main() {
        // Soft view-aligned core falloff so cylinder looks volumetric from every camera angle!
        float ndotv = abs(dot(normalize(vNormalView), normalize(vViewDir)));
        float core = pow(ndotv, 2.6);
        float sheath = pow(ndotv, 0.85);

        // Scrolling plasma & helical energy filaments along beam length (vUv.y)
        float n1 = vfxFbm(vec2(vUv.x * 5.0 + uTime * 1.4, vUv.y * 8.0 - uTime * uScrollSpeed));
        float helix = smoothstep(0.68, 0.96, sin(vUv.y * 28.0 - uTime * 18.0 + vUv.x * 6.28318 * 2.0));
        float flicker = 0.95 + 0.05 * sin(uTime * 8.0 + vUv.y * 9.0);

        // Soft cap fade at beam endpoints
        float endFade = smoothstep(0.0, 0.04, vUv.y) * smoothstep(1.0, 0.96, vUv.y);

        vec3 col = mix(uColor, uCoreColor, clamp(core * 1.15 + helix * 0.45, 0.0, 1.0));
        float energy = (sheath * (0.45 + 0.55 * n1) + core * 1.3 + helix * 0.65) * flicker;
        col *= uIntensity * energy;

        float alpha = clamp((sheath * 0.85 + core) * endFade * uOpacity, 0.0, 1.0);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/**
 * Weapon & Chair Drift Ribbon Trail ShaderMaterial.
 * vUv.x = 0 (newest leading edge) -> 1 (oldest fading tail)
 * vUv.y = 0 (inner base) -> 1 (outer blade tip)
 */
export function createTrailMaterial(options = {}) {
  const color = new THREE.Color(options.color ?? VFX_PALETTE.EMERALD);
  const edgeColor = new THREE.Color(options.edgeColor ?? VFX_PALETTE.WHITE_GOLD);
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: options.opacity ?? 0.95 },
      uIntensity: { value: options.intensity ?? 2.2 },
      uColor: { value: color },
      uEdgeColor: { value: edgeColor },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      uniform float uIntensity;
      uniform vec3 uColor;
      uniform vec3 uEdgeColor;
      varying vec2 vUv;

      ${GLSL_NOISE}

      void main() {
        float ageFade = pow(1.0 - clamp(vUv.x, 0.0, 1.0), 1.65);
        float tipSharpness = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
        float hotEdge = smoothstep(0.68, 0.94, vUv.y) * (1.0 - vUv.x * 0.65);

        float n = vfxFbm(vec2(vUv.x * 6.0 - uTime * 3.5, vUv.y * 4.0));
        float breakup = smoothstep(vUv.x * 0.65, vUv.x * 0.65 + 0.35, n + 0.28);

        vec3 col = mix(uColor, uEdgeColor, clamp(hotEdge * 1.2 + (1.0 - vUv.x) * 0.25, 0.0, 1.0));
        col *= uIntensity * (0.65 + hotEdge * 1.15);

        float alpha = ageFade * tipSharpness * breakup * uOpacity;
        if (alpha < 0.005) discard;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
      }
    `,
  });
}

/**
 * Expanding Ground Shockwave Ring ShaderMaterial.
 */
export function createShockwaveRingMaterial(options = {}) {
  const color = new THREE.Color(options.color ?? VFX_PALETTE.EMERALD);
  const coreColor = new THREE.Color(options.coreColor ?? VFX_PALETTE.WHITE_GOLD);
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    uniforms: {
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uOpacity: { value: options.opacity ?? 1.0 },
      uThickness: { value: options.thickness ?? 0.16 },
      uColor: { value: color },
      uCoreColor: { value: coreColor },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uProgress;
      uniform float uOpacity;
      uniform float uThickness;
      uniform vec3 uColor;
      uniform vec3 uCoreColor;
      varying vec2 vUv;

      ${GLSL_NOISE}

      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;
        float angle = atan(p.y, p.x);

        float prog = clamp(uProgress, 0.0, 1.0);
        float radius = mix(0.08, 0.96, 1.0 - pow(1.0 - prog, 2.4));
        float thick = uThickness * mix(1.3, 0.55, prog);

        // Main sharp leading pressure wave + trailing harmonic ripple
        float d1 = abs(r - radius);
        float wave1 = smoothstep(thick, 0.0, d1);
        float wave2 = smoothstep(thick * 0.7, 0.0, abs(r - (radius - thick * 1.15))) * 0.45;

        // Radial spark streaks riding the shockwave
        float streak = vfxNoise2D(vec2(angle * 7.0, r * 12.0 - uTime * 8.0));
        float combined = (wave1 * (0.75 + 0.5 * streak) + wave2);

        // Swells over the first pictures, keeps its color, fades to nothing
        float fade = (1.0 - smoothstep(0.4, 1.0, prog)) * smoothstep(0.0, 0.16, prog + 0.01) * 0.9;
        vec3 col = mix(uColor, uCoreColor, smoothstep(thick * 0.4, 0.0, d1) * 0.42);
        col *= (1.32 - prog * 0.35);

        float alpha = clamp(combined * fade * uOpacity, 0.0, 1.0);
        if (alpha < 0.005) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/**
 * 3D Expanding Fresnel Energy Dome ShaderMaterial (Phase 2 Ascension, Supernova, Parry Burst).
 */
export function createShockwaveDomeMaterial(options = {}) {
  const color = new THREE.Color(options.color ?? VFX_PALETTE.EMERALD);
  const rimColor = new THREE.Color(options.rimColor ?? VFX_PALETTE.WHITE_GOLD);
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uOpacity: { value: options.opacity ?? 0.9 },
      uColor: { value: color },
      uRimColor: { value: rimColor },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;
      varying float vNear;
      void main() {
        vLocalPos = position;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNear = -mvPos.z;
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uProgress;
      uniform float uOpacity;
      uniform vec3 uColor;
      uniform vec3 uRimColor;
      varying float vNear;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;

      ${GLSL_NOISE}

      void main() {
        float fresnel = pow(1.0 - abs(dot(normalize(vNormalView), normalize(vViewDir))), 2.2);
        float hex = vfxHexEdge(vLocalPos.xz * 4.0 + vec2(0.0, vLocalPos.y * 4.0 - uTime * 2.0));
        float prog = clamp(uProgress, 0.0, 1.0);
        // Swells, fades, and is gone where it would run through the camera
        float fade = pow(1.0 - prog, 1.4) * smoothstep(0.0, 0.16, prog + 0.01) * smoothstep(1.5, 5.5, vNear);

        vec3 col = mix(uColor, uRimColor, fresnel * 0.45 + hex * 0.15);
        col *= (1.05 + fresnel * 0.9);
        float alpha = clamp((fresnel * 0.95 + hex * 0.35 + 0.08) * fade * uOpacity, 0.0, 1.0);
        if (alpha < 0.005) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/**
 * Persistent Arena Floor Decal ShaderMaterial.
 * Types: 0=scorch crater, 1=coolant puddle (ignitable!), 2=caster skid burn,
 *        3=TERMINATED stamp, 4=glass shatter frost ring.
 */
export function createDecalMaterial(options = {}) {
  const type = typeof options.type === 'number'
    ? options.type
    : (DECAL_TYPES[options.type] ?? 0);
  const color = new THREE.Color(
    options.color ?? (type === 1 ? VFX_PALETTE.CYAN : type === 3 ? VFX_PALETTE.CRIMSON : VFX_PALETTE.EMERALD)
  );
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    uniforms: {
      uTime: { value: 0 },
      uAge: { value: 0 },
      uOpacity: { value: options.opacity ?? 1.0 },
      uType: { value: type },
      uIgnited: { value: options.ignited ?? 0.0 },
      uColor: { value: color },
    },
    // instanced: all floor scars in one draw; each one's type, age, opacity, fire and colour come with its instance
    vertexShader: options.instanced ? /* glsl */ `
      attribute vec4 aDecal;
      attribute vec3 aDecalColor;
      varying vec2 vUv;
      varying vec4 vDecal;
      varying vec3 vDecalColor;
      void main() {
        vUv = uv;
        vDecal = aDecal;
        vDecalColor = aDecalColor;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
      }
    ` : /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      ${options.instanced ? `
      varying vec4 vDecal;
      varying vec3 vDecalColor;
      #define uType vDecal.x
      #define uAge vDecal.y
      #define uOpacity vDecal.z
      #define uIgnited vDecal.w
      #define uColor vDecalColor
      ` : `
      uniform float uAge;
      uniform float uOpacity;
      uniform float uType;
      uniform float uIgnited;
      uniform vec3 uColor;
      `}

      ${GLSL_NOISE}

      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;

        vec3 col = vec3(0.0);
        float alpha = 0.0;

        if (uType < 0.5) {
          // 0: SCORCH CRATER WITH COOLING MOLTEN SILICON CRACKS
          float n = vfxFbm(p * 4.2 + vec2(3.1, 7.4));
          float crater = smoothstep(0.95, 0.25, r + (n - 0.5) * 0.32);
          float angle = atan(p.y, p.x);
          float crackNoise = abs(sin(angle * 7.0 + n * 5.0)) * abs(sin(r * 9.0 - n * 4.0));
          float cracks = smoothstep(0.14, 0.02, crackNoise) * smoothstep(0.85, 0.15, r);
          // Molten veins cool gracefully over first 6 seconds, keeping a dark obsidian scorch scar
          float heat = exp(-uAge * 0.28) * (0.75 + 0.25 * sin(uTime * 5.0 + n * 6.0));
          col = mix(vec3(0.03, 0.04, 0.045), uColor * 1.45, cracks * heat);
          alpha = clamp(crater * 0.85 + cracks * heat * 0.9, 0.0, 0.95);
        } else if (uType < 1.5) {
          // 1: LIQUID COOLANT PUDDLE (switches to electric voltage flames when uIgnited > 0!)
          float blob = vfxFbm(p * 2.8 + vec2(uTime * 0.15, -uTime * 0.12));
          float edge = smoothstep(0.88, 0.48, r + (blob - 0.5) * 0.45);
          float ripple = sin(r * 16.0 - uTime * 3.2 + blob * 6.0) * 0.5 + 0.5;
          float sheen = smoothstep(0.65, 0.95, vfxNoise2D(p * 5.5 + vec2(uTime * 0.6, 0.0)));
          vec3 liquidCol = mix(vec3(0.02, 0.25, 0.36), uColor * 1.35, 0.5 + 0.3 * ripple + 0.4 * sheen);

          // Ignited voltage-plasma fire state!
          float fireNoise = vfxFbm(p * 6.0 + vec2(0.0, -uTime * 4.5));
          float arcs = smoothstep(0.62, 0.95, vfxNoise2D(p * 11.0 + uTime * 3.0));
          vec3 fireCol = mix(vec3(0.06, 1.25, 0.5), vec3(0.8, 1.3, 1.5), arcs + fireNoise * 0.4);

          col = mix(liquidCol, fireCol, uIgnited);
          alpha = edge * mix(0.68, 0.92, uIgnited);
        } else if (uType < 2.5) {
          // 2: CHAIR CASTER DRIFT SKID MARKS (dual parallel rubber + thermal spark lines)
          float track1 = smoothstep(0.22, 0.04, abs(p.x - 0.34));
          float track2 = smoothstep(0.22, 0.04, abs(p.x + 0.34));
          float tracks = max(track1, track2);
          float endFade = smoothstep(1.0, 0.65, abs(p.y));
          float grit = vfxNoise2D(vec2(p.x * 8.0, p.y * 18.0));
          float heat = exp(-uAge * 0.75);
          col = mix(vec3(0.04, 0.04, 0.05), uColor * 1.3, heat * (0.4 + 0.6 * grit));
          alpha = tracks * endFade * (0.45 + 0.4 * grit);
        } else if (uType < 3.5) {
          // 3: PINK-SLIP "TERMINATED" CORPORATE RETICLE STAMP
          vec2 box = abs(p);
          float outerFrame = step(box.x, 0.92) * step(box.y, 0.52) * (1.0 - step(box.x, 0.82) * step(box.y, 0.42));
          float crossBars = smoothstep(0.045, 0.01, abs(p.y)) * step(box.x, 0.72) * step(0.18, box.x);
          float scan = 0.65 + 0.35 * sin(p.y * 40.0 - uTime * 8.0);
          float shape = max(outerFrame, crossBars * 0.85);
          col = uColor * (1.4 * scan);
          alpha = shape * 0.9;
        } else {
          // 4: RADIAL GLASS SHATTER SPIDERWEB
          float angle = atan(p.y, p.x);
          float spokes = smoothstep(0.06, 0.0, abs(sin(angle * 6.0 + vfxNoise2D(p * 3.0) * 0.6)));
          float rings = smoothstep(0.045, 0.0, abs(fract(r * 4.0) - 0.5));
          float web = max(spokes, rings * 0.75) * smoothstep(0.95, 0.15, r);
          col = mix(vec3(0.7, 0.95, 1.0), uColor * 1.6, 0.35);
          alpha = web * 0.75;
        }

        alpha *= uOpacity * smoothstep(0.0, 0.14, uAge + 0.01); // burns in over eight pictures
        if (alpha < 0.005) discard;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
      }
    `,
  });
}

// ============================================================================
// REUSABLE AAA SHADER CATALOG (for @boss, @attacks1, @attacks2, @employees, @arena)
// ============================================================================

/**
 * 4x Frame-Gen Phantom & Dodge Afterimage Hologram ShaderMaterial.
 * Gives AI-generated afterimages an unmistakable Verdant translucent scanline + Fresnel + RGB jitter look.
 */
export function createHologramGhostMaterial(options = {}) {
  const color = new THREE.Color(options.color ?? VFX_PALETTE.EMERALD);
  const rimColor = new THREE.Color(options.rimColor ?? VFX_PALETTE.CYAN);
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: options.opacity ?? 0.65 },
      uGlitch: { value: options.glitch ?? 0.35 },
      uScanlines: { value: options.scanlineDensity ?? 48.0 },
      uColor: { value: color },
      uRimColor: { value: rimColor },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uGlitch;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      varying vec3 vWorldPos;

      float hash1(float n) { return fract(sin(n) * 43758.5453); }

      void main() {
        vec3 pos = position;
        // Subtle "AI Frame-Gen" horizontal slice jitter
        float slice = floor(pos.y * 12.0 + uTime * 9.0);
        float trigger = step(0.86, hash1(slice)); // the shifted slices wander up the body, they don't jump 15 times a second
        pos.x += (hash1(slice * 3.1) - 0.5) * 0.14 * uGlitch * trigger;

        vec4 wp = modelMatrix * vec4(pos, 1.0);
        vWorldPos = wp.xyz;
        vec4 mvPos = viewMatrix * wp;
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      uniform float uScanlines;
      uniform vec3 uColor;
      uniform vec3 uRimColor;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      varying vec3 vWorldPos;

      void main() {
        float fresnel = pow(1.0 - abs(dot(normalize(vNormalView), normalize(vViewDir))), 1.85);
        float scan = 0.8 + 0.2 * sin(vWorldPos.y * uScanlines - uTime * 6.0);
        float band = smoothstep(0.85, 1.0, sin(vWorldPos.y * 3.5 - uTime * 5.0));

        vec3 col = mix(uColor, uRimColor, fresnel * 0.8 + band * 0.5);
        col *= (1.1 + fresnel * 2.2 + band * 1.4) * scan;

        float alpha = clamp((0.18 + fresnel * 0.85 + band * 0.3) * uOpacity, 0.0, 1.0);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/**
 * Hexagonal Energy Barrier ShaderMaterial (Roadmap Greatshield, Monolith Prison, Wireframe Cage).
 * Update uHitPos (vec3) & uHitAge (float seconds since hit) for reactive energy impact ripples!
 */
export function createEnergyShieldMaterial(options = {}) {
  const color = new THREE.Color(options.color ?? VFX_PALETTE.EMERALD);
  const hitColor = new THREE.Color(options.hitColor ?? VFX_PALETTE.WHITE_GOLD);
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: options.opacity ?? 0.72 },
      uHexScale: { value: options.hexScale ?? 4.5 },
      uColor: { value: color },
      uHitColor: { value: hitColor },
      uHitPos: { value: new THREE.Vector3(0, -999, 0) },
      uHitAge: { value: 99.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vec4 mvPos = viewMatrix * wp;
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      uniform float uHexScale;
      uniform vec3 uColor;
      uniform vec3 uHitColor;
      uniform vec3 uHitPos;
      uniform float uHitAge;
      varying vec3 vWorldPos;
      varying vec3 vNormalView;
      varying vec3 vViewDir;

      ${GLSL_NOISE}

      void main() {
        float fresnel = pow(1.0 - abs(dot(normalize(vNormalView), normalize(vViewDir))), 2.1);
        vec2 hexUv = (vWorldPos.xy + vWorldPos.zy * 0.5) * uHexScale;
        float hex = vfxHexEdge(hexUv);
        float pulse = 0.75 + 0.25 * sin(vWorldPos.y * 5.0 - uTime * 4.0);

        // Impact ripple expanding from uHitPos
        float dHit = distance(vWorldPos, uHitPos);
        float rippleR = uHitAge * 6.5;
        float ripple = smoothstep(0.45, 0.0, abs(dHit - rippleR)) * exp(-uHitAge * 3.8);

        vec3 col = mix(uColor, uHitColor, clamp(fresnel * 0.5 + ripple * 1.4, 0.0, 1.0));
        col *= (1.0 + fresnel * 1.8 + hex * 0.9 + ripple * 2.5) * pulse;

        float alpha = clamp((0.14 + hex * 0.42 + fresnel * 0.72 + ripple * 0.95) * uOpacity, 0.0, 1.0);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/**
 * Iridescent 300mm Golden Silicon Wafer ShaderMaterial (Thin-film rainbow diffraction + etched die grid!).
 */
export function createSiliconWaferMaterial(options = {}) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uDieScale: { value: options.dieScale ?? 14.0 },
      uEmissiveBoost: { value: options.emissiveBoost ?? 1.25 },
      uBaseColor: { value: new THREE.Color(options.baseColor ?? 0xd8a832) },
      uAccentColor: { value: new THREE.Color(options.accentColor ?? VFX_PALETTE.EMERALD) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uDieScale;
      uniform float uEmissiveBoost;
      uniform vec3 uBaseColor;
      uniform vec3 uAccentColor;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;

      void main() {
        vec3 n = normalize(vNormalView);
        vec3 v = normalize(vViewDir);
        float ndotv = abs(dot(n, v));

        // Etched rectangular microprocessor die grid
        vec2 grid = abs(fract(vUv * uDieScale - 0.5) - 0.5) / 0.5;
        float dieLines = 1.0 - smoothstep(0.03, 0.08, min(grid.x, grid.y));
        float microGrid = 1.0 - smoothstep(0.04, 0.1, min(abs(fract(vUv.x * uDieScale * 4.0) - 0.5), abs(fract(vUv.y * uDieScale * 4.0) - 0.5)));

        // Thin-film iridescent diffraction spectrum across silicon surface
        float phase = ndotv * 7.5 + (vUv.x + vUv.y) * 4.0 + uTime * 0.6;
        vec3 rainbow = 0.5 + 0.5 * cos(phase + vec3(0.0, 2.094, 4.188));

        // Crisp rim and specular highlight
        float rim = pow(1.0 - ndotv, 2.6);
        vec3 lightDir = normalize(vec3(0.45, 0.85, 0.35));
        float spec = pow(max(dot(reflect(-lightDir, n), v), 0.0), 36.0);

        vec3 col = uBaseColor * (0.45 + 0.55 * ndotv);
        col = mix(col, rainbow * 1.15, 0.35 + rim * 0.45);
        col += uAccentColor * (dieLines * 0.85 + microGrid * 0.18 + rim * 0.9);
        col += vec3(1.0, 0.96, 0.82) * spec * 1.4;
        col *= uEmissiveBoost;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

/**
 * Overclock Aura ShaderMaterial — Rising plasma + Fresnel glow for Boss Overclock / Phase 2 Seraph Wings.
 */
export function createOverclockAuraMaterial(options = {}) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: options.intensity ?? 1.8 },
      uColor: { value: new THREE.Color(options.color ?? VFX_PALETTE.EMERALD) },
      uHotColor: { value: new THREE.Color(options.hotColor ?? VFX_PALETTE.GOLD) },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      varying vec3 vWorldPos;
      void main() {
        vec3 pos = position + normal * (0.02 + 0.015 * sin(position.y * 12.0 - uTime * 9.0));
        vec4 wp = modelMatrix * vec4(pos, 1.0);
        vWorldPos = wp.xyz;
        vec4 mvPos = viewMatrix * wp;
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uIntensity;
      uniform vec3 uColor;
      uniform vec3 uHotColor;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      varying vec3 vWorldPos;

      ${GLSL_NOISE}

      void main() {
        float fresnel = pow(1.0 - abs(dot(normalize(vNormalView), normalize(vViewDir))), 2.4);
        float flame = vfxFbm(vec2(vWorldPos.x * 2.5 + vWorldPos.z * 2.5, vWorldPos.y * 2.2 - uTime * 3.8));
        float circuit = vfxCircuitGrid(vec2(vWorldPos.x + vWorldPos.z, vWorldPos.y) * 2.0, uTime);
        float energy = fresnel * (0.55 + 0.85 * flame) + circuit * fresnel * 0.6;
        vec3 col = mix(uColor, uHotColor, smoothstep(0.55, 0.95, flame * fresnel * 1.6));
        col *= uIntensity;
        float alpha = clamp(energy, 0.0, 1.0);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/**
 * Thermal Throttling Floor ShaderMaterial (Phase 2 triangular Prism Penthouse grid superheat wave!).
 */
export function createThermalFloorMaterial(options = {}) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    uniforms: {
      uTime: { value: 0 },
      uHeatLevel: { value: options.heatLevel ?? 0.0 },
      uWaveRadius: { value: options.waveRadius ?? 0.0 },
      uWaveWidth: { value: options.waveWidth ?? 4.0 },
      uCoolColor: { value: new THREE.Color(VFX_PALETTE.EMERALD) },
      uHotColor: { value: new THREE.Color(VFX_PALETTE.AMBER) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uHeatLevel;
      uniform float uWaveRadius;
      uniform float uWaveWidth;
      uniform vec3 uCoolColor;
      uniform vec3 uHotColor;
      varying vec3 vWorldPos;

      ${GLSL_NOISE}

      void main() {
        float dist = length(vWorldPos.xz);
        float band = 1.0 - smoothstep(0.0, uWaveWidth, abs(dist - uWaveRadius));
        float hex = vfxHexEdge(vWorldPos.xz * 0.45);
        float n = vfxFbm(vWorldPos.xz * 0.55 - vec2(0.0, uTime * 1.4));
        float glow = (hex * 0.9 + n * 0.45) * band * uHeatLevel;
        vec3 col = mix(uCoolColor, uHotColor * 2.4, smoothstep(0.2, 0.85, band * (0.6 + 0.4 * n)));
        float alpha = clamp(glow, 0.0, 0.95);
        if (alpha < 0.005) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/**
 * Crisp Directional Star / Prism Hit & Parry Flare Billboard Material.
 */
export function createImpactFlareMaterial(options = {}) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uProgress: { value: 0 },
      uColor: { value: new THREE.Color(options.color ?? VFX_PALETTE.WHITE_GOLD) },
      uRimColor: { value: new THREE.Color(options.rimColor ?? VFX_PALETTE.EMERALD) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uProgress;
      uniform vec3 uColor;
      uniform vec3 uRimColor;
      varying vec2 vUv;

      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;

        // Sharp 4-point cross flash + central core + subtle ring
        float crossH = exp(-abs(p.y) * 14.0) * exp(-abs(p.x) * 2.8);
        float crossV = exp(-abs(p.x) * 14.0) * exp(-abs(p.y) * 2.8);
        float diag = exp(-abs(p.x - p.y) * 16.0) * exp(-r * 4.5) * 0.65;
        float core = exp(-r * 5.2);
        float ring = smoothstep(0.08, 0.0, abs(r - mix(0.15, 0.9, uProgress))) * 0.7;

        float fade = pow(1.0 - clamp(uProgress, 0.0, 1.0), 1.7) * smoothstep(0.0, 0.2, uProgress + 0.01);
        float shape = (core * 1.4 + crossH + crossV + diag + ring) * fade;
        vec3 col = mix(uRimColor, uColor, clamp(core + (crossH + crossV) * 0.6, 0.0, 1.0) * 0.85) * 1.75;

        float alpha = clamp(shape, 0.0, 1.0);
        if (alpha < 0.005) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}
