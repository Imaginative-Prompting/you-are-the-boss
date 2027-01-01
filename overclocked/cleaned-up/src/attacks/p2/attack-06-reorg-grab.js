/**
 * Phase 2 Attack 06 — OVERCLOCK SINGULARITY GRAB ("Reorg Protocol")
 * Owner: Session 44 (@attacks2)
 *
 * Pure 60Hz deterministic simulation + bespoke Three.js GLSL shader/VFX factory.
 * ZERO top-level Three.js or DOM imports (100% safe for headless Node 24 balance sims).
 *
 * Reverse-Soulslike Design (aligned with notes/soulslike-combat-spec.md & @31 P1 Grab):
 * 1. APERTURE TELEGRAPH (0.40s base + up to +0.35s Margit Hold-to-Delay):
 *    6 Seraph wings fold into a glowing crimson-gold Prism Cocoon while a razor-sharp
 *    3D perilous glint star flares at Mercer's claw. A curved optical-fiber preview arc
 *    paints to a wall-safe destination behind the target and HARD-LOCKS 0.12s before
 *    warp (fair human-like AI reaction window, zero input reading!). Holding GRAB shifts
 *    the aura Crimson -> Molten Gold, tugs fleeing healers gently via an inbound data
 *    tether, and breaks WorkLink timing memory (+15% dmg at full charge).
 * 2. SPEED-OF-LIGHT BLINK + 0.22s POISED HOVER BEAT (Total base windup: 0.62s):
 *    Mercer dissolves into emerald wireframe voxels, leaving a fading 6-wing Seraph
 *    wireframe ghost at his departure point, and warps behind the target (up to 15.5m —
 *    intercepting 1.70s Espresso Flask heals BEFORE the 0.85s heal tick!). Mercer hovers
 *    poised for 0.22s with a sharp final 0.10s white-gold Release Glint — catching early
 *    panic-rollers while letting calm veterans i-frame roll cleanly through the clasp!
 * 3. UNBLOCKABLE SINGULARITY CLASP (0.28s active linger):
 *    Pierces Greatshields & Parries (GUARD_BREAK), shatters Espresso Flasks mid-sip
 *    (HEAL_INTERCEPT: amber-emerald glass burst + 4.5s anti-heal static + +20% bonus),
 *    and awards +25% ROLL_CATCH bonus when catching the vulnerable tail of a dodge roll.
 * 4. WIREFRAME SUSPENSION CAGE SLAM (1.04s multi-beat cinematic grab -> 0.56s descent):
 *    Levitates victim 4.85m into the air inside a rotating multi-layer PrismVerse CAD
 *    wireframe icosahedron + counter-rotating octahedral gimbal + holographic scanline
 *    veil + orbiting segmented status ring. Player can STEER the slam target (+/- 3.6m)
 *    with WASD / Left Stick straight into the Kitchen GPU Oven, Exec Desk, Jacket Vault,
 *    or Boardroom Table for +20 ARCHITECTURAL RESTRUCTURING bonus + massive destruction!
 *    Compresses with high-voltage arcs -> hypersonic vertical drop pillar -> glowing
 *    Voronoi marble + emerald PCB circuit crater + 52 bouncing prism crystal shards!
 * 5. HONEST HIGH-RISK WHIFF (1.18s-1.28s punishable recovery):
 *    Empty PrismVerse wireframe cage snaps shut, glitches crimson-amber [404], shatters
 *    harmlessly, and Mercer vents wing coolant steam wide open for veteran punishes!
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
// TUNING CONSTANTS (Binding Spec: notes/soulslike-combat-spec.md Row 4 & Row 5)
// ============================================================================
/** Towards the new value over a few pictures, never in one step. */
const softTo = (u, target) => { u.value += (target - u.value) * 0.2; };

export const REORG_GRAB_TUNING = Object.freeze({
  // Timing (seconds @ 60Hz)
  apertureSec: 0.40,          // Pre-blink hexagonal wing cocoon + optical preview arc
  poisedHoverSec: 0.22,       // Post-blink eerie hover pause (catches instant panic-rollers!)
  windupSec: 0.62,            // apertureSec + poisedHoverSec (spec: 0.58-0.72s)
  maxHoldSec: 0.35,           // Margit hold-to-delay cap (shifts release 0.62s -> 0.97s)
  anchorLockBeforeBlink: 0.12,// Hard-lock blink destination 0.12s before warp (fair AI!)
  releaseGlintLeadSec: 0.10,  // Crisp final 0.10s release glint + snap cue
  activeSec: 0.28,            // Lingering singularity clasp window (spec: 0.28-0.32s)
  whiffRecoverySec: 1.18,     // Punishable whiff window (spec: 1.15-1.35s)
  whiffMaxHoldBonusSec: 0.10, // +0.10s vent recovery if whiffed at max hold (1.28s)

  // Connected Grab Cinematic Sequence (plays cleanly across active/grab_hold/recovery)
  suspendEndSec: 0.50,        // Levitate target 0 -> 4.65m inside rotating PrismVerse cage
  compressEndSec: 0.88,       // Rapid wireframe compression + floor impact reticle paint
  slamImpactSec: 1.04,        // Hypersonic vertical descent -> marble PCB crater impact!
  postSlamRecoverySec: 0.54,  // Cool wrist-flick descent recovery after slam

  // Spatial Geometry (meters)
  maxBlinkRange: 15.5,        // Reaches fleeing healers across most of the 18m arena
  behindOffset: 2.35,         // Distance behind target facing for blink arrival
  wallMargin: 1.35,           // Safe inset from ARENA_RADIUS (18.0 - 1.35 = 16.65m)
  claspForwardOffset: 1.50,   // Clasp center ahead of Mercer after blink
  claspBaseRadius: 1.25,      // Grab zone and its drawn ring (they are where his hands are now, so this size catches as often as before)
  claspChargeRadiusAdd: 0.35, // Max +0.35m radius at full hold charge
  hoverBlinkY: 1.18,          // Mercer's elevated seraph hover height after blink
  cageForwardDist: 3.45,      // Suspended cage offset ahead of Mercer (heroic tractor-beam clearance!)
  cageApexY: 4.75,            // Peak suspension altitude before hyper-slam
  maxSlamSteerDist: 3.6,      // Player WASD/Stick steering range during suspension!
  slamRadius: 5.4,            // Marble shockwave radius
  propWreckRadius: 6.4,       // Destructible furniture & GPU oven shock radius
  propWreckForce: 32.0,
  envWallBonusRadius: WORLD.ARENA_RADIUS - 2.6, // Slamming into perimeter glass wall
  envLandmarkRadius: 5.5,     // Slamming into Oven / Desk / Elevator / Boardroom
  holdTugMaxRange: 16.0,      // Inbound optical tether tug range while holding grab
  holdTugSpeed: 1.70,         // Subtle gravitational drag on fleeing/healing targets (m/s)

  // Damage & Resources (spec: 120-145 base command grab, Heat +18, Hitstop 0.115s)
  totalBaseDamage: 140,       // Base total damage (25 clasp + 20 compress + 95 slam = 140)
  captureDamage: 25,          // Initial clasp snap tick
  compressDamage: 20,         // Mid-air wireframe compression tick (non-lethal, >= 1 HP)
  slamBaseDamage: 95,         // Hyper-slam impact damage
  envSlamBonusDamage: 20,     // Bonus "ARCHITECTURAL RESTRUCTURING" for steering into furniture/wall!
  holdDamageBonusMax: 0.15,   // Up to +15% on full hold charge
  healInterceptBonus: 0.20,   // +20% bonus when shattering an Espresso Flask mid-sip!
  rollCatchBonus: 0.25,       // +25% bonus on Roll-Catch
  maxDamageMult: 1.45,        // Fair ceiling (~203 max before env bonus; <= 215 hard cap)
  hardDamageCap: 215,
  poiseDamageCapture: 50,
  poiseDamageSlam: 85,
  staminaDamage: 120,         // Obliterates shields/guards (unblockable!)
  slamKnockback: 7.4,
  antiHealDebuffSec: 4.5,     // "RESTRUCTURED" wireframe static interferes with quick re-heal
  hitstopCaptureSec: 0.115,
  hitstopHealInterceptSec: 0.135,
  hitstopSlamSec: 0.125,
  heatCost: 18,
  cooldownSec: 6.0,
});

const SAFE_ARENA_R = WORLD.ARENA_RADIUS - REORG_GRAB_TUNING.wallMargin;

// Arena landmarks for steerable Environmental Slam detection (from WORLD.ZONES)
const SLAM_LANDMARKS = Object.freeze([
  { id: 'kitchen_gpu_oven', label: 'GPU OVEN OVERLOAD', x: 15.5, z: 0 },
  { id: 'exec_desk', label: 'EXECUTIVE DESK SMASH', x: 0, z: -15.5 },
  { id: 'glass_elevator', label: 'ELEVATOR REJECTION', x: -16.5, z: 0 },
  { id: 'boardroom_table', label: 'BOARDROOM DISSOLVED', x: 0, z: 15.5 },
]);

// ============================================================================
// PURE DETERMINISTIC MATH HELPERS (ZERO GC / ZERO DOM)
// ============================================================================
function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function easeOutCubic(t) {
  const inv = 1 - clamp(t, 0, 1);
  return 1 - inv * inv * inv;
}

function easeInQuart(t) {
  const c = clamp(t, 0, 1);
  return c * c * c * c;
}

function clampToArena(x, z, maxR = SAFE_ARENA_R) {
  const distSq = x * x + z * z;
  if (distSq <= maxR * maxR) return { x, z, clamped: false };
  const inv = maxR / Math.sqrt(distSq);
  return { x: x * inv, z: z * inv, clamped: true };
}

function normalizeAngle(a) {
  let r = a;
  r = Number.isFinite(r) ? r - Math.PI * 2 * Math.round(r / (Math.PI * 2)) : 0;
  return r;
}

function rotateToward(current, target, maxStep) {
  const diff = normalizeAngle(target - current);
  if (Math.abs(diff) <= maxStep) return target;
  return normalizeAngle(current + Math.sign(diff) * maxStep);
}

/**
 * Checks whether the steered slam point hits a Penthouse zone landmark or glass wall.
 */
function detectEnvSlamLandmark(x, z) {
  const r = Math.hypot(x, z);
  for (let i = 0; i < SLAM_LANDMARKS.length; i++) {
    const lm = SLAM_LANDMARKS[i];
    if (Math.hypot(x - lm.x, z - lm.z) <= REORG_GRAB_TUNING.envLandmarkRadius) {
      return lm;
    }
  }
  if (r >= REORG_GRAB_TUNING.envWallBonusRadius) {
    return { id: 'perimeter_glass', label: 'CURTAIN-WALL SHATTER', x, z };
  }
  return null;
}

/**
 * Computes a clean, wall-safe blink destination behind the target employee.
 * If the employee's back is flush against the Penthouse perimeter glass, slides
 * gracefully along the rear flank arc (+58deg / -58deg) so Mercer never clips walls.
 */
function computeBlinkDestination(boss, target) {
  const bx = boss?.x ?? boss?.pos?.x ?? 0;
  const bz = boss?.z ?? boss?.pos?.z ?? 0;
  const byaw = boss?.yaw ?? boss?.facingYaw ?? 0;

  if (!target) {
    const fwdX = Math.sin(byaw);
    const fwdZ = Math.cos(byaw);
    const pt = clampToArena(bx + fwdX * 8.0, bz + fwdZ * 8.0);
    return { x: pt.x, z: pt.z, yaw: byaw, lookX: pt.x + fwdX * 2.0, lookZ: pt.z + fwdZ * 2.0 };
  }

  const tx = target.x ?? target.pos?.x ?? 0;
  const tz = target.z ?? target.pos?.z ?? 0;
  const tyaw = target.yaw ?? target.facingYaw ?? 0;
  const tFwdX = Math.sin(tyaw);
  const tFwdZ = Math.cos(tyaw);
  const behindDist = REORG_GRAB_TUNING.behindOffset;

  // Candidate 1: Directly behind target's facing
  let candX = tx - tFwdX * behindDist;
  let candZ = tz - tFwdZ * behindDist;

  // If behind spot hits perimeter glass, try rear-flank offsets (+/- 58 deg, +/- 88 deg)
  if (candX * candX + candZ * candZ > SAFE_ARENA_R * SAFE_ARENA_R) {
    const baseAngle = Math.atan2(-tFwdX, -tFwdZ);
    const offsets = [1.0, -1.0, 1.55, -1.55];
    let bestX = candX;
    let bestZ = candZ;
    let bestR2 = candX * candX + candZ * candZ;
    for (let i = 0; i < offsets.length; i++) {
      const a = baseAngle + offsets[i];
      const cx = tx + Math.sin(a) * behindDist;
      const cz = tz + Math.cos(a) * behindDist;
      const r2 = cx * cx + cz * cz;
      if (r2 < bestR2) {
        bestR2 = r2;
        bestX = cx;
        bestZ = cz;
      }
      if (r2 <= SAFE_ARENA_R * SAFE_ARENA_R) break;
    }
    candX = bestX;
    candZ = bestZ;
  }

  // Respect max blink range (15.5m) from Mercer's origin
  const dx = candX - bx;
  const dz = candZ - bz;
  const dist = Math.hypot(dx, dz);
  if (dist > REORG_GRAB_TUNING.maxBlinkRange) {
    const scale = REORG_GRAB_TUNING.maxBlinkRange / dist;
    candX = bx + dx * scale;
    candZ = bz + dz * scale;
  }

  const clamped = clampToArena(candX, candZ, SAFE_ARENA_R);
  const faceYaw = Math.atan2(tx - clamped.x, tz - clamped.z);
  return { x: clamped.x, z: clamped.z, yaw: faceYaw, lookX: tx, lookZ: tz };
}

/**
 * Resolves the target object across ALL engine callers (GameEngine, BossController,
 * P2Registry wrapAttackContext, and headless balance harnesses).
 */
function resolveTarget(ctx) {
  if (!ctx) return null;
  if (ctx.target && typeof ctx.target === 'object') return ctx.target;
  if (ctx.employee && typeof ctx.employee === 'object') return ctx.employee;
  const wc = ctx.worldContext;
  if (wc?.target && typeof wc.target === 'object') return wc.target;
  if (wc?.targetPos) {
    const bx = ctx.boss?.x ?? ctx.boss?.pos?.x ?? 0;
    const bz = ctx.boss?.z ?? ctx.boss?.pos?.z ?? 0;
    const tx = wc.targetPos.x ?? 0;
    const tz = wc.targetPos.z ?? 0;
    return {
      x: tx,
      y: wc.targetPos.y ?? 0,
      z: tz,
      vx: wc.targetVel?.x ?? 0,
      vz: wc.targetVel?.z ?? 0,
      yaw: Math.atan2(bx - tx, bz - tz),
      actionState: wc.targetState || 'IDLE',
      isHealing: wc.targetState === 'HEALING' || wc.targetState === 'heal',
      isBlocking: wc.targetState === 'BLOCKING' || wc.targetState === 'block',
      isParrying: wc.targetState === 'PARRY_WINDOW' || wc.targetState === 'parry',
      isInvulnerable: wc.targetState === 'DODGE_ROLL' || wc.targetState === 'roll',
    };
  }
  if (ctx.aim) {
    // The boss's own call only knows where the opponent stands (facing him): enough to blink behind them.
    const bx = ctx.boss?.x ?? ctx.boss?.pos?.x ?? 0;
    const bz = ctx.boss?.z ?? ctx.boss?.pos?.z ?? 0;
    return { x: ctx.aim.x, y: 0, z: ctx.aim.z, vx: 0, vz: 0, yaw: Math.atan2(bx - ctx.aim.x, bz - ctx.aim.z), aimOnly: true };
  }
  return null;
}

/**
 * The cage while it holds its victim: p = 0 (caught) to 1 (it hits the floor, and the engine deals the slam).
 * The picture and the victim's height both come from here, so they can't drift apart.
 */
function cagePose(p) {
  if (p < 0.48) {
    return { subStage: 'CAGE_SUSPEND', y: lerp(1.0, 4.6, easeOutCubic(p / 0.48)), scale: 1.32, stress: p * 0.5 };
  }
  if (p < 0.78) {
    const u = (p - 0.48) / 0.3;
    return { subStage: 'CAGE_COMPRESS', y: lerp(4.6, 5.1, u), scale: lerp(1.32, 0.72, u * u), stress: lerp(0.4, 1.0, u) };
  }
  const u = easeInQuart((p - 0.78) / 0.22);
  return { subStage: 'CAGE_SLAM', y: lerp(5.1, 0.2, u), scale: lerp(0.72, 0.92, u), stress: 1.0 };
}

/**
 * Safely retrieves or initializes per-attack-instance state bag on ctx.scratch / attackState.custom.
 * Works identically whether ctx.scratch is an Object, an Array, or omitted.
 */
function getInstanceState(ctx) {
  const host = ctx?.scratch || ctx?.custom || ctx?.boss?.activeAttack?.custom;
  if (host) {
    if (!host._reorg) host._reorg = createFreshInstanceState();
    return host._reorg;
  }
  return createFreshInstanceState();
}

function createFreshInstanceState() {
  return {
    subStage: 'APERTURE',
    origX: 0,
    origY: WORLD.BOSS_P2_HOVER_Y,
    origZ: 0,
    origYaw: 0,
    destX: 0,
    destZ: 0,
    destYaw: 0,
    anchorLocked: false,
    blinked: false,
    blinkedWithTarget: false,
    blinkTimeSec: 0,
    releaseGlintFired: false,
    claspSpawned: false,
    chargeRatio: 0,
    antiHealLock: false,

    // Roll-catch & outcome detection
    targetPrevAction: null,
    postRollTimer: 99,
    wasHealIntercept: false,
    wasGuardBreak: false,
    wasRollCatch: false,
    envLandmark: null,
    damageMult: 1.0,

    // Connected Wireframe Suspension Cage Slam state
    grabConnected: false,
    grabElapsed: 0,
    captureDealt: REORG_GRAB_TUNING.captureDamage,
    compressTickDone: false,
    compressDealt: 0,
    slamTriggered: false,
    slamFallbackChecked: false,
    hpBeforeSlam: 0,
    slamFinalDamage: REORG_GRAB_TUNING.slamBaseDamage,
    cageBaseX: 0,
    cageBaseZ: 0,
    cageX: 0,
    cageY: 0,
    cageZ: 0,
    cageScale: 1.0,
    cageRotY: 0,
    cageStress: 0.0,
    slamSteerX: 0,
    slamSteerZ: 0,
    whiffTriggered: false,
    whiffAge: 0,

    // Visual / Animation / AI Telemetry snapshots
    animHints: {
      wingFold: 0.85,
      wingFormation: 'cocoon',
      fanRpm: 1.9,
      hoverY: WORLD.BOSS_P2_HOVER_Y,
      clawGlow: 1.0,
      heatColor: '#FF2A4B',
      bossAlpha: 1.0,
      ventSteam: 0.0,
      poseId: 'p2_reorg_aperture',
    },
    aiTelegraph: {
      isGrab: true,
      isUnblockable: true,
      isParryable: false,
      isDelayed: true,
      canHealPunish: true,
      blinkDestX: 0,
      blinkDestZ: 0,
      anchorLocked: false,
      claspEtaSec: REORG_GRAB_TUNING.windupSec,
      dangerX: 0,
      dangerZ: 0,
      dangerRadius: REORG_GRAB_TUNING.claspBaseRadius,
      chargeRatio: 0,
    },
  };
}

function syncTelemetryToBoss(ctx, st) {
  const boss = ctx?.boss;
  if (!boss) return;

  ctx.setPoseHint?.({
    id: st.animHints.poseId,
    wingFormation: st.animHints.wingFormation,
    wingFold: st.animHints.wingFold,
    fanRpm: st.animHints.fanRpm,
    hoverY: st.animHints.hoverY,
    ventSteam: st.animHints.ventSteam,
    heatColor: st.animHints.heatColor,
    bossAlpha: st.animHints.bossAlpha,
  });

  const custom = boss.activeAttack?.custom;
  if (custom && typeof custom === 'object') {
    custom.animHints = st.animHints;
    custom.aiTelegraph = st.aiTelegraph;
    custom.reorgVisual = {
      subStage: st.subStage,
      elapsed: ctx.elapsed || 0,
      chargeRatio: st.chargeRatio,
      origX: st.origX,
      origY: st.origY,
      origZ: st.origZ,
      origYaw: st.origYaw,
      destX: st.destX,
      destZ: st.destZ,
      destYaw: st.destYaw,
      blinked: st.blinked,
      blinkAge: st.blinked ? Math.max(0, (ctx.elapsed || 0) - st.blinkTimeSec) : 0,
      releaseGlint: st.releaseGlintFired,
      grabConnected: st.grabConnected,
      grabElapsed: st.grabElapsed,
      cageX: st.cageX,
      cageY: st.cageY,
      cageZ: st.cageZ,
      cageScale: st.cageScale,
      cageRotY: st.cageRotY,
      cageStress: st.cageStress,
      whiffTriggered: st.whiffTriggered,
      whiffAge: st.whiffAge,
      wasHealIntercept: st.wasHealIntercept,
      wasGuardBreak: st.wasGuardBreak,
      wasRollCatch: st.wasRollCatch,
      envLandmarkId: st.envLandmark?.id || null,
      antiHealLock: st.antiHealLock,
      bossX: boss.x ?? boss.pos?.x ?? 0,
      bossY: boss.y ?? boss.pos?.y ?? WORLD.BOSS_P2_HOVER_Y,
      bossZ: boss.z ?? boss.pos?.z ?? 0,
      bossYaw: boss.yaw ?? boss.facingYaw ?? 0,
      targetX: ctx.target ? (ctx.target.x ?? ctx.target.pos?.x ?? st.destX) : st.destX,
      targetY: ctx.target ? (ctx.target.y ?? ctx.target.pos?.y ?? 0) : 0,
      targetZ: ctx.target ? (ctx.target.z ?? ctx.target.pos?.z ?? st.destZ) : st.destZ,
      wingFormation: st.animHints.wingFormation,
      fanRpm: st.animHints.fanRpm,
    };
  }
}

/** Safely releases a grabbed employee if the attack is staggered, feinted, or interrupted. */
function releaseGrabbedTargetSafely(ctx, st) {
  const target = ctx?.target;
  if (target && st.grabConnected && target.actionState === EMP_ACTION_STATE.GRABBED) {
    target.y = 0;
    target.vx = 0;
    target.vz = 0;
    target.actionState = EMP_ACTION_STATE.IDLE;
    target.isInvulnerable = false;
  }
  if (ctx?.boss) {
    ctx.boss.y = WORLD.BOSS_P2_HOVER_Y;
  }
}

// ============================================================================
// ATTACK DEFINITION (Canonical Pure 60Hz Sim + Registry & Controller Parity)
// ============================================================================
export const attack = {
  id: 'p2_reorg_grab',
  name: 'Overclock Singularity Grab',
  shortName: 'Singularity Grab',
  subtitle: 'REORG PROTOCOL // SPEED OF LIGHT',
  phase: 2,
  slot: 'EXEC_TAP',           // Canonical locked 6x2 P2_SLOTS enum (@38)
  charterSlot: 'slot5_tap',
  legacySlot: ATTACK_SLOTS.GRAB,
  category: 'grab',
  family: 'command_grab',
  shortDesc: 'Speed-of-light blink-behind unblockable grab -> steerable PrismVerse wireframe cage slam. Hold to delay & tug healers.',

  // Binding spec numbers (notes/soulslike-combat-spec.md Row 4)
  windupSec: REORG_GRAB_TUNING.windupSec,          // 0.62s base (0.40s aperture + 0.22s hover)
  activeSec: REORG_GRAB_TUNING.activeSec,          // 0.28s lingering clasp
  recoverySec: REORG_GRAB_TUNING.whiffRecoverySec, // 1.18s fair punishable whiff recovery
  grabDuration: REORG_GRAB_TUNING.slamImpactSec,   // 1.04s cage slam sequence (@19 parity)
  cooldownSec: REORG_GRAB_TUNING.cooldownSec,      // 6.0s anti-spam CD
  heatCost: REORG_GRAB_TUNING.heatCost,            // +18 Heat
  overclockGain: 18,
  overclockCost: 0,
  minRange: 0.0,
  maxRange: REORG_GRAB_TUNING.maxBlinkRange,       // 15.5m anti-heal reach
  idealRange: [3.5, 14.5],
  trackingSpeedMult: 0.55,

  // BossController (@19) scalar parity fields
  damage: REORG_GRAB_TUNING.totalBaseDamage,       // 140 base total
  poiseDamage: REORG_GRAB_TUNING.poiseDamageSlam,  // 85
  staminaDamage: REORG_GRAB_TUNING.staminaDamage,  // 120
  range: REORG_GRAB_TUNING.maxBlinkRange,
  radius: REORG_GRAB_TUNING.claspBaseRadius,
  hitstopTier: 'grab',
  shattersFlask: true,
  unblockable: true,
  unparryable: true,
  roomDestruction: 0.78,

  // Soulslike mechanics & WorkLink AI tags
  canFeint: true,
  isDelayedRollCatch: true,
  isAntiHeal: true,
  isGrab: true,
  isUnblockable: true,
  isParryable: false,
  hasHyperArmor: true,
  hyperArmor: 0.75,
  maxComboSteps: 1,
  holdMaxSec: REORG_GRAB_TUNING.maxHoldSec,        // Explicit top-level hold cap for GameEngine!
  holdWindow: {
    minSec: 0.0,
    maxSec: REORG_GRAB_TUNING.maxHoldSec,          // +0.00..0.35s Margit hold-delay
    trackRateRad: 2.2,
    bonusDamageMult: 1.0 + REORG_GRAB_TUNING.holdDamageBonusMax,
  },
  tags: ['grab', 'unblockable', 'anti_heal', 'blink', 'hold_delay', 'guard_break', 'cinematic_hit'],
  worklinkTags: ['grab', 'unblockable', 'anti_heal', 'blink', 'hold_delay', 'guard_break'],

  // Unblockable Crimson perilous telegraph
  telegraph: {
    shape: TELEGRAPH_SHAPE.CIRCLE,
    radius: REORG_GRAB_TUNING.claspBaseRadius,
    offsetForward: 0,
    followBoss: false,
    trackTarget: true,
    lockBeforeActiveSec: REORG_GRAB_TUNING.poisedHoverSec + REORG_GRAB_TUNING.anchorLockBeforeBlink,
    color: '#FF2A4B',
  },

  // Canonical declarative primary grab clasp hitbox (ensures getSimMetadata & auto-hitbox engines match spec!)
  hitboxes: [
    {
      shape: HITBOX_SHAPE.CYLINDER,
      radius: REORG_GRAB_TUNING.claspBaseRadius,
      height: 2.6,
      offsetForward: REORG_GRAB_TUNING.claspForwardOffset,
      offsetRight: 0,
      damage: REORG_GRAB_TUNING.captureDamage,
      staminaDamage: REORG_GRAB_TUNING.staminaDamage,
      poiseDamage: REORG_GRAB_TUNING.poiseDamageCapture,
      knockback: 0,
      damageType: DAMAGE_TYPE.GRAB,
      unblockable: true,
      isGrab: true,
      destroysProps: true,
      hitDelaySec: 0,
      durationSec: REORG_GRAB_TUNING.activeSec,
    },
    {
      // Declarative slam metadata entry (real world-pos slam hitbox is emitted cleanly at t=1.04s after connect)
      shape: HITBOX_SHAPE.CYLINDER,
      radius: REORG_GRAB_TUNING.slamRadius,
      height: 2.8,
      offsetForward: REORG_GRAB_TUNING.cageForwardDist,
      offsetRight: 0,
      damage: REORG_GRAB_TUNING.slamBaseDamage + REORG_GRAB_TUNING.compressDamage,
      staminaDamage: REORG_GRAB_TUNING.staminaDamage,
      poiseDamage: REORG_GRAB_TUNING.poiseDamageSlam,
      knockback: REORG_GRAB_TUNING.slamKnockback,
      damageType: DAMAGE_TYPE.GRAB,
      unblockable: true,
      isGrab: false,
      destroysProps: true,
      hitDelaySec: 99.0, // Never auto-fires on whiff; spawned dynamically at cage impact!
      durationSec: 0.10,
    },
  ],

  // Animation & Audio cues (canonical IDs from notes/audio-budget.md)
  animId: 'p2_reorg_grab',
  anim: 'p2_reorg_grab',
  voiceKey: 'jett_p2_reorg_grab',
  sfxWindup: 'boss_telegraph_grab',
  sfxActive: 'p2_06_reorg_blink',
  sfxImpact: 'p2_06_reorg_cage',

  // WorkLink learning & safe corporate satire metadata
  worklinkHints: {
    counterAdvice: 'Crimson cocoon means blink-behind grab — wait for the post-blink hover glint, then roll THROUGH him!',
    feintBaitLine: 'Wait—he held the warp aperture! He read my early roll!',
    healPunishLine: 'Do NOT drink espresso in neutral — he blinks at speed of light!',
    slamQuip: 'See? It just works.',
    envSlamQuip: 'Architectural restructuring complete.',
    whiffQuip: '404: Headcount not found.',
  },

  // --------------------------------------------------------------------------
  // 1. ON WINDUP START — Aperture Cocoon + Perilous Glint + Preview Arc
  // --------------------------------------------------------------------------
  onWindup(ctx) {
    const st = getInstanceState(ctx);
    const boss = ctx?.boss;
    const target = resolveTarget(ctx);
    if (!boss) return;

    Object.assign(st, createFreshInstanceState());
    st.origX = boss.x;
    st.origY = Math.max(boss.y || 0, WORLD.BOSS_P2_HOVER_Y);
    st.origZ = boss.z;
    st.origYaw = boss.yaw;

    const dest = computeBlinkDestination(boss, target);
    st.destX = dest.x;
    st.destZ = dest.z;
    st.destYaw = dest.yaw;

    if (target) {
      st.targetPrevAction = target.actionState;
      st.antiHealLock = Boolean(target.isHealing || target.actionState === EMP_ACTION_STATE.HEALING);
    }

    st.animHints.poseId = 'p2_reorg_aperture';
    st.animHints.wingFormation = 'cocoon';
    st.animHints.wingFold = 0.90;
    st.animHints.fanRpm = 2.1;
    st.animHints.hoverY = WORLD.BOSS_P2_HOVER_Y + 0.35;
    st.animHints.clawGlow = 1.0;
    st.animHints.heatColor = '#FF2A4B';

    const dangerX = st.destX + Math.sin(st.destYaw) * REORG_GRAB_TUNING.claspForwardOffset;
    const dangerZ = st.destZ + Math.cos(st.destYaw) * REORG_GRAB_TUNING.claspForwardOffset;
    st.aiTelegraph.blinkDestX = st.destX;
    st.aiTelegraph.blinkDestZ = st.destZ;
    st.aiTelegraph.dangerX = dangerX;
    st.aiTelegraph.dangerZ = dangerZ;
    st.aiTelegraph.claspEtaSec = REORG_GRAB_TUNING.windupSec;

    ctx.emitSfx?.('boss_telegraph_grab', { x: boss.x, y: boss.y + 1.5, z: boss.z, volume: 1.0 });
    ctx.publishAiTelegraph?.({
      shape: TELEGRAPH_SHAPE.CIRCLE,
      x: dangerX,
      z: dangerZ,
      yaw: st.destYaw,
      radius: REORG_GRAB_TUNING.claspBaseRadius,
      impactIn: REORG_GRAB_TUNING.windupSec,
      color: '#FF2A4B',
      isDelayed: true,
    });
    ctx.emitVfx?.('telegraph', {
      shape: 'circle',
      style: 'grab',
      pos: { x: dangerX, y: 0.04, z: dangerZ },
      radius: REORG_GRAB_TUNING.claspBaseRadius,
      duration: REORG_GRAB_TUNING.windupSec,
      color: '#FF2A4B',
    });

    syncTelemetryToBoss(ctx, st);
  },

  // --------------------------------------------------------------------------
  // 2. ON TICK (60 Hz) — Tracks Hold-Delay, Executes Blink, Drives Cage Slam
  // --------------------------------------------------------------------------
  onTick(ctx) {
    const st = getInstanceState(ctx);
    const boss = ctx?.boss;
    const target = resolveTarget(ctx);
    const dt = ctx?.dt ?? 1 / 60;
    if (!boss || st.landed) return;

    const elapsed = ctx.elapsed || 0;
    const rawHold = Math.max(0, ctx.delayHeldSec ?? ctx.input?.holdDuration ?? 0);
    const clampedHold = clamp(rawHold, 0, REORG_GRAB_TUNING.maxHoldSec);
    st.chargeRatio = clampedHold / REORG_GRAB_TUNING.maxHoldSec;

    // Guard against stagger/death interruption while holding target mid-air
    if (
      boss.actionState === BOSS_ACTION_STATE.STAGGERED ||
      boss.actionState === BOSS_ACTION_STATE.DEAD ||
      boss.state === 'STAGGERED' ||
      boss.state === 'DEFEATED'
    ) {
      releaseGrabbedTargetSafely(ctx, st);
      return;
    }

    // Track whether target JUST exited dodge roll i-frames (true Roll-Catch detection!)
    if (target) {
      const curAction = target.actionState;
      if (st.targetPrevAction === EMP_ACTION_STATE.DODGE_ROLL && curAction !== EMP_ACTION_STATE.DODGE_ROLL) {
        st.postRollTimer = 0.0;
      } else if (curAction === EMP_ACTION_STATE.DODGE_ROLL && !target.isInvulnerable) {
        st.postRollTimer = 0.0;
      } else {
        st.postRollTimer += dt;
      }
      st.targetPrevAction = curAction;
    }

    const effectiveWindup = REORG_GRAB_TUNING.windupSec + clampedHold;
    const blinkAtSec = REORG_GRAB_TUNING.apertureSec + clampedHold;
    const lockAtSec = Math.max(0.18, blinkAtSec - REORG_GRAB_TUNING.anchorLockBeforeBlink);

    // ------------------------------------------------------------------------
    // BRANCH 1: CONNECTED GRAB -> 3-BEAT STEERABLE WIREFRAME CAGE SLAM!
    // ------------------------------------------------------------------------
    if (st.grabConnected) {
      st.grabElapsed += dt;
      const g = st.grabElapsed;

      if (target && !st.slamTriggered) {
        target.actionState = EMP_ACTION_STATE.GRABBED;
        target.isInvulnerable = false;
        target.vx = 0;
        target.vz = 0;
      }

      // Steer slam target (+/- 3.6m) using move input OR boss velocity during suspension!
      if (!st.slamTriggered && g < REORG_GRAB_TUNING.compressEndSec) {
        const steerSpeed = 6.5;
        let inX = ctx.input?.moveX || 0;
        let inZ = ctx.input?.moveZ || 0;
        if (Math.hypot(inX, inZ) < 0.15) {
          const vMag = Math.hypot(boss.vx || 0, boss.vz || 0);
          if (vMag > 0.25) {
            inX = boss.vx / vMag;
            inZ = boss.vz / vMag;
          }
        }
        const inLen = Math.hypot(inX, inZ);
        if (inLen > 0.15) {
          st.slamSteerX += (inX / inLen) * steerSpeed * dt;
          st.slamSteerZ += (inZ / inLen) * steerSpeed * dt;
          const steerLen = Math.hypot(st.slamSteerX, st.slamSteerZ);
          if (steerLen > REORG_GRAB_TUNING.maxSlamSteerDist) {
            const s = REORG_GRAB_TUNING.maxSlamSteerDist / steerLen;
            st.slamSteerX *= s;
            st.slamSteerZ *= s;
          }
        }
        boss.vx *= 0.85;
        boss.vz *= 0.85;
      }

      const desiredCage = clampToArena(
        st.cageBaseX + st.slamSteerX,
        st.cageBaseZ + st.slamSteerZ,
        SAFE_ARENA_R - 0.35
      );
      st.cageX = lerp(st.cageX, desiredCage.x, clamp(dt * 12, 0, 1));
      st.cageZ = lerp(st.cageZ, desiredCage.z, clamp(dt * 12, 0, 1));

      // Keep Mercer facing the suspended wireframe cage
      boss.yaw = rotateToward(boss.yaw, Math.atan2(st.cageX - boss.x, st.cageZ - boss.z), 10.0 * dt);

      // Sub-beat 4A: CAGE_SUSPEND (0.00s -> 0.50s)
      if (g < REORG_GRAB_TUNING.suspendEndSec) {
        st.subStage = 'CAGE_SUSPEND';
        const u = easeOutCubic(g / REORG_GRAB_TUNING.suspendEndSec);
        st.cageY = lerp(0.95, REORG_GRAB_TUNING.cageApexY - 0.25, u);
        st.cageScale = lerp(1.42, 1.28, u);
        st.cageRotY += (2.8 + u * 3.8) * dt;
        st.cageStress = u * 0.35;

        const nextHover = lerp(boss.y, REORG_GRAB_TUNING.hoverBlinkY + 0.45, clamp(dt * 8, 0, 1));
        ctx.setBossHoverY ? ctx.setBossHoverY(nextHover) : (boss.y = nextHover);
        st.animHints.poseId = 'p2_reorg_lift';
        st.animHints.wingFormation = 'hex_halo';
        st.animHints.wingFold = 0.05;
        st.animHints.fanRpm = 6.2;
        st.animHints.hoverY = boss.y;
        st.animHints.heatColor = '#4CFF1A';

        if (target) {
          target.x = st.cageX;
          target.y = Math.max(0, st.cageY - 0.90);
          target.z = st.cageZ;
          target.yaw = normalizeAngle((target.yaw || 0) + 3.4 * dt);
        }
      }
      // Sub-beat 4B: CAGE_COMPRESS (0.50s -> 0.88s)
      else if (g < REORG_GRAB_TUNING.compressEndSec) {
        st.subStage = 'CAGE_COMPRESS';
        const u = clamp(
          (g - REORG_GRAB_TUNING.suspendEndSec) /
            (REORG_GRAB_TUNING.compressEndSec - REORG_GRAB_TUNING.suspendEndSec),
          0,
          1
        );
        st.cageY = lerp(REORG_GRAB_TUNING.cageApexY - 0.25, REORG_GRAB_TUNING.cageApexY + 0.35, u);
        st.cageScale = lerp(1.28, 0.70, u * u);
        st.cageRotY += (6.8 + u * 11.5) * dt;
        st.cageStress = lerp(0.35, 1.0, u);

        const nextHover = lerp(boss.y, REORG_GRAB_TUNING.hoverBlinkY + 0.78, clamp(dt * 8, 0, 1));
        ctx.setBossHoverY ? ctx.setBossHoverY(nextHover) : (boss.y = nextHover);
        st.animHints.poseId = 'p2_reorg_compress';
        st.animHints.wingFormation = 'hex_halo';
        st.animHints.wingFold = lerp(0.05, 0.38, u);
        st.animHints.fanRpm = 7.4;
        st.animHints.hoverY = boss.y;
        st.animHints.heatColor = u > 0.65 ? '#FF2A4B' : '#FFC845';

        // Mid-air compression tick (never lethal so final Hyper-Slam ALWAYS delivers the KO!)
        if (!st.compressTickDone && g >= 0.64) {
          st.compressTickDone = true;
          ctx.addCameraTrauma?.(0.28, 2.2);
          ctx.emitVfx?.('shockwave', {
            pos: { x: st.cageX, y: st.cageY, z: st.cageZ },
            color: '#FFC845',
            meta: { radius: 3.4, duration: 0.3, dome: true },
          });
          ctx.spawnTelegraph?.({
            shape: TELEGRAPH_SHAPE.TRIANGLE,
            x: st.cageX,
            z: st.cageZ,
            yaw: boss.yaw,
            radius: REORG_GRAB_TUNING.slamRadius,
            duration: REORG_GRAB_TUNING.slamImpactSec - g + 0.05,
            color: '#FFC845',
          });
          if (target && target.hp > 1) {
            const compDmg = Math.round(REORG_GRAB_TUNING.compressDamage * st.damageMult);
            const applied = Math.min(target.hp - 1, compDmg);
            target.hp -= applied;
            st.compressDealt = applied;
          }
        }

        if (target) {
          target.x = st.cageX;
          target.y = Math.max(0, st.cageY - 0.90);
          target.z = st.cageZ;
          target.yaw = normalizeAngle((target.yaw || 0) + 9.8 * dt);
        }
      }
      // Sub-beat 4C: CAGE_SLAM (0.88s -> 1.04s) — Hypersonic vertical descent!
      else if (g < REORG_GRAB_TUNING.slamImpactSec) {
        st.subStage = 'CAGE_SLAM';
        const u = easeInQuart(
          (g - REORG_GRAB_TUNING.compressEndSec) /
            (REORG_GRAB_TUNING.slamImpactSec - REORG_GRAB_TUNING.compressEndSec)
        );
        st.cageY = lerp(REORG_GRAB_TUNING.cageApexY + 0.35, 0.22, u);
        st.cageScale = lerp(0.70, 0.90, u);
        st.cageRotY += 16.5 * dt;
        st.cageStress = 1.0;

        const nextHover = lerp(boss.y, WORLD.BOSS_P2_HOVER_Y + 0.25, clamp(dt * 14, 0, 1));
        ctx.setBossHoverY ? ctx.setBossHoverY(nextHover) : (boss.y = nextHover);
        st.animHints.poseId = 'p2_reorg_slam_down';
        st.animHints.wingFormation = 'x_flare';
        st.animHints.wingFold = 0.0;
        st.animHints.fanRpm = 8.0;
        st.animHints.hoverY = boss.y;
        st.animHints.heatColor = '#FF2A4B';

        if (target) {
          target.x = st.cageX;
          target.y = Math.max(0, st.cageY - 0.22);
          target.z = st.cageZ;
        }
      }
      // Sub-beat 4D: IMPACT FRAME (g >= 1.04s) -> POST_SLAM cool descent recovery!
      else {
        st.subStage = 'POST_SLAM';
        if (!st.slamTriggered) {
          st.slamTriggered = true;
          st.cageY = 0.05;
          st.cageScale = 2.2;

          // Check steerable Environmental Landmark Slam ("ARCHITECTURAL RESTRUCTURING"!)
          st.envLandmark = detectEnvSlamLandmark(st.cageX, st.cageZ);
          const envBonus = st.envLandmark ? REORG_GRAB_TUNING.envSlamBonusDamage : 0;

          // Compute exact final slam damage (total strictly balanced <= hardDamageCap!)
          const desiredTotal = Math.min(
            REORG_GRAB_TUNING.hardDamageCap,
            Math.round(REORG_GRAB_TUNING.totalBaseDamage * st.damageMult) + envBonus
          );
          const alreadyDealt = st.captureDealt + st.compressDealt;
          st.slamFinalDamage = Math.max(60, desiredTotal - alreadyDealt);

          if (target) {
            st.hpBeforeSlam = target.hp;
            target.x = st.cageX;
            target.y = 0;
            target.z = st.cageZ;
            target.isInvulnerable = false;
            target.actionState = EMP_ACTION_STATE.HITSTUN;
            target.stateTimer = 0.68;

            const outDx = st.cageX - boss.x;
            const outDz = st.cageZ - boss.z;
            const outLen = Math.hypot(outDx, outDz) || 1;
            target.vx = (outDx / outLen) * REORG_GRAB_TUNING.slamKnockback;
            target.vz = (outDz / outLen) * REORG_GRAB_TUNING.slamKnockback;

            // Apply 4.5s "RESTRUCTURED" anti-heal interference debuff
            ctx.applyTargetDebuff?.('anti_heal', REORG_GRAB_TUNING.antiHealDebuffSec, 0.0);
            if (target.aiMemory && typeof target.aiMemory === 'object') {
              target.aiMemory.antiHealTimer = Math.max(
                Number(target.aiMemory.antiHealTimer || 0),
                REORG_GRAB_TUNING.antiHealDebuffSec
              );
              target.aiMemory.restructuredUntil = elapsed + REORG_GRAB_TUNING.antiHealDebuffSec;
            }
          }

          if (boss.activeAttack?.hitTargets && typeof boss.activeAttack.hitTargets.clear === 'function') {
            boss.activeAttack.hitTargets.clear();
          }

          // Spawn authoritative Slam Shockwave Hitbox
          ctx.spawnHitbox?.({
            shape: HITBOX_SHAPE.CYLINDER,
            x: st.cageX,
            y: 0,
            z: st.cageZ,
            yaw: boss.yaw,
            radius: REORG_GRAB_TUNING.slamRadius,
            height: 2.8,
            offsetForward: 0,
            offsetRight: 0,
            damage: st.slamFinalDamage,
            staminaDamage: REORG_GRAB_TUNING.staminaDamage,
            poiseDamage: REORG_GRAB_TUNING.poiseDamageSlam,
            knockback: REORG_GRAB_TUNING.slamKnockback,
            damageType: DAMAGE_TYPE.GRAB,
            unblockable: true,
            isGrab: false,
            destroysProps: true,
            hitDelaySec: 0,
            durationSec: 0.10,
          });

          // Wreck nearby penthouse furniture — extra force if steered into Oven/Desk/Table!
          const wreckForce = st.envLandmark
            ? REORG_GRAB_TUNING.propWreckForce * 1.4
            : REORG_GRAB_TUNING.propWreckForce;
          (ctx.impulseProps || ctx.wreckPropsInRadius)?.(
            st.cageX,
            st.cageZ,
            REORG_GRAB_TUNING.propWreckRadius,
            wreckForce
          );

          // Triple-A audiovisual punch (uses canonical vfx.js cues + audio-budget.md SFX!)
          ctx.emitEvent?.('boss:grab:slam', {
            attackId: attack.id,
            damage: st.slamFinalDamage,
            boss,
            employee: target,
            envLandmark: st.envLandmark?.id || null,
          });
          ctx.addCameraTrauma?.(st.envLandmark ? 1.0 : 0.92, 6.5);
          ctx.requestBroadcastShot?.('grab_slam_impact', {
            x: st.cageX,
            z: st.cageZ,
            envLandmark: st.envLandmark?.id || null,
          });
          ctx.emitSfx?.('env_marble_crack', { x: st.cageX, y: 0, z: st.cageZ, volume: 1.0 });
          ctx.emitSfx?.('boss_hitstop_crunch', { x: st.cageX, y: 0.5, z: st.cageZ, volume: 0.95 });
          ctx.emitSfx?.('env_glass_shatter', { x: st.cageX, y: 0.4, z: st.cageZ, volume: 0.78 });
          ctx.emitVfx?.('grab_slam', {
            pos: { x: st.cageX, y: 0.15, z: st.cageZ },
            scale: st.envLandmark ? 1.35 : 1.1,
            color: '#4CFF1A',
            meta: {
              radius: REORG_GRAB_TUNING.slamRadius,
              wasHealIntercept: st.wasHealIntercept,
              wasGuardBreak: st.wasGuardBreak,
              wasRollCatch: st.wasRollCatch,
              envLandmark: st.envLandmark?.label || null,
            },
          });
          ctx.emitVfx?.('shockwave', {
            pos: { x: st.cageX, y: 0.1, z: st.cageZ },
            color: st.envLandmark ? '#FFC845' : '#4CFF1A',
            meta: { radius: REORG_GRAB_TUNING.slamRadius * 1.15, duration: 0.52, dome: true },
          });
        } else if (!st.slamFallbackChecked && g >= REORG_GRAB_TUNING.slamImpactSec + 0.05) {
          // Exact-once damage guarantee across lightweight headless harnesses
          st.slamFallbackChecked = true;
          if (target && target.hp === st.hpBeforeSlam && target.hp > 0) {
            target.hp = Math.max(0, target.hp - st.slamFinalDamage);
          }
        }

        const nextHover = lerp(boss.y, WORLD.BOSS_P2_HOVER_Y, clamp(dt * 5.5, 0, 1));
        ctx.setBossHoverY ? ctx.setBossHoverY(nextHover) : (boss.y = nextHover);
        st.animHints.poseId = 'p2_reorg_post_slam';
        st.animHints.wingFormation = 'normal';
        st.animHints.wingFold = 0.22;
        st.animHints.fanRpm = 2.0;
        st.animHints.hoverY = boss.y;
        st.animHints.ventSteam = 0.35;
        st.animHints.heatColor = '#4CFF1A';
      }

      syncTelemetryToBoss(ctx, st);
      return;
    }

    // ------------------------------------------------------------------------
    // BRANCH 2: PRE-BLINK APERTURE COCOON + HOLD-TO-DELAY + GRAVITY TUG
    // ------------------------------------------------------------------------
    if (!st.blinked) {
      st.subStage = 'APERTURE';

      if (!st.anchorLocked) {
        const dest = computeBlinkDestination(boss, target);
        st.destX = dest.x;
        st.destZ = dest.z;
        st.destYaw = dest.yaw;

        if (target) {
          const faceTarget = Math.atan2(target.x - boss.x, target.z - boss.z);
          boss.yaw = rotateToward(boss.yaw, faceTarget, 3.2 * dt);
          if (target.isHealing || target.actionState === EMP_ACTION_STATE.HEALING) {
            st.antiHealLock = true;
          }
        }

        // Subtle inbound optical data-tether tug while holding GRAB (punishes sloppy neutral retreats!)
        if (target && !target.aimOnly && clampedHold > 0.06 && !target.isInvulnerable) {
          const toBossX = boss.x - target.x;
          const toBossZ = boss.z - target.z;
          const dist = Math.hypot(toBossX, toBossZ);
          if (dist > 2.8 && dist <= REORG_GRAB_TUNING.holdTugMaxRange) {
            const isFleeingOrHealing =
              target.isHealing ||
              target.actionState === EMP_ACTION_STATE.HEALING ||
              target.actionState === EMP_ACTION_STATE.HEAL_RETREAT;
            const tugScale = isFleeingOrHealing ? 1.0 : 0.45;
            const pullSpeed = REORG_GRAB_TUNING.holdTugSpeed * tugScale * (0.4 + 0.6 * st.chargeRatio);
            if (typeof ctx.applyTargetForce === 'function') {
              ctx.applyTargetForce((toBossX / dist) * pullSpeed * 3.0, (toBossZ / dist) * pullSpeed * 3.0, 4.0);
            }
            const pulled = clampToArena(
              target.x + (toBossX / dist) * pullSpeed * dt,
              target.z + (toBossZ / dist) * pullSpeed * dt,
              SAFE_ARENA_R
            );
            target.x = pulled.x;
            target.z = pulled.z;
          }
        }

        // Fair hard-lock before blink!
        if (elapsed >= lockAtSec) {
          st.anchorLocked = true;
          const claspX = st.destX + Math.sin(st.destYaw) * REORG_GRAB_TUNING.claspForwardOffset;
          const claspZ = st.destZ + Math.cos(st.destYaw) * REORG_GRAB_TUNING.claspForwardOffset;
          ctx.publishAiTelegraph?.({
            shape: TELEGRAPH_SHAPE.CIRCLE,
            x: claspX,
            z: claspZ,
            yaw: st.destYaw,
            radius: REORG_GRAB_TUNING.claspBaseRadius + st.chargeRatio * REORG_GRAB_TUNING.claspChargeRadiusAdd,
            impactIn: Math.max(0.12, effectiveWindup - elapsed),
            color: st.chargeRatio > 0.45 ? '#FFC845' : '#FF2A4B',
            isDelayed: st.chargeRatio > 0.1,
          });
        }
      }

      const apProgress = clamp(elapsed / Math.max(0.1, blinkAtSec), 0, 1);
      const nextHover = lerp(boss.y, WORLD.BOSS_P2_HOVER_Y + 0.45 + st.chargeRatio * 0.25, clamp(dt * 8, 0, 1));
      ctx.setBossHoverY ? ctx.setBossHoverY(nextHover) : (boss.y = nextHover);
      st.animHints.poseId = 'p2_reorg_aperture';
      st.animHints.wingFormation = 'cocoon';
      st.animHints.wingFold = lerp(0.75, 0.98, apProgress);
      st.animHints.fanRpm = 3.0 + st.chargeRatio * 2.5;
      st.animHints.hoverY = boss.y;
      st.animHints.bossAlpha = apProgress > 0.82 ? lerp(1.0, 0.22, (apProgress - 0.82) / 0.18) : 1.0;
      st.animHints.heatColor = st.chargeRatio > 0.45 ? '#FFC845' : '#FF2A4B';

      // Execute SPEED-OF-LIGHT BLINK at blinkAtSec!
      if (elapsed >= blinkAtSec) {
        st.blinked = true;
        st.blinkedWithTarget = Boolean(target && !target.aimOnly);
        st.blinkTimeSec = elapsed;
        st.subStage = 'BLINK_HOVER';
        st.origX = boss.x;
        st.origY = boss.y;
        st.origZ = boss.z;
        st.origYaw = boss.yaw;

        const targetYaw = target ? Math.atan2(target.x - st.destX, target.z - st.destZ) : st.destYaw;
        if (typeof ctx.blinkBossTo === 'function') {
          ctx.blinkBossTo(st.destX, st.destZ, targetYaw);
          ctx.setBossHoverY?.(REORG_GRAB_TUNING.hoverBlinkY);
        } else if (typeof ctx.blinkBoss === 'function') {
          ctx.blinkBoss(st.destX, st.destZ, targetYaw, REORG_GRAB_TUNING.hoverBlinkY);
        } else {
          boss.x = st.destX;
          boss.z = st.destZ;
          boss.y = REORG_GRAB_TUNING.hoverBlinkY;
          boss.vx = 0;
          boss.vz = 0;
          boss.yaw = targetYaw;
        }

        ctx.emitSfx?.('p2_06_reorg_blink', { x: boss.x, y: boss.y, z: boss.z, volume: 1.0 });
        ctx.addCameraTrauma?.(0.24, 3.5);
      }

      st.aiTelegraph.blinkDestX = st.destX;
      st.aiTelegraph.blinkDestZ = st.destZ;
      st.aiTelegraph.anchorLocked = st.anchorLocked;
      st.aiTelegraph.claspEtaSec = Math.max(0, effectiveWindup - elapsed);
      st.aiTelegraph.dangerX = st.destX + Math.sin(st.destYaw) * REORG_GRAB_TUNING.claspForwardOffset;
      st.aiTelegraph.dangerZ = st.destZ + Math.cos(st.destYaw) * REORG_GRAB_TUNING.claspForwardOffset;
      st.aiTelegraph.dangerRadius =
        REORG_GRAB_TUNING.claspBaseRadius + st.chargeRatio * REORG_GRAB_TUNING.claspChargeRadiusAdd;
      st.aiTelegraph.chargeRatio = st.chargeRatio;

      syncTelemetryToBoss(ctx, st);
      return;
    }

    // ------------------------------------------------------------------------
    // BRANCH 3: POST-BLINK POISED HOVER BEAT (0.22s ROLL-CATCH SIGNATURE!)
    // ------------------------------------------------------------------------
    if (!st.claspSpawned) {
      st.subStage = 'BLINK_HOVER';
      const timeToClasp = Math.max(0, effectiveWindup - elapsed);

      if (target && timeToClasp > REORG_GRAB_TUNING.releaseGlintLeadSec) {
        const desiredYaw = Math.atan2(target.x - boss.x, target.z - boss.z);
        boss.yaw = rotateToward(boss.yaw, desiredYaw, 2.2 * dt);
      }

      // Final 0.10s Release Glint cue (Spec Section 3: 3-Stage Telegraph Grammar!)
      if (!st.releaseGlintFired && timeToClasp <= REORG_GRAB_TUNING.releaseGlintLeadSec) {
        st.releaseGlintFired = true;
        ctx.emitVfx?.('hit', {
          pos: {
            x: boss.x + Math.sin(boss.yaw) * 1.1,
            y: boss.y + 1.65,
            z: boss.z + Math.cos(boss.yaw) * 1.1,
          },
          color: '#FFC845',
          scale: 0.75,
        });
      }

      st.animHints.poseId = 'p2_reorg_poised_claw';
      st.animHints.wingFormation = 'x_flare';
      st.animHints.wingFold = 0.18;
      st.animHints.fanRpm = 5.4;
      st.animHints.hoverY = REORG_GRAB_TUNING.hoverBlinkY;
      st.animHints.bossAlpha = 1.0;
      st.animHints.clawGlow = st.releaseGlintFired ? 2.4 : 1.4;
      st.animHints.heatColor = st.releaseGlintFired ? '#FFF3C4' : '#FF2A4B';

      st.aiTelegraph.anchorLocked = true;
      st.aiTelegraph.claspEtaSec = timeToClasp;
      st.aiTelegraph.dangerX = boss.x + Math.sin(boss.yaw) * REORG_GRAB_TUNING.claspForwardOffset;
      st.aiTelegraph.dangerZ = boss.z + Math.cos(boss.yaw) * REORG_GRAB_TUNING.claspForwardOffset;

      syncTelemetryToBoss(ctx, st);
      return;
    }

    // ------------------------------------------------------------------------
    // BRANCH 4: ACTIVE CLASP WINDOW / HONEST WHIFF GLITCH RECOVERY
    // ------------------------------------------------------------------------
    if (st.whiffTriggered) {
      st.subStage = 'WHIFF_GLITCH';
      st.whiffAge += dt;
      const nextHover = lerp(boss.y, WORLD.BOSS_P2_HOVER_Y, clamp(dt * 4.2, 0, 1));
      ctx.setBossHoverY ? ctx.setBossHoverY(nextHover) : (boss.y = nextHover);
      st.animHints.poseId = 'p2_reorg_whiff_vent';
      st.animHints.wingFormation = 'normal';
      st.animHints.wingFold = 0.0;
      st.animHints.fanRpm = 1.1;
      st.animHints.hoverY = boss.y;
      st.animHints.ventSteam = Math.max(0, 1.0 - st.whiffAge / REORG_GRAB_TUNING.whiffRecoverySec);
      st.animHints.clawGlow = 0.15;
      st.animHints.heatColor = '#FF5A1F';
    } else {
      st.subStage = 'CLASP';
      st.animHints.poseId = 'p2_reorg_clasp';
      st.animHints.wingFormation = 'x_flare';
      st.animHints.wingFold = 0.42;
      st.animHints.fanRpm = 6.0;
    }

    syncTelemetryToBoss(ctx, st);
  },

  // --------------------------------------------------------------------------
  // 3. ON ACTIVE — Unblockable Lingering Singularity Clasp Hitbox (0.28s)
  // --------------------------------------------------------------------------
  onActive(ctx) {
    const st = getInstanceState(ctx);
    const boss = ctx?.boss;
    const target = resolveTarget(ctx);
    if (!boss) return;

    // One jump: he closes his hands where he has been hovering since the blink.
    if (!st.blinked) {
      st.origX = boss.x ?? boss.pos?.x ?? 0;
      st.origY = boss.y ?? boss.pos?.y ?? WORLD.BOSS_P2_HOVER_Y;
      st.origZ = boss.z ?? boss.pos?.z ?? 0;
      st.origYaw = boss.yaw ?? boss.facingYaw ?? 0;
      const dest = computeBlinkDestination(boss, target);
      st.destX = dest.x;
      st.destZ = dest.z;
      st.destYaw = dest.yaw;
      if (typeof ctx.blinkBossTo === 'function') {
        ctx.blinkBossTo(dest.x, dest.z, dest.yaw);
        ctx.setBossHoverY?.(REORG_GRAB_TUNING.hoverBlinkY);
      } else if (typeof ctx.blinkBoss === 'function') {
        ctx.blinkBoss(dest.x, dest.z, dest.yaw, REORG_GRAB_TUNING.hoverBlinkY);
      } else {
        boss.x = dest.x;
        boss.z = dest.z;
        boss.y = REORG_GRAB_TUNING.hoverBlinkY;
        boss.yaw = dest.yaw;
      }
      st.blinked = true;
      st.blinkedWithTarget = Boolean(target);
      st.blinkTimeSec = ctx.elapsed || 0;
    }

    st.claspSpawned = true;
    st.subStage = 'CLASP';

    const claspRadius =
      REORG_GRAB_TUNING.claspBaseRadius + st.chargeRatio * REORG_GRAB_TUNING.claspChargeRadiusAdd;
    const claspX = boss.x + Math.sin(boss.yaw) * REORG_GRAB_TUNING.claspForwardOffset;
    const claspZ = boss.z + Math.cos(boss.yaw) * REORG_GRAB_TUNING.claspForwardOffset;

    ctx.emitSfx?.('p2_06_reorg_cage', { x: claspX, y: boss.y + 0.8, z: claspZ, volume: 0.9 });

    // Avoid duplicate clasp if engine already auto-spawned hitboxes[0] this tick
    const autoSpawnedZero = Boolean(boss.activeAttack?.spawnedHitboxIdx?.has?.(0));
    if (!autoSpawnedZero) {
      const claspSpec = {
        shape: HITBOX_SHAPE.CYLINDER,
        x: claspX,
        y: 0,
        z: claspZ,
        yaw: boss.yaw,
        range: claspRadius + REORG_GRAB_TUNING.claspForwardOffset,
        angle: Math.PI * 0.85,
        radius: claspRadius,
        height: 2.6,
        offsetForward: REORG_GRAB_TUNING.claspForwardOffset,
        offsetRight: 0,
        damage: REORG_GRAB_TUNING.captureDamage,
        slamDamage: Math.round(REORG_GRAB_TUNING.totalBaseDamage * (1 + st.chargeRatio * REORG_GRAB_TUNING.holdDamageBonusMax)),
        holdSec: REORG_GRAB_TUNING.slamImpactSec,
        staminaDamage: REORG_GRAB_TUNING.staminaDamage,
        poiseDamage: REORG_GRAB_TUNING.poiseDamageCapture,
        knockback: 0,
        damageType: DAMAGE_TYPE.GRAB,
        unblockable: true,
        isGrab: true,
        destroysProps: true,
        hitDelaySec: 0,
        durationSec: REORG_GRAB_TUNING.activeSec,
      };
      if (typeof ctx.tryGrabTarget === 'function') {
        const caughtNow = ctx.tryGrabTarget(claspSpec);
        if (caughtNow) {
          boss.activeAttack?.spawnedHitboxIdx?.add?.(0);
        }
      } else {
        ctx.spawnHitbox?.(claspSpec);
      }
    }

    syncTelemetryToBoss(ctx, st);
  },

  // --------------------------------------------------------------------------
  // 4. ON HIT — Locks Victim into Steerable PrismVerse Wireframe Cage!
  // --------------------------------------------------------------------------
  onHit(ctx, hitResult = {}) {
    const st = getInstanceState(ctx);
    const { boss, target } = ctx;
    if (!boss || st.grabConnected) return;

    st.grabConnected = true;
    st.grabElapsed = 0.0;
    st.subStage = 'CAGE_SUSPEND';
    st.captureDealt = Number(hitResult?.damage ?? REORG_GRAB_TUNING.captureDamage);

    const wasHealing = Boolean(
      target &&
        (target.isHealing ||
          target.actionState === EMP_ACTION_STATE.HEALING ||
          hitResult.healInterrupted)
    );
    const wasGuarding = Boolean(
      target &&
        (target.isBlocking ||
          target.isParrying ||
          target.actionState === EMP_ACTION_STATE.BLOCKING ||
          target.actionState === EMP_ACTION_STATE.PARRY_WINDOW ||
          hitResult.guardBroken)
    );
    const wasRollCatch = Boolean(hitResult.isRollCatch || st.postRollTimer <= 0.22);

    st.wasHealIntercept = wasHealing;
    st.wasGuardBreak = wasGuarding;
    st.wasRollCatch = wasRollCatch;

    let mult = 1.0 + st.chargeRatio * REORG_GRAB_TUNING.holdDamageBonusMax;
    if (wasHealing) mult += REORG_GRAB_TUNING.healInterceptBonus;
    if (wasRollCatch) mult += REORG_GRAB_TUNING.rollCatchBonus;
    st.damageMult = clamp(mult, 1.0, REORG_GRAB_TUNING.maxDamageMult);

    // Anti-Heal Espresso Flask Shatter!
    if (wasHealing && target) {
      ctx.shatterTargetFlask?.(REORG_GRAB_TUNING.antiHealDebuffSec);
      target.isHealing = false;
      target.healProgress = 0;
      ctx.emitEvent?.('emp:heal:interrupted', { employeeId: target.id, attackId: attack.id });
      ctx.emitSfx?.('env_glass_shatter', { x: target.x, y: 1.3, z: target.z, volume: 0.95 });
      ctx.emitVfx?.('heal_interrupted', {
        pos: { x: target.x, y: 1.35, z: target.z },
        color: '#E69B3A',
      });
    }

    // Unblockable Guard Shatter!
    if (wasGuarding && target) {
      target.isBlocking = false;
      target.isParrying = false;
      target.stamina = 0;
      ctx.emitSfx?.('boss_guard_break', { x: target.x, y: 1.2, z: target.z, volume: 1.0 });
    }

    const fwdX = Math.sin(boss.yaw);
    const fwdZ = Math.cos(boss.yaw);
    const anchor = clampToArena(
      boss.x + fwdX * REORG_GRAB_TUNING.cageForwardDist,
      boss.z + fwdZ * REORG_GRAB_TUNING.cageForwardDist,
      SAFE_ARENA_R - 0.6
    );
    st.cageBaseX = anchor.x;
    st.cageBaseZ = anchor.z;
    st.cageX = target ? target.x : anchor.x;
    st.cageY = 1.0;
    st.cageZ = target ? target.z : anchor.z;
    st.cageScale = 1.42;

    if (target) {
      target.actionState = EMP_ACTION_STATE.GRABBED;
      target.isInvulnerable = false;
      target.vx = 0;
      target.vz = 0;
    }

    if (boss.activeAttack) {
      boss.activeAttack.hitConnected = true;
      boss.activeAttack.recoverySec =
        REORG_GRAB_TUNING.slamImpactSec + REORG_GRAB_TUNING.postSlamRecoverySec;
    }

    ctx.addCameraTrauma?.(wasHealing ? 0.58 : 0.45, 4.5);
    ctx.requestBroadcastShot?.('grab_closeup', {
      x: st.cageX,
      y: 2.2,
      z: st.cageZ,
      wasHealIntercept: wasHealing,
    });
    ctx.emitSfx?.('boss_hitstop_crunch', { x: st.cageX, y: 1.2, z: st.cageZ, volume: 0.9 });
    ctx.emitVfx?.('grab_lock', {
      pos: { x: st.cageX, y: st.cageY, z: st.cageZ },
      scale: 1.15,
      color: '#4CFF1A',
    });

    syncTelemetryToBoss(ctx, st);
  },

  // --------------------------------------------------------------------------
  // 5. ON RECOVERY — Honest Whiff Glitch Punishment Window!
  // --------------------------------------------------------------------------
  onRecovery(ctx) {
    const st = getInstanceState(ctx);
    const { boss } = ctx;
    if (!boss || st.grabConnected) {
      syncTelemetryToBoss(ctx, st);
      return;
    }
    if (boss.attackHasHit) {
      st.landed = true; // the cage has just been slammed down: no "missed" glitch afterwards
      return;
    }

    st.whiffTriggered = true;
    st.whiffAge = 0;
    st.subStage = 'WHIFF_GLITCH';

    if (boss.activeAttack && st.chargeRatio > 0.5) {
      boss.activeAttack.recoverySec =
        REORG_GRAB_TUNING.whiffRecoverySec + st.chargeRatio * REORG_GRAB_TUNING.whiffMaxHoldBonusSec;
    }

    const emptyX = boss.x + Math.sin(boss.yaw) * REORG_GRAB_TUNING.claspForwardOffset;
    const emptyZ = boss.z + Math.cos(boss.yaw) * REORG_GRAB_TUNING.claspForwardOffset;
    st.cageX = emptyX;
    st.cageY = 1.25;
    st.cageZ = emptyZ;
    st.cageScale = 1.15;
    st.cageStress = 1.0;

    (ctx.impulseProps || ctx.wreckPropsInRadius)?.(emptyX, emptyZ, 2.2, 4.0);
    ctx.emitVfx?.('shards', {
      pos: { x: emptyX, y: 1.25, z: emptyZ },
      color: '#FF2A4B',
      scale: 0.65,
    });

    syncTelemetryToBoss(ctx, st);
  },

  // --------------------------------------------------------------------------
  // 6. FEINT / STAGGER / CANCEL SAFETY HOOKS
  // --------------------------------------------------------------------------
  onFeint(ctx) {
    releaseGrabbedTargetSafely(ctx, getInstanceState(ctx));
  },
  onStaggerCancel(ctx) {
    releaseGrabbedTargetSafely(ctx, getInstanceState(ctx));
  },
  onCancel(ctx) {
    releaseGrabbedTargetSafely(ctx, getInstanceState(ctx));
  },

  // The caught employee hangs in the cage (the engine calls this every step of the hold and puts them down at the end)
  carryTarget(employee, bc) {
    employee.y = Math.max(0, cagePose(clamp(bc.stateTime / Math.max(0.1, bc.stateDuration), 0, 1)).y - 0.9);
  },

  // BossController (@19) lifecycle hook aliases for seamless dual-controller parity
  onWindupStart(ctx) { this.onWindup(ctx); },
  onWindupTick(ctx) { this.onTick(ctx); },
  onActiveStart(ctx) { this.onActive(ctx); },
  onActiveTick(ctx) { this.onTick(ctx); },
  onRecoveryStart(ctx) { this.onRecovery(ctx); },
};

// ============================================================================
// BESPOKE THREE.JS AAA VISUAL & GLSL SHADER FACTORY (HEADLESS-SAFE!)
// ZERO top-level Three.js imports — receives THREE dynamically in browser only.
// Total GPU footprint: <= 9 draw calls, 100% pre-allocated & pooled, 0 GC!
// Supports BOTH src/render/vfx.js (ctx.rootGroup + updateVisuals/disposeVisuals)
// AND src/attacks/p2/registry.js (createVisualControllers -> ctrl.update/dispose).
// ============================================================================

const SHADER_CAGE_VEIL_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uStress;
  uniform float uGlitch;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;

  float hash11(float p) {
    p = fract(p * 0.1031);
    p *= p + 33.33;
    return fract(p * (p + p));
  }

  void main() {
    vLocalPos = position;
    vec3 pos = position;

    // High-voltage compression jitter & whiff [404] horizontal scan-slice shear
    if (uGlitch > 0.01 || uStress > 0.55) {
      float band = floor(position.y * 9.0);
      float n = sin(hash11(band) * 6.2832 + uTime * 9.0);
      float amp = (uGlitch * 0.24 + max(0.0, uStress - 0.55) * 0.10);
      pos.x += n * amp;
      pos.z -= n * amp * 0.65;
    }

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    vViewPos = -mvPos.xyz;
    vNormalView = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const SHADER_CAGE_VEIL_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uStress;
  uniform float uAlpha;
  uniform float uGlitch;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;

  void main() {
    vec3 N = normalize(vNormalView);
    vec3 V = normalize(vViewPos);
    float ndotv = abs(dot(N, V));
    float fresnel = pow(1.0 - ndotv, 2.25);

    // PrismVerse CAD vertical laser scanline + equilateral triangle silicon lattice
    float scanWave = smoothstep(0.84, 1.0, sin(vLocalPos.y * 5.2 - uTime * 9.5) * 0.5 + 0.5);
    float fineLines = smoothstep(0.65, 0.98, sin(vLocalPos.y * 42.0 + uTime * 6.0) * 0.5 + 0.5);
    float triLattice = smoothstep(
      0.86,
      0.99,
      max(
        abs(sin((vLocalPos.x * 0.866 + vLocalPos.y * 0.5) * 10.0)),
        abs(sin((vLocalPos.z * 0.866 - vLocalPos.y * 0.5) * 10.0))
      )
    );

    vec3 colEmerald = vec3(0.18, 1.0, 0.42);
    vec3 colGold    = vec3(1.0, 0.78, 0.22);
    vec3 colCrimson = vec3(1.0, 0.16, 0.30);
    vec3 colWhite   = vec3(1.0, 0.96, 0.85);

    vec3 baseCol = uStress < 0.55
      ? mix(colEmerald, colGold, uStress / 0.55)
      : mix(colGold, colCrimson, (uStress - 0.55) / 0.45);

    if (uGlitch > 0.2) {
      float strobe = 0.5 + 0.5 * sin(uTime * 9.0);
      baseCol = mix(colCrimson, colGold, strobe);
    }

    vec3 finalCol = mix(baseCol, colWhite, clamp(scanWave * 0.45 + uStress * 0.25, 0.0, 0.8)) * (1.25 + uStress * 0.75);
    float alpha = clamp((fresnel * 0.80 + scanWave * 0.42 + triLattice * 0.24 + fineLines * 0.08 + 0.04) * uAlpha, 0.0, 0.92);
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(finalCol, alpha);
  }
`;

const SHADER_STATUS_RING_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SHADER_STATUS_RING_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uStress;
  uniform float uAlpha;
  varying vec2 vUv;

  void main() {
    // Segmented holographic PrismVerse data-ring orbiting the suspended wireframe cage
    float seg = step(0.28, fract(vUv.x * 18.0 - uTime * 1.6));
    float micro = step(0.52, fract(vUv.x * 54.0 + uTime * 2.5));
    float border = smoothstep(0.16, 0.0, vUv.y) + smoothstep(0.84, 1.0, vUv.y);
    float band = (seg * 0.75 + micro * 0.35) * smoothstep(0.05, 0.25, vUv.y) * smoothstep(0.95, 0.75, vUv.y);

    vec3 colEmerald = vec3(0.22, 1.0, 0.48);
    vec3 colGold    = vec3(1.0, 0.80, 0.26);
    vec3 colCrimson = vec3(1.0, 0.18, 0.32);
    vec3 c = uStress < 0.55
      ? mix(colEmerald, colGold, uStress / 0.55)
      : mix(colGold, colCrimson, (uStress - 0.55) / 0.45);

    float alpha = clamp((border * 0.85 + band * 0.9) * uAlpha, 0.0, 0.95);
    if (alpha < 0.02) discard;
    gl_FragColor = vec4(c * 1.5, alpha);
  }
`;

const SHADER_SLIPSTREAM_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SHADER_SLIPSTREAM_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uAlpha;
  uniform float uCharge;
  varying vec2 vUv;

  void main() {
    float edgeFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
    float coreRibbon = exp(-pow((vUv.y - 0.5) * 4.4, 2.0));
    float sideRails = smoothstep(0.32, 0.46, abs(vUv.y - 0.5)) * smoothstep(0.50, 0.46, abs(vUv.y - 0.5));

    float packets1 = smoothstep(0.35, 0.98, sin(vUv.x * 26.0 - uTime * 11.0) * 0.5 + 0.5);
    float packets2 = smoothstep(0.55, 0.99, sin(vUv.x * 54.0 - uTime * 13.0 + vUv.y * 6.0) * 0.5 + 0.5);

    vec3 colEmerald = vec3(0.22, 1.0, 0.45);
    vec3 colCrimson = vec3(1.0, 0.18, 0.32);
    vec3 colGold    = vec3(1.0, 0.84, 0.30);
    vec3 colWhite   = vec3(0.95, 1.0, 0.96);

    vec3 tint = mix(colEmerald, colGold, uCharge);
    tint = mix(tint, colCrimson, sideRails * 0.85);
    vec3 col = mix(tint, colWhite, clamp(packets2 * 0.65 + coreRibbon * 0.3, 0.0, 0.9)) * 1.65;

    float alpha = (coreRibbon * (0.45 + 0.55 * packets1) + sideRails * 0.85) * edgeFade * uAlpha;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

const SHADER_SIGIL_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SHADER_SIGIL_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uProgress;
  uniform float uAlpha;
  uniform float uMode;
  varying vec2 vUv;

  float sdEqTri(vec2 p, float r) {
    const float k = 1.7320508;
    p.x = abs(p.x) - r;
    p.y = p.y + r / k;
    if (p.x + k * p.y > 0.0) p = vec2(p.x - k * p.y, -k * p.x - p.y) * 0.5;
    p.x -= clamp(p.x, -2.0 * r, 0.0);
    return -length(p) * sign(p.y);
  }

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    if (r > 1.0) discard;

    float outerRing = smoothstep(0.045, 0.0, abs(r - 0.92));
    float shrinkR = mix(0.90, 0.14, clamp(uProgress, 0.0, 1.0));
    float innerRing = smoothstep(0.04, 0.0, abs(r - shrinkR));

    float ang = uTime * 2.0;
    float c = cos(ang);
    float s = sin(ang);
    vec2 rp = mat2(c, -s, s, c) * p;
    float triLine = smoothstep(0.035, 0.0, abs(sdEqTri(rp, 0.56)));

    float ang2 = -uTime * 1.9;
    float c2 = cos(ang2);
    float s2 = sin(ang2);
    vec2 rp2 = mat2(c2, -s2, s2, c2) * p;
    float triLine2 = smoothstep(0.025, 0.0, abs(sdEqTri(rp2, 0.36)));

    float sector = abs(sin(atan(p.y, p.x) * 6.0));
    float ticks = smoothstep(0.95, 0.99, sector) * smoothstep(0.68, 0.72, r) * smoothstep(0.92, 0.88, r);
    float fill = (1.0 - smoothstep(0.0, 0.92, r)) * (0.14 + 0.16 * clamp(uProgress, 0.0, 1.0));

    vec3 colCrimson = vec3(1.0, 0.16, 0.29);
    vec3 colGold    = vec3(1.0, 0.80, 0.24);
    vec3 colEmerald = vec3(0.20, 1.0, 0.44);
    vec3 colWhite   = vec3(1.0, 0.98, 0.90);

    vec3 primary = mix(colCrimson, colGold, uMode);
    vec3 accent  = mix(colGold, colEmerald, uMode * 0.5);
    float snapFlash = smoothstep(0.86, 1.0, uProgress);

    vec3 col = primary * (outerRing * 1.6 + fill) + accent * (triLine * 1.3 + triLine2 * 0.9 + ticks);
    col += mix(accent, colWhite, snapFlash) * (innerRing * (1.5 + snapFlash * 1.5));

    float alpha = clamp((outerRing + innerRing + triLine * 0.9 + triLine2 * 0.65 + ticks * 0.8 + fill) * uAlpha, 0.0, 0.96);
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(col * 1.3, alpha);
  }
`;

const SHADER_CRATER_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SHADER_CRATER_FRAG = /* glsl */ `
  uniform float uAge;
  uniform float uDuration;
  varying vec2 vUv;

  float hash21(vec2 p) {
    p = fract(p * vec2(234.34, 435.345));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
  }

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    if (r > 1.0) discard;

    float lifeNorm = clamp(uAge / max(0.1, uDuration), 0.0, 1.0);
    float fade = 1.0 - smoothstep(0.55, 1.0, lifeNorm);
    float heat = exp(-uAge * 0.65);

    float angle = atan(p.y, p.x);
    float radialCracks = smoothstep(0.86, 0.99, abs(sin(angle * 7.0 + sin(r * 11.0) * 0.65)));
    float ringCrack = smoothstep(0.055, 0.0, abs(r - 0.52 + sin(angle * 5.0) * 0.06));
    float innerCrack = smoothstep(0.05, 0.0, abs(r - 0.24));

    vec2 grid = floor(p * 7.0);
    vec2 gf = fract(p * 7.0);
    float h = hash21(grid);
    float pcbLine = max(
      smoothstep(0.07, 0.0, abs(gf.x - 0.5)),
      smoothstep(0.07, 0.0, abs(gf.y - 0.5))
    ) * step(0.42, h);
    float pcbNode = smoothstep(0.16, 0.05, length(gf - 0.5)) * step(0.68, h);

    float waveR = clamp(uAge * 2.1, 0.0, 1.05);
    float shockWave = smoothstep(0.09, 0.0, abs(r - waveR)) * (1.0 - smoothstep(0.25, 0.65, uAge));

    float edgeMask = 1.0 - smoothstep(0.65, 1.0, r);
    float cracks = clamp((radialCracks * 0.85 + ringCrack + innerCrack) * edgeMask, 0.0, 1.0);
    float traces = clamp((pcbLine * 0.6 + pcbNode * 1.1) * edgeMask, 0.0, 1.0);

    vec3 colObsidian = vec3(0.02, 0.03, 0.04);
    vec3 colEmerald  = vec3(0.18, 1.0, 0.45);
    vec3 colCopper   = vec3(1.0, 0.52, 0.14);
    vec3 colWhite    = vec3(0.95, 1.0, 0.90);

    vec3 glowCol = mix(colEmerald, colCopper, clamp(heat * 0.65, 0.0, 0.75));
    vec3 col = colObsidian * (0.85 * edgeMask)
             + glowCol * (cracks * (0.65 + heat * 1.5) + traces * (0.55 + heat * 1.1))
             + colWhite * (shockWave * 2.2);

    float alpha = clamp((edgeMask * 0.72 + cracks * 0.85 + traces * 0.6 + shockWave) * fade, 0.0, 0.96);
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

const SHADER_GLINT_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SHADER_GLINT_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  uniform vec3 uColor;
  varying vec2 vUv;

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    if (r > 1.0) discard;

    float horiz = exp(-abs(p.y) * 18.0) * exp(-abs(p.x) * 2.4);
    float vert  = exp(-abs(p.x) * 18.0) * exp(-abs(p.y) * 2.4);
    float core  = exp(-r * 6.5);
    float ring  = smoothstep(0.06, 0.0, abs(r - (0.35 + 0.08 * sin(uTime * 8.0)))) * 0.55;

    float flare = clamp((horiz + vert) * 0.95 + core * 1.5 + ring, 0.0, 2.2);
    vec3 col = mix(uColor, vec3(1.0, 0.97, 0.88), clamp(core, 0.0, 0.85)) * (flare * uIntensity);
    float alpha = clamp(flare * uIntensity, 0.0, 1.0);
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

const SHADER_DROP_PILLAR_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SHADER_DROP_PILLAR_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uAlpha;
  varying vec2 vUv;

  void main() {
    float vFade = smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.20, vUv.y);
    float streaks = smoothstep(0.35, 0.98, sin(vUv.x * 36.0 + uTime * 8.0) * 0.5 + 0.5);
    float downRush = smoothstep(0.25, 0.98, sin(vUv.y * 18.0 + uTime * 11.0) * 0.5 + 0.5);
    vec3 col = mix(vec3(0.20, 1.0, 0.45), vec3(1.0, 0.84, 0.30), streaks * 0.65);
    col = mix(col, vec3(1.0, 0.98, 0.92), downRush * 0.45) * 1.8;
    float alpha = (0.35 + 0.65 * streaks * downRush) * vFade * uAlpha;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

/** Builds merged geometry: inscribed Octahedron + 8 crisp 3D CAD bounding-box corner brackets. */
function buildInnerCadBracketGeometry(THREE) {
  const verts = [];
  const pushSeg = (x1, y1, z1, x2, y2, z2) => verts.push(x1, y1, z1, x2, y2, z2);

  const R = 1.08;
  const pts = [
    [0, R, 0], [0, -R, 0], [R, 0, 0], [-R, 0, 0], [0, 0, R], [0, 0, -R],
  ];
  const pairs = [
    [0, 2], [0, 3], [0, 4], [0, 5],
    [1, 2], [1, 3], [1, 4], [1, 5],
    [2, 4], [4, 3], [3, 5], [5, 2],
  ];
  for (const [a, b] of pairs) {
    pushSeg(pts[a][0], pts[a][1], pts[a][2], pts[b][0], pts[b][1], pts[b][2]);
  }

  const B = 1.24;
  const L = 0.34;
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const cx = sx * B;
        const cy = sy * B;
        const cz = sz * B;
        pushSeg(cx, cy, cz, cx - sx * L, cy, cz);
        pushSeg(cx, cy, cz, cx, cy - sy * L, cz);
        pushSeg(cx, cy, cz, cx, cy, cz - sz * L);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  return geo;
}

/** Builds a 3-plane crossed 3D star so the perilous glint reads from BOTH gameplay & broadcast cameras! */
function buildCrossedGlintGeometry(THREE, size = 2.2) {
  const half = size * 0.5;
  const positions = [];
  const uvs = [];
  const indices = [];

  const planes = [
    // XY plane
    [[-half, -half, 0], [half, -half, 0], [half, half, 0], [-half, half, 0]],
    // ZY plane
    [[0, -half, -half], [0, -half, half], [0, half, half], [0, half, -half]],
    // XZ plane
    [[-half, 0, -half], [half, 0, -half], [half, 0, half], [-half, 0, half]],
  ];

  planes.forEach((quad, qi) => {
    const base = qi * 4;
    for (const v of quad) positions.push(v[0], v[1], v[2]);
    uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

/** Builds a stylized procedural 6-wing Seraph wireframe departure ghost (1 draw call!). */
function buildSeraphWireframeGhostGeometry(THREE) {
  const verts = [];
  const seg = (x1, y1, z1, x2, y2, z2) => verts.push(x1, y1, z1, x2, y2, z2);

  seg(0, 0.2, 0, 0, 1.95, 0);
  seg(-0.42, 1.48, 0, 0.42, 1.48, 0);
  seg(-0.42, 1.48, 0, -0.25, 0.55, 0);
  seg(0.42, 1.48, 0, 0.25, 0.55, 0);
  seg(-0.25, 0.55, 0, 0.25, 0.55, 0);
  seg(0, 2.38, -0.1, -0.34, 1.85, -0.1);
  seg(0, 2.38, -0.1, 0.34, 1.85, -0.1);
  seg(-0.34, 1.85, -0.1, 0.34, 1.85, -0.1);

  const wingSpecs = [
    { y0: 1.55, dy: 0.72, span: 2.15, zBack: -0.35 },
    { y0: 1.32, dy: 0.12, span: 2.35, zBack: -0.48 },
    { y0: 1.08, dy: -0.48, span: 1.85, zBack: -0.35 },
  ];
  for (const side of [-1, 1]) {
    for (const w of wingSpecs) {
      const sx = side * 0.35;
      const tipX = side * w.span;
      const tipY = w.y0 + w.dy;
      const midX = side * (w.span * 0.56);
      const midY = w.y0 + w.dy * 0.65 + 0.18;
      seg(sx, w.y0, -0.12, midX, midY, w.zBack);
      seg(midX, midY, w.zBack, tipX, tipY, w.zBack * 1.1);
      seg(tipX, tipY, w.zBack * 1.1, sx, w.y0 - 0.18, -0.12);
      seg(midX, midY, w.zBack, midX * 0.85, w.y0 - 0.12, w.zBack * 0.7);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  return geo;
}

/**
 * Fallback visual-state synthesizer when driven by BossController (@19) without custom.reorgVisual.
 */
export function synthesizeVisualSnapshot(simState) {
  // simState.boss is a copy without the attack's clock; the running attack lives in the controller.
  const boss = simState?.simState?.bossController || simState?.boss || simState;
  if (!boss) return null;

  const activeAtk = boss.activeAttack || boss.currentAttack;
  const atkId = activeAtk?.attackId || activeAtk?.id || boss.currentAttackId || null;
  if (atkId !== attack.id) return null;

  // Synthesize from BossController state machine (WINDUP / WINDUP_HOLD / ACTIVE / GRAB_HOLD / RECOVERY)
  const bState = boss.state || boss.actionState || 'IDLE';
  const landed = Boolean(boss.attackHasHit) && bState === 'RECOVERY';
  if (activeAtk?.custom?.reorgVisual && bState !== 'GRAB_HOLD' && !landed) {
    return activeAtk.custom.reorgVisual;
  }
  const bx = boss.x ?? boss.pos?.x ?? 0;
  const by = boss.y ?? boss.pos?.y ?? WORLD.BOSS_P2_HOVER_Y;
  const bz = boss.z ?? boss.pos?.z ?? 0;
  const byaw = boss.yaw ?? boss.facingYaw ?? 0;
  const stTime = boss.stateTime ?? activeAtk?.stageElapsed ?? 0;
  const stDur = Math.max(0.1, boss.stateDuration ?? activeAtk?.activeSec ?? 1.0);
  const emp = simState?.employee || null;
  const tx = emp ? (emp.x ?? emp.pos?.x ?? bx + Math.sin(byaw) * 3) : bx + Math.sin(byaw) * 3;
  const tz = emp ? (emp.z ?? emp.pos?.z ?? bz + Math.cos(byaw) * 3) : bz + Math.cos(byaw) * 3;

  if (bState === 'WINDUP' || bState === 'WINDUP_HOLD') {
    const charge = bState === 'WINDUP_HOLD' ? clamp(stTime / 0.35, 0, 1) : 0;
    const behind = computeBlinkDestination({ x: bx, z: bz, yaw: byaw }, emp);
    return {
      subStage: 'APERTURE',
      elapsed: stTime,
      chargeRatio: charge,
      origX: bx, origY: by, origZ: bz, origYaw: byaw,
      destX: behind.x, destZ: behind.z, destYaw: behind.yaw,
      blinked: false, blinkAge: 0, releaseGlint: stTime > stDur - 0.1,
      grabConnected: false, grabElapsed: 0,
      cageX: tx, cageY: 1.0, cageZ: tz, cageScale: 1.3, cageRotY: stTime * 4, cageStress: charge,
      whiffTriggered: false, whiffAge: 0, wasHealIntercept: false,
      bossX: bx, bossY: by, bossZ: bz, bossYaw: byaw,
      targetX: tx, targetY: 0, targetZ: tz,
      wingFormation: 'cocoon', fanRpm: 4.2,
    };
  }

  if (bState === 'ACTIVE') {
    return {
      subStage: 'CLASP',
      elapsed: REORG_GRAB_TUNING.windupSec + stTime,
      chargeRatio: 0.3,
      origX: bx, origY: by, origZ: bz, origYaw: byaw,
      destX: bx, destZ: bz, destYaw: byaw,
      blinked: true, blinkAge: 0.25 + stTime, releaseGlint: true,
      grabConnected: false, grabElapsed: 0,
      cageX: tx, cageY: 1.0, cageZ: tz, cageScale: 1.2, cageRotY: stTime * 8, cageStress: 0.5,
      whiffTriggered: false, whiffAge: 0, wasHealIntercept: false,
      bossX: bx, bossY: by, bossZ: bz, bossYaw: byaw,
      targetX: tx, targetY: 0, targetZ: tz,
      wingFormation: 'x_flare', fanRpm: 6.0,
    };
  }

  if (bState === 'GRAB_HOLD' || landed) {
    const cx = tx;
    const cz = tz;
    const pose = landed ? { subStage: 'POST_SLAM', y: 0.05, scale: 2.0, stress: 1.0 } : cagePose(clamp(stTime / stDur, 0, 1));
    const { subStage, y: cageY, scale: cageScale, stress } = pose;
    return {
      subStage,
      elapsed: REORG_GRAB_TUNING.windupSec + stTime,
      chargeRatio: 0.5,
      origX: bx, origY: by, origZ: bz, origYaw: byaw,
      destX: bx, destZ: bz, destYaw: byaw,
      blinked: true, blinkAge: 0.5 + stTime, releaseGlint: false,
      grabConnected: true, grabElapsed: stTime,
      cageX: cx, cageY, cageZ: cz, cageScale, cageRotY: stTime * 8.5, cageStress: stress,
      whiffTriggered: false, whiffAge: 0, wasHealIntercept: false,
      bossX: bx, bossY: by, bossZ: bz, bossYaw: byaw,
      targetX: cx, targetY: Math.max(0, cageY - 0.8), targetZ: cz,
      wingFormation: subStage === 'CAGE_SLAM' ? 'x_flare' : 'hex_halo',
      fanRpm: 7.2,
    };
  }

  if (bState === 'RECOVERY' && !boss.attackHasHit) {
    return {
      subStage: 'WHIFF_GLITCH',
      elapsed: 1.0 + stTime,
      chargeRatio: 0,
      origX: bx, origY: by, origZ: bz, origYaw: byaw,
      destX: bx, destZ: bz, destYaw: byaw,
      blinked: true, blinkAge: 0.6 + stTime, releaseGlint: false,
      grabConnected: false, grabElapsed: 0,
      cageX: bx + Math.sin(byaw) * 1.5, cageY: 1.25, cageZ: bz + Math.cos(byaw) * 1.5,
      cageScale: 1.1, cageRotY: stTime * 9, cageStress: 1.0,
      whiffTriggered: true, whiffAge: stTime, wasHealIntercept: false,
      bossX: bx, bossY: by, bossZ: bz, bossYaw: byaw,
      targetX: tx, targetY: 0, targetZ: tz,
      wingFormation: 'normal', fanRpm: 1.2,
    };
  }

  return null;
}

const _sceneVisualsMap = new WeakMap();

/**
 * Creates the pooled, zero-GC Three.js visual controller for Overclock Singularity Grab.
 * Guarded by BOTH `ctx._reorgGrabVis` AND a per-scene WeakMap so even if both
 * P2Registry.createVisualControllers and VFXManager.registerPluginVisuals run,
 * zero duplicate meshes or draw calls are ever mounted!
 * @param {any} THREE - Three.js namespace injected by renderer
 * @param {{ scene?: any, rootGroup?: any, vfx?: any }} [ctx]
 */
export function createVisuals(THREE, ctx = {}) {
  if (ctx && ctx._reorgGrabVis) {
    return ctx._reorgGrabVis;
  }
  const sceneKey = ctx?.scene || ctx?.rootGroup || null;
  if (sceneKey && typeof sceneKey === 'object' && _sceneVisualsMap.has(sceneKey)) {
    const existing = _sceneVisualsMap.get(sceneKey);
    if (ctx) ctx._reorgGrabVis = existing;
    return existing;
  }

  const root = new THREE.Group();
  root.name = 'vfx_p2_reorg_grab';
  const mount = ctx?.rootGroup || ctx?.scene || null;
  if (mount) mount.add(root);

  // --- 1. PrismVerse Wireframe Suspension Cage (4 draw calls: outer ico, inner CAD, veil, status ring) ---
  const cageGroup = new THREE.Group();
  cageGroup.visible = false;
  root.add(cageGroup);

  const icoGeo = new THREE.IcosahedronGeometry(1.42, 0);
  const outerWireGeo = new THREE.EdgesGeometry(icoGeo);
  icoGeo.dispose();
  const outerWireMat = new THREE.LineBasicMaterial({
    color: 0x4cff1a,
    transparent: true,
    opacity: 0.96,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const cageOuterWire = new THREE.LineSegments(outerWireGeo, outerWireMat);
  cageGroup.add(cageOuterWire);

  const innerGyroGeo = buildInnerCadBracketGeometry(THREE);
  const innerGyroMat = new THREE.LineBasicMaterial({
    color: 0xffc845,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const cageInnerGyro = new THREE.LineSegments(innerGyroGeo, innerGyroMat);
  cageGroup.add(cageInnerGyro);

  const veilGeo = new THREE.IcosahedronGeometry(1.36, 1);
  const veilUniforms = {
    uTime: { value: 0 },
    uStress: { value: 0 },
    uAlpha: { value: 0 },
    uGlitch: { value: 0 },
  };
  const veilMat = new THREE.ShaderMaterial({
    vertexShader: SHADER_CAGE_VEIL_VERT,
    fragmentShader: SHADER_CAGE_VEIL_FRAG,
    uniforms: veilUniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const cageVeilMesh = new THREE.Mesh(veilGeo, veilMat);
  cageGroup.add(cageVeilMesh);

  // Orbiting Holographic CAD Status Ring around cage (tight crisp radius)
  const statusRingGeo = new THREE.CylinderGeometry(1.56, 1.56, 0.20, 36, 1, true);
  const statusRingUniforms = {
    uTime: { value: 0 },
    uStress: { value: 0 },
    uAlpha: { value: 0 },
  };
  const statusRingMat = new THREE.ShaderMaterial({
    vertexShader: SHADER_STATUS_RING_VERT,
    fragmentShader: SHADER_STATUS_RING_FRAG,
    uniforms: statusRingUniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const cageStatusRing = new THREE.Mesh(statusRingGeo, statusRingMat);
  cageStatusRing.rotation.z = 0.22;
  cageGroup.add(cageStatusRing);

  // --- 2. Optical-Fiber Speed-of-Light Blink Slipstream Ribbon (1 draw call) ---
  const RIBBON_SEGS = 24;
  const ribbonPositions = new Float32Array((RIBBON_SEGS + 1) * 2 * 3);
  const ribbonUvs = new Float32Array((RIBBON_SEGS + 1) * 2 * 2);
  const ribbonIndices = [];
  for (let i = 0; i <= RIBBON_SEGS; i++) {
    const u = i / RIBBON_SEGS;
    ribbonUvs[i * 4 + 0] = u;
    ribbonUvs[i * 4 + 1] = 0;
    ribbonUvs[i * 4 + 2] = u;
    ribbonUvs[i * 4 + 3] = 1;
    if (i < RIBBON_SEGS) {
      const a = i * 2;
      ribbonIndices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const ribbonGeo = new THREE.BufferGeometry();
  ribbonGeo.setAttribute('position', new THREE.BufferAttribute(ribbonPositions, 3));
  ribbonGeo.setAttribute('uv', new THREE.BufferAttribute(ribbonUvs, 2));
  ribbonGeo.setIndex(ribbonIndices);

  const slipUniforms = {
    uTime: { value: 0 },
    uAlpha: { value: 0 },
    uCharge: { value: 0 },
  };
  const slipMat = new THREE.ShaderMaterial({
    vertexShader: SHADER_SLIPSTREAM_VERT,
    fragmentShader: SHADER_SLIPSTREAM_FRAG,
    uniforms: slipUniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const slipstreamMesh = new THREE.Mesh(ribbonGeo, slipMat);
  slipstreamMesh.visible = false;
  slipstreamMesh.frustumCulled = false;
  root.add(slipstreamMesh);

  // --- 3. Diegetic Floor Arrival Sigil & Slam Reticle (1 draw call) ---
  const sigilGeo = new THREE.PlaneGeometry(2, 2);
  sigilGeo.rotateX(-Math.PI / 2);
  const sigilUniforms = {
    uTime: { value: 0 },
    uProgress: { value: 0 },
    uAlpha: { value: 0 },
    uMode: { value: 0 },
  };
  const sigilMat = new THREE.ShaderMaterial({
    vertexShader: SHADER_SIGIL_VERT,
    fragmentShader: SHADER_SIGIL_FRAG,
    uniforms: sigilUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const sigilMesh = new THREE.Mesh(sigilGeo, sigilMat);
  sigilMesh.position.y = 0.045;
  sigilMesh.visible = false;
  root.add(sigilMesh);

  // --- 4. Mercer 6-Wing Wireframe Departure Ghost (1 draw call) ---
  const ghostGeo = buildSeraphWireframeGhostGeometry(THREE);
  const ghostMat = new THREE.LineBasicMaterial({
    color: 0x4cff1a,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const ghostMesh = new THREE.LineSegments(ghostGeo, ghostMat);
  ghostMesh.visible = false;
  root.add(ghostMesh);

  // --- 5. Volumetric 3-Plane Crossed Perilous Glint Star (1 draw call — reads in BOTH cameras!) ---
  const glintGeo = buildCrossedGlintGeometry(THREE, 2.3);
  const glintUniforms = {
    uTime: { value: 0 },
    uIntensity: { value: 0 },
    uColor: { value: new THREE.Color(0xff2a4b) },
  };
  const glintMat = new THREE.ShaderMaterial({
    vertexShader: SHADER_GLINT_VERT,
    fragmentShader: SHADER_GLINT_FRAG,
    uniforms: glintUniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const glintMesh = new THREE.Mesh(glintGeo, glintMat);
  glintMesh.visible = false;
  root.add(glintMesh);

  // --- 6. Dual Converging Tractor Beams + Vertical Hypersonic Slam Warp Pillar ---
  const beamGeo = new THREE.CylinderGeometry(0.05, 0.14, 1.0, 8, 1, true);
  beamGeo.translate(0, 0.5, 0);
  beamGeo.rotateX(Math.PI / 2);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0x4cff1a,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beamLeft = new THREE.Mesh(beamGeo, beamMat);
  const beamRight = new THREE.Mesh(beamGeo, beamMat);
  beamLeft.visible = false;
  beamRight.visible = false;
  root.add(beamLeft);
  root.add(beamRight);

  const pillarGeo = new THREE.CylinderGeometry(0.32, 1.15, 11.0, 16, 1, true);
  pillarGeo.translate(0, 5.5, 0);
  const pillarUniforms = { uTime: { value: 0 }, uAlpha: { value: 0 } };
  const pillarMat = new THREE.ShaderMaterial({
    vertexShader: SHADER_DROP_PILLAR_VERT,
    fragmentShader: SHADER_DROP_PILLAR_FRAG,
    uniforms: pillarUniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const slamPillarMesh = new THREE.Mesh(pillarGeo, pillarMat);
  slamPillarMesh.visible = false;
  root.add(slamPillarMesh);

  // --- 7. Persistent Voronoi Marble + Emerald PCB Crater Pool (3 pooled decals) ---
  const CRATER_POOL_SIZE = 3;
  const craterGeo = new THREE.PlaneGeometry(2, 2);
  craterGeo.rotateX(-Math.PI / 2);
  const craters = [];
  for (let i = 0; i < CRATER_POOL_SIZE; i++) {
    const uniforms = { uAge: { value: 99 }, uDuration: { value: 10.5 } };
    const mat = new THREE.ShaderMaterial({
      vertexShader: SHADER_CRATER_VERT,
      fragmentShader: SHADER_CRATER_FRAG,
      uniforms,
      transparent: true,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(craterGeo, mat);
    mesh.position.y = 0.026 + i * 0.002;
    mesh.visible = false;
    root.add(mesh);
    craters.push({ mesh, mat, uniforms, active: false, age: 99, duration: 10.5 });
  }
  let craterCursor = 0;

  // --- 8. Pooled 64-Instance Ballistic Prism Shards / Voxels / Espresso Droplets (1 draw call!) ---
  const SHARD_COUNT = 64;
  const shardGeo = new THREE.OctahedronGeometry(0.16, 0);
  const shardMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const shardMesh = new THREE.InstancedMesh(shardGeo, shardMat, SHARD_COUNT);
  shardMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  shardMesh.frustumCulled = false;
  shardMesh.visible = false;
  root.add(shardMesh);

  const shards = Array.from({ length: SHARD_COUNT }, () => ({
    active: false,
    x: 0, y: 0, z: 0,
    vx: 0, vy: 0, vz: 0,
    rx: 0, ry: 0, rz: 0,
    vrx: 0, vry: 0, vrz: 0,
    scale: 1,
    age: 0,
    life: 1,
  }));
  let shardCursor = 0;

  // Pre-allocated scratch objects (ZERO per-frame GC!)
  const tmpDummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();
  const tmpV1 = new THREE.Vector3();
  const tmpV2 = new THREE.Vector3();
  const tmpColorEmerald = new THREE.Color(0x4cff1a);
  const tmpColorGold = new THREE.Color(0xffc845);
  const tmpColorCrimson = new THREE.Color(0xff2a4b);
  const tmpColorEspresso = new THREE.Color(0xe69b3a);
  const tmpColorWhite = new THREE.Color(0xfff5d6);

  let clock = 0;
  let lastBlinked = false;
  let sigilShown = 1.2;
  let lastGrabLocked = false;
  let lastSlamTriggered = false;
  let lastWhiffTriggered = false;
  let lastFlaskBurst = false;
  let ghostFade = 0;
  let slipFade = 0;
  let pillarFade = 0;
  let lastFrom = { x: 0, y: 1, z: 0 };
  let lastTo = { x: 0, y: 1, z: 0 };

  function spawnShardBurst(cx, cy, cz, count, speedMin, speedMax, upBias, colorA, colorB, scaleBase = 1.0) {
    for (let i = 0; i < count; i++) {
      const idx = shardCursor;
      const s = shards[idx];
      shardCursor = (shardCursor + 1) % SHARD_COUNT;
      const theta = (i / Math.max(1, count)) * Math.PI * 2 + (clock * 11.3 + i * 1.618);
      const frac = ((i * 37) % 100) / 100;
      const spd = lerp(speedMin, speedMax, frac);
      s.active = true;
      s.x = cx + Math.cos(theta) * 0.25;
      s.y = Math.max(0.12, cy + (frac - 0.5) * 0.5);
      s.z = cz + Math.sin(theta) * 0.25;
      s.vx = Math.cos(theta) * spd;
      s.vy = upBias + frac * speedMax * 0.72;
      s.vz = Math.sin(theta) * spd;
      s.rx = frac * 6.28;
      s.ry = theta;
      s.rz = frac * 3.14;
      s.vrx = (frac - 0.5) * 14;
      s.vry = 6 + frac * 10;
      s.vrz = (0.5 - frac) * 12;
      s.scale = scaleBase * (0.65 + frac * 0.85);
      s.age = 0;
      s.life = 0.75 + frac * 0.75;
      tmpColor.copy(i % 2 === 0 ? colorA : colorB);
      shardMesh.setColorAt(idx, tmpColor);
    }
    if (shardMesh.instanceColor) shardMesh.instanceColor.needsUpdate = true;
  }

  function spawnCrater(x, z, radius) {
    const idx = craterCursor;
    const c = craters[idx];
    craterCursor = (craterCursor + 1) % CRATER_POOL_SIZE;
    c.active = true;
    c.age = 0;
    c.duration = 10.5;
    c.mesh.position.set(x, 0.028 + idx * 0.002, z);
    c.mesh.scale.set(radius, 1, radius);
    c.mesh.rotation.y = clock * 2.1;
    c.mesh.visible = true;
    c.uniforms.uAge.value = 0;
    c.uniforms.uDuration.value = c.duration;
  }

  function updateSlipstreamGeometry(from, to, width = 0.78) {
    const dx = to.x - from.x;
    const dz = to.z - from.z;
    const dist = Math.hypot(dx, dz) || 1;
    const perpX = (-dz / dist) * (width * 0.5);
    const perpZ = (dx / dist) * (width * 0.5);
    const arcHeight = clamp(dist * 0.16, 0.65, 2.2);

    const posAttr = ribbonGeo.attributes.position;
    for (let i = 0; i <= RIBBON_SEGS; i++) {
      const t = i / RIBBON_SEGS;
      const x = lerp(from.x, to.x, t);
      const z = lerp(from.z, to.z, t);
      const y = lerp(from.y, to.y, t) + Math.sin(t * Math.PI) * arcHeight;
      const wScale = 0.45 + 0.55 * Math.sin(t * Math.PI);
      const px = perpX * wScale;
      const pz = perpZ * wScale;
      const idx = i * 2;
      posAttr.setXYZ(idx, x - px, y, z - pz);
      posAttr.setXYZ(idx + 1, x + px, y, z + pz);
    }
    posAttr.needsUpdate = true;
  }

  function driveSeraphModel(modelP2, v) {
    if (!modelP2) return;
    if (typeof modelP2.setWingFormation === 'function' && v.wingFormation) {
      modelP2.setWingFormation(v.wingFormation, 0.9);
    }
    if (typeof modelP2.setFanSpeed === 'function' && v.fanRpm) {
      modelP2.setFanSpeed(v.fanRpm);
    }
    if (typeof modelP2.setTelegraph === 'function') {
      if (v.subStage === 'APERTURE' || v.subStage === 'BLINK_HOVER') {
        modelP2.setTelegraph(1.25, v.chargeRatio > 0.45 ? 0xffc845 : 0xff2a4b);
      } else {
        modelP2.setTelegraph(0, 0x4cff1a);
      }
    }
    if (typeof modelP2.setOverheat === 'function') {
      modelP2.setOverheat(v.subStage === 'WHIFF_GLITCH' ? 1.25 : v.subStage === 'CAGE_COMPRESS' ? 0.9 : 0.0);
    }
  }

  function update(arg1, arg2) {
    let dt = 0.016;
    let simState = null;
    if (typeof arg1 === 'number') {
      dt = arg1;
      simState = arg2 ?? null;
    } else {
      simState = arg1 ?? null;
      dt = typeof arg2 === 'number' ? arg2 : 0.016;
    }
    const safeDt = Number.isFinite(dt) ? clamp(dt, 0, 0.05) : 0.016;
    clock += safeDt;

    const v = synthesizeVisualSnapshot(simState);
    const vfxSys = ctx?.vfx || null;
    const modelP2 = ctx?.bossModel || simState?.bossModelP2 || simState?.bossModel || null;

    // 1. Tick persistent Voronoi PCB craters
    for (let i = 0; i < CRATER_POOL_SIZE; i++) {
      const c = craters[i];
      if (!c.active) continue;
      c.age += safeDt;
      c.uniforms.uAge.value = c.age;
      if (c.age >= c.duration) {
        c.active = false;
        c.mesh.visible = false;
      }
    }

    // 2. Tick pooled ballistic prism shards (gravity + floor bounce + spin)
    let anyShardAlive = false;
    for (let i = 0; i < SHARD_COUNT; i++) {
      const s = shards[i];
      if (!s.active) {
        tmpDummy.position.set(0, -100, 0);
        tmpDummy.scale.set(0, 0, 0);
        tmpDummy.updateMatrix();
        shardMesh.setMatrixAt(i, tmpDummy.matrix);
        continue;
      }
      s.age += safeDt;
      if (s.age >= s.life) {
        s.active = false;
        tmpDummy.scale.set(0, 0, 0);
        tmpDummy.updateMatrix();
        shardMesh.setMatrixAt(i, tmpDummy.matrix);
        continue;
      }
      anyShardAlive = true;
      s.vy -= 18.5 * safeDt;
      s.x += s.vx * safeDt;
      s.y += s.vy * safeDt;
      s.z += s.vz * safeDt;
      if (s.y < 0.08) {
        s.y = 0.08;
        s.vy = Math.abs(s.vy) * 0.42;
        s.vx *= 0.72;
        s.vz *= 0.72;
      }
      s.rx += s.vrx * safeDt;
      s.ry += s.vry * safeDt;
      s.rz += s.vrz * safeDt;
      const sc = s.scale * (1.0 - easeInQuart(s.age / s.life));
      tmpDummy.position.set(s.x, s.y, s.z);
      tmpDummy.rotation.set(s.rx, s.ry, s.rz);
      tmpDummy.scale.set(sc, sc * 1.45, sc);
      tmpDummy.updateMatrix();
      shardMesh.setMatrixAt(i, tmpDummy.matrix);
    }
    shardMesh.visible = anyShardAlive;
    if (anyShardAlive) shardMesh.instanceMatrix.needsUpdate = true;

    // 3. Fade lingering departure ghost, slipstream ribbon, and slam warp pillar
    if (ghostFade > 0) {
      ghostFade = Math.max(0, ghostFade - safeDt * 2.1);
      ghostMesh.visible = ghostFade > 0.01;
      ghostMesh.position.y += safeDt * 0.7;
      ghostMat.opacity = ghostFade * 0.88;
    } else {
      ghostMesh.visible = false;
    }

    if (slipFade > 0 && (!v || v.blinked)) {
      slipFade = Math.max(0, slipFade - safeDt * 2.5);
      softTo(slipUniforms.uAlpha, slipFade);
      slipUniforms.uTime.value = clock;
      slipstreamMesh.visible = slipFade > 0.01;
    }

    if (pillarFade > 0) {
      pillarFade = Math.max(0, pillarFade - safeDt * 2.6);
      pillarUniforms.uTime.value = clock;
      pillarUniforms.uAlpha.value = pillarFade;
      slamPillarMesh.visible = pillarFade > 0.01;
    } else if (!v || v.subStage !== 'CAGE_SLAM') {
      slamPillarMesh.visible = false;
    }

    if (!v) {
      cageGroup.visible = false;
      sigilMesh.visible = false;
      glintMesh.visible = false;
      beamLeft.visible = false;
      beamRight.visible = false;
      if (slipFade <= 0.01) slipstreamMesh.visible = false;
      lastBlinked = false;
      lastGrabLocked = false;
      lastSlamTriggered = false;
      lastWhiffTriggered = false;
      lastFlaskBurst = false;
      return;
    }

    driveSeraphModel(modelP2, v);

    // --- EDGE-TRIGGERED ONE-SHOT BURSTS + DYNAMIC FLASH LIGHTS ---
    if (v.blinked && !lastBlinked) {
      lastBlinked = true;
      ghostFade = 1.0;
      slipFade = 1.0;
      ghostMesh.position.set(v.origX, v.origY, v.origZ);
      ghostMesh.rotation.set(0, v.origYaw, 0);
      ghostMesh.visible = true;
      lastFrom = { x: v.origX, y: v.origY + 1.25, z: v.origZ };
      lastTo = { x: v.destX, y: REORG_GRAB_TUNING.hoverBlinkY + 1.1, z: v.destZ };
      updateSlipstreamGeometry(lastFrom, lastTo, 0.95);
      spawnShardBurst(v.origX, v.origY + 1.1, v.origZ, 24, 2.5, 7.5, 4.0, tmpColorEmerald, tmpColorGold, 0.9);
      spawnShardBurst(v.destX, REORG_GRAB_TUNING.hoverBlinkY + 0.8, v.destZ, 18, 2.0, 6.0, 2.5, tmpColorCrimson, tmpColorEmerald, 0.8);
      vfxSys?.spawnFlashLight?.({ x: v.destX, y: 1.8, z: v.destZ }, 0xff2a4b, 14, 0.25);
    }

    if (v.grabConnected && !lastGrabLocked) {
      lastGrabLocked = true;
      vfxSys?.spawnFlashLight?.({ x: v.cageX, y: 1.5, z: v.cageZ }, 0x4cff1a, 16, 0.35);
    }

    if (v.wasHealIntercept && v.grabConnected && !lastFlaskBurst) {
      lastFlaskBurst = true;
      spawnShardBurst(v.cageX, 1.35, v.cageZ, 28, 3.0, 8.8, 5.4, tmpColorEspresso, tmpColorEmerald, 1.08);
      vfxSys?.spawnFlashLight?.({ x: v.cageX, y: 1.5, z: v.cageZ }, 0xe69b3a, 18, 0.4);
    }

    if (v.subStage === 'POST_SLAM' && !lastSlamTriggered) {
      lastSlamTriggered = true;
      pillarFade = 0.95;
      slamPillarMesh.position.set(v.cageX, 0.05, v.cageZ);
      slamPillarMesh.scale.set(1.05, 1.0, 1.05);
      slamPillarMesh.visible = true;
      spawnCrater(v.cageX, v.cageZ, REORG_GRAB_TUNING.slamRadius);
      spawnShardBurst(v.cageX, 0.35, v.cageZ, 52, 4.5, 13.5, 6.8, tmpColorEmerald, tmpColorGold, 1.25);
      vfxSys?.spawnFlashLight?.({ x: v.cageX, y: 1.2, z: v.cageZ }, 0x4cff1a, 24, 0.48);
    }

    if (v.whiffTriggered && !lastWhiffTriggered) {
      lastWhiffTriggered = true;
      spawnShardBurst(v.cageX, 1.2, v.cageZ, 26, 2.0, 6.2, 3.2, tmpColorCrimson, tmpColorGold, 0.85);
      vfxSys?.spawnFlashLight?.({ x: v.cageX, y: 1.3, z: v.cageZ }, 0xff2a4b, 10, 0.25);
    }

    // --- LIVE PER-STAGE VISUAL UPDATES ---
    if (v.subStage === 'APERTURE') {
      lastFrom = { x: v.bossX, y: v.bossY + 1.35, z: v.bossZ };
      lastTo = { x: v.destX, y: 0.45, z: v.destZ };
      updateSlipstreamGeometry(lastFrom, lastTo, 0.36 + v.chargeRatio * 0.28);
      slipstreamMesh.visible = true;
      slipUniforms.uTime.value = clock;
      softTo(slipUniforms.uAlpha, 0.55 + v.chargeRatio * 0.38);
      slipUniforms.uCharge.value = v.chargeRatio;

      const sigilR = REORG_GRAB_TUNING.claspBaseRadius + v.chargeRatio * REORG_GRAB_TUNING.claspChargeRadiusAdd;
      const cx = v.destX + Math.sin(v.destYaw) * REORG_GRAB_TUNING.claspForwardOffset;
      const cz = v.destZ + Math.cos(v.destYaw) * REORG_GRAB_TUNING.claspForwardOffset;
      sigilMesh.visible = true;
      sigilMesh.position.set(cx, 0.05, cz);
      sigilShown += (sigilR - sigilShown) * 0.2;
      sigilMesh.scale.set(sigilShown, 1, sigilShown);
      sigilUniforms.uTime.value = clock;
      softTo(sigilUniforms.uProgress, clamp(
        v.elapsed / (REORG_GRAB_TUNING.windupSec + v.chargeRatio * REORG_GRAB_TUNING.maxHoldSec),
        0,
        0.85
      ));
      sigilUniforms.uAlpha.value = 0.88;
      softTo(sigilUniforms.uMode, v.chargeRatio > 0.45 ? 0.55 : 0.0);

      glintMesh.visible = true;
      glintMesh.position.set(
        v.bossX + Math.sin(v.bossYaw) * 0.95,
        v.bossY + 1.65,
        v.bossZ + Math.cos(v.bossYaw) * 0.95
      );
      glintMesh.rotation.y = clock * 2.5;
      glintUniforms.uTime.value = clock;
      softTo(glintUniforms.uIntensity, 1.15 + v.chargeRatio * 0.9);
      glintUniforms.uColor.value.lerp(v.chargeRatio > 0.5 ? tmpColorGold : tmpColorCrimson, 0.2);

      cageGroup.visible = false;
      beamLeft.visible = false;
      beamRight.visible = false;
    } else if (v.subStage === 'BLINK_HOVER' || v.subStage === 'CLASP') {
      const sigilR = REORG_GRAB_TUNING.claspBaseRadius + v.chargeRatio * REORG_GRAB_TUNING.claspChargeRadiusAdd;
      const cx = v.bossX + Math.sin(v.bossYaw) * REORG_GRAB_TUNING.claspForwardOffset;
      const cz = v.bossZ + Math.cos(v.bossYaw) * REORG_GRAB_TUNING.claspForwardOffset;
      sigilMesh.visible = true;
      sigilMesh.position.set(cx, 0.05, cz);
      sigilShown += (sigilR - sigilShown) * 0.2;
      sigilMesh.scale.set(sigilShown, 1, sigilShown);
      sigilUniforms.uTime.value = clock;
      softTo(sigilUniforms.uProgress, v.subStage === 'CLASP'
          ? 1.0
          : clamp(0.65 + (v.blinkAge / REORG_GRAB_TUNING.poisedHoverSec) * 0.35, 0, 1));
      sigilUniforms.uAlpha.value = 0.96;
      softTo(sigilUniforms.uMode, v.releaseGlint ? 0.82 : 0.0);

      glintMesh.visible = true;
      glintMesh.position.set(
        v.bossX + Math.sin(v.bossYaw) * 1.05,
        v.bossY + 1.75,
        v.bossZ + Math.cos(v.bossYaw) * 1.05
      );
      glintMesh.rotation.y = clock * 4.5;
      glintUniforms.uTime.value = clock;
      softTo(glintUniforms.uIntensity, v.releaseGlint ? 1.9 : 1.35);
      glintUniforms.uColor.value.lerp(v.releaseGlint ? tmpColorWhite : tmpColorCrimson, 0.2);

      cageGroup.visible = false;
      beamLeft.visible = false;
      beamRight.visible = false;
    } else if (
      v.subStage === 'CAGE_SUSPEND' ||
      v.subStage === 'CAGE_COMPRESS' ||
      v.subStage === 'CAGE_SLAM'
    ) {
      cageGroup.visible = true;
      cageGroup.position.set(v.cageX, v.cageY, v.cageZ);
      cageGroup.scale.setScalar(v.cageScale);
      cageOuterWire.rotation.set(v.cageRotY * 0.4, v.cageRotY, v.cageRotY * 0.25);
      cageInnerGyro.rotation.set(-v.cageRotY * 0.7, -v.cageRotY * 1.35, v.cageRotY * 0.5);
      cageVeilMesh.rotation.y = v.cageRotY * 0.5;
      cageStatusRing.rotation.y = -v.cageRotY * 0.85;

      if (v.cageStress < 0.55) {
        tmpColor.lerpColors(tmpColorEmerald, tmpColorGold, v.cageStress / 0.55);
      } else {
        tmpColor.lerpColors(tmpColorGold, tmpColorCrimson, (v.cageStress - 0.55) / 0.45);
      }
      outerWireMat.color.copy(tmpColor);
      innerGyroMat.color.lerp(v.cageStress > 0.75 ? tmpColorWhite : tmpColorGold, 0.2);
      veilUniforms.uTime.value = clock;
      veilUniforms.uStress.value = v.cageStress;
      veilUniforms.uAlpha.value = 0.94;
      softTo(veilUniforms.uGlitch, v.subStage === 'CAGE_COMPRESS' ? 0.35 : 0.0);
      statusRingUniforms.uTime.value = clock;
      statusRingUniforms.uStress.value = v.cageStress;
      statusRingUniforms.uAlpha.value = 0.92;

      // Ground Singularity Impact Reticle directly under steered slam destination!
      sigilMesh.visible = true;
      sigilMesh.position.set(v.cageX, 0.05, v.cageZ);
      const rScale = lerp(
        2.8,
        REORG_GRAB_TUNING.slamRadius,
        clamp(v.grabElapsed / REORG_GRAB_TUNING.compressEndSec, 0, 1)
      );
      sigilShown += (rScale - sigilShown) * 0.2;
      sigilMesh.scale.set(sigilShown, 1, sigilShown);
      sigilUniforms.uTime.value = clock;
      softTo(sigilUniforms.uProgress, clamp(v.grabElapsed / REORG_GRAB_TUNING.slamImpactSec, 0, 1));
      sigilUniforms.uAlpha.value = 0.96;
      softTo(sigilUniforms.uMode, 1.0);

      // Hypersonic vertical drop pillar during descent!
      if (v.subStage === 'CAGE_SLAM') {
        slamPillarMesh.visible = true;
        slamPillarMesh.position.set(v.cageX, 0.05, v.cageZ);
        slamPillarMesh.scale.set(0.85, 1.0, 0.85);
        pillarUniforms.uTime.value = clock;
        pillarUniforms.uAlpha.value = 0.85;
      }

      // Dual converging tractor beams (anchor directly to modelP2 hands when available!)
      const rightX = Math.cos(v.bossYaw);
      const rightZ = -Math.sin(v.bossYaw);
      const fwdX = Math.sin(v.bossYaw);
      const fwdZ = Math.cos(v.bossYaw);
      beamMat.color.copy(tmpColor);

      tmpV2.set(v.cageX, v.cageY, v.cageZ);
      if (modelP2?.anchors?.leftHand?.getWorldPosition) {
        modelP2.anchors.leftHand.getWorldPosition(tmpV1);
      } else {
        tmpV1.set(v.bossX + fwdX * 0.75 - rightX * 0.65, v.bossY + 1.55, v.bossZ + fwdZ * 0.75 - rightZ * 0.65);
      }
      beamLeft.position.copy(tmpV1);
      beamLeft.lookAt(tmpV2);
      beamLeft.scale.set(1, 1, Math.max(0.1, tmpV1.distanceTo(tmpV2)));
      beamLeft.visible = true;

      if (modelP2?.anchors?.rightHand?.getWorldPosition) {
        modelP2.anchors.rightHand.getWorldPosition(tmpV1);
      } else {
        tmpV1.set(v.bossX + fwdX * 0.75 + rightX * 0.65, v.bossY + 1.55, v.bossZ + fwdZ * 0.75 + rightZ * 0.65);
      }
      beamRight.position.copy(tmpV1);
      beamRight.lookAt(tmpV2);
      beamRight.scale.set(1, 1, Math.max(0.1, tmpV1.distanceTo(tmpV2)));
      beamRight.visible = true;

      glintMesh.visible = false;
    } else if (v.subStage === 'WHIFF_GLITCH') {
      const fade = clamp(1.0 - v.whiffAge / 0.42, 0, 1);
      cageGroup.visible = fade > 0.02;
      if (cageGroup.visible) {
        cageGroup.position.set(v.cageX, v.cageY, v.cageZ);
        cageGroup.scale.setScalar(lerp(1.15, 0.55, 1.0 - fade));
        cageOuterWire.rotation.y += safeDt * 9.0;
        outerWireMat.color.copy(tmpColorCrimson);
        innerGyroMat.color.copy(tmpColorGold);
        veilUniforms.uTime.value = clock;
        veilUniforms.uStress.value = 1.0;
        veilUniforms.uAlpha.value = fade * 0.85;
        softTo(veilUniforms.uGlitch, 1.0);
        statusRingUniforms.uAlpha.value = fade * 0.6;
        statusRingUniforms.uStress.value = 1.0;
      }
      sigilMesh.visible = false;
      glintMesh.visible = false;
      beamLeft.visible = false;
      beamRight.visible = false;
    } else {
      cageGroup.visible = false;
      sigilMesh.visible = false;
      glintMesh.visible = false;
      beamLeft.visible = false;
      beamRight.visible = false;
    }
  }

  function dispose() {
    if (root.parent) root.parent.remove(root);
    outerWireGeo.dispose();
    outerWireMat.dispose();
    innerGyroGeo.dispose();
    innerGyroMat.dispose();
    veilGeo.dispose();
    veilMat.dispose();
    statusRingGeo.dispose();
    statusRingMat.dispose();
    ribbonGeo.dispose();
    slipMat.dispose();
    sigilGeo.dispose();
    sigilMat.dispose();
    ghostGeo.dispose();
    ghostMat.dispose();
    glintGeo.dispose();
    glintMat.dispose();
    beamGeo.dispose();
    beamMat.dispose();
    pillarGeo.dispose();
    pillarMat.dispose();
    craterGeo.dispose();
    for (const c of craters) c.mat.dispose();
    shardGeo.dispose();
    shardMat.dispose();
    if (ctx && ctx._reorgGrabVis === controller) {
      ctx._reorgGrabVis = null;
    }
    if (sceneKey && _sceneVisualsMap.get(sceneKey) === controller) {
      _sceneVisualsMap.delete(sceneKey);
    }
  }

  const controller = {
    root,
    update,
    dispose,
    triggerBurst: spawnShardBurst,
    triggerCrater: spawnCrater,
  };

  if (ctx) {
    ctx._reorgGrabVis = controller;
  }
  if (sceneKey && typeof sceneKey === 'object') {
    _sceneVisualsMap.set(sceneKey, controller);
  }
  return controller;
}

/**
 * Stateless lifecycle wrapper called by src/render/vfx.js (`plugin.updateVisuals(THREE, rec.ctx, simState, dt)`).
 */
export function updateVisuals(THREE, ctx, state, dt) {
  if (!ctx) return;
  const ctrl = ctx._reorgGrabVis || createVisuals(THREE, ctx);
  ctrl.update(dt, state);
}

/**
 * Clean GPU teardown hook called by src/render/vfx.js (`plugin.disposeVisuals(THREE, rec.ctx)`).
 */
export function disposeVisuals(_THREE, ctx) {
  if (ctx && ctx._reorgGrabVis) {
    ctx._reorgGrabVis.dispose();
  }
}

// Attach visual hooks directly onto the AttackDefinition for single-object plugin consumers
attack.createVisuals = createVisuals;
attack.updateVisuals = updateVisuals;
attack.disposeVisuals = disposeVisuals;

export default attack;
