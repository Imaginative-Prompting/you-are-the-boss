/**
 * src/boss/boss-anim.js
 * Procedural Animation, 2-Bone Analytical Leg IK, Spring-Damper Secondary Motion,
 * 24-Attack Soulslike Choreography, Hitstop/Stagger/Thermal-Throttle/Feint &
 * Directed Cinematic Rig Driver for:
 *   - Phase 1: Jett Mercer on Executive Rolly Chair (@20 model-p1 + @21 chair-model)
 *   - Phase 2: Mercer, Overclocked Singularity (@22 model-p2, 6-Wing Silicon Seraph)
 *
 * Owner: Session 23 (@boss)
 * Native ES Module (.js) — zero per-frame allocations in hot update loop.
 * Compatible with BOTH @19 BossController.getSnapshot() AND @11 BossState (src/contracts/combat.js).
 */

// ---------------------------------------------------------------------------
// Math & Easing Utilities
// ---------------------------------------------------------------------------

const TAU = Math.PI * 2;
const HALF_PI = Math.PI * 0.5;

const TELEGRAPH_COLORS = Object.freeze({
  STANDARD: 0x4cff1a,     // Verdant Emerald
  DELAYED: 0xffb830,      // Amber-Gold (Margit delayed hold)
  UNBLOCKABLE: 0xff2a4b,  // Crimson (command grabs)
  RELEASE_GLINT: 0xe8fff0, // Final 0.10s specular flash
});

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function damp(a, b, lambda, dt) {
  return lerp(a, b, 1 - Math.exp(-lambda * dt));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0 || 1e-6), 0, 1);
  return t * t * (3 - 2 * t);
}

function easeOutCubic(t) {
  const u = 1 - clamp(t, 0, 1);
  return 1 - u * u * u;
}

function easeInOutCubic(t) {
  const c = clamp(t, 0, 1);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) * 0.5;
}

function easeOutBack(t, overshoot = 1.70158) {
  const c = clamp(t, 0, 1) - 1;
  return 1 + (overshoot + 1) * c * c * c + overshoot * c * c;
}

function easeOutQuart(t) {
  const u = 1 - clamp(t, 0, 1);
  return 1 - u * u * u * u;
}

function wrapAngle(a) {
  let r = (a + Math.PI) % TAU;
  if (r < 0) r += TAU;
  return r - Math.PI;
}

/**
 * Second-order damped harmonic spring for boss mass, recoil, chair hydraulic bounce & wing inertia.
 */
class Spring1D {
  constructor(stiffness = 180, damping = 18, initial = 0) {
    this.k = stiffness;
    this.c = damping;
    this.x = initial;
    this.v = 0;
  }

  reset(val = 0) {
    this.x = val;
    this.v = 0;
  }

  impulse(dv) {
    this.v += dv;
  }

  step(target, dt) {
    const safeDt = clamp(dt, 0, 0.05);
    const h = safeDt * 0.5;
    for (let i = 0; i < 2; i++) {
      const a = this.k * (target - this.x) - this.c * this.v;
      this.v += a * h;
      this.x += this.v * h;
    }
    return this.x;
  }
}

// ---------------------------------------------------------------------------
// Pose Buffer (zero-allocation reusable struct for seamless cross-fading)
// ---------------------------------------------------------------------------

const POSE_KEYS = [
  'pelvisY', 'pelvisZ', 'pelvisRotX', 'pelvisRotY', 'pelvisRotZ',
  'torsoX', 'torsoY', 'torsoZ',
  'chestX', 'chestY', 'chestZ',
  'headX', 'headY', 'headZ',
  // Arms use ABSOLUTE local Euler targets (so seated armrest rest pose never double-bends!)
  'armLX', 'armLY', 'armLZ', 'forearmLX', 'forearmLY', 'forearmLZ', 'handLX', 'handLZ',
  'armRX', 'armRY', 'armRZ', 'forearmRX', 'forearmRY', 'forearmRZ', 'handRX', 'handRZ',
  // Legs are deltas relative to bind pose (P1 seated +Z thigh / -Y shin; P2 hovering straight)
  'legLX', 'legLY', 'legLZ', 'shinLX', 'footLX',
  'legRX', 'legRY', 'legRZ', 'shinRX', 'footRX',
  // Chair kinematics
  'chairTiltX', 'chairTiltZ', 'chairSpinDelta', 'pistonCompress', 'driftBank', 'driftIntensity',
  // Phase 2 Seraph kinematics
  'hoverOffset', 'wingSpread', 'wingPitch', 'wingSweep', 'wingFanBoost', 'wingFormBlend',
  'haloSpeed', 'halberdX', 'halberdY', 'halberdZ', 'twinHalberdBlend', 'coreCharge',
  // Visual tells
  'telegraphGlow', 'overheatBoost', 'trembleAmp',
];

function createPoseBuffer() {
  const p = Object.create(null);
  for (let i = 0; i < POSE_KEYS.length; i++) {
    p[POSE_KEYS[i]] = 0;
  }
  p.handPoseL = 'open';
  p.handPoseR = 'open';
  p.expression = 'keynote';
  p.wingFormation = 'normal';
  p.glassesGlint = false;
  return p;
}

function clearPoseBuffer(p) {
  for (let i = 0; i < POSE_KEYS.length; i++) {
    p[POSE_KEYS[i]] = 0;
  }
  p.handPoseL = 'open';
  p.handPoseR = 'open';
  p.expression = 'keynote';
  p.wingFormation = 'normal';
  p.glassesGlint = false;
}

function copyPoseBuffer(dst, src) {
  for (let i = 0; i < POSE_KEYS.length; i++) {
    const k = POSE_KEYS[i];
    dst[k] = src[k];
  }
  dst.handPoseL = src.handPoseL;
  dst.handPoseR = src.handPoseR;
  dst.expression = src.expression;
  dst.wingFormation = src.wingFormation;
  dst.glassesGlint = src.glassesGlint;
}

function blendPoseBuffers(out, a, b, t) {
  const c = clamp(t, 0, 1);
  for (let i = 0; i < POSE_KEYS.length; i++) {
    const k = POSE_KEYS[i];
    out[k] = a[k] + (b[k] - a[k]) * c;
  }
  out.handPoseL = c >= 0.35 ? b.handPoseL : a.handPoseL;
  out.handPoseR = c >= 0.35 ? b.handPoseR : a.handPoseR;
  out.expression = c >= 0.35 ? b.expression : a.expression;
  out.wingFormation = c >= 0.30 ? b.wingFormation : a.wingFormation;
  out.glassesGlint = b.glassesGlint;
}

function applyPoseSpec(dst, spec, weight = 1) {
  if (!spec) return;
  for (let i = 0; i < POSE_KEYS.length; i++) {
    const k = POSE_KEYS[i];
    if (spec[k] !== undefined) {
      dst[k] += spec[k] * weight;
    }
  }
  if (weight > 0.28) {
    if (spec.handPoseL) dst.handPoseL = spec.handPoseL;
    if (spec.handPoseR) dst.handPoseR = spec.handPoseR;
    if (spec.expression) dst.expression = spec.expression;
    if (spec.wingFormation) dst.wingFormation = spec.wingFormation;
    if (spec.glassesGlint) dst.glassesGlint = true;
  }
}

// ---------------------------------------------------------------------------
// 24-Attack Soulslike Choreography Library (12 P1 + 12 P2)
// ---------------------------------------------------------------------------
// Angle conventions (Y-up, facing +Z, local right-handed):
//   torsoX / chestX:  + leans forward (+Z), - leans back (-Z)
//   torsoY / chestY:  + twists toward +X, - twists toward -X
//   armLX / armRX:    ABSOLUTE pitch for downward (-Y) arm:
//                     0 = straight down, -0.25 = relaxed armrest, -1.57 = straight forward (+Z), -2.85 = overhead
//   armLZ / armRZ:    ABSOLUTE outward abduction (positive = ALWAYS outward away from torso, auto-signed per rig!)
//   forearmLX/RX:     ABSOLUTE elbow bend: 0 = straight, -1.14 = seated armrest rest, -1.6 = tight curl
//   legLX/RX:         DELTA from bind pose (- lifts knee up, + drops knee)
//   shinLX/RX:        DELTA from bind pose (+ tucks foot back under chair, - kicks forward)

export const BOSS_ATTACK_CHOREO = {
  // ======================== PHASE 1 (12 ATTACKS) ==========================

  // 1. The Oven Pull — reach right into kitchen oven, heave giant sizzling GPU slab overhead, smash!
  'p1_oven_pull': {
    aliases: ['oven-pull', 'oven_pull', 'oven', 'attack-01-oven-pull'],
    phase: 1,
    activeEase: 'back',
    holdGlint: true,
    telegraphType: 'DELAYED',
    impactBounce: -0.95,
    windup: {
      torsoX: 0.14, torsoY: -0.58, chestY: -0.34, headY: 0.35,
      armRX: -1.35, armRZ: 0.35, forearmRX: -0.85,
      armLX: -1.15, armLZ: -0.22, forearmLX: -0.78,
      chairTiltZ: 0.16, chairTiltX: 0.08, pistonCompress: 0.28,
      handPoseL: 'grip', handPoseR: 'grip', expression: 'focused', telegraphGlow: 0.55,
    },
    hold: {
      torsoX: -0.22, torsoY: -0.06, chestX: -0.15, headX: -0.16,
      armRX: -2.42, armRZ: 0.12, forearmRX: -0.62,
      armLX: -2.38, armLZ: 0.12, forearmLX: -0.62,
      legLX: -0.22, legRX: -0.22,
      chairTiltX: -0.20, pistonCompress: 0.06,
      trembleAmp: 0.048, overheatBoost: 0.65, telegraphGlow: 1.0,
      handPoseL: 'grip', handPoseR: 'grip', expression: 'overclock', glassesGlint: true,
    },
    active: {
      torsoX: 0.56, chestX: 0.30, headX: 0.22,
      armRX: -0.78, armRZ: 0.12, forearmRX: -0.25,
      armLX: -0.78, armLZ: 0.12, forearmLX: -0.25,
      chairTiltX: 0.26, pistonCompress: 0.92,
      overheatBoost: 1.0, telegraphGlow: 0.3,
      handPoseL: 'fist', handPoseR: 'fist', expression: 'angry',
    },
    recovery: {
      torsoX: 0.26, chestX: 0.12, headX: 0.16,
      armRX: -0.52, armRZ: 0.20, forearmRX: -0.68,
      armLX: -0.48, armLZ: 0.20, forearmLX: -0.68,
      chairTiltX: 0.08, pistonCompress: 0.45,
      handPoseL: 'open', handPoseR: 'open', expression: 'smug',
    },
  },

  // 2. Spinning Chair Cleave — deep counter-coil, tense delayed hold, blazing 720° centrifugal chair spin!
  'p1_chair_cleave': {
    aliases: ['chair-cleave', 'chair_cleave', 'spin', 'cleave', 'attack-02-chair-cleave'],
    phase: 1,
    activeEase: 'quart',
    spinTurns: 2.0,
    holdGlint: true,
    telegraphType: 'DELAYED',
    impactBounce: -0.45,
    windup: {
      torsoX: 0.18, torsoY: 0.72, chestY: 0.44, headY: -0.55,
      armRX: -1.15, armRZ: -0.35, forearmRX: -1.10,
      armLX: -0.65, armLZ: 0.85, forearmLX: -0.50,
      legLX: -0.42, shinLX: 0.72, legRX: -0.42, shinRX: 0.72,
      chairTiltZ: -0.20, pistonCompress: 0.38,
      handPoseL: 'fist', handPoseR: 'fist', expression: 'focused', telegraphGlow: 0.6,
    },
    hold: {
      torsoX: 0.24, torsoY: 0.88, chestY: 0.54, headY: -0.72,
      armRX: -1.30, armRZ: -0.42, forearmRX: -1.25,
      armLX: -0.75, armLZ: 0.98, forearmLX: -0.40,
      legLX: -0.55, shinLX: 0.92, legRX: -0.55, shinRX: 0.92,
      chairTiltZ: -0.24, pistonCompress: 0.48,
      trembleAmp: 0.055, overheatBoost: 0.65, telegraphGlow: 1.0,
      handPoseL: 'fist', handPoseR: 'fist', expression: 'overclock', glassesGlint: true,
    },
    active: {
      torsoX: 0.06, torsoY: -0.28, chestY: -0.18,
      armRX: -0.32, armRY: -0.22, armRZ: 1.44, forearmRX: -0.18,
      armLX: -0.32, armLY: 0.22, armLZ: 1.44, forearmLX: -0.18,
      legLX: -0.60, shinLX: 1.00, legRX: -0.60, shinRX: 1.00,
      chairTiltX: -0.06, pistonCompress: 0.22, driftIntensity: 0.85,
      overheatBoost: 0.95,
      handPoseL: 'open', handPoseR: 'open', expression: 'smug',
    },
    recovery: {
      torsoX: -0.10, torsoY: -0.34, headZ: 0.14,
      armRX: -0.42, armRZ: 0.52, forearmRX: -0.82,
      armLX: -0.35, armLZ: 0.46, forearmLX: -0.82,
      chairTiltZ: 0.14, pistonCompress: 0.32,
      handPoseL: 'open', handPoseR: 'open', expression: 'keynote',
    },
  },

  // 3. Silicon Wafer Discus — side-arm 300mm golden wafer boomerang sling!
  'p1_wafer_discus': {
    aliases: ['wafer-discus', 'wafer_discus', 'wafer_throw', 'discus', 'wafer', 'attack-03-wafer-discus'],
    phase: 1,
    activeEase: 'cubic',
    holdGlint: true,
    telegraphType: 'STANDARD',
    windup: {
      torsoX: 0.05, torsoY: -0.68, chestY: -0.35, headY: 0.65,
      armRX: -1.45, armRZ: 1.25, forearmRX: -0.35, handRX: -0.35,
      armLX: -1.55, armLZ: 0.10, forearmLX: -0.14,
      chairTiltZ: 0.14,
      handPoseL: 'point', handPoseR: 'grip', expression: 'focused', telegraphGlow: 0.6,
    },
    hold: {
      torsoX: 0.08, torsoY: -0.82, chestY: -0.42, headY: 0.78,
      armRX: -1.52, armRZ: 1.42, forearmRX: -0.24,
      armLX: -1.60, armLZ: 0.06, forearmLX: -0.10,
      chairTiltZ: 0.18, pistonCompress: 0.22,
      trembleAmp: 0.032, overheatBoost: 0.45, telegraphGlow: 0.95,
      handPoseL: 'point', handPoseR: 'grip', expression: 'smug', glassesGlint: true,
    },
    active: {
      torsoX: 0.16, torsoY: 0.55, chestY: 0.38, headY: -0.42,
      armRX: -1.58, armRZ: -0.58, forearmRX: -0.18,
      armLX: -0.55, armLZ: 0.65, forearmLX: -0.85,
      chairTiltZ: -0.16, chairSpinDelta: 0.28,
      overheatBoost: 0.75,
      handPoseL: 'open', handPoseR: 'open', expression: 'angry',
    },
    recovery: {
      torsoX: 0.04, torsoY: 0.20, headY: -0.15,
      armRX: -1.05, armRZ: -0.12, forearmRX: -0.62,
      armLX: -0.35, armLZ: 0.25, forearmLX: -0.78,
      handPoseL: 'open', handPoseR: 'open', expression: 'smug',
    },
  },

  // 4. Hockey-Stick Keynote Slam — exponential rising gesture then thunderous podium slam!
  'p1_hockey_stick': {
    aliases: ['hockey-stick', 'hockey_stick', 'keynote', 'chart', 'attack-04-hockey-stick'],
    phase: 1,
    activeEase: 'back',
    holdGlint: true,
    telegraphType: 'DELAYED',
    impactBounce: -0.85,
    windup: {
      torsoX: -0.12, torsoY: -0.25, chestY: -0.15, headX: -0.14,
      armLX: -0.85, armLZ: 0.45, forearmLX: -0.65,
      armRX: -2.15, armRZ: 0.55, forearmRX: -0.35,
      chairTiltX: -0.14,
      handPoseL: 'open', handPoseR: 'point', expression: 'smug', telegraphGlow: 0.65,
    },
    hold: {
      torsoX: -0.26, torsoY: -0.12, chestX: -0.18, headX: -0.22,
      armLX: -1.10, armLZ: 0.55, forearmLX: -0.55,
      armRX: -2.85, armRZ: 0.32, forearmRX: -0.18,
      chairTiltX: -0.24, pistonCompress: 0.0,
      trembleAmp: 0.044, overheatBoost: 0.70, telegraphGlow: 1.0,
      handPoseL: 'open', handPoseR: 'fist', expression: 'overclock', glassesGlint: true,
    },
    active: {
      torsoX: 0.52, chestX: 0.30, torsoY: 0.22, headX: 0.20,
      armRX: -0.65, armRZ: -0.05, forearmRX: -0.20,
      armLX: -0.40, armLZ: 0.65, forearmLX: -0.85,
      chairTiltX: 0.24, pistonCompress: 0.88,
      overheatBoost: 0.95,
      handPoseL: 'open', handPoseR: 'fist', expression: 'angry',
    },
    recovery: {
      torsoX: 0.22, chestX: 0.10,
      armRX: -0.58, armRZ: 0.20, forearmRX: -0.78,
      armLX: -0.35, armLZ: 0.25, forearmLX: -0.85,
      chairTiltX: 0.06, pistonCompress: 0.35,
      handPoseL: 'open', handPoseR: 'open', expression: 'smug',
    },
  },

  // 5. "More You Buy" Missile Barrage — lean back arrogantly, fling open arms firing GPU crate salvos!
  'p1_buy_more_barrage': {
    aliases: ['p1_buy_more', 'p1_barrage', 'buy-more', 'buy_more', 'missile_barrage', 'barrage', 'missile', 'attack-05-buy-more-barrage'],
    phase: 1,
    activeEase: 'cubic',
    volleyPulse: true,
    telegraphType: 'STANDARD',
    windup: {
      torsoX: -0.18, chestX: -0.14, headX: -0.12,
      armLX: -1.35, armLZ: 0.95, forearmLX: -0.85,
      armRX: -1.35, armRZ: 0.95, forearmRX: -0.85,
      chairTiltX: -0.18, pistonCompress: 0.20,
      handPoseL: 'open', handPoseR: 'open', expression: 'smug', telegraphGlow: 0.7,
    },
    hold: {
      torsoX: -0.26, chestX: -0.18, headX: -0.16,
      armLX: -1.75, armLZ: 1.25, forearmLX: -0.55,
      armRX: -1.75, armRZ: 1.25, forearmRX: -0.55,
      chairTiltX: -0.24, pistonCompress: 0.28,
      trembleAmp: 0.036, overheatBoost: 0.65, telegraphGlow: 0.95,
      handPoseL: 'open', handPoseR: 'open', expression: 'smug', glassesGlint: true,
    },
    active: {
      torsoX: -0.12, chestX: -0.08,
      armLX: -1.65, armLZ: 0.85, forearmLX: -0.30,
      armRX: -1.65, armRZ: 0.85, forearmRX: -0.30,
      chairTiltX: -0.14, pistonCompress: 0.18,
      overheatBoost: 0.90,
      handPoseL: 'open', handPoseR: 'open', expression: 'overclock',
    },
    recovery: {
      torsoX: 0.06,
      armLX: -0.45, armLZ: 0.30, forearmLX: -0.92,
      armRX: -0.45, armRZ: 0.30, forearmRX: -0.92,
      handPoseL: 'open', handPoseR: 'open', expression: 'smug',
    },
  },

  // 6. Pink-Slip Grab ("Take This Offline") — crimson unblockable crouched lunge -> lift -> TERMINATED slam!
  'p1_pink_slip_grab': {
    aliases: ['p1_pink_slip', 'pink-slip', 'pink_slip', 'pink_slip_grab', 'grab', 'offline', 'attack-06-pink-slip-grab'],
    phase: 1,
    activeEase: 'quart',
    isGrab: true,
    holdGlint: true,
    telegraphType: 'UNBLOCKABLE',
    impactBounce: -1.0,
    windup: {
      torsoX: 0.34, chestX: 0.18, torsoY: -0.35, headX: -0.22, headY: 0.28,
      armRX: -0.85, armRZ: 0.45, forearmRX: -1.35,
      armLX: -1.10, armLZ: 0.30, forearmLX: -0.95,
      chairTiltX: 0.14, pistonCompress: 0.50,
      handPoseL: 'open', handPoseR: 'open', expression: 'focused', telegraphGlow: 0.88,
    },
    hold: {
      torsoX: 0.42, chestX: 0.22, torsoY: -0.45, headX: -0.28, headY: 0.36,
      armRX: -0.72, armRZ: 0.58, forearmRX: -1.48,
      armLX: -1.25, armLZ: 0.38, forearmLX: -0.88,
      chairTiltX: 0.18, pistonCompress: 0.64,
      trembleAmp: 0.056, overheatBoost: 0.85, telegraphGlow: 1.0,
      handPoseL: 'open', handPoseR: 'open', expression: 'angry', glassesGlint: true,
    },
    active: {
      torsoX: 0.48, chestX: 0.20, torsoY: 0.28, headX: -0.18,
      armRX: -1.78, armRZ: -0.08, forearmRX: -0.12,
      armLX: -1.45, armLZ: 0.22, forearmLX: -0.35,
      chairTiltX: 0.28, pistonCompress: 0.22,
      overheatBoost: 1.0,
      handPoseL: 'grip', handPoseR: 'grip', expression: 'angry',
    },
    grabLift: {
      torsoX: -0.22, chestX: -0.15, headX: -0.20,
      armRX: -2.65, armRZ: 0.18, forearmRX: -0.20,
      armLX: -2.35, armLZ: 0.35, forearmLX: -0.45,
      chairTiltX: -0.18, pistonCompress: 0.10,
      handPoseL: 'grip', handPoseR: 'grip', expression: 'smug',
    },
    grabSlam: {
      torsoX: 0.62, chestX: 0.34, headX: 0.26,
      armRX: -0.58, armRZ: 0.05, forearmRX: -0.18,
      armLX: -0.68, armLZ: 0.25, forearmLX: -0.40,
      chairTiltX: 0.32, pistonCompress: 0.96,
      handPoseL: 'fist', handPoseR: 'fist', expression: 'angry',
    },
    recovery: {
      torsoX: 0.30, chestX: 0.15,
      armRX: -0.78, armRZ: 0.25, forearmRX: -0.78,
      armLX: -0.42, armLZ: 0.25, forearmLX: -0.88,
      chairTiltX: 0.12, pistonCompress: 0.45,
      handPoseL: 'open', handPoseR: 'open', expression: 'keynote',
    },
  },

  // 7. Caster Drift Bulldoze — outer-caster power-slide & chair spark storm!
  'p1_caster_drift': {
    aliases: ['caster-drift', 'caster_drift', 'drift', 'bulldoze', 'charge', 'attack-07-caster-drift'],
    phase: 1,
    activeEase: 'cubic',
    telegraphType: 'STANDARD',
    windup: {
      torsoX: 0.38, chestX: 0.22, headX: -0.26,
      armLX: -0.95, armLZ: 0.35, forearmLX: -1.15,
      armRX: -0.95, armRZ: 0.35, forearmRX: -1.15,
      legLX: -0.35, shinLX: 0.82, legRX: -0.35, shinRX: 0.82,
      chairTiltX: -0.16, pistonCompress: 0.58,
      handPoseL: 'grip', handPoseR: 'grip', expression: 'focused', telegraphGlow: 0.65,
    },
    hold: {
      torsoX: 0.46, chestX: 0.28, headX: -0.32,
      armLX: -0.85, armLZ: 0.42, forearmLX: -1.25,
      armRX: -0.85, armRZ: 0.42, forearmRX: -1.25,
      chairTiltX: -0.20, pistonCompress: 0.68,
      trembleAmp: 0.05, overheatBoost: 0.75, telegraphGlow: 1.0,
      handPoseL: 'grip', handPoseR: 'grip', expression: 'overclock', glassesGlint: true,
    },
    active: {
      torsoX: 0.32, torsoY: -0.35, torsoZ: 0.24, chestZ: 0.14, headX: -0.20, headY: 0.35,
      armLX: -1.35, armLZ: 0.95, forearmLX: -0.55,
      armRX: -0.85, armRZ: 0.65, forearmRX: -1.10,
      legLX: -0.58, shinLX: 1.02, legRX: -0.48, shinRX: 0.88,
      chairTiltX: 0.22, chairTiltZ: 0.30, chairSpinDelta: -0.45, pistonCompress: 0.35,
      driftBank: 0.30, driftIntensity: 1.0,
      overheatBoost: 0.95,
      handPoseL: 'fist', handPoseR: 'grip', expression: 'angry',
    },
    recovery: {
      torsoX: -0.10, torsoZ: -0.14,
      armLX: -0.58, armLZ: 0.38, forearmLX: -0.88,
      armRX: -0.58, armRZ: 0.38, forearmRX: -0.88,
      chairTiltX: -0.10, chairTiltZ: -0.14, pistonCompress: 0.30, driftIntensity: 0.35,
      handPoseL: 'open', handPoseR: 'open', expression: 'smug',
    },
  },

  // 8. Liquid-Coolant Arc & Ignite — sweeping pour arc -> theatrical finger-snap ignition!
  'p1_coolant_spill': {
    aliases: ['coolant-spill', 'coolant_spill', 'coolant', 'ignite', 'attack-08-coolant-spill'],
    phase: 1,
    activeEase: 'cubic',
    telegraphType: 'STANDARD',
    windup: {
      torsoX: 0.12, torsoY: 0.55, chestY: 0.32, headY: -0.40,
      armRX: -1.45, armRZ: -0.45, forearmRX: -0.45,
      armLX: -0.95, armLZ: 0.55, forearmLX: -0.75,
      chairTiltZ: -0.12,
      handPoseL: 'open', handPoseR: 'open', expression: 'focused', telegraphGlow: 0.55,
    },
    hold: {
      torsoX: 0.16, torsoY: 0.68, chestY: 0.38, headY: -0.48,
      armRX: -1.55, armRZ: -0.52, forearmRX: -0.35,
      chairTiltZ: -0.16,
      trembleAmp: 0.032, overheatBoost: 0.55, telegraphGlow: 0.9,
      handPoseL: 'open', handPoseR: 'open', expression: 'smug',
    },
    active: {
      torsoX: -0.05, torsoY: -0.62, chestY: -0.35, headY: 0.45,
      armRX: -1.75, armRZ: 1.15, forearmRX: -0.20,
      armLX: -2.05, armLZ: 0.35, forearmLX: -0.45,
      chairTiltZ: 0.16,
      overheatBoost: 0.85,
      handPoseL: 'point', handPoseR: 'open', expression: 'smug', glassesGlint: true,
    },
    recovery: {
      torsoX: 0.04, torsoY: -0.18,
      armRX: -0.58, armRZ: 0.30, forearmRX: -0.82,
      armLX: -1.15, armLZ: 0.25, forearmLX: -0.75,
      handPoseL: 'open', handPoseR: 'open', expression: 'smug',
    },
  },

  // 9. Flat-Org Swivel Combo — 3-hit variable-delay melee chain (Jacket Whip -> Monitor Smash -> Org Wave)
  'p1_flat_org_combo': {
    aliases: ['p1_flat_org', 'flat-org', 'flat_org', 'flat_org_combo', 'swivel-combo', 'p1_combo_1', 'p1_combo_2', 'p1_combo_3', 'attack-09-flat-org-combo'],
    phase: 1,
    activeEase: 'back',
    holdGlint: true,
    telegraphType: 'DELAYED',
    comboSteps: [
      {
        windup: {
          torsoY: -0.55, chestY: -0.32, headY: 0.45,
          armRX: -1.35, armRZ: 1.05, forearmRX: -0.55,
          armLX: -0.65, armLZ: 0.45, forearmLX: -0.95,
          chairTiltZ: 0.14, handPoseR: 'open', expression: 'focused', telegraphGlow: 0.55,
        },
        hold: {
          torsoY: -0.68, chestY: -0.40, headY: 0.55,
          armRX: -1.45, armRZ: 1.22, forearmRX: -0.40,
          trembleAmp: 0.032, telegraphGlow: 0.9, handPoseR: 'open', expression: 'overclock',
        },
        active: {
          torsoX: 0.18, torsoY: 0.65, chestY: 0.42, headY: -0.45,
          armRX: -1.55, armRZ: -0.68, forearmRX: -0.15,
          chairTiltZ: -0.18, chairSpinDelta: 0.42,
          handPoseR: 'open', expression: 'angry',
        },
        recovery: {
          torsoY: 0.32, armRX: -0.95, armRZ: -0.18, forearmRX: -0.72,
          armLX: -0.42, armLZ: 0.24, forearmLX: -0.98,
          handPoseR: 'open', expression: 'focused',
        },
      },
      {
        windup: {
          torsoX: -0.20, torsoY: 0.25, chestX: -0.15,
          armLX: -2.45, armLZ: 0.38, forearmLX: -0.55,
          armRX: -2.55, armRZ: 0.38, forearmRX: -0.55,
          chairTiltX: -0.18, handPoseL: 'grip', handPoseR: 'grip', expression: 'overclock', telegraphGlow: 0.72,
        },
        hold: {
          torsoX: -0.32, chestX: -0.22, headX: -0.18,
          armLX: -2.80, armLZ: 0.25, forearmLX: -0.35,
          armRX: -2.80, armRZ: 0.25, forearmRX: -0.35,
          chairTiltX: -0.26, trembleAmp: 0.055, overheatBoost: 0.72, telegraphGlow: 1.0,
          handPoseL: 'grip', handPoseR: 'grip', expression: 'angry', glassesGlint: true,
        },
        active: {
          torsoX: 0.58, chestX: 0.32, headX: 0.22,
          armLX: -0.68, armLZ: 0.10, forearmLX: -0.20,
          armRX: -0.68, armRZ: 0.10, forearmRX: -0.20,
          chairTiltX: 0.28, pistonCompress: 0.90,
          handPoseL: 'fist', handPoseR: 'fist', expression: 'angry',
        },
        recovery: {
          torsoX: 0.26, armLX: -0.55, armRX: -0.55, forearmLX: -0.78, forearmRX: -0.78,
          pistonCompress: 0.45, handPoseL: 'open', handPoseR: 'open', expression: 'focused',
        },
      },
      {
        windup: {
          torsoX: 0.35, torsoY: 0.72, chestY: 0.45, headY: -0.55,
          armRX: -0.65, armRZ: -0.45, forearmRX: -0.55,
          armLX: -1.10, armLZ: 0.95, forearmLX: -0.45,
          chairTiltZ: -0.22, pistonCompress: 0.45, handPoseR: 'fist', expression: 'overclock', telegraphGlow: 0.82,
        },
        hold: {
          torsoX: 0.42, torsoY: 0.85, chestY: 0.52, headY: -0.65,
          armRX: -0.55, armRZ: -0.52, forearmRX: -0.65,
          trembleAmp: 0.052, overheatBoost: 0.88, telegraphGlow: 1.0,
          handPoseR: 'fist', expression: 'angry', glassesGlint: true,
        },
        active: {
          torsoX: -0.14, torsoY: -0.78, chestY: -0.48, headY: 0.45,
          armRX: -2.25, armRZ: 1.25, forearmRX: -0.15,
          armLX: -0.85, armLZ: 0.95, forearmLX: -0.65,
          chairTiltZ: 0.22, chairSpinDelta: -0.85, pistonCompress: 0.15,
          overheatBoost: 1.0, handPoseR: 'open', expression: 'smug',
        },
        recovery: {
          torsoX: 0.05, torsoY: -0.22,
          armRX: -0.95, armRZ: 0.45, forearmRX: -0.75,
          armLX: -0.42, armLZ: 0.24, forearmLX: -0.98,
          handPoseL: 'open', handPoseR: 'open', expression: 'smug',
        },
      },
    ],
  },

  // 10. Keynote Laser Sweep — poised presenter clicker aim -> surgical 140° beam sweep!
  'p1_laser_sweep': {
    aliases: ['laser-sweep', 'laser_sweep', 'laser', 'beam', 'attack-10-laser-sweep'],
    phase: 1,
    activeEase: 'linear',
    sweepArc: true,
    holdGlint: true,
    telegraphType: 'STANDARD',
    windup: {
      torsoX: -0.05, torsoY: 0.55, chestY: 0.28, headY: -0.35,
      armRX: -1.55, armRZ: -0.25, forearmRX: -0.12,
      armLX: -0.45, armLZ: 0.28, forearmLX: -1.25,
      handPoseL: 'fist', handPoseR: 'point', expression: 'smug', telegraphGlow: 0.7,
    },
    hold: {
      torsoX: -0.06, torsoY: 0.68, chestY: 0.35, headY: -0.42,
      armRX: -1.58, armRZ: -0.32, forearmRX: -0.08,
      armLX: -0.45, armLZ: 0.28, forearmLX: -1.25,
      trembleAmp: 0.022, overheatBoost: 0.65, telegraphGlow: 1.0,
      handPoseL: 'fist', handPoseR: 'point', expression: 'focused', glassesGlint: true,
    },
    active: {
      torsoX: 0.04, torsoY: -0.68, chestY: -0.38, headY: 0.35,
      armRX: -1.58, armRZ: 0.78, forearmRX: -0.08,
      armLX: -0.45, armLZ: 0.32, forearmLX: -1.20,
      overheatBoost: 0.90,
      handPoseL: 'fist', handPoseR: 'point', expression: 'smug',
    },
    recovery: {
      torsoY: -0.22,
      armRX: -0.95, armRZ: 0.30, forearmRX: -0.68,
      armLX: -0.35, armLZ: 0.22, forearmLX: -1.05,
      handPoseL: 'open', handPoseR: 'open', expression: 'smug',
    },
  },

  // 11. Server Rack Drop ("Ship It Today") — conducting overhead gantry with 3 downward drops!
  'p1_rack_drop': {
    aliases: ['rack-drop', 'rack_drop', 'server-rack', 'ship-it', 'attack-11-rack-drop'],
    phase: 1,
    activeEase: 'back',
    conductorPulses: 3,
    telegraphType: 'STANDARD',
    windup: {
      torsoX: -0.22, chestX: -0.14, headX: -0.38,
      armLX: -2.45, armLZ: 0.55, forearmLX: -0.45,
      armRX: -2.55, armRZ: 0.55, forearmRX: -0.45,
      chairTiltX: -0.16,
      handPoseL: 'open', handPoseR: 'point', expression: 'smug', telegraphGlow: 0.65,
    },
    hold: {
      torsoX: -0.28, chestX: -0.18, headX: -0.42,
      armLX: -2.72, armLZ: 0.45, forearmLX: -0.30,
      armRX: -2.72, armRZ: 0.45, forearmRX: -0.30,
      chairTiltX: -0.20, trembleAmp: 0.036, overheatBoost: 0.62, telegraphGlow: 1.0,
      handPoseL: 'open', handPoseR: 'point', expression: 'overclock', glassesGlint: true,
    },
    active: {
      torsoX: 0.24, chestX: 0.14, headX: 0.05,
      armLX: -1.15, armLZ: 0.45, forearmLX: -0.35,
      armRX: -1.15, armRZ: 0.45, forearmRX: -0.35,
      chairTiltX: 0.14, pistonCompress: 0.55,
      overheatBoost: 0.90,
      handPoseL: 'fist', handPoseR: 'fist', expression: 'angry',
    },
    recovery: {
      torsoX: 0.08,
      armLX: -0.52, armLZ: 0.28, forearmLX: -0.90,
      armRX: -0.52, armRZ: 0.28, forearmRX: -0.90,
      handPoseL: 'open', handPoseR: 'open', expression: 'smug',
    },
  },

  // 12. Pneumatic Floor Quake (P1 Ultimate) — max piston lift, glowing fists high, seismic slam!
  'p1_table_quake': {
    aliases: ['table-quake', 'table_quake', 'floor-quake', 'quake', 'pneumatic', 'attack-12-table-quake'],
    phase: 1,
    activeEase: 'back',
    holdGlint: true,
    telegraphType: 'DELAYED',
    impactBounce: -1.35,
    windup: {
      pelvisY: 0.12, torsoX: -0.24, chestX: -0.18, headX: -0.25,
      armLX: -2.55, armLZ: 0.55, forearmLX: -0.45,
      armRX: -2.55, armRZ: 0.55, forearmRX: -0.45,
      legLX: -0.35, shinLX: 0.65, legRX: -0.35, shinRX: 0.65,
      chairTiltX: -0.22, pistonCompress: -0.22,
      handPoseL: 'fist', handPoseR: 'fist', expression: 'overclock', telegraphGlow: 0.82,
    },
    hold: {
      pelvisY: 0.18, torsoX: -0.34, chestX: -0.24, headX: -0.32,
      armLX: -2.92, armLZ: 0.35, forearmLX: -0.25,
      armRX: -2.92, armRZ: 0.35, forearmRX: -0.25,
      legLX: -0.48, shinLX: 0.85, legRX: -0.48, shinRX: 0.85,
      chairTiltX: -0.28, pistonCompress: -0.28,
      trembleAmp: 0.068, overheatBoost: 0.95, telegraphGlow: 1.0,
      handPoseL: 'fist', handPoseR: 'fist', expression: 'angry', glassesGlint: true,
    },
    active: {
      pelvisY: -0.05, torsoX: 0.66, chestX: 0.36, headX: 0.28,
      armLX: -0.58, armLZ: 0.25, forearmLX: -0.18,
      armRX: -0.58, armRZ: 0.25, forearmRX: -0.18,
      chairTiltX: 0.34, pistonCompress: 1.0,
      overheatBoost: 1.0,
      handPoseL: 'fist', handPoseR: 'fist', expression: 'angry',
    },
    recovery: {
      torsoX: 0.34, chestX: 0.16, headX: 0.20,
      armLX: -0.58, armLZ: 0.30, forearmLX: -0.82,
      armRX: -0.58, armRZ: 0.30, forearmRX: -0.82,
      chairTiltX: 0.14, pistonCompress: 0.65,
      handPoseL: 'open', handPoseR: 'open', expression: 'focused',
    },
  },

  // ======================== PHASE 2 (12 ATTACKS) ==========================

  // P2-1. 4x Frame-Gen Phantom Combo — razor-sharp 3-hit Wafer-Halberd flurry with snapping seraph wings!
  'p2_frame_gen_combo': {
    aliases: ['p2_frame_gen', 'frame-gen', 'frame_gen', 'phantom-combo', 'p2_combo_1', 'p2_combo_2', 'p2_combo_3', 'attack-01-frame-gen-combo'],
    phase: 2,
    activeEase: 'quart',
    holdGlint: true,
    telegraphType: 'DELAYED',
    comboSteps: [
      {
        windup: {
          hoverOffset: 0.15, torsoY: -0.62, chestY: -0.35,
          armRX: -2.25, armRZ: 0.85, forearmRX: -0.45,
          armLX: -1.35, armLZ: 0.65, forearmLX: -0.75,
          wingFormation: 'x_flare', wingFormBlend: 0.55, wingSpread: 1.18, wingFanBoost: 0.7,
          halberdX: -0.45, halberdZ: 0.35, expression: 'smirk', telegraphGlow: 0.7,
        },
        hold: {
          hoverOffset: 0.22, torsoY: -0.78, chestY: -0.42,
          armRX: -2.42, armRZ: 0.98, forearmRX: -0.35,
          wingFormation: 'x_flare', wingFormBlend: 0.85, wingSpread: 1.32, wingFanBoost: 1.0,
          trembleAmp: 0.036, coreCharge: 0.5, telegraphGlow: 1.0, expression: 'snarl', glassesGlint: true,
        },
        active: {
          hoverOffset: 0.02, torsoX: 0.28, torsoY: 0.72, chestY: 0.45,
          armRX: -0.85, armRZ: -0.65, forearmRX: -0.25,
          armLX: -0.75, armLZ: 1.05, forearmLX: -0.45,
          wingFormation: 'x_flare', wingFormBlend: 1.0, wingSpread: 1.42, wingFanBoost: 1.5, haloSpeed: 2.5,
          halberdX: 0.85, halberdZ: -0.55, coreCharge: 0.8, expression: 'shout',
        },
        recovery: {
          torsoY: 0.35, armRX: -0.95, armRZ: 0.15, forearmRX: -0.65,
          armLX: -0.65, armLZ: 0.45, forearmLX: -0.55,
          wingFormation: 'normal', wingFormBlend: 0.2, wingSpread: 1.05,
        },
      },
      {
        windup: {
          hoverOffset: 0.12, torsoX: 0.18, torsoY: 0.68, chestY: 0.38,
          armRX: -0.75, armRZ: -0.55, forearmRX: -0.55,
          armLX: -1.85, armLZ: 0.75, forearmLX: -0.45,
          twinHalberdBlend: 0.85, wingFormation: 'x_flare', wingFormBlend: 0.75, wingSpread: 1.25, wingFanBoost: 0.9,
          halberdX: 0.65, halberdZ: -0.65, telegraphGlow: 0.8,
        },
        hold: {
          hoverOffset: 0.20, torsoX: 0.22, torsoY: 0.82, chestY: 0.48,
          armRX: -0.68, armRZ: -0.68, forearmRX: -0.50,
          armLX: -2.10, armLZ: 0.85, forearmLX: -0.35,
          twinHalberdBlend: 1.0, wingFormation: 'x_flare', wingFormBlend: 0.95, wingSpread: 1.38,
          trembleAmp: 0.042, coreCharge: 0.7, telegraphGlow: 1.0, glassesGlint: true,
        },
        active: {
          hoverOffset: 0.32, torsoX: -0.22, torsoY: -0.74, chestY: -0.42,
          armRX: -2.45, armRZ: 1.05, forearmRX: -0.18,
          armLX: -1.45, armLZ: -0.45, forearmLX: -0.25,
          twinHalberdBlend: 1.0, wingFormation: 'x_flare', wingFormBlend: 1.0, wingSpread: 1.48, wingFanBoost: 1.8, haloSpeed: 3.0,
          halberdX: -0.75, halberdZ: 0.55, coreCharge: 0.95, expression: 'shout',
        },
        recovery: {
          hoverOffset: 0.15, torsoY: -0.28, armRX: -1.45, armRZ: 0.35, forearmRX: -0.55,
          armLX: -0.75, armLZ: 0.45, forearmLX: -0.55, twinHalberdBlend: 0.4, wingSpread: 1.08,
        },
      },
      {
        windup: {
          hoverOffset: 0.45, torsoX: -0.28, chestX: -0.18,
          armRX: -2.75, armRZ: 0.35, forearmRX: -0.42,
          armLX: -2.65, armLZ: 0.35, forearmLX: -0.42,
          twinHalberdBlend: 1.0, wingFormation: 'x_flare', wingFormBlend: 1.0, wingSpread: 1.45, wingFanBoost: 1.4,
          halberdX: -0.95, coreCharge: 0.9, telegraphGlow: 0.88,
        },
        hold: {
          hoverOffset: 0.58, torsoX: -0.35, chestX: -0.24,
          armRX: -2.92, armRZ: 0.24, forearmRX: -0.28,
          armLX: -2.85, armLZ: 0.24, forearmLX: -0.28,
          twinHalberdBlend: 1.0, wingFormation: 'x_flare', wingFormBlend: 1.0, wingSpread: 1.55, wingFanBoost: 2.0,
          trembleAmp: 0.052, coreCharge: 1.15, overheatBoost: 0.9, telegraphGlow: 1.0, glassesGlint: true,
        },
        active: {
          hoverOffset: -0.12, torsoX: 0.52, chestX: 0.30,
          armRX: -0.95, armRZ: -0.15, forearmRX: -0.10,
          armLX: -0.95, armLZ: -0.15, forearmLX: -0.10,
          twinHalberdBlend: 1.0, wingFormation: 'x_flare', wingFormBlend: 1.0, wingSpread: 1.35, wingFanBoost: 2.2, haloSpeed: 3.8,
          halberdX: 1.25, coreCharge: 1.25, overheatBoost: 1.0, expression: 'shout',
        },
        recovery: {
          hoverOffset: 0.0, torsoX: 0.22, armRX: -0.95, armRZ: 0.35, forearmRX: -0.65,
          armLX: -0.68, armLZ: 0.45, forearmLX: -0.55, twinHalberdBlend: 0.15, wingSpread: 1.0,
        },
      },
    ],
  },

  // P2-2. Ray-Traced Prism Cataclysm — seraphic levitation, wings form a hexagonal prism lens!
  'p2_prism_cataclysm': {
    aliases: ['prism-cataclysm', 'prism_cataclysm', 'prism', 'cataclysm', 'attack-02-prism-cataclysm'],
    phase: 2,
    activeEase: 'cubic',
    holdGlint: true,
    telegraphType: 'STANDARD',
    windup: {
      hoverOffset: 0.45, torsoX: -0.12, headX: -0.15,
      armLX: -1.55, armLZ: -0.45, forearmLX: -1.15,
      armRX: -1.55, armRZ: -0.45, forearmRX: -1.15,
      wingFormation: 'cocoon', wingFormBlend: 0.7, wingSpread: 0.75, wingFanBoost: 0.8, haloSpeed: 2.2,
      coreCharge: 0.65, expression: 'serene', telegraphGlow: 0.75,
    },
    hold: {
      hoverOffset: 0.65, torsoX: -0.18, headX: -0.22,
      armLX: -1.60, armLZ: -0.52, forearmLX: -1.25,
      armRX: -1.60, armRZ: -0.52, forearmRX: -1.25,
      wingFormation: 'cocoon', wingFormBlend: 0.95, wingSpread: 0.62, wingFanBoost: 1.4, haloSpeed: 3.8,
      trembleAmp: 0.04, coreCharge: 1.05, overheatBoost: 0.85, telegraphGlow: 1.0, glassesGlint: true,
    },
    active: {
      hoverOffset: 0.78, torsoX: -0.24, chestX: -0.16, headX: -0.18,
      armLX: -1.68, armLZ: 1.42, forearmLX: -0.12,
      armRX: -1.68, armRZ: 1.42, forearmRX: -0.12,
      wingFormation: 'hex_halo', wingFormBlend: 1.0, wingSpread: 1.50, wingFanBoost: 2.2, haloSpeed: 5.5,
      coreCharge: 1.35, overheatBoost: 1.0, expression: 'snarl',
    },
    recovery: {
      hoverOffset: 0.20, torsoX: 0.08,
      armLX: -0.78, armLZ: 0.55, forearmLX: -0.55,
      armRX: -0.82, armRZ: 0.42, forearmRX: -0.65,
      wingFormation: 'hex_halo', wingFormBlend: 0.35, wingSpread: 1.08, haloSpeed: 1.5,
    },
  },

  // P2-3. Six-Wing Cooling Maelstrom — wings wrap forward as turbo-vacuum -> explosive 360° wing snap!
  'p2_fan_maelstrom': {
    aliases: ['fan-maelstrom', 'fan_maelstrom', 'maelstrom', 'cooling', 'attack-03-fan-maelstrom'],
    phase: 2,
    activeEase: 'back',
    holdGlint: true,
    telegraphType: 'DELAYED',
    windup: {
      hoverOffset: 0.25, torsoX: 0.22, chestX: 0.14,
      armLX: -1.45, armLZ: 0.35, forearmLX: -0.95,
      armRX: -1.45, armRZ: 0.35, forearmRX: -0.95,
      wingFormation: 'maelstrom', wingFormBlend: 0.75, wingSpread: 1.05, wingFanBoost: 1.8, haloSpeed: 2.8,
      coreCharge: 0.6, expression: 'snarl', telegraphGlow: 0.72,
    },
    hold: {
      hoverOffset: 0.15, torsoX: 0.34, chestX: 0.22, headX: -0.15,
      armLX: -1.35, armLZ: -0.20, forearmLX: -1.25,
      armRX: -1.35, armRZ: -0.20, forearmRX: -1.25,
      wingFormation: 'maelstrom', wingFormBlend: 1.0, wingSpread: 0.85, wingFanBoost: 3.4, haloSpeed: 4.5,
      trembleAmp: 0.06, coreCharge: 1.15, overheatBoost: 0.95, telegraphGlow: 1.0, glassesGlint: true,
    },
    active: {
      hoverOffset: 0.55, torsoX: -0.35, chestX: -0.25, headX: -0.28,
      armLX: -1.75, armLZ: 1.48, forearmLX: -0.08,
      armRX: -1.75, armRZ: 1.48, forearmRX: -0.08,
      wingFormation: 'x_flare', wingFormBlend: 1.0, wingSpread: 1.58, wingFanBoost: 4.2, haloSpeed: 6.5,
      coreCharge: 1.40, overheatBoost: 1.0, expression: 'shout',
    },
    recovery: {
      hoverOffset: 0.12, torsoX: 0.18,
      armLX: -0.78, armLZ: 0.52, forearmLX: -0.62,
      armRX: -0.82, armRZ: 0.42, forearmRX: -0.68,
      wingFormation: 'normal', wingFormBlend: 0.2, wingSpread: 0.95, wingFanBoost: 0.4,
    },
  },

  // P2-4. Wafer-Halberd Cross-Judgment — TWIN 300mm Wafer-Halberds overhead X-cleave!
  'p2_wafer_judgment': {
    aliases: ['wafer-judgment', 'wafer_judgment', 'judgment', 'halberd', 'attack-04-wafer-judgment'],
    phase: 2,
    activeEase: 'back',
    holdGlint: true,
    telegraphType: 'DELAYED',
    windup: {
      hoverOffset: 0.45, torsoX: -0.22, torsoY: -0.25, chestX: -0.18,
      armRX: -2.65, armRZ: 0.52, forearmRX: -0.35,
      armLX: -2.55, armLZ: 0.52, forearmLX: -0.35,
      twinHalberdBlend: 1.0, wingFormation: 'x_flare', wingFormBlend: 0.85, wingSpread: 1.35, wingFanBoost: 1.2,
      halberdX: -0.85, halberdZ: 0.25, coreCharge: 0.8, expression: 'snarl', telegraphGlow: 0.82,
    },
    hold: {
      hoverOffset: 0.68, torsoX: -0.36, chestX: -0.26, headX: -0.22,
      armRX: -2.92, armRZ: 0.38, forearmRX: -0.22,
      armLX: -2.92, armLZ: 0.38, forearmLX: -0.22,
      twinHalberdBlend: 1.0, wingFormation: 'x_flare', wingFormBlend: 1.0, wingSpread: 1.52, wingFanBoost: 1.8, haloSpeed: 4.5,
      halberdX: -1.10, trembleAmp: 0.056, coreCharge: 1.25, overheatBoost: 0.95, telegraphGlow: 1.0, glassesGlint: true,
    },
    active: {
      hoverOffset: -0.12, torsoX: 0.62, chestX: 0.34,
      armRX: -0.62, armRZ: -0.52, forearmRX: -0.14,
      armLX: -0.62, armLZ: -0.52, forearmLX: -0.14, // Monumental X-CROSS SCISSOR CLEAVE!
      twinHalberdBlend: 1.0, wingFormation: 'x_flare', wingFormBlend: 1.0, wingSpread: 1.45, wingFanBoost: 2.2, haloSpeed: 5.0,
      halberdX: 1.35, halberdZ: -0.45, coreCharge: 1.35, overheatBoost: 1.0, expression: 'shout',
    },
    recovery: {
      hoverOffset: 0.05, torsoX: 0.30,
      armRX: -0.85, armRZ: 0.25, forearmRX: -0.55,
      armLX: -0.78, armLZ: 0.35, forearmLX: -0.55,
      twinHalberdBlend: 0.35, wingSpread: 1.02, halberdX: 0.35,
    },
  },

  // P2-5. Matrix-Core Meteor Rain — imperious skyward command launching orbital matrix cubes!
  'p2_matrix_meteor': {
    aliases: ['matrix-meteor', 'matrix_meteor', 'meteor', 'matrix', 'attack-05-matrix-meteor'],
    phase: 2,
    activeEase: 'cubic',
    volleyPulse: true,
    telegraphType: 'STANDARD',
    windup: {
      hoverOffset: 0.55, torsoX: -0.18, torsoY: -0.25, headX: -0.30,
      armRX: -2.55, armRZ: 0.45, forearmRX: -0.25,
      armLX: 0.35, armLZ: 0.15, forearmLX: -1.15,
      wingFormation: 'hex_halo', wingFormBlend: 0.75, wingSpread: 1.30, wingFanBoost: 1.2, haloSpeed: 2.8,
      coreCharge: 0.7, expression: 'smirk', telegraphGlow: 0.75,
    },
    hold: {
      hoverOffset: 0.72, torsoX: -0.24, headX: -0.35,
      armRX: -2.85, armRZ: 0.35, forearmRX: -0.15,
      armLX: 0.35, armLZ: 0.15, forearmLX: -1.15,
      wingFormation: 'hex_halo', wingFormBlend: 1.0, wingSpread: 1.48, wingFanBoost: 2.0, haloSpeed: 4.5,
      trembleAmp: 0.04, coreCharge: 1.1, overheatBoost: 0.85, telegraphGlow: 1.0, glassesGlint: true,
    },
    active: {
      hoverOffset: 0.62, torsoX: 0.08, headX: -0.08,
      armRX: -1.65, armRZ: 0.25, forearmRX: -0.12,
      armLX: 0.35, armLZ: 0.15, forearmLX: -1.15,
      wingFormation: 'hex_halo', wingFormBlend: 1.0, wingSpread: 1.52, wingFanBoost: 2.5, haloSpeed: 5.5,
      coreCharge: 1.2, overheatBoost: 1.0, expression: 'smirk',
    },
    recovery: {
      hoverOffset: 0.25, torsoX: 0.05,
      armRX: -0.95, armRZ: 0.35, forearmRX: -0.60,
      armLX: -0.65, armLZ: 0.45, forearmLX: -0.58,
      wingSpread: 1.05,
    },
  },

  // P2-6. Overclock Singularity Grab — crimson unblockable blink-behind grab -> wireframe suspension slam!
  'p2_reorg_grab': {
    aliases: ['reorg-grab', 'reorg_grab', 'singularity-grab', 'attack-06-reorg-grab'],
    phase: 2,
    activeEase: 'quart',
    isGrab: true,
    holdGlint: true,
    telegraphType: 'UNBLOCKABLE',
    windup: {
      hoverOffset: -0.12, torsoX: 0.42, chestX: 0.22, headX: -0.28,
      armLX: -0.85, armLZ: 0.55, forearmLX: -1.25,
      armRX: -0.85, armRZ: 0.55, forearmRX: -1.25,
      wingFormation: 'shield', wingFormBlend: 0.85, wingSpread: 0.75, wingFanBoost: 1.4,
      coreCharge: 0.75, expression: 'snarl', telegraphGlow: 0.9,
    },
    hold: {
      hoverOffset: -0.18, torsoX: 0.50, chestX: 0.26, headX: -0.34,
      armLX: -0.72, armLZ: 0.65, forearmLX: -1.35,
      armRX: -0.72, armRZ: 0.65, forearmRX: -1.35,
      wingFormation: 'cocoon', wingFormBlend: 0.95, wingSpread: 0.62, wingFanBoost: 2.2,
      trembleAmp: 0.06, coreCharge: 1.15, overheatBoost: 0.92, telegraphGlow: 1.0, glassesGlint: true,
    },
    active: {
      hoverOffset: 0.12, torsoX: 0.38, chestX: 0.18,
      armLX: -1.85, armLZ: 0.05, forearmLX: -0.15,
      armRX: -1.85, armRZ: 0.05, forearmRX: -0.15,
      wingFormation: 'x_flare', wingFormBlend: 1.0, wingSpread: 1.45, wingFanBoost: 2.4, haloSpeed: 4.5,
      coreCharge: 1.25, overheatBoost: 1.0, expression: 'shout',
    },
    grabLift: {
      hoverOffset: 0.75, torsoX: -0.22, headX: -0.18,
      armLX: -2.45, armLZ: 0.25, forearmLX: -0.20,
      armRX: -2.45, armRZ: 0.25, forearmRX: -0.20,
      wingFormation: 'hex_halo', wingFormBlend: 1.0, wingSpread: 1.52, wingFanBoost: 2.6, haloSpeed: 5.5,
      coreCharge: 1.35, expression: 'smirk',
    },
    grabSlam: {
      hoverOffset: -0.12, torsoX: 0.65, chestX: 0.35,
      armLX: -0.55, armLZ: 0.15, forearmLX: -0.15,
      armRX: -0.55, armRZ: 0.15, forearmRX: -0.15,
      wingFormation: 'x_flare', wingFormBlend: 1.0, wingSpread: 1.38, wingFanBoost: 2.8,
      coreCharge: 1.40, expression: 'shout',
    },
    recovery: {
      hoverOffset: 0.10, torsoX: 0.24,
      armLX: -0.78, armLZ: 0.45, forearmLX: -0.60,
      armRX: -0.82, armRZ: 0.38, forearmRX: -0.65,
      wingSpread: 1.02,
    },
  },

  // P2-7. Rack-Scale Monolith Prison — palms widen into ring -> thunderous inward clap collapsing monoliths!
  'p2_monolith_prison': {
    aliases: ['monolith-prison', 'monolith_prison', 'monolith', 'prison', 'attack-07-monolith-prison'],
    phase: 2,
    activeEase: 'back',
    holdGlint: true,
    telegraphType: 'DELAYED',
    windup: {
      hoverOffset: 0.30, torsoX: -0.08,
      armLX: -1.55, armLZ: 1.25, forearmLX: -0.35,
      armRX: -1.55, armRZ: 1.25, forearmRX: -0.35,
      wingFormation: 'x_flare', wingFormBlend: 0.85, wingSpread: 1.48, wingFanBoost: 1.2,
      coreCharge: 0.7, expression: 'snarl', telegraphGlow: 0.72,
    },
    hold: {
      hoverOffset: 0.40, torsoX: -0.12,
      armLX: -1.60, armLZ: 1.42, forearmLX: -0.25,
      armRX: -1.60, armRZ: 1.42, forearmRX: -0.25,
      wingFormation: 'x_flare', wingFormBlend: 1.0, wingSpread: 1.58, wingFanBoost: 1.8, haloSpeed: 3.8,
      trembleAmp: 0.045, coreCharge: 1.05, overheatBoost: 0.85, telegraphGlow: 1.0, glassesGlint: true,
    },
    active: {
      hoverOffset: 0.20, torsoX: 0.28, chestX: 0.16,
      armLX: -1.58, armLZ: -0.52, forearmLX: -0.25,
      armRX: -1.58, armRZ: -0.52, forearmRX: -0.25,
      wingFormation: 'shield', wingFormBlend: 1.0, wingSpread: 0.75, wingFanBoost: 2.5, haloSpeed: 5.2,
      coreCharge: 1.25, overheatBoost: 1.0, expression: 'shout',
    },
    recovery: {
      hoverOffset: 0.14, torsoX: 0.10,
      armLX: -0.82, armLZ: 0.42, forearmLX: -0.58,
      armRX: -0.85, armRZ: 0.38, forearmRX: -0.65,
      wingSpread: 1.05,
    },
  },

  // P2-8. Prism-Core Orbital Sawblades — zero-G pirouette launching 6 spiraling silicon halos!
  'p2_prism_halos': {
    aliases: ['prism-halos', 'prism_halos', 'halos', 'sawblades', 'orbital', 'attack-08-prism-halos'],
    phase: 2,
    activeEase: 'cubic',
    spinTurns: 1.0,
    telegraphType: 'STANDARD',
    windup: {
      hoverOffset: 0.35, torsoY: 0.65,
      armLX: -1.55, armLZ: 0.95, forearmLX: -0.45,
      armRX: -1.55, armRZ: 0.95, forearmRX: -0.45,
      wingFormation: 'hex_halo', wingFormBlend: 0.85, wingSpread: 1.32, wingFanBoost: 1.3, haloSpeed: 4.5,
      coreCharge: 0.7, expression: 'serene', telegraphGlow: 0.7,
    },
    hold: {
      hoverOffset: 0.45, torsoY: 0.78,
      armLX: -1.62, armLZ: 1.15, forearmLX: -0.35,
      armRX: -1.62, armRZ: 1.15, forearmRX: -0.35,
      wingFormation: 'hex_halo', wingFormBlend: 1.0, wingSpread: 1.45, wingFanBoost: 2.0, haloSpeed: 6.5,
      trembleAmp: 0.032, coreCharge: 1.0, overheatBoost: 0.78, telegraphGlow: 1.0,
    },
    active: {
      hoverOffset: 0.50, torsoX: -0.10,
      armLX: -1.58, armLZ: 1.35, forearmLX: -0.15,
      armRX: -1.58, armRZ: 1.35, forearmRX: -0.15,
      wingFormation: 'hex_halo', wingFormBlend: 1.0, wingSpread: 1.55, wingFanBoost: 2.8, haloSpeed: 9.0,
      coreCharge: 1.2, overheatBoost: 0.95, expression: 'smirk',
    },
    recovery: {
      hoverOffset: 0.20,
      armLX: -0.78, armLZ: 0.45, forearmLX: -0.58,
      armRX: -0.82, armRZ: 0.40, forearmRX: -0.68,
      wingSpread: 1.08, haloSpeed: 2.0,
    },
  },

  // P2-9. Thermal Throttling Floor — plunges Wafer-Halberd vertically into prism floor radiating heat waves!
  'p2_thermal_floor': {
    aliases: ['thermal-floor', 'thermal_floor', 'throttling', 'floor', 'attack-09-thermal-floor'],
    phase: 2,
    activeEase: 'back',
    holdGlint: true,
    telegraphType: 'DELAYED',
    windup: {
      hoverOffset: 0.55, torsoX: -0.18,
      armRX: -2.45, armRZ: 0.25, forearmRX: -0.55,
      armLX: -2.15, armLZ: 0.10, forearmLX: -0.65,
      wingFormation: 'x_flare', wingFormBlend: 0.75, wingSpread: 1.35, wingFanBoost: 1.4,
      halberdX: -0.45, coreCharge: 0.75, expression: 'snarl', telegraphGlow: 0.75,
    },
    hold: {
      hoverOffset: 0.72, torsoX: -0.26, headX: 0.15,
      armRX: -2.75, armRZ: 0.18, forearmRX: -0.35,
      armLX: -2.45, armLZ: 0.08, forearmLX: -0.45,
      wingFormation: 'x_flare', wingFormBlend: 1.0, wingSpread: 1.50, wingFanBoost: 2.2, haloSpeed: 4.5,
      halberdX: -0.55, trembleAmp: 0.05, coreCharge: 1.15, overheatBoost: 0.95, telegraphGlow: 1.0, glassesGlint: true,
    },
    active: {
      hoverOffset: -0.28, torsoX: 0.55, chestX: 0.28, headX: 0.20,
      armRX: -0.75, armRZ: 0.05, forearmRX: -0.25,
      armLX: -0.85, armLZ: 0.15, forearmLX: -0.35,
      legLX: -0.52, shinLX: 0.92, legRX: -0.18, shinRX: 0.45,
      wingFormation: 'hex_halo', wingFormBlend: 1.0, wingSpread: 1.56, wingFanBoost: 3.0, haloSpeed: 5.5,
      halberdX: 1.45, coreCharge: 1.35, overheatBoost: 1.0, expression: 'shout',
    },
    recovery: {
      hoverOffset: -0.04, torsoX: 0.26,
      armRX: -0.88, armRZ: 0.35, forearmRX: -0.65,
      armLX: -0.68, armLZ: 0.45, forearmLX: -0.55,
      wingSpread: 1.08, halberdX: 0.55,
    },
  },

  // P2-10. Bandwidth Blink Triple-Pierce — aerodynamic optical-fiber spear-lunge x3!
  'p2_bandwidth_blink': {
    aliases: ['bandwidth-blink', 'bandwidth_blink', 'blink', 'triple-pierce', 'attack-10-bandwidth-blink'],
    phase: 2,
    activeEase: 'quart',
    holdGlint: true,
    telegraphType: 'STANDARD',
    windup: {
      hoverOffset: 0.10, torsoX: 0.35, torsoY: -0.55, chestY: -0.30, headX: -0.25, headY: 0.45,
      armRX: -0.85, armRZ: 0.45, forearmRX: -1.15,
      armLX: -1.55, armLZ: 0.10, forearmLX: -0.20,
      wingFormation: 'maelstrom', wingFormBlend: 0.75, wingSpread: 0.72, wingFanBoost: 2.0,
      halberdX: 0.85, coreCharge: 0.75, expression: 'snarl', telegraphGlow: 0.8,
    },
    hold: {
      hoverOffset: 0.05, torsoX: 0.45, torsoY: -0.68, chestY: -0.38, headX: -0.32, headY: 0.55,
      armRX: -0.75, armRZ: 0.52, forearmRX: -1.25,
      wingFormation: 'cocoon', wingFormBlend: 0.85, wingSpread: 0.58, wingFanBoost: 3.0,
      halberdX: 1.05, trembleAmp: 0.045, coreCharge: 1.1, overheatBoost: 0.9, telegraphGlow: 1.0, glassesGlint: true,
    },
    active: {
      hoverOffset: 0.15, torsoX: 0.58, torsoY: 0.42, chestY: 0.28, headX: -0.38,
      armRX: -1.68, armRZ: -0.10, forearmRX: -0.05,
      armLX: 0.45, armLZ: 0.75, forearmLX: -0.35,
      wingFormation: 'x_flare', wingFormBlend: 0.8, wingSpread: 0.85, wingFanBoost: 3.8, haloSpeed: 6.0,
      halberdX: 1.50, coreCharge: 1.25, overheatBoost: 1.0, expression: 'shout',
    },
    recovery: {
      hoverOffset: 0.14, torsoX: 0.20, torsoY: 0.15,
      armRX: -0.95, armRZ: 0.35, forearmRX: -0.65,
      armLX: -0.65, armLZ: 0.45, forearmLX: -0.58,
      wingSpread: 1.04,
    },
  },

  // P2-11. Stock-Split Sky-Beam ("$10T") — points halberd into stormy sky then sweeps orbital beam!
  'p2_stock_skybeam': {
    aliases: ['stock-skybeam', 'stock_skybeam', 'skybeam', 'sky-beam', '10t', 'attack-11-stock-skybeam'],
    phase: 2,
    activeEase: 'linear',
    sweepArc: true,
    holdGlint: true,
    telegraphType: 'DELAYED',
    windup: {
      hoverOffset: 0.60, torsoX: -0.22, headX: -0.38,
      armRX: -2.95, armRZ: 0.22, forearmRX: -0.10,
      armLX: -1.35, armLZ: 0.85, forearmLX: -0.45,
      wingFormation: 'hex_halo', wingFormBlend: 0.85, wingSpread: 1.40, wingFanBoost: 1.6, haloSpeed: 3.8,
      halberdX: -1.25, coreCharge: 0.85, expression: 'smirk', telegraphGlow: 0.82,
    },
    hold: {
      hoverOffset: 0.80, torsoX: -0.28, headX: -0.42,
      armRX: -3.05, armRZ: 0.18, forearmRX: -0.05,
      wingFormation: 'hex_halo', wingFormBlend: 1.0, wingSpread: 1.54, wingFanBoost: 2.5, haloSpeed: 6.0,
      halberdX: -1.40, trembleAmp: 0.05, coreCharge: 1.25, overheatBoost: 0.95, telegraphGlow: 1.0, glassesGlint: true,
    },
    active: {
      hoverOffset: 0.55, torsoX: 0.08, torsoY: -0.55, headX: -0.05,
      armRX: -1.78, armRZ: 0.55, forearmRX: -0.10,
      armLX: -1.15, armLZ: 0.95, forearmLX: -0.35,
      wingFormation: 'hex_halo', wingFormBlend: 1.0, wingSpread: 1.52, wingFanBoost: 2.8, haloSpeed: 6.5,
      halberdX: 0.45, coreCharge: 1.35, overheatBoost: 1.0, expression: 'snarl',
    },
    recovery: {
      hoverOffset: 0.25, torsoY: -0.18,
      armRX: -0.95, armRZ: 0.38, forearmRX: -0.65,
      armLX: -0.68, armLZ: 0.45, forearmLX: -0.58,
      wingSpread: 1.06,
    },
  },

  // P2-12. Sovereign Supernova (P2 Ultimate) — Vitruvian chrysalis curl -> explosive radiant sunburst!
  'p2_sovereign_supernova': {
    aliases: ['sovereign-supernova', 'sovereign_supernova', 'supernova', 'sovereign', 'ultimate', 'attack-12-sovereign-supernova'],
    phase: 2,
    activeEase: 'back',
    holdGlint: true,
    telegraphType: 'DELAYED',
    windup: {
      hoverOffset: 0.48, torsoX: -0.14, headX: -0.22,
      armLX: -1.25, armLZ: -0.35, forearmLX: -1.35,
      armRX: -1.25, armRZ: -0.35, forearmRX: -1.35,
      legLX: -0.32, shinLX: 0.60, legRX: -0.32, shinRX: 0.60,
      wingFormation: 'cocoon', wingFormBlend: 0.85, wingSpread: 0.65, wingFanBoost: 2.2, haloSpeed: 5.0,
      coreCharge: 0.95, expression: 'serene', telegraphGlow: 0.88,
    },
    hold: {
      hoverOffset: 0.72, torsoX: 0.26, chestX: 0.20, headX: 0.28,
      armLX: -1.15, armLZ: -0.55, forearmLX: -1.55,
      armRX: -1.15, armRZ: -0.55, forearmRX: -1.55,
      legLX: -0.48, shinLX: 0.95, legRX: -0.48, shinRX: 0.95,
      wingFormation: 'cocoon', wingFormBlend: 1.0, wingSpread: 0.48, wingFanBoost: 3.6, haloSpeed: 8.5,
      trembleAmp: 0.075, coreCharge: 1.50, overheatBoost: 1.0, telegraphGlow: 1.0, glassesGlint: true,
    },
    active: {
      hoverOffset: 0.82, torsoX: -0.30, chestX: -0.22, headX: -0.34,
      armLX: -0.45, armLZ: 1.48, forearmLX: -0.08,
      armRX: -0.45, armRZ: 1.48, forearmRX: -0.08,
      legLX: 0.05, shinLX: 0.05, legRX: 0.05, shinRX: 0.05,
      wingFormation: 'hex_halo', wingFormBlend: 1.0, wingSpread: 1.55, wingFanBoost: 5.0, haloSpeed: 12.0,
      coreCharge: 1.50, overheatBoost: 1.0, expression: 'shout',
    },
    recovery: {
      hoverOffset: 0.15, torsoX: 0.35, chestX: 0.20, headX: 0.24,
      armLX: -0.65, armLZ: 0.45, forearmLX: -0.75,
      armRX: -0.65, armRZ: 0.45, forearmRX: -0.75,
      wingFormation: 'normal', wingFormBlend: 0.15, wingSpread: 0.90, wingFanBoost: 0.3, haloSpeed: 1.0,
      coreCharge: 0.25, expression: 'serene',
    },
  },
};

// Case-insensitive alias index
const CHOREO_INDEX = new Map();
for (const [id, choreo] of Object.entries(BOSS_ATTACK_CHOREO)) {
  CHOREO_INDEX.set(id.toLowerCase(), choreo);
  if (choreo.aliases) {
    for (let i = 0; i < choreo.aliases.length; i++) {
      CHOREO_INDEX.set(choreo.aliases[i].toLowerCase(), choreo);
    }
  }
}

function resolveChoreo(attackId, phase, archetypeHint) {
  if (attackId) {
    const key = String(attackId).toLowerCase().trim();
    if (CHOREO_INDEX.has(key)) return CHOREO_INDEX.get(key);
    for (const [alias, choreo] of CHOREO_INDEX.entries()) {
      if (key.includes(alias) || alias.includes(key)) {
        if (!phase || choreo.phase === phase) return choreo;
      }
    }
    for (const [alias, choreo] of CHOREO_INDEX.entries()) {
      if (key.includes(alias)) return choreo;
    }
  }
  const hint = String(archetypeHint || '').toLowerCase();
  if (phase === 2) {
    if (hint.includes('grab')) return BOSS_ATTACK_CHOREO.p2_reorg_grab;
    if (hint.includes('spin') || hint.includes('aoe')) return BOSS_ATTACK_CHOREO.p2_fan_maelstrom;
    if (hint.includes('beam') || hint.includes('ranged')) return BOSS_ATTACK_CHOREO.p2_prism_cataclysm;
    if (hint.includes('ult')) return BOSS_ATTACK_CHOREO.p2_sovereign_supernova;
    return BOSS_ATTACK_CHOREO.p2_wafer_judgment;
  }
  if (hint.includes('grab')) return BOSS_ATTACK_CHOREO.p1_pink_slip_grab;
  if (hint.includes('spin')) return BOSS_ATTACK_CHOREO.p1_chair_cleave;
  if (hint.includes('beam') || hint.includes('laser')) return BOSS_ATTACK_CHOREO.p1_laser_sweep;
  if (hint.includes('ranged') || hint.includes('projectile')) return BOSS_ATTACK_CHOREO.p1_wafer_discus;
  if (hint.includes('ult') || hint.includes('quake')) return BOSS_ATTACK_CHOREO.p1_table_quake;
  return BOSS_ATTACK_CHOREO.p1_oven_pull;
}

// ---------------------------------------------------------------------------
// Joint Discovery & Bind-Pose Capture (Resilient across @19/@20/@21/@22 naming)
// ---------------------------------------------------------------------------

function findJoint(model, names) {
  if (!model) return null;
  const sources = [model.joints, model.parts, model.sockets];
  for (let s = 0; s < sources.length; s++) {
    const map = sources[s];
    if (!map) continue;
    for (let i = 0; i < names.length; i++) {
      if (map[names[i]]) return map[names[i]];
    }
  }
  if (model.group && typeof model.group.getObjectByName === 'function') {
    for (let i = 0; i < names.length; i++) {
      const obj = model.group.getObjectByName(names[i]);
      if (obj) return obj;
    }
  }
  return null;
}

function captureRest(obj) {
  if (!obj) return null;
  return {
    obj,
    px: obj.position ? obj.position.x : 0,
    py: obj.position ? obj.position.y : 0,
    pz: obj.position ? obj.position.z : 0,
    rx: obj.rotation ? obj.rotation.x : 0,
    ry: obj.rotation ? obj.rotation.y : 0,
    rz: obj.rotation ? obj.rotation.z : 0,
    sx: obj.scale ? obj.scale.x : 1,
    sy: obj.scale ? obj.scale.y : 1,
    sz: obj.scale ? obj.scale.z : 1,
  };
}

function setJointRotDelta(entry, dx, dy, dz) {
  if (!entry || !entry.obj || !entry.obj.rotation) return;
  entry.obj.rotation.set(entry.rx + dx, entry.ry + dy, entry.rz + dz);
}

function setJointRotAbs(entry, x, y, z) {
  if (!entry || !entry.obj || !entry.obj.rotation) return;
  entry.obj.rotation.set(x, y, z);
}

function setJointPosDelta(entry, dx, dy, dz) {
  if (!entry || !entry.obj || !entry.obj.position) return;
  entry.obj.position.set(entry.px + dx, entry.py + dy, entry.pz + dz);
}

function bindHumanoidRig(model) {
  if (!model) return null;
  const r = {
    model,
    root: captureRest(findJoint(model, ['root'])),
    pelvis: captureRest(findJoint(model, ['pelvis', 'hips', 'hip'])),
    spine: captureRest(findJoint(model, ['spine', 'torso', 'waist'])),
    chest: captureRest(findJoint(model, ['chest', 'upperTorso', 'ribcage'])),
    neck: captureRest(findJoint(model, ['neck'])),
    head: captureRest(findJoint(model, ['head'])),
    jaw: captureRest(findJoint(model, ['jaw'])),
    glasses: captureRest(findJoint(model, ['glasses', 'glassesCenter'])),
    shoulderL: captureRest(findJoint(model, ['shoulderL', 'clavicleL'])),
    upperArmL: captureRest(findJoint(model, ['upperArmL', 'armL', 'leftArm'])),
    forearmL: captureRest(findJoint(model, ['forearmL', 'elbowL', 'lowerArmL'])),
    handL: captureRest(findJoint(model, ['handL', 'wristL', 'leftHand'])),
    shoulderR: captureRest(findJoint(model, ['shoulderR', 'clavicleR'])),
    upperArmR: captureRest(findJoint(model, ['upperArmR', 'armR', 'rightArm'])),
    forearmR: captureRest(findJoint(model, ['forearmR', 'elbowR', 'lowerArmR'])),
    handR: captureRest(findJoint(model, ['handR', 'wristR', 'rightHand'])),
    thighL: captureRest(findJoint(model, ['thighL', 'legL', 'upperLegL'])),
    shinL: captureRest(findJoint(model, ['shinL', 'kneeL', 'calfL', 'lowerLegL'])),
    footL: captureRest(findJoint(model, ['footL', 'ankleL'])),
    thighR: captureRest(findJoint(model, ['thighR', 'legR', 'upperLegR'])),
    shinR: captureRest(findJoint(model, ['shinR', 'kneeR', 'calfR', 'lowerLegR'])),
    footR: captureRest(findJoint(model, ['footR', 'ankleR'])),
    weaponSocketL: findJoint(model, ['weaponSocketL', 'weaponMountL', 'handL']),
    weaponSocketR: findJoint(model, ['weaponSocketR', 'weaponMountR', 'weaponSocket', 'handR']),
    halberd: captureRest(findJoint(model, ['halberd', 'waferHalberd', 'weaponSocket', 'weaponSocketR'])),
    halberdL: captureRest(findJoint(model, ['halberdL', 'waferHalberdTwinL'])),
    haloRing: captureRest(findJoint(model, ['haloRing', 'crown', 'halo'])),
    levitationRing: captureRest(findJoint(model, ['levitationRing', 'levitation'])),
    wings: [],
    fans: [],
    sideSignL: 1,
    thighLen: 0.44,
    shinLen: 0.44,
    seatedHorizontalThigh: true,
  };

  // Auto-detect Left side X sign (@20 has L at +X; @22 has L at -X!)
  const probeL = r.shoulderL || r.upperArmL || r.thighL;
  const probeR = r.shoulderR || r.upperArmR || r.thighR;
  if (probeL && probeR) {
    r.sideSignL = (probeL.px >= probeR.px) ? 1 : -1;
  } else if (probeL && Math.abs(probeL.px) > 1e-4) {
    r.sideSignL = Math.sign(probeL.px);
  }

  // Detect leg segment lengths & bind orientation (P1 thigh extends along +Z; P2 extends along -Y)
  if (r.thighL && r.shinL) {
    const dy = Math.abs(r.shinL.py);
    const dz = Math.abs(r.shinL.pz);
    const len = Math.hypot(dy, dz);
    if (len > 0.12 && len < 0.9) r.thighLen = len;
    r.seatedHorizontalThigh = dz > dy * 1.5;
  }
  if (r.shinL && r.footL) {
    const len = Math.hypot(Math.abs(r.footL.py), Math.abs(r.footL.pz));
    if (len > 0.12 && len < 0.9) r.shinLen = len;
  }

  // Bind 6 articulated GPU wings (P2 Seraph)
  const rawWings = (model.joints && model.joints.wings) || (model.parts && model.parts.wings);
  if (Array.isArray(rawWings)) {
    for (let i = 0; i < rawWings.length; i++) {
      const w = rawWings[i];
      if (!w) continue;
      const rootObj = w.root || (w.isObject3D ? w : null);
      const midObj = w.mid || null;
      const tipObj = w.tip || w.tipSocket || null;
      const side = typeof w.side === 'number'
        ? Math.sign(w.side)
        : (rootObj && Math.abs(rootObj.position?.x) > 1e-4 ? Math.sign(rootObj.position.x) : ((i % 2 === 0) ? r.sideSignL : -r.sideSignL));
      const tier = Math.floor(i / 2);
      r.wings.push({
        index: i,
        side,
        tier,
        root: captureRest(rootObj),
        mid: captureRest(midObj),
        tip: captureRest(tipObj),
        fans: Array.isArray(w.fans) ? w.fans : (w.fanSpin ? [w.fanSpin] : []),
      });
    }
  }
  const rawFans = (model.parts && model.parts.fans) || (model.joints && model.joints.fans);
  if (Array.isArray(rawFans)) {
    r.fans = rawFans;
  }

  return r;
}

function bindChairRig(model) {
  if (!model) return null;
  const seatPivotObj = findJoint(model, ['seatPivot', 'seat', 'swivel']);
  const baseObj = findJoint(model, ['base', 'wheelbase']);
  const pistonObj = findJoint(model, ['piston', 'stem']);
  const backrestObj = findJoint(model, ['backrest', 'back']);
  const rawCasters = (model.joints && (model.joints.casterWheel || model.joints.casters))
    || (model.parts && (model.parts.casterWheel || model.parts.casters))
    || [];
  const sparkPoints = (model.joints && (model.joints.sparkPoints || model.joints.sparkAnchors))
    || (model.parts && (model.parts.sparkPoints || model.parts.sparkAnchors))
    || [];

  // Determine vertical offset so casters rest flush on floor Y = 0
  let mountOffsetY = 0.52;
  if (model.groundOffsetY === 0 || model.groundOrigin === true) {
    mountOffsetY = 0;
  } else if (typeof model.groundOffsetY === 'number' && model.groundOffsetY < 0) {
    mountOffsetY = -model.groundOffsetY;
  } else if (typeof model.SEAT_HEIGHT === 'number') {
    mountOffsetY = model.SEAT_HEIGHT;
  } else if (typeof model.seatHeight === 'number') {
    mountOffsetY = model.seatHeight;
  } else if (baseObj && baseObj.position && baseObj.position.y >= -0.05) {
    mountOffsetY = 0;
  }

  const seatWorldHeight = typeof model.SEAT_HEIGHT === 'number'
    ? model.SEAT_HEIGHT
    : (typeof model.seatHeight === 'number' ? model.seatHeight : 0.52);

  return {
    model,
    seatMount: model.seatMount || model.riderMount || seatPivotObj || model.group,
    seatPivot: captureRest(seatPivotObj),
    base: captureRest(baseObj),
    piston: captureRest(pistonObj),
    backrest: captureRest(backrestObj),
    casters: Array.isArray(rawCasters) ? rawCasters : [],
    sparkPoints: Array.isArray(sparkPoints) ? sparkPoints : [],
    mountOffsetY,
    seatWorldHeight,
    hasSelfUpdate: typeof model.updateVisual === 'function',
  };
}

// ---------------------------------------------------------------------------
// Analytical 2-Bone Seated Leg IK (exact match for @20 +Z thigh / -Y shin!)
// ---------------------------------------------------------------------------

/**
 * Computes sagittal hip & knee rotation deltas relative to seated rest pose
 * (where thigh points +Z and shin points -Y at 90 degrees).
 * At (dz = L1, dy = L2): returns hipDeltaX = 0, kneeDeltaX = 0 identically!
 */
function solveSeatedLegIK(dz, dy, L1, L2, out) {
  const maxReach = (L1 + L2) * 0.985;
  const minReach = Math.abs(L1 - L2) + 0.08;
  const dist = clamp(Math.hypot(dz, dy), minReach, maxReach);

  // Law of cosines for interior knee angle (pi/2 at seated rest)
  const cosInterior = clamp((L1 * L1 + L2 * L2 - dist * dist) / (2 * L1 * L2), -1, 1);
  const interior = Math.acos(cosInterior);

  // Angle from +Z axis downward toward -Y
  const targetDown = Math.atan2(Math.max(0.05, dy), Math.max(0.02, dz));
  const cosHipOff = clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1);
  const hipOff = Math.acos(cosHipOff);

  // Positive rotation.x tilts +Z thigh DOWNWARD toward -Y; negative lifts knee UP
  out.hipDeltaX = clamp(targetDown - hipOff, -0.68, 0.42);
  // Positive rotation.x tucks -Y shin BACKWARD (-Z) under chair; negative kicks forward (+Z)
  out.kneeDeltaX = clamp(HALF_PI - interior, -0.82, 0.92);
  return out;
}

// ---------------------------------------------------------------------------
// Expression Mapper across @20 (P1) and @22 (P2)
// ---------------------------------------------------------------------------

function mapP1Expression(expr) {
  switch (expr) {
    case 'smug':
    case 'smirk': return 'smug';
    case 'focused': return 'focused';
    case 'angry':
    case 'shout':
    case 'snarl': return 'angry';
    case 'overclock':
    case 'intense': return 'overclock';
    case 'shock': return 'shock';
    case 'slumped': return 'slumped';
    default: return 'keynote';
  }
}

function mapP2Expression(expr) {
  switch (expr) {
    case 'smug':
    case 'smirk': return 'smirk';
    case 'angry':
    case 'shout': return 'shout';
    case 'focused':
    case 'overclock':
    case 'intense':
    case 'snarl': return 'snarl';
    case 'shock':
    case 'slumped': return 'shock';
    default: return 'serene';
  }
}

// ---------------------------------------------------------------------------
// BossAnimator Class
// ---------------------------------------------------------------------------

export class BossAnimator {
  constructor(THREE, models = {}, options = {}) {
    this.THREE = THREE;
    this.options = options;

    this.rootGroup = new THREE.Group();
    this.rootGroup.name = 'boss_animator_root';
    this.group = this.rootGroup;
    this.root = this.rootGroup;

    this.p1Mount = new THREE.Group();
    this.p1Mount.name = 'boss_p1_mount';
    this.rootGroup.add(this.p1Mount);

    this.p2Mount = new THREE.Group();
    this.p2Mount.name = 'boss_p2_mount';
    this.p2Mount.visible = false;
    this.rootGroup.add(this.p2Mount);

    this.chairHolder = new THREE.Group();
    this.chairHolder.name = 'boss_chair_holder';
    this.p1Mount.add(this.chairHolder);

    this.p1DetachedHolder = new THREE.Group();
    this.p1DetachedHolder.name = 'boss_p1_detached';
    this.p1Mount.add(this.p1DetachedHolder);

    this.p1Rig = null;
    this.chairRig = null;
    this.p2Rig = null;
    this._p1Detached = false;
    this._chairShattered = false;

    // Runtime state
    this.phase = 1;
    this.time = 0;
    this.stridePhase = 0;
    this.haloAngle = 0;
    this.wingFanAngle = 0;
    this.idleGestureTimer = 3.2;
    this.idleGestureProgress = 0;
    this.idleGestureType = 0;

    // Velocity & acceleration tracking
    this._prevPos = new THREE.Vector3();
    this._hasPrevPos = false;
    this._prevYaw = 0;
    this._prevLocalVx = 0;
    this._prevLocalVz = 0;
    this._smoothLocalVx = 0;
    this._smoothLocalVz = 0;
    this._smoothAngVel = 0;

    // Look-at smoothing
    this._lookYaw = 0;
    this._lookPitch = 0;

    // Pose blending
    this._currPose = createPoseBuffer();
    this._targetPose = createPoseBuffer();
    this._lastAttackKey = '';
    this._lastAttackPhase = '';
    this._glintFiredForAttack = '';
    this._releaseGlintFiredFor = '';
    this._activeChoreo = null;

    // Spring-damper secondary physics
    this.chairPitchSpring = new Spring1D(130, 14, 0);
    this.chairRollSpring = new Spring1D(140, 15, 0);
    this.chairBounceSpring = new Spring1D(210, 16, 0);
    this.torsoRecoilSpring = new Spring1D(160, 15, 0);
    this.flinchSpringX = new Spring1D(280, 20, 0);
    this.flinchSpringZ = new Spring1D(280, 20, 0);
    this.wingSpreadSpring = new Spring1D(105, 13, 1.0);
    this.hoverSpring = new Spring1D(95, 12, 0);

    // Hitstop, Flinch, Stagger, Throttle, Feint timers
    this._hitstopTimer = 0;
    this._hitstopDuration = 0.08;
    this._hitstopIntensity = 0.05;
    this._hitstopDir = new THREE.Vector3(0, 0, 1);
    this._damageFlash = 0;
    this._staggerTime = 0;
    this._throttleTime = 0;
    this._feintTime = 0;
    this._defeatTime = 0;
    this._lastKnownHp = null;

    // Cinematic & Phase 2 Transformation overrides
    this._cinematicMode = null;
    this._cinematicProgress = 0;
    this._cinematicParams = null;
    this._p2TransformActive = false;
    this._p2TransformFast = false;
    this._p2TransformProgress = 0;
    this._wingUnfurlOverride = null;
    this._fanRPMOverride = null;
    this._halberdRevealOverride = null;
    this._hoverHeightOverride = 0;
    this._lipSyncOverride = null;
    this._expressionOverride = null;

    // Zero-allocation scratch objects
    this._ikOut = { hipDeltaX: 0, kneeDeltaX: 0 };
    this._weaponTipCurr = new THREE.Vector3();
    this._weaponTipPrev = new THREE.Vector3();
    this._weaponBaseCurr = new THREE.Vector3();
    this._weaponSweepInit = false;
    this._weaponSweepSpeed = 0;
    this._localVelObj = { x: 0, y: 0, z: 0 };
    this._worldVelObj = { x: 0, y: 0, z: 0 };

    // Pre-allocated normalized sim snapshot (reused every frame)
    this._norm = {
      x: 0, y: 0, z: 0,
      vx: 0, vz: 0, hasVel: false,
      yaw: 0, angVel: 0, hasAngVel: false,
      phase: 1, hp: 1000, maxHp: 1000, hpRatio: 1,
      heat01: 0, overheatGlow: 0,
      state: 'idle',
      attackId: '', attackArchetype: '',
      attackPhase: 'none', attackProgress: 0,
      comboStep: 0, holdElapsed: 0,
      isUnblockable: false, isDelayable: false, expectedImpactIn: 99,
      grabConnected: false, poiseBroken: false, thermalThrottled: false,
      isFeinting: false, isPreCommit: false, isDead: false,
      hitstopTimer: 0, hitstopIntensity: 0.055,
      damageFlash: 0, flinchTimer: 0, flinchDir: null,
      speechEnergy: 0, swivelLag: 0,
      poseHint: null,
    };
    this._manualAnimHint = null;

    // Pre-allocated bridge payload for @20 / @21 / @22 updateVisual(dt, state)
    this._chairBridge = {
      vel: this._worldVelObj,
      localVel: this._localVelObj,
      angularVel: 0,
      yaw: 0,
      hpRatio: 1,
      heat: 0,
      overheat: 0,
      pneumaticSquat: 0,
      driftIntensity: 0,
      bankAngle: 0,
      slipYaw: 0,
      poiseBroken: false,
      damageFlash: 0,
      hitstopTimer: 0,
      flinchTimer: 0,
      attackPhase: 'none',
      attackPhaseProgress: 0,
    };

    this._p1Bridge = {
      overheat: 0,
      damageFlash: 0,
      poiseBroken: false,
      lipSync: 0,
      expression: 'keynote',
      triggerGlint: false,
      glintColor: TELEGRAPH_COLORS.STANDARD,
    };

    this._p2Bridge = {
      overheat: 0,
      emissiveBoost: 0,
      coreCharge: 0,
      damageFlash: 0,
      poiseBreak: 0,
      fanSpeed: 1.0,
      wingSpread: 1.0,
      wingFormation: 'normal',
      wingFormationBlend: 0,
      halberdGlow: 1.0,
      halberdGlowColor: TELEGRAPH_COLORS.STANDARD,
      twinHalberd: false,
      twinBlend: 0,
      hoverHeight: 0,
      telegraph: 0,
      telegraphColor: TELEGRAPH_COLORS.STANDARD,
      expression: 'serene',
      lipSync: 0,
      externalWingPose: false,
    };

    if (models && (models.p1 || models.chair || models.p2)) {
      this.attachModels(models);
    }
  }

  // -------------------------------------------------------------------------
  // Model Attachment & Millimeter-Exact Chair Mounting
  // -------------------------------------------------------------------------

  attachModels({ p1, chair, p2 } = {}) {
    if (chair) {
      if (this.chairRig?.model?.group?.parent) {
        this.chairRig.model.group.parent.remove(this.chairRig.model.group);
      }
      this.chairRig = bindChairRig(chair);
      if (chair.group) {
        chair.group.position.set(0, this.chairRig.mountOffsetY, 0);
        chair.group.rotation.set(0, 0, 0);
        this.chairHolder.add(chair.group);
      }
    }

    if (p1) {
      if (this.p1Rig?.model?.group?.parent) {
        this.p1Rig.model.group.parent.remove(this.p1Rig.model.group);
      }
      this.p1Rig = bindHumanoidRig(p1);
      this._mountP1OnChair();
    }

    if (p2) {
      if (this.p2Rig?.model?.group?.parent) {
        this.p2Rig.model.group.parent.remove(this.p2Rig.model.group);
      }
      this.p2Rig = bindHumanoidRig(p2);
      if (p2.group) {
        p2.group.position.set(0, 0, 0);
        p2.group.rotation.set(0, 0, 0);
        this.p2Mount.add(p2.group);
      }
    }

    return this;
  }

  _mountP1OnChair() {
    if (!this.p1Rig?.model?.group) return;
    const grp = this.p1Rig.model.group;
    if (grp.parent) grp.parent.remove(grp);
    this._p1Detached = false;

    if (this.chairRig && this.chairRig.seatMount) {
      grp.position.set(0, 0, 0);
      grp.rotation.set(0, 0, 0);
      this.chairRig.seatMount.add(grp);
    } else {
      grp.position.set(0, 0.52, 0);
      grp.rotation.set(0, 0, 0);
      this.p1DetachedHolder.add(grp);
    }
  }

  _detachP1FromChair(worldElevation = 0.52) {
    if (!this.p1Rig?.model?.group || this._p1Detached) return;
    const grp = this.p1Rig.model.group;
    if (grp.parent) grp.parent.remove(grp);
    grp.position.set(0, worldElevation, 0);
    grp.rotation.set(0, 0, 0);
    this.p1DetachedHolder.add(grp);
    this._p1Detached = true;
  }

  // -------------------------------------------------------------------------
  // Public Impulse, Hitstop, Phase-Swap & Cinematic API
  // -------------------------------------------------------------------------

  triggerHitstop(durationSec = 0.085, intensity = 0.055, dirVec3 = null) {
    this._hitstopDuration = Math.max(0.02, Number(durationSec) || 0.08);
    this._hitstopTimer = Math.max(this._hitstopTimer, this._hitstopDuration);
    // Support BOTH raw meter vibration (<=0.14) AND normalized 0..1.5 trauma from CombatFeelDirector!
    const rawInt = Number(intensity) || 0.055;
    this._hitstopIntensity = rawInt > 0.14
      ? clamp(rawInt, 0.15, 1.5) * 0.052
      : clamp(rawInt, 0.008, 0.12);
    if (dirVec3) {
      this._hitstopDir.set(dirVec3.x || 0, dirVec3.y || 0, dirVec3.z || 1).normalize();
    } else {
      this._hitstopDir.set(0, 0, 1);
    }
    this.chairBounceSpring.impulse(-0.65 * clamp(this._hitstopIntensity * 14, 0.4, 2.0));
  }

  setPose(x, y, z, yaw) {
    this.rootGroup.position.set(x || 0, y || 0, z || 0);
    if (typeof yaw === 'number') this.rootGroup.rotation.y = yaw;
  }

  setAnimState(hint) {
    this._manualAnimHint = hint || null;
  }

  triggerFlinch(worldDirOrAngle, strength = 1.0) {
    const s = clamp(strength, 0.1, 2.5);
    let lx = 0;
    let lz = -1;
    if (typeof worldDirOrAngle === 'number') {
      const rel = worldDirOrAngle - this.rootGroup.rotation.y;
      lx = Math.sin(rel);
      lz = Math.cos(rel);
    } else if (worldDirOrAngle && typeof worldDirOrAngle === 'object') {
      const yaw = this.rootGroup.rotation.y;
      const cosY = Math.cos(-yaw);
      const sinY = Math.sin(-yaw);
      const wx = worldDirOrAngle.x || 0;
      const wz = worldDirOrAngle.z || 0;
      lx = wx * cosY + wz * sinY;
      lz = -wx * sinY + wz * cosY;
      const len = Math.hypot(lx, lz);
      if (len > 1e-4) {
        lx /= len;
        lz /= len;
      }
    }
    this.flinchSpringX.impulse(lz * 2.8 * s);
    this.flinchSpringZ.impulse(-lx * 2.4 * s);
    this._damageFlash = Math.min(1, this._damageFlash + 0.85 * s);
  }

  triggerChairShatter(opts = {}) {
    if (this._chairShattered) return;
    this._chairShattered = true;
    const elev = this.chairRig ? this.chairRig.seatWorldHeight : 0.52;
    this._detachP1FromChair(elev);
    if (this.chairRig?.model && typeof this.chairRig.model.triggerShatter === 'function') {
      this.chairRig.model.triggerShatter(opts);
    }
  }

  beginPhase2Transform({ fast = false } = {}) {
    this._p2TransformActive = true;
    this._p2TransformFast = !!fast;
    this._p2TransformProgress = 0;
    this._chairShattered = false;
    this._cinematicMode = 'phase2_transform';
    this._cinematicProgress = 0;
    this._cinematicParams = { fast: !!fast };
    this.p1Mount.visible = true;
    this.p2Mount.visible = false;
    if (this.p1Rig?.model?.triggerGlassesGlint) {
      this.p1Rig.model.triggerGlassesGlint(1.2, TELEGRAPH_COLORS.STANDARD);
    }
  }

  setPhase2TransformProgress(t, opts = {}) {
    const p = clamp(t, 0, 1);
    this._p2TransformActive = true;
    this._p2TransformProgress = p;
    if (opts && opts.fast !== undefined) this._p2TransformFast = !!opts.fast;
    this._cinematicMode = 'phase2_transform';
    this._cinematicProgress = p;
    this._cinematicParams = opts || null;
    this._applyPhase2TransformTimeline(p, this._p2TransformFast);
  }

  finishPhase2Transform() {
    this._p2TransformActive = false;
    this._p2TransformProgress = 1;
    this._cinematicMode = null;
    this._cinematicParams = null;
    this._wingUnfurlOverride = null;
    this._fanRPMOverride = null;
    this._halberdRevealOverride = null;
    this._hoverHeightOverride = 0;
    this.setPhase(2);
    if (this.p2Rig?.model?.setTransformProgress) {
      this.p2Rig.model.setTransformProgress(1);
    }
    if (this.p2Rig?.model?.setWingFormation) {
      this.p2Rig.model.setWingFormation('normal', 0);
    }
  }

  resetToPhase1() {
    this._p2TransformActive = false;
    this._p2TransformProgress = 0;
    this._cinematicMode = null;
    this._cinematicParams = null;
    this._chairShattered = false;
    this._wingUnfurlOverride = null;
    this._fanRPMOverride = null;
    this._halberdRevealOverride = null;
    this._hoverHeightOverride = 0;
    this._lipSyncOverride = null;
    this._expressionOverride = null;
    this._hitstopTimer = 0;
    this._damageFlash = 0;
    this._staggerTime = 0;
    this._throttleTime = 0;
    this._feintTime = 0;
    this._defeatTime = 0;
    this._lastAttackKey = '';
    this._lastAttackPhase = '';
    this._glintFiredForAttack = '';
    this._releaseGlintFiredFor = '';
    this._lastKnownHp = null;

    this.chairPitchSpring.reset(0);
    this.chairRollSpring.reset(0);
    this.chairBounceSpring.reset(0);
    this.torsoRecoilSpring.reset(0);
    this.flinchSpringX.reset(0);
    this.flinchSpringZ.reset(0);
    this.wingSpreadSpring.reset(1.0);
    this.hoverSpring.reset(0);

    if (this.chairRig?.model?.resetChair) this.chairRig.model.resetChair();
    if (this.chairRig?.model?.group) this.chairRig.model.group.visible = true;
    if (this.p1Rig?.model?.group) this.p1Rig.model.group.visible = true;
    if (this.p1Rig?.model?.setSlumped) this.p1Rig.model.setSlumped(0);
    if (this.p1Rig?.model?.setPoiseBreak) this.p1Rig.model.setPoiseBreak(false);
    if (this.p1Rig?.model?.setTransformProgress) this.p1Rig.model.setTransformProgress(0);
    if (this.p2Rig?.model?.setCollapseProgress) this.p2Rig.model.setCollapseProgress(0);
    if (this.p2Rig?.model?.setTwinHalberd) this.p2Rig.model.setTwinHalberd(false, 0);
    this._mountP1OnChair();
    this.setPhase(1);
  }

  setPhase(phase) {
    const next = phase === 2 ? 2 : 1;
    // P0 Fix: returning to Phase 1 for next employee / rematch after P2 chair shatter MUST restore chair & P1 mount!
    if (next === 1 && !this._p2TransformActive && (this._chairShattered || this._p1Detached || this.phase === 2)) {
      this.phase = 1;
      this.resetToPhase1();
      return;
    }
    this.phase = next;
    if (!this._p2TransformActive) {
      this.p1Mount.visible = next === 1;
      this.p2Mount.visible = next === 2;
    }
  }

  setCinematicOverride(mode, progress = 0, params = null) {
    this._cinematicMode = mode || null;
    this._cinematicProgress = clamp(progress, 0, 1);
    this._cinematicParams = params;
    if (mode === 'phase2_transform') {
      this._p2TransformActive = true;
      this._p2TransformProgress = this._cinematicProgress;
      this._p2TransformFast = !!(params && params.fast);
    } else if (!mode) {
      this._p2TransformActive = false;
      this.p1Mount.visible = this.phase === 1;
      this.p2Mount.visible = this.phase === 2;
    }
  }

  // Granular cinematic overrides (@82-@87)
  setWingUnfurl(valOrArray) { this._wingUnfurlOverride = valOrArray; }
  setFanRPM(rpm) { this._fanRPMOverride = rpm; }
  setHalberdReveal(t) { this._halberdRevealOverride = t; }
  setHoverHeightOffset(meters) { this._hoverHeightOverride = meters || 0; }
  setLipSync(level) { this._lipSyncOverride = level; }
  setExpression(name) { this._expressionOverride = name; }

  // -------------------------------------------------------------------------
  // Unified Sim State Normalizer (@19 BossController + @11 BossState)
  // -------------------------------------------------------------------------

  _normalizeState(raw) {
    const n = this._norm;
    const s = raw || {};

    n.x = s.x ?? s.pos?.x ?? this.rootGroup.position.x;
    n.y = s.y ?? s.pos?.y ?? 0;
    n.z = s.z ?? s.pos?.z ?? this.rootGroup.position.z;

    const rawVx = s.vx ?? s.vel?.x;
    const rawVz = s.vz ?? s.vel?.z;
    n.hasVel = typeof rawVx === 'number' && typeof rawVz === 'number';
    n.vx = n.hasVel ? rawVx : 0;
    n.vz = n.hasVel ? rawVz : 0;

    n.yaw = s.facingYaw ?? s.yaw ?? s.rotationY ?? this.rootGroup.rotation.y;
    const rawAngVel = s.angularVel ?? s.chairSpinVel ?? s.yawVel;
    n.hasAngVel = typeof rawAngVel === 'number';
    n.angVel = n.hasAngVel ? rawAngVel : 0;
    n.swivelLag = typeof s.swivelLag === 'number' ? s.swivelLag : 0;

    n.phase = s.phase === 2 ? 2 : 1;
    n.hp = typeof s.hp === 'number' ? s.hp : 1000;
    n.maxHp = typeof s.maxHp === 'number' && s.maxHp > 0 ? s.maxHp : 1000;
    n.hpRatio = typeof s.hpRatio === 'number' ? clamp(s.hpRatio, 0, 1) : clamp(n.hp / n.maxHp, 0, 1);

    // Heat normalization: handles BOTH 0..100 (spec/sim) AND 0..1 (legacy) cleanly!
    const rawHeat = s.heat ?? s.overclock ?? 0;
    if (typeof s.heatRatio === 'number') {
      n.heat01 = clamp(s.heatRatio, 0, 1);
    } else if (typeof s.maxHeat === 'number' && s.maxHeat > 0) {
      n.heat01 = clamp(rawHeat / s.maxHeat, 0, 1);
    } else {
      n.heat01 = rawHeat > 1.05 ? clamp(rawHeat / 100, 0, 1) : clamp(rawHeat, 0, 1);
    }
    n.overheatGlow = typeof s.overheatGlow === 'number'
      ? clamp(s.overheatGlow, 0, 1)
      : clamp((n.heat01 - 0.45) / 0.55, 0, 1);

    const stateRaw = String(s.state || s.actionState || s.action || 'idle').toLowerCase();
    n.state = stateRaw;
    n.poiseBroken = Boolean(s.poiseBreak || s.poiseBroken || stateRaw === 'staggered' || stateRaw === 'stagger' || stateRaw === 'poise_break' || stateRaw === 'stunned');
    n.thermalThrottled = Boolean(s.isThermalThrottled || s.thermalThrottled || stateRaw === 'thermal_throttle' || stateRaw === 'overheated');
    n.isFeinting = stateRaw === 'feint_recovery' || stateRaw === 'feint';
    n.isPreCommit = stateRaw === 'pre_commit';
    n.isDead = stateRaw === 'defeated' || stateRaw === 'dead' || (typeof s.hp === 'number' && s.hp <= 0);

    // Active attack extraction (handles BOTH @19 flat fields AND @11 activeAttack nested struct)
    const aa = s.activeAttack || (typeof s.currentAttack === 'object' ? s.currentAttack : null);
    n.attackId = s.attackId || s.attackAnim || (aa && (aa.attackId || aa.id)) || (typeof s.currentAttack === 'string' ? s.currentAttack : '') || '';
    n.attackArchetype = s.attackArchetype || (aa && aa.slot) || s.attackSlot || '';
    n.comboStep = s.comboStep ?? (aa ? aa.comboStep : 0) ?? 0;
    n.holdElapsed = s.holdDelayElapsed ?? (aa ? aa.delayHeldSec : 0) ?? 0;
    n.grabConnected = Boolean(s.grabConnected || s.grabTargetId || stateRaw === 'grab_hold' || stateRaw === 'grab_slam');

    // Attack sub-phase & normalized progress (0..1)
    let aPhase = 'none';
    let aProg = 0;
    if (s.attackPhase) {
      aPhase = String(s.attackPhase).toLowerCase();
      aProg = clamp(s.attackPhaseProgress ?? s.phaseProgress ?? s.stateProgress ?? 0.5, 0, 1);
    } else if (stateRaw === 'windup_hold' || stateRaw === 'holding' || stateRaw === 'hold' || s.isHoldingDelay) {
      aPhase = 'hold';
      aProg = clamp(n.holdElapsed / 0.65, 0, 1);
    } else if (stateRaw === 'windup' || stateRaw === 'active' || stateRaw === 'recovery' || stateRaw === 'grab_hold') {
      aPhase = stateRaw;
      if (typeof s.stateProgress === 'number') {
        aProg = clamp(s.stateProgress, 0, 1);
      } else if (aa) {
        const dur = stateRaw === 'windup' ? aa.windupSec : stateRaw === 'active' ? aa.activeSec : aa.recoverySec;
        aProg = dur > 0 ? clamp((aa.stageElapsed || 0) / dur, 0, 1) : 0.5;
      }
    } else if (aa && aa.stage) {
      aPhase = String(aa.stage).toLowerCase();
      const dur = aPhase === 'windup' ? aa.windupSec : aPhase === 'active' ? aa.activeSec : aa.recoverySec;
      aProg = dur > 0 ? clamp((aa.stageElapsed || 0) / dur, 0, 1) : 0.5;
    }
    n.attackPhase = aPhase;
    n.attackProgress = aProg;

    // Telegraph metadata
    const tel = s.activeTelegraph;
    n.isUnblockable = Boolean(tel?.isUnblockable);
    n.isDelayable = Boolean(tel?.isDelayable || s.isHoldingDelay);
    n.expectedImpactIn = typeof tel?.expectedImpactIn === 'number' ? tel.expectedImpactIn : 99;

    n.hitstopTimer = typeof s.hitstopTimer === 'number' ? s.hitstopTimer : 0;
    n.hitstopIntensity = typeof s.hitstopIntensity === 'number' ? s.hitstopIntensity : 0.055;
    n.damageFlash = typeof s.damageFlash === 'number' ? clamp(s.damageFlash, 0, 1) : 0;
    n.flinchTimer = typeof s.flinchTimer === 'number' ? s.flinchTimer : 0;
    n.flinchDir = s.flinchDir || s.lastHitDir || null;
    n.speechEnergy = clamp(s.speechEnergy ?? s.lipSync ?? 0, 0, 1);
    n.poseHint = s.poseHint || aa?.custom?.animPose || this._manualAnimHint || null;

    return n;
  }

  // -------------------------------------------------------------------------
  // Main Frame Update (60Hz+ visual framerate)
  // -------------------------------------------------------------------------

  update(dt, bossState = {}, context = {}) {
    const safeDt = clamp(dt || 0, 0, 0.1);
    this.time += safeDt;

    const n = this._normalizeState(bossState);

    // Automatic flinch detection when HP drops
    if (this._lastKnownHp !== null && n.hp < this._lastKnownHp - 0.5) {
      const dmgFrac = clamp((this._lastKnownHp - n.hp) / Math.max(1, n.maxHp), 0.01, 0.25);
      this.triggerFlinch(n.flinchDir, 0.45 + dmgFrac * 5.0);
    }
    this._lastKnownHp = n.hp;

    if (n.hitstopTimer > this._hitstopTimer) {
      this.triggerHitstop(n.hitstopTimer, n.hitstopIntensity || 0.055, bossState.hitstopDir);
    }
    if (n.damageFlash > this._damageFlash) {
      this._damageFlash = n.damageFlash;
    }

    // Sync phase unless cinematic transform owns visibility
    if (!this._p2TransformActive && n.phase !== this.phase) {
      this.setPhase(n.phase);
    }

    // Resolve velocity & angular velocity (sim value or finite-difference fallback)
    let vx = n.vx;
    let vz = n.vz;
    let angVel = n.angVel;
    if (!n.hasVel) {
      if (this._hasPrevPos && safeDt > 1e-4) {
        vx = (n.x - this._prevPos.x) / safeDt;
        vz = (n.z - this._prevPos.z) / safeDt;
      } else {
        vx = 0;
        vz = 0;
      }
    }
    if (!n.hasAngVel) {
      angVel = (this._hasPrevPos && safeDt > 1e-4) ? wrapAngle(n.yaw - this._prevYaw) / safeDt : 0;
    }
    this._prevPos.set(n.x, n.y, n.z);
    this._prevYaw = n.yaw;
    this._hasPrevPos = true;

    // Boss-local velocity (+Z forward, +X local right/left consistent with rotation.y)
    const sinY = Math.sin(n.yaw);
    const cosY = Math.cos(n.yaw);
    const rawLocalVz = vx * sinY + vz * cosY;
    const rawLocalVx = vx * cosY - vz * sinY;

    this._smoothLocalVx = damp(this._smoothLocalVx, rawLocalVx, 12, safeDt);
    this._smoothLocalVz = damp(this._smoothLocalVz, rawLocalVz, 12, safeDt);
    this._smoothAngVel = damp(this._smoothAngVel, angVel, 14, safeDt);

    const localAx = safeDt > 1e-4 ? clamp((this._smoothLocalVx - this._prevLocalVx) / safeDt, -25, 25) : 0;
    const localAz = safeDt > 1e-4 ? clamp((this._smoothLocalVz - this._prevLocalVz) / safeDt, -25, 25) : 0;
    this._prevLocalVx = this._smoothLocalVx;
    this._prevLocalVz = this._smoothLocalVz;

    const planarSpeed = Math.hypot(this._smoothLocalVx, this._smoothLocalVz);

    // Hitstop freeze-frame with high-frequency impact vibration
    let animDt = safeDt;
    let shakeX = 0;
    let shakeY = 0;
    let shakeZ = 0;
    if (this._hitstopTimer > 0) {
      this._hitstopTimer = Math.max(0, this._hitstopTimer - safeDt);
      const frac = this._hitstopTimer / Math.max(0.01, this._hitstopDuration);
      const vib = Math.sin(this.time * 80) * this._hitstopIntensity * frac * 0.6;
      shakeX = this._hitstopDir.x * vib;
      shakeY = this._hitstopDir.y * vib * 0.4;
      shakeZ = this._hitstopDir.z * vib;
      animDt = safeDt * 0.06;
    }

    // Apply world transform (keep P2 model ground-anchored cleanly if sim passes hoverY in n.y)
    const rootPosY = this.phase === 2 ? Math.max(0, n.y - 0.45) : n.y;
    this.rootGroup.position.set(n.x + shakeX, rootPosY + shakeY, n.z + shakeZ);
    this.rootGroup.rotation.set(0, n.yaw, 0);

    // Decay flash & step flinch springs
    this._damageFlash = Math.max(0, this._damageFlash - safeDt * 3.8);
    const flinchX = this.flinchSpringX.step(0, safeDt);
    const flinchZ = this.flinchSpringZ.step(0, safeDt);

    // Target look-at tracking
    const targetPos = context.targetPos || bossState.targetPos || null;
    let desiredLookYaw = 0;
    let desiredLookPitch = 0;
    if (targetPos && !this._cinematicMode) {
      const dx = (targetPos.x ?? 0) - n.x;
      const dy = ((targetPos.y ?? 1.2) - (rootPosY + (this.phase === 2 ? 2.15 : 1.38)));
      const dz = (targetPos.z ?? 0) - n.z;
      const horiz = Math.hypot(dx, dz);
      if (horiz > 0.25) {
        const worldAngle = Math.atan2(dx, dz);
        desiredLookYaw = clamp(wrapAngle(worldAngle - n.yaw), -0.95, 0.95);
        desiredLookPitch = clamp(-Math.atan2(dy, horiz), -0.40, 0.42);
      }
    }
    this._lookYaw = damp(this._lookYaw, desiredLookYaw, 10, safeDt);
    this._lookPitch = damp(this._lookPitch, desiredLookPitch, 10, safeDt);

    // Phase 2 transform timeline short-circuit
    if (this._cinematicMode === 'phase2_transform') {
      this._applyPhase2TransformTimeline(this._cinematicProgress, this._p2TransformFast);
      this._updateWeaponSweepTelemetry(safeDt);
      return;
    }

    clearPoseBuffer(this._targetPose);
    this._activeChoreo = null;

    // Route active state into Pose Evaluator
    if (this._cinematicMode) {
      this._evaluateCinematicPose(this._targetPose, this._cinematicMode, this._cinematicProgress, this._cinematicParams);
      copyPoseBuffer(this._currPose, this._targetPose);
    } else if (n.isDead) {
      this._defeatTime += animDt;
      this._evaluateDefeatedPose(this._targetPose, this._defeatTime);
      this._smoothCrossfade(this._targetPose, 7, safeDt);
    } else if (n.poiseBroken) {
      this._staggerTime += animDt;
      this._evaluatePoiseBreakPose(this._targetPose, this._staggerTime);
      this._smoothCrossfade(this._targetPose, 14, safeDt);
    } else if (n.thermalThrottled) {
      this._throttleTime += animDt;
      this._evaluateThermalThrottlePose(this._targetPose, this._throttleTime);
      this._smoothCrossfade(this._targetPose, 12, safeDt);
    } else if (n.isFeinting) {
      this._feintTime += animDt;
      this._evaluateFeintPose(this._targetPose, this._feintTime);
      this._smoothCrossfade(this._targetPose, 20, safeDt);
    } else if (n.isPreCommit) {
      this._evaluatePreCommitPose(this._targetPose);
      this._smoothCrossfade(this._targetPose, 20, safeDt);
    } else {
      this._staggerTime = 0;
      this._throttleTime = 0;
      this._feintTime = 0;
      this._defeatTime = 0;

      const isAttacking = n.attackPhase !== 'none' || Boolean(n.attackId);
      if (isAttacking) {
        this._evaluateAttackPose(this._targetPose, n);
        this._applyPoseHintOverlay(this._targetPose, n.poseHint);
        this._smoothCrossfade(this._targetPose, 18, safeDt);
      } else {
        this._lastAttackKey = '';
        this._lastAttackPhase = '';
        this._evaluateLocomotionPose(this._targetPose, planarSpeed, localAx, localAz, animDt, n.hpRatio, n.heat01);
        this._applyPoseHintOverlay(this._targetPose, n.poseHint);
        this._smoothCrossfade(this._targetPose, 11, safeDt);
      }
    }

    // Step Spring-Damper Secondary Physics
    const accelTiltX = clamp(-localAz * 0.015 + this._smoothLocalVz * 0.018, -0.22, 0.24);
    const driftTiltZ = clamp(this._smoothLocalVx * 0.028 + this._smoothAngVel * 0.05, -0.32, 0.32);

    const chairPitch = this.chairPitchSpring.step(this._currPose.chairTiltX + accelTiltX, safeDt);
    const chairRoll = this.chairRollSpring.step(this._currPose.chairTiltZ + driftTiltZ, safeDt);
    const pistonBounce = this.chairBounceSpring.step(this._currPose.pistonCompress, safeDt);
    const torsoRecoil = this.torsoRecoilSpring.step(0, safeDt);

    const targetWingSpread = this.phase === 2
      ? clamp((this._currPose.wingSpread > 0.05 ? this._currPose.wingSpread : 1.0) + n.heat01 * 0.18, 0.35, 1.60)
      : 1.0;
    const wingSpread = this.wingSpreadSpring.step(targetWingSpread, safeDt);
    const hoverDelta = this.hoverSpring.step(this._currPose.hoverOffset + this._hoverHeightOverride, safeDt);

    // Compute 3-stage Soulslike telegraph color + final 0.10s specular release glint!
    let telColor = TELEGRAPH_COLORS.STANDARD;
    if (n.isUnblockable || this._activeChoreo?.telegraphType === 'UNBLOCKABLE') {
      telColor = TELEGRAPH_COLORS.UNBLOCKABLE;
    } else if (n.attackPhase === 'hold' || n.isDelayable || this._activeChoreo?.telegraphType === 'DELAYED') {
      telColor = TELEGRAPH_COLORS.DELAYED;
    }
    const isReleaseGlint = (n.attackPhase === 'windup' && n.expectedImpactIn <= 0.11)
      || (n.attackPhase === 'hold' && n.attackProgress > 0.85);
    if (isReleaseGlint) {
      telColor = TELEGRAPH_COLORS.RELEASE_GLINT;
      if (this._lastAttackKey && this._releaseGlintFiredFor !== this._lastAttackKey) {
        this._releaseGlintFiredFor = this._lastAttackKey;
        if (this.p1Rig?.model?.triggerGlassesGlint) {
          this.p1Rig.model.triggerGlassesGlint(1.25, telColor);
        }
      }
    }

    // Apply Articulated FK/IK to Active Phase Model
    if (this.phase === 1) {
      this._applyPhase1Rig(safeDt, n, vx, vz, planarSpeed, chairPitch, chairRoll, pistonBounce, torsoRecoil, flinchX, flinchZ, telColor);
    } else {
      this._applyPhase2Rig(safeDt, animDt, n, hoverDelta, wingSpread, torsoRecoil, flinchX, flinchZ, telColor);
    }

    this._updateWeaponSweepTelemetry(safeDt);
  }

  _smoothCrossfade(target, rate, dt) {
    const alpha = 1 - Math.exp(-rate * dt);
    blendPoseBuffers(this._currPose, this._currPose, target, alpha);
  }

  // -------------------------------------------------------------------------
  // Locomotion, Pre-Commit, Feint, Thermal Throttle & Stagger Evaluators
  // -------------------------------------------------------------------------

  _evaluateLocomotionPose(out, speed, localAx, localAz, dt, hpRatio, heat01) {
    const t = this.time;
    this._breathPhase = (this._breathPhase || 0) + dt * (2.1 + heat01 * 1.4); // its own phase: no jump when the heat changes
    const breath = Math.sin(this._breathPhase);
    const speedNorm = clamp(speed / 6.5, 0, 1.2);
    this.stridePhase += (speed * 1.45 + Math.abs(this._smoothAngVel) * 0.9) * dt;

    if (this.phase === 1) {
      out.torsoX = 0.05 + speedNorm * 0.15 + breath * 0.024 + clamp(localAz * 0.008, -0.09, 0.11);
      out.chestX = breath * 0.025;
      out.torsoY = clamp(this._lookYaw * 0.25 - this._smoothAngVel * 0.05, -0.35, 0.35);
      out.torsoZ = clamp(this._smoothLocalVx * 0.024 + this._smoothAngVel * 0.032, -0.20, 0.20);

      // Seated on @21 chair armrests (matches @20 REST_POSE [-0.22, 0, +-0.16] & forearm [-1.14])
      const alert = clamp(speedNorm * 0.75 + (1 - hpRatio) * 0.45, 0, 1);
      out.armLX = -0.24 - alert * 0.28 + Math.sin(this.stridePhase) * 0.11 * speedNorm;
      out.armLZ = 0.17 + alert * 0.12;
      out.forearmLX = -1.12 + alert * 0.22;

      out.armRX = -0.24 - alert * 0.28 - Math.sin(this.stridePhase) * 0.11 * speedNorm;
      out.armRZ = 0.17 + alert * 0.12;
      out.forearmRX = -1.12 + alert * 0.22;

      // Confident idle micro-gesture (rimless glasses adjust / keynote shrug)
      if (speed < 0.35 && Math.abs(this._smoothAngVel) < 0.35) {
        this.idleGestureTimer -= dt;
        if (this.idleGestureTimer <= 0) {
          this.idleGestureProgress += dt * 0.85;
          if (this.idleGestureProgress >= 1) {
            this.idleGestureProgress = 0;
            this.idleGestureTimer = 4.2 + (Math.sin(t * 7.3) * 0.5 + 0.5) * 3.5;
            this.idleGestureType = (this.idleGestureType + 1) % 2;
          } else {
            const env = Math.sin(this.idleGestureProgress * Math.PI);
            if (this.idleGestureType === 0) {
              out.armRX = lerp(out.armRX, -1.64, env);
              out.armRZ = lerp(out.armRZ, -0.22, env);
              out.forearmRX = lerp(out.forearmRX, -1.46, env);
              out.headX = -0.06 * env;
              out.handPoseR = env > 0.35 ? 'point' : 'open';
              if (this.idleGestureProgress > 0.45 && this.idleGestureProgress < 0.55) {
                out.glassesGlint = true;
              }
            } else {
              out.armLX = lerp(out.armLX, -0.74, env);
              out.armLZ = lerp(out.armLZ, 0.40, env);
              out.forearmLX = lerp(out.forearmLX, -0.68, env);
              out.headZ = 0.09 * env;
            }
          }
        }
      } else {
        this.idleGestureProgress = 0;
      }

      if (hpRatio < 0.64) {
        const stress = smoothstep(0.64, 0.50, hpRatio);
        out.trembleAmp = stress * 0.018;
        out.overheatBoost = stress * 0.48;
        out.expression = 'focused';
      } else {
        out.expression = heat01 > 0.72 ? 'overclock' : 'smug';
      }
      out.pistonCompress = 0.06 + speedNorm * 0.14 + Math.abs(Math.sin(this.stridePhase)) * 0.04 * speedNorm;
    } else {
      // Phase 2: Mercer, Overclocked Singularity — majestic hovering Silicon Seraph!
      out.hoverOffset = Math.sin(t * 1.85) * 0.08 + Math.sin(t * 3.7) * 0.025;
      out.torsoX = clamp(this._smoothLocalVz * 0.032, -0.24, 0.32) + breath * 0.026;
      out.torsoZ = clamp(this._smoothLocalVx * 0.040 + this._smoothAngVel * 0.055, -0.32, 0.32);
      out.torsoY = clamp(this._lookYaw * 0.22, -0.32, 0.32);

      // Right hand holds colossal 300mm Golden Wafer-Halberd framed heroically to the right (keeps face/chest clear!)
      out.armRX = -0.46 - speedNorm * 0.16 + breath * 0.04;
      out.armRZ = 0.54 + speedNorm * 0.12;
      out.forearmRX = -0.42;
      out.halberdX = 0.10 + breath * 0.04;
      out.halberdZ = 0.28;

      // Left hand poised serenely outward
      out.armLX = -0.45 + Math.sin(t * 1.5) * 0.08;
      out.armLZ = 0.44 + speedNorm * 0.16;
      out.forearmLX = -0.46;

      // Floating seraph legs trailing behind flight velocity
      const trail = clamp(this._smoothLocalVz * 0.038, -0.18, 0.32);
      out.legLX = 0.12 + trail + Math.sin(t * 1.6) * 0.05;
      out.shinLX = 0.28 + speedNorm * 0.18;
      out.legRX = -0.15 + trail - Math.sin(t * 1.6) * 0.05;
      out.shinRX = 0.48 + speedNorm * 0.16;

      out.wingFormation = 'normal';
      out.wingFormBlend = 0;
      out.wingSpread = 1.0 + speedNorm * 0.18 + Math.sin(t * 1.9) * 0.05;
      out.haloSpeed = 1.0 + heat01 * 1.8 + speedNorm * 0.8;
      out.expression = heat01 > 0.72 ? 'snarl' : 'serene';
    }
  }

  _evaluatePreCommitPose(out) {
    // Tight micro-coil anticipating tap-vs-hold commitment
    if (this.phase === 1) {
      out.torsoX = 0.16;
      out.torsoY = -0.18;
      out.armRX = -0.95;
      out.armRZ = 0.38;
      out.forearmRX = -1.15;
      out.armLX = -0.78;
      out.armLZ = 0.32;
      out.forearmLX = -1.05;
      out.chairTiltX = -0.06;
      out.pistonCompress = 0.25;
      out.expression = 'focused';
      out.handPoseR = 'fist';
    } else {
      out.hoverOffset = 0.12;
      out.torsoX = -0.10;
      out.torsoY = -0.22;
      out.armRX = -1.35;
      out.armRZ = 0.55;
      out.forearmRX = -0.65;
      out.armLX = -0.95;
      out.armLZ = 0.55;
      out.forearmLX = -0.65;
      out.wingSpread = 1.18;
      out.expression = 'snarl';
    }
  }

  _evaluateFeintPose(out, feintTime) {
    // Crisp mocking pull-back / swivel pump-fake catching panic-rollers!
    const snap = easeOutBack(clamp(feintTime / 0.22, 0, 1), 1.5);
    if (this.phase === 1) {
      out.torsoX = lerp(0.20, -0.18, snap);
      out.torsoY = lerp(-0.45, 0.38, snap);
      out.headY = -0.24 * snap;
      out.armRX = lerp(-1.65, -0.68, snap);
      out.armRZ = lerp(0.55, 0.42, snap);
      out.forearmRX = -0.95;
      out.armLX = -0.58;
      out.armLZ = 0.35;
      out.forearmLX = -1.02;
      out.chairTiltX = -0.14 * snap;
      out.chairSpinDelta = 0.24 * snap;
      out.pistonCompress = 0.18;
      out.expression = 'smug';
      out.handPoseR = 'open';
      out.glassesGlint = feintTime < 0.08;
    } else {
      out.hoverOffset = 0.22 * snap;
      out.torsoX = -0.20 * snap;
      out.torsoY = 0.42 * snap;
      out.armRX = -1.15;
      out.armRZ = 0.65;
      out.forearmRX = -0.65;
      out.armLX = -0.85;
      out.armLZ = 0.72;
      out.forearmLX = -0.52;
      out.wingFormation = 'x_flare';
      out.wingFormBlend = 0.65 * (1 - snap * 0.5);
      out.wingSpread = 1.32;
      out.expression = 'smirk';
    }
  }

  _evaluateThermalThrottlePose(out, throttleTime) {
    // 1.2s dramatic 100% Heat Thermal Throttle steam-venting window!
    const pant = Math.sin(throttleTime * 8.5);
    if (this.phase === 1) {
      out.torsoX = 0.36 + pant * 0.04;
      out.chestX = 0.18 + pant * 0.03;
      out.headX = 0.26;
      out.armLX = -0.52;
      out.armLZ = 0.55;
      out.forearmLX = -0.75;
      out.armRX = -0.52;
      out.armRZ = 0.55;
      out.forearmRX = -0.75;
      out.chairTiltX = 0.14;
      out.pistonCompress = 0.62;
      out.overheatBoost = 1.0;
      out.trembleAmp = 0.036;
      out.expression = 'overclock';
    } else {
      // P2 flares all 6 radiator wings wide dumping superheated plasma while fans scream!
      out.hoverOffset = -0.24 + pant * 0.05;
      out.torsoX = 0.34 + pant * 0.04;
      out.headX = 0.28;
      out.armLX = -0.55;
      out.armLZ = 0.85;
      out.forearmLX = -0.45;
      out.armRX = -0.55;
      out.armRZ = 0.85;
      out.forearmRX = -0.45;
      out.wingFormation = 'hex_halo';
      out.wingFormBlend = 0.9;
      out.wingSpread = 1.55;
      out.wingFanBoost = 4.5;
      out.overheatBoost = 1.0;
      out.coreCharge = 0.4;
      out.trembleAmp = 0.042;
      out.expression = 'shock';
    }
  }

  // -------------------------------------------------------------------------
  // Soulslike Attack Choreography Evaluator
  // -------------------------------------------------------------------------

  _evaluateAttackPose(out, n) {
    const choreo = resolveChoreo(n.attackId, this.phase, n.attackArchetype);
    this._activeChoreo = choreo;

    let step = choreo;
    if (choreo.comboSteps && choreo.comboSteps.length > 0) {
      const idx = clamp(n.comboStep, 0, choreo.comboSteps.length - 1);
      step = choreo.comboSteps[idx];
    }

    const rawPhase = n.attackPhase;
    const prog = n.attackProgress;
    const attackInstanceKey = `${n.attackId}_${n.comboStep}`;

    // One-shot tactile hooks on phase transitions
    if (attackInstanceKey !== this._lastAttackKey || rawPhase !== this._lastAttackPhase) {
      if ((rawPhase === 'hold' || rawPhase === 'delay' || rawPhase === 'windup_hold') && choreo.holdGlint && this._glintFiredForAttack !== attackInstanceKey) {
        this._glintFiredForAttack = attackInstanceKey;
        if (this.p1Rig?.model?.triggerGlassesGlint) {
          const glintHex = choreo.telegraphType === 'UNBLOCKABLE' ? TELEGRAPH_COLORS.UNBLOCKABLE : TELEGRAPH_COLORS.DELAYED;
          this.p1Rig.model.triggerGlassesGlint(1.1, glintHex);
        }
      }
      if (rawPhase === 'active' && this._lastAttackPhase !== 'active') {
        if (choreo.impactBounce) {
          this.chairBounceSpring.impulse(choreo.impactBounce * 3.8);
          this.torsoRecoilSpring.impulse(choreo.impactBounce * 0.4);
        }
      }
      this._lastAttackKey = attackInstanceKey;
      this._lastAttackPhase = rawPhase;
    }

    // Command-grab connected lift -> TERMINATED slam!
    if (choreo.isGrab && n.grabConnected) {
      if (rawPhase === 'grab_slam' || prog > 0.56) {
        const slamT = rawPhase === 'grab_slam' ? easeOutBack(prog) : easeOutBack((prog - 0.56) / 0.44);
        applyPoseSpec(out, step.grabLift || step.active, 1 - slamT);
        applyPoseSpec(out, step.grabSlam || step.active, slamT);
      } else {
        const liftT = easeOutCubic(prog / 0.56);
        applyPoseSpec(out, step.active, 1 - liftT);
        applyPoseSpec(out, step.grabLift || step.hold, liftT);
      }
      return;
    }

    if (rawPhase === 'windup' || rawPhase === 'telegraph' || rawPhase === 'anticipation' || rawPhase === 'charge') {
      const e = easeInOutCubic(prog);
      // Blend from seated/hover neutral into windup so arms start smoothly from rest
      const baseArmX = this.phase === 1 ? -0.24 : -0.58;
      const baseForearmX = this.phase === 1 ? -1.12 : -0.58;
      out.armLX = baseArmX * (1 - e);
      out.armRX = baseArmX * (1 - e);
      out.forearmLX = baseForearmX * (1 - e);
      out.forearmRX = baseForearmX * (1 - e);
      out.armLZ = 0.18 * (1 - e);
      out.armRZ = 0.18 * (1 - e);
      applyPoseSpec(out, step.windup, e);
      if (prog > 0.72 && step.hold) {
        const h = smoothstep(0.72, 1.0, prog) * 0.45;
        applyPoseSpec(out, step.hold, h);
      }
    } else if (rawPhase === 'hold' || rawPhase === 'delay' || rawPhase === 'windup_hold') {
      const creep = smoothstep(0, 1, prog);
      applyPoseSpec(out, step.hold || step.windup, 1.0);
      out.trembleAmp = (out.trembleAmp || 0.042) * (0.72 + creep * 0.95);
      out.telegraphGlow = clamp(0.78 + creep * 0.22, 0, 1);
      out.torsoX += creep * 0.06;
    } else if (rawPhase === 'active' || rawPhase === 'swing' || rawPhase === 'strike' || rawPhase === 'fire') {
      let snap = easeOutCubic(prog);
      if (choreo.activeEase === 'back') snap = easeOutBack(prog, 1.35);
      else if (choreo.activeEase === 'quart') snap = easeOutQuart(prog);
      else if (choreo.activeEase === 'linear') snap = prog;

      const fromSpec = step.hold || step.windup;
      applyPoseSpec(out, fromSpec, 1 - clamp(snap, 0, 1));
      applyPoseSpec(out, step.active, clamp(snap, 0, 1.12));

      if (choreo.spinTurns) {
        out.chairSpinDelta += easeInOutCubic(prog) * TAU * choreo.spinTurns;
      }
      if (choreo.volleyPulse) {
        const volley = Math.sin(prog * Math.PI * 6);
        out.armLX += volley * 0.30;
        out.armRX -= volley * 0.30;
        out.torsoY += volley * 0.14;
      }
      if (choreo.conductorPulses) {
        const beat = (prog * choreo.conductorPulses) % 1;
        const drop = easeOutBack(beat, 1.2);
        const beatPitch = lerp(-0.85, 0.42, drop);
        out.armRX += beatPitch;
        out.armLX += beatPitch * 0.7;
        out.torsoX += drop * 0.18;
      }
      if (choreo.sweepArc) {
        const sweepYaw = lerp(0.72, -0.72, smoothstep(0, 1, prog));
        out.torsoY = sweepYaw;
        out.chestY = sweepYaw * 0.55;
      }
    } else {
      const rec = smoothstep(0, 1, prog);
      applyPoseSpec(out, step.active, (1 - rec) * 0.48);
      applyPoseSpec(out, step.recovery || step.windup, 0.52 + rec * 0.48);
      out.chestX += Math.sin(this.time * 7.5) * 0.045 * (1 - rec);
    }
  }

  /**
   * Apply bespoke per-beat poseHint directives authored by @26-@50 attacks!
   * Supports BOTH P1 string beats (e.g. 'chair_akira_whip_left', 'hockey_behold_curve',
   * 'keynote_wafer_hoist', 'coolant_busbar_raise') AND P2 structured objects
   * (wingFormation, wingSpread, wingFanRpm/fanSpeed, halberdGlow, coreCharge, hoverBoostY, twinHalberd).
   */
  _applyPoseHintOverlay(out, hint) {
    if (!hint || hint === 'idle') return;

    if (typeof hint === 'string') {
      switch (hint) {
        case 'chair_akira_whip_left':
          out.driftBank = -0.34;
          out.driftIntensity = 1.0;
          out.chairTiltZ = -0.32;
          out.torsoZ = -0.26;
          out.torsoY = 0.42;
          break;
        case 'chair_akira_whip_right':
          out.driftBank = 0.34;
          out.driftIntensity = 1.0;
          out.chairTiltZ = 0.32;
          out.torsoZ = 0.26;
          out.torsoY = -0.42;
          break;
        case 'chair_drift_spool':
          out.pistonCompress = Math.max(out.pistonCompress, 0.68);
          out.driftIntensity = 0.55;
          out.trembleAmp = Math.max(out.trembleAmp, 0.045);
          break;
        case 'hockey_behold_curve':
          // Iconic "Behold the exponential chart!" keynote flourish
          out.torsoX = -0.24;
          out.armRX = -2.45;
          out.armRZ = 0.65;
          out.forearmRX = -0.20;
          out.armLX = -1.35;
          out.armLZ = 0.55;
          out.handPoseR = 'open';
          out.expression = 'smug';
          out.glassesGlint = true;
          break;
        case 'keynote_wafer_hoist':
          out.torsoX = -0.18;
          out.armRX = -2.65;
          out.armRZ = 0.42;
          out.forearmRX = -0.22;
          out.handPoseR = 'grip';
          out.glassesGlint = true;
          break;
        case 'coolant_busbar_raise':
          out.armLX = -2.55;
          out.armLZ = 0.35;
          out.forearmLX = -0.22;
          out.handPoseL = 'point';
          out.expression = 'overclock';
          out.glassesGlint = true;
          break;
        case 'barrage_unfurl':
          out.armLX = -1.78;
          out.armLZ = 1.32;
          out.armRX = -1.78;
          out.armRZ = 1.32;
          out.chairTiltX = -0.22;
          break;
        default:
          break;
      }
      return;
    }

    if (typeof hint === 'object') {
      if (typeof hint.wingFormation === 'string') out.wingFormation = hint.wingFormation;
      if (typeof hint.wingFormationBlend === 'number') out.wingFormBlend = clamp(hint.wingFormationBlend, 0, 1);
      if (typeof hint.wingSpread === 'number') out.wingSpread = clamp(hint.wingSpread, 0.2, 1.6);
      if (typeof hint.wingFanRpm === 'number') out.wingFanBoost = Math.max(out.wingFanBoost, clamp(hint.wingFanRpm - 1.0, 0, 6.0));
      else if (typeof hint.fanSpeed === 'number') out.wingFanBoost = Math.max(out.wingFanBoost, clamp(hint.fanSpeed - 1.0, 0, 6.0));
      if (typeof hint.coreCharge === 'number') out.coreCharge = Math.max(out.coreCharge, clamp(hint.coreCharge, 0, 1.5));
      if (typeof hint.heatGlow === 'number') out.overheatBoost = Math.max(out.overheatBoost, clamp(hint.heatGlow, 0, 1.3));
      if (typeof hint.telegraphIntensity === 'number') out.telegraphGlow = Math.max(out.telegraphGlow, clamp(hint.telegraphIntensity, 0, 1.5));
      if (typeof hint.hoverBoostY === 'number') out.hoverOffset += clamp(hint.hoverBoostY, -0.5, 2.5);
      if (hint.twinHalberd) out.twinHalberdBlend = Math.max(out.twinHalberdBlend, clamp(hint.twinBlend ?? 1.0, 0, 1));
    }
  }

  _evaluatePoiseBreakPose(out, staggerTime) {
    const wobble = Math.sin(staggerTime * 11) * Math.exp(-staggerTime * 1.4);
    const heave = Math.sin(staggerTime * 4.5);

    if (this.phase === 1) {
      out.torsoX = 0.36 + heave * 0.04;
      out.chestX = 0.18;
      out.torsoZ = wobble * 0.22;
      out.headX = 0.32;
      out.headZ = 0.18 + wobble * 0.14;
      out.armLX = -0.32;
      out.armLZ = 0.40;
      out.forearmLX = -0.42;
      out.armRX = -0.28;
      out.armRZ = 0.42;
      out.forearmRX = -0.38;
      out.chairTiltX = 0.18 + wobble * 0.12;
      out.chairTiltZ = wobble * 0.22;
      out.pistonCompress = 0.84;
      out.trembleAmp = 0.03;
      out.expression = 'shock';
    } else {
      out.hoverOffset = -0.58 + heave * 0.06;
      out.torsoX = 0.52 + heave * 0.04;
      out.chestX = 0.26;
      out.torsoZ = wobble * 0.22;
      out.headX = 0.42;
      out.armLX = -0.25;
      out.armLZ = 0.35;
      out.forearmLX = -0.30;
      out.armRX = -0.25;
      out.armRZ = 0.35;
      out.forearmRX = -0.30;
      out.wingFormation = 'cocoon';
      out.wingFormBlend = 0.45;
      out.wingSpread = 0.65;
      out.wingFanBoost = -0.85;
      out.haloSpeed = 0.15;
      out.trembleAmp = 0.045;
      out.expression = 'shock';
    }
  }

  _evaluateDefeatedPose(out, defeatTime) {
    const t = smoothstep(0, 1.1, defeatTime);
    if (this.phase === 1) {
      out.torsoX = lerp(0.2, 0.62, t);
      out.chestX = lerp(0.1, 0.30, t);
      out.headX = lerp(0.1, 0.44, t);
      out.headZ = 0.24 * t;
      out.armLX = -0.18;
      out.armLZ = 0.44;
      out.forearmLX = -0.22;
      out.armRX = -0.18;
      out.armRZ = 0.44;
      out.forearmRX = -0.22;
      out.chairTiltX = 0.20 * t;
      out.chairTiltZ = 0.16 * t;
      out.pistonCompress = 0.92 * t;
      out.expression = 'slumped';
    } else {
      out.hoverOffset = -0.78 * t;
      out.torsoX = 0.58 * t;
      out.headX = 0.44 * t;
      out.armLX = -0.20;
      out.armLZ = 0.35;
      out.forearmLX = -0.25;
      out.armRX = -0.20;
      out.armRZ = 0.35;
      out.forearmRX = -0.25;
      out.wingSpread = lerp(1.0, 0.4, t);
      out.wingFanBoost = -1.0;
      out.expression = 'shock';
      if (this.p2Rig?.model?.setCollapseProgress) {
        this.p2Rig.model.setCollapseProgress(t);
      }
    }
  }

  // -------------------------------------------------------------------------
  // Directed Cinematics (Opening, Victory, Defeat, Finisher, Phase 2 Transform)
  // -------------------------------------------------------------------------

  _evaluateCinematicPose(out, mode, progress, params) {
    const t = this.time;
    const lip = this._lipSyncOverride !== null
      ? this._lipSyncOverride
      : (params && typeof params.speechEnergy === 'number' ? params.speechEnergy : (Math.sin(t * 14) * 0.35 + 0.45));

    if (mode === 'opening_speech') {
      const swivelT = smoothstep(0.76, 1.0, progress);
      const talkCadence = Math.sin(t * 3.1) * (0.4 + lip * 0.6);
      const talkCadence2 = Math.cos(t * 2.3) * (0.4 + lip * 0.6);

      out.torsoX = lerp(0.08 + talkCadence * 0.03, 0.12, swivelT);
      out.headX = -0.04 + talkCadence * 0.05;
      out.headY = talkCadence2 * 0.09 * (1 - swivelT);

      out.armLX = lerp(-0.98 + talkCadence * 0.16, -0.32, swivelT);
      out.armLZ = lerp(0.28 + Math.abs(talkCadence2) * 0.15, 0.20, swivelT);
      out.forearmLX = lerp(-1.14 + talkCadence * 0.14, -1.06, swivelT);

      out.armRX = lerp(-1.05 - talkCadence2 * 0.18, -0.32, swivelT);
      out.armRZ = lerp(0.26 + Math.abs(talkCadence) * 0.18, 0.20, swivelT);
      out.forearmRX = lerp(-1.10 - talkCadence2 * 0.16, -1.06, swivelT);

      if (progress > 0.52 && progress < 0.62) out.glassesGlint = true;
      if (params && params.autoSwivel !== false) {
        out.chairSpinDelta = easeInOutCubic(swivelT) * Math.PI;
      }
      out.handPoseL = 'open';
      out.handPoseR = progress > 0.48 && progress < 0.72 ? 'point' : 'open';
      out.expression = progress > 0.72 ? 'focused' : 'smug';
      return;
    }

    if (mode === 'victory_alone') {
      const settle = easeInOutCubic(progress);
      out.torsoX = lerp(0.14, -0.14, settle);
      out.chestX = -0.08 * settle;
      out.headX = lerp(0.05, -0.06, settle);
      out.headZ = Math.sin(progress * Math.PI) * 0.08;
      out.armLX = lerp(-0.42, -0.78, settle);
      out.armLZ = lerp(0.24, 0.04, settle);
      out.forearmLX = lerp(-1.02, -1.28, settle);
      out.armRX = lerp(-0.42, -0.78, settle);
      out.armRZ = lerp(0.24, 0.04, settle);
      out.forearmRX = lerp(-1.02, -1.28, settle);
      out.chairTiltX = -0.14 * settle;
      out.pistonCompress = 0.25;
      out.expression = 'keynote';
      return;
    }

    if (mode === 'defeat_empty_chair') {
      if (this.p1Rig?.model?.group) this.p1Rig.model.group.visible = false;
      this.p2Mount.visible = false;
      this.p1Mount.visible = true;
      if (this.chairRig?.model?.group) this.chairRig.model.group.visible = true;
      out.chairTiltX = 0;
      out.chairTiltZ = 0;
      out.pistonCompress = 0.15;
      return;
    }

    if (mode === 'defeat_collapsed') {
      this._evaluateDefeatedPose(out, progress * 1.2);
      if (this.p1Rig?.model?.setSlumped) this.p1Rig.model.setSlumped(easeOutCubic(progress));
      return;
    }

    if (mode === 'finisher') {
      out.torsoX = this.phase === 2 ? -0.15 : 0.22;
      out.torsoY = -0.35;
      out.armRX = this.phase === 2 ? -1.95 : -1.45;
      out.armRZ = 0.85;
      out.forearmRX = -0.25;
      out.armLX = -0.85;
      out.armLZ = 0.65;
      out.forearmLX = -0.45;
      out.wingFormation = 'x_flare';
      out.wingFormBlend = 0.85;
      out.wingSpread = 1.42;
      out.wingFanBoost = 1.8;
      out.haloSpeed = 3.5;
      out.expression = 'smug';
      out.glassesGlint = true;
    }
  }

  /**
   * 5-Beat Phase 2 Transformation Choreography ("Mercer, Overclocked Singularity"):
   *   Beat 1 (0.00-0.22): Hit stagger & chair pneumatic core overload, glasses glint!
   *   Beat 2 (0.22-0.38): Chair SHATTERS outward; Jett levitates upward in overclock beam!
   *   Beat 3 (0.38-0.48): Arms thrown wide in radiant ascension; P1 -> P2 Seraph morph swap!
   *   Beat 4 (0.48-0.82): 6 GPU-Fin Radiator Wings unfurl pair-by-pair + turbo-fans roar!
   *   Beat 5 (0.82-1.00): Wafer-Halberd materializes with flourish -> serene battle hover drop!
   */
  _applyPhase2TransformTimeline(progress, fast = false) {
    const p = clamp(progress, 0, 1);
    const shatterAt = fast ? 0.16 : 0.22;
    const swapAt = fast ? 0.40 : 0.48;

    if (p >= shatterAt && !this._chairShattered) {
      this.triggerChairShatter({ intensity: fast ? 1.3 : 1.0 });
    }
    if (this._chairShattered && this.chairRig?.model?.setShatterProgress) {
      const shatterProg = clamp((p - shatterAt) / (1 - shatterAt), 0, 1);
      this.chairRig.model.setShatterProgress(shatterProg);
    }

    const inP2 = p >= swapAt;
    this.p1Mount.visible = !inP2 || (this._chairShattered && p < swapAt + 0.25);
    if (this.p1Rig?.model?.group) this.p1Rig.model.group.visible = !inP2;
    this.p2Mount.visible = inP2;

    if (!inP2 && this.p1Rig) {
      const overheat = smoothstep(0.0, swapAt, p);
      if (this.p1Rig.model.setOverheat) this.p1Rig.model.setOverheat(overheat);
      if (this.p1Rig.model.setTransformProgress) this.p1Rig.model.setTransformProgress(overheat);
      if (this.chairRig?.model?.setOverheat) this.chairRig.model.setOverheat(overheat);
      if (this.chairRig?.model?.setPreShatterStress) this.chairRig.model.setPreShatterStress(overheat);

      const elev = this.chairRig ? this.chairRig.seatWorldHeight : 0.52;
      clearPoseBuffer(this._currPose);
      if (p < shatterAt) {
        const b1 = p / shatterAt;
        const vib = Math.sin(this.time * 95) * 0.04 * b1;
        this._currPose.torsoX = lerp(0.35, 0.52, b1);
        this._currPose.headX = lerp(0.20, -0.15, smoothstep(0.5, 1.0, b1));
        this._currPose.armLX = -0.85;
        this._currPose.armLZ = 0.45;
        this._currPose.forearmLX = -1.15;
        this._currPose.armRX = -0.85;
        this._currPose.armRZ = 0.45;
        this._currPose.forearmRX = -1.15;
        this._currPose.chairTiltX = 0.16 + vib;
        this._currPose.chairTiltZ = Math.cos(this.time * 82) * 0.12 * b1;
        this._currPose.pistonCompress = 0.75 + vib * 2;
        this._currPose.trembleAmp = 0.06 * b1;
        this._currPose.overheatBoost = overheat;
        this._currPose.expression = 'overclock';
      } else {
        const b2 = clamp((p - shatterAt) / (swapAt - shatterAt), 0, 1);
        const ascent = easeOutCubic(b2);
        if (this.p1Rig.model.group) {
          this.p1Rig.model.group.position.set(0, elev + ascent * 1.15, 0);
        }
        this._currPose.torsoX = lerp(0.30, -0.35, ascent);
        this._currPose.chestX = -0.22 * ascent;
        this._currPose.headX = -0.40 * ascent;
        this._currPose.armLX = lerp(-0.95, -1.78, ascent);
        this._currPose.armLZ = lerp(0.35, 1.48, ascent);
        this._currPose.forearmLX = lerp(-1.10, -0.12, ascent);
        this._currPose.armRX = lerp(-0.95, -1.78, ascent);
        this._currPose.armRZ = lerp(0.35, 1.48, ascent);
        this._currPose.forearmRX = lerp(-1.10, -0.12, ascent);
        this._currPose.legLX = lerp(-0.25, 0.65, ascent);
        this._currPose.shinLX = lerp(0.55, -0.45, ascent);
        this._currPose.legRX = lerp(-0.25, 0.50, ascent);
        this._currPose.shinRX = lerp(0.55, -0.25, ascent);
        this._currPose.trembleAmp = 0.075;
        this._currPose.overheatBoost = 1.0;
        this._currPose.expression = 'angry';
      }
      this._norm.overheatGlow = overheat;
      this._norm.hpRatio = 0.5;
      this._applyPhase1Rig(1 / 60, this._norm, 0, 0, 0, this._currPose.chairTiltX, this._currPose.chairTiltZ, this._currPose.pistonCompress, 0, 0, 0, TELEGRAPH_COLORS.STANDARD);
      return;
    }

    if (this.p2Rig) {
      const p2Prog = clamp((p - swapAt) / Math.max(0.01, 1 - swapAt), 0, 1);
      if (this.p2Rig.model.setTransformProgress) {
        this.p2Rig.model.setTransformProgress(p2Prog);
      }

      const halberdProg = smoothstep(0.55, 0.85, p2Prog);
      const dropProg = easeInOutCubic(smoothstep(0.76, 1.0, p2Prog));
      const hoverPeak = lerp(0.95, 0.0, dropProg);

      clearPoseBuffer(this._currPose);
      this._currPose.hoverOffset = hoverPeak;
      this._currPose.torsoX = lerp(-0.36, 0.06, dropProg);
      this._currPose.chestX = lerp(-0.22, 0.0, dropProg);
      this._currPose.headX = lerp(-0.42, 0.08, smoothstep(0.68, 0.96, p2Prog));

      this._currPose.armLX = lerp(-1.78, -0.45, dropProg);
      this._currPose.armLZ = lerp(1.48, 0.44, dropProg);
      this._currPose.forearmLX = lerp(-0.10, -0.46, dropProg);

      this._currPose.armRX = lerp(-1.78, -0.58, dropProg) - Math.sin(halberdProg * Math.PI) * 0.65;
      this._currPose.armRZ = lerp(1.48, 0.36, dropProg);
      this._currPose.forearmRX = lerp(-0.10, -0.58, dropProg);
      this._currPose.halberdX = lerp(-0.85, 0.14, halberdProg);

      this._currPose.wingFormation = dropProg < 0.7 ? 'x_flare' : 'normal';
      this._currPose.wingFormBlend = 1 - dropProg;
      this._currPose.wingSpread = lerp(1.48, 1.0, dropProg);
      this._currPose.wingFanBoost = lerp(2.8, 0.8, dropProg);
      this._currPose.coreCharge = lerp(1.35, 0.35, dropProg);
      this._currPose.overheatBoost = lerp(1.0, 0.45, dropProg);
      this._currPose.expression = dropProg > 0.6 ? 'serene' : 'shout';

      this._applyPhase2Rig(1 / 60, 1 / 60, this._norm, hoverPeak, this._currPose.wingSpread, 0, 0, 0, TELEGRAPH_COLORS.STANDARD);
    }
  }

  // -------------------------------------------------------------------------
  // Rig Application — Phase 1 (Jett Mercer + Executive Chair + 2-Bone Leg IK)
  // -------------------------------------------------------------------------

  _applyPhase1Rig(dt, n, vx, vz, planarSpeed, chairPitch, chairRoll, pistonBounce, torsoRecoil, flinchX, flinchZ, telColor) {
    const p = this._currPose;
    const tremble = p.trembleAmp > 0 ? Math.sin(this.time * 34) * p.trembleAmp * 0.6 : 0;
    const tremble2 = p.trembleAmp > 0 ? Math.cos(this.time * 29) * p.trembleAmp * 0.6 : 0;
    const effOverheat = clamp(Math.max(n.overheatGlow, p.overheatBoost), 0, 1);

    // 1. Update @21 Executive Chair Model (casters, helical spring, drift, sparks!)
    if (this.chairRig) {
      const cm = this.chairRig.model;
      const cb = this._chairBridge;
      this._worldVelObj.x = vx;
      this._worldVelObj.y = 0;
      this._worldVelObj.z = vz;
      this._localVelObj.x = this._smoothLocalVx;
      this._localVelObj.y = 0;
      this._localVelObj.z = this._smoothLocalVz;

      cb.angularVel = this._smoothAngVel;
      cb.yaw = n.yaw;
      cb.hpRatio = n.hpRatio;
      cb.heat = effOverheat;
      cb.overheat = effOverheat;
      cb.pneumaticSquat = clamp(pistonBounce, -0.30, 1.0);
      cb.driftIntensity = Math.max(p.driftIntensity, Math.abs(this._smoothLocalVx) > 2.2 ? clamp((Math.abs(this._smoothLocalVx) - 2.0) / 4.0, 0, 1) : 0);
      cb.bankAngle = p.driftBank || clamp(this._smoothLocalVx * 0.045, -0.24, 0.24);
      cb.slipYaw = n.swivelLag;
      cb.poiseBroken = n.poiseBroken;
      cb.damageFlash = this._damageFlash;
      cb.hitstopTimer = this._hitstopTimer;
      cb.flinchTimer = n.flinchTimer;
      cb.attackPhase = n.attackPhase;
      cb.attackPhaseProgress = n.attackProgress;

      if (typeof cm.setTilt === 'function') cm.setTilt(chairPitch, chairRoll);
      if (typeof cm.setPistonCompression === 'function') cm.setPistonCompression(cb.pneumaticSquat);
      if (typeof cm.setDriftState === 'function') cm.setDriftState(cb.driftIntensity, cb.bankAngle, cb.slipYaw);
      if (typeof cm.setOverheat === 'function') cm.setOverheat(effOverheat);
      if (typeof cm.setDamageFlash === 'function') cm.setDamageFlash(this._damageFlash);
      if (typeof cm.setPoiseBreak === 'function') cm.setPoiseBreak(n.poiseBroken);
      if (typeof cm.updateVisual === 'function') cm.updateVisual(dt, cb);

      // Layer procedural chair spin (720° Chair Cleave / 180° Opening Swivel) cleanly on top!
      if (this.chairRig.seatPivot && !this._chairShattered && Math.abs(p.chairSpinDelta) > 1e-4) {
        this.chairRig.seatPivot.obj.rotation.y += p.chairSpinDelta;
      }
    }

    // 2. Update @20 Jett Mercer Model Hooks & Articulated Joints
    if (!this.p1Rig) return;
    const rig = this.p1Rig;
    const m = rig.model;
    const sL = rig.sideSignL;
    const sR = -sL;

    const p1b = this._p1Bridge;
    p1b.overheat = effOverheat;
    p1b.damageFlash = this._damageFlash;
    p1b.poiseBroken = n.poiseBroken;
    p1b.lipSync = this._lipSyncOverride !== null ? this._lipSyncOverride : n.speechEnergy;
    p1b.expression = mapP1Expression(this._expressionOverride || p.expression);
    p1b.triggerGlint = Boolean(p.glassesGlint && !this._lastAttackKey);
    p1b.glintColor = telColor;

    // Exact @20 signature: setHandPose(side, pose)!
    if (typeof m.setHandPose === 'function') {
      m.setHandPose('L', p.handPoseL || 'open');
      m.setHandPose('R', p.handPoseR || 'open');
    }
    if (typeof m.updateVisual === 'function') {
      m.updateVisual(dt, p1b);
    }

    // Pelvis, Spine, Chest (rest-relative deltas + recoil + additive hit flinch + delayed-hold tremble)
    setJointPosDelta(rig.pelvis, 0, p.pelvisY, p.pelvisZ);
    setJointRotDelta(rig.pelvis, p.pelvisRotX, p.pelvisRotY, p.pelvisRotZ);

    setJointRotDelta(
      rig.spine,
      p.torsoX + torsoRecoil * 0.5 + flinchX * 0.45 + tremble * 0.4,
      p.torsoY + tremble2 * 0.35,
      p.torsoZ + flinchZ * 0.45 + tremble * 0.3
    );
    setJointRotDelta(
      rig.chest,
      p.chestX + torsoRecoil * 0.4 + flinchX * 0.35 + tremble * 0.6,
      p.chestY,
      p.chestZ + flinchZ * 0.35 + tremble2 * 0.4
    );

    // Neck & Head with live target lock-on tracking
    const lookWeight = this._cinematicMode ? 0.15 : (n.poiseBroken || n.isDead ? 0.1 : 0.72);
    const totalHeadYaw = clamp(p.headY + this._lookYaw * lookWeight - (p.torsoY + p.chestY) * 0.25, -1.05, 1.05);
    const totalHeadPitch = clamp(p.headX + this._lookPitch * lookWeight + flinchX * 0.35, -0.55, 0.65);

    if (rig.neck) {
      setJointRotDelta(rig.neck, totalHeadPitch * 0.35, totalHeadYaw * 0.38, p.headZ * 0.35);
      setJointRotDelta(rig.head, totalHeadPitch * 0.65, totalHeadYaw * 0.62, p.headZ * 0.65 + tremble * 0.5);
    } else {
      setJointRotDelta(rig.head, totalHeadPitch, totalHeadYaw, p.headZ + tremble * 0.5);
    }

    // Shoulders & Arms (ABSOLUTE local targets — never double-bends @20's seated forearm!)
    if (rig.shoulderL) {
      setJointRotDelta(rig.shoulderL, (p.armLX + 0.24) * 0.10, 0, sL * (Math.max(0, p.armLZ - 0.18) * 0.18 + Math.abs(tremble)));
    }
    setJointRotAbs(rig.upperArmL, p.armLX + tremble, p.armLY, sL * p.armLZ + tremble2);
    setJointRotAbs(rig.forearmL, p.forearmLX, p.forearmLY, sL * p.forearmLZ);
    setJointRotDelta(rig.handL, p.handLX, 0, sL * p.handLZ);

    if (rig.shoulderR) {
      setJointRotDelta(rig.shoulderR, (p.armRX + 0.24) * 0.10, 0, sR * (Math.max(0, p.armRZ - 0.18) * 0.18 + Math.abs(tremble)));
    }
    setJointRotAbs(rig.upperArmR, p.armRX - tremble, p.armRY, sR * p.armRZ - tremble2);
    setJointRotAbs(rig.forearmR, p.forearmRX, p.forearmRY, sR * p.forearmRZ);
    setJointRotDelta(rig.handR, p.handRX, 0, sR * p.handRZ);

    // Legs: Analytical 2-Bone Floor-Kick IK (keeps soles grounded cleanly at Y=0 while rolling!)
    const useFloorIK = rig.seatedHorizontalThigh
      && !this._p1Detached
      && !n.poiseBroken
      && !n.isDead
      && Math.abs(p.legLX) < 0.04
      && Math.abs(p.legRX) < 0.04;

    if (useFloorIK && rig.thighL && rig.shinL) {
      const seatDrop = clamp(pistonBounce, -0.25, 1.0) * 0.12;
      const baseFootDy = Math.max(0.24, rig.shinLen - seatDrop);
      const speedNorm = clamp(planarSpeed / 6.0, 0, 1.0);
      const spinLift = clamp(Math.abs(this._smoothAngVel) / 4.5, 0, 1.0);

      // Left leg floor push cycle
      const kickL = Math.sin(this.stridePhase) * 0.18 * speedNorm;
      const liftL = Math.max(0, -Math.cos(this.stridePhase)) * 0.11 * speedNorm + spinLift * 0.15;
      solveSeatedLegIK(rig.thighLen + kickL, Math.max(0.18, baseFootDy - liftL), rig.thighLen, rig.shinLen, this._ikOut);
      setJointRotDelta(rig.thighL, this._ikOut.hipDeltaX, p.legLY, sL * (0.04 + spinLift * 0.08));
      setJointRotDelta(rig.shinL, this._ikOut.kneeDeltaX, 0, 0);
      if (rig.footL) setJointRotDelta(rig.footL, -(this._ikOut.hipDeltaX + this._ikOut.kneeDeltaX) * 0.45, 0, 0);

      // Right leg opposite phase floor push cycle
      const phaseR = this.stridePhase + Math.PI;
      const kickR = Math.sin(phaseR) * 0.18 * speedNorm;
      const liftR = Math.max(0, -Math.cos(phaseR)) * 0.11 * speedNorm + spinLift * 0.15;
      solveSeatedLegIK(rig.thighLen + kickR, Math.max(0.18, baseFootDy - liftR), rig.thighLen, rig.shinLen, this._ikOut);
      setJointRotDelta(rig.thighR, this._ikOut.hipDeltaX, p.legRY, sR * (0.04 + spinLift * 0.08));
      setJointRotDelta(rig.shinR, this._ikOut.kneeDeltaX, 0, 0);
      if (rig.footR) setJointRotDelta(rig.footR, -(this._ikOut.hipDeltaX + this._ikOut.kneeDeltaX) * 0.45, 0, 0);
    } else {
      setJointRotDelta(rig.thighL, p.legLX, p.legLY, sL * p.legLZ);
      setJointRotDelta(rig.shinL, p.shinLX, 0, 0);
      setJointRotDelta(rig.footL, p.footLX, 0, 0);

      setJointRotDelta(rig.thighR, p.legRX, p.legRY, sR * p.legRZ);
      setJointRotDelta(rig.shinR, p.shinRX, 0, 0);
      setJointRotDelta(rig.footR, p.footRX, 0, 0);
    }
  }

  // -------------------------------------------------------------------------
  // Rig Application — Phase 2 (Mercer, Overclocked Singularity + 6 GPU Wings)
  // -------------------------------------------------------------------------

  _applyPhase2Rig(dt, animDt, n, hoverDelta, wingSpread, torsoRecoil, flinchX, flinchZ, telColor) {
    if (!this.p2Rig) return;
    const rig = this.p2Rig;
    const m = rig.model;
    const p = this._currPose;
    const sL = rig.sideSignL;
    const sR = -sL;
    const tremble = p.trembleAmp > 0 ? Math.sin(this.time * 34) * p.trembleAmp * 0.6 : 0;
    const tremble2 = p.trembleAmp > 0 ? Math.cos(this.time * 29) * p.trembleAmp * 0.6 : 0;
    const effOverheat = clamp(Math.max(n.overheatGlow, p.overheatBoost), 0, 1.3);

    // 1. Feed @22's built-in wing formations, turbo-fans, twin halberd, shaders & halo!
    const p2b = this._p2Bridge;
    p2b.overheat = effOverheat;
    p2b.emissiveBoost = clamp(effOverheat * 0.7 + p.telegraphGlow * 0.6, 0, 2.5);
    p2b.coreCharge = clamp(p.coreCharge + n.heat01 * 0.25, 0, 1.5);
    p2b.damageFlash = this._damageFlash;
    p2b.poiseBreak = n.poiseBroken ? 1.0 : 0.0;
    p2b.fanSpeed = this._fanRPMOverride !== null
      ? this._fanRPMOverride
      : clamp(1.0 + n.heat01 * 1.4 + p.wingFanBoost, 0.1, 6.0);
    p2b.wingSpread = wingSpread;
    p2b.wingFormation = p.wingFormation || 'normal';
    p2b.wingFormationBlend = p.wingFormBlend || 0;
    const hintObj = (n.poseHint && typeof n.poseHint === 'object') ? n.poseHint : null;
    p2b.halberdGlow = this._halberdRevealOverride !== null
      ? this._halberdRevealOverride
      : (typeof hintObj?.halberdGlow === 'number'
        ? clamp(hintObj.halberdGlow, 0, 3.5)
        : clamp(0.65 + effOverheat * 0.6 + p.telegraphGlow * 0.7, 0, 2.8));
    p2b.halberdGlowColor = typeof hintObj?.halberdColorHex === 'number' ? hintObj.halberdColorHex : telColor;
    p2b.twinHalberd = p.twinHalberdBlend > 0.04;
    p2b.twinBlend = clamp(p.twinHalberdBlend, 0, 1);
    p2b.hoverHeight = hoverDelta;
    p2b.telegraph = p.telegraphGlow;
    p2b.telegraphColor = telColor;
    p2b.expression = mapP2Expression(this._expressionOverride || p.expression);
    p2b.lipSync = this._lipSyncOverride !== null ? this._lipSyncOverride : n.speechEnergy;
    p2b.externalWingPose = false;

    if (this._wingUnfurlOverride !== null && typeof m.setWingUnfurl === 'function') {
      m.setWingUnfurl(this._wingUnfurlOverride);
    }
    if (this._halberdRevealOverride !== null && typeof m.setHalberdReveal === 'function') {
      m.setHalberdReveal(this._halberdRevealOverride);
    }
    if (typeof m.updateVisual === 'function') {
      m.updateVisual(dt, p2b);
    }

    // Zero-G pirouette spin (for Prism-Core Orbital Sawblades)
    if (m.group) {
      m.group.rotation.set(0, p.chairSpinDelta, 0);
    }

    // 2. Articulated Upper Body & Look-At
    setJointPosDelta(rig.pelvis, 0, p.pelvisY, p.pelvisZ);
    setJointRotDelta(rig.pelvis, p.pelvisRotX, p.pelvisRotY, p.pelvisRotZ);

    setJointRotDelta(
      rig.spine,
      p.torsoX + torsoRecoil * 0.45 + flinchX * 0.35 + tremble * 0.4,
      p.torsoY + tremble2 * 0.35,
      p.torsoZ + flinchZ * 0.35
    );
    setJointRotDelta(
      rig.chest,
      p.chestX + torsoRecoil * 0.35 + flinchX * 0.30 + tremble * 0.5,
      p.chestY,
      p.chestZ + flinchZ * 0.30
    );

    const lookWeight = this._cinematicMode ? 0.15 : (n.poiseBroken || n.isDead ? 0.1 : 0.78);
    const totalHeadYaw = clamp(p.headY + this._lookYaw * lookWeight - (p.torsoY + p.chestY) * 0.25, -1.05, 1.05);
    const totalHeadPitch = clamp(p.headX + this._lookPitch * lookWeight + flinchX * 0.25, -0.55, 0.65);

    if (rig.neck) {
      setJointRotDelta(rig.neck, totalHeadPitch * 0.35, totalHeadYaw * 0.38, p.headZ * 0.35);
      setJointRotDelta(rig.head, totalHeadPitch * 0.65, totalHeadYaw * 0.62, p.headZ * 0.65 + tremble * 0.4);
    } else {
      setJointRotDelta(rig.head, totalHeadPitch, totalHeadYaw, p.headZ + tremble * 0.4);
    }

    // 3. Arms + Wafer-Halberd flourish (auto-signed for @22's -X Left / +X Right layout!)
    if (rig.shoulderL) setJointRotDelta(rig.shoulderL, (p.armLX + 0.45) * 0.12, 0, sL * p.armLZ * 0.18);
    setJointRotAbs(rig.upperArmL, p.armLX + tremble, p.armLY, sL * p.armLZ + tremble2);
    setJointRotAbs(rig.forearmL, p.forearmLX, p.forearmLY, sL * p.forearmLZ);
    setJointRotDelta(rig.handL, p.handLX, 0, sL * p.handLZ);

    if (rig.shoulderR) setJointRotDelta(rig.shoulderR, (p.armRX + 0.58) * 0.12, 0, sR * p.armRZ * 0.18);
    setJointRotAbs(rig.upperArmR, p.armRX - tremble, p.armRY, sR * p.armRZ - tremble2);
    setJointRotAbs(rig.forearmR, p.forearmRX, p.forearmRY, sR * p.forearmRZ);
    setJointRotDelta(rig.handR, p.handRX, 0, sR * p.handRZ);

    if (rig.halberd && rig.halberd.obj !== rig.handR?.obj) {
      setJointRotDelta(rig.halberd, p.halberdX, p.halberdY, p.halberdZ);
    }
    if (rig.halberdL && rig.halberdL.obj !== rig.handL?.obj) {
      setJointRotDelta(rig.halberdL, p.halberdX, -p.halberdY, -p.halberdZ);
    }

    // 4. Floating Seraph Legs
    setJointRotDelta(rig.thighL, p.legLX, p.legLY, sL * p.legLZ);
    setJointRotDelta(rig.shinL, p.shinLX, 0, 0);
    setJointRotDelta(rig.footL, p.footLX + 0.22, 0, 0);

    setJointRotDelta(rig.thighR, p.legRX, p.legRY, sR * p.legRZ);
    setJointRotDelta(rig.shinR, p.shinRX, 0, 0);
    setJointRotDelta(rig.footR, p.footRX + 0.22, 0, 0);
  }

  // -------------------------------------------------------------------------
  // World Sockets & Weapon Sweep Telemetry (VFX @16, Camera @14, Cinematics)
  // -------------------------------------------------------------------------

  getSocketWorldPos(name, outVec3) {
    const out = outVec3 || new this.THREE.Vector3();
    const activeRig = this.phase === 2 ? this.p2Rig : this.p1Rig;

    if (activeRig?.model && typeof activeRig.model.getSocketWorldPos === 'function') {
      if (activeRig.model.sockets && activeRig.model.sockets[name]) {
        activeRig.model.getSocketWorldPos(name, out);
        return out;
      }
    }

    if (name && name.startsWith('wingTip') && this.p2Rig) {
      const idx = parseInt(name.slice(7), 10);
      const w = this.p2Rig.wings[idx];
      const obj = w && ((w.tip && w.tip.obj) || (w.mid && w.mid.obj) || (w.root && w.root.obj));
      if (obj && typeof obj.getWorldPosition === 'function') {
        obj.getWorldPosition(out);
        return out;
      }
    }

    if (name && name.startsWith('caster') && this.chairRig) {
      const idx = parseInt(name.slice(6), 10);
      const obj = this.chairRig.sparkPoints[idx] || this.chairRig.casters[idx];
      if (obj && typeof obj.getWorldPosition === 'function') {
        obj.getWorldPosition(out);
        return out;
      }
    }

    let obj = null;
    if (activeRig) {
      switch (name) {
        case 'weaponTip':
        case 'halberdTip':
          obj = (activeRig.model.sockets && (activeRig.model.sockets.halberdTip || activeRig.model.sockets.weaponTip))
            || (activeRig.halberd && activeRig.halberd.obj)
            || activeRig.weaponSocketR
            || (activeRig.handR && activeRig.handR.obj);
          break;
        case 'weaponBase':
        case 'halberdBase':
          obj = (activeRig.model.sockets && activeRig.model.sockets.halberdBase)
            || activeRig.weaponSocketR
            || (activeRig.handR && activeRig.handR.obj);
          break;
        case 'handR':
        case 'weaponSocketR':
          obj = activeRig.weaponSocketR || (activeRig.handR && activeRig.handR.obj);
          break;
        case 'handL':
        case 'weaponSocketL':
          obj = activeRig.weaponSocketL || (activeRig.handL && activeRig.handL.obj);
          break;
        case 'eyes':
        case 'glasses':
          obj = (activeRig.glasses && activeRig.glasses.obj) || (activeRig.head && activeRig.head.obj);
          break;
        case 'head':
          obj = activeRig.head && activeRig.head.obj;
          break;
        case 'crown':
        case 'halo':
          obj = (activeRig.haloRing && activeRig.haloRing.obj) || (activeRig.head && activeRig.head.obj);
          break;
        case 'chest':
          obj = (activeRig.chest && activeRig.chest.obj) || (activeRig.spine && activeRig.spine.obj);
          break;
        case 'pelvis':
          obj = activeRig.pelvis && activeRig.pelvis.obj;
          break;
        case 'chairBase':
          obj = this.chairRig && ((this.chairRig.base && this.chairRig.base.obj) || this.chairRig.model.group);
          break;
        default:
          obj = findJoint(activeRig.model, [name]);
          break;
      }
    }

    if (obj && typeof obj.getWorldPosition === 'function') {
      obj.getWorldPosition(out);
      return out;
    }

    out.copy(this.rootGroup.position);
    if (name === 'head' || name === 'eyes' || name === 'glasses') out.y += this.phase === 2 ? 2.45 : 1.52;
    else if (name === 'chest') out.y += this.phase === 2 ? 1.85 : 1.05;
    else if (name === 'crown' || name === 'halo') out.y += 2.85;
    else if (name === 'weaponTip' || name === 'halberdTip') out.y += this.phase === 2 ? 1.9 : 1.1;
    return out;
  }

  _updateWeaponSweepTelemetry(dt) {
    this._weaponTipPrev.copy(this._weaponTipCurr);
    this.getSocketWorldPos('weaponTip', this._weaponTipCurr);
    this.getSocketWorldPos('weaponBase', this._weaponBaseCurr);
    if (!this._weaponSweepInit) {
      this._weaponTipPrev.copy(this._weaponTipCurr);
      this._weaponSweepInit = true;
      this._weaponSweepSpeed = 0;
    } else if (dt > 1e-4) {
      this._weaponSweepSpeed = this._weaponTipCurr.distanceTo(this._weaponTipPrev) / dt;
    }
  }

  getWeaponSweepDelta() {
    return {
      tipPos: this._weaponTipCurr,
      prevTipPos: this._weaponTipPrev,
      basePos: this._weaponBaseCurr,
      speed: this._weaponSweepSpeed,
    };
  }

  getActivePhase() {
    return this.phase;
  }

  getDebugState() {
    return {
      phase: this.phase,
      cinematicMode: this._cinematicMode,
      p2TransformActive: this._p2TransformActive,
      p2TransformProgress: this._p2TransformProgress,
      attackKey: this._lastAttackKey,
      attackPhase: this._lastAttackPhase,
      hitstopTimer: this._hitstopTimer,
      damageFlash: this._damageFlash,
      hasP1: !!this.p1Rig,
      hasChair: !!this.chairRig,
      hasP2: !!this.p2Rig,
      wingCount: this.p2Rig ? this.p2Rig.wings.length : 0,
      weaponSweepSpeed: this._weaponSweepSpeed,
    };
  }

  dispose() {
    this.p1Rig = null;
    this.chairRig = null;
    this.p2Rig = null;
  }
}

export function createBossAnimator(THREE, models = {}, options = {}) {
  return new BossAnimator(THREE, models, options);
}

export default createBossAnimator;
