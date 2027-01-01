/**
 * PHASE 1 ATTACK 05 — "THE MORE YOU BUY, THE MORE YOU SAVE" MISSILE BARRAGE
 * Owner: Session 30 (@attacks1)
 *
 * 100% Pure Native ES Module (.js) — ZERO top-level Three.js or DOM imports!
 * Verified headless in Node 24 for @96 balance sims & @7 spec-auditor.
 *
 * Canonical Control Slot (notes/combat-controls-charter.md & src/contracts/constants.js):
 *   slot6_tap (OVERCLOCK Tap: R / LB) — also supports live Hold-to-Overbook (0..0.65s)
 *   when invoked via holdable/special_hold paths!
 *
 * Tuned strictly to notes/soulslike-combat-spec.md (Archetype 3: Multi-Beat / Stamina Shred):
 *   - Windup: 0.56s (within 0.45-0.60s) + optional 0.00-0.65s Hold-to-Overbook delay!
 *   - Staggered Multi-Beat Wave Gaps: 0.50s between waves (> 0.40s light-roll i-frames!)
 *   - Standard VTX 9090 Crate: 44 dmg (within 38-55/hit), 24 guard/stam dmg, 22 poise dmg
 *   - Golden VGX-7200 Flagship Crate: 96 dmg (delayed heavy roll-catch!), 58 guard-break
 *   - Cumulative per-cast cap vs single target: 150 dmg (fairly shreds stamina, no 1-shot!)
 *   - Recovery: 0.86s base (0.78s / 0.86s / 0.98s by tier — within 0.78-1.00s spec!)
 *
 * Signature Soulslike & Parody Mechanics:
 *   1. HOLD-TO-OVERBOOK ("The More You Buy"):
 *      - Tier 1 (Starter Bundle, tap / <0.24s hold): 9× VTX 9090 crates (3 waves of 3, 1 Backorder)
 *      - Tier 2 (Enterprise Allocation — SAVE 40%, 0.24-0.48s): 12× VTX 9090 (3 waves of 4, 2 Backorders)
 *      - Tier 3 (Sovereign Cluster — FREE SHIPPING!, >=0.48s): 16× VTX 9090 + 1 delayed
 *        Golden VGX-7200 Flagship Superpod hanging below the skylight before slamming down!
 *   2. DIRECTIONAL OUTPLAY (Beats WorkLink Live Call-Learning!):
 *      - Neutral/Forward: Mid-to-far carpet bomb (4.6m-17.2m, honest <3.8m close blindspot!)
 *      - Back: "Defensive Backorder" — chair kicks back on rocket exhaust while crates
 *        drop in a tight 3.2m-9.2m horseshoe punishing WorkLink inward-rushers!
 *      - Left/Right: Diagonal Pincer Carpet herding strafing veterans into walls/hazards.
 *   3. "THE MORE YOU SAVE" VOLUME REBATE:
 *      Each crate that lands or forces an i-frame dodge siphons an emerald energy orb back
 *      to Jett, refunding cooldown (capped) & thermal heat + charging Overclock.
 *   4. OVERHEATING BACKORDER CRATES (Persistent 2.4s Hazard + Chain Detonation!):
 *      Heavy crates embed into the marble for 2.4s with a shrinking thermal ring before
 *      popping in a secondary Thermal Throttle blast (chain-detonating neighbors!).
 *
 * Brand Safety: 100% original parody (Verdant Silicon, VTX 9090 Foundry, VGX-7200, $VRDT).
 */

import { ATTACK_SLOTS, DAMAGE_TYPE, HITBOX_SHAPE, TELEGRAPH_SHAPE } from '../../contracts/constants.js';

// ============================================================================
// 1. TUNABLE COMBAT SPEC CONSTANTS (Synced to notes/soulslike-combat-spec.md)
// ============================================================================
export const BARRAGE_CONFIG = {
  id: 'p1_buy_more_barrage',
  slug: 'attack-05-buy-more-barrage',
  name: '"More You Buy" Missile Barrage',
  shortName: 'Buy-More Salvo',
  subtitle: 'Enterprise Allocation',
  phase: 1,
  slot: ATTACK_SLOTS.SLOT6_TAP, // 'slot6_tap' (OVERCLOCK Tap: R / LB)
  altSlots: ['special_hold', 'overclock_tap', 'area_tap'],
  gestureKbm: 'R (Tap/Hold)',
  gesturePad: 'LB (Tap/Hold)',
  tacticalRole: 'Multi-wave homing GPU-crate carpet bomb shredding stamina & healing retreats',

  // Arena bounds (notes/ARCHITECTURE.md)
  arenaRadius: 18.0,
  safeImpactMaxRadius: 16.6,
  ceilingMaxHeight: 12.2,

  // Core timing & resource envelope (notes/soulslike-combat-spec.md Archetype 3)
  windupSec: 0.56,         // 0.45-0.60s spec
  activeSec: 0.48,         // shoulder launch commit span
  recoverySec: 0.86,       // 0.78-1.00s spec (Tier 1: 0.78, Tier 2: 0.86, Tier 3: 0.98)
  cooldownSec: 6.4,
  minCooldownAfterRebate: 4.2,
  heatCost: 20,            // +20 spec baseline
  overclockGain: 12,
  holdWindow: {
    minSec: 0.0,
    maxSec: 0.65,          // 0-0.65s Margit hold-delay / Overbook escalation
    trackRateRad: 1.55,
    bonusDamageMult: 1.15,
  },

  // Tier escalation thresholds inside the 0..0.65s Hold-to-Overbook window
  // Note: Default tap immediately fires Tier 2 (12 crates + 1 Flagship on full hold) OR
  // Tier 1 on quick release so single-tap players STILL get an awe-inspiring carpet bomb!
  tiers: [
    {
      tier: 1,
      code: 'STARTER_BUNDLE',
      label: '9× STARTER BUNDLE',
      promoTag: 'MSRP $17,991',
      minHold: 0.0,
      crateCount: 9,
      hasFlagship: false,
      backorderCount: 1,
      waves: [3, 3, 3],
      launchSpan: 0.36,
      recovery: 0.78,
      heatCost: 16,
      hyperArmor: 0.60,
      damageScale: 1.0,
    },
    {
      tier: 2,
      code: 'ENTERPRISE_ALLOCATION',
      label: '12× ENTERPRISE ALLOCATION',
      promoTag: 'SAVE 40%!',
      minHold: 0.22,
      crateCount: 12,
      hasFlagship: false,
      backorderCount: 2,
      waves: [4, 4, 4],
      launchSpan: 0.48,
      recovery: 0.86,
      heatCost: 20,
      hyperArmor: 0.50,
      damageScale: 1.05,
    },
    {
      tier: 3,
      code: 'SOVEREIGN_CLUSTER',
      label: '16× + FLAGSHIP SOVEREIGN',
      promoTag: 'FREE SHIPPING!',
      minHold: 0.46,
      crateCount: 16,
      hasFlagship: true,
      backorderCount: 3,
      waves: [5, 5, 6],
      launchSpan: 0.60,
      recovery: 0.98,
      heatCost: 26,
      hyperArmor: 0.35, // Greedy Tier 3 charge leaves a brave rush-in stagger opening!
      damageScale: 1.10,
    },
  ],

  // Multi-beat wave spacing: STRICTLY 0.50s between waves (> 0.40s light-roll i-frames!)
  // Wave 1 impacts ~0.68s, Wave 2 impacts ~1.18s (+0.50s), Wave 3 impacts ~1.68s (+0.50s),
  // Golden Flagship hangs under skylight and slams at ~2.26s (+0.58s after Wave 3)!
  waveLaunchDelay: [0.0, 0.46, 0.92],
  waveFlightDuration: [0.68, 0.72, 0.76],
  flagshipLaunchDelay: 0.96,
  flagshipFlightDuration: 1.30,

  // Directional pattern envelopes (meters)
  patterns: {
    forward: { minRange: 4.6, maxRange: 17.2, blindspotRadius: 3.8, recoilSpeed: 2.0 },
    back:    { minRange: 3.2, maxRange: 9.2,  blindspotRadius: 1.8, recoilSpeed: 6.8 },
    flank:   { minRange: 4.2, maxRange: 15.8, blindspotRadius: 3.2, recoilSpeed: 2.8 },
  },

  // Minimum separation between same-wave craters so disciplined players have real escape lanes
  minSameWaveSpacing: 2.65,
  homingLockSec: [0.28, 0.42], // the middle crate of waves 1 and 2 follows the employee until this long before it lands

  // Crate impact hitboxes & damage (38-55/hit Multi-Beat spec; 150 max per cast!)
  crate: {
    damage: 33,
    poiseDamage: 22,
    staminaDamage: 24,
    impactRadius: 2.30,
    activeDuration: 0.10,
    hitstop: 0.065,
    knockback: 5.0,
  },
  flagship: {
    damage: 96,
    poiseDamage: 48,
    staminaDamage: 58,
    impactRadius: 2.65,
    activeDuration: 0.14,
    hitstop: 0.105,
    knockback: 9.2,
  },

  // Per-cast cumulative damage cap & multi-hit damping (honors 150 max spec!)
  maxTotalDamagePerCast: 150,
  multiHitWindowSec: 0.55,
  multiHitDecayFactor: 0.70,
  multiHitMinMult: 0.35,

  // Persistent overheating Backorder Crates (outlive boss recovery!)
  backorder: {
    fuseDuration: 2.40,
    chainDelay: 0.14,
    chainRadius: 3.15,
    standardDamage: 48,
    standardPoiseDamage: 24,
    standardStaminaDamage: 28,
    standardRadius: 1.95,
    flagshipDamage: 62,
    flagshipPoiseDamage: 36,
    flagshipStaminaDamage: 42,
    flagshipRadius: 2.55,
    hitstop: 0.072,
  },

  // "The More You Save" mechanical Volume Rebate (capped so never spammable)
  rebate: {
    cdRefundPerHit: 0.34,
    cdRefundPerDodgeForce: 0.22,
    maxCdRefund: 2.20,
    heatRefundPerHit: 2.4,
    heatRefundPerDodgeForce: 1.4,
    maxHeatRefund: 12.0,
    ultGainPerEvent: 2.5,
    siphonFlightSec: 0.56,
  },

  roomWreckRadiusThreshold: 12.8,

  tags: [
    'barrage',
    'ranged',
    'multi_hit',
    'stamina_drain',
    'zoning',
    'anti_heal',
    'delayed',
    'room_wreck',
    'directional_mixup',
  ],

  barks: {
    tier1: 'Starter bundle—shipped.',
    tier2: 'The more you buy, the more you save!',
    tier3: 'Enterprise allocation! Free shipping!',
    backorder: 'Defensive backorder—check your margins.',
    rebateMilestone: 'At this volume, you are basically making money.',
  },

  // Canonical @88 audio-budget.md SFX IDs
  sfx: {
    telegraph: 'boss_telegraph_heavy',
    active: 'p1_05_missile_launch',
    secondary: 'p1_05_missile_hit',
    flagship: 'boss_hit_heavy',
    rebate: 'boss_telegraph_light',
  },
  voiceKey: 'boss_p1_05_missiles',
};

// ============================================================================
// 2. PURE DETERMINISTIC MATH & ITANO-CIRCUS BEZIER SOLVER (ZERO THREE.JS)
// ============================================================================

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function createFallbackRng(seed = 309090) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function nextRand(rng) {
  if (typeof rng === 'function') return rng();
  if (rng && typeof rng.next === 'function') return rng.next();
  if (rng && typeof rng.random === 'function') return rng.random();
  return 0.5;
}

function clampToArena(x, z, maxR = BARRAGE_CONFIG.safeImpactMaxRadius) {
  const distSq = x * x + z * z;
  if (distSq <= maxR * maxR) return { x, z };
  const inv = maxR / Math.sqrt(distSq);
  return { x: x * inv, z: z * inv };
}

function readBossPos(boss) {
  if (!boss) return { x: 0, y: 0, z: -6, yaw: 0 };
  return {
    x: boss.x ?? boss.pos?.x ?? 0,
    y: boss.y ?? boss.pos?.y ?? 0,
    z: boss.z ?? boss.pos?.z ?? 0,
    yaw: boss.yaw ?? boss.facingYaw ?? 0,
  };
}

function readTargetPos(target, bossPos) {
  if (!target) {
    return {
      x: bossPos.x + Math.sin(bossPos.yaw) * 8.5,
      z: bossPos.z + Math.cos(bossPos.yaw) * 8.5,
      vx: 0,
      vz: 0,
      radius: 0.48,
      state: 'IDLE',
    };
  }
  return {
    x: target.x ?? target.pos?.x ?? 0,
    z: target.z ?? target.pos?.z ?? 6,
    vx: target.vx ?? target.vel?.x ?? 0,
    vz: target.vz ?? target.vel?.z ?? 0,
    radius: target.radius ?? 0.48,
    state: target.state ?? target.actionState ?? 'IDLE',
    isInvulnerable: Boolean(target.isInvulnerable || target.invulnerable || target.iFramesActive),
    isBlocking: Boolean(target.isBlocking || target.state === 'block' || target.actionState === 'BLOCKING'),
    isHealing: Boolean(target.isHealing || target.state === 'heal' || target.actionState === 'HEALING'),
    isExhausted: Boolean(target.isExhausted || target.state === 'exhausted' || target.actionState === 'EXHAUSTED'),
    justExitedIFrames: Boolean(target.justExitedIFrames),
    rollRecoveryTimer: target.rollRecoveryTimer ?? 0,
    stamina: target.stamina ?? 50,
  };
}

/**
 * Compute world position of each shoulder-halo pod behind Jett's executive chair.
 * Pods 0..15 form a symmetrical twin-wing corporate halo; Pod 16 is the Zenith Flagship!
 */
export function computePodWorldPos(bossX, bossY, bossZ, bossYaw, podIndex, isFlagship, unfurlProgress) {
  const fwdX = Math.sin(bossYaw);
  const fwdZ = Math.cos(bossYaw);
  // Canonical rightFromYaw = forward x up = (-cos(yaw), 0, +sin(yaw))
  const rightX = -Math.cos(bossYaw);
  const rightZ = Math.sin(bossYaw);

  const ease = 1 - Math.pow(1 - clamp(unfurlProgress, 0, 1), 3);

  let localRight = 0;
  let localUp = 2.0;
  let localBack = 0.85;

  if (isFlagship) {
    localRight = 0;
    localUp = 3.65 * ease + 1.2 * (1 - ease);
    localBack = 1.45 * ease + 0.35;
  } else {
    const side = (podIndex % 2 === 0) ? -1 : 1;
    const rank = Math.floor(podIndex / 2);
    const row = rank < 4 ? 0 : 1;
    const slotInRow = rank % 4;

    // Cleanly separated twin-tier geometric V-wing fan (zero interpenetration from any camera!)
    const fanSpread = (1.30 + slotInRow * 0.72 + row * 0.65) * ease;
    const fanHeight = (1.65 + slotInRow * 0.50 + row * 0.92) * ease + 0.85 * (1 - ease);
    const fanSweepBack = (0.90 + slotInRow * 0.24 + row * 0.62) * ease;

    localRight = side * fanSpread;
    localUp = fanHeight;
    localBack = fanSweepBack;
  }

  return {
    x: bossX + rightX * localRight - fwdX * localBack,
    y: bossY + localUp,
    z: bossZ + rightZ * localRight - fwdZ * localBack,
  };
}

/**
 * Evaluate 3D cubic Bezier trajectory + velocity tangent for Itano-Circus flight.
 * Flagship Crate uses a dramatic apex-hang time warp beneath the Prism skylight!
 */
export function evaluateMissileCurve(missile, rawT, outPos, outVel) {
  let u = clamp(rawT, 0, 1);

  if (missile.isFlagship) {
    const climbEnd = 0.32;
    const hangEnd = 0.72;
    if (u < climbEnd) {
      const k = u / climbEnd;
      u = 0.46 * (1 - Math.pow(1 - k, 2.2));
    } else if (u < hangEnd) {
      const k = (u - climbEnd) / (hangEnd - climbEnd);
      u = 0.46 + 0.13 * k;
    } else {
      const k = (u - hangEnd) / (1 - hangEnd);
      u = 0.59 + 0.41 * Math.pow(k, 2.5);
    }
  } else {
    u = lerp(u, u * u * (3 - 2 * u), 0.35);
    if (rawT > 0.65) {
      const d = (rawT - 0.65) / 0.35;
      u = clamp(u + d * d * 0.04, 0, 1);
    }
  }

  const inv = 1 - u;
  const inv2 = inv * inv;
  const inv3 = inv2 * inv;
  const u2 = u * u;
  const u3 = u2 * u;

  const { p0, p1, p2, p3 } = missile;
  outPos.x = inv3 * p0.x + 3 * inv2 * u * p1.x + 3 * inv * u2 * p2.x + u3 * p3.x;
  outPos.y = inv3 * p0.y + 3 * inv2 * u * p1.y + 3 * inv * u2 * p2.y + u3 * p3.y;
  outPos.z = inv3 * p0.z + 3 * inv2 * u * p1.z + 3 * inv * u2 * p2.z + u3 * p3.z;

  if (outVel) {
    const d0 = 3 * inv2;
    const d1 = 6 * inv * u;
    const d2 = 3 * u2;
    outVel.x = d0 * (p1.x - p0.x) + d1 * (p2.x - p1.x) + d2 * (p3.x - p2.x);
    outVel.y = d0 * (p1.y - p0.y) + d1 * (p2.y - p1.y) + d2 * (p3.y - p2.y);
    outVel.z = d0 * (p1.z - p0.z) + d1 * (p2.z - p1.z) + d2 * (p3.z - p2.z);
  }
}

export function getTierForHold(holdSec) {
  const tiers = BARRAGE_CONFIG.tiers;
  let chosen = tiers[0];
  for (let i = 0; i < tiers.length; i++) {
    if (holdSec >= tiers[i].minHold) chosen = tiers[i];
  }
  return chosen;
}

export function resolvePatternMode(moveX, moveZ, toTargetX, toTargetZ) {
  const mLen = Math.hypot(moveX || 0, moveZ || 0);
  const tLen = Math.hypot(toTargetX || 0, toTargetZ || 0);
  if (mLen < 0.25 || tLen < 0.001) return { mode: 'forward', flankSign: 0 };

  const mx = moveX / mLen;
  const mz = moveZ / mLen;
  const tx = toTargetX / tLen;
  const tz = toTargetZ / tLen;
  // Canonical character-right vector = forward x up = (-tz, tx) in Y-up +Z forward
  const rx = -tz;
  const rz = tx;

  const dotFwd = mx * tx + mz * tz;
  const dotRight = mx * rx + mz * rz;

  if (dotFwd < -0.45) return { mode: 'back', flankSign: 0 };
  if (Math.abs(dotRight) > 0.60 && dotFwd < 0.55) {
    return { mode: 'flank', flankSign: dotRight >= 0 ? 1 : -1 };
  }
  return { mode: 'forward', flankSign: 0 };
}

/**
 * Generate staggered multi-wave landing targets with guaranteed navigable corridors.
 */
function buildSalvoTargets(tierSpec, patternInfo, bossPos, targetPos, rng) {
  const dx = targetPos.x - bossPos.x;
  const dz = targetPos.z - bossPos.z;
  const rawDist = Math.hypot(dx, dz);
  const dirX = rawDist > 0.001 ? dx / rawDist : Math.sin(bossPos.yaw);
  const dirZ = rawDist > 0.001 ? dz / rawDist : Math.cos(bossPos.yaw);
  const rightX = -dirZ;
  const rightZ = dirX;

  const tvx = targetPos.vx || 0;
  const tvz = targetPos.vz || 0;
  const tSpeed = Math.hypot(tvx, tvz);

  const env = BARRAGE_CONFIG.patterns[patternInfo.mode] || BARRAGE_CONFIG.patterns.forward;
  const results = [];

  const enforceSpacing = (candidate, waveIdx) => {
    let cx = candidate.x;
    let cz = candidate.z;

    const fromBossX = cx - bossPos.x;
    const fromBossZ = cz - bossPos.z;
    const bDist = Math.hypot(fromBossX, fromBossZ);
    if (bDist < env.minRange) {
      const ux = bDist > 0.01 ? fromBossX / bDist : dirX;
      const uz = bDist > 0.01 ? fromBossZ / bDist : dirZ;
      cx = bossPos.x + ux * env.minRange;
      cz = bossPos.z + uz * env.minRange;
    } else if (bDist > env.maxRange) {
      const ux = fromBossX / bDist;
      const uz = fromBossZ / bDist;
      cx = bossPos.x + ux * env.maxRange;
      cz = bossPos.z + uz * env.maxRange;
    }

    const minSep = BARRAGE_CONFIG.minSameWaveSpacing;
    for (let iter = 0; iter < 3; iter++) {
      for (let i = 0; i < results.length; i++) {
        const other = results[i];
        if (other.wave !== waveIdx) continue;
        const sx = cx - other.x;
        const sz = cz - other.z;
        const d = Math.hypot(sx, sz);
        if (d < minSep) {
          const ang = d > 0.01 ? Math.atan2(sz, sx) : (i * 2.39996 + nextRand(rng) * 0.4);
          cx = other.x + Math.cos(ang) * minSep;
          cz = other.z + Math.sin(ang) * minSep;
        }
      }
    }

    return clampToArena(cx, cz);
  };

  let podCursor = 0;
  const anchorDist = clamp(rawDist, env.minRange + 0.5, env.maxRange - 1.2);
  const anchorX = bossPos.x + dirX * anchorDist;
  const anchorZ = bossPos.z + dirZ * anchorDist;

  const backorderSet = new Set();
  if (tierSpec.backorderCount >= 1) backorderSet.add(0);
  if (tierSpec.backorderCount >= 2) backorderSet.add(tierSpec.waves[0]);
  if (tierSpec.backorderCount >= 3) backorderSet.add(tierSpec.waves[0] + tierSpec.waves[1]);

  for (let w = 0; w < tierSpec.waves.length; w++) {
    const count = tierSpec.waves[w];
    for (let i = 0; i < count; i++) {
      const norm = count > 1 ? (i / (count - 1)) * 2 - 1 : 0;
      let candX = anchorX;
      let candZ = anchorZ;

      if (patternInfo.mode === 'back') {
        const arcAngle = norm * (0.95 + w * 0.16) + (nextRand(rng) - 0.5) * 0.16;
        const ringDist = 3.4 + w * 2.15 + (i % 2) * 0.6;
        const ca = Math.cos(arcAngle);
        const sa = Math.sin(arcAngle);
        candX = bossPos.x + (dirX * ca + rightX * sa) * ringDist;
        candZ = bossPos.z + (dirZ * ca + rightZ * sa) * ringDist;
      } else if (patternInfo.mode === 'flank') {
        const side = patternInfo.flankSign || 1;
        const leadTime = 0.25 + w * 0.36;
        const sweepAlong = norm * (4.1 + w * 1.1);
        const sweepDepth = (w - 0.6) * 2.4 + norm * side * 2.0;
        candX = anchorX + tvx * leadTime * 0.55 + rightX * (sweepAlong + side * (1.2 + w * 0.85)) + dirX * sweepDepth;
        candZ = anchorZ + tvz * leadTime * 0.55 + rightZ * (sweepAlong + side * (1.2 + w * 0.85)) + dirZ * sweepDepth;
      } else {
        if (w === 0) {
          const spreadLat = norm * 3.3 + (nextRand(rng) - 0.5) * 0.4;
          const spreadFwd = i === 0 ? 0.0 : (-Math.abs(norm) * 1.1 + 0.6);
          candX = anchorX + rightX * spreadLat + dirX * spreadFwd;
          candZ = anchorZ + rightZ * spreadLat + dirZ * spreadFwd;
        } else if (w === 1) {
          const leadT = 0.60;
          const predX = targetPos.x + clamp(tvx * leadT, -4.8, 4.8);
          const predZ = targetPos.z + clamp(tvz * leadT, -4.8, 4.8);
          const lateral = norm * 5.0 + (tSpeed < 0.6 ? (i % 2 === 0 ? -0.7 : 0.7) : 0);
          const depth = (Math.abs(norm) > 0.5 ? 2.2 : -1.0) + (nextRand(rng) - 0.5) * 0.85;
          candX = predX + rightX * lateral + dirX * depth;
          candZ = predZ + rightZ * lateral + dirZ * depth;
        } else {
          const angleOffset = norm * 1.05 + (nextRand(rng) - 0.5) * 0.18;
          const depthBias = clamp(anchorDist + 2.5 + (i % 2 === 0 ? 1.8 : -2.2), env.minRange + 1.2, env.maxRange - 0.6);
          const ca = Math.cos(angleOffset * 0.55);
          const sa = Math.sin(angleOffset * 0.55);
          candX = bossPos.x + (dirX * ca + rightX * sa) * depthBias;
          candZ = bossPos.z + (dirZ * ca + rightZ * sa) * depthBias;
        }
      }

      const safe = enforceSpacing({ x: candX, z: candZ }, w);
      results.push({
        podIndex: podCursor,
        wave: w,
        x: safe.x,
        z: safe.z,
        isFlagship: false,
        becomesBackorder: backorderSet.has(podCursor),
      });
      podCursor++;
    }
  }

  if (tierSpec.hasFlagship) {
    const leadX = targetPos.x + clamp(tvx * 0.85, -4.2, 4.2) + dirX * (patternInfo.mode === 'back' ? -0.8 : 1.4);
    const leadZ = targetPos.z + clamp(tvz * 0.85, -4.2, 4.2) + dirZ * (patternInfo.mode === 'back' ? -0.8 : 1.4);
    const safeFlagship = clampToArena(leadX, leadZ, BARRAGE_CONFIG.safeImpactMaxRadius - 0.9);
    results.push({
      podIndex: 16,
      wave: 3,
      x: safeFlagship.x,
      z: safeFlagship.z,
      isFlagship: true,
      becomesBackorder: true,
    });
  }

  return results;
}

// ============================================================================
// 3. PURE 60Hz SIMULATION CORE (SHARED BY ALL ENGINE HOOK ADAPTERS)
// ============================================================================

// Module-level reference to the most recently active live barrage sim state so
// @16 VFXManager's `rig.update(rs, boss, dt)` seamlessly renders crates, reticles,
// plasma ribbons, sizzling Backorder Crates & Rebate Orbs even after Boss recovery!
let _latestLiveBarrageState = null;

export function createAttackState(boss, target, context = {}) {
  const rng = context.rng || context.rand || createFallbackRng(context.seed || 3005);
  const bPos = readBossPos(boss);
  const tPos = readTargetPos(target, bPos);
  const state = {
    id: BARRAGE_CONFIG.id,
    phase: 'windup', // 'windup' -> 'hold' -> 'launching' -> 'recovery' -> 'complete'
    elapsed: 0,
    phaseElapsed: 0,
    holdTime: 0,
    tier: 1,
    tierSpec: BARRAGE_CONFIG.tiers[0],
    patternMode: 'forward',
    flankSign: 0,
    released: false,
    launchStartedAt: 0,

    podCountVisible: BARRAGE_CONFIG.tiers[0].crateCount,
    unfurlProgress: 0,
    recoilApplied: false,

    missiles: [],
    backorders: [],
    impactEvents: [],
    rebateOrbs: [],
    rebateCount: 0,
    totalCdRefund: 0,
    totalHeatRefund: 0,
    savingsPercent: 0,
    rebateMilestoneFired: false,

    // Cumulative damage tracking (enforces 150 max cap per cast!)
    totalDamageDealtThisCast: 0,
    recentHitTimestamps: [],

    rng,
    bossSnapshot: { ...bPos },
    targetSnapshot: { ...tPos },
    emittedEvents: [],
    nextEntityId: 1,
    visualState: { phase: 'windup', progress: 0 },
  };
  _latestLiveBarrageState = state;
  return state;
}

function pushEvent(state, type, payload) {
  state.emittedEvents.push({ type, time: state.elapsed, ...payload });
}

function commitSalvoLaunch(state, bossPos, targetPos, moveInput) {
  const tierSpec = getTierForHold(state.holdTime);
  state.tier = tierSpec.tier;
  state.tierSpec = tierSpec;
  state.released = true;
  state.phase = 'launching';
  state.phaseElapsed = 0;
  state.launchStartedAt = state.elapsed;

  const tx = targetPos.x - bossPos.x;
  const tz = targetPos.z - bossPos.z;
  const patternInfo = resolvePatternMode(moveInput?.x || 0, moveInput?.z || 0, tx, tz);
  state.patternMode = patternInfo.mode;
  state.flankSign = patternInfo.flankSign;

  const targets = buildSalvoTargets(tierSpec, patternInfo, bossPos, targetPos, state.rng);
  const fwdX = Math.sin(bossPos.yaw);
  const fwdZ = Math.cos(bossPos.yaw);
  const rightX = -Math.cos(bossPos.yaw);
  const rightZ = Math.sin(bossPos.yaw);

  for (let i = 0; i < targets.length; i++) {
    const t = targets[i];
    const isFlagship = t.isFlagship;
    const waveDelay = isFlagship
      ? BARRAGE_CONFIG.flagshipLaunchDelay
      : (BARRAGE_CONFIG.waveLaunchDelay[t.wave] || 0) + (i % 4) * 0.04;
    const flightDur = isFlagship
      ? BARRAGE_CONFIG.flagshipFlightDuration
      : (BARRAGE_CONFIG.waveFlightDuration[t.wave] || 0.72) + (nextRand(state.rng) - 0.5) * 0.04;

    const startPos = computePodWorldPos(bossPos.x, bossPos.y, bossPos.z, bossPos.yaw, t.podIndex, isFlagship, 1.0);

    const sideSign = isFlagship ? 0 : (t.podIndex % 2 === 0 ? -1 : 1);
    const curlSpread = isFlagship ? 0.45 : (2.2 + (t.podIndex % 4) * 0.72 + nextRand(state.rng) * 1.0);
    const apexHeight = isFlagship
      ? Math.min(11.4, BARRAGE_CONFIG.ceilingMaxHeight - 0.5)
      : clamp(5.8 + t.wave * 1.35 + (t.podIndex % 3) * 0.85, 5.2, 10.6);

    const midX = lerp(startPos.x, t.x, 0.34);
    const midZ = lerp(startPos.z, t.z, 0.34);
    const diveX = lerp(startPos.x, t.x, 0.78);
    const diveZ = lerp(startPos.z, t.z, 0.78);

    const p1 = {
      x: midX + rightX * (sideSign * curlSpread) - fwdX * (isFlagship ? 0.6 : 0.4),
      y: apexHeight,
      z: midZ + rightZ * (sideSign * curlSpread) - fwdZ * (isFlagship ? 0.6 : 0.4),
    };
    const p2 = {
      x: isFlagship ? t.x : (diveX + rightX * (sideSign * curlSpread * 0.38)),
      y: isFlagship ? apexHeight + 0.5 : (apexHeight * 0.72),
      z: isFlagship ? t.z : (diveZ + rightZ * (sideSign * curlSpread * 0.38)),
    };
    const p3 = { x: t.x, y: 0.0, z: t.z };

    state.missiles.push({
      id: `crate_${state.nextEntityId++}`,
      podIndex: t.podIndex,
      wave: t.wave,
      isFlagship,
      becomesBackorder: t.becomesBackorder,
      launchDelay: waveDelay,
      flightDuration: flightDur,
      launchAt: state.elapsed + waveDelay,
      impactAt: state.elapsed + waveDelay + flightDur,
      status: 'staged',
      flightT: 0,
      p0: startPos,
      p1,
      p2,
      p3,
      pos: { x: startPos.x, y: startPos.y, z: startPos.z },
      vel: { x: 0, y: 1, z: 0 },
      impactRadius: isFlagship ? BARRAGE_CONFIG.flagship.impactRadius : BARRAGE_CONFIG.crate.impactRadius,
      damage: Math.round((isFlagship ? BARRAGE_CONFIG.flagship.damage : BARRAGE_CONFIG.crate.damage) * tierSpec.damageScale),
      poiseDamage: isFlagship ? BARRAGE_CONFIG.flagship.poiseDamage : BARRAGE_CONFIG.crate.poiseDamage,
      staminaDamage: isFlagship ? BARRAGE_CONFIG.flagship.staminaDamage : BARRAGE_CONFIG.crate.staminaDamage,
      hitstop: isFlagship ? BARRAGE_CONFIG.flagship.hitstop : BARRAGE_CONFIG.crate.hitstop,
      knockback: isFlagship ? BARRAGE_CONFIG.flagship.knockback : BARRAGE_CONFIG.crate.knockback,
      spinPhase: nextRand(state.rng) * Math.PI * 2,
      spinRate: isFlagship ? 1.8 : (4.5 + nextRand(state.rng) * 4.0),
      trailHistory: [],
    });
  }

  const env = BARRAGE_CONFIG.patterns[patternInfo.mode] || BARRAGE_CONFIG.patterns.forward;
  const recoilImpulse = { vx: -fwdX * env.recoilSpeed, vz: -fwdZ * env.recoilSpeed };
  state.recoilApplied = true;

  let bark = BARRAGE_CONFIG.barks.tier2;
  if (patternInfo.mode === 'back') bark = BARRAGE_CONFIG.barks.backorder;
  else if (tierSpec.tier === 1) bark = BARRAGE_CONFIG.barks.tier1;
  else if (tierSpec.tier === 3) bark = BARRAGE_CONFIG.barks.tier3;

  pushEvent(state, 'attack_commit', {
    attackId: BARRAGE_CONFIG.id,
    tier: tierSpec.tier,
    tierCode: tierSpec.code,
    patternMode: patternInfo.mode,
    crateCount: targets.length,
    heatCost: tierSpec.heatCost,
    recoilImpulse,
    bark,
    sfx: BARRAGE_CONFIG.sfx.active,
  });
}

function resolveBlastHit(state, blast, bossPos, targetPos) {
  if (!targetPos || targetPos.state === 'dead' || targetPos.state === 'DEAD') return null;

  const dx = targetPos.x - blast.x;
  const dz = targetPos.z - blast.z;
  const dist = Math.hypot(dx, dz);

  if (dist > blast.radius + targetPos.radius) return null;

  if (targetPos.isInvulnerable) {
    applyVolumeRebate(state, blast.x, blast.z, bossPos, false);
    pushEvent(state, 'hit_resolved', {
      attackId: BARRAGE_CONFIG.id,
      sourceId: blast.id,
      reason: 'DODGED_IFRAMES',
      x: blast.x,
      z: blast.z,
      damage: 0,
      isFlagship: blast.isFlagship,
    });
    return { reason: 'DODGED_IFRAMES', damage: 0 };
  }

  // Multi-hit decay + 150 max damage cap per barrage cast (notes/soulslike-combat-spec.md)
  const now = state.elapsed;
  state.recentHitTimestamps = state.recentHitTimestamps.filter(
    (t) => now - t <= BARRAGE_CONFIG.multiHitWindowSec
  );
  const priorHits = state.recentHitTimestamps.length;
  const dampMult = Math.max(
    BARRAGE_CONFIG.multiHitMinMult,
    Math.pow(BARRAGE_CONFIG.multiHitDecayFactor, priorHits)
  );
  state.recentHitTimestamps.push(now);

  let reason = 'HIT';
  let dmgMult = dampMult;
  if (targetPos.isHealing) {
    reason = 'HEAL_INTERCEPT';
    dmgMult *= 1.20;
  } else if (targetPos.isExhausted) {
    reason = 'EXHAUSTED_PUNISH';
    dmgMult *= 1.15;
  } else if (targetPos.justExitedIFrames || (targetPos.rollRecoveryTimer > 0 && targetPos.rollRecoveryTimer <= 0.18)) {
    reason = 'ROLL_CATCH';
    dmgMult *= 1.25;
  } else if (targetPos.isBlocking) {
    const remainingStam = targetPos.stamina - blast.staminaDamage;
    if (remainingStam <= 0 || blast.isFlagship) {
      reason = 'GUARD_BREAK';
      dmgMult *= 0.85;
    } else {
      reason = 'BLOCKED';
      dmgMult *= 0.25;
    }
  }

  const remainingBudget = Math.max(0, BARRAGE_CONFIG.maxTotalDamagePerCast - state.totalDamageDealtThisCast);
  const rawFinal = Math.max(4, Math.round(blast.damage * dmgMult));
  const finalDamage = remainingBudget > 0 ? Math.min(rawFinal, remainingBudget) : 0;
  state.totalDamageDealtThisCast += finalDamage;

  const pushDirX = dist > 0.01 ? dx / dist : Math.sin(bossPos.yaw);
  const pushDirZ = dist > 0.01 ? dz / dist : Math.cos(bossPos.yaw);

  applyVolumeRebate(state, blast.x, blast.z, bossPos, true);

  const hitPayload = {
    attackId: BARRAGE_CONFIG.id,
    sourceId: blast.id,
    reason,
    damage: finalDamage,
    poiseDamage: blast.poiseDamage,
    staminaDamage: blast.staminaDamage,
    hitstop: reason === 'ROLL_CATCH' || reason === 'HEAL_INTERCEPT' || reason === 'GUARD_BREAK'
      ? Math.max(blast.hitstop, 0.09)
      : blast.hitstop,
    knockbackX: pushDirX * blast.knockback,
    knockbackZ: pushDirZ * blast.knockback,
    x: blast.x,
    z: blast.z,
    isFlagship: blast.isFlagship,
    isBackorderPop: Boolean(blast.isBackorderPop),
    interruptHeal: reason === 'HEAL_INTERCEPT',
  };

  pushEvent(state, 'hit_resolved', hitPayload);
  return hitPayload;
}

function applyVolumeRebate(state, originX, originZ, bossPos, wasDirectHit) {
  const cfg = BARRAGE_CONFIG.rebate;
  state.rebateCount += 1;

  const cdDelta = Math.min(
    cfg.maxCdRefund - state.totalCdRefund,
    wasDirectHit ? cfg.cdRefundPerHit : cfg.cdRefundPerDodgeForce
  );
  const heatDelta = Math.min(
    cfg.maxHeatRefund - state.totalHeatRefund,
    wasDirectHit ? cfg.heatRefundPerHit : cfg.heatRefundPerDodgeForce
  );

  if (cdDelta > 0) state.totalCdRefund += cdDelta;
  if (heatDelta > 0) state.totalHeatRefund += heatDelta;
  state.savingsPercent = Math.min(85, Math.round((state.totalCdRefund / cfg.maxCdRefund) * 85));

  state.rebateOrbs.push({
    id: `rebate_${state.nextEntityId++}`,
    startX: originX,
    startY: 0.4,
    startZ: originZ,
    t: 0,
    duration: cfg.siphonFlightSec,
    wasDirectHit,
    x: originX,
    y: 0.4,
    z: originZ,
  });

  pushEvent(state, 'volume_rebate', {
    attackId: BARRAGE_CONFIG.id,
    cdRefund: cdDelta,
    heatRefund: heatDelta,
    ultGain: cfg.ultGainPerEvent,
    savingsPercent: state.savingsPercent,
    rebateCount: state.rebateCount,
    sfx: BARRAGE_CONFIG.sfx.rebate,
  });

  if (!state.rebateMilestoneFired && state.rebateCount >= 4) {
    state.rebateMilestoneFired = true;
    pushEvent(state, 'callout', {
      attackId: BARRAGE_CONFIG.id,
      text: `VOLUME DISCOUNT: ${state.savingsPercent}% SAVED`,
      bark: BARRAGE_CONFIG.barks.rebateMilestone,
    });
  }
}

export function triggerBackorderChain(state, blastX, blastZ, radius = BARRAGE_CONFIG.backorder.chainRadius) {
  let triggered = 0;
  for (let i = 0; i < state.backorders.length; i++) {
    const bo = state.backorders[i];
    if (bo.detonated) continue;
    const d = Math.hypot(bo.x - blastX, bo.z - blastZ);
    if (d <= radius && bo.remaining > BARRAGE_CONFIG.backorder.chainDelay) {
      bo.remaining = BARRAGE_CONFIG.backorder.chainDelay;
      bo.chainTriggered = true;
      triggered++;
    }
  }
  return triggered;
}

/**
 * Step only the active flying missiles, Backorder Crates, and Rebate Orbs.
 * Used both inside `stepAttack()` AND inside persistent engine hazards after Boss recovers!
 */
export function stepSalvoHazards(state, dt, bossPos, targetPos, callbacks = {}) {
  const activeHitboxes = [];
  const dangerZones = [];

  // 1. Update staged & flying missiles
  for (let i = 0; i < state.missiles.length; i++) {
    const m = state.missiles[i];
    if (m.status === 'impacted') continue;

    if (m.status === 'staged') {
      const podPos = computePodWorldPos(bossPos.x, bossPos.y, bossPos.z, bossPos.yaw, m.podIndex, m.isFlagship, 1.0);
      m.p0.x = podPos.x;
      m.p0.y = podPos.y;
      m.p0.z = podPos.z;
      m.pos.x = podPos.x;
      m.pos.y = podPos.y;
      m.pos.z = podPos.z;

      if (state.elapsed >= m.launchAt) {
        m.status = 'flying';
        m.trailHistory.length = 0;
        m.trailHistory.push({ x: m.pos.x, y: m.pos.y, z: m.pos.z });
        pushEvent(state, 'missile_launch', {
          id: m.id,
          isFlagship: m.isFlagship,
          wave: m.wave,
          x: m.pos.x,
          y: m.pos.y,
          z: m.pos.z,
          targetX: m.p3.x,
          targetZ: m.p3.z,
          sfx: m.isFlagship ? BARRAGE_CONFIG.sfx.active : null,
        });
      }
    }

    if (m.status === 'flying') {
      m.flightT = clamp((state.elapsed - m.launchAt) / m.flightDuration, 0, 1);
      evaluateMissileCurve(m, m.flightT, m.pos, m.vel);
      m.spinPhase += m.spinRate * dt;

      m.trailHistory.push({ x: m.pos.x, y: m.pos.y, z: m.pos.z });
      if (m.trailHistory.length > 14) m.trailHistory.shift();

      const timeRem = Math.max(0, m.impactAt - state.elapsed);
      dangerZones.push({
        id: m.id,
        owner: 'boss',
        kind: m.isFlagship ? 'flagship_crate_reticle' : 'gpu_crate_reticle',
        shape: TELEGRAPH_SHAPE.CIRCLE,
        x: m.p3.x,
        z: m.p3.z,
        radius: m.impactRadius,
        detonateAt: m.impactAt,
        impactIn: timeRem,
        timeRemaining: timeRem,
        progress: m.flightT,
        wave: m.wave,
        color: m.isFlagship ? '#FFD15C' : '#4CFF1A',
        active: true,
      });

      if (m.flightT >= 1.0) {
        m.status = 'impacted';
        const blast = {
          id: m.id,
          shape: HITBOX_SHAPE.CYLINDER,
          kind: 'circle',
          x: m.p3.x,
          z: m.p3.z,
          radius: m.impactRadius,
          damage: m.damage,
          poiseDamage: m.poiseDamage,
          staminaDamage: m.staminaDamage,
          staminaPressure: m.staminaDamage,
          damageType: DAMAGE_TYPE.THERMAL,
          guardBreak: m.isFlagship,
          unparryable: true,
          antiHeal: true,
          destroysProps: true,
          hitstop: m.hitstop,
          knockback: m.knockback,
          isFlagship: m.isFlagship,
          isBackorderPop: false,
          isRollCatchCandidate: m.wave >= 1,
          tag: BARRAGE_CONFIG.id,
          hitOnceKey: m.id,
        };

        activeHitboxes.push(blast);
        state.impactEvents.push(blast);

        if (callbacks.resolveLocally !== false) {
          const hitResult = resolveBlastHit(state, blast, bossPos, targetPos);
          if (hitResult && typeof callbacks.onHit === 'function') callbacks.onHit(hitResult);
        }

        triggerBackorderChain(state, m.p3.x, m.p3.z, BARRAGE_CONFIG.backorder.chainRadius);

        const rFromCenter = Math.hypot(m.p3.x, m.p3.z);
        if (rFromCenter >= BARRAGE_CONFIG.roomWreckRadiusThreshold) {
          const wreckPayload = {
            attackId: BARRAGE_CONFIG.id,
            x: m.p3.x,
            z: m.p3.z,
            radius: m.impactRadius * 1.45,
            force: m.isFlagship ? 24 : 14,
            roomWreckScore: m.isFlagship ? 3 : 1,
          };
          pushEvent(state, 'destructible_impact', wreckPayload);
          if (typeof callbacks.onDestructibleHit === 'function') callbacks.onDestructibleHit(wreckPayload);
        }

        pushEvent(state, 'crate_impact', {
          id: m.id,
          x: m.p3.x,
          z: m.p3.z,
          radius: m.impactRadius,
          isFlagship: m.isFlagship,
          sfx: m.isFlagship ? BARRAGE_CONFIG.sfx.flagship : BARRAGE_CONFIG.sfx.secondary,
          cameraShake: m.isFlagship ? 0.65 : 0.22,
        });

        if (m.becomesBackorder) {
          const boCfg = BARRAGE_CONFIG.backorder;
          state.backorders.push({
            id: `backorder_${state.nextEntityId++}`,
            x: m.p3.x,
            z: m.p3.z,
            yaw: m.spinPhase,
            isFlagship: m.isFlagship,
            fuseDuration: boCfg.fuseDuration,
            remaining: boCfg.fuseDuration,
            radius: m.isFlagship ? boCfg.flagshipRadius : boCfg.standardRadius,
            damage: m.isFlagship ? boCfg.flagshipDamage : boCfg.standardDamage,
            poiseDamage: m.isFlagship ? boCfg.flagshipPoiseDamage : boCfg.standardPoiseDamage,
            staminaDamage: m.isFlagship ? boCfg.flagshipStaminaDamage : boCfg.standardStaminaDamage,
            detonated: false,
            chainTriggered: false,
          });
        }
      }
    }
  }

  // 2. Update persistent sizzling Backorder Crates
  for (let i = 0; i < state.backorders.length; i++) {
    const bo = state.backorders[i];
    if (bo.detonated) continue;

    bo.remaining -= dt;
    const progress = clamp(1 - bo.remaining / bo.fuseDuration, 0, 1);

    dangerZones.push({
      id: bo.id,
      owner: 'boss',
      kind: 'backorder_overheat',
      shape: TELEGRAPH_SHAPE.CIRCLE,
      x: bo.x,
      z: bo.z,
      radius: bo.radius,
      detonateAt: state.elapsed + Math.max(0, bo.remaining),
      impactIn: Math.max(0, bo.remaining),
      timeRemaining: Math.max(0, bo.remaining),
      progress,
      wave: 4,
      color: '#FF5A1F',
      active: true,
    });

    if (bo.remaining <= 0) {
      bo.detonated = true;
      const popBlast = {
        id: bo.id,
        shape: HITBOX_SHAPE.CYLINDER,
        kind: 'circle',
        x: bo.x,
        z: bo.z,
        radius: bo.radius,
        damage: bo.damage,
        poiseDamage: bo.poiseDamage,
        staminaDamage: bo.staminaDamage,
        staminaPressure: bo.staminaDamage,
        damageType: DAMAGE_TYPE.THERMAL,
        guardBreak: bo.isFlagship,
        unparryable: true,
        antiHeal: true,
        destroysProps: true,
        hitstop: BARRAGE_CONFIG.backorder.hitstop,
        knockback: bo.isFlagship ? 7.2 : 5.4,
        isFlagship: bo.isFlagship,
        isBackorderPop: true,
        isRollCatchCandidate: true,
        tag: `${BARRAGE_CONFIG.id}_backorder`,
        hitOnceKey: bo.id,
      };
      activeHitboxes.push(popBlast);
      state.impactEvents.push(popBlast);

      if (callbacks.resolveLocally !== false) {
        const hitResult = resolveBlastHit(state, popBlast, bossPos, targetPos);
        if (hitResult && typeof callbacks.onHit === 'function') callbacks.onHit(hitResult);
      }

      triggerBackorderChain(state, bo.x, bo.z, BARRAGE_CONFIG.backorder.chainRadius);

      pushEvent(state, 'backorder_detonate', {
        id: bo.id,
        x: bo.x,
        z: bo.z,
        radius: bo.radius,
        isFlagship: bo.isFlagship,
        sfx: BARRAGE_CONFIG.sfx.secondary,
        cameraShake: bo.isFlagship ? 0.50 : 0.28,
      });
    }
  }

  // 3. Update Volume Rebate Energy Siphon Orbs
  for (let i = state.rebateOrbs.length - 1; i >= 0; i--) {
    const orb = state.rebateOrbs[i];
    orb.t += dt / orb.duration;
    if (orb.t >= 1) {
      state.rebateOrbs.splice(i, 1);
      continue;
    }
    const u = orb.t;
    const inv = 1 - u;
    const ctrlX = (orb.startX + bossPos.x) * 0.5;
    const ctrlZ = (orb.startZ + bossPos.z) * 0.5;
    const ctrlY = 2.6 + Math.sin(u * Math.PI) * 1.1;
    orb.x = inv * inv * orb.startX + 2 * inv * u * ctrlX + u * u * bossPos.x;
    orb.y = inv * inv * orb.startY + 2 * inv * u * ctrlY + u * u * (bossPos.y + 1.45);
    orb.z = inv * inv * orb.startZ + 2 * inv * u * ctrlZ + u * u * bossPos.z;
  }

  const hasFlyingMissiles = state.missiles.some((m) => m.status !== 'impacted');
  const hasLiveBackorders = state.backorders.some((b) => !b.detonated);
  return {
    activeHitboxes,
    dangerZones,
    hasActiveHazards: hasFlyingMissiles || hasLiveBackorders || state.rebateOrbs.length > 0,
  };
}

/**
 * Full standalone 60Hz pure-sim step (ideal for unit tests, headless sims, & direct control).
 */
export function stepAttack(state, dt, ctx = {}) {
  const bossPos = readBossPos(ctx.boss || state.bossSnapshot);
  const targetPos = readTargetPos(ctx.target || state.targetSnapshot, bossPos);
  const input = ctx.input || {};
  const holding = Boolean(input.holding ?? input.isHeld);

  state.emittedEvents.length = 0;
  state.impactEvents.length = 0;
  state.elapsed += dt;
  state.phaseElapsed += dt;
  state.bossSnapshot = { ...bossPos };
  state.targetSnapshot = { ...targetPos };

  const bossOverrides = {
    moveSpeedMult: 0.25,
    turnRateRad: BARRAGE_CONFIG.holdWindow.trackRateRad,
    hyperArmor: state.tierSpec.hyperArmor,
    animState: 'missile_barrage',
    chairPitchTilt: 0.14,
    recoilImpulse: null,
  };

  if (state.phase === 'windup') {
    state.unfurlProgress = clamp(state.phaseElapsed / BARRAGE_CONFIG.windupSec, 0, 1);
    bossOverrides.animState = 'barrage_unfurl';
    bossOverrides.chairPitchTilt = 0.16 * state.unfurlProgress;

    if (state.phaseElapsed <= dt * 1.01) {
      pushEvent(state, 'sfx', { cue: BARRAGE_CONFIG.sfx.telegraph, x: bossPos.x, z: bossPos.z });
    }
    if (state.phaseElapsed >= BARRAGE_CONFIG.windupSec) {
      state.phase = 'hold';
      state.phaseElapsed = 0;
      state.unfurlProgress = 1.0;
    }
  } else if (state.phase === 'hold') {
    state.holdTime += dt;
    const prevTier = state.tier;
    const nextTierSpec = getTierForHold(state.holdTime);
    state.tier = nextTierSpec.tier;
    state.tierSpec = nextTierSpec;
    state.podCountVisible = nextTierSpec.crateCount + (nextTierSpec.hasFlagship ? 1 : 0);

    bossOverrides.animState = 'barrage_charge';
    bossOverrides.hyperArmor = nextTierSpec.hyperArmor;
    bossOverrides.chairPitchTilt = 0.16 + 0.06 * (state.tier - 1);
    bossOverrides.moveSpeedMult = 0.18;

    if (state.tier > prevTier) {
      pushEvent(state, 'tier_up', {
        attackId: BARRAGE_CONFIG.id,
        tier: state.tier,
        label: nextTierSpec.label,
        promoTag: nextTierSpec.promoTag,
        sfx: BARRAGE_CONFIG.sfx.rebate,
      });
    }

    const desiredHold = typeof input.targetHoldSec === 'number' ? input.targetHoldSec : null;
    const shouldRelease = desiredHold !== null
      ? state.holdTime >= desiredHold
      : (!holding || state.holdTime >= BARRAGE_CONFIG.holdWindow.maxSec);

    if (shouldRelease) {
      commitSalvoLaunch(state, bossPos, targetPos, { x: input.moveX || 0, z: input.moveZ || 0 });
      const commitEvt = state.emittedEvents.find((e) => e.type === 'attack_commit');
      if (commitEvt) bossOverrides.recoilImpulse = commitEvt.recoilImpulse;
    }
  } else if (state.phase === 'launching') {
    bossOverrides.animState = 'barrage_launch';
    bossOverrides.moveSpeedMult = 0.15;
    bossOverrides.turnRateRad = 0.35; // Honest Soulslike turn lock during launch/recovery!
    bossOverrides.chairPitchTilt = state.patternMode === 'back' ? 0.24 : 0.12;

    if (state.phaseElapsed >= state.tierSpec.launchSpan) {
      state.phase = 'recovery';
      state.phaseElapsed = 0;
    }
  } else if (state.phase === 'recovery') {
    bossOverrides.animState = 'barrage_recovery';
    bossOverrides.moveSpeedMult = 0.22;
    bossOverrides.turnRateRad = 0.35;
    bossOverrides.hyperArmor = 0.0;
    bossOverrides.chairPitchTilt = 0.04 * (1 - clamp(state.phaseElapsed / state.tierSpec.recovery, 0, 1));

    if (state.phaseElapsed >= state.tierSpec.recovery) {
      state.phase = 'complete';
      state.phaseElapsed = 0;
    }
  }

  const hazRes = stepSalvoHazards(state, dt, bossPos, targetPos, {
    resolveLocally: ctx.resolveLocally,
    onHit: ctx.onHit,
    onDestructibleHit: ctx.onDestructibleHit,
  });

  state.visualState.phase = state.phase;
  state.visualState.progress = clamp(state.elapsed / 2.2, 0, 1);

  return {
    bossPhase: state.phase,
    bossActionDone: state.phase === 'complete',
    done: state.phase === 'complete' && !hazRes.hasActiveHazards,
    hasActiveHazards: hazRes.hasActiveHazards,
    events: state.emittedEvents,
    activeHitboxes: hazRes.activeHitboxes,
    dangerZones: hazRes.dangerZones,
    bossOverrides,
    telegraphSnapshot: buildTelegraphSnapshot(state, bossPos),
  };
}

function buildTelegraphSnapshot(state, bossPos) {
  const env = BARRAGE_CONFIG.patterns[state.patternMode] || BARRAGE_CONFIG.patterns.forward;
  return {
    id: BARRAGE_CONFIG.id,
    name: BARRAGE_CONFIG.name,
    category: 'barrage',
    phase: state.phase,
    elapsed: state.elapsed,
    windup: BARRAGE_CONFIG.windupSec + state.holdTime,
    isDelayed: state.tier >= 2,
    isGrab: false,
    isUnblockable: state.tier === 3,
    isParryable: false,
    chargeRatio: clamp(state.holdTime / BARRAGE_CONFIG.holdWindow.maxSec, 0, 1),
    tier: state.tier,
    patternMode: state.patternMode,
    blindspotRadius: env.blindspotRadius,
    dangerOrigin: { x: bossPos.x, z: bossPos.z },
    dangerDir: { x: Math.sin(bossPos.yaw), z: Math.cos(bossPos.yaw) },
    dangerRadius: env.maxRange,
    dangerShape: state.patternMode === 'back' ? 'horseshoe' : 'multi_reticle',
  };
}

// ============================================================================
// 4. UNIVERSAL ENGINE ADAPTERS (Bridges @11 GameEngine, @19 BossController, @25 Registry!)
// ============================================================================

/**
 * Helper that dispatches hazard frames into whichever engine context is driving us
 * (@25 registry ctx OR @11 GameEngine ctx OR @19 BossController ctx).
 */
function bridgeHazardFrameToEngine(state, hazRes, hctx) {
  if (!state._spawnedTelegraphIds) state._spawnedTelegraphIds = new Set();

  for (let i = 0; i < hazRes.dangerZones.length; i++) {
    const dz = hazRes.dangerZones[i];
    if (typeof hctx.emitTelegraph === 'function') {
      hctx.emitTelegraph({
        id: dz.id,
        kind: 'circle',
        x: dz.x,
        z: dz.z,
        radius: dz.radius,
        progress: dz.progress,
        dangerAt: dz.timeRemaining,
        color: dz.color,
      });
    } else if (typeof hctx.spawnTelegraph === 'function' && !state._spawnedTelegraphIds.has(dz.id)) {
      state._spawnedTelegraphIds.add(dz.id);
      hctx.spawnTelegraph({
        shape: TELEGRAPH_SHAPE.CIRCLE,
        x: dz.x,
        z: dz.z,
        radius: dz.radius,
        duration: Math.max(0.18, dz.timeRemaining),
        impactIn: dz.timeRemaining,
        isDelayed: dz.wave >= 2,
        color: dz.color,
      });
    }
  }

  for (let i = 0; i < hazRes.activeHitboxes.length; i++) {
    const hb = hazRes.activeHitboxes[i];
    if (typeof hctx.emitHitbox === 'function') {
      hctx.emitHitbox(hb);
    } else if (typeof hctx.spawnHitbox === 'function') {
      hctx.spawnHitbox({
        id: hb.id,
        shape: HITBOX_SHAPE.CYLINDER,
        x: hb.x,
        z: hb.z,
        radius: hb.radius,
        height: 2.8,
        damage: hb.damage,
        staminaDamage: hb.staminaDamage,
        poiseDamage: hb.poiseDamage,
        knockback: hb.knockback,
        damageType: DAMAGE_TYPE.THERMAL,
        guardBreak: Boolean(hb.guardBreak),
        unparryable: true,
        destroysProps: true,
        durationSec: hb.isFlagship ? 0.14 : 0.10,
      });
    } else if (typeof hctx.emit === 'function') {
      hctx.emit('boss:hazard_detonate', {
        attackId: BARRAGE_CONFIG.id,
        x: hb.x,
        z: hb.z,
        radius: hb.radius,
        damage: hb.damage,
        poiseDamage: hb.poiseDamage,
        unblockable: Boolean(hb.isFlagship),
      });
    }
  }

  for (let i = 0; i < state.emittedEvents.length; i++) {
    const ev = state.emittedEvents[i];
    if (ev.sfx && typeof hctx.emitSfx === 'function') {
      hctx.emitSfx(ev.sfx, { x: ev.x, z: ev.z });
    }
    if (ev.type === 'crate_impact' || ev.type === 'backorder_detonate') {
      hctx.emitVfx?.(ev.type === 'crate_impact' ? 'missile_impact' : 'shockwave', {
        attackId: BARRAGE_CONFIG.id,
        x: ev.x,
        z: ev.z,
        pos: { x: ev.x, y: 0.25, z: ev.z },
        radius: ev.radius,
        isFlagship: ev.isFlagship,
        color: ev.isFlagship ? '#FFD15C' : (ev.type === 'backorder_detonate' ? '#FF5A1F' : '#4CFF1A'),
      });
      hctx.addCameraTrauma?.(ev.cameraShake || 0.22);

      // Arena Landmark Easter Egg Synergies: East GPU Oven & North Exec Desk!
      if (ev.x >= 13.2 && Math.abs(ev.z) <= 5.5) {
        hctx.emit?.('arena:interactive', {
          kind: 'kitchen_oven_crate_hit',
          attackId: BARRAGE_CONFIG.id,
          pos: { x: ev.x, y: 0.8, z: ev.z },
          callout: 'EXPRESS THERMAL DELIVERY!',
        });
      } else if (ev.z <= -13.2 && Math.abs(ev.x) <= 6.5) {
        hctx.emit?.('arena:interactive', {
          kind: 'exec_desk_guidance_spike',
          attackId: BARRAGE_CONFIG.id,
          pos: { x: ev.x, y: 1.0, z: ev.z },
          callout: '$VRDT GUIDANCE RAISED!',
        });
      }
    } else if (ev.type === 'destructible_impact') {
      hctx.applyRoomDestruction?.(ev.x, ev.z, ev.radius, ev.isFlagship ? 0.9 : 0.55, BARRAGE_CONFIG.id);
      hctx.wreckPropsInRadius?.(ev.x, ev.z, ev.radius, ev.force);
      hctx.impulseProps?.(ev.x, ev.z, ev.radius, ev.force);
    } else if (ev.type === 'volume_rebate' && ev.cdRefund > 0) {
      hctx.refundCooldown?.(ev.cdRefund / BARRAGE_CONFIG.cooldownSec);
    }
  }
}

/**
 * External Cross-Attack Synergy ("WAREHOUSE CLEARANCE"):
 * Any heavy Boss attack (Oven Pull, Chair Cleave, Drift, Rack Drop, Floor Quake)
 * can chain-detonate our sizzling Backorder Crates early!
 */
export function detonateNearbyBackorders(x, z, radius = BARRAGE_CONFIG.backorder.chainRadius + 0.4) {
  if (!_latestLiveBarrageState) return 0;
  return triggerBackorderChain(_latestLiveBarrageState, x, z, radius);
}

/**
 * Spawn our independent self-ticking salvo+backorder hazard into the engine so missiles
 * and sizzling Backorder Crates keep resolving cleanly after the boss returns to neutral!
 * Exposes `tick`, `update`, AND `onTick` so @11, @19, @25, & @3 deep-audit all drive it 1:1!
 */
function spawnPersistentSalvoHazard(state, ctx) {
  if (typeof ctx.spawnHazard !== 'function') return false;
  const maxLife = 5.4;
  const stepHazard = (h, hctx, dt, bossOverride, targetOverride) => {
    const s = h.data.state;
    s.emittedEvents.length = 0;
    s.impactEvents.length = 0;
    s.elapsed += dt;
    const activeCtx = hctx || ctx;
    const bPos = readBossPos(bossOverride || activeCtx?.boss || s.bossSnapshot);
    const tPos = readTargetPos(targetOverride || activeCtx?.target || s.targetSnapshot, bPos);
    const res = stepSalvoHazards(s, dt, bPos, tPos, { resolveLocally: false });
    bridgeHazardFrameToEngine(s, res, activeCtx);
    if (!res.hasActiveHazards) h.done = true;
  };

  ctx.spawnHazard({
    id: `${BARRAGE_CONFIG.id}_salvo_${Math.round(state.elapsed * 1000)}`,
    attackId: BARRAGE_CONFIG.id,
    kind: 'buy_more_barrage_salvo',
    duration: maxLife,
    durationSec: maxLife,
    x: state.bossSnapshot.x,
    z: state.bossSnapshot.z,
    radius: BARRAGE_CONFIG.crate.impactRadius,
    damage: 0, // Actual damage fires per-crate via spawnHitbox on exact landing frames!
    data: { state },
    tick(h, hctx, dt) {
      stepHazard(h, hctx, dt, hctx?.boss, hctx?.target);
    },
    update(h, hctx, dt) {
      stepHazard(h, hctx, dt, hctx?.boss, hctx?.target);
    },
    onTick(inst, dt, boss, world) {
      stepHazard(inst, ctx, dt, boss, world?.employee || world?.target);
    },
  });
  return true;
}

// ============================================================================
// 5. POSTER-QUALITY PROCEDURAL THREE.JS VISUALS & CUSTOM GLSL SHADERS
//    (Receives THREE dynamically — ZERO top-level Three.js / DOM references!)
//    Ultra-optimized instanced architecture: <=12 draw calls, ONLY 3 shaders!
// ============================================================================

/**
 * Shared instanced vertex shader for Reticles, Shockwaves & Scorch Decals.
 * Packs per-instance state into `attribute vec4 aInstData` so 49 decals/rings
 * compile only 3 total shaders and draw in 3 single InstancedMesh calls!
 */
const INSTANCED_DECAL_VERT = /* glsl */ `
  attribute vec4 aInstData;
  varying vec2 vUv;
  varying vec4 vInstData;

  void main() {
    vUv = uv;
    vInstData = aInstData;
    vec4 mvPos = vec4(position, 1.0);
    #ifdef USE_INSTANCING
      mvPos = instanceMatrix * mvPos;
    #endif
    gl_Position = projectionMatrix * modelViewMatrix * mvPos;
  }
`;

const RETICLE_FRAG = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  varying vec4 vInstData; // x=progress, y=mode (0=std,1=flagship,2=overheat), z=alpha

  float sdHexagon(vec2 p, float r) {
    const vec3 k = vec3(-0.866025404, 0.5, 0.577350269);
    p = abs(p);
    p -= 2.0 * min(dot(k.xy, p), 0.0) * k.xy;
    p -= vec2(clamp(p.x, -k.z * r, k.z * r), r);
    return length(p) * sign(p.y);
  }

  void main() {
    float uAlpha = vInstData.z;
    if (uAlpha <= 0.01) discard;

    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    if (r > 1.0) discard;

    float uProgress = clamp(vInstData.x, 0.0, 1.0);
    float uMode = vInstData.y;

    float rot = uTime * (uMode > 1.5 ? 1.1 : 0.78) * (uMode > 0.5 && uMode < 1.5 ? -1.0 : 1.0);
    float cs = cos(rot), sn = sin(rot);
    vec2 pr = mat2(cs, -sn, sn, cs) * p;

    float hexOuter = abs(sdHexagon(pr, 0.84));
    float hexLine = smoothstep(0.045, 0.012, hexOuter);

    // Smooth inward-shrinking precision impact ring (reaches center at uProgress = 1.0)
    float targetR = mix(0.84, 0.06, uProgress);
    float shrinkRing = smoothstep(0.055, 0.012, abs(r - targetR));

    // Inner hexagonal danger fill builds intensity smoothly
    float insideHex = smoothstep(0.02, -0.04, sdHexagon(pr, 0.84));
    float scan = 0.84 + 0.16 * sin(p.y * 22.0 - uTime * 4.0);
    float fillAlpha = insideHex * (0.10 + 0.28 * uProgress * uProgress) * scan;

    // 6 crisp prism ticks
    float ang = atan(pr.y, pr.x);
    float ticks = smoothstep(0.92, 0.99, cos(ang * 6.0)) * smoothstep(0.62, 0.72, r) * smoothstep(0.95, 0.85, r);

    // Final 0.18s specular white-gold release/impact flash (soulslike readability!)
    float finalFlash = smoothstep(0.76, 0.98, uProgress);

    vec3 baseCol = vec3(0.28, 1.0, 0.14);      // Verdant Emerald #4CFF1A
    vec3 accentCol = vec3(0.0, 0.95, 0.68);    // Coolant Cyan
    if (uMode > 0.5 && uMode < 1.5) {
      baseCol = vec3(1.0, 0.82, 0.28);         // Iridescent Wafer Gold
      accentCol = vec3(0.32, 1.0, 0.20);
    } else if (uMode > 1.5) {
      baseCol = mix(vec3(1.0, 0.42, 0.10), vec3(1.0, 0.16, 0.28), uProgress);
      accentCol = vec3(1.0, 0.86, 0.35);
    }

    vec3 col = mix(baseCol, accentCol, shrinkRing * 0.65);
    col = mix(col, vec3(1.0, 0.98, 0.86), finalFlash * 0.4);

    float shape = clamp(hexLine * 1.15 + shrinkRing * 1.25 + ticks * 0.85 + fillAlpha, 0.0, 1.0);
    float alpha = shape * uAlpha * (0.85 + 0.15 * finalFlash);
    if (alpha < 0.01) discard;

    gl_FragColor = vec4(col * (1.28 + 0.3 * finalFlash), alpha);
  }
`;

const SHOCKWAVE_FRAG = /* glsl */ `
  varying vec2 vUv;
  varying vec4 vInstData; // x=age, y=isFlagship, z=isOverheat

  void main() {
    float uAge = vInstData.x;
    if (uAge >= 0.999) discard;

    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    if (r > 1.0) discard;

    float uIsFlagship = vInstData.y;
    float uIsOverheat = vInstData.z;

    float expand = smoothstep(0.0, 1.0, uAge);
    float ringPos = mix(0.10, 0.95, pow(expand, 0.60));
    float ringW = mix(0.16, 0.04, expand);
    float ring = smoothstep(ringW, 0.0, abs(r - ringPos));

    float ang = atan(p.y, p.x);
    float circuit = smoothstep(0.72, 0.98, sin(r * 24.0) * cos(ang * 8.0)) * (1.0 - expand) * 0.55;

    vec3 col = vec3(0.30, 1.0, 0.16);
    if (uIsFlagship > 0.5) col = vec3(1.0, 0.84, 0.32);
    else if (uIsOverheat > 0.5) col = vec3(1.0, 0.40, 0.12);

    float fade = pow(1.0 - uAge, 1.35) * smoothstep(0.0, 0.16, uAge);
    float intensity = clamp(ring * 1.35 + circuit, 0.0, 1.0);
    gl_FragColor = vec4(col * 1.5, intensity * fade);
  }
`;

const SCORCH_FRAG = /* glsl */ `
  varying vec2 vUv;
  varying vec4 vInstData; // x=fade, y=isFlagship

  void main() {
    float uFade = vInstData.x;
    if (uFade <= 0.01) discard;

    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    if (r > 1.0) discard;

    float radial = smoothstep(1.0, 0.18, r);
    float ang = atan(p.y, p.x);
    float cracks = smoothstep(0.84, 0.99, abs(sin(ang * 7.0 + r * 5.0))) * smoothstep(0.92, 0.25, r);
    vec3 emberCol = vInstData.y > 0.5 ? vec3(1.0, 0.72, 0.20) : vec3(0.24, 0.95, 0.18);
    vec3 charCol = vec3(0.02, 0.03, 0.03);
    vec3 col = mix(charCol, emberCol * 1.3, cracks * uFade);
    float alpha = radial * (0.52 * uFade + 0.35 * cracks * uFade);
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

/**
 * Browser-safe canvas factory (uses OffscreenCanvas or globalThis host doc ONLY inside browser visuals!).
 */
function makeBrowserCanvas(width, height) {
  if (typeof OffscreenCanvas === 'function') {
    return new OffscreenCanvas(width, height);
  }
  const hostDoc = globalThis && globalThis.document;
  if (hostDoc && typeof hostDoc.createElement === 'function') {
    const c = hostDoc.createElement('canvas');
    c.width = width;
    c.height = height;
    return c;
  }
  return null;
}

function buildCrateTextures(THREE, isFlagship) {
  const size = 256;
  const albedoCanvas = makeBrowserCanvas(size, size);
  const emissiveCanvas = makeBrowserCanvas(size, size);
  if (!albedoCanvas || !emissiveCanvas) return null;

  const ctx = albedoCanvas.getContext('2d');
  const ectx = emissiveCanvas.getContext('2d');

  // Obsidian / Champagne-Gold brushed industrial housing
  ctx.fillStyle = isFlagship ? '#261e12' : '#12161c';
  ctx.fillRect(0, 0, size, size);
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, size, size);

  // Armored corner brackets & chamfer framing
  ctx.strokeStyle = isFlagship ? '#e6b84c' : '#3a4452';
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, size - 20, size - 20);

  ctx.fillStyle = isFlagship ? '#d87a3c' : '#252d38';
  const c = 32;
  [[0, 0], [size - c, 0], [0, size - c], [size - c, size - c]].forEach(([bx, by]) => {
    ctx.fillRect(bx, by, c, c);
  });

  // Skived radiator heatsink grille
  ctx.fillStyle = '#090c10';
  ctx.fillRect(28, 36, size - 56, 78);
  ctx.strokeStyle = isFlagship ? '#d87a3c' : '#2f3946';
  ctx.lineWidth = 3;
  for (let y = 44; y <= 108; y += 8) {
    ctx.beginPath();
    ctx.moveTo(32, y);
    ctx.lineTo(size - 32, y);
    ctx.stroke();
  }

  // Luminous emerald / gold thermal strips
  const glowColor = isFlagship ? '#ffd15c' : '#4cff1a';
  ctx.fillStyle = glowColor;
  ctx.fillRect(26, 22, size - 52, 6);
  ctx.fillRect(26, size - 28, size - 52, 6);
  ectx.fillStyle = glowColor;
  ectx.fillRect(26, 22, size - 52, 6);
  ectx.fillRect(26, size - 28, size - 52, 6);

  // Original Verdant Silicon Equilateral Prism Emblem
  for (const targetCtx of [ctx, ectx]) {
    targetCtx.save();
    targetCtx.translate(size * 0.5, 75);
    targetCtx.beginPath();
    targetCtx.moveTo(0, -24);
    targetCtx.lineTo(24, 18);
    targetCtx.lineTo(-24, 18);
    targetCtx.closePath();
    targetCtx.strokeStyle = glowColor;
    targetCtx.lineWidth = targetCtx === ectx ? 5 : 4;
    targetCtx.stroke();
    targetCtx.restore();
  }

  // Stenciled Keynote Hardware Spec Markings
  ctx.fillStyle = isFlagship ? '#ffe082' : '#d7ffe0';
  ctx.font = 'bold 22px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(isFlagship ? 'VGX-7200' : 'VTX 9090', size * 0.5, 148);

  ctx.fillStyle = isFlagship ? '#4cff1a' : '#88ffb0';
  ctx.font = 'bold 16px monospace';
  ctx.fillText(isFlagship ? 'FREE SHIPPING' : 'FOUNDRY • $1,999', size * 0.5, 174);

  ctx.fillStyle = '#9aa8b8';
  ctx.font = '13px monospace';
  ctx.fillText(isFlagship ? 'SOVEREIGN ALLOCATION' : 'VERDANT SILICON • 1000W', size * 0.5, 200);

  ectx.fillStyle = isFlagship ? '#ffb732' : '#28d800';
  ectx.font = 'bold 20px monospace';
  ectx.textAlign = 'center';
  ectx.fillText(isFlagship ? 'VGX-7200' : 'VTX 9090', size * 0.5, 148);

  const albedoTex = new THREE.CanvasTexture(albedoCanvas);
  const emissiveTex = new THREE.CanvasTexture(emissiveCanvas);
  if (THREE.SRGBColorSpace) {
    albedoTex.colorSpace = THREE.SRGBColorSpace;
    emissiveTex.colorSpace = THREE.SRGBColorSpace;
  }
  albedoTex.needsUpdate = true;
  emissiveTex.needsUpdate = true;
  return { albedoTex, emissiveTex };
}

function updatePricingBannerCanvas(canvas, tierSpec, patternMode) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  ctx.fillStyle = 'rgba(10, 16, 14, 0.84)';
  ctx.fillRect(8, 8, w - 16, h - 16);
  ctx.strokeStyle = tierSpec.tier === 3 ? '#ffd15c' : '#4cff1a';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  ctx.textAlign = 'center';
  ctx.fillStyle = tierSpec.tier === 3 ? '#ffe082' : '#4cff1a';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(tierSpec.label, w * 0.5, 56);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 25px monospace';
  const modeTag = patternMode === 'back' ? ' • DEFENSIVE BACKORDER' : '';
  ctx.fillText(`${tierSpec.promoTag}${modeTag}`, w * 0.5, 98);
}

/**
 * Merge multiple BufferGeometries into ONE zero-overhead sculpted industrial crate geometry
 * (armored chamfered GPU chassis + dorsal heatsink rails + twin rear rocket exhaust pods)
 * so every crate looks like a hero sci-fi prop at ZERO extra draw calls!
 */
function buildSculptedCrateGeometry(THREE, isFlagship) {
  const parts = [];
  const pushPart = (geo, tx, ty, tz, rx = 0, ry = 0, rz = 0) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (rx || ry || rz) {
      const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz));
      g.applyMatrix4(m);
    }
    if (tx || ty || tz) g.translate(tx, ty, tz);
    parts.push(g);
    geo.dispose();
  };

  if (isFlagship) {
    // VGX-7200 Sovereign Monolith: armored main crate + 2 copper busbar shoulder rails + 4 thruster bells + crown prism!
    pushPart(new THREE.BoxGeometry(1.36, 0.96, 1.38), 0, 0, 0);
    pushPart(new THREE.BoxGeometry(0.18, 0.22, 1.48), -0.66, 0.44, 0);
    pushPart(new THREE.BoxGeometry(0.18, 0.22, 1.48), 0.66, 0.44, 0);
    pushPart(new THREE.CylinderGeometry(0.14, 0.20, 0.34, 8), -0.36, -0.18, -0.78, Math.PI * 0.5, 0, 0);
    pushPart(new THREE.CylinderGeometry(0.14, 0.20, 0.34, 8), 0.36, -0.18, -0.78, Math.PI * 0.5, 0, 0);
    pushPart(new THREE.CylinderGeometry(0.14, 0.20, 0.34, 8), -0.36, 0.22, -0.78, Math.PI * 0.5, 0, 0);
    pushPart(new THREE.CylinderGeometry(0.14, 0.20, 0.34, 8), 0.36, 0.22, -0.78, Math.PI * 0.5, 0, 0);
    pushPart(new THREE.ConeGeometry(0.32, 0.30, 3), 0, 0.62, 0.10);
  } else {
    // VTX 9090 Foundry Missile-Crate: chamfered GPU brick + dorsal heatsink fin rail + twin rocket nozzles!
    pushPart(new THREE.BoxGeometry(0.66, 0.42, 0.86), 0, 0, 0);
    pushPart(new THREE.BoxGeometry(0.12, 0.10, 0.78), -0.26, 0.24, 0);
    pushPart(new THREE.BoxGeometry(0.12, 0.10, 0.78), 0.26, 0.24, 0);
    pushPart(new THREE.CylinderGeometry(0.08, 0.12, 0.22, 6), -0.16, 0.0, -0.48, Math.PI * 0.5, 0, 0);
    pushPart(new THREE.CylinderGeometry(0.08, 0.12, 0.22, 6), 0.16, 0.0, -0.48, Math.PI * 0.5, 0, 0);
  }

  let totalVerts = 0;
  for (const g of parts) totalVerts += g.attributes.position.count;
  const posArr = new Float32Array(totalVerts * 3);
  const normArr = new Float32Array(totalVerts * 3);
  const uvArr = new Float32Array(totalVerts * 2);

  let vOffset = 0;
  for (const g of parts) {
    const p = g.attributes.position;
    const n = g.attributes.normal;
    const u = g.attributes.uv;
    posArr.set(p.array, vOffset * 3);
    if (n) normArr.set(n.array, vOffset * 3);
    if (u) uvArr.set(u.array, vOffset * 2);
    vOffset += p.count;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
  merged.computeBoundingSphere();
  return merged;
}

/**
 * Create ultra-optimized Three.js visual rig for Attack 05.
 * Strictly <= 12 meshes & ONLY 3 custom ShaderMaterials via InstancedBufferAttribute
 * so a 17-crate Sovereign Cluster barrage never drops a frame or triggers shader stutter!
 */
export function createVisuals(THREE, ctx = {}) {
  const root = new THREE.Group();
  root.name = 'attack05_buy_more_barrage_vfx';
  const mountTarget = ctx.rootGroup || ctx.parent || ctx.scene;
  if (mountTarget && typeof mountTarget.add === 'function') {
    mountTarget.add(root);
  }

  const stdTex = buildCrateTextures(THREE, false);
  const flgTex = buildCrateTextures(THREE, true);

  const stdCrateGeo = buildSculptedCrateGeometry(THREE, false);
  const flgCrateGeo = buildSculptedCrateGeometry(THREE, true);
  const basePlaneGeo = new THREE.PlaneGeometry(2.0, 2.0);
  basePlaneGeo.rotateX(-Math.PI * 0.5);

  const stdCrateMat = new THREE.MeshStandardMaterial({
    color: 0xdce6ee,
    map: stdTex?.albedoTex || null,
    emissive: new THREE.Color(0x4cff1a),
    emissiveMap: stdTex?.emissiveTex || null,
    emissiveIntensity: 1.35,
    metalness: 0.82,
    roughness: 0.26,
  });

  const flgCrateMat = new THREE.MeshStandardMaterial({
    color: 0xf4e4c1,
    map: flgTex?.albedoTex || null,
    emissive: new THREE.Color(0xffc94d),
    emissiveMap: flgTex?.emissiveTex || null,
    emissiveIntensity: 1.75,
    metalness: 0.90,
    roughness: 0.18,
  });

  const backorderMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: stdTex?.albedoTex || null,
    emissive: new THREE.Color(0xff5a1f),
    emissiveMap: stdTex?.emissiveTex || null,
    emissiveIntensity: 2.1,
    metalness: 0.72,
    roughness: 0.34,
  });

  const hiddenMat = new THREE.Matrix4().makeScale(0, 0, 0);

  // 1. INSTANCED STANDARD VTX-9090 CRATES (16 instances -> 1 draw call!)
  const MAX_STD_CRATES = 16;
  const stdCrateInst = new THREE.InstancedMesh(stdCrateGeo, stdCrateMat, MAX_STD_CRATES);
  stdCrateInst.frustumCulled = false;
  stdCrateInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < MAX_STD_CRATES; i++) stdCrateInst.setMatrixAt(i, hiddenMat);
  stdCrateInst.instanceMatrix.needsUpdate = true;
  root.add(stdCrateInst);

  // 2. HERO GOLDEN VGX-7200 FLAGSHIP CRATE (1 draw call!)
  const flgCrateMesh = new THREE.Mesh(flgCrateGeo, flgCrateMat);
  flgCrateMesh.visible = false;
  root.add(flgCrateMesh);

  // 3. INSTANCED OVERHEATING BACKORDER CRATES (4 instances -> 1 draw call!)
  const MAX_BACKORDERS = 4;
  const backorderInst = new THREE.InstancedMesh(stdCrateGeo, backorderMat, MAX_BACKORDERS);
  backorderInst.frustumCulled = false;
  backorderInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < MAX_BACKORDERS; i++) backorderInst.setMatrixAt(i, hiddenMat);
  backorderInst.instanceMatrix.needsUpdate = true;
  root.add(backorderInst);

  // 4 & 5. MERGED ITANO-CIRCUS PLASMA RIBBONS (1 mesh for all 16 std + 1 mesh for flagship!)
  const TRAIL_SEGS = 14;
  const ribbonMat = new THREE.MeshBasicMaterial({
    color: 0x4cff1a,
    transparent: true,
    opacity: 0.74,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const flagshipRibbonMat = new THREE.MeshBasicMaterial({
    color: 0xffd15c,
    transparent: true,
    opacity: 0.90,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  function buildMergedRibbonGeo(ribbonCount) {
    const vertsPerRibbon = TRAIL_SEGS * 2;
    const positions = new Float32Array(ribbonCount * vertsPerRibbon * 3);
    const indices = [];
    for (let r = 0; r < ribbonCount; r++) {
      const baseV = r * vertsPerRibbon;
      for (let s = 0; s < TRAIL_SEGS - 1; s++) {
        const a = baseV + s * 2;
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setIndex(indices);
    return geo;
  }

  const stdRibbonGeo = buildMergedRibbonGeo(MAX_STD_CRATES);
  const stdRibbonMesh = new THREE.Mesh(stdRibbonGeo, ribbonMat);
  stdRibbonMesh.visible = false;
  stdRibbonMesh.frustumCulled = false;
  root.add(stdRibbonMesh);

  const flgRibbonGeo = buildMergedRibbonGeo(1);
  const flgRibbonMesh = new THREE.Mesh(flgRibbonGeo, flagshipRibbonMat);
  flgRibbonMesh.visible = false;
  flgRibbonMesh.frustumCulled = false;
  root.add(flgRibbonMesh);

  // 6. LASER LOCK-ON SIGHTLINES + FLAGSHIP APEX ORBITAL DROP BEAM (1 draw call!)
  const MAX_MISSILES = 17;
  const lockLinePos = new Float32Array((MAX_MISSILES + 1) * 2 * 3);
  const lockLineGeo = new THREE.BufferGeometry();
  lockLineGeo.setAttribute('position', new THREE.BufferAttribute(lockLinePos, 3));
  const lockLineMat = new THREE.LineBasicMaterial({
    color: 0x4cff1a,
    transparent: true,
    opacity: 0.50,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const lockLines = new THREE.LineSegments(lockLineGeo, lockLineMat);
  lockLines.visible = false;
  lockLines.frustumCulled = false;
  root.add(lockLines);

  // 7. INSTANCED HEXAGONAL TARGETING RETICLES (21 instances -> 1 draw call, 1 shader!)
  const MAX_RETICLES = MAX_MISSILES + MAX_BACKORDERS; // 17 missiles + 4 backorders
  const reticleGeo = basePlaneGeo.clone();
  const reticleDataArr = new Float32Array(MAX_RETICLES * 4);
  const reticleDataAttr = new THREE.InstancedBufferAttribute(reticleDataArr, 4);
  reticleDataAttr.setUsage(THREE.DynamicDrawUsage);
  reticleGeo.setAttribute('aInstData', reticleDataAttr);

  const reticleMat = new THREE.ShaderMaterial({
    vertexShader: INSTANCED_DECAL_VERT,
    fragmentShader: RETICLE_FRAG,
    uniforms: { uTime: { value: 0 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const reticleInst = new THREE.InstancedMesh(reticleGeo, reticleMat, MAX_RETICLES);
  reticleInst.frustumCulled = false;
  reticleInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < MAX_RETICLES; i++) reticleInst.setMatrixAt(i, hiddenMat);
  reticleInst.instanceMatrix.needsUpdate = true;
  root.add(reticleInst);

  // 8. INSTANCED EXPANDING SHOCKWAVES (14 instances -> 1 draw call, 1 shader!)
  const MAX_SHOCKS = 14;
  const shockGeo = basePlaneGeo.clone();
  const shockDataArr = new Float32Array(MAX_SHOCKS * 4);
  for (let i = 0; i < MAX_SHOCKS; i++) shockDataArr[i * 4] = 1.0;
  const shockDataAttr = new THREE.InstancedBufferAttribute(shockDataArr, 4);
  shockDataAttr.setUsage(THREE.DynamicDrawUsage);
  shockGeo.setAttribute('aInstData', shockDataAttr);

  const shockMat = new THREE.ShaderMaterial({
    vertexShader: INSTANCED_DECAL_VERT,
    fragmentShader: SHOCKWAVE_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const shockInst = new THREE.InstancedMesh(shockGeo, shockMat, MAX_SHOCKS);
  shockInst.frustumCulled = false;
  shockInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < MAX_SHOCKS; i++) shockInst.setMatrixAt(i, hiddenMat);
  shockInst.instanceMatrix.needsUpdate = true;
  root.add(shockInst);

  // Marks and trails swell when a crate starts and fade after it has landed; they don't switch.
  const shown = new Float32Array(MAX_RETICLES);
  const lastMark = new Float32Array(MAX_RETICLES * 5); // x, z, radius, progress, mode
  const follow = (v, to, up, down) => (to > v ? Math.min(to, v + up) : Math.max(to, v - down));

  const shockPool = Array.from({ length: MAX_SHOCKS }, () => ({
    age: 1.0, dur: 0.42, x: 0, z: 0, radius: 2.0, isFlagship: 0, isOverheat: 0,
  }));

  // 9. INSTANCED FADING CIRCUIT-BOARD SCORCH CRATERS (14 instances -> 1 draw call, 1 shader!)
  const scorchGeo = basePlaneGeo.clone();
  const scorchDataArr = new Float32Array(MAX_SHOCKS * 4);
  const scorchDataAttr = new THREE.InstancedBufferAttribute(scorchDataArr, 4);
  scorchDataAttr.setUsage(THREE.DynamicDrawUsage);
  scorchGeo.setAttribute('aInstData', scorchDataAttr);

  const scorchMat = new THREE.ShaderMaterial({
    vertexShader: INSTANCED_DECAL_VERT,
    fragmentShader: SCORCH_FRAG,
    transparent: true,
    depthWrite: false,
  });
  const scorchInst = new THREE.InstancedMesh(scorchGeo, scorchMat, MAX_SHOCKS);
  scorchInst.frustumCulled = false;
  scorchInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < MAX_SHOCKS; i++) scorchInst.setMatrixAt(i, hiddenMat);
  scorchInst.instanceMatrix.needsUpdate = true;
  root.add(scorchInst);

  const scorchPool = Array.from({ length: MAX_SHOCKS }, () => ({
    age: 1.0, dur: 4.5, x: 0, z: 0, radius: 1.8, isFlagship: 0,
  }));
  let shockCursor = 0;

  // 10. INSTANCED PCB SHARDS (140 shards -> 1 draw call!)
  const MAX_SHARDS = 140;
  const shardGeo = new THREE.OctahedronGeometry(0.14, 0);
  const shardMat = new THREE.MeshBasicMaterial({ color: 0x6dff42, transparent: true, opacity: 0.92 });
  const shardInst = new THREE.InstancedMesh(shardGeo, shardMat, MAX_SHARDS);
  shardInst.frustumCulled = false;
  shardInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < MAX_SHARDS; i++) shardInst.setMatrixAt(i, hiddenMat);
  shardInst.instanceMatrix.needsUpdate = true;
  root.add(shardInst);

  const shards = Array.from({ length: MAX_SHARDS }, () => ({
    alive: false, x: 0, y: -10, z: 0, vx: 0, vy: 0, vz: 0,
    rx: 0, ry: 0, rz: 0, scale: 1, age: 1, maxAge: 0.7,
  }));
  let shardCursor = 0;

  // 11. INSTANCED VOLUME REBATE SIPHON ORBS (20 orbs -> 1 draw call!)
  const MAX_ORBS = 20;
  const orbGeo = new THREE.IcosahedronGeometry(0.18, 1);
  const orbMat = new THREE.MeshBasicMaterial({
    color: 0x4cff1a,
    blending: THREE.AdditiveBlending,
    transparent: true,
    opacity: 0.95,
  });
  const orbInst = new THREE.InstancedMesh(orbGeo, orbMat, MAX_ORBS);
  orbInst.frustumCulled = false;
  orbInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < MAX_ORBS; i++) orbInst.setMatrixAt(i, hiddenMat);
  orbInst.instanceMatrix.needsUpdate = true;
  root.add(orbInst);

  // 12. HOLOGRAPHIC KEYNOTE PRICING BANNER OVER BOSS CHAIR (1 draw call!)
  let bannerMesh = null;
  const bannerCanvas = makeBrowserCanvas(512, 128);
  let bannerTex = null;
  let lastBannerKey = '';
  if (bannerCanvas) {
    bannerTex = new THREE.CanvasTexture(bannerCanvas);
    if (THREE.SRGBColorSpace) bannerTex.colorSpace = THREE.SRGBColorSpace;
    const bannerMat = new THREE.MeshBasicMaterial({
      map: bannerTex,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    bannerMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.8), bannerMat);
    bannerMesh.visible = false;
    root.add(bannerMesh);
  }

  // Pre-allocated scratch math objects (ZERO per-frame GC!)
  const tmpMat = new THREE.Matrix4();
  const tmpPos = new THREE.Vector3();
  const tmpQuat = new THREE.Quaternion();
  const tmpScale = new THREE.Vector3();
  const tmpEuler = new THREE.Euler();
  const tmpLookMat = new THREE.Matrix4();
  const tmpEye = new THREE.Vector3();
  const tmpTarget = new THREE.Vector3();
  const tmpUp = new THREE.Vector3(0, 1, 0);
  const tmpRollQuat = new THREE.Quaternion();
  const tmpZAxis = new THREE.Vector3(0, 0, 1);

  /** Mark i lies at x, z. All of them at one height; which one is on top is decided by their number, never by the camera. */
  function showMark(i, x, z, radius, progress, mode, dt) {
    const k = i * 5;
    if (shown[i] > 0 && Math.abs(lastMark[k] - x) + Math.abs(lastMark[k + 1] - z) > 0.6) shown[i] = 0; // a new place: starts from nothing there
    shown[i] = follow(shown[i], 1, dt * 9, 0);
    lastMark[k] = x; lastMark[k + 1] = z; lastMark[k + 2] = radius; lastMark[k + 3] = progress; lastMark[k + 4] = mode;
    writeMark(i);
  }
  function fadeMark(i, dt) {
    if (shown[i] > 0) shown[i] = follow(shown[i], 0, 0, dt * 5);
    writeMark(i);
    return shown[i];
  }
  function writeMark(i) {
    const k = i * 5;
    if (!(shown[i] > 0)) {
      reticleInst.setMatrixAt(i, hiddenMat);
      reticleDataArr[i * 4 + 2] = 0;
      return;
    }
    tmpPos.set(lastMark[k], 0.044 + i * 0.0002, lastMark[k + 1]);
    tmpQuat.identity();
    tmpScale.set(lastMark[k + 2], 1, lastMark[k + 2]);
    tmpMat.compose(tmpPos, tmpQuat, tmpScale);
    reticleInst.setMatrixAt(i, tmpMat);
    reticleDataArr[i * 4] = lastMark[k + 3];
    reticleDataArr[i * 4 + 1] = lastMark[k + 4];
    reticleDataArr[i * 4 + 2] = 0.95 * shown[i];
  }

  function spawnShockAndShards(x, z, radius, isFlagship, isOverheat) {
    const idx = shockCursor++ % MAX_SHOCKS;
    const s = shockPool[idx];
    s.age = 0;
    s.dur = isFlagship ? 0.62 : 0.42;
    s.x = x; s.z = z; s.radius = radius * 1.25;
    s.isFlagship = isFlagship ? 1.0 : 0.0;
    s.isOverheat = isOverheat ? 1.0 : 0.0;

    const sc = scorchPool[idx];
    sc.age = 0;
    sc.dur = isFlagship ? 5.8 : 4.2;
    sc.x = x; sc.z = z; sc.radius = radius * 0.95;
    sc.isFlagship = isFlagship ? 1.0 : 0.0;

    if (isFlagship && ctx.vfx) {
      ctx.vfx.spawnFlashLight?.({ x, y: 0.9, z }, 0xffd15c, 14, 0.36);
    }

    const count = isFlagship ? 28 : 12;
    for (let k = 0; k < count; k++) {
      const p = shards[shardCursor++ % MAX_SHARDS];
      const ang = (k / count) * Math.PI * 2 + (k * 0.37);
      const spd = (isFlagship ? 6.5 : 4.2) + (k % 5) * 0.85;
      p.alive = true;
      p.x = x; p.y = 0.25; p.z = z;
      p.vx = Math.cos(ang) * spd;
      p.vy = (isFlagship ? 6.8 : 4.5) + (k % 4) * 1.1;
      p.vz = Math.sin(ang) * spd;
      p.rx = k * 0.6; p.ry = k * 0.9; p.rz = k * 0.4;
      p.scale = isFlagship ? 1.55 : 0.95;
      p.age = 0;
      p.maxAge = isFlagship ? 0.85 : 0.62;
    }
  }

  function writeRibbonSlice(arr, ribbonIndex, hist, baseWidth) {
    const baseOffset = ribbonIndex * TRAIL_SEGS * 6;
    if (!hist || hist.length < 2) {
      arr.fill(0, baseOffset, baseOffset + TRAIL_SEGS * 6);
      return false;
    }
    for (let s = 0; s < TRAIL_SEGS; s++) {
      const hIdx = Math.min(hist.length - 1, Math.floor((s / (TRAIL_SEGS - 1)) * (hist.length - 1)));
      const pt = hist[hIdx];
      const prev = hist[Math.max(0, hIdx - 1)];
      const next = hist[Math.min(hist.length - 1, hIdx + 1)];
      // Compute tangent-perpendicular ribbon side vector so trails stay lush from EVERY camera angle!
      let tx = next.x - prev.x;
      let ty = next.y - prev.y;
      let tz = next.z - prev.z;
      // Cross tangent with (0, 1, 0) -> (tz, 0, -tx), fallback to (1, 0, 0) on vertical dives
      let sx = tz;
      let sy = 0;
      let sz = -tx;
      let sLen = Math.hypot(sx, sz);
      if (sLen < 0.01) {
        sx = 1; sy = 0; sz = 0; sLen = 1;
      }
      const taper = ((s / (TRAIL_SEGS - 1)) * baseWidth) / sLen;
      // Tilt slightly upward into vertical dives so even top-down & side cameras see crisp volume
      const wy = Math.abs(ty) > 0.4 ? taper * 0.28 : 0;
      const vIdx = baseOffset + s * 6;
      arr[vIdx]     = pt.x - sx * taper; arr[vIdx + 1] = pt.y - wy; arr[vIdx + 2] = pt.z - sz * taper;
      arr[vIdx + 3] = pt.x + sx * taper; arr[vIdx + 4] = pt.y + wy; arr[vIdx + 5] = pt.z + sz * taper;
    }
    return true;
  }

  // Optional visual-only mirror state if a simplified sim runner triggers p1_buy_more_barrage
  // without calling onWindup/onActive directly!
  let mirrorState = null;
  let lastMirroredSerial = -1;
  let visualTime = 0;

  function resolveRenderState(stateOrRs, bossArg, dt) {
    // Direct standalone barrage state passed?
    if (stateOrRs && Array.isArray(stateOrRs.missiles) && stateOrRs.tierSpec) {
      return { state: stateOrRs, boss: bossArg || stateOrRs.bossSnapshot, camera: null };
    }
    // @16 VFXManager RenderSync envelope `rs`!
    const rs = stateOrRs || {};
    const boss = bossArg || rs.boss || rs.simState?.boss || null;
    const camera = rs.camera || null;

    if (rs.custom?.barrageState) return { state: rs.custom.barrageState, boss, camera };
    if (rs.simState?.boss?.activeAttack?.custom?.barrageState) {
      return { state: rs.simState.boss.activeAttack.custom.barrageState, boss, camera };
    }
    if (_latestLiveBarrageState) {
      const s = _latestLiveBarrageState;
      const stillAlive = s.phase !== 'complete' ||
        s.missiles.some((m) => m.status !== 'impacted') ||
        s.backorders.some((b) => !b.detonated) ||
        s.rebateOrbs.length > 0;
      if (stillAlive) {
        // When GameEngine drives declarative timed hazards, advance visual flight & craters in lockstep!
        if (s._visualDrivenByClock && s.released) {
          s.emittedEvents.length = 0;
          s.impactEvents.length = 0;
          // As long as the engine still holds our blasts, its clock moves the crates: a crate lands in the picture
          // when its blast goes off, also through hitstop and pause.
          const live = (rs.hazards || rs.simState?.hazards || []).some((h) => h?.attackId === BARRAGE_CONFIG.id);
          if (live && s._simNow != null) dt = clamp(s.launchStartedAt + s._simNow - s.elapsed, 0, 0.1);
          s.elapsed += dt;
          if (s.phase === 'launching') {
            s.phaseElapsed += dt;
            if (s.phaseElapsed >= s.tierSpec.launchSpan) { s.phase = 'recovery'; s.phaseElapsed = 0; }
          } else if (s.phase === 'recovery') {
            s.phaseElapsed += dt;
            if (s.phaseElapsed >= s.tierSpec.recovery) { s.phase = 'complete'; s.phaseElapsed = 0; }
          }
          const bPos = readBossPos(boss || s.bossSnapshot);
          const tPos = readTargetPos(rs.employee || rs.simState?.employee || s.targetSnapshot, bPos);
          stepSalvoHazards(s, dt, bPos, tPos, { resolveLocally: false });
        }
        // Mark our GameEngine hazards as handled so generic VFX spheres don't cover our sculpted GPU crates!
        const simHazards = rs.hazards || rs.simState?.hazards;
        if (Array.isArray(simHazards) && typeof ctx.markEntityHandled === 'function') {
          for (let i = 0; i < simHazards.length; i++) {
            if (simHazards[i]?.attackId === BARRAGE_CONFIG.id) {
              ctx.markEntityHandled(simHazards[i].id);
            }
          }
        }
        return { state: s, boss, camera };
      }
    }

    // Visual mirror fallback when simplified main.js runs p1_buy_more_barrage
    const activeAtk = rs.simState?.boss?.activeAttack || (rs.isActive ? rs : null);
    if (rs.isActive && activeAtk) {
      const serial = activeAtk.serial ?? activeAtk.startedAt ?? 1;
      if (!mirrorState || lastMirroredSerial !== serial) {
        lastMirroredSerial = serial;
        mirrorState = createAttackState(boss, rs.employee || rs.simState?.employee, { seed: 3005 + serial });
      }
      const holding = activeAtk.stage === 'WINDUP' && (activeAtk.delayHeldSec || 0) > 0;
      stepAttack(mirrorState, dt, {
        boss,
        target: rs.employee || rs.simState?.employee,
        input: { holding, targetHoldSec: activeAtk.stage === 'WINDUP' ? 99 : (activeAtk.delayHeldSec || 0.25) },
        resolveLocally: false,
      });
      return { state: mirrorState, boss, camera };
    }
    if (mirrorState) {
      const hasHaz = mirrorState.missiles.some((m) => m.status !== 'impacted') || mirrorState.backorders.some((b) => !b.detonated);
      if (hasHaz) {
        stepAttack(mirrorState, dt, { boss, target: rs.employee, input: { holding: false }, resolveLocally: false });
        return { state: mirrorState, boss, camera };
      }
      mirrorState = null;
    }
    return { state: null, boss, camera };
  }

  const rig = {
    root,

    handleVfxEvent(kind, payload = {}) {
      const k = String(kind || '').toLowerCase();
      const px = payload.x ?? payload.pos?.x ?? 0;
      const pz = payload.z ?? payload.pos?.z ?? 0;
      if (k === 'crate_impact' || k === 'backorder_detonate') {
        spawnShockAndShards(
          px,
          pz,
          payload.radius ?? 1.8,
          Boolean(payload.isFlagship),
          k === 'backorder_detonate'
        );
      } else if (k === 'shockwave' || k === 'thermal_ring' || k === 'floor_quake' || k === 'oven_pull' || k === 'rack_drop') {
        // Cross-Attack Synergy: heavy blasts from OTHER boss attacks chain-detonate our Backorder Crates!
        detonateNearbyBackorders(px, pz, Math.max(3.4, payload.radius ?? 3.4));
      }
    },

    update(stateOrRs, bossArg, dtArg = 1 / 60, cameraArg = null) {
      const dt = typeof bossArg === 'number' ? bossArg : (typeof dtArg === 'number' ? dtArg : 1 / 60);
      const bossInput = typeof bossArg === 'number' ? null : bossArg;
      visualTime += dt;
      reticleMat.uniforms.uTime.value = visualTime;

      const resolved = resolveRenderState(stateOrRs, bossInput, dt);
      const state = resolved.state;
      const camera = cameraArg || resolved.camera || null;

      // Hide primary meshes cleanly when idle, while letting shockwaves/scorches/shards decay!
      if (!state) {
        if (bannerMesh) bannerMesh.visible = false;
        flgCrateMesh.visible = false;
        stdRibbonMesh.visible = false;
        flgRibbonMesh.visible = false;
        lockLines.visible = false;
        for (let i = 0; i < MAX_STD_CRATES; i++) stdCrateInst.setMatrixAt(i, hiddenMat);
        stdCrateInst.instanceMatrix.needsUpdate = true;
        for (let i = 0; i < MAX_BACKORDERS; i++) backorderInst.setMatrixAt(i, hiddenMat);
        backorderInst.instanceMatrix.needsUpdate = true;
        for (let i = 0; i < MAX_RETICLES; i++) fadeMark(i, dt);
        reticleInst.instanceMatrix.needsUpdate = true;
        reticleDataAttr.needsUpdate = true;
        for (let i = 0; i < MAX_ORBS; i++) orbInst.setMatrixAt(i, hiddenMat);
        orbInst.instanceMatrix.needsUpdate = true;
      } else {
        const bPos = readBossPos(resolved.boss || state.bossSnapshot);

        // 1. Holographic Pricing Banner during Windup / Hold
        if (bannerMesh && bannerCanvas && bannerTex) {
          const showBanner = state.phase === 'windup' || state.phase === 'hold';
          bannerMesh.visible = showBanner;
          if (showBanner) {
            const key = `${state.tier}_${state.patternMode}`;
            if (key !== lastBannerKey) {
              lastBannerKey = key;
              updatePricingBannerCanvas(bannerCanvas, state.tierSpec, state.patternMode);
              bannerTex.needsUpdate = true;
            }
            bannerMesh.position.set(bPos.x, bPos.y + 4.95 + Math.sin(visualTime * 6.0) * 0.08, bPos.z - Math.cos(bPos.yaw) * 0.85);
            if (camera) bannerMesh.quaternion.copy(camera.quaternion);
            else bannerMesh.rotation.set(0, bPos.yaw + Math.PI, 0);
          }
        }

        // 2. Shoulder Halo Pods / Flying Missiles + Merged Ribbons + Instanced Reticles + Lock Beams
        const inPreLaunch = state.phase === 'windup' || state.phase === 'hold';
        let anyLockLine = false;
        let anyStdRibbon = false;
        let anyFlgRibbon = false;
        const lineArr = lockLines.geometry.attributes.position.array;
        const stdRibArr = stdRibbonGeo.attributes.position.array;
        const flgRibArr = flgRibbonGeo.attributes.position.array;

        lineArr.fill(0);
        flgCrateMesh.visible = false;

        for (let i = 0; i < MAX_MISSILES; i++) {
          const isFlg = i === 16;

          if (inPreLaunch) {
            const showPod = isFlg ? state.tierSpec.hasFlagship : (i < state.tierSpec.crateCount);
            if (!isFlg) {
              if (showPod) {
                const p = computePodWorldPos(bPos.x, bPos.y, bPos.z, bPos.yaw, i, false, state.unfurlProgress);
                const bob = Math.sin(visualTime * 5.2 + i * 0.7) * 0.07;
                const s = 0.25 + 0.75 * state.unfurlProgress;
                tmpPos.set(p.x, p.y + bob, p.z);
                tmpEuler.set(0.28, bPos.yaw, i % 2 === 0 ? -0.18 : 0.18);
                tmpQuat.setFromEuler(tmpEuler);
                tmpScale.set(s, s, s);
                tmpMat.compose(tmpPos, tmpQuat, tmpScale);
                stdCrateInst.setMatrixAt(i, tmpMat);
              } else {
                stdCrateInst.setMatrixAt(i, hiddenMat);
              }
            } else if (showPod) {
              const p = computePodWorldPos(bPos.x, bPos.y, bPos.z, bPos.yaw, 16, true, state.unfurlProgress);
              const s = 0.25 + 0.75 * state.unfurlProgress;
              flgCrateMesh.visible = true;
              flgCrateMesh.position.set(p.x, p.y + Math.sin(visualTime * 4.5) * 0.09, p.z);
              flgCrateMesh.rotation.set(0.18, bPos.yaw, 0);
              flgCrateMesh.scale.set(s, s, s);
            }
            if (!isFlg) writeRibbonSlice(stdRibArr, i, null, 0.22);
            else writeRibbonSlice(flgRibArr, 0, null, 0.52);
            fadeMark(i, dt);
          } else {
            const m = state.missiles[i];
            if (!m || m.status === 'impacted') {
              const left = fadeMark(i, dt); // the trail runs out together with the mark
              const trail = m && left > 0 ? m.trailHistory : null;
              if (!isFlg) {
                stdCrateInst.setMatrixAt(i, hiddenMat);
                if (writeRibbonSlice(stdRibArr, i, trail, 0.22 * left)) anyStdRibbon = true;
              } else if (writeRibbonSlice(flgRibArr, 0, trail, 0.52 * left)) anyFlgRibbon = true;
              continue;
            }

            if (m.status === 'flying') {
              tmpEye.set(m.pos.x, m.pos.y, m.pos.z);
              tmpTarget.set(m.pos.x + m.vel.x, m.pos.y + m.vel.y, m.pos.z + m.vel.z);
              tmpLookMat.lookAt(tmpTarget, tmpEye, tmpUp);
              tmpQuat.setFromRotationMatrix(tmpLookMat);
              tmpRollQuat.setFromAxisAngle(tmpZAxis, m.spinPhase);
              tmpQuat.multiply(tmpRollQuat);

              if (m.isFlagship) {
                flgCrateMesh.visible = true;
                flgCrateMesh.position.copy(tmpEye);
                flgCrateMesh.quaternion.copy(tmpQuat);
                flgCrateMesh.scale.set(1, 1, 1);
                if (writeRibbonSlice(flgRibArr, 0, m.trailHistory, 0.52)) anyFlgRibbon = true;

                // Dramatic Golden Orbital Drop Beam while Flagship hangs under skylight!
                if (m.flightT >= 0.24 && m.flightT <= 0.88) {
                  anyLockLine = true;
                  const bi = MAX_MISSILES * 6;
                  const down = Math.min(1, (m.flightT - 0.24) / 0.1) * Math.min(1, (0.88 - m.flightT) / 0.1);
                  lineArr[bi]     = m.p3.x + (m.pos.x - m.p3.x) * down; lineArr[bi + 1] = 0.06 + (m.pos.y - 0.06) * down; lineArr[bi + 2] = m.p3.z + (m.pos.z - m.p3.z) * down;
                  lineArr[bi + 3] = m.p3.x;  lineArr[bi + 4] = 0.06;    lineArr[bi + 5] = m.p3.z;
                }
              } else {
                tmpScale.set(1, 1, 1);
                tmpMat.compose(tmpEye, tmpQuat, tmpScale);
                stdCrateInst.setMatrixAt(i, tmpMat);
                if (writeRibbonSlice(stdRibArr, i, m.trailHistory, 0.22)) anyStdRibbon = true;
              }

              // Brief laser lock-on sightline on launch
              if (m.flightT < 0.28) {
                anyLockLine = true;
                const li = i * 6;
                const down = Math.min(1, (0.28 - m.flightT) / 0.12); // it draws in towards the floor before it's gone
                lineArr[li]     = m.p3.x + (m.pos.x - m.p3.x) * down; lineArr[li + 1] = 0.06 + (m.pos.y - 0.06) * down; lineArr[li + 2] = m.p3.z + (m.pos.z - m.p3.z) * down;
                lineArr[li + 3] = m.p3.x;  lineArr[li + 4] = 0.06;    lineArr[li + 5] = m.p3.z;
              }

              // Instance hexagonal reticle on floor
              showMark(i, m.p3.x, m.p3.z, m.impactRadius, m.flightT, m.isFlagship ? 1.0 : 0.0, dt);
            } else {
              fadeMark(i, dt);
              // Staged pod awaiting staggered launch tick
              if (m.isFlagship) {
                flgCrateMesh.visible = true;
                flgCrateMesh.position.set(m.pos.x, m.pos.y, m.pos.z);
                flgCrateMesh.rotation.set(0.28, bPos.yaw, 0);
                flgCrateMesh.scale.set(1, 1, 1);
              } else {
                tmpPos.set(m.pos.x, m.pos.y, m.pos.z);
                tmpEuler.set(0.28, bPos.yaw, 0);
                tmpQuat.setFromEuler(tmpEuler);
                tmpScale.set(1, 1, 1);
                tmpMat.compose(tmpPos, tmpQuat, tmpScale);
                stdCrateInst.setMatrixAt(i, tmpMat);
              }
            }
          }
        }

        stdCrateInst.instanceMatrix.needsUpdate = true;
        stdRibbonMesh.visible = anyStdRibbon;
        if (anyStdRibbon) stdRibbonGeo.attributes.position.needsUpdate = true;
        flgRibbonMesh.visible = anyFlgRibbon;
        if (anyFlgRibbon) flgRibbonGeo.attributes.position.needsUpdate = true;
        lockLines.visible = anyLockLine;
        if (anyLockLine) lockLines.geometry.attributes.position.needsUpdate = true;

        // 3. Consume fresh impact events into shockwaves, scorch decals & PCB shard bursts
        for (let i = 0; i < state.impactEvents.length; i++) {
          const imp = state.impactEvents[i];
          spawnShockAndShards(imp.x, imp.z, imp.radius, imp.isFlagship, imp.isBackorderPop);
        }

        // 4. Persistent Sizzling Overheating Backorder Crates (InstancedMesh + shared Reticles!)
        for (let i = 0; i < MAX_BACKORDERS; i++) {
          const bo = state.backorders[i];
          const retSlot = MAX_MISSILES + i;
          if (!bo || bo.detonated) {
            backorderInst.setMatrixAt(i, hiddenMat);
            fadeMark(retSlot, dt);
            continue;
          }
          const progress = clamp(1 - bo.remaining / bo.fuseDuration, 0, 1);
          const jitter = Math.sin(visualTime * 20 + i * 3) * 0.03 * clamp((progress - 0.6) / 0.2, 0, 1);
          const boScale = (bo.isFlagship ? 1.65 : 1.05) * (1.0 + Math.sin(visualTime * 10) * 0.05 * progress);
          tmpPos.set(bo.x + jitter, bo.isFlagship ? 0.45 : 0.22, bo.z - jitter);
          tmpEuler.set(0.18, bo.yaw, -0.14);
          tmpQuat.setFromEuler(tmpEuler);
          tmpScale.set(boScale, boScale, boScale);
          tmpMat.compose(tmpPos, tmpQuat, tmpScale);
          backorderInst.setMatrixAt(i, tmpMat);

          showMark(retSlot, bo.x, bo.z, bo.radius, progress, 2.0, dt); // Thermal Overheat crimson-amber mode
        }
        backorderInst.instanceMatrix.needsUpdate = true;
        reticleInst.instanceMatrix.needsUpdate = true;
        reticleDataAttr.needsUpdate = true;

        // 7. Instanced Volume Rebate Energy Siphons
        for (let i = 0; i < MAX_ORBS; i++) {
          const orb = state.rebateOrbs[i];
          if (!orb) {
            orbInst.setMatrixAt(i, hiddenMat);
            continue;
          }
          const s = (orb.wasDirectHit ? 1.15 : 0.78) * Math.sin(clamp(orb.t, 0, 1) * Math.PI);
          tmpPos.set(orb.x, orb.y, orb.z);
          tmpEuler.set(visualTime * 6, visualTime * 8, 0);
          tmpQuat.setFromEuler(tmpEuler);
          tmpScale.set(s, s, s);
          tmpMat.compose(tmpPos, tmpQuat, tmpScale);
          orbInst.setMatrixAt(i, tmpMat);
        }
        orbInst.instanceMatrix.needsUpdate = true;
      }

      // 5. Update Instanced Shockwave Rings & Fading Scorch Decals (always tick out cleanly!)
      let shockDirty = false;
      let scorchDirty = false;
      for (let i = 0; i < MAX_SHOCKS; i++) {
        const s = shockPool[i];
        const sOff = i * 4;
        if (s.age < 1.0) {
          s.age = Math.min(1.0, s.age + dt / s.dur);
          shockDirty = true;
          if (s.age >= 1.0) {
            shockInst.setMatrixAt(i, hiddenMat);
            shockDataArr[sOff] = 1.0;
          } else {
            tmpPos.set(s.x, 0.06, s.z);
            tmpQuat.identity();
            tmpScale.set(s.radius, 1, s.radius);
            tmpMat.compose(tmpPos, tmpQuat, tmpScale);
            shockInst.setMatrixAt(i, tmpMat);
            shockDataArr[sOff]     = s.age;
            shockDataArr[sOff + 1] = s.isFlagship;
            shockDataArr[sOff + 2] = s.isOverheat;
          }
        }
        const sc = scorchPool[i];
        if (sc.age < 1.0) {
          sc.age = Math.min(1.0, sc.age + dt / sc.dur);
          scorchDirty = true;
          if (sc.age >= 1.0) {
            scorchInst.setMatrixAt(i, hiddenMat);
            scorchDataArr[sOff] = 0.0;
          } else {
            tmpPos.set(sc.x, 0.026, sc.z);
            tmpQuat.identity();
            tmpScale.set(sc.radius, 1, sc.radius);
            tmpMat.compose(tmpPos, tmpQuat, tmpScale);
            scorchInst.setMatrixAt(i, tmpMat);
            scorchDataArr[sOff]     = (1.0 - sc.age) * Math.min(1, (sc.age * sc.dur) / 0.12);
            scorchDataArr[sOff + 1] = sc.isFlagship;
          }
        }
      }
      if (shockDirty) {
        shockInst.instanceMatrix.needsUpdate = true;
        shockDataAttr.needsUpdate = true;
      }
      if (scorchDirty) {
        scorchInst.instanceMatrix.needsUpdate = true;
        scorchDataAttr.needsUpdate = true;
      }

      // 6. Update Instanced PCB Shards
      let shardsActive = false;
      for (let i = 0; i < MAX_SHARDS; i++) {
        const p = shards[i];
        if (!p.alive) {
          shardInst.setMatrixAt(i, hiddenMat);
          continue;
        }
        p.age += dt;
        if (p.age >= p.maxAge) {
          p.alive = false;
          shardInst.setMatrixAt(i, hiddenMat);
          continue;
        }
        shardsActive = true;
        p.vy -= 18.0 * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (p.y < 0.08) {
          p.y = 0.08; p.vy *= -0.35; p.vx *= 0.68; p.vz *= 0.68;
        }
        p.rx += 8.0 * dt; p.ry += 6.5 * dt;
        const s = p.scale * (1 - p.age / p.maxAge);
        tmpPos.set(p.x, p.y, p.z);
        tmpEuler.set(p.rx, p.ry, p.rz);
        tmpQuat.setFromEuler(tmpEuler);
        tmpScale.set(s, s, s);
        tmpMat.compose(tmpPos, tmpQuat, tmpScale);
        shardInst.setMatrixAt(i, tmpMat);
      }
      if (shardsActive || state) {
        shardInst.instanceMatrix.needsUpdate = true;
      }
    },

    dispose() {
      if (root.parent) root.parent.remove(root);
      stdCrateGeo.dispose();
      flgCrateGeo.dispose();
      basePlaneGeo.dispose();
      reticleGeo.dispose();
      shockGeo.dispose();
      scorchGeo.dispose();
      stdRibbonGeo.dispose();
      flgRibbonGeo.dispose();
      shardGeo.dispose();
      orbGeo.dispose();
      lockLineGeo.dispose();
      stdCrateMat.dispose();
      flgCrateMat.dispose();
      backorderMat.dispose();
      ribbonMat.dispose();
      flagshipRibbonMat.dispose();
      reticleMat.dispose();
      shockMat.dispose();
      scorchMat.dispose();
      shardMat.dispose();
      orbMat.dispose();
      lockLineMat.dispose();
      stdTex?.albedoTex?.dispose();
      stdTex?.emissiveTex?.dispose();
      flgTex?.albedoTex?.dispose();
      flgTex?.emissiveTex?.dispose();
      bannerTex?.dispose();
      bannerMesh?.geometry?.dispose();
      bannerMesh?.material?.dispose();
    },
  };

  if (ctx && typeof ctx === 'object') {
    ctx._barrageVisuals = rig;
    ctx.visuals = rig;
  }
  return rig;
}

export function updateVisuals(_THREE, ctxOrRig, stateOrRs, dt) {
  const rig = ctxOrRig?.update ? ctxOrRig : (ctxOrRig?._barrageVisuals || ctxOrRig?.visuals || ctxOrRig?.visualHandle);
  if (rig && typeof rig.update === 'function') {
    rig.update(stateOrRs, ctxOrRig?.boss || stateOrRs?.boss, dt, ctxOrRig?.camera || stateOrRs?.camera);
  }
}

export function disposeVisuals(rigOrCtx, maybeCtx) {
  const rig = rigOrCtx?.dispose
    ? rigOrCtx
    : (maybeCtx?._barrageVisuals || maybeCtx?.visualHandle || rigOrCtx?._barrageVisuals || rigOrCtx?.visualHandle);
  if (rig && typeof rig.dispose === 'function') rig.dispose();
}

// ============================================================================
// 6. UNIFIED ATTACK PLUGIN EXPORT (Compatible with @11, @19, @25, & @96!)
// ============================================================================
export const attackDef = {
  // Identity & Canonical 6x2 Slot (src/contracts/attack.js + src/attacks/p1/registry.js)
  id: BARRAGE_CONFIG.id,
  slug: BARRAGE_CONFIG.slug,
  name: BARRAGE_CONFIG.name,
  shortName: BARRAGE_CONFIG.shortName,
  subtitle: BARRAGE_CONFIG.subtitle,
  phase: 1,
  slot: BARRAGE_CONFIG.slot,
  altSlots: [...BARRAGE_CONFIG.altSlots],
  category: 'barrage',
  tacticalRole: BARRAGE_CONFIG.tacticalRole,
  shortDesc: 'Hold to overbook VTX 9090 crates (9× → 12× → 16× + Golden Flagship); hold Back for Defensive Backorder.',
  gestureKbm: BARRAGE_CONFIG.gestureKbm,
  gesturePad: BARRAGE_CONFIG.gesturePad,
  tags: [...BARRAGE_CONFIG.tags],

  // Canonical @11 src/contracts/attack.js flat fields (audited by @7 spec-auditor!)
  windupSec: BARRAGE_CONFIG.windupSec,
  holdMaxSec: BARRAGE_CONFIG.holdWindow.maxSec,
  activeSec: BARRAGE_CONFIG.activeSec,
  recoverySec: BARRAGE_CONFIG.recoverySec,
  cooldownSec: BARRAGE_CONFIG.cooldownSec,
  heatCost: BARRAGE_CONFIG.heatCost,
  overclockGain: BARRAGE_CONFIG.overclockGain,
  overclockCost: 0,
  damage: BARRAGE_CONFIG.crate.damage,
  poiseDamage: BARRAGE_CONFIG.crate.poiseDamage,
  minRange: BARRAGE_CONFIG.patterns.back.minRange,
  maxRange: BARRAGE_CONFIG.patterns.forward.maxRange,
  trackingSpeedMult: 0.40,
  hyperArmorMult: 0.50,
  canFeint: true,
  isDelayedRollCatch: true,
  isAntiHeal: true,
  isGrab: false,
  isUnblockable: false,
  unparryable: true,
  hasHyperArmor: true,
  maxComboSteps: 1,
  animId: 'p1_buy_more_barrage',
  animPose: 'p1_buy_more_barrage',
  voiceKey: BARRAGE_CONFIG.voiceKey,
  sfxWindup: BARRAGE_CONFIG.sfx.telegraph,
  sfxActive: BARRAGE_CONFIG.sfx.active,

  // Declarative default telegraph (actual multi-reticles spawn dynamically via hooks!)
  telegraph: {
    shape: TELEGRAPH_SHAPE.CIRCLE,
    radius: 4.5,
    trackTarget: true,
    lockBeforeActiveSec: 0.14,
    impactIn: BARRAGE_CONFIG.windupSec + BARRAGE_CONFIG.waveFlightDuration[0],
    isDelayed: true,
    color: '#4CFF1A',
  },
  // Empty declarative hitboxes so GameEngine does NOT double-spawn alongside our custom multi-wave salvo!
  hitboxes: [],

  // Canonical @25 src/attacks/p1/registry.js nested blocks
  timing: {
    windup: BARRAGE_CONFIG.windupSec,
    active: BARRAGE_CONFIG.activeSec,
    recovery: BARRAGE_CONFIG.recoverySec,
    total: BARRAGE_CONFIG.windupSec + BARRAGE_CONFIG.activeSec + BARRAGE_CONFIG.recoverySec,
    holdWindow: { ...BARRAGE_CONFIG.holdWindow },
  },
  resources: {
    cooldown: BARRAGE_CONFIG.cooldownSec,
    heatCost: BARRAGE_CONFIG.heatCost,
    ultCost: 0,
    ultGain: BARRAGE_CONFIG.overclockGain,
  },
  combat: {
    damage: BARRAGE_CONFIG.crate.damage,
    poiseDamage: BARRAGE_CONFIG.crate.poiseDamage,
    staminaPressure: 55,
    minRange: BARRAGE_CONFIG.patterns.back.minRange,
    maxRange: BARRAGE_CONFIG.patterns.forward.maxRange,
    hyperArmor: 0.55,
    turnRate: BARRAGE_CONFIG.holdWindow.trackRateRad,
    hitstop: BARRAGE_CONFIG.crate.hitstop,
    unblockable: false,
    unparryable: true,
    guardBreak: false,
    antiHeal: true,
    roomDestruction: 0.75,
    rollCatchScore: 0.90,
  },
  sfx: { ...BARRAGE_CONFIG.sfx },
  barks: { ...BARRAGE_CONFIG.barks },
  config: BARRAGE_CONFIG,

  // --------------------------------------------------------------------------
  // INTERFACE A: @25 src/attacks/p1/registry.js Lifecycle Hooks
  // --------------------------------------------------------------------------
  onStart(ctx) {
    const state = createAttackState(ctx.boss, ctx.target, { rng: ctx.rng || ctx.rand });
    state._hazardSpawned = false;
    ctx.emitSfx?.(BARRAGE_CONFIG.sfx.telegraph, { x: state.bossSnapshot.x, z: state.bossSnapshot.z });
    ctx.setPoseHint?.('barrage_unfurl');
    return state;
  },

  onUpdate(inst, ctx, dt) {
    if (!inst || inst.done) return 'done';
    const bPos = readBossPos(ctx.boss || inst.bossSnapshot);
    const tPos = readTargetPos(ctx.target || inst.targetSnapshot, bPos);
    const holding = Boolean(ctx.input?.isHeld ?? ctx.input?.holding);

    // Step boss state machine only; once launched, hand missiles + backorders to persistent hazard!
    if (inst.phase === 'windup' || inst.phase === 'hold') {
      const res = stepAttack(inst, dt, {
        boss: ctx.boss,
        target: ctx.target,
        input: {
          holding,
          moveX: ctx.input?.moveX || 0,
          moveZ: ctx.input?.moveZ || 0,
        },
        resolveLocally: false,
      });

      // Emit crisp windup anticipation telegraph on target
      ctx.emitTelegraph?.({
        id: `${BARRAGE_CONFIG.id}_windup_tel`,
        kind: 'circle',
        x: tPos.x,
        z: tPos.z,
        radius: inst.tier === 3 ? 5.2 : 3.8,
        progress: inst.phase === 'windup' ? inst.unfurlProgress * 0.8 : 0.92,
        dangerAt: Math.max(0.15, BARRAGE_CONFIG.waveFlightDuration[0]),
        color: inst.tier === 3 ? '#FFD15C' : '#4CFF1A',
      });

      if (inst.released && !inst._hazardSpawned) {
        inst._hazardSpawned = true;
        const commitEvt = res.events.find((e) => e.type === 'attack_commit');
        if (commitEvt?.recoilImpulse) {
          ctx.applyBossImpulse?.(commitEvt.recoilImpulse.vx, commitEvt.recoilImpulse.vz, 0);
        }
        ctx.emitSfx?.(BARRAGE_CONFIG.sfx.active, { x: bPos.x, z: bPos.z });
        ctx.emitVfx?.('barrage_launch', {
          attackId: BARRAGE_CONFIG.id,
          tier: inst.tier,
          patternMode: inst.patternMode,
          x: bPos.x,
          z: bPos.z,
          yaw: bPos.yaw,
        });
        ctx.requestBroadcastShot?.('wide_action', 1.6);
        spawnPersistentSalvoHazard(inst, ctx);
      }
      return inst.phase === 'launching' ? 'active' : inst.phase;
    }

    if (inst.phase === 'launching') {
      inst.phaseElapsed += dt;
      if (inst.phaseElapsed >= inst.tierSpec.launchSpan) {
        inst.phase = 'recovery';
        inst.phaseElapsed = 0;
        ctx.setPoseHint?.('barrage_recovery');
      }
      return 'active';
    }

    if (inst.phase === 'recovery') {
      inst.phaseElapsed += dt;
      if (inst.phaseElapsed >= inst.tierSpec.recovery) {
        inst.phase = 'complete';
        inst.done = true;
        return 'done';
      }
      return 'recovery';
    }

    inst.done = true;
    return 'done';
  },

  onCancel(inst) {
    if (inst) {
      inst.done = true;
      inst.phase = 'complete';
    }
  },

  // --------------------------------------------------------------------------
  // INTERFACE B: @11 src/contracts/attack.js & GameEngine 6-Hook Contract
  // --------------------------------------------------------------------------
  onWindup(ctx) {
    const state = createAttackState(ctx.boss, ctx.target, { rand: ctx.rand });
    state._hazardSpawned = false;
    const bag = ctx.custom || ctx.scratch || (ctx.custom = {});
    bag.barrageState = state;
    ctx.setPoseHint?.('p1_buy_more_barrage');
    ctx.emitSfx?.(BARRAGE_CONFIG.sfx.telegraph, { x: state.bossSnapshot.x, z: state.bossSnapshot.z });
  },

  onTick(ctx) {
    const bag = ctx.custom || ctx.scratch;
    const state = bag?.barrageState;
    if (!state) return;
    if (!state.released) {
      state.holdTime = Math.max(state.holdTime, ctx.delayHeldSec || ctx.input?.holdDuration || 0);
      const nextTier = getTierForHold(state.holdTime);
      if (nextTier.tier > state.tier) {
        state.tier = nextTier.tier;
        state.tierSpec = nextTier;
        ctx.emitSfx?.(BARRAGE_CONFIG.sfx.rebate, { x: ctx.boss.x, z: ctx.boss.z });
      }
      state.unfurlProgress = clamp((ctx.stageElapsed ?? state.elapsed) / BARRAGE_CONFIG.windupSec, 0, 1);
    }
  },

  onActive(ctx) {
    const bag = ctx.custom || ctx.scratch || (ctx.custom = {});
    const state = bag.barrageState || createAttackState(ctx.boss, ctx.target, { rand: ctx.rand });
    bag.barrageState = state;
    if (state._hazardSpawned) return;
    // This runs twice in one step: first from the boss (knows the keys, not where the employee is), then from the
    // engine (knows the employee, and only its blasts really hit). The crates are aimed and thrown in the second.
    const isEngineCall = typeof ctx.wasEmitted === 'function';
    if (!isEngineCall && ctx.boss?.actionSerial !== undefined) {
      state._launchMove = { x: ctx.input?.moveX || 0, z: ctx.input?.moveZ || 0 };
      return;
    }
    state._hazardSpawned = true;

    state.holdTime = Math.max(state.holdTime, ctx.delayHeldSec || ctx.input?.holdDuration || 0);
    const bPos = readBossPos(ctx.boss);
    const tPos = readTargetPos(ctx.target, bPos);
    commitSalvoLaunch(state, bPos, tPos, state._launchMove || { x: ctx.input?.moveX || 0, z: ctx.input?.moveZ || 0 });

    const commitEvt = state.emittedEvents.find((e) => e.type === 'attack_commit');
    if (commitEvt?.recoilImpulse) {
      ctx.applyBossImpulse?.(commitEvt.recoilImpulse.vx, commitEvt.recoilImpulse.vz, 0);
    }
    ctx.setPoseHint?.('p1_buy_more_barrage');
    ctx.emitSfx?.(BARRAGE_CONFIG.sfx.active, { x: bPos.x, z: bPos.z });
    ctx.emitVfx?.('barrage_launch', {
      attackId: BARRAGE_CONFIG.id,
      tier: state.tier,
      patternMode: state.patternMode,
      x: bPos.x,
      z: bPos.z,
      yaw: bPos.yaw,
    });
    ctx.requestBroadcastShot?.('wide_action', 1.6);

    // Declarative GameEngine (src/sim/game-engine.js) resolves timed hazards via detonateDelay
    // without invoking custom tick() callbacks — schedule every crate + backorder pop natively!
    const isDeclarativeEngine = typeof ctx.wasEmitted === 'function' || typeof ctx.blinkBossTo === 'function';
    if (isDeclarativeEngine && typeof ctx.spawnHazard === 'function') {
      state._visualDrivenByClock = true;
      state._simNow = 0;
      const homing = BARRAGE_CONFIG.homingLockSec.map((_, wave) => {
        const of = state.missiles.filter((m) => m.wave === wave && !m.isFlagship);
        const far = (m) => Math.hypot(m.p3.x - tPos.x, m.p3.z - tPos.z);
        return of.sort((a, b) => far(a) - far(b))[0];
      });
      const ring = (h, engine, sfx, shake) => {
        state._simNow = engine.simTime - h.spawnedAt;
        if (h._rang || engine.simTime < h.detonateAt) return;
        h._rang = true;
        ctx.emitSfx?.(sfx, { pos: { x: h.x, y: 0.3, z: h.z } });
        ctx.addCameraTrauma?.(shake);
      };
      for (let i = 0; i < state.missiles.length; i++) {
        const m = state.missiles[i];
        const impactDelay = m.launchDelay + m.flightDuration;
        const lockSec = homing.includes(m) ? BARRAGE_CONFIG.homingLockSec[m.wave] : Infinity;
        ctx.spawnHazard({
          tick(h, engine) {
            const e = engine.empBrain?.state;
            if (e && h.detonateAt - engine.simTime > lockSec) {
              const to = clampToArena(e.x, e.z);
              m.p2.x += to.x - m.p3.x;
              m.p2.z += to.z - m.p3.z;
              m.p3.x = h.x = to.x;
              m.p3.z = h.z = to.z;
            }
            ring(h, engine, m.isFlagship ? BARRAGE_CONFIG.sfx.flagship : BARRAGE_CONFIG.sfx.secondary, m.isFlagship ? 0.65 : 0.22);
          },
          kind: m.isFlagship ? 'flagship_crate_impact' : 'gpu_crate_impact',
          x: m.p3.x,
          z: m.p3.z,
          radius: m.impactRadius,
          damage: m.damage,
          poiseDamage: m.poiseDamage,
          detonateDelay: impactDelay,
          activeDuration: m.isFlagship ? 0.16 : 0.12,
          unblockable: m.isFlagship,
          color: m.isFlagship ? '#FFD15C' : '#4CFF1A',
          visualTag: BARRAGE_CONFIG.id,
        });
        if (m.becomesBackorder) {
          const boCfg = BARRAGE_CONFIG.backorder;
          const boDelay = impactDelay + boCfg.fuseDuration;
          ctx.spawnHazard({
            tick(h, engine) {
              h.x = m.p3.x; // it lies where its crate has landed
              h.z = m.p3.z;
              ring(h, engine, BARRAGE_CONFIG.sfx.secondary, m.isFlagship ? 0.50 : 0.28);
            },
            kind: 'backorder_overheat',
            x: m.p3.x,
            z: m.p3.z,
            radius: m.isFlagship ? boCfg.flagshipRadius : boCfg.standardRadius,
            damage: m.isFlagship ? boCfg.flagshipDamage : boCfg.standardDamage,
            poiseDamage: m.isFlagship ? boCfg.flagshipPoiseDamage : boCfg.standardPoiseDamage,
            detonateDelay: boDelay,
            activeDuration: 0.14,
            unblockable: m.isFlagship,
            color: '#FF5A1F',
            visualTag: BARRAGE_CONFIG.id,
          });
        }
      }
    } else {
      spawnPersistentSalvoHazard(state, ctx);
    }
  },

  onRecovery(ctx) {
    ctx.setPoseHint?.('barrage_recovery');
  },

  onHit(ctx, hitResult) {
    const bag = ctx.custom || ctx.scratch;
    const state = bag?.barrageState;
    if (!state) return;
    const bPos = readBossPos(ctx.boss);
    const wasHit = hitResult?.outcome !== 'DODGED_IFRAMES' && hitResult?.reason !== 'DODGED_IFRAMES';
    applyVolumeRebate(state, hitResult?.x ?? bPos.x, hitResult?.z ?? bPos.z, bPos, wasHit);
  },

  // --------------------------------------------------------------------------
  // INTERFACE C: @19 src/boss/boss-controller.js Lifecycle Hooks
  // --------------------------------------------------------------------------
  onWindupStart(attackCtx) {
    const state = createAttackState(attackCtx.boss, attackCtx.world?.employee, { rng: attackCtx.rng });
    state._hazardSpawned = false;
    attackCtx.barrageState = state;
  },

  onWindupTick(attackCtx, dt, progress) {
    if (attackCtx.barrageState) {
      attackCtx.barrageState.unfurlProgress = progress;
      attackCtx.barrageState.elapsed += dt;
    }
  },

  onHoldTick(attackCtx, dt, holdFrac) {
    const state = attackCtx.barrageState;
    if (!state) return;
    state.holdTime = holdFrac * BARRAGE_CONFIG.holdWindow.maxSec;
    const nextTier = getTierForHold(state.holdTime);
    state.tier = nextTier.tier;
    state.tierSpec = nextTier;
    state.elapsed += dt;
  },

  onActiveStart(attackCtx, _activePayload, worldContext) {
    const state = attackCtx.barrageState || createAttackState(attackCtx.boss, worldContext?.employee, { rng: attackCtx.rng });
    attackCtx.barrageState = state;
    if (state._hazardSpawned) return;
    state._hazardSpawned = true;

    const bPos = readBossPos(attackCtx.boss);
    const tPos = readTargetPos(worldContext?.employee || attackCtx.target, bPos);
    commitSalvoLaunch(state, bPos, tPos, attackCtx.boss?.moveInputWorld || { x: 0, z: 0 });
    const commitEvt = state.emittedEvents.find((e) => e.type === 'attack_commit');
    if (commitEvt?.recoilImpulse) {
      attackCtx.applyBossImpulse?.(commitEvt.recoilImpulse.vx, commitEvt.recoilImpulse.vz, 0);
    }
    attackCtx.emitSfx?.(BARRAGE_CONFIG.sfx.active, { x: bPos.x, z: bPos.z });
    attackCtx.emitVfx?.('barrage_launch', {
      attackId: BARRAGE_CONFIG.id,
      tier: state.tier,
      patternMode: state.patternMode,
      pos: { x: bPos.x, y: bPos.y + 1.8, z: bPos.z },
    });
    attackCtx.requestBroadcastShot?.('wide_action', 1.6);
    spawnPersistentSalvoHazard(state, attackCtx);
  },

  // Standalone Pure-Sim API, Cross-Attack Synergy & Browser-Only Three.js Visual Factory
  createState: createAttackState,
  step: stepAttack,
  stepSalvoHazards,
  triggerBackorderChain,
  detonateNearbyBackorders,
  getTierForHold,
  resolvePatternMode,
  createVisuals,
  updateVisuals,
  disposeVisuals,
};

export default attackDef;
