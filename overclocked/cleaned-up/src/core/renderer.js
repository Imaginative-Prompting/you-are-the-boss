/**
 * OVERCLOCKED: THE LAST ALL-HANDS
 * Core WebGL2 Renderer, Procedural HDR PMREM IBL, Dual-Kawase Selective Bloom,
 * ACES Filmic Color Grading, Hero Rim Lighting, Dual-Camera WorkLink Jumbotron,
 * Combat Screen FX, and Zero-GC Instancing Utilities.
 *
 * Owner: Session 12 (@engine)
 * Canonical path: src/core/renderer.js (re-exported at src/render/renderer.js)
 *
 * Dependencies: bare 'three' ESM specifier ONLY (zero addons/external URLs).
 */

import * as THREE from 'three';
import { updateSceneMatrices } from '../render/fast-matrices.js';
import { LightPool, markRigLight } from '../render/light-pool.js';
import { SceneBatcher } from '../render/scene-batcher.js';
import { RigBatch } from '../render/rig-batcher.js';
import { EVENTS, GAME_STATE } from '../contracts/index.js';

// ---------------------------------------------------------------------------
// Module-scoped scratch objects (zero per-frame GC allocations)
// ---------------------------------------------------------------------------
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _v2Tmp = new THREE.Vector2();
const _q1 = new THREE.Quaternion();
const _e1 = new THREE.Euler();
const _m1 = new THREE.Matrix4();
const _c1 = new THREE.Color();
const _c2 = new THREE.Color();

// ---------------------------------------------------------------------------
// Palette & Art Direction Calibration (synced with @2 art-direction-bible & @74)
// ---------------------------------------------------------------------------
const PHASE1_CONFIG = Object.freeze({
  exposure: 1.12,
  bloomThreshold: 1.06,
  bloomKnee: 0.36,
  bloomStrength: 0.45,
  bloomRadius: 0.38,
  anamorphicStrength: 0.11,
  anamorphicTint: new THREE.Color(0x98ffd8),
  envIntensity: 1.15,
  fogColor: new THREE.Color(0x0c121c),
  fogDensity: 0.0095,
  keyColor: new THREE.Color(0xffe0b5),      // Rich warm architectural tungsten key (20% warm contrast!)
  keyIntensity: 2.85,
  rimColor: new THREE.Color(0xc4e0ff),      // Crisp cool steel-white hero rim on Jett's leather & silver hair (zero green floor wash!)
  rimIntensity: 20.0,                       // Focused SpotLight aimed at Boss torso/shoulders
  backRimColor: new THREE.Color(0xffb56b),  // Warm luxury amber architectural counter-fill
  backRimIntensity: 1.45,
  hemiSky: new THREE.Color(0x4c688f),       // Luminous dusk penthouse skylight fill (prevents black void!)
  hemiGround: new THREE.Color(0x262e3a),    // Soft architectural marble bounce
  hemiIntensity: 1.12,
  bossAuraColor: new THREE.Color(0xd8ffe0), // Subtle warm-emerald executive accent (true 70/20/10 P1 ratio!)
  bossAuraIntensity: 0.42,
  bossAuraDistance: 7.5,
  gradeShadowTint: new THREE.Color(0.97, 0.99, 1.04),
  gradeHighlightTint: new THREE.Color(1.04, 1.01, 0.96),
  gradeContrast: 1.04,
  gradeSaturation: 1.06,
  vignetteStrength: 0.22,
});

const PHASE2_CONFIG = Object.freeze({
  exposure: 1.20,
  bloomThreshold: 0.96,
  bloomKnee: 0.40,
  bloomStrength: 0.66,
  bloomRadius: 0.45,
  anamorphicStrength: 0.22,
  anamorphicTint: new THREE.Color(0x4dffcc),
  envIntensity: 1.42,
  fogColor: new THREE.Color(0x061918),
  fogDensity: 0.011,
  keyColor: new THREE.Color(0xd2fff2),      // Retracted-skylight aurora key
  keyIntensity: 2.95,
  rimColor: new THREE.Color(0x38f8c4),      // Focused cyan-emerald seraph rim spotlight (clean contrast, zero neon floor soup!)
  rimIntensity: 26.0,
  backRimColor: new THREE.Color(0xe6b84c),  // Molten golden silicon wafer counter-rim
  backRimIntensity: 1.55,
  hemiSky: new THREE.Color(0x1b6b5e),
  hemiGround: new THREE.Color(0x142224),
  hemiIntensity: 1.05,
  bossAuraColor: new THREE.Color(0x00f0a8), // Elevated Overclocked Singularity core glow (zero dead-center floor glare!)
  bossAuraIntensity: 2.2,
  bossAuraDistance: 16.0,
  gradeShadowTint: new THREE.Color(0.92, 1.03, 1.04),
  gradeHighlightTint: new THREE.Color(0.98, 1.05, 1.01),
  gradeContrast: 1.07,
  gradeSaturation: 1.12,
  vignetteStrength: 0.28,
});

const PRESET_OVERRIDES = Object.freeze({
  menu: {
    exposureMul: 1.02,
    vignetteAdd: 0.08,
    desaturate: 0.04,
    keyMul: 1.05,
    rimMul: 1.2,
    letterbox: 0.0,
  },
  opening: {
    exposureMul: 1.0,
    vignetteAdd: 0.10,
    desaturate: 0.05,
    keyMul: 1.0,
    rimMul: 1.15,
    letterbox: 0.0,
  },
  p1: {
    exposureMul: 1.0,
    vignetteAdd: 0.0,
    desaturate: 0.0,
    keyMul: 1.0,
    rimMul: 1.0,
    letterbox: 0.0,
  },
  p2_transform: {
    exposureMul: 1.14,
    vignetteAdd: 0.14,
    desaturate: 0.0,
    keyMul: 1.25,
    rimMul: 1.55,
    letterbox: 0.09,
  },
  p2: {
    exposureMul: 1.0,
    vignetteAdd: 0.0,
    desaturate: 0.0,
    keyMul: 1.0,
    rimMul: 1.0,
    letterbox: 0.0,
  },
  finisher: {
    exposureMul: 1.08,
    vignetteAdd: 0.18,
    desaturate: 0.12,
    keyMul: 1.15,
    rimMul: 1.45,
    letterbox: 0.08,
  },
  victory: {
    exposureMul: 0.84,
    vignetteAdd: 0.26,
    desaturate: 0.34,
    keyMul: 0.62,
    rimMul: 0.72,
    letterbox: 0.0,
  },
  defeat: {
    exposureMul: 0.90,
    vignetteAdd: 0.22,
    desaturate: 0.22,
    keyMul: 0.82,
    rimMul: 0.90,
    letterbox: 0.0,
  },
});

// ---------------------------------------------------------------------------
// Fullscreen Triangle Geometry & Shared Shaders
// ---------------------------------------------------------------------------
function createFullscreenTriangleGeometry() {
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]);
  const uvs = new Float32Array([0, 0, 2, 0, 0, 2]);
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return geo;
}

const FULLSCREEN_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

/**
 * Pass 1: HDR Prefilter + Karis-average 4-tap downsample
 * Eliminates single-pixel specular fireflies and NaN/Inf spikes before blooming.
 */
const BLOOM_PREFILTER_FRAG = /* glsl */ `
  precision highp float;
  uniform sampler2D uSource;
  uniform vec2 uTexelSize;
  uniform float uThreshold;
  uniform float uKnee;
  varying vec2 vUv;

  vec3 sanitize(vec3 c) {
    float s = c.r + c.g + c.b;
    // Guard against NaN/Inf and suppress runaway specular floor pinpoints from blooming into blobs
    float ok = step(0.0, s) * step(s, 1e5);
    return clamp(c * ok, vec3(0.0), vec3(6.5));
  }

  float luma(vec3 c) {
    return dot(c, vec3(0.2126, 0.7152, 0.0722));
  }

  vec3 softThreshold(vec3 c) {
    float br = max(c.r, max(c.g, c.b));
    float knee = max(uThreshold * uKnee, 1e-4);
    float soft = clamp(br - uThreshold + knee, 0.0, 2.0 * knee);
    soft = (soft * soft) / (4.0 * knee + 1e-5);
    float contrib = max(soft, br - uThreshold) / max(br, 1e-5);
    return c * max(contrib, 0.0);
  }

  void main() {
    vec2 d = uTexelSize * 0.5;
    vec3 a = softThreshold(sanitize(texture2D(uSource, vUv + vec2(-d.x, -d.y)).rgb));
    vec3 b = softThreshold(sanitize(texture2D(uSource, vUv + vec2( d.x, -d.y)).rgb));
    vec3 c = softThreshold(sanitize(texture2D(uSource, vUv + vec2(-d.x,  d.y)).rgb));
    vec3 e = softThreshold(sanitize(texture2D(uSource, vUv + vec2( d.x,  d.y)).rgb));

    // Karis weighting suppresses isolated ultra-bright pixel shimmer
    float wa = 1.0 / (1.0 + luma(a));
    float wb = 1.0 / (1.0 + luma(b));
    float wc = 1.0 / (1.0 + luma(c));
    float we = 1.0 / (1.0 + luma(e));
    vec3 col = (a * wa + b * wb + c * wc + e * we) / max(wa + wb + wc + we, 1e-5);
    gl_FragColor = vec4(col, 1.0);
  }
`;

/**
 * Pass 2..N: 13-tap CoD:AW energy-conserving mip downsample
 */
const BLOOM_DOWNSAMPLE_FRAG = /* glsl */ `
  precision highp float;
  uniform sampler2D uSource;
  uniform vec2 uTexelSize;
  varying vec2 vUv;

  void main() {
    vec2 t = uTexelSize;
    vec3 a = texture2D(uSource, vUv + vec2(-2.0 * t.x,  2.0 * t.y)).rgb;
    vec3 b = texture2D(uSource, vUv + vec2( 0.0,        2.0 * t.y)).rgb;
    vec3 c = texture2D(uSource, vUv + vec2( 2.0 * t.x,  2.0 * t.y)).rgb;
    vec3 d = texture2D(uSource, vUv + vec2(-2.0 * t.x,  0.0      )).rgb;
    vec3 e = texture2D(uSource, vUv                                ).rgb;
    vec3 f = texture2D(uSource, vUv + vec2( 2.0 * t.x,  0.0      )).rgb;
    vec3 g = texture2D(uSource, vUv + vec2(-2.0 * t.x, -2.0 * t.y)).rgb;
    vec3 h = texture2D(uSource, vUv + vec2( 0.0,       -2.0 * t.y)).rgb;
    vec3 i = texture2D(uSource, vUv + vec2( 2.0 * t.x, -2.0 * t.y)).rgb;

    vec3 j = texture2D(uSource, vUv + vec2(-t.x,  t.y)).rgb;
    vec3 k = texture2D(uSource, vUv + vec2( t.x,  t.y)).rgb;
    vec3 l = texture2D(uSource, vUv + vec2(-t.x, -t.y)).rgb;
    vec3 m = texture2D(uSource, vUv + vec2( t.x, -t.y)).rgb;

    vec3 col = e * 0.125;
    col += (a + c + g + i) * 0.03125;
    col += (b + d + f + h) * 0.0625;
    col += (j + k + l + m) * 0.125;
    gl_FragColor = vec4(max(col, vec3(0.0)), 1.0);
  }
`;

/**
 * Pass Up: 9-tap tent filter upsample combined with higher-resolution mip
 */
const BLOOM_UPSAMPLE_FRAG = /* glsl */ `
  precision highp float;
  uniform sampler2D uLowTex;
  uniform sampler2D uHighTex;
  uniform vec2 uLowTexelSize;
  uniform float uRadius;
  varying vec2 vUv;

  void main() {
    vec2 d = uLowTexelSize * uRadius;
    vec3 low = texture2D(uLowTex, vUv).rgb * 4.0;
    low += (texture2D(uLowTex, vUv + vec2(-d.x, 0.0)).rgb
          + texture2D(uLowTex, vUv + vec2( d.x, 0.0)).rgb
          + texture2D(uLowTex, vUv + vec2( 0.0,-d.y)).rgb
          + texture2D(uLowTex, vUv + vec2( 0.0, d.y)).rgb) * 2.0;
    low += (texture2D(uLowTex, vUv + vec2(-d.x, -d.y)).rgb
          + texture2D(uLowTex, vUv + vec2( d.x, -d.y)).rgb
          + texture2D(uLowTex, vUv + vec2(-d.x,  d.y)).rgb
          + texture2D(uLowTex, vUv + vec2( d.x,  d.y)).rgb);
    low *= (1.0 / 16.0);

    vec3 high = texture2D(uHighTex, vUv).rgb;
    gl_FragColor = vec4(high + low, 1.0);
  }
`;

/**
 * Anamorphic Horizontal Cinema Lens-Flare Streak Pass (1/8 res, 2-pass wide horizontal blur).
 * Only ultra-hot HDR sources (lasers, GPU oven, golden wafers, P2 wings) cast subtle IMAX glints.
 */
const ANAMORPHIC_STREAK_FRAG = /* glsl */ `
  precision highp float;
  uniform sampler2D uSource;
  uniform vec2 uTexelSize;
  uniform float uStep;
  uniform float uThreshold;
  varying vec2 vUv;

  vec3 highPass(vec3 c) {
    if (uThreshold <= 0.001) return c;
    float br = max(c.r, max(c.g, c.b));
    float f = max(br - uThreshold, 0.0) / max(br, 1e-4);
    return c * f;
  }

  void main() {
    float dx = uTexelSize.x * uStep;
    vec3 sum = highPass(texture2D(uSource, vUv).rgb) * 0.227027;
    sum += (highPass(texture2D(uSource, vUv + vec2( dx, 0.0)).rgb)
          + highPass(texture2D(uSource, vUv + vec2(-dx, 0.0)).rgb)) * 0.1945946;
    sum += (highPass(texture2D(uSource, vUv + vec2( dx * 2.0, 0.0)).rgb)
          + highPass(texture2D(uSource, vUv + vec2(-dx * 2.0, 0.0)).rgb)) * 0.1216216;
    sum += (highPass(texture2D(uSource, vUv + vec2( dx * 3.0, 0.0)).rgb)
          + highPass(texture2D(uSource, vUv + vec2(-dx * 3.0, 0.0)).rgb)) * 0.054054;
    sum += (highPass(texture2D(uSource, vUv + vec2( dx * 4.0, 0.0)).rgb)
          + highPass(texture2D(uSource, vUv + vec2(-dx * 4.0, 0.0)).rgb)) * 0.016216;
    gl_FragColor = vec4(max(sum, vec3(0.0)), 1.0);
  }
`;

/**
 * Final Filmic Composite Shader:
 * - Shockwave UV ripple + radial chromatic aberration pulse
 * - HDR Bloom composite
 * - Stephen Hill fitted ACES Filmic tone mapping (preserves emerald & gold chroma)
 * - Phase-reactive split toning, contrast, saturation & desaturation
 * - Edge-aware FXAA-lite when MSAA is disabled
 * - Impact hit-flash, damage/overclock vignette, cinematic letterbox & film dither
 */
const COMPOSITE_VERT = /* glsl */ `
  uniform sampler2D uBrakeTex;
  varying vec2 vUv;
  varying float vBrake;
  void main() {
    vUv = uv;
    vBrake = texture2D(uBrakeTex, vec2(0.5)).b;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

/**
 * The brake, part 1: how bright is this picture going to be, as the eye sees it (0..1)? Measured at 9216 points on a
 * tiny target, for eight exposures at once: the left half holds four of them, the right half the other four.
 */
const BRAKE_STEPS = [14.0, 4.5, 1.9, 1.0, 0.52, 0.24, 0.09, 0.03]; // the fourth is the picture as it is
const BRAKE_METER_FRAG = /* glsl */ `
  precision highp float;
  uniform sampler2D uSceneTex;
  uniform sampler2D uBloomTex;
  uniform float uExposure;
  uniform float uBloomStrength;
  uniform float uContrast;
  uniform vec4 uStepsA;
  uniform vec4 uStepsB;
  varying vec2 vUv;

  float seen(vec3 c, float roof) {
    float peak = max(c.r, max(c.g, c.b));
    float knee = roof * 0.5;
    if (peak > knee) c *= (knee + (roof - knee) * (1.0 - exp(-(peak - knee) / (roof - knee)))) / peak;
    c = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * c;
    c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.4329510) + 0.238081);
    c = clamp(mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * c, 0.0, 1.0);
    c = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
    c = mix(c, c * c * (3.0 - 2.0 * c), clamp((uContrast - 1.0) * 1.8, 0.0, 0.35));
    return dot(c, vec3(0.2126, 0.7152, 0.0722));
  }

  void main() {
    bool right = vUv.x > 0.5;
    vec4 steps = right ? uStepsB : uStepsA;
    vec2 cell = vec2(right ? vUv.x * 2.0 - 1.0 : vUv.x * 2.0, vUv.y);
    vec4 sum = vec4(0.0);
    for (int y = 0; y < 4; y++) {
      for (int x = 0; x < 4; x++) {
        vec2 uv = cell + (vec2(float(x), float(y)) - 1.5) * vec2(1.0 / 128.0, 1.0 / 72.0);
        vec3 c = texture2D(uSceneTex, uv).rgb;
        float s = c.r + c.g + c.b;
        c = max(c * (step(0.0, s) * step(s, 1e5)), vec3(0.0));
        vec3 bloom = max(texture2D(uBloomTex, uv).rgb, vec3(0.0)) * uBloomStrength;
        float roof = mix(9.0, 1.25, smoothstep(0.25, 1.4, max(bloom.r, max(bloom.g, bloom.b))));
        c = (c + bloom) * uExposure;
        sum += vec4(seen(c * steps.x, roof), seen(c * steps.y, roof), seen(c * steps.z, roof), seen(c * steps.w, roof));
      }
    }
    gl_FragColor = sum / 16.0;
  }
`;

/**
 * The brake, part 2, a single pixel: the whole picture may only get brighter or darker so much per second. Where it
 * would jump, the exposure gives way, so colors stay colors. After a lot of up and down within a second it gets
 * slower still: no strobe comes through, whatever is pressed. Holds: brightness shown, unrest, exposure factor.
 */
const BRAKE_STATE_FRAG = /* glsl */ `
  precision highp float;
  uniform sampler2D uMeter;
  uniform sampler2D uPrev;
  uniform float uDt;
  uniform float uReset;
  uniform float uSteps[8];
  varying vec2 vUv;

  void main() {
    vec4 a = vec4(0.0);
    vec4 b = vec4(0.0);
    for (int y = 0; y < 9; y++) {
      for (int x = 0; x < 16; x++) {
        vec2 p = vec2((float(x) + 0.5) / 32.0, (float(y) + 0.5) / 9.0);
        a += texture2D(uMeter, p);
        b += texture2D(uMeter, p + vec2(0.5, 0.0));
      }
    }
    a /= 144.0;
    b /= 144.0;
    float m[8];
    m[0] = a.x; m[1] = a.y; m[2] = a.z; m[3] = a.w;
    m[4] = b.x; m[5] = b.y; m[6] = b.z; m[7] = b.w;

    vec4 prev = texture2D(uPrev, vec2(0.5));
    float now = m[3];
    if (uReset > 0.5 || !(prev.r >= 0.0 && prev.r <= 1.0)) {
      gl_FragColor = vec4(now, 0.0, 1.0, 1.0);
      return;
    }
    // Per second, as a share of full brightness; 14 of 255 per picture at most, also when pictures come slowly.
    // One blow may swell and fade quickly. What follows within the same second has to be gentler (notes/s2/brake-dry.mjs)
    float up = min(mix(1.6, 0.1, smoothstep(0.18, 0.46, prev.g)) * uDt, 0.055);
    float down = min(mix(1.6, 0.25, smoothstep(0.6, 1.1, prev.g)) * uDt, 0.055);
    // A picture that is bright all over is one nobody can see anything in: above half of full brightness it's held back
    float goal = now > 0.5 ? 0.5 + 0.12 * (1.0 - exp(-(now - 0.5) / 0.12)) : now;
    float want = clamp(goal, prev.r - down, prev.r + up);
    float e = 1.0;
    if (abs(want - now) > 0.0002) {
      if (want >= m[0]) {
        e = uSteps[0];
        want = m[0];
      } else if (want <= m[7]) {
        e = uSteps[7];
        want = m[7];
      } else {
        for (int i = 0; i < 7; i++) {
          if (want <= m[i] && want >= m[i + 1]) {
            float t = (m[i] - want) / max(m[i] - m[i + 1], 1e-5);
            e = exp(mix(log(uSteps[i]), log(uSteps[i + 1]), t));
            break;
          }
        }
      }
    }
    gl_FragColor = vec4(want, min(prev.g * exp(-uDt * 1.1) + abs(want - prev.r), 4.0), e, 1.0);
  }
`;

const FINAL_COMPOSITE_FRAG = /* glsl */ `
  precision highp float;

  uniform sampler2D uSceneTex;
  uniform sampler2D uBloomTex;
  uniform sampler2D uAnamorphicTex;
  uniform vec2 uResolution;
  uniform float uTime;
  uniform float uExposure;
  uniform float uBloomStrength;
  uniform float uAnamorphicStrength;
  uniform vec3 uAnamorphicTint;
  uniform float uUseFxaa;

  // Color grading
  uniform vec3 uShadowTint;
  uniform vec3 uHighlightTint;
  uniform float uContrast;
  uniform float uSaturation;
  uniform float uDesaturate;

  // Combat & cinematic screen FX
  uniform float uChromatic;
  uniform float uVignette;
  uniform vec3 uEdgeTint;
  uniform float uEdgeTintStrength;
  uniform vec3 uFlashColor;
  uniform float uFlashStrength;
  uniform vec2 uFlashCenter;
  uniform vec2 uShockCenter;
  uniform float uShockRadius;
  uniform float uShockStrength;
  uniform float uLetterbox;

  varying vec2 vUv;
  varying float vBrake;

  // Stephen Hill fitted ACES RRT+ODT matrix (accurate, rich highlights)
  vec3 rrtAndOdtFit(vec3 v) {
    vec3 a = v * (v + 0.0245786) - 0.000090537;
    vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081;
    return a / b;
  }

  vec3 acesFilmic(vec3 color) {
    // sRGB/Rec.709 -> AP1
    const mat3 ACESInputMat = mat3(
      0.59719, 0.07600, 0.02840,
      0.35458, 0.90834, 0.13383,
      0.04823, 0.01566, 0.83777
    );
    // AP1 -> sRGB/Rec.709
    const mat3 ACESOutputMat = mat3(
       1.60475, -0.10208, -0.00327,
      -0.53108,  1.10813, -0.07276,
      -0.07367, -0.00605,  1.07602
    );
    color = ACESInputMat * color;
    color = rrtAndOdtFit(color);
    color = ACESOutputMat * color;
    return clamp(color, 0.0, 1.0);
  }

  vec3 linearToSRGB(vec3 lin) {
    vec3 lo = lin * 12.92;
    vec3 hi = 1.055 * pow(max(lin, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055;
    return mix(lo, hi, step(vec3(0.0031308), lin));
  }

  float luma(vec3 c) {
    return dot(c, vec3(0.299, 0.587, 0.114));
  }

  vec3 sampleSceneHDR(vec2 uv) {
    vec3 c = texture2D(uSceneTex, uv).rgb;
    float s = c.r + c.g + c.b;
    float ok = step(0.0, s) * step(s, 1e5);
    return max(c * ok, vec3(0.0));
  }

  // Fast single-pass FXAA on linear HDR (active when hardware MSAA is off)
  vec3 sampleSceneAA(vec2 uv) {
    vec3 rgbM = sampleSceneHDR(uv);
    if (uUseFxaa < 0.5) return rgbM;

    vec2 px = 1.0 / uResolution;
    vec3 rgbNW = sampleSceneHDR(uv + vec2(-px.x, -px.y));
    vec3 rgbNE = sampleSceneHDR(uv + vec2( px.x, -px.y));
    vec3 rgbSW = sampleSceneHDR(uv + vec2(-px.x,  px.y));
    vec3 rgbSE = sampleSceneHDR(uv + vec2( px.x,  px.y));

    // Compress luma for HDR stability
    float lNW = luma(rgbNW / (1.0 + rgbNW));
    float lNE = luma(rgbNE / (1.0 + rgbNE));
    float lSW = luma(rgbSW / (1.0 + rgbSW));
    float lSE = luma(rgbSE / (1.0 + rgbSE));
    float lM  = luma(rgbM  / (1.0 + rgbM ));

    float lMin = min(lM, min(min(lNW, lNE), min(lSW, lSE)));
    float lMax = max(lM, max(max(lNW, lNE), max(lSW, lSE)));
    if (lMax - lMin < max(0.04, lMax * 0.12)) return rgbM;

    vec2 dir;
    dir.x = -((lNW + lNE) - (lSW + lSE));
    dir.y =  ((lNW + lSW) - (lNE + lSE));
    float dirReduce = max((lNW + lNE + lSW + lSE) * 0.03125, 0.0078125);
    float rcpDirMin = 1.0 / (min(abs(dir.x), abs(dir.y)) + dirReduce);
    dir = clamp(dir * rcpDirMin, vec2(-4.0), vec2(4.0)) * px;

    vec3 rgbA = 0.5 * (
      sampleSceneHDR(uv + dir * (1.0 / 3.0 - 0.5)) +
      sampleSceneHDR(uv + dir * (2.0 / 3.0 - 0.5))
    );
    vec3 rgbB = rgbA * 0.5 + 0.25 * (
      sampleSceneHDR(uv + dir * -0.5) +
      sampleSceneHDR(uv + dir *  0.5)
    );
    float lB = luma(rgbB / (1.0 + rgbB));
    return (lB < lMin || lB > lMax) ? rgbA : rgbB;
  }

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  void main() {
    vec2 uv = vUv;

    // 1. Screen-space radial shockwave distortion (Floor Quake / Oven Slam / Supernova)
    if (uShockStrength > 0.0005) {
      float aspect = uResolution.x / max(uResolution.y, 1.0);
      vec2 delta = uv - uShockCenter;
      vec2 scaled = vec2(delta.x * aspect, delta.y);
      float dist = length(scaled);
      float ring = exp(-pow((dist - uShockRadius) * 14.0, 2.0));
      vec2 dir = dist > 1e-4 ? (delta / dist) : vec2(0.0);
      uv += dir * ring * uShockStrength * 0.022;
      uv = clamp(uv, vec2(0.001), vec2(0.999));
    }

    // 2. Scene HDR sample + radial chromatic pulse on heavy impacts/Phase 2
    vec3 hdr;
    if (uChromatic > 0.0005) {
      vec2 fromCenter = uv - 0.5;
      float r2 = dot(fromCenter, fromCenter);
      vec2 shift = fromCenter * (uChromatic * (0.006 + 0.014 * r2));
      hdr.r = sampleSceneHDR(clamp(uv + shift, vec2(0.001), vec2(0.999))).r;
      hdr.g = sampleSceneAA(uv).g;
      hdr.b = sampleSceneHDR(clamp(uv - shift, vec2(0.001), vec2(0.999))).b;
    } else {
      hdr = sampleSceneAA(uv);
    }

    // 3. Add Dual-Kawase selective HDR bloom + subtle IMAX anamorphic horizontal lens glints
    vec3 bloom = max(texture2D(uBloomTex, uv).rgb, vec3(0.0));
    hdr += bloom * uBloomStrength;
    if (uAnamorphicStrength > 0.001) {
      vec3 streak = max(texture2D(uAnamorphicTex, uv).rgb, vec3(0.0));
      hdr += streak * uAnamorphicTint * uAnamorphicStrength;
    }

    // 4. Exposure & ACES Filmic Tone Mapping
    hdr *= uExposure * vBrake;
    // Thin neon may be white-hot. Where a large area is that bright, light on light on light, it keeps its color instead
    float peak = max(hdr.r, max(hdr.g, hdr.b));
    float area = smoothstep(0.25, 1.4, max(bloom.r, max(bloom.g, bloom.b)) * uBloomStrength);
    float roof = mix(9.0, 1.25, area);
    float knee = roof * 0.5;
    if (peak > knee) hdr *= (knee + (roof - knee) * (1.0 - exp(-(peak - knee) / (roof - knee)))) / peak;
    vec3 col = acesFilmic(hdr);

    // 5. Filmic split-tone & shadow-preserving grading (NEVER crush linear obsidian blacks!)
    float lum = luma(col);
    vec3 tint = mix(uShadowTint, uHighlightTint, smoothstep(0.08, 0.78, lum));
    col = clamp(col * tint, 0.0, 1.0);

    // Saturation + mood desaturation (Victory / Defeat / Finisher)
    float finalSat = uSaturation * (1.0 - uDesaturate);
    col = clamp(mix(vec3(luma(col)), col, finalSat), 0.0, 1.0);

    // 6. Combat edge vignette (damage crimson / overclock emerald / cinematic dark frame)
    vec2 centered = (vUv - 0.5) * vec2(1.15, 1.0);
    float edgeDist = dot(centered, centered);
    float vig = smoothstep(0.22, 0.96, edgeDist);
    col *= 1.0 - vig * uVignette;
    if (uEdgeTintStrength > 0.001) {
      col = mix(col, uEdgeTint, clamp(vig * uEdgeTintStrength, 0.0, 0.65));
    }

    // 7. Hit glow: at the place of the hit, never over the whole picture
    if (uFlashStrength > 0.0005) {
      vec2 off = (vUv - uFlashCenter) * vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
      col += uFlashColor * (1.0 - col) * (uFlashStrength * exp(-dot(off, off) * 16.0));
    }

    // 8. Linear -> sRGB, then gentle perceptual S-curve contrast (preserves deep obsidian marble & leather!)
    col = linearToSRGB(clamp(col, 0.0, 1.0));
    vec3 scurve = col * col * (3.0 - 2.0 * col);
    col = mix(col, scurve, clamp((uContrast - 1.0) * 1.8, 0.0, 0.35));
    float dither = (hash12(gl_FragCoord.xy + fract(uTime * 17.3) * 100.0) - 0.5) * (1.5 / 255.0);
    col = clamp(col + dither, 0.0, 1.0);

    // 9. Optional cinematic letterbox bars
    if (uLetterbox > 0.001) {
      float inBar = step(vUv.y, uLetterbox) + step(1.0 - uLetterbox, vUv.y);
      col *= (1.0 - clamp(inBar, 0.0, 1.0));
    }

    gl_FragColor = vec4(col, 1.0);
  }
`;

/**
 * Lightweight WorkLink Broadcast Feed Tonemapper (640x360 @ 30Hz):
 * Outputs display-referred LINEAR ACES-compressed color (no sRGB encode yet!)
 * so the 3D North Wall Jumbotron LED screen renders with TRUE contrast under
 * the main scene's ACES + linearToSRGB composite (zero double-gamma washout!).
 * 2D WorkLink canvas blits convert linear -> sRGB in BLIT_TEXTURE_FRAG.
 */
const BROADCAST_GRADE_FRAG = /* glsl */ `
  precision highp float;
  uniform sampler2D uSource;
  uniform float uExposure;
  uniform float uCutFlash;
  uniform float uPhaseBlend;
  varying vec2 vUv;
  varying float vBrake; // the live picture gives way together with the big one, so it doesn't burn out to white

  vec3 rrtAndOdtFit(vec3 v) {
    vec3 a = v * (v + 0.0245786) - 0.000090537;
    vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081;
    return a / b;
  }

  vec3 acesFilmic(vec3 color) {
    const mat3 ACESInputMat = mat3(
      0.59719, 0.07600, 0.02840,
      0.35458, 0.90834, 0.13383,
      0.04823, 0.01566, 0.83777
    );
    const mat3 ACESOutputMat = mat3(
       1.60475, -0.10208, -0.00327,
      -0.53108,  1.10813, -0.07276,
      -0.07367, -0.00605,  1.07602
    );
    return clamp(ACESOutputMat * rrtAndOdtFit(ACESInputMat * color), 0.0, 1.0);
  }

  void main() {
    vec3 hdr = max(texture2D(uSource, vUv).rgb, vec3(0.0));
    vec3 col = acesFilmic(hdr * uExposure * (vBrake > 0.0 ? min(vBrake, 1.0) : 1.0));
    // Keep linear peak gently bounded without crushing shadows (ZERO linear black-crush!)
    col = pow(clamp(col, 0.0, 1.0), vec3(1.03)) * 0.92;
    // Subtle corner framing vignette for jumbotron polish
    vec2 c = vUv - 0.5;
    col *= 1.0 - dot(c, c) * 0.22;
    // Camera-switch cut flash (white/emerald broadcast pop)
    if (uCutFlash > 0.005) {
      vec3 flashCol = mix(vec3(0.88, 0.94, 1.0), vec3(0.28, 0.95, 0.68), uPhaseBlend);
      col = mix(col, flashCol, clamp(uCutFlash * 0.65, 0.0, 0.72));
    }
    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }
`;

const BLIT_TEXTURE_FRAG = /* glsl */ `
  precision highp float;
  uniform sampler2D uSource;
  uniform float uToSRGB;
  varying vec2 vUv;

  vec3 linearToSRGB(vec3 lin) {
    vec3 lo = lin * 12.92;
    vec3 hi = 1.055 * pow(max(lin, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055;
    return mix(lo, hi, step(vec3(0.0031308), lin));
  }

  void main() {
    vec4 tex = texture2D(uSource, vUv);
    vec3 col = uToSRGB > 0.5 ? linearToSRGB(clamp(tex.rgb * 1.11, 0.0, 1.0)) : tex.rgb;
    gl_FragColor = vec4(col, tex.a);
  }
`;

// ---------------------------------------------------------------------------
// Procedural Studio HDR Environment Builder (PMREM IBL)
// ---------------------------------------------------------------------------
function buildStudioEnvironment(pmremGenerator, phase = 1) {
  const envScene = new THREE.Scene();
  const isP2 = phase === 2;

  // 1. Gradient atmospheric dome (BackSide sphere with vertex colors)
  const domeGeo = new THREE.SphereGeometry(50, 32, 20);
  const posAttr = domeGeo.attributes.position;
  const colors = new Float32Array(posAttr.count * 3);

  const zenith = isP2 ? new THREE.Color(0x071f24) : new THREE.Color(0x162238);
  const horizon = isP2 ? new THREE.Color(0x124e42) : new THREE.Color(0x2c3c54);
  const nadir = isP2 ? new THREE.Color(0x0e181d) : new THREE.Color(0x181f2a);
  const tmp = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const y = posAttr.getY(i) / 50;
    if (y >= 0) {
      tmp.copy(horizon).lerp(zenith, Math.pow(y, 0.65));
    } else {
      tmp.copy(horizon).lerp(nadir, Math.pow(-y, 0.55));
    }
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }
  domeGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const domeMat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    side: THREE.BackSide,
    toneMapped: false,
  });
  envScene.add(new THREE.Mesh(domeGeo, domeMat));

  // Helper to place HDR emissive light cards for razor-sharp leather/chrome/marble reflections
  const addLightCard = (w, h, colorHex, intensity, px, py, pz, lookX = 0, lookY = 0, lookZ = 0) => {
    const c = new THREE.Color(colorHex).multiplyScalar(intensity);
    const mat = new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, toneMapped: false });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.position.set(px, py, pz);
    mesh.lookAt(lookX, lookY, lookZ);
    envScene.add(mesh);
  };

  if (!isP2) {
    // PHASE 1: Dark Luxury Silicon Gothic Penthouse Studio
    // Overhead architectural triangular/linear skylight blades (sharp specular ribbons on leather & chrome)
    addLightCard(30, 4.2, 0xfff0d8, 4.4, 0, 26, -6, 0, 0, 0);
    addLightCard(26, 3.4, 0xdbeaff, 3.2, 0, 26, 12, 0, 0, 0);
    addLightCard(22, 3.0, 0xffe4bc, 3.2, -16, 20, -10, 0, 0, 0);

    // Warm tungsten architectural cove strips (20% warm luxury contrast across obsidian marble & leather!)
    addLightCard(28, 4.8, 0xffb56b, 3.4, 24, 7, 4, 0, 2, 0);
    addLightCard(26, 4.2, 0xe8923a, 2.9, -24, 6, 10, 0, 2, 0);
    addLightCard(22, 4.0, 0xff9848, 2.5, 0, 5, 26, 0, 2, 0);

    // Iconic Verdant Silicon emerald architectural strips (10% high-voltage accent)
    addLightCard(20, 2.6, 0x4cff1a, 3.0, 0, 8, -26, 0, 2, 0);
    addLightCard(12, 1.8, 0x28d800, 2.4, -22, 11, -14, 0, 2, 0);
    addLightCard(10, 1.5, 0x00f0a8, 1.9, 22, 13, -12, 0, 2, 0);

    // Subtle molten oven warm glint East + gold wafer specular accent
    addLightCard(8, 5, 0xff5a1f, 2.6, 26, 3.0, 0, 0, 1, 0);
    addLightCard(10, 2.0, 0xe6b84c, 2.5, 14, 18, 16, 0, 0, 0);

    // Soft slate-marble floor bounce so chrome casters & jacket underside have rich depth
    addLightCard(44, 44, 0x2a3444, 0.85, 0, -18, 0, 0, 0, 0);
  } else {
    // PHASE 2: Overclocked Singularity — Retracted Skylight Emerald Aurora Storm
    // High-voltage aurora zenith plasma ribbons
    addLightCard(34, 4.5, 0x00f0a8, 6.0, 0, 25, -4, 0, 0, 0);
    addLightCard(30, 3.6, 0x4cff1a, 5.2, -12, 23, 10, 0, 0, 0);
    addLightCard(28, 3.2, 0x38e4ff, 4.4, 14, 22, -10, 0, 0, 0);

    // Dramatic horizon energy bands for 6-wing GPU heatsink & copper heatpipe gleam
    addLightCard(26, 3.0, 0x4cff1a, 4.0, 0, 7, -25, 0, 2, 0);
    addLightCard(24, 2.6, 0x00f0a8, 3.6, 25, 8, 2, 0, 2, 0);
    addLightCard(24, 2.6, 0x2de0ff, 3.2, -25, 8, 2, 0, 2, 0);

    // Iridescent wafer-gold counterpoint bars (makes wafer-halberd & copper heatpipes pop!)
    addLightCard(18, 2.4, 0xe6b84c, 3.4, 0, 5, 25, 0, 2, 0);
    addLightCard(12, 2.2, 0xffb84d, 2.8, 18, 14, 16, 0, 0, 0);

    // Glowing emerald floor circuit bounce
    addLightCard(40, 40, 0x104030, 1.15, 0, -18, 0, 0, 0, 0);
  }

  const renderTarget = pmremGenerator.fromScene(envScene, 0.035);

  // Clean up temporary geometry/materials immediately
  envScene.traverse((obj) => {
    if (obj.isMesh) {
      obj.geometry.dispose();
      obj.material.dispose();
    }
  });

  return renderTarget;
}

// ---------------------------------------------------------------------------
// Zero-GC InstancedMesh Pool (for VFX, projectiles, debris, arena props)
// ---------------------------------------------------------------------------
export class InstancedPool {
  /**
   * @param {THREE.BufferGeometry} geometry
   * @param {THREE.Material} material
   * @param {number} maxCount
   * @param {{ castShadow?: boolean, receiveShadow?: boolean, ringBuffer?: boolean, frustumCulled?: boolean, name?: string }} [options]
   */
  constructor(geometry, material, maxCount, options = {}) {
    this.maxCount = Math.max(1, maxCount | 0);
    this.ringBuffer = !!options.ringBuffer;
    this.mesh = new THREE.InstancedMesh(geometry, material, this.maxCount);
    this.mesh.name = options.name || 'InstancedPool';
    this.mesh.castShadow = !!options.castShadow;
    this.mesh.receiveShadow = !!options.receiveShadow;
    this.mesh.frustumCulled = options.frustumCulled ?? false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    this._active = new Uint8Array(this.maxCount);
    this._freeList = new Int32Array(this.maxCount);
    this._freeCount = this.maxCount;
    for (let i = 0; i < this.maxCount; i++) {
      this._freeList[i] = this.maxCount - 1 - i;
    }
    this._ringCursor = 0;
    this._highWater = 0;
    this._matrixDirty = false;
    this._colorDirty = false;

    // Hide all slots initially (scale 0)
    _m1.makeScale(0, 0, 0);
    for (let i = 0; i < this.maxCount; i++) {
      this.mesh.setMatrixAt(i, _m1);
    }
    this.mesh.count = 0;
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  /** Allocate a slot index (returns -1 if full and ringBuffer is false). */
  allocate() {
    if (this._freeCount > 0) {
      const id = this._freeList[--this._freeCount];
      this._active[id] = 1;
      if (id + 1 > this._highWater) {
        this._highWater = id + 1;
        this.mesh.count = this._highWater;
      }
      return id;
    }
    if (this.ringBuffer) {
      const id = this._ringCursor;
      this._ringCursor = (this._ringCursor + 1) % this.maxCount;
      this._active[id] = 1;
      this._highWater = this.maxCount;
      this.mesh.count = this.maxCount;
      return id;
    }
    return -1;
  }

  /** Release a slot and collapse its transform to zero scale. */
  free(id) {
    if (id < 0 || id >= this.maxCount || !this._active[id]) return;
    this._active[id] = 0;
    this._freeList[this._freeCount++] = id;
    _m1.makeScale(0, 0, 0);
    this.mesh.setMatrixAt(id, _m1);
    this._matrixDirty = true;

    while (this._highWater > 0 && !this._active[this._highWater - 1]) {
      this._highWater--;
    }
    this.mesh.count = this._highWater;
  }

  /** Set instance transform with Vector3/Quaternion/Vector3 (zero allocations). */
  setTransform(id, position, quaternion, scale) {
    if (id < 0 || id >= this.maxCount) return;
    _m1.compose(position, quaternion, scale);
    this.mesh.setMatrixAt(id, _m1);
    this._matrixDirty = true;
  }

  /** Set instance transform using raw numbers & Euler angles (zero allocations). */
  setTransformEuler(id, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
    if (id < 0 || id >= this.maxCount) return;
    _v1.set(x, y, z);
    _e1.set(rx, ry, rz);
    _q1.setFromEuler(_e1);
    _v2.set(sx, sy, sz);
    _m1.compose(_v1, _q1, _v2);
    this.mesh.setMatrixAt(id, _m1);
    this._matrixDirty = true;
  }

  /** Set instance transform directly from a Matrix4. */
  setMatrix(id, matrix4) {
    if (id < 0 || id >= this.maxCount) return;
    this.mesh.setMatrixAt(id, matrix4);
    this._matrixDirty = true;
  }

  /** Set per-instance color (THREE.Color or hex number). */
  setColor(id, colorOrHex) {
    if (id < 0 || id >= this.maxCount) return;
    if (typeof colorOrHex === 'number') {
      _c1.setHex(colorOrHex);
      this.mesh.setColorAt(id, _c1);
    } else {
      this.mesh.setColorAt(id, colorOrHex);
    }
    this._colorDirty = true;
  }

  /** Upload dirty buffers to GPU. Call once per frame after updates. */
  commit() {
    if (this._matrixDirty) {
      this.mesh.instanceMatrix.needsUpdate = true;
      this._matrixDirty = false;
    }
    if (this._colorDirty && this.mesh.instanceColor) {
      this.mesh.instanceColor.needsUpdate = true;
      this._colorDirty = false;
    }
  }

  /** Clear all active instances. */
  clear() {
    _m1.makeScale(0, 0, 0);
    for (let i = 0; i < this._highWater; i++) {
      this._active[i] = 0;
      this.mesh.setMatrixAt(i, _m1);
    }
    for (let i = 0; i < this.maxCount; i++) {
      this._freeList[i] = this.maxCount - 1 - i;
    }
    this._freeCount = this.maxCount;
    this._highWater = 0;
    this._ringCursor = 0;
    this.mesh.count = 0;
    this.mesh.instanceMatrix.needsUpdate = true;
    this._matrixDirty = false;
  }

  get activeCount() {
    return this.maxCount - this._freeCount;
  }

  dispose(disposeGeoMat = false) {
    if (this.mesh.parent) this.mesh.parent.remove(this.mesh);
    if (disposeGeoMat) {
      this.mesh.geometry?.dispose();
      if (Array.isArray(this.mesh.material)) {
        this.mesh.material.forEach((m) => m.dispose());
      } else {
        this.mesh.material?.dispose();
      }
    }
    this.mesh.dispose();
  }
}

/**
 * Helper to collapse an array of static transforms into 1 draw call.
 * @param {THREE.BufferGeometry} geometry
 * @param {THREE.Material} material
 * @param {Array<{ position?: number[]|THREE.Vector3, rotation?: number[]|THREE.Euler, scale?: number|number[]|THREE.Vector3, color?: number|THREE.Color }>} items
 * @param {{ castShadow?: boolean, receiveShadow?: boolean, name?: string }} [options]
 */
export function createStaticInstancedBatch(geometry, material, items, options = {}) {
  const count = items.length;
  const mesh = new THREE.InstancedMesh(geometry, material, Math.max(1, count));
  mesh.name = options.name || 'StaticInstancedBatch';
  mesh.castShadow = !!options.castShadow;
  mesh.receiveShadow = !!options.receiveShadow;
  mesh.count = count;

  let hasColors = false;
  for (let i = 0; i < count; i++) {
    const item = items[i];
    if (Array.isArray(item.position)) {
      _v1.set(item.position[0] || 0, item.position[1] || 0, item.position[2] || 0);
    } else if (item.position) {
      _v1.copy(item.position);
    } else {
      _v1.set(0, 0, 0);
    }

    if (Array.isArray(item.rotation)) {
      _e1.set(item.rotation[0] || 0, item.rotation[1] || 0, item.rotation[2] || 0);
      _q1.setFromEuler(_e1);
    } else if (item.rotation?.isQuaternion) {
      _q1.copy(item.rotation);
    } else if (item.rotation) {
      _q1.setFromEuler(item.rotation);
    } else {
      _q1.identity();
    }

    if (typeof item.scale === 'number') {
      _v2.set(item.scale, item.scale, item.scale);
    } else if (Array.isArray(item.scale)) {
      _v2.set(item.scale[0] ?? 1, item.scale[1] ?? 1, item.scale[2] ?? 1);
    } else if (item.scale) {
      _v2.copy(item.scale);
    } else {
      _v2.set(1, 1, 1);
    }

    _m1.compose(_v1, _q1, _v2);
    mesh.setMatrixAt(i, _m1);

    if (item.color !== undefined) {
      hasColors = true;
      if (typeof item.color === 'number') {
        _c1.setHex(item.color);
        mesh.setColorAt(i, _c1);
      } else {
        mesh.setColorAt(i, item.color);
      }
    }
  }

  mesh.instanceMatrix.needsUpdate = true;
  if (hasColors && mesh.instanceColor) {
    mesh.instanceColor.needsUpdate = true;
  }
  mesh.computeBoundingSphere();
  return mesh;
}

/**
 * Cheap procedural radial contact shadow decal to ground Boss, Chair, Employees & props.
 */
export function createContactShadowMesh(radius = 1.1, opacity = 0.55) {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0.0, `rgba(0, 0, 0, ${opacity})`);
  grad.addColorStop(0.45, `rgba(0, 0, 0, ${opacity * 0.55})`);
  grad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.015;
  mesh.renderOrder = 1;
  mesh.name = 'ContactShadow';
  return mesh;
}

// ---------------------------------------------------------------------------
// GameRenderer — Main AAA WebGL2 Renderer
// ---------------------------------------------------------------------------
export class GameRenderer {
  /**
   * @param {HTMLCanvasElement|HTMLElement} [canvasOrContainer]
   * @param {object} [options]
   */
  constructor(canvasOrContainer = null, options = {}) {
    this.options = options;
    this.hasBaseRendererLights = true; // Signals @74 materials.js to skip duplicate hero shadow key & PMREM
    this.disposed = false;
    this.contextLost = false;

    // Resolve or create canvas
    let canvas = null;
    if (canvasOrContainer && canvasOrContainer.tagName === 'CANVAS') {
      canvas = canvasOrContainer;
    } else {
      canvas = document.createElement('canvas');
      canvas.style.display = 'block';
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      if (canvasOrContainer && typeof canvasOrContainer.appendChild === 'function') {
        canvasOrContainer.appendChild(canvas);
      }
    }
    this.canvas = canvas;

    // Create Three.js WebGL2 renderer
    this.webgl = new THREE.WebGLRenderer({
      canvas,
      antialias: false, // Handled by HDR MSAA render target or FXAA pass
      powerPreference: 'high-performance',
      alpha: false,
      stencil: false,
      depth: true,
      preserveDrawingBuffer: options.preserveDrawingBuffer ?? false, // true costs a full-screen copy per picture; Photo Mode draws a fresh one before it captures
    });
    // Backwards-compatible aliases
    this.renderer = this.webgl;
    this.domElement = this.webgl.domElement;

    this.gl = this.webgl.getContext();
    this.isWebGL2 = this.webgl.capabilities.isWebGL2;
    this.isSoftwareRenderer = this._detectSoftwareRenderer();

    // DPR cap: 1.0 native 1920x1080 by default (cuts laptop fill-rate 2.25x vs 2880x1620 @ 1.5 DPR per S1 P0 #4!)
    this.maxDpr = options.maxDpr ?? 1.0;
    this.dpr = Math.min(window.devicePixelRatio || 1, this.maxDpr);

    // Base renderer configuration (fallback & direct-render parity)
    this.webgl.setPixelRatio(this.dpr);
    this.webgl.outputColorSpace = THREE.SRGBColorSpace;
    this.webgl.toneMapping = THREE.ACESFilmicToneMapping;
    this.webgl.toneMappingExposure = PHASE1_CONFIG.exposure;
    this.webgl.shadowMap.enabled = options.shadows !== false;
    this.webgl.shadowMap.type = THREE.PCFSoftShadowMap;
    this.webgl.info.autoReset = false;
    // Asking the driver for the build log makes the picture wait for every single program
    this.webgl.debug.checkShaderErrors = false;
    // Things that share a graphics program are drawn one after the other: switching programs also sends every light again
    const props = this.webgl.properties;
    const programOf = (m) => m._programId || (m._programId = props.get(m).currentProgram?.id || 0);
    this.webgl.setOpaqueSort(
      (a, b) =>
        a.groupOrder - b.groupOrder ||
        a.renderOrder - b.renderOrder ||
        programOf(a.material) - programOf(b.material) ||
        a.material.id - b.material.id ||
        a.z - b.z ||
        a.id - b.id
    );

    // Capabilities probe for safe HDR HalfFloat & MSAA targets
    const hasHalfFloatRender =
      this.isWebGL2 &&
      (this.webgl.extensions.has('EXT_color_buffer_float') ||
        this.webgl.extensions.has('EXT_color_buffer_half_float'));
    this.hdrType = hasHalfFloatRender ? THREE.HalfFloatType : THREE.UnsignedByteType;
    const maxSamples = this.isWebGL2 ? (this.gl.getParameter(this.gl.MAX_SAMPLES) || 0) : 0;
    // On software renderers, MSAA on HalfFloat can be slow/quirky; use crisp FXAA pass instead
    this.msaaSamples = (!this.isSoftwareRenderer && hasHalfFloatRender && maxSamples >= 4) ? 4 : 0;

    // Viewport dimensions
    const initW = options.width || canvas.clientWidth || window.innerWidth || 1920;
    const initH = options.height || canvas.clientHeight || window.innerHeight || 1080;
    this.width = Math.max(1, initW | 0);
    this.height = Math.max(1, initH | 0);
    this.webgl.setSize(this.width, this.height, false);

    // Pre-bake Studio HDR PMREM Environment Maps (Phase 1 & Phase 2)
    this.pmremGenerator = new THREE.PMREMGenerator(this.webgl);
    this.pmremGenerator.compileEquirectangularShader();
    this.envRT_P1 = buildStudioEnvironment(this.pmremGenerator, 1);
    this.envRT_P2 = buildStudioEnvironment(this.pmremGenerator, 2);
    this.envMapP1 = this.envRT_P1.texture;
    this.envMapP2 = this.envRT_P2.texture;
    this.pmremGenerator.dispose();

    // Post-processing state & passes
    this.postEnabled = options.postProcessing !== false;
    this.bloomEnabled = options.bloom !== false;
    this._fsGeo = createFullscreenTriangleGeometry();
    this._fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this._fsScene = new THREE.Scene();
    this._fsQuad = new THREE.Mesh(this._fsGeo, null);
    this._fsQuad.frustumCulled = false;
    this._fsScene.add(this._fsQuad);

    this._initPostMaterials();
    this._createRenderTargets(this.width, this.height);

    // Dual-camera WorkLink Broadcast Target (16:9 @ 15-20Hz with shadowMap.autoUpdate=false per S1/S97 P0!)
    this.broadcastWidth = options.broadcastWidth || 512;
    this.broadcastHeight = options.broadcastHeight || 288;
    this.broadcastInterval = options.broadcastInterval || (this.isSoftwareRenderer ? 6 : 4);
    this._frameCounter = 0;
    this._autoOptimizeShadows = options.autoOptimizeShadows !== false;
    this._lastShadowOptSceneCount = -1;
    this._broadcastFrameReady = false;
    this._broadcastUpdates = 0;
    this._broadcastCanvas = null;
    this._broadcastCanvasCtx = null;
    this._broadcastReadBuf = null;
    this._broadcastReadCanvas = null;
    this._broadcastReadCtx = null;
    this._broadcastSrgbTarget = null;
    this._vfxRef = null;
    this._planarReflection = null;
    this._jumbotronRect = null;
    this._jumbotronElement = null;
    this._broadcastExcludeObjects = [];
    this._onBeforeBroadcast = null;
    this._onAfterBroadcast = null;
    this._lastMainCamera = null;
    this._eventUnsubs = [];
    this._initBroadcastTargets();

    // Lighting & mood state
    this.scene = null;
    this.lights = null;
    this._impactLights = [];
    this.phase = 1;
    this.phaseBlend = 0;       // Current smoothed 0 (P1) -> 1 (P2)
    this.targetPhaseBlend = 0; // Target 0..1
    this.officeEmptying = 0;   // 0 (full) -> 1 (alone in dark office)
    this.lightingPreset = 'p1';
    this._presetCurrent = { ...PRESET_OVERRIDES.p1 };
    this._presetTarget = { ...PRESET_OVERRIDES.p1 };

    // Combat & cinematic screen FX state
    this._time = 0;
    this._realDt = 1 / 60;
    this._vfxFlashSeen = 0;
    this._fx = {
      flashStrength: 0,
      flashTarget: 0,
      flashDecay: 6.0,
      flashAt: -10, // when the last hit glow began
      flashPeak: 0,
      flashColor: new THREE.Color(0xffffff),
      flashCenter: new THREE.Vector2(0.5, 0.5),
      chromaticShown: 0,
      edgeTintShown: 0,
      exposureShown: 0,
      vignetteShown: 0,
      chromatic: 0,
      chromaticDecay: 5.5,
      edgeTint: new THREE.Color(0xff2a4b),
      edgeTintStrength: 0,
      edgeTintDecay: 3.0,
      shockCenter: new THREE.Vector2(0.5, 0.5),
      shockRadius: 0,
      shockSpeed: 1.65,
      shockStrength: 0,
      shockDecay: 2.2,
      exposureBoost: 0,
      exposureBoostDecay: 4.0,
      letterboxOverride: null,
      desaturateOverride: null,
      bossLowHpPulse: 0,
    };

    // Performance telemetry
    this._stats = {
      drawCalls: 0,
      triangles: 0,
      mainDrawCalls: 0,
      mainTriangles: 0,
      geometries: 0,
      textures: 0,
      programs: 0,
      jsMs: 0,
      broadcastUpdates: 0,
      isSoftwareRenderer: this.isSoftwareRenderer,
      msaaSamples: this.msaaSamples,
      hdrEnabled: this.hdrType === THREE.HalfFloatType,
    };

    // Context lost/restored safety handlers
    this._onContextLost = (e) => {
      e.preventDefault();
      this.contextLost = true;
    };
    this._onContextRestored = () => {
      this.contextLost = false;
      this._createRenderTargets(this.width, this.height);
      this._initBrakeTargets();
      this._initBroadcastTargets();
      // What was drawn into textures is gone: bake the studio reflections again
      const pmrem = new THREE.PMREMGenerator(this.webgl);
      const wasP2 = this.scene?.environment === this.envMapP2;
      this.envRT_P1?.dispose();
      this.envRT_P2?.dispose();
      this.envRT_P1 = buildStudioEnvironment(pmrem, 1);
      this.envRT_P2 = buildStudioEnvironment(pmrem, 2);
      this.envMapP1 = this.envRT_P1.texture;
      this.envMapP2 = this.envRT_P2.texture;
      pmrem.dispose();
      if (this.scene) this.scene.environment = wasP2 ? this.envMapP2 : this.envMapP1;
    };
    this.canvas.addEventListener('webglcontextlost', this._onContextLost, false);
    this.canvas.addEventListener('webglcontextrestored', this._onContextRestored, false);
  }

  _detectSoftwareRenderer() {
    try {
      const dbg = this.gl.getExtension('WEBGL_debug_renderer_info');
      if (dbg) {
        const str = String(this.gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
        if (/swiftshader|llvmpipe|software|mesa offscreen|angle.*warp/i.test(str)) {
          return true;
        }
      }
    } catch (_) {
      // Ignore restricted renderer string
    }
    return false;
  }

  _initPostMaterials() {
    this._prefilterMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: BLOOM_PREFILTER_FRAG,
      uniforms: {
        uSource: { value: null },
        uTexelSize: { value: new THREE.Vector2(1 / 1920, 1 / 1080) },
        uThreshold: { value: PHASE1_CONFIG.bloomThreshold },
        uKnee: { value: PHASE1_CONFIG.bloomKnee },
      },
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });

    this._downsampleMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: BLOOM_DOWNSAMPLE_FRAG,
      uniforms: {
        uSource: { value: null },
        uTexelSize: { value: new THREE.Vector2(1 / 960, 1 / 540) },
      },
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });

    this._upsampleMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: BLOOM_UPSAMPLE_FRAG,
      uniforms: {
        uLowTex: { value: null },
        uHighTex: { value: null },
        uLowTexelSize: { value: new THREE.Vector2(1 / 480, 1 / 270) },
        uRadius: { value: 1.0 },
      },
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });

    this._anamorphicMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: ANAMORPHIC_STREAK_FRAG,
      uniforms: {
        uSource: { value: null },
        uTexelSize: { value: new THREE.Vector2(1 / 240, 1 / 135) },
        uStep: { value: 2.0 },
        uThreshold: { value: 0.75 },
      },
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });

    this._brakeMeterMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: BRAKE_METER_FRAG,
      uniforms: {
        uSceneTex: { value: null },
        uBloomTex: { value: null },
        uExposure: { value: 1 },
        uBloomStrength: { value: 0 },
        uContrast: { value: 1 },
        uStepsA: { value: new THREE.Vector4(...BRAKE_STEPS.slice(0, 4)) },
        uStepsB: { value: new THREE.Vector4(...BRAKE_STEPS.slice(4)) },
      },
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
    this._brakeStateMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: BRAKE_STATE_FRAG,
      uniforms: {
        uMeter: { value: null },
        uPrev: { value: null },
        uDt: { value: 1 / 60 },
        uReset: { value: 1 },
        uSteps: { value: BRAKE_STEPS.slice() },
      },
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
    this._initBrakeTargets();

    this._compositeMat = new THREE.ShaderMaterial({
      vertexShader: COMPOSITE_VERT,
      fragmentShader: FINAL_COMPOSITE_FRAG,
      uniforms: {
        uSceneTex: { value: null },
        uBloomTex: { value: null },
        uAnamorphicTex: { value: null },
        uResolution: { value: new THREE.Vector2(1920, 1080) },
        uTime: { value: 0 },
        uExposure: { value: PHASE1_CONFIG.exposure },
        uBloomStrength: { value: PHASE1_CONFIG.bloomStrength },
        uAnamorphicStrength: { value: PHASE1_CONFIG.anamorphicStrength },
        uAnamorphicTint: { value: PHASE1_CONFIG.anamorphicTint.clone() },
        uUseFxaa: { value: this.msaaSamples === 0 ? 1.0 : 0.0 },
        uShadowTint: { value: PHASE1_CONFIG.gradeShadowTint.clone() },
        uHighlightTint: { value: PHASE1_CONFIG.gradeHighlightTint.clone() },
        uContrast: { value: PHASE1_CONFIG.gradeContrast },
        uSaturation: { value: PHASE1_CONFIG.gradeSaturation },
        uDesaturate: { value: 0.0 },
        uChromatic: { value: 0.0 },
        uVignette: { value: PHASE1_CONFIG.vignetteStrength },
        uEdgeTint: { value: new THREE.Color(0xff2a4b) },
        uEdgeTintStrength: { value: 0.0 },
        uFlashColor: { value: new THREE.Color(0xffffff) },
        uFlashStrength: { value: 0.0 },
        uFlashCenter: { value: new THREE.Vector2(0.5, 0.5) },
        uBrakeTex: { value: this._brakeState[0].texture },
        uShockCenter: { value: new THREE.Vector2(0.5, 0.5) },
        uShockRadius: { value: 0.0 },
        uShockStrength: { value: 0.0 },
        uLetterbox: { value: 0.0 },
      },
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });

    this._broadcastGradeMat = new THREE.ShaderMaterial({
      vertexShader: COMPOSITE_VERT,
      fragmentShader: BROADCAST_GRADE_FRAG,
      uniforms: {
        uSource: { value: null },
        uBrakeTex: { value: this._brakeState[0].texture },
        uExposure: { value: PHASE1_CONFIG.exposure },
        uCutFlash: { value: 0.0 },
        uPhaseBlend: { value: 0.0 },
      },
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });

    this._blitMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: BLIT_TEXTURE_FRAG,
      uniforms: {
        uSource: { value: null },
        uToSRGB: { value: 1.0 },
      },
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
  }

  /** Independent of the picture's size, so they outlive a change of sharpness. */
  _initBrakeTargets() {
    this._brakeMeter?.dispose();
    this._brakeState?.forEach((rt) => rt.dispose());
    const make = (w, h, type, filter) => {
      const rt = new THREE.WebGLRenderTarget(w, h, {
        type,
        format: THREE.RGBAFormat,
        minFilter: filter,
        magFilter: filter,
        depthBuffer: false,
        stencilBuffer: false,
      });
      rt.texture.colorSpace = THREE.LinearSRGBColorSpace;
      rt.texture.generateMipmaps = false;
      return rt;
    };
    const exact = this.webgl.extensions.has('EXT_color_buffer_float') ? THREE.FloatType : this.hdrType;
    this._brakeMeter = make(64, 18, this.hdrType, THREE.LinearFilter);
    this._brakeState = [make(1, 1, exact, THREE.NearestFilter), make(1, 1, exact, THREE.NearestFilter)];
    this._brakeReset = true;
  }

  /** The whole picture never jumps: measure it, then decide how far the exposure has to give way (see the shaders). */
  _runBrake(bloomTex, dt) {
    const webgl = this.webgl;
    const cu = this._compositeMat.uniforms;
    const mu = this._brakeMeterMat.uniforms;
    mu.uSceneTex.value = this._hdrTarget.texture;
    mu.uBloomTex.value = bloomTex;
    mu.uExposure.value = cu.uExposure.value;
    mu.uBloomStrength.value = cu.uBloomStrength.value;
    mu.uContrast.value = cu.uContrast.value;
    this._fsQuad.material = this._brakeMeterMat;
    webgl.setRenderTarget(this._brakeMeter);
    webgl.render(this._fsScene, this._fsCam);

    const [prev, next] = this._brakeState;
    const su = this._brakeStateMat.uniforms;
    su.uMeter.value = this._brakeMeter.texture;
    su.uPrev.value = prev.texture;
    su.uDt.value = dt;
    su.uReset.value = this._brakeReset ? 1 : 0;
    this._brakeReset = false;
    this._fsQuad.material = this._brakeStateMat;
    webgl.setRenderTarget(next);
    webgl.render(this._fsScene, this._fsCam);
    this._brakeState = [next, prev];
    cu.uBrakeTex.value = next.texture;
    this._broadcastGradeMat.uniforms.uBrakeTex.value = next.texture;
  }

  _disposeRenderTargets() {
    if (this._hdrTarget) {
      this._hdrTarget.dispose();
      this._hdrTarget = null;
    }
    if (this._bloomDown) {
      this._bloomDown.forEach((rt) => rt.dispose());
      this._bloomDown = [];
    }
    if (this._bloomUp) {
      this._bloomUp.forEach((rt) => rt.dispose());
      this._bloomUp = [];
    }
    if (this._anamorphicA) {
      this._anamorphicA.dispose();
      this._anamorphicA = null;
    }
    if (this._anamorphicB) {
      this._anamorphicB.dispose();
      this._anamorphicB = null;
    }
  }

  _createRenderTargets(width, height) {
    this._disposeRenderTargets();

    const scale = this.dpr * (this.renderScale || 1);
    const rtW = Math.max(2, Math.round(width * scale));
    const rtH = Math.max(2, Math.round(height * scale));
    this.renderWidth = rtW;
    this.renderHeight = rtH;

    // Main HDR scene target
    this._hdrTarget = new THREE.WebGLRenderTarget(rtW, rtH, {
      type: this.hdrType,
      format: THREE.RGBAFormat,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: true,
      stencilBuffer: false,
      samples: this.msaaSamples,
      resolveDepthBuffer: false, // nobody reads the depth afterwards, so it needn't be merged and stored
    });
    this._hdrTarget.texture.colorSpace = THREE.LinearSRGBColorSpace;

    // 5-level Dual-Kawase / CoD:AW mip chain (1/2 -> 1/4 -> 1/8 -> 1/16 -> 1/32)
    const mipCount = 5;
    this._bloomDown = [];
    this._bloomUp = [];
    let mw = rtW;
    let mh = rtH;
    for (let i = 0; i < mipCount; i++) {
      mw = Math.max(2, mw >> 1);
      mh = Math.max(2, mh >> 1);
      const down = new THREE.WebGLRenderTarget(mw, mh, {
        type: this.hdrType,
        format: THREE.RGBAFormat,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        depthBuffer: false,
        stencilBuffer: false,
      });
      down.texture.colorSpace = THREE.LinearSRGBColorSpace;
      this._bloomDown.push(down);

      // Separate upsample targets (skip deepest level, which feeds first upsample)
      if (i < mipCount - 1) {
        const up = new THREE.WebGLRenderTarget(mw, mh, {
          type: this.hdrType,
          format: THREE.RGBAFormat,
          minFilter: THREE.LinearFilter,
          magFilter: THREE.LinearFilter,
          depthBuffer: false,
          stencilBuffer: false,
        });
        up.texture.colorSpace = THREE.LinearSRGBColorSpace;
        this._bloomUp.push(up);
      }
    }

    // 1/8-res ping-pong targets for Anamorphic Horizontal Cinema Lens-Flare Streaks
    const aw = Math.max(2, rtW >> 3);
    const ah = Math.max(2, rtH >> 3);
    this._anamorphicA = new THREE.WebGLRenderTarget(aw, ah, {
      type: this.hdrType,
      format: THREE.RGBAFormat,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
      stencilBuffer: false,
    });
    this._anamorphicA.texture.colorSpace = THREE.LinearSRGBColorSpace;
    this._anamorphicB = new THREE.WebGLRenderTarget(aw, ah, {
      type: this.hdrType,
      format: THREE.RGBAFormat,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
      stencilBuffer: false,
    });
    this._anamorphicB.texture.colorSpace = THREE.LinearSRGBColorSpace;

    this._compositeMat.uniforms.uResolution.value.set(rtW, rtH);
  }

  _initBroadcastTargets() {
    if (this._broadcastRawTarget) this._broadcastRawTarget.dispose();
    if (this._broadcastDisplayTarget) this._broadcastDisplayTarget.dispose();

    const bw = this.broadcastWidth;
    const bh = this.broadcastHeight;

    this._broadcastRawTarget = new THREE.WebGLRenderTarget(bw, bh, {
      type: this.hdrType,
      format: THREE.RGBAFormat,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: true,
      stencilBuffer: false,
    });
    this._broadcastRawTarget.texture.colorSpace = THREE.LinearSRGBColorSpace;

    // Linear display-referred broadcast texture for 3D North Jumbotron LED wall (avoids double-gamma!)
    this._broadcastDisplayTarget = new THREE.WebGLRenderTarget(bw, bh, {
      type: this.hdrType,
      format: THREE.RGBAFormat,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
      stencilBuffer: false,
    });
    this._broadcastDisplayTarget.texture.colorSpace = THREE.LinearSRGBColorSpace;
    this._broadcastDisplayTarget.texture.generateMipmaps = false;
    if (this._broadcastSrgbTarget) {
      this._broadcastSrgbTarget.dispose();
      this._broadcastSrgbTarget = null;
    }
    this._broadcastFrameReady = false;
  }

  // -------------------------------------------------------------------------
  // Environment Map & Cinematic Lighting Rig
  // -------------------------------------------------------------------------

  /** Returns pre-baked studio HDR PMREM environment texture for phase 1 or 2. */
  getEnvMap(phase = this.phase) {
    return phase === 2 ? this.envMapP2 : this.envMapP1;
  }

  /** Apply studio HDR PMREM environment + fog to a Three.js scene. */
  applyEnvironment(scene, phase = this.phase) {
    if (!scene) return;
    this.scene = scene;
    const isP2 = phase === 2;
    scene.environment = isP2 ? this.envMapP2 : this.envMapP1;
    if ('environmentIntensity' in scene) {
      scene.environmentIntensity = isP2 ? PHASE2_CONFIG.envIntensity : PHASE1_CONFIG.envIntensity;
    }
    if (!scene.fog) {
      scene.fog = new THREE.FogExp2(
        isP2 ? PHASE2_CONFIG.fogColor.getHex() : PHASE1_CONFIG.fogColor.getHex(),
        isP2 ? PHASE2_CONFIG.fogDensity : PHASE1_CONFIG.fogDensity
      );
    }
    if (!scene.background) {
      scene.background = new THREE.Color(0x06080d);
    }
  }

  /**
   * Attaches the core AAA lighting rig to `scene`:
   * - 2048x2048 PCFSoft shadow-casting Key Light fitted tightly to the 24m Penthouse
   * - Camera-tracked Hero Rim Light (carves Jett's black leather & silver hair off obsidian floor!)
   * - Warm/Gold Counter-Rim Light
   * - Architectural Hemisphere Fill
   * - Boss Under-Chair / Seraph Aura PointLight
   * - 4-slot pooled Dynamic Impact PointLights (zero GC for explosions/lasers/slams)
   */
  setupLighting(scene, options = {}) {
    if (!scene) return null;
    this.scene = scene;
    this.applyEnvironment(scene, this.phase);

    // Avoid duplicate rig if called twice on same scene
    if (this.lights && this.lights.group.parent === scene) {
      return this.lights;
    }

    const group = new THREE.Group();
    group.name = 'CoreRendererLightingRig';

    // 1. Primary Shadow-Casting Key Light
    const keyLight = new THREE.DirectionalLight(
      PHASE1_CONFIG.keyColor.getHex(),
      PHASE1_CONFIG.keyIntensity
    );
    keyLight.name = 'HeroKeyLight';
    keyLight.position.set(11, 24, 10);
    keyLight.target.position.set(0, 0, 0);
    keyLight.castShadow = options.shadows !== false;
    const shadowSize = options.shadowMapSize || (this.isSoftwareRenderer ? 1024 : 2048);
    keyLight.shadow.mapSize.set(shadowSize, shadowSize);
    keyLight.shadow.camera.near = 2.0;
    keyLight.shadow.camera.far = 68.0;
    const frustum = options.shadowFrustum || 25.0;
    keyLight.shadow.camera.left = -frustum;
    keyLight.shadow.camera.right = frustum;
    keyLight.shadow.camera.top = frustum;
    keyLight.shadow.camera.bottom = -frustum;
    keyLight.shadow.bias = -0.00045;
    keyLight.shadow.normalBias = 0.022;
    keyLight.shadow.radius = 2.5;
    group.add(keyLight);
    group.add(keyLight.target);

    // 2. Dynamic Focused Hero Silhouette Rim SpotLight (tracks behind Boss relative to main camera!)
    // Using a tight SpotLight instead of a grazing DirectionalLight carves Jett's quilted black leather
    // shoulders & silver hair cleanly off the dark penthouse WITHOUT smearing a specular glare blob across the floor!
    const rimLight = new THREE.SpotLight(
      PHASE1_CONFIG.rimColor.getHex(),
      PHASE1_CONFIG.rimIntensity,
      22.0,
      Math.PI / 5.4,
      0.84,
      1.35
    );
    rimLight.name = 'HeroRimLight';
    rimLight.position.set(-4, 7.5, -12);
    rimLight.target.position.set(0, 1.45, -6);
    group.add(rimLight);
    group.add(rimLight.target);

    // 3. Warm Luxury Architectural Counter-Fill (high angle avoids grazing floor glare while giving warm 20% contrast!)
    const backRimLight = new THREE.DirectionalLight(
      PHASE1_CONFIG.backRimColor.getHex(),
      PHASE1_CONFIG.backRimIntensity
    );
    backRimLight.name = 'CounterRimLight';
    backRimLight.position.set(-14, 22, 14);
    backRimLight.target.position.set(0, 0.8, 0);
    group.add(backRimLight);
    group.add(backRimLight.target);

    // 4. Hemisphere Architectural Fill
    const hemiLight = new THREE.HemisphereLight(
      PHASE1_CONFIG.hemiSky.getHex(),
      PHASE1_CONFIG.hemiGround.getHex(),
      PHASE1_CONFIG.hemiIntensity
    );
    hemiLight.name = 'PenthouseHemiFill';
    group.add(hemiLight);

    // 5. Dynamic Boss Aura Light (under-chair emerald glint in P1 -> Seraph core in P2)
    const bossAuraLight = new THREE.PointLight(
      PHASE1_CONFIG.bossAuraColor.getHex(),
      PHASE1_CONFIG.bossAuraIntensity,
      PHASE1_CONFIG.bossAuraDistance,
      1.6
    );
    markRigLight(bossAuraLight);
    bossAuraLight.name = 'BossAuraLight';
    bossAuraLight.position.set(0, 1.2, -6);
    group.add(bossAuraLight);

    // 6. Pooled Dynamic Impact Lights (4 reusable point lights for explosions/slams/lasers)
    this._impactLights = [];
    for (let i = 0; i < 4; i++) {
      const pl = new THREE.PointLight(0x4cff1a, 0, 16, 1.7);
      pl.name = `ImpactLight_${i}`;
      pl.visible = false;
      group.add(pl);
      this._impactLights.push({
        light: pl,
        age: 1,
        duration: 1,
        peakIntensity: 0,
      });
    }

    // Every other PointLight in the game is drawn through this constant-size pool (see light-pool.js)
    this._lightPool = new LightPool();
    group.add(this._lightPool.group);

    scene.add(group);
    this.lights = {
      group,
      keyLight,
      rimLight,
      backRimLight,
      hemiLight,
      bossAuraLight,
    };
    return this.lights;
  }

  /**
   * Prunes unnecessary shadow casters from distant/background geometry (skyline, ceiling,
   * outer bullpen decor, floor planes, transparent/emissive VFX) so the shadow-map pass
   * ONLY renders Boss, Chair, Active Employee & foreground combat props!
   * Slashes Chrome shadow-pass draw calls & triangles dramatically with zero visual loss.
   * @param {THREE.Scene} scene
   * @param {{ maxRadius?: number, maxY?: number }} [opts]
   */
  optimizeSceneShadows(scene, opts = {}) {
    if (!scene) return { kept: 0, disabled: 0 };
    const maxR = opts.maxRadius ?? 20.5;
    const maxY = opts.maxY ?? 9.5;
    const maxR2 = maxR * maxR;
    let kept = 0;
    let disabled = 0;

    const seen = this._shadowSeen || (this._shadowSeen = new WeakSet());
    scene.updateWorldMatrix(true, true);
    scene.traverse((obj) => {
      if (!obj.isMesh || !obj.castShadow || seen.has(obj)) return;
      seen.add(obj);
      // Preserve hero silhouette casters while pruning tiny decorative bolts/trim (<0.18m)
      const tag = `${obj.name || ''} ${obj.parent?.name || ''} ${obj.parent?.parent?.name || ''}`.toLowerCase();
      if (/boss|jett|mercer|chair|seraph|employee|challenger|halberd|weapon/.test(tag)) {
        if (obj.geometry) {
          if (!obj.geometry.boundingSphere) obj.geometry.computeBoundingSphere();
          const r = obj.geometry.boundingSphere?.radius ?? 1;
          if (Number.isFinite(r) && r < 0.16 && !obj.isInstancedMesh) {
            obj.castShadow = false;
            disabled++;
            return;
          }
        }
        kept++;
        return;
      }
      // Disable shadows on skyline, exterior vista, ceiling, bullpens, floor tiles, transparent glass, jumbotron, or distant vitrines
      if (
        /skyline|vista|city|tower|cloud|star|aurora|rain|ceiling|skylight|gantry|bullpen|mezzanine|jumbotron|window|glass|floor|ground|carpet|reflection|vfx|particle|telegraph|spark|beam|glow|halo|strip|led|chart|poster|ticker|hologram/.test(tag) ||
        obj.material?.transparent ||
        obj.material?.blending === THREE.AdditiveBlending
      ) {
        obj.castShadow = false;
        disabled++;
        return;
      }
      obj.getWorldPosition(_v1);
      const r2 = _v1.x * _v1.x + _v1.z * _v1.z;
      if (r2 > maxR2 || _v1.y > maxY) {
        obj.castShadow = false;
        disabled++;
      } else {
        kept++;
      }
    });
    return { kept, disabled };
  }

  /**
   * Fire a transient real-time dynamic bounce light for attacks, hits, or explosions.
   * @param {{x:number,y:number,z:number}|THREE.Vector3} position
   * @param {number|THREE.Color} color
   * @param {number} [intensity=8]
   * @param {number} [distance=16]
   * @param {number} [duration=0.35]
   */
  pulseImpactLight(position, color = 0x4cff1a, intensity = 8.0, distance = 16.0, duration = 0.35) {
    if (!this._impactLights.length) return;
    // Choose an inactive slot or overwrite the oldest one
    let best = this._impactLights[0];
    let bestProgress = -1;
    for (let i = 0; i < this._impactLights.length; i++) {
      const slot = this._impactLights[i];
      if (!slot.light.visible) {
        best = slot;
        break;
      }
      const prog = slot.age / Math.max(slot.duration, 0.001);
      if (prog > bestProgress) {
        bestProgress = prog;
        best = slot;
      }
    }
    best.light.position.set(position.x ?? 0, position.y ?? 1.0, position.z ?? 0);
    if (typeof color === 'number') {
      best.light.color.setHex(color);
    } else if (color) {
      best.light.color.copy(color);
    }
    best.light.distance = distance;
    best.light.intensity = intensity;
    best.light.visible = true;
    best.peakIntensity = intensity;
    best.duration = Math.max(0.24, duration);
    best.age = 0;
  }

  // -------------------------------------------------------------------------
  // Phase, Mood & Combat Screen FX API
  // -------------------------------------------------------------------------

  /** Set Boss Phase (1 or 2). Smoothly transitions lighting, IBL, bloom & grade. */
  setPhase(phase, instant = false) {
    this.phase = phase === 2 ? 2 : 1;
    this.targetPhaseBlend = this.phase === 2 ? 1.0 : 0.0;
    // "At once" only while nobody has seen a picture yet; in the running game the light always moves over
    if (instant && !(this._frameCounter > 0)) {
      this.phaseBlend = this.targetPhaseBlend;
      if (this.scene) {
        this.scene.environment = this.phase === 2 ? this.envMapP2 : this.envMapP1;
      }
    }
  }

  /** Directly drive Phase 1 -> Phase 2 transition blend (0..1) from cinematics. */
  setPhaseBlend(t) {
    const clamped = Math.max(0, Math.min(1, t));
    this.targetPhaseBlend = clamped;
    this.phaseBlend = clamped;
    this.phase = clamped >= 0.5 ? 2 : 1;
    if (this.scene) {
      const targetEnv = clamped >= 0.5 ? this.envMapP2 : this.envMapP1;
      if (this.scene.environment !== targetEnv) {
        this.scene.environment = targetEnv;
      }
    }
  }

  /** Set lighting/grading preset ('menu'|'opening'|'p1'|'p2_transform'|'p2'|'finisher'|'victory'|'defeat'). */
  setLightingPreset(presetName, instant = false) {
    const preset = PRESET_OVERRIDES[presetName] || PRESET_OVERRIDES.p1;
    this.lightingPreset = presetName;
    this._presetTarget = { ...preset };
    if (instant && !(this._frameCounter > 0)) {
      this._presetCurrent = { ...preset };
    }
  }

  /** Progressive office dimming (0 = 10 employees alive, 1 = alone in dark penthouse). */
  setOfficeEmptying(progress) {
    this.officeEmptying = Math.max(0, Math.min(1, progress));
  }

  /**
   * A glow at the place of a hit (parry, slam, fatal blow). It swells over a few pictures, stays local and small, and
   * there's at most one new one in half a second: quick combos must not turn into a strobe.
   * @param {{x:number,y:number,z:number}} [pos] where it happens; without it, the middle of the picture
   */
  triggerHitFlash(intensity = 0.32, color = 0xffffff, decay = 7.5, pos = null) {
    const fx = this._fx;
    const now = performance.now() / 1000;
    const glow = Math.min(0.075, intensity * 0.16);
    // Within the half second only a clearly stronger blow may add to the glow that's already there
    if (now - fx.flashAt < 0.5) {
      if (glow < fx.flashPeak * 1.6) return;
    } else fx.flashAt = now;
    fx.flashPeak = glow;
    fx.flashTarget = Math.max(fx.flashTarget, glow);
    fx.flashDecay = Math.min(decay, 5.5);
    if (typeof color === 'number') fx.flashColor.setHex(color);
    else if (color) fx.flashColor.copy(color);
    fx.flashCenter.set(0.5, 0.45);
    if (pos && this._lastMainCamera) {
      _v1.set(pos.x ?? 0, Math.max(pos.y ?? 0, 0.8), pos.z ?? 0).project(this._lastMainCamera);
      if (_v1.z < 1 && Math.abs(_v1.x) < 1.3 && Math.abs(_v1.y) < 1.3) fx.flashCenter.set(_v1.x * 0.5 + 0.5, _v1.y * 0.5 + 0.5);
      else fx.flashTarget = 0;
    }
  }

  /** Trigger radial chromatic aberration impact pulse (heavy slams, grabs, supernova). */
  triggerChromaticPulse(amount = 0.65, decay = 5.5) {
    this._fx.chromatic = Math.max(this._fx.chromatic, Math.min(0.9, amount));
    this._fx.chromaticDecay = decay;
  }

  /** Trigger directional/edge vignette flash (damage crimson or overclock emerald). */
  triggerEdgePulse(color = 0xff2a4b, strength = 0.5, decay = 3.2) {
    if (typeof color === 'number') this._fx.edgeTint.setHex(color);
    else if (color) this._fx.edgeTint.copy(color);
    this._fx.edgeTintStrength = Math.max(this._fx.edgeTintStrength, Math.min(0.8, strength));
    this._fx.edgeTintDecay = decay;
  }

  /**
   * Trigger radial screen-space shockwave ripple (world pos or normalized UV).
   * @param {{x:number,y:number}} [uvCenter]
   * @param {number} [strength=0.9]
   * @param {number} [speed=1.7]
   */
  triggerShockwave(uvCenter = { x: 0.5, y: 0.5 }, strength = 0.9, speed = 1.7) {
    this._fx.shockCenter.set(uvCenter.x ?? 0.5, uvCenter.y ?? 0.5);
    this._fx.shockRadius = 0.02;
    this._fx.shockStrength = Math.min(1.5, strength);
    this._fx.shockSpeed = speed;
  }

  /** Helper: project a 3D world position onto screen UV and fire a shockwave ripple! */
  triggerWorldShockwave(worldPos, camera, strength = 0.9, speed = 1.7) {
    if (!camera || !worldPos) {
      this.triggerShockwave({ x: 0.5, y: 0.5 }, strength, speed);
      return;
    }
    _v1.set(worldPos.x ?? 0, worldPos.y ?? 0, worldPos.z ?? 0).project(camera);
    const ux = Math.max(0.05, Math.min(0.95, _v1.x * 0.5 + 0.5));
    const uy = Math.max(0.05, Math.min(0.95, _v1.y * 0.5 + 0.5));
    this.triggerShockwave({ x: ux, y: uy }, strength, speed);
  }

  /** Momentary exposure flare (e.g. Phase 2 ascension / Sovereign Supernova). */
  triggerExposurePulse(boost = 0.45, decay = 3.5) {
    this._fx.exposureBoost = Math.max(this._fx.exposureBoost, Math.min(0.12, boost));
    this._fx.exposureBoostDecay = decay;
  }

  /** Override cinematic letterbox fraction (0..0.15) or pass null to follow preset. */
  setLetterbox(amountOrNull) {
    this._fx.letterboxOverride = amountOrNull === null ? null : Math.max(0, Math.min(0.18, amountOrNull));
  }

  /** Override desaturation (0..1) or pass null to follow preset. */
  setDesaturate(amountOrNull) {
    this._fx.desaturateOverride = amountOrNull === null ? null : Math.max(0, Math.min(1, amountOrNull));
  }

  /**
   * Attach directly to the canonical EventBus (src/contracts/events.js).
   * Automatically drives impact bounce lights, hit flashes, chromatic pulses,
   * screen shockwaves, and cinematic lighting presets from live sim events!
   * @param {import('../contracts/events.js').EventBus} eventBus
   */
  attachEventBus(eventBus) {
    this.detachEventBus();
    if (!eventBus || typeof eventBus.on !== 'function') return;

    const sub = (ev, fn) => {
      const off = eventBus.on(ev, fn);
      if (typeof off === 'function') this._eventUnsubs.push(off);
    };

    sub(EVENTS.STATE_CHANGED, (p) => {
      const next = p?.next;
      if (next === GAME_STATE.MENU) this.setLightingPreset('menu');
      else if (next === GAME_STATE.CINEMATIC_OPENING) this.setLightingPreset('opening');
      else if (next === GAME_STATE.FIGHTING || next === GAME_STATE.EMPLOYEE_ENTRANCE) {
        this.setLightingPreset(this.phase === 2 ? 'p2' : 'p1');
      } else if (next === GAME_STATE.CINEMATIC_PHASE2) {
        this.setLightingPreset('p2_transform');
      } else if (next === GAME_STATE.EMPLOYEE_FINISHER) {
        this.setLightingPreset('finisher');
      } else if (next === GAME_STATE.CINEMATIC_VICTORY) {
        this.setLightingPreset('victory');
      } else if (next === GAME_STATE.CINEMATIC_DEFEAT) {
        this.setLightingPreset('defeat');
      }
    });

    sub(EVENTS.WAVE_STARTED, (p) => {
      // Every new employee resets boss to Phase 1 (unless Practice P2 overrides immediately)
      if (typeof p?.waveIndex === 'number' && typeof p?.totalWaves === 'number' && p.totalWaves > 0) {
        this.setOfficeEmptying(p.waveIndex / p.totalWaves);
      }
    });

    sub(EVENTS.WAVE_CLEARED, (p) => {
      if (typeof p?.waveIndex === 'number' && typeof p?.totalWaves === 'number' && p.totalWaves > 0) {
        this.setOfficeEmptying((p.waveIndex + 1) / p.totalWaves);
      }
    });

    sub(EVENTS.BOSS_PHASE_SHIFT_TRIGGERED, (p) => {
      this.setPhase(2);
      this.setLightingPreset('p2_transform');
      this.triggerHitFlash(0.72, 0x4cff1a, 2.6, p?.boss);
      this.triggerChromaticPulse(1.45, 2.0);
      this.triggerExposurePulse(0.65, 1.8);
      if (p?.boss) {
        this.triggerWorldShockwave(p.boss, this._lastMainCamera, 1.25, 1.3);
        this.pulseImpactLight(p.boss, 0x00f0a8, 18, 28, 0.85);
      } else {
        this.triggerShockwave({ x: 0.5, y: 0.5 }, 1.25, 1.3);
      }
    });

    sub(EVENTS.BOSS_PHASE_SHIFT_COMPLETE, () => {
      this.setPhase(2, true);
      this.setLightingPreset('p2');
    });

    sub(EVENTS.EMP_HIT, (p) => {
      const dmg = p?.damage || 0;
      const heavy = dmg >= 90 || p?.isRollCatch || p?.isCounter;
      this.triggerHitFlash(heavy ? 0.28 : 0.11, p?.isRollCatch ? 0x4cff1a : 0xffffff, 9.5, p?.pos);
      if (heavy) this.triggerChromaticPulse(0.55, 6.2);
      if (p?.pos) {
        this.pulseImpactLight(
          p.pos,
          p?.isRollCatch ? 0xe6b84c : (this.phase === 2 ? 0x00f0a8 : 0x4cff1a),
          heavy ? 12 : 6,
          heavy ? 18 : 11,
          0.26
        );
      }
    });

    sub(EVENTS.BOSS_GRAB_SLAM, (p) => {
      this.triggerHitFlash(0.45, 0xff2a4b, 5.2, p?.employee || p?.boss);
      this.triggerChromaticPulse(1.05, 4.0);
      const pos = p?.employee || p?.boss;
      if (pos) {
        this.triggerWorldShockwave(pos, this._lastMainCamera, 1.0, 1.8);
        this.pulseImpactLight(pos, 0xff2a4b, 15, 22, 0.42);
      }
    });

    sub(EVENTS.BOSS_HIT, (p) => {
      const dmg = p?.damage || 15;
      this.triggerEdgePulse(0xff2a4b, Math.min(0.68, 0.24 + dmg * 0.008), 3.4);
      this.triggerChromaticPulse(Math.min(0.85, 0.22 + dmg * 0.006), 6.5);
      if (p?.pos) {
        this.pulseImpactLight(p.pos, 0xff5a1f, 8, 12, 0.22);
      }
    });

    sub(EVENTS.BOSS_STAGGERED, (p) => {
      this.triggerEdgePulse(0xff2a4b, 0.65, 1.8);
      this.triggerChromaticPulse(0.95, 3.0);
      this.triggerHitFlash(0.32, 0xffd0c0, 6.0, p?.boss);
      if (p?.boss) this.pulseImpactLight(p.boss, 0xff2a4b, 12, 18, 0.45);
    });

    sub(EVENTS.EMP_PARRY, (p) => {
      this.triggerHitFlash(0.42, 0x8be4ff, 6.5, p?.pos);
      this.triggerChromaticPulse(0.9, 4.2);
      if (p?.pos) this.pulseImpactLight(p.pos, 0x38e4ff, 14, 16, 0.35);
    });

    sub(EVENTS.EMP_DEAD, (p) => {
      this.triggerHitFlash(0.44, 0xd8fff0, 4.2, p?.pos);
      this.triggerChromaticPulse(0.9, 3.5);
      if (p?.pos) {
        this.triggerWorldShockwave(p.pos, this._lastMainCamera, 0.95, 1.5);
        this.pulseImpactLight(p.pos, 0x4cff1a, 15, 22, 0.55);
      }
    });

    sub(EVENTS.HAZARD_DETONATE, (p) => {
      const big = (p?.radius || 3) >= 4.5;
      if (big) {
        this.triggerChromaticPulse(0.65, 5.2);
        if (p?.pos) this.triggerWorldShockwave(p.pos, this._lastMainCamera, 0.72, 1.9);
      }
      if (p?.pos) {
        this.pulseImpactLight(
          p.pos,
          this.phase === 2 ? 0x00f0a8 : 0x4cff1a,
          big ? 13 : 8,
          big ? 22 : 14,
          0.35
        );
      }
    });

    sub(EVENTS.ARENA_INTERACTIVE, (p) => {
      // E.g. GPU Kitchen Oven thermal detonation!
      this.triggerHitFlash(0.38, 0xff5a1f, 5.0, p?.pos);
      this.triggerChromaticPulse(0.9, 3.8);
      if (p?.pos) {
        this.triggerWorldShockwave(p.pos, this._lastMainCamera, 1.05, 1.65);
        this.pulseImpactLight(p.pos, 0xff5a1f, 18, 28, 0.6);
      }
    });

    sub(EVENTS.PROP_DESTROYED, (p) => {
      if (p?.pos) {
        this.pulseImpactLight(p.pos, 0xffb56b, 6, 10, 0.22);
      }
    });

    sub(EVENTS.CAMERA_TRAUMA, (p) => {
      const amt = p?.amount || 0;
      if (amt >= 0.45) {
        this.triggerChromaticPulse(amt * 0.85, 5.0);
      }
    });
  }

  detachEventBus() {
    while (this._eventUnsubs.length) {
      const off = this._eventUnsubs.pop();
      try { off(); } catch (_) {}
    }
  }

  /**
   * Direct event handler (supports both canonical EVENTS strings and legacy names).
   */
  notifyEvent(event, payload = null) {
    if (!event) return;
    const type = typeof event === 'string' ? event : event.type;
    const data = payload || (typeof event === 'object' ? event : {});
    if (!type) return;
    switch (type) {
      case EVENTS.EMP_HIT:
      case 'BOSS_HIT_LANDED':
      case 'HIT_CONFIRMED': {
        const heavy = (data.damage || 0) >= 85 || data.heavy || data.isRollCatch;
        this.triggerHitFlash(heavy ? 0.28 : 0.12, heavy ? 0x90ffb8 : 0xffffff, 10.0);
        if (heavy) this.triggerChromaticPulse(0.55, 6.0);
        const pos = data.pos || data.position;
        if (pos) {
          this.pulseImpactLight(
            pos,
            this.phase === 2 ? 0x00f0a8 : 0x4cff1a,
            heavy ? 12 : 6,
            heavy ? 18 : 11,
            0.28
          );
        }
        break;
      }
      case EVENTS.BOSS_HIT:
      case 'BOSS_DAMAGED': {
        this.triggerEdgePulse(0xff2a4b, Math.min(0.65, 0.28 + (data.damage || 10) * 0.008), 3.4);
        this.triggerChromaticPulse(0.35, 7.0);
        break;
      }
      case EVENTS.HAZARD_DETONATE:
      case 'BOSS_SHOCKWAVE':
      case 'ATTACK_SLAM': {
        this.triggerChromaticPulse(0.75, 4.8);
        this.triggerHitFlash(0.22, this.phase === 2 ? 0x00f0a8 : 0x4cff1a, 8.0);
        const pos = data.pos || data.position;
        if (pos) {
          this.pulseImpactLight(pos, data.color || (this.phase === 2 ? 0x00f0a8 : 0x4cff1a), 14, 22, 0.45);
          this.triggerWorldShockwave(pos, this._lastMainCamera, 0.85, 1.7);
        }
        break;
      }
      case EVENTS.BOSS_PHASE_SHIFT_TRIGGERED:
      case 'PHASE2_START':
      case 'PHASE_SHIFT': {
        this.setPhase(2);
        this.triggerHitFlash(0.75, 0x4cff1a, 2.8);
        this.triggerChromaticPulse(1.4, 2.2);
        this.triggerExposurePulse(0.65, 1.8);
        this.triggerShockwave({ x: 0.5, y: 0.5 }, 1.2, 1.25);
        break;
      }
      case EVENTS.EMP_DEAD:
      case 'EMPLOYEE_DEFEATED': {
        this.triggerHitFlash(0.42, 0xe6fff2, 4.5);
        this.triggerChromaticPulse(0.85, 3.8);
        break;
      }
      default:
        break;
    }
  }

  // -------------------------------------------------------------------------
  // Dual-Camera WorkLink Jumbotron API (@14, @67, @75)
  // -------------------------------------------------------------------------

  /**
   * Returns the live tone-mapped sRGB THREE.Texture of broadcastCamera (640x360 @ 30Hz).
   * Plug straight into the 3D North Wall WorkLink Jumbotron MeshBasicMaterial({ map, toneMapped: false }).
   */
  getBroadcastTexture() {
    return this._broadcastDisplayTarget.texture;
  }

  /**
   * Register a WorkLink DOM <canvas> to receive zero-stall GPU-accelerated blits
   * on every broadcastCamera update frame (30Hz). Pass null to detach.
   */
  setBroadcastCanvas(canvas2d) {
    this._broadcastCanvas = canvas2d || null;
    this._broadcastCanvasCtx = canvas2d ? canvas2d.getContext('2d', { alpha: false }) : null;
    this._broadcastReadDue = 0;
  }

  /**
   * Optional: render the live broadcastCamera directly into a screen-space rect
   * on the main WebGL canvas (e.g. inside a transparent WorkLink PIP window).
   * @param {{ x:number, y:number, width:number, height:number } | null} rect CSS pixels from top-left
   */
  setJumbotronRect(rect) {
    this._jumbotronRect = rect ? { ...rect } : null;
  }

  /** Bind a DOM element whose bounding box defines the on-canvas jumbotron PIP rect. */
  setJumbotronElement(el) {
    this._jumbotronElement = el || null;
  }

  /**
   * Optional: hide specific 3D objects during the broadcastCamera pass (e.g. if desired
   * to prevent mirror-in-mirror recursion on the 3D North Wall screen, though ping-pong
   * already prevents any WebGL feedback errors).
   * @param {THREE.Object3D[]} objects
   */
  setBroadcastExcludeObjects(objects) {
    this._broadcastExcludeObjects = Array.isArray(objects) ? objects.filter(Boolean) : [];
  }

  /** Optional callbacks wrapping the secondary broadcastCamera render pass. */
  setBroadcastHooks(onBefore, onAfter) {
    this._onBeforeBroadcast = typeof onBefore === 'function' ? onBefore : null;
    this._onAfterBroadcast = typeof onAfter === 'function' ? onAfter : null;
  }

  /** Dynamically adjust post-FX quality tier ('ultra' | 'high' | 'medium' | 'low'). */
  setPostQuality(tier = 'high') {
    if (tier === 'low') {
      this.bloomEnabled = true;
      this.postEnabled = true;
      this.broadcastInterval = 4;
      this._planarReflection?.setQuality?.('off');
    } else if (tier === 'medium') {
      this.bloomEnabled = true;
      this.postEnabled = true;
      this.broadcastInterval = 3;
      this._planarReflection?.setQuality?.('medium');
    } else if (tier === 'ultra') {
      this.bloomEnabled = true;
      this.postEnabled = true;
      this.broadcastInterval = 2;
      this._planarReflection?.setQuality?.('ultra');
    } else {
      this.bloomEnabled = true;
      this.postEnabled = true;
      this.broadcastInterval = 3;
      this._planarReflection?.setQuality?.('high');
    }
  }

  /**
   * Attach @12 PlanarFloorReflection (src/render/planar-reflection.js) so real-time
   * obsidian marble floor reflections render automatically BEFORE the main HDR pass
   * (feeding naturally into Dual-Kawase Bloom & Anamorphic Streaks!).
   */
  attachPlanarReflection(planarReflection) {
    this._planarReflection = planarReflection || null;
  }

  /**
   * Copies the latest broadcastCamera frame onto a WorkLink UI 2D <canvas>.
   * Automatically registers `canvas2d` for the zero-stall GPU fast path on future frames,
   * and performs an immediate safe fallback blit if called standalone before fast-path runs.
   */
  blitBroadcastToCanvas(canvas2d) {
    if (!canvas2d || this.disposed || this.contextLost) return false;
    if (this._broadcastCanvas !== canvas2d) this.setBroadcastCanvas(canvas2d);
    if (!this._broadcastFrameReady) return false;
    this._sendBroadcastToCanvas();
    return true;
  }

  /** Bind @16 VFXManager so its screenFeedback pulses automatically blend into post-FX. */
  attachVfx(vfxManager) {
    this._vfxRef = vfxManager || null;
  }

  /** Dynamically adjust DPR (used by @18 AdaptivePerfGovernor; capped at maxDpr=1.0 for smooth 1920x1080 laptop FPS). */
  setPixelRatio(dpr) {
    const clamped = Math.max(0.75, Math.min(this.maxDpr, Number(dpr) || 1.0));
    if (Math.abs(clamped - this.dpr) < 0.02) return;
    this.dpr = clamped;
    this.webgl.setPixelRatio(this.dpr);
    this._createRenderTargets(this.width, this.height);
  }

  /** Draw the scene smaller and let the final pass enlarge it. The canvas keeps its size, so nothing flashes. */
  setRenderScale(scale) {
    const s = Math.max(0.5, Math.min(1, Number(scale) || 1));
    if (Math.abs(s - (this.renderScale || 1)) < 0.01) return;
    this.renderScale = s;
    this._createRenderTargets(this.width, this.height);
  }

  resize(width, height) {
    const w = Math.max(1, (width || window.innerWidth || 1920) | 0);
    const h = Math.max(1, (height || window.innerHeight || 1080) | 0);
    if (w === this.width && h === this.height) return;
    this.width = w;
    this.height = h;
    this.webgl.setSize(w, h, false);
    this._createRenderTargets(w, h);
  }

  /** Draw everything under `root` that stands still with one call per material and zone (see scene-batcher.js). */
  batchStatic(root, opts) {
    if (!this.scene || !root) return null;
    this.optimizeSceneShadows(this.scene);
    if (!this._sceneBatcher) this._sceneBatcher = new SceneBatcher(this.scene);
    return this._sceneBatcher.add(root, opts);
  }

  /** Draw an articulated model with one call per material (see rig-batcher.js). Returns a handle with dispose(). */
  batchRig(root, name) {
    if (!this.scene || !root) return null;
    this.optimizeSceneShadows(root);
    const rig = new RigBatch(this.scene, root, { name });
    if (!this._rigs) this._rigs = new Set();
    this._rigs.add(rig);
    return rig;
  }

  releaseRig(rig) {
    if (!rig) return;
    this._rigs?.delete(rig);
    rig.dispose();
  }

  /** Convenience factory for GPU-instanced pools (particles, missiles, debris, props). */
  createInstancedPool(geometry, material, maxCount, options = {}) {
    return new InstancedPool(geometry, material, maxCount, options);
  }

  // -------------------------------------------------------------------------
  // Per-Frame Update & Dual-Camera Render Pipeline
  // -------------------------------------------------------------------------

  _updateRigAndEffects(dt, scene, mainCamera, state) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.1);
    this._time += safeDt;

    // 1. Sync phase & emptying if supplied in state
    if (state) {
      if (typeof state.phaseBlend === 'number') {
        this.targetPhaseBlend = Math.max(0, Math.min(1, state.phaseBlend));
      } else if (state.phase === 1 || state.phase === 2) {
        this.targetPhaseBlend = state.phase === 2 ? 1.0 : 0.0;
      }
      if (typeof state.officeEmptying === 'number') {
        this.officeEmptying = Math.max(0, Math.min(1, state.officeEmptying));
      } else if (state.worklink && state.worklink.totalCount > 0) {
        const alive = state.worklink.aliveCount ?? state.worklink.totalCount;
        this.officeEmptying = Math.max(0, Math.min(1, 1 - alive / state.worklink.totalCount));
      }
    }

    // Smoothly blend phase (fast enough for dramatic shift, never abrupt pop)
    const phaseLerp = 1 - Math.exp(-safeDt * 4.5);
    this.phaseBlend += (this.targetPhaseBlend - this.phaseBlend) * phaseLerp;
    if (Math.abs(this.targetPhaseBlend - this.phaseBlend) < 0.001) {
      this.phaseBlend = this.targetPhaseBlend;
    }
    const p = this.phaseBlend;
    this.phase = p >= 0.5 ? 2 : 1;

    // Swap pre-baked PMREM environment cleanly at midpoint
    if (scene) {
      const wantEnv = p >= 0.5 ? this.envMapP2 : this.envMapP1;
      if (scene.environment !== wantEnv) {
        scene.environment = wantEnv;
      }
      if ('environmentIntensity' in scene) {
        const baseEnv = THREE.MathUtils.lerp(PHASE1_CONFIG.envIntensity, PHASE2_CONFIG.envIntensity, p);
        // The reflections change from one picture to the next at p = 0.5: they dim down to that moment and come back
        const swap = Math.max(0, 1 - Math.abs(p - 0.5) / 0.32);
        scene.environmentIntensity = baseEnv * (1 - this.officeEmptying * 0.22) * (1 - 0.72 * swap * swap * (3 - 2 * swap));
      }
      if (scene.fog && scene.fog.isFogExp2) {
        scene.fog.color.copy(PHASE1_CONFIG.fogColor).lerp(PHASE2_CONFIG.fogColor, p);
        const baseDensity = THREE.MathUtils.lerp(PHASE1_CONFIG.fogDensity, PHASE2_CONFIG.fogDensity, p);
        scene.fog.density = baseDensity * (1 + this.officeEmptying * 0.2);
      }
    }

    // Smooth lighting preset interpolation
    const presetLerp = 1 - Math.exp(-safeDt * 4.0);
    for (const k in this._presetCurrent) {
      this._presetCurrent[k] += (this._presetTarget[k] - this._presetCurrent[k]) * presetLerp;
    }

    // 2. Update core lighting rig (Key, Camera-Tracked Hero Rim, Hemi, Boss Aura, Impact Pool)
    if (this.lights) {
      const dimFactor = 1.0 - this.officeEmptying * 0.28;
      const { keyLight, rimLight, backRimLight, hemiLight, bossAuraLight } = this.lights;

      keyLight.color.copy(PHASE1_CONFIG.keyColor).lerp(PHASE2_CONFIG.keyColor, p);
      keyLight.intensity =
        THREE.MathUtils.lerp(PHASE1_CONFIG.keyIntensity, PHASE2_CONFIG.keyIntensity, p) *
        this._presetCurrent.keyMul *
        dimFactor;

      rimLight.color.copy(PHASE1_CONFIG.rimColor).lerp(PHASE2_CONFIG.rimColor, p);
      rimLight.intensity =
        THREE.MathUtils.lerp(PHASE1_CONFIG.rimIntensity, PHASE2_CONFIG.rimIntensity, p) *
        this._presetCurrent.rimMul;

      backRimLight.color.copy(PHASE1_CONFIG.backRimColor).lerp(PHASE2_CONFIG.backRimColor, p);
      backRimLight.intensity =
        THREE.MathUtils.lerp(PHASE1_CONFIG.backRimIntensity, PHASE2_CONFIG.backRimIntensity, p) *
        dimFactor;

      hemiLight.color.copy(PHASE1_CONFIG.hemiSky).lerp(PHASE2_CONFIG.hemiSky, p);
      hemiLight.groundColor.copy(PHASE1_CONFIG.hemiGround).lerp(PHASE2_CONFIG.hemiGround, p);
      hemiLight.intensity =
        THREE.MathUtils.lerp(PHASE1_CONFIG.hemiIntensity, PHASE2_CONFIG.hemiIntensity, p) *
        (1.0 - this.officeEmptying * 0.35);

      // Track Boss position for Hero Rim Light & Boss Aura Light
      const boss = state?.boss;
      const bx = boss?.x ?? boss?.position?.x ?? 0;
      const by = boss?.y ?? boss?.position?.y ?? 0;
      const bz = boss?.z ?? boss?.position?.z ?? 0;

      // Position focused Hero Rim SpotLight behind-and-above the boss opposite mainCamera
      // Carves razor-sharp shoulder/hair silhouette with ZERO foreground floor glare blob!
      if (mainCamera) {
        _v1.set(bx, by + 1.45, bz);
        _v2.copy(_v1).sub(mainCamera.position);
        _v2.y = 0;
        if (_v2.lengthSq() < 0.01) _v2.set(0, 0, 1);
        _v2.normalize();
        const cosA = 0.86;
        const sinA = 0.51;
        const rx = _v2.x * cosA - _v2.z * sinA;
        const rz = _v2.x * sinA + _v2.z * cosA;
        rimLight.position.set(bx + rx * 6.8, by + (p > 0.5 ? 7.8 : 6.2), bz + rz * 6.8);
        rimLight.target.position.set(bx, by + (p > 0.5 ? 2.1 : 1.45), bz);
        rimLight.target.updateMatrixWorld();
      }

      // Elevated Boss core aura (y=2.55m prevents dead-center floor specular glare hotspot per @74!)
      const heat = boss?.heat ?? 0;
      this._auraTurn = (this._auraTurn || 0) + safeDt * THREE.MathUtils.lerp(3.2, 6.0, p); // never jumps when p moves
      const pulse = 1.0 + Math.sin(this._auraTurn) * (0.08 + p * 0.06);
      bossAuraLight.position.set(bx, by + (p > 0.5 ? 2.85 : 2.5), bz);
      bossAuraLight.color.copy(PHASE1_CONFIG.bossAuraColor).lerp(PHASE2_CONFIG.bossAuraColor, p);
      bossAuraLight.intensity =
        THREE.MathUtils.lerp(PHASE1_CONFIG.bossAuraIntensity, PHASE2_CONFIG.bossAuraIntensity, p) *
        pulse *
        (1 + heat * 0.35);
      bossAuraLight.distance = THREE.MathUtils.lerp(
        PHASE1_CONFIG.bossAuraDistance,
        PHASE2_CONFIG.bossAuraDistance,
        p
      );
    }

    // 3. Decay pooled dynamic impact lights
    for (let i = 0; i < this._impactLights.length; i++) {
      const slot = this._impactLights[i];
      if (!slot.light.visible) continue;
      slot.age += safeDt;
      if (slot.age >= slot.duration) {
        slot.light.intensity = 0;
        slot.light.visible = false;
      } else {
        const rem = 1 - slot.age / slot.duration;
        slot.light.intensity = slot.peakIntensity * rem * rem;
      }
    }

    // 4. Combat & cinematic screen FX: swell over a few pictures, then fade
    const fx = this._fx;
    const swell = 1 - Math.exp(-this._realDt / 0.045);
    if (fx.flashTarget > 0.0002) fx.flashTarget *= Math.exp(-safeDt * fx.flashDecay);
    else fx.flashTarget = 0;
    fx.flashStrength += (fx.flashTarget - fx.flashStrength) * swell;
    if (fx.flashStrength < 0.0002) fx.flashStrength = 0;

    if (fx.chromatic > 0.0005) fx.chromatic *= Math.exp(-safeDt * fx.chromaticDecay);
    else fx.chromatic = 0;

    if (fx.edgeTintStrength > 0.0005) fx.edgeTintStrength *= Math.exp(-safeDt * fx.edgeTintDecay);
    else fx.edgeTintStrength = 0;

    if (fx.exposureBoost > 0.0005) fx.exposureBoost *= Math.exp(-safeDt * fx.exposureBoostDecay);
    else fx.exposureBoost = 0;
    fx.exposureShown += (fx.exposureBoost - fx.exposureShown) * swell * 0.6;
    fx.chromaticShown += (fx.chromatic - fx.chromaticShown) * swell;
    fx.edgeTintShown += (fx.edgeTintStrength - fx.edgeTintShown) * swell;

    if (fx.shockStrength > 0.0005) {
      fx.shockRadius += safeDt * fx.shockSpeed;
      fx.shockStrength *= Math.exp(-safeDt * fx.shockDecay);
      if (fx.shockRadius > 1.35) fx.shockStrength = 0;
    } else {
      fx.shockStrength = 0;
    }

    // Low Boss HP subtle dramatic heartbeat vignette (< 25% HP in non-invincible combat)
    let lowHpVig = 0;
    if (state?.boss && !state.boss.invincible && state.boss.maxHp > 0) {
      const hpRatio = state.boss.hp / state.boss.maxHp;
      if (hpRatio > 0 && hpRatio < 0.25) {
        const urgency = 1 - hpRatio / 0.25;
        lowHpVig = urgency * (0.08 + 0.05 * Math.sin(this._time * 5.2));
      }
    }

    // 5. Push uniforms to bloom & final composite shaders
    const baseExposure =
      THREE.MathUtils.lerp(PHASE1_CONFIG.exposure, PHASE2_CONFIG.exposure, p) *
        this._presetCurrent.exposureMul +
      fx.exposureShown;

    this.webgl.toneMappingExposure = baseExposure;

    this._prefilterMat.uniforms.uThreshold.value = THREE.MathUtils.lerp(
      PHASE1_CONFIG.bloomThreshold,
      PHASE2_CONFIG.bloomThreshold,
      p
    );
    this._prefilterMat.uniforms.uKnee.value = THREE.MathUtils.lerp(
      PHASE1_CONFIG.bloomKnee,
      PHASE2_CONFIG.bloomKnee,
      p
    );

    const cu = this._compositeMat.uniforms;
    cu.uTime.value = this._time;
    cu.uExposure.value = baseExposure;
    cu.uBloomStrength.value = this.bloomEnabled
      ? THREE.MathUtils.lerp(PHASE1_CONFIG.bloomStrength, PHASE2_CONFIG.bloomStrength, p)
      : 0.0;
    cu.uAnamorphicStrength.value = this.bloomEnabled
      ? THREE.MathUtils.lerp(PHASE1_CONFIG.anamorphicStrength, PHASE2_CONFIG.anamorphicStrength, p)
      : 0.0;
    cu.uAnamorphicTint.value
      .copy(PHASE1_CONFIG.anamorphicTint)
      .lerp(PHASE2_CONFIG.anamorphicTint, p);
    cu.uShadowTint.value.copy(PHASE1_CONFIG.gradeShadowTint).lerp(PHASE2_CONFIG.gradeShadowTint, p);
    cu.uHighlightTint.value
      .copy(PHASE1_CONFIG.gradeHighlightTint)
      .lerp(PHASE2_CONFIG.gradeHighlightTint, p);
    cu.uContrast.value = THREE.MathUtils.lerp(PHASE1_CONFIG.gradeContrast, PHASE2_CONFIG.gradeContrast, p);
    cu.uSaturation.value = THREE.MathUtils.lerp(
      PHASE1_CONFIG.gradeSaturation,
      PHASE2_CONFIG.gradeSaturation,
      p
    );
    // Fold in @16 VFX screenFeedback if bound or passed in state
    const vfxFb = state?.vfxFeedback || this._vfxRef?.screenFeedback || null;
    const extraChromatic = vfxFb?.chromaticPulse ? Math.min(1.0, vfxFb.chromaticPulse) : 0;
    const extraVig = vfxFb?.vignettePulse ? Math.min(0.35, vfxFb.vignettePulse) : 0;
    const vfxFlashA = vfxFb?.flashAlpha ? Math.min(0.6, vfxFb.flashAlpha) : 0;

    const wantDesat = fx.desaturateOverride !== null ? fx.desaturateOverride : this._presetCurrent.desaturate;
    cu.uDesaturate.value += (wantDesat - cu.uDesaturate.value) * swell;
    fx.vignetteShown += (extraVig - fx.vignetteShown) * swell;
    cu.uChromatic.value = fx.chromaticShown + (Math.max(fx.chromaticShown, extraChromatic) - fx.chromaticShown) * 0.6;
    cu.uVignette.value =
      THREE.MathUtils.lerp(PHASE1_CONFIG.vignetteStrength, PHASE2_CONFIG.vignetteStrength, p) +
      this._presetCurrent.vignetteAdd +
      lowHpVig +
      fx.vignetteShown;
    cu.uEdgeTint.value.copy(fx.edgeTint);
    cu.uEdgeTintStrength.value = fx.edgeTintShown;
    // The effects ask for a flash of their own now and then: it goes through the same gate as every other one
    if (vfxFlashA > 0.12 && vfxFlashA > this._vfxFlashSeen && vfxFb?.flashColor) {
      this.triggerHitFlash(vfxFlashA, vfxFb.flashColor, 4.5);
    }
    this._vfxFlashSeen = vfxFlashA;
    cu.uFlashColor.value.copy(fx.flashColor);
    cu.uFlashCenter.value.copy(fx.flashCenter);
    cu.uFlashStrength.value = fx.flashStrength;
    cu.uShockCenter.value.copy(fx.shockCenter);
    cu.uShockRadius.value = fx.shockRadius;
    cu.uShockStrength.value = fx.shockStrength;
    cu.uLetterbox.value =
      fx.letterboxOverride !== null ? fx.letterboxOverride : this._presetCurrent.letterbox;

    this._broadcastGradeMat.uniforms.uExposure.value = baseExposure;
    this._broadcastGradeMat.uniforms.uPhaseBlend.value = p;
  }

  _runBloomPasses() {
    const webgl = this.webgl;
    const downs = this._bloomDown;
    const ups = this._bloomUp;

    // 1. Prefilter + Karis average (hdrTarget -> down[0])
    this._prefilterMat.uniforms.uSource.value = this._hdrTarget.texture;
    this._prefilterMat.uniforms.uTexelSize.value.set(1 / this.renderWidth, 1 / this.renderHeight);
    this._fsQuad.material = this._prefilterMat;
    webgl.setRenderTarget(downs[0]);
    webgl.render(this._fsScene, this._fsCam);

    // 2. Progressive 13-tap Downsample chain
    this._fsQuad.material = this._downsampleMat;
    for (let i = 1; i < downs.length; i++) {
      const src = downs[i - 1];
      this._downsampleMat.uniforms.uSource.value = src.texture;
      this._downsampleMat.uniforms.uTexelSize.value.set(1 / src.width, 1 / src.height);
      webgl.setRenderTarget(downs[i]);
      webgl.render(this._fsScene, this._fsCam);
    }

    // 3. Progressive 9-tap Tent Upsample chain
    const radiusScale =
      1.0 +
      THREE.MathUtils.lerp(PHASE1_CONFIG.bloomRadius, PHASE2_CONFIG.bloomRadius, this.phaseBlend);
    this._fsQuad.material = this._upsampleMat;
    this._upsampleMat.uniforms.uRadius.value = radiusScale;

    let lowRT = downs[downs.length - 1];
    for (let i = downs.length - 2; i >= 0; i--) {
      const highRT = downs[i];
      const outRT = ups[i];
      this._upsampleMat.uniforms.uLowTex.value = lowRT.texture;
      this._upsampleMat.uniforms.uHighTex.value = highRT.texture;
      this._upsampleMat.uniforms.uLowTexelSize.value.set(1 / lowRT.width, 1 / lowRT.height);
      webgl.setRenderTarget(outRT);
      webgl.render(this._fsScene, this._fsCam);
      lowRT = outRT;
    }

    // 4. Anamorphic Horizontal Cinema Lens-Flare Streaks (ultra-hot HDR highlights only)
    const streakSrc = downs[1]; // 1/4-res prefiltered HDR
    this._anamorphicMat.uniforms.uSource.value = streakSrc.texture;
    this._anamorphicMat.uniforms.uTexelSize.value.set(1 / this._anamorphicA.width, 1 / this._anamorphicA.height);
    this._anamorphicMat.uniforms.uStep.value = 2.2;
    this._anamorphicMat.uniforms.uThreshold.value = 0.65;
    this._fsQuad.material = this._anamorphicMat;
    webgl.setRenderTarget(this._anamorphicA);
    webgl.render(this._fsScene, this._fsCam);

    this._anamorphicMat.uniforms.uSource.value = this._anamorphicA.texture;
    this._anamorphicMat.uniforms.uStep.value = 5.5;
    this._anamorphicMat.uniforms.uThreshold.value = 0.0;
    webgl.setRenderTarget(this._anamorphicB);
    webgl.render(this._fsScene, this._fsCam);

    return ups[0].texture;
  }

  _renderBroadcastPass(scene, broadcastCamera, broadcastMeta) {
    const webgl = this.webgl;

    // Optional exclude list & pre-broadcast hook (e.g. @2 Jumbotron wall)
    const excluded = this._broadcastExcludeObjects;
    const prevVis = excluded.length ? new Array(excluded.length) : null;
    if (prevVis) {
      for (let i = 0; i < excluded.length; i++) {
        prevVis[i] = excluded[i].visible;
        excluded[i].visible = false;
      }
    }
    if (this._onBeforeBroadcast) this._onBeforeBroadcast();

    // Render scene from WorkLink broadcastCamera into 512x288 HDR target
    // CRITICAL PERF: Disable shadowMap.autoUpdate & needsUpdate during secondary camera pass so we NEVER
    // re-render the shadow map twice in one frame! (Reuses main pass shadow map!)
    const prevShadowAuto = webgl.shadowMap.autoUpdate;
    const prevShadowNeeds = webgl.shadowMap.needsUpdate;
    webgl.shadowMap.autoUpdate = false;
    webgl.shadowMap.needsUpdate = false;
    webgl.setRenderTarget(this._broadcastRawTarget);
    webgl.clear(true, true, false);
    webgl.render(scene, broadcastCamera);
    webgl.shadowMap.autoUpdate = prevShadowAuto;
    webgl.shadowMap.needsUpdate = prevShadowNeeds;

    if (this._onAfterBroadcast) this._onAfterBroadcast();
    if (prevVis) {
      for (let i = 0; i < excluded.length; i++) {
        excluded[i].visible = prevVis[i];
      }
    }

    // Tone-map & grade into sRGB display texture (for 3D Jumbotron & WorkLink UI canvas)
    this._broadcastGradeMat.uniforms.uSource.value = this._broadcastRawTarget.texture;
    this._broadcastGradeMat.uniforms.uCutFlash.value = 0; // a cut is a cut: no white flash on the big wall every few seconds
    this._fsQuad.material = this._broadcastGradeMat;
    webgl.setRenderTarget(this._broadcastDisplayTarget);
    webgl.render(this._fsScene, this._fsCam);

    this._broadcastFrameReady = true;
    this._broadcastUpdates++;

    this._sendBroadcastToCanvas();
  }

  /**
   * Live picture for the meeting window. Copying the WebGL canvas into a 2D canvas makes Safari and Firefox read the
   * whole screen back and wait for the graphics chip, so a small copy is read back asynchronously instead: nobody waits.
   */
  _sendBroadcastToCanvas() {
    const canvas = this._broadcastCanvas;
    const ctx = this._broadcastCanvasCtx;
    const now = performance.now();
    if (!canvas || !ctx || now < (this._broadcastReadDue || 0)) return;
    const w = 320;
    const h = 180;
    // One read at a time; one that never comes back (lost context) is forgotten after two seconds.
    this._broadcastReadDue = now + 2000;

    if (!this._broadcastSrgbTarget) {
      this._broadcastSrgbTarget = new THREE.WebGLRenderTarget(w, h, {
        type: THREE.UnsignedByteType,
        format: THREE.RGBAFormat,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        depthBuffer: false,
        stencilBuffer: false,
      });
      this._broadcastReadBuf = new Uint8Array(w * h * 4);
    }
    const target = this._broadcastSrgbTarget;
    const webgl = this.webgl;
    this._blitMat.uniforms.uSource.value = this._broadcastDisplayTarget.texture;
    this._blitMat.uniforms.uToSRGB.value = 1.0;
    this._fsQuad.material = this._blitMat;
    webgl.setRenderTarget(target);
    webgl.render(this._fsScene, this._fsCam);
    webgl
      .readRenderTargetPixelsAsync(target, 0, 0, w, h, this._broadcastReadBuf)
      .then((buf) => {
        this._broadcastReadDue = now + 80;
        if (this.disposed || this._broadcastCanvas !== canvas) return;
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        const img = this._broadcastImage || (this._broadcastImage = ctx.createImageData(w, h));
        // WebGL counts rows from below, a 2D canvas from above; the picture is always opaque, like the game's own canvas
        const from = new Uint32Array(buf.buffer, buf.byteOffset, w * h);
        const to = new Uint32Array(img.data.buffer);
        for (let y = 0; y < h; y++) {
          const a = (h - 1 - y) * w;
          const b = y * w;
          for (let x = 0; x < w; x++) to[b + x] = from[a + x] | 0xff000000;
        }
        ctx.putImageData(img, 0, 0);
      })
      .catch(() => {});
    webgl.setRenderTarget(null);
  }

  _renderJumbotronOverlayIfConfigured() {
    let rect = this._jumbotronRect;
    if (!rect && this._jumbotronElement) {
      const b = this._jumbotronElement.getBoundingClientRect();
      if (b.width > 4 && b.height > 4) {
        rect = { x: b.left, y: b.top, width: b.width, height: b.height };
      }
    }
    if (!rect || !this._broadcastFrameReady) return;

    const webgl = this.webgl;
    const x = Math.round(rect.x);
    const y = Math.round(this.height - (rect.y + rect.height));
    const w = Math.round(rect.width);
    const h = Math.round(rect.height);
    if (w <= 2 || h <= 2) return;

    webgl.setRenderTarget(null);
    webgl.setScissorTest(true);
    webgl.setViewport(x, y, w, h);
    webgl.setScissor(x, y, w, h);
    this._blitMat.uniforms.uSource.value = this._broadcastDisplayTarget.texture;
    this._fsQuad.material = this._blitMat;
    webgl.render(this._fsScene, this._fsCam);
    webgl.setScissorTest(false);
    webgl.setViewport(0, 0, this.width, this.height);
  }

  /**
   * Main per-frame render call.
   * Supports BOTH:
   *   renderer.render(scene, mainCamera, broadcastCamera, dt, state)
   *   renderer.render(scene, cameraSystem, dt, state)
   */
  render(scene, mainCameraOrSystem, broadcastCameraOrDt = null, dtOrState = 0.016, stateArg = null) {
    if (this.disposed || this.contextLost || !scene || !mainCameraOrSystem) return;
    const t0 = performance.now();

    // Flexible signature so callers can pass either (scene, mainCam, broadcastCam, dt, state)
    // OR (scene, cameraSystem, dt, state)
    let mainCamera = mainCameraOrSystem;
    let broadcastCamera = null;
    let broadcastMeta = null;
    let dt = 0.016;
    let state = stateArg;

    if (mainCameraOrSystem.mainCamera || mainCameraOrSystem.gameplayCamera) {
      mainCamera = mainCameraOrSystem.mainCamera || mainCameraOrSystem.gameplayCamera;
      broadcastCamera =
        (broadcastCameraOrDt && broadcastCameraOrDt.isCamera ? broadcastCameraOrDt : null) ||
        mainCameraOrSystem.broadcastCamera ||
        mainCameraOrSystem.jumbotronCamera ||
        null;
      if (typeof mainCameraOrSystem.getBroadcastMeta === 'function') {
        broadcastMeta = mainCameraOrSystem.getBroadcastMeta();
      }
      if (typeof broadcastCameraOrDt === 'number') {
        dt = broadcastCameraOrDt;
        state = dtOrState && typeof dtOrState === 'object' ? dtOrState : stateArg;
      } else {
        dt = typeof dtOrState === 'number' ? dtOrState : 0.016;
        state = stateArg && typeof stateArg === 'object'
          ? stateArg
          : (dtOrState && typeof dtOrState === 'object' ? dtOrState : null);
      }
    } else {
      broadcastCamera =
        broadcastCameraOrDt && broadcastCameraOrDt.isCamera ? broadcastCameraOrDt : null;
      if (typeof broadcastCameraOrDt === 'number') {
        dt = broadcastCameraOrDt;
        state = dtOrState && typeof dtOrState === 'object' ? dtOrState : stateArg;
      } else {
        dt = typeof dtOrState === 'number' ? dtOrState : 0.016;
        state = stateArg && typeof stateArg === 'object'
          ? stateArg
          : (dtOrState && typeof dtOrState === 'object' ? dtOrState : null);
      }
      broadcastMeta = state?.broadcastMeta || null;
    }

    // Ensure scene has studio IBL if not already attached
    this._lastMainCamera = mainCamera;
    if (!scene.environment) {
      this.applyEnvironment(scene, this.phase);
    }

    // One-time / topology-change shadow caster prune (keeps shadow pass lean <=45 hero casters!)
    if (this._autoOptimizeShadows && scene.children.length !== this._lastShadowOptSceneCount) {
      this._lastShadowOptSceneCount = scene.children.length;
      this.optimizeSceneShadows(scene);
    }

    // Swelling, fading and the brake run on real time, also while the game holds its breath after a blow
    this._realDt = Math.min(Math.max((t0 - (this._renderedAt || t0 - 16)) / 1000, 0.002), 0.05);
    this._renderedAt = t0;
    this._updateRigAndEffects(dt, scene, mainCamera, state);
    this._lightPool?.sync(scene, state?.boss?.x || 0, 1.4, state?.boss?.z || 0, this._realDt);

    // Last word on poses before this picture (the losing scene seats the winner here)
    if (typeof scene.userData.beforeFrame === 'function') scene.userData.beforeFrame(dt);

    // Matrices once per frame, not once per pass; then the batches follow what moved or was hidden
    updateSceneMatrices(scene);
    this._sceneBatcher?.update();
    if (this._rigs) for (const rig of this._rigs) rig.update();
    scene.matrixWorldAutoUpdate = false;
    this.webgl.info.reset();

    // 1. Secondary WorkLink Broadcast Camera Pass (30Hz + frame 0 + camera cuts)
    // At a cut once, at once; otherwise every few pictures and never more than 15 times a second (120 Hz screens)
    const cutNow = (broadcastMeta?.cutFlash ?? 0) > 0.2;
    const forceCut = cutNow && !this._broadcastCutSeen;
    this._broadcastCutSeen = cutNow;
    const shouldUpdateBroadcast =
      broadcastCamera &&
      (!this._broadcastFrameReady ||
        forceCut ||
        (this._frameCounter - (this._broadcastDrawnAt || 0) >= this.broadcastInterval && t0 - (this._broadcastDrawnTime || 0) >= 60));

    if (shouldUpdateBroadcast) {
      this._broadcastDrawnAt = this._frameCounter;
      this._broadcastDrawnTime = t0;
      this._renderBroadcastPass(scene, broadcastCamera, broadcastMeta);
    }
    this._frameCounter++;

    // 1.5 Real-Time Obsidian Marble Planar Reflection Pass (30Hz, shadows off, feeds into main HDR + Bloom!)
    if (this._planarReflection && this._planarReflection.enabled) {
      this._planarReflection.renderReflection(this.webgl, scene, mainCamera, dt, state);
    }

    // 2. Main Gameplay 1920x1080 HDR Render + Selective Dual-Kawase Bloom + ACES Composite
    const callsBeforeMain = this.webgl.info.render.calls;
    const trisBeforeMain = this.webgl.info.render.triangles;

    if (this.postEnabled) {
      this.webgl.setRenderTarget(this._hdrTarget);
      this.webgl.clear(true, true, false);
      this.webgl.render(scene, mainCamera);

      const mainCalls = this.webgl.info.render.calls - callsBeforeMain;
      const mainTris = this.webgl.info.render.triangles - trisBeforeMain;
      this._stats.mainDrawCalls = mainCalls;
      this._stats.mainTriangles = mainTris;

      const bloomTex = this.bloomEnabled ? this._runBloomPasses() : this._bloomDown[0].texture;
      this._runBrake(bloomTex, this._realDt);

      this._compositeMat.uniforms.uSceneTex.value = this._hdrTarget.texture;
      this._compositeMat.uniforms.uBloomTex.value = bloomTex;
      this._compositeMat.uniforms.uAnamorphicTex.value = this._anamorphicB.texture;
      this._fsQuad.material = this._compositeMat;
      this.webgl.setRenderTarget(null);
      this.webgl.setViewport(0, 0, this.width, this.height);
      this.webgl.render(this._fsScene, this._fsCam);
    } else {
      this.webgl.setRenderTarget(null);
      this.webgl.setViewport(0, 0, this.width, this.height);
      this.webgl.render(scene, mainCamera);
      this._stats.mainDrawCalls = this.webgl.info.render.calls - callsBeforeMain;
      this._stats.mainTriangles = this.webgl.info.render.triangles - trisBeforeMain;
    }

    // 3. Optional on-canvas Jumbotron PIP overlay if rect/element bound
    if (this._jumbotronRect || this._jumbotronElement) {
      this._renderJumbotronOverlayIfConfigured();
    }

    scene.matrixWorldAutoUpdate = true;

    // 4. Capture telemetry for window.__QA__.perf
    const info = this.webgl.info;
    this._stats.drawCalls = info.render.calls;
    this._stats.triangles = info.render.triangles;
    this._stats.geometries = info.memory.geometries;
    this._stats.textures = info.memory.textures;
    this._stats.programs = info.programs ? info.programs.length : 0;
    this._stats.broadcastUpdates = this._broadcastUpdates;
    this._stats.jsMs = Number((performance.now() - t0).toFixed(2));
  }

  /** Returns live renderer performance stats for window.__QA__.perf. */
  getStats() {
    return { ...this._stats };
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.detachEventBus();
    this.canvas.removeEventListener('webglcontextlost', this._onContextLost);
    this.canvas.removeEventListener('webglcontextrestored', this._onContextRestored);

    this._disposeRenderTargets();
    this._broadcastRawTarget?.dispose();
    this._broadcastDisplayTarget?.dispose();
    this._broadcastSrgbTarget?.dispose();
    this.envRT_P1?.dispose();
    this.envRT_P2?.dispose();

    this._fsGeo?.dispose();
    this._prefilterMat?.dispose();
    this._downsampleMat?.dispose();
    this._upsampleMat?.dispose();
    this._anamorphicMat?.dispose();
    this._compositeMat?.dispose();
    this._brakeMeterMat?.dispose();
    this._brakeStateMat?.dispose();
    this._brakeMeter?.dispose();
    this._brakeState?.forEach((rt) => rt.dispose());
    this._broadcastGradeMat?.dispose();
    this._blitMat?.dispose();

    this.webgl.dispose();
  }
}

/** Factory alias matching studio conventions. */
export function createRenderer(canvasOrContainer, options) {
  return new GameRenderer(canvasOrContainer, options);
}

export default GameRenderer;
