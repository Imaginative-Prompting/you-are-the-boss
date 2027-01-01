/**
 * src/attacks/p1/attack-01-oven-pull.js
 * Phase 1 Attack #01 — THE OVEN PULL (Slot: SLAM_TAP / SLOT2_TAP / RMB Tap / RT Tap)
 * Owner: Session 26 (@attacks1)
 *
 * Pure 60Hz headless simulation + AAA procedural Three.js visuals & custom GLSL shaders.
 * ZERO top-level Three.js or DOM imports (100% safe in Node 24 balance sims).
 *
 * COMBAT IDENTITY (tuned 1:1 to notes/soulslike-combat-spec.md Archetype #2):
 *   1. Ray-Traced Oven Materialize + "DING!" (0.00-0.24s): A brushed-titanium keynote wall
 *      oven resolves out of PrismVerse wireframe scanlines on Jett's right side (aligned 1:1
 *      with @23 boss-anim.js right-reach choreography!); hinged glass door drops open 92deg
 *      with a pressurized emerald-amber furnace steam jet.
 *   2. 50-lb VGX-8000 Haul & Margit Hold-Delay ("LET IT COOK", 0.24-0.60s + up to 0.58s hold):
 *      Jett hoists the 8-GPU silicon baking tray overhead while slow-tracking on his casters.
 *      Holding extends windup while cooking the board from 450F -> 1000W OVERCLOCK, baiting
 *      early panic-rolls (Devon) and breaking WorkLink timing memory (Sora/Maren)!
 *   3. Crushing 50-lb Slab Slam (Active 0.16s): Heavy guard-breaking front impact (shatters
 *      Toby's Roadmap Greatshield and wrecks nearby penthouse furniture).
 *   4. Two-Beat Delayed Expanding Thermal Shock-Ring (+0.50s / +0.64s / +0.78s): Exceeds a
 *      single 0.35-0.40s roll's i-frames! Catches outward rollers & greedy punishers while
 *      leaving an honest hollow inner safe-pocket behind Jett's chair for disciplined inward
 *      flank-rollers during his 0.78s "hot hands / lapel brush" recovery window.
 *   5. Lingering Sizzling VGX-8000 Floor Hazard (4.5s): The superheated baking board remains
 *      embedded on the marble floor denying space; recasting while a prior slab is still hot
 *      overloads the old slab in a secondary "THERMAL THROTTLE POP" burst!
 *   6. East Keynote Kitchen Island Synergy ("FRESH FROM THE SOURCE", Zone 02 @68): Casting
 *      near the real penthouse oven (boss.x > 10.5 && |boss.z| < 9.5) links a PrismTrace
 *      conduit straight from Zone 02's open oven door, upgrading the shock-ring to 11.5m and
 *      launching 6 radial golden silicon-die embers with clean 60deg escape gaps!
 */

import {
  ATTACK_SLOTS,
  DAMAGE_TYPE,
  HITBOX_SHAPE,
  TELEGRAPH_SHAPE,
  WORLD,
} from '../../contracts/constants.js';
import { onOneClock } from '../one-clock.js';
import { glide, swell } from './soft.js';
import { FLOOR, floorMark, floorY } from '../../render/floor-order.js';
import { ARENA_ANCHORS, ARENA_WALL_RADIUS } from '../../arena/arena-layout.js';

// ============================================================================
// TUNABLE SPEC CONSTANTS (aligned 1:1 with notes/soulslike-combat-spec.md)
// ============================================================================

export const OVEN_PULL_TUNING = Object.freeze({
  // Frame-data & resources (Archetype #2: Delayed Heavy / Roll-Catch)
  windupSec: 0.60,             // 36f base windup (spec envelope 0.52-0.68s)
  doorOpenAtSec: 0.22,         // Oven timer DING + hinged glass door blast + tray haul start
  releaseFlashLeadSec: 0.10,   // Fair visual+audio release flash for human-like AI & players
  lockBeforeActiveSec: 0.14,   // Facing locks 140ms before impact (fairly flankable!)
  holdMinSec: 0.0,
  holdMaxSec: 0.58,            // Up to +580ms live "Let It Cook" Margit delay (spec 0-0.65s)
  holdBonusDamageMult: 1.22,   // Up to +22% slam dmg when fully overbaked
  activeSec: 0.16,             // 10f primary slam active window (spec 0.14-0.20s)
  recoverySec: 0.78,           // 47f honest punishable recovery ("hot hands / lapel brush")
  cooldownSec: 3.6,            // Anti-spam cadence
  heatCost: 14,                // Archetype #2 spec heat cost
  overclockGain: 13,
  overclockGainSynergy: 20,
  trackingSpeedMult: 0.40,     // Slow heavy swivel tracking during windup/hold
  hyperArmorMult: 0.25,        // 75% hyper-armor during heavy swing

  // Hit 1: 50-lb VGX-8000 Megaboard Slab Slam
  slamForwardOffset: 2.60,     // Meters in front of Boss chair
  slamRadiusBase: 2.95,        // Primary impact radius
  slamRadiusMaxHold: 3.30,     // Expanded radius at max Hold-Delay
  slamDamageBase: 108,         // Spec: 95-130 (3-4 clean hits KO 280-440 HP employees)
  slamStaminaDamage: 56,       // Spec: 55 (guard-breaks Toby's Roadmap Greatshield!)
  slamPoiseDamage: 58,
  slamKnockback: 8.8,
  hitstopSec: 0.085,           // Spec: 85ms heavy impact hitstop
  propWreckPad: 1.6,

  // Hit 2: Delayed Expanding Thermal Shock-Ring (Two-Beat Echo exceeding 0.40s roll i-frames!)
  ringStartDelaySec: 0.50,     // Exact 0.48-0.62s two-beat gap!
  ringHeight: 0.85,            // Jumpable (<0.9m spec) or roll-through-able!
  ringWaves: Object.freeze([
    Object.freeze({ delay: 0.50, duration: 0.14, inner: 2.30, outer: 4.90, damage: 46, staminaDamage: 24, poiseDamage: 28, knockback: 6.5 }),
    Object.freeze({ delay: 0.64, duration: 0.14, inner: 4.45, outer: 7.25, damage: 44, staminaDamage: 24, poiseDamage: 26, knockback: 6.0 }),
    Object.freeze({ delay: 0.78, duration: 0.14, inner: 6.60, outer: 9.40, damage: 40, staminaDamage: 22, poiseDamage: 24, knockback: 5.5 }),
  ]),
  ringMaxHoldOuterBonus: 1.15, // Wave 3 reaches 10.55m when fully held
  ringKitchenOuterRadius: 11.5,// Wave 3 reaches 11.5m on Kitchen Island Synergy!

  // Hit 3: Lingering Sizzling VGX-8000 Floor Hazard
  hazardDurationSec: 4.5,
  hazardRadius: 2.55,
  hazardTickIntervalSec: 0.75,
  hazardTickDamage: 18,
  hazardTickStaminaDamage: 10,
  hazardTickPoiseDamage: 8,

  // Thermal Throttle Pop (recasting while a prior sizzling slab is still active!)
  recastPopRadius: 4.0,
  recastPopDamage: 38,
  recastPopStaminaDamage: 20,
  recastPopPoiseDamage: 24,
  recastPopKnockback: 6.5,

  // Zone 02 East Keynote Kitchen Island Synergy ("FRESH FROM THE SOURCE")
  // Synchronized 1:1 with src/arena/zones/zone-02-kitchen-oven.js (@68): boss.x > 10.5 && |boss.z| < 9.5
  kitchenOvenX: ARENA_ANCHORS?.gpuOvenCore?.pos?.[0] ?? 20.4,
  kitchenOvenY: ARENA_ANCHORS?.gpuOvenCore?.pos?.[1] ?? 1.2,
  kitchenOvenZ: ARENA_ANCHORS?.gpuOvenCore?.pos?.[2] ?? 0.0,
  kitchenIslandX: ARENA_ANCHORS?.kitchenIslandCenter?.pos?.[0] ?? 19.0,
  kitchenIslandZ: ARENA_ANCHORS?.kitchenIslandCenter?.pos?.[2] ?? 0.0,
  kitchenSynergyMinX: 10.5,
  kitchenSynergyMaxAbsZ: 9.5,
  kitchenSynergyDistSlam: 7.8,
  kitchenEmberCount: 6,          // 6 radial golden silicon-die embers (60deg escape gaps!)
  kitchenEmberSpeed: 15.5,
  kitchenEmberRadius: 0.55,
  kitchenEmberDamage: 28,
  kitchenEmberStaminaDamage: 16,
  kitchenEmberLifetimeSec: 1.15,
});

// ============================================================================
// PER-BOSS ISOLATED SLAB MEMORY (WeakMap: 100% safe across concurrent Node sims)
// ============================================================================

/** @type {WeakMap<object, { x: number, z: number, expiresAt: number, id: number }>} */
const lastActiveSlabByBoss = new WeakMap();
/** @type {WeakMap<object, object>} */
const visualInstanceByCtx = new WeakMap();
let nextSlabSeq = 1;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function readBossPose(boss) {
  const x = Number(boss?.x ?? boss?.pos?.x ?? 0);
  const y = Number(boss?.y ?? boss?.pos?.y ?? 0);
  const z = Number(boss?.z ?? boss?.pos?.z ?? 0);
  const yaw = Number(boss?.yaw ?? boss?.facingYaw ?? 0);
  return { x, y, z, yaw };
}

function clampToCombatFloor(x, z, margin = 0.85) {
  const maxR = Math.max(1.0, (ARENA_WALL_RADIUS || WORLD.ARENA_RADIUS - 0.4) - margin);
  const dSq = x * x + z * z;
  if (dSq <= maxR * maxR) return { x, z };
  const d = Math.sqrt(dSq) || 1e-6;
  return { x: (x / d) * maxR, z: (z / d) * maxR };
}

// Right-handed Y-up: yaw=0 faces +Z, forward = (sin(yaw), 0, cos(yaw)).
// Character's true RIGHT arm = Forward x Up = (-cos(yaw), 0, sin(yaw)) — matches @23 boss-anim.js!
function getForwardXZ(yaw) {
  return { fx: Math.sin(yaw), fz: Math.cos(yaw) };
}

function getCharRightXZ(yaw) {
  return { rx: -Math.cos(yaw), rz: Math.sin(yaw) };
}

function checkKitchenSynergy(bossX, bossZ, slamX, slamZ) {
  const T = OVEN_PULL_TUNING;
  if (bossX > T.kitchenSynergyMinX && Math.abs(bossZ) < T.kitchenSynergyMaxAbsZ) {
    return true;
  }
  const slamDist = Math.hypot(slamX - T.kitchenIslandX, slamZ - T.kitchenIslandZ);
  return slamDist <= T.kitchenSynergyDistSlam;
}

function getCastBag(ctx) {
  if (ctx?.boss?.activeAttack?.custom && typeof ctx.boss.activeAttack.custom === 'object') {
    return ctx.boss.activeAttack.custom;
  }
  if (ctx?.custom && typeof ctx.custom === 'object') {
    return ctx.custom;
  }
  if (Array.isArray(ctx?.scratch)) {
    if (!ctx.scratch[0] || typeof ctx.scratch[0] !== 'object') {
      ctx.scratch[0] = {};
    }
    return ctx.scratch[0];
  }
  if (ctx?.scratch && typeof ctx.scratch === 'object') {
    return ctx.scratch;
  }
  if (ctx && typeof ctx === 'object') {
    ctx._ovenBag = ctx._ovenBag || {};
    return ctx._ovenBag;
  }
  return {};
}

function getSimClock(ctx, bag) {
  if (typeof ctx?.simTime === 'number') return ctx.simTime;
  if (typeof ctx?.time === 'number') return ctx.time;
  return (bag._clockBase ?? 0) + (ctx?.elapsed ?? 0);
}

/**
 * Pure helper computing current slam placement & scaling for sim, visuals, & HUD/inspectors.
 */
export function computeOvenPullParams(boss, delayHeldSec = 0) {
  const T = OVEN_PULL_TUNING;
  const pose = readBossPose(boss);
  const holdRatio = clamp((delayHeldSec || 0) / T.holdMaxSec, 0, 1);
  const { fx, fz } = getForwardXZ(pose.yaw);
  const rawSlamX = pose.x + fx * T.slamForwardOffset;
  const rawSlamZ = pose.z + fz * T.slamForwardOffset;
  const clamped = clampToCombatFloor(rawSlamX, rawSlamZ, 0.9);
  const kitchenSynergy = checkKitchenSynergy(pose.x, pose.z, clamped.x, clamped.z);
  const slamRadius =
    T.slamRadiusBase +
    (T.slamRadiusMaxHold - T.slamRadiusBase) * holdRatio +
    (kitchenSynergy ? 0.35 : 0);
  const slamDamage = Math.round(
    T.slamDamageBase *
      (1 + (T.holdBonusDamageMult - 1) * holdRatio) *
      (kitchenSynergy ? 1.12 : 1.0)
  );
  const outerRingRadius = kitchenSynergy
    ? T.ringKitchenOuterRadius
    : T.ringWaves[2].outer + T.ringMaxHoldOuterBonus * holdRatio;

  return {
    pose,
    holdRatio,
    slamX: clamped.x,
    slamZ: clamped.z,
    fx,
    fz,
    kitchenSynergy,
    slamRadius,
    slamDamage,
    outerRingRadius,
  };
}

// ============================================================================
// PURE-SIM ATTACK DEFINITION (exports both `default` and named `attack`)
// ============================================================================

export const attack = {
  id: 'p1_oven_pull',
  name: 'The Oven Pull',
  shortName: 'Oven Pull',
  subtitle: 'Fresh Out of KeyPulse',
  phase: 1,
  slot: ATTACK_SLOTS.SLAM_TAP,
  archetype: 'delayed_heavy',
  category: 'delayed',
  shortDesc: 'Summon keynote oven & slam a 50-lb 8-GPU slab + delayed thermal shock-ring. Hold to overbake & roll-catch!',
  tacticalRole: 'Summoned kitchen oven -> sizzling 50-lb VGX-8000 slam + delayed thermal shock-ring + lingering floor hazard',

  // Core timing & resources (notes/soulslike-combat-spec.md Archetype #2)
  windupSec: OVEN_PULL_TUNING.windupSec,
  holdMaxSec: OVEN_PULL_TUNING.holdMaxSec,
  activeSec: OVEN_PULL_TUNING.activeSec,
  recoverySec: OVEN_PULL_TUNING.recoverySec,
  cooldownSec: OVEN_PULL_TUNING.cooldownSec,
  heatCost: OVEN_PULL_TUNING.heatCost,
  overclockGain: OVEN_PULL_TUNING.overclockGain,
  overclockCost: 0,

  // Top-level damage/combat stats for registry audit, HUD & BossController
  damage: OVEN_PULL_TUNING.slamDamageBase,
  poiseDamage: OVEN_PULL_TUNING.slamPoiseDamage,
  staminaDamage: OVEN_PULL_TUNING.slamStaminaDamage,
  hitstop: OVEN_PULL_TUNING.hitstopSec,
  hitstopSec: OVEN_PULL_TUNING.hitstopSec,
  guardBreak: true,
  unparryable: true,
  roomDestruction: 0.85,

  // Hold-to-Delay ("Let It Cook" Margit roll-catch window)
  holdWindow: {
    minSec: OVEN_PULL_TUNING.holdMinSec,
    maxSec: OVEN_PULL_TUNING.holdMaxSec,
    trackRateRad: 1.55,
    bonusDamageMult: OVEN_PULL_TUNING.holdBonusDamageMult,
  },

  // Range, tracking & combat tags (consumed by AI brain, WorkLink learning, & HUD)
  minRange: 0.8,
  maxRange: 9.4,
  trackingSpeedMult: OVEN_PULL_TUNING.trackingSpeedMult,
  hyperArmorMult: OVEN_PULL_TUNING.hyperArmorMult,
  canFeint: true,
  isDelayedRollCatch: true,
  isAntiHeal: false,
  isGrab: false,
  isUnblockable: false,
  hasHyperArmor: true,
  hyperArmor: 0.75,
  maxComboSteps: 1,

  tags: [
    'slam',
    'aoe',
    'heavy',
    'delayed',
    'holdable',
    'roll_catch',
    'guard_break',
    'two_beat',
    'thermal',
    'lingering_hazard',
    'room_wreck',
    'kitchen_synergy',
  ],

  // Diegetic ground telegraph (Amber-Gold = holdable/delayed heavy per combat spec)
  telegraph: {
    shape: TELEGRAPH_SHAPE.CIRCLE,
    radius: OVEN_PULL_TUNING.slamRadiusBase,
    offsetForward: OVEN_PULL_TUNING.slamForwardOffset,
    followBoss: true,
    lockBeforeActiveSec: OVEN_PULL_TUNING.lockBeforeActiveSec,
    color: '#ff8a1f',
    style: 'oven',
  },

  // Dynamic hitboxes are spawned via onActive / onTick so hold-delay scaling,
  // Kitchen Island synergy, and delayed shock-rings never double-spawn!
  hitboxes: [],

  // Metadata for animation, voice & audio managers (@23, @88, @90, @92)
  animId: 'p1_oven_pull',
  voiceKey: 'boss_p1_01_oven',
  synergyVoiceKey: 'boss_room_oven',
  sfxWindup: 'p1_01_oven_telegraph',
  sfxActive: 'p1_01_oven_slam',
  sfxSecondary: 'env_oven_burst',
  worklinkMeta: {
    visualFamily: 'heavy_overhead_slam',
    hasSecondBeat: true,
    secondBeatDelaySec: OVEN_PULL_TUNING.ringStartDelaySec,
    safePocket: 'behind_boss_inner',
    chatHint: 'Watch the second heat wave after the baking tray hits!',
    synergyChatLine: 'Did he just pull a server board out of the REAL penthouse oven?!',
    wireframeChatLine: 'Wait—the oven just turned into PrismVerse wireframe?!',
  },

  // --------------------------------------------------------------------------
  // LIFECYCLE HOOKS (100% pure JS, deterministic, headless Node safe)
  // Compatible with BOTH @11 GameEngine AND @19 BossController!
  // --------------------------------------------------------------------------

  onWindup(ctx) {
    const T = OVEN_PULL_TUNING;
    const bag = getCastBag(ctx);
    const params = computeOvenPullParams(ctx?.boss, 0);
    const { pose, fx, fz } = params;
    const { rx, rz } = getCharRightXZ(pose.yaw);

    // Oven materializes on Jett's TRUE right side (-X when yaw=0), synced with @23 boss-anim.js!
    const ovenPos = clampToCombatFloor(
      pose.x + rx * 1.48 + fx * 0.78,
      pose.z + rz * 1.48 + fz * 0.78,
      0.65
    );
    // Angle oven front door facing toward Jett's chair so his hands pull the tray straight out!
    const ovenFacingYaw = Math.atan2(pose.x - ovenPos.x, pose.z - ovenPos.z);

    bag.castId = `oven_${nextSlabSeq++}`;
    bag.ovenX = ovenPos.x;
    bag.ovenZ = ovenPos.z;
    bag.ovenYaw = ovenFacingYaw;
    bag.slamX = params.slamX;
    bag.slamZ = params.slamZ;
    bag.slamYaw = pose.yaw;
    bag.kitchenSynergy = params.kitchenSynergy;
    bag.doorOpened = false;
    bag.releaseFlashed = false;
    bag.activeStarted = false;
    bag.activeStartElapsed = 0;
    bag.derezEmitted = false;
    bag.ringWavesFired = [false, false, false];
    bag.ringVfxFired = false;
    bag._ringsQueuedInActive = false;
    bag._sinceSlam = 0;
    bag.kitchenEmbersFired = false;
    bag.holdRatio = 0;
    bag.slamConnected = false;
    bag.ringConnected = false;
    bag.recoveryStarted = false;
    bag.outerRingRadius = params.outerRingRadius;
    bag.slamRadius = params.slamRadius;
    bag._clockBase = typeof ctx?.simTime === 'number' ? ctx.simTime : 0;

    // Slight chair lean-back recoil as Jett summons the holographic oven
    ctx?.applyBossImpulse?.(-fx * 1.35, -fz * 1.35, -0.25);

    ctx?.emitSfx?.('p1_01_oven_telegraph', {
      x: ovenPos.x,
      y: 1.1,
      z: ovenPos.z,
      kitchenSynergy: params.kitchenSynergy,
    });

    // Subtle secondary preview ring showing where the delayed shockwave will reach
    ctx?.spawnTelegraph?.({
      shape: TELEGRAPH_SHAPE.RING,
      x: params.slamX,
      z: params.slamZ,
      yaw: pose.yaw,
      innerRadius: T.ringWaves[0].inner,
      radius: params.outerRingRadius,
      duration: T.windupSec + T.ringStartDelaySec,
      color: params.kitchenSynergy ? '#4cff1a' : '#ff9a2e',
      style: params.kitchenSynergy ? 'emerald' : 'oven',
      delayPulse: true,
      owner: 'boss',
      tag: 'p1_oven_pull_ring_preview',
    });

    ctx?.emitVfx?.('p1_oven_pull:materialize', {
      castId: bag.castId,
      bossX: pose.x,
      bossZ: pose.z,
      bossYaw: pose.yaw,
      ovenX: ovenPos.x,
      ovenZ: ovenPos.z,
      ovenYaw: ovenFacingYaw,
      slamX: params.slamX,
      slamZ: params.slamZ,
      kitchenSynergy: params.kitchenSynergy,
      kitchenOvenPos: [T.kitchenOvenX, T.kitchenOvenY, T.kitchenOvenZ],
      windupSec: T.windupSec,
    });
  },

  onTick(ctx) {
    const T = OVEN_PULL_TUNING;
    const bag = getCastBag(ctx);
    const boss = ctx?.boss;
    const pose = readBossPose(boss);
    const stage = ctx?.stage || boss?.activeAttack?.stage || (bag.activeStarted ? 'ACTIVE' : 'WINDUP');
    const elapsed = Number(ctx?.elapsed ?? boss?.activeAttack?.elapsed ?? boss?.stateTime ?? 0);
    const delayHeld = Number(ctx?.delayHeldSec ?? boss?.activeAttack?.delayHeldSec ?? boss?.holdDelayElapsed ?? 0);
    const holdRatio = clamp(delayHeld / T.holdMaxSec, 0, 1);
    bag.holdRatio = holdRatio;

    // ---- WINDUP & HOLD-DELAY TRACKING ----
    if ((stage === 'WINDUP' || stage === 'HOLD' || stage === 'WINDUP_HOLD') && !bag.activeStarted) {
      const totalWindup = (boss?.activeAttack?.windupSec ?? T.windupSec) + delayHeld;
      const timeRemaining = Math.max(0, totalWindup - elapsed);

      // Update projected slam target while tracking is unlocked (locks 140ms before impact)
      if (timeRemaining > T.lockBeforeActiveSec) {
        const params = computeOvenPullParams(boss, delayHeld);
        bag.slamX = params.slamX;
        bag.slamZ = params.slamZ;
        bag.slamYaw = pose.yaw;
        bag.slamRadius = params.slamRadius;
        bag.outerRingRadius = params.outerRingRadius;
        bag.kitchenSynergy = bag.kitchenSynergy || params.kitchenSynergy;
      }

      // Beat 1B: Oven timer DING + hinged glass door blast open + 50-lb slab haul!
      if (!bag.doorOpened && elapsed >= T.doorOpenAtSec) {
        bag.doorOpened = true;
        ctx?.emitVfx?.('p1_oven_pull:door_open', {
          castId: bag.castId,
          ovenX: bag.ovenX,
          ovenZ: bag.ovenZ,
          ovenYaw: bag.ovenYaw,
          bossX: pose.x,
          bossZ: pose.z,
          bossYaw: pose.yaw,
          kitchenSynergy: bag.kitchenSynergy,
        });
        ctx?.emitSfx?.('boss_telegraph_heavy', {
          x: bag.ovenX,
          y: 1.2,
          z: bag.ovenZ,
          pitch: bag.kitchenSynergy ? 1.15 : 1.0,
        });
      }

      // Beat 1C: Crisp 100ms release flash (exact fair cue for players & AI)
      if (!bag.releaseFlashed && timeRemaining <= T.releaseFlashLeadSec) {
        bag.releaseFlashed = true;
        ctx?.emitVfx?.('p1_oven_pull:release_flash', {
          castId: bag.castId,
          bossX: pose.x,
          bossZ: pose.z,
          bossYaw: pose.yaw,
          slamX: bag.slamX,
          slamZ: bag.slamZ,
          holdRatio,
          kitchenSynergy: bag.kitchenSynergy,
        });
      }

      // No event per step here: the figure reads the same values from the live state (syncFromSimState), and every
      // event also set off a whole explosion in the general effects: the wind-up stood in white light because of it.
      return;
    }

    // ---- POST-SLAM TIMELINE (ACTIVE + RECOVERY): DELAYED THERMAL SHOCK-RING VFX & EMBERS ----
    if (!bag.activeStarted) return;
    const dtStep = Number(ctx?.dt ?? 1 / 60);
    bag._sinceSlam = (bag._sinceSlam || 0) + dtStep;
    const sinceSlam = Math.max(bag._sinceSlam, elapsed - bag.activeStartElapsed);

    // Beat 2A: Trigger PrismVerse wireframe de-resolution on the holographic oven!
    if (!bag.derezEmitted && sinceSlam >= 0.08) {
      bag.derezEmitted = true;
      ctx?.emitVfx?.('p1_oven_pull:oven_derez', {
        castId: bag.castId,
        ovenX: bag.ovenX,
        ovenZ: bag.ovenZ,
        ovenYaw: bag.ovenYaw,
      });
    }

    // Beat 2B: Thermal Shock-Ring VFX/SFX/Trauma cue at +0.50s (hitboxes are pre-scheduled in onActive via hitDelaySec!)
    if (!bag.ringVfxFired && sinceSlam >= T.ringStartDelaySec) {
      bag.ringVfxFired = true;
      const maxRingR = bag.outerRingRadius || T.ringWaves[2].outer;
      ctx?.wreckPropsInRadius?.(bag.slamX, bag.slamZ, maxRingR * 0.9, 1.05);
      ctx?.emitSfx?.('env_oven_burst', {
        x: bag.slamX,
        y: 0.4,
        z: bag.slamZ,
        volume: bag.kitchenSynergy ? 1.0 : 0.82,
        pitch: bag.kitchenSynergy ? 0.92 : 1.06,
      });
      ctx?.addCameraTrauma?.(bag.kitchenSynergy ? 0.58 : 0.42, bag.kitchenSynergy ? 2.5 : 1.5);
      ctx?.emitVfx?.('thermal_ring', {
        pos: { x: bag.slamX, y: 0.08, z: bag.slamZ },
        radius: maxRingR,
        duration: 0.48,
        color: bag.kitchenSynergy ? 0x4cff1a : 0xff6b1a,
      });
      ctx?.emitVfx?.('p1_oven_pull:thermal_ring', {
        castId: bag.castId,
        x: bag.slamX,
        z: bag.slamZ,
        innerRadius: T.ringWaves[0].inner,
        maxRadius: maxRingR,
        durationSec: 0.48,
        holdRatio: bag.holdRatio,
        kitchenSynergy: bag.kitchenSynergy,
      });
    }

    // Fallback ring wave hitbox firing ONLY if onActive did not already pre-schedule them via hitDelaySec/spawnHazard
    if (!bag._ringsQueuedInActive && !bag._ringsQueuedAsHazards) {
      for (let i = 0; i < T.ringWaves.length; i++) {
        const wave = T.ringWaves[i];
        if (!bag.ringWavesFired[i] && sinceSlam >= wave.delay) {
          bag.ringWavesFired[i] = true;
          const isOuterWave = i === T.ringWaves.length - 1;
          const outerRadius = isOuterWave
            ? (bag.kitchenSynergy
                ? T.ringKitchenOuterRadius
                : wave.outer + T.ringMaxHoldOuterBonus * bag.holdRatio)
            : wave.outer + (bag.kitchenSynergy ? 0.55 : 0);

          const waveDmg = Math.round(
            wave.damage * (1 + 0.14 * bag.holdRatio) * (bag.kitchenSynergy ? 1.1 : 1.0)
          );

          ctx?.spawnHitbox?.({
            shape: HITBOX_SHAPE.RING,
            x: bag.slamX,
            y: 0,
            z: bag.slamZ,
            yaw: bag.slamYaw,
            innerRadius: wave.inner,
            radius: outerRadius,
            height: T.ringHeight,
            damage: waveDmg,
            staminaDamage: wave.staminaDamage,
            poiseDamage: wave.poiseDamage,
            knockback: wave.knockback,
            damageType: DAMAGE_TYPE.THERMAL,
            unblockable: false,
            unparryable: true,
            isGrab: false,
            destroysProps: true,
            hitDelaySec: 0,
            durationSec: wave.duration,
            tag: `p1_oven_pull_ring_${i}`,
          });
        }
      }
    }

    // Beat 2C: Kitchen Synergy Bonus — 6 radial golden silicon-die embers with clean 60deg gaps!
    if (bag.kitchenSynergy && !bag.kitchenEmbersFired && sinceSlam >= T.ringStartDelaySec + 0.03) {
      bag.kitchenEmbersFired = true;
      const count = T.kitchenEmberCount;
      const baseAngle = bag.slamYaw + Math.PI / count;
      for (let k = 0; k < count; k++) {
        const ang = baseAngle + (k * Math.PI * 2) / count;
        const vx = Math.sin(ang) * T.kitchenEmberSpeed;
        const vz = Math.cos(ang) * T.kitchenEmberSpeed;
        ctx?.spawnProjectile?.({
          kind: 'oven_silicon_ember',
          visualTag: 'oven_silicon_ember',
          owner: 'boss',
          attackId: 'p1_oven_pull',
          x: bag.slamX + Math.sin(ang) * 1.1,
          y: 0.72,
          z: bag.slamZ + Math.cos(ang) * 1.1,
          vx,
          vy: 0,
          vz,
          radius: T.kitchenEmberRadius,
          damage: T.kitchenEmberDamage,
          staminaDamage: T.kitchenEmberStaminaDamage,
          poiseDamage: 16,
          knockback: 4.5,
          damageType: DAMAGE_TYPE.THERMAL,
          lifetimeSec: T.kitchenEmberLifetimeSec,
          destroysProps: true,
        });
      }
    }
  },

  onActive(ctx) {
    const T = OVEN_PULL_TUNING;
    const bag = getCastBag(ctx);
    const boss = ctx?.boss;
    const delayHeld = Number(ctx?.delayHeldSec ?? boss?.activeAttack?.delayHeldSec ?? boss?.holdDelayElapsed ?? 0);
    const params = computeOvenPullParams(boss, delayHeld);

    bag.activeStarted = true;
    bag.activeStartElapsed = Number(ctx?.elapsed ?? boss?.activeAttack?.elapsed ?? 0);
    bag.holdRatio = params.holdRatio;
    bag.slamX = params.slamX;
    bag.slamZ = params.slamZ;
    bag.slamYaw = params.pose.yaw;
    bag.slamRadius = params.slamRadius;
    bag.outerRingRadius = params.outerRingRadius;
    bag.kitchenSynergy = bag.kitchenSynergy || params.kitchenSynergy;

    // Forward chair lunge-snap on overhead slam
    ctx?.applyBossImpulse?.(params.fx * 3.1, params.fz * 3.1, 0);

    // ---- HIT 1: CRUSHING 50-LB VGX-8000 SLAB SLAM + PRE-SCHEDULED DELAYED SHOCK-RING WAVES ----
    const hasSpawnHitbox = typeof ctx?.spawnHitbox === 'function';
    if (hasSpawnHitbox) {
      ctx.spawnHitbox({
        shape: HITBOX_SHAPE.CYLINDER,
        x: bag.slamX,
        y: 0,
        z: bag.slamZ,
        yaw: bag.slamYaw,
        radius: params.slamRadius,
        height: 2.4,
        damage: params.slamDamage,
        staminaDamage: T.slamStaminaDamage,
        poiseDamage: T.slamPoiseDamage,
        knockback: T.slamKnockback,
        damageType: DAMAGE_TYPE.THERMAL,
        unblockable: false,
        unparryable: true,
        isGrab: false,
        destroysProps: true,
        hitDelaySec: 0,
        durationSec: T.activeSec,
        tag: 'p1_oven_pull_slam',
      });

      // Pre-schedule all 3 progressive expanding hollow thermal shock-ring waves (+0.50s / +0.64s / +0.78s)
      // via hitDelaySec so they ALWAYS execute cleanly in GameEngine even across ACTIVE -> RECOVERY!
      bag._ringsQueuedInActive = true;
      for (let i = 0; i < T.ringWaves.length; i++) {
        const wave = T.ringWaves[i];
        const isOuterWave = i === T.ringWaves.length - 1;
        const outerRadius = isOuterWave
          ? params.outerRingRadius
          : wave.outer + (bag.kitchenSynergy ? 0.55 : 0);
        const waveDmg = Math.round(
          wave.damage * (1 + 0.14 * params.holdRatio) * (bag.kitchenSynergy ? 1.1 : 1.0)
        );
        ctx.spawnHitbox({
          shape: HITBOX_SHAPE.RING,
          x: bag.slamX,
          y: 0,
          z: bag.slamZ,
          yaw: bag.slamYaw,
          innerRadius: wave.inner,
          radius: outerRadius,
          outerRadius,
          height: T.ringHeight,
          damage: waveDmg,
          staminaDamage: wave.staminaDamage,
          poiseDamage: wave.poiseDamage,
          knockback: wave.knockback,
          damageType: DAMAGE_TYPE.THERMAL,
          unblockable: false,
          unparryable: true,
          isGrab: false,
          destroysProps: true,
          hitDelaySec: wave.delay,
          durationSec: wave.duration,
          tag: `p1_oven_pull_ring_${i}`,
        });
      }
    } else if (typeof ctx?.spawnHazard === 'function') {
      // @19 BossController path: queue delayed ring waves as independent timed ring hazards
      // so they fire cleanly at +0.50s / +0.64s / +0.78s even during RECOVERY!
      bag._ringsQueuedAsHazards = true;
      for (let i = 0; i < T.ringWaves.length; i++) {
        const wave = T.ringWaves[i];
        const isOuterWave = i === T.ringWaves.length - 1;
        const outerRadius = isOuterWave ? params.outerRingRadius : wave.outer + (bag.kitchenSynergy ? 0.55 : 0);
        ctx.spawnHazard({
          id: `${bag.castId || 'oven'}_ring_${i}`,
          kind: 'thermal_ring_wave',
          shape: HITBOX_SHAPE.RING,
          x: bag.slamX,
          z: bag.slamZ,
          innerRadius: wave.inner,
          radius: outerRadius,
          delaySec: wave.delay,
          delay: wave.delay,
          durationSec: wave.delay + wave.duration,
          duration: wave.duration,
          damage: Math.round(wave.damage * (1 + 0.14 * params.holdRatio)),
          staminaDamage: wave.staminaDamage,
          poiseDamage: wave.poiseDamage,
          knockback: wave.knockback,
          damageType: DAMAGE_TYPE.THERMAL,
          unparryable: true,
          tag: `p1_oven_pull_ring_${i}`,
        });
      }
    }

    // Wreck nearby penthouse props & furniture
    ctx?.wreckPropsInRadius?.(bag.slamX, bag.slamZ, params.slamRadius + T.propWreckPad, 1.35);

    // ---- THERMAL RESONANCE POP: If a previous sizzling slab is STILL hot, overload & pop it! ----
    const nowClock = getSimClock(ctx, bag);
    const prevSlab = boss ? lastActiveSlabByBoss.get(boss) : null;
    if (prevSlab && prevSlab.expiresAt > nowClock) {
      const distPrev = Math.hypot(prevSlab.x - bag.slamX, prevSlab.z - bag.slamZ);
      if (distPrev > 0.6) {
        ctx?.spawnHitbox?.({
          shape: HITBOX_SHAPE.CYLINDER,
          x: prevSlab.x,
          y: 0,
          z: prevSlab.z,
          radius: T.recastPopRadius,
          height: 2.0,
          damage: T.recastPopDamage,
          staminaDamage: T.recastPopStaminaDamage,
          poiseDamage: T.recastPopPoiseDamage,
          knockback: T.recastPopKnockback,
          damageType: DAMAGE_TYPE.THERMAL,
          destroysProps: true,
          hitDelaySec: 0.03, // after the slam, so the small pop never takes the big blow's place
          durationSec: 0.14,
          tag: 'p1_oven_pull_slab_pop',
        });
        ctx?.emitVfx?.('oven_pull', {
          pos: { x: prevSlab.x, y: 0.4, z: prevSlab.z },
          radius: T.recastPopRadius,
          color: 0xffd15c,
        });
        ctx?.emitVfx?.('p1_oven_pull:slab_pop', {
          x: prevSlab.x,
          z: prevSlab.z,
          radius: T.recastPopRadius,
        });
        ctx?.emitSfx?.('env_oven_burst', { x: prevSlab.x, y: 0.4, z: prevSlab.z, volume: 0.7, pitch: 1.22 });
      }
    }

    // ---- HIT 3: LINGERING SIZZLING VGX-8000 FLOOR HAZARD (4.5s) ----
    const slabRecord = {
      id: nextSlabSeq++,
      x: bag.slamX,
      z: bag.slamZ,
      expiresAt: nowClock + T.hazardDurationSec,
    };
    if (boss) lastActiveSlabByBoss.set(boss, slabRecord);

    ctx?.spawnHazard?.({
      kind: 'oven_sizzling_slab',
      visualTag: 'oven_gpu_slab',
      owner: 'boss',
      attackId: 'p1_oven_pull',
      x: bag.slamX,
      y: 0,
      z: bag.slamZ,
      yaw: bag.slamYaw,
      radius: T.hazardRadius,
      detonateDelaySec: T.hazardTickIntervalSec,
      detonateDelay: T.hazardTickIntervalSec,
      durationSec: T.hazardDurationSec,
      duration: T.hazardDurationSec,
      tickIntervalSec: T.hazardTickIntervalSec,
      damage: T.hazardTickDamage,
      staminaDamage: T.hazardTickStaminaDamage,
      poiseDamage: T.hazardTickPoiseDamage,
      damageType: DAMAGE_TYPE.THERMAL,
      kitchenSynergy: bag.kitchenSynergy,
    });

    // Crisp urgent ground telegraph for the impending +0.50s expanding thermal shock-ring
    ctx?.spawnTelegraph?.({
      shape: TELEGRAPH_SHAPE.RING,
      x: bag.slamX,
      z: bag.slamZ,
      yaw: bag.slamYaw,
      innerRadius: T.ringWaves[0].inner,
      radius: params.outerRingRadius,
      duration: T.ringStartDelaySec,
      color: bag.kitchenSynergy ? '#4cff1a' : '#ff5a1f',
      style: bag.kitchenSynergy ? 'gold' : 'oven',
      delayPulse: true,
      owner: 'boss',
      tag: 'p1_oven_pull_ring_urgent',
    });

    // Heavy audio + camera impact feedback
    ctx?.emitSfx?.('p1_01_oven_slam', {
      x: bag.slamX,
      y: 0.2,
      z: bag.slamZ,
      volume: 1.0,
      pitch: 1.0 - params.holdRatio * 0.08,
    });
    ctx?.addCameraTrauma?.(bag.kitchenSynergy ? 0.85 : 0.68 + params.holdRatio * 0.14, 3.6);

    // Emit BOTH standard VFXManager explosion cue (GPU particles, flash light, screen pulse)
    // AND our custom Oven Pull cue for bespoke 3D slab/oven choreography!
    ctx?.emitVfx?.('oven_pull', {
      pos: { x: bag.slamX, y: 0.35, z: bag.slamZ },
      radius: params.slamRadius * 1.4,
      color: bag.kitchenSynergy ? 0x4cff1a : 0xff6b1a,
    });
    ctx?.emitVfx?.('p1_oven_pull:slam', {
      castId: bag.castId,
      x: bag.slamX,
      z: bag.slamZ,
      yaw: bag.slamYaw,
      radius: params.slamRadius,
      holdRatio: params.holdRatio,
      kitchenSynergy: bag.kitchenSynergy,
      kitchenOvenPos: [T.kitchenOvenX, T.kitchenOvenY, T.kitchenOvenZ],
      hazardDurationSec: T.hazardDurationSec,
    });

    // East Kitchen Island PrismTrace Synergy Tether!
    if (bag.kitchenSynergy) {
      ctx?.emitVfx?.('beam', {
        start: { x: T.kitchenOvenX, y: T.kitchenOvenY, z: T.kitchenOvenZ },
        end: { x: bag.slamX, y: 0.35, z: bag.slamZ },
        radius: 0.22,
        duration: 0.75,
        color: 0x4cff1a,
      });
      ctx?.emitVfx?.('p1_oven_pull:kitchen_tether', {
        castId: bag.castId,
        from: [T.kitchenOvenX, T.kitchenOvenY, T.kitchenOvenZ],
        to: [bag.slamX, 0.35, bag.slamZ],
        zoneId: 'zone-02-kitchen-oven',
        synergyId: 'fresh_from_the_source',
      });
    }
  },

  onRecovery(ctx) {
    const bag = getCastBag(ctx);
    bag.recoveryStarted = true;
    const pose = readBossPose(ctx?.boss);
    const { fx, fz } = getForwardXZ(pose.yaw);
    ctx?.applyBossImpulse?.(-fx * 1.1, -fz * 1.1, 0);
    ctx?.emitVfx?.('p1_oven_pull:recovery', {
      castId: bag.castId,
      bossX: pose.x,
      bossZ: pose.z,
      bossYaw: pose.yaw,
    });
  },

  onHit(ctx, hitResult) {
    const bag = getCastBag(ctx);
    const isRollCatch = Boolean(hitResult?.isRollCatch || hitResult?.reason === 'ROLL_CATCH');
    const isGuardBreak = Boolean(hitResult?.guardBroken || hitResult?.reason === 'GUARD_BREAK');

    if (hitResult?.tag === 'p1_oven_pull_slam') {
      bag.slamConnected = true;
    } else if (String(hitResult?.tag || '').startsWith('p1_oven_pull_ring')) {
      bag.ringConnected = true;
    }

    if (isRollCatch || isGuardBreak) {
      ctx?.addCameraTrauma?.(0.55, 2.5);
      const tx = ctx?.target?.x ?? ctx?.target?.pos?.x ?? bag.slamX;
      const tz = ctx?.target?.z ?? ctx?.target?.pos?.z ?? bag.slamZ;
      ctx?.emitVfx?.('roll_catch', {
        pos: { x: tx, y: 1.0, z: tz },
        color: 0xffd15c,
      });
      ctx?.emitVfx?.('p1_oven_pull:critical_sear', {
        x: tx,
        y: 1.0,
        z: tz,
        isRollCatch,
        isGuardBreak,
        kitchenSynergy: bag.kitchenSynergy,
      });
    }
  },

  // --------------------------------------------------------------------------
  // BESPOKE AAA PROCEDURAL THREE.JS VISUALS (Browser-only, headless-safe!)
  // Implements the exact VFXManager.registerPluginVisuals(id, plugin) protocol:
  //   createVisuals(THREE, ctx) / updateVisuals(THREE, ctx, simState, dt) / disposeVisuals(THREE, ctx)
  // ZERO top-level Three.js imports!
  // --------------------------------------------------------------------------

  createVisuals(THREE, vfxCtx = {}) {
    const inst = createOvenPullVisualSystem(THREE, vfxCtx);
    if (vfxCtx && typeof vfxCtx === 'object') {
      visualInstanceByCtx.set(vfxCtx, inst);
    }
    return inst;
  },

  updateVisuals(THREE, vfxCtx, simState, dt) {
    let inst = vfxCtx ? visualInstanceByCtx.get(vfxCtx) : null;
    if (!inst && THREE && vfxCtx) {
      inst = createOvenPullVisualSystem(THREE, vfxCtx);
      visualInstanceByCtx.set(vfxCtx, inst);
    }
    inst?.update(dt, simState);
  },

  disposeVisuals(THREE, vfxCtx) {
    const inst = vfxCtx ? visualInstanceByCtx.get(vfxCtx) : null;
    if (inst) {
      inst.dispose();
      visualInstanceByCtx.delete(vfxCtx);
    }
  },
};

onOneClock(attack); // sound, picture and hit of one blow in one moment

export default attack;

// ============================================================================
// AAA PROCEDURAL THREE.JS VISUAL SYSTEM — "THE OVEN PULL"
// - Holographic PrismVerse Wireframe-to-Solid Brushed-Titanium Keynote Oven
// - Physically Hinged Glass Oven Door + Serpentine Incandescent Furnace Coils
// - 50-lb 8-GPU VGX-8000 Baking Tray with Custom Superheated Circuit Shader
// - Expanding Molten-Emerald GLSL Thermal Shock-Ring + Cooling Floor Slabs
// - East Kitchen Island PrismTrace Synergy Tether + 1-Draw-Call Instanced Embers
// ============================================================================

const OVEN_GLSL_NOISE = /* glsl */ `
float opHash(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 34.5);
  return fract(p.x * p.y);
}
float opNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(opHash(i), opHash(i + vec2(1.0, 0.0)), u.x),
    mix(opHash(i + vec2(0.0, 1.0)), opHash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}
`;

function createCanvasTextureSafe(THREE, width, height, drawFn) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildOvenPanelTexture(THREE) {
  return createCanvasTextureSafe(THREE, 512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#090d11';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#33414c';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, w - 8, h - 8);

    // Original Verdant Prism equilateral triangle mark
    ctx.fillStyle = '#4cff1a';
    ctx.beginPath();
    ctx.moveTo(42, 26);
    ctx.lineTo(66, 72);
    ctx.lineTo(18, 72);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#090d11';
    ctx.beginPath();
    ctx.moveTo(42, 42);
    ctx.lineTo(54, 64);
    ctx.lineTo(30, 64);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#8fa4b0';
    ctx.font = '700 18px monospace';
    ctx.fillText('VERDANT KEYPULSE OVEN', 84, 42);

    ctx.fillStyle = '#4cff1a';
    ctx.font = '700 15px monospace';
    ctx.fillText('PRISMVERSE TWIN // VGX-8000', 84, 68);

    ctx.fillStyle = '#121a1e';
    ctx.fillRect(344, 18, 150, 92);
    ctx.strokeStyle = '#ff6a1a';
    ctx.lineWidth = 2;
    ctx.strokeRect(344, 18, 150, 92);

    ctx.fillStyle = '#ff8a2b';
    ctx.font = '700 34px monospace';
    ctx.fillText('1000W', 362, 66);
    ctx.fillStyle = '#4cff1a';
    ctx.font = '700 15px monospace';
    ctx.fillText('BAKE: READY', 362, 95);

    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = i < 9 ? '#4cff1a' : i < 12 ? '#ff9d2e' : '#ff3d24';
      ctx.fillRect(20 + i * 22, 94, 16, 14);
    }
  });
}

function buildDigitalTwinBadgeTexture(THREE) {
  return createCanvasTextureSafe(THREE, 512, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(7, 22, 14, 0.86)';
    ctx.fillRect(8, 16, w - 16, h - 32);
    ctx.strokeStyle = '#4cff1a';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 16, w - 16, h - 32);

    ctx.fillStyle = '#4cff1a';
    ctx.font = '700 24px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('[ PRISMVERSE DIGITAL TWIN ]', w * 0.5, 58);
    ctx.fillStyle = '#b8ffd8';
    ctx.font = '600 17px monospace';
    ctx.fillText('REAL-TIME RENDERED KITCHEN // NOT REAL', w * 0.5, 90);
  });
}

function buildSlabCircuitTexture(THREE) {
  return createCanvasTextureSafe(THREE, 512, 384, (ctx, w, h) => {
    ctx.fillStyle = '#0e1318';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#28c76f';
    ctx.lineWidth = 2;
    for (let y = 24; y < h; y += 18) {
      ctx.beginPath();
      ctx.moveTo(16, y);
      ctx.lineTo(w - 16, y);
      ctx.stroke();
    }
    ctx.strokeStyle = '#e6b84c';
    ctx.lineWidth = 3;
    for (let x = 40; x < w; x += 62) {
      ctx.beginPath();
      ctx.moveTo(x, 16);
      ctx.lineTo(x, h - 16);
      ctx.stroke();
    }

    // 8 GPU socket pads (2 rows x 4 cols)
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 4; c++) {
        const px = 42 + c * 114;
        const py = 54 + r * 168;
        ctx.fillStyle = '#182028';
        ctx.fillRect(px, py, 86, 112);
        ctx.strokeStyle = '#ffd15c';
        ctx.lineWidth = 4;
        ctx.strokeRect(px, py, 86, 112);
        ctx.fillStyle = '#2a3742';
        ctx.fillRect(px + 16, py + 20, 54, 72);
        ctx.strokeStyle = '#4cff1a';
        ctx.lineWidth = 2;
        ctx.strokeRect(px + 16, py + 20, 54, 72);
      }
    }

    ctx.fillStyle = '#e6f2ec';
    ctx.font = '700 18px monospace';
    ctx.fillText('VERDANT VGX-8000 // 50 LB SILICON ROAST', 38, 30);
  });
}

function createOvenScanMaterial(THREE) {
  return new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uScanY: { value: 0 },
      uMode: { value: 0 },
      uHeat: { value: 0.5 },
      uSynergy: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vLocalPos;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        vLocalPos = position;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uScanY;
      uniform float uMode;
      uniform float uHeat;
      uniform float uSynergy;
      varying vec3 vLocalPos;
      varying vec3 vNormalView;
      varying vec3 vViewDir;

      ${OVEN_GLSL_NOISE}

      void main() {
        float y = vLocalPos.y;
        float distScan = abs(y - uScanY);
        float scanGlow = smoothstep(0.11, 0.0, distScan);

        vec3 N = normalize(vNormalView);
        vec3 V = normalize(vViewDir);
        vec3 L = normalize(vec3(0.45, 0.85, 0.35));
        float diff = max(dot(N, L), 0.0);
        float spec = pow(max(dot(reflect(-L, N), V), 0.0), 28.0);
        float fres = pow(1.0 - abs(dot(N, V)), 2.4);

        float brush = opNoise(vec2(vLocalPos.x * 26.0, vLocalPos.z * 26.0 + vLocalPos.y * 4.0));
        vec3 metalBase = mix(vec3(0.09, 0.11, 0.13), vec3(0.24, 0.28, 0.32), diff * 0.8 + brush * 0.2);
        vec3 solidCol = metalBase + vec3(0.65, 0.72, 0.78) * spec * 0.85 + vec3(0.12, 0.95, 0.35) * fres * (0.28 + uHeat * 0.35);

        vec3 emerald = mix(vec3(0.18, 1.0, 0.35), vec3(0.65, 1.0, 0.55), uSynergy);
        vec2 gridUV = (vLocalPos.xz + vLocalPos.xy) * 7.5;
        vec2 gf = abs(fract(gridUV) - 0.5);
        float diag = abs(fract(gridUV.x + gridUV.y) - 0.5);
        float wire = smoothstep(0.06, 0.0, min(min(gf.x, gf.y), diag));

        if (uMode < 0.5) {
          if (y > uScanY + 0.35) discard;
          if (y > uScanY) {
            float fade = 1.0 - smoothstep(uScanY, uScanY + 0.35, y);
            vec3 holoCol = emerald * (1.15 + wire * 1.4);
            gl_FragColor = vec4(holoCol, clamp((0.18 + wire * 0.85) * fade, 0.0, 1.0));
            return;
          }
          vec3 outCol = solidCol + emerald * scanGlow * 1.9;
          gl_FragColor = vec4(outCol, 1.0);
        } else {
          if (y > uScanY + 0.42) discard;
          if (y > uScanY) {
            float dissolve = 1.0 - smoothstep(uScanY, uScanY + 0.42, y);
            float flick = 0.92 + 0.08 * sin(uTime * 9.0 + y * 24.0);
            vec3 wireCol = emerald * (1.35 + wire * 1.4) * flick;
            gl_FragColor = vec4(wireCol, clamp((0.12 + wire * 0.92) * dissolve, 0.0, 1.0));
            return;
          }
          vec3 outCol = solidCol + emerald * scanGlow * 1.9;
          gl_FragColor = vec4(outCol, 1.0);
        }
      }
    `,
  });
}

function createSlabThermalMaterial(THREE, circuitTex) {
  return new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      uHeat: { value: 1.0 },
      uSynergy: { value: 0.0 },
      uDerez: { value: 0.0 },
      uMap: { value: circuitTex },
      uHasMap: { value: circuitTex ? 1.0 : 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;
      void main() {
        vUv = uv;
        vLocalPos = position;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uHeat;
      uniform float uSynergy;
      uniform float uDerez;
      uniform sampler2D uMap;
      uniform float uHasMap;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;

      ${OVEN_GLSL_NOISE}

      void main() {
        vec3 base = uHasMap > 0.5 ? texture2D(uMap, vUv).rgb : vec3(0.14, 0.18, 0.22);
        vec3 N = normalize(vNormalView);
        vec3 V = normalize(vViewDir);
        vec3 L = normalize(vec3(0.3, 0.9, 0.4));
        float ndl = max(dot(N, L), 0.15);
        float spec = pow(max(dot(reflect(-L, N), V), 0.0), 22.0);
        float fres = pow(1.0 - abs(dot(N, V)), 2.0);

        float pulse = 0.9 + 0.1 * sin(uTime * 7.0 + vLocalPos.x * 6.0 + vLocalPos.z * 6.0);
        float traceMask = smoothstep(0.32, 0.65, max(base.g, base.r * 0.85));
        vec3 ovenOrange = vec3(1.7, 0.51, 0.10);
        vec3 verdantHot = vec3(0.36, 1.7, 0.30);
        vec3 whiteHot = vec3(1.75, 1.35, 0.62);

        vec3 heatTint = mix(ovenOrange, verdantHot, clamp(uSynergy * 0.7 + 0.3, 0.0, 1.0));
        heatTint = mix(heatTint, whiteHot, smoothstep(0.65, 1.0, uHeat));

        vec3 col = base * ndl + vec3(0.8, 0.72, 0.55) * spec * 0.65;
        col += heatTint * (traceMask * 0.95 + fres * 0.65 + 0.25) * uHeat * pulse;

        float alpha = 1.0;
        if (uDerez > 0.01) {
          float n = opNoise(vUv * 14.0);
          float edge = smoothstep(uDerez - 0.15, uDerez, n);
          if (n < uDerez - 0.12) discard;
          col = mix(vec3(0.22, 1.5, 0.30), col, edge);
          alpha = clamp(1.0 - uDerez, 0.0, 1.0);
        }

        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

function createThermalShockRingMaterial(THREE) {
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
      uSynergy: { value: 0 },
      uOpacity: { value: 1.0 },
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
      uniform float uSynergy;
      uniform float uOpacity;
      varying vec2 vUv;

      ${OVEN_GLSL_NOISE}

      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;
        float ang = atan(p.y, p.x);

        float prog = clamp(uProgress, 0.0, 1.0);
        float radius = mix(0.22, 0.97, prog);
        float bandW = mix(0.18, 0.11, prog);

        float d = abs(r - radius);
        float mainRing = smoothstep(bandW, 0.0, d);
        float sharpEdge = smoothstep(bandW * 0.35, 0.0, abs(r - (radius + bandW * 0.28)));
        float trailingWave = smoothstep(bandW * 0.75, 0.0, abs(r - (radius - bandW * 0.95))) * 0.55;

        float streaks = opNoise(vec2(ang * 10.0, r * 14.0 - uTime * 9.0));
        float energy = (mainRing * (0.72 + 0.55 * streaks) + sharpEdge * 1.2 + trailingWave);

        vec3 molten = vec3(1.0, 0.38, 0.08);
        vec3 emerald = vec3(0.25, 1.0, 0.22);
        vec3 coreGold = vec3(1.0, 0.64, 0.22);

        vec3 baseCol = mix(molten, emerald, clamp(uSynergy * 0.65 + streaks * 0.35, 0.0, 1.0));
        vec3 col = mix(baseCol, coreGold, clamp(sharpEdge * 0.85 + smoothstep(bandW * 0.3, 0.0, d) * 0.6, 0.0, 1.0));
        col *= (1.3 - prog * 0.35);

        float fade = smoothstep(0.0, 0.2, prog) * (1.0 - smoothstep(0.45, 1.0, prog)) * 0.85;
        float alpha = clamp(energy * fade * uOpacity, 0.0, 1.0);
        if (alpha < 0.005) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

function buildScorchCraterTexture(THREE) {
  return createCanvasTextureSafe(THREE, 256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const cx = w * 0.5;
    const cy = h * 0.5;
    // Obsidian scorch gradient
    const g = ctx.createRadialGradient(cx, cy, 8, cx, cy, w * 0.48);
    g.addColorStop(0.0, 'rgba(8, 12, 14, 0.94)');
    g.addColorStop(0.45, 'rgba(18, 14, 10, 0.85)');
    g.addColorStop(0.78, 'rgba(255, 105, 24, 0.32)');
    g.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Molten radial silicon fissure cracks
    ctx.save();
    ctx.translate(cx, cy);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + (i % 2) * 0.14;
      ctx.strokeStyle = i % 3 === 0 ? '#4cff1a' : '#ff7a1f';
      ctx.lineWidth = i % 2 === 0 ? 3.5 : 2.0;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 14, Math.sin(a) * 14);
      ctx.lineTo(Math.cos(a + 0.08) * 58, Math.sin(a + 0.08) * 58);
      ctx.lineTo(Math.cos(a - 0.06) * 102, Math.sin(a - 0.06) * 102);
      ctx.stroke();
    }
    ctx.restore();
  });
}

function buildChargeHaloTexture(THREE) {
  return createCanvasTextureSafe(THREE, 256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const cx = w * 0.5;
    const cy = h * 0.5;
    ctx.strokeStyle = '#ff9a2e';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(cx, cy, 98, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#4cff1a';
    ctx.lineWidth = 4;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 82, cy + Math.sin(a) * 82);
      ctx.lineTo(cx + Math.cos(a) * 114, cy + Math.sin(a) * 114);
      ctx.stroke();
    }
  });
}

function buildVgxSlabGroup(THREE, slabMat, chromeMat, copperMat, heatsinkMat, sharedGeos) {
  const group = new THREE.Group();
  group.name = 'vgx8000_slab';

  const tray = new THREE.Mesh(sharedGeos.trayGeo, slabMat);
  tray.castShadow = true;
  group.add(tray);

  // Twin brushed-chrome baking tray handles (1 InstancedMesh -> 1 draw call!)
  const handles = new THREE.InstancedMesh(sharedGeos.handleGeo, chromeMat, 2);
  const dummy = new THREE.Object3D();
  dummy.position.set(-0.84, 0.02, 0);
  dummy.rotation.set(0, Math.PI * 0.5, Math.PI * 0.5);
  dummy.scale.set(1, 1, 1);
  dummy.updateMatrix();
  handles.setMatrixAt(0, dummy.matrix);
  dummy.position.set(0.84, 0.02, 0);
  dummy.rotation.set(0, Math.PI * 0.5, -Math.PI * 0.5);
  dummy.updateMatrix();
  handles.setMatrixAt(1, dummy.matrix);
  handles.instanceMatrix.needsUpdate = true;
  group.add(handles);

  // 8 GPU heatsink blocks (2x4 InstancedMesh -> 1 draw call!)
  const gpus = new THREE.InstancedMesh(sharedGeos.gpuGeo, heatsinkMat, 8);
  let idx = 0;
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 4; col++) {
      dummy.position.set(-0.51 + col * 0.34, 0.095, -0.25 + row * 0.50);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      gpus.setMatrixAt(idx++, dummy.matrix);
    }
  }
  gpus.instanceMatrix.needsUpdate = true;
  group.add(gpus);

  // 4 gleaming copper busbar / heatpipe rails (1 InstancedMesh -> 1 draw call!)
  const pipes = new THREE.InstancedMesh(sharedGeos.pipeGeo, copperMat, 4);
  const pipeZs = [-0.46, -0.05, 0.05, 0.46];
  for (let i = 0; i < 4; i++) {
    dummy.position.set(0, 0.085, pipeZs[i]);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    pipes.setMatrixAt(i, dummy.matrix);
  }
  pipes.instanceMatrix.needsUpdate = true;
  group.add(pipes);

  return group;
}

/**
 * Pooled, browser-only Three.js visual controller for The Oven Pull.
 * Ultra-lean budget: EXACTLY 4 custom GLSL ShaderMaterials, <= 20 meshes, 0 draw calls when idle!
 * Driven BOTH by live simState sync (VFXManager.updateVisuals) AND EventBus/onVfxEvent cues!
 */
export function createOvenPullVisualSystem(THREE, vfxCtx = {}) {
  const root = new THREE.Group();
  root.name = 'vfx_p1_oven_pull';

  const parent = vfxCtx.rootGroup || vfxCtx.scene || null;
  if (parent) parent.add(root);

  const panelTex = buildOvenPanelTexture(THREE);
  const badgeTex = buildDigitalTwinBadgeTexture(THREE);
  const circuitTex = buildSlabCircuitTexture(THREE);
  const craterTex = buildScorchCraterTexture(THREE);
  const haloTex = buildChargeHaloTexture(THREE);

  // Shared geometries (allocated once, disposed cleanly)
  const sharedGeos = {
    trayGeo: new THREE.BoxGeometry(1.62, 0.08, 1.12),
    handleGeo: new THREE.TorusGeometry(0.14, 0.024, 8, 14, Math.PI),
    gpuGeo: new THREE.BoxGeometry(0.28, 0.11, 0.36),
    pipeGeo: new THREE.CylinderGeometry(0.018, 0.018, 1.46, 8),
  };
  sharedGeos.pipeGeo.rotateZ(Math.PI * 0.5);

  // ---- EXACTLY 4 CACHED CUSTOM GLSL SHADER MATERIALS (per @2/@25 budget <=4 shaders!) ----
  // Shader #1: PrismVerse Wireframe-to-Solid Scanline Oven Shader
  const ovenScanMat = createOvenScanMaterial(THREE);
  // Shader #2: Superheated VGX-8000 Silicon Circuit-Trace Thermal Cooling Shader (shared!)
  const slabThermalMat = createSlabThermalMaterial(THREE, circuitTex);
  // Shader #3: Expanding Molten-Emerald Thermal Shock-Ring Shader (shared!)
  const shockRingMat = createThermalShockRingMaterial(THREE);
  // Shader #4: High-Speed Overhead Downward Crescent Slam Smear Shader
  const slamArcMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uProgress: { value: 0 },
      uSynergy: { value: 0 },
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
      uniform float uSynergy;
      varying vec2 vUv;
      void main() {
        float trail = smoothstep(0.0, 0.85, vUv.x) * (1.0 - smoothstep(0.85, 1.0, vUv.x));
        float edge = smoothstep(0.0, 0.35, vUv.y) * (1.0 - smoothstep(0.75, 1.0, vUv.y));
        float pr = clamp(uProgress, 0.0, 1.0);
        float fade = smoothstep(0.0, 0.22, pr) * (1.0 - smoothstep(0.3, 1.0, pr));
        vec3 c1 = mix(vec3(1.8, 0.52, 0.10), vec3(0.27, 1.8, 0.24), uSynergy);
        vec3 c2 = vec3(1.9, 1.5, 0.75);
        vec3 col = mix(c1, c2, smoothstep(0.45, 0.9, vUv.y));
        float alpha = trail * edge * fade * 0.95;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
      }
    `,
  });

  // Standard / PBR cached materials (zero extra GLSL compiles!)
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xd0d8e0,
    metalness: 0.92,
    roughness: 0.2,
  });
  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xd87a3c,
    metalness: 0.88,
    roughness: 0.26,
    emissive: 0x6b2806,
    emissiveIntensity: 0.85,
  });
  const heatsinkMat = new THREE.MeshStandardMaterial({
    color: 0x202830,
    metalness: 0.85,
    roughness: 0.32,
    emissive: 0x35d648,
    emissiveIntensity: 0.55,
  });
  const heldTrayPbrMat = new THREE.MeshStandardMaterial({
    map: circuitTex || null,
    color: 0xffffff,
    metalness: 0.72,
    roughness: 0.28,
    emissive: 0xff6b1a,
    emissiveMap: circuitTex || null,
    emissiveIntensity: 1.6,
  });
  const coilMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(1.6, 0.57, 0.15),
  });
  const glassDoorMat = new THREE.MeshStandardMaterial({
    color: 0x101c18,
    metalness: 0.2,
    roughness: 0.08,
    transparent: true,
    opacity: 0.44,
    emissive: 0x28ff60,
    emissiveIntensity: 0.45,
  });
  const panelMat = new THREE.MeshBasicMaterial({
    map: panelTex || null,
    color: panelTex ? 0xffffff : 0x4cff1a,
    transparent: true,
    opacity: 1,
  });
  const badgeMat = new THREE.SpriteMaterial({
    map: badgeTex || null,
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const wireMat = new THREE.LineBasicMaterial({
    color: 0x4cff1a,
    transparent: true,
    opacity: 0.9,
  });
  const chargeHaloMat = new THREE.MeshBasicMaterial({
    map: haloTex || null,
    color: 0xffaa33,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const craterMat = new THREE.MeshBasicMaterial({
    map: craterTex || null,
    color: 0xffffff,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });

  // 1. HOLOGRAPHIC KEYNOTE WALL OVEN (with obsidian plinth, side trim & recessed furnace!)
  const ovenGroup = new THREE.Group();
  ovenGroup.visible = false;
  root.add(ovenGroup);

  const chassisGeo = new THREE.BoxGeometry(1.24, 1.18, 0.88);
  const chassisMesh = new THREE.Mesh(chassisGeo, ovenScanMat);
  chassisMesh.position.y = 0.67;
  ovenGroup.add(chassisMesh);

  // Recessed dark obsidian luxury toe-kick plinth + chrome trim crown (1 InstancedMesh -> 1 DC!)
  const trimGeo = new THREE.BoxGeometry(1.28, 0.07, 0.92);
  const trimInst = new THREE.InstancedMesh(trimGeo, chromeMat, 2);
  const initDummy = new THREE.Object3D();
  initDummy.position.set(0, 0.04, 0);
  initDummy.rotation.set(0, 0, 0);
  initDummy.scale.set(0.96, 1.1, 0.94);
  initDummy.updateMatrix();
  trimInst.setMatrixAt(0, initDummy.matrix);
  initDummy.position.set(0, 1.27, 0);
  initDummy.scale.set(1.02, 0.8, 1.02);
  initDummy.updateMatrix();
  trimInst.setMatrixAt(1, initDummy.matrix);
  trimInst.instanceMatrix.needsUpdate = true;
  ovenGroup.add(trimInst);

  const wireEdges = new THREE.LineSegments(new THREE.EdgesGeometry(chassisGeo), wireMat);
  wireEdges.position.y = 0.67;
  ovenGroup.add(wireEdges);

  const panelGeo = new THREE.PlaneGeometry(1.14, 0.24);
  const panelMesh = new THREE.Mesh(panelGeo, panelMat);
  panelMesh.position.set(0, 1.11, 0.448);
  ovenGroup.add(panelMesh);

  const cavityMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(1.9, 0.82, 0.24),
    transparent: true,
    opacity: 0.92,
  });
  const cavityPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.72), cavityMat);
  cavityPlane.position.set(0, 0.56, 0.444);
  ovenGroup.add(cavityPlane);

  // 3 serpentine glowing furnace heating coils (1 InstancedMesh -> 1 draw call!)
  const coilGeo = new THREE.BoxGeometry(0.84, 0.036, 0.036);
  const coilInst = new THREE.InstancedMesh(coilGeo, coilMat, 3);
  for (let i = 0; i < 3; i++) {
    initDummy.position.set(0, 0.34 + i * 0.22, 0.452);
    initDummy.rotation.set(0, 0, 0);
    initDummy.scale.set(1, 1, 1);
    initDummy.updateMatrix();
    coilInst.setMatrixAt(i, initDummy.matrix);
  }
  coilInst.instanceMatrix.needsUpdate = true;
  ovenGroup.add(coilInst);

  // Physically telescoping chrome wire oven rack (1 InstancedMesh -> 1 draw call!)
  const rackGroup = new THREE.Group();
  rackGroup.position.set(0, 0.44, 0.08);
  ovenGroup.add(rackGroup);
  const rackBarGeo = new THREE.BoxGeometry(0.92, 0.018, 0.018);
  const rackInst = new THREE.InstancedMesh(rackBarGeo, chromeMat, 5);
  for (let i = 0; i < 5; i++) {
    initDummy.position.set(0, 0, -0.26 + i * 0.13);
    initDummy.updateMatrix();
    rackInst.setMatrixAt(i, initDummy.matrix);
  }
  rackInst.instanceMatrix.needsUpdate = true;
  rackGroup.add(rackInst);

  const doorPivot = new THREE.Group();
  doorPivot.position.set(0, 0.20, 0.45);
  ovenGroup.add(doorPivot);

  const doorFrameGeo = new THREE.BoxGeometry(1.16, 0.78, 0.04);
  const doorFrame = new THREE.Mesh(doorFrameGeo, ovenScanMat);
  doorFrame.position.set(0, 0.39, 0.02);
  doorPivot.add(doorFrame);

  const doorGlassGeo = new THREE.PlaneGeometry(0.92, 0.54);
  const doorGlass = new THREE.Mesh(doorGlassGeo, glassDoorMat);
  doorGlass.position.set(0, 0.39, 0.044);
  doorPivot.add(doorGlass);

  const doorHandleGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.94, 8);
  const doorHandle = new THREE.Mesh(doorHandleGeo, chromeMat);
  doorHandle.rotation.z = Math.PI * 0.5;
  doorHandle.position.set(0, 0.70, 0.09);
  doorPivot.add(doorHandle);

  /** Coils, rack, trim, handle and glass fold away with the scan line instead of vanishing with the oven. */
  const ovenParts = [coilInst, rackInst, trimInst, doorGlass, doorHandle];
  function ovenInside(k) {
    const w = Math.max(0.0001, k);
    for (const part of ovenParts) {
      if (part === doorHandle) part.scale.y = w; // lies on its side
      else part.scale.x = w;
    }
  }

  const twinBadge = new THREE.Sprite(badgeMat);
  twinBadge.scale.set(2.8, 0.7, 1);
  twinBadge.position.set(0, 1.75, 0);
  ovenGroup.add(twinBadge);

  // 2. HELD 50-LB VGX-8000 SLAB + OVERBAKE HALO + 3D CURVED SLAM SMEAR RIBBON + LINGERING FLOOR SLAB
  const heldSlab = buildVgxSlabGroup(THREE, heldTrayPbrMat, chromeMat, copperMat, heatsinkMat, sharedGeos);
  heldSlab.visible = false;
  root.add(heldSlab);

  // Crisp annular ring geometry (no oversized square corners!)
  const chargeHaloGeo = new THREE.RingGeometry(0.96, 1.24, 32);
  chargeHaloGeo.rotateX(-Math.PI * 0.5);
  const chargeHalo = new THREE.Mesh(chargeHaloGeo, chargeHaloMat);
  chargeHalo.visible = false;
  root.add(chargeHalo);

  // True 3D volumetric wide curved downward slam ribbon (1.55m wide — reads dramatically from BOTH
  // behind-boss gameplay camera AND side/3-4 WorkLink Jumbotron camera!)
  const slamArcGeo = new THREE.CylinderGeometry(2.15, 2.15, 1.56, 20, 1, true, 0, Math.PI * 0.62);
  slamArcGeo.rotateZ(Math.PI * 0.5);
  const slamArcMesh = new THREE.Mesh(slamArcGeo, slamArcMat);
  slamArcMesh.visible = false;
  root.add(slamArcMesh);
  const slamArcState = { active: false, age: 0, duration: 0.42 };

  const emberGeo = new THREE.OctahedronGeometry(0.32, 0);
  const emberMat = new THREE.MeshStandardMaterial({
    color: 0xffd15c,
    emissive: 0x4cff1a,
    emissiveIntensity: 2.0,
    metalness: 0.9,
    roughness: 0.15,
  });
  const emberInst = new THREE.InstancedMesh(emberGeo, emberMat, 6);
  emberInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  emberInst.frustumCulled = false;
  root.add(emberInst);
  initDummy.scale.set(0, 0, 0);
  initDummy.updateMatrix();
  for (let i = 0; i < 6; i++) emberInst.setMatrixAt(i, initDummy.matrix);
  emberInst.instanceMatrix.needsUpdate = true;

  const glintMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(1.1, 0.62, 0.16),
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const glintGeo = new THREE.RingGeometry(0.35, 1.35, 20);
  const glintRing = new THREE.Mesh(glintGeo, glintMat);
  glintRing.visible = false;
  root.add(glintRing);

  // Single pooled lingering sizzling floor slab + scorch crater (recasting pops the prior slab!)
  const craterGeo = new THREE.PlaneGeometry(1, 1);
  craterGeo.rotateX(-Math.PI * 0.5);
  const floorSlabMesh = buildVgxSlabGroup(THREE, slabThermalMat, chromeMat, copperMat, heatsinkMat, sharedGeos);
  floorSlabMesh.visible = false;
  root.add(floorSlabMesh);
  const craterMesh = new THREE.Mesh(craterGeo, craterMat);
  craterMesh.visible = false;
  floorMark(craterMesh, FLOOR.SCORCH);
  root.add(craterMesh);

  const floorSlabs = [
    {
      active: false,
      simHazardId: null,
      age: 0,
      duration: 4.5,
      x: 0,
      z: 0,
      synergy: false,
      mesh: floorSlabMesh,
      mat: slabThermalMat,
      crater: craterMesh,
      emberTimer: 0,
    },
  ];

  // 3. EXPANDING THERMAL SHOCK-RING (1 pooled slot, shared Shader #3)
  const ringGeo = new THREE.PlaneGeometry(2, 2);
  ringGeo.rotateX(-Math.PI * 0.5);
  const shockRingMesh = new THREE.Mesh(ringGeo, shockRingMat);
  shockRingMesh.visible = false;
  floorMark(shockRingMesh, FLOOR.WAVE);
  root.add(shockRingMesh);
  const shockRings = [
    { active: false, age: 0, duration: 0.48, maxRadius: 9.4, mesh: shockRingMesh, mat: shockRingMat },
  ];

  // 4. KITCHEN ISLAND SYNERGY PRISMTRACE TETHER BEAM
  const tetherMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0.3, 1.5, 0.25),
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const tetherGeo = new THREE.CylinderGeometry(0.11, 0.16, 1, 10, 1, true);
  tetherGeo.rotateX(Math.PI * 0.5);
  const tetherMesh = new THREE.Mesh(tetherGeo, tetherMat);
  tetherMesh.visible = false;
  root.add(tetherMesh);
  const tetherState = { active: false, age: 0, duration: 1.05 };

  // 5. SINGLE-DRAW-CALL INSTANCED EMBER / STEAM / WIREFRAME PARTICLE POOL (64)
  const MAX_PARTICLES = 64;
  const partGeo = new THREE.OctahedronGeometry(0.11, 0);
  const partMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const partMesh = new THREE.InstancedMesh(partGeo, partMat, MAX_PARTICLES);
  partMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  partMesh.frustumCulled = false;
  root.add(partMesh);

  const particles = Array.from({ length: MAX_PARTICLES }, () => ({
    active: false,
    age: 0,
    life: 0.6,
    x: 0, y: 0, z: 0,
    vx: 0, vy: 0, vz: 0,
    gravity: -9.8,
    scale: 1,
    rot: 0,
  }));
  let partCursor = 0;

  const _dummy = new THREE.Object3D();
  const _color = new THREE.Color();
  const _vA = new THREE.Vector3();
  const _vB = new THREE.Vector3();
  const _mid = new THREE.Vector3();

  _dummy.scale.set(0, 0, 0);
  _dummy.updateMatrix();
  for (let i = 0; i < MAX_PARTICLES; i++) {
    partMesh.setMatrixAt(i, _dummy.matrix);
    partMesh.setColorAt(i, _color.setHex(0xff8a1f));
  }
  partMesh.instanceMatrix.needsUpdate = true;

  function spawnParticle(x, y, z, vx, vy, vz, life, scale, colorHex, gravity = -8.5) {
    const slotIdx = partCursor;
    const p = particles[slotIdx];
    partCursor = (partCursor + 1) % MAX_PARTICLES;
    p.active = true;
    p.age = 0;
    p.life = life;
    p.x = x; p.y = y; p.z = z;
    p.vx = vx; p.vy = vy; p.vz = vz;
    p.gravity = gravity;
    p.scale = scale;
    p.rot = (slotIdx * 1.37) % 6.28;
    _color.setHex(colorHex);
    partMesh.setColorAt(slotIdx, _color);
    if (partMesh.instanceColor) partMesh.instanceColor.needsUpdate = true;
  }

  function burstParticles(x, y, z, count, speed, colorHex, upward = 4.5, gravity = -9.0) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + (i * 0.41);
      const sp = speed * (0.55 + ((i * 73) % 100) / 160);
      spawnParticle(
        x + Math.cos(a) * 0.25,
        y,
        z + Math.sin(a) * 0.25,
        Math.cos(a) * sp,
        upward * (0.5 + ((i * 37) % 100) / 140),
        Math.sin(a) * sp,
        0.45 + ((i * 29) % 100) / 220,
        0.75 + ((i * 19) % 100) / 140,
        colorHex,
        gravity
      );
    }
  }

  const castAnim = {
    castId: null,
    stage: 'idle',
    age: 0,
    derezAge: 0,
    holdRatio: 0,
    synergy: false,
    ovenX: 0, ovenZ: 0, ovenYaw: 0,
    bossX: 0, bossZ: 0, bossYaw: 0,
    slamX: 0, slamZ: 0,
    doorAngle: 0,
    glintAge: -1,
    slamVisualSpawned: false,
    ringVisualSpawned: false,
    doorVisualOpened: false,
    glintVisualFired: false,
  };

  function spawnFloorSlabVisual(x, z, yaw, radius, duration, synergy, simHazardId = null) {
    if (simHazardId) {
      const existing = floorSlabs.find((s) => s.active && s.simHazardId === simHazardId);
      if (existing) return existing;
    }
    const slot = floorSlabs.find((s) => !s.active) || floorSlabs[0];
    slot.active = true;
    slot.simHazardId = simHazardId;
    slot.age = 0;
    slot.duration = duration ?? OVEN_PULL_TUNING.hazardDurationSec;
    slot.x = x;
    slot.z = z;
    slot.synergy = Boolean(synergy);
    slot.emberTimer = 0;

    slot.mesh.visible = true;
    slot.mesh.position.set(x, 0.055, z);
    slot.mesh.rotation.set(0, yaw || 0, 0);
    slot.mat.uniforms.uHeat.value = 1.0;
    slot.mat.uniforms.uSynergy.value = slot.synergy ? 1.0 : 0.0;
    slot.mat.uniforms.uDerez.value = 0.0;

    const rad = (radius ?? 2.95) * 2.25;
    slot.crater.visible = true;
    slot.crater.position.set(x, floorY(FLOOR.SCORCH), z);
    slot.crater.scale.set(rad, 1, rad);
    craterMat.opacity = 0;
    craterMat.color.setHex(slot.synergy ? 0xb8ffd8 : 0xffffff);
    return slot;
  }

  function spawnRingVisual(x, z, maxRadius, durationSec, synergy) {
    const ring = shockRings.find((r) => !r.active) || shockRings[0];
    ring.active = true;
    ring.age = 0;
    ring.duration = durationSec ?? 0.48;
    ring.maxRadius = maxRadius ?? 9.4;
    ring.mesh.visible = true;
    ring.mesh.position.set(x, floorY(FLOOR.WAVE), z);
    ring.mesh.scale.set(ring.maxRadius, 1, ring.maxRadius);
    ring.mat.uniforms.uProgress.value = 0;
    ring.mat.uniforms.uSynergy.value = synergy ? 1.0 : 0.0;
    ring.mat.uniforms.uOpacity.value = 1.0;
    burstParticles(x, 0.3, z, 18, 9.5, synergy ? 0x4cff1a : 0xff8a1f, 3.2, -9.0);
  }

  function spawnTetherVisual(from, to) {
    _vA.set(from[0], from[1], from[2]);
    _vB.set(to[0], to[1], to[2]);
    const dist = _vA.distanceTo(_vB);
    _mid.addVectors(_vA, _vB).multiplyScalar(0.5);
    tetherMesh.visible = true;
    tetherMesh.position.copy(_mid);
    tetherMesh.scale.set(1, 1, Math.max(0.1, dist));
    tetherMesh.lookAt(_vB);
    tetherState.active = true;
    tetherState.age = 0;
    tetherMat.opacity = 0;
  }

  function handleVfxEvent(kind, payload = {}) {
    if (kind === 'p1_oven_pull:materialize') {
      castAnim.castId = payload.castId || `ev_${Date.now()}`;
      castAnim.stage = 'materialize';
      castAnim.age = 0;
      castAnim.derezAge = 0;
      castAnim.holdRatio = 0;
      castAnim.synergy = Boolean(payload.kitchenSynergy);
      castAnim.ovenX = payload.ovenX ?? 0;
      castAnim.ovenZ = payload.ovenZ ?? 0;
      castAnim.ovenYaw = payload.ovenYaw ?? 0;
      castAnim.bossX = payload.bossX ?? 0;
      castAnim.bossZ = payload.bossZ ?? 0;
      castAnim.bossYaw = payload.bossYaw ?? 0;
      castAnim.slamX = payload.slamX ?? 0;
      castAnim.slamZ = payload.slamZ ?? 0;
      castAnim.doorAngle = 0;
      castAnim.glintAge = -1;
      castAnim.slamVisualSpawned = false;
      castAnim.ringVisualSpawned = false;
      castAnim.doorVisualOpened = false;
      castAnim.glintVisualFired = false;

      ovenGroup.visible = true;
      ovenGroup.position.set(castAnim.ovenX, 0, castAnim.ovenZ);
      ovenGroup.rotation.y = castAnim.ovenYaw;
      doorPivot.rotation.x = 0;
      rackGroup.position.z = 0.08;
      ovenScanMat.uniforms.uMode.value = 0;
      ovenScanMat.uniforms.uScanY.value = -0.68;
      ovenScanMat.uniforms.uSynergy.value = castAnim.synergy ? 1.0 : 0.0;
      badgeMat.opacity = 0;
      heldSlab.visible = false;
      chargeHalo.visible = false;
      chargeHaloMat.opacity = 0;
      ovenInside(1);
      burstParticles(castAnim.ovenX, 0.4, castAnim.ovenZ, 12, 2.2, 0x4cff1a, 3.2, 1.5);
    } else if (kind === 'p1_oven_pull:door_open') {
      castAnim.stage = 'pull';
      castAnim.doorVisualOpened = true;
      castAnim.synergy = Boolean(payload.kitchenSynergy);
      castAnim.dropSlab = false;
      heldSlab.scale.setScalar(1);
      heldSlab.visible = true;
      chargeHalo.visible = true;
      burstParticles(castAnim.ovenX, 0.72, castAnim.ovenZ, 16, 4.2, castAnim.synergy ? 0x4cff1a : 0xffaa33, 3.6, -1.8);
    } else if (kind === 'p1_oven_pull:windup_tick') {
      castAnim.holdRatio = payload.holdRatio ?? 0;
      castAnim.bossX = payload.bossX ?? castAnim.bossX;
      castAnim.bossZ = payload.bossZ ?? castAnim.bossZ;
      castAnim.bossYaw = payload.bossYaw ?? castAnim.bossYaw;
      castAnim.slamX = payload.slamX ?? castAnim.slamX;
      castAnim.slamZ = payload.slamZ ?? castAnim.slamZ;
    } else if (kind === 'p1_oven_pull:release_flash') {
      castAnim.glintVisualFired = true;
      castAnim.glintAge = 0;
      glintRing.visible = true;
      glintRing.position.set(castAnim.bossX, 2.45, castAnim.bossZ);
      glintMat.opacity = 0;
    } else if (kind === 'p1_oven_pull:slam') {
      castAnim.stage = 'derez';
      castAnim.derezAge = 0;
      castAnim.slamVisualSpawned = true;
      heldSlab.visible = false;
      chargeHalo.visible = false;

      // Ignite dramatic 3D wide curved downward slam plasma smear ribbon!
      const sx = payload.x ?? castAnim.slamX;
      const sz = payload.z ?? castAnim.slamZ;
      const syaw = payload.yaw ?? castAnim.bossYaw;
      slamArcState.active = true;
      slamArcState.age = 0;
      slamArcMesh.visible = true;
      slamArcMesh.position.set(castAnim.bossX + Math.sin(syaw) * 0.45, 0.32, castAnim.bossZ + Math.cos(syaw) * 0.45);
      slamArcMesh.rotation.set(0.18, syaw, 0);
      slamArcMat.uniforms.uProgress.value = 0;
      slamArcMat.uniforms.uSynergy.value = payload.kitchenSynergy ? 1.0 : 0.0;

      spawnFloorSlabVisual(sx, sz, syaw, payload.radius ?? 2.95, payload.hazardDurationSec ?? 4.5, payload.kitchenSynergy);
      burstParticles(sx, 0.35, sz, 26, 7.8, payload.kitchenSynergy ? 0x4cff1a : 0xff6b1a, 6.2, -13.5);
    } else if (kind === 'p1_oven_pull:oven_derez') {
      castAnim.stage = 'derez';
      castAnim.derezAge = 0;
      ovenScanMat.uniforms.uMode.value = 1;
      ovenScanMat.uniforms.uScanY.value = 0.72;
      burstParticles(castAnim.ovenX, 1.1, castAnim.ovenZ, 14, 2.0, 0x4cff1a, 3.8, 2.2);
    } else if (kind === 'p1_oven_pull:thermal_ring') {
      castAnim.ringVisualSpawned = true;
      spawnRingVisual(payload.x ?? castAnim.slamX, payload.z ?? castAnim.slamZ, payload.maxRadius ?? 9.4, payload.durationSec ?? 0.48, payload.kitchenSynergy);
    } else if (kind === 'p1_oven_pull:kitchen_tether') {
      spawnTetherVisual(
        payload.from || [OVEN_PULL_TUNING.kitchenOvenX, OVEN_PULL_TUNING.kitchenOvenY, OVEN_PULL_TUNING.kitchenOvenZ],
        payload.to || [castAnim.slamX, 0.35, castAnim.slamZ]
      );
    } else if (kind === 'p1_oven_pull:slab_pop' || kind === 'p1_oven_pull:critical_sear') {
      burstParticles(payload.x ?? 0, 0.65, payload.z ?? 0, 22, 8.2, 0xffd15c, 6.5, -11.0);
    }
  }

  let unsubBus = null;
  if (vfxCtx.bus && typeof vfxCtx.bus.on === 'function') {
    unsubBus = vfxCtx.bus.on('fx:vfx:burst', (ev) => {
      if (ev && typeof ev.kind === 'string' && ev.kind.startsWith('p1_oven_pull:')) {
        handleVfxEvent(ev.kind, ev.meta || ev);
      }
    });
  }

  /**
   * Direct live sync with simState every frame so visuals NEVER miss a cast even if no EventBus
   * bridge was passed into createVisuals! Also marks lingering sizzling slab hazards as handled
   * so VFXManager skips drawing a generic fallback sphere over our bespoke 3D VGX-8000 baking tray.
   */
  function syncFromSimState(simState) {
    if (!simState) return;
    const boss = simState.boss;
    const activeAtk = boss?.activeAttack;

    if (activeAtk && activeAtk.attackId === 'p1_oven_pull') {
      const live = (simState.bossController || simState.simState?.bossController)?.attackContext?.custom;
      const bag = activeAtk.custom || live || {};
      const pose = readBossPose(boss);
      const cid = bag.castId || `${activeAtk.attackId}_${activeAtk.comboStep ?? 0}_${Math.round((bag._clockBase ?? 0) * 10)}`;

      if (castAnim.castId !== cid) {
        const { rx, rz } = getCharRightXZ(pose.yaw);
        const { fx, fz } = getForwardXZ(pose.yaw);
        const ox = bag.ovenX ?? (pose.x + rx * 1.48 + fx * 0.78);
        const oz = bag.ovenZ ?? (pose.z + rz * 1.48 + fz * 0.78);
        handleVfxEvent('p1_oven_pull:materialize', {
          castId: cid,
          bossX: pose.x,
          bossZ: pose.z,
          bossYaw: pose.yaw,
          ovenX: ox,
          ovenZ: oz,
          ovenYaw: bag.ovenYaw ?? Math.atan2(pose.x - ox, pose.z - oz),
          slamX: bag.slamX ?? (pose.x + fx * OVEN_PULL_TUNING.slamForwardOffset),
          slamZ: bag.slamZ ?? (pose.z + fz * OVEN_PULL_TUNING.slamForwardOffset),
          kitchenSynergy: bag.kitchenSynergy,
        });
      }

      castAnim.bossX = pose.x;
      castAnim.bossZ = pose.z;
      castAnim.bossYaw = pose.yaw;
      castAnim.holdRatio = bag.holdRatio ?? clamp((activeAtk.delayHeldSec || 0) / OVEN_PULL_TUNING.holdMaxSec, 0, 1);
      if (bag.slamX !== undefined) castAnim.slamX = bag.slamX;
      if (bag.slamZ !== undefined) castAnim.slamZ = bag.slamZ;
      if (bag.kitchenSynergy) castAnim.synergy = true;

      if (!castAnim.doorVisualOpened && (bag.doorOpened || activeAtk.elapsed >= OVEN_PULL_TUNING.doorOpenAtSec)) {
        handleVfxEvent('p1_oven_pull:door_open', { kitchenSynergy: castAnim.synergy });
      }
      if (!castAnim.glintVisualFired && bag.releaseFlashed) {
        handleVfxEvent('p1_oven_pull:release_flash', {});
      }
      if (!castAnim.slamVisualSpawned && (bag.activeStarted || activeAtk.stage === 'ACTIVE' || activeAtk.stage === 'RECOVERY')) {
        handleVfxEvent('p1_oven_pull:slam', {
          x: castAnim.slamX,
          z: castAnim.slamZ,
          yaw: bag.slamYaw ?? pose.yaw,
          radius: bag.slamRadius ?? OVEN_PULL_TUNING.slamRadiusBase,
          kitchenSynergy: castAnim.synergy,
          hazardDurationSec: OVEN_PULL_TUNING.hazardDurationSec,
        });
        if (castAnim.synergy) {
          spawnTetherVisual(
            [OVEN_PULL_TUNING.kitchenOvenX, OVEN_PULL_TUNING.kitchenOvenY, OVEN_PULL_TUNING.kitchenOvenZ],
            [castAnim.slamX, 0.35, castAnim.slamZ]
          );
        }
      }
      if (!castAnim.ringVisualSpawned && bag.ringWavesFired?.[0]) {
        handleVfxEvent('p1_oven_pull:thermal_ring', {
          x: castAnim.slamX,
          z: castAnim.slamZ,
          maxRadius: bag.outerRingRadius ?? 9.4,
          durationSec: 0.48,
          kitchenSynergy: castAnim.synergy,
        });
      }
    }

    // Broken off in the wind-up: the oven folds away like after a slam, the slab shrinks in the hands
    if (activeAtk?.attackId !== 'p1_oven_pull' && (castAnim.stage === 'materialize' || castAnim.stage === 'pull')) {
      castAnim.stage = 'derez';
      castAnim.derezAge = 0;
      castAnim.dropSlab = heldSlab.visible;
    }

    // Sync golden silicon-die ember projectiles (East Kitchen Synergy!)
    let emberCount = 0;
    const projs = simState.projectiles || simState.simState?.projectiles;
    if (Array.isArray(projs)) {
      for (let i = 0; i < projs.length && emberCount < 6; i++) {
        const pr = projs[i];
        if (!pr || (pr.kind !== 'oven_silicon_ember' && pr.visualTag !== 'oven_silicon_ember')) continue;
        if (pr.id && typeof vfxCtx.markEntityHandled === 'function') {
          vfxCtx.markEntityHandled(pr.id);
        }
        _dummy.position.set(Number(pr.x ?? pr.pos?.x ?? 0), Number(pr.y ?? pr.pos?.y ?? 0.72), Number(pr.z ?? pr.pos?.z ?? 0));
        _dummy.rotation.set(time * 10 + i, time * 14, time * 7);
        _dummy.scale.set(1.0, 0.42, 1.0);
        _dummy.updateMatrix();
        emberInst.setMatrixAt(emberCount++, _dummy.matrix);
      }
    }
    for (let i = emberCount; i < 6; i++) {
      _dummy.position.set(0, -100, 0);
      _dummy.scale.set(0, 0, 0);
      _dummy.updateMatrix();
      emberInst.setMatrixAt(i, _dummy.matrix);
    }
    emberInst.instanceMatrix.needsUpdate = true;

    // Mark lingering sizzling slab sim hazards as custom-handled so VFXManager doesn't draw a duplicate orb!
    const hazList = simState.hazards || simState.simState?.hazards;
    if (Array.isArray(hazList)) {
      for (let i = 0; i < hazList.length; i++) {
        const h = hazList[i];
        if (!h || (h.kind !== 'oven_sizzling_slab' && h.visualTag !== 'oven_gpu_slab')) continue;
        if (h.id && typeof vfxCtx.markEntityHandled === 'function') {
          vfxCtx.markEntityHandled(h.id);
        }
        const hx = Number(h.x ?? h.pos?.x ?? 0);
        const hz = Number(h.z ?? h.pos?.z ?? 0);
        const near = floorSlabs.find((s) => s.active && Math.hypot(s.x - hx, s.z - hz) < 0.75);
        if (near) {
          near.simHazardId = h.id || near.simHazardId;
        } else {
          spawnFloorSlabVisual(hx, hz, h.yaw || 0, h.radius || 2.55, h.durationSec ?? h.duration ?? 4.5, h.kitchenSynergy, h.id);
        }
      }
    }
  }

  let time = 0;

  function update(argA, argB) {
    // Argument-order resilient: accepts both (dt, simState) and (simState, dt)!
    const dt = typeof argA === 'number' ? argA : (typeof argB === 'number' ? argB : 1 / 60);
    const simState = typeof argA === 'object' && argA !== null ? argA : argB;
    const clampedDt = Math.min(0.05, Math.max(0, dt || 0));
    time += clampedDt;
    ovenScanMat.uniforms.uTime.value = time;
    slabThermalMat.uniforms.uTime.value = time;

    if (simState) {
      syncFromSimState(simState);
    }

    // 1. Update Holographic Keynote Oven & Held 50-lb VGX-8000 Slab
    if (castAnim.stage !== 'idle') {
      castAnim.age += clampedDt;
      const heatLevel = clamp(0.45 + castAnim.holdRatio * 0.55, 0, 1);
      ovenScanMat.uniforms.uHeat.value = heatLevel;
      heldTrayPbrMat.emissiveIntensity = 1.1 + castAnim.holdRatio * 0.7 + (castAnim.synergy ? 0.3 : 0);
      heldTrayPbrMat.emissive.setHex(castAnim.synergy ? 0x4cff1a : (castAnim.holdRatio > 0.6 ? 0xffc845 : 0xff6b1a));
      // Ramp heating coil color from molten orange -> blinding white-emerald during Overbake hold!
      coilMat.color.setRGB(
        1.6 - castAnim.holdRatio * 0.2 + (castAnim.synergy ? 0.2 : 0),
        0.57 + castAnim.holdRatio * 0.75,
        0.15 + castAnim.holdRatio * 0.35
      );

      if (castAnim.stage === 'materialize') {
        const tMat = clamp(castAnim.age / 0.20, 0, 1);
        ovenScanMat.uniforms.uScanY.value = -0.68 + tMat * 1.45;
        wireMat.opacity = 0.35 + (1 - tMat) * 0.65;
      } else if (castAnim.stage === 'pull') {
        ovenScanMat.uniforms.uScanY.value = 0.85;
        wireMat.opacity = 0.22 + Math.sin(time * 7) * 0.04;
        castAnim.doorAngle = Math.min(Math.PI * 0.51, castAnim.doorAngle + clampedDt * 9.0);
        doorPivot.rotation.x = castAnim.doorAngle;

        // Telescope chrome baking rack smoothly out of oven door!
        const pullT = clamp((castAnim.age - OVEN_PULL_TUNING.doorOpenAtSec) / 0.25, 0, 1);
        const eased = 1 - Math.pow(1 - pullT, 3);
        rackGroup.position.z = 0.08 + eased * 0.54;

        // Subtle pressure rattle on oven cabinet while holding Margit overbake charge!
        const rattle = castAnim.holdRatio * 0.032;
        ovenGroup.position.set(
          castAnim.ovenX + Math.sin(time * 62) * rattle,
          Math.abs(Math.cos(time * 48)) * rattle * 0.5,
          castAnim.ovenZ + Math.cos(time * 57) * rattle
        );

        // Smooth keynote arc: slide straight out of glowing oven -> hoist into Jett's raised hands (Y=2.08m)!
        const fx = Math.sin(castAnim.bossYaw);
        const fz = Math.cos(castAnim.bossYaw);
        const targetX = castAnim.bossX + fx * 0.54;
        const targetZ = castAnim.bossZ + fz * 0.54;
        const targetY = 2.08 + Math.sin(time * 28) * 0.024 * castAnim.holdRatio;

        heldSlab.position.set(
          castAnim.ovenX + (targetX - castAnim.ovenX) * eased,
          0.62 + (targetY - 0.62) * eased,
          castAnim.ovenZ + (targetZ - castAnim.ovenZ) * eased
        );
        heldSlab.rotation.set(
          -0.22 - castAnim.holdRatio * 0.24,
          castAnim.bossYaw,
          Math.sin(time * 32) * 0.045 * castAnim.holdRatio
        );

        // Overbake pressure halo around hoisted slab (rotates faster as charge climbs!)
        chargeHalo.visible = eased > 0.35;
        chargeHalo.position.set(heldSlab.position.x, heldSlab.position.y + 0.08, heldSlab.position.z);
        chargeHalo.rotation.y += clampedDt * (3.2 + castAnim.holdRatio * 9.0);
        const haloScale = 0.85 + castAnim.holdRatio * 0.55;
        chargeHalo.scale.set(haloScale, 1, haloScale);
        chargeHaloMat.opacity = glide(chargeHaloMat.opacity, 0.42 + castAnim.holdRatio * 0.4, clampedDt, 4, 2.8);
        chargeHaloMat.color.setHex(castAnim.synergy ? 0x4cff1a : (castAnim.holdRatio > 0.6 ? 0xffd15c : 0xff8a1f));
      } else if (castAnim.stage === 'derez') {
        castAnim.derezAge += clampedDt;
        if (castAnim.dropSlab) {
          const left = Math.max(0, 1 - castAnim.derezAge / 0.3);
          heldSlab.scale.setScalar(Math.max(0.0001, left));
          chargeHaloMat.opacity = glide(chargeHaloMat.opacity, 0, clampedDt);
          if (left <= 0) {
            castAnim.dropSlab = false;
            heldSlab.visible = false;
            chargeHalo.visible = false;
          }
        }
        const dT = clamp(castAnim.derezAge / 0.92, 0, 1);
        ovenGroup.position.set(castAnim.ovenX, 0, castAnim.ovenZ);
        ovenScanMat.uniforms.uMode.value = 1;
        ovenScanMat.uniforms.uScanY.value = 0.72 - dT * 1.55;
        wireMat.opacity = (1 - dT) * 0.95;
        badgeMat.opacity = Math.sin(dT * Math.PI) * 0.95;
        twinBadge.position.y = 1.65 + dT * 0.55;
        panelMat.opacity = Math.max(0, 1 - dT * 2.2);
        cavityMat.opacity = Math.max(0, (1 - dT * 1.8) * 0.9);
        ovenInside(Math.max(0, 1 - dT * 1.25));
        if (dT >= 1) {
          ovenGroup.visible = false;
          panelMat.opacity = 1;
          cavityMat.opacity = 0.92;
          badgeMat.opacity = 0;
          castAnim.stage = 'idle';
        }
      }
    }

    // 1B. Wide 3D Curved Overhead Slam Plasma Smear Ribbon
    if (slamArcState.active) {
      slamArcState.age += clampedDt;
      const p = clamp(slamArcState.age / slamArcState.duration, 0, 1);
      slamArcMat.uniforms.uProgress.value = p;
      slamArcMesh.rotation.x = 0.18 + p * 0.55;
      if (p >= 1) {
        slamArcState.active = false;
        slamArcMesh.visible = false;
      }
    }

    // 2. Release Flash Starburst
    if (castAnim.glintAge >= 0) {
      castAnim.glintAge += clampedDt;
      const gT = castAnim.glintAge / 0.34;
      if (gT >= 1) {
        glintRing.visible = false;
        castAnim.glintAge = -1;
      } else {
        const s = 0.34 + gT * 0.5; // a glint over his hands, not a disc over a quarter of the picture
        glintRing.scale.set(s, s, 1);
        glintRing.rotation.z += clampedDt * 6;
        glintMat.opacity = swell(gT) * 0.3;
      }
    }

    // 3. Lingering Sizzling Floor Slabs + Scorch Craters
    for (let i = 0; i < floorSlabs.length; i++) {
      const s = floorSlabs[i];
      if (!s.active) continue;
      s.age += clampedDt;
      const ratio = clamp(s.age / s.duration, 0, 1);
      const heat = Math.max(0, 1 - ratio * 0.92);
      s.mat.uniforms.uTime.value = time;
      s.mat.uniforms.uHeat.value = heat;

      if (ratio > 0.84) {
        const fadeT = (ratio - 0.84) / 0.16;
        s.mat.uniforms.uDerez.value = fadeT;
        craterMat.opacity = (1 - fadeT) * 0.95;
      } else {
        craterMat.opacity = Math.min(0.95, s.age * 6);
      }

      s.emberTimer += clampedDt;
      if (s.emberTimer >= 0.18 && ratio < 0.85) {
        s.emberTimer = 0;
        spawnParticle(
          s.x + (((time * 97 + i) % 100) / 100 - 0.5) * 1.4,
          0.2,
          s.z + (((time * 61 + i) % 100) / 100 - 0.5) * 1.0,
          0,
          1.8 + heat * 1.6,
          0,
          0.65,
          0.55,
          s.synergy ? 0x4cff1a : 0xff7b22,
          0.8
        );
      }

      if (s.age >= s.duration) {
        if (s.simHazardId && typeof vfxCtx.unmarkEntityHandled === 'function') {
          vfxCtx.unmarkEntityHandled(s.simHazardId);
        }
        s.active = false;
        s.simHazardId = null;
        s.mesh.visible = false;
        s.crater.visible = false;
      }
    }

    // 4. Expanding Thermal Shock-Rings
    for (let i = 0; i < shockRings.length; i++) {
      const r = shockRings[i];
      if (!r.active) continue;
      r.age += clampedDt;
      const p = clamp(r.age / r.duration, 0, 1);
      r.mat.uniforms.uTime.value = time;
      r.mat.uniforms.uProgress.value = p;
      if (p >= 1) {
        r.active = false;
        r.mesh.visible = false;
      }
    }

    // 5. Kitchen Island PrismTrace Synergy Tether
    if (tetherState.active) {
      tetherState.age += clampedDt;
      const p = clamp(tetherState.age / tetherState.duration, 0, 1);
      tetherMat.opacity = swell(p, 0.12) * 0.75;
      if (p >= 1) {
        tetherState.active = false;
        tetherMesh.visible = false;
      }
    }

    // 6. Instanced Ember/Steam/Pixel Particles (single draw call!)
    let anyParticleDirty = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = particles[i];
      if (!p.active) continue;
      anyParticleDirty = true;
      p.age += clampedDt;
      if (p.age >= p.life) {
        p.active = false;
        _dummy.position.set(0, -100, 0);
        _dummy.scale.set(0, 0, 0);
        _dummy.updateMatrix();
        partMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      p.vy += p.gravity * clampedDt;
      p.x += p.vx * clampedDt;
      p.y = Math.max(0.04, p.y + p.vy * clampedDt);
      p.z += p.vz * clampedDt;
      p.rot += clampedDt * 6.5;

      const s = p.scale * (1 - p.age / p.life);
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.rotation.set(p.rot, p.rot * 0.7, 0);
      _dummy.scale.set(s, s, s);
      _dummy.updateMatrix();
      partMesh.setMatrixAt(i, _dummy.matrix);
    }
    if (anyParticleDirty) {
      partMesh.instanceMatrix.needsUpdate = true;
    }
  }

  function reset() {
    castAnim.castId = null;
    castAnim.stage = 'idle';
    castAnim.glintAge = -1;
    ovenGroup.visible = false;
    heldSlab.visible = false;
    chargeHalo.visible = false;
    slamArcMesh.visible = false;
    slamArcState.active = false;
    glintRing.visible = false;
    tetherMesh.visible = false;
    tetherState.active = false;
    for (let i = 0; i < 6; i++) {
      _dummy.position.set(0, -100, 0);
      _dummy.scale.set(0, 0, 0);
      _dummy.updateMatrix();
      emberInst.setMatrixAt(i, _dummy.matrix);
    }
    emberInst.instanceMatrix.needsUpdate = true;
    for (const s of floorSlabs) {
      if (s.simHazardId && typeof vfxCtx.unmarkEntityHandled === 'function') {
        vfxCtx.unmarkEntityHandled(s.simHazardId);
      }
      s.active = false;
      s.simHazardId = null;
      s.mesh.visible = false;
      s.crater.visible = false;
    }
    for (const r of shockRings) {
      r.active = false;
      r.mesh.visible = false;
    }
    _dummy.position.set(0, -100, 0);
    _dummy.scale.set(0, 0, 0);
    _dummy.updateMatrix();
    for (let i = 0; i < MAX_PARTICLES; i++) {
      particles[i].active = false;
      partMesh.setMatrixAt(i, _dummy.matrix);
    }
    partMesh.instanceMatrix.needsUpdate = true;
  }

  function dispose() {
    if (typeof unsubBus === 'function') unsubBus();
    if (parent) parent.remove(root);
    panelTex?.dispose?.();
    badgeTex?.dispose?.();
    circuitTex?.dispose?.();
    craterTex?.dispose?.();
    haloTex?.dispose?.();
    ovenScanMat.dispose();
    slabThermalMat.dispose();
    shockRingMat.dispose();
    slamArcMat.dispose();
    heldTrayPbrMat.dispose();
    chargeHaloMat.dispose();
    craterMat.dispose();
    emberMat.dispose();
    chromeMat.dispose();
    copperMat.dispose();
    heatsinkMat.dispose();
    coilMat.dispose();
    glassDoorMat.dispose();
    panelMat.dispose();
    badgeMat.dispose();
    wireMat.dispose();
    glintMat.dispose();
    tetherMat.dispose();
    partMat.dispose();
    sharedGeos.trayGeo.dispose();
    sharedGeos.handleGeo.dispose();
    sharedGeos.gpuGeo.dispose();
    sharedGeos.pipeGeo.dispose();
    chassisGeo.dispose();
    trimGeo.dispose();
    panelGeo.dispose();
    coilGeo.dispose();
    rackBarGeo.dispose();
    doorFrameGeo.dispose();
    doorGlassGeo.dispose();
    doorHandleGeo.dispose();
    chargeHaloGeo.dispose();
    slamArcGeo.dispose();
    emberGeo.dispose();
    glintGeo.dispose();
    craterGeo.dispose();
    ringGeo.dispose();
    tetherGeo.dispose();
    partGeo.dispose();
  }

  return {
    id: 'p1_oven_pull',
    group: root,
    onVfxEvent: handleVfxEvent,
    update,
    reset,
    dispose,
  };
}
