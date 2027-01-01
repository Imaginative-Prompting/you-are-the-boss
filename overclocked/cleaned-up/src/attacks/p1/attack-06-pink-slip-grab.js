/**
 * src/attacks/p1/attack-06-pink-slip-grab.js
 * Phase 1 Attack #06 — PINK-SLIP GRAB ("Take This Offline")
 * Owner: Session 31 (@attacks1)
 *
 * Signature Phase 1 Unblockable Command Grab (Slot: EXEC_TAP / GRAB — F/Shift or B Tap, Hold-Delay).
 * - 100% Pure Native ESM (.js): ZERO top-level Three.js or DOM imports (headless Node 24 safe).
 * - Lean AAA procedural Three.js + GLSL visual assembly (<= 14 meshes, 3 instanced pools,
 *   ~1,250 tris, 6 shared custom GLSL shaders, ZERO per-frame allocations) injected via
 *   createVisuals(THREE, ctx) / updateVisuals(THREE, ctx, simState, dt) / disposeVisuals(THREE, ctx).
 *
 * Reverse-Soulslike Design (tuned to notes/soulslike-combat-spec.md Row 4: Command Grab):
 * 1. Perilous Windup (0.62s base + up to +0.35s manual Margit Hold-Delay):
 *    Jett brakes his heels, rocks the executive chair back, and draws a searing crimson-gold
 *    "SEPARATION NOTICE" holographic stamp in his right glove while projecting a diegetic lunge
 *    corridor. Tracking freezes 0.16s before lunge; final 0.10s triggers a sharp white-crimson
 *    Release Flash (the exact fair visual cue human-like AI reads). Windup-feintable in first 45%!
 * 2. Pneumatic Rocket-Caster Lunge (0.30s lingering active grab box, ~7.0m surge):
 *    Unblockable command grab with a sweeping crimson-gold claw arc that shatters Toby's Roadmap
 *    Greatshield, interrupts Espresso Flask heals (Priya), and catches backward/early panic-rolls.
 * 3. Signature Twist — "PERSONALIZED EXECUTIVE EXIT INTERVIEW" (1.48s multi-beat grab lock):
 *    - Beat 1 (Snatch): Collar hoist + glowing lanyard tether + "REVOKED" employee keycard badge
 *      pop + 115ms hitstop + tailored per-employee HR Bot exit callout (recognizing all 13 roster
 *      employees, snapping Compliance Auditor tethers, tossing Intern Devon extra far!).
 *    - Beat 2 (540° Centrifugal Spin): Swirling tornado of 32 fluttering pink-slip paper sheets &
 *      dual crimson-gold HR red-tape ribbons. Boss player steers A/D / Left Stick during the spin
 *      to aim the slam into the Penthouse Wall, Kitchen Oven, Executive Desk, or Boardroom Table
 *      for +22 SEVERANCE COLLISION bonus damage + prop/oven detonation!
 *    - Beat 3 ("TERMINATED" Stamp Slam): A colossal 3D beveled holographic "TERMINATED" executive
 *      stamp crashes down from Y=4.2m along 4 instanced laser drop-rails into the obsidian marble,
 *      detonating a radial crimson-gold shockwave, vertical light pillar, dynamic marble reflection
 *      point-light, persistent cracked hex-crater floor decal, badge-shatter sparks, and a fountain
 *      of 32 fluttering pink slips!
 *    - Beat 4 (Executive Dismissal): Knockdown toss + smug rimless-glasses adjustment.
 * 4. Honest High-Risk Whiff ("404: BADGE NOT FOUND" — 1.22s punish window):
 *    Chair over-skids spraying molten caster sparks, Jett slams the stamp onto empty marble with
 *    a hollow THUNK as a glitching "404: BADGE NOT FOUND" hologram fizzles and ONE lonely pink
 *    slip drifts slowly onto the floor — exposing his back for veteran punishes (Darius!).
 */

import {
  ATTACK_SLOTS,
  BOSS_ACTION_STATE,
  DAMAGE_TYPE,
  EMP_ACTION_STATE,
  HITBOX_SHAPE,
  TELEGRAPH_SHAPE,
  WORLD,
} from '../../contracts/constants.js';

// ============================================================================
// TUNABLE COMBAT CONSTANTS (Aligned to notes/soulslike-combat-spec.md Row 4)
// ============================================================================
export const PINK_SLIP_GRAB_CONFIG = Object.freeze({
  id: 'p1_pink_slip_grab',
  name: 'Pink-Slip Grab',
  shortName: 'Pink-Slip Grab',
  subtitle: 'Take This Offline',

  // Frame Data (seconds @ 60Hz) — Archetype 4: Command Grab envelope
  windupSec: 0.62,              // spec: 0.58 - 0.72s
  holdDelayMinSec: 0.0,
  holdDelayMaxSec: 0.35,        // spec: 0.00 - 0.35s manual hold-delay roll-catcher
  lockBeforeActiveSec: 0.16,    // fair heading lock before lunge
  releaseFlashLeadSec: 0.10,    // final 0.10s sharp release glint cue
  activeSec: 0.30,              // spec: 0.28 - 0.32s lingering lunge grab
  whiffRecoverySec: 1.22,       // spec: 1.15 - 1.35s harsh honest whiff opening
  cooldownSec: 5.2,

  // Multi-beat "Executive Exit Interview" grab timeline
  grabTotalSec: 1.48,
  grabExpressFinisherSec: 0.84, // brisk dramatic slam if initial grab was already lethal
  grabSnatchEndSec: 0.22,
  grabSpinEndSec: 0.74,
  grabSlamEndSec: 1.12,
  grabSpinTotalRad: Math.PI * 3.0, // 540° centrifugal spin
  grabSteerMaxRad: 1.15,           // player aim steering during spin

  // Damage & Resources (300 base Employee HP -> 132 base; up to 154 w/ wall/zone smash)
  baseDamage: 132,              // spec: 120 - 145
  holdBonusDamageMult: 1.12,
  rollCatchBonusMult: 1.25,     // spec: 1.25x roll-catch
  healInterceptBonus: 18,       // anti-heal Espresso Flask shatter bonus
  envCollisionBonus: 22,        // wall / furniture SEVERANCE COLLISION bonus
  poiseDamage: 85,
  staminaDamage: 100,           // shatters shields
  heatCost: 18,                 // spec: +18 heat
  overclockGainConnect: 18,
  hitstopConnectSec: 0.115,     // spec: 0.115s grab hitstop
  hitstopSlamSec: 0.135,

  // Spatial / Physics (meters, m/s) — calibrated to Boss P1MaxY=1.71m, BackrestMaxY=1.20m
  minRange: 0.0,
  maxRange: 7.4,
  lungeSpeedInitial: 25.0,
  lungeSpeedTail: 10.5,
  whiffSkidSpeed: 8.2,
  grabBoxWidth: 2.05,
  grabBoxLength: 2.55,
  grabBoxHeight: 2.25,
  grabBoxOffsetFwd: 1.55,
  slamOffsetFwd: 2.35,
  slamShockwaveRadius: 4.8,
  envWallCheckRadius: WORLD.ARENA_RADIUS - 2.65,
  envZoneProximity: 5.3,
  dismissalTossSpeed: 11.5,

  // Visual Palette (Art Direction Bible — Dark Luxury Silicon Gothic)
  colorCrimson: '#FF2A4B',
  colorGold: '#E6B84C',
  colorEmerald: '#4CFF1A',
  colorPaperPink: '#FFD4DF',
});

// Synced directly to src/audio/voice-boss-manifest.js (@90)!
const VOICE_LINES = Object.freeze({
  windup: {
    key: 'boss_p1_06_grab',
    text: 'Let us take this offline—actually no, I do not do one-on-ones!',
  },
  connect: {
    key: 'boss_p1_06_grab_hit',
    text: 'Sign the severance. See? It just works.',
  },
  whiff: {
    key: 'boss_p1_06_grab',
    text: 'Sync later.',
  },
});

// Personalized Exit Interview profiles (recognizes all 13 roster employees!)
const EMPLOYEE_EXIT_PROFILES = Object.freeze({
  devon: {
    callout: 'INTERNSHIP CONCLUDED EARLY',
    chatLine: "Devon's return offer status updated to: N/A.",
    extraTossSpeed: 2.4,
  },
  chloe: {
    callout: 'UX FLOW: OFFBOARDED',
    chatLine: 'Design critique moved offline. Badge deactivated.',
    extraTossSpeed: 0.5,
  },
  marcus: {
    callout: 'GROWTH METRIC: -1 HEADCOUNT',
    chatLine: 'Conversion funnel updated: Penthouse -> Curb.',
    extraTossSpeed: 0.6,
  },
  priya: {
    callout: 'ON-CALL PAGER DECOMMISSIONED',
    chatLine: 'Incident resolved: Espresso flask confiscated.',
    extraTossSpeed: 0.0,
  },
  toby: {
    callout: 'ROADMAP DEPRECATED — SHIELD SHATTERED',
    chatLine: 'Q4 Roadmap archived. Greatshield not covered by severance.',
    extraTossSpeed: -1.0,
  },
  elena: {
    callout: 'SHADER PIPELINE FLUSHED',
    chatLine: 'Graphics performance review concluded in front of the call.',
    extraTossSpeed: 0.0,
  },
  darius: {
    callout: 'ZERO-TRUST CREDENTIALS REVOKED',
    chatLine: 'Security badge suspended mid-parry.',
    extraTossSpeed: 0.0,
  },
  sora: {
    callout: 'MODEL WEIGHTS FROZEN',
    chatLine: 'Inference interrupted by executive override.',
    extraTossSpeed: 0.0,
  },
  gideon: {
    callout: 'ARCHITECTURAL DEPRECATION',
    chatLine: 'Distinguished legacy tenure transitioned.',
    extraTossSpeed: -0.5,
  },
  maren: {
    callout: 'CO-FOUNDER VESTING CLIFF',
    chatLine: 'Badge #001 temporarily suspended pending board review.',
    extraTossSpeed: -0.8,
  },
  auditor: {
    callout: 'HR AUDIT OVERRULED',
    chatLine: 'Red-tape tether filed directly into the obsidian marble.',
    extraTossSpeed: 0.0,
    breaksTether: true,
  },
  hank: {
    callout: 'FACILITIES WORK ORDER CLOSED',
    chatLine: 'Terrazzo warranty voided by executive slam.',
    extraTossSpeed: -1.2,
  },
  kyle: {
    callout: 'TICKET #0001: CLOSED WONTFIX',
    chatLine: 'QA repro confirmed: 1) Get grabbed. 2) Get stamped.',
    extraTossSpeed: 0.8,
  },
});

function resolveEmployeeExitProfile(target) {
  const raw = String(target?.id || target?.name || '').toLowerCase();
  if (!raw) return null;
  for (const key of Object.keys(EMPLOYEE_EXIT_PROFILES)) {
    if (raw.includes(key)) return EMPLOYEE_EXIT_PROFILES[key];
  }
  return null;
}

// ============================================================================
// PURE-SIM HELPERS (Zero DOM / Zero Three.js / Deterministic)
// ============================================================================

// The hold in fractions of its length: collar, dangling, and down. He hits the floor when the damage is dealt.
const GRAB_BEATS = Object.freeze({ snatchEnd: 0.14, fallStart: 0.86, fallEnd: 0.985 });
const LIVE_GRAB = { serial: -1, u: 0, fromX: 0, fromZ: 0 };
const HAND_ZONE = Object.freeze({ width: 1.4, length: 1.3, offsetForward: 1.05 }); // what his outstretched arms can reach while he lunges
function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function wrapAngle(a) {
  let r = a;
  r = Number.isFinite(r) ? r - Math.PI * 2 * Math.round(r / (Math.PI * 2)) : 0;
  return r;
}

function easeOutCubic(t) {
  const u = 1 - clamp(t, 0, 1);
  return 1 - u * u * u;
}

function easeInOutQuad(t) {
  const c = clamp(t, 0, 1);
  return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
}

function forwardFromYaw(yaw) {
  return { x: Math.sin(yaw), z: Math.cos(yaw) };
}

function clampToArena(x, z, margin = 0.65) {
  const maxR = Math.max(1.0, WORLD.ARENA_RADIUS - margin);
  const rSq = x * x + z * z;
  if (rSq <= maxR * maxR) return { x, z, hitWall: false };
  const r = Math.sqrt(rSq);
  return { x: (x / r) * maxR, z: (z / r) * maxR, hitWall: true };
}

function getBossYaw(boss) {
  if (!boss) return 0;
  return Number(boss.yaw ?? boss.facingYaw ?? 0);
}

function getBossPos(boss) {
  if (!boss) return { x: 0, y: 0, z: 0 };
  if (boss.pos && typeof boss.pos.x === 'number') {
    return { x: boss.pos.x, y: boss.pos.y || 0, z: boss.pos.z };
  }
  return { x: boss.x || 0, y: boss.y || 0, z: boss.z || 0 };
}

function setBossYaw(boss, yaw) {
  if (!boss) return;
  if ('yaw' in boss) boss.yaw = yaw;
  if ('facingYaw' in boss) boss.facingYaw = yaw;
}

function getTargetPos(target) {
  if (!target) return { x: 0, y: 0, z: 0 };
  if (target.pos && typeof target.pos.x === 'number') {
    return { x: target.pos.x, y: target.pos.y || 0, z: target.pos.z };
  }
  return { x: target.x || 0, y: target.y || 0, z: target.z || 0 };
}

function setTargetPos(target, x, y, z) {
  if (!target) return;
  target.x = x;
  target.y = y;
  target.z = z;
  if (target.pos) {
    target.pos.x = x;
    target.pos.y = y;
    target.pos.z = z;
  }
}

/**
 * Checks whether the slam point collides with the Penthouse perimeter wall
 * or one of the major destructible zones (Exec Desk, Kitchen Oven, Elevator, Boardroom).
 */
function checkSeveranceEnvironment(x, z) {
  if (Math.hypot(x, z) >= PINK_SLIP_GRAB_CONFIG.envWallCheckRadius) {
    return {
      hit: true,
      kind: 'wall',
      zoneId: 'perimeter_wall',
      label: 'WALL SEVERANCE',
      chatNote: 'Glass curtain wall repair deducted from final paycheck.',
    };
  }
  const zones = WORLD.ZONES;
  const checks = [
    ['zone_01_exec_desk', zones.EXEC_DESK, 'DESK SEVERANCE', 'Executive monitor breakage logged by IT.'],
    ['zone_02_kitchen_oven', zones.KITCHEN_OVEN, 'OVEN SEVERANCE', 'Keynote GPU Oven triggered at point-blank range!'],
    ['zone_03_elevator_atrium', zones.ELEVATOR, 'ELEVATOR SEVERANCE', 'Lobby elevator doors: out of service.'],
    ['zone_04_boardroom_stage', zones.BOARDROOM, 'BOARDROOM SEVERANCE', 'Conference table rescheduled indefinitely.'],
  ];
  for (let i = 0; i < checks.length; i++) {
    const [zoneId, anchor, label, chatNote] = checks[i];
    if (!anchor) continue;
    if (Math.hypot(x - anchor.x, z - anchor.z) <= PINK_SLIP_GRAB_CONFIG.envZoneProximity) {
      return { hit: true, kind: 'zone', zoneId, label, chatNote };
    }
  }
  return { hit: false, kind: null, zoneId: null, label: null, chatNote: null };
}

function getScratch(ctx) {
  const bag =
    (ctx && ctx.scratch && typeof ctx.scratch === 'object' && ctx.scratch) ||
    (ctx && ctx.custom && typeof ctx.custom === 'object' && ctx.custom) ||
    (ctx && (ctx.scratch = {})) ||
    {};

  if (!bag._p1GrabInit) {
    const bp = getBossPos(ctx?.boss);
    const by = getBossYaw(ctx?.boss);
    bag._p1GrabInit = true;
    bag.phase = 'WINDUP'; // 'WINDUP' | 'ACTIVE' | 'GRAB_LOCK' | 'WHIFF' | 'DONE'
    bag.startYaw = by;
    bag.lockedYaw = by;
    bag.yawLocked = false;
    bag.releaseFlashFired = false;
    bag.lungeStarted = false;
    bag.holdRatio = 0;
    bag.telegraphId = null;

    // Grab-lock state
    bag.grabbed = false;
    bag.grabElapsed = 0;
    bag.grabDuration = PINK_SLIP_GRAB_CONFIG.grabTotalSec;
    bag.grabBaseYaw = by;
    bag.grabSteerOffset = 0;
    bag.grabSlamFired = false;
    bag.grabReleased = false;
    bag.initialDamageApplied = 0;
    bag.wasHealingIntercept = false;
    bag.wasShieldPierce = false;
    bag.wasRollCatch = false;
    bag.exitProfile = null;
    bag.envBonusResult = null;
    bag.slamX = bp.x;
    bag.slamZ = bp.z;
    bag.slamYaw = by;

    // Whiff state
    bag.whiffStarted = false;
    bag.whiffElapsed = 0;
    bag.whiffThunkFired = false;

    // Visual telemetry snapshot (consumed by createVisuals/updateVisuals)
    bag.visual = {
      stage: 'WINDUP',
      stageProgress: 0,
      windupProgress: 0,
      holdRatio: 0,
      releaseFlash: 0,
      lungeIntensity: 0,
      spinAngle: 0,
      stampDropProgress: 0,
      stampSlamAge: -1,
      whiffAge: -1,
      slamX: bp.x,
      slamZ: bp.z,
      slamYaw: by,
      bossX: bp.x,
      bossY: bp.y,
      bossZ: bp.z,
      bossYaw: by,
      targetX: bp.x,
      targetY: 0,
      targetZ: bp.z,
      badgeRevoked: false,
      envBonus: false,
    };

    // Procedural animation & camera hints (@23 boss-anim.js & @14 camera.js)
    bag.bossPose = {
      animId: 'p1_pink_slip',
      chairTiltX: 0,
      chairTiltZ: 0,
      rightArmReach: 0,
      rightArmLift: 0,
      leftArmFlare: 0,
      glassesAdjust: 0,
      casterSparks: 0,
    };
    bag.cameraCue = { fovOffset: 0, zoomBias: 0, dutchAngle: 0 };
  }
  return bag;
}

/**
 * Guarantees a grabbed employee is ALWAYS cleanly restored to ground & non-grabbed state.
 */
function safeReleaseTarget(target, tossDirX, tossDirZ, tossSpeed) {
  if (!target) return;
  target.grabbed = false;
  const tp = getTargetPos(target);
  const clamped = clampToArena(tp.x, tp.z, 0.55);
  setTargetPos(target, clamped.x, 0, clamped.z);

  if (target.actionState === EMP_ACTION_STATE.GRABBED || target.state === 'grabbed') {
    const alive = (target.hp ?? 1) > 0;
    target.actionState = alive ? EMP_ACTION_STATE.HITSTUN : EMP_ACTION_STATE.DEAD;
    if ('state' in target) target.state = alive ? 'staggered' : 'dead';
    target.stateTimer = alive ? 0.36 : 0;
  }
  if (Number.isFinite(tossDirX) && Number.isFinite(tossDirZ) && Number.isFinite(tossSpeed)) {
    target.vx = tossDirX * tossSpeed;
    target.vz = tossDirZ * tossSpeed;
    if (target.vel) {
      target.vel.x = target.vx;
      target.vel.z = target.vz;
    }
  }
}

function safeEmitVfx(ctx, kind, payload) {
  if (ctx && typeof ctx.emitVfx === 'function') ctx.emitVfx(kind, payload);
}

function safeEmitSfx(ctx, id, opts) {
  if (ctx && typeof ctx.emitSfx === 'function') ctx.emitSfx(id, opts);
}

function safeEmitEvent(ctx, type, payload) {
  if (ctx && typeof ctx.emitEvent === 'function') ctx.emitEvent(type, payload);
}

function safeCameraTrauma(ctx, amount, fovKick = 0) {
  if (ctx && typeof ctx.addCameraTrauma === 'function') {
    ctx.addCameraTrauma(amount, fovKick);
  } else if (ctx && typeof ctx.emitCamera === 'function') {
    ctx.emitCamera({ shake: amount, fovPunch: fovKick });
  }
}

function safeApplyBossImpulse(ctx, vx, vz, spin = 0) {
  if (ctx && typeof ctx.applyBossImpulse === 'function') {
    ctx.applyBossImpulse(vx, vz, spin);
  } else if (ctx && ctx.boss) {
    ctx.boss.vx = vx;
    ctx.boss.vz = vz;
    if (ctx.boss.vel) {
      ctx.boss.vel.x = vx;
      ctx.boss.vel.z = vz;
    }
    ctx.boss.angularVel = spin;
  }
}

function safeWreckProps(ctx, x, z, radius, force = 16) {
  if (ctx && typeof ctx.wreckPropsInRadius === 'function') {
    ctx.wreckPropsInRadius(x, z, radius, force);
  } else if (ctx && typeof ctx.applyRoomDestruction === 'function') {
    ctx.applyRoomDestruction(x, z, radius, force, 'p1_pink_slip_grab');
  }
}

function syncVisualTransform(s, boss, target) {
  if (boss) {
    const bp = getBossPos(boss);
    s.visual.bossX = bp.x;
    s.visual.bossY = bp.y;
    s.visual.bossZ = bp.z;
    s.visual.bossYaw = getBossYaw(boss);
  }
  if (target) {
    const tp = getTargetPos(target);
    s.visual.targetX = tp.x;
    s.visual.targetY = tp.y;
    s.visual.targetZ = tp.z;
  }
}

// ============================================================================
// CORE ATTACK DEFINITION (Dual-Compatible with @11 attack.js, @19 & @25!)
// ============================================================================

export const attack = {
  // Identity & Routing
  id: PINK_SLIP_GRAB_CONFIG.id,
  name: PINK_SLIP_GRAB_CONFIG.name,
  shortName: PINK_SLIP_GRAB_CONFIG.shortName,
  subtitle: PINK_SLIP_GRAB_CONFIG.subtitle,
  phase: 1,
  slot: ATTACK_SLOTS.GRAB, // canonical 'EXEC_TAP' (F/Shift or B Tap)
  altSlots: ['grab'],
  archetype: 'grab',
  family: 'command_grab',
  category: 'grab',
  shortDesc: 'Unblockable delayed chair-lunge grab — shatters shields & stamps target TERMINATED.',
  tacticalRole: 'Unblockable command grab lunge -> TERMINATED slam (shatters shields & punishes heals)',

  // Canonical Frame Data & Resources (notes/soulslike-combat-spec.md Row 4)
  windupSec: PINK_SLIP_GRAB_CONFIG.windupSec,
  holdMaxSec: PINK_SLIP_GRAB_CONFIG.holdDelayMaxSec,
  activeSec: PINK_SLIP_GRAB_CONFIG.activeSec,
  recoverySec: PINK_SLIP_GRAB_CONFIG.whiffRecoverySec,
  grabDuration: PINK_SLIP_GRAB_CONFIG.grabTotalSec,
  cooldownSec: PINK_SLIP_GRAB_CONFIG.cooldownSec,
  heatCost: PINK_SLIP_GRAB_CONFIG.heatCost,
  overclockGain: PINK_SLIP_GRAB_CONFIG.overclockGainConnect,
  overclockCost: 0,

  // Back-compat / BossController (@19) & Balance Sim (@96) mirrors
  windup: PINK_SLIP_GRAB_CONFIG.windupSec,
  active: PINK_SLIP_GRAB_CONFIG.activeSec,
  recovery: PINK_SLIP_GRAB_CONFIG.whiffRecoverySec,
  cooldown: PINK_SLIP_GRAB_CONFIG.cooldownSec,
  damage: PINK_SLIP_GRAB_CONFIG.baseDamage,
  poiseDamage: PINK_SLIP_GRAB_CONFIG.poiseDamage,
  staminaDamage: PINK_SLIP_GRAB_CONFIG.staminaDamage,
  hitstop: PINK_SLIP_GRAB_CONFIG.hitstopConnectSec,
  hitstopSec: PINK_SLIP_GRAB_CONFIG.hitstopConnectSec,
  hitstopTier: 'grab',
  range: PINK_SLIP_GRAB_CONFIG.maxRange,
  radius: PINK_SLIP_GRAB_CONFIG.grabBoxWidth,
  arcRad: 1.25,
  lungeSpeed: 20.0,
  shattersFlask: true,
  roomDestruction: 0.65,

  // Hold-to-Delay ("Margit Timing") — outplays panic-rollers & WorkLink learning!
  holdWindow: {
    minSec: PINK_SLIP_GRAB_CONFIG.holdDelayMinSec,
    maxSec: PINK_SLIP_GRAB_CONFIG.holdDelayMaxSec,
    trackRateRad: 1.55,
    bonusDamageMult: PINK_SLIP_GRAB_CONFIG.holdBonusDamageMult,
  },

  // Range, Tracking & Soulslike Flags
  minRange: PINK_SLIP_GRAB_CONFIG.minRange,
  maxRange: PINK_SLIP_GRAB_CONFIG.maxRange,
  trackingSpeedMult: 0.45,
  hyperArmorMult: 0.2,
  hyperArmor: 0.8,
  hasHyperArmor: true,
  canFeint: true,
  isDelayedRollCatch: true,
  isAntiHeal: true,
  isGrab: true,
  isUnblockable: true,
  unblockable: true,
  unparryable: true,
  guardBreak: true,
  maxComboSteps: 1,

  // Tags for WorkLink Learning, Compliance Auditor (Run 3+ Secret A), & Achievements
  tags: [
    'grab',
    'command_grab',
    'unblockable',
    'unparryable',
    'anti_guard',
    'anti_heal',
    'delayed',
    'roll_catch',
    'auditor_trigger',
  ],
  learningTags: {
    family: 'grab',
    isGrab: true,
    isDelayed: true,
    isUnblockable: true,
    achievementKillId: 'take_this_offline',
    secretTriggerCategory: 'grab',
    counterTip: 'Do NOT block — wait for the crimson glint and roll sideways!',
  },

  // Audio & Animation Bindings (aligned with @23 boss-anim.js & @88/@90 manifests!)
  animId: 'p1_pink_slip',
  anim: 'p1_pink_slip',
  animPose: 'p1_pink_slip',
  voiceKey: VOICE_LINES.windup.key,
  voiceHitKey: VOICE_LINES.connect.key,
  voiceLines: VOICE_LINES,
  sfxWindup: 'boss_telegraph_grab',
  sfxActive: 'p1_06_grab_lunge',
  sfxSecondary: 'p1_06_grab_slam',
  sfxSlam: 'p1_06_grab_slam',
  sfxWhiff: 'boss_chair_brake',
  sfx: {
    telegraph: 'boss_telegraph_grab',
    active: 'p1_06_grab_lunge',
    secondary: 'p1_06_grab_slam',
    bark: 'boss_p1_06_grab',
  },

  // Diegetic Crimson Unblockable Floor Corridor Telegraph
  telegraph: {
    shape: TELEGRAPH_SHAPE.LINE,
    length: 7.6,
    width: PINK_SLIP_GRAB_CONFIG.grabBoxWidth,
    offsetForward: 3.9,
    followBoss: true,
    lockBeforeActiveSec: PINK_SLIP_GRAB_CONFIG.lockBeforeActiveSec,
    color: PINK_SLIP_GRAB_CONFIG.colorCrimson,
    style: 'grab',
  },

  // Declarative Primary Grab Hitbox (accurate threat value for simple sims & AI;
  // onHit tracks applied damage so multi-beat slam NEVER double-deals base damage!)
  hitboxes: [
    {
      shape: HITBOX_SHAPE.BOX,
      width: PINK_SLIP_GRAB_CONFIG.grabBoxWidth,
      length: PINK_SLIP_GRAB_CONFIG.grabBoxLength,
      height: PINK_SLIP_GRAB_CONFIG.grabBoxHeight,
      offsetForward: PINK_SLIP_GRAB_CONFIG.grabBoxOffsetFwd,
      offsetRight: 0,
      damage: PINK_SLIP_GRAB_CONFIG.baseDamage,
      staminaDamage: PINK_SLIP_GRAB_CONFIG.staminaDamage,
      poiseDamage: PINK_SLIP_GRAB_CONFIG.poiseDamage,
      knockback: 0,
      damageType: DAMAGE_TYPE.GRAB,
      unblockable: true,
      unparryable: true,
      isGrab: true,
      destroysProps: true,
      hitDelaySec: 0,
      durationSec: PINK_SLIP_GRAB_CONFIG.activeSec,
    },
  ],

  // --------------------------------------------------------------------------
  // PURE 60Hz SIMULATION HOOKS (Zero Three.js / Zero DOM)
  // --------------------------------------------------------------------------

  onWindup(ctx) {
    const s = getScratch(ctx);
    const boss = ctx?.boss;
    const bp = getBossPos(boss);
    const by = getBossYaw(boss);

    s.phase = 'WINDUP';
    s.startYaw = by;
    s.lockedYaw = by;
    s.yawLocked = false;
    s.releaseFlashFired = false;
    s.lungeStarted = false;
    s.visual.holdRatio = 0;

    // Heel-brake rock-back chair recoil
    if (boss) {
      const fwd = forwardFromYaw(by);
      safeApplyBossImpulse(ctx, -fwd.x * 1.9, -fwd.z * 1.9, 0);
      boss.tiltX = -0.22;
      boss.tiltZ = 0;
    }

    s.bossPose.chairTiltX = -0.22;
    s.bossPose.rightArmReach = 0.25;
    s.bossPose.rightArmLift = 0.72;
    s.bossPose.leftArmFlare = 0.35;
    s.bossPose.casterSparks = 0.3;

    if (typeof ctx?.spawnTelegraph === 'function' && boss) {
      s.telegraphId = ctx.spawnTelegraph({
        shape: TELEGRAPH_SHAPE.LINE,
        length: 7.6,
        width: PINK_SLIP_GRAB_CONFIG.grabBoxWidth,
        offsetForward: 3.9,
        x: bp.x,
        z: bp.z,
        yaw: by,
        duration: PINK_SLIP_GRAB_CONFIG.windupSec + PINK_SLIP_GRAB_CONFIG.holdDelayMaxSec,
        followBoss: true,
        lockBeforeActiveSec: PINK_SLIP_GRAB_CONFIG.lockBeforeActiveSec,
        color: PINK_SLIP_GRAB_CONFIG.colorCrimson,
        style: 'grab',
      });
    }

    safeEmitSfx(ctx, 'boss_telegraph_grab', { pos: { x: bp.x, y: 1.4, z: bp.z }, volume: 0.95 });
    safeEmitVfx(ctx, 'pink_slip_windup', {
      pos: { x: bp.x, y: 1.45, z: bp.z },
      yaw: by,
      color: PINK_SLIP_GRAB_CONFIG.colorCrimson,
    });
    syncVisualTransform(s, boss, ctx?.target);
  },

  onActive(ctx) {
    const s = getScratch(ctx);
    const boss = ctx?.boss;
    const bp = getBossPos(boss);
    const by = boss ? getBossYaw(boss) : s.lockedYaw;

    // Called twice in one step: by the boss (lunge, sound, sparks), then by the engine, whose hitbox really grabs.
    if (typeof ctx?.wasEmitted === 'function') {
      s.grabBox = ctx.spawnHitbox({ ...this.hitboxes[0], ...HAND_ZONE, yaw: s.lockedYaw });
      return;
    }

    s.phase = 'ACTIVE';
    s.lungeStarted = true;
    s.yawLocked = true;
    s.lockedYaw = by;
    s.holdRatio = clamp(
      (ctx?.delayHeldSec || 0) / Math.max(0.01, PINK_SLIP_GRAB_CONFIG.holdDelayMaxSec),
      0,
      1
    );
    s.visual.holdRatio = s.holdRatio;

    if (boss) {
      const fwd = forwardFromYaw(s.lockedYaw);
      safeApplyBossImpulse(
        ctx,
        fwd.x * PINK_SLIP_GRAB_CONFIG.lungeSpeedInitial,
        fwd.z * PINK_SLIP_GRAB_CONFIG.lungeSpeedInitial,
        0
      );
      boss.tiltX = 0.28;
    }

    // Bridge for BossController / registry grab resolution when available
    if (typeof ctx?.tryGrabTarget === 'function' && !s.grabbed) {
      ctx.tryGrabTarget({
        range: PINK_SLIP_GRAB_CONFIG.maxRange,
        angle: 1.15,
        holdSec: PINK_SLIP_GRAB_CONFIG.grabTotalSec,
        slamDamage: PINK_SLIP_GRAB_CONFIG.baseDamage,
      });
    }

    s.bossPose.chairTiltX = 0.28;
    s.bossPose.rightArmReach = 1.0;
    s.bossPose.rightArmLift = 0.45;
    s.bossPose.casterSparks = 1.0;
    s.cameraCue.fovOffset = 4.5;

    safeEmitSfx(ctx, 'p1_06_grab_lunge', {
      pos: { x: bp.x, y: 0.3, z: bp.z },
      volume: 1.0,
      pitch: 1.0 + s.holdRatio * 0.08,
    });
    safeEmitVfx(ctx, 'pink_slip_lunge', {
      pos: { x: bp.x, y: 0.25, z: bp.z },
      yaw: s.lockedYaw,
      holdRatio: s.holdRatio,
      color: PINK_SLIP_GRAB_CONFIG.colorCrimson,
    });
    safeCameraTrauma(ctx, 0.24, 3.0);
    syncVisualTransform(s, boss, ctx?.target);
  },

  onHit(ctx, hitResult) {
    const s = getScratch(ctx);
    if (s.grabbed) return;

    const boss = ctx?.boss;
    const target = ctx?.target || hitResult?.target || null;
    const bp = getBossPos(boss);
    const by = boss ? getBossYaw(boss) : s.lockedYaw;

    s.grabbed = true;
    s.phase = 'GRAB_LOCK';
    s.grabElapsed = 0;
    s.grabSlamFired = false;
    s.grabReleased = false;
    s.grabBaseYaw = by;
    s.grabSteerOffset = 0;
    s.exitProfile = resolveEmployeeExitProfile(target);

    // Detect tactical bonus contexts (anti-heal, shield-pierce, roll-catch)
    s.wasHealingIntercept = Boolean(
      target && (target.isHealing || target.actionState === EMP_ACTION_STATE.HEALING)
    );
    s.wasShieldPierce = Boolean(
      target &&
        (target.isBlocking ||
          target.isParrying ||
          target.actionState === EMP_ACTION_STATE.BLOCKING ||
          target.actionState === EMP_ACTION_STATE.PARRY_WINDOW)
    );
    s.wasRollCatch = Boolean(hitResult?.isRollCatch || hitResult?.reason === 'ROLL_CATCH');

    // Track already-applied declarative hitbox damage so multi-beat slam NEVER double-deals!
    s.initialDamageApplied = Number(
      hitResult?.damageApplied ?? (hitResult?.deferredSlam ? 0 : hitResult?.damage ?? 0)
    );

    const targetAlreadyDead = Boolean(target && target.hp <= 0);
    s.grabDuration = targetAlreadyDead
      ? PINK_SLIP_GRAB_CONFIG.grabExpressFinisherSec
      : PINK_SLIP_GRAB_CONFIG.grabTotalSec;

    if (boss && boss.activeAttack) {
      boss.activeAttack.hitConnected = true;
      boss.activeAttack.recoverySec = Math.max(
        boss.activeAttack.recoverySec || 0,
        s.grabDuration + 0.08
      );
    }

    if (boss) {
      boss.actionState = BOSS_ACTION_STATE.GRAB_HOLD;
      boss.vx = (boss.vx || 0) * 0.15;
      boss.vz = (boss.vz || 0) * 0.15;
      boss.angularVel = 0;
      boss.tiltX = -0.10;
    }

    if (target) {
      target.grabbed = true;
      target.actionState = EMP_ACTION_STATE.GRABBED;
      if ('state' in target) target.state = 'grabbed';
      target.isBlocking = false;
      target.isParrying = false;
      target.isHealing = false;
      target.isInvulnerable = false;
      target.vx = 0;
      target.vz = 0;
      target.stateTimer = s.grabDuration;
      if (s.wasShieldPierce) {
        target.stamina = 0;
        target.isExhausted = true;
      }
      const fwd = forwardFromYaw(s.grabBaseYaw);
      const liftPos = clampToArena(bp.x + fwd.x * 1.25, bp.z + fwd.z * 1.25, 0.7);
      setTargetPos(target, liftPos.x, 1.45, liftPos.z);
      target.yaw = wrapAngle(s.grabBaseYaw + Math.PI);
    }

    // Special counter-interaction: snapping Compliance Auditor's Red-Tape Tether!
    if (s.exitProfile?.breaksTether) {
      safeEmitEvent(ctx, 'emp:tether_break', { source: PINK_SLIP_GRAB_CONFIG.id, targetId: target?.id });
    }

    s.visual.stage = 'GRAB_SNATCH';
    s.visual.badgeRevoked = true;
    s.bossPose.rightArmReach = 0.85;
    s.bossPose.rightArmLift = 0.95;
    s.cameraCue.fovOffset = -4.0;
    s.cameraCue.zoomBias = 0.25;

    safeEmitEvent(ctx, 'boss:grab:connect', {
      attackId: PINK_SLIP_GRAB_CONFIG.id,
      boss,
      employee: target,
      callout: s.exitProfile?.callout || 'TERMINATED — GRABBED!',
    });
    if (s.wasHealingIntercept) {
      safeEmitEvent(ctx, 'emp:heal:interrupted', { employeeId: target?.id, source: PINK_SLIP_GRAB_CONFIG.id });
    }
    safeEmitSfx(ctx, s.wasShieldPierce ? 'boss_guard_break' : 'boss_hitstop_crunch', {
      pos: { x: bp.x, y: 1.5, z: bp.z },
      volume: 1.0,
    });
    safeEmitVfx(ctx, 'pink_slip_grab_snatch', {
      pos: target ? getTargetPos(target) : { x: bp.x, y: 1.5, z: bp.z },
      wasShieldPierce: s.wasShieldPierce,
      wasHealingIntercept: s.wasHealingIntercept,
      wasRollCatch: s.wasRollCatch,
      badgeText: 'REVOKED',
      callout: s.exitProfile?.callout || 'TAKE THIS OFFLINE',
    });
    safeCameraTrauma(ctx, 0.45, -3.5);
    syncVisualTransform(s, boss, target);
  },

  onRecovery(ctx) {
    const s = getScratch(ctx);
    const boss = ctx?.boss;
    const bp = getBossPos(boss);

    // A grab that connected has just been stamped TERMINATED: no "404: badge not found", no skid.
    if (s.grabbed || boss?.attackHasHit) {
      s.grabbed = true;
      s.phase = 'DONE';
      s.visual.stage = 'IDLE';
      return;
    }

    // WHIFF: Honest 1.22s "404: BADGE NOT FOUND" over-skid punish window!
    s.phase = 'WHIFF';
    s.whiffStarted = true;
    s.whiffElapsed = 0;
    s.whiffThunkFired = false;
    s.visual.stage = 'WHIFF';
    s.visual.whiffAge = 0;

    if (boss) {
      const fwd = forwardFromYaw(s.lockedYaw);
      safeApplyBossImpulse(
        ctx,
        fwd.x * PINK_SLIP_GRAB_CONFIG.whiffSkidSpeed,
        fwd.z * PINK_SLIP_GRAB_CONFIG.whiffSkidSpeed,
        2.6
      );
      boss.tiltX = 0.16;
      boss.tiltZ = 0.18;
    }

    s.bossPose.chairTiltX = 0.16;
    s.bossPose.chairTiltZ = 0.18;
    s.bossPose.rightArmReach = 0.6;
    s.bossPose.rightArmLift = -0.2;
    s.bossPose.casterSparks = 0.85;
    s.cameraCue.fovOffset = 0;

    safeEmitSfx(ctx, 'boss_chair_brake', { pos: { x: bp.x, y: 0.2, z: bp.z }, volume: 0.9 });
    safeEmitVfx(ctx, 'pink_slip_whiff_skid', {
      pos: { x: bp.x, y: 0.1, z: bp.z },
      yaw: s.lockedYaw,
    });
    syncVisualTransform(s, boss, ctx?.target);
  },

  onTick(ctx) {
    const s = getScratch(ctx);
    const boss = ctx?.boss;
    if (typeof ctx?.wasEmitted === 'function') {
      // Engine call: only bring the grab zone along to where his hand is now.
      if (s.grabBox) {
        const fwd = forwardFromYaw(s.lockedYaw);
        s.grabBox.x = boss.x + fwd.x * HAND_ZONE.offsetForward;
        s.grabBox.z = boss.z + fwd.z * HAND_ZONE.offsetForward;
      }
      return;
    }
    const target = ctx?.target;
    const dt = ctx?.dt || 1 / 60;
    const elapsed = ctx?.elapsed ?? 0;
    const delayHeld = ctx?.delayHeldSec || 0;
    const totalWindup = PINK_SLIP_GRAB_CONFIG.windupSec + delayHeld;
    const bp = getBossPos(boss);

    // ----------------------------------------------------------------------
    // 1. WINDUP STAGE (Chair recoil + fair heading lock + 0.10s Release Flash)
    // ----------------------------------------------------------------------
    if (s.phase === 'WINDUP') {
      const progress = clamp(elapsed / Math.max(0.05, totalWindup), 0, 1);
      const timeToActive = totalWindup - elapsed;
      const holdRatio = clamp(delayHeld / Math.max(0.01, PINK_SLIP_GRAB_CONFIG.holdDelayMaxSec), 0, 1);
      s.visual.stage = 'WINDUP';
      s.visual.windupProgress = progress;
      s.visual.stageProgress = progress;
      s.visual.holdRatio = holdRatio;

      if (!s.yawLocked) {
        if (timeToActive <= PINK_SLIP_GRAB_CONFIG.lockBeforeActiveSec) {
          s.yawLocked = true;
          s.lockedYaw = getBossYaw(boss);
        } else if (boss && target) {
          const tp = getTargetPos(target);
          const desiredYaw = Math.atan2(tp.x - bp.x, tp.z - bp.z);
          const curYaw = getBossYaw(boss);
          const diff = wrapAngle(desiredYaw - curYaw);
          const maxStep = (delayHeld > 0 ? 1.55 : 1.45) * dt;
          const nextYaw = wrapAngle(curYaw + clamp(diff, -maxStep, maxStep));
          setBossYaw(boss, nextYaw);
          s.lockedYaw = nextYaw;
        }
      }

      if (timeToActive <= PINK_SLIP_GRAB_CONFIG.releaseFlashLeadSec) {
        s.visual.releaseFlash = 1 - clamp(timeToActive / PINK_SLIP_GRAB_CONFIG.releaseFlashLeadSec, 0, 1);
        if (!s.releaseFlashFired) {
          s.releaseFlashFired = true;
          safeEmitVfx(ctx, 'pink_slip_release_flash', {
            pos: { x: bp.x, y: 1.5, z: bp.z },
            yaw: s.lockedYaw,
            color: PINK_SLIP_GRAB_CONFIG.colorCrimson,
          });
          safeEmitSfx(ctx, 'boss_telegraph_grab', {
            pos: { x: bp.x, y: 1.5, z: bp.z },
            volume: 0.7,
            pitch: 1.38,
          });
        }
      } else {
        s.visual.releaseFlash = 0;
      }

      if (boss) {
        boss.tiltX = -(0.20 + progress * 0.10 + holdRatio * 0.08);
        boss.vx = (boss.vx || 0) * Math.max(0, 1 - 6.0 * dt);
        boss.vz = (boss.vz || 0) * Math.max(0, 1 - 6.0 * dt);
      }

      s.bossPose.chairTiltX = boss ? boss.tiltX : -0.25;
      s.bossPose.rightArmReach = 0.25 + progress * 0.22;
      s.bossPose.rightArmLift = 0.72 + progress * 0.25;
      s.bossPose.casterSparks = 0.3 + holdRatio * 0.6;
      syncVisualTransform(s, boss, target);
      return;
    }

    // ----------------------------------------------------------------------
    // 2. ACTIVE LUNGE STAGE (Rocket-caster forward surge + prop plow)
    // ----------------------------------------------------------------------
    if (s.phase === 'ACTIVE') {
      const activeElapsed = Math.max(0, elapsed - totalWindup);
      const t = clamp(activeElapsed / PINK_SLIP_GRAB_CONFIG.activeSec, 0, 1);
      s.visual.stage = 'ACTIVE';
      s.visual.stageProgress = t;
      s.visual.lungeIntensity = 1 - t * 0.45;
      s.visual.releaseFlash = Math.max(0, 1 - t * 4.0);

      if (boss) {
        setBossYaw(boss, s.lockedYaw);
        const fwd = forwardFromYaw(s.lockedYaw);
        const speed =
          PINK_SLIP_GRAB_CONFIG.lungeSpeedInitial * (1 - t) +
          PINK_SLIP_GRAB_CONFIG.lungeSpeedTail * t;
        boss.vx = fwd.x * speed;
        boss.vz = fwd.z * speed;
        boss.chairWheelSpin = (boss.chairWheelSpin || 0) + speed * dt * 5.2;
        boss.tiltX = 0.28 * (1 - t * 0.35);

        safeWreckProps(ctx, bp.x + fwd.x * 1.4, bp.z + fwd.z * 1.4, 1.5, 11);
      }

      syncVisualTransform(s, boss, target);
      return;
    }

    // ----------------------------------------------------------------------
    // 3. GRAB_LOCK STAGE ("PERSONALIZED EXECUTIVE EXIT INTERVIEW" — 4 Beats!)
    // ----------------------------------------------------------------------
    if (s.phase === 'GRAB_LOCK') {
      s.grabElapsed += dt;
      const g = s.grabElapsed;
      const scale = s.grabDuration / PINK_SLIP_GRAB_CONFIG.grabTotalSec;
      const snatchEnd = PINK_SLIP_GRAB_CONFIG.grabSnatchEndSec * scale;
      const spinEnd = PINK_SLIP_GRAB_CONFIG.grabSpinEndSec * scale;
      const slamEnd = PINK_SLIP_GRAB_CONFIG.grabSlamEndSec * scale;

      if (boss) {
        boss.actionState = BOSS_ACTION_STATE.GRAB_HOLD;
        boss.vx = (boss.vx || 0) * Math.max(0, 1 - 10 * dt);
        boss.vz = (boss.vz || 0) * Math.max(0, 1 - 10 * dt);
      }

      if (g < snatchEnd) {
        // BEAT 3A-i: COLLAR SNATCH & BADGE "REVOKED" POP
        const u = clamp(g / Math.max(0.01, snatchEnd), 0, 1);
        s.visual.stage = 'GRAB_SNATCH';
        s.visual.stageProgress = u;
        if (boss && target) {
          const fwd = forwardFromYaw(s.grabBaseYaw);
          const pos = clampToArena(bp.x + fwd.x * 1.3, bp.z + fwd.z * 1.3, 0.7);
          setTargetPos(target, pos.x, 1.40 + easeOutCubic(u) * 0.35, pos.z);
          target.yaw = wrapAngle(s.grabBaseYaw + Math.PI);
          boss.tiltX = -0.14 * u;
        }
        s.bossPose.rightArmLift = 0.95;
        s.bossPose.casterSparks = 0.25;
      } else if (g < spinEnd) {
        // BEAT 3A-ii: 540° CENTRIFUGAL PERFORMANCE REVIEW SPIN (Steerable Slam!)
        const u = clamp((g - snatchEnd) / Math.max(0.01, spinEnd - snatchEnd), 0, 1);
        const spinEase = easeInOutQuad(u);
        s.visual.stage = 'GRAB_SPIN';
        s.visual.stageProgress = u;

        const steerInput = clamp(ctx?.input?.steerX ?? ctx?.input?.moveX ?? ctx?.moveX ?? 0, -1, 1);
        s.grabSteerOffset = clamp(
          s.grabSteerOffset - steerInput * 2.4 * dt,
          -PINK_SLIP_GRAB_CONFIG.grabSteerMaxRad,
          PINK_SLIP_GRAB_CONFIG.grabSteerMaxRad
        );

        const spinAngle = spinEase * PINK_SLIP_GRAB_CONFIG.grabSpinTotalRad + s.grabSteerOffset;
        s.visual.spinAngle = spinAngle;
        s.visual.stampDropProgress = u * 0.25;

        const currentYaw = wrapAngle(s.grabBaseYaw + spinAngle);
        if (boss) {
          setBossYaw(boss, currentYaw);
          boss.chairWheelSpin = (boss.chairWheelSpin || 0) + 28 * dt;
          boss.tiltX = -0.06;
          boss.tiltZ = Math.sin(u * Math.PI) * 0.26;
        }
        if (boss && target) {
          const orbitRadius = 1.35 + u * 0.65;
          const fwd = forwardFromYaw(currentYaw);
          const pos = clampToArena(bp.x + fwd.x * orbitRadius, bp.z + fwd.z * orbitRadius, 0.7);
          setTargetPos(target, pos.x, 1.75 + Math.sin(u * Math.PI) * 0.72, pos.z);
          target.yaw = wrapAngle(currentYaw + Math.PI * 0.5);
        }

        if (boss) {
          const finalYaw = wrapAngle(
            s.grabBaseYaw + PINK_SLIP_GRAB_CONFIG.grabSpinTotalRad + s.grabSteerOffset
          );
          const fwdFinal = forwardFromYaw(finalYaw);
          const pSlam = clampToArena(
            bp.x + fwdFinal.x * PINK_SLIP_GRAB_CONFIG.slamOffsetFwd,
            bp.z + fwdFinal.z * PINK_SLIP_GRAB_CONFIG.slamOffsetFwd,
            0.8
          );
          s.slamX = pSlam.x;
          s.slamZ = pSlam.z;
          s.slamYaw = finalYaw;
          s.visual.slamX = s.slamX;
          s.visual.slamZ = s.slamZ;
          s.visual.slamYaw = s.slamYaw;
        }

        s.bossPose.chairTiltZ = boss ? boss.tiltZ : 0.2;
        s.bossPose.rightArmReach = 1.0;
        s.bossPose.rightArmLift = 0.8 + Math.sin(u * Math.PI) * 0.35;
        s.bossPose.casterSparks = 1.0;
        s.cameraCue.fovOffset = 2.0 + u * 4.0;
        s.cameraCue.dutchAngle = Math.sin(u * Math.PI) * 0.055;
      } else if (g < slamEnd) {
        // BEAT 3A-iii: COLOSSAL "TERMINATED" STAMP FLOOR SLAM!
        const u = clamp((g - spinEnd) / Math.max(0.01, slamEnd - spinEnd), 0, 1);
        s.visual.stage = 'GRAB_SLAM';
        s.visual.stageProgress = u;
        s.visual.stampDropProgress = clamp(0.25 + (u / 0.26) * 0.75, 0, 1);

        if (!s.grabSlamFired) {
          s.grabSlamFired = true;
          s.visual.stampSlamAge = 0;

          const slamYaw = wrapAngle(
            s.grabBaseYaw + PINK_SLIP_GRAB_CONFIG.grabSpinTotalRad + s.grabSteerOffset
          );
          const fwd = forwardFromYaw(slamYaw);
          const pSlam = clampToArena(
            bp.x + fwd.x * PINK_SLIP_GRAB_CONFIG.slamOffsetFwd,
            bp.z + fwd.z * PINK_SLIP_GRAB_CONFIG.slamOffsetFwd,
            0.75
          );
          s.slamX = pSlam.x;
          s.slamZ = pSlam.z;
          s.slamYaw = slamYaw;
          s.visual.slamX = s.slamX;
          s.visual.slamZ = s.slamZ;
          s.visual.slamYaw = s.slamYaw;

          if (boss) {
            setBossYaw(boss, slamYaw);
            boss.tiltX = 0.36;
            boss.tiltZ = 0;
          }
          if (target) {
            setTargetPos(target, s.slamX, 0, s.slamZ);
          }

          // Check Wall / Kitchen Oven / Exec Desk / Boardroom Severance Collision!
          const envHit = checkSeveranceEnvironment(s.slamX, s.slamZ);
          s.envBonusResult = envHit;
          s.visual.envBonus = envHit.hit;

          // Compute exact remaining damage (zero double-damage if engine already applied base!)
          const holdMult = 1 + s.holdRatio * (PINK_SLIP_GRAB_CONFIG.holdBonusDamageMult - 1);
          const rollMult = s.wasRollCatch ? PINK_SLIP_GRAB_CONFIG.rollCatchBonusMult : 1.0;
          const targetTotalDamage = Math.round(
            PINK_SLIP_GRAB_CONFIG.baseDamage * holdMult * rollMult +
              (s.wasHealingIntercept ? PINK_SLIP_GRAB_CONFIG.healInterceptBonus : 0) +
              (envHit.hit ? PINK_SLIP_GRAB_CONFIG.envCollisionBonus : 0)
          );
          const deltaDamage = Math.max(0, targetTotalDamage - s.initialDamageApplied);

          if (target && deltaDamage > 0 && target.hp > 0) {
            target.hp = Math.max(0, target.hp - deltaDamage);
          }

          const wreckRadius = envHit.hit
            ? PINK_SLIP_GRAB_CONFIG.slamShockwaveRadius + 1.0
            : PINK_SLIP_GRAB_CONFIG.slamShockwaveRadius;
          safeWreckProps(ctx, s.slamX, s.slamZ, wreckRadius, envHit.hit ? 26 : 18);

          // Kitchen Oven interactive thermal burst synergy (Zone 02 East)!
          if (envHit.zoneId === 'zone_02_kitchen_oven') {
            safeEmitEvent(ctx, 'arena:interactive', {
              kind: 'kitchen_oven_detonate',
              zoneId: 'zone_02_kitchen_oven',
              pos: { x: s.slamX, y: 0.5, z: s.slamZ },
              source: PINK_SLIP_GRAB_CONFIG.id,
            });
          }

          safeEmitEvent(ctx, 'boss:grab:slam', {
            attackId: PINK_SLIP_GRAB_CONFIG.id,
            damage: targetTotalDamage,
            envBonus: envHit.hit,
            envLabel: envHit.label,
            callout: envHit.hit ? envHit.label : s.exitProfile?.callout || 'TERMINATED',
            boss,
            employee: target,
          });

          // Emit dry personalized WorkLink HR Bot chat toast!
          const chatText = envHit.hit
            ? envHit.chatNote
            : s.exitProfile?.chatLine || 'Access badge revoked. Effective immediately.';
          safeEmitEvent(ctx, 'worklink:chat', {
            speakerId: 'hr_bot',
            speakerName: 'PrismHR Bot',
            role: 'Automated Offboarding',
            text: chatText,
            tag: 'grab',
          });

          safeEmitSfx(ctx, 'p1_06_grab_slam', {
            pos: { x: s.slamX, y: 0.2, z: s.slamZ },
            volume: 1.0,
          });
          safeEmitSfx(ctx, 'env_marble_crack', {
            pos: { x: s.slamX, y: 0.1, z: s.slamZ },
            volume: 0.9,
          });
          if (envHit.hit) {
            safeEmitSfx(ctx, 'env_desk_smash', {
              pos: { x: s.slamX, y: 0.8, z: s.slamZ },
              volume: 0.95,
            });
          }

          safeEmitVfx(ctx, 'pink_slip_terminated_slam', {
            pos: { x: s.slamX, y: 0.05, z: s.slamZ },
            yaw: s.slamYaw,
            radius: wreckRadius,
            decalType: 'terminated',
            damage: targetTotalDamage,
            deltaDamage,
            envBonus: envHit.hit,
            envLabel: envHit.label,
            envZoneId: envHit.zoneId,
            wasShieldPierce: s.wasShieldPierce,
            wasHealingIntercept: s.wasHealingIntercept,
            wasRollCatch: s.wasRollCatch,
            color: PINK_SLIP_GRAB_CONFIG.colorCrimson,
          });
          safeCameraTrauma(ctx, envHit.hit ? 0.95 : 0.78, 6.0);
        } else {
          s.visual.stampSlamAge += dt;
          if (target) setTargetPos(target, s.slamX, 0, s.slamZ);
          if (boss) boss.tiltX = 0.36 * (1 - u * 0.55);
        }

        s.bossPose.chairTiltX = boss ? boss.tiltX : 0.28;
        s.bossPose.rightArmReach = 0.95;
        s.bossPose.rightArmLift = -0.35;
        s.bossPose.casterSparks = 0.35;
        s.cameraCue.fovOffset = 6.0 * (1 - u);
        s.cameraCue.dutchAngle = 0;
      } else {
        // BEAT 3A-iv: EXECUTIVE DISMISSAL TOSS & SMUG GLASSES ADJUST
        const u = clamp((g - slamEnd) / Math.max(0.01, s.grabDuration - slamEnd), 0, 1);
        s.visual.stage = 'GRAB_DISMISS';
        s.visual.stageProgress = u;
        if (s.visual.stampSlamAge >= 0) s.visual.stampSlamAge += dt;

        if (!s.grabReleased) {
          s.grabReleased = true;
          const fwd = forwardFromYaw(s.slamYaw);
          const tossSpeed =
            PINK_SLIP_GRAB_CONFIG.dismissalTossSpeed + (s.exitProfile?.extraTossSpeed || 0);
          safeReleaseTarget(target, fwd.x, fwd.z, tossSpeed);
          if (boss) safeApplyBossImpulse(ctx, -fwd.x * 2.4, -fwd.z * 2.4, 0);
        }

        if (boss) {
          boss.tiltX = -0.10 * Math.sin(u * Math.PI);
          boss.tiltZ = 0;
        }
        s.bossPose.chairTiltX = boss ? boss.tiltX : -0.06;
        s.bossPose.rightArmReach = 0.2 * (1 - u);
        s.bossPose.rightArmLift = 0.1;
        s.bossPose.glassesAdjust = Math.sin(u * Math.PI);
        s.bossPose.casterSparks = 0;
        s.cameraCue.fovOffset = 0;
        s.cameraCue.zoomBias = 0;

        if (g >= s.grabDuration) {
          s.phase = 'DONE';
          if (boss && boss.actionState === BOSS_ACTION_STATE.GRAB_HOLD) {
            boss.actionState = BOSS_ACTION_STATE.RECOVERY;
          }
        }
      }

      syncVisualTransform(s, boss, target);
      return;
    }

    // ----------------------------------------------------------------------
    // 4. WHIFF STAGE ("404: BADGE NOT FOUND" — Honest 1.22s Punish Opening!)
    // ----------------------------------------------------------------------
    if (s.phase === 'WHIFF') {
      s.whiffElapsed += dt;
      s.visual.whiffAge = s.whiffElapsed;
      const u = clamp(s.whiffElapsed / PINK_SLIP_GRAB_CONFIG.whiffRecoverySec, 0, 1);
      s.visual.stage = 'WHIFF';
      s.visual.stageProgress = u;

      if (boss) {
        boss.vx = (boss.vx || 0) * Math.max(0, 1 - 4.2 * dt);
        boss.vz = (boss.vz || 0) * Math.max(0, 1 - 4.2 * dt);
        boss.angularVel = (boss.angularVel || 0) * Math.max(0, 1 - 3.8 * dt);
        boss.tiltX = 0.16 * (1 - u);
        boss.tiltZ = Math.sin(u * Math.PI * 2.5) * 0.18 * (1 - u);
      }

      if (!s.whiffThunkFired && s.whiffElapsed >= 0.16) {
        s.whiffThunkFired = true;
        const fwd = forwardFromYaw(s.lockedYaw);
        const thunkPos = clampToArena(bp.x + fwd.x * 1.9, bp.z + fwd.z * 1.9, 0.7);
        s.slamX = thunkPos.x;
        s.slamZ = thunkPos.z;
        s.slamYaw = s.lockedYaw;
        s.visual.slamX = thunkPos.x;
        s.visual.slamZ = thunkPos.z;
        s.visual.slamYaw = s.lockedYaw;

        safeEmitSfx(ctx, 'boss_chair_brake', {
          pos: { x: thunkPos.x, y: 0.1, z: thunkPos.z },
          volume: 0.75,
          pitch: 0.72,
        });
        safeEmitVfx(ctx, 'pink_slip_whiff_thunk', {
          pos: { x: thunkPos.x, y: 0.08, z: thunkPos.z },
          yaw: s.lockedYaw,
          errorLabel: '404: BADGE NOT FOUND',
        });
      }

      s.bossPose.chairTiltX = boss ? boss.tiltX : 0;
      s.bossPose.chairTiltZ = boss ? boss.tiltZ : 0;
      s.bossPose.casterSparks = Math.max(0, 1 - u * 2.2);
      syncVisualTransform(s, boss, target);
    }
  },

  /**
   * Safety hook called if the attack is feinted, staggered, or interrupted mid-grab.
   */
  onCancel(ctx) {
    const s = getScratch(ctx);
    if (s.grabbed && !s.grabReleased) {
      s.grabReleased = true;
      const fwd = forwardFromYaw(ctx?.boss ? getBossYaw(ctx.boss) : s.lockedYaw);
      safeReleaseTarget(ctx?.target, fwd.x, fwd.z, 4.5);
    }
    s.phase = 'DONE';
    s.visual.stage = 'IDLE';
  },

  // Bridge hooks for @19 BossController lifecycle
  onActiveStart(ctx) {
    this.onActive(ctx);
  },

  /** Engine, every step while he has somebody by the collar: where that somebody hangs. The stamp comes down with him. */
  carryTarget(e, bc) {
    const u = clamp(bc.stateTime / Math.max(0.1, bc.stateDuration), 0, 1);
    if (LIVE_GRAB.serial !== bc.actionSerial) {
      LIVE_GRAB.serial = bc.actionSerial;
      LIVE_GRAB.fromX = e.x;
      LIVE_GRAB.fromZ = e.z;
    }
    LIVE_GRAB.u = u;
    const fwd = forwardFromYaw(bc.facingYaw);
    const snatch = easeOutCubic(clamp(u / GRAB_BEATS.snatchEnd, 0, 1));
    const fall = clamp((u - GRAB_BEATS.fallStart) / (GRAB_BEATS.fallEnd - GRAB_BEATS.fallStart), 0, 1);
    const reach = 1.25 + (PINK_SLIP_GRAB_CONFIG.slamOffsetFwd - 1.25) * fall;
    const held = clampToArena(bc.pos.x + fwd.x * reach, bc.pos.z + fwd.z * reach, 0.75);
    e.x = LIVE_GRAB.fromX + (held.x - LIVE_GRAB.fromX) * snatch;
    e.z = LIVE_GRAB.fromZ + (held.z - LIVE_GRAB.fromZ) * snatch;
    e.y = 0.55 * snatch * (1 - fall * fall);
    e.yaw = wrapAngle(bc.facingYaw + Math.PI);
  },

  getAnimPose(attackState) {
    return attackState?.custom?.bossPose || null;
  },

  getCameraCue(attackState) {
    return attackState?.custom?.cameraCue || null;
  },

  // --------------------------------------------------------------------------
  // BROWSER-ONLY AAA 3D VISUALS (Synced to src/render/vfx.js plugin host!)
  // --------------------------------------------------------------------------
  createVisuals(THREE, renderCtx = {}) {
    const handle = createPinkSlipGrabVisuals(THREE, renderCtx);
    if (renderCtx && typeof renderCtx === 'object') {
      renderCtx._pinkSlipVisuals = handle;
      renderCtx.visualHandle = handle;
    }
    return handle;
  },

  updateVisuals(THREE, renderCtx, simStateOrAttackState, dt) {
    if (!THREE || !renderCtx) return;
    let handle = renderCtx._pinkSlipVisuals || renderCtx.visualHandle;
    if (!handle) {
      handle = this.createVisuals(THREE, renderCtx);
    }
    if (handle && typeof handle.update === 'function') {
      handle.update(simStateOrAttackState, dt);
    }
  },

  disposeVisuals(arg1, arg2) {
    const handle =
      (arg2 && (arg2._pinkSlipVisuals || arg2.visualHandle)) ||
      (arg1 && (arg1._pinkSlipVisuals || arg1.visualHandle || (typeof arg1.dispose === 'function' ? arg1 : null)));
    if (handle && typeof handle.dispose === 'function') {
      handle.dispose();
    }
    if (arg2 && typeof arg2 === 'object') {
      arg2._pinkSlipVisuals = null;
      arg2.visualHandle = null;
    }
  },
};

// ============================================================================
// PROCEDURAL 3D VISUALS & CUSTOM GLSL SHADERS (Null-safe in Node 24!)
// ============================================================================

function createProceduralTextures(THREE) {
  if (typeof document === 'undefined' || !document.createElement) {
    return { stampTex: null, slipTex: null, badgeTex: null, whiffTex: null };
  }

  // 1. Giant "TERMINATED" Executive Stamp
  const stampCanvas = document.createElement('canvas');
  stampCanvas.width = 512;
  stampCanvas.height = 256;
  const sctx = stampCanvas.getContext('2d');
  if (sctx) {
    sctx.clearRect(0, 0, 512, 256);
    sctx.strokeStyle = '#FF2A4B';
    sctx.lineWidth = 10;
    sctx.strokeRect(14, 16, 484, 224);

    sctx.strokeStyle = '#E6B84C';
    sctx.lineWidth = 3;
    sctx.strokeRect(28, 30, 456, 196);

    sctx.fillStyle = '#E6B84C';
    const corners = [
      [34, 36, 1, 1],
      [478, 36, -1, 1],
      [34, 220, 1, -1],
      [478, 220, -1, -1],
    ];
    for (const [cx, cy, sx, sy] of corners) {
      sctx.beginPath();
      sctx.moveTo(cx, cy);
      sctx.lineTo(cx + sx * 22, cy);
      sctx.lineTo(cx, cy + sy * 22);
      sctx.closePath();
      sctx.fill();
    }

    sctx.fillStyle = 'rgba(255, 42, 75, 0.25)';
    sctx.fillRect(36, 38, 440, 28);
    sctx.fillStyle = '#FFE2B8';
    sctx.font = 'bold 16px "Inter", system-ui, sans-serif';
    sctx.textAlign = 'center';
    sctx.textBaseline = 'middle';
    sctx.fillText('VERDANT SILICON  ·  EXECUTIVE SEPARATION', 256, 52);

    sctx.fillStyle = '#FF2A4B';
    sctx.shadowColor = '#FF2A4B';
    sctx.shadowBlur = 18;
    sctx.font = '900 66px "Inter", system-ui, sans-serif';
    sctx.fillText('TERMINATED', 256, 134);
    sctx.shadowBlur = 0;

    sctx.strokeStyle = '#FFF0D0';
    sctx.lineWidth = 1.5;
    sctx.strokeText('TERMINATED', 256, 134);

    sctx.fillStyle = '#E6B84C';
    sctx.font = 'bold 15px "Inter", system-ui, sans-serif';
    sctx.fillText('EFFECTIVE IMMEDIATELY  ·  BADGE REVOKED', 256, 198);
  }
  const stampTex = new THREE.CanvasTexture(stampCanvas);
  stampTex.needsUpdate = true;

  // 2. Fluttering Pink-Slip Sheet
  const slipCanvas = document.createElement('canvas');
  slipCanvas.width = 256;
  slipCanvas.height = 320;
  const pctx = slipCanvas.getContext('2d');
  if (pctx) {
    pctx.fillStyle = '#FFD6E0';
    pctx.fillRect(0, 0, 256, 320);

    pctx.fillStyle = '#E11D48';
    pctx.fillRect(0, 0, 256, 48);

    pctx.strokeStyle = 'rgba(225, 29, 72, 0.16)';
    pctx.lineWidth = 5;
    pctx.beginPath();
    pctx.moveTo(128, 95);
    pctx.lineTo(206, 232);
    pctx.lineTo(50, 232);
    pctx.closePath();
    pctx.stroke();

    pctx.fillStyle = '#FFFFFF';
    pctx.font = 'bold 18px "Inter", system-ui, sans-serif';
    pctx.textAlign = 'center';
    pctx.fillText('PINK SLIP // HR-06', 128, 30);

    pctx.fillStyle = '#3B1822';
    const bars = [
      [24, 72, 160, 8],
      [24, 92, 208, 6],
      [24, 108, 192, 6],
      [24, 124, 204, 6],
      [24, 152, 145, 8],
      [24, 172, 198, 6],
      [24, 188, 175, 6],
    ];
    for (const [bx, by, bw, bh] of bars) {
      pctx.fillRect(bx, by, bw, bh);
    }

    pctx.save();
    pctx.translate(148, 236);
    pctx.rotate(-0.26);
    pctx.strokeStyle = '#E11D48';
    pctx.lineWidth = 4;
    pctx.strokeRect(-68, -22, 136, 44);
    pctx.fillStyle = '#E11D48';
    pctx.font = '900 22px "Inter", system-ui, sans-serif';
    pctx.fillText('OFFLINE', 0, 8);
    pctx.restore();

    pctx.fillStyle = '#6B2435';
    pctx.fillRect(24, 286, 120, 3);
  }
  const slipTex = new THREE.CanvasTexture(slipCanvas);
  slipTex.needsUpdate = true;

  // 3. "REVOKED" Employee Keycard Badge
  const badgeCanvas = document.createElement('canvas');
  badgeCanvas.width = 256;
  badgeCanvas.height = 160;
  const bctx = badgeCanvas.getContext('2d');
  if (bctx) {
    bctx.fillStyle = '#141820';
    bctx.fillRect(0, 0, 256, 160);
    bctx.strokeStyle = '#FF2A4B';
    bctx.lineWidth = 8;
    bctx.strokeRect(6, 6, 244, 148);
    bctx.fillStyle = '#FF2A4B';
    bctx.fillRect(14, 14, 228, 34);
    bctx.fillStyle = '#FFFFFF';
    bctx.font = 'bold 18px "Inter", system-ui, sans-serif';
    bctx.textAlign = 'center';
    bctx.fillText('ACCESS KEYCARD', 128, 37);
    bctx.fillStyle = '#FF2A4B';
    bctx.font = '900 42px "Inter", system-ui, sans-serif';
    bctx.fillText('REVOKED', 128, 114);
  }
  const badgeTex = new THREE.CanvasTexture(badgeCanvas);
  badgeTex.needsUpdate = true;

  // 4. Comedic Whiff "404: BADGE NOT FOUND" Holographic Banner
  const whiffCanvas = document.createElement('canvas');
  whiffCanvas.width = 512;
  whiffCanvas.height = 140;
  const wctx = whiffCanvas.getContext('2d');
  if (wctx) {
    wctx.clearRect(0, 0, 512, 140);
    wctx.strokeStyle = '#FF2A4B';
    wctx.lineWidth = 5;
    wctx.setLineDash([14, 8]);
    wctx.strokeRect(12, 14, 488, 112);
    wctx.setLineDash([]);
    wctx.fillStyle = 'rgba(255, 42, 75, 0.16)';
    wctx.fillRect(18, 20, 476, 100);
    wctx.fillStyle = '#FF6B84';
    wctx.font = '900 32px "Inter", system-ui, sans-serif';
    wctx.textAlign = 'center';
    wctx.textBaseline = 'middle';
    wctx.fillText('404 // BADGE NOT FOUND', 256, 70);
  }
  const whiffTex = new THREE.CanvasTexture(whiffCanvas);
  whiffTex.needsUpdate = true;

  return { stampTex, slipTex, badgeTex, whiffTex };
}

function resolveVisualSnapshot(input, synth, dt) {
  if (!input) return null;
  if (input.custom && input.custom.visual) return input.custom.visual;

  const boss = input.boss;
  if (!boss) return null;

  const activeAtk = boss.activeAttack || boss.currentAttack || null;
  const atkId =
    activeAtk?.attackId ||
    activeAtk?.id ||
    boss.currentAttackId ||
    boss.bossAttackId ||
    null;

  if (atkId !== PINK_SLIP_GRAB_CONFIG.id) {
    synth.grabTimer = 0;
    synth.whiffTimer = 0;
    return null;
  }

  if (activeAtk?.custom?.visual) return activeAtk.custom.visual;

  const emp = input.employee || input.target || null;
  const bp = getBossPos(boss);
  const by = getBossYaw(boss);
  const tp = getTargetPos(emp);
  const bState = String(boss.actionState || boss.state || activeAtk?.stage || 'IDLE').toUpperCase();
  const stageElapsed = Number(activeAtk?.stageElapsed ?? boss.stateTime ?? 0);
  const stageDur = Math.max(0.05, Number(boss.stateDuration ?? activeAtk?.windupSec ?? 0.62));
  const fwd = forwardFromYaw(by);

  const out = synth.snapshot;
  out.bossX = bp.x;
  out.bossY = bp.y;
  out.bossZ = bp.z;
  out.bossYaw = by;
  out.targetX = tp.x;
  out.targetY = tp.y;
  out.targetZ = tp.z;

  if (bState === 'WINDUP' || bState === 'WINDUP_HOLD' || bState === 'PRE_COMMIT') {
    synth.grabTimer = 0;
    synth.whiffTimer = 0;
    const p = clamp(stageElapsed / stageDur, 0, 1);
    out.stage = 'WINDUP';
    out.windupProgress = p;
    out.stageProgress = p;
    out.holdRatio = clamp((activeAtk?.delayHeldSec ?? 0) / 0.35, 0, 1);
    out.releaseFlash = p >= 0.82 ? clamp((p - 0.82) / 0.18, 0, 1) : 0;
    out.lungeIntensity = 0;
    out.whiffAge = -1;
    return out;
  }

  if (bState === 'ACTIVE') {
    synth.grabTimer = 0;
    synth.whiffTimer = 0;
    const p = clamp(stageElapsed / Math.max(0.08, activeAtk?.activeSec ?? 0.3), 0, 1);
    out.stage = 'ACTIVE';
    out.windupProgress = 1;
    out.stageProgress = p;
    out.releaseFlash = Math.max(0, 1 - p * 4);
    out.lungeIntensity = 1 - p * 0.4;
    return out;
  }

  if (bState === 'GRAB_HOLD') {
    synth.grabTimer += dt;
    synth.afterTimer = 0;
    const uTotal = LIVE_GRAB.u; // the engine's own clock, so stamp, sound and damage fall together
    const slamPos = clampToArena(
      bp.x + fwd.x * PINK_SLIP_GRAB_CONFIG.slamOffsetFwd,
      bp.z + fwd.z * PINK_SLIP_GRAB_CONFIG.slamOffsetFwd,
      0.75
    );
    out.slamX = slamPos.x;
    out.slamZ = slamPos.z;
    out.slamYaw = by;
    out.badgeRevoked = true;

    if (uTotal < GRAB_BEATS.snatchEnd) {
      out.stage = 'GRAB_SNATCH';
      out.stageProgress = uTotal / GRAB_BEATS.snatchEnd;
    } else if (uTotal < GRAB_BEATS.fallStart) {
      const sp = (uTotal - GRAB_BEATS.snatchEnd) / (GRAB_BEATS.fallStart - GRAB_BEATS.snatchEnd);
      out.stage = 'GRAB_SPIN';
      out.stageProgress = sp;
      out.spinAngle = sp * PINK_SLIP_GRAB_CONFIG.grabSpinTotalRad;
      out.stampDropProgress = sp * 0.25;
    } else {
      const fall = clamp((uTotal - GRAB_BEATS.fallStart) / (GRAB_BEATS.fallEnd - GRAB_BEATS.fallStart), 0, 1);
      out.stage = 'GRAB_SLAM';
      out.stageProgress = 0;
      out.stampDropProgress = Math.min(0.999, 0.25 + 0.75 * fall);
      out.stampSlamAge = -1;
    }
    return out;
  }

  if (bState === 'RECOVERY' && synth.grabTimer > 0) {
    // Stamped. It lies there for a moment and fades before he is free to act again.
    synth.afterTimer = (synth.afterTimer || 0) + dt;
    const age = synth.afterTimer;
    out.stampDropProgress = 1;
    out.stampSlamAge = age;
    out.stage = age < 0.2 ? 'GRAB_SLAM' : 'GRAB_DISMISS';
    out.stageProgress = clamp((age - 0.2) / 0.24, 0, 1);
    return out;
  }

  if (bState === 'RECOVERY' && !activeAtk?.hitConnected && synth.grabTimer <= 0) {
    synth.whiffTimer += dt;
    const thunkPos = clampToArena(bp.x + fwd.x * 1.9, bp.z + fwd.z * 1.9, 0.7);
    out.stage = 'WHIFF';
    out.whiffAge = synth.whiffTimer;
    out.stageProgress = clamp(synth.whiffTimer / PINK_SLIP_GRAB_CONFIG.whiffRecoverySec, 0, 1);
    out.slamX = thunkPos.x;
    out.slamZ = thunkPos.z;
    out.slamYaw = by;
    return out;
  }

  return null;
}

/**
 * Factory creating the full procedural Three.js VFX assembly for Pink-Slip Grab.
 * Lean budget: 14 meshes (incl. 3 InstancedMeshes), ~1,250 tris, 6 shared custom GLSL shaders.
 * Zero top-level Three.js imports; zero per-frame object allocations!
 */
export function createPinkSlipGrabVisuals(THREE, renderCtx = {}) {
  if (!THREE) return null;

  const root = new THREE.Group();
  root.name = 'vfx_p1_pink_slip_grab';
  const parent = renderCtx.rootGroup || renderCtx.scene || renderCtx.parent || null;
  if (parent && typeof parent.add === 'function') {
    parent.add(root);
  }

  const { stampTex, slipTex, badgeTex, whiffTex } = createProceduralTextures(THREE);

  // Pre-allocated scratch math objects (ZERO per-frame GC!)
  const tmpMat = new THREE.Matrix4();
  const tmpPos = new THREE.Vector3();
  const tmpPosB = new THREE.Vector3();
  const tmpQuat = new THREE.Quaternion();
  const tmpEuler = new THREE.Euler();
  const tmpScale = new THREE.Vector3();
  const upVec = new THREE.Vector3(0, 1, 0);

  const synth = {
    grabTimer: 0,
    whiffTimer: 0,
    snapshot: {
      stage: 'IDLE',
      stageProgress: 0,
      windupProgress: 0,
      holdRatio: 0,
      releaseFlash: 0,
      lungeIntensity: 0,
      spinAngle: 0,
      stampDropProgress: 0,
      stampSlamAge: -1,
      whiffAge: -1,
      slamX: 0,
      slamZ: 0,
      slamYaw: 0,
      bossX: 0,
      bossY: 0,
      bossZ: 0,
      bossYaw: 0,
      targetX: 0,
      targetY: 0,
      targetZ: 0,
      badgeRevoked: false,
      envBonus: false,
    },
  };

  // --------------------------------------------------------------------------
  // 1. DIEGETIC FLOOR LUNGE CORRIDOR (Shader #1)
  // --------------------------------------------------------------------------
  const corridorGeo = new THREE.PlaneGeometry(PINK_SLIP_GRAB_CONFIG.grabBoxWidth, 7.6);
  corridorGeo.rotateX(-Math.PI / 2);
  corridorGeo.translate(0, 0.028, 3.9);

  const corridorMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uFlash: { value: 0 },
      uOpacity: { value: 0 },
      uCrimson: { value: new THREE.Color(PINK_SLIP_GRAB_CONFIG.colorCrimson) },
      uGold: { value: new THREE.Color(PINK_SLIP_GRAB_CONFIG.colorGold) },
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
      uniform float uFlash;
      uniform float uOpacity;
      uniform vec3 uCrimson;
      uniform vec3 uGold;
      varying vec2 vUv;

      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float edgeX = 1.0 - smoothstep(0.84, 0.98, abs(p.x));
        float borderX = smoothstep(0.80, 0.94, abs(p.x));
        float borderY = smoothstep(0.92, 0.98, abs(p.y));
        float border = max(borderX, borderY);

        float stripe = smoothstep(0.1, 0.8, sin((vUv.y * 26.0 - uTime * 5.0) + p.x * 4.5));
        float marginStripe = stripe * smoothstep(0.55, 0.85, abs(p.x));

        float chev = fract(vUv.y * 5.0 - uTime * 1.5 - abs(p.x) * 0.65);
        float chevMask = smoothstep(0.0, 0.14, chev) * (1.0 - smoothstep(0.14, 0.34, chev));

        float prog = clamp(uProgress, 0.0, 1.0);
        float fill = 1.0 - smoothstep(prog - 0.04, prog + 0.02, vUv.y);
        float lead = smoothstep(0.055, 0.0, abs(vUv.y - prog));

        vec3 col = mix(uCrimson, uGold, clamp(border * 0.55 + lead * 0.7 + uFlash * 0.4, 0.0, 1.0));
        col *= (1.35 + lead * 0.9 + uFlash * 0.7);

        float alpha = (0.14 + fill * 0.28 + chevMask * 0.42 + marginStripe * 0.48 + border * 0.95 + lead * 1.0 + uFlash * 0.3);
        alpha *= clamp(uOpacity, 0.0, 1.0) * (edgeX * 0.8 + border * 0.6);
        if (alpha < 0.005) discard;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
      }
    `,
  });
  const corridorMesh = new THREE.Mesh(corridorGeo, corridorMat);
  corridorMesh.visible = false;
  root.add(corridorMesh);

  // --------------------------------------------------------------------------
  // 2. PERILOUS RIGHT-HAND HEX-STAMP GLINT & DOSSIER (Shader #2)
  // --------------------------------------------------------------------------
  const handRig = new THREE.Group();
  handRig.visible = false;

  const glintGeo = new THREE.PlaneGeometry(0.95, 0.95);
  const glintMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uFlash: { value: 0 },
      uCrimson: { value: new THREE.Color(PINK_SLIP_GRAB_CONFIG.colorCrimson) },
      uGold: { value: new THREE.Color(PINK_SLIP_GRAB_CONFIG.colorGold) },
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
      uniform float uFlash;
      uniform vec3 uCrimson;
      uniform vec3 uGold;
      varying vec2 vUv;

      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;
        float a = atan(p.y, p.x);

        float hexR = 0.62 + 0.05 * cos(a * 6.0 + uTime * 4.0);
        float ring = smoothstep(0.08, 0.0, abs(r - hexR));
        float innerRing = smoothstep(0.05, 0.0, abs(r - 0.34));
        float starH = smoothstep(0.11, 0.0, abs(p.y)) * (1.0 - smoothstep(0.15, 0.95, abs(p.x)));
        float starV = smoothstep(0.11, 0.0, abs(p.x)) * (1.0 - smoothstep(0.15, 0.95, abs(p.y)));
        float core = exp(-r * 5.2);

        float energy = ring * 1.3 + innerRing * 0.9 + (starH + starV) * (0.5 + uFlash * 2.1) + core * (0.8 + uFlash * 1.9);
        vec3 col = mix(uCrimson, uGold, clamp(innerRing + core * 0.6 + uFlash * 0.85, 0.0, 1.0));
        col *= (1.45 + uProgress * 0.6 + uFlash * 1.0);
        float alpha = clamp(energy * (0.65 + uProgress * 0.35), 0.0, 1.0);
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  handRig.add(new THREE.Mesh(glintGeo, glintMat));

  const handCardGeo = new THREE.PlaneGeometry(0.28, 0.36);
  const handCardMat = new THREE.MeshBasicMaterial({
    map: slipTex || null,
    color: slipTex ? 0xffffff : 0xff7a99,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.96,
  });
  const handCardMesh = new THREE.Mesh(handCardGeo, handCardMat);
  handCardMesh.position.set(0, 0, 0.08);
  handRig.add(handCardMesh);
  root.add(handRig);

  // Sweeping Grab-Claw Crescent Arc aimed straight ahead along +Z (rotateX(-PI/2) maps -Y to +Z!)
  const lungeArcGeo = new THREE.RingGeometry(1.05, 1.78, 22, 1, -Math.PI * 0.88, Math.PI * 0.76);
  lungeArcGeo.rotateX(-Math.PI / 2);
  const lungeArcMat = new THREE.MeshBasicMaterial({
    color: 0xff2a4b,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const lungeArcMesh = new THREE.Mesh(lungeArcGeo, lungeArcMat);
  lungeArcMesh.visible = false;
  root.add(lungeArcMesh);

  const lanyardGeo = new THREE.CylinderGeometry(0.032, 0.032, 1.0, 6);
  const lanyardMat = new THREE.MeshBasicMaterial({
    color: 0xff5a7a,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const lanyardMesh = new THREE.Mesh(lanyardGeo, lanyardMat);
  lanyardMesh.visible = false;
  root.add(lanyardMesh);

  // --------------------------------------------------------------------------
  // 3. COLOSSAL 3D HOLOGRAPHIC "TERMINATED" EXECUTIVE STAMP RIG (Shader #3)
  // --------------------------------------------------------------------------
  const giantStampGroup = new THREE.Group();
  giantStampGroup.name = 'terminated_stamp';
  giantStampGroup.visible = false;

  const stampFaceGeo = new THREE.PlaneGeometry(3.5, 1.75);
  stampFaceGeo.rotateX(-Math.PI / 2);
  const stampFaceMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uImpactFlash: { value: 0 },
      uMap: { value: stampTex },
      uHasMap: { value: stampTex ? 1.0 : 0.0 },
      uCrimson: { value: new THREE.Color(PINK_SLIP_GRAB_CONFIG.colorCrimson) },
      uGold: { value: new THREE.Color(PINK_SLIP_GRAB_CONFIG.colorGold) },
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
      uniform float uImpactFlash;
      uniform sampler2D uMap;
      uniform float uHasMap;
      uniform vec3 uCrimson;
      uniform vec3 uGold;
      varying vec2 vUv;

      void main() {
        float scan = 0.92 + 0.08 * sin(vUv.y * 44.0 - uTime * 4.0);
        vec4 tex = uHasMap > 0.5 ? texture2D(uMap, vUv) : vec4(uCrimson, 0.8);
        vec3 col = mix(tex.rgb, uGold * 1.5, uImpactFlash * 0.5) * (1.7 + uImpactFlash * 0.9) * scan;
        float alpha = tex.a * uOpacity;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
      }
    `,
  });
  giantStampGroup.add(new THREE.Mesh(stampFaceGeo, stampFaceMat));

  const stampCrownGeo = new THREE.CylinderGeometry(0.42, 0.94, 0.6, 6, 1, true);
  const stampCrownMat = new THREE.MeshBasicMaterial({
    color: 0xff2a4b,
    wireframe: true,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const stampCrownMesh = new THREE.Mesh(stampCrownGeo, stampCrownMat);
  stampCrownMesh.position.y = 0.35;
  giantStampGroup.add(stampCrownMesh);

  // 4 Vertical laser drop-rails packed into 1 single InstancedMesh (1 draw call!)
  const railGeo = new THREE.CylinderGeometry(0.025, 0.025, 4.4, 6);
  const railMat = new THREE.MeshBasicMaterial({
    color: 0xff2a4b,
    transparent: true,
    opacity: 0.5,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const railsInstanced = new THREE.InstancedMesh(railGeo, railMat, 4);
  const railOffsets = [
    [-1.7, 2.2, -0.82],
    [1.7, 2.2, -0.82],
    [-1.7, 2.2, 0.82],
    [1.7, 2.2, 0.82],
  ];
  for (let i = 0; i < 4; i++) {
    tmpPos.set(railOffsets[i][0], railOffsets[i][1], railOffsets[i][2]);
    tmpQuat.identity();
    tmpScale.set(1, 1, 1);
    tmpMat.compose(tmpPos, tmpQuat, tmpScale);
    railsInstanced.setMatrixAt(i, tmpMat);
  }
  railsInstanced.instanceMatrix.needsUpdate = true;
  giantStampGroup.add(railsInstanced);
  root.add(giantStampGroup);

  // --------------------------------------------------------------------------
  // 4. SLAM RADIAL SHOCKWAVE RING (Shader #4) + IMPACT PILLAR + POINT LIGHT
  // --------------------------------------------------------------------------
  const shockGeo = new THREE.PlaneGeometry(11.0, 11.0);
  shockGeo.rotateX(-Math.PI / 2);
  shockGeo.translate(0, 0.04, 0);
  const shockMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uProgress: { value: 1.0 },
      uCrimson: { value: new THREE.Color(PINK_SLIP_GRAB_CONFIG.colorCrimson) },
      uGold: { value: new THREE.Color(PINK_SLIP_GRAB_CONFIG.colorGold) },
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
      uniform vec3 uCrimson;
      uniform vec3 uGold;
      varying vec2 vUv;

      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;
        float prog = clamp(uProgress, 0.0, 1.0);
        float rad = mix(0.08, 0.96, 1.0 - pow(1.0 - prog, 2.4));
        float w1 = smoothstep(0.13, 0.0, abs(r - rad));
        float w2 = smoothstep(0.08, 0.0, abs(r - max(0.0, rad - 0.14))) * 0.5;
        float fade = (1.0 - smoothstep(0.35, 1.0, prog)) * smoothstep(0.0, 0.15, prog);
        vec3 col = mix(uCrimson, uGold, smoothstep(0.05, 0.0, abs(r - rad)) * 0.7) * 1.8;
        float alpha = clamp((w1 + w2) * fade, 0.0, 1.0);
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  const shockMesh = new THREE.Mesh(shockGeo, shockMat);
  shockMesh.visible = false;
  root.add(shockMesh);

  const pillarGeo = new THREE.CylinderGeometry(0.18, 0.42, 6.2, 8, 1, true);
  pillarGeo.translate(0, 3.1, 0);
  const pillarMat = new THREE.MeshBasicMaterial({
    color: 0xff4060,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const pillarMesh = new THREE.Mesh(pillarGeo, pillarMat);
  pillarMesh.visible = false;
  root.add(pillarMesh);

  const impactLight = new THREE.PointLight(0xff2a4b, 0, 14, 1.6);
  impactLight.visible = false;
  root.add(impactLight);

  // --------------------------------------------------------------------------
  // 5. DUAL ORBITING HOLOGRAPHIC HR RED-TAPE RIBBONS (Shader #5, shared mat!)
  // --------------------------------------------------------------------------
  const ribbonGeo = new THREE.CylinderGeometry(1.75, 1.55, 0.24, 28, 1, true);
  const ribbonMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uCrimson: { value: new THREE.Color(PINK_SLIP_GRAB_CONFIG.colorCrimson) },
      uGold: { value: new THREE.Color(PINK_SLIP_GRAB_CONFIG.colorGold) },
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
      uniform vec3 uCrimson;
      uniform vec3 uGold;
      varying vec2 vUv;

      void main() {
        float at = fract(vUv.x * 16.0 - uTime * 0.6 + vUv.y * 0.7);
        float stripes = smoothstep(0.35, 0.55, at) * (1.0 - smoothstep(0.88, 1.0, at));
        float edge = smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.86, vUv.y);
        vec3 col = mix(uCrimson, uGold, stripes * 0.85) * 1.9;
        float alpha = edge * (0.55 + stripes * 0.3) * uOpacity;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
      }
    `,
  });
  const ribbonA = new THREE.Mesh(ribbonGeo, ribbonMat);
  const ribbonB = new THREE.Mesh(ribbonGeo, ribbonMat);
  ribbonA.visible = false;
  ribbonB.visible = false;
  root.add(ribbonA);
  root.add(ribbonB);

  // --------------------------------------------------------------------------
  // 6. EMPLOYEE "REVOKED" KEYCARD BADGE + "404: BADGE NOT FOUND" WHIFF BANNER
  // --------------------------------------------------------------------------
  const badgeGeo = new THREE.PlaneGeometry(0.68, 0.42);
  const badgeMat = new THREE.MeshBasicMaterial({
    map: badgeTex || null,
    color: badgeTex ? 0xffffff : 0xff2a4b,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0,
  });
  const badgeMesh = new THREE.Mesh(badgeGeo, badgeMat);
  badgeMesh.visible = false;
  root.add(badgeMesh);

  const whiffBannerGeo = new THREE.PlaneGeometry(2.3, 0.64);
  whiffBannerGeo.rotateX(-Math.PI / 2);
  const whiffBannerMat = new THREE.MeshBasicMaterial({
    map: whiffTex || null,
    color: whiffTex ? 0xffffff : 0xff2a4b,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const whiffBannerMesh = new THREE.Mesh(whiffBannerGeo, whiffBannerMat);
  whiffBannerMesh.visible = false;
  root.add(whiffBannerMesh);

  // --------------------------------------------------------------------------
  // 7. PERSISTENT CRACKED CRIMSON-OBSIDIAN HEX CRATER DECAL (Shader #6)
  // --------------------------------------------------------------------------
  const craterGeo = new THREE.PlaneGeometry(7.2, 7.2);
  craterGeo.rotateX(-Math.PI / 2);
  craterGeo.translate(0, 0.02, 0);
  const craterMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    uniforms: {
      uTime: { value: 0 },
      uAge: { value: 99 },
      uOpacity: { value: 0 },
      uCrimson: { value: new THREE.Color(PINK_SLIP_GRAB_CONFIG.colorCrimson) },
      uEmerald: { value: new THREE.Color(PINK_SLIP_GRAB_CONFIG.colorEmerald) },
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
      uniform float uAge;
      uniform float uOpacity;
      uniform vec3 uCrimson;
      uniform vec3 uEmerald;
      varying vec2 vUv;

      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;
        float a = atan(p.y, p.x);

        float spokes = smoothstep(0.09, 0.0, abs(sin(a * 6.0 + r * 2.4)));
        float ringCrack = smoothstep(0.06, 0.0, abs(r - 0.56)) + smoothstep(0.05, 0.0, abs(r - 0.82)) * 0.65;
        float cracks = max(spokes * smoothstep(0.92, 0.14, r), ringCrack);

        vec2 b = abs(p);
        float box = step(b.x, 0.50) * step(b.y, 0.25) * (1.0 - step(b.x, 0.45) * step(b.y, 0.20));

        float heat = exp(-uAge * 0.32) * (0.9 + 0.1 * sin(uTime * 4.0));
        vec3 glowCol = mix(uCrimson, uEmerald, smoothstep(0.45, 0.9, r) * 0.32);
        vec3 col = mix(vec3(0.03, 0.035, 0.045), glowCol * 2.5, clamp((cracks + box * 1.4) * heat, 0.0, 1.0));
        float darkScorch = smoothstep(0.92, 0.18, r) * 0.72;
        float alpha = clamp((darkScorch + cracks * heat * 0.95 + box * heat) * uOpacity, 0.0, 0.95);
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  const craterMesh = new THREE.Mesh(craterGeo, craterMat);
  craterMesh.visible = false;
  root.add(craterMesh);

  // --------------------------------------------------------------------------
  // 8. 32 INSTANCED FLUTTERING PINK-SLIP PAPER SHEETS (1 draw call!)
  // --------------------------------------------------------------------------
  const SLIP_COUNT = 32;
  const slipGeo = new THREE.PlaneGeometry(0.32, 0.42, 2, 3);
  const posAttr = slipGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const px = posAttr.getX(i);
    const py = posAttr.getY(i);
    posAttr.setZ(i, px * px * 0.65 + Math.sin(py * 5.0) * 0.018);
  }
  slipGeo.computeVertexNormals();

  const slipMat = new THREE.MeshStandardMaterial({
    map: slipTex || null,
    color: slipTex ? 0xffffff : 0xffcfd9,
    emissive: 0xff2a4b,
    emissiveIntensity: 0.28,
    roughness: 0.68,
    metalness: 0.04,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.95,
  });
  const slipInstanced = new THREE.InstancedMesh(slipGeo, slipMat, SLIP_COUNT);
  slipInstanced.frustumCulled = false;
  slipInstanced.visible = false;
  root.add(slipInstanced);

  const slips = [];
  for (let i = 0; i < SLIP_COUNT; i++) {
    slips.push({
      active: false,
      x: 0, y: -10, z: 0,
      vx: 0, vy: 0, vz: 0,
      rx: 0, ry: 0, rz: 0,
      vrx: 0, vry: 0, vrz: 0,
      age: 0,
      life: 6.5,
      phase: (i * 2.39996) % (Math.PI * 2),
      orbitRadius: 1.3 + (i % 7) * 0.24,
      orbitHeight: 0.4 + ((i * 0.19) % 2.1),
      settled: false,
    });
  }

  // --------------------------------------------------------------------------
  // 9. 48 INSTANCED BADGE-SHATTER & CASTER-SKID SPARKS (1 draw call!)
  // --------------------------------------------------------------------------
  const SPARK_COUNT = 48;
  const sparkGeo = new THREE.BoxGeometry(0.055, 0.055, 0.22);
  const sparkMat = new THREE.MeshBasicMaterial({
    color: 0xffb84d,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sparkInstanced = new THREE.InstancedMesh(sparkGeo, sparkMat, SPARK_COUNT);
  sparkInstanced.frustumCulled = false;
  sparkInstanced.visible = false;
  root.add(sparkInstanced);

  const sparks = [];
  for (let i = 0; i < SPARK_COUNT; i++) {
    sparks.push({ active: false, x: 0, y: -10, z: 0, vx: 0, vy: 0, vz: 0, age: 0, life: 0.65 });
  }
  let nextSparkIdx = 0;

  let clock = 0;
  let lastStage = 'IDLE';
  let slamBurstDone = false;
  let whiffSlipDone = false;
  let shockAge = -1;
  let shockX = 0;
  let shockZ = 0;
  let persistentCraterAge = -1;
  let persistentCraterX = 0;
  let persistentCraterZ = 0;
  let persistentCraterYaw = 0;
  let whiffBannerAge = -1;
  let whiffBannerX = 0;
  let whiffBannerZ = 0;
  let whiffBannerYaw = 0;
  let sparkEmitAccum = 0;
  let vortexSize = 0;
  let glint = 0;
  let laneGlow = 0;
  let vortexX = 0;
  let vortexZ = 0;
  let vortexProgress = 0;

  function emitCasterSpark(bx, bz, yaw, backwards = true) {
    const sp = sparks[nextSparkIdx];
    nextSparkIdx = (nextSparkIdx + 1) % SPARK_COUNT;
    const spread = ((nextSparkIdx * 37) % 100) * 0.014 - 0.7;
    const dir = yaw + (backwards ? Math.PI : 0) + spread;
    const spd = 4.2 + (nextSparkIdx % 5) * 1.1;
    sp.active = true;
    sp.age = 0;
    sp.life = 0.28 + (nextSparkIdx % 4) * 0.06;
    sp.x = bx + Math.cos(dir) * 0.35;
    sp.y = 0.09;
    sp.z = bz + Math.sin(dir) * 0.35;
    sp.vx = Math.sin(dir) * spd;
    sp.vy = 1.6 + (nextSparkIdx % 4) * 0.65;
    sp.vz = Math.cos(dir) * spd;
  }

  function launchSlamFountain(cx, cz) {
    for (let i = 0; i < SLIP_COUNT; i++) {
      const p = slips[i];
      const ang = p.phase + i * 0.13;
      const speed = 2.6 + ((i * 37) % 100) * 0.055;
      p.active = true;
      p.settled = false;
      p.age = 0;
      p.life = 5.8 + (i % 5) * 0.45;
      p.x = cx + Math.cos(ang) * 0.45;
      p.y = 0.25 + (i % 4) * 0.22;
      p.z = cz + Math.sin(ang) * 0.45;
      p.vx = Math.cos(ang) * speed;
      p.vy = 4.2 + ((i * 53) % 100) * 0.048;
      p.vz = Math.sin(ang) * speed;
      p.rx = (i * 0.7) % 6.28;
      p.ry = ang;
      p.rz = (i * 1.1) % 6.28;
      p.vrx = 3.2 + (i % 4) * 1.1;
      p.vry = 2.4 + (i % 3) * 1.3;
      p.vrz = -2.8 + (i % 5) * 1.2;
    }
    for (let i = 0; i < SPARK_COUNT; i++) {
      const sp = sparks[i];
      const ang = (i / SPARK_COUNT) * Math.PI * 2 + (i % 3) * 0.17;
      const spd = 5.5 + (i % 7) * 1.4;
      sp.active = true;
      sp.age = 0;
      sp.life = 0.48 + (i % 5) * 0.09;
      sp.x = cx;
      sp.y = 0.25;
      sp.z = cz;
      sp.vx = Math.cos(ang) * spd;
      sp.vy = 2.8 + (i % 6) * 1.15;
      sp.vz = Math.sin(ang) * spd;
    }
  }

  function launchLonelyWhiffSlip(cx, cz, yaw) {
    const p = slips[0];
    p.active = true;
    p.settled = false;
    p.age = 0;
    p.life = 4.2;
    p.x = cx;
    p.y = 1.25;
    p.z = cz;
    p.vx = Math.sin(yaw) * 0.9;
    p.vy = 0.65;
    p.vz = Math.cos(yaw) * 0.9;
    p.rx = 0.2;
    p.ry = yaw;
    p.rz = 0.1;
    p.vrx = 1.1;
    p.vry = 0.8;
    p.vrz = 0.9;
  }

  return {
    root,

    update(simStateOrAttackState, dt = 1 / 60) {
      const safeDt = clamp(dt, 0.001, 0.05);
      clock += safeDt;

      const v = resolveVisualSnapshot(simStateOrAttackState, synth, safeDt);
      const stage = v ? v.stage : 'IDLE';

      if (stage === 'WINDUP' && lastStage !== 'WINDUP') {
        slamBurstDone = false;
        whiffSlipDone = false;
      }
      if (stage === 'GRAB_SLAM' && !slamBurstDone && v && v.stampDropProgress >= 1) {
        slamBurstDone = true;
        shockAge = 0;
        shockX = v.slamX;
        shockZ = v.slamZ;
        persistentCraterAge = 0;
        persistentCraterX = v.slamX;
        persistentCraterZ = v.slamZ;
        persistentCraterYaw = v.slamYaw;
        launchSlamFountain(v.slamX, v.slamZ);
      }
      if (stage === 'WHIFF' && !whiffSlipDone && v && v.whiffAge >= 0.16) {
        whiffSlipDone = true;
        whiffBannerAge = 0;
        whiffBannerX = v.slamX;
        whiffBannerZ = v.slamZ;
        whiffBannerYaw = v.slamYaw;
        launchLonelyWhiffSlip(v.slamX, v.slamZ, v.slamYaw);
      }
      lastStage = stage;

      // Live caster sparks during Hold-Delay tension, Rocket-Caster Lunge, 540° Spin, and Whiff Skid!
      const holdSparkRate = v && stage === 'WINDUP' && (v.holdRatio || 0) > 0.08 ? 22 : 0;
      const activeSparkRate =
        v && stage === 'ACTIVE'
          ? 52
          : v && stage === 'GRAB_SPIN'
            ? 34
            : v && stage === 'WHIFF' && v.whiffAge < 0.48
              ? 30
              : holdSparkRate;
      if (activeSparkRate > 0 && v) {
        sparkEmitAccum += safeDt * activeSparkRate;
        while (sparkEmitAccum >= 1) {
          sparkEmitAccum -= 1;
          emitCasterSpark(v.bossX, v.bossZ, v.bossYaw, stage !== 'GRAB_SPIN');
        }
      }

      // Compute Jett's exact right-hand world coordinates (keeps silver hair & leather shoulders unobstructed!)
      let handX = 0;
      let handY = 1.26;
      let handZ = 0;
      if (v) {
        const sinY = Math.sin(v.bossYaw);
        const cosY = Math.cos(v.bossYaw);
        const reach = stage === 'ACTIVE' ? 1.22 : 0.68 + (v.windupProgress || 0) * 0.24;
        const sideRight = stage === 'ACTIVE' ? 0.34 : 0.56;
        handX = v.bossX + sinY * reach - cosY * sideRight;
        handY = stage === 'WINDUP' ? 1.16 + (v.windupProgress || 0) * 0.22 : 1.18;
        handZ = v.bossZ + cosY * reach + sinY * sideRight;
      }

      // The release glint swells and fades, however short the wind-up is
      glint += clamp((v && (stage === 'WINDUP' || stage === 'ACTIVE') ? v.releaseFlash || 0 : 0) - glint, -safeDt * 4, safeDt * 9);
      laneGlow += clamp(Math.max(glint, v && stage === 'WINDUP' ? (v.holdRatio || 0) * 0.45 : 0) - laneGlow, -safeDt * 4, safeDt * 9);

      corridorMat.uniforms.uTime.value = glintMat.uniforms.uTime.value = clock; // also while they fade out
      corridorMat.uniforms.uFlash.value = laneGlow;
      glintMat.uniforms.uFlash.value = glint;

      // 1. Floor Lunge Corridor
      if (v && (stage === 'WINDUP' || stage === 'ACTIVE')) {
        corridorMesh.visible = true;
        corridorMesh.position.set(v.bossX, 0, v.bossZ);
        corridorMesh.rotation.y = v.bossYaw;
        corridorMat.uniforms.uProgress.value = stage === 'ACTIVE' ? 1.0 : v.windupProgress;
        corridorMat.uniforms.uOpacity.value =
          stage === 'ACTIVE' ? Math.max(0, 1 - v.stageProgress * 1.4) : 0.94;
      } else {
        corridorMesh.visible = false;
      }

      // 2. Perilous Right-Hand Hex-Stamp Glint + Active Lunge Grab-Claw Arc
      if (v && (stage === 'WINDUP' || stage === 'ACTIVE')) {
        handRig.visible = true;
        handRig.position.set(handX, handY, handZ);
        handRig.rotation.y = v.bossYaw;
        handRig.scale.setScalar(0.85 + (v.windupProgress || 0) * 0.35 + glint * 0.4);
        glintMat.uniforms.uProgress.value = v.windupProgress || 0;
      } else {
        handRig.visible = false;
      }

      if (v && stage === 'ACTIVE') {
        lungeArcMesh.visible = true;
        const sinY = Math.sin(v.bossYaw);
        const cosY = Math.cos(v.bossYaw);
        lungeArcMesh.position.set(v.bossX + sinY * 0.75, 1.12, v.bossZ + cosY * 0.75);
        lungeArcMesh.rotation.y = v.bossYaw;
        lungeArcMat.opacity = 0.85 * (1 - (v.stageProgress || 0) * 0.5);
      } else {
        lungeArcMesh.visible = false;
      }

      // 3. Corporate Lanyard Tether connecting Jett's right glove to the dangling employee!
      if (v && (stage === 'GRAB_SNATCH' || stage === 'GRAB_SPIN')) {
        tmpPos.set(handX, handY + 0.15, handZ);
        tmpPosB.set(v.targetX, v.targetY + 1.15, v.targetZ);
        const dist = tmpPos.distanceTo(tmpPosB);
        if (dist > 0.05) {
          lanyardMesh.visible = true;
          lanyardMesh.position.copy(tmpPos).add(tmpPosB).multiplyScalar(0.5);
          tmpPosB.sub(tmpPos).normalize();
          lanyardMesh.quaternion.setFromUnitVectors(upVec, tmpPosB);
          lanyardMesh.scale.set(1, dist, 1);
        } else {
          lanyardMesh.visible = false;
        }
      } else {
        lanyardMesh.visible = false;
      }

      // 4. Dual Orbiting HR Red-Tape Ribbons during 540° Spin
      if (v && (stage === 'GRAB_SNATCH' || stage === 'GRAB_SPIN')) {
        ribbonA.visible = true;
        ribbonB.visible = true;
        ribbonMat.uniforms.uTime.value = clock;
        ribbonMat.uniforms.uOpacity.value = stage === 'GRAB_SPIN' ? 0.92 : v.stageProgress * 0.7;
        ribbonA.position.set(v.bossX, 1.25, v.bossZ);
        ribbonA.rotation.set(0.24, clock * 1.5, 0.14);
        ribbonB.position.set(v.bossX, 1.75, v.bossZ);
        ribbonB.rotation.set(-0.22, -clock * 1.3, -0.18);
      } else {
        ribbonA.visible = false;
        ribbonB.visible = false;
      }

      // 5. Employee "REVOKED" Keycard Badge Pop
      if (v && (stage === 'GRAB_SNATCH' || stage === 'GRAB_SPIN')) {
        badgeMesh.visible = true;
        badgeMesh.position.set(v.targetX, v.targetY + 0.95 + Math.sin(clock * 6) * 0.05, v.targetZ);
        badgeMesh.rotation.y = v.bossYaw + Math.PI;
        badgeMat.opacity = 0.96;
      } else {
        badgeMesh.visible = false;
      }

      // 6. Colossal 3D Holographic "TERMINATED" Stamp Rig
      if (v && (stage === 'GRAB_SPIN' || stage === 'GRAB_SLAM' || stage === 'GRAB_DISMISS')) {
        giantStampGroup.visible = true;
        const dropP = clamp(v.stampDropProgress, 0, 1);
        const stampY =
          stage === 'GRAB_SPIN'
            ? 3.25 - dropP * 0.45
            : stage === 'GRAB_SLAM'
              ? 3.02 * (1 - clamp((dropP - 0.25) / 0.75, 0, 1) ** 2) + 0.12
              : 0.12;
        giantStampGroup.position.set(v.slamX, stampY, v.slamZ);
        giantStampGroup.rotation.y = v.slamYaw;
        const impactFlash =
          v.stampSlamAge >= 0 ? Math.min(1, v.stampSlamAge / 0.07) * Math.max(0, 1 - v.stampSlamAge * 2.4) : 0; // it lights up when it lands, not while it falls
        const fadeOut = stage === 'GRAB_DISMISS' ? Math.max(0, 1 - v.stageProgress * 1.15) : 1.0;
        stampFaceMat.uniforms.uTime.value = clock;
        stampFaceMat.uniforms.uOpacity.value =
          (stage === 'GRAB_SPIN' ? 0.35 + v.stageProgress * 0.55 : 0.98) * fadeOut;
        stampFaceMat.uniforms.uImpactFlash.value = impactFlash;
        stampCrownMat.opacity = 0.6 * fadeOut;
        railMat.opacity = (stage === 'GRAB_SPIN' ? 0.55 : 0.25) * fadeOut;
      } else {
        giantStampGroup.visible = false;
      }

      // 7. Slam Radial Shockwave Ring, Vertical Light Pillar & Dynamic Crimson PointLight
      if (shockAge >= 0) {
        shockAge += safeDt;
        const shockP = shockAge / 0.45;
        if (shockP < 1.0) {
          shockMesh.visible = true;
          shockMesh.position.set(shockX, 0, shockZ);
          shockMat.uniforms.uProgress.value = shockP;
        } else {
          shockMesh.visible = false;
        }

        const pillarP = shockAge / 0.30;
        if (pillarP < 1.0) {
          pillarMesh.visible = true;
          pillarMesh.position.set(shockX, 0, shockZ);
          pillarMesh.scale.set(1 + pillarP * 0.45, 1, 1 + pillarP * 0.45);
          pillarMat.opacity = (1 - pillarP) * 0.45 * Math.min(1, pillarP / 0.25);
        } else {
          pillarMesh.visible = false;
        }

        const lightFade = Math.max(0, 1 - shockAge / 0.55);
        if (lightFade > 0.02) {
          impactLight.visible = true;
          impactLight.position.set(shockX, 1.35, shockZ);
          impactLight.intensity = 18.0 * lightFade * lightFade;
        } else {
          impactLight.visible = false;
          impactLight.intensity = 0;
          if (shockP >= 1.0) shockAge = -1;
        }
      } else if (v && stage === 'WINDUP' && (v.releaseFlash > 0.05 || v.holdRatio > 0.1)) {
        impactLight.visible = true;
        impactLight.position.set(handX, handY, handZ);
        impactLight.intensity = 7.5 * Math.max(v.releaseFlash || 0, (v.holdRatio || 0) * 0.5);
      } else {
        impactLight.visible = false;
        impactLight.intensity = 0;
      }

      // 8. Comedic "404: BADGE NOT FOUND" Whiff Glitch Banner
      if (whiffBannerAge >= 0) {
        whiffBannerAge += safeDt;
        if (whiffBannerAge < 1.15) {
          whiffBannerMesh.visible = true;
          whiffBannerMesh.position.set(whiffBannerX, 0.06, whiffBannerZ);
          whiffBannerMesh.rotation.y = whiffBannerYaw;
          whiffBannerMat.opacity = clamp((1 - whiffBannerAge / 1.15) * 1.4, 0, 1) * Math.min(1, whiffBannerAge / 0.08) * 0.85;
        } else {
          whiffBannerMesh.visible = false;
          whiffBannerAge = -1;
        }
      }

      // 9. Persistent Cracked Crimson-Obsidian Hex Crater Decal
      if (persistentCraterAge >= 0) {
        persistentCraterAge += safeDt;
        if (persistentCraterAge < 9.5) {
          craterMesh.visible = true;
          craterMesh.position.set(persistentCraterX, 0, persistentCraterZ);
          craterMesh.rotation.y = persistentCraterYaw;
          craterMat.uniforms.uTime.value = clock;
          craterMat.uniforms.uAge.value = persistentCraterAge;
          craterMat.uniforms.uOpacity.value =
            Math.min(1, persistentCraterAge / 0.12) * clamp(1 - Math.max(0, persistentCraterAge - 6.5) / 3.0, 0, 1);
        } else {
          craterMesh.visible = false;
          persistentCraterAge = -1;
        }
      }

      // 10. Update 32 Instanced Fluttering Pink-Slip Paper Sheets
      let anySlipActive = false;
      const spinning = Boolean(v && stage === 'GRAB_SPIN');
      vortexSize = clamp(vortexSize + safeDt * (spinning ? 7 : -5), 0, 1);
      if (spinning) { vortexX = v.bossX; vortexZ = v.bossZ; vortexProgress = v.stageProgress; }
      const inSpinVortex = vortexSize > 0 && !slamBurstDone;
      for (let i = 0; i < SLIP_COUNT; i++) {
        const p = slips[i];
        if (inSpinVortex) {
          anySlipActive = true;
          const ang = p.phase + clock * 6.5;
          const r = p.orbitRadius * (0.75 + vortexProgress * 0.45);
          const up = (p.orbitHeight + vortexProgress * 1.4) % 2.6;
          tmpPos.set(vortexX + Math.cos(ang) * r, 0.35 + up, vortexZ + Math.sin(ang) * r);
          tmpEuler.set(clock * 2.6 + p.phase, ang, clock * 2);
          tmpQuat.setFromEuler(tmpEuler);
          tmpScale.setScalar(Math.max(0.001, vortexSize * clamp(Math.min(up, 2.6 - up) / 0.25, 0, 1)));
          tmpMat.compose(tmpPos, tmpQuat, tmpScale);
          slipInstanced.setMatrixAt(i, tmpMat);
          continue;
        }

        if (!p.active) {
          tmpPos.set(0, -100, 0);
          tmpScale.set(0.0001, 0.0001, 0.0001);
          tmpQuat.identity();
          tmpMat.compose(tmpPos, tmpQuat, tmpScale);
          slipInstanced.setMatrixAt(i, tmpMat);
          continue;
        }

        p.age += safeDt;
        if (p.age >= p.life) {
          p.active = false;
          tmpPos.set(0, -100, 0);
          tmpScale.set(0.0001, 0.0001, 0.0001);
          tmpQuat.identity();
          tmpMat.compose(tmpPos, tmpQuat, tmpScale);
          slipInstanced.setMatrixAt(i, tmpMat);
          continue;
        }

        anySlipActive = true;
        if (!p.settled) {
          p.vy = Math.max(p.vy - 5.8 * safeDt, -1.65);
          p.vx *= Math.max(0, 1 - 1.9 * safeDt);
          p.vz *= Math.max(0, 1 - 1.9 * safeDt);
          const sway = Math.sin(p.age * 7.2 + p.phase) * 1.35;
          p.x += (p.vx + Math.cos(p.phase) * sway) * safeDt;
          p.y += p.vy * safeDt;
          p.z += (p.vz + Math.sin(p.phase) * sway) * safeDt;
          p.rx += p.vrx * safeDt;
          p.ry += p.vry * safeDt;
          p.rz += Math.cos(p.age * 6.5 + p.phase) * 2.4 * safeDt;

          if (p.y <= 0.028) {
            p.y = 0.028 + (i % 5) * 0.003;
            p.settled = true;
            p.rx = -Math.PI / 2;
            p.rz = 0;
          }
        }

        const fadeScale = clamp((p.life - p.age) / 0.85, 0, 1);
        tmpPos.set(p.x, p.y, p.z);
        tmpEuler.set(p.rx, p.ry, p.rz);
        tmpQuat.setFromEuler(tmpEuler);
        tmpScale.setScalar(fadeScale);
        tmpMat.compose(tmpPos, tmpQuat, tmpScale);
        slipInstanced.setMatrixAt(i, tmpMat);
      }
      slipInstanced.visible = anySlipActive;
      if (anySlipActive) slipInstanced.instanceMatrix.needsUpdate = true;

      // 11. Update 48 Instanced Badge-Shatter & Caster-Skid Sparks
      let anySparkActive = false;
      for (let i = 0; i < SPARK_COUNT; i++) {
        const sp = sparks[i];
        if (!sp.active) {
          tmpPos.set(0, -100, 0);
          tmpScale.set(0.0001, 0.0001, 0.0001);
          tmpQuat.identity();
          tmpMat.compose(tmpPos, tmpQuat, tmpScale);
          sparkInstanced.setMatrixAt(i, tmpMat);
          continue;
        }
        sp.age += safeDt;
        if (sp.age >= sp.life) {
          sp.active = false;
          tmpPos.set(0, -100, 0);
          tmpScale.set(0.0001, 0.0001, 0.0001);
          tmpQuat.identity();
          tmpMat.compose(tmpPos, tmpQuat, tmpScale);
          sparkInstanced.setMatrixAt(i, tmpMat);
          continue;
        }
        anySparkActive = true;
        sp.vy -= 14.5 * safeDt;
        sp.x += sp.vx * safeDt;
        sp.y += sp.vy * safeDt;
        sp.z += sp.vz * safeDt;
        if (sp.y < 0.03) {
          sp.y = 0.03;
          sp.vy = Math.abs(sp.vy) * 0.42;
          sp.vx *= 0.72;
          sp.vz *= 0.72;
        }
        const sFade = 1 - sp.age / sp.life;
        tmpPos.set(sp.x, sp.y, sp.z);
        tmpEuler.set(0, Math.atan2(sp.vx, sp.vz), 0);
        tmpQuat.setFromEuler(tmpEuler);
        tmpScale.set(sFade, sFade, sFade * 1.4);
        tmpMat.compose(tmpPos, tmpQuat, tmpScale);
        sparkInstanced.setMatrixAt(i, tmpMat);
      }
      sparkInstanced.visible = anySparkActive;
      if (anySparkActive) sparkInstanced.instanceMatrix.needsUpdate = true;
    },

    dispose() {
      if (root.parent) root.parent.remove(root);
      corridorGeo.dispose();
      corridorMat.dispose();
      glintGeo.dispose();
      glintMat.dispose();
      handCardGeo.dispose();
      handCardMat.dispose();
      lungeArcGeo.dispose();
      lungeArcMat.dispose();
      lanyardGeo.dispose();
      lanyardMat.dispose();
      stampFaceGeo.dispose();
      stampFaceMat.dispose();
      stampCrownGeo.dispose();
      stampCrownMat.dispose();
      railGeo.dispose();
      railMat.dispose();
      shockGeo.dispose();
      shockMat.dispose();
      pillarGeo.dispose();
      pillarMat.dispose();
      ribbonGeo.dispose();
      ribbonMat.dispose();
      badgeGeo.dispose();
      badgeMat.dispose();
      whiffBannerGeo.dispose();
      whiffBannerMat.dispose();
      craterGeo.dispose();
      craterMat.dispose();
      slipGeo.dispose();
      slipMat.dispose();
      sparkGeo.dispose();
      sparkMat.dispose();
      if (stampTex) stampTex.dispose();
      if (slipTex) slipTex.dispose();
      if (badgeTex) badgeTex.dispose();
      if (whiffTex) whiffTex.dispose();
    },
  };
}

export default attack;
