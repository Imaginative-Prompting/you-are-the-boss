/**
 * src/render/employee-combat-fx.js
 * Bespoke 3D World-Space Diegetic Employee Combat Tells, Hit/Miss Readability Popups,
 * and Signature Visual FX for ALL 13 Employees.
 *
 * Owner: Session 53 (@employees — Unexpected AAA Polish Expansion)
 * Native ES Module (.js) — uses importmap 'three', zero per-frame GC thrash,
 * ultra-low draw-call footprint (<= 11 draw calls total via GLSL ring shader +
 * pooled 96-instance InstancedMesh + pooled world-space callout sprites).
 *
 * Directly solves two core design pillars:
 *  1) "They also have stamina that runs out, and they run back to heal. You can see
 *     both, and both are your chance." -> Custom GLSL floor Stamina/Heal-Interrupt/
 *     Parry/Greed ring + rising Espresso Flask beacon readable from 18m away!
 *  2) "Somebody new understands quickly what to do, and always sees what's coming and
 *     why a blow hit or missed." -> Crisp world-space outcome tags (ROLL-CATCH,
 *     I-FRAMES, GUARD BREAK, HEAL INTERCEPT, EXHAUSTED, READ LIKE A DECK, +16px MISS)
 *     + bespoke 3D signature micro-FX for every single one of the 13 employees!
 */

import * as THREE from 'three';

const MAX_INSTANCES = 96;
const MAX_CALLOUT_SPRITES = 6;
const MAX_TETHER_VERTS = 18;

// Reusable scratch objects (zero per-frame allocations)
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();

// ---------------------------------------------------------------------------
// 1. Custom GLSL World-Space Floor Stamina / Heal / Parry / Greed Ring Shader
//    (1 draw call renders ALL live floor tells around the active employee!)
// ---------------------------------------------------------------------------

const FLOOR_RING_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FLOOR_RING_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;

  uniform float uTime;
  uniform float uStamina;       // 0..1
  uniform float uExhausted;     // 0 or 1
  uniform float uHealProgress;  // 0..1 (0 = not healing; 0..0.5 interruptible amber; >0.5 emerald)
  uniform float uFakeHeal;      // 0 or 1
  uniform float uGuardBroken;   // 0 or 1
  uniform float uParryMode;     // 1=active cyan, 2=whiff amber
  uniform float uParryFade;     // 0..1 how much of it is seen
  uniform float uHealFade;      // 0..1 how much of the heal ring is seen
  uniform float uGreedLevel;    // 0..1 (Chloe cyan -> amber -> crimson!)
  uniform float uBlocking;      // 0 or 1
  uniform float uActingCeo;     // 0 or 1
  uniform float uAttackTelegraph; // 0..1 during employee Heavy/Lunge/Counter windup
  uniform float uAttackYaw;       // radians facing direction in XZ
  uniform float uAttackTone;      // 0=amber heavy/lunge, 1=crimson overcommit, 2=cyan counter

  const float PI = 3.14159265;
  const float TAU = 6.28318530;

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    if (r > 1.0 || r < 0.22) discard;

    // Angle normalized 0..1 starting from top (+Z / north of ring) clockwise
    float ang = fract((atan(p.x, p.y) + PI) / TAU);

    vec3 col = vec3(0.0);
    float alpha = 0.0;

    // --- 0. Directional Attack Telegraph Wedge (r = 0.30 .. 0.96, 0 extra draw calls!) ---
    if (uAttackTelegraph > 0.02) {
      vec2 fwd = vec2(sin(uAttackYaw), -cos(uAttackYaw));
      vec2 pn = p / max(0.0001, r);
      float cone = dot(pn, fwd);
      float wedge = smoothstep(0.68, 0.86, cone) * smoothstep(0.28, 0.36, r) * (1.0 - smoothstep(0.86, 0.98, r));
      float wave = 0.55 + 0.45 * sin(r * 18.0 - uTime * 8.0);
      vec3 atkCol = uAttackTone > 1.5
        ? vec3(0.08, 0.94, 1.0)
        : uAttackTone > 0.5
          ? vec3(1.0, 0.16, 0.28)
          : vec3(1.0, 0.68, 0.14);
      float aW = wedge * uAttackTelegraph * (0.45 + 0.55 * wave) * 0.85;
      col = mix(col, atkCol * 1.4, aW);
      alpha = max(alpha, aW);
    }

    // --- 1. Outer Stamina Gauge Ring (r = 0.74 .. 0.87) ---
    float outerBand = smoothstep(0.73, 0.75, r) * (1.0 - smoothstep(0.86, 0.88, r));
    if (outerBand > 0.001) {
      // Subtle dark slate backing track
      col = mix(col, vec3(0.10, 0.14, 0.18), outerBand * 0.45);
      alpha = max(alpha, outerBand * 0.32);

      // Filled stamina arc
      float stamMask = step(ang, max(0.001, uStamina));
      vec3 stamCol = uStamina > 0.35
        ? vec3(0.05, 0.94, 0.58)
        : mix(vec3(1.0, 0.20, 0.28), vec3(1.0, 0.68, 0.12), uStamina / 0.35);

      // Every state of this ring (uExhausted, uParryFade, uBlocking ...) glides between 0 and 1, so nothing here switches on or off
      vec3 cOk = mix(col, stamCol, outerBand * stamMask);
      float aOk = max(alpha, outerBand * stamMask * 0.86);
      // Crimson exhaustion lock — unmistakable boss kill window!
      float pulse = 0.72 + 0.22 * sin(uTime * 5.0);
      float dash = step(0.42, fract(ang * 12.0 + uTime * 0.6));
      vec3 cOut = vec3(1.0, 0.14, 0.26) * (1.1 + 0.5 * pulse);
      float aOut = max(alpha, outerBand * (0.45 + 0.5 * dash * pulse));
      col = mix(cOk, cOut, uExhausted);
      alpha = mix(aOk, aOut, uExhausted);
    }

    // --- 2. Inner Combat Tell Ring (r = 0.48 .. 0.66) ---
    float innerBand = smoothstep(0.47, 0.49, r) * (1.0 - smoothstep(0.64, 0.67, r));

    // Heal progress ring (0..0.5 AMBER INTERRUPTIBLE -> >0.5 EMERALD COMPLETE!)
    if (uHealProgress > 0.005 && innerBand > 0.001) {
      float healFill = step(ang, uHealProgress);
      float pulse = 0.82 + 0.16 * sin(uTime * 5.0);
      vec3 hCol = uHealProgress < 0.50
        ? vec3(1.0, 0.72, 0.14) * (1.2 + 0.4 * pulse)
        : vec3(0.18, 1.0, 0.62) * 1.25;
      col = mix(col, hCol, innerBand * uHealFade * (0.35 + 0.65 * healFill));
      alpha = max(alpha, innerBand * uHealFade * (0.35 + 0.6 * healFill));
    }

    // Fake-Heal Bait subtle crooked flicker (amber stutter, no full emerald fill)
    if (uFakeHeal > 0.01 && innerBand > 0.001) {
      float stutter = step(0.55, fract(ang * 8.0 - uTime * 0.5)) * uFakeHeal;
      col = mix(col, vec3(1.0, 0.55, 0.10), innerBand * stutter);
      alpha = max(alpha, innerBand * stutter * 0.75);
    }

    // Guard-Broken fractured crimson-gold kneel indicator (1.5x damage!)
    if (uGuardBroken > 0.01 && innerBand > 0.001) {
      float shards = step(0.35, fract(ang * 6.0 + sin(uTime * 3.0) * 0.1)) * uGuardBroken;
      float pulse = 0.76 + 0.2 * sin(uTime * 5.0);
      col = mix(col, vec3(1.0, 0.26, 0.14) * 1.4, innerBand * shards);
      alpha = max(alpha, innerBand * shards * (0.7 + 0.3 * pulse));
    }

    // Parry Active (cyan hex glint) vs Parry Whiff (amber AUTH TIMEOUT punish!)
    if (uParryFade > 0.01 && innerBand > 0.001) {
      vec3 pCol = uParryMode > 1.5
        ? vec3(1.0, 0.58, 0.08) * 1.35
        : vec3(0.08, 0.92, 1.0) * 1.4;
      float flash = 0.8 + 0.18 * sin(uTime * 6.0);
      col = mix(col, pCol, innerBand * uParryFade);
      alpha = max(alpha, innerBand * 0.88 * flash * uParryFade);
    }
    float blockAmt = uBlocking * (1.0 - uParryFade);
    if (blockAmt > 0.01 && innerBand > 0.001) {
      col = mix(col, vec3(0.30, 0.72, 1.0), innerBand * 0.65 * blockAmt);
      alpha = max(alpha, innerBand * 0.52 * blockAmt);
    }

    // Chloe Greed Escalation Heat Halo (cyan -> amber -> crimson outer rim!)
    if (uGreedLevel > 0.25) {
      float greedRim = smoothstep(0.88, 0.92, r) * (1.0 - smoothstep(0.96, 1.0, r));
      vec3 gCol = uGreedLevel > 0.65
        ? vec3(1.0, 0.16, 0.28)
        : uGreedLevel > 0.45
          ? vec3(1.0, 0.66, 0.10)
          : vec3(0.0, 0.90, 1.0);
      float gPulse = 0.65 + 0.35 * sin(uTime * 5.0);
      col = mix(col, gCol * 1.35, greedRim);
      alpha = max(alpha, greedRim * gPulse * 0.92);
    }

    // Acting CEO Nemesis subtle golden prestige tick ring
    if (uActingCeo > 0.5) {
      float crownRim = smoothstep(0.91, 0.94, r) * (1.0 - smoothstep(0.97, 1.0, r));
      float ticks = step(0.6, fract(ang * 16.0 - uTime * 0.4));
      col = mix(col, vec3(1.0, 0.84, 0.28), crownRim * ticks);
      alpha = max(alpha, crownRim * ticks * 0.65);
    }

    if (alpha < 0.02) discard;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.95));
  }
`;

// ---------------------------------------------------------------------------
// 2. Custom GLSL Rising Espresso Flask Heal Beacon Shader (1 draw call!)
// ---------------------------------------------------------------------------

const HEAL_BEACON_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const HEAL_BEACON_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform float uProgress; // 0..1

  void main() {
    float spiral = sin(vUv.x * 18.8495 + vUv.y * 10.0 - uTime * 9.5) * 0.5 + 0.5;
    float verticalFade = smoothstep(0.0, 0.15, vUv.y) * (1.0 - smoothstep(0.55, 1.0, vUv.y));
    vec3 col = uProgress < 0.50
      ? vec3(1.0, 0.74, 0.18) // Warm amber interruptible window!
      : vec3(0.18, 1.0, 0.62); // Emerald heal completed burst!
    float a = verticalFade * (0.28 + 0.58 * pow(spiral, 1.8));
    if (a < 0.02) discard;
    gl_FragColor = vec4(col * 1.25, a * 0.72);
  }
`;

// ---------------------------------------------------------------------------
// 3. Callout Sprite Style Table (cached CanvasTextures — zero runtime thrash!)
// ---------------------------------------------------------------------------

const CALLOUT_STYLES = {
  ROLL_CATCH:       { label: 'ROLL-CATCH! 1.25x', bg: 'rgba(22,16,8,0.88)',  border: '#ffbe30', fg: '#ffd866' },
  GUARD_BREAK:      { label: 'GUARD BREAK! 1.5x', bg: 'rgba(32,10,12,0.92)', border: '#ff3b4e', fg: '#ff8a65' },
  HEAL_INTERCEPT:   { label: 'HEAL INTERCEPT!',   bg: 'rgba(30,18,6,0.92)',  border: '#ff922b', fg: '#ffd43b' },
  EXHAUSTED_PUNISH: { label: 'EXHAUSTED! 1.2x',   bg: 'rgba(34,8,14,0.90)',  border: '#ff2848', fg: '#ff6b81' },
  EXHAUSTED:        { label: '0 STAMINA!',        bg: 'rgba(34,8,14,0.86)',  border: '#ff2848', fg: '#ff8093' },
  GRABBED:          { label: 'TERMINATED!',       bg: 'rgba(34,6,12,0.92)',  border: '#ff2a4b', fg: '#ff5c77' },
  DODGED_IFRAMES:   { label: 'I-FRAMES',          bg: 'rgba(8,22,30,0.78)',  border: '#38e4ff', fg: '#8cf0ff' },
  BLOCKED:          { label: 'BLOCKED',           bg: 'rgba(14,20,30,0.82)', border: '#66a8ff', fg: '#a5cfff' },
  PARRIED:          { label: 'PARRIED!',          bg: 'rgba(6,28,32,0.92)',  border: '#00f0ff', fg: '#72f7ff' },
  CTRL_Z:           { label: 'CTRL+Z!',           bg: 'rgba(6,26,34,0.92)',  border: '#00e5ff', fg: '#80f4ff' },
  AUTH_TIMEOUT:     { label: 'AUTH TIMEOUT!',     bg: 'rgba(32,18,4,0.92)',  border: '#ffaa18', fg: '#ffd166' },
  READ_DECK:        { label: 'READ LIKE A DECK!', bg: 'rgba(26,20,6,0.92)',  border: '#ffe047', fg: '#fff3a1' },
  OOD_LOSS:         { label: 'OOD LOSS: NaN!',    bg: 'rgba(26,8,34,0.92)',  border: '#e040fb', fg: '#ff80ab' },
  FAKE_HEAL:        { label: 'FAKE HEAL BLUFF!',  bg: 'rgba(30,18,6,0.90)',  border: '#ffae2b', fg: '#ffe082' },
  PAGER_STUN:       { label: 'P0 PAGER STUN!',    bg: 'rgba(34,8,10,0.92)',  border: '#ff2e4c', fg: '#ff8a9b' },
  UNCHAINED:        { label: 'UNCHAINED!',        bg: 'rgba(26,18,6,0.92)',  border: '#ffd43b', fg: '#fff099' },
  SHORT_CIRCUIT:    { label: '480V SHORT-CIRCUIT!', bg: 'rgba(8,24,34,0.92)', border: '#40e0ff', fg: '#ffe066' },
  UX_REDLINE:       { label: '+16px MISS',        bg: 'rgba(28,8,22,0.88)',  border: '#ff3ea5', fg: '#ff85c8' },
  FORCE_P2:         { label: 'FOUNDER OVERRIDE!', bg: 'rgba(8,28,16,0.94)',  border: '#4cff1a', fg: '#a8ff8a' },
  LANYARD_TANGLE:   { label: 'LANYARD TANGLED!',  bg: 'rgba(18,28,12,0.90)', border: '#a8ff3e', fg: '#e2ff8a' },
  PAPERWORK_OPEN:   { label: 'PAPERWORK PUNISH!', bg: 'rgba(34,14,14,0.90)', border: '#ff5252', fg: '#ffd180' },
  OVER_READ:        { label: 'OVER-READ PUNISH!', bg: 'rgba(30,18,6,0.92)',  border: '#ffbe30', fg: '#ffe082' },
  BOX_POPPED:       { label: 'BOX HELMET POPPED!', bg: 'rgba(10,30,18,0.94)', border: '#00ff88', fg: '#99ffcb' },
  ACCESS_DENIED:    { label: 'ACCESS DENIED!',    bg: 'rgba(6,28,34,0.92)',  border: '#00f0ff', fg: '#72f7ff' },
  HONEYPOT_BAIT:    { label: 'HONEYPOT BAIT!',    bg: 'rgba(26,20,8,0.88)',  border: '#ffbe30', fg: '#ffe082' },
  VARIANT_B:        { label: 'VARIANT B PIVOT!',  bg: 'rgba(10,28,20,0.90)', border: '#00f5a0', fg: '#80ffd4' },
  GUARD_COUNTER:    { label: 'PER MY LAST EMAIL!', bg: 'rgba(32,20,6,0.92)', border: '#ffbe30', fg: '#ffe082' },
  FRAME_DESYNC:     { label: 'FRAME DESYNC!',     bg: 'rgba(18,10,32,0.92)', border: '#ff4d94', fg: '#80f4ff' },
  WR_BROKEN:        { label: 'WR PACE BROKEN!',   bg: 'rgba(34,8,14,0.92)',  border: '#ff3858', fg: '#ffd166' },
  OFF_SCRIPT:       { label: 'NOT IN PATCH NOTES!', bg: 'rgba(10,28,22,0.92)', border: '#00ff99', fg: '#80ffdb' },
};

/** What the HUD writes at the target anyway; drawn here too, it stood there twice. */
const SAID_BY_HUD = new Set([
  'ROLL_CATCH', 'GUARD_BREAK', 'HEAL_INTERCEPT', 'EXHAUSTED_PUNISH', 'EXHAUSTED', 'GRABBED', 'DODGED_IFRAMES', 'BLOCKED', 'PARRIED',
]);

/** Close to the camera a word covered a third of the picture: it gets at most a fourteenth of its height. */
const WORD_HEIGHT = 0.62;
const WORD_SHARE = 0.07;
function keepWordSmall(_renderer, _scene, camera) {
  if (!camera?.isPerspectiveCamera) return;
  const m = this.matrixWorld.elements;
  const v = camera.matrixWorldInverse.elements;
  const depth = -(v[2] * m[12] + v[6] * m[13] + v[10] * m[14] + v[14]);
  if (!(depth > 0.05)) return;
  const k = Math.min(1, (WORD_SHARE * 2 * depth) / (camera.projectionMatrix.elements[5] * WORD_HEIGHT));
  // Written from the sprite's own size: drawn twice, or while the fight is paused, it must not shrink again
  m[0] = this.scale.x * k;
  m[5] = this.scale.y * k;
}

// ---------------------------------------------------------------------------
// 4. Main Class: EmployeeCombatFX
// ---------------------------------------------------------------------------

export class EmployeeCombatFX {
  /**
   * @param {THREE.Scene} scene
   * @param {Object} [options]
   */
  constructor(scene, options = {}) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.name = 'EmployeeCombatFXGroup';
    if (scene && typeof scene.add === 'function') {
      scene.add(this.group);
    }

    this._time = 0;
    this._unsubs = [];
    this._prevEmpState = null;
    this._prevGreedStage = 0;
    this._prevEmpId = null;
    this._prevWeaponMode = null;
    this._prevFlags = {
      lanyardTangled: false,
      phoneRecording: false,
      bladeEmbedded: false,
      clipboardCheck: false,
      boxKnockedOff: false,
      overrideSurge: false,
      overReadExposed: false,
      oodGlitch: false,
      waferAegisReflect: false,
      authTimeout: false,
      iaidoReady: false,
      variantBActive: false,
      guardCounterGlint: false,
      noHitBroken: false,
      offScriptGlitch: false,
    };

    // 1) Floor Stamina + Status Ring (1 draw call)
    this._ringUniforms = {
      uTime: { value: 0 },
      uStamina: { value: 1 },
      uExhausted: { value: 0 },
      uHealProgress: { value: 0 },
      uFakeHeal: { value: 0 },
      uGuardBroken: { value: 0 },
      uParryMode: { value: 0 },
      uParryFade: { value: 0 },
      uHealFade: { value: 0 },
      uGreedLevel: { value: 0 },
      uBlocking: { value: 0 },
      uActingCeo: { value: 0 },
      uAttackTelegraph: { value: 0 },
      uAttackYaw: { value: 0 },
      uAttackTone: { value: 0 },
    };
    const ringGeo = new THREE.PlaneGeometry(2.55, 2.55);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.ShaderMaterial({
      vertexShader: FLOOR_RING_VERT,
      fragmentShader: FLOOR_RING_FRAG,
      uniforms: this._ringUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this._ringMesh = new THREE.Mesh(ringGeo, ringMat);
    this._ringMesh.position.y = 0.035;
    this._ringMesh.renderOrder = 6;
    this._ringMesh.frustumCulled = false;
    this.group.add(this._ringMesh);

    // 2) Rising Espresso Flask Heal Beacon (1 draw call, hidden when not healing)
    this._beaconUniforms = {
      uTime: { value: 0 },
      uProgress: { value: 0 },
    };
    const beaconGeo = new THREE.CylinderGeometry(0.68, 0.92, 2.9, 18, 1, true);
    beaconGeo.translate(0, 1.45, 0);
    const beaconMat = new THREE.ShaderMaterial({
      vertexShader: HEAL_BEACON_VERT,
      fragmentShader: HEAL_BEACON_FRAG,
      uniforms: this._beaconUniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    this._beaconMesh = new THREE.Mesh(beaconGeo, beaconMat);
    this._beaconMesh.visible = false;
    this._beaconMesh.renderOrder = 7;
    this.group.add(this._beaconMesh);

    // 3) Pooled 96-instance InstancedMesh for ALL 13 employees' bespoke micro-props & shards (1 draw call!)
    const shardGeo = new THREE.BoxGeometry(0.16, 0.16, 0.045);
    const shardMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this._instMesh = new THREE.InstancedMesh(shardGeo, shardMat, MAX_INSTANCES);
    this._instMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this._instMesh.count = 0;
    this._instMesh.frustumCulled = false;
    this._instMesh.renderOrder = 8;
    this.group.add(this._instMesh);

    this._particles = [];
    for (let i = 0; i < MAX_INSTANCES; i++) {
      this._particles.push({
        active: false,
        life: 0,
        maxLife: 1,
        x: 0, y: 0, z: 0,
        vx: 0, vy: 0, vz: 0,
        rx: 0, ry: 0, rz: 0,
        vrx: 0, vry: 0, vrz: 0,
        sx: 1, sy: 1, sz: 1,
        gravity: 7.5,
        color: 0x00e5ff,
      });
    }

    // 4) Chloe's 3D Floating UX Redline Annotation Box + Live Boss-to-Chloe Dimension Line (1 draw call!)
    this._uxBoxMesh = this._buildUXRedlineBox();
    this._uxBoxMesh.visible = false;
    this._uxBoxTimer = 0;
    this.group.add(this._uxBoxMesh);

    const redlineVerts = new Float32Array(12 * 3); // main span + 2 end-caps + dashed ticks
    const redlineGeo = new THREE.BufferGeometry();
    redlineGeo.setAttribute('position', new THREE.BufferAttribute(redlineVerts, 3));
    const redlineMat = new THREE.LineBasicMaterial({
      color: 0xff3ea5,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
    });
    this._redlineDimLine = new THREE.LineSegments(redlineGeo, redlineMat);
    this._redlineDimLine.visible = false;
    this._redlineDimLine.frustumCulled = false;
    this._redlineDimTimer = 0;
    this.group.add(this._redlineDimLine);

    // 5) Dynamic Energy Arc / Tether Line (Quinn Red-Tape, Sora Blink, Maren P2 Override, Hank 480V) (1 draw call!)
    const arcPositions = new Float32Array(MAX_TETHER_VERTS * 3);
    const arcGeo = new THREE.BufferGeometry();
    arcGeo.setAttribute('position', new THREE.BufferAttribute(arcPositions, 3));
    const arcMat = new THREE.LineBasicMaterial({
      color: 0xff2848,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
    });
    this._arcLine = new THREE.Line(arcGeo, arcMat);
    this._arcLine.visible = false;
    this._arcLine.frustumCulled = false;
    this._arcTimer = 0;
    this._arcStart = new THREE.Vector3();
    this._arcEnd = new THREE.Vector3();
    this._arcJitter = 0.18;
    this.group.add(this._arcLine);

    // 6) Pooled World-Space Callout Sprites (cached textures, up to 6 draw calls max)
    this._textureCache = new Map();
    this._callouts = [];
    for (let i = 0; i < MAX_CALLOUT_SPRITES; i++) {
      const mat = new THREE.SpriteMaterial({
        transparent: true,
        opacity: 0,
        depthTest: false,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      sprite.renderOrder = 20;
      sprite.onBeforeRender = keepWordSmall;
      this.group.add(sprite);
      this._callouts.push({
        sprite,
        active: false,
        life: 0,
        maxLife: 1.0,
        vy: 0.9,
        baseScaleX: 2.3,
        baseScaleY: 0.62,
      });
    }

    // Track geometries/materials for clean dispose()
    this._disposables = [ringGeo, ringMat, beaconGeo, beaconMat, shardGeo, shardMat, arcGeo, arcMat, redlineGeo, redlineMat];
    if (options.eventBus) {
      this.attachEventBus(options.eventBus);
    }
  }

  _buildUXRedlineBox() {
    // Wireframe selection bounding box + 4 corner ticks (classic vector UX editor frame!)
    const w = 1.15;
    const h = 1.85;
    const hw = w * 0.5;
    const verts = new Float32Array([
      // Outer rectangle
      -hw, 0, 0,   hw, 0, 0,
       hw, 0, 0,   hw, h, 0,
       hw, h, 0,  -hw, h, 0,
      -hw, h, 0,  -hw, 0, 0,
      // Center crosshair guides
      -hw - 0.25, h * 0.5, 0, -hw, h * 0.5, 0,
       hw, h * 0.5, 0,  hw + 0.25, h * 0.5, 0,
      0, h, 0, 0, h + 0.24, 0,
      // Corner handles (4 small ticks)
      -hw - 0.08, -0.08, 0, -hw + 0.08, -0.08, 0,
       hw - 0.08, -0.08, 0,  hw + 0.08, -0.08, 0,
      -hw - 0.08, h + 0.08, 0, -hw + 0.08, h + 0.08, 0,
       hw - 0.08, h + 0.08, 0,  hw + 0.08, h + 0.08, 0,
    ]);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    const mat = new THREE.LineBasicMaterial({
      color: 0xff3ea5,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
    });
    return new THREE.LineSegments(geo, mat);
  }

  /**
   * Subscribe cleanly to EventBus combat/employee/worklink events.
   */
  attachEventBus(bus) {
    this.detach();
    if (!bus || typeof bus.on !== 'function') return () => {};
    const bind = (evt, fn) => {
      try {
        const off = bus.on(evt, (payload) => {
          try { fn(payload); } catch { /* never crash render loop */ }
        });
        if (typeof off === 'function') this._unsubs.push(off);
      } catch { /* ignore */ }
    };

    bind('emp:hit', (ev) => this.handleCombatEvent({ type: 'emp:hit', ...ev }));
    bind('emp:parry', (ev) => this.handleCombatEvent({ type: 'emp:parry', ...ev }));
    bind('emp:block', (ev) => this.handleCombatEvent({ type: 'emp:block', ...ev }));
    bind('emp:dodge', (ev) => this.handleCombatEvent({ type: 'emp:dodge', ...ev }));
    bind('emp:heal:interrupted', (ev) => this.handleCombatEvent({ type: 'emp:heal:interrupted', ...ev }));
    bind('employee:state', (ev) => this.handleCombatEvent({ type: 'employee:state', ...ev }));
    bind('worklink:feinted', (ev) => this.handleCombatEvent({ type: 'worklink:feinted', ...ev }));
    bind('emp:tether_break', (ev) => this.handleCombatEvent({ type: 'emp:tether_break', ...ev }));
    bind('hank:panel-short-circuit', (ev) => this.handleCombatEvent({ type: 'hank:panel-short-circuit', ...ev }));
    return () => this.detach();
  }

  detach() {
    for (const off of this._unsubs) {
      try { off(); } catch { /* ignore */ }
    }
    this._unsubs.length = 0;
  }

  /**
   * Spawn a burst of pooled 3D micro-props / sparks.
   */
  spawnBurst(x, y, z, opts = {}) {
    const count = Math.min(20, opts.count || 10);
    const color = opts.color ?? 0x00e5ff;
    const speed = opts.speed ?? 4.5;
    const up = opts.up ?? 3.8;
    const sx = opts.sx ?? 1.0;
    const sy = opts.sy ?? 1.0;
    const sz = opts.sz ?? 1.0;
    const gravity = opts.gravity ?? 8.0;
    const life = opts.life ?? 0.75;

    let spawned = 0;
    for (let i = 0; i < MAX_INSTANCES && spawned < count; i++) {
      const p = this._particles[i];
      if (p.active) continue;
      const a = (spawned / count) * Math.PI * 2 + (this._time * 3.7 + i) * 0.7;
      const spd = speed * (0.55 + ((i * 37) % 10) * 0.06);
      p.active = true;
      p.life = life * (0.75 + ((i * 19) % 10) * 0.04);
      p.maxLife = p.life;
      p.x = x + Math.cos(a) * 0.25;
      p.y = y + 0.1 * (spawned % 3);
      p.z = z + Math.sin(a) * 0.25;
      p.vx = Math.cos(a) * spd;
      p.vy = up * (0.6 + ((i * 23) % 10) * 0.06);
      p.vz = Math.sin(a) * spd;
      p.rx = a;
      p.ry = a * 0.7;
      p.rz = 0;
      p.vrx = 4.0 + (i % 5) * 1.6;
      p.vry = 5.0 + (i % 4) * 1.8;
      p.vrz = 3.0;
      p.sx = sx;
      p.sy = sy;
      p.sz = sz;
      p.gravity = gravity;
      p.color = Array.isArray(color) ? color[spawned % color.length] : color;
      spawned += 1;
    }
  }

  /**
   * Show Chloe's 3D UX Redline Selection Box + optional live Boss-to-Chloe Dimension Line!
   */
  triggerUXBox(x, y, z, colorHex = 0xff3ea5, duration = 0.95, yaw = 0, bossPos = null) {
    this._uxBoxMesh.position.set(x, y, z);
    this._uxBoxMesh.rotation.y = yaw;
    this._uxBoxMesh.material.color.setHex(colorHex);
    this._uxBoxMesh.material.opacity = 0.95;
    this._uxBoxMesh.visible = true;
    this._uxBoxTimer = Math.max(this._uxBoxTimer, duration);

    // Also snap a crisp UX measurement dimension-line `|←── +XXpx MISS ──→|` between Boss & Chloe!
    if (bossPos && colorHex === 0xff3ea5) {
      const bx = bossPos.x || 0;
      const bz = bossPos.z || 0;
      const dx = x - bx;
      const dz = z - bz;
      const len = Math.max(0.001, Math.hypot(dx, dz));
      const px = (-dz / len) * 0.28;
      const pz = (dx / len) * 0.28;
      const yH = 1.15;
      const arr = this._redlineDimLine.geometry.attributes.position.array;
      // 1) Main horizontal measurement span (split in 2 halves around center label gap)
      const mx = (bx + x) * 0.5;
      const mz = (bz + z) * 0.5;
      const gap = Math.min(0.45, len * 0.18);
      const ux = dx / len;
      const uz = dz / len;
      arr.set([
        bx, yH, bz,  mx - ux * gap, yH, mz - uz * gap,
        mx + ux * gap, yH, mz + uz * gap,  x, yH, z,
        // 2) Boss-side perpendicular end-cap
        bx - px, yH, bz - pz,  bx + px, yH, bz + pz,
        // 3) Chloe-side perpendicular end-cap
        x - px, yH, z - pz,  x + px, yH, z + pz,
        // 4) Vertical tick marks at ends
        bx, yH - 0.24, bz,  bx, yH + 0.24, bz,
        x, yH - 0.24, z,  x, yH + 0.24, z,
      ]);
      this._redlineDimLine.geometry.attributes.position.needsUpdate = true;
      this._redlineDimLine.material.opacity = 0.94;
      this._redlineDimLine.visible = true;
      this._redlineDimTimer = Math.max(this._redlineDimTimer, duration);
    }
  }

  /**
   * Show a dynamic 3D arc/tether between two world points (Quinn tether, Sora blink, Maren P2 override, Hank 480V).
   */
  triggerArc(ax, ay, az, bx, by, bz, colorHex = 0xff2848, duration = 0.55, jitter = 0.20) {
    this._arcStart.set(ax, ay, az);
    this._arcEnd.set(bx, by, bz);
    this._arcLine.material.color.setHex(colorHex);
    this._arcLine.visible = true;
    this._arcTimer = Math.max(this._arcTimer, duration);
    this._arcJitter = jitter;
  }

  /**
   * Spawn a crisp world-space floating readability tag (cached CanvasTexture!).
   */
  spawnCallout(styleKey, x, y, z, customLabel = null) {
    if (SAID_BY_HUD.has(styleKey)) return; // the word at the target says it already
    const baseStyle = CALLOUT_STYLES[styleKey] || CALLOUT_STYLES.UX_REDLINE;
    const label = customLabel || baseStyle.label;
    const tex = this._getCalloutTexture(styleKey, label, baseStyle);
    if (!tex) return;

    // One word at a time: the one that's up gets long enough to be read, then the next takes its place
    let slot = this._callouts.find((c) => c.active);
    if (slot && slot.maxLife - slot.life < 0.4) return;
    if (!slot) slot = this._callouts[0];
    slot.active = true;
    slot.life = 1.05;
    slot.maxLife = 1.05;
    slot.vy = 0.95;
    slot.sprite.material.map = tex;
    slot.sprite.material.opacity = 0; // grows in with the next update
    slot.sprite.material.needsUpdate = true;
    slot.sprite.position.set(x, y + 2.15, z);
    slot.sprite.scale.set(slot.baseScaleX * 0.65, slot.baseScaleY * 0.65, 1);
    slot.sprite.visible = true;
  }

  _getCalloutTexture(styleKey, label, style) {
    const cacheKey = `${styleKey}:${label}`;
    if (this._textureCache.has(cacheKey)) return this._textureCache.get(cacheKey);
    if (typeof document === 'undefined' || !document.createElement) return null;

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.clearRect(0, 0, 512, 128);
    // Crisp pill frame
    ctx.fillStyle = style.bg;
    ctx.strokeStyle = style.border;
    ctx.lineWidth = 6;
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(14, 18, 484, 92, 18);
    } else {
      ctx.rect(14, 18, 484, 92);
    }
    ctx.fill();
    ctx.stroke();

    // Bold enterprise-meets-soulslike typography
    ctx.font = '800 38px Inter, system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = style.fg;
    ctx.fillText(label, 256, 66, 456);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    this._textureCache.set(cacheKey, tex);
    return tex;
  }

  /**
   * Process structured simulation / EventBus events into unmistakable 3D FX!
   */
  handleCombatEvent(ev, empState = null, bossState = null) {
    if (!ev || !ev.type) return;
    const px = ev.pos?.x ?? ev.x ?? empState?.x ?? 0;
    const pz = ev.pos?.z ?? ev.z ?? empState?.z ?? 0;
    const empId = String(ev.employeeId || empState?.id || '').toLowerCase();

    if (ev.type === 'emp:hit') {
      const out = ev.outcome || ev.reason || 'HIT';
      if (out === 'ROLL_CATCH') {
        this.spawnCallout('ROLL_CATCH', px, 0.2, pz);
        this.spawnBurst(px, 1.0, pz, { count: 14, color: [0xffd84a, 0xff7b00], speed: 6.2, up: 4.5 });
      } else if (out === 'GUARD_BREAK') {
        this.spawnCallout('GUARD_BREAK', px, 0.2, pz);
        // Toby's sticky notes or Chloe's shattered tablet glass!
        const cols = empId.includes('toby') ? [0xffe838, 0xff5a8a, 0x38ff8c] : [0x00e5ff, 0xff3b4e, 0xffffff];
        this.spawnBurst(px, 1.2, pz, { count: 18, color: cols, speed: 6.8, up: 5.0, sx: 1.4, sy: 1.1, sz: 0.4 });
      } else if (out === 'HEAL_INTERCEPT') {
        this.spawnCallout('HEAL_INTERCEPT', px, 0.2, pz);
        this.spawnBurst(px, 1.3, pz, { count: 16, color: [0xffaa22, 0x4cff1a, 0xfff0b3], speed: 5.5, up: 5.2 });
      } else if (out === 'EXHAUSTED_PUNISH') {
        this.spawnCallout('EXHAUSTED_PUNISH', px, 0.2, pz);
        this.spawnBurst(px, 1.0, pz, { count: 12, color: 0xff2848, speed: 5.4, up: 4.0 });
      } else if (out === 'GRABBED') {
        this.spawnCallout('GRABBED', px, 0.2, pz);
      } else if (out === 'DODGED_IFRAMES') {
        this.spawnCallout('DODGED_IFRAMES', px, 0.0, pz);
      }
      return;
    }

    if (ev.type === 'emp:parry') {
      const isChloe = empId.includes('chloe') || empId.includes('02');
      this.spawnCallout(isChloe ? 'CTRL_Z' : 'PARRIED', px, 0.2, pz);
      this.spawnBurst(px, 1.15, pz, { count: 14, color: [0x00f0ff, 0xffffff], speed: 6.0, up: 4.2 });
      if (isChloe) {
        this.triggerUXBox(px, 0.08, pz, 0x00e5ff, 0.7, empState?.yaw || 0);
      }
      return;
    }

    if (ev.type === 'emp:block') {
      if (ev.guardBroken) {
        this.spawnCallout('GUARD_BREAK', px, 0.2, pz);
        const cols = empId.includes('toby') ? [0xffe838, 0xff5a8a, 0x38ff8c] : [0x00e5ff, 0xff3b4e];
        this.spawnBurst(px, 1.2, pz, { count: 18, color: cols, speed: 6.5, up: 5.2, sx: 1.4, sy: 1.1 });
      } else {
        this.spawnCallout('BLOCKED', px, 0.0, pz);
        this.spawnBurst(px, 1.1, pz, { count: 7, color: 0x66b2ff, speed: 4.0, up: 2.8 });
      }
      return;
    }

    if (ev.type === 'emp:dodge') {
      // Devon drops fluttering onboarding sticky notes on panic rolls!
      if (empId.includes('devon') || empId.includes('01') || ev.isPanicRoll) {
        this.spawnBurst(px, 1.1, pz, {
          count: 6,
          color: [0xfff05a, 0x70ff98, 0xffb347],
          speed: 2.6,
          up: 2.8,
          gravity: 2.6,
          sx: 0.9,
          sy: 0.9,
          sz: 0.15,
          life: 1.1,
        });
      }
      // Sora Gradient Blink warp ribbon!
      if (ev.isBlink && bossState) {
        this.triggerArc(px - (ev.dir?.x || 0) * 4.5, 1.0, pz - (ev.dir?.z || 0) * 4.5, px, 1.0, pz, 0xb366ff, 0.55, 0.16);
      }
      return;
    }

    if (ev.type === 'emp:heal:interrupted') {
      this.spawnCallout('HEAL_INTERCEPT', px, 0.2, pz);
      return;
    }

    if (ev.type === 'worklink:feinted') {
      this.spawnCallout(ev.reason === 'bluff_called' ? 'FAKE_HEAL' : 'READ_DECK', px, 0.35, pz);
      this.spawnBurst(px, 1.35, pz, { count: 12, color: [0xffe047, 0x4cff1a], speed: 5.2, up: 4.8 });
      return;
    }

    if (ev.type === 'emp:tether_break') {
      this.spawnCallout('UNCHAINED', px, 0.25, pz);
      this.spawnBurst(px, 1.1, pz, { count: 16, color: [0xff2848, 0xffd43b], speed: 6.8, up: 4.5 });
      return;
    }

    if (ev.type === 'hank:panel-short-circuit') {
      this.spawnCallout('SHORT_CIRCUIT', px, 0.25, pz);
      this.spawnBurst(px, 1.2, pz, { count: 18, color: [0x40e0ff, 0xffe066, 0xffffff], speed: 6.6, up: 4.8 });
      return;
    }

    if (ev.type === 'employee:state') {
      switch (ev.subtype) {
        case 'ux_redline_critique':
          this.triggerUXBox(px, 0.08, pz, 0xff3ea5, 1.05, empState?.yaw || 0, bossState);
          this.spawnCallout(
            'UX_REDLINE',
            bossState ? ((bossState.x || 0) + px) * 0.5 : px,
            0.05,
            bossState ? ((bossState.z || 0) + pz) * 0.5 : pz,
            ev.detail?.label || '+16px MISS'
          );
          break;
        case 'exhausted':
          this.spawnCallout('EXHAUSTED', px, 0.1, pz);
          this.spawnBurst(px, 1.4, pz, { count: 8, color: 0xff4d6d, speed: 2.2, up: 3.2, gravity: 1.5 });
          break;
        case 'parry_whiff':
          this.spawnCallout('AUTH_TIMEOUT', px, 0.15, pz);
          this.spawnBurst(px, 1.1, pz, { count: 8, color: 0xffaa18, speed: 3.8, up: 2.6 });
          break;
        case 'ood_glitch':
          this.spawnCallout('OOD_LOSS', px, 0.2, pz);
          this.spawnBurst(px, 1.1, pz, { count: 12, color: [0xe040fb, 0xff2848, 0x00e5ff], speed: 5.0, up: 4.0 });
          break;
        case 'pager_stun':
          this.spawnCallout('PAGER_STUN', px, 0.2, pz);
          this.spawnBurst(px, 1.0, pz, { count: 10, color: 0xff2e4c, speed: 4.2, up: 3.5 });
          break;
        case 'fake_heal_bait':
          this.spawnCallout('FAKE_HEAL', px, 0.15, pz);
          break;
        case 'force_phase2':
          this.spawnCallout('FORCE_P2', px, 0.3, pz);
          if (bossState) {
            this.triggerArc(px, 1.0, pz, bossState.x || 0, 1.1, bossState.z || 0, 0x4cff1a, 0.95, 0.35);
          }
          break;
        default:
          break;
      }
    }
  }

  /**
   * Per-frame 60Hz update (zero allocations).
   */
  update(dt, empState, bossState = null, frameEvents = null) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
    this._time += safeDt;

    // 1. Ingest optional direct frameEvents array from ai-brain stepResult
    if (Array.isArray(frameEvents) && frameEvents.length > 0) {
      for (let i = 0; i < frameEvents.length; i++) {
        this.handleCombatEvent(frameEvents[i], empState, bossState);
      }
    }

    // 2. Sync diegetic floor ring & heal beacon to live employee state
    const alive = Boolean(empState && empState.state !== 'dead' && empState.actionState !== 'DEAD' && (empState.hp ?? 1) > 0);
    this._ringMesh.visible = alive;
    if (alive) {
      const ex = empState.x || 0;
      const ez = empState.z || 0;
      const vf = empState.visualFlags || {};
      const maxStam = Math.max(1, empState.maxStamina || 100);
      const stamRatio = Math.max(0, Math.min(1, (empState.stamina ?? maxStam) / maxStam));
      const isExhausted = Boolean(empState.isExhausted || empState.state === 'exhausted' || vf.exhausted);
      const isHealing = Boolean(empState.isHealing || empState.state === 'heal' || vf.healing);
      const isFakeHeal = Boolean(empState.state === 'fake_heal' || vf.fakeHealBait);
      const isGuardBroken = Boolean(empState.isGuardBroken || empState.state === 'guard_broken' || vf.guardBroken);
      const isParrying = Boolean(empState.isParrying || empState.state === 'parry' || vf.parryStance || vf.parryGlint || vf.honeypotBait);
      const isParryWhiff = Boolean(empState.state === 'parry_whiff' || vf.parryWhiff || vf.authTimeout);
      const isBlocking = Boolean(empState.isBlocking || empState.state === 'block' || vf.blocking);
      const greedLevel = Number(vf.greedLevel || 0);
      const healProg = isHealing ? Math.max(0.02, Number(empState.healProgress ?? vf.healProgress ?? 0.25)) : 0;

      this._ringMesh.position.set(ex, 0.035, ez);
      this._ringUniforms.uTime.value = this._time;
      this._ringUniforms.uStamina.value = stamRatio;
      const glide = (name, on) => {
        const u = this._ringUniforms[name];
        u.value += ((on ? 1 : 0) - u.value) * (1 - Math.exp(-safeDt * (on ? 16 : 8)));
        if (u.value < 0.004) u.value = 0;
      };
      glide('uExhausted', isExhausted);
      glide('uHealFade', healProg > 0);
      if (healProg > 0 || this._ringUniforms.uHealFade.value === 0) this._ringUniforms.uHealProgress.value = healProg;
      glide('uFakeHeal', isFakeHeal);
      glide('uGuardBroken', isGuardBroken);
      glide('uParryFade', isParryWhiff || isParrying);
      if (isParryWhiff || isParrying) this._ringUniforms.uParryMode.value = isParryWhiff ? 2 : 1;
      this._ringUniforms.uGreedLevel.value = greedLevel;
      glide('uBlocking', isBlocking);
      this._ringUniforms.uActingCeo.value = (vf.isActingCeo || empState.isActingCeo) ? 1 : 0;

      // Directional Attack Telegraph Wedge (Heavy / Lunge / Counter-Riposte windup readability — 0 extra DC!)
      let atkTele = 0;
      let atkTone = 0;
      if (empState.state === 'attack' && empState.activeAttack) {
        const atk = empState.activeAttack;
        const windup = Math.max(0.12, Number(atk.windup ?? atk.windupSec ?? 0.35));
        const el = Number(empState.moveElapsed ?? 0);
        const isDangerMove = atk.kind === 'heavy' || atk.kind === 'lunge' || atk.kind === 'counter' || greedLevel >= 0.5;
        if (isDangerMove && el <= windup + 0.12) {
          atkTele = Math.min(1, 0.35 + (el / windup) * 0.65);
          atkTone = atk.kind === 'counter' ? 2 : greedLevel >= 0.75 ? 1 : 0;
        }
      }
      // The wedge fades when the blow has landed instead of being gone in one picture
      const teleWas = this._ringUniforms.uAttackTelegraph.value;
      this._ringUniforms.uAttackTelegraph.value = atkTele > teleWas ? Math.min(atkTele, teleWas + safeDt * 7) : Math.max(atkTele, teleWas - safeDt * 5);
      if (atkTele <= 0) atkTone = this._ringUniforms.uAttackTone.value;
      this._ringUniforms.uAttackYaw.value = Number(empState.yaw || 0);
      this._ringUniforms.uAttackTone.value = atkTone;

      // Rising Espresso Flask Heal Beacon (ONLY for real heals, NEVER fake-heal baits!)
      this._beaconMesh.visible = isHealing && !isFakeHeal;
      if (this._beaconMesh.visible) {
        this._beaconMesh.position.set(ex, 0.02, ez);
        this._beaconUniforms.uTime.value = this._time;
        this._beaconUniforms.uProgress.value = healProg;
      }

      // Reset transition trackers if a new employee arrived
      if (empState.id !== this._prevEmpId) {
        this._prevEmpId = empState.id;
        this._prevEmpState = empState.state;
        this._prevGreedStage = 0;
        this._prevWeaponMode = vf.weaponMode || null;
        for (const k of Object.keys(this._prevFlags)) this._prevFlags[k] = false;
      }

      const idLow = String(empState.id || '').toLowerCase();

      // --- EMP #01 DEVON (@52): Sticky-note spills, Lanyard Tangle sparks, Phone P2 Flash! ---
      if (vf.stickyNoteBurst && Math.sin(this._time * 18) > 0.85) {
        this.spawnBurst(ex, 1.15, ez, {
          count: 4, color: [0xfff05a, 0x70ff98], speed: 2.8, up: 3.0, gravity: 2.5, sx: 0.85, sy: 0.85, sz: 0.15, life: 0.95,
        });
      }
      if (vf.lanyardTangled && !this._prevFlags.lanyardTangled) {
        this.spawnCallout('LANYARD_TANGLE', ex, 0.2, ez);
        this.spawnBurst(ex, 1.0, ez, { count: 10, color: [0xb8ff3c, 0xffaa18], speed: 4.0, up: 3.4 });
      }
      if (vf.phoneRecording && !this._prevFlags.phoneRecording) {
        this.spawnBurst(ex, 1.55, ez, { count: 10, color: [0xffffff, 0xc8f4ff], speed: 5.5, up: 3.5, life: 0.4 });
      }

      // --- EMP #02 CHLOE (@53): Bezier anchor cubes, UX Redline Box & Ctrl+Z! ---
      const greedStage = Number(vf.greedStage || (greedLevel >= 0.8 ? 3 : greedLevel >= 0.45 ? 2 : 0));
      if (greedStage >= 2 && greedStage !== this._prevGreedStage) {
        this.spawnBurst(ex, 1.15, ez, {
          count: greedStage >= 3 ? 12 : 7,
          color: greedStage >= 3 ? [0xff2848, 0xffaa18] : [0xffaa18, 0x00e5ff],
          speed: 3.6, up: 2.8, gravity: 3.0, sx: 0.7, sy: 0.7, sz: 0.7, life: 0.65,
        });
      }
      this._prevGreedStage = greedStage;
      if (vf.redlineFlash && this._uxBoxTimer <= 0.05) {
        this.triggerUXBox(ex, 0.08, ez, 0xff3ea5, 0.9, empState.yaw || 0, bossState);
      }

      // --- EMP #03 MARCUS (@54): Blazing KPI Growth-Arrow chevron trail, Variant-B Pivot & Burn-Rate! ---
      if (idLow.includes('marcus') && empState.state === 'attack' && this._prevEmpState !== 'attack') {
        const cols = vf.burnRateAura ? [0xff5a1f, 0xffaa22] : vf.variantBActive ? [0x00f5a0, 0x38ff7a] : [0xffae2b, 0x38ff7a];
        this.spawnBurst(ex, 1.0, ez, { count: 8, color: cols, speed: 4.8, up: 2.6, sx: 1.2, sy: 0.5, sz: 0.5 });
      }
      if (vf.variantBActive && !this._prevFlags.variantBActive) {
        this.spawnCallout('VARIANT_B', ex, 0.2, ez);
        this.spawnBurst(ex, 1.1, ez, { count: 10, color: [0x00f5a0, 0xffaa22], speed: 5.0, up: 3.2 });
      }

      // --- EMP #05 TOBY (@56): Golden-Amber Guard Counter Glint ('Per My Last Email!') ---
      if (vf.guardCounterGlint && !this._prevFlags.guardCounterGlint) {
        this.spawnCallout('GUARD_COUNTER', ex, 0.2, ez);
        this.spawnBurst(ex, 1.2, ez, { count: 10, color: [0xffbe30, 0xffffff], speed: 4.6, up: 3.4 });
      }

      // --- EMP #06 ELENA (@57): Chromatic Vertex/Fragment Shader Flurry, Profiling Glint & Frame Desync! ---
      if (idLow.includes('elena')) {
        if ((vf.customState === 'render_pass_flurry' || vf.customState === 'compute_clone_echo') && Math.sin(this._time * 20) > 0.84) {
          this.spawnBurst(ex, 1.15, ez, { count: 6, color: [0x00f0b5, 0xff4d94, 0xffaa22], speed: 5.0, up: 3.0, life: 0.5 });
        }
        if (vf.oodGlitch && !this._prevFlags.oodGlitch) {
          this.spawnCallout('FRAME_DESYNC', ex, 0.25, ez);
          this.spawnBurst(ex, 1.15, ez, { count: 12, color: [0x00f0b5, 0xff4d94], speed: 5.2, up: 4.0 });
        }
      }

      // --- EMP #07 DARIUS (@58): Zero-Trust ACCESS DENIED, AUTH TIMEOUT whiff, Iaido sheath glint! ---
      if ((vf.authTimeout || vf.parryWhiff) && !this._prevFlags.authTimeout && idLow.includes('darius')) {
        this.spawnCallout('AUTH_TIMEOUT', ex, 0.2, ez);
        this.spawnBurst(ex, 1.15, ez, { count: 10, color: [0xffaa18, 0xff5252], speed: 4.4, up: 3.2 });
      }
      if (vf.iaidoReady && !this._prevFlags.iaidoReady) {
        this.spawnBurst(ex, 1.05, ez, { count: 8, color: [0x00f0ff, 0xffffff], speed: 5.5, up: 2.2, life: 0.45 });
      }

      // --- EMP #08 SORA (@59): Gradient Blink warp arc + crimson-violet OOD NaN glitch! ---
      if (vf.blinkGhost && vf.blinkGhost.timer > 0 && Number.isFinite(vf.blinkGhost.destX)) {
        const bg = vf.blinkGhost;
        this.triggerArc(bg.x, 1.0, bg.z, bg.destX, 1.0, bg.destZ, bg.isMoeDecoy ? 0x00e5ff : 0xb366ff, 0.25, 0.14);
      }
      if ((vf.oodGlitch || vf.lossIsNaN) && !this._prevFlags.oodGlitch) {
        this.spawnCallout('OOD_LOSS', ex, 0.25, ez);
        this.spawnBurst(ex, 1.15, ez, { count: 14, color: [0xe040fb, 0xff2848, 0xffd166], speed: 5.2, up: 4.2 });
      }

      // --- EMP #09 GIDEON (@60): Marble floor-embed sparks + Die-Split Blueprint Trace! ---
      if ((vf.bladeEmbedded || vf.embedSparks) && !this._prevFlags.bladeEmbedded) {
        this.spawnBurst(ex + Math.sin(empState.yaw || 0) * 1.1, 0.12, ez + Math.cos(empState.yaw || 0) * 1.1, {
          count: 12, color: [0xe6b84c, 0x4cff1a, 0xffffff], speed: 4.2, up: 3.6,
        });
      }
      if (vf.blueprintTraceActive) {
        const ang = Number(vf.blueprintTraceAngle ?? empState.yaw ?? 0);
        this.triggerArc(ex, 0.08, ez, ex + Math.sin(ang) * 9.0, 0.08, ez + Math.cos(ang) * 9.0, 0xe6b84c, 0.16, 0.04);
      }

      // --- EMP #10 MAREN (@61): Co-Founder Override Power-Bus Lightning + Split Dual-Lances + Over-Read! ---
      if (vf.overrideSurge && bossState) {
        this.triggerArc(ex, 0.9, ez, bossState.x || 0, 1.0, bossState.z || 0, 0x4cff1a, 0.25, 0.34);
        if (!this._prevFlags.overrideSurge) {
          this.spawnCallout('FORCE_P2', ex, 0.3, ez);
          this.spawnBurst(ex, 1.2, ez, { count: 16, color: [0x4cff1a, 0xd87a3c, 0xffe066], speed: 6.5, up: 5.0 });
        }
      }
      if (vf.weaponMode === 'split' && this._prevWeaponMode && this._prevWeaponMode !== 'split') {
        this.spawnBurst(ex, 1.25, ez, { count: 16, color: [0x10ff88, 0xff8833], speed: 6.2, up: 4.4 });
      }
      this._prevWeaponMode = vf.weaponMode || this._prevWeaponMode;
      if (vf.overReadExposed && !this._prevFlags.overReadExposed) {
        this.spawnCallout('OVER_READ', ex, 0.2, ez);
      }
      if (vf.waferAegisReflect && !this._prevFlags.waferAegisReflect) {
        this.spawnBurst(ex, 1.2, ez, { count: 12, color: [0x4cff1a, 0xe6b84c], speed: 5.8, up: 3.5 });
      }

      // --- EMP #11 QUINN HALE (@62): Red-Tape Tether Beam, Resting-Case Gavel, Clipboard Check! ---
      if ((vf.tetherActive || vf.tethersBoss) && (vf.tetherTarget || bossState)) {
        const tgt = vf.tetherTarget || bossState;
        this.triggerArc(ex, 1.05, ez, tgt.x || 0, tgt.y || 1.05, tgt.z || 0, 0xff2848, 0.14, 0.10);
      }
      if (vf.clipboardCheck && !this._prevFlags.clipboardCheck) {
        this.spawnCallout('PAPERWORK_OPEN', ex, 0.2, ez);
      }
      if (vf.restingCaseGlow && Math.sin(this._time * 22) > 0.8) {
        this.spawnBurst(ex, 1.3, ez, { count: 4, color: [0xff2848, 0xffd43b], speed: 3.6, up: 3.2, life: 0.45 });
      }

      // --- EMP #12 HANK (@63): 480V Capacitor Charge, Overload Windup & Panel Short-Circuit! ---
      const capCharge = Math.max(Number(vf.shieldCharge || 0), Number(vf.capacitorCharge || 0));
      if ((capCharge >= 0.6 || vf.breakerOverloadWindup) && Math.sin(this._time * 18) > 0.85) {
        const cols = vf.breakerOverloadWindup ? [0xff3b4e, 0x40e0ff] : [0x40e0ff, 0xffe066];
        this.spawnBurst(ex, 1.15, ez, { count: 5, color: cols, speed: 4.2, up: 2.8, life: 0.4 });
      }
      if (vf.shortCircuitSparks && Math.sin(this._time * 24) > 0.7) {
        this.spawnBurst(ex, 1.25, ez, { count: 6, color: [0x40e0ff, 0xffe066, 0xffffff], speed: 5.5, up: 4.2, life: 0.45 });
      }

      // --- EMP #13 KYLE (@64): Speedrunner WR-Break & Off-Script callouts (complements kyle-spectacle-vfx.js w/ zero dup keycaps!) ---
      if (vf.noHitBroken && !this._prevFlags.noHitBroken) {
        this.spawnCallout('WR_BROKEN', ex, 0.25, ez);
      }
      if (vf.offScriptGlitch && !this._prevFlags.offScriptGlitch) {
        this.spawnCallout('OFF_SCRIPT', ex, 0.25, ez);
      }
      if (vf.boxKnockedOff && !this._prevFlags.boxKnockedOff) {
        this.spawnCallout('BOX_POPPED', ex, 0.35, ez);
      }

      this._prevFlags.lanyardTangled = Boolean(vf.lanyardTangled);
      this._prevFlags.phoneRecording = Boolean(vf.phoneRecording);
      this._prevFlags.bladeEmbedded = Boolean(vf.bladeEmbedded || vf.embedSparks);
      this._prevFlags.clipboardCheck = Boolean(vf.clipboardCheck);
      this._prevFlags.boxKnockedOff = Boolean(vf.boxKnockedOff);
      this._prevFlags.overrideSurge = Boolean(vf.overrideSurge);
      this._prevFlags.overReadExposed = Boolean(vf.overReadExposed);
      this._prevFlags.oodGlitch = Boolean(vf.oodGlitch || vf.lossIsNaN);
      this._prevFlags.waferAegisReflect = Boolean(vf.waferAegisReflect);
      this._prevFlags.authTimeout = Boolean(vf.authTimeout || vf.parryWhiff);
      this._prevFlags.iaidoReady = Boolean(vf.iaidoReady);
      this._prevFlags.variantBActive = Boolean(vf.variantBActive);
      this._prevFlags.guardCounterGlint = Boolean(vf.guardCounterGlint);
      this._prevFlags.noHitBroken = Boolean(vf.noHitBroken);
      this._prevFlags.offScriptGlitch = Boolean(vf.offScriptGlitch);
      this._prevEmpState = empState.state;
    } else {
      this._beaconMesh.visible = false;
    }

    // 3. Step Chloe's 3D UX Redline / Ctrl+Z Selection Box & Boss-to-Chloe Dimension Line
    if (this._uxBoxTimer > 0) {
      this._uxBoxTimer = Math.max(0, this._uxBoxTimer - safeDt);
      const fade = Math.min(1, this._uxBoxTimer * 2.5);
      this._uxBoxMesh.material.opacity = fade * 0.92;
      const pulse = 1.0 + Math.sin(this._time * 6.0) * 0.03;
      this._uxBoxMesh.scale.set(pulse, 1.0, 1.0);
      if (this._uxBoxTimer <= 0) this._uxBoxMesh.visible = false;
    }
    if (this._redlineDimTimer > 0) {
      this._redlineDimTimer = Math.max(0, this._redlineDimTimer - safeDt);
      this._redlineDimLine.material.opacity = Math.min(0.94, this._redlineDimTimer * 2.5);
      if (this._redlineDimTimer <= 0) this._redlineDimLine.visible = false;
    }

    // 4. Step 3D Energy Arc / Tether Line
    if (this._arcTimer > 0) {
      this._arcTimer = Math.max(0, this._arcTimer - safeDt);
      const posAttr = this._arcLine.geometry.attributes.position;
      const arr = posAttr.array;
      for (let i = 0; i < MAX_TETHER_VERTS; i++) {
        const u = i / (MAX_TETHER_VERTS - 1);
        _vecA.lerpVectors(this._arcStart, this._arcEnd, u);
        const midWeight = Math.sin(u * Math.PI);
        const j = this._arcJitter * midWeight;
        const jx = Math.sin(this._time * 32 + i * 2.7) * j;
        const jy = Math.cos(this._time * 27 + i * 3.1) * j + midWeight * 0.22;
        const jz = Math.sin(this._time * 23 + i * 1.9) * j;
        arr[i * 3] = _vecA.x + jx;
        arr[i * 3 + 1] = Math.max(0.08, _vecA.y + jy);
        arr[i * 3 + 2] = _vecA.z + jz;
      }
      posAttr.needsUpdate = true;
      this._arcLine.material.opacity = Math.min(1, this._arcTimer * 3.5);
      if (this._arcTimer <= 0) this._arcLine.visible = false;
    }

    // 5. Step Pooled InstancedMesh Micro-Props (1 draw call!)
    let activeCount = 0;
    for (let i = 0; i < MAX_INSTANCES; i++) {
      const p = this._particles[i];
      if (!p.active) continue;
      p.life -= safeDt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.vy -= p.gravity * safeDt;
      p.x += p.vx * safeDt;
      p.y += p.vy * safeDt;
      p.z += p.vz * safeDt;
      if (p.y < 0.04) {
        p.y = 0.04;
        p.vy = Math.abs(p.vy) * 0.35;
        p.vx *= 0.72;
        p.vz *= 0.72;
      }
      p.rx += p.vrx * safeDt;
      p.ry += p.vry * safeDt;
      p.rz += p.vrz * safeDt;

      const s = Math.min(1, p.life / (p.maxLife * 0.35));
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.rotation.set(p.rx, p.ry, p.rz);
      _dummy.scale.set(p.sx * s, p.sy * s, p.sz * s);
      _dummy.updateMatrix();
      this._instMesh.setMatrixAt(activeCount, _dummy.matrix);
      _color.setHex(p.color);
      this._instMesh.setColorAt(activeCount, _color);
      activeCount += 1;
    }
    this._instMesh.count = activeCount;
    if (activeCount > 0) {
      this._instMesh.instanceMatrix.needsUpdate = true;
      if (this._instMesh.instanceColor) this._instMesh.instanceColor.needsUpdate = true;
    }

    // 6. Step Pooled Floating Callout Sprites
    for (let i = 0; i < MAX_CALLOUT_SPRITES; i++) {
      const c = this._callouts[i];
      if (!c.active) continue;
      c.life -= safeDt;
      if (c.life <= 0) {
        c.active = false;
        c.sprite.visible = false;
        continue;
      }
      c.sprite.position.y += c.vy * safeDt;
      c.vy *= Math.max(0, 1 - 2.4 * safeDt);
      const t = 1 - c.life / c.maxLife;
      const pop = t < 0.14 ? 0.65 + (t / 0.14) * 0.48 : 1.13 - Math.min(0.13, (t - 0.14) * 0.4);
      c.sprite.scale.set(c.baseScaleX * pop, c.baseScaleY * pop, 1);
      c.sprite.material.opacity = c.life < 0.28 ? c.life / 0.28 : Math.min(1, t * 10);
    }
  }

  clear() {
    this._uxBoxTimer = 0;
    this._uxBoxMesh.visible = false;
    this._redlineDimTimer = 0;
    this._redlineDimLine.visible = false;
    this._arcTimer = 0;
    this._arcLine.visible = false;
    this._beaconMesh.visible = false;
    this._ringMesh.visible = false;
    for (let i = 0; i < MAX_INSTANCES; i++) this._particles[i].active = false;
    this._instMesh.count = 0;
    for (let i = 0; i < MAX_CALLOUT_SPRITES; i++) {
      this._callouts[i].active = false;
      this._callouts[i].sprite.visible = false;
    }
    this._prevEmpId = null;
    this._prevEmpState = null;
    this._prevGreedStage = 0;
  }

  getDrawCallEstimate() {
    let dc = 0;
    if (this._ringMesh.visible) dc += 1;
    if (this._beaconMesh.visible) dc += 1;
    if (this._instMesh.count > 0) dc += 1;
    if (this._uxBoxMesh.visible) dc += 1;
    if (this._redlineDimLine.visible) dc += 1;
    if (this._arcLine.visible) dc += 1;
    for (const c of this._callouts) {
      if (c.active && c.sprite.visible) dc += 1;
    }
    return dc;
  }

  dispose() {
    this.detach();
    if (this.group.parent) this.group.parent.remove(this.group);
    for (const d of this._disposables) {
      try { d.dispose(); } catch { /* ignore */ }
    }
    this._uxBoxMesh.geometry.dispose();
    this._uxBoxMesh.material.dispose();
    for (const tex of this._textureCache.values()) {
      try { tex.dispose(); } catch { /* ignore */ }
    }
    this._textureCache.clear();
    for (const c of this._callouts) {
      try { c.sprite.material.dispose(); } catch { /* ignore */ }
    }
  }
}

export function createEmployeeCombatFX(sceneOrThree, sceneOrOpts = {}, maybeOpts = {}) {
  // Support both createEmployeeCombatFX(scene, opts) and createEmployeeCombatFX(THREE, scene, opts)
  const isThreeArg = sceneOrThree && typeof sceneOrThree.Scene === 'function';
  const scene = isThreeArg ? sceneOrOpts : sceneOrThree;
  const options = isThreeArg ? maybeOpts : sceneOrOpts;
  return new EmployeeCombatFX(scene, options);
}

export default EmployeeCombatFX;
