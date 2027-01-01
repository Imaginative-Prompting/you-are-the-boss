/**
 * src/attacks/p1/attack-09-flat-org-combo.js
 * Phase 1 Attack #09 — FLAT-ORG SWIVEL COMBO ("60 Direct Reports")
 * Owner: Session 34 (@attacks1)
 *
 * Canonical Slot: ATTACK_SLOTS.STRIKE_TAP ('STRIKE_TAP' / legacy 'light_tap')
 * Gesture: LMB / RB Tap (1-2-3 chain, HOLD 2nd input for Margit overhead delay!)
 *
 * Soulslike Combat Design (calibrated to notes/soulslike-combat-spec.md & notes/ceo-parody-bible.md):
 *   - Hit 1 ("Skip-Level Jacket Whip"):
 *       Fast 0.36s windup, 210° swivel whip (4.55m), COOLS Overclock Heat (-8) to reward
 *       weaving light melee checks between heavy AoEs. Crisp 0.42s recovery if stopped at Hit 1;
 *       conditions employee dodge timing on WorkLink.
 *   - Hit 2 ("Direct Report Monitor Smash"):
 *       Jett tilts back on rear casters and hoists a curved 49-inch $VRDT ultrawide executive
 *       monitor displaying a live 60-Direct-Report Flat Org Chart!
 *       HOLD-TO-DELAY MIND-GAME (+0.00s..+0.56s, total windup 0.54s..1.10s):
 *         * Tap = brisk anti-greed smash catching counter-attackers (Chloe).
 *         * Hold = slow-tracking overhead overcharge (emerald -> amber -> white-gold + voltage jitter)
 *           that destroys panic-rollers (Devon) & shatters WorkLink call-learning memory (Sora/Maren)!
 *       Impacts with a 3.35m guard-breaking slam + delayed (+0.06s) 6.4m 72° razor tempered-glass
 *       shrapnel cone catching straight back-rollers (cleanly evadeable via diagonal/inward roll).
 *   - Hit 3 ("No Middle Management" 60-Direct-Report Ground Wave):
 *       360° pneumatic chair spin erupting 8 radial marble fissures + 60 glowing hexagonal
 *       org-chart nodes straight from CEO center to arena perimeter (zero middle management!):
 *         * Beat 3A (0.00s): Point-blank 360° anti-flank shockwave (4.25m).
 *         * Beat 3B (+0.18s): Ring 1 inner 20-node starburst wave (3.6m -> 7.2m).
 *         * Beat 3D (+0.26s): Forward CEO reporting surge corridor (10.6m, punishes retreating heals).
 *         * Beat 3C (+0.44s): Ring 2 outer 40-node perimeter eruption (6.8m -> 11.8m; 13.8m OC!).
 *       Synergy Twist ("ALL-HANDS OVERCHARGE"): Connecting/guard-breaking with Hit 2 OR casting
 *       within 8.5m of Zone 04's Boardroom Flat-Org Whiteboard supercharges Hit 3 (+18% reach, +15% dmg).
 *       Fair Counterplay: Safe eye opens inside r < 3.6m after Beat 3A; whiffing Hit 3 leaves Jett
 *       gliding to a stop adjusting his rimless glasses for an honest 0.92s punish opening.
 *
 * Universal Integration:
 *   - 100% Pure Native ES Module (.js). ZERO top-level 'three' or DOM/window imports!
 *   - Seamlessly supports ALL three studio callers:
 *       1. src/attacks/p1/registry.js (@25): timing/resources/combat + onStart/onUpdate/onCancel
 *       2. src/boss/boss-controller.js (@19): comboSteps/comboBranches + onWindupStart/onHoldTick/onActiveStart/onActiveTick/onRecoveryStart/onEnd
 *       3. src/contracts/attack.js (@11): windupSec/activeSec/recoverySec + onWindup/onTick/onActive/onRecovery/onHit
 *   - Custom procedural Three.js + GLSL visuals (<= 7 draw calls, < 5k tris, zero per-frame GC)
 *     compatible with BOTH src/render/vfx.js (updateVisuals(THREE, ctx, simState, dt)) AND
 *     registry.js (updateVisuals(THREE, renderCtx, visHandle, inst, dt)).
 */

import { glide, swell } from './soft.js';
import { FLOOR, floorMark, floorY } from '../../render/floor-order.js';
import {
  ATTACK_SLOTS,
  DAMAGE_TYPE,
  HITBOX_SHAPE,
  TELEGRAPH_SHAPE,
  WORLD,
} from '../../contracts/constants.js';

// =============================================================================
// TUNABLE COMBAT CONSTANTS (Synced 1:1 with notes/soulslike-combat-spec.md)
// =============================================================================
export const TUNING = Object.freeze({
  cooldownSec: 0.65,
  overclockGainPerHit: 8,
  comboWindowSec: 0.56,
  comboWindowStart: 0.30,
  comboWindowEnd: 0.88,
  releaseFlashLeadSec: 0.10, // Crisp final-100ms glint read by players & fair human-like AI
  boardroomSynergyRadius: 8.5,

  // Step 0 — "Skip-Level Jacket Whip" (Archetype 1: Fast Check / Combo Starter)
  step0: Object.freeze({
    id: 'skip_level_whip',
    label: 'Skip-Level Jacket Whip',
    windupSec: 0.36,
    holdMinSec: 0.0,
    holdMaxSec: 0.16,
    activeSec: 0.14,
    recoverySec: 0.46,
    trackingSpeedMult: 0.58,
    turnRateRad: 2.2,
    lockBeforeActiveSec: 0.10,
    heatDelta: -8, // Cools Overclock Heat (-8) to reward light melee weaving!
    hyperArmor: 0.55,
    damage: 64,
    staminaDamage: 22,
    poiseDamage: 28,
    knockback: 4.6,
    hitstopSec: 0.045,
    radius: 4.55,
    arcRad: 2.38, // ~136° sweeping to ~210° across chair swivel
    offsetForward: 0.65,
    forwardImpulse: 5.4,
    swivelSpinRad: 7.4,
    propWreckRadius: 4.2,
    propWreckForce: 9.0,
    telegraphColor: '#1aff7a',
  }),

  // Step 1 — "Direct Report Monitor Smash" (Archetype 2: Variable-Delay Heavy Roll-Catcher)
  step1: Object.freeze({
    id: 'direct_report_smash',
    label: 'Direct Report Monitor Smash',
    windupSec: 0.54,
    holdMinSec: 0.0,
    holdMaxSec: 0.56, // Total windup 0.54s..1.10s — classic Margit roll-catch envelope!
    activeSec: 0.18,
    recoverySec: 0.76,
    trackingSpeedMult: 0.62,
    turnRateRad: 1.55,
    lockBeforeActiveSec: 0.12,
    heatDelta: 12,
    hyperArmor: 0.85,
    slamDamage: 74,                // Scales to ~92 on full Hold-Delay Overcharge, ~115 on Roll-Catch!
    slamOverchargeBonusMult: 0.24, // Rewards real variable-delay mindgame over mindless LMB spam!
    slamStaminaDamage: 54,         // Shatters shield turtles!
    slamPoiseDamage: 52,
    slamKnockback: 7.2,
    slamRadius: 3.35,
    slamOffsetForward: 2.35,
    hitstopSec: 0.085,
    // Delayed forward tempered-glass shrapnel cone (+0.06s, catches straight back-rollers)
    shrapnelDelaySec: 0.06,
    shrapnelDamage: 28,
    shrapnelStaminaDamage: 20,
    shrapnelPoiseDamage: 16,
    shrapnelKnockback: 5.0,
    shrapnelRadius: 6.4,
    shrapnelMaxBonusRadius: 0.9,
    shrapnelArcRad: 1.26, // ~72° forward fan
    shrapnelOffsetForward: 1.75,
    forwardImpulse: 4.4,
    backTiltImpulse: -1.8,
    swivelSpinRad: -8.6,
    propWreckRadius: 5.2,
    propWreckForce: 16.0,
    conditionedDelayThresholdSec: 0.25,
    telegraphColorBase: '#ffc845',
    telegraphColorCharged: '#ff6b1a',
  }),

  // Step 2 — "No Middle Management" Flat-Org Ground Wave (Archetype 3: Multi-Beat Starburst)
  step2: Object.freeze({
    id: 'flat_org_ground_wave',
    label: 'No Middle Management Wave',
    windupSec: 0.52,
    holdMinSec: 0.0,
    holdMaxSec: 0.28,
    activeSec: 0.62,
    recoverySec: 0.94, // Honest rimless-glasses-adjust punish opening!
    trackingSpeedMult: 0.42,
    turnRateRad: 1.35,
    lockBeforeActiveSec: 0.14,
    heatDelta: 18,
    hyperArmor: 0.95,
    overchargeReachMult: 1.18,
    overchargeDamageMult: 1.15,
    hitstopSec: 0.085,
    // Beat 3A (t = 0.00s): Point-blank 360° chair-spin shockwave (anti-flank)
    innerDamage: 46,
    innerStaminaDamage: 28,
    innerPoiseDamage: 36,
    innerKnockback: 7.4,
    innerRadius: 4.25,
    // Beat 3B (t = +0.18s): Ring 1 (3.6m -> 7.2m) — inner 20 Direct Report nodes
    ring1DelaySec: 0.18,
    ring1InnerRadius: 3.6,
    ring1OuterRadius: 7.2,
    ring1Damage: 36,
    ring1StaminaDamage: 24,
    ring1PoiseDamage: 26,
    ring1Knockback: 5.8,
    // Beat 3D (t = +0.26s): Forward CEO Reporting Surge Wedge (anti-heal retreat lane)
    surgeDelaySec: 0.26,
    surgeRadius: 10.6,
    surgeArcRad: 0.72,
    surgeDamage: 36,
    surgeStaminaDamage: 24,
    surgePoiseDamage: 24,
    surgeKnockback: 6.2,
    // Beat 3C (t = +0.44s): Ring 2 (6.8m -> 11.8m) — outer 40 Direct Report nodes
    ring2DelaySec: 0.44,
    ring2InnerRadius: 6.8,
    ring2OuterRadius: 11.8,
    ring2Damage: 42,
    ring2StaminaDamage: 28,
    ring2PoiseDamage: 32,
    ring2Knockback: 7.2,
    spinRad: 15.5,
    propWreckRadius: 6.2,
    propWreckForce: 20.0,
    telegraphColorBase: '#1aff7a',
    telegraphColorOvercharged: '#ffc845',
  }),
});

/**
 * Rich per-step array consumed directly by @19 src/boss/boss-controller.js AND HUD/registry.
 */
export const COMBO_STEPS = Object.freeze([
  Object.freeze({
    ...TUNING.step0,
    step: 0,
    windup: TUNING.step0.windupSec,
    active: TUNING.step0.activeSec,
    recovery: TUNING.step0.recoverySec,
    range: TUNING.step0.radius,
    spinVel: TUNING.step0.swivelSpinRad,
    lungeSpeed: TUNING.step0.forwardImpulse,
    holdWindow: {
      minSec: TUNING.step0.holdMinSec,
      maxSec: TUNING.step0.holdMaxSec,
      trackRateRad: TUNING.step0.turnRateRad,
      bonusDamageMult: 1.06,
    },
    hitstopTier: 'light',
    isHeavy: false,
    guardBreak: false,
    roomDestruction: 0.35,
    anim: 'p1_flat_org',
  }),
  Object.freeze({
    ...TUNING.step1,
    step: 1,
    windup: TUNING.step1.windupSec,
    active: TUNING.step1.activeSec,
    recovery: TUNING.step1.recoverySec,
    damage: TUNING.step1.slamDamage,
    poiseDamage: TUNING.step1.slamPoiseDamage,
    staminaDamage: TUNING.step1.slamStaminaDamage,
    range: TUNING.step1.shrapnelRadius,
    radius: TUNING.step1.slamRadius,
    arcRad: Math.PI * 2,
    spinVel: TUNING.step1.swivelSpinRad,
    lungeSpeed: TUNING.step1.forwardImpulse,
    holdWindow: {
      minSec: TUNING.step1.holdMinSec,
      maxSec: TUNING.step1.holdMaxSec,
      trackRateRad: TUNING.step1.turnRateRad,
      bonusDamageMult: 1 + TUNING.step1.slamOverchargeBonusMult,
    },
    hitstopTier: 'heavy',
    isHeavy: true,
    guardBreak: true,
    roomDestruction: 0.72,
    anim: 'p1_flat_org',
  }),
  Object.freeze({
    ...TUNING.step2,
    step: 2,
    windup: TUNING.step2.windupSec,
    active: TUNING.step2.activeSec,
    recovery: TUNING.step2.recoverySec,
    damage: TUNING.step2.innerDamage + TUNING.step2.ring2Damage,
    poiseDamage: TUNING.step2.innerPoiseDamage,
    staminaDamage: TUNING.step2.innerStaminaDamage,
    range: TUNING.step2.ring2OuterRadius,
    radius: TUNING.step2.innerRadius,
    arcRad: Math.PI * 2,
    spinVel: TUNING.step2.spinRad,
    lungeSpeed: 2.4,
    holdWindow: {
      minSec: TUNING.step2.holdMinSec,
      maxSec: TUNING.step2.holdMaxSec,
      trackRateRad: TUNING.step2.turnRateRad,
      bonusDamageMult: 1.12,
    },
    hitstopTier: 'heavy',
    isHeavy: true,
    guardBreak: true,
    unparryable: true,
    roomDestruction: 0.88,
    anim: 'p1_flat_org',
  }),
]);

// =============================================================================
// PURE MATH & STATE HELPERS (Headless-Safe, Zero External Deps)
// =============================================================================
function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function clampStep(step) {
  const n = Number(step);
  if (!Number.isFinite(n) || n <= 0) return 0;
  if (n >= 2) return 2;
  return 1;
}

function forwardVec(yaw) {
  return { x: Math.sin(yaw), z: Math.cos(yaw) };
}

function rightVec(yaw) {
  return { x: -Math.cos(yaw), z: Math.sin(yaw) };
}

function normalizeAngle(rad) {
  let a = rad;
  a = Number.isFinite(a) ? a - Math.PI * 2 * Math.round(a / (Math.PI * 2)) : 0;
  return a;
}

function distXZ(ax, az, bx, bz) {
  return Math.hypot(bx - ax, bz - az);
}

function getBossCoords(boss) {
  if (!boss) return { x: 0, y: 0, z: 0, yaw: 0 };
  return {
    x: boss.x ?? boss.pos?.x ?? 0,
    y: boss.y ?? boss.pos?.y ?? 0,
    z: boss.z ?? boss.pos?.z ?? 0,
    yaw: boss.yaw ?? boss.facingYaw ?? 0,
  };
}

function setBossYaw(boss, yaw) {
  if (!boss) return;
  const wrapped = normalizeAngle(yaw);
  if (typeof boss.yaw === 'number') boss.yaw = wrapped;
  if (typeof boss.facingYaw === 'number') boss.facingYaw = wrapped;
}

function isNearBoardroomWhiteboard(boss) {
  const bz = WORLD.ZONES?.BOARDROOM;
  if (!boss || !bz) return false;
  const c = getBossCoords(boss);
  return distXZ(c.x, c.z, bz.x, bz.z) <= TUNING.boardroomSynergyRadius;
}

function setChainMemory(boss, key, value) {
  if (!boss || typeof boss !== 'object') return;
  if (!boss._flatOrgChain || typeof boss._flatOrgChain !== 'object') {
    boss._flatOrgChain = {};
  }
  boss._flatOrgChain[key] = value;
}

function getChainMemory(boss, key, fallback = false) {
  return boss?._flatOrgChain?.[key] ?? fallback;
}

function applyHeatDelta(boss, delta) {
  if (!boss || !Number.isFinite(delta)) return;
  if (typeof boss.heat === 'number') {
    boss.heat = clamp(boss.heat + delta, 0, 100);
  }
}

function softTrackTarget(boss, target, rateRadPerSec, dt) {
  if (!boss || !target || dt <= 0) return;
  const bc = getBossCoords(boss);
  const tx = target.x ?? target.pos?.x ?? 0;
  const tz = target.z ?? target.pos?.z ?? 0;
  const dx = tx - bc.x;
  const dz = tz - bc.z;
  if (dx * dx + dz * dz < 0.04) return;
  const desiredYaw = Math.atan2(dx, dz);
  const diff = normalizeAngle(desiredYaw - bc.yaw);
  const maxTurn = rateRadPerSec * dt;
  const delta = clamp(diff, -maxTurn, maxTurn);
  setBossYaw(boss, bc.yaw + delta);
  if (typeof boss.angularVel === 'number') {
    boss.angularVel = delta / Math.max(dt, 1e-4);
  }
}

export function getStepConfig(comboStep = 0, delayHeldSec = 0, overcharged = false) {
  const idx = clampStep(comboStep);
  const cfg = COMBO_STEPS[idx];
  const held = clamp(Number(delayHeldSec) || 0, cfg.holdMinSec, cfg.holdMaxSec);
  const holdRatio = cfg.holdMaxSec > 0 ? held / cfg.holdMaxSec : 0;
  return {
    step: idx,
    id: cfg.id,
    name: cfg.label,
    windupSec: cfg.windupSec,
    holdMaxSec: cfg.holdMaxSec,
    activeSec: cfg.activeSec,
    recoverySec: cfg.recoverySec,
    trackingSpeedMult: cfg.trackingSpeedMult,
    heatDelta: cfg.heatDelta,
    hyperArmor: cfg.hyperArmor,
    holdRatio,
    overcharged: idx === 1 ? holdRatio >= 0.5 : idx === 2 ? Boolean(overcharged) : false,
    animId: 'p1_flat_org',
  };
}

// =============================================================================
// CALLER A: src/contracts/attack.js (@11 game-engine.js) PURE 60Hz HOOKS
// =============================================================================

function getContractBag(ctx) {
  if (ctx && typeof ctx.custom === 'object' && ctx.custom !== null) {
    return ctx.custom;
  }
  const active = ctx?.boss?.activeAttack;
  if (active && typeof active === 'object') {
    if (!active.custom || typeof active.custom !== 'object') {
      active.custom = {};
    }
    return active.custom;
  }
  if (ctx && typeof ctx.scratch === 'object' && ctx.scratch !== null) {
    return ctx.scratch;
  }
  if (ctx && typeof ctx === 'object') {
    if (!ctx._flatOrgBag) ctx._flatOrgBag = {};
    return ctx._flatOrgBag;
  }
  return {};
}

function handleContractWindup(ctx) {
  const boss = ctx.boss;
  const bc = getBossCoords(boss);
  const step = clampStep(ctx.comboStep);
  const bag = getContractBag(ctx);
  const fwd = forwardVec(bc.yaw);

  if (step === 0) {
    setChainMemory(boss, 'step1Connected', false);
    setChainMemory(boss, 'step1GuardBroke', false);
    setChainMemory(boss, 'lastHoldSec', 0);
  }

  const nearBoardroom = step === 2 && isNearBoardroomWhiteboard(boss);
  const overcharged =
    step === 2 &&
    (Boolean(getChainMemory(boss, 'step1Connected', false)) ||
      Boolean(getChainMemory(boss, 'step1GuardBroke', false)) ||
      nearBoardroom);

  const stepCfg = COMBO_STEPS[step];
  if (boss.activeAttack && typeof boss.activeAttack === 'object') {
    boss.activeAttack.windupSec = stepCfg.windupSec;
    boss.activeAttack.activeSec = stepCfg.activeSec;
    boss.activeAttack.recoverySec = stepCfg.recoverySec;
  }

  bag.step = step;
  bag.stage = 'WINDUP';
  bag.stageTime = 0;
  bag.activeStarted = false;
  bag.activeTime = 0;
  bag.releaseFlashed = false;
  bag.lockedYaw = bc.yaw;
  bag.headingLocked = false;
  bag.overcharged = overcharged;
  bag.nearBoardroom = nearBoardroom;
  bag.hitTriggered = false;
  bag.shrapnelSpawned = false;
  bag.ring1Spawned = false;
  bag.surgeSpawned = false;
  bag.ring2Spawned = false;
  bag.lastHoldPulseIdx = -1;
  bag.slamPoint = {
    x: bc.x + fwd.x * TUNING.step1.slamOffsetForward,
    z: bc.z + fwd.z * TUNING.step1.slamOffsetForward,
  };
  bag.waveOrigin = { x: bc.x, z: bc.z };

  applyHeatDelta(boss, stepCfg.heatDelta);

  if (step === 0) {
    const s = TUNING.step0;
    ctx.applyBossImpulse?.(-fwd.x * 1.1, -fwd.z * 1.1, -3.2);
    ctx.spawnTelegraph?.({
      shape: TELEGRAPH_SHAPE.CONE,
      x: bc.x + fwd.x * s.offsetForward,
      z: bc.z + fwd.z * s.offsetForward,
      yaw: bc.yaw,
      radius: s.radius,
      angle: s.arcRad,
      followBoss: true,
      lockBeforeActiveSec: s.lockBeforeActiveSec,
      duration: s.windupSec + s.holdMaxSec,
      color: s.telegraphColor,
    });
    ctx.emitSfx?.('boss_telegraph_light', { x: bc.x, y: 1.2, z: bc.z, pitch: 1.05 });
    ctx.emitVfx?.('flat_org_step0_windup', {
      x: bc.x, y: bc.y, z: bc.z, yaw: bc.yaw, duration: s.windupSec,
    });
    return;
  }

  if (step === 1) {
    const s = TUNING.step1;
    ctx.applyBossImpulse?.(fwd.x * s.backTiltImpulse, fwd.z * s.backTiltImpulse, 2.4);
    if (typeof boss.tiltX === 'number') boss.tiltX = -0.22;

    ctx.spawnTelegraph?.({
      shape: TELEGRAPH_SHAPE.CIRCLE,
      x: bag.slamPoint.x,
      z: bag.slamPoint.z,
      yaw: bc.yaw,
      radius: s.slamRadius,
      followBoss: true,
      offsetForward: s.slamOffsetForward,
      lockBeforeActiveSec: s.lockBeforeActiveSec,
      duration: s.windupSec + s.holdMaxSec,
      color: s.telegraphColorBase,
    });
    ctx.spawnTelegraph?.({
      shape: TELEGRAPH_SHAPE.CONE,
      x: bc.x + fwd.x * s.shrapnelOffsetForward,
      z: bc.z + fwd.z * s.shrapnelOffsetForward,
      yaw: bc.yaw,
      radius: s.shrapnelRadius,
      angle: s.shrapnelArcRad,
      followBoss: true,
      offsetForward: s.shrapnelOffsetForward,
      lockBeforeActiveSec: s.lockBeforeActiveSec,
      duration: s.windupSec + s.holdMaxSec,
      color: '#1aff7a',
    });

    ctx.emitSfx?.('boss_telegraph_heavy', { x: bc.x, y: 1.8, z: bc.z, pitch: 1.08 });
    ctx.emitVfx?.('flat_org_monitor_hoist', {
      x: bc.x, y: bc.y, z: bc.z, yaw: bc.yaw, windupSec: s.windupSec, holdMaxSec: s.holdMaxSec,
    });
    return;
  }

  // Step 2 — "No Middle Management" Flat-Org Ground Wave
  const s = TUNING.step2;
  const reachMult = overcharged ? s.overchargeReachMult : 1.0;
  const color = overcharged ? s.telegraphColorOvercharged : s.telegraphColorBase;

  ctx.applyBossImpulse?.(0, 0, -5.0);
  if (typeof boss.tiltX === 'number') boss.tiltX = 0.14;

  ctx.spawnTelegraph?.({
    shape: TELEGRAPH_SHAPE.CIRCLE,
    x: bc.x,
    z: bc.z,
    yaw: bc.yaw,
    radius: s.innerRadius,
    followBoss: true,
    lockBeforeActiveSec: s.lockBeforeActiveSec,
    duration: s.windupSec,
    color,
  });
  ctx.spawnTelegraph?.({
    shape: TELEGRAPH_SHAPE.RING,
    x: bc.x,
    z: bc.z,
    yaw: bc.yaw,
    innerRadius: s.ring1InnerRadius,
    radius: s.ring2OuterRadius * reachMult,
    followBoss: false,
    duration: s.windupSec + s.ring2DelaySec,
    color,
  });
  ctx.spawnTelegraph?.({
    shape: TELEGRAPH_SHAPE.CONE,
    x: bc.x,
    z: bc.z,
    yaw: bc.yaw,
    radius: s.surgeRadius * reachMult,
    angle: s.surgeArcRad,
    followBoss: true,
    lockBeforeActiveSec: s.lockBeforeActiveSec,
    duration: s.windupSec + s.surgeDelaySec,
    color: '#ffc845',
  });

  ctx.emitSfx?.('boss_telegraph_heavy', {
    x: bc.x, y: 1.0, z: bc.z, pitch: overcharged ? 1.22 : 0.96,
  });
  ctx.emitVfx?.('flat_org_wave_windup', {
    x: bc.x, y: bc.y, z: bc.z, yaw: bc.yaw,
    radius: s.ring2OuterRadius * reachMult,
    overcharged,
    nearBoardroom,
    duration: s.windupSec,
  });
}

function handleContractTick(ctx) {
  if (isEngineCall(ctx)) return; // the controller has just moved the clock, and every blow is already handed over
  const boss = ctx.boss;
  const bc = getBossCoords(boss);
  const dt = ctx.dt || 1 / 60;
  const bag = getContractBag(ctx);
  const step = clampStep(bag.step ?? ctx.comboStep);
  const cfg = COMBO_STEPS[step];
  const delayHeld = clamp(
    Number(ctx.delayHeldSec ?? boss.holdDelayElapsed) || 0,
    cfg.holdMinSec,
    cfg.holdMaxSec
  );
  const stage = String(
    boss.activeAttack?.stage || boss.state || bag.stage || 'WINDUP'
  ).toUpperCase();

  if (!bag.slamPoint) {
    const fwdInit = forwardVec(bc.yaw);
    bag.slamPoint = {
      x: bc.x + fwdInit.x * TUNING.step1.slamOffsetForward,
      z: bc.z + fwdInit.z * TUNING.step1.slamOffsetForward,
    };
  }
  if (!bag.waveOrigin) {
    bag.waveOrigin = { x: bc.x, z: bc.z };
  }

  bag.stageTime = (bag.stageTime || 0) + dt;

  if ((stage === 'WINDUP' || stage === 'WINDUP_HOLD') && !bag.activeStarted) {
    const totalWindup = (boss.activeAttack?.windupSec ?? cfg.windupSec) + delayHeld;
    const remaining = totalWindup - ctx.elapsed;

    if (remaining > cfg.lockBeforeActiveSec) {
      softTrackTarget(boss, ctx.target, 3.4 * cfg.trackingSpeedMult, dt);
      const nextBc = getBossCoords(boss);
      bag.lockedYaw = nextBc.yaw;
      if (step === 1) {
        const fwd = forwardVec(nextBc.yaw);
        bag.slamPoint.x = nextBc.x + fwd.x * TUNING.step1.slamOffsetForward;
        bag.slamPoint.z = nextBc.z + fwd.z * TUNING.step1.slamOffsetForward;
      }
    } else if (!bag.headingLocked) {
      bag.headingLocked = true;
      bag.lockedYaw = bc.yaw;
    }

    // Step 1 Interactive Hold-Overcharge pulses
    if (step === 1 && delayHeld > 0.04) {
      const holdRatio = clamp(delayHeld / TUNING.step1.holdMaxSec, 0, 1);
      const pulseIdx = Math.floor(holdRatio * 3);
      if (pulseIdx > bag.lastHoldPulseIdx) {
        bag.lastHoldPulseIdx = pulseIdx;
        ctx.emitSfx?.('boss_telegraph_light', {
          x: bc.x, y: 2.1, z: bc.z, pitch: 0.92 + holdRatio * 0.48, volume: 0.65 + holdRatio * 0.3,
        });
        ctx.emitVfx?.('flat_org_monitor_overcharge_pulse', {
          x: bc.x, y: bc.y + 2.2, z: bc.z, yaw: bc.yaw,
          holdRatio, slamX: bag.slamPoint.x, slamZ: bag.slamPoint.z,
        });
      }
      if (typeof boss.tiltX === 'number') {
        boss.tiltX = -0.22 - holdRatio * 0.14;
      }
    }

    // Final-100ms Release Flash (fair human + AI tell!)
    if (!bag.releaseFlashed && remaining <= TUNING.releaseFlashLeadSec) {
      bag.releaseFlashed = true;
      ctx.emitVfx?.('telegraph_release_flash', {
        attackId: 'p1_flat_org_combo',
        step,
        x: bc.x,
        y: bc.y + (step === 1 ? 2.35 : 1.45),
        z: bc.z,
        yaw: bag.lockedYaw,
        color: step === 1 ? '#fff3c4' : '#b8ffd8',
        isDelayedRollCatch: step === 1 && delayHeld >= TUNING.step1.conditionedDelayThresholdSec,
      });
    }
    return;
  }

  if (bag.activeStarted && (stage === 'ACTIVE' || bag.activeTime < cfg.activeSec + 0.05)) {
    bag.activeTime = (bag.activeTime || 0) + dt;

    // Step 1 delayed tempered-glass forward shrapnel cone (+0.06s)
    if (step === 1 && !bag.shrapnelSpawned && bag.activeTime >= TUNING.step1.shrapnelDelaySec) {
      bag.shrapnelSpawned = true;
      const s = TUNING.step1;
      const holdRatio = clamp((bag.resolvedDelayHeldSec ?? delayHeld) / s.holdMaxSec, 0, 1);
      const yaw = bag.lockedYaw ?? bc.yaw;
      const fwd = forwardVec(yaw);
      const shrapnelRadius = s.shrapnelRadius + s.shrapnelMaxBonusRadius * holdRatio;

      ctx.spawnHitbox?.({
        shape: HITBOX_SHAPE.CONE,
        x: bc.x + fwd.x * s.shrapnelOffsetForward,
        y: 0.9,
        z: bc.z + fwd.z * s.shrapnelOffsetForward,
        yaw,
        radius: shrapnelRadius,
        angle: s.shrapnelArcRad,
        height: 2.2,
        damage: Math.round(s.shrapnelDamage * (1 + 0.15 * holdRatio)),
        staminaDamage: s.shrapnelStaminaDamage,
        poiseDamage: s.shrapnelPoiseDamage,
        knockback: s.shrapnelKnockback,
        damageType: DAMAGE_TYPE.SILICON_ENERGY,
        destroysProps: true,
        durationSec: 0.12,
      });

      ctx.emitVfx?.('glass_shatter', {
        pos: { x: bag.slamPoint.x, y: 0.35, z: bag.slamPoint.z },
        scale: 1.2 + holdRatio * 0.4,
      });
    }

    // Step 2 multi-beat expanding 60-Direct-Report starburst waves
    if (step === 2) {
      const s = TUNING.step2;
      const reachMult = bag.overcharged ? s.overchargeReachMult : 1.0;
      const dmgMult = bag.overcharged ? s.overchargeDamageMult : 1.0;
      const ox = bag.waveOrigin.x;
      const oz = bag.waveOrigin.z;
      const yaw = bag.lockedYaw ?? bc.yaw;
      const fwd = forwardVec(yaw);

      if (!bag.ring1Spawned && bag.activeTime >= s.ring1DelaySec) {
        bag.ring1Spawned = true;
        const outerR = s.ring1OuterRadius * reachMult;
        ctx.spawnHitbox?.({
          shape: HITBOX_SHAPE.RING,
          x: ox, y: 0.45, z: oz, yaw,
          innerRadius: s.ring1InnerRadius,
          radius: outerR,
          height: 1.15,
          damage: Math.round(s.ring1Damage * dmgMult),
          staminaDamage: s.ring1StaminaDamage,
          poiseDamage: s.ring1PoiseDamage,
          knockback: s.ring1Knockback,
          damageType: DAMAGE_TYPE.SHOCKWAVE,
          destroysProps: true,
          durationSec: 0.14,
        });
        ctx.emitVfx?.('shockwave', {
          pos: { x: ox, y: 0.1, z: oz },
          color: bag.overcharged ? 0xffc845 : 0x1aff7a,
          meta: { radius: outerR, duration: 0.42 },
        });
        ctx.addCameraTrauma?.(0.24, 0.015);
      }

      if (!bag.surgeSpawned && bag.activeTime >= s.surgeDelaySec) {
        bag.surgeSpawned = true;
        const surgeR = s.surgeRadius * reachMult;
        ctx.spawnHitbox?.({
          shape: HITBOX_SHAPE.CONE,
          x: ox, y: 0.6, z: oz, yaw,
          radius: surgeR,
          angle: s.surgeArcRad,
          height: 1.5,
          damage: Math.round(s.surgeDamage * dmgMult),
          staminaDamage: s.surgeStaminaDamage,
          poiseDamage: s.surgePoiseDamage,
          knockback: s.surgeKnockback,
          damageType: DAMAGE_TYPE.SILICON_ENERGY,
          destroysProps: true,
          durationSec: 0.14,
        });
        ctx.wreckPropsInRadius?.(
          ox + fwd.x * (surgeR * 0.65),
          oz + fwd.z * (surgeR * 0.65),
          4.0,
          s.propWreckForce * 0.85
        );
      }

      if (!bag.ring2Spawned && bag.activeTime >= s.ring2DelaySec) {
        bag.ring2Spawned = true;
        const outerR = s.ring2OuterRadius * reachMult;
        const innerR = s.ring2InnerRadius * (bag.overcharged ? 1.08 : 1.0);
        ctx.spawnHitbox?.({
          shape: HITBOX_SHAPE.RING,
          x: ox, y: 0.5, z: oz, yaw,
          innerRadius: innerR,
          radius: outerR,
          height: 1.25,
          damage: Math.round(s.ring2Damage * dmgMult),
          staminaDamage: s.ring2StaminaDamage,
          poiseDamage: s.ring2PoiseDamage,
          knockback: s.ring2Knockback,
          damageType: DAMAGE_TYPE.SHOCKWAVE,
          destroysProps: true,
          durationSec: 0.16,
        });
        ctx.emitSfx?.('env_marble_crack', {
          x: ox, y: 0.6, z: oz, pitch: bag.overcharged ? 0.88 : 0.96, volume: 0.9,
        });
        ctx.emitVfx?.('shockwave', {
          pos: { x: ox, y: 0.1, z: oz },
          color: bag.overcharged ? 0xffc845 : 0x1aff7a,
          meta: { radius: outerR, duration: 0.5 },
        });
        ctx.addCameraTrauma?.(bag.overcharged ? 0.42 : 0.32, 0.025);
      }
    }
  }
}

/**
 * GameEngine calls onActive/onTick once more in the same step, and only what is struck in that call counts. It strikes
 * and pushes the chair; sound, sparks and glass have already come from the controller's call and would come twice.
 */
function strikeOnly(ctx) {
  const quiet = Object.create(ctx);
  quiet.emitSfx = quiet.emitVfx = quiet.requestBroadcastShot = () => {};
  return quiet;
}

function isEngineCall(ctx) {
  return typeof ctx?.wasEmitted === 'function';
}

function handleContractActive(callCtx) {
  const ctx = isEngineCall(callCtx) ? strikeOnly(callCtx) : callCtx;
  const boss = ctx.boss;
  const bc = getBossCoords(boss);
  const bag = getContractBag(ctx);
  const step = clampStep(bag.step ?? ctx.comboStep);
  const cfg = COMBO_STEPS[step];
  const delayHeld = clamp(
    Number(ctx.delayHeldSec ?? boss.holdDelayElapsed) || 0,
    cfg.holdMinSec,
    cfg.holdMaxSec
  );
  const yaw = bag.lockedYaw ?? bc.yaw;
  const fwd = forwardVec(yaw);
  const right = rightVec(yaw);

  if (!bag.slamPoint) {
    bag.slamPoint = {
      x: bc.x + fwd.x * TUNING.step1.slamOffsetForward,
      z: bc.z + fwd.z * TUNING.step1.slamOffsetForward,
    };
  }
  if (!bag.waveOrigin) {
    bag.waveOrigin = { x: bc.x, z: bc.z };
  }

  bag.stage = 'ACTIVE';
  bag.activeStarted = true;
  bag.activeTime = 0;
  bag.resolvedDelayHeldSec = delayHeld;

  if (step === 0) {
    const s = TUNING.step0;
    ctx.applyBossImpulse?.(
      fwd.x * s.forwardImpulse + right.x * 0.9,
      fwd.z * s.forwardImpulse + right.z * 0.9,
      s.swivelSpinRad
    );
    if (typeof boss.tiltZ === 'number') boss.tiltZ = 0.16;

    ctx.spawnHitbox?.({
      shape: HITBOX_SHAPE.CONE,
      x: bc.x + fwd.x * s.offsetForward,
      y: 1.05,
      z: bc.z + fwd.z * s.offsetForward,
      yaw,
      radius: s.radius,
      angle: s.arcRad,
      height: 2.0,
      damage: s.damage,
      staminaDamage: s.staminaDamage,
      poiseDamage: s.poiseDamage,
      knockback: s.knockback,
      damageType: DAMAGE_TYPE.PHYSICAL,
      destroysProps: true,
      durationSec: s.activeSec,
    });
    ctx.wreckPropsInRadius?.(bc.x + fwd.x * 2.2, bc.z + fwd.z * 2.2, s.propWreckRadius, s.propWreckForce);
    ctx.addCameraTrauma?.(0.22, 0.015);
    ctx.emitSfx?.('p1_09_combo_whip', { x: bc.x, y: 1.2, z: bc.z, pitch: 1.02 });
    ctx.emitVfx?.('caster_sparks', { pos: { x: bc.x, y: 0.08, z: bc.z }, scale: 1.1 });
    ctx.emitVfx?.('flat_org_whip_slash', {
      x: bc.x, y: bc.y + 1.12, z: bc.z, yaw, radius: s.radius, arcRad: s.arcRad, duration: 0.34,
    });
    return;
  }

  if (step === 1) {
    const s = TUNING.step1;
    const holdRatio = clamp(delayHeld / s.holdMaxSec, 0, 1);
    const dmgScale = 1 + s.slamOverchargeBonusMult * holdRatio;
    const slamX = bc.x + fwd.x * s.slamOffsetForward;
    const slamZ = bc.z + fwd.z * s.slamOffsetForward;

    bag.slamPoint.x = slamX;
    bag.slamPoint.z = slamZ;
    setChainMemory(boss, 'lastHoldSec', delayHeld);

    ctx.applyBossImpulse?.(fwd.x * s.forwardImpulse, fwd.z * s.forwardImpulse, s.swivelSpinRad);
    if (typeof boss.tiltX === 'number') boss.tiltX = 0.24;

    ctx.spawnHitbox?.({
      shape: HITBOX_SHAPE.CYLINDER,
      x: slamX,
      y: 0.9,
      z: slamZ,
      yaw,
      radius: s.slamRadius * (1 + 0.08 * holdRatio),
      height: 2.6,
      damage: Math.round(s.slamDamage * dmgScale),
      staminaDamage: Math.round(s.slamStaminaDamage * (1 + 0.15 * holdRatio)),
      poiseDamage: Math.round(s.slamPoiseDamage * dmgScale),
      knockback: s.slamKnockback * (1 + 0.15 * holdRatio),
      damageType: DAMAGE_TYPE.PHYSICAL,
      destroysProps: true,
      durationSec: s.activeSec,
    });
    // Pre-schedule delayed forward tempered-glass shrapnel cone (+0.06s via hitDelaySec)
    // so GameEngine (which invokes onActive once) AND BossController both fire it cleanly with ZERO double-spawn!
    bag.shrapnelSpawned = true;
    const shrapnelRadius = s.shrapnelRadius + s.shrapnelMaxBonusRadius * holdRatio;
    ctx.spawnHitbox?.({
      shape: HITBOX_SHAPE.CONE,
      x: bc.x + fwd.x * s.shrapnelOffsetForward,
      y: 0.9,
      z: bc.z + fwd.z * s.shrapnelOffsetForward,
      yaw,
      radius: shrapnelRadius,
      angle: s.shrapnelArcRad,
      height: 2.2,
      damage: Math.round(s.shrapnelDamage * (1 + 0.15 * holdRatio)),
      staminaDamage: s.shrapnelStaminaDamage,
      poiseDamage: s.shrapnelPoiseDamage,
      knockback: s.shrapnelKnockback,
      damageType: DAMAGE_TYPE.SILICON_ENERGY,
      destroysProps: true,
      hitDelaySec: s.shrapnelDelaySec,
      durationSec: 0.14,
    });

    ctx.wreckPropsInRadius?.(
      slamX, slamZ, s.propWreckRadius + holdRatio * 1.1, s.propWreckForce * (1 + 0.25 * holdRatio)
    );
    ctx.addCameraTrauma?.(0.45 + holdRatio * 0.22, 0.032 + holdRatio * 0.015);
    ctx.emitSfx?.('p1_09_combo_smash', {
      x: slamX, y: 0.8, z: slamZ, pitch: 1.0 - holdRatio * 0.12, volume: 1.0,
    });
    ctx.emitVfx?.('glass_shatter', { pos: { x: slamX, y: 0.4, z: slamZ }, scale: 1.35 + holdRatio * 0.35 });
    ctx.emitVfx?.('decal', { pos: { x: slamX, y: 0.02, z: slamZ }, meta: { decalType: 'glass', radius: 3.1 } });
    ctx.emitVfx?.('flat_org_monitor_shatter', {
      x: slamX, y: 0.2, z: slamZ, yaw, holdRatio,
      isDelayedRollCatch: delayHeld >= s.conditionedDelayThresholdSec,
      radius: s.slamRadius,
    });
    return;
  }

  // Step 2: 60-Direct-Report Flat-Org Starburst Eruption
  const s = TUNING.step2;
  const reachMult = bag.overcharged ? s.overchargeReachMult : 1.0;
  const dmgMult = bag.overcharged ? s.overchargeDamageMult : 1.0;
  bag.waveOrigin.x = bc.x;
  bag.waveOrigin.z = bc.z;

  ctx.applyBossImpulse?.(fwd.x * 2.1, fwd.z * 2.1, s.spinRad);
  if (typeof boss.tiltX === 'number') boss.tiltX = 0.0;

  // Beat 3A (t = 0.00s): Point-blank 360° anti-flank shockwave
  ctx.spawnHitbox?.({
    shape: HITBOX_SHAPE.CYLINDER,
    x: bc.x, y: 0.6, z: bc.z, yaw,
    radius: s.innerRadius,
    height: 1.9,
    damage: Math.round(s.innerDamage * dmgMult),
    staminaDamage: s.innerStaminaDamage,
    poiseDamage: s.innerPoiseDamage,
    knockback: s.innerKnockback,
    damageType: DAMAGE_TYPE.SHOCKWAVE,
    destroysProps: true,
    hitDelaySec: 0,
    durationSec: 0.14,
  });

  // Pre-schedule Beats 3B (+0.18s Ring 1), 3D (+0.26s CEO Surge Cone), and 3C (+0.44s Ring 2)
  // via hitDelaySec so GameEngine executes the full 60-Direct-Report Starburst Wave cleanly!
  bag.ring1Spawned = true;
  bag.surgeSpawned = true;
  bag.ring2Spawned = true;

  ctx.spawnHitbox?.({
    shape: HITBOX_SHAPE.RING,
    x: bc.x, y: 0.45, z: bc.z, yaw,
    innerRadius: s.ring1InnerRadius,
    radius: s.ring1OuterRadius * reachMult,
    height: 1.15,
    damage: Math.round(s.ring1Damage * dmgMult),
    staminaDamage: s.ring1StaminaDamage,
    poiseDamage: s.ring1PoiseDamage,
    knockback: s.ring1Knockback,
    damageType: DAMAGE_TYPE.SHOCKWAVE,
    destroysProps: true,
    hitDelaySec: s.ring1DelaySec,
    durationSec: 0.14,
  });

  ctx.spawnHitbox?.({
    shape: HITBOX_SHAPE.CONE,
    x: bc.x, y: 0.6, z: bc.z, yaw,
    radius: s.surgeRadius * reachMult,
    angle: s.surgeArcRad,
    height: 1.5,
    damage: Math.round(s.surgeDamage * dmgMult),
    staminaDamage: s.surgeStaminaDamage,
    poiseDamage: s.surgePoiseDamage,
    knockback: s.surgeKnockback,
    damageType: DAMAGE_TYPE.SILICON_ENERGY,
    destroysProps: true,
    hitDelaySec: s.surgeDelaySec,
    durationSec: 0.14,
  });

  ctx.spawnHitbox?.({
    shape: HITBOX_SHAPE.RING,
    x: bc.x, y: 0.5, z: bc.z, yaw,
    innerRadius: s.ring2InnerRadius * (bag.overcharged ? 1.08 : 1.0),
    radius: s.ring2OuterRadius * reachMult,
    height: 1.25,
    damage: Math.round(s.ring2Damage * dmgMult),
    staminaDamage: s.ring2StaminaDamage,
    poiseDamage: s.ring2PoiseDamage,
    knockback: s.ring2Knockback,
    damageType: DAMAGE_TYPE.SHOCKWAVE,
    destroysProps: true,
    hitDelaySec: s.ring2DelaySec,
    durationSec: 0.16,
  });

  ctx.wreckPropsInRadius?.(
    bc.x, bc.z, s.propWreckRadius * reachMult, s.propWreckForce * (bag.overcharged ? 1.25 : 1.0)
  );
  ctx.addCameraTrauma?.(bag.overcharged ? 0.56 : 0.42, bag.overcharged ? 0.042 : 0.03);
  ctx.emitSfx?.('p1_09_combo_smash', {
    x: bc.x, y: 0.8, z: bc.z, pitch: bag.overcharged ? 0.86 : 0.92, volume: 1.0,
  });
  ctx.emitVfx?.('shockwave', {
    pos: { x: bc.x, y: 0.1, z: bc.z },
    color: bag.overcharged ? 0xffc845 : 0x1aff7a,
    meta: { radius: s.innerRadius * 1.4, duration: 0.36, dome: true },
  });
  ctx.emitVfx?.('flat_org_starburst_erupt', {
    x: bc.x, y: 0.04, z: bc.z, yaw,
    maxRadius: s.ring2OuterRadius * reachMult,
    overcharged: bag.overcharged,
    nearBoardroom: bag.nearBoardroom,
    duration: s.activeSec + 0.45,
  });
}

function handleContractRecovery(ctx) {
  const boss = ctx.boss;
  const bc = getBossCoords(boss);
  const bag = getContractBag(ctx);
  const step = clampStep(bag.step ?? ctx.comboStep);
  bag.stage = 'RECOVERY';

  if (typeof boss.tiltX === 'number') boss.tiltX *= 0.35;
  if (typeof boss.tiltZ === 'number') boss.tiltZ *= 0.35;

  if (step === 2) {
    ctx.emitVfx?.('flat_org_glasses_glint', {
      x: bc.x, y: bc.y + 1.62, z: bc.z, yaw: bc.yaw, recoverySec: TUNING.step2.recoverySec,
    });
  }
}

function handleContractHit(ctx, hitResult) {
  const boss = ctx.boss;
  const bag = getContractBag(ctx);
  const step = clampStep(bag.step ?? ctx.comboStep);
  bag.hitTriggered = true;

  if (step === 1) {
    setChainMemory(boss, 'step1Connected', true);
    if (hitResult?.guardBroken) {
      setChainMemory(boss, 'step1GuardBroke', true);
    }
  }
}

// =============================================================================
// CALLER B: src/attacks/p1/registry.js (@25) — onStart / onUpdate / onCancel
// Full interactive 3-hit variable-delay combo inside a single registry instance!
// =============================================================================

function initRegistryStep(inst, step, ctx) {
  const bc = getBossCoords(ctx.boss);
  const cfg = COMBO_STEPS[step];
  const fwd = forwardVec(bc.yaw);

  if (step === 0) {
    setChainMemory(ctx.boss, 'step1Connected', false);
    setChainMemory(ctx.boss, 'step1GuardBroke', false);
  }

  const nearBoardroom = step === 2 && isNearBoardroomWhiteboard(ctx.boss);
  const overcharged =
    step === 2 &&
    (Boolean(getChainMemory(ctx.boss, 'step1Connected', false)) ||
      Boolean(getChainMemory(ctx.boss, 'step1GuardBroke', false)) ||
      nearBoardroom);

  inst.step = step;
  inst.phase = 'windup';
  inst.stepElapsed = 0;
  inst.holdElapsed = 0;
  inst.activeElapsed = 0;
  inst.recoveryElapsed = 0;
  inst.lockedYaw = bc.yaw;
  inst.overcharged = overcharged;
  inst.nearBoardroom = nearBoardroom;
  inst.chainQueued = false;
  inst.fired = {};

  // Step 0 cools Heat (-8)!
  if (step === 0) {
    ctx.refundHeat?.(Math.abs(TUNING.step0.heatDelta));
  }

  if (step === 0) {
    ctx.applyBossImpulse?.(-fwd.x * 1.1, -fwd.z * 1.1, -3.2);
    ctx.emitSfx?.('boss_telegraph_light', { x: bc.x, z: bc.z, pitch: 1.05 });
  } else if (step === 1) {
    ctx.applyBossImpulse?.(fwd.x * TUNING.step1.backTiltImpulse, fwd.z * TUNING.step1.backTiltImpulse, 2.4);
    ctx.emitSfx?.('boss_telegraph_heavy', { x: bc.x, z: bc.z, pitch: 1.08 });
  } else {
    ctx.applyBossImpulse?.(0, 0, -5.0);
    ctx.emitSfx?.('boss_telegraph_heavy', { x: bc.x, z: bc.z, pitch: overcharged ? 1.22 : 0.96 });
  }

  inst.visualState = {
    step,
    phase: 'windup',
    progress: 0,
    holdRatio: 0,
    overcharged,
    x: bc.x,
    y: bc.y,
    z: bc.z,
    yaw: bc.yaw,
    slamX: bc.x + fwd.x * TUNING.step1.slamOffsetForward,
    slamZ: bc.z + fwd.z * TUNING.step1.slamOffsetForward,
    eventSeq: (inst.visualState?.eventSeq || 0) + 1,
    lastEvent: step === 1 ? 'monitor_hoist' : step === 2 ? 'wave_windup' : 'whip_windup',
  };
}

function registryOnStart(ctx) {
  const startStep = clampStep(ctx?.comboStep ?? ctx?.input?.comboStep ?? 0);
  const inst = {
    id: 'p1_flat_org_combo',
    elapsed: 0,
    step: startStep,
    phase: 'windup',
    stepElapsed: 0,
    holdElapsed: 0,
    activeElapsed: 0,
    recoveryElapsed: 0,
    lockedYaw: getBossCoords(ctx?.boss).yaw,
    overcharged: false,
    nearBoardroom: false,
    chainQueued: false,
    fired: {},
    done: false,
    visualState: {},
  };
  initRegistryStep(inst, startStep, ctx);
  return inst;
}

function registryOnUpdate(inst, ctx, dt) {
  if (!inst || inst.done) return 'done';
  const step = clampStep(inst.step);
  const cfg = COMBO_STEPS[step];
  const boss = ctx.boss;
  const bc = getBossCoords(boss);
  const target = ctx.target;
  const input = ctx.input || {};

  inst.elapsed += dt;
  inst.stepElapsed += dt;

  // Allow queueing next combo step anytime from late active through recovery window!
  if (step < 2 && (inst.phase === 'active' || inst.phase === 'recovery') && input.rePressed) {
    inst.chainQueued = true;
  }

  // ---- WINDUP ----
  if (inst.phase === 'windup') {
    const remaining = Math.max(0, cfg.windupSec - inst.stepElapsed);
    if (remaining > cfg.lockBeforeActiveSec) {
      softTrackTarget(boss, target, cfg.turnRateRad, dt);
      inst.lockedYaw = getBossCoords(boss).yaw;
    }
    const fwd = forwardVec(inst.lockedYaw);
    const prog = clamp(inst.stepElapsed / cfg.windupSec, 0, 1);

    if (step === 0) {
      ctx.emitTelegraph?.({
        id: 'p1_flat_org_s0',
        kind: 'cone',
        x: bc.x + fwd.x * TUNING.step0.offsetForward,
        z: bc.z + fwd.z * TUNING.step0.offsetForward,
        yaw: inst.lockedYaw,
        radius: TUNING.step0.radius,
        angle: TUNING.step0.arcRad,
        progress: prog,
        dangerAt: remaining,
        color: TUNING.step0.telegraphColor,
      });
    } else if (step === 1) {
      const slamX = bc.x + fwd.x * TUNING.step1.slamOffsetForward;
      const slamZ = bc.z + fwd.z * TUNING.step1.slamOffsetForward;
      inst.visualState.slamX = slamX;
      inst.visualState.slamZ = slamZ;
      ctx.emitTelegraph?.({
        id: 'p1_flat_org_s1_slam',
        kind: 'circle',
        x: slamX,
        z: slamZ,
        radius: TUNING.step1.slamRadius,
        progress: prog,
        dangerAt: remaining,
        color: TUNING.step1.telegraphColorBase,
      });
    } else {
      const reachMult = inst.overcharged ? TUNING.step2.overchargeReachMult : 1.0;
      ctx.emitTelegraph?.({
        id: 'p1_flat_org_s2_wave',
        kind: 'ring',
        x: bc.x,
        z: bc.z,
        innerRadius: 0,
        outerRadius: TUNING.step2.ring2OuterRadius * reachMult,
        radius: TUNING.step2.ring2OuterRadius * reachMult,
        progress: prog,
        dangerAt: remaining,
        color: inst.overcharged ? TUNING.step2.telegraphColorOvercharged : TUNING.step2.telegraphColorBase,
      });
    }

    inst.visualState.phase = 'windup';
    inst.visualState.progress = prog;
    inst.visualState.x = bc.x;
    inst.visualState.y = bc.y;
    inst.visualState.z = bc.z;
    inst.visualState.yaw = inst.lockedYaw;

    if (inst.stepElapsed >= cfg.windupSec) {
      if (input.isHeld && cfg.holdMaxSec > 0) {
        inst.phase = 'hold';
        inst.holdElapsed = 0;
      } else {
        inst.phase = 'active';
        inst.activeElapsed = 0;
      }
    }
    return inst.phase;
  }

  // ---- HOLD (Margit Variable-Delay Overcharge!) ----
  if (inst.phase === 'hold') {
    inst.holdElapsed += dt;
    const holdRatio = clamp(inst.holdElapsed / Math.max(0.05, cfg.holdMaxSec), 0, 1);
    softTrackTarget(boss, target, cfg.turnRateRad * 0.85, dt);
    inst.lockedYaw = getBossCoords(boss).yaw;
    const fwd = forwardVec(inst.lockedYaw);
    const slamX = bc.x + fwd.x * TUNING.step1.slamOffsetForward;
    const slamZ = bc.z + fwd.z * TUNING.step1.slamOffsetForward;

    ctx.emitTelegraph?.({
      id: `p1_flat_org_hold_s${step}`,
      kind: step === 1 ? 'circle' : 'cone',
      x: step === 1 ? slamX : bc.x,
      z: step === 1 ? slamZ : bc.z,
      yaw: inst.lockedYaw,
      radius: step === 1 ? TUNING.step1.slamRadius : cfg.radius,
      angle: cfg.arcRad || Math.PI * 2,
      progress: 0.96,
      dangerAt: 0.08,
      color: holdRatio > 0.5 ? '#ff6b1a' : '#ffc845',
    });

    inst.visualState.phase = 'hold';
    inst.visualState.holdRatio = holdRatio;
    inst.visualState.x = bc.x;
    inst.visualState.y = bc.y;
    inst.visualState.z = bc.z;
    inst.visualState.yaw = inst.lockedYaw;
    inst.visualState.slamX = slamX;
    inst.visualState.slamZ = slamZ;

    if (!input.isHeld || inst.holdElapsed >= cfg.holdMaxSec) {
      inst.phase = 'active';
      inst.activeElapsed = 0;
    }
    return inst.phase;
  }

  // ---- ACTIVE ----
  if (inst.phase === 'active') {
    inst.activeElapsed += dt;
    const yaw = inst.lockedYaw;
    const fwd = forwardVec(yaw);
    const right = rightVec(yaw);
    const holdRatio = cfg.holdMaxSec > 0 ? clamp(inst.holdElapsed / cfg.holdMaxSec, 0, 1) : 0;

    if (!inst.fired.main) {
      inst.fired.main = true;

      if (step === 0) {
        const s = TUNING.step0;
        ctx.applyBossImpulse?.(fwd.x * s.forwardImpulse + right.x * 0.9, fwd.z * s.forwardImpulse + right.z * 0.9, s.swivelSpinRad);
        ctx.applyRoomDestruction?.(bc.x + fwd.x * 2.2, bc.z + fwd.z * 2.2, s.propWreckRadius, 0.38, 'p1_flat_org_whip');
        ctx.emitSfx?.('p1_09_combo_whip', { x: bc.x, z: bc.z });
        ctx.emitCamera?.({ shake: 0.22, fovPunch: 0.015 });
        ctx.emitHitbox?.({
          id: `p1_flat_org_s0_${Math.round(inst.elapsed * 1000)}`,
          kind: 'cone',
          x: bc.x + fwd.x * s.offsetForward,
          z: bc.z + fwd.z * s.offsetForward,
          yaw,
          radius: s.radius,
          angle: s.arcRad,
          damage: s.damage,
          poiseDamage: s.poiseDamage,
          staminaPressure: s.staminaDamage,
          knockback: s.knockback,
          hitstop: s.hitstopSec,
          isRollCatchCandidate: true,
          tag: 'p1_flat_org_step0',
          hitOnceKey: `p1_flat_org_s0_${inst.visualState.eventSeq}`,
        });
        inst.visualState.lastEvent = 'whip_slash';
        inst.visualState.eventSeq += 1;
      } else if (step === 1) {
        const s = TUNING.step1;
        const slamX = bc.x + fwd.x * s.slamOffsetForward;
        const slamZ = bc.z + fwd.z * s.slamOffsetForward;
        const dmgScale = 1 + s.slamOverchargeBonusMult * holdRatio;

        inst.visualState.slamX = slamX;
        inst.visualState.slamZ = slamZ;
        ctx.applyBossImpulse?.(fwd.x * s.forwardImpulse, fwd.z * s.forwardImpulse, s.swivelSpinRad);
        ctx.applyRoomDestruction?.(slamX, slamZ, s.propWreckRadius + holdRatio * 1.1, 0.72, 'p1_flat_org_monitor');
        ctx.emitSfx?.('p1_09_combo_smash', { x: slamX, z: slamZ, pitch: 1.0 - holdRatio * 0.12 });
        ctx.emitCamera?.({ shake: 0.48 + holdRatio * 0.22, fovPunch: 0.032 });
        ctx.emitHitbox?.({
          id: `p1_flat_org_s1_${Math.round(inst.elapsed * 1000)}`,
          kind: 'circle',
          x: slamX,
          z: slamZ,
          radius: s.slamRadius * (1 + 0.08 * holdRatio),
          damage: Math.round(s.slamDamage * dmgScale),
          poiseDamage: Math.round(s.slamPoiseDamage * dmgScale),
          staminaPressure: Math.round(s.slamStaminaDamage * (1 + 0.15 * holdRatio)),
          knockback: s.slamKnockback,
          guardBreak: true,
          hitstop: s.hitstopSec,
          isRollCatchCandidate: true,
          tag: 'p1_flat_org_step1_slam',
          hitOnceKey: `p1_flat_org_s1_${inst.visualState.eventSeq}`,
          onHit: () => setChainMemory(boss, 'step1Connected', true),
        });
        inst.visualState.lastEvent = 'monitor_shatter';
        inst.visualState.eventSeq += 1;
      } else {
        const s = TUNING.step2;
        const reachMult = inst.overcharged ? s.overchargeReachMult : 1.0;
        const dmgMult = inst.overcharged ? s.overchargeDamageMult : 1.0;

        inst.waveOrigin = { x: bc.x, z: bc.z };
        ctx.applyBossImpulse?.(fwd.x * 2.1, fwd.z * 2.1, s.spinRad);
        ctx.applyRoomDestruction?.(bc.x, bc.z, s.propWreckRadius * reachMult, 0.88, 'p1_flat_org_wave');
        ctx.emitSfx?.('p1_09_combo_smash', { x: bc.x, z: bc.z, pitch: inst.overcharged ? 0.86 : 0.92 });
        ctx.emitCamera?.({ shake: inst.overcharged ? 0.56 : 0.42, fovPunch: 0.04 });
        ctx.emitHitbox?.({
          id: `p1_flat_org_s2_inner_${Math.round(inst.elapsed * 1000)}`,
          kind: 'circle',
          x: bc.x,
          z: bc.z,
          radius: s.innerRadius,
          damage: Math.round(s.innerDamage * dmgMult),
          poiseDamage: s.innerPoiseDamage,
          staminaPressure: s.innerStaminaDamage,
          knockback: s.innerKnockback,
          unparryable: true,
          guardBreak: true,
          hitstop: s.hitstopSec,
          isRollCatchCandidate: true,
          tag: 'p1_flat_org_step2_inner',
          hitOnceKey: `p1_flat_org_s2_in_${inst.visualState.eventSeq}`,
        });

        // Persistent multi-beat starburst wave hazard (keeps propagating even if recovery begins!)
        ctx.spawnHazard?.({
          id: `p1_flat_org_starburst_${Math.round(inst.elapsed * 1000)}`,
          duration: s.ring2DelaySec + 0.22,
          x: bc.x,
          z: bc.z,
          data: { t: 0, r1: false, surge: false, r2: false },
          update(h, hctx, hdt) {
            h.data.t += hdt;
            if (!h.data.r1 && h.data.t >= s.ring1DelaySec) {
              h.data.r1 = true;
              hctx.emitHitbox?.({
                id: `${h.id}_r1`,
                kind: 'ring',
                x: h.x,
                z: h.z,
                innerRadius: s.ring1InnerRadius,
                radius: s.ring1OuterRadius * reachMult,
                damage: Math.round(s.ring1Damage * dmgMult),
                poiseDamage: s.ring1PoiseDamage,
                staminaPressure: s.ring1StaminaDamage,
                knockback: s.ring1Knockback,
                unparryable: true,
                hitstop: 0.065,
                isRollCatchCandidate: true,
                tag: 'p1_flat_org_step2_ring1',
                hitOnceKey: `${h.id}_r1`,
              });
            }
            if (!h.data.surge && h.data.t >= s.surgeDelaySec) {
              h.data.surge = true;
              hctx.emitHitbox?.({
                id: `${h.id}_surge`,
                kind: 'cone',
                x: h.x,
                z: h.z,
                yaw,
                radius: s.surgeRadius * reachMult,
                angle: s.surgeArcRad,
                damage: Math.round(s.surgeDamage * dmgMult),
                poiseDamage: s.surgePoiseDamage,
                staminaPressure: s.surgeStaminaDamage,
                knockback: s.surgeKnockback,
                unparryable: true,
                antiHeal: true,
                hitstop: 0.065,
                isRollCatchCandidate: true,
                tag: 'p1_flat_org_step2_surge',
                hitOnceKey: `${h.id}_surge`,
              });
            }
            if (!h.data.r2 && h.data.t >= s.ring2DelaySec) {
              h.data.r2 = true;
              hctx.emitSfx?.('env_marble_crack', { x: h.x, z: h.z });
              hctx.emitHitbox?.({
                id: `${h.id}_r2`,
                kind: 'ring',
                x: h.x,
                z: h.z,
                innerRadius: s.ring2InnerRadius * (inst.overcharged ? 1.08 : 1.0),
                radius: s.ring2OuterRadius * reachMult,
                damage: Math.round(s.ring2Damage * dmgMult),
                poiseDamage: s.ring2PoiseDamage,
                staminaPressure: s.ring2StaminaDamage,
                knockback: s.ring2Knockback,
                unparryable: true,
                hitstop: 0.075,
                isRollCatchCandidate: true,
                tag: 'p1_flat_org_step2_ring2',
                hitOnceKey: `${h.id}_r2`,
              });
            }
          },
        });
        inst.visualState.lastEvent = 'starburst_erupt';
        inst.visualState.eventSeq += 1;
      }
    }

    // Step 1 delayed forward glass shrapnel cone (+0.06s)
    if (step === 1 && !inst.fired.shrapnel && inst.activeElapsed >= TUNING.step1.shrapnelDelaySec) {
      inst.fired.shrapnel = true;
      const s = TUNING.step1;
      ctx.emitHitbox?.({
        id: `p1_flat_org_s1_shrapnel_${Math.round(inst.elapsed * 1000)}`,
        kind: 'cone',
        x: bc.x + fwd.x * s.shrapnelOffsetForward,
        z: bc.z + fwd.z * s.shrapnelOffsetForward,
        yaw,
        radius: s.shrapnelRadius + s.shrapnelMaxBonusRadius * holdRatio,
        angle: s.shrapnelArcRad,
        damage: Math.round(s.shrapnelDamage * (1 + 0.15 * holdRatio)),
        poiseDamage: s.shrapnelPoiseDamage,
        staminaPressure: s.shrapnelStaminaDamage,
        knockback: s.shrapnelKnockback,
        hitstop: 0.055,
        isRollCatchCandidate: true,
        tag: 'p1_flat_org_step1_shrapnel',
        hitOnceKey: `p1_flat_org_s1_shr_${inst.visualState.eventSeq}`,
      });
    }

    inst.visualState.phase = 'active';
    inst.visualState.progress = clamp(inst.activeElapsed / Math.max(0.05, cfg.activeSec), 0, 1);
    inst.visualState.x = bc.x;
    inst.visualState.y = bc.y;
    inst.visualState.z = bc.z;
    inst.visualState.yaw = yaw;

    if (inst.activeElapsed >= cfg.activeSec) {
      inst.phase = 'recovery';
      inst.recoveryElapsed = 0;
    }
    return inst.phase;
  }

  // ---- RECOVERY & COMBO CHAINING ----
  if (inst.phase === 'recovery') {
    inst.recoveryElapsed += dt;
    const recFrac = clamp(inst.recoveryElapsed / Math.max(0.05, cfg.recoverySec), 0, 1);

    // Chain into next combo step inside the cancel window!
    if (step < 2 && inst.chainQueued && recFrac >= TUNING.comboWindowStart && recFrac <= TUNING.comboWindowEnd) {
      initRegistryStep(inst, step + 1, ctx);
      return inst.phase;
    }

    inst.visualState.phase = 'recovery';
    inst.visualState.progress = recFrac;
    inst.visualState.x = bc.x;
    inst.visualState.y = bc.y;
    inst.visualState.z = bc.z;

    if (inst.recoveryElapsed >= cfg.recoverySec) {
      inst.phase = 'done';
      inst.done = true;
      return 'done';
    }
  }

  return inst.phase;
}

function registryOnCancel(inst) {
  if (!inst) return;
  inst.done = true;
  inst.phase = 'done';
  if (inst.visualState) {
    inst.visualState.phase = 'cancelled';
  }
}

// =============================================================================
// CALLER C: src/boss/boss-controller.js (@19) — Native Plugin Hooks
// =============================================================================

function bcOnWindupStart(attackCtx) {
  if (!attackCtx?.boss) return;
  const boss = attackCtx.boss;
  const step = clampStep(attackCtx.comboStep);
  if (step === 0) {
    setChainMemory(boss, 'step1Connected', false);
    // Cool Heat (-8) on Step 0 light melee check!
    applyHeatDelta(boss, TUNING.step0.heatDelta);
  }
  const nearBoardroom = step === 2 && isNearBoardroomWhiteboard(boss);
  const overcharged =
    step === 2 && (Boolean(getChainMemory(boss, 'step1Connected', false)) || nearBoardroom);
  attackCtx.overcharged = overcharged;
  attackCtx.nearBoardroom = nearBoardroom;
}

function bcOnActiveStart(attackCtx, activePayload) {
  if (!attackCtx?.boss) return;
  const boss = attackCtx.boss;
  const step = clampStep(attackCtx.comboStep);
  const bc = getBossCoords(boss);
  const yaw = activePayload?.yaw ?? bc.yaw;
  const fwd = forwardVec(yaw);

  // Step 1: spawn delayed forward tempered-glass shrapnel cone hazard!
  if (step === 1) {
    const s = TUNING.step1;
    const holdRatio = clamp((boss.holdDelayElapsed || 0) / s.holdMaxSec, 0, 1);
    const slamX = bc.x + fwd.x * s.slamOffsetForward;
    const slamZ = bc.z + fwd.z * s.slamOffsetForward;
    attackCtx.spawnHazard?.({
      id: `p1_flat_org_shrapnel_${attackCtx.serial}`,
      kind: 'cone',
      duration: 0.22,
      fired: false,
      x: bc.x + fwd.x * s.shrapnelOffsetForward,
      z: bc.z + fwd.z * s.shrapnelOffsetForward,
      slamX,
      slamZ,
      yaw,
      radius: s.shrapnelRadius + s.shrapnelMaxBonusRadius * holdRatio,
      angle: s.shrapnelArcRad,
      damage: Math.round(s.shrapnelDamage * (1 + 0.15 * holdRatio)),
      poiseDamage: s.shrapnelPoiseDamage,
      staminaDamage: s.shrapnelStaminaDamage,
      onTick(h) {
        if (!h.fired && h.age >= s.shrapnelDelaySec) {
          h.fired = true;
          attackCtx.emit?.('boss:hazard_pulse', {
            attackId: 'p1_flat_org_combo',
            tag: 'p1_flat_org_step1_shrapnel',
            shape: 'cone',
            x: h.x,
            z: h.z,
            yaw: h.yaw,
            radius: h.radius,
            angle: h.angle,
            damage: h.damage,
            poiseDamage: h.poiseDamage,
            staminaDamage: h.staminaDamage,
          });
        }
      },
    });
    return;
  }

  // Step 2: spawn multi-beat 60-Direct-Report starburst waves (Ring 1 + CEO Surge + Ring 2)!
  if (step === 2) {
    const s = TUNING.step2;
    const overcharged = Boolean(attackCtx.overcharged || boss.attackHasHit);
    const reachMult = overcharged ? s.overchargeReachMult : 1.0;
    const dmgMult = overcharged ? s.overchargeDamageMult : 1.0;

    attackCtx.spawnHazard?.({
      id: `p1_flat_org_starburst_${attackCtx.serial}`,
      kind: 'flat_org_starburst',
      duration: s.ring2DelaySec + 0.24,
      x: bc.x,
      z: bc.z,
      yaw,
      overcharged,
      r1: false,
      surge: false,
      r2: false,
      onTick(h) {
        if (!h.r1 && h.age >= s.ring1DelaySec) {
          h.r1 = true;
          attackCtx.emit?.('boss:hazard_pulse', {
            attackId: 'p1_flat_org_combo',
            tag: 'p1_flat_org_step2_ring1',
            shape: 'ring',
            x: h.x,
            z: h.z,
            innerRadius: s.ring1InnerRadius,
            radius: s.ring1OuterRadius * reachMult,
            damage: Math.round(s.ring1Damage * dmgMult),
            poiseDamage: s.ring1PoiseDamage,
            staminaDamage: s.ring1StaminaDamage,
            unparryable: true,
          });
        }
        if (!h.surge && h.age >= s.surgeDelaySec) {
          h.surge = true;
          attackCtx.emit?.('boss:hazard_pulse', {
            attackId: 'p1_flat_org_combo',
            tag: 'p1_flat_org_step2_surge',
            shape: 'cone',
            x: h.x,
            z: h.z,
            yaw: h.yaw,
            radius: s.surgeRadius * reachMult,
            angle: s.surgeArcRad,
            damage: Math.round(s.surgeDamage * dmgMult),
            poiseDamage: s.surgePoiseDamage,
            staminaDamage: s.surgeStaminaDamage,
            antiHeal: true,
            unparryable: true,
          });
        }
        if (!h.r2 && h.age >= s.ring2DelaySec) {
          h.r2 = true;
          attackCtx.emit?.('boss:hazard_pulse', {
            attackId: 'p1_flat_org_combo',
            tag: 'p1_flat_org_step2_ring2',
            shape: 'ring',
            x: h.x,
            z: h.z,
            innerRadius: s.ring2InnerRadius * (overcharged ? 1.08 : 1.0),
            radius: s.ring2OuterRadius * reachMult,
            damage: Math.round(s.ring2Damage * dmgMult),
            poiseDamage: s.ring2PoiseDamage,
            staminaDamage: s.ring2StaminaDamage,
            unparryable: true,
          });
        }
      },
    });
  }
}

function bcOnRecoveryStart(attackCtx) {
  if (!attackCtx?.boss) return;
  if (clampStep(attackCtx.comboStep) === 1 && attackCtx.boss.attackHasHit) {
    setChainMemory(attackCtx.boss, 'step1Connected', true);
  }
}

// =============================================================================
// CUSTOM PROCEDURAL THREE.JS VISUALS & GLSL SHADERS (Browser-Only, Lazy THREE)
// Zero top-level Three.js imports! Compatible with src/render/vfx.js & registry.js.
// Total GPU budget: 7 draw calls, <5,000 tris, ZERO per-frame allocations!
// =============================================================================

const WHIP_VERT_GLSL = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const WHIP_FRAG_GLSL = /* glsl */ `
uniform float uProgress;
uniform float uAlpha;
uniform vec3 uColorHot;
uniform vec3 uColorMain;
uniform vec3 uColorLeather;
varying vec2 vUv;

float hexPattern(vec2 p) {
  vec2 r = vec2(1.0, 1.73205);
  vec2 h = r * 0.5;
  vec2 a = mod(p, r) - h;
  vec2 b = mod(p - h, r) - h;
  vec2 gv = dot(a, a) < dot(b, b) ? a : b;
  float d = max(abs(gv.x), dot(abs(gv), normalize(r)));
  return smoothstep(0.41, 0.49, d);
}

void main() {
  float head = clamp(uProgress * 1.38, 0.0, 1.25);
  float tail = clamp(head - 0.62, 0.0, 1.0);
  float sweepMask = smoothstep(tail, tail + 0.14, vUv.x) * (1.0 - smoothstep(head - 0.06, head + 0.02, vUv.x));

  float outerBlade = smoothstep(0.58, 0.96, vUv.y);
  float innerFade = smoothstep(0.0, 0.28, vUv.y) * (1.0 - smoothstep(0.95, 1.0, vUv.y));
  float hex = hexPattern(vec2(vUv.x * 16.0, vUv.y * 6.0));
  float leadSpark = smoothstep(head - 0.16, head - 0.02, vUv.x) * smoothstep(0.4, 0.95, vUv.y);

  vec3 col = mix(uColorLeather, uColorMain, outerBlade * 0.85 + hex * 0.35);
  col = mix(col, uColorHot, leadSpark * 0.92 + smoothstep(0.84, 0.97, vUv.y) * 0.72);
  col *= (1.2 + leadSpark * 0.7);

  float alpha = sweepMask * innerFade * uAlpha;
  if (alpha < 0.01) discard;
  gl_FragColor = vec4(col, alpha);
}
`;

const MONITOR_VERT_GLSL = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const MONITOR_FRAG_GLSL = /* glsl */ `
uniform sampler2D uMap;
uniform float uTime;
uniform float uOvercharge;
uniform float uFlow;
uniform float uAlpha;
varying vec2 vUv;

void main() {
  vec2 uv = vUv;
  float jitter = sin(uTime * 14.0 + uv.y * 26.0) * 0.003 * uOvercharge * uOvercharge;
  uv.x = clamp(uv.x + jitter, 0.0, 1.0);

  vec4 tex = texture2D(uMap, uv);
  float scan = 0.94 + 0.06 * sin(uv.y * 60.0 - uTime * 6.0);

  vec2 centered = (uv - vec2(0.5, 0.5)) * vec2(1.9, 1.0);
  float dist = length(centered);
  float dataPulse = smoothstep(0.08, 0.0, abs(fract(dist * 1.6 - uFlow) - 0.5));

  vec3 emeraldTint = vec3(0.10, 1.0, 0.48);
  vec3 amberHot = vec3(1.0, 0.62, 0.10);
  vec3 whiteGold = vec3(1.0, 0.96, 0.78);

  vec3 boostColor = mix(emeraldTint, amberHot, clamp(uOvercharge * 1.3, 0.0, 1.0));
  boostColor = mix(boostColor, whiteGold, smoothstep(0.66, 1.0, uOvercharge));

  vec3 col = tex.rgb * scan;
  float inkLum = dot(tex.rgb, vec3(0.3, 0.6, 0.1));
  col = mix(col, boostColor * (0.75 + inkLum * 0.6), uOvercharge * 0.68);
  col += boostColor * dataPulse * (0.25 + uOvercharge * 0.25);

  float edge = max(smoothstep(0.45, 0.5, abs(vUv.x - 0.5)), smoothstep(0.42, 0.5, abs(vUv.y - 0.5)));
  col += boostColor * edge * (0.60 + uOvercharge * 0.5);

  gl_FragColor = vec4(col, uAlpha);
}
`;

const STARBURST_VERT_GLSL = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const STARBURST_FRAG_GLSL = /* glsl */ `
uniform float uTime;
uniform float uWaveProgress;
uniform float uAlpha;
uniform float uOvercharged;
varying vec2 vUv;

void main() {
  vec2 p = (vUv - 0.5) * 2.0;
  float r = length(p);
  if (r > 1.02) discard;

  float ang = atan(p.y, p.x);

  // 8 primary radial ground fissures + 60 direct-report reporting spokes!
  float majorSpokes = pow(max(0.0, cos(ang * 4.0)), 22.0) * smoothstep(0.06, 0.20, r);
  float sixtySpokes = pow(max(0.0, cos(ang * 30.0)), 18.0) * smoothstep(0.18, 0.35, r) * 0.45;

  // 3 concentric flat-org reporting rings (CEO hub, Inner 20, Outer 40)
  float hubRing = smoothstep(0.045, 0.0, abs(r - 0.16));
  float ring1 = smoothstep(0.032, 0.0, abs(r - 0.54));
  float ring2 = smoothstep(0.035, 0.0, abs(r - 0.92));

  float waveFront = smoothstep(0.11, 0.0, abs(r - uWaveProgress)) * step(0.01, uWaveProgress);
  float behindWave = smoothstep(uWaveProgress + 0.04, uWaveProgress - 0.25, r);

  float nodeAngular = pow(max(0.0, cos(ang * 30.0)), 34.0);
  float nodes = nodeAngular * (smoothstep(0.045, 0.01, abs(r - 0.54)) + smoothstep(0.045, 0.01, abs(r - 0.92)));

  float intensity =
    hubRing * 1.15 +
    (majorSpokes * 0.95 + sixtySpokes) * (0.45 + 0.95 * behindWave) +
    (ring1 + ring2) * 0.65 +
    nodes * 1.48 +
    waveFront * 1.92;

  float radialFade = 1.0 - smoothstep(0.92, 1.0, r);

  vec3 cEmerald = vec3(0.10, 1.0, 0.48);
  vec3 cGold = vec3(1.0, 0.78, 0.24);
  vec3 cHot = mix(vec3(0.45, 1.0, 0.66), vec3(1.0, 0.88, 0.5), uOvercharged * 0.62);

  vec3 baseCol = mix(cEmerald, cGold, uOvercharged * 0.62);
  vec3 col = mix(baseCol, cHot, clamp(waveFront * 0.85 + nodes * 0.5, 0.0, 1.0));
  col *= (1.05 + waveFront * 0.55);

  float alpha = clamp(intensity * radialFade * uAlpha, 0.0, 0.95);
  if (alpha < 0.01) discard;
  gl_FragColor = vec4(col, alpha);
}
`;

const GLINT_VERT_GLSL = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const GLINT_FRAG_GLSL = /* glsl */ `
uniform float uAlpha;
uniform vec3 uColor;
varying vec2 vUv;

void main() {
  vec2 p = (vUv - 0.5) * 2.0;
  float r = length(p);
  float core = exp(-r * 6.0);
  float crossH = exp(-abs(p.y) * 14.0) * exp(-abs(p.x) * 2.2);
  float crossV = exp(-abs(p.x) * 14.0) * exp(-abs(p.y) * 2.2);
  float star = core * 1.6 + (crossH + crossV) * 0.95;
  float a = clamp(star * uAlpha, 0.0, 1.0);
  if (a < 0.01) discard;
  gl_FragColor = vec4(uColor * (1.2 + core * 0.8), a);
}
`;

function createFlatOrgMonitorTexture(THREE) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const g = canvas.getContext('2d');
  if (!g) return null;

  g.fillStyle = '#070b0d';
  g.fillRect(0, 0, 512, 256);

  g.strokeStyle = 'rgba(26, 255, 122, 0.09)';
  g.lineWidth = 1;
  for (let x = 0; x <= 512; x += 32) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, 256);
    g.stroke();
  }
  for (let y = 0; y <= 256; y += 32) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(512, y);
    g.stroke();
  }

  g.fillStyle = 'rgba(10, 38, 22, 0.92)';
  g.fillRect(0, 0, 512, 30);
  g.fillStyle = '#1aff7a';
  g.fillRect(0, 29, 512, 2);
  g.font = 'bold 14px monospace';
  g.fillStyle = '#b8ffd8';
  g.fillText('VERDANT SILICON ($VRDT)  |  ORG CHART: FLAT', 14, 20);
  g.fillStyle = '#ffc845';
  g.fillText('60 DIRECT REPORTS', 358, 20);

  const cx = 256;
  const cy = 132;
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const isOuter = i % 2 === 0;
    const rx = isOuter ? 204 : 148;
    const ry = isOuter ? 74 : 52;
    const nx = cx + Math.cos(a) * rx;
    const ny = cy + Math.sin(a) * ry;

    g.strokeStyle = isOuter ? 'rgba(26, 255, 122, 0.55)' : 'rgba(26, 255, 122, 0.35)';
    g.lineWidth = i % 5 === 0 ? 1.8 : 0.9;
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(nx, ny);
    g.stroke();

    g.fillStyle = i % 5 === 0 ? '#ffc845' : '#1aff7a';
    g.fillRect(nx - 4, ny - 3, 8, 6);
  }

  g.beginPath();
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 - Math.PI / 6;
    const px = cx + Math.cos(a) * 32;
    const py = cy + Math.sin(a) * 26;
    if (k === 0) g.moveTo(px, py);
    else g.lineTo(px, py);
  }
  g.closePath();
  g.fillStyle = '#0c2416';
  g.fill();
  g.lineWidth = 3;
  g.strokeStyle = '#1aff7a';
  g.stroke();

  g.font = 'bold 15px sans-serif';
  g.fillStyle = '#ffffff';
  g.textAlign = 'center';
  g.fillText('JETT', cx, cy + 5);

  g.fillStyle = 'rgba(28, 12, 14, 0.92)';
  g.fillRect(0, 228, 512, 28);
  g.fillStyle = '#ff6b1a';
  g.fillRect(0, 228, 512, 2);
  g.font = 'bold 12px monospace';
  g.fillStyle = '#fff3c4';
  g.fillText('ZERO 1-ON-1s  ·  NO MIDDLE MANAGEMENT  ·  SEND T5T AT SPEED OF LIGHT', 256, 246);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createCurvedPanelGeometry(THREE, radius, arcAngle, height, segX = 20) {
  const geo = new THREE.CylinderGeometry(
    radius,
    radius,
    height,
    segX,
    1,
    true,
    Math.PI - arcAngle * 0.5,
    arcAngle
  );
  geo.scale(-1, 1, 1);
  geo.translate(0, 0, radius * 0.92);
  geo.computeVertexNormals();
  return geo;
}

function createSlashRibbonGeometry(THREE, innerR, outerR, arcRad, segs = 28) {
  const positions = new Float32Array((segs + 1) * 2 * 3);
  const uvs = new Float32Array((segs + 1) * 2 * 2);
  const indices = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const a = -arcRad * 0.5 + t * arcRad;
    const s = Math.sin(a);
    const c = Math.cos(a);
    const vBase = i * 2;
    const yLift = Math.sin(t * Math.PI) * 0.24 - 0.08;

    positions[vBase * 3 + 0] = s * innerR;
    positions[vBase * 3 + 1] = yLift;
    positions[vBase * 3 + 2] = c * innerR;

    positions[(vBase + 1) * 3 + 0] = s * outerR;
    positions[(vBase + 1) * 3 + 1] = yLift + 0.06;
    positions[(vBase + 1) * 3 + 2] = c * outerR;

    uvs[vBase * 2 + 0] = t;
    uvs[vBase * 2 + 1] = 0;
    uvs[(vBase + 1) * 2 + 0] = t;
    uvs[(vBase + 1) * 2 + 1] = 1;

    if (i < segs) {
      const a0 = vBase;
      const a1 = vBase + 1;
      const b0 = vBase + 2;
      const b1 = vBase + 3;
      indices.push(a0, a1, b1, a0, b1, b0);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// WeakMap lets both vfx.js (ctx-keyed) and registry.js (visHandle-keyed) share the exact same renderer!
const _ctxVisualMap = new WeakMap();

export function createVisuals(THREE, ctx = {}) {
  const root = new THREE.Group();
  root.name = 'vfx_p1_flat_org_combo';
  const parent = ctx.rootGroup || ctx.effectsGroup || ctx.scene;
  if (parent) parent.add(root);

  const tmpMat = new THREE.Matrix4();
  const tmpPos = new THREE.Vector3();
  const tmpQuat = new THREE.Quaternion();
  const tmpScale = new THREE.Vector3();
  const tmpEuler = new THREE.Euler();

  // 1. Step 0 Jacket Whip Ribbon
  const whipGeo = createSlashRibbonGeometry(THREE, 1.35, TUNING.step0.radius, TUNING.step0.arcRad, 30);
  const whipMat = new THREE.ShaderMaterial({
    vertexShader: WHIP_VERT_GLSL,
    fragmentShader: WHIP_FRAG_GLSL,
    uniforms: {
      uProgress: { value: 0 },
      uAlpha: { value: 0 },
      uColorHot: { value: new THREE.Color(0xb8ffd8) },
      uColorMain: { value: new THREE.Color(0x1aff7a) },
      uColorLeather: { value: new THREE.Color(0x161b20) },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const whipMesh = new THREE.Mesh(whipGeo, whipMat);
  whipMesh.visible = false;
  whipMesh.frustumCulled = false;
  whipMesh.renderOrder = 20;
  root.add(whipMesh);

  // 2. Step 1 Curved 49" $VRDT Executive Monitor (Screen + Titanium Chassis)
  const monitorGroup = new THREE.Group();
  monitorGroup.visible = false;
  root.add(monitorGroup);

  const monitorTex = createFlatOrgMonitorTexture(THREE);
  const screenGeo = createCurvedPanelGeometry(THREE, 2.35, 1.04, 0.92, 22);
  const screenMat = new THREE.ShaderMaterial({
    vertexShader: MONITOR_VERT_GLSL,
    fragmentShader: MONITOR_FRAG_GLSL,
    uniforms: {
      uMap: { value: monitorTex },
      uTime: { value: 0 },
      uFlow: { value: 0 },
      uOvercharge: { value: 0 },
      uAlpha: { value: 1.0 },
    },
    transparent: true,
    side: THREE.DoubleSide,
  });
  const screenMesh = new THREE.Mesh(screenGeo, screenMat);
  monitorGroup.add(screenMesh);

  const chassisGeo = createCurvedPanelGeometry(THREE, 2.41, 1.08, 1.0, 22);
  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0x1a2027,
    metalness: 0.85,
    roughness: 0.26,
    emissive: 0x067a3e,
    emissiveIntensity: 0.55,
    side: THREE.DoubleSide,
  });
  const chassisMesh = new THREE.Mesh(chassisGeo, chassisMat);
  chassisMesh.position.z = -0.05;
  monitorGroup.add(chassisMesh);

  // Sculpted brushed-titanium rear V-arm mounting spine aligned cleanly behind curved apex (reuses chassisMat — 0 extra shaders!)
  const neckGeo = new THREE.BoxGeometry(0.16, 0.42, 0.14);
  const neckMesh = new THREE.Mesh(neckGeo, chassisMat);
  neckMesh.position.set(0, -0.52, -0.34);
  monitorGroup.add(neckMesh);

  // 3. Step 1 Specular Release Glint Flare (3-plane crossed 3D anamorphic star — radiant from ALL cameras, 1 draw call!)
  const glintGeo = (() => {
    const planes = [
      new THREE.PlaneGeometry(1.15, 1.15),
      new THREE.PlaneGeometry(1.15, 1.15).rotateY(Math.PI / 3),
      new THREE.PlaneGeometry(1.15, 1.15).rotateY((2 * Math.PI) / 3),
    ];
    const posArr = [];
    const uvArr = [];
    const idxArr = [];
    let vOff = 0;
    for (const p of planes) {
      const pa = p.attributes.position.array;
      const ua = p.attributes.uv.array;
      const ia = p.index.array;
      for (let i = 0; i < pa.length; i++) posArr.push(pa[i]);
      for (let i = 0; i < ua.length; i++) uvArr.push(ua[i]);
      for (let i = 0; i < ia.length; i++) idxArr.push(ia[i] + vOff);
      vOff += p.attributes.position.count;
      p.dispose();
    }
    const merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
    merged.setAttribute('uv', new THREE.Float32BufferAttribute(uvArr, 2));
    merged.setIndex(idxArr);
    return merged;
  })();
  const glintMat = new THREE.ShaderMaterial({
    vertexShader: GLINT_VERT_GLSL,
    fragmentShader: GLINT_FRAG_GLSL,
    uniforms: {
      uAlpha: { value: 0 },
      uColor: { value: new THREE.Color(0xfff3c4) },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const glintMesh = new THREE.Mesh(glintGeo, glintMat);
  glintMesh.visible = false;
  glintMesh.renderOrder = 25;
  root.add(glintMesh);

  // 4. Step 1 Shattered Tempered-Glass Shards (32 pooled instances)
  const SHARD_COUNT = 32;
  const shardGeo = new THREE.ConeGeometry(0.16, 0.42, 3);
  shardGeo.scale(1.2, 1.0, 0.18);
  const shardMat = new THREE.MeshStandardMaterial({
    color: 0x112a22,
    emissive: 0x1aff7a,
    emissiveIntensity: 1.0,
    metalness: 0.35,
    roughness: 0.08,
    transparent: true,
    opacity: 0.92,
  });
  const shardMesh = new THREE.InstancedMesh(shardGeo, shardMat, SHARD_COUNT);
  shardMesh.visible = false;
  shardMesh.frustumCulled = false;
  root.add(shardMesh);

  const shards = Array.from({ length: SHARD_COUNT }, () => ({
    active: false,
    x: 0, y: 0, z: 0,
    vx: 0, vy: 0, vz: 0,
    rx: 0, ry: 0, rz: 0,
    vrx: 0, vry: 0, vrz: 0,
    scale: 1, life: 0, maxLife: 1.1,
  }));

  // 5. Step 2 60-Direct-Report Flat-Org Starburst Floor Shader
  const starburstGeo = new THREE.PlaneGeometry(2, 2);
  starburstGeo.rotateX(-Math.PI / 2);
  const starburstMat = new THREE.ShaderMaterial({
    vertexShader: STARBURST_VERT_GLSL,
    fragmentShader: STARBURST_FRAG_GLSL,
    uniforms: {
      uTime: { value: 0 },
      uWaveProgress: { value: 0 },
      uAlpha: { value: 0 },
      uOvercharged: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const starburstMesh = new THREE.Mesh(starburstGeo, starburstMat);
  starburstMesh.position.y = floorY(FLOOR.RIM);
  starburstMesh.visible = false;
  starburstMesh.frustumCulled = false;
  floorMark(starburstMesh, FLOOR.RIM);
  root.add(starburstMesh);

  // 6. Step 2 Pooled 24 Erupting Beveled Hexagonal "Direct Report" Crystal Node Monoliths (1 draw call!)
  const NODE_COUNT = 24;
  const nodeGeo = (() => {
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.46, 0.0),
      new THREE.Vector2(0.42, 0.18),
      new THREE.Vector2(0.32, 0.24),
      new THREE.Vector2(0.27, 1.12),
      new THREE.Vector2(0.35, 1.24),
      new THREE.Vector2(0.16, 1.44),
      new THREE.Vector2(0.0, 1.48),
    ];
    return new THREE.LatheGeometry(pts, 6);
  })();
  const nodeMat = new THREE.MeshStandardMaterial({
    color: 0x0e1419,
    emissive: 0x1aff7a,
    emissiveIntensity: 1.3,
    metalness: 0.72,
    roughness: 0.22,
  });
  const nodeMesh = new THREE.InstancedMesh(nodeGeo, nodeMat, NODE_COUNT);
  nodeMesh.visible = false;
  nodeMesh.frustumCulled = false;
  root.add(nodeMesh);

  const hexNodes = Array.from({ length: NODE_COUNT }, (_, i) => ({
    active: false,
    ring: i < 8 ? 1 : 2,
    x: 0, z: 0, yaw: 0, delay: 0, life: 0, maxLife: 0.58,
    maxHeight: i < 8 ? 1.15 : 1.5,
  }));

  const whipState = { active: false, time: 0, duration: 0.34 };
  let starGlow = 0; // brightness of the org chart on the floor: walks to its goal, never jumps
  const glintState = { active: false, time: 0, duration: 0.36 };
  const monitorState = {
    active: false, time: 0, overcharge: 0,
    bossX: 0, bossY: 0, bossZ: 0, yaw: 0,
  };
  const waveState = {
    active: false, windupMode: false, time: 0, duration: 1.05,
    maxRadius: TUNING.step2.ring2OuterRadius, overcharged: false,
    ox: 0, oz: 0, yaw: 0,
  };
  // Track state-machine transitions automatically from simState OR inst.visualState
  // Includes automatic visual 3-step cycling when a minimal engine omits explicit comboStep!
  const syncTracker = {
    prevKey: '',
    prevEventSeq: -1,
    wasActiveAttack: false,
    autoVisualStep: 0,
    idleSinceComboSec: 0,
  };

  function spawnGlassShatter(x, y, z, yaw, holdRatio) {
    shardMesh.visible = true;
    const fwd = forwardVec(yaw);
    const right = rightVec(yaw);
    let seed = Math.abs(Math.floor((x * 73.1 + z * 137.7 + holdRatio * 999) * 100)) % 9973;
    const nextRand = () => {
      seed = (seed * 48271) % 2147483647;
      return seed / 2147483647;
    };

    for (let i = 0; i < SHARD_COUNT; i++) {
      const sh = shards[i];
      const inForwardCone = i < 20;
      const spreadAngle = inForwardCone
        ? (nextRand() - 0.5) * TUNING.step1.shrapnelArcRad * 1.1
        : nextRand() * Math.PI * 2;
      const speed = inForwardCone
        ? 7.5 + nextRand() * (8.0 + holdRatio * 4.5)
        : 3.2 + nextRand() * 5.2;

      const dirX = inForwardCone
        ? fwd.x * Math.cos(spreadAngle) + right.x * Math.sin(spreadAngle)
        : Math.cos(spreadAngle);
      const dirZ = inForwardCone
        ? fwd.z * Math.cos(spreadAngle) + right.z * Math.sin(spreadAngle)
        : Math.sin(spreadAngle);

      sh.active = true;
      sh.x = x + (nextRand() - 0.5) * 1.4;
      sh.y = y + 0.15 + nextRand() * 0.55;
      sh.z = z + (nextRand() - 0.5) * 1.4;
      sh.vx = dirX * speed;
      sh.vy = 4.2 + nextRand() * 6.5;
      sh.vz = dirZ * speed;
      sh.rx = nextRand() * Math.PI * 2;
      sh.ry = nextRand() * Math.PI * 2;
      sh.rz = nextRand() * Math.PI * 2;
      sh.vrx = (nextRand() - 0.5) * 16;
      sh.vry = (nextRand() - 0.5) * 16;
      sh.vrz = (nextRand() - 0.5) * 16;
      sh.scale = 0.65 + nextRand() * 0.85;
      sh.life = 0;
      sh.maxLife = 0.85 + nextRand() * 0.55;
    }
    shardMat.emissive.setHex(holdRatio >= 0.5 ? 0xffc845 : 0x1aff7a);
  }

  function spawnHexNodeRing(ox, oz, yaw, maxRadius, overcharged) {
    nodeMesh.visible = true;
    nodeMat.emissive.setHex(overcharged ? 0xffc845 : 0x1aff7a);
    const r1 = maxRadius * 0.54;
    const r2 = maxRadius * 0.90;

    for (let i = 0; i < NODE_COUNT; i++) {
      const node = hexNodes[i];
      const isRing1 = i < 8;
      const count = isRing1 ? 8 : 16;
      const idx = isRing1 ? i : i - 8;
      const angle = yaw + (idx / count) * Math.PI * 2;
      const rad = isRing1 ? r1 : r2;

      node.active = true;
      node.x = ox + Math.sin(angle) * rad;
      node.z = oz + Math.cos(angle) * rad;
      node.yaw = angle;
      node.delay = isRing1 ? TUNING.step2.ring1DelaySec : TUNING.step2.ring2DelaySec;
      node.life = 0;
      node.maxLife = 0.58;
      node.maxHeight = (isRing1 ? 1.15 : 1.5) * (overcharged ? 1.25 : 1.0);
    }
  }

  function triggerWhipSlash(x, y, z, yaw) {
    if (whipState.active && whipState.time < 0.12) return; // event and state both report the same blow
    whipState.active = true;
    whipState.time = 0;
    whipState.duration = 0.34;
    whipMesh.visible = true;
    whipMesh.position.set(x, y + 1.04, z);
    whipMesh.rotation.set(0, yaw, 0);
    whipMat.uniforms.uProgress.value = 0;
    whipMat.uniforms.uAlpha.value = 0;
    ctx.vfx?.spawnCasterSparks?.({ x, y: 0.08, z }, null, 1.1);
  }

  function triggerMonitorHoist(x, y, z, yaw) {
    monitorState.active = true;
    monitorState.time = 0;
    monitorState.fold = 0;
    monitorState.overcharge = 0;
    monitorState.bossX = x;
    monitorState.bossY = y;
    monitorState.bossZ = z;
    monitorState.yaw = yaw;
    monitorGroup.visible = true;
    screenMat.uniforms.uAlpha.value = 1.0;
    screenMat.uniforms.uOvercharge.value = 0.0;
  }

  function triggerMonitorShatter(x, y, z, yaw, holdRatio) {
    if (!monitorState.active && glintState.active && glintState.time < 0.12) return; // already shattered by the event
    monitorState.active = false;
    monitorState.fold = 0.13; // folds up into its own shards over eight pictures instead of being gone in one
    monitorState.foldFrom = monitorGroup.scale.x;
    spawnGlassShatter(x, y + 0.2, z, yaw, holdRatio);
    glintState.active = true;
    glintState.time = 0;
    glintMesh.visible = true;
    glintMesh.position.set(x, y + 0.9, z);
    ctx.vfx?.spawnDecal?.({ pos: { x, y: 0.02, z }, type: 'glass', radius: 3.0 + holdRatio * 0.6 });
    ctx.vfx?.spawnFlashLight?.({ x, y: 0.8, z }, holdRatio >= 0.5 ? 0xffc845 : 0x1aff7a, 9, 0.5);
  }

  function triggerWaveWindup(x, z, yaw, overcharged) {
    const reachMult = overcharged ? TUNING.step2.overchargeReachMult : 1.0;
    waveState.active = true;
    waveState.windupMode = true;
    waveState.time = 0;
    waveState.duration = TUNING.step2.windupSec;
    waveState.maxRadius = TUNING.step2.ring2OuterRadius * reachMult;
    waveState.overcharged = Boolean(overcharged);
    waveState.ox = x;
    waveState.oz = z;
    waveState.yaw = yaw;
    starburstMesh.visible = true;
    starburstMesh.position.set(x, floorY(FLOOR.RIM), z);
    starburstMesh.scale.set(waveState.maxRadius, 1, waveState.maxRadius);
    starburstMat.uniforms.uOvercharged.value = overcharged ? 1.0 : 0.0;
  }

  function triggerStarburstErupt(x, z, yaw, overcharged) {
    if (waveState.active && !waveState.windupMode && waveState.time < 0.2) return; // event and state report the same wave
    const reachMult = overcharged ? TUNING.step2.overchargeReachMult : 1.0;
    waveState.active = true;
    waveState.windupMode = false;
    waveState.time = 0;
    waveState.duration = TUNING.step2.activeSec + 0.45;
    waveState.maxRadius = TUNING.step2.ring2OuterRadius * reachMult;
    waveState.overcharged = Boolean(overcharged);
    waveState.ox = x;
    waveState.oz = z;
    waveState.yaw = yaw;
    starburstMesh.visible = true;
    starburstMesh.position.set(x, floorY(FLOOR.RIM), z);
    starburstMesh.scale.set(waveState.maxRadius, 1, waveState.maxRadius);
    starburstMat.uniforms.uOvercharged.value = overcharged ? 1.0 : 0.0;
    spawnHexNodeRing(x, z, yaw, waveState.maxRadius, overcharged);
    ctx.vfx?.spawnShockwave?.({
      pos: { x, y: 0.08, z },
      endRadius: waveState.maxRadius,
      duration: 0.56,
      color: overcharged ? 0xffc845 : 0x1aff7a,
    });
    ctx.vfx?.spawnFlashLight?.({ x, y: 0.9, z }, overcharged ? 0xffc845 : 0x1aff7a, 10, 0.6);
  }

  const handle = {
    root,

    onVfxEvent(kind, payload = {}) {
      if (kind === 'flat_org_whip_slash') {
        triggerWhipSlash(payload.x || 0, payload.y || 0, payload.z || 0, payload.yaw || 0);
      } else if (kind === 'flat_org_monitor_hoist') {
        triggerMonitorHoist(payload.x || 0, payload.y || 0, payload.z || 0, payload.yaw || 0);
      } else if (kind === 'flat_org_monitor_overcharge_pulse') {
        monitorState.overcharge = clamp(payload.holdRatio || 0, 0, 1);
      } else if (kind === 'flat_org_monitor_shatter') {
        triggerMonitorShatter(payload.x || 0, payload.y || 0, payload.z || 0, payload.yaw || 0, payload.holdRatio || 0);
      } else if (kind === 'flat_org_wave_windup') {
        triggerWaveWindup(payload.x || 0, payload.z || 0, payload.yaw || 0, Boolean(payload.overcharged));
      } else if (kind === 'flat_org_starburst_erupt') {
        triggerStarburstErupt(payload.x || 0, payload.z || 0, payload.yaw || 0, Boolean(payload.overcharged));
      } else if (kind === 'telegraph_release_flash' || kind === 'flat_org_glasses_glint') {
        glintState.active = true;
        glintState.time = 0;
        glintMesh.visible = true;
        glintMesh.position.set(payload.x || 0, payload.y || 1.65, payload.z || 0);
      }
    },

    /**
     * Automatically sync bespoke 3D props from either:
     *   - live simState ({ boss, ... }) passed by src/render/vfx.js, OR
     *   - live registry instance (inst with inst.visualState) passed by registry.js!
     */
    syncFromState(simStateOrInst) {
      if (!simStateOrInst) return;

      // Path A: Registry instance (inst.visualState)
      if (simStateOrInst.visualState && simStateOrInst.id === 'p1_flat_org_combo') {
        const vs = simStateOrInst.visualState;
        if (vs.phase === 'cancelled') {
          monitorState.active = false;
          monitorGroup.visible = false;
          return;
        }
        if (vs.eventSeq !== syncTracker.prevEventSeq) {
          syncTracker.prevEventSeq = vs.eventSeq;
          if (vs.lastEvent === 'whip_slash') triggerWhipSlash(vs.x, vs.y, vs.z, vs.yaw);
          else if (vs.lastEvent === 'monitor_hoist') triggerMonitorHoist(vs.x, vs.y, vs.z, vs.yaw);
          else if (vs.lastEvent === 'monitor_shatter') triggerMonitorShatter(vs.slamX, 0, vs.slamZ, vs.yaw, vs.holdRatio || 0);
          else if (vs.lastEvent === 'wave_windup') triggerWaveWindup(vs.x, vs.z, vs.yaw, vs.overcharged);
          else if (vs.lastEvent === 'starburst_erupt') triggerStarburstErupt(vs.x, vs.z, vs.yaw, vs.overcharged);
        }
        if (monitorState.active) {
          monitorState.bossX = vs.x;
          monitorState.bossY = vs.y;
          monitorState.bossZ = vs.z;
          monitorState.yaw = vs.yaw;
          monitorState.overcharge = vs.holdRatio || 0;
        }
        return;
      }

      // Path B: Full simulation snapshot ({ boss }) from src/render/vfx.js
      const boss = simStateOrInst.boss;
      if (!boss) return;

      const activeId =
        boss.activeAttack?.attackId ||
        boss.currentAttack?.id ||
        boss.currentAttackId ||
        boss.bossAttackId ||
        null;

      if (activeId !== 'p1_flat_org_combo') {
        if (monitorState.active) {
          monitorState.active = false;
          monitorGroup.visible = false;
        }
        syncTracker.wasActiveAttack = false;
        syncTracker.prevKey = '';
        return;
      }

      const bc = getBossCoords(boss);
      const explicitStep = boss.activeAttack?.comboStep ?? boss.comboStep;
      const heldSec = boss.activeAttack?.delayHeldSec ?? boss.holdDelayElapsed ?? 0;
      const holdRatio = clamp(heldSec / TUNING.step1.holdMaxSec, 0, 1);

      let step;
      if (typeof explicitStep === 'number' && Number.isFinite(explicitStep)) {
        step = clampStep(explicitStep);
      } else {
        // Fallback visual cadence when an engine doesn't track comboStep:
        // advance 0 -> 1 -> 2 on consecutive casts within 1.9s, or promote to Step 1 on Hold!
        if (!syncTracker.wasActiveAttack) {
          syncTracker.wasActiveAttack = true;
          if (syncTracker.idleSinceComboSec > 1.9) {
            syncTracker.autoVisualStep = 0;
          } else {
            syncTracker.autoVisualStep = (syncTracker.autoVisualStep + 1) % 3;
          }
          syncTracker.idleSinceComboSec = 0;
        }
        step = holdRatio > 0.14 && syncTracker.autoVisualStep === 0 ? 1 : syncTracker.autoVisualStep;
      }

      const stageRaw = String(
        boss.activeAttack?.stage || boss.state || boss.actionState || 'WINDUP'
      ).toUpperCase();
      const overcharged = Boolean(
        boss.activeAttack?.custom?.overcharged || boss._flatOrgChain?.step1Connected
      );
      const key = `${step}:${stageRaw}`;

      if (key !== syncTracker.prevKey) {
        syncTracker.prevKey = key;
        const fwd = forwardVec(bc.yaw);

        if (step === 0 && stageRaw === 'ACTIVE') {
          triggerWhipSlash(bc.x, bc.y, bc.z, bc.yaw);
        } else if (step === 1 && (stageRaw === 'WINDUP' || stageRaw === 'WINDUP_HOLD')) {
          if (!monitorState.active) triggerMonitorHoist(bc.x, bc.y, bc.z, bc.yaw);
        } else if (step === 1 && stageRaw === 'ACTIVE') {
          const sx = bc.x + fwd.x * TUNING.step1.slamOffsetForward;
          const sz = bc.z + fwd.z * TUNING.step1.slamOffsetForward;
          triggerMonitorShatter(sx, 0, sz, bc.yaw, holdRatio);
        } else if (step === 2 && (stageRaw === 'WINDUP' || stageRaw === 'WINDUP_HOLD')) {
          triggerWaveWindup(bc.x, bc.z, bc.yaw, overcharged);
        } else if (step === 2 && stageRaw === 'ACTIVE') {
          triggerStarburstErupt(bc.x, bc.z, bc.yaw, overcharged);
        } else if (step === 2 && stageRaw === 'RECOVERY') {
          glintState.active = true;
          glintState.time = 0;
          glintMesh.visible = true;
          glintMesh.position.set(bc.x, bc.y + 1.65, bc.z);
        }
      }

      if (monitorState.active) {
        monitorState.bossX = bc.x;
        monitorState.bossY = bc.y;
        monitorState.bossZ = bc.z;
        monitorState.yaw = bc.yaw;
        monitorState.overcharge = holdRatio;
      }
    },

    update(dt, state = {}) {
      const clampedDt = Math.min(dt || 0.016, 0.05);
      if (!syncTracker.wasActiveAttack) {
        syncTracker.idleSinceComboSec += clampedDt;
      }
      this.syncFromState(state);

      const boss = state?.boss || null;
      const bc = boss ? getBossCoords(boss) : null;

      // 1. Step 0 Jacket Whip Ribbon
      if (whipState.active) {
        whipState.time += clampedDt;
        const p = clamp(whipState.time / whipState.duration, 0, 1);
        whipMat.uniforms.uProgress.value = p;
        whipMat.uniforms.uAlpha.value = Math.min(1, p * 5) * (1.0 - Math.pow(p, 2.2));
        if (bc) whipMesh.position.set(bc.x, bc.y + 1.04, bc.z);
        if (p >= 1) {
          whipState.active = false;
          whipMesh.visible = false;
        }
      }

      // 2. Step 1 Hoisted Curved 49" $VRDT Flat-Org Monitor
      if (monitorState.active) {
        monitorState.time += clampedDt;
        screenMat.uniforms.uTime.value += clampedDt;
        const liveHoldRatio = clamp(monitorState.overcharge, 0, 1);
        screenMat.uniforms.uFlow.value += clampedDt * (0.9 + liveHoldRatio * 0.9);
        screenMat.uniforms.uOvercharge.value = liveHoldRatio;
        chassisMat.emissive.setHex(liveHoldRatio >= 0.55 ? 0xff6b1a : 0x067a3e);
        chassisMat.emissiveIntensity = 0.65 + liveHoldRatio * 0.6;

        const bx = bc ? bc.x : monitorState.bossX;
        const by = bc ? bc.y : monitorState.bossY;
        const bz = bc ? bc.z : monitorState.bossZ;
        const yaw = bc ? bc.yaw : monitorState.yaw;
        const fwd = forwardVec(yaw);

        const rise = clamp(monitorState.time / 0.24, 0, 1);
        const hoverBob = Math.sin(monitorState.time * 8) * 0.03;
        // Millimeter-aligned to Jett Mercer's raised two-handed grip above his 1.58m silver hair!
        const hoistY = by + 1.72 + rise * 0.54 + liveHoldRatio * 0.20 + hoverBob;
        const fwdOffset = 0.28 + rise * 0.24;

        monitorGroup.position.set(bx + fwd.x * fwdOffset, hoistY, bz + fwd.z * fwdOffset);
        monitorGroup.rotation.set(-0.30 - liveHoldRatio * 0.16, yaw, 0);
        const sc = 0.28 + rise * 0.66 + liveHoldRatio * 0.07;
        monitorGroup.scale.set(sc, sc, sc);
      } else if (monitorState.fold > 0) {
        monitorState.fold -= clampedDt;
        const k = Math.max(0, monitorState.fold / 0.13);
        monitorGroup.scale.setScalar(Math.max(0.001, monitorState.foldFrom * k * k));
        if (k <= 0) monitorGroup.visible = false;
      }

      // 3. Specular Release / Rimless-Glasses Glint Flare (3-plane crossed 3D star)
      if (glintState.active) {
        glintState.time += clampedDt;
        const p = clamp(glintState.time / glintState.duration, 0, 1);
        glintMat.uniforms.uAlpha.value = swell(p) * 0.8;
        const s = 0.62 + p * 0.75;
        glintMesh.scale.set(s, s, s);
        glintMesh.rotation.y += clampedDt * 5.0;
        if (p >= 1) {
          glintState.active = false;
          glintMesh.visible = false;
        }
      }

      // 4. Pooled 32 Shattered Tempered-Glass Shards
      let anyShardAlive = false;
      for (let i = 0; i < SHARD_COUNT; i++) {
        const sh = shards[i];
        if (!sh.active) {
          tmpMat.makeScale(0, 0, 0);
          shardMesh.setMatrixAt(i, tmpMat);
          continue;
        }
        sh.life += clampedDt;
        if (sh.life >= sh.maxLife) {
          sh.active = false;
          tmpMat.makeScale(0, 0, 0);
          shardMesh.setMatrixAt(i, tmpMat);
          continue;
        }
        anyShardAlive = true;
        sh.vy -= 22.0 * clampedDt;
        sh.x += sh.vx * clampedDt;
        sh.y += sh.vy * clampedDt;
        sh.z += sh.vz * clampedDt;

        if (sh.y < 0.04) {
          sh.y = 0.04;
          sh.vy = Math.abs(sh.vy) * 0.38;
          sh.vx *= 0.72;
          sh.vz *= 0.72;
          sh.vrx *= 0.65;
          sh.vry *= 0.65;
        }
        sh.rx += sh.vrx * clampedDt;
        sh.ry += sh.vry * clampedDt;
        sh.rz += sh.vrz * clampedDt;

        const fade = 1.0 - clamp((sh.life - sh.maxLife * 0.65) / (sh.maxLife * 0.35), 0, 1);
        tmpPos.set(sh.x, sh.y, sh.z);
        tmpEuler.set(sh.rx, sh.ry, sh.rz);
        tmpQuat.setFromEuler(tmpEuler);
        tmpScale.setScalar(sh.scale * fade);
        tmpMat.compose(tmpPos, tmpQuat, tmpScale);
        shardMesh.setMatrixAt(i, tmpMat);
      }
      if (anyShardAlive) {
        shardMesh.instanceMatrix.needsUpdate = true;
      } else if (shardMesh.visible) {
        shardMesh.visible = false;
      }

      // 5. Step 2 60-Direct-Report Starburst Floor Shader
      if (waveState.active) {
        waveState.time += clampedDt;
        starburstMat.uniforms.uTime.value += clampedDt;
        const p = clamp(waveState.time / waveState.duration, 0, 1);

        if (waveState.windupMode) {
          starburstMat.uniforms.uWaveProgress.value = 0.0;
          // Broken off before the wave ran: the chart fades from the floor instead of staying there
          const live = syncTracker.wasActiveAttack || syncTracker.prevKey !== '' || waveState.time < waveState.duration + 0.4;
          starGlow = glide(starGlow, live ? 0.25 + p * 0.45 : 0, clampedDt, 4, 2.8);
          if (!live && starGlow <= 0) {
            waveState.active = false;
            starburstMesh.visible = false;
          }
        } else {
          starburstMat.uniforms.uWaveProgress.value = clamp(p * 1.48, 0, 1.08);
          starGlow = glide(starGlow, p >= 1 ? 0 : 0.85 * (1.0 - Math.pow(p, 1.85)), clampedDt, 5, 2.8);
          if (p >= 1 && starGlow <= 0) {
            waveState.active = false;
            starburstMesh.visible = false;
          }
        }
        starburstMat.uniforms.uAlpha.value = starGlow;
      }

      // 6. Step 2 Pooled 24 Erupting Hexagonal "Direct Report" Node Monoliths
      let anyNodeAlive = false;
      for (let i = 0; i < NODE_COUNT; i++) {
        const node = hexNodes[i];
        if (!node.active) {
          tmpMat.makeScale(0, 0, 0);
          nodeMesh.setMatrixAt(i, tmpMat);
          continue;
        }
        node.life += clampedDt;
        const t = node.life - node.delay;
        if (t < 0) {
          anyNodeAlive = true;
          tmpMat.makeScale(0, 0, 0);
          nodeMesh.setMatrixAt(i, tmpMat);
          continue;
        }
        const norm = t / node.maxLife;
        if (norm >= 1) {
          node.active = false;
          tmpMat.makeScale(0, 0, 0);
          nodeMesh.setMatrixAt(i, tmpMat);
          continue;
        }
        anyNodeAlive = true;
        const hCurve =
          norm < 0.22
            ? norm / 0.22
            : norm < 0.55
            ? 1.0
            : 1.0 - (norm - 0.55) / 0.45;
        const wScale = 0.85 + 0.15 * hCurve;
        tmpPos.set(node.x, 0, node.z);
        tmpEuler.set(0, node.yaw, 0);
        tmpQuat.setFromEuler(tmpEuler);
        tmpScale.set(wScale, Math.max(0.01, hCurve * node.maxHeight), wScale);
        tmpMat.compose(tmpPos, tmpQuat, tmpScale);
        nodeMesh.setMatrixAt(i, tmpMat);
      }
      if (anyNodeAlive) {
        nodeMesh.instanceMatrix.needsUpdate = true;
      } else if (nodeMesh.visible) {
        nodeMesh.visible = false;
      }
    },

    dispose() {
      whipGeo.dispose();
      whipMat.dispose();
      screenGeo.dispose();
      screenMat.dispose();
      monitorTex?.dispose?.();
      chassisGeo.dispose();
      chassisMat.dispose();
      neckGeo.dispose();
      glintGeo.dispose();
      glintMat.dispose();
      shardGeo.dispose();
      shardMat.dispose();
      starburstGeo.dispose();
      starburstMat.dispose();
      nodeGeo.dispose();
      nodeMat.dispose();
      root.parent?.remove(root);
    },
  };

  if (ctx && typeof ctx === 'object') {
    _ctxVisualMap.set(ctx, handle);
  }
  return handle;
}

/**
 * Dual-signature visual updater:
 *   - src/render/vfx.js calls: updateVisuals(THREE, ctx, simState, dt)
 *   - registry.js calls:       updateVisuals(THREE, renderCtx, visHandle, inst, dt)
 */
export function updateVisuals(THREE, ctx, arg3, arg4, arg5) {
  if (arg3 && typeof arg3.update === 'function') {
    // Registry convention: (THREE, renderCtx, visHandle, inst, dt)
    arg3.update(typeof arg5 === 'number' ? arg5 : 0.016, arg4);
    return;
  }
  // VFXManager convention: (THREE, ctx, simState, dt)
  const handle = ctx ? _ctxVisualMap.get(ctx) : null;
  if (handle) {
    handle.update(typeof arg4 === 'number' ? arg4 : 0.016, arg3);
  }
}

export function disposeVisuals(THREE, ctx, maybeHandle) {
  const handle = (maybeHandle && typeof maybeHandle.dispose === 'function')
    ? maybeHandle
    : (ctx ? _ctxVisualMap.get(ctx) : null);
  if (handle) {
    handle.dispose();
    if (ctx) _ctxVisualMap.delete(ctx);
  }
}

// =============================================================================
// CANONICAL ATTACK DEFINITION EXPORT (Universal across @11, @19, @25, @96)
// =============================================================================
export const attack = {
  id: 'p1_flat_org_combo',
  name: 'Flat-Org Swivel Combo',
  shortName: 'Flat-Org Combo',
  subtitle: '60 Direct Reports — Zero Middle Management',
  tacticalRole: '3-hit variable-delay combo: Jacket Whip → Holdable Monitor Smash → 60-Node Org Wave',
  gestureKbm: 'LMB ×3 (Hold 2nd)',
  gesturePad: 'RB ×3 (Hold 2nd)',
  phase: 1,
  slot: ATTACK_SLOTS.STRIKE_TAP, // Canonical 'STRIKE_TAP' (normalized by registry.js to 'light_tap' as needed)
  altSlots: ['light_tap'],
  category: 'combo',
  family: 'melee_combo',
  shortDesc: '3-hit variable-delay combo: Jacket Whip → Holdable Curved Monitor Smash → 60-Node Flat-Org Ground Wave',

  // Canonical @11 src/contracts/attack.js fields
  windupSec: TUNING.step0.windupSec,
  activeSec: TUNING.step0.activeSec,
  recoverySec: TUNING.step0.recoverySec,
  cooldownSec: TUNING.cooldownSec,
  overclockGain: TUNING.overclockGainPerHit,
  overclockCost: 0,
  heatCost: TUNING.step0.heatDelta, // Step 0 cools Overclock Heat (-8)!
  minRange: 0.0,
  maxRange: 5.2,
  aoeRadius: 4.55,
  damage: TUNING.step0.damage, // Fast Check opener = 64 (spec 55-75; prevents LMB spam cheese!)
  poiseDamage: TUNING.step0.poiseDamage,
  staminaDamage: TUNING.step0.staminaDamage,
  windup: TUNING.step0.windupSec,
  active: TUNING.step0.activeSec,
  recovery: TUNING.step0.recoverySec,
  cooldown: TUNING.cooldownSec,
  range: TUNING.step0.radius,
  radius: TUNING.step0.radius,
  arcRad: TUNING.step0.arcRad,
  lungeSpeed: TUNING.step0.forwardImpulse,
  spinVel: TUNING.step0.swivelSpinRad,
  trackingSpeedMult: TUNING.step0.trackingSpeedMult,
  canFeint: true,
  isDelayedRollCatch: true,
  chargeable: true,
  delayed: true,
  isAntiHeal: false,
  isGrab: false,
  isUnblockable: false,
  hasHyperArmor: true,
  hyperArmor: TUNING.step0.hyperArmor,
  maxComboSteps: 3,

  // Structured blocks for @25 src/attacks/p1/registry.js
  timing: {
    windup: TUNING.step0.windupSec,
    active: TUNING.step0.activeSec,
    recovery: TUNING.step0.recoverySec,
    total: TUNING.step0.windupSec + TUNING.step0.activeSec + TUNING.step0.recoverySec,
    holdWindow: {
      minSec: TUNING.step1.holdMinSec,
      maxSec: TUNING.step1.holdMaxSec,
      trackRateRad: TUNING.step1.turnRateRad,
      bonusDamageMult: 1 + TUNING.step1.slamOverchargeBonusMult,
      appliesToSteps: [1, 2],
    },
    comboSteps: COMBO_STEPS,
  },
  resources: {
    cooldown: TUNING.cooldownSec,
    heatCost: TUNING.step0.heatDelta,
    ultCost: 0,
    ultGain: TUNING.overclockGainPerHit,
  },
  combat: {
    damage: TUNING.step0.damage,
    poiseDamage: TUNING.step0.poiseDamage,
    staminaPressure: TUNING.step0.staminaDamage,
    minRange: 0.0,
    maxRange: TUNING.step2.ring2OuterRadius,
    hyperArmor: TUNING.step0.hyperArmor,
    turnRate: TUNING.step0.turnRateRad,
    hitstop: TUNING.step0.hitstopSec,
    unblockable: false,
    unparryable: false,
    guardBreak: true,
    antiHeal: false,
    roomDestruction: 0.72,
    rollCatchScore: 0.94,
  },

  // Combo & hold metadata for @19 boss-controller.js
  holdWindow: {
    minSec: TUNING.step1.holdMinSec,
    maxSec: TUNING.step1.holdMaxSec,
    trackRateRad: TUNING.step1.turnRateRad,
    bonusDamageMult: 1 + TUNING.step1.slamOverchargeBonusMult,
    appliesToSteps: [1, 2],
  },
  comboSteps: COMBO_STEPS,
  comboBranches: {
    STRIKE_TAP: 'next_step',
    SLAM_TAP: 'DEPLOY_HOLD',
    EXEC_TAP: 'EXEC_TAP',
    light: 'next_step',
    heavy: 'heavy_back',
    grab: 'grab',
  },
  comboWindowStart: TUNING.comboWindowStart,
  comboWindowEnd: TUNING.comboWindowEnd,
  hitstopTier: 'light',

  // WorkLink Learning, AI & Balance Sim metadata
  tags: ['combo', 'fast', 'delayed', 'roll_catch', 'anti_greed', 'aoe', 'guard_break', 'melee', 'destructible', 'branchable'],
  worklinkMeta: {
    family: 'melee_swivel_combo',
    variableDelaySteps: [1],
    hasFinisherWave: true,
    safeCounterHint: 'Roll diagonally past the monitor shatter and step INSIDE the outer org-chart wave!',
    callouts: [
      'He always delays the monitor smash—wait for the gold flash!',
      'Sixty direct reports and he still swings a curved monitor at us.',
      'Step INSIDE the outer org-chart wave after the chair spin!',
    ],
  },

  // Audio & Animation cues aligned with @23 boss-anim.js, @90 voice-boss-manifest.js & @25/@88 audio ledger
  animId: 'p1_flat_org',
  animPose: 'flat_org_combo',
  anim: 'p1_flat_org',
  voiceKey: 'boss_p1_09_combo',
  voiceKeys: ['boss_p1_09_combo', 'boss_p1_09_combo_alt'],
  sfxWindup: 'boss_telegraph_light',
  sfxActive: 'p1_09_combo_whip',
  sfx: {
    telegraph: 'boss_telegraph_light',
    active: 'p1_09_combo_whip',
    secondary: 'p1_09_combo_smash',
    bark: 'boss_p1_09_combo',
  },

  // Declarative fallback telegraph; hitboxes spawned dynamically per combo step
  telegraph: {
    shape: TELEGRAPH_SHAPE.CONE,
    radius: TUNING.step0.radius,
    angle: TUNING.step0.arcRad,
    offsetForward: TUNING.step0.offsetForward,
    followBoss: true,
    lockBeforeActiveSec: TUNING.step0.lockBeforeActiveSec,
    color: TUNING.step0.telegraphColor,
  },
  hitboxes: [],

  // Helpers & Browser-only Three.js Visual Hooks
  getStepConfig,
  createVisuals,
  updateVisuals,
  disposeVisuals,

  // Caller A (@11 contracts/attack.js) hooks
  onWindup: handleContractWindup,
  onTick: handleContractTick,
  onActive: handleContractActive,
  onRecovery: handleContractRecovery,
  onHit: handleContractHit,

  // Caller B (@25 p1/registry.js) hooks
  onStart: registryOnStart,
  onUpdate: registryOnUpdate,
  onCancel: registryOnCancel,

  // Caller C (@19 boss-controller.js) hooks
  onWindupStart: bcOnWindupStart,
  onActiveStart: bcOnActiveStart,
  onRecoveryStart: bcOnRecoveryStart,
};

export default attack;
