/**
 * Phase 1 Attack 04: HOCKEY-STICK KEYNOTE SLAM ("Exponential Growth")
 * Owner: Session 29 (@attacks1)
 * Slot: slot2 Hold (RMB / RT Hold — ATTACK_SLOTS.HEAVY_HOLD)
 *
 * PURE ES MODULE — ZERO top-level Three.js or DOM imports!
 * Runs identically in headless Node.js balance sims (src/sim/) and in-browser Three.js (via createVisuals).
 *
 * REVERSE-SOULSLIKE DESIGN:
 *  - Silhouette Telegraph: Jett rears back on his executive chair casters, holds up a tiny gray
 *    "OTHER GUYS: 1x" stub bar, and projects an axis-less emerald/gold keynote chart onto the marble.
 *  - Live Hold-to-Delay ("Margit Y-Axis Manipulation") + Curving the Forecast:
 *      * Hold during windup (+0.00..0.65s) to bait panic-rolls & unlock "GUIDANCE RAISED" (twin
 *        flanking comparison columns + boosted apex shatter).
 *      * Steer L/R (WASD / Left Stick) before heading locks (120ms pre-active) to bend the exponential
 *        trajectory along a quadratic floor arc — fair & readable, outplays WorkLink call-learning!
 *  - Two-Beat Soulslike Tempo Trap (tuned to notes/soulslike-combat-spec.md):
 *      * Stage 1 (Flat Baseline: Q1 @ 0.00s, Q2 @ 0.09s, Q3 @ 0.18s): Rapid modest bars force early rolls.
 *      * Inflection Pause (+0.30s hesitation -> Q4 hits at +0.48s, dead-center on post-i-frame recovery!).
 *      * Stage 2 (Skyrocket: Q4 32x -> FY27 64x -> NEXT GEN ∞*): Towering guard-breaking emerald
 *        crystal monoliths surging up to 12m + overhanging Wafer-Gold Trendline Arrowhead anti-heal burst.
 *      * Stage 3 (Lingering Monoliths & PrismVerse Footnote Shatter): Towering Q4/FY27/∞* pillars linger
 *        1.15s as dramatic sightline barricades before glitching wireframe and shattering into "*4x" shards!
 *  - Fair Counterplay: Honest 0.84s chair-recoil "Behold the Numbers!" recovery with slow turn rate (0.35 rad/s)
 *    gives flank-rollers who cut diagonally past Q1-Q3 a real punish window.
 */

import { glide } from './soft.js';
import { FLOOR, floorMark, floorY } from '../../render/floor-order.js';
import {
  ATTACK_SLOTS,
  DAMAGE_TYPE,
  HITBOX_SHAPE,
  TELEGRAPH_SHAPE,
  WORLD,
} from '../../contracts/constants.js';

// ============================================================================
// 1. TUNABLE COMBAT & TIMING CONSTANTS (synced to notes/soulslike-combat-spec.md)
// ============================================================================

export const HOCKEY_STICK_TUNING = {
  // Core frame timings (seconds @ 60Hz)
  windupSec: 0.56,                  // 34f base anticipation (Archetype #2 Delayed Heavy)
  holdMinSec: 0.0,
  holdMaxSec: 0.65,                 // Margit Y-axis manipulation delay window
  guidanceRaisedHoldSec: 0.34,      // Hold >= 0.34s unlocks Multi-Series flanking bars + boosted apex
  lockBeforeActiveSec: 0.12,        // Fair heading & curve lock 120ms prior to Q1 eruption
  releaseFlashLeadSec: 0.10,        // Final 100ms blinding gold snap flash read by fair AI
  activeSec: 1.02,                  // Covers Q1 (0.00s) -> Apex Arrowhead Detonation (0.86s) + follow-through
  recoverySec: 0.84,                // Honest chair-recoil "Behold the Numbers" punish window
  cooldownSec: 4.6,

  // Resources & Hyperarmor
  heatCost: 20,                     // Archetype #3 Multi-Beat heat budget
  overclockGain: 14,
  overclockCost: 0,
  hyperArmorMult: 0.75,

  // Tracking & Steering ("Curving the Forecast")
  trackingSpeedMult: 0.42,          // Slow chair swivel during windup (~1.6 rad/s)
  recoveryTurnMult: 0.10,           // Slow turn lock during recovery (~0.35 rad/s — flankable!)
  maxCurveAngleRad: 0.44,           // ±25 deg quadratic floor curve via A/D or Left Stick
  curveSteerRateRadPerSec: 1.45,
  curveReferenceLength: 15.2,       // Reference arc length for quadratic bend calculation

  // Stage timings (seconds after ACTIVE starts)
  inflectionFlashSec: 0.24,         // "Y-AXIS RESCALED!" golden floor tell (+0.24s before Q4!)
  apexBurstSec: 0.86,               // Overhanging Wafer-Gold Trendline Arrowhead detonation
  apexBurstDist: 15.4,              // Long-range anti-heal snipe point
  apexBurstRadius: 4.3,             // Base detonation radius (meters)
  apexBurstRadiusCharged: 5.1,      // Guidance Raised detonation radius
  apexBurstDamage: 92,              // Anti-heal snipe damage (300-440 HP employee baseline)
  apexBurstStaminaDamage: 56,
  apexBurstPoiseDamage: 52,
  apexBurstKnockback: 9.5,

  // Persistent crystal monoliths (Q4, FY27, NEXT GEN linger & shatter!)
  pillarLingerSec: 1.15,            // Dramatic standing duration after bar eruption
  pillarGlitchLeadSec: 0.24,        // PrismVerse wireframe shatter telegraph before pop
  pillarShatterRadius: 2.75,        // Punishes pillar-hugging / sneaky behind-pillar heals
  pillarShatterDamage: 38,
  pillarShatterStaminaDamage: 22,
  pillarShatterPoiseDamage: 18,
  pillarShatterKnockback: 5.0,

  damageScale: 1.0,
  barHitRim: 0.30,                  // The slabs and sparks a rising bar throws out reach this far past its edge

  // Fair multi-hit damage scaling & single-cast cap (prevents unfair 100-0 one-shots!)
  chargedDamageMult: 1.16,
  multiHitGraceSec: 0.22,
  secondHitScale: 0.45,
  subsequentHitScale: 0.22,
  maxTotalDamagePerCast: 150,       // Matches soulslike-combat-spec Archetype #3 cap
  maxTotalDamageCharged: 170,       // Rewards full Hold-Delay Roll-Catch!

  // Chair recoil physics
  slamRecoilSpeed: -3.2,            // Tactile backward caster slide on Q4 Keynote Slam

  // Zone 3 Elevator Atrium Framed Hockey-Stick Chart Easter Egg Synergy
  posterSynergyRadius: 7.5,         // Cast near West Atrium charts -> bonus "+10% Guidance" zinger!
};

/**
 * The 6 Escalating Exponential Bar Monoliths (Q1 -> Q2 -> Q3 -> [INFLECTION] -> Q4 -> FY27 -> NEXT GEN ∞*).
 * Gap between Q1 (0.00s) and Q4 (0.48s) is 480ms — explicitly engineered to exceed Light/Med roll i-frames
 * (350-400ms) and catch early panic-rollers cleanly in their vulnerable recovery tail!
 */
export const HOCKEY_STICK_BARS = Object.freeze([
  // STAGE 1: Deceptive Flat Baseline (tight corridor, rapid beats)
  Object.freeze({
    index: 0,
    stage: 1,
    id: 'q1',
    label: 'Q1',
    metric: '2x',
    subtitle: 'VERDANT',
    triggerSec: 0.00,
    dist: 2.6,
    width: 1.85,
    depth: 1.35,
    height: 1.55,
    damage: 74,
    staminaDamage: 24,
    poiseDamage: 18,
    knockback: 3.8,
    hitboxDurationSec: 0.14,
    pitchMult: 0.86,
    trauma: 0.10,
    persistsAsHazard: false,
    hasFlankersOnCharge: false,
    isRollCatch: false,
    isApex: false,
  }),
  Object.freeze({
    index: 1,
    stage: 1,
    id: 'q2',
    label: 'Q2',
    metric: '4x',
    subtitle: 'VERDANT',
    triggerSec: 0.09,
    dist: 4.7,
    width: 2.05,
    depth: 1.45,
    height: 2.35,
    damage: 80,
    staminaDamage: 26,
    poiseDamage: 22,
    knockback: 4.4,
    hitboxDurationSec: 0.14,
    pitchMult: 0.96,
    trauma: 0.12,
    persistsAsHazard: false,
    hasFlankersOnCharge: false,
    isRollCatch: false,
    isApex: false,
  }),
  Object.freeze({
    index: 2,
    stage: 1,
    id: 'q3',
    label: 'Q3',
    metric: '8x',
    subtitle: 'VERDANT',
    triggerSec: 0.18,
    dist: 6.9,
    width: 2.25,
    depth: 1.55,
    height: 3.40,
    damage: 88,
    staminaDamage: 28,
    poiseDamage: 26,
    knockback: 5.0,
    hitboxDurationSec: 0.15,
    pitchMult: 1.08,
    trauma: 0.16,
    persistsAsHazard: false,
    hasFlankersOnCharge: false,
    isRollCatch: false,
    isApex: false,
  }),

  // --- +0.30s INFLECTION POINT HESITATION ("Y-AXIS RESCALED!") ---

  // STAGE 2: Exponential Hockey-Stick Skyrocket (colossal widening monoliths!)
  Object.freeze({
    index: 3,
    stage: 2,
    id: 'q4',
    label: 'Q4',
    metric: '32x',
    subtitle: 'VERDANT',
    triggerSec: 0.48,               // +480ms from Q1 -> ROLL-CATCH SWEET SPOT!
    dist: 9.3,
    width: 2.85,
    depth: 1.85,
    height: 5.40,
    damage: 100,
    staminaDamage: 48,
    poiseDamage: 42,
    knockback: 7.4,
    hitboxDurationSec: 0.18,
    pitchMult: 1.24,
    trauma: 0.28,
    persistsAsHazard: true,
    hasFlankersOnCharge: true,
    flankerLateralOffset: 3.05,
    flankerHeightScale: 0.68,
    isRollCatch: true,
    isApex: false,
  }),
  Object.freeze({
    index: 4,
    stage: 2,
    id: 'fy27',
    label: 'FY27',
    metric: '64x',
    subtitle: 'VERDANT',
    triggerSec: 0.59,
    dist: 11.9,
    width: 3.30,
    depth: 2.05,
    height: 7.65,
    damage: 108,
    staminaDamage: 54,
    poiseDamage: 48,
    knockback: 8.4,
    hitboxDurationSec: 0.18,
    pitchMult: 1.42,
    trauma: 0.34,
    persistsAsHazard: true,
    hasFlankersOnCharge: true,
    flankerLateralOffset: 3.55,
    flankerHeightScale: 0.72,
    isRollCatch: true,
    isApex: false,
  }),
  Object.freeze({
    index: 5,
    stage: 2,
    id: 'next_gen',
    label: 'NEXT GEN',
    metric: '∞*',
    subtitle: '*4x PHANTOM-FRAME GEN',
    triggerSec: 0.72,
    dist: 14.6,
    width: 3.80,
    depth: 2.25,
    height: 9.85,                   // Perfectly framed beneath the 14m skylight & inside 1920x1080 lock-on FOV!
    damage: 110,
    staminaDamage: 62,              // Guard-breaks shield turtles!
    poiseDamage: 58,
    knockback: 9.8,
    hitboxDurationSec: 0.20,
    pitchMult: 1.62,
    trauma: 0.44,
    persistsAsHazard: true,
    hasFlankersOnCharge: false,
    isRollCatch: true,
    isApex: true,
  }),
]);

// ============================================================================
// 2. PURE DETERMINISTIC CURVE MATH (SHARED 1:1 BY SIM HITBOXES & THREE.JS VFX)
// ============================================================================

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

/**
 * Computes the exact world XZ point, tangent yaw, and clamped arena position along
 * the curved Hockey-Stick exponential floor trajectory.
 * Convention (locked in src/contracts/constants.js):
 *   forward = (sin(yaw), 0, cos(yaw)), right = (cos(yaw), 0, -sin(yaw)).
 *
 * @param {number} originX
 * @param {number} originZ
 * @param {number} baseYaw
 * @param {number} curveRad - signed bend in [-maxCurveAngleRad, +maxCurveAngleRad]
 * @param {number} dist - forward arc distance in meters
 * @param {number} [lateralExtra=0] - perpendicular offset (for Multi-Series flanking bars)
 * @returns {{ x: number, z: number, yaw: number, curveScale: number, clamped: boolean }}
 */
export function computeHockeyStickPoint(originX, originZ, baseYaw, curveRad, dist, lateralExtra = 0) {
  const L = HOCKEY_STICK_TUNING.curveReferenceLength;
  const u = clamp(dist / L, 0, 1.15);
  const curveScale = Math.tan(clamp(curveRad, -0.65, 0.65)) * L * 0.55;

  const latCurve = curveScale * u * u;
  const dLatDs = (2 * curveScale * u) / L;
  const localTurn = Math.atan(dLatDs);
  const tangentYaw = baseYaw + localTurn;

  const fwdX = Math.sin(baseYaw);
  const fwdZ = Math.cos(baseYaw);
  const rightX = Math.cos(baseYaw);
  const rightZ = -Math.sin(baseYaw);

  // Tangent perpendicular for flanking bars
  const tanRightX = Math.cos(tangentYaw);
  const tanRightZ = -Math.sin(tangentYaw);

  let x = originX + fwdX * dist + rightX * latCurve + tanRightX * lateralExtra;
  let z = originZ + fwdZ * dist + rightZ * latCurve + tanRightZ * lateralExtra;

  // Keep monoliths cleanly inside the Prism Penthouse glass curtain wall
  const maxR = (WORLD?.ARENA_RADIUS ?? 18.0) - 1.1;
  const rSq = x * x + z * z;
  let clamped = false;
  if (rSq > maxR * maxR) {
    const r = Math.sqrt(rSq);
    const scale = maxR / r;
    x *= scale;
    z *= scale;
    clamped = true;
  }

  return { x, z, yaw: tangentYaw, curveScale, clamped };
}

// ============================================================================
// 3. PURE-SIM INSTANCE STATE & HELPER DISPATCHERS (NODE.JS SAFE)
// ============================================================================

function getBossCoords(boss) {
  if (!boss) return { x: 0, y: 0, z: 0, yaw: 0 };
  return {
    x: Number(boss.pos?.x ?? boss.x ?? 0),
    y: Number(boss.pos?.y ?? boss.y ?? 0),
    z: Number(boss.pos?.z ?? boss.z ?? 0),
    yaw: Number(boss.facingYaw ?? boss.yaw ?? 0),
  };
}

function getCastState(ctx) {
  // Prefer ctx.custom (@19 BossController) -> boss.activeAttack.custom (@11 GameEngine) -> ctx.scratch
  if (ctx.custom && typeof ctx.custom === 'object') {
    if (!ctx.custom.hockeyStick) ctx.custom.hockeyStick = {};
    return ctx.custom.hockeyStick;
  }
  const custom = ctx.boss?.activeAttack?.custom;
  if (custom && typeof custom === 'object') {
    if (!custom.hockeyStick) custom.hockeyStick = {};
    return custom.hockeyStick;
  }
  // The engine's own call brings no ctx.custom: its scratch IS the controller's custom bag, so both share one state.
  if (ctx.scratch && typeof ctx.scratch === 'object' && !Array.isArray(ctx.scratch)) {
    if (!ctx.scratch.hockeyStick) ctx.scratch.hockeyStick = {};
    return ctx.scratch.hockeyStick;
  }
  if (Array.isArray(ctx.scratch)) {
    if (!ctx.scratch[0] || typeof ctx.scratch[0] !== 'object') {
      ctx.scratch[0] = {};
    }
    return ctx.scratch[0];
  }
  if (!ctx._hockeyStickFallback) ctx._hockeyStickFallback = {};
  return ctx._hockeyStickFallback;
}

// The controller call draws and keeps time; only the engine's context can really hit. It hands its context over in
// onActive, and every bar lands through it in the very step in which it rises.
const isEngineCall = (ctx) => typeof ctx?.wasEmitted === 'function';

function landHit(ctx, s, spec) {
  if (s.hitCtx) s.hitCtx.spawnHitbox(spec);
  else if (isEngineCall(ctx) || !s.expectsEngine) ctx.spawnHitbox?.(spec);
  else s.pendingHits.push(spec);
}

function wreckProps(ctx, x, z, radius, force = 12) {
  if (typeof ctx.wreckPropsInRadius === 'function') {
    ctx.wreckPropsInRadius(x, z, radius, force);
  } else if (typeof ctx.impulseProps === 'function') {
    ctx.impulseProps(x, z, radius, force);
  }
}

// Lightweight bounded ring-queue connecting pure-sim emitVfx -> browser updateVisuals() with zero DOM coupling!
const LIVE_VFX_QUEUE = [];
const MAX_VFX_QUEUE = 96;

function emitVfxSafe(ctx, kind, payload) {
  if (LIVE_VFX_QUEUE.length >= MAX_VFX_QUEUE) {
    LIVE_VFX_QUEUE.shift();
  }
  LIVE_VFX_QUEUE.push({ kind, payload });
  if (typeof ctx.emitVfx === 'function') {
    ctx.emitVfx(kind, payload);
  }
}

function emitSfxSafe(ctx, id, opts) {
  if (typeof ctx.emitSfx === 'function') {
    ctx.emitSfx(id, opts);
  }
}

function computeScaledDamage(s, baseDamage) {
  const chargeMult = s.guidanceRaised ? HOCKEY_STICK_TUNING.chargedDamageMult : 1.0;
  const posterMult = s.posterSynergy ? 1.08 : 1.0;
  const cap = s.guidanceRaised
    ? HOCKEY_STICK_TUNING.maxTotalDamageCharged
    : HOCKEY_STICK_TUNING.maxTotalDamagePerCast;

  let hitMult = 1.0;
  if (s.hitCount === 1) hitMult = HOCKEY_STICK_TUNING.secondHitScale;
  else if (s.hitCount >= 2) hitMult = HOCKEY_STICK_TUNING.subsequentHitScale;

  const raw = Math.round(baseDamage * HOCKEY_STICK_TUNING.damageScale * chargeMult * posterMult * hitMult);
  const remainingBudget = Math.max(0, cap - s.totalDamageDealt);
  return Math.max(remainingBudget > 0 ? 8 : 0, Math.min(raw, remainingBudget));
}

function spawnBarMonolith(ctx, s, bar, lateralExtra = 0, isFlanker = false) {
  const pt = computeHockeyStickPoint(s.originX, s.originZ, s.baseYaw, s.curveRad, bar.dist, lateralExtra);
  const heightMult = isFlanker
    ? (bar.flankerHeightScale ?? 0.72)
    : (s.guidanceRaised ? 1.11 : 1.0);
  const height = Math.min(12.8, bar.height * heightMult);
  const width = isFlanker ? bar.width * 0.68 : (s.guidanceRaised && bar.stage === 2 ? bar.width * 1.10 : bar.width);
  const depth = isFlanker ? bar.depth * 0.85 : bar.depth;

  const baseDmg = isFlanker ? Math.round(bar.damage * 0.76) : bar.damage;
  const dmg = computeScaledDamage(s, baseDmg);

  if (dmg > 0) {
    landHit(ctx, s, {
      shape: HITBOX_SHAPE.BOX,
      x: pt.x,
      y: 1.2,
      z: pt.z,
      yaw: pt.yaw,
      width: width + HOCKEY_STICK_TUNING.barHitRim * 2,
      length: depth + HOCKEY_STICK_TUNING.barHitRim * 2,
      height,
      damage: dmg,
      staminaDamage: isFlanker ? Math.round(bar.staminaDamage * 0.75) : bar.staminaDamage,
      poiseDamage: isFlanker ? Math.round(bar.poiseDamage * 0.75) : bar.poiseDamage,
      knockback: bar.knockback,
      damageType: bar.stage === 2 ? DAMAGE_TYPE.SILICON_ENERGY : DAMAGE_TYPE.SHOCKWAVE,
      unblockable: false,
      isGrab: false,
      isRollCatch: bar.isRollCatch,
      isAntiHeal: bar.isApex,
      destroysProps: true,
      hitDelaySec: 0,
      durationSec: bar.hitboxDurationSec,
      tag: `hockey_bar_${bar.id}${isFlanker ? '_flank' : ''}`,
    });
  }

  // Wreck destructible penthouse props along the bar eruption!
  wreckProps(ctx, pt.x, pt.z, Math.max(width, depth) * 0.95, bar.stage === 2 ? 18 : 9);

  // Spawn visual & audio bar eruption cues
  const pillarId = `${s.castId}_${bar.id}${isFlanker ? (lateralExtra < 0 ? '_L' : '_R') : ''}`;
  emitVfxSafe(ctx, 'hockey_bar_spawn', {
    castId: s.castId,
    pillarId,
    barIndex: bar.index,
    stage: bar.stage,
    label: isFlanker ? (lateralExtra < 0 ? 'BEAR' : 'BULL') : bar.label,
    metric: isFlanker ? `${Math.round(parseFloat(bar.metric) * 0.75) || 24}x` : bar.metric,
    subtitle: bar.subtitle,
    x: pt.x,
    z: pt.z,
    yaw: pt.yaw,
    width,
    depth,
    height,
    isFlanker,
    isApex: bar.isApex && !isFlanker,
    guidanceRaised: s.guidanceRaised,
    lingerSec: bar.persistsAsHazard && !isFlanker ? HOCKEY_STICK_TUNING.pillarLingerSec : 0.72,
  });

  if (!isFlanker) {
    emitSfxSafe(ctx, bar.isApex ? 'boss_hit_heavy' : 'p1_04_hockey_erupt', {
      x: pt.x,
      y: 0,
      z: pt.z,
      pitch: bar.pitchMult * (s.guidanceRaised ? 1.05 : 1.0),
      volume: bar.stage === 2 ? 0.95 : 0.72,
    });
    if (bar.isApex) {
      emitSfxSafe(ctx, 'p1_04_hockey_erupt', {
        x: pt.x,
        y: 0,
        z: pt.z,
        pitch: 1.48,
        volume: 0.9,
      });
    }
    if (typeof ctx.addCameraTrauma === 'function') {
      ctx.addCameraTrauma(bar.trauma * (s.guidanceRaised ? 1.15 : 1.0), bar.isApex ? 3.5 : 0);
    }
  }

  // Stage 2 colossal monoliths persist as physical/visual sightline hazards that shatter into "*4x" shards!
  if (bar.persistsAsHazard && !isFlanker) {
    const shatterAtSec = s.activeElapsed + HOCKEY_STICK_TUNING.pillarLingerSec;
    const hazardId = typeof ctx.spawnHazard === 'function'
      ? ctx.spawnHazard({
          kind: 'hockey_stick_pillar',
          visualTag: pillarId,
          x: pt.x,
          y: 0,
          z: pt.z,
          yaw: pt.yaw,
          radius: HOCKEY_STICK_TUNING.pillarShatterRadius,
          height,
          delay: HOCKEY_STICK_TUNING.pillarLingerSec,
          detonateDelay: HOCKEY_STICK_TUNING.pillarLingerSec,
          detonateDelaySec: HOCKEY_STICK_TUNING.pillarLingerSec,
          duration: HOCKEY_STICK_TUNING.pillarLingerSec + 0.16,
          damage: HOCKEY_STICK_TUNING.pillarShatterDamage,
          poiseDamage: HOCKEY_STICK_TUNING.pillarShatterPoiseDamage,
          staminaDamage: HOCKEY_STICK_TUNING.pillarShatterStaminaDamage,
          blocksSight: true,
          shatterRadius: HOCKEY_STICK_TUNING.pillarShatterRadius,
          shatterDamage: HOCKEY_STICK_TUNING.pillarShatterDamage,
          shatterStaminaDamage: HOCKEY_STICK_TUNING.pillarShatterStaminaDamage,
        })
      : pillarId;

    s.monoliths.push({
      pillarId,
      hazardId,
      barId: bar.id,
      x: pt.x,
      z: pt.z,
      yaw: pt.yaw,
      width,
      height,
      shatterAtSec,
      glitchEmitted: false,
      shattered: false,
    });
  }
}

function tickMonolithShatters(ctx, s, activeElapsed) {
  for (let i = 0; i < s.monoliths.length; i++) {
    const m = s.monoliths[i];
    if (m.shattered) continue;

    const timeLeft = m.shatterAtSec - activeElapsed;

    // 240ms prior to shatter: PrismVerse wireframe glitch telegraph!
    if (!m.glitchEmitted && timeLeft <= HOCKEY_STICK_TUNING.pillarGlitchLeadSec) {
      m.glitchEmitted = true;
      emitVfxSafe(ctx, 'hockey_pillar_glitch', {
        castId: s.castId,
        pillarId: m.pillarId,
        x: m.x,
        z: m.z,
        radius: HOCKEY_STICK_TUNING.pillarShatterRadius,
      });
      if (typeof ctx.spawnTelegraph === 'function') {
        ctx.spawnTelegraph({
          shape: TELEGRAPH_SHAPE.CIRCLE,
          x: m.x,
          z: m.z,
          radius: HOCKEY_STICK_TUNING.pillarShatterRadius,
          duration: HOCKEY_STICK_TUNING.pillarGlitchLeadSec,
          color: '#4cff1a',
          isDelayed: true,
        });
      }
    }

    // Shatter outward into emerald crystal shards + floating "*" footnote particles!
    if (timeLeft <= 0) {
      m.shattered = true;
      const dmg = computeScaledDamage(s, HOCKEY_STICK_TUNING.pillarShatterDamage);
      if (dmg > 0) {
        landHit(ctx, s, {
          shape: HITBOX_SHAPE.CYLINDER,
          x: m.x,
          y: 1.2,
          z: m.z,
          radius: HOCKEY_STICK_TUNING.pillarShatterRadius,
          height: 2.6,
          damage: dmg,
          staminaDamage: HOCKEY_STICK_TUNING.pillarShatterStaminaDamage,
          poiseDamage: HOCKEY_STICK_TUNING.pillarShatterPoiseDamage,
          knockback: HOCKEY_STICK_TUNING.pillarShatterKnockback,
          damageType: DAMAGE_TYPE.SILICON_ENERGY,
          destroysProps: true,
          durationSec: 0.12,
          tag: `hockey_shatter_${m.barId}`,
        });
      }
      wreckProps(ctx, m.x, m.z, HOCKEY_STICK_TUNING.pillarShatterRadius, 10);
      emitVfxSafe(ctx, 'hockey_pillar_shatter', {
        castId: s.castId,
        pillarId: m.pillarId,
        x: m.x,
        z: m.z,
        height: m.height,
        radius: HOCKEY_STICK_TUNING.pillarShatterRadius,
      });
      emitSfxSafe(ctx, 'env_marble_crack', {
        x: m.x,
        y: 1.0,
        z: m.z,
        volume: 0.72,
        pitch: 1.05 + i * 0.12,
      });
    }
  }
}

let _castCounter = 0;

// ============================================================================
// 4. CANONICAL ATTACK DEFINITION EXPORT (PURE HEADLESS SIM + VFX HOOKS)
// ============================================================================

export const attack = {
  id: 'p1_hockey_stick',
  name: 'Hockey-Stick Keynote Slam',
  shortName: 'HOCKEY-STICK',
  phase: 1,
  // Locked to slot2 Hold (RMB / RT Hold — ATTACK_SLOTS.SLAM_HOLD) per notes/combat-controls-charter.md!
  slot: ATTACK_SLOTS.SLAM_HOLD,
  slotKey: 'slot2_hold',
  category: 'delayed',
  shortDesc: 'Hold to delay & steer an axis-less emerald bar-chart surge that skyrockets into roll-catching crystal monoliths.',
  tags: [
    'delayed',
    'roll_catch',
    'multi_beat',
    'corridor',
    'anti_heal',
    'guard_break',
    'room_wrecker',
    'steerable',
    'keynote_satire',
  ],

  // Spec-aligned combat timings & canonical metadata (seconds / 300-440 HP Employee scale)
  windupSec: HOCKEY_STICK_TUNING.windupSec,
  activeSec: HOCKEY_STICK_TUNING.activeSec,
  recoverySec: HOCKEY_STICK_TUNING.recoverySec,
  cooldownSec: HOCKEY_STICK_TUNING.cooldownSec,
  heatCost: HOCKEY_STICK_TUNING.heatCost,
  overclockGain: HOCKEY_STICK_TUNING.overclockGain,
  overclockCost: HOCKEY_STICK_TUNING.overclockCost,
  damage: 108,
  poiseDamage: 58,
  staminaDamage: 62,
  knockback: 9.8,
  hitstop: 0.085,
  guardBreak: true,
  unparryable: true,
  roomDestruction: 0.85,

  // Hold-to-Delay ("Margit Y-Axis Manipulation") metadata for @19 boss-controller & @51 fair AI
  holdWindow: {
    minSec: HOCKEY_STICK_TUNING.holdMinSec,
    maxSec: HOCKEY_STICK_TUNING.holdMaxSec,
    trackRateRad: 1.6,
    bonusDamageMult: HOCKEY_STICK_TUNING.chargedDamageMult,
    guidanceRaisedThresholdSec: HOCKEY_STICK_TUNING.guidanceRaisedHoldSec,
  },

  // Range, tracking & AI readability metadata
  minRange: 2.2,
  maxRange: 17.2,
  trackingSpeedMult: HOCKEY_STICK_TUNING.trackingSpeedMult,
  canFeint: true,
  isDelayedRollCatch: true,
  isAntiHeal: true,
  isGrab: false,
  isUnblockable: false,
  hasHyperArmor: true,
  hyperArmorMult: HOCKEY_STICK_TUNING.hyperArmorMult,
  maxComboSteps: 1,

  // Declarative baseline telegraph (amber-gold = delayed/holdable per soulslike-combat-spec!)
  telegraph: {
    shape: TELEGRAPH_SHAPE.LINE,
    length: 15.8,
    width: 2.6,
    offsetForward: 8.0,
    followBoss: true,
    lockBeforeActiveSec: HOCKEY_STICK_TUNING.lockBeforeActiveSec,
    color: '#ffb833',
  },

  // Hitboxes are dynamically spawned along the live steered curve inside onActive/onTick
  // so they never double-spawn and stay 1:1 with visual monoliths.
  hitboxes: [],
  ownsHits: true,

  // Animation, voice & audio keys (canonical IDs from notes/audio-budget.md & src/data/dialogue.js)
  animId: 'p1_hockey_stick',
  voiceKey: 'boss_p1_04_hockey',
  voiceBarks: [
    'Look at the curve.',
    "Don't check the Y-axis.",
    'Exponential.',
  ],
  worklinkChatZingers: [
    'Notice there are STILL no numbers on the Y-axis.',
    'Wait—why is FY27 twelve feet tall?!',
    'Log scale?! That is not even linear!',
  ],
  sfxWindup: 'boss_telegraph_heavy',
  sfxActive: 'p1_04_hockey_erupt',
  sfxSecondary: 'env_marble_crack',

  // --------------------------------------------------------------------------
  // PURE-SIM LIFECYCLE HOOKS (ZERO DOM / THREE.JS)
  // --------------------------------------------------------------------------

  onWindup(ctx) {
    const s = getCastState(ctx);
    // Idempotency guard against dual-bridge invocation (onWindup + onWindupStart)
    if (ctx.serial !== undefined && s.windupSerial === ctx.serial) return;
    s.windupSerial = ctx.serial;

    const boss = ctx.boss || { x: 0, y: 0, z: 0, yaw: 0 };
    const bc = getBossCoords(boss);

    s.castId = `hs_${++_castCounter}`;
    s.stage = 'WINDUP';
    s.windupStartElapsed = ctx.elapsed ?? 0;
    s.activeStartElapsed = -1;
    s.activeElapsed = 0;
    s.lastTickKey = '';
    s.originX = bc.x;
    s.originZ = bc.z;
    s.baseYaw = bc.yaw;
    s.curveRad = 0;
    s.locked = false;
    s.releaseFlashEmitted = false;
    s.guidanceRaised = false;
    s.inflectionEmitted = false;
    s.apexDetonated = false;
    s.nextBarIdx = 0;
    s.recoilApplied = false;
    s.hitCount = 0;
    s.totalDamageDealt = 0;
    s.lastHitElapsed = -99;
    s.monoliths = [];
    s.hitCtx = null;
    s.pendingHits = [];
    s.expectsEngine = !isEngineCall(ctx) && Boolean(ctx.boss?.actionSerial !== undefined);

    // Easter Egg Synergy: casting near Zone 3 Elevator Atrium's framed axis-less charts!
    const elev = WORLD?.ZONES?.ELEVATOR ?? { x: -16.5, z: 0 };
    const dxElev = bc.x - elev.x;
    const dzElev = bc.z - elev.z;
    s.posterSynergy = (dxElev * dxElev + dzElev * dzElev) <=
      HOCKEY_STICK_TUNING.posterSynergyRadius * HOCKEY_STICK_TUNING.posterSynergyRadius;

    // Slight executive rear-caster tilt while preparing the keynote reveal
    if (typeof boss.tiltX === 'number') {
      boss.tiltX = -0.18;
    }
    if (typeof ctx.setPoseHint === 'function') {
      ctx.setPoseHint('hockey_windup_rear_tilt');
    }

    emitVfxSafe(ctx, 'hockey_stick_windup', {
      castId: s.castId,
      x: s.originX,
      z: s.originZ,
      yaw: s.baseYaw,
      curveRad: 0,
      windupSec: HOCKEY_STICK_TUNING.windupSec,
      posterSynergy: s.posterSynergy,
    });

    emitSfxSafe(ctx, 'boss_telegraph_heavy', {
      x: s.originX,
      y: 0.6,
      z: s.originZ,
      volume: 0.8,
      pitch: 1.08,
    });
  },

  onTick(ctx) {
    if (isEngineCall(ctx)) return; // same step, second clock: the controller call has already done this tick
    const s = getCastState(ctx);
    const boss = ctx.boss || { x: 0, y: 0, z: 0, yaw: 0 };
    const bc = getBossCoords(boss);
    const dt = ctx.dt ?? (1 / 60);
    const elapsed = ctx.elapsed ?? 0;
    const attackState = boss.activeAttack;
    const rawStage = ctx.stage || attackState?.stage || s.stage || 'WINDUP';
    const stage = rawStage === 'HOLD' ? 'WINDUP' : rawStage;

    // Idempotency guard against dual-bridge invocation (onTick + onWindupTick/onActiveTick on same sim frame)
    const tickKey = `${Math.round(elapsed * 1000)}_${stage}`;
    if (s.lastTickKey === tickKey) return;
    s.lastTickKey = tickKey;

    // ----- STAGE: WINDUP (Live Hold-Delay + Forecast Curving + Release Flash) -----
    if (stage === 'WINDUP') {
      const heldSec = ctx.delayHeldSec ?? ctx.input?.holdDuration ?? attackState?.delayHeldSec ?? 0;
      const totalWindup = (attackState?.windupSec ?? HOCKEY_STICK_TUNING.windupSec) + heldSec;
      const windupElapsed = Math.max(0, elapsed - (s.windupStartElapsed ?? 0));
      const remaining = Math.max(0, totalWindup - windupElapsed);
      const isActivelyHolding = Boolean(rawStage === 'HOLD' || ctx.input?.isHeld || ctx.input?.attackHeld);

      // Upgrade to "GUIDANCE RAISED" once player holds >= threshold!
      if (!s.guidanceRaised && heldSec >= HOCKEY_STICK_TUNING.guidanceRaisedHoldSec) {
        s.guidanceRaised = true;
        emitVfxSafe(ctx, 'hockey_guidance_raised', {
          castId: s.castId,
          x: bc.x,
          z: bc.z,
          yaw: s.baseYaw,
          curveRad: s.curveRad,
        });
        emitSfxSafe(ctx, 'boss_telegraph_heavy', {
          x: bc.x,
          y: 1.2,
          z: bc.z,
          pitch: 1.32,
          volume: 0.85,
        });
      }

      // Before fair lock window: update live origin, facing, and L/R quadratic curve steering!
      if (!s.locked && (isActivelyHolding || remaining > HOCKEY_STICK_TUNING.lockBeforeActiveSec)) {
        s.originX = bc.x;
        s.originZ = bc.z;
        s.baseYaw = bc.yaw;

        // Right-handed Y-up: behind-boss screen-right is (-cos(yaw), 0, +sin(yaw)), so negate steerX
        // to make D / Right-Stick curve the forecast smoothly SCREEN-RIGHT!
        const steerX = ctx.input?.steerX ?? ctx.input?.moveX ?? 0;
        if (Math.abs(steerX) > 0.08) {
          s.curveRad = clamp(
            s.curveRad - steerX * HOCKEY_STICK_TUNING.curveSteerRateRadPerSec * dt,
            -HOCKEY_STICK_TUNING.maxCurveAngleRad,
            HOCKEY_STICK_TUNING.maxCurveAngleRad
          );
        }
      } else if (!s.locked) {
        // Lock heading & trajectory fairly 120ms prior to eruption
        s.locked = true;
      }

      // Final 100ms Release Flash (exact cue read by fair human-like AI & players!)
      if (!s.releaseFlashEmitted && !isActivelyHolding && remaining <= HOCKEY_STICK_TUNING.releaseFlashLeadSec) {
        s.releaseFlashEmitted = true;
        s.locked = true;
        emitVfxSafe(ctx, 'hockey_release_flash', {
          castId: s.castId,
          x: s.originX,
          z: s.originZ,
          yaw: s.baseYaw,
          curveRad: s.curveRad,
          guidanceRaised: s.guidanceRaised,
        });
        emitSfxSafe(ctx, 'env_marble_crack', {
          x: s.originX,
          y: 1.0,
          z: s.originZ,
          volume: 0.82,
          pitch: 1.28,
        });
      }

      // Stream live curved grid telemetry to renderer every tick during windup
      emitVfxSafe(ctx, 'hockey_windup_update', {
        castId: s.castId,
        x: s.originX,
        z: s.originZ,
        yaw: s.baseYaw,
        curveRad: s.curveRad,
        progress: clamp(windupElapsed / Math.max(0.1, totalWindup), 0, 1),
        guidanceRaised: s.guidanceRaised,
        releaseFlash: s.releaseFlashEmitted,
        locked: s.locked,
      });
      return;
    }

    // ----- STAGE: ACTIVE (Staggered Q1..Q3 -> Inflection Beat -> Q4..∞* -> Apex Detonation) -----
    if (stage === 'ACTIVE') {
      if (s.activeStartElapsed < 0) {
        s.activeStartElapsed = elapsed;
      }
      const activeElapsed = Math.max(0, elapsed - s.activeStartElapsed);
      s.activeElapsed = activeElapsed;

      // Trigger sequential bar monoliths along the locked quadratic curve
      while (
        s.nextBarIdx < HOCKEY_STICK_BARS.length &&
        activeElapsed >= HOCKEY_STICK_BARS[s.nextBarIdx].triggerSec
      ) {
        const bar = HOCKEY_STICK_BARS[s.nextBarIdx];
        s.nextBarIdx += 1;

        spawnBarMonolith(ctx, s, bar, 0, false);

        // If "GUIDANCE RAISED" (Hold >= 0.34s), erupt twin flanking comparison columns on Q4 & FY27!
        if (s.guidanceRaised && bar.hasFlankersOnCharge) {
          const offset = bar.flankerLateralOffset ?? 2.5;
          spawnBarMonolith(ctx, s, bar, -offset, true);
          spawnBarMonolith(ctx, s, bar, +offset, true);
        }

        // Apply tactile executive chair recoil impulse on Q4 slam!
        if (bar.id === 'q4' && !s.recoilApplied) {
          s.recoilApplied = true;
          if (typeof ctx.applyBossImpulse === 'function') {
            const fwdX = Math.sin(s.baseYaw);
            const fwdZ = Math.cos(s.baseYaw);
            ctx.applyBossImpulse(
              fwdX * HOCKEY_STICK_TUNING.slamRecoilSpeed,
              fwdZ * HOCKEY_STICK_TUNING.slamRecoilSpeed,
              0
            );
          }
          if (typeof ctx.setPoseHint === 'function') {
            ctx.setPoseHint('hockey_behold_curve');
          }
        }
      }

      // Inflection Beat ("Y-AXIS RESCALED!" golden floor flare + fair AI warning for Q4..∞*)
      if (!s.inflectionEmitted && activeElapsed >= HOCKEY_STICK_TUNING.inflectionFlashSec) {
        s.inflectionEmitted = true;
        const q4Pt = computeHockeyStickPoint(s.originX, s.originZ, s.baseYaw, s.curveRad, 11.8, 0);
        if (typeof ctx.spawnTelegraph === 'function') {
          ctx.spawnTelegraph({
            shape: TELEGRAPH_SHAPE.BOX,
            x: q4Pt.x,
            z: q4Pt.z,
            yaw: q4Pt.yaw,
            width: s.guidanceRaised ? 7.2 : 4.2,
            length: 8.6,
            duration: 0.24,
            color: '#ffd257',
            isDelayed: true,
          });
        }
        emitVfxSafe(ctx, 'hockey_inflection_flash', {
          castId: s.castId,
          x: s.originX,
          z: s.originZ,
          yaw: s.baseYaw,
          curveRad: s.curveRad,
          guidanceRaised: s.guidanceRaised,
        });
        emitSfxSafe(ctx, 'boss_telegraph_heavy', {
          x: q4Pt.x,
          y: 1.5,
          z: q4Pt.z,
          volume: 0.9,
          pitch: 1.4,
        });
      }

      // Overhanging Wafer-Gold Trendline Arrowhead Detonation (long-range anti-heal snipe!)
      if (!s.apexDetonated && activeElapsed >= HOCKEY_STICK_TUNING.apexBurstSec) {
        s.apexDetonated = true;
        const apexPt = computeHockeyStickPoint(
          s.originX,
          s.originZ,
          s.baseYaw,
          s.curveRad,
          HOCKEY_STICK_TUNING.apexBurstDist,
          0
        );
        const burstRadius = s.guidanceRaised
          ? HOCKEY_STICK_TUNING.apexBurstRadiusCharged
          : HOCKEY_STICK_TUNING.apexBurstRadius;
        const dmg = computeScaledDamage(s, HOCKEY_STICK_TUNING.apexBurstDamage);

        if (dmg > 0) {
          landHit(ctx, s, {
            shape: HITBOX_SHAPE.CYLINDER,
            x: apexPt.x,
            y: 1.6,
            z: apexPt.z,
            radius: burstRadius,
            height: 4.5,
            damage: dmg,
            staminaDamage: HOCKEY_STICK_TUNING.apexBurstStaminaDamage,
            poiseDamage: HOCKEY_STICK_TUNING.apexBurstPoiseDamage,
            knockback: HOCKEY_STICK_TUNING.apexBurstKnockback,
            damageType: DAMAGE_TYPE.SILICON_ENERGY,
            unblockable: false,
            isGrab: false,
            isAntiHeal: true,
            isRollCatch: true,
            destroysProps: true,
            durationSec: 0.18,
            tag: 'hockey_apex_detonation',
          });
        }

        wreckProps(ctx, apexPt.x, apexPt.z, burstRadius * 1.1, 22);
        emitVfxSafe(ctx, 'hockey_apex_detonate', {
          castId: s.castId,
          x: apexPt.x,
          z: apexPt.z,
          yaw: apexPt.yaw,
          radius: burstRadius,
          guidanceRaised: s.guidanceRaised,
        });
        emitSfxSafe(ctx, 'boss_hit_heavy', {
          x: apexPt.x,
          y: 2.0,
          z: apexPt.z,
          volume: 1.0,
          pitch: 0.92,
        });
        emitSfxSafe(ctx, 'env_marble_crack', {
          x: apexPt.x,
          y: 1.5,
          z: apexPt.z,
          volume: 0.85,
          pitch: 0.88,
        });
        if (typeof ctx.addCameraTrauma === 'function') {
          ctx.addCameraTrauma(0.54, 4.8);
        }
      }

      // Tick persistent monolith shatter countdowns
      tickMonolithShatters(ctx, s, activeElapsed);
      return;
    }

    // ----- STAGE: RECOVERY (Honest punish opening while lingering monoliths shatter!) -----
    if (stage === 'RECOVERY') {
      if (s.activeStartElapsed >= 0) {
        s.activeElapsed = Math.max(s.activeElapsed, elapsed - s.activeStartElapsed);
        tickMonolithShatters(ctx, s, s.activeElapsed);
      }
    }
  },

  onActive(ctx) {
    const s = getCastState(ctx);
    const boss = ctx.boss || { x: 0, y: 0, z: 0, yaw: 0 };

    if (isEngineCall(ctx) && s.windupSerial !== undefined) {
      s.hitCtx = ctx;
      for (const spec of s.pendingHits || []) ctx.spawnHitbox(spec);
      s.pendingHits = [];
      return;
    }

    s.stage = 'ACTIVE';
    s.locked = true;
    s.activeStartElapsed = ctx.elapsed ?? 0;
    s.activeElapsed = 0;

    // Ensure release flash fired even if windup was shortened externally
    if (!s.releaseFlashEmitted) {
      s.releaseFlashEmitted = true;
      emitVfxSafe(ctx, 'hockey_release_flash', {
        castId: s.castId,
        x: s.originX ?? boss.x,
        z: s.originZ ?? boss.z,
        yaw: s.baseYaw ?? boss.yaw,
        curveRad: s.curveRad ?? 0,
        guidanceRaised: Boolean(s.guidanceRaised),
      });
    }

    if (typeof boss.tiltX === 'number') {
      boss.tiltX = 0.14; // Forward keynote slam lean!
    }
    if (typeof ctx.setPoseHint === 'function') {
      ctx.setPoseHint('hockey_palm_slam');
    }
    if (typeof ctx.requestBroadcastShot === 'function') {
      ctx.requestBroadcastShot('low_angle_monoliths');
    }

    // Spawn Bar 0 (Q1) immediately on frame 0 of ACTIVE!
    if ((s.nextBarIdx ?? 0) === 0) {
      s.nextBarIdx = 1;
      spawnBarMonolith(ctx, s, HOCKEY_STICK_BARS[0], 0, false);
    }
  },

  onEnd(ctx) {
    // Over, for whatever reason: every pillar that still stands comes down now, none is left behind in the room.
    const s = getCastState(ctx);
    for (const m of s.monoliths || []) m.shatterAtSec = -1;
    tickMonolithShatters(ctx, s, Math.max(0, s.activeElapsed || 0));
  },

  onRecovery(ctx) {
    const s = getCastState(ctx);
    s.stage = 'RECOVERY';

    // Settle back into smug "Behold the Curve!" recovery posture
    if (ctx.boss && typeof ctx.boss.tiltX === 'number') {
      ctx.boss.tiltX = -0.08;
    }
    if (typeof ctx.setPoseHint === 'function') {
      ctx.setPoseHint('hockey_recovery_smug');
    }
    emitVfxSafe(ctx, 'hockey_recovery', {
      castId: s.castId,
      x: ctx.boss?.x ?? s.originX,
      z: ctx.boss?.z ?? s.originZ,
    });
  },

  onHit(ctx, hitResult) {
    const s = getCastState(ctx);
    const dmg = Number(hitResult?.damage ?? 0);
    s.hitCount = (s.hitCount ?? 0) + 1;
    s.totalDamageDealt = (s.totalDamageDealt ?? 0) + dmg;
    s.lastHitElapsed = ctx.elapsed ?? 0;

    emitVfxSafe(ctx, 'hockey_hit_spark', {
      castId: s.castId,
      x: hitResult?.x ?? ctx.target?.x ?? s.originX,
      y: 1.2,
      z: hitResult?.z ?? ctx.target?.z ?? s.originZ,
      isRollCatch: Boolean(hitResult?.isRollCatch),
      isGuardBreak: Boolean(hitResult?.guardBroken),
      isHealIntercept: Boolean(hitResult?.healInterrupted),
    });
  },

  // --------------------------------------------------------------------------
  // TRIPLE-A THREE.JS VISUALS FACTORY (BROWSER ONLY — ZERO TOP-LEVEL THREE!)
  // --------------------------------------------------------------------------

  /**
   * Creates the pooled, zero-GC, poster-quality Three.js visual controller for
   * Hockey-Stick Keynote Slam. Call ONLY in the browser, passing the `THREE` namespace.
   *
   * Draw-call footprint when active: <= 12 draw calls total!
   *  - 1 curved holographic axis-less floor grid (custom GLSL)
   *  - 1 crushed gray "OTHER GUYS 1x" stub bar
   *  - Up to 10 pooled beveled silicon-crystal bar monoliths (custom GLSL + procedural CanvasTextures)
   *  - 1 dynamic HDR Wafer-Gold exponential trendline ribbon + 1 sculpted 3D arrowhead
   *  - 1 InstancedMesh (160 faceted emerald crystal shards + obsidian floor chunks + gold spark motes)
   *  - 4 pooled floor shockwave rings
   *  - 1 recycled dynamic impact PointLight (0 intensity when idle)
   *
   * @param {any} THREE
   * @param {{ scene: any, vfx?: any }} renderCtx
   */
  createVisuals(THREE, renderCtx = {}) {
    const ctrl = createHockeyStickVisuals(THREE, renderCtx);
    if (renderCtx && typeof renderCtx === 'object') {
      renderCtx._hockeyVisuals = ctrl;
    }
    return ctrl;
  },

  updateVisuals(THREE, renderCtx, simState, dt) {
    let ctrl = renderCtx?._hockeyVisuals;
    if (!ctrl && THREE) {
      ctrl = createHockeyStickVisuals(THREE, renderCtx || {});
      if (renderCtx && typeof renderCtx === 'object') {
        renderCtx._hockeyVisuals = ctrl;
      }
    }
    if (!ctrl) return;

    // Drain any pure-sim VFX events queued since the last rendered frame
    while (LIVE_VFX_QUEUE.length > 0) {
      const ev = LIVE_VFX_QUEUE.shift();
      ctrl.handleVfxEvent(ev.kind, ev.payload);
    }

    // Mark our persistent hockey_stick_pillar hazards handled so vfx.js skips generic fallback cylinders
    if (simState?.hazards && typeof renderCtx?.markEntityHandled === 'function') {
      for (let i = 0; i < simState.hazards.length; i++) {
        const h = simState.hazards[i];
        if (h && (h.kind === 'hockey_stick_pillar' || String(h.visualTag || '').startsWith('hs_'))) {
          renderCtx.markEntityHandled(h.id);
        }
      }
    }

    ctrl.update(dt, simState);
  },

  disposeVisuals(THREE, renderCtx) {
    const ctrl = renderCtx?._hockeyVisuals;
    if (ctrl && typeof ctrl.dispose === 'function') {
      ctrl.dispose();
    }
    if (renderCtx && typeof renderCtx === 'object') {
      renderCtx._hockeyVisuals = null;
    }
    LIVE_VFX_QUEUE.length = 0;
  },
};

export default attack;

// ============================================================================
// 5. TRIPLE-A THREE.JS VISUAL SYSTEM (ONLY INSTANTIATED IN BROWSER!)
// ============================================================================

function createHockeyStickVisuals(THREE, renderCtx = {}) {
  const hostParent = renderCtx.rootGroup || renderCtx.scene || null;
  const vfxMgr = renderCtx.vfx || null;
  const root = new THREE.Group();
  root.name = 'vfx_p1_hockey_stick';
  if (hostParent) hostParent.add(root);

  const disposables = [];
  const track = (res) => {
    disposables.push(res);
    return res;
  };

  // Pre-allocated scratch math objects (ZERO per-frame GC allocations!)
  const _mat4 = new THREE.Matrix4();
  const _pos = new THREE.Vector3();
  const _quat = new THREE.Quaternion();
  const _euler = new THREE.Euler();
  const _scale = new THREE.Vector3();
  const _color = new THREE.Color();

  // --------------------------------------------------------------------------
  // 5.1 SINGLE 3x3 PROCEDURAL KEYNOTE TEXTURE ATLAS (1 TEXTURE FOR ALL 9 BAR TYPES!)
  // Tile indices: 0..5 = Q1..NEXT GEN | 6 = OTHER GUYS 1x | 7 = BEAR CASE 24x | 8 = BULL CASE 48x
  // --------------------------------------------------------------------------
  function drawBarTile(g, ox, oy, w, h, label, metric, subtitle, isCompetitor = false) {
    g.save();
    g.translate(ox, oy);
    g.beginPath();
    g.rect(0, 0, w, h);
    g.clip();

    const grad = g.createLinearGradient(0, 0, 0, h);
    if (isCompetitor) {
      grad.addColorStop(0, '#3a4048');
      grad.addColorStop(1, '#1a1d22');
    } else {
      grad.addColorStop(0, '#0b3822');
      grad.addColorStop(0.45, '#071c13');
      grad.addColorStop(1, '#040a08');
    }
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);

    // Subtle geometric horizontal silicon scanlines
    g.strokeStyle = isCompetitor ? 'rgba(180,190,200,0.12)' : 'rgba(76,255,26,0.16)';
    g.lineWidth = 2;
    for (let y = 32; y < h; y += 44) {
      g.beginPath();
      g.moveTo(14, y);
      g.lineTo(w - 14, y);
      g.stroke();
    }

    // Crisp illuminated border frame
    g.strokeStyle = isCompetitor ? '#788290' : '#4cff1a';
    g.lineWidth = 6;
    g.strokeRect(8, 8, w - 16, h - 16);

    // Top bright keynote header band
    g.fillStyle = isCompetitor ? '#505862' : '#28d800';
    g.fillRect(14, 14, w - 28, 56);

    // Quarter / Series label
    g.fillStyle = isCompetitor ? '#d4dae0' : '#05140a';
    g.font = 'bold 32px "Space Grotesk", "Inter", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(label, w * 0.5, 44);

    // Massive glowing exponential multiplier ("32x", "64x", "∞*")
    g.save();
    g.shadowColor = isCompetitor ? '#ff2a4b' : '#4cff1a';
    g.shadowBlur = isCompetitor ? 10 : 24;
    g.fillStyle = isCompetitor ? '#cfd6de' : '#e6ffe0';
    g.font = metric.length > 3 ? '900 62px "JetBrains Mono", monospace' : '900 80px "JetBrains Mono", monospace';
    g.fillText(metric, w * 0.5, 178);
    g.restore();

    // Prism chevron badge in center
    g.strokeStyle = isCompetitor ? '#ff2a4b' : '#ffc845';
    g.lineWidth = 4;
    g.beginPath();
    if (isCompetitor) {
      g.moveTo(46, 260);
      g.lineTo(w - 46, 272);
    } else {
      g.moveTo(w * 0.5, 238);
      g.lineTo(w * 0.5 + 48, 314);
      g.lineTo(w * 0.5 - 48, 314);
      g.closePath();
    }
    g.stroke();

    // Brand / footnote micro-print at bottom
    g.fillStyle = isCompetitor ? '#9aa4b0' : '#8cff70';
    g.font = 'bold 20px "Inter", sans-serif';
    g.fillText(isCompetitor ? 'LEGACY CPU' : 'VERDANT', w * 0.5, 378);

    g.fillStyle = isCompetitor ? '#ff5566' : '#ffd257';
    g.font = '600 12px "JetBrains Mono", monospace';
    g.fillText(subtitle || '*Y-AXIS OMITTED', w * 0.5, 434);
    g.fillStyle = 'rgba(200,255,215,0.65)';
    g.font = '500 11px "JetBrains Mono", monospace';
    g.fillText('KEYPULSE INTERNAL SLIDE', w * 0.5, 462);
    g.restore();
  }

  function buildBarAtlasTexture() {
    if (typeof document === 'undefined') return null;
    const tileW = 256;
    const tileH = 512;
    const canvas = document.createElement('canvas');
    canvas.width = tileW * 3;
    canvas.height = tileH * 3;
    const g = canvas.getContext('2d');
    if (!g) return null;

    const specs = [
      ...HOCKEY_STICK_BARS.map((b) => [b.label, b.metric, b.subtitle, false]),
      ['OTHER GUYS', '1x', 'FLAT GROWTH', true],
      ['BEAR CASE', '24x', '*STILL EXPONENTIAL', false],
      ['BULL CASE', '48x', '*4x PHANTOM-FRAME GEN', false],
    ];
    for (let i = 0; i < specs.length; i++) {
      const col = i % 3;
      const row = Math.floor(i / 3);
      drawBarTile(g, col * tileW, row * tileH, tileW, tileH, ...specs[i]);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.flipY = false;
    return track(tex);
  }

  const barAtlasTex = buildBarAtlasTexture();

  // Floating holographic KeyPulse slide callout banners ("Y-AXIS: [OMITTED]", "GUIDANCE RAISED ▲")
  function makeCalloutTexture(headline, subline, accentHex = '#ffd257') {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 160;
    const g = canvas.getContext('2d');
    if (!g) return null;

    g.clearRect(0, 0, 512, 160);
    // Dark luxury obsidian translucent keynote card with emerald/gold corner brackets
    g.fillStyle = 'rgba(6, 18, 12, 0.86)';
    g.fillRect(10, 14, 492, 132);

    g.strokeStyle = accentHex;
    g.lineWidth = 4;
    g.strokeRect(10, 14, 492, 132);

    // Top accent bar
    g.fillStyle = accentHex;
    g.fillRect(10, 14, 492, 10);

    // Headline
    g.save();
    g.shadowColor = accentHex;
    g.shadowBlur = 16;
    g.fillStyle = '#f5ffe8';
    g.font = '900 38px "Space Grotesk", "Inter", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(headline, 256, 72);
    g.restore();

    // Footnote micro-print
    g.fillStyle = '#8cff70';
    g.font = '700 18px "JetBrains Mono", monospace';
    g.textAlign = 'center';
    g.fillText(subline, 256, 118);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return track(tex);
  }

  const calloutTexDefault = makeCalloutTexture('Y-AXIS: [OMITTED]', '*MEASURED WITH 4x PHANTOM-FRAME GEN', '#4cff1a');
  const calloutTexGuided = makeCalloutTexture('GUIDANCE RAISED ▲', 'MULTI-SERIES EXPONENTIAL FORECAST', '#ffd257');
  const calloutTexPoster = makeCalloutTexture('LIVE FROM LOBBY SLIDE ▲', 'KEYPULSE +8% HYPE MULTIPLIER', '#ffd257');

  const calloutMat = track(
    new THREE.SpriteMaterial({
      map: calloutTexDefault,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const calloutSprite = new THREE.Sprite(calloutMat);
  calloutSprite.visible = false;
  calloutSprite.scale.set(5.4, 1.7, 1);
  root.add(calloutSprite);

  // Hexagonal brushed-titanium floor plinth collars (1 single InstancedMesh draw call for all 10 pillars!)
  const plinthGeo = track(new THREE.CylinderGeometry(0.68, 0.82, 0.22, 6));
  plinthGeo.translate(0, 0.11, 0);
  const plinthMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x222930,
      emissive: 0x16a83a,
      emissiveIntensity: 0.75,
      metalness: 0.88,
      roughness: 0.26,
    })
  );
  const plinthInstanced = new THREE.InstancedMesh(plinthGeo, plinthMat, 10);
  plinthInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  plinthInstanced.frustumCulled = false;
  for (let i = 0; i < 10; i++) {
    _mat4.makeScale(0, 0, 0);
    plinthInstanced.setMatrixAt(i, _mat4);
  }
  plinthInstanced.instanceMatrix.needsUpdate = true;
  root.add(plinthInstanced);

  // --------------------------------------------------------------------------
  // 5.2 CURVED AXIS-LESS HOLOGRAPHIC FLOOR CHART DECAL (CUSTOM GLSL)
  // --------------------------------------------------------------------------
  const GRID_LEN = 17.5;
  const GRID_WIDTH = 13.0;
  const gridGeo = track(new THREE.PlaneGeometry(GRID_WIDTH, GRID_LEN, 1, 1));
  // Orient flat on Y=0 extending from local z = 0 -> +GRID_LEN
  gridGeo.rotateX(-Math.PI / 2);
  gridGeo.translate(0, floorY(FLOOR.RIM), GRID_LEN * 0.5);

  const gridMat = track(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uProgress: { value: 0 },
        uCurveScale: { value: 0 },
        uRefLen: { value: HOCKEY_STICK_TUNING.curveReferenceLength },
        uGuidance: { value: 0 },
        uFlash: { value: 0 },
        uInflection: { value: 0 },
        uColorEmerald: { value: new THREE.Color(0x38ff5a) },
        uColorGold: { value: new THREE.Color(0xffc43d) },
        uColorWhite: { value: new THREE.Color(0xfff5d6) },
      },
      vertexShader: /* glsl */ `
        varying vec3 vLocal;
        void main() {
          vLocal = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uOpacity;
        uniform float uProgress;
        uniform float uCurveScale;
        uniform float uRefLen;
        uniform float uGuidance;
        uniform float uFlash;
        uniform float uInflection;
        uniform vec3 uColorEmerald;
        uniform vec3 uColorGold;
        uniform vec3 uColorWhite;

        varying vec3 vLocal;

        void main() {
          // Local coordinates: s = forward (+Z), r = lateral (+X right)
          float s = vLocal.z;
          float r = vLocal.x;
          float u = clamp(s / uRefLen, 0.0, 1.15);

          // Exact quadratic curve center matching computeHockeyStickPoint()!
          float curveCenter = uCurveScale * u * u;
          float lat = r - curveCenter;
          float absLat = abs(lat);

          // Corridor width widens dramatically past the Inflection Point (u > 0.52)
          float stage2Mask = smoothstep(0.46, 0.58, u);
          float baseHalfW = mix(1.25, 2.35 + uGuidance * 1.65, stage2Mask);

          // Outer longitudinal bounds
          float lenMask = smoothstep(0.0, 0.06, u) * (1.0 - smoothstep(1.03, 1.12, u));
          float corMask = (1.0 - smoothstep(baseHalfW - 0.12, baseHalfW + 0.08, absLat)) * lenMask;

          // Crisp corridor rails
          float rail = smoothstep(0.11, 0.0, abs(absLat - baseHalfW)) * lenMask;

          // Center X-axis spine + dotted exponential trendline preview
          float spine = smoothstep(0.06, 0.0, absLat) * lenMask;
          float dashes = step(0.35, fract(s * 0.9 - uTime * 3.8));

          // Quarter ticks along the forward axis (6 bars)
          float qTick = 0.0;
          for (int i = 0; i < 6; i++) {
            float barDist = (i == 0) ? 2.6 : (i == 1) ? 4.7 : (i == 2) ? 6.9 : (i == 3) ? 9.3 : (i == 4) ? 11.9 : 14.6;
            float d = abs(s - barDist);
            float tLine = smoothstep(0.08, 0.0, d) * step(absLat, baseHalfW);
            qTick = max(qTick, tLine);
          }

          // Satirical BLANK Y-axis ruler on the left edge (ticks with ZERO numbers!)
          float yAxisX = curveCenter - baseHalfW - 0.55;
          float yAxisLine = smoothstep(0.055, 0.0, abs(r - yAxisX)) * lenMask;
          float yTicks = smoothstep(0.05, 0.0, abs(fract(s * 0.5) - 0.5)) *
                         step(r, yAxisX) * step(yAxisX - 0.42, r) * lenMask;

          // Forward sweeping keynote progress wave
          float wavePos = uProgress * 1.12;
          float fillWave = (1.0 - smoothstep(wavePos - 0.06, wavePos + 0.02, u)) * corMask;
          float leadingEdge = smoothstep(0.05, 0.0, abs(u - wavePos)) * corMask;

          // Directional chevrons racing forward
          float chev = fract(s * 0.55 - uTime * 3.4 - absLat * 0.35);
          float chevronBand = smoothstep(0.0, 0.14, chev) * (1.0 - smoothstep(0.14, 0.32, chev)) * corMask * 0.55;

          // Inflection-line golden threshold bar at s = 8.1m
          float inflLine = smoothstep(0.14, 0.0, abs(s - 8.1)) * step(absLat, baseHalfW + 0.45);

          // Color grammar: Amber-Gold for holdable/delayed telegraph -> Emerald on eruption -> White-Gold flash!
          vec3 baseCol = mix(uColorGold, uColorEmerald, clamp(uInflection * 0.6 + (1.0 - stage2Mask) * 0.55, 0.0, 1.0));
          vec3 col = mix(baseCol, uColorGold, clamp(stage2Mask * 0.5 + inflLine + uGuidance * 0.35, 0.0, 1.0));
          col = mix(col, uColorWhite, clamp(leadingEdge * 0.6, 0.0, 1.0));
          col = mix(col, uColorGold, clamp(uFlash * 0.6, 0.0, 1.0));

          float energy = corMask * 0.14 + fillWave * 0.24 + chevronBand +
                         rail * 1.25 + spine * dashes * 0.85 + qTick * 0.95 +
                         (yAxisLine + yTicks) * 0.75 + inflLine * (1.0 + uInflection * 0.4) +
                         leadingEdge * 1.5 + uFlash * 0.24 * corMask;

          // HDR luminance boost for crisp selective bloom
          col *= (1.0 + leadingEdge * 0.7 + uFlash * 0.4 + inflLine * 0.4);
          float alpha = clamp(energy * uOpacity, 0.0, 1.0);
          if (alpha < 0.006) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    })
  );

  const gridMesh = new THREE.Mesh(gridGeo, gridMat);
  gridMesh.visible = false;
  gridMesh.frustumCulled = false;
  floorMark(gridMesh, FLOOR.RIM);
  root.add(gridMesh);

  // --------------------------------------------------------------------------
  // 5.3 SINGLE INSTANCED CHAMFERED SILICON-CRYSTAL BAR MONOLITH POOL (1 DRAW CALL, 1 SHADER!)
  // Slots 0..9 = emerald pillars (+flankers) | Slot 10 = crushed "OTHER GUYS 1x" stub!
  // --------------------------------------------------------------------------
  function createChamferedPrismGeometry() {
    const shape = new THREE.Shape();
    const hw = 0.5;
    const hd = 0.5;
    const c = 0.11;
    shape.moveTo(-hw + c, -hd);
    shape.lineTo(hw - c, -hd);
    shape.lineTo(hw, -hd + c);
    shape.lineTo(hw, hd - c);
    shape.lineTo(hw - c, hd);
    shape.lineTo(-hw + c, hd);
    shape.lineTo(-hw, hd - c);
    shape.lineTo(-hw, -hd + c);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 1.0,
      bevelEnabled: true,
      bevelThickness: 0.035,
      bevelSize: 0.03,
      bevelSegments: 2,
    });
    geo.rotateX(-Math.PI / 2);
    geo.computeVertexNormals();
    return track(geo);
  }

  const MAX_PILLARS = 10;
  const COMPETITOR_SLOT = MAX_PILLARS;
  const TOTAL_BAR_INSTANCES = MAX_PILLARS + 1;

  const prismGeo = createChamferedPrismGeometry();
  // Per-instance attributes: aTile (col, row, isCompetitor, boost) & aAnim (opacity, glitch, pad, pad)
  const barTileArray = new Float32Array(TOTAL_BAR_INSTANCES * 4);
  const barAnimArray = new Float32Array(TOTAL_BAR_INSTANCES * 4);
  const barTileAttr = new THREE.InstancedBufferAttribute(barTileArray, 4);
  const barAnimAttr = new THREE.InstancedBufferAttribute(barAnimArray, 4);
  barTileAttr.setUsage(THREE.DynamicDrawUsage);
  barAnimAttr.setUsage(THREE.DynamicDrawUsage);
  prismGeo.setAttribute('aTile', barTileAttr);
  prismGeo.setAttribute('aAnim', barAnimAttr);

  // Shared single GLSL ShaderMaterial for ALL 11 monoliths (zero shader bloat!)
  const monolithMat = track(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: true,
      side: THREE.FrontSide,
      uniforms: {
        uTime: { value: 0 },
        uAtlas: { value: barAtlasTex },
        uHasMap: { value: barAtlasTex ? 1.0 : 0.0 },
      },
      vertexShader: /* glsl */ `
        attribute vec4 aTile;
        attribute vec4 aAnim;
        uniform float uTime;

        varying vec3 vLocalPos;
        varying vec3 vLocalNormal;
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        varying vec4 vTile;
        varying vec4 vAnim;

        float hash11(float p) { return fract(sin(p * 127.1) * 43758.5453); }

        void main() {
          vTile = aTile;
          vAnim = aAnim;
          vec3 pos = position;
          float glitch = aAnim.y;
          if (glitch > 0.01) {
            float band = floor(pos.y * 14.0 + uTime * 5.0);
            float trig = step(0.65, hash11(band));
            pos.x += (hash11(band * 2.3) - 0.5) * 0.24 * glitch * trig;
            pos.z += (hash11(band * 5.7) - 0.5) * 0.24 * glitch * trig;
          }
          vLocalPos = position;
          vLocalNormal = normalize(normal);
          vec4 wp = modelMatrix * instanceMatrix * vec4(pos, 1.0);
          vec4 mv = viewMatrix * wp;
          mat3 instMat3 = mat3(instanceMatrix);
          vNormalView = normalize(normalMatrix * normalize(instMat3 * normal));
          vViewDir = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform sampler2D uAtlas;
        uniform float uHasMap;

        varying vec3 vLocalPos;
        varying vec3 vLocalNormal;
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        varying vec4 vTile;
        varying vec4 vAnim;

        void main() {
          float opacity = vAnim.x;
          if (opacity < 0.01) discard;
          float glitch = vAnim.y;
          float isComp = vTile.z;
          float boost = vTile.w;

          vec3 colorCore = mix(vec3(0.02, 0.17, 0.095), vec3(0.12, 0.135, 0.16), isComp);
          vec3 colorEdge = mix(vec3(0.30, 1.00, 0.10), vec3(0.47, 0.51, 0.56), isComp);
          vec3 colorHot  = mix(vec3(0.82, 1.00, 0.89), vec3(1.00, 0.23, 0.33), isComp);
          vec3 colorGold = vec3(1.00, 0.78, 0.27);

          float ndotv = abs(dot(normalize(vNormalView), normalize(vViewDir)));
          float fresnel = pow(1.0 - ndotv, 2.1);

          // Local face UV mapped into the 3x3 Keynote Texture Atlas (flipY=false -> top of bar = v=0)
          float uFace = abs(vLocalNormal.x) > abs(vLocalNormal.z) ? (vLocalPos.z + 0.5) : (vLocalPos.x + 0.5);
          float vFace = 1.0 - clamp(vLocalPos.y, 0.0, 1.0);
          vec2 atlasUv = vec2((vTile.x + clamp(uFace, 0.01, 0.99)) / 3.0, (vTile.y + clamp(vFace, 0.01, 0.99)) / 3.0);

          vec3 texCol;
          if (uHasMap > 0.5 && abs(vLocalNormal.y) < 0.75) {
            texCol = texture2D(uAtlas, atlasUv).rgb;
          } else {
            texCol = mix(colorCore, colorEdge * 1.4, 0.65);
          }

          float scan = 0.88 + 0.12 * sin(vLocalPos.y * 42.0 - uTime * 5.0);
          float pulseBand = smoothstep(0.86, 1.0, sin(vLocalPos.y * 6.5 - uTime * 6.0));
          float cornerDist = max(abs(vLocalPos.x), abs(vLocalPos.z));
          float edgeGlow = smoothstep(0.41, 0.50, cornerDist);
          float topRim = smoothstep(0.92, 1.0, vLocalPos.y);

          vec3 col = mix(colorCore, texCol, 0.86) * scan;
          vec3 rimCol = mix(colorEdge, colorGold, boost * 0.65);
          col += rimCol * (fresnel * 1.0 + edgeGlow * 0.75 + topRim * 0.95 + pulseBand * 0.4);

          if (glitch > 0.01) {
            float wireX = smoothstep(0.07, 0.0, abs(fract(uFace * 6.0) - 0.5));
            float wireY = smoothstep(0.07, 0.0, abs(fract(vLocalPos.y * 12.0 - uTime * 3.0) - 0.5));
            float wireD = smoothstep(0.08, 0.0, abs(fract((uFace + vLocalPos.y * 2.0) * 5.0) - 0.5));
            float wire = max(max(wireX, wireY), wireD);
            float flicker = 0.9 + 0.1 * sin(uTime * 8.0);
            col = mix(col, colorHot * 1.2 * flicker, clamp(wire * glitch * 1.25, 0.0, 1.0));
          }

          if (isComp < 0.5) {
            col *= (1.0 + topRim * 0.2 + boost * 0.12);
          }

          float alpha = clamp((0.88 + fresnel * 0.12) * opacity, 0.0, 1.0);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    })
  );

  const monolithInstanced = new THREE.InstancedMesh(prismGeo, monolithMat, TOTAL_BAR_INSTANCES);
  monolithInstanced.name = 'hockey_monoliths';
  monolithInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  monolithInstanced.frustumCulled = false;
  for (let i = 0; i < TOTAL_BAR_INSTANCES; i++) {
    _mat4.makeScale(0, 0, 0);
    monolithInstanced.setMatrixAt(i, _mat4);
  }
  monolithInstanced.instanceMatrix.needsUpdate = true;
  root.add(monolithInstanced);

  function setBarInstanceAttrs(idx, tileIndex, isComp, boost, opacity, glitch) {
    const col = tileIndex % 3;
    const row = Math.floor(tileIndex / 3);
    const o = idx * 4;
    barTileArray[o + 0] = col;
    barTileArray[o + 1] = row;
    barTileArray[o + 2] = isComp ? 1.0 : 0.0;
    barTileArray[o + 3] = boost ? 1.0 : 0.0;
    barAnimArray[o + 0] = opacity;
    barAnimArray[o + 1] = glitch;
    barTileAttr.needsUpdate = true;
    barAnimAttr.needsUpdate = true;
  }

  const stubState = { x: 0, z: 0, yaw: 0 };
  const pillarPool = [];
  for (let i = 0; i < MAX_PILLARS; i++) {
    pillarPool.push({
      slotIndex: i,
      active: false,
      pillarId: '',
      x: 0,
      z: 0,
      yaw: 0,
      width: 2,
      depth: 1.5,
      targetHeight: 3,
      age: 0,
      lingerSec: 1.15,
      glitching: false,
      glitchVal: 0,
      opacity: 1,
      shattered: false,
      fadeAge: 0,
      barIndex: 0,
      tileIndex: 0,
      boost: false,
      isApex: false,
    });
  }

  // --------------------------------------------------------------------------
  // 5.4 HDR WAFER-GOLD EXPONENTIAL TRENDLINE RIBBON + SCULPTED 3D ARROWHEAD
  // --------------------------------------------------------------------------
  const RIBBON_SEGMENTS = 36;
  const ribbonPositions = new Float32Array((RIBBON_SEGMENTS + 1) * 2 * 3);
  const ribbonUvs = new Float32Array((RIBBON_SEGMENTS + 1) * 2 * 2);
  const ribbonIndices = [];
  for (let i = 0; i < RIBBON_SEGMENTS; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    ribbonIndices.push(a, b, c, b, d, c);
  }
  for (let i = 0; i <= RIBBON_SEGMENTS; i++) {
    const t = i / RIBBON_SEGMENTS;
    ribbonUvs[i * 4 + 0] = t;
    ribbonUvs[i * 4 + 1] = 0;
    ribbonUvs[i * 4 + 2] = t;
    ribbonUvs[i * 4 + 3] = 1;
  }
  const ribbonGeo = track(new THREE.BufferGeometry());
  ribbonGeo.setAttribute('position', new THREE.BufferAttribute(ribbonPositions, 3));
  ribbonGeo.setAttribute('uv', new THREE.BufferAttribute(ribbonUvs, 2));
  ribbonGeo.setIndex(ribbonIndices);

  const ribbonMat = track(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uGrow: { value: 0 },
        uColorGold: { value: new THREE.Color(0xffc845) },
        uColorHot: { value: new THREE.Color(0xfff6d2) },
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
        uniform float uGrow;
        uniform vec3 uColorGold;
        uniform vec3 uColorHot;
        varying vec2 vUv;
        void main() {
          if (vUv.x > uGrow) discard;
          float core = 1.0 - abs(vUv.y * 2.0 - 1.0);
          core = pow(clamp(core, 0.0, 1.0), 1.6);
          float streak = 0.88 + 0.12 * sin(vUv.x * 28.0 - uTime * 8.0);
          float headGlow = smoothstep(max(0.0, uGrow - 0.14), uGrow, vUv.x);
          vec3 col = mix(uColorGold, uColorHot, clamp(core * 0.85 + headGlow * 0.7, 0.0, 1.0));
          col *= (1.4 + headGlow * 0.9) * streak;
          float alpha = clamp(core * uOpacity, 0.0, 1.0);
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    })
  );
  const ribbonMesh = new THREE.Mesh(ribbonGeo, ribbonMat);
  ribbonMesh.visible = false;
  ribbonMesh.frustumCulled = false;
  root.add(ribbonMesh);

  // Sculpted Wafer-Gold 3D Keynote Arrowhead (chamfered diamond cone pointing along +Z, oriented via lookAt!)
  const arrowGeo = track(new THREE.ConeGeometry(1.05, 2.55, 4));
  // Cone points along +Y by default; rotate +PI/2 around X so tip points cleanly along +Z (forward for lookAt!)
  arrowGeo.rotateX(Math.PI / 2);
  arrowGeo.scale(1.25, 0.55, 1.0); // Sleek wide stock-chart arrowhead silhouette!
  const arrowMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xffd86b,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const arrowMesh = new THREE.Mesh(arrowGeo, arrowMat);
  arrowMesh.visible = false;
  root.add(arrowMesh);

  // --------------------------------------------------------------------------
  // 5.5 INSTANCED FLOOR SHOCKWAVE RINGS (1 DRAW CALL, 1 SHARED SHADER!)
  // --------------------------------------------------------------------------
  const MAX_RINGS = 6;
  const ringGeo = track(new THREE.PlaneGeometry(2, 2));
  ringGeo.rotateX(-Math.PI / 2);
  const ringStateArray = new Float32Array(MAX_RINGS * 4);
  const ringStateAttr = new THREE.InstancedBufferAttribute(ringStateArray, 4);
  ringStateAttr.setUsage(THREE.DynamicDrawUsage);
  ringGeo.setAttribute('aRing', ringStateAttr);

  const ringMat = track(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      vertexShader: /* glsl */ `
        attribute vec4 aRing;
        varying vec2 vUv;
        varying vec4 vRing;
        void main() {
          vUv = uv;
          vRing = aRing;
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec2 vUv;
        varying vec4 vRing;
        void main() {
          float opacity = vRing.y;
          if (opacity < 0.01) discard;
          float prog = clamp(vRing.x, 0.0, 1.0);
          float isGold = vRing.z;

          vec2 p = vUv * 2.0 - 1.0;
          float r = length(p);
          if (r > 1.0) discard;
          float rad = mix(0.1, 0.96, 1.0 - pow(1.0 - prog, 2.4));
          float thick = mix(0.20, 0.06, prog);
          float d = abs(r - rad);
          float wave = smoothstep(thick, 0.0, d);
          float fade = 1.0 - smoothstep(0.35, 1.0, prog);

          vec3 baseCol = mix(vec3(0.30, 1.00, 0.10), vec3(1.00, 0.78, 0.27), isGold);
          vec3 coreCol = mix(baseCol, vec3(1.00, 0.96, 0.80), 0.45);
          vec3 col = mix(baseCol, coreCol, smoothstep(thick * 0.45, 0.0, d)) * 1.5;
          float a = wave * fade * opacity * smoothstep(0.0, 0.18, prog) * 0.9;
          if (a < 0.01) discard;
          gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));
        }
      `,
    })
  );

  const ringInstanced = new THREE.InstancedMesh(ringGeo, ringMat, MAX_RINGS);
  ringInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  ringInstanced.frustumCulled = false;
  floorMark(ringInstanced, FLOOR.WAVE);
  const ringPool = [];
  for (let i = 0; i < MAX_RINGS; i++) {
    _mat4.makeScale(0, 0, 0);
    ringInstanced.setMatrixAt(i, _mat4);
    ringPool.push({ active: false, x: 0, z: 0, age: 0, duration: 0.45, maxScale: 4, isGold: 0 });
  }
  ringInstanced.instanceMatrix.needsUpdate = true;
  root.add(ringInstanced);
  let ringCursor = 0;

  function spawnRing(x, z, maxRadius, duration, colorHex) {
    const idx = ringCursor;
    const r = ringPool[idx];
    ringCursor = (ringCursor + 1) % MAX_RINGS;
    r.active = true;
    r.x = x;
    r.z = z;
    r.age = 0;
    r.duration = duration;
    r.maxScale = maxRadius;
    r.isGold = colorHex === 0xffc845 || colorHex === 0xffd257 ? 1.0 : 0.0;

    _pos.set(x, floorY(FLOOR.WAVE), z);
    _quat.identity();
    _scale.set(maxRadius, 1, maxRadius);
    _mat4.compose(_pos, _quat, _scale);
    ringInstanced.setMatrixAt(idx, _mat4);
    ringInstanced.instanceMatrix.needsUpdate = true;

    const o = idx * 4;
    ringStateArray[o + 0] = 0;
    ringStateArray[o + 1] = 1;
    ringStateArray[o + 2] = r.isGold;
    ringStateAttr.needsUpdate = true;
  }

  // --------------------------------------------------------------------------
  // 5.6 POOLED INSTANCED CRYSTAL SHARDS & SPARKS (1 SINGLE DRAW CALL!)
  // --------------------------------------------------------------------------
  const MAX_SHARDS = 160;
  const shardGeo = track(new THREE.OctahedronGeometry(0.18, 0));
  const shardMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const shardInstanced = new THREE.InstancedMesh(shardGeo, shardMat, MAX_SHARDS);
  shardInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  shardInstanced.frustumCulled = false;
  shardInstanced.count = MAX_SHARDS;
  root.add(shardInstanced);

  const shards = [];
  for (let i = 0; i < MAX_SHARDS; i++) {
    shards.push({
      active: false,
      x: 0, y: -50, z: 0,
      vx: 0, vy: 0, vz: 0,
      rx: 0, ry: 0, rz: 0,
      vrx: 0, vry: 0, vrz: 0,
      sx: 1, sy: 1, sz: 1,
      age: 0,
      life: 1,
    });
    _mat4.makeScale(0, 0, 0);
    shardInstanced.setMatrixAt(i, _mat4);
    shardInstanced.setColorAt(i, _color.setHex(0x4cff1a));
  }
  shardInstanced.instanceMatrix.needsUpdate = true;
  if (shardInstanced.instanceColor) shardInstanced.instanceColor.needsUpdate = true;
  let shardCursor = 0;

  function spawnShardBurst(x, y, z, count, speed, spreadY, colorHex, scaleRange = [0.6, 1.5]) {
    let seed = ((x * 73.1 + z * 131.7 + shardCursor * 17.3) % 1000) + 1000;
    const nextRand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed & 0xffff) / 0xffff;
    };

    for (let i = 0; i < count; i++) {
      const sh = shards[shardCursor];
      const idx = shardCursor;
      shardCursor = (shardCursor + 1) % MAX_SHARDS;

      const ang = nextRand() * Math.PI * 2;
      const spd = speed * (0.45 + nextRand() * 0.85);
      sh.active = true;
      sh.x = x + (nextRand() - 0.5) * 0.9;
      sh.y = y + nextRand() * spreadY;
      sh.z = z + (nextRand() - 0.5) * 0.9;
      sh.vx = Math.cos(ang) * spd;
      sh.vy = (2.8 + nextRand() * 7.2) * (speed / 7.5);
      sh.vz = Math.sin(ang) * spd;
      sh.rx = nextRand() * 6.28;
      sh.ry = nextRand() * 6.28;
      sh.rz = nextRand() * 6.28;
      sh.vrx = (nextRand() - 0.5) * 14;
      sh.vry = (nextRand() - 0.5) * 14;
      sh.vrz = (nextRand() - 0.5) * 14;
      const baseS = scaleRange[0] + nextRand() * (scaleRange[1] - scaleRange[0]);
      sh.sx = baseS * (0.6 + nextRand() * 0.6);
      sh.sy = baseS * (1.2 + nextRand() * 1.1); // shard crystal slivers!
      sh.sz = baseS * (0.5 + nextRand() * 0.5);
      sh.age = 0;
      sh.life = 0.55 + nextRand() * 0.65;

      _color.setHex(colorHex);
      shardInstanced.setColorAt(idx, _color);
    }
    if (shardInstanced.instanceColor) shardInstanced.instanceColor.needsUpdate = true;
  }

  // Recycled dynamic impact flash PointLight (intensity 0 when idle)
  const flashLight = new THREE.PointLight(0x4cff1a, 0, 16, 1.8);
  flashLight.position.set(0, 2, 0);
  root.add(flashLight);
  // One light runs along with the bars: it swells, travels and fades, instead of jumping from bar to bar at full strength
  const lightColor = new THREE.Color(0x4cff1a);
  const lightAt = new THREE.Vector3(0, 2, 0);
  let lightShown = 0;
  function aimLight(x, y, z, strength) {
    lightAt.set(x, y, z);
    vis.lightIntensity = Math.max(vis.lightIntensity, strength);
    if (lightShown < 0.05) {
      flashLight.position.copy(lightAt);
      flashLight.color.copy(lightColor);
    }
  }

  // --------------------------------------------------------------------------
  // 5.7 LIVE CAST VISUAL STATE
  // --------------------------------------------------------------------------
  const vis = {
    time: 0,
    gridActive: false,
    gridFade: 0,
    originX: 0,
    originZ: 0,
    baseYaw: 0,
    curveRad: 0,
    guidanceRaised: false,
    flashIntensity: 0,
    inflectionIntensity: 0,
    stubActive: false,
    stubCrushed: false,
    stubAge: 0,
    ribbonActive: false,
    ribbonGrow: 0,
    ribbonFade: 0,
    arrowActive: false,
    arrowDetonated: false,
    arrowScale: 0,
    arrowFade: 0,
    lightIntensity: 0,
    posterSynergy: false,
    calloutActive: false,
    calloutAge: 0,
    calloutBaseY: 6.5,
    // Auto-sync tracker for IntegratedGameController fallback mode (if sim didn't call plugin hooks directly)
    autoSyncKey: '',
    autoSyncActiveElapsed: 0,
    autoSyncNextBar: 0,
    autoSyncInflected: false,
    autoSyncApexDone: false,
  };

  function trendlineHeightAt(t, guidanceRaised) {
    // Rides cleanly +0.80m ABOVE all 6 escalating monolith tops, crowning NEXT GEN with the 3D Arrowhead!
    const hMult = guidanceRaised ? 1.11 : 1.0;
    const baseEnvelope = 1.95 + 1.85 * t + 7.45 * Math.pow(t, 2.0);
    return baseEnvelope * hMult;
  }

  function rebuildTrendlineRibbon(originX, originZ, baseYaw, curveRad, guidanceRaised) {
    const posAttr = ribbonGeo.attributes.position;
    const arr = posAttr.array;
    const maxDist = HOCKEY_STICK_TUNING.apexBurstDist;
    const halfWidth = guidanceRaised ? 0.46 : 0.36;

    for (let i = 0; i <= RIBBON_SEGMENTS; i++) {
      const t = i / RIBBON_SEGMENTS;
      const dist = 1.6 + t * (maxDist - 1.6);
      const pt = computeHockeyStickPoint(originX, originZ, baseYaw, curveRad, dist, 0);
      const h = trendlineHeightAt(t, guidanceRaised);
      const rx = Math.cos(pt.yaw) * halfWidth;
      const rz = -Math.sin(pt.yaw) * halfWidth;

      // Tilted ribbon strip so it stays wide and luminous from BOTH behind-boss and side cameras!
      const o = i * 6;
      arr[o + 0] = pt.x - rx;
      arr[o + 1] = h - 0.16;
      arr[o + 2] = pt.z - rz;
      arr[o + 3] = pt.x + rx;
      arr[o + 4] = h + 0.28;
      arr[o + 5] = pt.z + rz;
    }
    posAttr.needsUpdate = true;

    // Crown the NEXT GEN monolith with the sculpted 3D Wafer-Gold Arrowhead tangent to the ascending curve!
    const prevPt = computeHockeyStickPoint(originX, originZ, baseYaw, curveRad, maxDist - 1.4, 0);
    const tipPt = computeHockeyStickPoint(originX, originZ, baseYaw, curveRad, maxDist - 0.35, 0);
    const prevH = trendlineHeightAt(0.90, guidanceRaised);
    const tipH = trendlineHeightAt(1.0, guidanceRaised) + 0.35;
    arrowMesh.position.set(tipPt.x, tipH, tipPt.z);
    arrowMesh.lookAt(
      tipPt.x + (tipPt.x - prevPt.x),
      tipH + (tipH - prevH),
      tipPt.z + (tipPt.z - prevPt.z)
    );
  }

  function allocatePillar(payload) {
    let slot = pillarPool.find((p) => !p.active);
    if (!slot) {
      // Recycle oldest
      slot = pillarPool.reduce((oldest, cur) => (cur.age > oldest.age ? cur : oldest), pillarPool[0]);
    }
    slot.active = true;
    slot.pillarId = payload.pillarId || `p_${Math.random()}`;
    slot.x = payload.x ?? 0;
    slot.z = payload.z ?? 0;
    slot.yaw = payload.yaw ?? 0;
    slot.width = payload.width ?? 2.2;
    slot.depth = payload.depth ?? 1.5;
    slot.targetHeight = payload.height ?? 5.0;
    slot.age = 0;
    slot.lingerSec = payload.lingerSec ?? 1.15;
    slot.glitching = false;
    slot.glitchVal = 0;
    slot.opacity = 1;
    slot.shattered = false;
    slot.fadeAge = 0;
    slot.barIndex = payload.barIndex ?? 0;
    slot.isApex = Boolean(payload.isApex);
    slot.boost = Boolean(payload.guidanceRaised || slot.isApex);

    let tileIndex = clamp(slot.barIndex, 0, HOCKEY_STICK_BARS.length - 1);
    if (payload.isFlanker) {
      tileIndex = payload.label === 'BEAR' ? 7 : 8;
    }
    slot.tileIndex = tileIndex;
    setBarInstanceAttrs(slot.slotIndex, tileIndex, false, slot.boost, 1.0, 0.0);

    _pos.set(slot.x, 0, slot.z);
    _euler.set(0, slot.yaw, 0);
    _quat.setFromEuler(_euler);
    _scale.set(slot.width, 0.05, slot.depth);
    _mat4.compose(_pos, _quat, _scale);
    monolithInstanced.setMatrixAt(slot.slotIndex, _mat4);
    monolithInstanced.instanceMatrix.needsUpdate = true;
    return slot;
  }

  // --------------------------------------------------------------------------
  // 5.8 VFX EVENT HANDLER (BRIDGES SIM emitVfx -> THREE.JS SPECTACLE)
  // --------------------------------------------------------------------------
  function handleVfxEvent(kind, payload = {}) {
    if (kind === 'hockey_stick_windup') {
      vis.gridActive = true;
      vis.gridIdle = 0;
      vis.originX = payload.x ?? 0;
      vis.originZ = payload.z ?? 0;
      vis.baseYaw = payload.yaw ?? 0;
      vis.curveRad = payload.curveRad ?? 0;
      vis.guidanceRaised = false;
      vis.posterSynergy = Boolean(payload.posterSynergy);
      vis.flashIntensity = 0;
      vis.inflectionIntensity = 0;

      // Show tiny sad gray "OTHER GUYS: 1x" competitor stub ahead of boss (slot 10)!
      vis.stubActive = true;
      vis.stubCrushed = false;
      vis.stubAge = 0;
      const stPt = computeHockeyStickPoint(vis.originX, vis.originZ, vis.baseYaw, 0, 1.5, -0.95);
      stubState.x = stPt.x;
      stubState.z = stPt.z;
      stubState.yaw = vis.baseYaw;
      setBarInstanceAttrs(COMPETITOR_SLOT, 6, true, false, 1.0, 0.0);
      _pos.set(stPt.x, 0, stPt.z);
      _euler.set(0, vis.baseYaw, 0);
      _quat.setFromEuler(_euler);
      _scale.set(0.72, 0.85, 0.55);
      _mat4.compose(_pos, _quat, _scale);
      monolithInstanced.setMatrixAt(COMPETITOR_SLOT, _mat4);
      monolithInstanced.instanceMatrix.needsUpdate = true;

      gridMesh.position.set(vis.originX, 0, vis.originZ);
      gridMesh.rotation.set(0, vis.baseYaw, 0);
      gridMesh.visible = true;
      gridMat.uniforms.uProgress.value = 0;
      gridMat.uniforms.uInflection.value = 0;
      return;
    }

    if (kind === 'hockey_windup_update') {
      vis.originX = payload.x ?? vis.originX;
      vis.originZ = payload.z ?? vis.originZ;
      vis.baseYaw = payload.yaw ?? vis.baseYaw;
      vis.curveRad = payload.curveRad ?? vis.curveRad;
      vis.guidanceRaised = Boolean(payload.guidanceRaised);

      const L = HOCKEY_STICK_TUNING.curveReferenceLength;
      const curveScale = Math.tan(clamp(vis.curveRad, -0.65, 0.65)) * L * 0.55;
      gridMesh.position.set(vis.originX, 0, vis.originZ);
      gridMesh.rotation.set(0, vis.baseYaw, 0);
      gridMat.uniforms.uCurveScale.value = curveScale;
      gridMat.uniforms.uProgress.value = payload.progress ?? 0;

      if (vis.stubActive && !vis.stubCrushed) {
        const stPt = computeHockeyStickPoint(vis.originX, vis.originZ, vis.baseYaw, 0, 1.5, -0.95);
        stubState.x = stPt.x;
        stubState.z = stPt.z;
        stubState.yaw = vis.baseYaw;
      }
      return;
    }

    if (kind === 'hockey_guidance_raised') {
      vis.guidanceRaised = true;
      vis.flashIntensity = 0.7;
      spawnRing(payload.x ?? vis.originX, payload.z ?? vis.originZ, 3.4, 0.36, 0xffc845);
      return;
    }

    if (kind === 'hockey_release_flash') {
      vis.flashIntensity = 1.35;
      vis.stubCrushed = true;
      vis.stubAge = 0;
      // Crush "OTHER GUYS 1x" into gray-red sparks!
      spawnShardBurst(stubState.x, 0.3, stubState.z, 18, 6.0, 0.6, 0x9aa4b0, [0.4, 0.9]);
      spawnRing(payload.x ?? vis.originX, payload.z ?? vis.originZ, 2.8, 0.28, 0xffd257);

      // Prepare & launch the luminous Wafer-Gold exponential trendline ribbon!
      vis.ribbonActive = true;
      vis.ribbonGrow = 0.05;
      vis.ribbonFade = 1.0;
      vis.arrowActive = true;
      vis.arrowDetonated = false;
      vis.arrowScale = 0.25;
      vis.arrowFade = 1.0;
      rebuildTrendlineRibbon(vis.originX, vis.originZ, vis.baseYaw, vis.curveRad, vis.guidanceRaised);
      ribbonMesh.visible = true;
      arrowMesh.visible = true;
      return;
    }

    if (kind === 'hockey_inflection_flash') {
      vis.inflectionIntensity = 1.4;
      vis.flashIntensity = 1.1;
      const pt = computeHockeyStickPoint(vis.originX, vis.originZ, vis.baseYaw, vis.curveRad, 8.8, 0);
      spawnRing(pt.x, pt.z, 5.2, 0.42, 0xffc845);
      lightColor.setHex(0xffc845);
      aimLight(pt.x, 2.4, pt.z, 5);

      // Launch floating holographic KeyPulse slide callout ("Y-AXIS: [OMITTED]" / "GUIDANCE RAISED ▲")!
      calloutMat.map = vis.posterSynergy
        ? calloutTexPoster
        : (vis.guidanceRaised ? calloutTexGuided : calloutTexDefault);
      calloutMat.needsUpdate = true;
      calloutSprite.position.set(pt.x, 5.6, pt.z);
      calloutSprite.visible = true;
      vis.calloutActive = true;
      vis.calloutAge = 0;
      vis.calloutBaseY = 5.6;
      return;
    }

    if (kind === 'hockey_bar_spawn') {
      allocatePillar(payload);
      const isStage2 = (payload.stage ?? 1) === 2;
      const bx = payload.x ?? 0;
      const bz = payload.z ?? 0;
      spawnRing(
        bx,
        bz,
        isStage2 ? (payload.width ?? 3.0) * 1.35 : 2.3,
        isStage2 ? 0.48 : 0.30,
        payload.isApex ? 0xffd257 : 0x4cff1a
      );
      spawnShardBurst(
        bx,
        0.2,
        bz,
        isStage2 ? 22 : 10,
        isStage2 ? 8.5 : 5.2,
        isStage2 ? 1.8 : 0.6,
        payload.isApex ? 0xffd257 : 0x4cff1a,
        isStage2 ? [0.7, 1.6] : [0.4, 0.9]
      );

      // Native VFXManager synergy: persistent obsidian floor scorch scars + GPU emerald ember column!
      if (vfxMgr) {
        if (isStage2 && !payload.isFlanker && typeof vfxMgr.spawnDecal === 'function') {
          vfxMgr.spawnDecal({
            pos: { x: bx, y: 0.012, z: bz },
            type: 'scorch',
            radius: (payload.width ?? 3.0) * 0.85,
            color: payload.isApex ? 0xffc845 : 0x4cff1a,
            persistent: true,
          });
        }
        if (vfxMgr.particles && typeof vfxMgr.particles.spawnGlow === 'function') {
          const emberCount = isStage2 ? 14 : 6;
          for (let k = 0; k < emberCount; k++) {
            const ang = (k / emberCount) * Math.PI * 2;
            const rr = 0.6 + (k % 3) * 0.45;
            vfxMgr.particles.spawnGlow({
              x: bx + Math.cos(ang) * rr,
              y: 0.3 + (k % 4) * 0.6,
              z: bz + Math.sin(ang) * rr,
              vx: Math.cos(ang) * 1.8,
              vy: 4.5 + (k % 5) * 1.6,
              vz: Math.sin(ang) * 1.8,
              color: payload.isApex ? 0xffc845 : 0x4cff1a,
              colorEnd: 0x067a3e,
              size: isStage2 ? 0.32 : 0.2,
              sizeEnd: 0.04,
              life: 0.55 + (k % 3) * 0.18,
              gravity: -4.0,
              intensity: 1.6,
            });
          }
        }
      }

      lightColor.setHex(payload.isApex ? 0xffc845 : 0x4cff1a);
      aimLight(bx, Math.min(5.0, (payload.height ?? 3) * 0.45), bz, payload.isApex ? 7.5 : isStage2 ? 5.5 : 3.2);
      return;
    }

    if (kind === 'hockey_apex_detonate') {
      const x = payload.x ?? 0;
      const z = payload.z ?? 0;
      const rad = payload.radius ?? 4.5;
      spawnRing(x, z, rad * 1.45, 0.58, 0xffc845);
      spawnRing(x, z, rad * 1.15, 0.44, 0x4cff1a);
      spawnShardBurst(x, 1.5, z, 42, 12.5, 4.5, 0xffd257, [0.8, 1.9]);
      if (vfxMgr) {
        if (typeof vfxMgr.pulseScreen === 'function') {
          vfxMgr.pulseScreen(0xffc845, 0.03, 0.6);
        }
        if (typeof vfxMgr.spawnShockwave === 'function') {
          vfxMgr.spawnShockwave({
            pos: { x, y: 0.2, z },
            dome: true,
            startRadius: 0.8,
            endRadius: rad * 1.2,
            duration: 0.45,
            color: 0xffc845,
          });
        }
      }
      lightColor.setHex(0xffd257);
      aimLight(x, 4.0, z, 8.5);
      vis.arrowDetonated = true;
      vis.gridActive = false;
      return;
    }

    if (kind === 'hockey_pillar_glitch') {
      const p = pillarPool.find((slot) => slot.active && slot.pillarId === payload.pillarId);
      if (p) p.glitching = true;
      return;
    }

    if (kind === 'hockey_pillar_shatter') {
      const p = pillarPool.find((slot) => slot.active && slot.pillarId === payload.pillarId);
      if (p) {
        p.shattered = true;
        p.glitching = false;
        p.lingerSec = Math.min(p.lingerSec, p.age); // sinks and fades from here on
      }
      spawnRing(payload.x ?? 0, payload.z ?? 0, (payload.radius ?? 2.8) * 1.2, 0.38, 0x4cff1a);
      spawnShardBurst(
        payload.x ?? 0,
        0.5,
        payload.z ?? 0,
        28,
        9.5,
        Math.min(7.5, payload.height ?? 5.0),
        0x4cff1a,
        [0.6, 1.5]
      );
      return;
    }

    if (kind === 'hockey_recovery') {
      vis.gridActive = false;
      return;
    }

    if (kind === 'hockey_hit_spark') {
      spawnShardBurst(
        payload.x ?? 0,
        payload.y ?? 1.2,
        payload.z ?? 0,
        payload.isRollCatch ? 26 : 14,
        9.0,
        0.8,
        payload.isRollCatch ? 0xffd257 : 0x4cff1a,
        [0.5, 1.2]
      );
    }
  }

  // --------------------------------------------------------------------------
  // 5.9 PER-FRAME ANIMATION UPDATE (ZERO ALLOCATIONS!)
  // --------------------------------------------------------------------------
  function syncFromSimFallback(simState, safeDt) {
    // If an external runner (e.g. IntegratedGameController) executes p1_hockey_stick
    // without calling our plugin sim hooks, drive the full 3D spectacle cleanly from simState!
    const boss = simState?.boss;
    const act = boss?.activeAttack;
    const atkId = act?.attackId || act?.def?.id || boss?.currentAttack?.id;
    if (atkId !== 'p1_hockey_stick') {
      if (vis.autoSyncKey) {
        vis.autoSyncKey = '';
      }
      return;
    }
    // Skip fallback if our real sim hooks already populated custom.hockeyStick!
    if (act?.custom?.hockeyStick?.castId) return;

    const bc = getBossCoords(boss);
    const stage = act?.stage || boss?.actionState || 'WINDUP';
    const castKey = `${act?.startedAt ?? act?.elapsed === 0 ? vis.time : vis.autoSyncKey || 'cast'}`;
    if (!vis.autoSyncKey && stage === 'WINDUP') {
      vis.autoSyncKey = `auto_${vis.time.toFixed(3)}`;
      vis.autoSyncActiveElapsed = 0;
      vis.autoSyncNextBar = 0;
      vis.autoSyncInflected = false;
      vis.autoSyncApexDone = false;
      handleVfxEvent('hockey_stick_windup', { x: bc.x, z: bc.z, yaw: bc.yaw, curveRad: 0 });
    }
    if (stage === 'WINDUP') {
      const dur = Math.max(0.1, act?.windupSec ?? act?.def?.windup ?? HOCKEY_STICK_TUNING.windupSec);
      const prog = clamp((act?.stageElapsed ?? act?.elapsed ?? 0) / dur, 0, 1);
      const guided = (act?.delayHeldSec ?? 0) >= HOCKEY_STICK_TUNING.guidanceRaisedHoldSec;
      handleVfxEvent('hockey_windup_update', { x: bc.x, z: bc.z, yaw: bc.yaw, curveRad: 0, progress: prog, guidanceRaised: guided });
    } else if (stage === 'ACTIVE' || stage === 'RECOVERY') {
      if (vis.autoSyncNextBar === 0) {
        handleVfxEvent('hockey_release_flash', { x: vis.originX, z: vis.originZ, yaw: vis.baseYaw, curveRad: 0, guidanceRaised: vis.guidanceRaised });
      }
      vis.autoSyncActiveElapsed += safeDt;
      while (vis.autoSyncNextBar < HOCKEY_STICK_BARS.length && vis.autoSyncActiveElapsed >= HOCKEY_STICK_BARS[vis.autoSyncNextBar].triggerSec) {
        const bar = HOCKEY_STICK_BARS[vis.autoSyncNextBar++];
        const pt = computeHockeyStickPoint(vis.originX, vis.originZ, vis.baseYaw, 0, bar.dist, 0);
        handleVfxEvent('hockey_bar_spawn', {
          pillarId: `auto_${bar.id}`,
          barIndex: bar.index,
          stage: bar.stage,
          label: bar.label,
          metric: bar.metric,
          subtitle: bar.subtitle,
          x: pt.x,
          z: pt.z,
          yaw: pt.yaw,
          width: bar.width,
          depth: bar.depth,
          height: bar.height,
          isApex: bar.isApex,
          guidanceRaised: vis.guidanceRaised,
          lingerSec: bar.persistsAsHazard ? HOCKEY_STICK_TUNING.pillarLingerSec : 0.72,
        });
      }
      if (!vis.autoSyncInflected && vis.autoSyncActiveElapsed >= HOCKEY_STICK_TUNING.inflectionFlashSec) {
        vis.autoSyncInflected = true;
        handleVfxEvent('hockey_inflection_flash', {});
      }
      if (!vis.autoSyncApexDone && vis.autoSyncActiveElapsed >= HOCKEY_STICK_TUNING.apexBurstSec) {
        vis.autoSyncApexDone = true;
        const apexPt = computeHockeyStickPoint(vis.originX, vis.originZ, vis.baseYaw, 0, HOCKEY_STICK_TUNING.apexBurstDist, 0);
        handleVfxEvent('hockey_apex_detonate', { x: apexPt.x, z: apexPt.z, radius: HOCKEY_STICK_TUNING.apexBurstRadius });
      }
    }
  }

  function update(dt, simState = null) {
    const safeDt = Math.min(0.05, Math.max(0, dt || 0));
    vis.time += safeDt;
    if (simState) syncFromSimFallback(simState, safeDt);

    // 1. Floor holographic chart grid fade & pulses
    vis.flashIntensity = Math.max(0, vis.flashIntensity - safeDt * 2.6);
    vis.inflectionIntensity = Math.max(0, vis.inflectionIntensity - safeDt * 1.8);
    // Broken off in the wind-up: nobody reports the end of the attack, so the chart leaves by itself
    const running = simState?.boss?.activeAttack?.attackId === 'p1_hockey_stick';
    vis.gridIdle = running || !simState?.boss ? 0 : (vis.gridIdle || 0) + safeDt;
    if (vis.gridIdle > 1.6) vis.gridActive = false;
    vis.gridFade = glide(vis.gridFade, vis.gridActive ? 1 : 0, safeDt, 5, 2.2);
    vis.flashShown = glide(vis.flashShown || 0, vis.flashIntensity, safeDt, 7, 3);
    vis.inflShown = glide(vis.inflShown || 0, vis.inflectionIntensity, safeDt, 7, 3);
    if (!vis.gridActive && vis.gridFade <= 0.005) gridMesh.visible = false;
    if (gridMesh.visible) {
      gridMat.uniforms.uTime.value = vis.time;
      gridMat.uniforms.uOpacity.value = vis.gridFade;
      gridMat.uniforms.uFlash.value = vis.flashShown;
      gridMat.uniforms.uInflection.value = vis.inflShown;
      gridMat.uniforms.uGuidance.value = glide(gridMat.uniforms.uGuidance.value, vis.guidanceRaised ? 1 : 0, safeDt, 5, 5);
    }

    // 2. Competitor stub squash-flat comedy animation (instanced slot 10)
    monolithMat.uniforms.uTime.value = vis.time;
    let barsDirty = false;
    let barAttrsDirty = false;

    if (vis.stubActive) {
      barsDirty = true;
      barAttrsDirty = true;
      vis.stubAge += safeDt;
      if (vis.stubCrushed) {
        const squash = Math.max(0.04, 0.85 * Math.exp(-vis.stubAge * 26));
        const fade = clamp(1.0 - (vis.stubAge - 0.35) * 2.4, 0, 1);
        _pos.set(stubState.x, 0, stubState.z);
        _euler.set(0, stubState.yaw, 0);
        _quat.setFromEuler(_euler);
        _scale.set(0.98, squash, 0.78);
        _mat4.compose(_pos, _quat, _scale);
        monolithInstanced.setMatrixAt(COMPETITOR_SLOT, _mat4);
        barAnimArray[COMPETITOR_SLOT * 4 + 0] = fade;
        if (fade <= 0.01) {
          vis.stubActive = false;
          _mat4.makeScale(0, 0, 0);
          monolithInstanced.setMatrixAt(COMPETITOR_SLOT, _mat4);
        }
      } else {
        _pos.set(stubState.x, 0, stubState.z);
        _euler.set(0, stubState.yaw, 0);
        _quat.setFromEuler(_euler);
        _scale.set(0.72, 0.82 + Math.sin(vis.time * 28) * 0.04, 0.55);
        _mat4.compose(_pos, _quat, _scale);
        monolithInstanced.setMatrixAt(COMPETITOR_SLOT, _mat4);
      }
    }

    // 3. Erupting & lingering emerald crystal bar monoliths (1 InstancedMesh!) + Titanium plinth collars
    let plinthsDirty = false;
    for (let i = 0; i < MAX_PILLARS; i++) {
      const p = pillarPool[i];
      if (!p.active) {
        _mat4.makeScale(0, 0, 0);
        plinthInstanced.setMatrixAt(i, _mat4);
        continue;
      }
      barsDirty = true;
      barAttrsDirty = true;
      plinthsDirty = true;
      p.age += safeDt;

      // Explosive 110ms spring-overshoot rise out of the marble floor!
      const riseT = clamp(p.age / 0.11, 0, 1);
      let hScale;
      if (riseT < 1) {
        const inv = 1 - riseT;
        hScale = 1.0 - inv * inv * inv + Math.sin(riseT * Math.PI) * 0.14;
      } else {
        const settleT = clamp((p.age - 0.11) / 0.10, 0, 1);
        hScale = 1.0 + (1 - settleT) * 0.05 * Math.cos(settleT * Math.PI * 2);
      }

      if (p.glitching) {
        p.glitchVal = Math.min(1.0, p.glitchVal + safeDt * 4.5);
      }

      let curHeight = Math.max(0.05, p.targetHeight * hScale);
      if (p.age > p.lingerSec + (p.glitching ? 0.3 : 0)) {
        p.fadeAge += safeDt;
        const fade = clamp(1.0 - p.fadeAge * (p.shattered ? 5 : 2.8), 0, 1);
        p.opacity = fade;
        curHeight = Math.max(0.05, p.targetHeight * (0.4 + 0.6 * fade));
        if (fade <= 0.01) {
          p.active = false;
          p.opacity = 0;
          _mat4.makeScale(0, 0, 0);
          monolithInstanced.setMatrixAt(i, _mat4);
          plinthInstanced.setMatrixAt(i, _mat4);
          barAnimArray[i * 4 + 0] = 0;
          barAnimArray[i * 4 + 1] = 0;
          continue;
        }
      }

      _pos.set(p.x, 0, p.z);
      _euler.set(0, p.yaw, 0);
      _quat.setFromEuler(_euler);
      _scale.set(p.width, curHeight, p.depth);
      _mat4.compose(_pos, _quat, _scale);
      monolithInstanced.setMatrixAt(i, _mat4);
      barAnimArray[i * 4 + 0] = p.opacity;
      barAnimArray[i * 4 + 1] = p.glitchVal;

      // Anchored hexagonal brushed-titanium floor plinth collar
      const plinthPop = clamp(p.age / 0.08, 0, 1);
      const ps = plinthPop * p.opacity;
      _pos.set(p.x, 0.005, p.z);
      _scale.set(p.width * 0.92 * ps, ps, p.depth * 0.92 * ps);
      _mat4.compose(_pos, _quat, _scale);
      plinthInstanced.setMatrixAt(i, _mat4);
    }
    if (barsDirty) monolithInstanced.instanceMatrix.needsUpdate = true;
    if (barAttrsDirty) barAnimAttr.needsUpdate = true;
    if (plinthsDirty || vis.time < 0.1) plinthInstanced.instanceMatrix.needsUpdate = true;

    // 3b. Floating holographic KeyPulse slide callout ("Y-AXIS: [OMITTED]" / "GUIDANCE RAISED ▲")
    if (vis.calloutActive) {
      vis.calloutAge += safeDt;
      const inT = clamp(vis.calloutAge / 0.16, 0, 1);
      const outT = clamp(1.0 - (vis.calloutAge - 1.15) / 0.45, 0, 1);
      const alpha = inT * outT;
      calloutSprite.position.y = vis.calloutBaseY + vis.calloutAge * 1.45;
      const pop = 0.72 + 0.28 * Math.sin(inT * Math.PI * 0.5);
      calloutSprite.scale.set(5.6 * pop, 1.75 * pop, 1);
      calloutMat.opacity = alpha * 0.95;
      if (vis.calloutAge >= 1.62) {
        vis.calloutActive = false;
        calloutSprite.visible = false;
      }
    }

    // 4. Luminous Wafer-Gold Exponential Trendline Ribbon + 3D Arrowhead
    if (vis.ribbonActive) {
      vis.ribbonGrow = Math.min(1.0, vis.ribbonGrow + safeDt * 1.45);
      if (vis.ribbonGrow >= 1.0) {
        vis.ribbonFade = Math.max(0, vis.ribbonFade - safeDt * 1.1);
        if (vis.ribbonFade <= 0.01) {
          vis.ribbonActive = false;
          ribbonMesh.visible = false;
        }
      }
      ribbonMat.uniforms.uTime.value = vis.time;
      ribbonMat.uniforms.uGrow.value = vis.ribbonGrow;
      vis.ribbonShown = glide(vis.ribbonShown || 0, vis.ribbonFade, safeDt, 6, 3);
      ribbonMat.uniforms.uOpacity.value = vis.ribbonShown;
    }

    if (vis.arrowActive) {
      if (!vis.arrowDetonated) {
        // Grow crisply as the golden trendline nears the apex, then hover & pulse brightly until detonation!
        const targetS = vis.ribbonGrow >= 0.72 ? 1.45 + Math.sin(vis.time * 9) * 0.07 : 0.35 + vis.ribbonGrow;
        vis.arrowScale += (targetS - vis.arrowScale) * Math.min(1, safeDt * 12);
        vis.arrowFade = clamp((vis.ribbonGrow - 0.05) * 1.4, 0, 0.75);
        // Auto-fade safely if cast was interrupted before detonation
        if (vis.ribbonFade <= 0.05) vis.arrowDetonated = true;
      } else {
        vis.arrowScale += safeDt * 6;
        vis.arrowFade = Math.max(0, vis.arrowFade - safeDt * 3.2);
        if (vis.arrowFade <= 0.01) {
          vis.arrowActive = false;
          arrowMesh.visible = false;
        }
      }
      arrowMesh.scale.setScalar(vis.arrowScale);
      arrowMat.opacity = vis.arrowFade * 0.95;
    }

    // 5. Instanced ground shockwave rings (1 draw call!)
    let ringsDirty = false;
    let ringMatDirty = false;
    for (let i = 0; i < MAX_RINGS; i++) {
      const r = ringPool[i];
      if (!r.active) continue;
      ringsDirty = true;
      r.age += safeDt;
      const t = r.age / r.duration;
      const o = i * 4;
      if (t >= 1) {
        r.active = false;
        ringStateArray[o + 1] = 0;
        _mat4.makeScale(0, 0, 0);
        ringInstanced.setMatrixAt(i, _mat4);
        ringMatDirty = true;
      } else {
        ringStateArray[o + 0] = t;
      }
    }
    if (ringsDirty) ringStateAttr.needsUpdate = true;
    if (ringMatDirty) ringInstanced.instanceMatrix.needsUpdate = true;

    // 6. Instanced crystal shards & sparks (ballistic physics + floor bounce!)
    let shardsDirty = false;
    for (let i = 0; i < MAX_SHARDS; i++) {
      const sh = shards[i];
      if (!sh.active) continue;
      shardsDirty = true;
      sh.age += safeDt;
      if (sh.age >= sh.life) {
        sh.active = false;
        _mat4.makeScale(0, 0, 0);
        shardInstanced.setMatrixAt(i, _mat4);
        continue;
      }
      sh.vy -= 19.5 * safeDt;
      sh.x += sh.vx * safeDt;
      sh.y += sh.vy * safeDt;
      sh.z += sh.vz * safeDt;
      if (sh.y < 0.08) {
        sh.y = 0.08;
        sh.vy = Math.abs(sh.vy) * 0.35;
        sh.vx *= 0.72;
        sh.vz *= 0.72;
      }
      sh.rx += sh.vrx * safeDt;
      sh.ry += sh.vry * safeDt;
      sh.rz += sh.vrz * safeDt;

      const fade = 1.0 - clamp((sh.age / sh.life - 0.55) / 0.45, 0, 1);
      _pos.set(sh.x, sh.y, sh.z);
      _euler.set(sh.rx, sh.ry, sh.rz);
      _quat.setFromEuler(_euler);
      _scale.set(sh.sx * fade, sh.sy * fade, sh.sz * fade);
      _mat4.compose(_pos, _quat, _scale);
      shardInstanced.setMatrixAt(i, _mat4);
    }
    if (shardsDirty) {
      shardInstanced.instanceMatrix.needsUpdate = true;
    }

    // 7. Dynamic pooled PointLight flash decay
    if (vis.lightIntensity > 0 || lightShown > 0) {
      vis.lightIntensity = Math.max(0, vis.lightIntensity - safeDt * 14.0);
      lightShown = glide(lightShown, vis.lightIntensity, safeDt, 55, 14);
      const pull = Math.min(1, safeDt * 9);
      flashLight.position.lerp(lightAt, pull);
      flashLight.color.lerp(lightColor, pull);
      flashLight.intensity = lightShown;
    }
  }

  function reset() {
    vis.gridActive = false;
    vis.gridFade = 0;
    vis.stubActive = false;
    vis.ribbonActive = false;
    vis.arrowActive = false;
    vis.calloutActive = false;
    vis.autoSyncKey = '';
    vis.lightIntensity = 0;
    gridMesh.visible = false;
    ribbonMesh.visible = false;
    arrowMesh.visible = false;
    calloutSprite.visible = false;
    flashLight.intensity = 0;
    lightShown = 0;

    for (let i = 0; i < TOTAL_BAR_INSTANCES; i++) {
      _mat4.makeScale(0, 0, 0);
      monolithInstanced.setMatrixAt(i, _mat4);
      barAnimArray[i * 4 + 0] = 0;
      barAnimArray[i * 4 + 1] = 0;
    }
    monolithInstanced.instanceMatrix.needsUpdate = true;
    barAnimAttr.needsUpdate = true;

    for (let i = 0; i < MAX_PILLARS; i++) {
      pillarPool[i].active = false;
      _mat4.makeScale(0, 0, 0);
      plinthInstanced.setMatrixAt(i, _mat4);
    }
    plinthInstanced.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < MAX_RINGS; i++) {
      ringPool[i].active = false;
      ringStateArray[i * 4 + 1] = 0;
      _mat4.makeScale(0, 0, 0);
      ringInstanced.setMatrixAt(i, _mat4);
    }
    ringInstanced.instanceMatrix.needsUpdate = true;
    ringStateAttr.needsUpdate = true;
    for (let i = 0; i < MAX_SHARDS; i++) {
      shards[i].active = false;
      _mat4.makeScale(0, 0, 0);
      shardInstanced.setMatrixAt(i, _mat4);
    }
    shardInstanced.instanceMatrix.needsUpdate = true;
  }

  function dispose() {
    reset();
    if (root.parent) root.parent.remove(root);
    for (const res of disposables) {
      if (res && typeof res.dispose === 'function') res.dispose();
    }
    disposables.length = 0;
  }

  return {
    id: 'p1_hockey_stick',
    group: root,
    handleVfxEvent,
    update,
    reset,
    dispose,
  };
}
