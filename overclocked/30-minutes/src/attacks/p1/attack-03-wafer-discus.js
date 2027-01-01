/**
 * Phase 1 Attack 03: SILICON WAFER DISCUS ("300mm Pure Yield")
 * Owner: Session 28 (@attacks1)
 * Slot:  ATTACK_SLOTS.KEYNOTE_TAP (Slot 3 Tap — Q / X)
 *
 * PURE HEADLESS ES MODULE — ZERO top-level Three.js or DOM imports!
 * - Runs deterministically at 60Hz in headless Node.js balance sims (notes/sim/)
 * - Compliant 1:1 with notes/soulslike-combat-spec.md (@6), notes/combat-controls-charter.md (@3),
 *   src/attacks/p1/registry.js (@25), src/boss/boss-controller.js (@19),
 *   src/contracts/attack.js (@11), and src/render/vfx.js (@16).
 * - ZERO real trademarks, ZERO external assets, ZERO per-frame GC in render path.
 *
 * SIGNATURE DESIGN & COUNTERPLAY:
 * 1. Keynote Sidearm Telegraph (0.48s): Jett swings a gleaming 1.5m-wide 300mm
 *    golden silicon wafer wide in his right hand (matched to @23 boss-anim.js)
 *    while an emerald-gold curved lithography path paints the marble floor.
 *    Steering L/R (WASD / Left-Stick) during the first 75% of windup curves the
 *    throw Left / Straight / Right — hooking around Toby's Greatshield, dodging
 *    fallen V-Racks, and breaking Sora/WorkLink trajectory memory!
 * 2. Fast Anti-Heal Launch (0.20s active + 0.60s honest close-in recovery):
 *    Slices outward at 27.5 m/s, hitting a 10m retreating Espresso drinker at
 *    ~0.83s (RIGHT BEFORE the 0.85s +45% heal tick -> HEAL INTERCEPT!). Heavy
 *    sidearm torque spins Jett's chair ~220deg with caster sparks, leaving an
 *    honest <3.4m close-in punish opening if rushed!
 * 3. Signature Twist A — "EUV Apex Stall & Die-Grid Fracture" (+0.52s beat gap):
 *    Behind the target (or early via manual re-tap "Early Yield Cleave"), the
 *    wafer hovers 0.36s with rising turbine whine + HDR diffraction fractures +
 *    6-spoke floor telegraph, then shears along its die-grid into 6 razor
 *    prismatic refraction shards (navigable gaps for veteran spacing; shreds
 *    panic side-rollers exiting i-frames!).
 * 4. Signature Twist B — "Live Executive Boomerang & Clean Yield Catch" (+0.56s beat gap):
 *    Boss is FREE to roll & layer melee swings while the cleaved golden core
 *    snaps back toward Jett's LIVE moving chair! Rolling sideways bends the
 *    return arc across the employee's blind spot ("Returns on investment!").
 *    Cleanly catching the wafer triggers "CLEAN YIELD!" (-30% cooldown refund,
 *    -5 Heat vent, +6 Ult charge, brief chair momentum surge); getting staggered
 *    drops the yield cleanly.
 * 5. Arena & V-Rack Synergy: Saws through destructible furniture on both passes;
 *    clipping the perimeter glass wall or a standing V-Rack ricochets with a
 *    blinding flash + 2 bonus grazing shards!
 */

import {
  ATTACK_SLOTS,
  DAMAGE_TYPE,
  HITBOX_SHAPE,
  TELEGRAPH_SHAPE,
  WORLD,
} from '../../contracts/constants.js';

export const ATTACK_ID = 'p1_wafer_discus';

/**
 * Tunable Combat Spec — aligned 1:1 with notes/soulslike-combat-spec.md (@6):
 *   Archetype 5 (Long-Range Anti-Heal): Windup 0.48-0.65s | Active 0.20-0.50s |
 *   Recovery 0.60-0.80s | Dmg 75-105 | Hitstop 0.075s | Heat +16
 *   Archetype 3 (Multi-Beat gaps): 0.48-0.62s (> 0.40s Light Roll i-frames!)
 */
export const CONFIG = {
  // Core stage timings (seconds, 60Hz fixed sim)
  windupSec: 0.48,                 // 0.48s + ~0.35s flight to 10m = 0.83s (< 0.85s Espresso heal tick!)
  activeSec: 0.20,                 // Sidearm fling & chair recoil torque snap
  recoverySec: 0.60,               // Honest close-in punish opening; wafer flies autonomously afterward!
  cooldownSec: 3.2,
  catchCooldownRefundRatio: 0.30,  // Clean Executive Catch refunds 30% cooldown (~2.24s effective)
  heatCost: 16,
  catchHeatRefund: 5,
  ultGain: 10,
  catchUltBonus: 6,
  hitstopSec: 0.075,
  hyperArmor: 0.45,

  // Tracking & directional sickle-curve steering
  turnRateRad: 2.6,
  trackingSpeedMult: 0.55,
  aimLockRatio: 0.75,              // Locks aim & curve at 75% windup (fair human readability)
  curveLateralOffsetMax: 3.8,      // Max meters of lateral bow when steering Left / Right

  // Executive chair recoil on throw & clean-catch surge
  throwBackImpulse: 2.6,
  throwSpinImpulse: -6.4,
  catchSpeedBoost: 2.2,

  // Wafer outward flight
  waferRadius: 0.90,               // Swept disk hitbox radius (m)
  waferVisualRadius: 0.78,         // Oversized keynote 300mm wafer visual radius (m)
  waferHeight: 1.28,               // Chest-level slice height (m)
  outwardSpeed: 27.5,              // m/s (crosses 10m in 0.36s -> snipes heals!)
  minApexDist: 8.6,
  maxApexDist: 16.6,
  overshootBehindTarget: 3.6,      // Slices past employee to set up blind-spot boomerang behind them
  arenaClampRadius: (WORLD.ARENA_RADIUS ?? 18.0) - 0.85,

  // Beat 1: Outward Razor Slice (scaled to 240-440 Employee HP)
  outwardDamage: 78,
  outwardHealInterceptMult: 1.35,  // -> 105 dmg + cancels Espresso Flask!
  outwardStaminaDamage: 30,
  outwardPoiseDamage: 32,
  outwardKnockback: 4.4,

  // Beat 2: EUV Apex Stall & 6-Shard Die-Grid Fracture (+0.52s after outward pass!)
  stallDurationSec: 0.36,          // Clear glowing hover + 6-spoke telegraph; catches early rollers
  earlyCleaveMinFlightSec: 0.18,   // Manual re-tap Q/LB triggers Early Yield Cleave mid-flight!
  earlyCleaveStallSec: 0.20,
  shardCount: 6,                   // Hexagonal die-grid split (navigable lanes for elite footwork!)
  ricochetBonusShards: 2,          // Bonus grazing shards on wall / V-Rack ricochet
  shardSpeed: 18.8,
  shardDurationSec: 0.56,          // ~10.5m reach
  shardRadius: 0.42,
  shardDamage: 38,                 // Spec Multi-Beat band (38-55/hit)
  shardStaminaDamage: 22,
  shardPoiseDamage: 18,
  shardKnockback: 3.0,
  maxShardHitsPerTarget: 2,        // Cap 2 shards = 76 dmg (punchy & fair, never shotgun 1-shot!)

  // Beat 3: Live Boss-Tracking Boomerang Return (+0.56s after fracture!)
  returnPostFractureDelaySec: 0.22,// Strictly > 0.40s i-frame separation from Beat 2!
  returnSpeed: 24.0,
  returnSteerRate: 4.8,            // Smoothly bends toward Jett's LIVE moving chair!
  returnMaxDurationSec: 1.38,
  returnDamage: 96,                // Hits harder on return ("Returns on investment!")
  returnRollCatchMult: 1.25,       // -> 120 dmg Roll-Catch!
  returnStaminaDamage: 36,
  returnPoiseDamage: 42,
  returnKnockback: 6.4,
  catchRadius: 1.52,

  // Signature Mastery Chain: Clean Catch primes "2nm OVERCLOCKED YIELD" for 5.5s!
  overclockedYieldWindowSec: 5.5,
  overclockedSpeedMult: 1.15,      // 31.6 m/s blazing anti-heal throw!
  overclockedBonusShards: 2,       // 8 prismatic refraction shards instead of 6!
  overclockedReturnBonusDmg: 10,   // +10 dmg on return boomerang (106 base, still fair!)

  // Arena prop sawing
  propSawRadius: 1.65,
  propSawForce: 1.35,
  propSawIntervalSec: 0.08,
};

// ---------------------------------------------------------------------------
// PURE-JS MATH & COMPATIBILITY ACCESSORS (SUPPORTS @11, @19, @25 SCHEMAS!)
// ---------------------------------------------------------------------------

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function angleDiff(from, to) {
  let d = (to - from + Math.PI) % (Math.PI * 2);
  if (d < 0) d += Math.PI * 2;
  return d - Math.PI;
}

function forwardFromYaw(yaw) {
  return { x: Math.sin(yaw), z: Math.cos(yaw) };
}

function rightFromYaw(yaw) {
  // Right-handed Y-up where yaw=0 faces +Z: Character/Screen Right = F x U = (-cos(yaw), 0, +sin(yaw))
  // Matches model-p1.js armBuildR (-1) and game-engine.js yawToRight!
  return { x: -Math.cos(yaw), z: Math.sin(yaw) };
}

function getBossX(boss) {
  return boss ? (boss.pos ? boss.pos.x : (boss.x ?? 0)) : 0;
}
function getBossZ(boss) {
  return boss ? (boss.pos ? boss.pos.z : (boss.z ?? 0)) : 0;
}
function getBossVx(boss) {
  return boss ? (boss.vel ? boss.vel.x : (boss.vx ?? 0)) : 0;
}
function getBossVz(boss) {
  return boss ? (boss.vel ? boss.vel.z : (boss.vz ?? 0)) : 0;
}
function getBossYaw(boss) {
  return boss ? (boss.facingYaw ?? boss.yaw ?? 0) : 0;
}
function setBossYaw(boss, yaw) {
  if (!boss) return;
  if (typeof boss.facingYaw === 'number') boss.facingYaw = yaw;
  if (typeof boss.yaw === 'number') boss.yaw = yaw;
}
function isBossStaggeredOrDead(boss) {
  if (!boss) return true;
  const st = boss.state || boss.actionState || '';
  return st === 'STAGGERED' || st === 'DEAD' || st === 'DEFEATED' || st === 'THERMAL_THROTTLE';
}

function getTargetPos(ctx) {
  const t = ctx?.target || ctx?.employee || ctx?.world?.target || null;
  if (t) {
    const x = t.pos ? t.pos.x : t.x;
    const z = t.pos ? t.pos.z : t.z;
    if (typeof x === 'number' && typeof z === 'number') {
      return {
        x,
        z,
        hp: t.hp ?? 100,
        isHealing: Boolean(t.isHealing || t.state === 'HEALING' || t.actionState === 'HEALING'),
      };
    }
  }
  const tp = ctx?.world?.targetPos;
  if (tp && typeof tp.x === 'number' && typeof tp.z === 'number') {
    return { x: tp.x, z: tp.z, hp: 100, isHealing: false };
  }
  return null;
}

function evalQuadBezierXZ(ax, az, cx, cz, bx, bz, t, out) {
  const u = 1 - t;
  const uu = u * u;
  const ut2 = 2 * u * t;
  const tt = t * t;
  out.x = uu * ax + ut2 * cx + tt * bx;
  out.z = uu * az + ut2 * cz + tt * bz;
  return out;
}

function evalQuadBezierDerivXZ(ax, az, cx, cz, bx, bz, t, out) {
  const u = 1 - t;
  out.x = 2 * u * (cx - ax) + 2 * t * (bx - cx);
  out.z = 2 * u * (cz - az) + 2 * t * (bz - cz);
  return out;
}

function distSqPointToSegmentXZ(px, pz, ax, az, bx, bz) {
  const abx = bx - ax;
  const abz = bz - az;
  const apx = px - ax;
  const apz = pz - az;
  const abLenSq = abx * abx + abz * abz;
  if (abLenSq < 1e-8) return apx * apx + apz * apz;
  const t = clamp((apx * abx + apz * abz) / abLenSq, 0, 1);
  const cx = ax + abx * t;
  const cz = az + abz * t;
  const dx = px - cx;
  const dz = pz - cz;
  return dx * dx + dz * dz;
}

function clampToArenaXZ(x, z, maxR = CONFIG.arenaClampRadius) {
  const rSq = x * x + z * z;
  if (rSq <= maxR * maxR) return { x, z, hitWall: false, nx: 0, nz: 0 };
  const r = Math.sqrt(rSq) || 1;
  const inv = 1 / r;
  return {
    x: x * inv * maxR,
    z: z * inv * maxR,
    hitWall: true,
    nx: -x * inv,
    nz: -z * inv,
  };
}

function readCurveSign(ctx) {
  const inp = ctx?.input;
  if (inp) {
    const mx = inp.moveX ?? inp.strafe ?? 0;
    if (typeof mx === 'number' && Math.abs(mx) > 0.25) {
      return mx > 0 ? 1 : -1;
    }
  }
  const boss = ctx?.boss;
  if (boss) {
    const right = rightFromYaw(getBossYaw(boss));
    const latSpeed = getBossVx(boss) * right.x + getBossVz(boss) * right.z;
    if (Math.abs(latSpeed) > 1.0) return latSpeed > 0 ? 1 : -1;
  }
  return 0;
}

function computeApexDist(boss, targetPos) {
  if (!boss || !targetPos) return 12.2;
  const dist = Math.hypot(targetPos.x - getBossX(boss), targetPos.z - getBossZ(boss));
  return clamp(dist + CONFIG.overshootBehindTarget, CONFIG.minApexDist, CONFIG.maxApexDist);
}

// ---------------------------------------------------------------------------
// PURE-SIM ACTIVE WAFER STATE & LIFECYCLE
// ---------------------------------------------------------------------------

let _nextWaferId = 1;
const _activeWafersByOwner = new Map();
const _windupPreviewByOwner = new Map();
const _overclockedYieldByOwner = new Map(); // ownerKey -> remaining seconds of 2nm Overclocked Yield charge!

export function resetWaferSimState() {
  _activeWafersByOwner.clear();
  _windupPreviewByOwner.clear();
  _overclockedYieldByOwner.clear();
}

export function getActiveWaferState(ownerKey = 'default') {
  return _activeWafersByOwner.get(ownerKey) || null;
}

export function getWindupPreviewState(ownerKey = 'default') {
  return _windupPreviewByOwner.get(ownerKey) || null;
}

export function getOverclockedYieldRemaining(ownerKey = 'default') {
  return _overclockedYieldByOwner.get(ownerKey) || 0;
}

export function createWaferFlightState(params) {
  const {
    ownerKey = 'default',
    launchX,
    launchZ,
    yaw,
    curveSign,
    apexDist,
    targetX,
    targetZ,
    overclocked = false,
  } = params;

  const fwd = forwardFromYaw(yaw);
  const right = rightFromYaw(yaw);

  const rawApexX = launchX + fwd.x * apexDist;
  const rawApexZ = launchZ + fwd.z * apexDist;
  const clampedApex = clampToArenaXZ(rawApexX, rawApexZ);
  const actualDist = Math.hypot(clampedApex.x - launchX, clampedApex.z - launchZ);

  const bowMag = curveSign * CONFIG.curveLateralOffsetMax * clamp(actualDist / 12.0, 0.45, 1.15);
  const ctrlX = (launchX + clampedApex.x) * 0.5 + right.x * bowMag;
  const ctrlZ = (launchZ + clampedApex.z) * 0.5 + right.z * bowMag;

  const chordLen = Math.max(2.0, actualDist);
  const arcLen = Math.hypot(chordLen, Math.abs(bowMag) * 1.15);
  const effectiveSpeed = CONFIG.outwardSpeed * (overclocked ? CONFIG.overclockedSpeedMult : 1.0);
  const outwardDuration = clamp(arcLen / effectiveSpeed, 0.22, 0.68);

  return {
    id: `wafer_${_nextWaferId++}`,
    ownerKey,
    overclocked: Boolean(overclocked),
    stage: 'OUTWARD', // 'OUTWARD' | 'STALL' | 'POST_FRACTURE_HOLD' | 'RETURN' | 'CAUGHT' | 'DROPPED' | 'DONE'
    age: 0,
    stageElapsed: 0,
    outwardDuration,
    effectiveOutwardSpeed: effectiveSpeed,
    stallDuration: CONFIG.stallDurationSec,
    earlyCleaved: false,
    ricocheted: false,
    ricochetNormal: null,

    // Trajectory anchors
    launchX,
    launchZ,
    ctrlX,
    ctrlZ,
    apexX: clampedApex.x,
    apexZ: clampedApex.z,
    yaw,
    curveSign,
    initialTargetX: targetX,
    initialTargetZ: targetZ,

    // Live wafer kinematics
    x: launchX,
    y: CONFIG.waferHeight,
    z: launchZ,
    prevX: launchX,
    prevZ: launchZ,
    vx: fwd.x * CONFIG.outwardSpeed,
    vz: fwd.z * CONFIG.outwardSpeed,
    spinAngle: 0,
    spinRate: 24.0,
    tiltX: 0.08,
    tiltZ: -curveSign * 0.22,
    fractured: false,
    stallCharge: 0,

    // Return-pass steering state
    returnStartX: clampedApex.x,
    returnStartZ: clampedApex.z,
    returnElapsed: 0,
    bossSnapshotX: launchX,
    bossSnapshotZ: launchZ,

    // Hit deduplication & anti-double-tick clock
    outwardHitDone: false,
    returnHitDone: false,
    shardHitsOnTarget: 0,
    propSawTimer: 0,
    lastStepEpoch: -1,

    /** @type {Array<{id:number, x:number, y:number, z:number, prevX:number, prevZ:number, vx:number, vz:number, yaw:number, age:number, maxAge:number, hitDone:boolean, isRicochet:boolean}>} */
    shards: [],
    pendingEvents: [],
    done: false,
  };
}

export function triggerEarlyYieldCleave(wafer) {
  if (!wafer || wafer.stage !== 'OUTWARD') return false;
  if (wafer.stageElapsed < CONFIG.earlyCleaveMinFlightSec) return false;
  wafer.earlyCleaved = true;
  wafer.apexX = wafer.x;
  wafer.apexZ = wafer.z;
  wafer.stage = 'STALL';
  wafer.stageElapsed = 0;
  wafer.stallDuration = CONFIG.earlyCleaveStallSec;
  wafer.pendingEvents.push({ type: 'early_cleave', x: wafer.x, z: wafer.z });
  return true;
}

// Unified bridge helpers so every engine/registry callback name works identically!
function bridgeEmitSfx(ctx, id, pos, extra = {}) {
  if (!ctx || !id) return;
  if (typeof ctx.emitSfx === 'function') {
    ctx.emitSfx(id, { x: pos?.x ?? 0, y: pos?.y ?? 1.2, z: pos?.z ?? 0, pos, ...extra });
  } else if (typeof ctx.emit === 'function') {
    ctx.emit('audio:sfx', { id, pos, ...extra });
  }
}

function bridgeEmitVfx(ctx, kind, payload = {}) {
  if (!ctx) return;
  if (typeof ctx.emitVfx === 'function') {
    // @11 expects (kind, payload), @25 expects ({ type, ...payload })
    if (ctx.emitVfx.length >= 2) {
      ctx.emitVfx(kind, payload);
    } else {
      ctx.emitVfx({ type: kind, attackId: ATTACK_ID, ...payload });
    }
  } else if (typeof ctx.emit === 'function') {
    ctx.emit('fx:vfx:burst', { kind, ...payload });
  }
}

function bridgeEmitTelegraph(ctx, spec) {
  if (!ctx) return;
  if (typeof ctx.emitTelegraph === 'function') {
    ctx.emitTelegraph(spec);
  } else if (typeof ctx.spawnTelegraph === 'function') {
    ctx.spawnTelegraph(spec);
  }
}

function bridgeWreckProps(ctx, x, z, radius, force) {
  if (!ctx) return;
  if (typeof ctx.wreckPropsInRadius === 'function') {
    ctx.wreckPropsInRadius(x, z, radius, force);
  } else if (typeof ctx.applyRoomDestruction === 'function') {
    ctx.applyRoomDestruction(x, z, radius, Math.min(1, force * 0.4), ATTACK_ID);
  } else if (typeof ctx.impulseProps === 'function') {
    ctx.impulseProps(x, z, radius, force);
  }
}

function bridgeApplyBossImpulse(ctx, vx, vz, spin = 0) {
  if (!ctx) return;
  if (typeof ctx.applyBossImpulse === 'function') {
    ctx.applyBossImpulse(vx, vz, spin);
  } else if (ctx.boss) {
    if (ctx.boss.vel) {
      ctx.boss.vel.x += vx;
      ctx.boss.vel.z += vz;
      if (typeof ctx.boss.chairSpinVel === 'number') ctx.boss.chairSpinVel += spin;
    } else if (typeof ctx.boss.vx === 'number') {
      ctx.boss.vx += vx;
      ctx.boss.vz += vz;
      if (typeof ctx.boss.angularVel === 'number') ctx.boss.angularVel += spin;
    }
  }
}

function bridgeEmitHitbox(ctx, spec) {
  if (!ctx) return;
  if (typeof ctx.emitHitbox === 'function') {
    ctx.emitHitbox(spec);
  } else if (typeof ctx.spawnHitbox === 'function') {
    ctx.spawnHitbox(spec);
  } else if (typeof ctx.emit === 'function') {
    ctx.emit('boss:hitbox', spec);
  }
}

function emitWaferHitbox(ctx, wafer, x, z, yaw, radius, damage, staminaDamage, poiseDamage, knockback, opts = {}) {
  const targetPos = getTargetPos(ctx);
  const isHealIntercept = Boolean(opts.antiHeal && targetPos?.isHealing);
  const finalDamage = isHealIntercept
    ? Math.round(damage * CONFIG.outwardHealInterceptMult)
    : damage;

  bridgeEmitHitbox(ctx, {
    id: `${wafer.id}_${opts.pass || 'hit'}`,
    kind: 'circle',
    shape: HITBOX_SHAPE.CYLINDER,
    x,
    y: CONFIG.waferHeight,
    z,
    yaw,
    radius,
    height: 1.4,
    offsetForward: 0,
    offsetRight: 0,
    damage: finalDamage,
    staminaDamage,
    staminaPressure: staminaDamage,
    poiseDamage,
    knockback,
    damageType: DAMAGE_TYPE.SILICON_ENERGY,
    unblockable: false,
    unparryable: Boolean(opts.isShard),
    guardBreak: false,
    antiHeal: Boolean(opts.antiHeal),
    hitstop: opts.isShard ? 0.05 : CONFIG.hitstopSec,
    isGrab: false,
    isRollCatchCandidate: Boolean(opts.isReturn || opts.isShard),
    destroysProps: true,
    durationSec: 0.07,
    tag: ATTACK_ID,
    hitOnceKey: `${wafer.id}_${opts.pass || 'hit'}_${opts.shardId ?? 0}`,
    meta: {
      attackId: ATTACK_ID,
      pass: opts.pass || 'outward',
      isHealIntercept,
      isReturnPass: Boolean(opts.isReturn),
      isShard: Boolean(opts.isShard),
    },
  });
}

function spawnFractureShards(wafer, ctx, bonusRicochetDir = null) {
  const count = CONFIG.shardCount + (wafer.overclocked ? CONFIG.overclockedBonusShards : 0);
  const targetPos = getTargetPos(ctx);

  let baseAngle = wafer.yaw;
  if (targetPos) {
    // Offset by half-sector so skilled veterans have a clean readable lane directly toward/away,
    // while flanking side-rolls run squarely into the diagonal razor rays!
    baseAngle = Math.atan2(targetPos.x - wafer.x, targetPos.z - wafer.z) + Math.PI / count;
  }

  for (let i = 0; i < count; i++) {
    const angle = baseAngle + (i * Math.PI * 2) / count;
    const vx = Math.sin(angle) * CONFIG.shardSpeed;
    const vz = Math.cos(angle) * CONFIG.shardSpeed;
    const sx = wafer.x + Math.sin(angle) * 0.42;
    const sz = wafer.z + Math.cos(angle) * 0.42;

    wafer.shards.push({
      id: i,
      x: sx,
      y: CONFIG.waferHeight,
      z: sz,
      prevX: wafer.x,
      prevZ: wafer.z,
      vx,
      vz,
      yaw: angle,
      age: 0,
      maxAge: CONFIG.shardDurationSec,
      hitDone: false,
      isRicochet: false,
    });

    if (typeof ctx?.spawnProjectile === 'function') {
      const shardRef = wafer.shards[wafer.shards.length - 1];
      ctx.spawnProjectile({
        id: `${wafer.id}_shard_${i}`,
        kind: 'wafer_shard',
        owner: 'boss',
        attackId: ATTACK_ID,
        pos: { x: sx, y: CONFIG.waferHeight, z: sz },
        x: sx,
        y: CONFIG.waferHeight,
        z: sz,
        vx: 0,
        vy: 0,
        vz: 0,
        radius: CONFIG.shardRadius,
        duration: CONFIG.shardDurationSec,
        lifetime: CONFIG.shardDurationSec,
        damage: 0, // Swept shard collision & maxShardHitsPerTarget cap handled canonically by wafer!
        pierce: true,
        damageType: DAMAGE_TYPE.SILICON_ENERGY,
        visualTag: 'p1_wafer_shard',
        managedByAttack: true,
        tick(p, engine) {
          if (engine?.employee?.id && p.hitIds) p.hitIds.add(engine.employee.id);
          p.x = shardRef.x;
          p.y = shardRef.y;
          p.z = shardRef.z;
          p.vx = 0;
          p.vz = 0;
          if (shardRef.age >= shardRef.maxAge || shardRef.hitDone) {
            p.age = p.lifetime + 1;
          }
        },
      });
    }
  }

  // +2 bonus grazing shards when ricocheting off the perimeter glass wall or a standing V-Rack!
  if (bonusRicochetDir) {
    const reflectYaw = Math.atan2(bonusRicochetDir.x, bonusRicochetDir.z);
    for (let k = 0; k < CONFIG.ricochetBonusShards; k++) {
      const a = reflectYaw + (k === 0 ? -0.34 : 0.34);
      wafer.shards.push({
        id: count + k,
        x: wafer.x,
        y: CONFIG.waferHeight,
        z: wafer.z,
        prevX: wafer.x,
        prevZ: wafer.z,
        vx: Math.sin(a) * (CONFIG.shardSpeed * 1.12),
        vz: Math.cos(a) * (CONFIG.shardSpeed * 1.12),
        yaw: a,
        age: 0,
        maxAge: CONFIG.shardDurationSec * 1.05,
        hitDone: false,
        isRicochet: true,
      });
    }
  }
}

/**
 * Pure 60Hz simulation step for one thrown Wafer Discus + its refraction shards.
 */
export function stepWaferFlight(wafer, dt, ctx, stepEpoch = -1) {
  if (!wafer || wafer.done) return false;
  if (stepEpoch >= 0 && wafer.lastStepEpoch === stepEpoch) return !wafer.done;
  wafer.lastStepEpoch = stepEpoch;

  const boss = ctx?.boss || null;
  const targetPos = getTargetPos(ctx);
  const empRadius = WORLD.EMPLOYEE_RADIUS ?? 0.48;

  wafer.age += dt;
  wafer.stageElapsed += dt;
  wafer.prevX = wafer.x;
  wafer.prevZ = wafer.z;

  if (boss) {
    wafer.bossSnapshotX = getBossX(boss);
    wafer.bossSnapshotZ = getBossZ(boss);
  }

  // Step destructible arena props & check standing V-Rack ricochet synergy (@36)
  if (wafer.stage === 'OUTWARD' && !wafer.ricocheted && Array.isArray(ctx?.hazards)) {
    for (let i = 0; i < ctx.hazards.length; i++) {
      const h = ctx.hazards[i];
      if (!h || h.done || h.id === wafer.id) continue;
      const isRack = h.kind === 'server_rack' || h.attackId === 'p1_rack_drop' || h.tag === 'p1_rack_drop';
      if (!isRack) continue;
      const rSum = CONFIG.waferRadius + (h.radius || 1.35);
      const dx = wafer.x - (h.x ?? 0);
      const dz = wafer.z - (h.z ?? 0);
      const d2 = dx * dx + dz * dz;
      if (d2 <= rSum * rSum && d2 > 1e-4) {
        const d = Math.sqrt(d2);
        wafer.ricocheted = true;
        wafer.apexX = wafer.x;
        wafer.apexZ = wafer.z;
        wafer.ricochetNormal = { x: dx / d, z: dz / d };
        wafer.stage = 'STALL';
        wafer.stageElapsed = 0;
        wafer.stallDuration = CONFIG.stallDurationSec * 0.72;
        if (typeof h.onBossHit === 'function') {
          try { h.onBossHit({ attackId: ATTACK_ID, damage: CONFIG.outwardDamage }); } catch (_) {}
        }
        bridgeEmitVfx(ctx, 'wafer_shatter', {
          x: wafer.x, y: CONFIG.waferHeight, z: wafer.z,
          pos: { x: wafer.x, y: CONFIG.waferHeight, z: wafer.z },
          scale: 1.5, color: '#ffc845',
        });
        bridgeEmitSfx(ctx, 'p1_03_wafer_split', { x: wafer.x, y: CONFIG.waferHeight, z: wafer.z }, { pitch: 1.22 });
        ctx?.addCameraTrauma?.(0.28);
        wafer.pendingEvents.push({ type: 'ricochet', x: wafer.x, z: wafer.z });
        break;
      }
    }
  }

  // -------------------------------------------------------------------------
  // 1. CORE WAFER FLIGHT STATE MACHINE
  // -------------------------------------------------------------------------
  if (wafer.stage === 'OUTWARD') {
    const t = clamp(wafer.stageElapsed / wafer.outwardDuration, 0, 1);
    const easedT = 1 - Math.pow(1 - t, 1.5);
    const pos = evalQuadBezierXZ(
      wafer.launchX, wafer.launchZ,
      wafer.ctrlX, wafer.ctrlZ,
      wafer.apexX, wafer.apexZ,
      easedT,
      { x: 0, z: 0 }
    );
    const deriv = evalQuadBezierDerivXZ(
      wafer.launchX, wafer.launchZ,
      wafer.ctrlX, wafer.ctrlZ,
      wafer.apexX, wafer.apexZ,
      easedT,
      { x: 0, z: 0 }
    );
    const dLen = Math.hypot(deriv.x, deriv.z) || 1;
    wafer.vx = (deriv.x / dLen) * CONFIG.outwardSpeed;
    wafer.vz = (deriv.z / dLen) * CONFIG.outwardSpeed;
    wafer.x = pos.x;
    wafer.z = pos.z;
    wafer.spinRate = lerp(26.0, 34.0, t);
    wafer.spinAngle += wafer.spinRate * dt;
    wafer.tiltX = 0.20;
    wafer.tiltZ = -wafer.curveSign * lerp(0.28, 0.10, t);

    // Saw through arena furniture on outward slice
    wafer.propSawTimer -= dt;
    if (wafer.propSawTimer <= 0) {
      wafer.propSawTimer = CONFIG.propSawIntervalSec;
      bridgeWreckProps(ctx, wafer.x, wafer.z, CONFIG.propSawRadius, CONFIG.propSawForce);
    }

    // Emit live swept outward hitbox (both registry continuous check & exact segment check!)
    if (!wafer.outwardHitDone) {
      if (targetPos && targetPos.hp > 0) {
        const hitRad = CONFIG.waferRadius + empRadius;
        const dSq = distSqPointToSegmentXZ(targetPos.x, targetPos.z, wafer.prevX, wafer.prevZ, wafer.x, wafer.z);
        if (dSq <= hitRad * hitRad) {
          wafer.outwardHitDone = true;
          emitWaferHitbox(
            ctx, wafer, wafer.x, wafer.z, wafer.yaw,
            CONFIG.waferRadius + 0.25,
            CONFIG.outwardDamage,
            CONFIG.outwardStaminaDamage,
            CONFIG.outwardPoiseDamage,
            CONFIG.outwardKnockback,
            { pass: 'outward', antiHeal: true }
          );
          bridgeEmitVfx(ctx, 'wafer_shatter', {
            x: targetPos.x, y: CONFIG.waferHeight, z: targetPos.z,
            pos: { x: targetPos.x, y: CONFIG.waferHeight, z: targetPos.z },
            color: '#ffd257', isHealIntercept: targetPos.isHealing,
          });
          bridgeEmitSfx(ctx, 'boss_hit_light', { x: targetPos.x, y: 1.2, z: targetPos.z }, { pitch: 1.08 });
          ctx?.addCameraTrauma?.(targetPos.isHealing ? 0.42 : 0.22, targetPos.isHealing ? 2.5 : 0);
        }
      } else {
        // Fallback when ctx omits targetPos: emit moving disk hitbox every tick with hitOnceKey
        emitWaferHitbox(
          ctx, wafer, wafer.x, wafer.z, wafer.yaw,
          CONFIG.waferRadius,
          CONFIG.outwardDamage,
          CONFIG.outwardStaminaDamage,
          CONFIG.outwardPoiseDamage,
          CONFIG.outwardKnockback,
          { pass: 'outward', antiHeal: true }
        );
      }
    }

    // Perimeter glass wall ricochet -> spark burst + bonus shards!
    const wallCheck = clampToArenaXZ(wafer.x, wafer.z);
    if (wallCheck.hitWall && !wafer.ricocheted) {
      wafer.ricocheted = true;
      wafer.x = wallCheck.x;
      wafer.z = wallCheck.z;
      wafer.apexX = wallCheck.x;
      wafer.apexZ = wallCheck.z;
      wafer.ricochetNormal = { x: wallCheck.nx, z: wallCheck.nz };
      wafer.stage = 'STALL';
      wafer.stageElapsed = 0;
      wafer.stallDuration = CONFIG.stallDurationSec * 0.80;
      bridgeEmitVfx(ctx, 'wafer_shatter', {
        x: wafer.x, y: CONFIG.waferHeight, z: wafer.z,
        pos: { x: wafer.x, y: CONFIG.waferHeight, z: wafer.z },
        scale: 1.35, color: '#ffc845',
      });
      bridgeEmitSfx(ctx, 'p1_03_wafer_split', { x: wafer.x, y: CONFIG.waferHeight, z: wafer.z }, { pitch: 1.18 });
      ctx?.addCameraTrauma?.(0.22);
      wafer.pendingEvents.push({ type: 'ricochet', x: wafer.x, z: wafer.z });
    } else if (t >= 1) {
      wafer.stage = 'STALL';
      wafer.stageElapsed = 0;
      wafer.vx = 0;
      wafer.vz = 0;
      bridgeEmitSfx(ctx, 'boss_telegraph_light', { x: wafer.x, y: CONFIG.waferHeight, z: wafer.z }, { pitch: 1.25 });
      bridgeEmitTelegraph(ctx, {
        id: `${wafer.id}_stall_tel`,
        kind: 'ring',
        shape: TELEGRAPH_SHAPE.RING,
        x: wafer.x,
        z: wafer.z,
        yaw: wafer.yaw,
        radius: 5.8,
        outerRadius: 5.8,
        innerRadius: 0.9,
        progress: 0,
        dangerAt: wafer.stallDuration,
        duration: wafer.stallDuration,
        color: '#e6b84c',
      });
      wafer.pendingEvents.push({ type: 'stall_start', x: wafer.x, z: wafer.z });
    }
  } else if (wafer.stage === 'STALL') {
    const p = clamp(wafer.stageElapsed / wafer.stallDuration, 0, 1);
    wafer.stallCharge = p;
    wafer.spinRate = lerp(34.0, 58.0, p * p);
    wafer.spinAngle += wafer.spinRate * dt;
    wafer.y = CONFIG.waferHeight + Math.sin(wafer.stageElapsed * 30.0) * 0.045;
    wafer.tiltX = lerp(0.08, 0.26, p);
    wafer.tiltZ = Math.sin(wafer.stageElapsed * 24.0) * 0.10;

    // Keep live AI telegraph updated during stall so fair AI reads the fracture burst!
    bridgeEmitTelegraph(ctx, {
      id: `${wafer.id}_stall_tel`,
      kind: 'ring',
      shape: TELEGRAPH_SHAPE.RING,
      x: wafer.x,
      z: wafer.z,
      yaw: wafer.yaw,
      radius: 5.8,
      outerRadius: 5.8,
      innerRadius: 0.9,
      progress: p,
      dangerAt: Math.max(0, wafer.stallDuration - wafer.stageElapsed),
      duration: 0.08,
      color: '#e6b84c',
    });

    if (wafer.stageElapsed >= wafer.stallDuration) {
      wafer.fractured = true;
      wafer.stallCharge = 1.0;
      spawnFractureShards(wafer, ctx, wafer.ricochetNormal);
      bridgeEmitSfx(ctx, 'p1_03_wafer_split', { x: wafer.x, y: CONFIG.waferHeight, z: wafer.z });
      bridgeEmitVfx(ctx, 'wafer_shatter', {
        x: wafer.x, y: CONFIG.waferHeight, z: wafer.z,
        pos: { x: wafer.x, y: CONFIG.waferHeight, z: wafer.z },
        scale: 1.5, color: '#4cff1a',
      });
      ctx?.addCameraTrauma?.(0.26);
      wafer.pendingEvents.push({ type: 'fracture', x: wafer.x, z: wafer.z });

      wafer.stage = 'POST_FRACTURE_HOLD';
      wafer.stageElapsed = 0;
    }
  } else if (wafer.stage === 'POST_FRACTURE_HOLD') {
    wafer.spinAngle += 50.0 * dt;
    wafer.y = CONFIG.waferHeight;
    if (wafer.stageElapsed >= CONFIG.returnPostFractureDelaySec) {
      wafer.stage = 'RETURN';
      wafer.stageElapsed = 0;
      wafer.returnElapsed = 0;
      wafer.returnStartX = wafer.x;
      wafer.returnStartZ = wafer.z;

      const bx = boss ? getBossX(boss) : wafer.launchX;
      const bz = boss ? getBossZ(boss) : wafer.launchZ;
      const toBossX = bx - wafer.x;
      const toBossZ = bz - wafer.z;
      const dist = Math.hypot(toBossX, toBossZ) || 1;
      const nx = toBossX / dist;
      const nz = toBossZ / dist;

      // Sweeping sickle launch opposite outward bow so return sweeps a fresh lane!
      const sideSign = wafer.curveSign === 0 ? 1 : -wafer.curveSign;
      const perpX = -nz * sideSign;
      const perpZ = nx * sideSign;
      const initDirX = nx + perpX * 0.44;
      const initDirZ = nz + perpZ * 0.44;
      const initLen = Math.hypot(initDirX, initDirZ) || 1;
      wafer.vx = (initDirX / initLen) * (CONFIG.returnSpeed * 0.78);
      wafer.vz = (initDirZ / initLen) * (CONFIG.returnSpeed * 0.78);

      bridgeEmitSfx(ctx, 'p1_03_wafer_throw', { x: wafer.x, y: CONFIG.waferHeight, z: wafer.z }, { pitch: 0.90 });
      wafer.pendingEvents.push({ type: 'return_start', x: wafer.x, z: wafer.z });
    }
  } else if (wafer.stage === 'RETURN') {
    wafer.returnElapsed += dt;
    const bx = boss ? getBossX(boss) : wafer.launchX;
    const bz = boss ? getBossZ(boss) : wafer.launchZ;
    const toBossX = bx - wafer.x;
    const toBossZ = bz - wafer.z;
    const distToBoss = Math.hypot(toBossX, toBossZ);

    // LIVE BOSS-CHAIR STEERING: Moving Jett's chair bends the returning razor arc!
    if (distToBoss > 0.05) {
      const desiredSpeed = lerp(CONFIG.returnSpeed * 0.86, CONFIG.returnSpeed * 1.24, clamp(wafer.returnElapsed / 0.55, 0, 1));
      const desVx = (toBossX / distToBoss) * desiredSpeed;
      const desVz = (toBossZ / distToBoss) * desiredSpeed;
      const steer = clamp((CONFIG.returnSteerRate + wafer.returnElapsed * 5.4) * dt, 0, 1);
      wafer.vx = lerp(wafer.vx, desVx, steer);
      wafer.vz = lerp(wafer.vz, desVz, steer);
    }

    wafer.x += wafer.vx * dt;
    wafer.z += wafer.vz * dt;
    wafer.spinRate = 48.0;
    wafer.spinAngle += wafer.spinRate * dt;
    wafer.tiltX = 0.22;
    wafer.tiltZ = clamp((wafer.vx * toBossZ - wafer.vz * toBossX) * 0.008, -0.35, 0.35);

    wafer.propSawTimer -= dt;
    if (wafer.propSawTimer <= 0) {
      wafer.propSawTimer = CONFIG.propSawIntervalSec;
      bridgeWreckProps(ctx, wafer.x, wafer.z, CONFIG.propSawRadius * 0.9, CONFIG.propSawForce);
    }

    // Swept return boomerang collision ("Returns on investment!")
    if (!wafer.returnHitDone) {
      const retYaw = Math.atan2(wafer.vx, wafer.vz);
      if (targetPos && targetPos.hp > 0) {
        const hitRad = CONFIG.waferRadius + empRadius;
        const dSq = distSqPointToSegmentXZ(targetPos.x, targetPos.z, wafer.prevX, wafer.prevZ, wafer.x, wafer.z);
        if (dSq <= hitRad * hitRad) {
          wafer.returnHitDone = true;
          emitWaferHitbox(
            ctx, wafer, wafer.x, wafer.z, retYaw,
            CONFIG.waferRadius + 0.25,
            CONFIG.returnDamage + (wafer.overclocked ? CONFIG.overclockedReturnBonusDmg : 0),
            CONFIG.returnStaminaDamage,
            CONFIG.returnPoiseDamage,
            CONFIG.returnKnockback,
            { pass: 'return', isReturn: true, antiHeal: true }
          );
          bridgeEmitVfx(ctx, 'wafer_shatter', {
            x: targetPos.x, y: CONFIG.waferHeight, z: targetPos.z,
            pos: { x: targetPos.x, y: CONFIG.waferHeight, z: targetPos.z },
            scale: 1.3, color: '#4cff1a',
          });
          bridgeEmitSfx(ctx, 'boss_hit_heavy', { x: targetPos.x, y: 1.2, z: targetPos.z }, { pitch: 1.06 });
          ctx?.addCameraTrauma?.(0.36, 2.0);
        }
      } else {
        emitWaferHitbox(
          ctx, wafer, wafer.x, wafer.z, retYaw,
          CONFIG.waferRadius,
          CONFIG.returnDamage,
          CONFIG.returnStaminaDamage,
          CONFIG.returnPoiseDamage,
          CONFIG.returnKnockback,
          { pass: 'return', isReturn: true, antiHeal: true }
        );
      }
    }

    // Clean Executive Catch!
    if (distToBoss <= CONFIG.catchRadius || wafer.returnElapsed >= CONFIG.returnMaxDurationSec) {
      const canCatch = boss && !isBossStaggeredOrDead(boss) && distToBoss <= CONFIG.catchRadius + 0.45;
      if (canCatch) {
        wafer.stage = 'CAUGHT';
        // CLEAN YIELD REWARD: -30% CD refund + -5 Heat vent + +6 Ult/Overclock + forward kick!
        ctx?.refundCooldown?.(CONFIG.catchCooldownRefundRatio, ATTACK_ID);
        const cdMap = boss.cooldowns || boss.attackCooldowns;
        if (cdMap && typeof cdMap[ATTACK_ID] === 'number') {
          cdMap[ATTACK_ID] = Math.max(0.25, cdMap[ATTACK_ID] - CONFIG.cooldownSec * CONFIG.catchCooldownRefundRatio);
        }
        if (typeof boss.heat === 'number') {
          boss.heat = Math.max(0, boss.heat - CONFIG.catchHeatRefund);
        }
        if (typeof boss.ultCharge === 'number') {
          boss.ultCharge = Math.min(100, boss.ultCharge + CONFIG.catchUltBonus);
        } else if (typeof boss.overclock === 'number') {
          boss.overclock = Math.min(100, boss.overclock + CONFIG.catchUltBonus);
        }
        const fwd = forwardFromYaw(getBossYaw(boss));
        bridgeApplyBossImpulse(ctx, fwd.x * CONFIG.catchSpeedBoost, fwd.z * CONFIG.catchSpeedBoost, 1.2);
        // Prime "2nm OVERCLOCKED YIELD" for the next wafer throw within 5.5s!
        _overclockedYieldByOwner.set(wafer.ownerKey, CONFIG.overclockedYieldWindowSec);
        bridgeEmitSfx(ctx, 'boss_telegraph_light', { x: bx, y: 1.4, z: bz }, { pitch: 1.48 });
        bridgeEmitVfx(ctx, 'wafer_shatter', {
          x: bx, y: 1.35, z: bz,
          pos: { x: bx, y: 1.35, z: bz },
          label: 'CLEAN YIELD — 2nm CHARGED!', scale: 1.2, color: '#ffd257',
        });
        ctx?.addCameraTrauma?.(0.16);
        wafer.pendingEvents.push({ type: 'clean_catch', x: bx, z: bz });
      } else {
        wafer.stage = 'DROPPED';
        _overclockedYieldByOwner.delete(wafer.ownerKey);
        wafer.pendingEvents.push({ type: 'dropped', x: wafer.x, z: wafer.z });
      }
      wafer.stageElapsed = 0;
    }
  }

  // -------------------------------------------------------------------------
  // 2. STEP ACTIVE PRISMATIC REFRACTION SHARDS
  // -------------------------------------------------------------------------
  let anyShardAlive = false;
  for (let i = 0; i < wafer.shards.length; i++) {
    const s = wafer.shards[i];
    if (s.age >= s.maxAge) continue;
    s.prevX = s.x;
    s.prevZ = s.z;
    s.age += dt;
    s.x += s.vx * dt;
    s.z += s.vz * dt;

    if (s.x * s.x + s.z * s.z >= CONFIG.arenaClampRadius * CONFIG.arenaClampRadius) {
      s.age = s.maxAge;
      continue;
    }

    anyShardAlive = true;

    if (!s.hitDone && wafer.shardHitsOnTarget < CONFIG.maxShardHitsPerTarget) {
      if (targetPos && targetPos.hp > 0) {
        const hitRad = CONFIG.shardRadius + empRadius;
        const dSq = distSqPointToSegmentXZ(targetPos.x, targetPos.z, s.prevX, s.prevZ, s.x, s.z);
        if (dSq <= hitRad * hitRad) {
          s.hitDone = true;
          s.age = s.maxAge;
          wafer.shardHitsOnTarget++;
          emitWaferHitbox(
            ctx, wafer, s.x, s.z, s.yaw,
            CONFIG.shardRadius + 0.15,
            CONFIG.shardDamage,
            CONFIG.shardStaminaDamage,
            CONFIG.shardPoiseDamage,
            CONFIG.shardKnockback,
            { pass: 'shard', isShard: true, shardId: s.id }
          );
          bridgeEmitVfx(ctx, 'wafer_shatter', {
            x: targetPos.x, y: CONFIG.waferHeight, z: targetPos.z,
            pos: { x: targetPos.x, y: CONFIG.waferHeight, z: targetPos.z },
            scale: 0.75, color: '#38e4ff',
          });
          bridgeEmitSfx(ctx, 'boss_hit_light', { x: targetPos.x, y: 1.2, z: targetPos.z }, { pitch: 1.25 });
          ctx?.addCameraTrauma?.(0.15);
        }
      } else {
        emitWaferHitbox(
          ctx, wafer, s.x, s.z, s.yaw,
          CONFIG.shardRadius,
          CONFIG.shardDamage,
          CONFIG.shardStaminaDamage,
          CONFIG.shardPoiseDamage,
          CONFIG.shardKnockback,
          { pass: 'shard', isShard: true, shardId: s.id }
        );
      }
    }
  }

  const coreFinished = wafer.stage === 'CAUGHT' || wafer.stage === 'DROPPED';
  if (coreFinished && !anyShardAlive) {
    wafer.stage = 'DONE';
    wafer.done = true;
    if (_activeWafersByOwner.get(wafer.ownerKey) === wafer) {
      _activeWafersByOwner.delete(wafer.ownerKey);
    }
  }

  return !wafer.done;
}

/**
 * Shared launch helper invoked by onUpdate (registry), onActiveStart (@19), OR onActive (@11).
 */
function launchWaferFromState(bag, ctx) {
  if (bag.launched || bag.earlyCleaveOnly) return bag.wafer || null;
  bag.launched = true;

  const boss = ctx.boss;
  const ownerKey = bag.ownerKey || 'default';
  _windupPreviewByOwner.delete(ownerKey);

  const launchYaw = bag.aimLocked ? bag.lockedYaw : getBossYaw(boss);
  const curveSign = bag.curveSign ?? readCurveSign(ctx);
  const targetPos = getTargetPos(ctx);
  const apexDist = bag.apexDist ?? computeApexDist(boss, targetPos);
  const fwd = forwardFromYaw(launchYaw);
  const right = rightFromYaw(launchYaw);

  const bx = getBossX(boss);
  const bz = getBossZ(boss);
  const launchX = bx + fwd.x * 0.85 + right.x * 0.56;
  const launchZ = bz + fwd.z * 0.85 + right.z * 0.56;

  // Consume primed "2nm OVERCLOCKED YIELD" charge from a previous Clean Executive Catch!
  const ocRem = _overclockedYieldByOwner.get(ownerKey) || 0;
  const isOverclocked = ocRem > 0;
  if (isOverclocked) {
    _overclockedYieldByOwner.delete(ownerKey);
  }

  const wafer = createWaferFlightState({
    ownerKey,
    launchX,
    launchZ,
    yaw: launchYaw,
    curveSign,
    apexDist,
    targetX: targetPos ? targetPos.x : launchX + fwd.x * apexDist,
    targetZ: targetPos ? targetPos.z : launchZ + fwd.z * apexDist,
    overclocked: isOverclocked,
  });

  bag.wafer = wafer;
  _activeWafersByOwner.set(ownerKey, wafer);

  // Tactile executive chair sidearm torque recoil!
  bridgeApplyBossImpulse(
    ctx,
    -fwd.x * CONFIG.throwBackImpulse,
    -fwd.z * CONFIG.throwBackImpulse,
    CONFIG.throwSpinImpulse * (curveSign === -1 ? -1 : 1)
  );
  ctx?.setPoseHint?.('sidearm_discus_hurl');
  ctx?.addCameraTrauma?.(0.18, 1.5);
  bridgeEmitSfx(ctx, 'p1_03_wafer_throw', { x: launchX, y: CONFIG.waferHeight, z: launchZ });
  bridgeEmitSfx(ctx, 'boss_chair_spin', { x: bx, y: 0.2, z: bz }, { volume: 0.55 });
  bridgeEmitVfx(ctx, 'wafer_launch', {
    id: wafer.id,
    x: launchX,
    y: CONFIG.waferHeight,
    z: launchZ,
    pos: { x: launchX, y: CONFIG.waferHeight, z: launchZ },
    yaw: launchYaw,
    curveSign,
    apexX: wafer.apexX,
    apexZ: wafer.apexZ,
  });

  // Register projectile cue so AttackSynergyEngine (@6) triggers PRISM REFRACTION SPLIT
  // whenever Keynote Laser Sweep (@35) slices across our spinning golden wafer!
  // Keeps damage: 0 & pins position to wafer each tick so GameEngine never double-hits!
  const projSpec = {
    id: wafer.id,
    kind: 'wafer_discus',
    owner: 'boss',
    attackId: ATTACK_ID,
    pos: { x: launchX, y: CONFIG.waferHeight, z: launchZ },
    vel: { x: 0, y: 0, z: 0 },
    x: launchX,
    y: CONFIG.waferHeight,
    z: launchZ,
    vx: 0,
    vy: 0,
    vz: 0,
    radius: 1.5,
    duration: 3.4,
    lifetime: 3.4,
    damage: 0,
    pierce: true,
    damageType: DAMAGE_TYPE.SILICON_ENERGY,
    visualTag: 'p1_wafer_discus',
    managedByAttack: true,
    tick(p, engine) {
      if (engine?.employee?.id && p.hitIds) p.hitIds.add(engine.employee.id);
      p.x = wafer.x;
      p.y = wafer.y;
      p.z = wafer.z;
      p.vx = 0;
      p.vz = 0;
      if (wafer.done) p.age = p.lifetime + 1;
    },
  };
  if (typeof ctx.spawnProjectile === 'function') {
    ctx.spawnProjectile(projSpec);
  }
  if (typeof ctx.emitEvent === 'function') {
    ctx.emitEvent('world:projectile:spawn', projSpec);
  }

  // Helper that merges live GameEngine/BossController state (boss, target, hazards) with
  // closure attack ctx hooks (spawnHitbox, spawnProjectile, emitSfx, emitVfx, wreckPropsInRadius)
  function buildMergedHazardCtx(callerCtx) {
    if (!callerCtx || callerCtx === ctx) return ctx;
    // If GameEngine passes `this` (the engine instance), it has `boss`, `employee`, `hazards`
    // while `ctx` owns `spawnHitbox`, `spawnProjectile`, `emitVfx`, `emitSfx`, `wreckPropsInRadius`!
    const hasHooks = typeof callerCtx.spawnHitbox === 'function' || typeof callerCtx.emitHitbox === 'function';
    if (hasHooks) return callerCtx;
    return {
      ...ctx,
      boss: callerCtx.boss || ctx.boss,
      target: callerCtx.employee || callerCtx.target || ctx.target,
      hazards: callerCtx.hazards || ctx.hazards,
      tick: typeof callerCtx.tickCount === 'number' ? callerCtx.tickCount : ctx.tick,
    };
  }

  // Register autonomous persistent hazard (works identically in @11 GameEngine, @25 registry, & @19 BossController!)
  if (typeof ctx.spawnHazard === 'function') {
    let hazardClock = 0;
    const stepHazard = function (hOrDt, hctxOrCtx, maybeDt) {
      let dt = maybeDt;
      let hctx = hctxOrCtx;
      let self = this;
      if (typeof hOrDt === 'number') {
        dt = hOrDt;
        hctx = hctxOrCtx || ctx;
      } else if (hOrDt && typeof hOrDt === 'object') {
        self = hOrDt;
      }
      dt = typeof dt === 'number' && dt > 0 ? dt : (1 / 60);
      hazardClock += dt;
      const epoch = Math.round(hazardClock * 1000);
      const mergedCtx = buildMergedHazardCtx(hctx);
      const alive = stepWaferFlight(wafer, dt, mergedCtx, epoch);
      self.x = wafer.x;
      self.y = wafer.y;
      self.z = wafer.z;
      projSpec.x = wafer.x;
      projSpec.z = wafer.z;
      projSpec.pos.x = wafer.x;
      projSpec.pos.z = wafer.z;
      self.done = !alive;
      if (!alive && typeof self.duration === 'number') {
        self.age = self.duration + 1;
      }
      return alive;
    };

    ctx.spawnHazard({
      id: wafer.id,
      kind: 'wafer_discus_boomerang',
      owner: 'boss',
      attackId: ATTACK_ID,
      x: wafer.x,
      y: wafer.y,
      z: wafer.z,
      radius: CONFIG.waferRadius,
      duration: 3.6,
      detonateAt: null,
      tickDamage: 0,
      visualTag: 'p1_wafer_discus',
      state: wafer,
      done: false,
      tick: stepHazard,
      update: stepHazard,
      onTick: stepHazard,
    });
  }

  return wafer;
}

// ---------------------------------------------------------------------------
// CANONICAL PHASE 1 ATTACK EXPORT (TRIPLE-COMPATIBLE: @25 + @19 + @11 + @16)
// ---------------------------------------------------------------------------

export const attack = {
  id: ATTACK_ID,
  name: 'Silicon Wafer Discus',
  shortName: 'Wafer Discus',
  subtitle: '300mm Pure Yield',
  phase: 1,
  slot: ATTACK_SLOTS.KEYNOTE_TAP,
  contractSlot: ATTACK_SLOTS.KEYNOTE_TAP,
  altSlots: ['special_tap', ATTACK_SLOTS.SLOT3_TAP],
  category: 'ranged',
  family: 'projectile_boomerang',
  shortDesc: 'Curvable 300mm golden wafer boomerang + EUV refraction shards (steer L/R; move chair to bend return!).',
  tacticalRole: 'Fast anti-heal golden wafer boomerang + splitting refraction shards',
  gestureKbm: 'Q (Tap)',
  gesturePad: 'X (Tap)',

  // Structured spec blocks (@25 registry & @6 spec-auditor)
  timing: {
    windup: CONFIG.windupSec,
    active: CONFIG.activeSec,
    recovery: CONFIG.recoverySec,
    total: CONFIG.windupSec + CONFIG.activeSec + CONFIG.recoverySec,
    holdWindow: null,
    comboSteps: null,
  },
  resources: {
    cooldown: CONFIG.cooldownSec,
    heatCost: CONFIG.heatCost,
    ultCost: 0,
    ultGain: CONFIG.ultGain,
  },
  combat: {
    damage: CONFIG.outwardDamage,
    poiseDamage: CONFIG.outwardPoiseDamage,
    staminaPressure: CONFIG.outwardStaminaDamage,
    minRange: 3.5,
    maxRange: CONFIG.maxApexDist,
    hyperArmor: CONFIG.hyperArmor,
    turnRate: CONFIG.turnRateRad,
    hitstop: CONFIG.hitstopSec,
    unblockable: false,
    unparryable: false,
    guardBreak: false,
    antiHeal: true,
    roomDestruction: 0.42,
    rollCatchScore: 0.86,
  },

  // Flat aliases (@11 contracts/attack.js & @19 boss-controller.js)
  windup: CONFIG.windupSec,
  active: CONFIG.activeSec,
  recovery: CONFIG.recoverySec,
  windupSec: CONFIG.windupSec,
  activeSec: CONFIG.activeSec,
  recoverySec: CONFIG.recoverySec,
  cooldown: CONFIG.cooldownSec,
  cooldownSec: CONFIG.cooldownSec,
  heatCost: CONFIG.heatCost,
  overclockGain: CONFIG.ultGain,
  overclockCost: 0,
  damage: CONFIG.outwardDamage,
  poiseDamage: CONFIG.outwardPoiseDamage,
  staminaDamage: CONFIG.outwardStaminaDamage,
  minRange: 3.5,
  maxRange: CONFIG.maxApexDist,
  range: CONFIG.maxApexDist,
  radius: CONFIG.waferRadius,
  trackingSpeedMult: CONFIG.trackingSpeedMult,
  canFeint: true,
  isDelayedRollCatch: true,
  isAntiHeal: true,
  antiHeal: true,
  isGrab: false,
  isUnblockable: false,
  hasHyperArmor: false,
  hitstopTier: 'light',
  maxComboSteps: 1,

  tags: ['ranged', 'projectile', 'boomerang', 'anti_heal', 'multi_hit', 'delayed', 'curvable', 'feintable'],

  // Exact @92 Audio Manifest SFX IDs + @23 Boss-Anim Pose Key + @78 Dry Keynote Barks
  sfx: {
    telegraph: 'boss_telegraph_light',
    active: 'p1_03_wafer_throw',
    secondary: 'p1_03_wafer_split',
  },
  sfxWindup: 'boss_telegraph_light',
  sfxActive: 'p1_03_wafer_throw',
  animPose: 'p1_wafer_discus',
  animId: 'p1_wafer_discus',
  anim: 'p1_wafer_discus',
  voiceKey: 'boss_p1_03_wafer',
  voiceKeys: ['boss_p1_03_wafer', 'boss_p1_03_wafer_alt'],
  barks: [
    '300 millimeters of pure margin!',
    'Returns on investment.',
    'Clean yield.',
  ],

  telegraph: {
    shape: TELEGRAPH_SHAPE.LINE,
    length: 13.8,
    width: 1.95,
    offsetForward: 0.9,
    offsetRight: 0,
    color: '#e6b84c',
    followBoss: true,
    lockBeforeActiveSec: CONFIG.windupSec * (1 - CONFIG.aimLockRatio),
  },
  hitboxes: [],

  // -------------------------------------------------------------------------
  // A. @25 REGISTRY LIFECYCLE: onStart / onUpdate / onCancel
  // -------------------------------------------------------------------------
  onStart(ctx) {
    const boss = ctx.boss;
    const ownerKey = ctx.ownerKey || 'default';
    const existing = _activeWafersByOwner.get(ownerKey);

    // Re-tap during outward flight -> manual Early Yield Cleave!
    if (existing && existing.stage === 'OUTWARD' && triggerEarlyYieldCleave(existing)) {
      bridgeEmitSfx(ctx, 'p1_03_wafer_split', { x: existing.x, y: CONFIG.waferHeight, z: existing.z }, { pitch: 1.2 });
      return {
        id: ATTACK_ID,
        ownerKey,
        phase: 'recovery',
        elapsed: CONFIG.windupSec + CONFIG.activeSec,
        recoveryStart: CONFIG.windupSec + CONFIG.activeSec,
        earlyCleaveOnly: true,
        launched: true,
        done: false,
        visualState: { progress: 0.8, phase: 'recovery' },
      };
    }

    const targetPos = getTargetPos(ctx);
    const bossYaw = getBossYaw(boss);
    const inst = {
      id: ATTACK_ID,
      ownerKey,
      phase: 'windup',
      elapsed: 0,
      activeStart: 0,
      recoveryStart: 0,
      earlyCleaveOnly: false,
      launched: false,
      aimLocked: false,
      curveSign: readCurveSign(ctx),
      lockedYaw: bossYaw,
      apexDist: computeApexDist(boss, targetPos),
      wafer: null,
      done: false,
      visualState: { progress: 0, phase: 'windup', curveSign: 0 },
    };

    _windupPreviewByOwner.set(ownerKey, {
      bossX: getBossX(boss),
      bossZ: getBossZ(boss),
      yaw: inst.lockedYaw,
      curveSign: inst.curveSign,
      apexDist: inst.apexDist,
      progress: 0,
    });

    bridgeEmitSfx(ctx, 'boss_telegraph_light', { x: getBossX(boss), y: 1.5, z: getBossZ(boss) });
    return inst;
  },

  onUpdate(inst, ctx, dt) {
    if (!inst || inst.done) return 'done';
    const stepDt = typeof dt === 'number' && dt > 0 ? dt : (1 / 60);
    inst.elapsed += stepDt;
    const boss = ctx.boss;
    const targetPos = getTargetPos(ctx);

    if (inst.phase === 'windup') {
      const p = clamp(inst.elapsed / CONFIG.windupSec, 0, 1);
      if (p < CONFIG.aimLockRatio) {
        // Track target & read L/R directional sickle curve before 75% lock!
        if (targetPos && boss) {
          const desired = Math.atan2(targetPos.x - getBossX(boss), targetPos.z - getBossZ(boss));
          const diff = angleDiff(getBossYaw(boss), desired);
          const nextYaw = getBossYaw(boss) + Math.sign(diff) * Math.min(Math.abs(diff), CONFIG.turnRateRad * stepDt);
          setBossYaw(boss, nextYaw);
        }
        inst.lockedYaw = getBossYaw(boss);
        inst.curveSign = readCurveSign(ctx);
        inst.apexDist = computeApexDist(boss, targetPos);
      } else {
        inst.aimLocked = true;
      }

      _windupPreviewByOwner.set(inst.ownerKey, {
        bossX: getBossX(boss),
        bossZ: getBossZ(boss),
        yaw: inst.lockedYaw,
        curveSign: inst.curveSign,
        apexDist: inst.apexDist,
        progress: p,
      });

      bridgeEmitTelegraph(ctx, {
        id: `${ATTACK_ID}_windup_tel`,
        kind: 'line',
        shape: TELEGRAPH_SHAPE.LINE,
        x: getBossX(boss),
        z: getBossZ(boss),
        yaw: inst.lockedYaw + inst.curveSign * 0.14,
        length: inst.apexDist,
        width: 1.95,
        progress: p,
        dangerAt: Math.max(0, CONFIG.windupSec - inst.elapsed),
        color: '#e6b84c',
      });

      if (inst.elapsed >= CONFIG.windupSec) {
        inst.phase = 'active';
        inst.activeStart = inst.elapsed;
        launchWaferFromState(inst, ctx);
      }
    } else if (inst.phase === 'active') {
      const activeT = inst.elapsed - inst.activeStart;
      if (activeT >= CONFIG.activeSec) {
        inst.phase = 'recovery';
        inst.recoveryStart = inst.elapsed;
        bridgeEmitVfx(ctx, 'chair_caster_sparks', { x: getBossX(boss), y: 0.08, z: getBossZ(boss) });
      }
    } else if (inst.phase === 'recovery') {
      const recTarget = inst.earlyCleaveOnly ? 0.22 : CONFIG.recoverySec;
      if (inst.elapsed - inst.recoveryStart >= recTarget) {
        inst.phase = 'done';
        inst.done = true;
        _windupPreviewByOwner.delete(inst.ownerKey);
        return 'done';
      }
    }

    inst.visualState.phase = inst.phase;
    inst.visualState.progress = clamp(inst.elapsed / (CONFIG.windupSec + CONFIG.activeSec + CONFIG.recoverySec), 0, 1);
    inst.visualState.curveSign = inst.curveSign;
    return inst.phase;
  },

  onCancel(inst) {
    if (!inst) return;
    inst.done = true;
    inst.phase = 'done';
    _windupPreviewByOwner.delete(inst.ownerKey || 'default');
  },

  // -------------------------------------------------------------------------
  // B. @19 BOSS-CONTROLLER & @11 CONTRACTS LIFECYCLE BRIDGES
  // -------------------------------------------------------------------------
  onWindupStart(ctx) {
    ctx._waferBag = this.onStart(ctx);
  },
  onWindup(ctx) {
    ctx.scratch = ctx.scratch || {};
    ctx.scratch._waferBag = this.onStart(ctx);
    ctx.setPoseHint?.('keynote_wafer_hoist');
    const boss = ctx.boss;
    bridgeEmitTelegraph(ctx, {
      id: `${ATTACK_ID}_windup_tel`,
      kind: 'line',
      shape: TELEGRAPH_SHAPE.LINE,
      x: getBossX(boss),
      z: getBossZ(boss),
      yaw: getBossYaw(boss),
      length: ctx.scratch._waferBag?.apexDist ?? 12.5,
      width: 1.95,
      progress: 0,
      dangerAt: CONFIG.windupSec,
      duration: CONFIG.windupSec,
      color: '#e6b84c',
    });
  },
  onWindupTick(ctx, dt, progress) {
    const bag = ctx._waferBag || ctx.scratch?._waferBag;
    if (!bag || bag.earlyCleaveOnly) return;
    const boss = ctx.boss;
    if (progress < CONFIG.aimLockRatio) {
      bag.lockedYaw = getBossYaw(boss);
      bag.curveSign = readCurveSign(ctx);
      bag.apexDist = computeApexDist(boss, getTargetPos(ctx));
    } else {
      bag.aimLocked = true;
    }
    _windupPreviewByOwner.set(bag.ownerKey || 'default', {
      bossX: getBossX(boss),
      bossZ: getBossZ(boss),
      yaw: bag.lockedYaw,
      curveSign: bag.curveSign,
      apexDist: bag.apexDist,
      progress,
    });
  },
  onActiveStart(ctx) {
    const bag = ctx._waferBag || ctx.scratch?._waferBag || this.onStart(ctx);
    ctx._waferBag = bag;
    launchWaferFromState(bag, ctx);
  },
  onActive(ctx) {
    const bag = ctx.scratch?._waferBag || this.onStart(ctx);
    if (ctx.scratch) ctx.scratch._waferBag = bag;
    launchWaferFromState(bag, ctx);
  },
  onTick(ctx) {
    const bag = ctx.scratch?._waferBag || ctx._waferBag;
    if (!bag) return;
    if (!bag.launched && ctx.elapsed < CONFIG.windupSec) {
      this.onWindupTick(ctx, ctx.dt || (1 / 60), clamp(ctx.elapsed / CONFIG.windupSec, 0, 1));
    } else if (bag.wafer && !bag.wafer.done) {
      const dt = ctx.dt || (1 / 60);
      bag._tickClock = (bag._tickClock || 0) + dt;
      stepWaferFlight(bag.wafer, dt, ctx, Math.round(bag._tickClock * 1000));
    }
  },
  onRecoveryStart(ctx) {
    const boss = ctx.boss;
    ctx.setPoseHint?.('chair_spin_recoil');
    bridgeEmitVfx(ctx, 'chair_caster_sparks', { x: getBossX(boss), y: 0.08, z: getBossZ(boss) });
  },
  onRecovery(ctx) {
    this.onRecoveryStart(ctx);
  },
  onEnd(ctx) {
    _windupPreviewByOwner.delete(ctx?._waferBag?.ownerKey || 'default');
  },
  onHit(ctx, hitResult) {
    if (hitResult?.isHealIntercept) {
      bridgeEmitVfx(ctx, 'callout_badge', {
        text: 'HEAL INTERCEPT!',
        color: '#ffd257',
        x: getTargetPos(ctx)?.x ?? 0,
        z: getTargetPos(ctx)?.z ?? 0,
      });
    }
  },

  // -------------------------------------------------------------------------
  // C. @16 VFX PLUGIN VISUAL HOST CONTRACT (ZERO TOP-LEVEL THREE.JS IMPORT!)
  // -------------------------------------------------------------------------
  createVisuals(THREE, ctx = {}) {
    const visuals = createWaferDiscusVisuals(THREE, ctx);
    if (ctx && typeof ctx === 'object') {
      ctx._waferVisuals = visuals;
    }
    return visuals;
  },

  updateVisuals(THREE, ctx, simState, dt) {
    if (!ctx) return;
    if (!ctx._waferVisuals) {
      ctx._waferVisuals = createWaferDiscusVisuals(THREE, ctx);
    }
    ctx._waferVisuals.update(dt, simState, ctx);
  },

  disposeVisuals(THREE, ctx) {
    if (ctx?._waferVisuals) {
      ctx._waferVisuals.dispose();
      ctx._waferVisuals = null;
    }
  },
};

export default attack;

// ===========================================================================
// AAA PROCEDURAL 3D GEOMETRY & CUSTOM GLSL SHADERS (NO TOP-LEVEL THREE IMPORT)
// Total peak cost: ~6 draw calls, ~1,800 triangles, ZERO per-frame allocations!
// ===========================================================================

const WAFER_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vLocalPos;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;
  void main() {
    vUv = uv;
    vLocalPos = position;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

/**
 * Museum-grade 300mm Golden Silicon Wafer Thin-Film Rainbow Diffraction Shader:
 * - Authentic 12x12 microprocessor die-grid + sub-die cache banks + gold scribe lanes
 * - Angle-dependent physical thin-film interference (Gold -> Emerald -> Cyan -> EUV Violet)
 * - Central Verdant Silicon equilateral prism emblem
 * - Dynamic EUV Apex Stall glowing white-emerald lithography fractures (HDR > 2.2!)
 * - Post-fracture cleaved hexagonal sectors with white-hot golden rim
 */
const WAFER_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uSpin;
  uniform float uStallCharge;
  uniform float uFractured;
  uniform float uOpacity;

  varying vec2 vUv;
  varying vec3 vLocalPos;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.5);
    return fract(p.x * p.y);
  }

  vec3 thinFilmSpectrum(float phase) {
    vec3 a = vec3(0.62, 0.56, 0.34);
    vec3 b = vec3(0.38, 0.44, 0.48);
    vec3 c = vec3(1.0, 1.0, 1.0);
    vec3 d = vec3(0.08, 0.36, 0.68);
    return clamp(a + b * cos(6.28318 * (c * phase + d)), 0.0, 1.0);
  }

  float sdEquilateralTri(vec2 p, float r) {
    const float k = 1.7320508;
    p.x = abs(p.x) - r;
    p.y = p.y + r / k;
    if (p.x + k * p.y > 0.0) p = vec2(p.x - k * p.y, -k * p.x - p.y) * 0.5;
    p.x -= clamp(p.x, -2.0 * r, 0.0);
    return -length(p) * sign(p.y);
  }

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float ndotv = abs(dot(N, V));
    float fresnel = pow(1.0 - ndotv, 2.4);

    vec2 p = vLocalPos.xz / 0.78;
    float r = length(p);
    float theta = atan(p.y, p.x);

    // Cleave 6 outer die sectors visually once Die-Grid Fracture fires!
    if (uFractured > 0.5) {
      float sectorWave = abs(sin(theta * 3.0));
      float jaggedLimit = 0.73 + 0.14 * sectorWave;
      if (r > jaggedLimit) discard;
    }

    // 12x12 microprocessor die-grid + internal cache lines
    vec2 gridCoord = p * 7.5;
    vec2 cellId = floor(gridCoord);
    vec2 cellUv = fract(gridCoord);
    float cellRand = hash21(cellId);

    float scribeX = smoothstep(0.075, 0.015, min(cellUv.x, 1.0 - cellUv.x));
    float scribeY = smoothstep(0.075, 0.015, min(cellUv.y, 1.0 - cellUv.y));
    float scribeLine = max(scribeX, scribeY);

    vec2 subUv = fract(cellUv * 4.0);
    float microTrace = smoothstep(0.09, 0.02, min(subUv.x, subUv.y)) * 0.35;

    // Angle + spin thin-film rainbow diffraction across dies
    float gratingPhase = ndotv * 1.45 + cellRand * 0.42 + sin(theta * 2.0 + uSpin * 0.4) * 0.25 + uTime * 0.18;
    vec3 rainbow = thinFilmSpectrum(gratingPhase);

    vec3 goldBase = vec3(0.94, 0.74, 0.28);
    vec3 emeraldAccent = vec3(0.28, 1.0, 0.32);
    vec3 dieColor = mix(goldBase, rainbow, 0.56 + 0.30 * fresnel);
    dieColor = mix(dieColor, emeraldAccent, microTrace * 0.55);

    float rimMask = smoothstep(0.84, 0.96, r);
    float bladeEdge = smoothstep(0.92, 1.0, r);
    vec3 color = mix(dieColor, vec3(1.18, 0.94, 0.44), rimMask);
    color = mix(color, vec3(0.42, 0.32, 0.14), scribeLine * 0.65);

    // Central Verdant Silicon Prism watermark
    float triDist = sdEquilateralTri(p * 3.1, 0.52);
    float triOutline = smoothstep(0.06, 0.0, abs(triDist));
    color += emeraldAccent * triOutline * 1.5;

    // Anisotropic keynote highlight sweep
    float aniso = pow(max(0.0, sin(theta * 2.0 + uSpin * 0.7)), 6.0);
    color += vec3(1.15, 1.0, 0.72) * aniso * (0.35 + 0.45 * fresnel);

    // EUV Apex Stall lithography crack surge (HDR > 2.2 triggers selective bloom!)
    if (uStallCharge > 0.01) {
      float radialCrack = smoothstep(0.06, 0.0, abs(sin(theta * 3.0))) * smoothstep(0.20, 0.95, r);
      float pulse = 0.72 + 0.28 * sin(uTime * 34.0);
      vec3 euvGlow = mix(vec3(0.35, 1.9, 0.6), vec3(2.5, 2.2, 1.3), uStallCharge);
      color += euvGlow * (scribeLine * 1.25 + radialCrack * 1.9) * uStallCharge * pulse;
    }

    // Molten white-gold cleaved edge on return boomerang
    if (uFractured > 0.5) {
      float cleaveRim = smoothstep(0.62, 0.85, r);
      color += vec3(1.9, 1.4, 0.38) * cleaveRim * 1.2;
    }

    // High-RPM razor outer plasma halo
    color += mix(vec3(1.55, 1.18, 0.42), vec3(0.55, 2.1, 0.65), uFractured) * bladeEdge * 1.4;

    gl_FragColor = vec4(color, uOpacity);
  }
`;

const RIBBON_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const RIBBON_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  uniform float uReturnMode;
  varying vec2 vUv;
  void main() {
    float alongFade = pow(clamp(1.0 - vUv.x, 0.0, 1.0), 1.65);
    float edgeCenter = 1.0 - abs(vUv.y * 2.0 - 1.0);
    float core = pow(edgeCenter, 2.1);
    float shimmer = 0.8 + 0.2 * sin(vUv.x * 24.0 - uTime * 28.0);

    vec3 goldHead = vec3(1.95, 1.58, 0.65);
    vec3 emeraldMid = vec3(0.32, 1.70, 0.46);
    vec3 cyanTail = vec3(0.22, 0.98, 1.42);

    vec3 col = mix(goldHead, emeraldMid, clamp(vUv.x * 1.4, 0.0, 1.0));
    col = mix(col, cyanTail, clamp((vUv.x - 0.35) * 1.5, 0.0, 1.0));
    if (uReturnMode > 0.5) {
      col = mix(col, vec3(2.25, 1.80, 0.58), 0.48);
    }

    float alpha = alongFade * (0.28 + 0.72 * core) * shimmer * uIntensity;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(col * alpha, alpha);
  }
`;

const SHARD_VERTEX_SHADER = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vNormal = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SHARD_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float f = pow(1.0 - abs(dot(N, V)), 1.8);
    vec3 gold = vec3(1.55, 1.22, 0.40);
    vec3 emerald = vec3(0.36, 1.92, 0.58);
    vec3 cyan = vec3(0.36, 1.40, 1.98);
    vec3 col = mix(gold, emerald, f);
    col = mix(col, cyan, 0.35 * sin(uTime * 15.0 + vWorldPos.x * 2.2) + 0.35);
    gl_FragColor = vec4(col * 1.18, 0.95);
  }
`;

const FLOOR_GUIDE_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FLOOR_GUIDE_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uProgress;
  uniform float uOpacity;
  uniform vec3 uColor;
  varying vec2 vUv;
  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    if (r > 1.0) discard;
    float theta = atan(p.y, p.x);

    float outerRing = smoothstep(0.055, 0.0, abs(r - 0.92));
    float innerRing = smoothstep(0.045, 0.0, abs(r - mix(0.92, 0.22, uProgress)));
    float spokes = smoothstep(0.052, 0.0, abs(sin(theta * 3.0))) * smoothstep(0.18, 0.30, r) * smoothstep(0.95, 0.85, r);
    float scan = 0.66 + 0.34 * sin(r * 22.0 - uTime * 16.0);

    float mask = max(max(outerRing * 1.2, innerRing * 1.55), spokes * (0.55 + 0.7 * uProgress));
    float alpha = clamp(mask * scan * uOpacity, 0.0, 1.0);
    if (alpha < 0.01) discard;
    vec3 col = mix(uColor, vec3(1.9, 1.7, 0.92), uProgress * 0.68);
    gl_FragColor = vec4(col, alpha);
  }
`;

const EUV_BEAM_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

/**
 * Dramatic vertical EUV Lithography Laser Column descending from the Prism Skylight
 * onto the stalling golden silicon wafer to etch its 6 fracture cleave lines!
 */
const EUV_BEAM_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uCharge;
  uniform float uOverclocked;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float core = pow(abs(dot(N, V)), 1.55);
    float scan = 0.65 + 0.35 * sin(vUv.y * 52.0 - uTime * 38.0);
    float vFade = smoothstep(0.0, 0.08, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
    vec3 emerald = vec3(0.32, 2.0, 0.58);
    vec3 whiteGold = vec3(2.5, 2.25, 1.25);
    vec3 col = mix(emerald, whiteGold, clamp(uCharge * 0.75 + uOverclocked * 0.25, 0.0, 1.0));
    float alpha = core * scan * vFade * (0.25 + 0.75 * uCharge);
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(col * (1.2 + 0.8 * core), alpha);
  }
`;

function buildWaferGeometry(THREE) {
  // Sculpted 3D foundry wafer profile: chamfered gold rim lip, recessed mirror silicon face,
  // and raised Verdant Prism central hub cap — looks crisp even edge-on!
  const r = CONFIG.waferVisualRadius;
  const profile = [
    new THREE.Vector2(0.001, -0.028),
    new THREE.Vector2(r * 0.20, -0.028),
    new THREE.Vector2(r * 0.24, -0.018),
    new THREE.Vector2(r * 0.88, -0.018),
    new THREE.Vector2(r * 0.96, -0.026),
    new THREE.Vector2(r, -0.010),
    new THREE.Vector2(r, 0.010),
    new THREE.Vector2(r * 0.96, 0.026),
    new THREE.Vector2(r * 0.88, 0.018),
    new THREE.Vector2(r * 0.24, 0.018),
    new THREE.Vector2(r * 0.20, 0.032),
    new THREE.Vector2(0.001, 0.032),
  ];
  const geom = new THREE.LatheGeometry(profile, 44);
  // Carve authentic semiconductor crystal-orientation flat notch along +Z rim chord
  const pos = geom.attributes.position;
  const notchZ = r * 0.91;
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i);
    if (z > notchZ) pos.setZ(i, notchZ);
  }
  geom.computeVertexNormals();
  return geom;
}

function buildShardGeometry(THREE) {
  const geom = new THREE.OctahedronGeometry(0.32, 0);
  geom.scale(0.50, 0.14, 1.72);
  geom.computeVertexNormals();
  return geom;
}

export function createWaferDiscusVisuals(THREE, vfxCtx = {}) {
  const group = new THREE.Group();
  group.name = 'vfx_p1_wafer_discus';

  // 1. Hero 300mm Golden Silicon Wafer Mesh + Rim Halo
  const waferGeom = buildWaferGeometry(THREE);
  const waferMat = new THREE.ShaderMaterial({
    vertexShader: WAFER_VERTEX_SHADER,
    fragmentShader: WAFER_FRAGMENT_SHADER,
    transparent: true,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uSpin: { value: 0 },
      uStallCharge: { value: 0 },
      uFractured: { value: 0 },
      uOpacity: { value: 1.0 },
    },
  });
  const waferMesh = new THREE.Mesh(waferGeom, waferMat);
  waferMesh.visible = false;
  waferMesh.frustumCulled = false;
  waferMesh.renderOrder = 16;
  group.add(waferMesh);

  const haloGeom = new THREE.RingGeometry(CONFIG.waferVisualRadius * 0.92, CONFIG.waferVisualRadius * 1.20, 40);
  haloGeom.rotateX(-Math.PI / 2);
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0xffd257,
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  waferMesh.add(new THREE.Mesh(haloGeom, haloMat));

  // 2. Dynamic 28-segment Volumetric Diffraction Ribbon Trail
  const TRAIL_SEGMENTS = 28;
  const trailPositions = new Float32Array(TRAIL_SEGMENTS * 2 * 3);
  const trailUvs = new Float32Array(TRAIL_SEGMENTS * 2 * 2);
  const trailIndices = [];
  for (let i = 0; i < TRAIL_SEGMENTS; i++) {
    const u = i / (TRAIL_SEGMENTS - 1);
    trailUvs[i * 4 + 0] = u;
    trailUvs[i * 4 + 1] = 0;
    trailUvs[i * 4 + 2] = u;
    trailUvs[i * 4 + 3] = 1;
    if (i < TRAIL_SEGMENTS - 1) {
      const a = i * 2;
      trailIndices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const trailGeom = new THREE.BufferGeometry();
  trailGeom.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
  trailGeom.setAttribute('uv', new THREE.BufferAttribute(trailUvs, 2));
  trailGeom.setIndex(trailIndices);
  const trailMat = new THREE.ShaderMaterial({
    vertexShader: RIBBON_VERTEX_SHADER,
    fragmentShader: RIBBON_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0 },
      uReturnMode: { value: 0 },
    },
  });
  const trailMesh = new THREE.Mesh(trailGeom, trailMat);
  trailMesh.visible = false;
  trailMesh.frustumCulled = false;
  trailMesh.renderOrder = 15;
  group.add(trailMesh);

  const trailHistory = Array.from({ length: TRAIL_SEGMENTS }, () => ({ x: 0, y: CONFIG.waferHeight, z: 0 }));

  // 3. Instanced Prismatic Refraction Shards (up to 10 shards in 1 draw call!)
  const MAX_SHARDS = 10;
  const shardGeom = buildShardGeometry(THREE);
  const shardMat = new THREE.ShaderMaterial({
    vertexShader: SHARD_VERTEX_SHADER,
    fragmentShader: SHARD_FRAGMENT_SHADER,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    uniforms: { uTime: { value: 0 } },
  });
  const shardInst = new THREE.InstancedMesh(shardGeom, shardMat, MAX_SHARDS);
  shardInst.count = 0;
  shardInst.frustumCulled = false;
  shardInst.renderOrder = 17;
  group.add(shardInst);

  // 4. Diegetic Floor EUV Fracture Guide + Curved Windup / Live Return Arc Line (Y = 0.034..0.042m)
  const guideGeom = new THREE.PlaneGeometry(11.6, 11.6);
  guideGeom.rotateX(-Math.PI / 2);
  const guideMat = new THREE.ShaderMaterial({
    vertexShader: FLOOR_GUIDE_VERTEX_SHADER,
    fragmentShader: FLOOR_GUIDE_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    uniforms: {
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uOpacity: { value: 0 },
      uColor: { value: new THREE.Color(0x4cff1a) },
    },
  });
  const guideMesh = new THREE.Mesh(guideGeom, guideMat);
  guideMesh.position.y = 0.034;
  guideMesh.visible = false;
  guideMesh.frustumCulled = false;
  guideMesh.renderOrder = 12;
  group.add(guideMesh);

  const ARC_PTS = 20;
  const arcPosArr = new Float32Array(ARC_PTS * 2 * 3);
  const arcUvArr = new Float32Array(ARC_PTS * 2 * 2);
  const arcIndices = [];
  for (let i = 0; i < ARC_PTS; i++) {
    const u = i / (ARC_PTS - 1);
    arcUvArr[i * 4 + 0] = u;
    arcUvArr[i * 4 + 1] = 0;
    arcUvArr[i * 4 + 2] = u;
    arcUvArr[i * 4 + 3] = 1;
    if (i < ARC_PTS - 1) {
      const a = i * 2;
      arcIndices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const arcGeom = new THREE.BufferGeometry();
  arcGeom.setAttribute('position', new THREE.BufferAttribute(arcPosArr, 3));
  arcGeom.setAttribute('uv', new THREE.BufferAttribute(arcUvArr, 2));
  arcGeom.setIndex(arcIndices);
  const arcMat = new THREE.ShaderMaterial({
    vertexShader: RIBBON_VERTEX_SHADER,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        float edge = 1.0 - abs(vUv.y * 2.0 - 1.0);
        float core = pow(edge, 1.8);
        float chevrons = 0.55 + 0.45 * sin(vUv.x * 26.0 - uTime * 18.0);
        float ends = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.88, vUv.x);
        float a = core * chevrons * ends * uOpacity;
        if (a < 0.01) discard;
        gl_FragColor = vec4(uColor * (1.2 + 0.6 * core), a);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.72 },
      uColor: { value: new THREE.Color(0xe6b84c) },
    },
  });
  const arcLine = new THREE.Mesh(arcGeom, arcMat);
  arcLine.visible = false;
  arcLine.frustumCulled = false;
  arcLine.renderOrder = 13;
  group.add(arcLine);

  // Volumetric laser-dart wake streaks trailing each flying refraction shard (1 draw call!)
  const shardTrailGeom = new THREE.PlaneGeometry(0.24, 1.65);
  shardTrailGeom.rotateX(-Math.PI / 2);
  shardTrailGeom.translate(0, 0, -0.82);
  const shardTrailMat = new THREE.MeshBasicMaterial({
    color: 0x38e4ff,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const shardTrailInst = new THREE.InstancedMesh(shardTrailGeom, shardTrailMat, MAX_SHARDS);
  shardTrailInst.count = 0;
  shardTrailInst.frustumCulled = false;
  shardTrailInst.renderOrder = 16;
  group.add(shardTrailInst);

  // 5. Pooled Gold/Emerald Sparks + Golden "CLEAN YIELD" Catch Ring
  const MAX_SPARKS = 44;
  const sparkGeom = new THREE.BoxGeometry(0.055, 0.055, 0.42);
  const sparkMat = new THREE.MeshBasicMaterial({
    color: 0xffe07d,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sparkInst = new THREE.InstancedMesh(sparkGeom, sparkMat, MAX_SPARKS);
  sparkInst.count = 0;
  sparkInst.frustumCulled = false;
  group.add(sparkInst);

  const sparks = Array.from({ length: MAX_SPARKS }, () => ({
    alive: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, age: 0, maxAge: 0.35, scale: 1,
  }));

  const catchRingGeom = new THREE.RingGeometry(0.55, 0.88, 36);
  catchRingGeom.rotateX(-Math.PI / 2);
  const catchRingMat = new THREE.MeshBasicMaterial({
    color: 0xffd257,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const catchRingMesh = new THREE.Mesh(catchRingGeom, catchRingMat);
  catchRingMesh.visible = false;
  group.add(catchRingMesh);

  // 6. Surgical Vertical EUV Sky-Lithography Beam Column (focused onto central hub so full wafer silhouette pops!)
  const euvHeight = 12.6;
  const euvGeom = new THREE.CylinderGeometry(0.08, 0.36, euvHeight, 20, 1, true);
  euvGeom.translate(0, euvHeight * 0.5, 0);
  const euvMat = new THREE.ShaderMaterial({
    vertexShader: EUV_BEAM_VERTEX_SHADER,
    fragmentShader: EUV_BEAM_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uCharge: { value: 0 },
      uOverclocked: { value: 0 },
    },
  });
  const euvBeamMesh = new THREE.Mesh(euvGeom, euvMat);
  euvBeamMesh.visible = false;
  euvBeamMesh.frustumCulled = false;
  euvBeamMesh.renderOrder = 18;
  group.add(euvBeamMesh);

  let catchRingTimer = 0;
  let elapsedTime = 0;
  let lastWaferId = null;

  // Scratch math objects (ZERO per-frame GC!)
  const _mat4 = new THREE.Matrix4();
  const _pos = new THREE.Vector3();
  const _quat = new THREE.Quaternion();
  const _scale = new THREE.Vector3();
  const _euler = new THREE.Euler();
  const _bez = { x: 0, z: 0 };
  const _bezDeriv = { x: 0, z: 0 };

  function fillFloorArcRibbon(ax, az, cx, cz, bx, bz, y, halfWidth) {
    const aPos = arcGeom.attributes.position;
    for (let i = 0; i < ARC_PTS; i++) {
      const u = i / (ARC_PTS - 1);
      evalQuadBezierXZ(ax, az, cx, cz, bx, bz, u, _bez);
      evalQuadBezierDerivXZ(ax, az, cx, cz, bx, bz, u, _bezDeriv);
      const len = Math.hypot(_bezDeriv.x, _bezDeriv.z) || 1;
      const px = -_bezDeriv.z / len;
      const pz = _bezDeriv.x / len;
      const idx = i * 6;
      arcPosArr[idx + 0] = _bez.x + px * halfWidth;
      arcPosArr[idx + 1] = y;
      arcPosArr[idx + 2] = _bez.z + pz * halfWidth;
      arcPosArr[idx + 3] = _bez.x - px * halfWidth;
      arcPosArr[idx + 4] = y;
      arcPosArr[idx + 5] = _bez.z - pz * halfWidth;
    }
    aPos.needsUpdate = true;
  }

  function spawnSparkBurst(x, y, z, count, speed = 8.5) {
    let spawned = 0;
    for (let i = 0; i < MAX_SPARKS && spawned < count; i++) {
      const sp = sparks[i];
      if (sp.alive) continue;
      const a = (spawned / Math.max(1, count)) * Math.PI * 2 + elapsedTime * 3.7;
      const lift = 1.5 + (spawned % 4) * 1.15;
      const spd = speed * (0.65 + (spawned % 5) * 0.14);
      sp.alive = true;
      sp.x = x; sp.y = y; sp.z = z;
      sp.vx = Math.cos(a) * spd;
      sp.vy = lift;
      sp.vz = Math.sin(a) * spd;
      sp.age = 0;
      sp.maxAge = 0.28 + (spawned % 3) * 0.10;
      sp.scale = 0.85 + (spawned % 3) * 0.25;
      spawned++;
    }
  }

  function resetTrail(x, y, z) {
    for (let i = 0; i < TRAIL_SEGMENTS; i++) {
      trailHistory[i].x = x;
      trailHistory[i].y = y;
      trailHistory[i].z = z;
    }
  }

  const parent = vfxCtx?.rootGroup || vfxCtx?.scene || null;
  if (parent) parent.add(group);

  return {
    group,

    update(dt, simState = {}, hostCtx = vfxCtx) {
      const step = typeof dt === 'number' && dt > 0 ? Math.min(dt, 0.05) : (1 / 60);
      elapsedTime += step;
      waferMat.uniforms.uTime.value = elapsedTime;
      trailMat.uniforms.uTime.value = elapsedTime;
      shardMat.uniforms.uTime.value = elapsedTime;
      guideMat.uniforms.uTime.value = elapsedTime;
      arcMat.uniforms.uTime.value = elapsedTime;
      euvMat.uniforms.uTime.value = elapsedTime;

      // Decay primed 2nm Overclocked Yield timer cleanly in render/sim cadence
      const ownerKey = simState?.ownerKey || 'default';
      const ocLeft = _overclockedYieldByOwner.get(ownerKey) || 0;
      if (ocLeft > 0) {
        const nextOc = ocLeft - step;
        if (nextOc <= 0) _overclockedYieldByOwner.delete(ownerKey);
        else _overclockedYieldByOwner.set(ownerKey, nextOc);
      }

      const boss = simState?.boss || null;
      const wafer = simState?.wafer || getActiveWaferState(ownerKey);
      const windupPreview = getWindupPreviewState(ownerKey);

      const bossAtkId = boss?.activeAttack?.attackId || boss?.currentAttack?.id || null;
      const bossStage = boss?.activeAttack?.stage || boss?.state || '';
      const isWindup = Boolean(windupPreview) || (bossAtkId === ATTACK_ID && (bossStage === 'WINDUP' || bossStage === 'PRE_COMMIT'));

      if (wafer && !wafer.done) {
        if (lastWaferId !== wafer.id) {
          if (lastWaferId && hostCtx?.unmarkEntityHandled) hostCtx.unmarkEntityHandled(lastWaferId);
          lastWaferId = wafer.id;
          hostCtx?.markEntityHandled?.(wafer.id);
          resetTrail(wafer.x, wafer.y, wafer.z);
          spawnSparkBurst(wafer.x, wafer.y, wafer.z, 12, 7.0);
        }

        while (wafer.pendingEvents.length > 0) {
          const ev = wafer.pendingEvents.shift();
          if (ev.type === 'fracture' || ev.type === 'ricochet' || ev.type === 'early_cleave') {
            spawnSparkBurst(ev.x, CONFIG.waferHeight, ev.z, 22, 11.5);
          } else if (ev.type === 'clean_catch') {
            spawnSparkBurst(ev.x, 1.35, ev.z, 20, 9.5);
            catchRingMesh.position.set(ev.x, 0.25, ev.z);
            catchRingMesh.visible = true;
            catchRingTimer = 0.44;
          }
        }

        const coreVisible = wafer.stage === 'OUTWARD' || wafer.stage === 'STALL' ||
          wafer.stage === 'POST_FRACTURE_HOLD' || wafer.stage === 'RETURN';

        waferMesh.visible = coreVisible;
        if (coreVisible) {
          waferMesh.position.set(wafer.x, wafer.y, wafer.z);
          waferMesh.rotation.set(wafer.tiltX, wafer.spinAngle, wafer.tiltZ);
          waferMesh.scale.setScalar(wafer.stage === 'STALL' ? 1.0 + wafer.stallCharge * 0.16 : 1.0);

          waferMat.uniforms.uSpin.value = wafer.spinAngle;
          waferMat.uniforms.uStallCharge.value = wafer.stage === 'STALL' ? wafer.stallCharge : 0.0;
          waferMat.uniforms.uFractured.value = wafer.fractured ? 1.0 : 0.0;
          waferMat.uniforms.uOpacity.value = 1.0;

          haloMat.color.setHex(wafer.stage === 'STALL' ? 0x4cff1a : (wafer.stage === 'RETURN' ? 0xffe58a : 0xffc845));
          haloMat.opacity = wafer.stage === 'STALL' ? 0.55 + wafer.stallCharge * 0.42 : 0.50;

          for (let i = TRAIL_SEGMENTS - 1; i > 0; i--) {
            trailHistory[i].x = trailHistory[i - 1].x;
            trailHistory[i].y = trailHistory[i - 1].y;
            trailHistory[i].z = trailHistory[i - 1].z;
          }
          trailHistory[0].x = wafer.x;
          trailHistory[0].y = wafer.y;
          trailHistory[0].z = wafer.z;

          const posAttr = trailGeom.attributes.position;
          const halfW = CONFIG.waferVisualRadius * (wafer.fractured ? 0.68 : 0.94);
          for (let i = 0; i < TRAIL_SEGMENTS; i++) {
            const cur = trailHistory[i];
            const prev = trailHistory[Math.max(0, i - 1)];
            const next = trailHistory[Math.min(TRAIL_SEGMENTS - 1, i + 1)];
            const tx = prev.x - next.x;
            const tz = prev.z - next.z;
            const len = Math.hypot(tx, tz);
            const px = len > 1e-4 ? -tz / len : 1;
            const pz = len > 1e-4 ? tx / len : 0;
            const taper = halfW * (1 - i / TRAIL_SEGMENTS);
            const idx = i * 6;
            trailPositions[idx + 0] = cur.x + px * taper;
            trailPositions[idx + 1] = cur.y;
            trailPositions[idx + 2] = cur.z + pz * taper;
            trailPositions[idx + 3] = cur.x - px * taper;
            trailPositions[idx + 4] = cur.y;
            trailPositions[idx + 5] = cur.z - pz * taper;
          }
          posAttr.needsUpdate = true;
          trailMesh.visible = wafer.stage === 'OUTWARD' || wafer.stage === 'RETURN';
          trailMat.uniforms.uIntensity.value = wafer.stage === 'RETURN' ? 1.0 : 0.80;
          trailMat.uniforms.uReturnMode.value = wafer.stage === 'RETURN' ? 1.0 : 0.0;
        } else {
          trailMesh.visible = false;
        }

        // Diegetic EUV Floor Fracture Guide + Vertical Sky-Lithography Laser Column during STALL!
        if (wafer.stage === 'STALL') {
          guideMesh.visible = true;
          guideMesh.position.set(wafer.apexX, 0.034, wafer.apexZ);
          guideMesh.rotation.y = wafer.yaw + elapsedTime * 0.65;
          guideMat.uniforms.uProgress.value = wafer.stallCharge;
          guideMat.uniforms.uOpacity.value = 0.88;

          euvBeamMesh.visible = true;
          euvBeamMesh.position.set(wafer.x, wafer.y + 0.03, wafer.z);
          const beamWidth = lerp(1.15, 0.38, wafer.stallCharge);
          euvBeamMesh.scale.set(beamWidth, 1.0, beamWidth);
          euvMat.uniforms.uCharge.value = wafer.stallCharge;
          euvMat.uniforms.uOverclocked.value = wafer.overclocked ? 1.0 : 0.0;
        } else {
          guideMesh.visible = false;
          euvBeamMesh.visible = false;
        }

        // Live Boomerang Return Tether Ribbon (wide HDR strip showing Jett bending return curve!)
        if (wafer.stage === 'RETURN') {
          arcLine.visible = true;
          arcMat.uniforms.uColor.value.setHex(0x4cff1a);
          const bx = boss ? getBossX(boss) : wafer.bossSnapshotX;
          const bz = boss ? getBossZ(boss) : wafer.bossSnapshotZ;
          const midX = (wafer.x + bx) * 0.5 + wafer.vx * 0.08;
          const midZ = (wafer.z + bz) * 0.5 + wafer.vz * 0.08;
          fillFloorArcRibbon(wafer.x, wafer.z, midX, midZ, bx, bz, 0.042, 0.22);
          arcMat.uniforms.uOpacity.value = 0.55 + 0.30 * Math.sin(elapsedTime * 22.0);
        } else {
          arcLine.visible = false;
        }

        // Instanced Prismatic Refraction Shards + Volumetric Laser-Dart Wake Streaks!
        let shardCount = 0;
        for (let i = 0; i < wafer.shards.length && shardCount < MAX_SHARDS; i++) {
          const s = wafer.shards[i];
          if (s.age >= s.maxAge) continue;
          const fade = 1 - clamp(s.age / s.maxAge, 0, 1);
          _pos.set(s.x, s.y, s.z);
          _euler.set(0, s.yaw, elapsedTime * 14.0 + i);
          _quat.setFromEuler(_euler);
          const sc = 0.85 + 0.45 * fade;
          _scale.set(sc, sc, sc * 1.28);
          _mat4.compose(_pos, _quat, _scale);
          shardInst.setMatrixAt(shardCount, _mat4);

          _euler.set(0, s.yaw, 0);
          _quat.setFromEuler(_euler);
          _scale.set(0.85 + 0.4 * fade, 1, 0.65 + 0.8 * fade);
          _mat4.compose(_pos, _quat, _scale);
          shardTrailInst.setMatrixAt(shardCount, _mat4);
          shardCount++;
        }
        shardInst.count = shardCount;
        shardTrailInst.count = shardCount;
        if (shardCount > 0) {
          shardInst.instanceMatrix.needsUpdate = true;
          shardTrailInst.instanceMatrix.needsUpdate = true;
        }
      } else if (isWindup) {
        // Side-Arm Keynote Hoist synced to @23 boss-anim.js 'p1_wafer_discus' pose!
        const p = windupPreview ? windupPreview.progress : clamp((boss?.activeAttack?.stageElapsed ?? boss?.stateTime ?? 0) / CONFIG.windupSec, 0, 1);
        const bx = windupPreview ? windupPreview.bossX : getBossX(boss);
        const bz = windupPreview ? windupPreview.bossZ : getBossZ(boss);
        const byaw = windupPreview ? windupPreview.yaw : getBossYaw(boss);
        const cSign = windupPreview ? windupPreview.curveSign : 0;
        const aDist = windupPreview ? windupPreview.apexDist : 12.0;

        const fwd = forwardFromYaw(byaw);
        const right = rightFromYaw(byaw);
        // Right arm coils wide to the right & slightly back before snapping side-arm forward!
        const handX = bx + right.x * lerp(0.65, 1.05, p) + fwd.x * lerp(0.25, -0.45, p);
        const handZ = bz + right.z * lerp(0.65, 1.05, p) + fwd.z * lerp(0.25, -0.45, p);
        const handY = lerp(1.32, 1.54, Math.sin(p * Math.PI * 0.5));

        waferMesh.visible = true;
        waferMesh.position.set(handX, handY, handZ);
        waferMesh.rotation.set(lerp(0.45, 0.08, p), elapsedTime * 14.0, -cSign * 0.22);
        waferMesh.scale.setScalar(lerp(0.42, 1.02, clamp(p * 1.6, 0, 1)));
        waferMat.uniforms.uSpin.value = elapsedTime * 14.0;
        waferMat.uniforms.uStallCharge.value = p > 0.72 ? (p - 0.72) * 3.0 : 0.0;
        waferMat.uniforms.uFractured.value = 0.0;
        waferMat.uniforms.uOpacity.value = clamp(p * 3.2, 0, 1);

        // Curved floor lithography preview ribbon showing Left / Straight / Right throw curve!
        arcLine.visible = true;
        arcMat.uniforms.uColor.value.setHex(0xe6b84c);
        arcMat.uniforms.uOpacity.value = 0.35 + 0.50 * p;
        const clampedApex = clampToArenaXZ(bx + fwd.x * aDist, bz + fwd.z * aDist);
        const bow = cSign * CONFIG.curveLateralOffsetMax * clamp(aDist / 12.0, 0.45, 1.15);
        const ctrlX = (bx + clampedApex.x) * 0.5 + right.x * bow;
        const ctrlZ = (bz + clampedApex.z) * 0.5 + right.z * bow;
        fillFloorArcRibbon(bx + fwd.x * 0.8, bz + fwd.z * 0.8, ctrlX, ctrlZ, clampedApex.x, clampedApex.z, 0.036, 0.30);

        trailMesh.visible = false;
        guideMesh.visible = false;
        euvBeamMesh.visible = false;
        shardInst.count = 0;
        shardTrailInst.count = 0;
      } else {
        waferMesh.visible = false;
        trailMesh.visible = false;
        guideMesh.visible = false;
        euvBeamMesh.visible = false;
        arcLine.visible = false;
        shardInst.count = 0;
        shardTrailInst.count = 0;
      }

      // Step pooled sparks
      let activeSparks = 0;
      for (let i = 0; i < MAX_SPARKS; i++) {
        const sp = sparks[i];
        if (!sp.alive) continue;
        sp.age += step;
        if (sp.age >= sp.maxAge) {
          sp.alive = false;
          continue;
        }
        sp.vy -= 14.0 * step;
        sp.x += sp.vx * step;
        sp.y = Math.max(0.05, sp.y + sp.vy * step);
        sp.z += sp.vz * step;
        const life = 1 - sp.age / sp.maxAge;
        _pos.set(sp.x, sp.y, sp.z);
        _euler.set(0, Math.atan2(sp.vx, sp.vz), 0);
        _quat.setFromEuler(_euler);
        _scale.set(sp.scale * life, sp.scale * life, sp.scale * (0.6 + life));
        _mat4.compose(_pos, _quat, _scale);
        sparkInst.setMatrixAt(activeSparks++, _mat4);
      }
      sparkInst.count = activeSparks;
      if (activeSparks > 0) sparkInst.instanceMatrix.needsUpdate = true;

      if (catchRingTimer > 0) {
        catchRingTimer = Math.max(0, catchRingTimer - step);
        const u = 1 - catchRingTimer / 0.44;
        catchRingMesh.scale.setScalar(1.0 + u * 3.5);
        catchRingMat.opacity = (1 - u) * 0.92;
        if (catchRingTimer <= 0) catchRingMesh.visible = false;
      }
    },

    dispose() {
      if (lastWaferId && vfxCtx?.unmarkEntityHandled) {
        vfxCtx.unmarkEntityHandled(lastWaferId);
      }
      if (group.parent) group.parent.remove(group);
      waferGeom.dispose();
      waferMat.dispose();
      haloGeom.dispose();
      haloMat.dispose();
      trailGeom.dispose();
      trailMat.dispose();
      shardGeom.dispose();
      shardMat.dispose();
      shardTrailGeom.dispose();
      shardTrailMat.dispose();
      guideGeom.dispose();
      guideMat.dispose();
      arcGeom.dispose();
      arcMat.dispose();
      sparkGeom.dispose();
      sparkMat.dispose();
      catchRingGeom.dispose();
      catchRingMat.dispose();
      euvGeom.dispose();
      euvMat.dispose();
    },
  };
}
