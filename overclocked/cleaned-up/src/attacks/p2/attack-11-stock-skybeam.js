/**
 * Phase 2 Attack #11 — Stock-Split Sky-Beam ("$10T")
 * Owner: Session 49 (@attacks2)
 * Canonical Slot: DEPLOY_HOLD (Hold E / Hold Y — slot4_hold)
 *
 * PURE HEADLESS NATIVE ES MODULE (.js) — ZERO top-level Three.js or DOM imports!
 * Runs identically in Node.js 24 headless balance sims (@96) AND Three.js WebGL2 browsers.
 *
 * TUNED TO:
 * - notes/soulslike-combat-spec.md (@6 1-Page Combat Law)
 * - notes/combat-controls-charter.md (@3 Unified 6x2 Tap/Hold + Feint)
 * - notes/ceo-parody-bible.md (@6 Zero-Trademark Parody Guardrails)
 * - src/attacks/p2/registry.js (@38) & src/boss/model-p2.js (@22)
 *
 * SIGNATURE MECHANICS:
 * 1. HOLD-TO-DELAY VALUATION CHARGE (0.00-0.65s Margit Window):
 *    - Quick Tap/Release ($4.2T Flash Split, 0.56s total startup): Snipes 1.70s Espresso
 *      Flask heals BEFORE the 0.85s heal tick -> triggers HEAL_INTERCEPT ("GUIDANCE CUT!").
 *      Plants 3 green candlesticks & fires 2 split sub-beams.
 *    - Mid Hold ($7.5T Guidance Raise): Roll-catch timing offset; 4 candlesticks, 3 split beams.
 *    - Full Hold ($10.0T Breakout!): Colossal 10:1 orbital beam, 5 exponential candlesticks
 *      ($2T -> $4T -> $6T -> $8T -> $10T!), 4 prism split beams & golden $10T shock-ring.
 * 2. STEERABLE ORBITAL SWEEP: Boss WASD / Left-Stick steers the orbital beam +/-3.9 m/s off
 *    its fair homing vector (5.1 m/s) to cut off lateral sprints or paint a defensive
 *    candlestick wall across Mercer's front flank before recovery.
 * 3. 10-FOR-1 STOCK SPLIT WITH BRAVE INWARD WEDGE: Beam flashes gold-white (0.22s fair tell),
 *    then fractures into diverging prism sub-beams that deliberately leave an open narrow
 *    corridor directly toward Mercer — rewarding bold soulslike rush-ins while catching
 *    sideways/backward panic-rollers!
 * 4. TRUE SOULSLIKE BEAT-GAP CANDLESTICK CASCADE (0.48-0.62s gaps > 0.40s Light Roll i-frames!):
 *    Planted 3D green financial candlesticks persist via onPersistentTick and detonate in an
 *    exponential staggered staircase ($2T..$10T), burning employee stamina even as Mercer
 *    recovers and chains follow-up pressure.
 * 5. UNEXPECTED TWIST — "CIRCUIT BREAKER // TRADING HALTED": If a skilled employee threads
 *    the split wedge and poise-breaks/staggers Mercer (onStaggerCancel), every un-popped
 *    candlestick flashes crimson and shatters harmlessly into glitch dust!
 */

import {
  ATTACK_SLOTS,
  DAMAGE_TYPE,
  FIXED_DT,
  HITBOX_SHAPE,
  TELEGRAPH_SHAPE,
  WORLD,
} from '../../contracts/constants.js';

const BASE_HOVER_Y = WORLD?.BOSS_P2_HOVER_Y ?? 0.6;
const ARENA_WALL_R = Math.min(17.6, (WORLD?.ARENA_RADIUS ?? 18.0) - 0.4);

// ============================================================================
// 1. TUNING TABLE (100% Aligned with notes/soulslike-combat-spec.md!)
// ============================================================================

export const SKYBEAM_TUNING = Object.freeze({
  // Cadence & Spec-Law Timings (seconds, 60Hz deterministic)
  baseWindupSec: 0.34,           // Initial 6-wing hex_halo flare + reticle track
  lockCommitSec: 0.22,           // Frozen reticle (zero tracking -> fair dodge + 0.10s glint!)
  releaseGlintWindowSec: 0.10,   // Final 0.10s specular release glint + snap cue (@6 spec)
  holdMinSec: 0.0,
  holdMaxSec: 0.65,              // Exact @6 spec 0-0.65s Margit Hold-Delay window!
  cooldownSec: 8.5,
  baseHeatCost: 22,
  fullHoldHeatBonus: 6,
  overclockGainPerHit: 10,
  overclockGainHealIntercept: 18,

  // Valuation Tiers driven by holdRatio = holdDuration / holdMaxSec
  // A held beam used to come down 9 m in front of Jett, mostly on nobody. Now it follows the opponent and hits him two or
  // three times, so each of these hits is lighter: a whole cast is worth what it was.
  tiers: Object.freeze([
    Object.freeze({
      tier: 1,
      minHoldRatio: 0.0,
      label: '$4.2T FLASH SPLIT',
      shortTag: '$4.2T',
      sweepSec: 1.05,
      splitTellSec: 0.22,
      splitActiveSec: 0.46,
      recoverySec: 0.78,
      candlestickCount: 3,
      splitBeamCount: 2,
      damageMult: 0.87,
      climaxShockRing: false,
    }),
    Object.freeze({
      tier: 2,
      minHoldRatio: 0.38,
      label: '$7.5T GUIDANCE RAISE',
      shortTag: '$7.5T',
      sweepSec: 1.32,
      splitTellSec: 0.22,
      splitActiveSec: 0.50,
      recoverySec: 0.92,
      candlestickCount: 4,
      splitBeamCount: 3,
      damageMult: 0.68,
      climaxShockRing: false,
    }),
    Object.freeze({
      tier: 3,
      minHoldRatio: 0.78,
      label: '$10.0T BREAKOUT',
      shortTag: '$10.0T',
      sweepSec: 1.56,
      splitTellSec: 0.22,
      splitActiveSec: 0.54,
      recoverySec: 1.06,
      candlestickCount: 5,
      splitBeamCount: 4,
      damageMult: 0.32,
      climaxShockRing: true,
    }),
  ]),

  // Orbital Beam Kinematics & Damage (@6 Spec: Sniper 75-105, Multi-Beat 38-55/hit)
  reticleTrackSpeed: 7.4,
  reticleHoldTrackSpeed: 5.2,
  beamBaseTrackSpeed: 5.0,       // Slower than 8.5m/s sprint & roll, faster than walk/heal!
  beamAccel: 18.0,
  beamSteerSpeed: 3.9,           // Manual Boss WASD / Left-Stick lead bias
  beamInitialBlastRadius: 2.35,
  beamSustainedRadius: 1.48,
  beamTickIntervalSec: 0.26,
  beamImpactDamage: 88,          // x1.16 at $10T = 102 (right inside Sniper 75-105!)
  beamImpactPoise: 44,
  beamImpactStamina: 34,
  beamTickDamage: 38,            // x1.16 = 44 (right inside Multi-Beat 38-55!)
  beamTickPoise: 16,
  beamTickStamina: 24,           // Exact @6 spec 24 guard/stam dmg per multi-beat tick
  healInterceptDamageMult: 1.25,
  healInterceptPoiseBonus: 35,
  antiHealBlockSec: 3.2,

  // 10-for-1 Stock Split Diverging Prism Sub-Beams (leaves brave inward corridor +/-0.45 rad!)
  splitBeamMaxLength: 12.2,
  splitBeamWidth: 1.70,
  splitBeamDamage: 64,           // x1.16 = 74
  splitBeamPoise: 30,
  splitBeamStamina: 30,
  splitAngleSets: Object.freeze({
    2: Object.freeze([-0.60, 0.60]),
    3: Object.freeze([-0.52, 0.52, Math.PI]),
    4: Object.freeze([-0.46, 0.46, -1.24, 1.24]),
  }),

  // Exponential 3D Green Candlestick Shock-Pillars
  // CRITICAL @6 SPEC LAW: Beat gaps 0.48s -> 0.50s -> 0.54s -> 0.62s (strictly > 0.40s i-frames!)
  candlestickMinSpacing: 2.45,
  candlestickTelegraphSec: 0.44,
  candlestickEruptActiveSec: 0.24,
  candlestickCoolSec: 0.65,
  candlestickSpecs: Object.freeze([
    Object.freeze({ label: '$2T',  delayAfterSplit: 0.08, height: 3.4,  radius: 1.85, damage: 50, poise: 24, stamina: 24 }),
    Object.freeze({ label: '$4T',  delayAfterSplit: 0.56, height: 5.0,  radius: 2.00, damage: 56, poise: 28, stamina: 26 }),
    Object.freeze({ label: '$6T',  delayAfterSplit: 1.06, height: 7.0,  radius: 2.15, damage: 62, poise: 32, stamina: 28 }),
    Object.freeze({ label: '$8T',  delayAfterSplit: 1.60, height: 9.6,  radius: 2.35, damage: 70, poise: 36, stamina: 32 }),
    Object.freeze({ label: '$10T', delayAfterSplit: 2.22, height: 13.4, radius: 2.75, damage: 88, poise: 48, stamina: 42 }),
  ]),
  climaxShockRingDelaySec: 0.16,
  climaxShockRingInner: 2.35,
  climaxShockRingOuter: 5.15,
  climaxShockRingDamage: 60,
  climaxShockRingPoise: 32,

  // Spatial constants
  hoverBoostY: 1.40,
  arenaSafeRadius: ARENA_WALL_R - 0.5,
  skyHeight: 40.0,
  prismSplitterY: 11.8,          // Framed cleanly inside behind-boss camera & below 14m skylight!

  // Destruction & Visual Pools
  propWreckIntervalSec: 0.18,
  beamPropWreckRadius: 2.35,
  candlestickPropWreckRadius: 3.2,
  scorchSpacing: 1.15,
  maxScorchPoints: 32,
});

// Module-level active persistent cascade registry (headless-safe, reset cleanly per cast/reset)
const activeCascades = new Set();
// The cast that is running right now. The engine's picture of the boss doesn't carry an attack's inner state, so the
// drawing code takes it from here (it used to find it only once the split began: the beam itself was never drawn).
let liveCast = null;

// ============================================================================
// 2. PURE DETERMINISTIC SIM HELPERS (ZERO DOM / ZERO THREE.JS)
// ============================================================================

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clampToArena(x, z, maxR = SKYBEAM_TUNING.arenaSafeRadius) {
  const d2 = x * x + z * z;
  if (d2 <= maxR * maxR) return { x, z };
  const inv = maxR / Math.sqrt(d2);
  return { x: x * inv, z: z * inv };
}

function resolveTier(holdRatio) {
  const tiers = SKYBEAM_TUNING.tiers;
  let picked = tiers[0];
  for (let i = 0; i < tiers.length; i++) {
    if (holdRatio >= tiers[i].minHoldRatio) picked = tiers[i];
  }
  return picked;
}

function getBossPos(boss) {
  if (!boss) return { x: 0, y: BASE_HOVER_Y, z: 0, yaw: 0 };
  return {
    x: Number(boss.pos?.x ?? boss.x ?? 0),
    y: Number(boss.pos?.y ?? boss.y ?? BASE_HOVER_Y),
    z: Number(boss.pos?.z ?? boss.z ?? 0),
    yaw: Number(boss.facingYaw ?? boss.yaw ?? 0),
  };
}

function getTargetPos(ctx) {
  const t = ctx?.target || ctx?.aim || ctx?.world?.employee || ctx?.world?.target || null;
  if (!t) return null;
  return {
    ref: t,
    x: Number(t.pos?.x ?? t.x ?? 0),
    z: Number(t.pos?.z ?? t.z ?? 0),
    isHealing: Boolean(t.isHealing || t.actionState === 'HEALING' || t.state === 'heal'),
  };
}

/** Where the player pushes the beam. The boss controller already hands us map directions (x/z): D pushes it to the right. */
function readMoveInput(ctx) {
  const mx = Number(ctx?.input?.moveX ?? 0);
  const mz = Number(ctx?.input?.moveZ ?? 0);
  const len = Math.hypot(mx, mz);
  if (len < 0.05) return { mx: 0, mz: 0 };
  const scale = len > 1 ? 1 / len : 1;
  return { mx: mx * scale, mz: mz * scale };
}

/**
 * While ACTIVE, this file is called twice per step: by the boss controller (it owns time, picture and sound) and then by
 * the game engine (its hitboxes are the ones that really hit). So the controller call moves everything, and every hit it
 * causes goes through the engine: at once if we know it already, otherwise as soon as it calls.
 */
function isEngineCall(ctx) {
  return typeof ctx?.wasEmitted === 'function';
}

function placeHit(state, ctx, spec) {
  if (isEngineCall(ctx)) ctx.spawnHitbox?.(spec);
  else if (state.hitCtx) state.hitCtx.spawnHitbox(spec);
  else state.hitQueue.push(spec);
}

function takeEngineCall(state, ctx) {
  state.hitCtx = ctx;
  while (state.hitQueue.length) ctx.spawnHitbox(state.hitQueue.shift());
}

/**
 * Create a fresh, deterministic per-cast Stock-Split Sky-Beam state.
 */
export function createSkybeamState(boss, targetObj) {
  const bp = getBossPos(boss);
  const tx = targetObj ? Number(targetObj.pos?.x ?? targetObj.x ?? 0) : bp.x + Math.sin(bp.yaw) * 9.0;
  const tz = targetObj ? Number(targetObj.pos?.z ?? targetObj.z ?? 0) : bp.z + Math.cos(bp.yaw) * 9.0;
  const clamped = clampToArena(tx, tz);

  return {
    hitCtx: null, // the engine's call context: the only one whose hitboxes really hit
    hitQueue: [],
    subPhase: 'windup', // 'windup'|'hold'|'lock_commit'|'beam_sweep'|'stock_split'|'recovery'|'cascade_only'|'halted'|'done'
    elapsed: 0,
    subElapsed: 0,
    holdDuration: 0,
    holdRatio: 0,
    tier: SKYBEAM_TUNING.tiers[0],
    tierAnnounced: 1,
    valuationDisplay: 4.2,

    // Boss uplink anchor snapshot (for skyward halberd beacon laser!)
    bossX: bp.x,
    bossY: bp.y,
    bossZ: bp.z,
    bossYaw: bp.yaw,
    isAfterHoursSurge: Number(boss?.heat ?? 0) >= 75,
    ovenIgnited: false,

    // Orbital beam kinematics
    beamX: clamped.x,
    beamZ: clamped.z,
    beamVx: 0,
    beamVz: 0,
    beamActive: false,
    beamIntensity: 0,
    uplinkIntensity: 0,
    lockFlash: 0,
    releaseGlintFired: false,
    splitFlash: 0,
    beamTickTimer: 0,
    propWreckTimer: 0,
    initialImpactDone: false,
    healInterceptedCount: 0,

    // 10-for-1 Split prism rays
    splitOriginX: clamped.x,
    splitOriginZ: clamped.z,
    splitRays: [],

    // Planted 3D financial candlesticks ($2T..$10T)
    candlesticks: [],
    candlestickNextPlantTime: 0.14,
    lastPlantX: clamped.x,
    lastPlantZ: clamped.z,
    cascadeStarted: false,
    cascadeElapsed: 0,
    circuitBreakerTriggered: false,
    climaxShockRingFired: false,

    // Floor scorch ring buffer & spark queue
    scorchPoints: [],
    lastScorchX: clamped.x,
    lastScorchZ: clamped.z,
    pendingBursts: [],

    // Reactive Seraph pose hints (directly drives @22 model-p2.js!)
    poseHint: {
      animId: 'p2_stock_skybeam',
      wingFormation: 'hex_halo',
      wingFormationBlend: 0.0,
      hoverBoostY: 0,
      wingSpread: 0.5,
      wingFanRpm: 1.5,
      halberdPose: 'skyward_beacon',
      halberdGlow: 1.0,
      halberdColorHex: 0x4cff1a,
      coreCharge: 0.4,
      thermalVent: 0,
      heatGlow: 0.3,
      telegraphIntensity: 0.5,
    },
    aiTelegraphs: [],
  };
}

function pushBurst(state, x, y, z, count, colorTag, spread = 2.4) {
  if (state.pendingBursts.length < 28) {
    state.pendingBursts.push({ x, y, z, count, colorTag, spread });
  }
}

function addScorchPoint(state, x, z, intensity = 1.0) {
  const dist = Math.hypot(x - state.lastScorchX, z - state.lastScorchZ);
  if (state.scorchPoints.length > 0 && dist < SKYBEAM_TUNING.scorchSpacing) return;
  state.lastScorchX = x;
  state.lastScorchZ = z;
  if (state.scorchPoints.length >= SKYBEAM_TUNING.maxScorchPoints) {
    state.scorchPoints.shift();
  }
  state.scorchPoints.push({ x, z, age: 0, intensity, id: (state.scorchSeq = (state.scorchSeq || 0) + 1) });
}

function wreckProps(ctx, x, z, radius, force) {
  if (typeof ctx.impulseProps === 'function') {
    ctx.impulseProps(x, z, radius, force);
  } else if (typeof ctx.wreckPropsInRadius === 'function') {
    ctx.wreckPropsInRadius(x, z, radius, force);
  }
}

function plantCandlestick(state, x, z, ctx) {
  const idx = state.candlesticks.length;
  const maxCount = state.tier.candlestickCount;
  if (idx >= maxCount) return;

  const specIdx = maxCount === 5
    ? idx
    : Math.min(
        SKYBEAM_TUNING.candlestickSpecs.length - 1,
        Math.round((idx / Math.max(1, maxCount - 1)) * (maxCount === 3 ? 2 : 3))
      );
  const spec = SKYBEAM_TUNING.candlestickSpecs[specIdx];
  const clamped = clampToArena(x, z, SKYBEAM_TUNING.arenaSafeRadius - 0.5);

  const candle = {
    index: idx,
    label: spec.label,
    isClimax: idx === maxCount - 1 && state.tier.climaxShockRing,
    x: clamped.x,
    z: clamped.z,
    radius: spec.radius,
    targetHeight: spec.height,
    currentHeight: 0.55,
    damage: Math.round(spec.damage * state.tier.damageMult),
    poiseDamage: spec.poise,
    staminaDamage: Math.round(spec.stamina * (state.isAfterHoursSurge ? 1.12 : 1.0)),
    delayAfterSplit: state.isAfterHoursSurge ? Number((spec.delayAfterSplit * 0.94).toFixed(3)) : spec.delayAfterSplit,
    timer: 0,
    chargeProgress: 0,
    eruptProgress: 0,
    state: 'dormant', // 'dormant'|'telegraph'|'erupting'|'cooling'|'halted'|'done'
    hitboxEmitted: false,
    telegraphSpawned: false,
    shockRingProgress: 0,
  };

  state.candlesticks.push(candle);
  state.lastPlantX = clamped.x;
  state.lastPlantZ = clamped.z;

  pushBurst(state, clamped.x, 0.35, clamped.z, 12, 'emerald', 1.6);
  ctx.emitSfx?.('p2_11_skybeam_lock', {
    pos: { x: clamped.x, y: 0.2, z: clamped.z },
    pitch: 0.90 + idx * 0.11,
    volume: 0.55,
  });
  ctx.emitVfx?.('skybeam_candle_plant', {
    x: clamped.x,
    z: clamped.z,
    label: candle.label,
    index: idx,
  });
}

function buildSplitRays(state, boss) {
  const { x: bx, z: bz, yaw: byaw } = getBossPos(boss);
  // Vector FROM Split Origin TOWARD Mercer: intentionally kept OPEN as a brave inward corridor!
  const toBossX = bx - state.beamX;
  const toBossZ = bz - state.beamZ;
  const baseAngle = Math.hypot(toBossX, toBossZ) > 0.25
    ? Math.atan2(toBossX, toBossZ)
    : byaw + Math.PI;

  const count = state.tier.splitBeamCount;
  const offsets = SKYBEAM_TUNING.splitAngleSets[count] || SKYBEAM_TUNING.splitAngleSets[4];

  state.splitOriginX = state.beamX;
  state.splitOriginZ = state.beamZ;
  const maxR = SKYBEAM_TUNING.arenaSafeRadius;
  state.splitRays = offsets.map((offset) => {
    const angle = baseAngle + offset;
    const dirX = Math.sin(angle);
    const dirZ = Math.cos(angle);
    // Exact ray-circle intersection so every split beam tip lands cleanly inside the marble arena!
    const bDot = state.splitOriginX * dirX + state.splitOriginZ * dirZ;
    const cVal = state.splitOriginX * state.splitOriginX + state.splitOriginZ * state.splitOriginZ - maxR * maxR;
    const disc = Math.max(0, bDot * bDot - cVal);
    const distToWall = Math.max(3.2, -bDot + Math.sqrt(disc));
    const clampedLen = Math.min(SKYBEAM_TUNING.splitBeamMaxLength, distToWall);
    return {
      angle,
      dirX,
      dirZ,
      length: 0.5,
      maxLength: clampedLen,
      active: false,
      previewAlpha: 1.0,
    };
  });
}

function emitBeamImpact(state, ctx, isInitial) {
  const targetInfo = getTargetPos(ctx);
  const radius = isInitial ? SKYBEAM_TUNING.beamInitialBlastRadius : SKYBEAM_TUNING.beamSustainedRadius;
  const healingHit = Boolean(
    targetInfo &&
    targetInfo.isHealing &&
    Math.hypot(targetInfo.x - state.beamX, targetInfo.z - state.beamZ) <= radius + 0.95
  );

  const baseDmg = isInitial ? SKYBEAM_TUNING.beamImpactDamage : SKYBEAM_TUNING.beamTickDamage;
  const mult = state.tier.damageMult * (healingHit ? SKYBEAM_TUNING.healInterceptDamageMult : 1.0);
  const damage = Math.round(baseDmg * mult);
  const poiseDamage = (isInitial ? SKYBEAM_TUNING.beamImpactPoise : SKYBEAM_TUNING.beamTickPoise)
    + (healingHit ? SKYBEAM_TUNING.healInterceptPoiseBonus : 0);

  placeHit(state, ctx, {
    shape: HITBOX_SHAPE.CYLINDER,
    x: state.beamX,
    y: 0,
    z: state.beamZ,
    radius,
    height: 16.0,
    damage,
    poiseDamage,
    staminaDamage: isInitial ? SKYBEAM_TUNING.beamImpactStamina : SKYBEAM_TUNING.beamTickStamina,
    knockback: isInitial ? 7.2 : 3.0,
    damageType: DAMAGE_TYPE.SILICON_ENERGY,
    unblockable: false,
    destroysProps: true,
    durationSec: isInitial ? 0.14 : 0.12,
    meta: {
      attackId: 'p2_stock_skybeam',
      subHit: isInitial ? 'orbital_impact' : 'orbital_beam_tick',
      isAntiHeal: true,
      healIntercept: healingHit,
      valuationTag: state.tier.shortTag,
    },
  });

  if (healingHit) {
    state.healInterceptedCount += 1;
    ctx.shatterTargetFlask?.(SKYBEAM_TUNING.antiHealBlockSec);
    ctx.emitVfx?.('heal_intercept_burst', {
      x: state.beamX,
      z: state.beamZ,
      callout: 'GUIDANCE CUT — NO COFFEE BREAKS!',
      color: '#4CFF1A',
    });
    ctx.emitSfx?.('p2_11_skybeam_strike', {
      pos: { x: state.beamX, y: 1.0, z: state.beamZ },
      pitch: 1.18,
      volume: 0.95,
    });
    ctx.addCameraTrauma?.(0.55, 5.0);
  }
}

function updateCandlesticks(state, dt, ctx, cascadeElapsed) {
  for (let i = 0; i < state.candlesticks.length; i++) {
    const c = state.candlesticks[i];
    if (c.state === 'done') continue;

    if (c.state === 'halted') {
      c.timer += dt;
      c.currentHeight = Math.max(0.05, c.currentHeight - dt * 5.2);
      if (c.timer >= 0.45) c.state = 'done';
      continue;
    }

    if (c.state === 'dormant') {
      c.currentHeight = 0.55 + 0.10 * Math.sin(state.elapsed * 6.0 + c.index);
      if (cascadeElapsed >= 0 && cascadeElapsed >= c.delayAfterSplit) {
        c.state = 'telegraph';
        c.timer = 0;
        if (!c.telegraphSpawned) {
          c.telegraphSpawned = true;
          ctx.spawnTelegraph?.({
            shape: TELEGRAPH_SHAPE.CIRCLE,
            x: c.x,
            z: c.z,
            radius: c.radius,
            duration: SKYBEAM_TUNING.candlestickTelegraphSec,
            color: c.isClimax ? '#E6B84C' : '#4CFF1A',
            delayPulse: true,
          });
          ctx.emitSfx?.('p2_11_skybeam_lock', {
            pos: { x: c.x, y: 0.5, z: c.z },
            pitch: 0.85 + c.index * 0.14,
            volume: 0.65,
          });
        }
      }
      continue;
    }

    if (c.state === 'telegraph') {
      c.timer += dt;
      c.chargeProgress = clamp(c.timer / SKYBEAM_TUNING.candlestickTelegraphSec, 0, 1);
      c.currentHeight = lerp(0.65, 1.40, c.chargeProgress * c.chargeProgress);
      if (c.timer >= SKYBEAM_TUNING.candlestickTelegraphSec) {
        c.state = 'erupting';
        c.timer = 0;
        c.eruptProgress = 0;
        c.shockRingProgress = 0.01;
        if (!c.hitboxEmitted) {
          c.hitboxEmitted = true;
          placeHit(state, ctx, {
            shape: HITBOX_SHAPE.CYLINDER,
            x: c.x,
            y: 0,
            z: c.z,
            radius: c.radius,
            height: c.targetHeight,
            damage: c.damage,
            poiseDamage: c.poiseDamage,
            staminaDamage: c.staminaDamage,
            knockback: c.isClimax ? 10.2 : 6.6,
            damageType: DAMAGE_TYPE.SILICON_ENERGY,
            unblockable: false,
            destroysProps: true,
            durationSec: SKYBEAM_TUNING.candlestickEruptActiveSec,
            meta: {
              attackId: 'p2_stock_skybeam',
              subHit: c.isClimax ? 'candlestick_10t_climax' : 'candlestick_pillar',
              label: c.label,
              isDelayedRollCatch: true,
            },
          });
          wreckProps(ctx, c.x, c.z, SKYBEAM_TUNING.candlestickPropWreckRadius, c.isClimax ? 14 : 9);
          ctx.addCameraTrauma?.(c.isClimax ? 0.65 : 0.30, c.isClimax ? 6.0 : 2.0);
          ctx.emitSfx?.('p2_11_skybeam_strike', {
            pos: { x: c.x, y: 1.5, z: c.z },
            pitch: c.isClimax ? 0.82 : (0.94 + c.index * 0.10),
            volume: c.isClimax ? 1.0 : 0.8,
          });
          ctx.emitVfx?.('skybeam_candlestick_erupt', {
            x: c.x,
            z: c.z,
            height: c.targetHeight,
            radius: c.radius,
            label: c.label,
            isClimax: c.isClimax,
            internal: !c.isClimax, // the figure draws each candle's eruption; only the $10T one gets the big burst on top
          });
          pushBurst(state, c.x, 1.0, c.z, c.isClimax ? 40 : 20, c.isClimax ? 'gold' : 'emerald', c.isClimax ? 4.4 : 2.8);
        }
      }
      continue;
    }

    if (c.state === 'erupting') {
      c.timer += dt;
      const t = clamp(c.timer / SKYBEAM_TUNING.candlestickEruptActiveSec, 0, 1);
      const easeOut = 1 - Math.pow(1 - t, 3);
      c.currentHeight = lerp(1.40, c.targetHeight, easeOut);
      c.eruptProgress = t;
      c.shockRingProgress = clamp(c.timer / 0.54, 0, 1);

      // Delayed secondary golden ground shock-ring on the $10T climax candlestick!
      if (c.isClimax && !state.climaxShockRingFired && c.timer >= SKYBEAM_TUNING.climaxShockRingDelaySec) {
        state.climaxShockRingFired = true;
        placeHit(state, ctx, {
          shape: HITBOX_SHAPE.RING,
          x: c.x,
          y: 0,
          z: c.z,
          innerRadius: SKYBEAM_TUNING.climaxShockRingInner,
          radius: SKYBEAM_TUNING.climaxShockRingOuter,
          height: 2.2,
          damage: Math.round(SKYBEAM_TUNING.climaxShockRingDamage * state.tier.damageMult),
          poiseDamage: SKYBEAM_TUNING.climaxShockRingPoise,
          staminaDamage: 34,
          knockback: 8.4,
          damageType: DAMAGE_TYPE.SHOCKWAVE,
          unblockable: false,
          destroysProps: true,
          durationSec: 0.18,
          meta: {
            attackId: 'p2_stock_skybeam',
            subHit: 'candlestick_10t_shockring',
            isDelayedRollCatch: true,
          },
        });
        wreckProps(ctx, c.x, c.z, SKYBEAM_TUNING.climaxShockRingOuter + 0.5, 11);
        ctx.emitSfx?.('p2_11_skybeam_strike', { pos: { x: c.x, y: 0.4, z: c.z }, pitch: 0.78, volume: 0.9 });
      }

      if (c.timer >= SKYBEAM_TUNING.candlestickEruptActiveSec) {
        c.state = 'cooling';
        c.timer = 0;
      }
      continue;
    }

    if (c.state === 'cooling') {
      c.timer += dt;
      c.shockRingProgress = clamp((SKYBEAM_TUNING.candlestickEruptActiveSec + c.timer) / 0.54, 0, 1);
      const coolT = clamp(c.timer / SKYBEAM_TUNING.candlestickCoolSec, 0, 1);
      c.currentHeight = lerp(c.targetHeight, 0.08, coolT * coolT);
      if (coolT >= 1) c.state = 'done';
    }
  }
}

function rebuildAiTelegraphs(state) {
  const out = state.aiTelegraphs;
  out.length = 0;

  if (state.subPhase === 'windup' || state.subPhase === 'hold' || state.subPhase === 'lock_commit') {
    const impactIn = state.subPhase === 'lock_commit'
      ? Math.max(0.02, SKYBEAM_TUNING.lockCommitSec - state.subElapsed)
      : state.subPhase === 'windup'
        ? (SKYBEAM_TUNING.baseWindupSec - state.subElapsed) + SKYBEAM_TUNING.lockCommitSec
        : SKYBEAM_TUNING.lockCommitSec + 0.18;
    out.push({
      kind: 'orbital_lock',
      shape: TELEGRAPH_SHAPE.CIRCLE,
      x: state.beamX,
      z: state.beamZ,
      radius: SKYBEAM_TUNING.beamInitialBlastRadius,
      impactIn,
      isDelayed: state.subPhase === 'hold',
      counterHint: 'sprint_lateral',
    });
  } else if (state.subPhase === 'beam_sweep') {
    out.push({
      kind: 'orbital_beam',
      shape: TELEGRAPH_SHAPE.CIRCLE,
      x: state.beamX,
      z: state.beamZ,
      vx: state.beamVx,
      vz: state.beamVz,
      radius: SKYBEAM_TUNING.beamSustainedRadius + 0.35,
      impactIn: 0,
      isDelayed: false,
      counterHint: 'sprint_lateral_then_rush_inward',
    });
  }

  if (state.subPhase === 'stock_split' && state.splitRays.length > 0) {
    const impactIn = Math.max(0, state.tier.splitTellSec - state.subElapsed);
    for (let i = 0; i < state.splitRays.length; i++) {
      const r = state.splitRays[i];
      out.push({
        kind: 'split_ray',
        shape: TELEGRAPH_SHAPE.LINE,
        x: state.splitOriginX,
        z: state.splitOriginZ,
        yaw: r.angle,
        length: r.maxLength,
        width: SKYBEAM_TUNING.splitBeamWidth,
        impactIn,
        isDelayed: false,
        counterHint: 'rush_inward_wedge',
      });
    }
  }

  for (let i = 0; i < state.candlesticks.length; i++) {
    const c = state.candlesticks[i];
    if (c.state === 'telegraph' || c.state === 'erupting') {
      out.push({
        kind: 'candlestick',
        shape: TELEGRAPH_SHAPE.CIRCLE,
        x: c.x,
        z: c.z,
        radius: c.radius,
        impactIn: c.state === 'erupting' ? 0 : Math.max(0.01, SKYBEAM_TUNING.candlestickTelegraphSec - c.timer),
        isDelayed: true,
        isClimax: c.isClimax,
      });
    }
  }
}

/**
 * UNEXPECTED SOULSLIKE TWIST — "CIRCUIT BREAKER // TRADING HALTED!"
 * Triggered if an employee poise-breaks/staggers Mercer during split/recovery/cascade.
 * All un-detonated candlesticks snap crimson and dissolve harmlessly!
 */
export function triggerCircuitBreaker(state, ctx) {
  if (!state || state.circuitBreakerTriggered) return false;
  let haltedAny = false;
  for (let i = 0; i < state.candlesticks.length; i++) {
    const c = state.candlesticks[i];
    if (c.state === 'dormant' || c.state === 'telegraph') {
      c.state = 'halted';
      c.timer = 0;
      haltedAny = true;
      pushBurst(state, c.x, 1.0, c.z, 20, 'crimson', 2.8);
    }
  }
  state.beamActive = false;
  state.beamIntensity = 0;
  state.uplinkIntensity = 0;
  state.splitRays.forEach((r) => { r.active = false; r.previewAlpha = 0; });

  if (haltedAny) {
    state.circuitBreakerTriggered = true;
    state.subPhase = 'halted';
    ctx?.emitSfx?.('p2_09_thermal_vent', { pos: { x: state.beamX, y: 1.2, z: state.beamZ }, pitch: 0.85, volume: 0.9 });
    ctx?.emitVfx?.('skybeam_circuit_breaker', {
      x: state.beamX,
      z: state.beamZ,
      callout: 'CIRCUIT BREAKER — TRADING HALTED!',
      color: '#FF2A4B',
    });
  }
  rebuildAiTelegraphs(state);
  return haltedAny;
}

/**
 * Core deterministic 60Hz pure simulation step for Stock-Split Sky-Beam ("$10T").
 */
export function stepSkybeamSim(state, ctx, dt = FIXED_DT) {
  if (!state || state.subPhase === 'done') return state;
  const bp = getBossPos(ctx.boss);
  const targetInfo = getTargetPos(ctx);

  state.elapsed += dt;
  state.subElapsed += dt;
  state.bossX = bp.x;
  state.bossY = bp.y;
  state.bossZ = bp.z;
  state.bossYaw = bp.yaw;

  // Age scorch decals
  for (let i = state.scorchPoints.length - 1; i >= 0; i--) {
    state.scorchPoints[i].age += dt;
    if (state.scorchPoints[i].age > 4.2) state.scorchPoints.splice(i, 1);
  }

  if (state.cascadeStarted) {
    state.cascadeElapsed += dt;
  }

  // Smooth celestial hover altitude boost
  const isAerial = state.subPhase !== 'recovery' && state.subPhase !== 'cascade_only' && state.subPhase !== 'halted';
  const hoverTarget = isAerial ? SKYBEAM_TUNING.hoverBoostY : 0;
  state.poseHint.hoverBoostY = lerp(state.poseHint.hoverBoostY, hoverTarget, clamp(dt * 7.5, 0, 1));
  if (isAerial || state.subPhase === 'recovery') {
    ctx.setBossHoverY?.(BASE_HOVER_Y + state.poseHint.hoverBoostY);
  }

  const inputHeld = Boolean(ctx.input?.isHeld ?? ctx.input?.attackHeld ?? false);
  const { mx, mz } = readMoveInput(ctx);

  // ---- SUB-PHASE MACHINE ----
  if (state.subPhase === 'windup') {
    const prog = clamp(state.subElapsed / SKYBEAM_TUNING.baseWindupSec, 0, 1);
    state.uplinkIntensity = lerp(0.15, 0.9, prog);
    state.poseHint.wingFormation = 'hex_halo';
    state.poseHint.wingFormationBlend = prog;
    state.poseHint.wingSpread = lerp(0.5, 1.15, prog);
    state.poseHint.wingFanRpm = lerp(1.5, 3.6, prog);
    state.poseHint.halberdPose = 'skyward_beacon';
    state.poseHint.halberdGlow = lerp(1.2, 2.2, prog);
    state.poseHint.halberdColorHex = 0x4cff1a;
    state.poseHint.coreCharge = lerp(0.4, 0.9, prog);
    state.poseHint.thermalVent = 0;
    state.poseHint.heatGlow = lerp(0.3, 0.75, prog);
    state.poseHint.telegraphIntensity = lerp(0.4, 1.0, prog);

    if (targetInfo) {
      const dx = targetInfo.x - state.beamX;
      const dz = targetInfo.z - state.beamZ;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.05) {
        const step = Math.min(dist, SKYBEAM_TUNING.reticleTrackSpeed * dt);
        const next = clampToArena(state.beamX + (dx / dist) * step, state.beamZ + (dz / dist) * step);
        state.beamX = next.x;
        state.beamZ = next.z;
      }
    }

    if (state.subElapsed >= SKYBEAM_TUNING.baseWindupSec) {
      if (inputHeld || Number(ctx.delayHeldSec ?? 0) > 0.01) {
        state.subPhase = 'hold';
        state.subElapsed = 0;
      } else {
        state.subPhase = 'lock_commit';
        state.subElapsed = 0;
        ctx.emitSfx?.('p2_11_skybeam_lock', { pos: { x: state.beamX, y: 0.4, z: state.beamZ }, pitch: 1.15, volume: 0.85 });
      }
    }
  } else if (state.subPhase === 'hold') {
    // Interactive Margit Valuation Charge ($4.2T -> $7.5T -> $10.0T!)
    state.holdDuration = Math.min(SKYBEAM_TUNING.holdMaxSec, state.holdDuration + dt);
    state.holdRatio = clamp(state.holdDuration / SKYBEAM_TUNING.holdMaxSec, 0, 1);
    state.tier = resolveTier(state.holdRatio);
    state.valuationDisplay = Number(lerp(4.2, 10.0, state.holdRatio).toFixed(1));
    state.uplinkIntensity = lerp(0.9, 1.5, state.holdRatio);

    state.poseHint.wingFormation = 'hex_halo';
    state.poseHint.wingFormationBlend = 1.0;
    state.poseHint.wingSpread = lerp(1.15, 1.45, state.holdRatio);
    state.poseHint.wingFanRpm = lerp(3.6, 6.8, state.holdRatio);
    state.poseHint.halberdGlow = lerp(2.2, 3.4, state.holdRatio);
    state.poseHint.halberdColorHex = state.tier.tier === 3 ? 0xffd84a : 0x4cff1a;
    state.poseHint.coreCharge = lerp(0.9, 1.45, state.holdRatio);
    state.poseHint.heatGlow = lerp(0.75, 1.35, state.holdRatio);
    state.poseHint.telegraphIntensity = lerp(1.0, 1.4, state.holdRatio);

    if (state.tier.tier > state.tierAnnounced) {
      state.tierAnnounced = state.tier.tier;
      ctx.emitSfx?.('p2_11_skybeam_lock', {
        pos: { x: state.beamX, y: 2.0, z: state.beamZ },
        pitch: 0.96 + state.tier.tier * 0.16,
        volume: 0.82,
      });
      ctx.emitVfx?.('skybeam_tier_up', {
        x: state.beamX,
        z: state.beamZ,
        tier: state.tier.tier,
        label: state.tier.label,
      });
      pushBurst(state, state.beamX, 0.4, state.beamZ, 18, state.tier.tier === 3 ? 'gold' : 'emerald', 2.6);
    }

    let vx = mx * SKYBEAM_TUNING.beamSteerSpeed * 0.72;
    let vz = mz * SKYBEAM_TUNING.beamSteerSpeed * 0.72;
    if (targetInfo) {
      const dx = targetInfo.x - state.beamX;
      const dz = targetInfo.z - state.beamZ;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.1) {
        vx += (dx / dist) * SKYBEAM_TUNING.reticleHoldTrackSpeed;
        vz += (dz / dist) * SKYBEAM_TUNING.reticleHoldTrackSpeed;
      }
    }
    const next = clampToArena(state.beamX + vx * dt, state.beamZ + vz * dt);
    state.beamX = next.x;
    state.beamZ = next.z;

    const releaseNow = !inputHeld && state.holdDuration >= Number(ctx.delayHeldSec ?? 0);
    if (releaseNow || state.holdDuration >= SKYBEAM_TUNING.holdMaxSec) {
      state.subPhase = 'lock_commit';
      state.subElapsed = 0;
      ctx.emitSfx?.('p2_11_skybeam_lock', {
        pos: { x: state.beamX, y: 0.5, z: state.beamZ },
        pitch: state.tier.tier === 3 ? 1.22 : 1.08,
        volume: 0.9,
      });
      ctx.spawnTelegraph?.({
        shape: TELEGRAPH_SHAPE.CIRCLE,
        x: state.beamX,
        z: state.beamZ,
        radius: SKYBEAM_TUNING.beamInitialBlastRadius,
        duration: SKYBEAM_TUNING.lockCommitSec,
        color: state.tier.tier === 3 ? '#E6B84C' : '#4CFF1A',
        delayPulse: true,
      });
    }
  } else if (state.subPhase === 'lock_commit') {
    // ZERO tracking here! Fair 0.22s frozen reticle + 0.10s specular release glint!
    state.lockFlash = clamp(state.subElapsed / SKYBEAM_TUNING.lockCommitSec, 0, 1);
    state.uplinkIntensity = 1.65;
    state.poseHint.wingFanRpm = 7.2;
    state.poseHint.halberdGlow = 3.5;
    state.poseHint.telegraphIntensity = 1.5;

    const remain = SKYBEAM_TUNING.lockCommitSec - state.subElapsed;
    if (!state.releaseGlintFired && remain <= SKYBEAM_TUNING.releaseGlintWindowSec) {
      state.releaseGlintFired = true;
      ctx.emitVfx?.('release_glint', {
        x: state.beamX,
        y: 0.6,
        z: state.beamZ,
        color: state.tier.tier === 3 ? '#FFD84A' : '#4CFF1A',
      });
      ctx.emitSfx?.('boss_telegraph_heavy', { pos: { x: state.beamX, y: 0.6, z: state.beamZ }, pitch: 1.12, volume: 0.9 });
    }

    if (state.subElapsed >= SKYBEAM_TUNING.lockCommitSec) {
      state.subPhase = 'beam_sweep';
      state.subElapsed = 0;
      state.beamActive = true;
      state.beamIntensity = 1.0;
      state.beamTickTimer = SKYBEAM_TUNING.beamTickIntervalSec;
      state.propWreckTimer = 0;
      state.candlestickNextPlantTime = 0.12;
      state.initialImpactDone = true;

      emitBeamImpact(state, ctx, true);
      addScorchPoint(state, state.beamX, state.beamZ, 1.45);
      wreckProps(ctx, state.beamX, state.beamZ, 3.4, 12.0);
      ctx.addCameraTrauma?.(0.58, 5.5);
      ctx.requestBroadcastShot?.('orbital_skybeam_drop', { tier: state.tier.tier, label: state.tier.label });
      ctx.emitSfx?.('p2_11_skybeam_strike', { pos: { x: state.beamX, y: 2.0, z: state.beamZ }, volume: 1.0 });
      ctx.emitVfx?.('skybeam_ignite', {
        internal: true, // the figure below draws this beam; a second one on top of it burned out to white
        x: state.beamX,
        z: state.beamZ,
        tier: state.tier.tier,
        label: state.tier.label,
      });
      pushBurst(state, state.beamX, 0.6, state.beamZ, 34, state.tier.tier === 3 ? 'gold' : 'emerald', 3.8);
    }
  } else if (state.subPhase === 'beam_sweep') {
    state.beamActive = true;
    state.beamIntensity = 1.0 + 0.05 * Math.sin(state.elapsed * 7.0);
    state.uplinkIntensity = 1.35 + 0.05 * Math.sin(state.elapsed * 6.0);
    state.poseHint.wingFormation = 'hex_halo';
    state.poseHint.wingFormationBlend = 1.0;
    state.poseHint.wingSpread = 1.35;
    state.poseHint.wingFanRpm = 7.4;
    state.poseHint.halberdPose = 'orbital_channel';
    state.poseHint.heatGlow = 1.35;

    // 1) Fair homing pursuit + Boss manual WASD/Left-Stick lead steering!
    let desVx = mx * SKYBEAM_TUNING.beamSteerSpeed;
    let desVz = mz * SKYBEAM_TUNING.beamSteerSpeed;
    if (targetInfo) {
      const dx = targetInfo.x - state.beamX;
      const dz = targetInfo.z - state.beamZ;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.15) {
        desVx += (dx / dist) * SKYBEAM_TUNING.beamBaseTrackSpeed;
        desVz += (dz / dist) * SKYBEAM_TUNING.beamBaseTrackSpeed;
      }
    }
    const accelStep = clamp(SKYBEAM_TUNING.beamAccel * dt, 0, 1);
    state.beamVx = lerp(state.beamVx, desVx, accelStep);
    state.beamVz = lerp(state.beamVz, desVz, accelStep);

    const speed = Math.hypot(state.beamVx, state.beamVz);
    const maxCombined = SKYBEAM_TUNING.beamBaseTrackSpeed + SKYBEAM_TUNING.beamSteerSpeed * 0.72;
    if (speed > maxCombined) {
      const s = maxCombined / speed;
      state.beamVx *= s;
      state.beamVz *= s;
    }

    const next = clampToArena(state.beamX + state.beamVx * dt, state.beamZ + state.beamVz * dt);
    state.beamX = next.x;
    state.beamZ = next.z;
    addScorchPoint(state, state.beamX, state.beamZ, 1.0);

    // 2) Sustained beam damage & stamina shred ticks
    state.beamTickTimer -= dt;
    if (state.beamTickTimer <= 0) {
      state.beamTickTimer += SKYBEAM_TUNING.beamTickIntervalSec;
      emitBeamImpact(state, ctx, false);
      pushBurst(state, state.beamX, 0.4, state.beamZ, 9, 'emerald', 2.0);
    }

    // 3) Shatter furniture & desks along the orbital beam trail (+ Interactive Kitchen GPU Oven Surge!)
    state.propWreckTimer -= dt;
    if (state.propWreckTimer <= 0) {
      state.propWreckTimer += SKYBEAM_TUNING.propWreckIntervalSec;
      wreckProps(ctx, state.beamX, state.beamZ, SKYBEAM_TUNING.beamPropWreckRadius, 8.0);
    }
    const ovenPos = WORLD?.ZONES?.KITCHEN_OVEN;
    if (ovenPos && !state.ovenIgnited && Math.hypot(state.beamX - ovenPos.x, state.beamZ - ovenPos.z) <= 4.5) {
      state.ovenIgnited = true;
      wreckProps(ctx, ovenPos.x, ovenPos.z, 5.2, 18.0);
      ctx.addCameraTrauma?.(0.55, 5.0);
      ctx.emitSfx?.('p2_11_skybeam_strike', { pos: { x: ovenPos.x, y: 1.5, z: ovenPos.z }, pitch: 0.86, volume: 0.95 });
      ctx.emitVfx?.('skybeam_oven_ignite', {
        x: ovenPos.x,
        z: ovenPos.z,
        callout: 'KEYNOTE OVEN OVERCLOCKED FROM ORBIT!',
        color: '#FF5A1F',
      });
      pushBurst(state, ovenPos.x, 1.4, ovenPos.z, 32, 'gold', 4.6);
    }

    // 4) Plant 3-5 rising 3D Green Candlestick Seeds along the beam's scorched path
    const plantCount = state.candlesticks.length;
    const maxCandles = state.tier.candlestickCount;
    if (plantCount < maxCandles) {
      const distFromLast = Math.hypot(state.beamX - state.lastPlantX, state.beamZ - state.lastPlantZ);
      const timeInterval = state.tier.sweepSec / maxCandles;
      const dueByTime = state.subElapsed >= state.candlestickNextPlantTime;
      const dueByDist = plantCount === 0 || distFromLast >= SKYBEAM_TUNING.candlestickMinSpacing;
      const forceDue = state.subElapsed >= (plantCount + 0.72) * timeInterval;
      if ((dueByTime && dueByDist) || forceDue) {
        plantCandlestick(state, state.beamX, state.beamZ, ctx);
        state.candlestickNextPlantTime = state.subElapsed + timeInterval * 0.85;
      }
    }

    // 5) Transition into 10-for-1 STOCK SPLIT!
    if (state.subElapsed >= state.tier.sweepSec) {
      while (state.candlesticks.length < maxCandles) {
        plantCandlestick(state, state.beamX, state.beamZ, ctx);
      }
      state.subPhase = 'stock_split';
      state.subElapsed = 0;
      state.cascadeStarted = true;
      state.cascadeElapsed = 0;
      state.splitFlash = 1.0;
      buildSplitRays(state, ctx.boss);

      // Register in activeCascades so persistent candlesticks keep ticking cleanly if Mercer recovers early!
      activeCascades.add(state);

      for (let i = 0; i < state.splitRays.length; i++) {
        const r = state.splitRays[i];
        ctx.spawnTelegraph?.({
          shape: TELEGRAPH_SHAPE.LINE,
          x: state.splitOriginX,
          z: state.splitOriginZ,
          yaw: r.angle,
          length: r.maxLength,
          width: SKYBEAM_TUNING.splitBeamWidth,
          duration: state.tier.splitTellSec,
          color: '#E6B84C',
          delayPulse: true,
        });
      }
      ctx.emitSfx?.('p2_11_skybeam_lock', {
        pos: { x: state.splitOriginX, y: 3.0, z: state.splitOriginZ },
        pitch: 1.25,
        volume: 0.9,
      });
      ctx.emitVfx?.('skybeam_stock_split_tell', {
        x: state.splitOriginX,
        z: state.splitOriginZ,
        rayCount: state.splitRays.length,
        label: state.tier.label,
      });
    }
  } else if (state.subPhase === 'stock_split') {
    const tellSec = state.tier.splitTellSec;
    const activeSec = state.tier.splitActiveSec;
    state.poseHint.halberdPose = 'split_command';
    state.poseHint.halberdColorHex = 0xffd84a;

    if (state.subElapsed < tellSec) {
      state.splitFlash = 1.0;
      state.beamIntensity = 1.5;
      state.uplinkIntensity = 1.75;
      for (let i = 0; i < state.splitRays.length; i++) {
        state.splitRays[i].previewAlpha = 0.85 * Math.min(1, state.subElapsed * 9.0);
        state.splitRays[i].active = false;
      }
    } else {
      const activeElapsed = state.subElapsed - tellSec;
      const t = clamp(activeElapsed / activeSec, 0, 1);
      const justFired = state.splitRays.length > 0 && !state.splitRays[0].active;
      state.beamIntensity = lerp(1.15, 0.0, t * t);
      state.uplinkIntensity = lerp(1.4, 0.0, t);
      state.beamActive = t < 0.86;
      state.splitFlash = lerp(1.0, 0.15, t);

      if (justFired) {
        ctx.addCameraTrauma?.(0.60, 6.2);
        ctx.emitSfx?.('p2_11_skybeam_strike', {
          pos: { x: state.splitOriginX, y: 2.0, z: state.splitOriginZ },
          pitch: 1.08,
          volume: 1.0,
        });
        pushBurst(state, state.splitOriginX, 1.2, state.splitOriginZ, 30, 'gold', 4.5);
      }

      const easeLen = 1 - Math.pow(1 - Math.min(1, t * 2.15), 2);
      for (let i = 0; i < state.splitRays.length; i++) {
        const r = state.splitRays[i];
        r.active = t < 0.92;
        r.previewAlpha = 0;
        r.length = lerp(1.2, r.maxLength, easeLen);

        if (justFired) {
          // GameEngine & physics.js treat BEAM (x, z) as ray origin extending along yaw!
          placeHit(state, ctx, {
            shape: HITBOX_SHAPE.BEAM,
            x: state.splitOriginX,
            y: 0,
            z: state.splitOriginZ,
            yaw: r.angle,
            length: r.maxLength,
            width: SKYBEAM_TUNING.splitBeamWidth,
            height: 4.0,
            damage: Math.round(SKYBEAM_TUNING.splitBeamDamage * state.tier.damageMult),
            poiseDamage: SKYBEAM_TUNING.splitBeamPoise,
            staminaDamage: SKYBEAM_TUNING.splitBeamStamina,
            knockback: 7.0,
            damageType: DAMAGE_TYPE.SILICON_ENERGY,
            unblockable: false,
            destroysProps: true,
            durationSec: activeSec * 0.72,
            meta: {
              attackId: 'p2_stock_skybeam',
              subHit: 'stock_split_ray',
              rayIndex: i,
            },
          });
          const tip = clampToArena(
            state.splitOriginX + r.dirX * (r.maxLength * 0.7),
            state.splitOriginZ + r.dirZ * (r.maxLength * 0.7)
          );
          wreckProps(ctx, tip.x, tip.z, 2.5, 9.5);
        }
      }
    }

    if (state.subElapsed >= tellSec + activeSec) {
      state.subPhase = 'recovery';
      state.subElapsed = 0;
      state.beamActive = false;
      state.beamIntensity = 0;
      state.uplinkIntensity = 0;
      state.splitRays.forEach((r) => { r.active = false; r.previewAlpha = 0; });
      ctx.emitSfx?.('p2_09_thermal_vent', {
        pos: { x: bp.x, y: 1.5, z: bp.z },
        volume: 0.75,
      });
    }
  } else if (state.subPhase === 'recovery') {
    // Fair Soulslike Thermal Throttle Steam Vent Punish Window!
    const recProg = clamp(state.subElapsed / state.tier.recoverySec, 0, 1);
    state.poseHint.wingFormation = 'normal';
    state.poseHint.wingFormationBlend = 1.0 - recProg;
    state.poseHint.wingSpread = lerp(1.2, 0.35, recProg);
    state.poseHint.wingFanRpm = lerp(3.4, 0.8, recProg);
    state.poseHint.halberdPose = 'thermal_vent';
    state.poseHint.halberdGlow = lerp(1.6, 0.4, recProg);
    state.poseHint.coreCharge = lerp(0.8, 0.1, recProg);
    state.poseHint.thermalVent = 1.0 - recProg * 0.65;
    state.poseHint.heatGlow = lerp(1.1, 0.15, recProg);
    state.poseHint.telegraphIntensity = 0;

    if (state.subElapsed >= state.tier.recoverySec) {
      const anyCandleAlive = state.candlesticks.some((c) => c.state !== 'done');
      state.subPhase = anyCandleAlive ? 'cascade_only' : 'done';
      if (state.subPhase === 'done') activeCascades.delete(state);
    }
  } else if (state.subPhase === 'cascade_only') {
    // Mercer is free to move/combo while late $6T/$8T/$10T candlesticks finish erupting!
    const anyCandleAlive = state.candlesticks.some((c) => c.state !== 'done');
    if (!anyCandleAlive) {
      state.subPhase = 'done';
      activeCascades.delete(state);
    }
  } else if (state.subPhase === 'halted') {
    state.poseHint.thermalVent = 0.8;
    state.poseHint.heatGlow = 0.1;
    const anyHalted = state.candlesticks.some((c) => c.state !== 'done');
    if (!anyHalted) {
      state.subPhase = 'done';
      activeCascades.delete(state);
    }
  }

  updateCandlesticks(state, dt, ctx, state.cascadeStarted ? state.cascadeElapsed : -1);
  rebuildAiTelegraphs(state);

  return state;
}

/**
 * Push live pose hints directly to @22's Silicon Seraph 3D model when available.
 */
export function applyPoseToSeraphModel(bossModel, state) {
  if (!bossModel || !state || !state.poseHint) return;
  const p = state.poseHint;
  if (typeof bossModel.setWingFormation === 'function') {
    bossModel.setWingFormation(p.wingFormation || 'hex_halo', p.wingFormationBlend ?? 1.0);
  }
  if (typeof bossModel.setWingSpread === 'function') {
    bossModel.setWingSpread(p.wingSpread ?? 1.0);
  }
  if (typeof bossModel.setFanSpeed === 'function') {
    bossModel.setFanSpeed(p.wingFanRpm ?? 2.0);
  }
  if (typeof bossModel.setHalberdGlow === 'function') {
    bossModel.setHalberdGlow(p.halberdGlow ?? 1.5, p.halberdColorHex ?? 0x4cff1a);
  }
  if (typeof bossModel.setCoreCharge === 'function') {
    bossModel.setCoreCharge(p.coreCharge ?? 0.5);
  }
  if (typeof bossModel.setOverheat === 'function') {
    bossModel.setOverheat(p.thermalVent ?? 0);
  }
  if (typeof bossModel.setTelegraph === 'function') {
    bossModel.setTelegraph(p.telegraphIntensity ?? 0, p.halberdColorHex ?? 0x4cff1a);
  }
}

// ============================================================================
// 3. AAA PROCEDURAL THREE.JS VISUALS & CUSTOM GLSL SHADERS (HEADLESS-SAFE!)
// ============================================================================

const SKYBEAM_CORE_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vNormal = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - wp.xyz);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKYBEAM_CORE_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  uniform float uSplitFlash;
  uniform float uIsOuter;

  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;

  float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.5);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  void main() {
    float ndv = abs(dot(normalize(vNormal), normalize(vViewDir)));
    float coreFalloff = pow(ndv, mix(1.4, 2.4, uIsOuter));

    float flow = uTime * mix(2.6, 1.8, uIsOuter);
    float n1 = noise(vec2(vUv.x * 14.0, vUv.y * 18.0 + flow));
    float n2 = noise(vec2(vUv.x * 28.0 - uTime * 2.5, vUv.y * 32.0 + flow * 1.4));

    float helixA = smoothstep(0.72, 0.96, sin((vUv.x * 6.28318 * 2.0) + vUv.y * 28.0 + uTime * 8.0));
    float helixB = smoothstep(0.78, 0.98, sin((vUv.x * 6.28318 * 3.0) - vUv.y * 20.0 + uTime * 8.2));
    float circuitBand = mix(0.0, (helixA * 0.85 + helixB * 0.55), uIsOuter);

    float groundFlare = exp(-vUv.y * 7.5) * 1.38;
    float topFade = smoothstep(1.0, 0.86, vUv.y);

    vec3 emerald = vec3(0.28, 1.0, 0.16);
    vec3 cyan = vec3(0.02, 0.94, 0.68);
    vec3 waferGold = vec3(1.0, 0.84, 0.34);
    vec3 hotWhite = vec3(1.02, 1.38, 0.80);

    vec3 baseCol = mix(emerald, cyan, n2 * 0.35 * uIsOuter);
    baseCol = mix(baseCol, waferGold, clamp(uSplitFlash * 0.85 + helixB * 0.35, 0.0, 1.0));
    vec3 col = mix(baseCol, hotWhite, clamp(coreFalloff * 0.62 + groundFlare * 0.30 + uSplitFlash * 0.12, 0.0, 0.72));

    float energy = (0.55 + 0.45 * n1 + circuitBand + groundFlare) * coreFalloff * topFade * uIntensity;
    col *= mix(1.5, 1.2, uIsOuter) * (1.0 + uSplitFlash * 0.18);

    float alpha = clamp(energy * mix(0.95, 0.68, uIsOuter), 0.0, 1.0);
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

const RETICLE_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uCharge;
  uniform float uLockFlash;
  uniform float uOpacity;
  uniform sampler2D uTickerMap;

  varying vec2 vUv;

  float sdEquilateralTri(vec2 p, float r) {
    const float k = 1.7320508;
    p.x = abs(p.x) - r;
    p.y = p.y + r / k;
    if (p.x + k * p.y > 0.0) p = vec2(p.x - k * p.y, -k * p.x - p.y) * 0.5;
    p.x -= clamp(p.x, -2.0 * r, 0.0);
    return -length(p) * sign(p.y);
  }

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    if (r > 1.0) discard;

    float ang = atan(p.y, p.x);

    float spin = uTime * 2.0;
    float c = cos(spin), s = sin(spin);
    vec2 rotUv = mat2(c, -s, s, c) * p * 0.5 + 0.5;
    vec4 tickerTex = texture2D(uTickerMap, rotUv);

    float irisR = mix(0.76, 0.30, uLockFlash);
    float irisRing = smoothstep(0.04, 0.0, abs(r - irisR));
    float outerRing = smoothstep(0.032, 0.0, abs(r - 0.94));

    float normAng = fract((ang + 1.5707963) / 6.2831853);
    float arcBand = smoothstep(0.045, 0.015, abs(r - 0.85)) * step(normAng, max(0.04, uCharge));

    float triSpin = -uTime * 1.15;
    vec2 tp = mat2(cos(triSpin), -sin(triSpin), sin(triSpin), cos(triSpin)) * p;
    float triDist = abs(sdEquilateralTri(tp, mix(0.46, 0.26, uLockFlash)));
    float triEdge = smoothstep(0.028, 0.005, triDist);

    // Final 0.10s specular release glint starburst!
    float glintMask = smoothstep(0.55, 0.95, uLockFlash);
    float star = (smoothstep(0.03, 0.0, abs(p.y)) + smoothstep(0.03, 0.0, abs(p.x))) * (1.0 - r) * glintMask * 1.8;

    vec3 emerald = vec3(0.30, 1.0, 0.16);
    vec3 gold = vec3(1.0, 0.82, 0.28);
    vec3 whiteHot = vec3(1.8, 2.0, 1.55);
    vec3 baseCol = mix(emerald, gold, smoothstep(0.35, 0.92, uCharge));
    baseCol = mix(baseCol, whiteHot, uLockFlash * 0.82);

    float coreFill = (1.0 - smoothstep(0.0, 0.95, r)) * (0.14 + 0.26 * uLockFlash);
    float pattern = max(max(outerRing, irisRing * 1.4), max(arcBand * 1.25, triEdge * 1.2)) + star;
    float alpha = clamp((pattern + tickerTex.a * 0.85 + coreFill) * uOpacity, 0.0, 1.0);

    vec3 col = baseCol * (1.28 + uLockFlash * 0.95 + arcBand * 0.6);
    col = mix(col, whiteHot, tickerTex.r * 0.5 * tickerTex.a);
    gl_FragColor = vec4(col, alpha);
  }
`;

const CANDLESTICK_VERT = /* glsl */ `
  attribute vec4 aCandleState; // x=charge, y=erupt, z=halted, w=isClimax
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying vec4 vCandleState;
  void main() {
    vUv = uv;
    vCandleState = aCandleState;
    mat4 instMat = modelMatrix;
    #ifdef USE_INSTANCING
      instMat = modelMatrix * instanceMatrix;
    #endif
    vec4 wp = instMat * vec4(position, 1.0);
    vNormal = normalize(mat3(instMat) * normal);
    vViewDir = normalize(cameraPosition - wp.xyz);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const CANDLESTICK_FRAG = /* glsl */ `
  uniform float uTime;

  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying vec4 vCandleState;

  float hash12(vec2 p) {
    return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
  }

  void main() {
    float uCharge = vCandleState.x;
    float uErupt = vCandleState.y;
    float uHalted = vCandleState.z;
    float uIsClimax = vCandleState.w;

    float ndv = abs(dot(normalize(vNormal), normalize(vViewDir)));
    float fresnel = pow(1.0 - ndv, 2.2);

    vec2 grid = abs(fract(vUv * vec2(6.0, 14.0)) - 0.5);
    float trace = smoothstep(0.42, 0.49, max(grid.x, grid.y));
    float chevY = fract(vUv.y * 5.0 - uTime * 2.2);
    float chev = smoothstep(0.14, 0.02, abs(chevY - abs(vUv.x - 0.5) * 1.3));

    float filled = step(vUv.y, uCharge + 0.02);
    float scanLine = smoothstep(0.06, 0.0, abs(vUv.y - uCharge)) * step(0.02, uCharge) * step(uCharge, 0.99);

    vec3 deepEmerald = vec3(0.04, 0.42, 0.16);
    vec3 neonEmerald = vec3(0.30, 1.0, 0.18);
    vec3 waferGold = vec3(1.0, 0.84, 0.30);
    vec3 crimson = vec3(1.0, 0.16, 0.28);

    vec3 bodyCol = mix(deepEmerald, neonEmerald, 0.35 + filled * 0.55 + chev * 0.3);
    bodyCol = mix(bodyCol, waferGold, clamp(uIsClimax * (0.45 + uErupt * 0.55) + scanLine * 0.92, 0.0, 1.0));
    bodyCol += vec3(0.55, 1.0, 0.65) * (fresnel * 1.25 + trace * 0.35 + uErupt * 0.88);

    if (uHalted > 0.01) {
      float glitch = hash12(vec2(floor(vUv.y * 28.0), 3.0));
      bodyCol = mix(bodyCol, crimson * (1.25 + glitch * 0.95), uHalted);
    }

    float hdr = mix(1.08, 1.6, max(uErupt, scanLine));
    float alpha = clamp(0.62 + fresnel * 0.35 + uErupt * 0.3 - uHalted * 0.35, 0.15, 0.96);
    gl_FragColor = vec4(bodyCol * hdr, alpha);
  }
`;

const SHOCKRING_INST_VERT = /* glsl */ `
  attribute vec2 aShockState; // x=progress, y=isGold
  varying vec2 vUv;
  varying vec2 vShockState;
  void main() {
    vUv = uv;
    vShockState = aShockState;
    mat4 instMat = modelMatrix;
    #ifdef USE_INSTANCING
      instMat = modelMatrix * instanceMatrix;
    #endif
    gl_Position = projectionMatrix * viewMatrix * instMat * vec4(position, 1.0);
  }
`;

const SHOCKRING_INST_FRAG = /* glsl */ `
  varying vec2 vUv;
  varying vec2 vShockState;

  void main() {
    float uProgress = vShockState.x;
    float uIsGold = vShockState.y;
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    if (r > 1.0) discard;

    float ringR = mix(0.18, 0.96, uProgress);
    float band1 = smoothstep(0.09, 0.0, abs(r - ringR));
    float band2 = smoothstep(0.05, 0.0, abs(r - (ringR - 0.12))) * 0.55;
    float fade = (1.0 - uProgress) * (1.0 - uProgress * 0.4);
    float alpha = clamp((band1 + band2) * fade, 0.0, 1.0);
    if (alpha < 0.01) discard;

    vec3 col = mix(vec3(0.35, 1.0, 0.25), vec3(1.0, 0.86, 0.34), uIsGold);
    gl_FragColor = vec4(col * 1.5, alpha);
  }
`;

const SHOCKRING_FRAG = /* glsl */ `
  uniform float uProgress;
  uniform float uIsGold;
  varying vec2 vUv;

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    if (r > 1.0) discard;

    float ringR = mix(0.18, 0.96, uProgress);
    float band1 = smoothstep(0.09, 0.0, abs(r - ringR));
    float band2 = smoothstep(0.05, 0.0, abs(r - (ringR - 0.12))) * 0.55;
    float fade = (1.0 - uProgress) * (1.0 - uProgress * 0.4) * smoothstep(0.0, 0.14, uProgress);
    float alpha = clamp((band1 + band2) * fade, 0.0, 1.0);
    if (alpha < 0.01) discard;

    vec3 col = mix(vec3(0.35, 1.0, 0.25), vec3(1.0, 0.86, 0.34), uIsGold);
    gl_FragColor = vec4(col * 1.5, alpha);
  }
`;

function buildTickerCanvasTexture(THREE) {
  if (typeof document === 'undefined') return null;
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext('2d');
  if (!g) return null;

  g.clearRect(0, 0, size, size);
  const cx = size * 0.5;
  const cy = size * 0.5;
  const r = size * 0.39;

  const phrase = '▲ $VRDT  ·  10:1 STOCK SPLIT  ·  TARGET $10.0T  ·  GUIDANCE RAISED  ·  ';
  g.font = 'bold 17px "JetBrains Mono", monospace';
  g.fillStyle = '#e8ffef';
  g.textAlign = 'center';
  g.textBaseline = 'middle';

  const step = (Math.PI * 2) / phrase.length;
  for (let i = 0; i < phrase.length; i++) {
    const a = i * step;
    g.save();
    g.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    g.rotate(a + Math.PI * 0.5);
    g.fillText(phrase[i], 0, 0);
    g.restore();
  }

  g.strokeStyle = 'rgba(76, 255, 26, 0.88)';
  g.lineWidth = 2;
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const inner = i % 3 === 0 ? size * 0.43 : size * 0.445;
    const outer = size * 0.465;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
    g.lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer);
    g.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function buildValuationSpriteTexture(THREE, label, isClimax) {
  if (typeof document === 'undefined') return null;
  const w = 256;
  const h = 96;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d');
  if (!g) return null;

  g.clearRect(0, 0, w, h);
  g.fillStyle = isClimax ? 'rgba(26, 20, 6, 0.84)' : 'rgba(8, 22, 14, 0.80)';
  g.strokeStyle = isClimax ? '#E6B84C' : '#4CFF1A';
  g.lineWidth = 4;
  g.beginPath();
  if (typeof g.roundRect === 'function') {
    g.roundRect(10, 12, w - 20, h - 24, 14);
  } else {
    g.rect(10, 12, w - 20, h - 24);
  }
  g.fill();
  g.stroke();

  g.font = isClimax ? '900 44px "Space Grotesk", sans-serif' : '800 38px "JetBrains Mono", monospace';
  g.fillStyle = isClimax ? '#FFF0A8' : '#7BFF60';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(`▲ ${label}`, w * 0.5, h * 0.52);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

// Per-scene WeakMap prevents duplicate mesh/draw-call mounts if both VFXManager and P2Registry call createVisuals!
const visualsByScene = new WeakMap();

/**
 * Pooled Three.js Visual Factory for Stock-Split Sky-Beam ("$10T").
 * Zero per-frame heap allocations; idempotent per scene; connects directly to @22's model-p2.js anchors!
 */
export function createVisuals(THREE, ctx = {}) {
  const mountTarget = ctx.parent || ctx.rootGroup || ctx.scene || ctx;
  const scene = ctx.scene || mountTarget;
  if (scene && typeof scene === 'object' && visualsByScene.has(scene)) {
    const existing = visualsByScene.get(scene);
    if (ctx.bossModel && !existing.bossModel) existing.bossModel = ctx.bossModel;
    return existing;
  }
  const root = new THREE.Group();
  root.name = 'vfx_p2_stock_skybeam';
  root.visible = false;

  const disposables = [];
  const track = (obj) => { disposables.push(obj); return obj; };

  const skyH = SKYBEAM_TUNING.skyHeight;

  // 0) Mercer's Skyward Halberd Satellite Uplink Laser (connects Seraph halberd -> orbital sky!)
  const uplinkGeo = track(new THREE.CylinderGeometry(0.11, 0.24, skyH, 12, 1, true));
  uplinkGeo.translate(0, skyH * 0.5, 0);
  const uplinkMat = track(new THREE.ShaderMaterial({
    vertexShader: SKYBEAM_CORE_VERT,
    fragmentShader: SKYBEAM_CORE_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0 },
      uSplitFlash: { value: 0 },
      uIsOuter: { value: 0 },
    },
  }));
  const uplinkBeam = new THREE.Mesh(uplinkGeo, uplinkMat);
  uplinkBeam.visible = false;
  uplinkBeam.frustumCulled = false;
  root.add(uplinkBeam);

  // 1) Main Sky-Piercing Orbital Beam (Sleek lethal ion core + helical plasma sheath)
  const coreGeo = track(new THREE.CylinderGeometry(0.36, 0.48, skyH, 24, 1, true));
  coreGeo.translate(0, skyH * 0.5, 0);
  const coreMat = track(new THREE.ShaderMaterial({
    vertexShader: SKYBEAM_CORE_VERT,
    fragmentShader: SKYBEAM_CORE_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0 },
      uSplitFlash: { value: 0 },
      uIsOuter: { value: 0 },
    },
  }));
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  coreMesh.frustumCulled = false;

  const outerGeo = track(new THREE.CylinderGeometry(0.82, 1.04, skyH, 28, 1, true));
  outerGeo.translate(0, skyH * 0.5, 0);
  const outerMat = track(new THREE.ShaderMaterial({
    vertexShader: SKYBEAM_CORE_VERT,
    fragmentShader: SKYBEAM_CORE_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0 },
      uSplitFlash: { value: 0 },
      uIsOuter: { value: 1 },
    },
  }));
  const outerMesh = new THREE.Mesh(outerGeo, outerMat);
  outerMesh.frustumCulled = false;

  const coronaGeo = track(new THREE.PlaneGeometry(5.8, 5.8));
  coronaGeo.rotateX(-Math.PI * 0.5);
  const coronaMat = track(new THREE.ShaderMaterial({
    vertexShader: SKYBEAM_CORE_VERT,
    fragmentShader: SHOCKRING_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uProgress: { value: 0.25 },
      uIsGold: { value: 0.0 },
    },
  }));
  const coronaMesh = new THREE.Mesh(coronaGeo, coronaMat);
  coronaMesh.position.y = 0.05;

  const beamGroup = new THREE.Group();
  beamGroup.add(coreMesh, outerMesh, coronaMesh);
  beamGroup.visible = false;
  root.add(beamGroup);

  // 2) Holographic $VRDT Orbital Ground Reticle
  const tickerTex = buildTickerCanvasTexture(THREE);
  if (tickerTex) track(tickerTex);
  const reticleGeo = track(new THREE.PlaneGeometry(5.5, 5.5));
  reticleGeo.rotateX(-Math.PI * 0.5);
  const reticleMat = track(new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: RETICLE_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    uniforms: {
      uTime: { value: 0 },
      uCharge: { value: 0 },
      uLockFlash: { value: 0 },
      uOpacity: { value: 0 },
      uTickerMap: { value: tickerTex },
    },
  }));
  const reticleMesh = new THREE.Mesh(reticleGeo, reticleMat);
  reticleMesh.position.y = 0.04;
  reticleMesh.visible = false;
  root.add(reticleMesh);

  // 3) Hovering Orbital Prism Focal Crown + Gyro-Ring + Instanced 4x 10:1 Split Sub-Beams
  const prismNode = new THREE.Group();
  prismNode.visible = false;
  const prismGeo = track(new THREE.OctahedronGeometry(1.35, 0));
  const prismMat = track(new THREE.MeshStandardMaterial({
    color: 0xe6b84c,
    emissive: 0x4cff1a,
    emissiveIntensity: 2.2,
    metalness: 0.9,
    roughness: 0.12,
    transparent: true,
    opacity: 0.95,
  }));
  const prismCore = new THREE.Mesh(prismGeo, prismMat);
  const gyroGeo = track(new THREE.TorusGeometry(2.25, 0.14, 10, 32));
  const gyroMat = track(new THREE.MeshStandardMaterial({
    color: 0xffd84a,
    emissive: 0xe6b84c,
    emissiveIntensity: 1.8,
    metalness: 0.92,
    roughness: 0.18,
  }));
  const prismGyro = new THREE.Mesh(gyroGeo, gyroMat);
  prismGyro.rotation.x = Math.PI * 0.5;
  prismNode.add(prismCore, prismGyro);
  root.add(prismNode);

  const splitBeamGeo = track(new THREE.CylinderGeometry(0.16, 0.52, 1.0, 12, 1, true));
  splitBeamGeo.translate(0, 0.5, 0);
  const splitBeamMat = track(new THREE.MeshBasicMaterial({
    color: 0xb4ff88,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const splitBeamsInst = new THREE.InstancedMesh(splitBeamGeo, splitBeamMat, 4);
  splitBeamsInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  splitBeamsInst.frustumCulled = false;
  splitBeamsInst.count = 0;
  root.add(splitBeamsInst);

  const splitTipGeo = track(new THREE.CircleGeometry(1.15, 16));
  splitTipGeo.rotateX(-Math.PI * 0.5);
  const splitTipMat = track(new THREE.MeshBasicMaterial({
    color: 0xffe670,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const splitTipsInst = new THREE.InstancedMesh(splitTipGeo, splitTipMat, 4);
  splitTipsInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  splitTipsInst.frustumCulled = false;
  splitTipsInst.count = 0;
  root.add(splitTipsInst);

  const previewGeo = track(new THREE.PlaneGeometry(1.4, 1.0));
  previewGeo.rotateX(-Math.PI * 0.5);
  previewGeo.translate(0, 0.045, 0.5);
  const previewMat = track(new THREE.MeshBasicMaterial({
    color: 0xffdc5e,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const splitPreviewsInst = new THREE.InstancedMesh(previewGeo, previewMat, 4);
  splitPreviewsInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  splitPreviewsInst.frustumCulled = false;
  splitPreviewsInst.count = 0;
  root.add(splitPreviewsInst);

  // 4) Instanced 5x Chamfered Octagonal 3D Financial Candlestick Monoliths ($2T..$10T) + Golden Exponential Trendline!
  const MAX_CANDLES = 5;
  // Chamfered 8-facet crystal monolith geometry (far richer silhouette than plain cubes!)
  const candleBodyGeo = track(new THREE.CylinderGeometry(0.58, 0.62, 1.0, 8, 1, false));
  candleBodyGeo.rotateY(Math.PI / 8);
  candleBodyGeo.translate(0, 0.5, 0);
  const candleStateArr = new Float32Array(MAX_CANDLES * 4);
  const candleStateAttr = new THREE.InstancedBufferAttribute(candleStateArr, 4);
  candleStateAttr.setUsage(THREE.DynamicDrawUsage);
  candleBodyGeo.setAttribute('aCandleState', candleStateAttr);

  const candleBodyMat = track(new THREE.ShaderMaterial({
    vertexShader: CANDLESTICK_VERT,
    fragmentShader: CANDLESTICK_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 } },
  }));
  const candleBodiesInst = new THREE.InstancedMesh(candleBodyGeo, candleBodyMat, MAX_CANDLES);
  candleBodiesInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  candleBodiesInst.frustumCulled = false;
  candleBodiesInst.count = 0;
  root.add(candleBodiesInst);

  // 3D Molten-Gold Bullish Trendline Conduit linking Candlestick #1 -> #2 -> #3 -> #4 -> #5!
  // Snaps Crimson (#FF2A4B) on Circuit Breaker poise-break! (ONLY 1 draw call!)
  const trendGeo = track(new THREE.CylinderGeometry(0.11, 0.11, 1.0, 8, 1, true));
  trendGeo.translate(0, 0.5, 0);
  const trendMat = track(new THREE.MeshBasicMaterial({
    color: 0xffdc55,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const trendlineInst = new THREE.InstancedMesh(trendGeo, trendMat, MAX_CANDLES - 1);
  trendlineInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  trendlineInst.frustumCulled = false;
  trendlineInst.count = 0;
  root.add(trendlineInst);

  const wickGeo = track(new THREE.CylinderGeometry(0.08, 0.11, 1.0, 8));
  wickGeo.translate(0, 0.5, 0);
  const wickMat = track(new THREE.MeshBasicMaterial({
    color: 0xffe488,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const candleWicksInst = new THREE.InstancedMesh(wickGeo, wickMat, MAX_CANDLES);
  candleWicksInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  candleWicksInst.frustumCulled = false;
  candleWicksInst.count = 0;
  root.add(candleWicksInst);

  const baseSocketGeo = track(new THREE.RingGeometry(0.82, 1.05, 24));
  baseSocketGeo.rotateX(-Math.PI * 0.5);
  const baseSocketMat = track(new THREE.MeshBasicMaterial({
    color: 0x4cff1a,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const candleSocketsInst = new THREE.InstancedMesh(baseSocketGeo, baseSocketMat, MAX_CANDLES);
  candleSocketsInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  candleSocketsInst.frustumCulled = false;
  candleSocketsInst.count = 0;
  root.add(candleSocketsInst);

  const shockGeo = track(new THREE.PlaneGeometry(2.0, 2.0));
  shockGeo.rotateX(-Math.PI * 0.5);
  const shockStateArr = new Float32Array(MAX_CANDLES * 2);
  const shockStateAttr = new THREE.InstancedBufferAttribute(shockStateArr, 2);
  shockStateAttr.setUsage(THREE.DynamicDrawUsage);
  shockGeo.setAttribute('aShockState', shockStateAttr);
  const shockInstMat = track(new THREE.ShaderMaterial({
    vertexShader: SHOCKRING_INST_VERT,
    fragmentShader: SHOCKRING_INST_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }));
  const candleShocksInst = new THREE.InstancedMesh(shockGeo, shockInstMat, MAX_CANDLES);
  candleShocksInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  candleShocksInst.frustumCulled = false;
  candleShocksInst.count = 0;
  root.add(candleShocksInst);

  const spriteTexCache = new Map();
  const getSpriteTex = (label, isClimax) => {
    const key = `${label}_${isClimax ? 1 : 0}`;
    if (!spriteTexCache.has(key)) {
      const tex = buildValuationSpriteTexture(THREE, label, isClimax);
      if (tex) track(tex);
      spriteTexCache.set(key, tex);
    }
    return spriteTexCache.get(key);
  };

  const candleSprites = [];
  for (let i = 0; i < MAX_CANDLES; i++) {
    const spriteMat = track(new THREE.SpriteMaterial({
      transparent: true,
      depthWrite: false,
      opacity: 0.95,
    }));
    const sprite = new THREE.Sprite(spriteMat);
    sprite.visible = false;
    sprite.scale.set(2.3, 0.86, 1);
    root.add(sprite);
    candleSprites.push({ sprite, spriteMat, cachedLabel: '' });
  }

  // 5) Pooled InstancedMesh Scorch Track (1 draw call)
  const scorchGeo = track(new THREE.CircleGeometry(1.25, 18));
  scorchGeo.rotateX(-Math.PI * 0.5);
  const scorchMat = track(new THREE.MeshBasicMaterial({
    color: 0x26e650,
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const scorchInst = new THREE.InstancedMesh(scorchGeo, scorchMat, SKYBEAM_TUNING.maxScorchPoints);
  scorchInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scorchInst.frustumCulled = false;
  scorchInst.count = 0;
  root.add(scorchInst);

  // 6) Pooled InstancedMesh Molten Silicon Sparks (1 draw call for 140 shards)
  const MAX_SPARKS = 140;
  const sparkGeo = track(new THREE.OctahedronGeometry(0.14, 0));
  const sparkMat = track(new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const sparkInst = new THREE.InstancedMesh(sparkGeo, sparkMat, MAX_SPARKS);
  sparkInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  sparkInst.frustumCulled = false;
  sparkInst.count = 0;
  root.add(sparkInst);

  const sparks = Array.from({ length: MAX_SPARKS }, () => ({
    alive: false,
    x: 0, y: 0, z: 0,
    vx: 0, vy: 0, vz: 0,
    age: 0, life: 0.5,
    scale: 1,
    r: 0.3, g: 1.0, b: 0.2,
  }));
  let sparkCursor = 0;

  // 7) 2 Pooled Dynamic Bounce PointLights
  const beamLight = new THREE.PointLight(0x4cff1a, 0, 22, 1.5);
  beamLight.position.set(0, 2.2, 0);
  const candleLight = new THREE.PointLight(0xe6b84c, 0, 18, 1.6);
  candleLight.position.set(0, 2.5, 0);
  root.add(beamLight, candleLight);

  if (mountTarget && typeof mountTarget.add === 'function') {
    mountTarget.add(root);
  }

  const dummy = new THREE.Object3D();
  const vStart = new THREE.Vector3();
  const vEnd = new THREE.Vector3();
  const vDir = new THREE.Vector3();
  const vUp = new THREE.Vector3(0, 1, 0);
  const vAnchor = new THREE.Vector3();
  const qRot = new THREE.Quaternion();
  const cTmp = new THREE.Color();

  const visuals = {
    root,
    uplinkBeam,
    uplinkMat,
    beamGroup,
    coreMat,
    outerMat,
    coronaMesh,
    coronaMat,
    reticleMesh,
    reticleMat,
    prismNode,
    prismCore,
    prismGyro,
    splitBeamsInst,
    splitTipsInst,
    splitPreviewsInst,
    candleBodiesInst,
    candleBodyMat,
    candleStateArr,
    candleStateAttr,
    trendlineInst,
    trendMat,
    candleWicksInst,
    candleSocketsInst,
    candleShocksInst,
    shockStateArr,
    shockStateAttr,
    candleSprites,
    getSpriteTex,
    scorchInst,
    sparkInst,
    sparks,
    get sparkCursor() { return sparkCursor; },
    set sparkCursor(v) { sparkCursor = v; },
    beamLight,
    candleLight,
    bossModel: ctx.bossModel || null,
    scratch: { dummy, vStart, vEnd, vDir, vUp, vAnchor, qRot, cTmp },
    disposables,
    scene,
    // Parameter named `dt` so VFXManager detectRigUpdateMode selects 'dt_state' and forwards bossModel!
    update(dt, state, bossModel) {
      if (typeof dt === 'number') {
        updateVisuals(THREE, visuals, state, dt, bossModel || visuals.bossModel);
      } else {
        updateVisuals(THREE, visuals, dt, typeof state === 'number' ? state : FIXED_DT, bossModel || visuals.bossModel);
      }
    },
    dispose() {
      disposeVisuals(visuals);
    },
  };

  if (scene && typeof scene === 'object') {
    visualsByScene.set(scene, visuals);
  }
  return visuals;
}

function spawnVisualSparks(visuals, burst) {
  const { sparks } = visuals;
  const max = sparks.length;
  for (let i = 0; i < burst.count; i++) {
    const s = sparks[visuals.sparkCursor % max];
    visuals.sparkCursor = (visuals.sparkCursor + 1) % max;
    const a = (i / Math.max(1, burst.count)) * Math.PI * 2 + (visuals.sparkCursor * 0.37);
    const spd = (0.45 + ((i * 73) % 100) / 100) * burst.spread * 3.1;
    s.alive = true;
    s.x = burst.x;
    s.y = burst.y;
    s.z = burst.z;
    s.vx = Math.cos(a) * spd;
    s.vy = 3.2 + ((i * 41) % 100) / 14;
    s.vz = Math.sin(a) * spd;
    s.age = 0;
    s.life = 0.38 + ((i * 29) % 100) / 180;
    s.scale = 0.75 + ((i * 19) % 100) / 140;
    if (burst.colorTag === 'gold') {
      s.r = 1.0; s.g = 0.85; s.b = 0.32;
    } else if (burst.colorTag === 'crimson') {
      s.r = 1.0; s.g = 0.18; s.b = 0.30;
    } else {
      s.r = 0.32; s.g = 1.0; s.b = 0.22;
    }
  }
}

function getLatestActiveCascade() {
  if (liveCast && liveCast.subPhase !== 'done') return liveCast;
  let latest = null;
  for (const st of activeCascades) {
    if (st && st.subPhase !== 'done') latest = st;
  }
  return latest;
}

/**
 * Updates all pooled Three.js meshes, GLSL uniforms, Seraph pose hooks, lights & sparks.
 */
export function updateVisuals(THREE, visualsOrCtx, state, dt = FIXED_DT, bossModelOverride = null) {
  const visuals = visualsOrCtx?.root ? visualsOrCtx : visualsOrCtx?.visuals;
  if (!visuals) return;

  const activeState =
    state?.skybeam ||
    state?.custom?.skybeam ||
    state?.activeAttack?.custom?.skybeam ||
    state?.boss?.activeAttack?.custom?.skybeam ||
    (state && Array.isArray(state.candlesticks) ? state : null) ||
    getLatestActiveCascade();

  // Interrupted, or Jett has moved on: nobody steps this cast any more, so what still stands on the floor sinks away here.
  const bossView = state?.boss || null;
  if (activeState && bossView && activeState.subPhase !== 'done' && bossView.activeAttack?.attackId !== 'p2_stock_skybeam') {
    activeState.hitCtx = null;
    if (activeState.subPhase !== 'halted' && activeState.subPhase !== 'cascade_only') {
      triggerCircuitBreaker(activeState, {});
      activeState.subPhase = 'halted';
    }
    stepSkybeamSim(activeState, {}, Number.isFinite(dt) ? dt : FIXED_DT);
  }

  if (
    !activeState ||
    !Array.isArray(activeState.candlesticks) ||
    !Array.isArray(activeState.splitRays) ||
    !Array.isArray(activeState.scorchPoints) ||
    !Array.isArray(activeState.pendingBursts) ||
    activeState.subPhase === 'done'
  ) {
    visuals.root.visible = false;
    if (visuals.beamLight) visuals.beamLight.intensity = 0;
    if (visuals.candleLight) visuals.candleLight.intensity = 0;
    return;
  }

  const resolvedBossModel =
    (bossModelOverride && (bossModelOverride.anchors || bossModelOverride.sockets || bossModelOverride.setWingFormation))
      ? bossModelOverride
      : (bossModelOverride?.bossModel || visualsOrCtx?.bossModel || visuals.bossModel);
  const bossModel = resolvedBossModel;
  if (bossModel && activeState.subPhase !== 'cascade_only') {
    applyPoseToSeraphModel(bossModel, activeState);
  }

  visuals.root.visible = true;
  const { dummy, vStart, vEnd, vDir, vUp, vAnchor, qRot, cTmp } = visuals.scratch;

  // 0) Skyward Halberd Satellite Uplink Laser (anchored tightly to @22 model-p2.js halberdTip!)
  const showUplink = activeState.uplinkIntensity > 0.03;
  visuals.uplinkBeam.visible = showUplink;
  if (showUplink) {
    const tipAnchor = bossModel?.anchors?.halberdTip || bossModel?.sockets?.halberdTip;
    if (tipAnchor && typeof tipAnchor.getWorldPosition === 'function') {
      tipAnchor.getWorldPosition(vAnchor);
      vAnchor.y -= 0.18; // seat cleanly into wafer-halberd apex with zero air gap!
      visuals.uplinkBeam.position.copy(vAnchor);
    } else {
      visuals.uplinkBeam.position.set(
        activeState.bossX + Math.sin(activeState.bossYaw) * 0.75,
        activeState.bossY + 2.15 + (activeState.poseHint?.hoverBoostY || 0),
        activeState.bossZ + Math.cos(activeState.bossYaw) * 0.75
      );
    }
    visuals.uplinkMat.uniforms.uTime.value = -activeState.elapsed * 1.4; // flows UPWARD into orbit!
    visuals.shownUplink = (visuals.shownUplink ?? 0) + (activeState.uplinkIntensity - (visuals.shownUplink ?? 0)) * 0.18;
    visuals.uplinkMat.uniforms.uIntensity.value = visuals.shownUplink;
    visuals.uplinkMat.uniforms.uSplitFlash.value += (Math.max(activeState.splitFlash, activeState.holdRatio * 0.65) - visuals.uplinkMat.uniforms.uSplitFlash.value) * 0.2;
  }

  // 1) Holographic $VRDT Orbital Ground Reticle
  const showReticle = activeState.subPhase === 'windup' || activeState.subPhase === 'hold'
    || activeState.subPhase === 'lock_commit' || activeState.subPhase === 'beam_sweep';
  visuals.reticleMesh.visible = showReticle;
  if (showReticle) {
    visuals.reticleMesh.position.set(activeState.beamX, 0.04, activeState.beamZ);
    const scale = activeState.subPhase === 'beam_sweep' ? 0.82 : 1.0 + activeState.holdRatio * 0.2;
    visuals.reticleMesh.scale.set(scale, 1, scale);
    visuals.reticleMat.uniforms.uTime.value = activeState.elapsed;
    visuals.reticleMat.uniforms.uCharge.value = Math.max(0.18, activeState.holdRatio);
    visuals.reticleMat.uniforms.uLockFlash.value = activeState.lockFlash;
    visuals.reticleShown = (visuals.reticleShown ?? 0.96) + ((activeState.subPhase === 'beam_sweep' ? 0.55 : 0.96) - (visuals.reticleShown ?? 0.96)) * 0.16;
    visuals.reticleMat.uniforms.uOpacity.value = visuals.reticleShown;
  }

  // 2) Main Sky-Piercing Orbital Beam (tapers cleanly during 10:1 Split so $10T Candlestick shines!)
  const showBeam = activeState.beamActive && activeState.beamIntensity > 0.02;
  visuals.beamGroup.visible = showBeam;
  if (showBeam) {
    visuals.beamGroup.position.set(activeState.beamX, 0, activeState.beamZ);
    const splitTaper = activeState.subPhase === 'stock_split' ? 0.58 : 1.0;
    const radiusScale = (0.86 + activeState.tier.tier * 0.10) * splitTaper;
    visuals.beamGroup.scale.set(radiusScale, 1, radiusScale);
    visuals.coreMat.uniforms.uTime.value = activeState.elapsed;
    // The beam swells and thins over several pictures instead of stepping (1.0 -> 1.5 -> 1.15 at the split)
    const easeK = 1 - Math.exp(-(Number.isFinite(dt) ? dt : FIXED_DT) * 11);
    visuals.shownBeam = (visuals.shownBeam ?? 0) + (activeState.beamIntensity - (visuals.shownBeam ?? 0)) * easeK;
    visuals.shownSplit = (visuals.shownSplit ?? 0) + (activeState.splitFlash - (visuals.shownSplit ?? 0)) * easeK;
    visuals.coreMat.uniforms.uIntensity.value = visuals.shownBeam;
    visuals.coreMat.uniforms.uSplitFlash.value = visuals.shownSplit;
    visuals.outerMat.uniforms.uTime.value = activeState.elapsed;
    visuals.outerMat.uniforms.uIntensity.value = visuals.shownBeam;
    visuals.outerMat.uniforms.uSplitFlash.value = visuals.shownSplit;
    visuals.coronaMat.uniforms.uProgress.value = (activeState.elapsed * 1.4) % 1.0;
    visuals.coronaMat.uniforms.uIsGold.value = visuals.shownSplit;

    visuals.beamLight.position.set(activeState.beamX, 2.4, activeState.beamZ);
    visuals.beamLight.intensity = 16.0 * visuals.shownBeam;
    visuals.beamLight.color.setHex(0x4cff1a).lerp(cTmp.setHex(0xffe066), clamp(visuals.shownSplit, 0, 1));
  } else {
    visuals.shownBeam = 0;
    visuals.beamLight.intensity = showReticle ? 3.5 + activeState.lockFlash * 8.5 : 0;
    visuals.beamLight.position.set(activeState.beamX, 1.5, activeState.beamZ);
  }

  // 3) Hovering Orbital Prism Focal Node + Instanced 10:1 Split Sub-Beams (3 draw calls total!)
  const inSplit = activeState.subPhase === 'stock_split' && activeState.splitRays.length > 0;
  // Solid, so it can't fade: it grows out of nothing and shrinks back into it.
  visuals.prismIn = (visuals.prismIn ?? 0) + ((inSplit ? 1 : 0) - (visuals.prismIn ?? 0)) * 0.2;
  visuals.prismNode.visible = visuals.prismIn > 0.03;
  if (!inSplit) visuals.prismNode.scale.setScalar(Math.max(0.001, visuals.prismIn));
  if (inSplit) {
    visuals.prismNode.position.set(activeState.splitOriginX, SKYBEAM_TUNING.prismSplitterY, activeState.splitOriginZ);
    visuals.prismCore.rotation.y = activeState.elapsed * 4.4;
    visuals.prismCore.rotation.x = Math.sin(activeState.elapsed * 3.0) * 0.35;
    visuals.prismGyro.rotation.z = -activeState.elapsed * 5.2;
    visuals.prismGyro.rotation.x = Math.PI * 0.5 + Math.sin(activeState.elapsed * 2.4) * 0.25;
    visuals.prismNode.scale.setScalar((1.0 + (visuals.shownSplit ?? 0) * 0.8) * Math.max(0.001, visuals.prismIn));
  }

  let activeSplitBeams = 0;
  let activeSplitPreviews = 0;
  if (inSplit) {
    for (let i = 0; i < Math.min(4, activeState.splitRays.length); i++) {
      const ray = activeState.splitRays[i];
      if (!ray) continue;
      if (ray.previewAlpha > 0.02) {
        dummy.position.set(activeState.splitOriginX, 0.05, activeState.splitOriginZ);
        dummy.rotation.set(0, ray.angle, 0);
        dummy.scale.set(SKYBEAM_TUNING.splitBeamWidth * 0.65, 1, ray.maxLength);
        dummy.updateMatrix();
        visuals.splitPreviewsInst.setMatrixAt(activeSplitPreviews++, dummy.matrix);
      }
      if (ray.active) {
        vStart.set(activeState.splitOriginX, SKYBEAM_TUNING.prismSplitterY, activeState.splitOriginZ);
        vEnd.set(
          activeState.splitOriginX + ray.dirX * ray.length,
          0.05,
          activeState.splitOriginZ + ray.dirZ * ray.length
        );
        vDir.subVectors(vEnd, vStart);
        const dist = vDir.length();
        if (dist > 0.01) {
          dummy.position.copy(vStart);
          qRot.setFromUnitVectors(vUp, vDir.multiplyScalar(1 / dist));
          dummy.quaternion.copy(qRot);
          dummy.scale.set(1.0, dist, 1.0);
          dummy.updateMatrix();
          visuals.splitBeamsInst.setMatrixAt(activeSplitBeams, dummy.matrix);

          dummy.position.set(vEnd.x, 0.05, vEnd.z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.setScalar(1.0);
          dummy.updateMatrix();
          visuals.splitTipsInst.setMatrixAt(activeSplitBeams, dummy.matrix);
          activeSplitBeams++;
        }
      }
    }
  }
  visuals.splitPreviewsInst.count = activeSplitPreviews;
  visuals.splitBeamsInst.count = activeSplitBeams;
  visuals.splitTipsInst.count = activeSplitBeams;
  if (activeSplitPreviews > 0) visuals.splitPreviewsInst.instanceMatrix.needsUpdate = true;
  if (activeSplitBeams > 0) {
    visuals.splitBeamsInst.instanceMatrix.needsUpdate = true;
    visuals.splitTipsInst.instanceMatrix.needsUpdate = true;
  }

  // 4) Instanced 5x 3D Financial Candlestick Monoliths ($2T .. $10T!) — 4 draw calls total!
  visuals.candleBodyMat.uniforms.uTime.value = activeState.elapsed;
  let activeCandles = 0;
  let activeShocks = 0;
  let brightestCandle = null;

  for (let i = 0; i < visuals.candleSprites.length; i++) {
    const spSlot = visuals.candleSprites[i];
    const c = activeState.candlesticks[i];
    if (!c || c.state === 'done') {
      spSlot.sprite.visible = false;
      continue;
    }

    // Swells into the eruption and dies out of it, instead of switching with the state.
    const erupts = c.state === 'erupting';
    const viewStep = (Number.isFinite(dt) ? dt : FIXED_DT);
    c.viewErupt = clamp((c.viewErupt ?? 0) + (erupts ? viewStep * 11 : -viewStep * 3), 0, 1);
    const width = c.radius * (0.62 + 0.16 * c.viewErupt);
    const bodyH = Math.max(0.15, c.currentHeight * 0.76);
    const lowerWickH = Math.max(0.1, c.currentHeight * 0.10);
    const totalWickH = Math.max(0.35, c.currentHeight * 1.18);

    // Body instance
    dummy.position.set(c.x, lowerWickH, c.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(width, bodyH, width);
    dummy.updateMatrix();
    visuals.candleBodiesInst.setMatrixAt(activeCandles, dummy.matrix);

    const sOff = activeCandles * 4;
    c.viewCharge = (c.viewCharge ?? 0) + ((c.state === 'telegraph' ? c.chargeProgress : (erupts ? 1.0 : 0.15)) - (c.viewCharge ?? 0)) * Math.min(1, viewStep * 10);
    visuals.candleStateArr[sOff] = c.viewCharge;
    visuals.candleStateArr[sOff + 1] = c.viewErupt * (1.0 - (erupts ? c.eruptProgress : 1) * 0.35);
    visuals.candleStateArr[sOff + 2] = c.state === 'halted' ? 1.0 : 0.0;
    visuals.candleStateArr[sOff + 3] = c.isClimax ? 1.0 : 0.0;

    // Wick instance
    dummy.position.set(c.x, 0.02, c.z);
    dummy.scale.set(1, totalWickH, 1);
    dummy.updateMatrix();
    visuals.candleWicksInst.setMatrixAt(activeCandles, dummy.matrix);

    // Base socket instance
    dummy.position.set(c.x, 0.03, c.z);
    dummy.scale.setScalar(c.radius);
    dummy.updateMatrix();
    visuals.candleSocketsInst.setMatrixAt(activeCandles, dummy.matrix);
    activeCandles++;

    // Expanding ground shock-ring instance
    if ((c.state === 'erupting' || c.state === 'cooling') && c.shockRingProgress > 0 && c.shockRingProgress < 0.98) {
      const ringRadius = c.isClimax ? SKYBEAM_TUNING.climaxShockRingOuter : c.radius * 1.85;
      dummy.position.set(c.x, 0.06, c.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(ringRadius);
      dummy.updateMatrix();
      visuals.candleShocksInst.setMatrixAt(activeShocks, dummy.matrix);
      visuals.shockStateArr[activeShocks * 2] = c.shockRingProgress;
      visuals.shockStateArr[activeShocks * 2 + 1] = c.isClimax ? 1.0 : 0.0;
      activeShocks++;
    }

    // Floating $2T..$10T price tag sprite above upper wick
    if (spSlot.cachedLabel !== c.label) {
      spSlot.cachedLabel = c.label;
      const tex = visuals.getSpriteTex(c.label, c.isClimax);
      if (tex) {
        spSlot.spriteMat.map = tex;
        spSlot.spriteMat.needsUpdate = true;
      }
    }
    spSlot.sprite.visible = c.state !== 'halted';
    spSlot.sprite.position.set(c.x, totalWickH + 0.72, c.z);
    const spScale = c.isClimax ? 1.25 : 0.95;
    spSlot.sprite.scale.set(2.3 * spScale, 0.86 * spScale, 1);

    if (c.state === 'erupting') brightestCandle = c;
  }

  visuals.candleBodiesInst.count = activeCandles;
  visuals.candleWicksInst.count = activeCandles;
  visuals.candleSocketsInst.count = activeCandles;
  visuals.candleShocksInst.count = activeShocks;
  if (activeCandles > 0) {
    visuals.candleBodiesInst.instanceMatrix.needsUpdate = true;
    visuals.candleStateAttr.needsUpdate = true;
    visuals.candleWicksInst.instanceMatrix.needsUpdate = true;
    visuals.candleSocketsInst.instanceMatrix.needsUpdate = true;
  }
  if (activeShocks > 0) {
    visuals.candleShocksInst.instanceMatrix.needsUpdate = true;
    visuals.shockStateAttr.needsUpdate = true;
  }

  // 4b) 3D Exponential Bullish Trendline Conduit linking consecutive active candlesticks!
  let activeTrendSegs = 0;
  let anyHaltedTrend = false;
  for (let i = 0; i < activeState.candlesticks.length - 1; i++) {
    const cA = activeState.candlesticks[i];
    const cB = activeState.candlesticks[i + 1];
    if (!cA || !cB || cA.state === 'done' || cB.state === 'done') continue;
    if (cA.state === 'halted' || cB.state === 'halted') anyHaltedTrend = true;
    vStart.set(cA.x, Math.max(0.35, cA.currentHeight * 0.88), cA.z);
    vEnd.set(cB.x, Math.max(0.35, cB.currentHeight * 0.88), cB.z);
    vDir.subVectors(vEnd, vStart);
    const segLen = vDir.length();
    if (segLen > 0.15) {
      dummy.position.copy(vStart);
      qRot.setFromUnitVectors(vUp, vDir.multiplyScalar(1 / segLen));
      dummy.quaternion.copy(qRot);
      const pulse = (cB.state === 'telegraph' || cB.state === 'erupting') ? 1.55 : 0.9;
      dummy.scale.set(pulse, segLen, pulse);
      dummy.updateMatrix();
      visuals.trendlineInst.setMatrixAt(activeTrendSegs++, dummy.matrix);
    }
  }
  visuals.trendMat.color.setHex(anyHaltedTrend ? 0xff2a4b : (activeState.isAfterHoursSurge ? 0xfff08a : 0xffdc55));
  visuals.trendlineInst.count = activeTrendSegs;
  if (activeTrendSegs > 0) visuals.trendlineInst.instanceMatrix.needsUpdate = true;

  if (brightestCandle) {
    visuals.candleLight.position.set(brightestCandle.x, Math.min(4.5, brightestCandle.currentHeight * 0.5), brightestCandle.z);
    visuals.candleLight.color.setHex(brightestCandle.isClimax ? 0xffd84a : 0x4cff1a);
    visuals.candleLight.intensity = brightestCandle.isClimax ? 18.0 : 11.5;
  } else {
    visuals.candleLight.intensity = Math.max(0, visuals.candleLight.intensity - dt * 32.0);
  }

  // 5) Scorch Track InstancedMesh
  const scorchCount = Math.min(activeState.scorchPoints.length, SKYBEAM_TUNING.maxScorchPoints);
  visuals.scorchInst.count = scorchCount;
  for (let i = 0; i < scorchCount; i++) {
    const sp = activeState.scorchPoints[i];
    const fade = clamp(1.0 - sp.age / 4.2, 0.05, 1.0);
    // Its own number, not its place in the list: the list moves up when the oldest one goes, and all others would jump.
    const own = sp.id ?? i;
    dummy.position.set(sp.x, 0.02 + (own % 24) * 0.0005, sp.z);
    dummy.rotation.set(0, own * 0.7, 0);
    dummy.scale.setScalar(sp.intensity * (0.65 + 0.35 * fade) * clamp((4.2 - sp.age) * 2.5, 0.001, 1) * clamp(sp.age * 10 + 0.2, 0, 1));
    dummy.updateMatrix();
    visuals.scorchInst.setMatrixAt(i, dummy.matrix);
  }
  visuals.scorchInst.instanceMatrix.needsUpdate = true;

  // 6) Pooled Molten Silicon Sparks InstancedMesh
  while (activeState.pendingBursts.length > 0) {
    spawnVisualSparks(visuals, activeState.pendingBursts.pop());
  }
  let activeSparks = 0;
  for (let i = 0; i < visuals.sparks.length; i++) {
    const s = visuals.sparks[i];
    if (!s.alive) continue;
    s.age += dt;
    if (s.age >= s.life) {
      s.alive = false;
      continue;
    }
    s.vy -= 14.5 * dt;
    s.x += s.vx * dt;
    s.y = Math.max(0.05, s.y + s.vy * dt);
    s.z += s.vz * dt;
    const t = 1.0 - s.age / s.life;
    dummy.position.set(s.x, s.y, s.z);
    dummy.rotation.set(s.age * 9.0, s.age * 13.0, 0);
    dummy.scale.setScalar(s.scale * t);
    dummy.updateMatrix();
    visuals.sparkInst.setMatrixAt(activeSparks, dummy.matrix);
    cTmp.setRGB(s.r * 1.5, s.g * 1.5, s.b * 1.5);
    visuals.sparkInst.setColorAt(activeSparks, cTmp);
    activeSparks++;
  }
  visuals.sparkInst.count = activeSparks;
  visuals.sparkInst.instanceMatrix.needsUpdate = true;
  if (visuals.sparkInst.instanceColor) {
    visuals.sparkInst.instanceColor.needsUpdate = true;
  }
}

export function disposeVisuals(visuals) {
  if (!visuals) return;
  if (visuals.scene && typeof visuals.scene === 'object' && visualsByScene.get(visuals.scene) === visuals) {
    visualsByScene.delete(visuals.scene);
  }
  if (visuals.root && visuals.root.parent) {
    visuals.root.parent.remove(visuals.root);
  }
  for (let i = 0; i < visuals.disposables.length; i++) {
    const d = visuals.disposables[i];
    if (d && typeof d.dispose === 'function') d.dispose();
  }
  visuals.disposables.length = 0;
}

// ============================================================================
// 4. CANONICAL ATTACK DEFINITION EXPORT (@38 Registry + @11 Contract + @19 Boss)
// ============================================================================

function getOrInitState(ctx) {
  if (!ctx.scratch) ctx.scratch = {};
  if (!ctx.scratch.skybeam) {
    const targetInfo = getTargetPos(ctx);
    ctx.scratch.skybeam = createSkybeamState(ctx.boss, targetInfo?.ref || null);
  }
  return ctx.scratch.skybeam;
}

function startWindupHook(ctx) {
  const targetInfo = getTargetPos(ctx);
  const state = createSkybeamState(ctx.boss, targetInfo?.ref || null);
  if (!ctx.scratch) ctx.scratch = {};
  ctx.scratch.skybeam = state;
  liveCast = state;
  ctx.setPoseHint?.(state.poseHint);
  ctx.emitSfx?.('p2_11_skybeam_lock', {
    pos: { x: state.beamX, y: 1.5, z: state.beamZ },
    volume: 0.85,
  });
  ctx.emitVfx?.('skybeam_windup', {
    x: state.beamX,
    z: state.beamZ,
    radius: SKYBEAM_TUNING.beamInitialBlastRadius,
  });
  return state;
}

function scheduleGameEngineSequence(state, ctx) {
  // When invoked via GameEngine._materializeBossAttackActive (single-shot onActive with hitDelaySec/detonateDelay),
  // schedule the complete multi-stage orbital sweep + 10:1 prism split beams + exponential candlestick hazards!
  const targetRef = getTargetPos(ctx)?.ref;
  const tvx = Number(targetRef?.vx ?? 0);
  const tvz = Number(targetRef?.vz ?? 0);
  const tier = state.tier;
  const sweepSec = tier.sweepSec;
  const maxCandles = tier.candlestickCount;
  const splitTime = sweepSec + tier.splitTellSec;

  // Lead path across floor along employee velocity (clamped inside marble arena)
  const leadScale = 0.55;
  const sweepEnd = clampToArena(
    state.beamX + clamp(tvx * sweepSec * leadScale, -7.5, 7.5),
    state.beamZ + clamp(tvz * sweepSec * leadScale, -7.5, 7.5)
  );

  // 1) 2-3 sustained orbital beam tracking pulses along the sweep
  const tickCount = tier.tier + 1;
  for (let i = 1; i <= tickCount; i++) {
    const frac = i / (tickCount + 0.35);
    const px = lerp(state.beamX, sweepEnd.x, frac);
    const pz = lerp(state.beamZ, sweepEnd.z, frac);
    ctx.spawnHitbox?.({
      shape: HITBOX_SHAPE.CYLINDER,
      x: px,
      y: 0,
      z: pz,
      radius: SKYBEAM_TUNING.beamSustainedRadius,
      height: 16.0,
      damage: Math.round(SKYBEAM_TUNING.beamTickDamage * tier.damageMult),
      poiseDamage: SKYBEAM_TUNING.beamTickPoise,
      staminaDamage: SKYBEAM_TUNING.beamTickStamina,
      damageType: DAMAGE_TYPE.SILICON_ENERGY,
      hitDelaySec: Number((sweepSec * frac).toFixed(3)),
      durationSec: 0.16,
    });
  }

  // 2) 10-for-1 Stock Split diverging prism beams (origin at sweepEnd, open inward wedge toward Mercer!)
  const prevX = state.beamX;
  const prevZ = state.beamZ;
  state.beamX = sweepEnd.x;
  state.beamZ = sweepEnd.z;
  buildSplitRays(state, ctx.boss);
  state.beamX = prevX;
  state.beamZ = prevZ;

  for (let i = 0; i < state.splitRays.length; i++) {
    const r = state.splitRays[i];
    ctx.spawnHitbox?.({
      shape: HITBOX_SHAPE.BEAM,
      x: state.splitOriginX,
      y: 0,
      z: state.splitOriginZ,
      yaw: r.angle,
      length: r.maxLength,
      width: SKYBEAM_TUNING.splitBeamWidth,
      damage: Math.round(SKYBEAM_TUNING.splitBeamDamage * tier.damageMult),
      poiseDamage: SKYBEAM_TUNING.splitBeamPoise,
      staminaDamage: SKYBEAM_TUNING.splitBeamStamina,
      damageType: DAMAGE_TYPE.SILICON_ENERGY,
      hitDelaySec: Number(splitTime.toFixed(3)),
      durationSec: tier.splitActiveSec * 0.72,
    });
  }

  // 3) 3-5 Exponential Green Candlestick Hazards along the beam path (0.48-0.62s soulslike beat gaps!)
  for (let i = 0; i < maxCandles; i++) {
    const frac = maxCandles <= 1 ? 1 : i / (maxCandles - 1);
    const cx = lerp(state.beamX, sweepEnd.x, frac);
    const cz = lerp(state.beamZ, sweepEnd.z, frac);
    const specIdx = maxCandles === 5
      ? i
      : Math.min(SKYBEAM_TUNING.candlestickSpecs.length - 1, Math.round(frac * (maxCandles === 3 ? 2 : 3)));
    const spec = SKYBEAM_TUNING.candlestickSpecs[specIdx];
    const detDelay = Number((sweepSec + spec.delayAfterSplit + SKYBEAM_TUNING.candlestickTelegraphSec).toFixed(3));
    const isClimax = i === maxCandles - 1 && tier.climaxShockRing;

    ctx.spawnHazard?.({
      kind: isClimax ? 'stock_candlestick_10t' : 'stock_candlestick_pillar',
      x: cx,
      z: cz,
      radius: spec.radius,
      damage: Math.round(spec.damage * tier.damageMult),
      detonateDamage: Math.round(spec.damage * tier.damageMult),
      poiseDamage: spec.poise,
      staminaDamage: spec.stamina,
      detonateDelay: detDelay,
      detonateAt: detDelay,
      activeDuration: SKYBEAM_TUNING.candlestickEruptActiveSec,
      duration: detDelay + SKYBEAM_TUNING.candlestickEruptActiveSec,
      color: isClimax ? '#E6B84C' : '#4CFF1A',
      visualTag: isClimax ? 'candlestick_10t' : 'candlestick_green',
    });

    if (isClimax) {
      ctx.spawnHitbox?.({
        shape: HITBOX_SHAPE.RING,
        x: cx,
        y: 0,
        z: cz,
        innerRadius: SKYBEAM_TUNING.climaxShockRingInner,
        outerRadius: SKYBEAM_TUNING.climaxShockRingOuter,
        radius: SKYBEAM_TUNING.climaxShockRingOuter,
        damage: Math.round(SKYBEAM_TUNING.climaxShockRingDamage * tier.damageMult),
        poiseDamage: SKYBEAM_TUNING.climaxShockRingPoise,
        staminaDamage: 34,
        damageType: DAMAGE_TYPE.SHOCKWAVE,
        hitDelaySec: Number((detDelay + SKYBEAM_TUNING.climaxShockRingDelaySec).toFixed(3)),
        durationSec: 0.18,
      });
    }
  }
}

function enterActiveHook(ctx) {
  const state = getOrInitState(ctx);
  if (isEngineCall(ctx)) {
    takeEngineCall(state, ctx);
    if (state.subPhase !== 'windup' && state.subPhase !== 'hold' && state.subPhase !== 'lock_commit') return state;
  }
  if (state.subPhase === 'windup' || state.subPhase === 'hold' || state.subPhase === 'lock_commit') {
    const held = Math.min(
      SKYBEAM_TUNING.holdMaxSec,
      Number(ctx.input?.holdDuration ?? ctx.delayHeldSec ?? state.holdDuration ?? 0)
    );
    state.holdDuration = held;
    state.holdRatio = clamp(held / SKYBEAM_TUNING.holdMaxSec, 0, 1);
    state.tier = resolveTier(state.holdRatio);
    state.subPhase = 'lock_commit';
    state.subElapsed = SKYBEAM_TUNING.lockCommitSec;
    stepSkybeamSim(state, ctx, 0);

    // Prevent GameEngine from double-spawning declarative hitboxes[] on top of dynamic orbital hitboxes!
    if (ctx.boss?.activeAttack?.spawnedHitboxIdx && typeof ctx.boss.activeAttack.spawnedHitboxIdx.add === 'function') {
      for (let i = 0; i < attack.hitboxes.length; i++) {
        ctx.boss.activeAttack.spawnedHitboxIdx.add(i);
      }
    }

    // Sync active/recovery duration on activeAttack if caller uses GameEngine's timer
    if (ctx.boss?.activeAttack) {
      ctx.boss.activeAttack.activeSec = state.tier.sweepSec + state.tier.splitTellSec + state.tier.splitActiveSec;
      ctx.boss.activeAttack.recoverySec = state.tier.recoverySec;
    }

    // If invoked by GameEngine._materializeBossAttackActive (single-shot onActive), schedule delayed full sequence!
    if (typeof ctx.wasEmitted === 'function' && !state.gameEngineScheduled) {
      state.gameEngineScheduled = true;
      scheduleGameEngineSequence(state, ctx);
    }
  }
  return state;
}

function enterRecoveryHook(ctx) {
  const state = getOrInitState(ctx);
  if (state.subPhase !== 'recovery' && state.subPhase !== 'cascade_only' && state.subPhase !== 'halted' && state.subPhase !== 'done') {
    state.subPhase = 'recovery';
    state.subElapsed = 0;
    state.beamActive = false;
    state.beamIntensity = 0;
    state.uplinkIntensity = 0;
    if (state.candlesticks.some((c) => c.state !== 'done')) {
      if (!state.cascadeStarted) {
        state.cascadeStarted = true;
        state.cascadeElapsed = 0;
      }
      activeCascades.add(state);
    }
  }
}

export const attack = {
  id: 'p2_stock_skybeam',
  slug: 'attack-11-stock-skybeam',
  index: 11,
  name: 'Stock-Split Sky-Beam ("$10T")',
  shortName: '$10T Sky-Beam',
  phase: 2,
  // LOCKED Canonical Slot per @3 Charter + @38 P2Registry + @95 QA!
  slot: ATTACK_SLOTS.DEPLOY_HOLD,
  charterSlot: 'slot4_hold',
  legacySlot: 'RANGED_HOLD',
  buttonGroup: 'DEPLOY',
  gesture: 'HOLD',
  kbm: 'Hold E',
  gamepad: 'Hold Y',
  category: 'ranged',
  family: 'orbital_beam',
  shortDesc: 'Hold to climb $4.2T→$10T, steer orbital sky-beam, split 10:1 & detonate green candlesticks.',

  // Canonical @6 Spec-Law Frame Data (and @19 BossController aliases!)
  windupSec: SKYBEAM_TUNING.baseWindupSec + SKYBEAM_TUNING.lockCommitSec, // 0.56s (snipes 0.85s flask heal!)
  activeSec: SKYBEAM_TUNING.tiers[0].sweepSec + SKYBEAM_TUNING.tiers[0].splitTellSec + SKYBEAM_TUNING.tiers[0].splitActiveSec,
  recoverySec: SKYBEAM_TUNING.tiers[1].recoverySec, // 0.92s fair punish opening
  cooldownSec: SKYBEAM_TUNING.cooldownSec,
  windup: SKYBEAM_TUNING.baseWindupSec + SKYBEAM_TUNING.lockCommitSec,
  active: SKYBEAM_TUNING.tiers[0].sweepSec + SKYBEAM_TUNING.tiers[0].splitTellSec + SKYBEAM_TUNING.tiers[0].splitActiveSec,
  recovery: SKYBEAM_TUNING.tiers[1].recoverySec,
  cooldown: SKYBEAM_TUNING.cooldownSec,

  ownsHits: true, // the beam, the split rays and the candles hit where they are drawn: no invisible stand-in

  // Damage & resource metadata (strictly within @6 spec!)
  damage: SKYBEAM_TUNING.beamImpactDamage,
  poiseDamage: SKYBEAM_TUNING.beamImpactPoise,
  staminaDamage: SKYBEAM_TUNING.beamImpactStamina,
  heatCost: SKYBEAM_TUNING.baseHeatCost,
  overclockGain: SKYBEAM_TUNING.overclockGainPerHit,
  overclockCost: 0,
  minRange: 4.5,
  maxRange: 22.0,
  range: 22.0,
  radius: SKYBEAM_TUNING.beamInitialBlastRadius,
  arcRad: Math.PI * 2,
  trackingSpeedMult: 0.42,
  hyperArmor: 0.65,
  hasHyperArmor: true,
  canFeint: true,
  isDelayedRollCatch: true,
  isAntiHeal: true,
  isGrab: false,
  isUnblockable: false,
  isUltimate: false,
  maxComboSteps: 1,
  roomDestruction: 0.75,
  hitstopTier: 'heavy',
  hoverAltitudeBonus: SKYBEAM_TUNING.hoverBoostY,

  holdMaxSec: SKYBEAM_TUNING.holdMaxSec,
  holdWindow: {
    minSec: SKYBEAM_TUNING.holdMinSec,
    maxSec: SKYBEAM_TUNING.holdMaxSec,
    trackRateRad: 1.8,
    bonusDamageMult: 1.16,
  },

  worklinkTags: ['sniper', 'anti_heal', 'delayed', 'beam', 'steerable', 'candlesticks', 'room_wrecker'],
  tags: ['sniper', 'anti_heal', 'delayed', 'beam', 'steerable', 'candlesticks', 'room_wrecker'],

  telegraph: {
    shape: TELEGRAPH_SHAPE.CIRCLE,
    radius: SKYBEAM_TUNING.beamInitialBlastRadius,
    color: '#4CFF1A',
    followBoss: false,
    trackTarget: true,
    lockBeforeActiveSec: SKYBEAM_TUNING.lockCommitSec,
  },

  // Declarative baseline hitboxes for headless auditors & fallback resolvers
  hitboxes: [
    {
      shape: HITBOX_SHAPE.CYLINDER,
      radius: SKYBEAM_TUNING.beamInitialBlastRadius,
      height: 16.0,
      offsetForward: 8.5,
      damage: SKYBEAM_TUNING.beamImpactDamage,
      staminaDamage: SKYBEAM_TUNING.beamImpactStamina,
      poiseDamage: SKYBEAM_TUNING.beamImpactPoise,
      knockback: 7.2,
      damageType: DAMAGE_TYPE.SILICON_ENERGY,
      unblockable: false,
      destroysProps: true,
      hitDelaySec: 0,
      durationSec: 0.22,
    },
    {
      shape: HITBOX_SHAPE.CYLINDER,
      radius: 2.35,
      height: 13.4,
      offsetForward: 10.0,
      damage: SKYBEAM_TUNING.candlestickSpecs[4].damage,
      staminaDamage: SKYBEAM_TUNING.candlestickSpecs[4].stamina,
      poiseDamage: SKYBEAM_TUNING.candlestickSpecs[4].poise,
      knockback: 9.5,
      damageType: DAMAGE_TYPE.SILICON_ENERGY,
      unblockable: false,
      destroysProps: true,
      hitDelaySec: 0.56,
      durationSec: 0.24,
    },
  ],

  animId: 'p2_stock_skybeam',
  anim: 'p2_stock_skybeam',
  voiceKey: 'boss_p2_11_skybeam',
  sfxWindup: 'p2_11_skybeam_lock',
  sfxActive: 'p2_11_skybeam_strike',
  sfxImpact: 'p2_11_skybeam_strike',

  aiMeta: {
    isDelayed: true,
    isHoldable: true,
    isAntiHeal: true,
    isUnblockable: false,
    isParryable: false,
    preferredCounter: 'sprint_lateral_then_rush_inward',
    worklinkTips: {
      spam: "He's calling the $10T sky-beam again — sprint SIDEWAYS, then rush IN through the split gap!",
      delay: 'Watch the floor valuation ring — he holds the reticle to bait early rolls!',
      healPunish: "Don't sip espresso in the open — that orbital satellite locks straight onto flasks!",
      feinted: "Wait — he dropped a $4.2T flash split early?! That wasn't in the VOD!",
      circuitBreaker: 'POISE BREAK! Market Halt — all his candlesticks just fizzled!',
    },
    bossQuips: {
      cast: [
        'Raising guidance to ten trillion.',
        'Ten-for-one stock split — effective immediately.',
        'Market open.',
      ],
      split: [
        'Ten-for-one split! Look at those fundamentals!',
        'Shareholder value, delivered from orbit.',
      ],
      healIntercept: [
        'Guidance cut — no coffee breaks!',
        'Denied on the earnings call.',
      ],
      circuitBreaker: [
        '...Temporary market volatility.',
      ],
    },
  },

  // ---- @11 / @38 CANONICAL PURE-SIM HOOKS ----
  onWindup: startWindupHook,
  onActive: enterActiveHook,
  onTick(ctx) {
    const state = getOrInitState(ctx);
    if (isEngineCall(ctx)) {
      takeEngineCall(state, ctx);
      return state;
    }
    const dt = Number(ctx.dt ?? FIXED_DT);
    if (ctx.boss?.state === 'ACTIVE' || ctx.boss?.state === 'RECOVERY') {
      // The sweep runs at two steps per frame: one only follows the player's push, the other also follows the opponent.
      // In RECOVERY too, so that the last candle has burnt down before Jett moves on (nothing ticks it after that).
      stepSkybeamSim(state, { ...ctx, target: null, aim: null }, dt);
    }
    stepSkybeamSim(state, ctx, dt);
    ctx.setPoseHint?.(state.poseHint);
    return state;
  },
  onRecovery: enterRecoveryHook,
  onHit(ctx, hitResult) {
    const state = getOrInitState(ctx);
    const targetInfo = getTargetPos(ctx);
    if (hitResult?.isHealIntercept || targetInfo?.isHealing) {
      ctx.shatterTargetFlask?.(SKYBEAM_TUNING.antiHealBlockSec);
      ctx.addCameraTrauma?.(0.5, 4.5);
      ctx.emitVfx?.('skybeam_heal_intercept', {
        x: targetInfo?.x ?? state.beamX,
        z: targetInfo?.z ?? state.beamZ,
        text: 'GUIDANCE CUT!',
      });
    }
  },
  onFeint(ctx) {
    const state = ctx?.scratch?.skybeam;
    if (state) {
      state.subPhase = 'done';
      state.beamActive = false;
      state.uplinkIntensity = 0;
      activeCascades.delete(state);
    }
  },
  onPersistentTick(ctx, dt = FIXED_DT) {
    if (activeCascades.size === 0) return;
    const stepDt = Number(dt ?? ctx?.dt ?? FIXED_DT);
    for (const st of Array.from(activeCascades)) {
      // Only step cascades that aren't currently being stepped by an active attack tick
      if (ctx?.scratch?.skybeam === st && st.subPhase !== 'cascade_only') continue;
      stepSkybeamSim(st, ctx, stepDt);
      if (st.subPhase === 'done') activeCascades.delete(st);
    }
  },
  onStaggerCancel(ctx) {
    const state = ctx?.scratch?.skybeam;
    if (state) triggerCircuitBreaker(state, ctx);
    for (const st of Array.from(activeCascades)) {
      triggerCircuitBreaker(st, ctx);
    }
  },
  onInterrupt(ctx, reason) {
    if (reason === 'stagger' || reason === 'poise_break' || reason === 'dead' || !reason) {
      attack.onStaggerCancel(ctx);
    }
  },

  // ---- @19 BOSS-CONTROLLER HOOK ALIASES ----
  onWindupStart: startWindupHook,
  onWindupTick(ctx, dt) {
    const state = getOrInitState(ctx);
    stepSkybeamSim(state, ctx, Number(dt ?? FIXED_DT));
  },
  onHoldTick(ctx, dt, holdFrac) {
    const state = getOrInitState(ctx);
    if (state.subPhase === 'windup') {
      state.subPhase = 'hold';
      state.subElapsed = 0;
    }
    state.holdDuration = clamp(Number(holdFrac ?? 0), 0, 1) * SKYBEAM_TUNING.holdMaxSec;
    stepSkybeamSim(state, { ...ctx, input: { ...(ctx.input || {}), isHeld: true } }, Number(dt ?? FIXED_DT));
  },
  onActiveStart: enterActiveHook,
  onActiveTick(ctx, dt) {
    const state = getOrInitState(ctx);
    stepSkybeamSim(state, ctx, Number(dt ?? FIXED_DT));
  },
  onRecoveryStart: enterRecoveryHook,

  // ---- OPTIONAL BROWSER THREE.JS VISUALS HOOKS ----
  createVisuals,
  updateVisuals,
  disposeVisuals,
  applyPoseToSeraphModel,

  // ---- DIRECT PURE-SIM EXPORTS FOR HEADLESS TESTS & TUNING ----
  tuning: SKYBEAM_TUNING,
  createState: createSkybeamState,
  stepSim: stepSkybeamSim,
  triggerCircuitBreaker,
  getActiveCascades() { return Array.from(activeCascades); },
  clearActiveCascades() { activeCascades.clear(); },
};

export const attackDef = attack;
export default attack;
