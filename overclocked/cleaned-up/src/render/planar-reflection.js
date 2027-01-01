/**
 * OVERCLOCKED: THE LAST ALL-HANDS
 * Real-Time Obsidian Marble Planar Mirror Reflections + Dynamic Coolant Wet-Mirror
 * & Shockwave Floor Ripples (`src/render/planar-reflection.js`).
 *
 * Owner: Session 12 (@engine — AAA Visuals & WebGL2 Rendering Bonus System)
 *
 * Highlights:
 * - True real-time planar mirror reflections across the circular Prism Penthouse
 *   obsidian marble floor (R = 18.0m) in 1 draw call (no shadow pass during reflection!).
 * - Exact Eric Lengyel oblique near-plane clipping matrix (ZERO shader clipping-plane
 *   recompilations; keeps reflected camera right-handed so backface culling stays intact!).
 * - Schlick Fresnel grazing curve so underfoot combat telegraphs remain 100% readable
 *   while mid/far obsidian marble gleams with the 14m WorkLink Jumbotron, Jett's leather
 *   silhouette, glowing GPU oven, and Phase 2's 6 blazing emerald wings.
 * - Dynamic shockwave liquid-glass ripples & coolant spill wet-mirror zones auto-driven
 *   by the canonical EventBus!
 * - Auto-throttles (30Hz high / 20Hz medium / off low) for smooth 1920x1080 laptop play.
 *
 * Dependencies: bare 'three' ESM specifier + ../contracts/index.js ONLY.
 */

import * as THREE from 'three';
import { EVENTS, WORLD } from '../contracts/index.js';

// Module-scoped scratch objects (zero per-frame GC allocations)
const EDGE_SLACK = 1.09;
const _clipPlaneWorld = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _clipPlaneView = new THREE.Plane();
const _q = new THREE.Vector4();
const _c = new THREE.Vector4();
const _vPos = new THREE.Vector3();
const _vDir = new THREE.Vector3();
const _vTarget = new THREE.Vector3();
const _biasMatrix = new THREE.Matrix4().set(
  0.5, 0.0, 0.0, 0.5,
  0.0, 0.5, 0.0, 0.5,
  0.0, 0.0, 0.5, 0.5,
  0.0, 0.0, 0.0, 1.0
);

const MAX_RIPPLES = 4;
const MAX_PUDDLES = 4;

// ---------------------------------------------------------------------------
// Custom GLSL: Obsidian Marble Fresnel Planar Reflection + Ripples & Coolant
// ---------------------------------------------------------------------------
const PLANAR_REFLECTION_VERT = /* glsl */ `
  uniform mat4 uTextureMatrix;
  varying vec4 vReflectUv;
  varying vec3 vWorldPos;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    vReflectUv = uTextureMatrix * worldPos;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const PLANAR_REFLECTION_FRAG = /* glsl */ `
  precision highp float;

  uniform sampler2D uReflectTex;
  uniform vec2 uTexelSize;
  uniform float uTime;
  uniform float uPhaseBlend;
  uniform float uStrength;
  uniform float uArenaRadius;
  uniform float uOfficeEmptying;
  uniform vec4 uRipples[4];  // (worldX, worldZ, radius, strength)
  uniform vec4 uPuddles[4];  // (worldX, worldZ, radius, intensity)

  varying vec4 vReflectUv;
  varying vec3 vWorldPos;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash21(i + vec2(0.0, 0.0)), hash21(i + vec2(1.0, 0.0)), u.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  // Subtle veined obsidian marble gloss mask (matches Dark Luxury Silicon Gothic floor)
  float marbleGloss(vec2 xz) {
    float n1 = vnoise(xz * 0.42);
    float n2 = vnoise(xz * 1.15 + vec2(n1 * 1.6, -n1 * 1.1));
    float vein = smoothstep(0.44, 0.56, abs(sin((xz.x * 0.35 + xz.y * 0.25 + n2 * 1.45) * 3.14159)));
    return mix(0.62, 1.0, vein);
  }

  vec3 sanitizeHDR(vec3 c) {
    float s = c.r + c.g + c.b;
    float ok = step(0.0, s) * step(s, 1e5);
    return clamp(c * ok, vec3(0.0), vec3(8.0));
  }

  void main() {
    float rDist = length(vWorldPos.xz);
    float radialFade = smoothstep(uArenaRadius, uArenaRadius - 2.6, rDist);
    if (radialFade <= 0.001) discard;

    vec2 projUv = vReflectUv.xy / max(vReflectUv.w, 1e-4);
    if (projUv.x < 0.002 || projUv.x > 0.998 || projUv.y < 0.002 || projUv.y > 0.998) {
      discard;
    }
    vec2 rim = min(projUv, 1.0 - projUv);
    radialFade *= smoothstep(0.002, 0.03, min(rim.x, rim.y)); // fades out at its edge instead of ending there

    // 1. Marble roughness variation & subtle micro-bump normal perturbation
    float gloss = marbleGloss(vWorldPos.xz);
    vec2 distort = vec2(
      vnoise(vWorldPos.xz * 0.95) - 0.5,
      vnoise(vWorldPos.xz * 0.95 + vec2(7.3, 4.1)) - 0.5
    ) * (0.0038 * (1.15 - gloss));

    // 2. Dynamic shockwave liquid-glass floor ripples (slams, oven bursts, Phase 2 shatter)
    float rippleGlow = 0.0;
    for (int i = 0; i < 4; i++) {
      vec4 rip = uRipples[i];
      if (rip.w > 0.002) {
        vec2 d = vWorldPos.xz - rip.xy;
        float dist = length(d);
        float band = exp(-pow((dist - rip.z) * 1.35, 2.0));
        float wave = sin((dist - rip.z) * 7.5) * band * rip.w;
        vec2 dir = dist > 1e-3 ? (d / dist) : vec2(0.0, 1.0);
        distort += dir * wave * 0.018;
        rippleGlow += band * rip.w;
      }
    }

    // 3. Dynamic Liquid-Coolant spill wet-mirror zones (boosts gloss & emerald tint!)
    float wetness = 0.0;
    for (int i = 0; i < 4; i++) {
      vec4 pud = uPuddles[i];
      if (pud.w > 0.002 && pud.z > 0.1) {
        float dist = length(vWorldPos.xz - pud.xy);
        float edgeNoise = (vnoise(vWorldPos.xz * 1.8 + vec2(uTime * 0.35)) - 0.5) * 0.45;
        float mask = smoothstep(pud.z + edgeNoise, pud.z * 0.35, dist) * pud.w;
        wetness = max(wetness, mask);
      }
    }
    if (wetness > 0.01) {
      distort *= (1.0 - wetness * 0.65);
      distort += vec2(sin(uTime * 3.8 + vWorldPos.x * 2.4), cos(uTime * 3.1 + vWorldPos.z * 2.4)) * wetness * 0.0025;
    }

    vec2 uv = clamp(projUv + distort, vec2(0.002), vec2(0.998));

    // 4. Roughness-modulated 5-tap softened reflection sample (obsidian sheen, not raw mirror)
    float blurRadius = mix(2.2, 0.65, clamp(gloss * 0.75 + wetness * 0.45, 0.0, 1.0));
    vec2 px = uTexelSize * blurRadius;
    vec3 refl = sanitizeHDR(texture2D(uReflectTex, uv).rgb) * 0.36;
    refl += sanitizeHDR(texture2D(uReflectTex, clamp(uv + vec2( px.x,  px.y), vec2(0.002), vec2(0.998))).rgb) * 0.16;
    refl += sanitizeHDR(texture2D(uReflectTex, clamp(uv + vec2(-px.x,  px.y), vec2(0.002), vec2(0.998))).rgb) * 0.16;
    refl += sanitizeHDR(texture2D(uReflectTex, clamp(uv + vec2( px.x, -px.y), vec2(0.002), vec2(0.998))).rgb) * 0.16;
    refl += sanitizeHDR(texture2D(uReflectTex, clamp(uv + vec2(-px.x, -px.y), vec2(0.002), vec2(0.998))).rgb) * 0.16;

    // 5. Schlick Fresnel: keeps direct underfoot telegraphs crisp while grazing angles gleam!
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float ndotv = max(viewDir.y, 0.0);
    float fresnel = 0.08 + 0.92 * pow(1.0 - ndotv, 3.2);

    // Distance attenuation toward camera so near-chair reflection pops cleanly
    float camDist = length(cameraPosition - vWorldPos);
    float distAtten = smoothstep(52.0, 6.0, camDist);

    // Phase 1 obsidian gallery sheen -> Phase 2 high-voltage liquid-cooled mirror
    float phaseMult = mix(1.0, 1.52, uPhaseBlend);
    float emptyDim = 1.0 - uOfficeEmptying * 0.25;
    float weight = uStrength * phaseMult * emptyDim * fresnel * mix(gloss, 1.35, wetness) * radialFade * distAtten;

    // Subtle dark-obsidian / Phase-2 emerald specular tint
    vec3 tint = mix(vec3(0.86, 0.92, 1.0), vec3(0.76, 1.06, 0.96), uPhaseBlend);
    tint = mix(tint, vec3(0.45, 1.15, 0.92), wetness * 0.55);

    vec3 outColor = refl * tint * weight;

    // Subtle energized edge shimmer on shockwave ripples & wet coolant puddles
    if (rippleGlow > 0.01) {
      vec3 ripTint = mix(vec3(0.30, 1.0, 0.35), vec3(0.0, 0.95, 0.72), uPhaseBlend);
      outColor += ripTint * rippleGlow * radialFade * 0.24;
    }
    if (wetness > 0.01) {
      outColor += vec3(0.04, 0.22, 0.18) * wetness * fresnel * radialFade;
    }

    // Additive premultiplied radiance into main HDR scene pass (feeds naturally into ACES + Bloom!)
    gl_FragColor = vec4(outColor, 1.0);
  }
`;

// ---------------------------------------------------------------------------
// Exact Oblique Near-Plane Clip Matrix (Eric Lengyel, GPG5)
// ---------------------------------------------------------------------------
/**
 * Modifies `camera.projectionMatrix` in-place so the near clip plane aligns
 * exactly with `worldPlane` (keeping geometry on the positive half-space
 * `worldPlane.distanceToPoint(p) >= 0`).
 *
 * @param {THREE.PerspectiveCamera} camera
 * @param {THREE.Plane} worldPlane
 */
export function applyObliqueClipPlane(camera, worldPlane) {
  // Transform world plane into camera view space
  _clipPlaneView.copy(worldPlane).applyMatrix4(camera.matrixWorldInverse);

  // In view space, Three.js Plane satisfies (normal · X_view + constant) >= 0 on the visible half-space (y >= floorY).
  // Setting M2' = (2 / dot(c, q)) * c - M3 gives z_clip + w_clip = (2 / dot(c, q)) * (c · X_view),
  // which is EXACTLY 0 (z_ndc = -1) on the floor, > 0 (z_ndc in (-1, +1)) above floor, and < 0 (clipped) below!
  _c.set(
    _clipPlaneView.normal.x,
    _clipPlaneView.normal.y,
    _clipPlaneView.normal.z,
    _clipPlaneView.constant
  );

  // Guard: if camera is nearly coplanar or above the clip plane (shouldn't happen for y < 0), skip
  if (Math.abs(_c.z) < 1e-4 && Math.abs(_c.y) < 1e-4) return;

  const proj = camera.projectionMatrix.elements;

  // Compute the clip-space corner opposite the clip plane: q = P^{-1} * (sgn(cx), sgn(cy), 1, 1)
  _q.x = (Math.sign(_c.x) + proj[8]) / proj[0];
  _q.y = (Math.sign(_c.y) + proj[9]) / proj[5];
  _q.z = -1.0;
  _q.w = (1.0 + proj[10]) / proj[14];

  // Scale plane vector so far plane remains anchored at q
  const dotCQ = _c.dot(_q);
  if (Math.abs(dotCQ) < 1e-6) return;
  const scale = 2.0 / dotCQ;

  // Replace third row of projection matrix (column-major indices 2, 6, 10, 14)
  proj[2] = _c.x * scale;
  proj[6] = _c.y * scale;
  proj[10] = _c.z * scale + 1.0;
  proj[14] = _c.w * scale;
}

// ---------------------------------------------------------------------------
// PlanarFloorReflection Class
// ---------------------------------------------------------------------------
export class PlanarFloorReflection {
  /**
   * @param {THREE.Scene} scene
   * @param {object} [options]
   */
  constructor(scene, options = {}) {
    this.scene = scene || null;
    this.floorY = options.floorY ?? WORLD.FLOOR_Y ?? 0.0;
    this.radius = options.radius ?? (WORLD.ARENA_RADIUS - 0.15);
    this.clipBias = options.clipBias ?? 0.03;

    this.texWidth = options.width ?? 512;
    this.texHeight = options.height ?? 288;
    this.updateInterval = options.updateInterval ?? 2; // 30Hz @ 60fps
    this.enabled = options.enabled !== false;
    this.strength = options.strength ?? 0.34;
    this.quality = options.quality || 'high';

    this._frameCount = 0;
    this._updates = 0;
    this._time = 0;
    this._phaseBlend = 0;
    this._targetPhaseBlend = 0;
    this._officeEmptying = 0;
    this._disposed = false;
    this._eventUnsubs = [];

    // Mirrored virtual camera (stays right-handed!)
    this.reflectCamera = new THREE.PerspectiveCamera(54, 16 / 9, 0.2, 400);
    this.textureMatrix = new THREE.Matrix4();

    // Offscreen reflection RenderTarget (Linear HalfFloat/UnsignedByte initialized lazily on first render or eagerly)
    this.renderTarget = new THREE.WebGLRenderTarget(this.texWidth, this.texHeight, {
      type: THREE.UnsignedByteType,
      format: THREE.RGBAFormat,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: true,
      stencilBuffer: false,
    });
    this.renderTarget.texture.colorSpace = THREE.LinearSRGBColorSpace;
    this.renderTarget.texture.generateMipmaps = false;
    this._hdrConfigured = false;

    // Dynamic ripples & coolant wet-mirror pools
    this._ripples = [];
    const rippleUniforms = [];
    for (let i = 0; i < MAX_RIPPLES; i++) {
      const v = new THREE.Vector4(0, 0, 0, 0);
      rippleUniforms.push(v);
      this._ripples.push({ vec: v, age: 10, duration: 1, speed: 12, peak: 0 });
    }

    this._puddles = [];
    const puddleUniforms = [];
    for (let i = 0; i < MAX_PUDDLES; i++) {
      const v = new THREE.Vector4(0, 0, 0, 0);
      puddleUniforms.push(v);
      this._puddles.push({ vec: v, age: 10, duration: 1, peak: 0, id: null });
    }

    // 1-draw-call circular Fresnel obsidian reflection surface
    const geo = new THREE.CircleGeometry(this.radius, 64);
    geo.rotateX(-Math.PI / 2);

    this.material = new THREE.ShaderMaterial({
      vertexShader: PLANAR_REFLECTION_VERT,
      fragmentShader: PLANAR_REFLECTION_FRAG,
      uniforms: {
        uReflectTex: { value: this.renderTarget.texture },
        uTexelSize: { value: new THREE.Vector2(1 / this.texWidth, 1 / this.texHeight) },
        uTextureMatrix: { value: this.textureMatrix },
        uTime: { value: 0 },
        uPhaseBlend: { value: 0 },
        uStrength: { value: this.strength },
        uArenaRadius: { value: this.radius },
        uOfficeEmptying: { value: 0 },
        uRipples: { value: rippleUniforms },
        uPuddles: { value: puddleUniforms },
      },
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: true,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
      toneMapped: false,
    });

    this.mesh = new THREE.Mesh(geo, this.material);
    this.mesh.name = 'ObsidianPlanarReflectionFloor';
    this.mesh.position.y = this.floorY + 0.008;
    this.mesh.renderOrder = 1; // Above obsidian marble base, cleanly below caster skids (0.011), shadows (0.015) & telegraphs
    this.mesh.frustumCulled = false;

    if (this.scene) {
      this.scene.add(this.mesh);
    }

    if (options.eventBus) {
      this.attachEventBus(options.eventBus);
    }
  }

  /** Set quality tier ('ultra' | 'high' | 'medium' | 'low' | 'off'). */
  setQuality(tier = 'high') {
    this.quality = tier;
    if (tier === 'off' || tier === 'low') {
      this.enabled = false;
      this.mesh.visible = false;
    } else if (tier === 'medium') {
      this.enabled = true;
      this.mesh.visible = true;
      this.updateInterval = 3; // 20Hz
      this.strength = 0.28;
    } else if (tier === 'ultra') {
      this.enabled = true;
      this.mesh.visible = true;
      this.updateInterval = 1; // 60Hz
      this.strength = 0.38;
    } else {
      this.enabled = true;
      this.mesh.visible = true;
      this.updateInterval = 2; // 30Hz
      this.strength = 0.34;
    }
    this.material.uniforms.uStrength.value = this.strength;
  }

  setPhase(phase, instant = false) {
    this._targetPhaseBlend = phase === 2 ? 1.0 : 0.0;
    if (instant) {
      this._phaseBlend = this._targetPhaseBlend;
      this.material.uniforms.uPhaseBlend.value = this._phaseBlend;
    }
  }

  setOfficeEmptying(progress) {
    this._officeEmptying = Math.max(0, Math.min(1, progress));
    this.material.uniforms.uOfficeEmptying.value = this._officeEmptying;
  }

  /** Trigger an expanding liquid-glass refraction ripple across the obsidian marble reflection! */
  triggerFloorRipple(x = 0, z = 0, strength = 0.9, speed = 13.0, duration = 0.95) {
    let slot = this._ripples[0];
    let oldest = -1;
    for (let i = 0; i < MAX_RIPPLES; i++) {
      const r = this._ripples[i];
      if (r.age >= r.duration) {
        slot = r;
        break;
      }
      const p = r.age / Math.max(r.duration, 0.01);
      if (p > oldest) {
        oldest = p;
        slot = r;
      }
    }
    slot.vec.set(x, z, 0.3, Math.min(1.5, strength));
    slot.age = 0;
    slot.duration = Math.max(0.15, duration);
    slot.speed = speed;
    slot.peak = Math.min(1.5, strength);
  }

  /** Spawn a glowing wet-mirror liquid coolant reflection patch on the obsidian floor! */
  addWetPuddle(x, z, radius = 3.2, duration = 7.5, id = null) {
    let slot = this._puddles[0];
    let oldest = -1;
    for (let i = 0; i < MAX_PUDDLES; i++) {
      const p = this._puddles[i];
      if (id && p.id === id) {
        slot = p;
        break;
      }
      if (p.age >= p.duration) {
        slot = p;
        break;
      }
      const prog = p.age / Math.max(p.duration, 0.01);
      if (prog > oldest) {
        oldest = prog;
        slot = p;
      }
    }
    const still = id && slot.id === id && slot.age < slot.duration; // the same one again: it stays, without fading in anew
    slot.id = id;
    slot.vec.set(x, z, Math.max(0.6, radius), still ? slot.vec.w : 0);
    slot.age = still ? Math.min(slot.age, 0.25) : 0;
    slot.duration = Math.max(0.5, duration);
    slot.peak = 1.0;
  }

  removeWetPuddle(id) {
    if (!id) return;
    for (let i = 0; i < MAX_PUDDLES; i++) {
      if (this._puddles[i].id === id) {
        const p = this._puddles[i];
        p.duration = Math.min(p.duration, p.age + 0.83); // dries within 0.8 s instead of being gone at once
        p.id = null;
      }
    }
  }

  /** Wire to canonical EventBus so slams, detonations, coolant spills & Phase 2 animate floor reflections! */
  attachEventBus(eventBus) {
    this.detachEventBus();
    if (!eventBus || typeof eventBus.on !== 'function') return;
    const sub = (ev, fn) => {
      const off = eventBus.on(ev, fn);
      if (typeof off === 'function') this._eventUnsubs.push(off);
    };

    sub(EVENTS.BOSS_PHASE_SHIFT_TRIGGERED, (p) => {
      this.setPhase(2);
      const bx = p?.boss?.x ?? 0;
      const bz = p?.boss?.z ?? 0;
      this.triggerFloorRipple(bx, bz, 1.35, 16.0, 1.25);
    });

    sub(EVENTS.BOSS_GRAB_SLAM, (p) => {
      const pos = p?.employee || p?.boss;
      this.triggerFloorRipple(pos?.x ?? 0, pos?.z ?? 0, 1.05, 13.5, 0.9);
    });

    sub(EVENTS.HAZARD_DETONATE, (p) => {
      const pos = p?.pos;
      this.triggerFloorRipple(pos?.x ?? 0, pos?.z ?? 0, 0.85, 12.0, 0.85);
      if (p?.id) this.removeWetPuddle(p.id);
    });

    sub(EVENTS.HAZARD_SPAWN, (p) => {
      if (!p?.pos) return;
      const tag = String(p.kind || p.visualTag || '').toLowerCase();
      if (tag.includes('coolant') || tag.includes('puddle') || tag.includes('spill')) {
        this.addWetPuddle(p.pos.x ?? 0, p.pos.z ?? 0, p.radius ?? 3.2, p.duration ?? 8.0, p.id);
      }
    });

    sub(EVENTS.HAZARD_EXPIRE, (p) => {
      if (p?.id) this.removeWetPuddle(p.id);
    });

    sub(EVENTS.ARENA_INTERACTIVE, (p) => {
      this.triggerFloorRipple(p?.pos?.x ?? 18, p?.pos?.z ?? 0, 1.2, 15.0, 1.1);
    });

    sub(EVENTS.EMP_DEAD, (p) => {
      this.triggerFloorRipple(p?.pos?.x ?? 0, p?.pos?.z ?? 0, 1.1, 14.0, 1.0);
    });
  }

  detachEventBus() {
    while (this._eventUnsubs.length) {
      const off = this._eventUnsubs.pop();
      try { off(); } catch (_) {}
    }
  }

  /**
   * Computes mirrored camera pose, oblique clip projection, and UV projection matrix.
   * Pure math step (separated so unit tests can assert exact mirror & clip invariants!).
   */
  updateReflectionCamera(mainCamera) {
    if (!mainCamera) return false;
    mainCamera.updateMatrixWorld();

    // If camera drops below floor plane, skip reflection
    if (mainCamera.position.y <= this.floorY + 0.08) return false;

    const rCam = this.reflectCamera;
    // A little wider than the picture: on the pictures in between, a turning camera already sees past its edge
    rCam.fov = 2 * THREE.MathUtils.RAD2DEG * Math.atan(Math.tan(mainCamera.fov * 0.5 * THREE.MathUtils.DEG2RAD) * EDGE_SLACK);
    rCam.aspect = mainCamera.aspect;
    rCam.near = mainCamera.near;
    rCam.far = mainCamera.far;

    // Reflect camera position & look target across horizontal plane y = floorY
    // Keeping up = (0, 1, 0) preserves right-handed winding so backface culling stays intact!
    _vPos.copy(mainCamera.position);
    mainCamera.getWorldDirection(_vDir);
    _vTarget.copy(_vPos).addScaledVector(_vDir, 10.0);

    const twoY = 2.0 * this.floorY;
    rCam.position.set(_vPos.x, twoY - _vPos.y, _vPos.z);
    rCam.up.set(0, 1, 0);
    rCam.lookAt(_vTarget.x, twoY - _vTarget.y, _vTarget.z);
    rCam.updateMatrixWorld(true);
    rCam.updateProjectionMatrix();

    // Update projective texture matrix BEFORE oblique clip distortion (Wait: oblique only alters Z, not X/Y/W!)
    // Actually applying oblique clip first is equally exact for X/Y/W, and ensures clip-plane matches Z.
    _clipPlaneWorld.setComponents(0, 1, 0, -(this.floorY + this.clipBias));
    applyObliqueClipPlane(rCam, _clipPlaneWorld);

    this.textureMatrix.copy(_biasMatrix);
    this.textureMatrix.multiply(rCam.projectionMatrix);
    this.textureMatrix.multiply(rCam.matrixWorldInverse);
    return true;
  }

  /**
   * Update dynamic ripples/puddles and render the mirrored scene into `this.renderTarget`.
   * Called automatically by GameRenderer.render() BEFORE the main HDR scene pass!
   */
  renderReflection(webglRenderer, scene, mainCamera, dt = 0.016, state = null) {
    if (this._disposed || !this.enabled || !webglRenderer || !scene || !mainCamera) return false;
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.1);
    this._time += safeDt;

    // Upgrade target to HalfFloat on first render if WebGL2 supports HDR render targets
    if (!this._hdrConfigured) {
      this._hdrConfigured = true;
      const hasHalfFloat =
        webglRenderer.capabilities?.isWebGL2 &&
        (webglRenderer.extensions?.has('EXT_color_buffer_float') ||
          webglRenderer.extensions?.has('EXT_color_buffer_half_float'));
      if (hasHalfFloat && this.renderTarget.texture.type !== THREE.HalfFloatType) {
        this.renderTarget.dispose();
        this.renderTarget = new THREE.WebGLRenderTarget(this.texWidth, this.texHeight, {
          type: THREE.HalfFloatType,
          format: THREE.RGBAFormat,
          minFilter: THREE.LinearFilter,
          magFilter: THREE.LinearFilter,
          depthBuffer: true,
          stencilBuffer: false,
        });
        this.renderTarget.texture.colorSpace = THREE.LinearSRGBColorSpace;
        this.renderTarget.texture.generateMipmaps = false;
        this.material.uniforms.uReflectTex.value = this.renderTarget.texture;
      }
    }

    // Sync phase & office emptying
    if (state) {
      if (typeof state.phaseBlend === 'number') this._targetPhaseBlend = state.phaseBlend;
      else if (state.phase === 1 || state.phase === 2) this._targetPhaseBlend = state.phase === 2 ? 1 : 0;
      if (typeof state.officeEmptying === 'number') this._officeEmptying = state.officeEmptying;
    }
    this._phaseBlend += (this._targetPhaseBlend - this._phaseBlend) * (1 - Math.exp(-safeDt * 4.5));

    // Update shockwave ripples
    for (let i = 0; i < MAX_RIPPLES; i++) {
      const r = this._ripples[i];
      if (r.age < r.duration) {
        r.age += safeDt;
        const rem = Math.max(0, 1 - r.age / r.duration);
        r.vec.z += safeDt * r.speed;
        r.vec.w = r.peak * rem * rem;
      } else {
        r.vec.w = 0;
      }
    }

    // Update wet coolant puddles (fade in & fade out smoothly)
    for (let i = 0; i < MAX_PUDDLES; i++) {
      const p = this._puddles[i];
      if (p.age < p.duration) {
        p.age += safeDt;
        const fadeIn = Math.min(1, p.age * 4.0);
        const fadeOut = Math.min(1, Math.max(0, (p.duration - p.age) * 1.2));
        p.vec.w = p.peak * fadeIn * fadeOut;
      } else {
        p.vec.w = 0;
      }
    }

    const u = this.material.uniforms;
    u.uTime.value = this._time;
    u.uPhaseBlend.value = this._phaseBlend;
    u.uOfficeEmptying.value = this._officeEmptying;

    if (mainCamera.position.y <= this.floorY + 0.08) {
      this.mesh.visible = false;
      return false;
    }
    this.mesh.visible = true;

    // The mirror picture is drawn every second or third time (30Hz on high, 20Hz on medium). In between, picture and
    // projection stay together as they were drawn: moved on alone, the projection shook the whole floor 30 times a
    // second whenever the camera moved. Only a cut or a very quick turn asks for a new one at once.
    mainCamera.updateMatrixWorld();
    mainCamera.getWorldDirection(_vDir);
    const seen = this._seenFrom || (this._seenFrom = { pos: new THREE.Vector3(1e9, 0, 0), dir: new THREE.Vector3(), fov: 0 });
    const jumped =
      seen.pos.distanceToSquared(mainCamera.position) > 0.8 * 0.8 ||
      seen.dir.dot(_vDir) < 0.9976 ||
      Math.abs(seen.fov - mainCamera.fov) > 3;
    const shouldRender = this._updates === 0 || jumped || (this._frameCount % this.updateInterval === 0);
    this._frameCount++;
    if (!shouldRender) return false;
    if (!this.updateReflectionCamera(mainCamera)) {
      this.mesh.visible = false;
      return false;
    }
    seen.pos.copy(mainCamera.position);
    mainCamera.getWorldDirection(seen.dir);
    seen.fov = mainCamera.fov;

    // Hide reflection overlay mesh + disable shadow map updates for max speed!
    const prevMeshVis = this.mesh.visible;
    const prevShadowAuto = webglRenderer.shadowMap.autoUpdate;
    const prevShadowNeeds = webglRenderer.shadowMap.needsUpdate;
    const prevTarget = webglRenderer.getRenderTarget();

    this.mesh.visible = false;
    webglRenderer.shadowMap.autoUpdate = false;
    webglRenderer.shadowMap.needsUpdate = false;
    webglRenderer.setRenderTarget(this.renderTarget);
    webglRenderer.clear(true, true, false);
    webglRenderer.render(scene, this.reflectCamera);

    webglRenderer.setRenderTarget(prevTarget);
    webglRenderer.shadowMap.autoUpdate = prevShadowAuto;
    webglRenderer.shadowMap.needsUpdate = prevShadowNeeds;
    this.mesh.visible = prevMeshVis;

    this._updates++;
    return true;
  }

  getStats() {
    return {
      enabled: this.enabled,
      quality: this.quality,
      updates: this._updates,
      resolution: `${this.texWidth}x${this.texHeight}`,
    };
  }

  dispose() {
    if (this._disposed) return;
    this._disposed = true;
    this.detachEventBus();
    if (this.mesh.parent) this.mesh.parent.remove(this.mesh);
    this.mesh.geometry?.dispose();
    this.material?.dispose();
    this.renderTarget?.dispose();
  }
}

export function createPlanarFloorReflection(scene, options = {}) {
  return new PlanarFloorReflection(scene, options);
}

export default PlanarFloorReflection;
