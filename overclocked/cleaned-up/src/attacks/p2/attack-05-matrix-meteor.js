/**
 * Phase 2 Attack 05: MATRIX-CORE METEOR RAIN
 * Owner: Session 43 (@attacks2)
 * Slot: OVERCLOCK_TAP / slot6_tap (R / LB Tap) | legacy ATTACK_SLOTS.AREA_TAP
 *
 * PURE HEADLESS-SAFE NATIVE ES MODULE (.js) — ZERO top-level Three.js or DOM imports!
 * Runs identically in Node 24 headless balance sims AND 1920x1080 WebGL2 browser renderer.
 * Zero real-world vendor trademarks (100% Verdant Silicon / Matrix-Core / KeyPulse satire).
 *
 * DESIGN & REVERSE-SOULSLIKE IDENTITY (Synced to notes/soulslike-combat-spec.md):
 * Mercer, Overclocked Singularity flares all 6 liquid-cooled GPU radiator wings into an
 * orbital crown beneath the retracted Prism Penthouse skylight, firing 6 upward tractor
 * beams into a holographic 4x4 Skylight Matrix Gate and unleashing Verdant Silicon's
 * FP4 Matrix-Core Bombardment:
 *
 *  MODE A — MATRIX BROADCAST (Neutral / Standard Tap):
 *   - Wave 1 (Row-Major Pursuit, 5 dice, 0.16s stagger): predictive lead-line along target
 *     velocity vector — cuts off Espresso Flask heal retreats & exceeds 0.40s roll i-frames.
 *   - Wave 2 (Transpose Chevron Cage, 6 dice, 0.12s stagger): re-anchors to target's live
 *     post-Wave-1 flank with full 0.56s visible floor reticles; dice embed diagonally into
 *     the obsidian marble floor inside glowing craters.
 *   - Wave 3 (V-9000 Apex Accumulator Die, DELIBERATE 0.90s delayed drop!): colossal golden-
 *     emerald master die catches early panic-rolls (1.25x Roll-Catch!), unleashes a 4-way
 *     orthogonal Matrix Shock-Cross across the floor, and triggers a +0.50s Resonant Chain-
 *     Pulse across every embedded Wave 1/2 cube via crackling 3D optical-fiber conduits!
 *
 *  MODE B — SYSTOLIC 4x4 CASCADE (Steer Forward OR Boss Overclock/Heat >= 60%):
 *   - Ripples a geometric 4x4 systolic matrix diagonally across the arena (wave = row + col,
 *     0.175s clock tick) with guaranteed readable moving diagonal safe corridors, capped by
 *     an Apex Accumulator drop on the final clock beat!
 *
 * FAIR COUNTERPLAY (ZERO SINGLE-MOVE CHEESE, ZERO INPUT READING):
 *  - 0.56s unmistakable wing-flare + 6 skylight tractor beams + audio swell.
 *  - 3.25m inner sanctuary dead-zone right beneath Mercer's wings during Waves 1-2: brave or
 *    WorkLink-learned employees can sprint INSIDE to punish cast/recovery (breaking Mercer's
 *    poise during windup cancels the un-launched sky matrix cleanly!).
 *  - Every meteor publishes fair visible floor-reticle telemetry (x, z, radius, impactIn)
 *    before impact so human-like AI reacts ONLY to visible cues.
 *  - Cumulative per-cast damage budget cap prevents unfair 100-to-0 overlap deletion.
 *  - Waves 2-3 & embedded resonance persist independently after Mercer's 0.82s recovery so
 *    Mercer can move & layer melee/grab pressure like a true AAA soulslike boss!
 */

import {
  DAMAGE_TYPE,
  HITBOX_SHAPE,
  TELEGRAPH_SHAPE,
} from '../../contracts/constants.js';

// ============================================================================
// 1. TUNABLE BALANCE & FRAME-DATA SPEC (Synced 1:1 to notes/soulslike-combat-spec.md)
// ============================================================================

export const MATRIX_METEOR_TUNING = {
  // Damage: every cube that is drawn hits now (before, three did, plus nine unseen circles). Per cast it adds up to the same.
  // The whole shower runs on one clock, this much faster than the seconds below say. At this pace the first cube
  // lands 0.76 s after the button and the golden one at 1.9 s, which is the rhythm the fight is tuned for.
  clockRate: 1.5,

  // Core cast frame data — Spec Archetype 3 (Multi-Beat / Stamina Shred)
  windupSec: 0.56,                  // Spec band: 0.45-0.60s
  activeSec: 0.34,                  // Command release snap while waves cascade independently
  recoverySec: 0.82,                // Spec band: 0.78-1.00s (fair rush-in punish opening!)
  cooldownSec: 7.5,
  heatCost: 22,                     // Anti-spam thermal budget
  overclockGain: 10,
  overclockThresholdForSystolic: 60,// Boss Overclock/Heat >= 60% auto-empowers Systolic 4x4

  // Spatial bounds & fair counterplay
  arenaSafeRadius: 16.4,            // Clamp meteor drops inside clean R=18m Penthouse arena
  innerDeadzoneRadius: 3.25,        // Fair rush-in sanctuary beneath Mercer's wings
  skylightSpawnY: 26.5,             // Drops from emerald storm sky through retracted Y=14m skylight
  skylightGateY: 13.6,

  // Wave 1: Row-Major Pursuit (5 dice, 0.16s stagger -> 0.64s span > 0.40s light-roll i-frames)
  wave1Count: 5,
  wave1StartOffset: 0.0,
  wave1StaggerSec: 0.16,
  wave1TelegraphSec: 0.58,
  wave1Radius: 2.05,
  wave1Damage: 24,                  // Spec Multi-Beat band: 38-55/hit
  wave1PoiseDamage: 22,
  wave1StaminaDamage: 24,           // Spec: 24/hit guard drain
  wave1Knockback: 4.5,
  wave1LeadSec: 0.42,

  // Wave 2: Transpose Chevron Flanking Cage (6 dice, 0.12s stagger)
  wave2Count: 6,
  wave2StartOffset: 0.68,
  wave2StaggerSec: 0.12,
  wave2TelegraphSec: 0.56,
  wave2Radius: 1.88,
  wave2Damage: 23,
  wave2PoiseDamage: 20,
  wave2StaminaDamage: 24,
  wave2Knockback: 4.2,

  // Systolic 4x4 Array Mode (Forward Steer OR Overclock >= 60%)
  systolicGridDim: 4,
  systolicSpacing: 4.35,
  systolicDiagonalStaggerSec: 0.175,
  systolicTelegraphSec: 0.66,
  systolicRadius: 1.85,
  systolicDamage: 24,
  systolicPoiseDamage: 22,
  systolicStaminaDamage: 24,
  systolicKnockback: 4.4,

  // Wave 3: V-9000 Apex Accumulator Die (Deliberate 0.90s delayed soulslike Roll-Catcher!)
  accumulatorStartOffsetBroadcast: 1.44,
  accumulatorStartOffsetSystolic: 1.36,
  accumulatorTelegraphSec: 0.90,    // Catches early panic-rolls cleanly!
  accumulatorSnapWindowSec: 0.10,   // Spec 0.10s white-gold specular release glint
  accumulatorRadius: 3.35,
  accumulatorDamage: 46,            // Spec Delayed Heavy band: 95-130 (1.25x RC = 122!)
  accumulatorRollCatchMult: 1.25,
  accumulatorPoiseDamage: 52,
  accumulatorStaminaDamage: 55,     // Guard-breaks turtles!
  accumulatorKnockback: 8.5,

  // 4-Way Orthogonal Matrix Shock-Cross (+ pattern erupting on Accumulator impact)
  crossArmLength: 11.2,
  crossArmWidth: 1.35,
  crossTravelSpeed: 23.0,
  crossDamage: 20,
  crossPoiseDamage: 18,
  crossStaminaDamage: 24,
  crossKnockback: 4.8,

  // Embedded Cube Resonant Chain-Detonation (+0.50s after Accumulator > 0.40s Light-Roll i-frames!)
  chainChargeSec: 0.50,
  chainRadius: 1.72,
  chainDamage: 16,
  chainPoiseDamage: 16,
  chainStaminaDamage: 22,
  chainKnockback: 3.6,
  cubeDissolveSec: 0.55,

  // Anti-blender fairness guard & per-cast cumulative damage budget (Spec: ~150-165 max vs 280-440 HP)
  multiHitWindowSec: 0.34,
  multiHitScale: 0.60,
  maxDamagePerCast: 165,

  // Canonical SFX IDs (aligned with src/audio/boss-sfx-layers.js & notes/audio-budget.md)
  sfxCast: 'boss_telegraph_heavy',
  sfxMeteorFall: 'p2_05_matrix_fall',
  sfxMeteorImpact: 'p2_05_matrix_impact',
  sfxAccumulatorImpact: 'boss_hit_heavy',
  sfxChainPop: 'boss_hitstop_crunch',
  sfxMarbleCrack: 'env_marble_crack',
};

// ============================================================================
// 2. PURE DETERMINISTIC MATH & CROSS-ENGINE CONTEXT ADAPTER (ZERO DOM/THREE)
// ============================================================================

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function hypot2(x, z) {
  return Math.sqrt(x * x + z * z);
}

function createFallbackRng(seed = 4305) {
  let s = (seed >>> 0) || 0x9e3779b9;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clampToArena(x, z, maxR = MATRIX_METEOR_TUNING.arenaSafeRadius) {
  const r = hypot2(x, z);
  if (r <= maxR || r < 1e-6) return { x, z };
  const s = maxR / r;
  return { x: x * s, z: z * s };
}

function enforceInnerDeadzone(x, z, bossX, bossZ, minR = MATRIX_METEOR_TUNING.innerDeadzoneRadius) {
  const dx = x - bossX;
  const dz = z - bossZ;
  const d = hypot2(dx, dz);
  if (d >= minR) return clampToArena(x, z);
  let nx = 0;
  let nz = 1;
  if (d > 1e-4) {
    nx = dx / d;
    nz = dz / d;
  } else {
    const br = hypot2(bossX, bossZ);
    if (br > 0.2) {
      nx = -bossX / br;
      nz = -bossZ / br;
    }
  }
  return clampToArena(bossX + nx * (minR + 0.35), bossZ + nz * (minR + 0.35));
}

function getForwardFromYaw(yaw) {
  return { x: Math.sin(yaw), z: Math.cos(yaw) };
}

function getRightFromYaw(yaw) {
  // Right-handed Y-up (forward x up): at yaw=0 (+Z forward), right is -X!
  return { x: -Math.cos(yaw), z: Math.sin(yaw) };
}

function readEntityPos(ent, fallbackX = 0, fallbackZ = 0) {
  if (!ent) return { x: fallbackX, z: fallbackZ };
  const x = Number(ent.pos?.x ?? ent.x ?? fallbackX);
  const z = Number(ent.pos?.z ?? ent.z ?? fallbackZ);
  return { x: Number.isFinite(x) ? x : fallbackX, z: Number.isFinite(z) ? z : fallbackZ };
}

function readEntityVel(ent) {
  if (!ent) return { vx: 0, vz: 0 };
  const vx = Number(ent.vel?.x ?? ent.vx ?? 0);
  const vz = Number(ent.vel?.z ?? ent.vz ?? 0);
  return { vx: Number.isFinite(vx) ? vx : 0, vz: Number.isFinite(vz) ? vz : 0 };
}

function readEntityYaw(ent, fallback = 0) {
  if (!ent) return fallback;
  const y = Number(ent.facingYaw ?? ent.yaw ?? fallback);
  return Number.isFinite(y) ? y : fallback;
}

function isTargetHealing(target) {
  if (!target) return false;
  if (target.isHealing) return true;
  const st = String(target.actionState || target.state || '').toUpperCase();
  return st === 'HEALING' || st === 'HEAL' || st === 'HEAL_RETREAT';
}

function isTargetInRollRecovery(target) {
  if (!target) return false;
  const st = String(target.actionState || target.state || '').toUpperCase();
  return (st === 'DODGE_ROLL' || st === 'ROLL') && !target.isInvulnerable;
}

/**
 * Normalize contexts from BOTH src/contracts/attack.js (@11/@38) AND src/boss/boss-controller.js (@19)
 * so this attack executes identically under every engine, test harness, and headless balance sim.
 */
function normalizeSimContext(rawCtx, dtOverride = null, bossOverride = null, worldOverride = null) {
  const ctx = rawCtx || {};
  const boss = bossOverride || ctx.boss || null;
  const world = worldOverride || ctx.world || null;
  const target = ctx.target || world?.target || world?.employee || null;
  const rand =
    typeof ctx.rand === 'function'
      ? ctx.rand
      : typeof ctx.rng === 'function'
        ? ctx.rng
        : typeof ctx.rng?.next === 'function'
          ? () => ctx.rng.next()
          : null;

  const scratch = ctx.scratch || ctx.custom || ctx;
  const dt = Number(dtOverride ?? ctx.dt ?? (1 / 60));

  return {
    raw: ctx,
    boss,
    target,
    world,
    scratch,
    dt: Number.isFinite(dt) && dt >= 0 ? dt : (1 / 60),
    elapsed: Number(ctx.elapsed ?? boss?.stateTime ?? 0),
    tick: ctx.tick,
    input: ctx.input || world?.input || null,
    rand,
    emitSfx: (id, opts) => {
      if (typeof ctx.emitSfx === 'function') ctx.emitSfx(id, opts);
      else if (typeof ctx.emit === 'function') ctx.emit('audio:sfx', { id, ...(opts || {}) });
      else if (typeof boss?._emit === 'function') boss._emit('audio:sfx', { id, ...(opts || {}) });
    },
    emitVfx: (kind, payload) => {
      if (typeof ctx.emitVfx === 'function') ctx.emitVfx(kind, payload);
      else if (typeof ctx.emit === 'function') ctx.emit('fx:vfx:burst', { kind, ...(payload || {}) });
      else if (typeof boss?._emit === 'function') boss._emit('fx:vfx:burst', { kind, ...(payload || {}) });
    },
    spawnTelegraph: (spec) => {
      if (typeof ctx.spawnTelegraph === 'function') return ctx.spawnTelegraph(spec);
      if (typeof ctx.publishAiTelegraph === 'function') return ctx.publishAiTelegraph(spec);
      if (typeof ctx.emit === 'function') ctx.emit('world:telegraph:spawn', spec);
      return null;
    },
    spawnHitbox: (spec) => {
      if (typeof ctx.spawnHitbox === 'function') {
        ctx.spawnHitbox(spec);
      } else if (typeof ctx.emit === 'function') {
        ctx.emit('boss:hitbox_spawn', spec);
      } else if (typeof boss?._emit === 'function') {
        boss._emit('boss:hitbox_spawn', spec);
      }
    },
    spawnHazard: (spec) => {
      if (typeof ctx.spawnHazard === 'function') return ctx.spawnHazard(spec);
      if (typeof boss?._registerHazard === 'function') return boss._registerHazard(spec);
      return null;
    },
    wreckProps: (x, z, radius, force) => {
      if (typeof ctx.wreckPropsInRadius === 'function') ctx.wreckPropsInRadius(x, z, radius, force);
      else if (typeof ctx.impulseProps === 'function') ctx.impulseProps(x, z, radius, force);
      else if (typeof ctx.emit === 'function') ctx.emit('arena:impact', { x, y: 0, z, radius, power: force });
    },
    addCameraTrauma: (amount, fovKick = 0) => {
      if (typeof ctx.addCameraTrauma === 'function') ctx.addCameraTrauma(amount, fovKick);
      else if (typeof ctx.emit === 'function') ctx.emit('fx:camera:trauma', { amount, fovKick });
    },
    setPoseHint: (pose) => {
      if (typeof ctx.setPoseHint === 'function') ctx.setPoseHint(pose);
      else if (boss) boss.poseHint = pose;
    },
    requestBroadcastShot: (shotType) => {
      if (typeof ctx.requestBroadcastShot === 'function') ctx.requestBroadcastShot(shotType);
    },
    applyBossImpulse: (vx, vz, spin = 0) => {
      if (typeof ctx.applyBossImpulse === 'function') ctx.applyBossImpulse(vx, vz, spin);
      else if (boss?.vel) {
        boss.vel.x += vx;
        boss.vel.z += vz;
      } else if (boss && typeof boss.vx === 'number') {
        boss.vx += vx;
        boss.vz += vz;
      }
    },
  };
}

// ============================================================================
// 3. PURE SIMULATION STATE MACHINE (MATRIX BROADCAST & SYSTOLIC 4x4 CASCADE)
// ============================================================================

let _nextInstanceSeq = 1;

// Active live state buffer so browser VFX host can always find active meteor showers cleanly
// even across decoupled sim/render boundaries; pruned automatically on finish!
const _liveRainStates = [];

function registerLiveRainState(rainState) {
  // Prune finished instances first
  for (let i = _liveRainStates.length - 1; i >= 0; i--) {
    if (_liveRainStates[i].finished) _liveRainStates.splice(i, 1);
  }
  _liveRainStates.push(rainState);
  if (_liveRainStates.length > 3) _liveRainStates.shift();
}

/**
 * Build the complete deterministic meteor schedule for an invocation.
 * Returns a pure-JS state object readable by sim, AI telemetry, and Three.js visuals.
 */
export function createMatrixRainState(rawCtx, opts = {}) {
  const T = MATRIX_METEOR_TUNING;
  const ctx = normalizeSimContext(rawCtx);
  const boss = ctx.boss;
  const target = ctx.target;
  const rand = ctx.rand || createFallbackRng(opts.seed ?? 4305);

  const bPos = readEntityPos(boss, 0, -4.5);
  const bossX = bPos.x;
  const bossZ = bPos.z;
  const bossYaw = readEntityYaw(boss, 0);

  const hasTarget = Boolean(target);
  const tPos = hasTarget
    ? readEntityPos(target, 0, 7.5)
    : { x: bossX + Math.sin(bossYaw) * 8.5, z: bossZ + Math.cos(bossYaw) * 8.5 };
  const tx = tPos.x;
  const tz = tPos.z;
  const { vx: tvx, vz: tvz } = readEntityVel(target);
  const targetHealing = isTargetHealing(target);

  // Boss-to-Target horizontal basis
  let toX = tx - bossX;
  let toZ = tz - bossZ;
  const toDist = hypot2(toX, toZ);
  if (toDist > 0.25) {
    toX /= toDist;
    toZ /= toDist;
  } else {
    const f = getForwardFromYaw(bossYaw);
    toX = f.x;
    toZ = f.z;
  }
  const aimYaw = Math.atan2(toX, toZ);

  // Mode selection: Forward steer, Boss Overclock/Heat >= 60%, OR Singularity Resonance >= Tier 3
  // automatically empowers into SYSTOLIC 4x4 CASCADE!
  const moveX = Number(ctx.input?.moveX ?? opts.moveX ?? 0);
  const moveZ = Number(ctx.input?.moveZ ?? ctx.input?.moveY ?? opts.moveZ ?? 0);
  const bossOverclock = Number(boss?.overclock ?? boss?.heat ?? 0);
  const resonanceTier = Number(boss?.resonanceTier ?? rawCtx?.resonanceTier ?? 0);
  const forwardSteer = moveZ > 0.45;
  const isSystolic = Boolean(
    opts.forceSystolic ||
    forwardSteer ||
    bossOverclock >= T.overclockThresholdForSystolic ||
    resonanceTier >= 3
  );

  // Subtle lateral steer bias from Boss movement input (lets skilled players herd targets!)
  const steerYawOffset = clamp(moveX, -1, 1) * 0.34;
  const matrixYaw = aimYaw + steerYawOffset;

  const instanceId = `matrix_rain_${_nextInstanceSeq++}`;
  const meteors = [];
  let meteorSeq = 0;

  const addMeteor = (cfg) => {
    const idx = meteorSeq++;
    const tiltAxis = rand() * Math.PI * 2;
    const tiltAngle = cfg.isAccumulator ? 0.14 : (0.24 + rand() * 0.34);
    const spinYaw = rand() * Math.PI * 2;
    const skyOffsetX = (rand() - 0.5) * 3.2 - Math.sin(matrixYaw) * 2.2;
    const skyOffsetZ = (rand() - 0.5) * 3.2 - Math.cos(matrixYaw) * 2.2;

    meteors.push({
      id: `${instanceId}_m${idx}`,
      index: idx,
      wave: cfg.wave,                 // 1 | 2 | 3 (accumulator)
      gridRow: cfg.gridRow ?? 0,
      gridCol: cfg.gridCol ?? 0,
      isAccumulator: Boolean(cfg.isAccumulator),
      x: cfg.x,
      z: cfg.z,
      skyX: cfg.x + skyOffsetX,
      skyZ: cfg.z + skyOffsetZ,
      skyY: T.skylightSpawnY + (cfg.isAccumulator ? 6.0 : rand() * 4.0),
      y: T.skylightSpawnY + 6.0,
      radius: cfg.radius,
      damage: cfg.damage,
      poiseDamage: cfg.poiseDamage,
      staminaDamage: cfg.staminaDamage,
      knockback: cfg.knockback,
      lockTime: cfg.lockTime,
      telegraphSec: cfg.telegraphSec,
      impactTime: cfg.lockTime + cfg.telegraphSec,
      stage: 'SCHEDULED',             // 'SCHEDULED' | 'FALLING' | 'EMBEDDED' | 'CHAIN_CHARGING' | 'DETONATED' | 'DISSOLVED'
      progress: 0,
      snapFlash: 0,
      embeddedAge: 0,
      chainChargeProgress: 0,
      dissolveProgress: 0,
      telegraphId: null,
      tiltAxis,
      tiltAngle,
      spinYaw,
      spinRate: (cfg.isAccumulator ? 1.4 : 2.6 + rand() * 2.4) * (rand() < 0.5 ? 1 : -1),
      scale: cfg.isAccumulator ? 2.15 : (0.94 + rand() * 0.22),
    });
  };

  const releaseTime = T.windupSec;

  if (!isSystolic) {
    // ------------------------------------------------------------------
    // MODE A: MATRIX BROADCAST (3-Wave Pursuit + Transpose Cage + Apex Die)
    // ------------------------------------------------------------------
    const speed = hypot2(tvx, tvz);
    let leadDirX = toX;
    let leadDirZ = toZ;
    if (speed > 0.8 && !targetHealing) {
      leadDirX = tvx / speed;
      leadDirZ = tvz / speed;
    }
    const leadPerpX = -leadDirZ;
    const leadPerpZ = leadDirX;
    const leadScale = targetHealing ? 0.55 : clamp(speed * T.wave1LeadSec, 1.4, 3.8);

    for (let i = 0; i < T.wave1Count; i++) {
      const along = (i - 0.8) * (targetHealing ? 1.35 : 1.75) + (i === 0 ? 0 : leadScale * 0.35);
      const side = (i % 2 === 0 ? 1 : -1) * (i === 0 ? 0.0 : 0.75 + (rand() - 0.5) * 0.35);
      const pos = enforceInnerDeadzone(
        tx + leadDirX * along + leadPerpX * side,
        tz + leadDirZ * along + leadPerpZ * side,
        bossX,
        bossZ
      );

      addMeteor({
        wave: 1,
        gridRow: 0,
        gridCol: i,
        x: pos.x,
        z: pos.z,
        radius: T.wave1Radius,
        damage: T.wave1Damage,
        poiseDamage: T.wave1PoiseDamage,
        staminaDamage: T.wave1StaminaDamage,
        knockback: T.wave1Knockback,
        lockTime: releaseTime + T.wave1StartOffset + i * T.wave1StaggerSec,
        telegraphSec: T.wave1TelegraphSec,
      });
    }

    const chevronOffsets = [
      { fwd: 0.8, side: -3.2 },
      { fwd: 0.8, side: 3.2 },
      { fwd: 3.3, side: -2.1 },
      { fwd: 3.3, side: 2.1 },
      { fwd: -2.2, side: -2.5 },
      { fwd: -2.2, side: 2.5 },
    ];
    const mf = getForwardFromYaw(matrixYaw);
    const mr = getRightFromYaw(matrixYaw);

    for (let i = 0; i < T.wave2Count; i++) {
      const off = chevronOffsets[i % chevronOffsets.length];
      const pos = enforceInnerDeadzone(
        tx + mf.x * off.fwd + mr.x * off.side,
        tz + mf.z * off.fwd + mr.z * off.side,
        bossX,
        bossZ
      );

      addMeteor({
        wave: 2,
        gridRow: 1 + Math.floor(i / 2),
        gridCol: i % 2,
        x: pos.x,
        z: pos.z,
        radius: T.wave2Radius,
        damage: T.wave2Damage,
        poiseDamage: T.wave2PoiseDamage,
        staminaDamage: T.wave2StaminaDamage,
        knockback: T.wave2Knockback,
        lockTime: releaseTime + T.wave2StartOffset + i * T.wave2StaggerSec,
        telegraphSec: T.wave2TelegraphSec,
      });
    }

    const accPos = clampToArena(tx + leadDirX * 1.1, tz + leadDirZ * 1.1, T.arenaSafeRadius - 1.5);
    addMeteor({
      wave: 3,
      gridRow: 3,
      gridCol: 3,
      isAccumulator: true,
      x: accPos.x,
      z: accPos.z,
      radius: T.accumulatorRadius,
      damage: T.accumulatorDamage,
      poiseDamage: T.accumulatorPoiseDamage,
      staminaDamage: T.accumulatorStaminaDamage,
      knockback: T.accumulatorKnockback,
      lockTime: releaseTime + T.accumulatorStartOffsetBroadcast,
      telegraphSec: T.accumulatorTelegraphSec,
    });
  } else {
    // ------------------------------------------------------------------
    // MODE B: SYSTOLIC 4x4 MATRIX CASCADE (Forward Steer / Overclock >= 60%)
    // ------------------------------------------------------------------
    const dim = T.systolicGridDim;
    const spacing = T.systolicSpacing;
    const halfSpan = ((dim - 1) * spacing) * 0.5;
    const mf = getForwardFromYaw(matrixYaw);
    const mr = getRightFromYaw(matrixYaw);

    const gridCenter = clampToArena(
      bossX * 0.25 + tx * 0.75,
      bossZ * 0.25 + tz * 0.75,
      5.2
    );

    const safeCellA = 1 + Math.floor(rand() * 2);
    const safeCellB = 1 + Math.floor(rand() * 2);

    for (let r = 0; r < dim; r++) {
      for (let c = 0; c < dim; c++) {
        if ((r === 1 && c === safeCellA) || (r === 2 && c === safeCellB)) continue;

        const localFwd = r * spacing - halfSpan;
        const localSide = c * spacing - halfSpan;
        const pos = enforceInnerDeadzone(
          gridCenter.x + mf.x * localFwd + mr.x * localSide,
          gridCenter.z + mf.z * localFwd + mr.z * localSide,
          bossX,
          bossZ,
          T.innerDeadzoneRadius * 0.92
        );

        const diagIdx = r + c; // 0..6 systolic clock wave!
        addMeteor({
          wave: diagIdx < 3 ? 1 : 2,
          gridRow: r,
          gridCol: c,
          x: pos.x,
          z: pos.z,
          radius: T.systolicRadius,
          damage: T.systolicDamage,
          poiseDamage: T.systolicPoiseDamage,
          staminaDamage: T.systolicStaminaDamage,
          knockback: T.systolicKnockback,
          lockTime: releaseTime + diagIdx * T.systolicDiagonalStaggerSec,
          telegraphSec: T.systolicTelegraphSec,
        });
      }
    }

    const accPos = clampToArena(tx, tz, T.arenaSafeRadius - 1.5);
    addMeteor({
      wave: 3,
      gridRow: 3,
      gridCol: 3,
      isAccumulator: true,
      x: accPos.x,
      z: accPos.z,
      radius: T.accumulatorRadius,
      damage: T.accumulatorDamage,
      poiseDamage: T.accumulatorPoiseDamage,
      staminaDamage: T.accumulatorStaminaDamage,
      knockback: T.accumulatorKnockback,
      lockTime: releaseTime + T.accumulatorStartOffsetSystolic,
      telegraphSec: T.accumulatorTelegraphSec,
    });
  }

  let maxImpact = releaseTime + 2.5;
  for (const m of meteors) {
    if (m.impactTime > maxImpact) maxImpact = m.impactTime;
  }
  const totalDurationSec = maxImpact + T.chainChargeSec + T.cubeDissolveSec + 0.35;

  return {
    id: instanceId,
    attackId: 'p2_matrix_meteor',
    mode: isSystolic ? 'systolic_4x4' : 'matrix_broadcast',
    isSystolic,
    elapsed: 0,
    castOrigin: { x: bossX, z: bossZ, yaw: bossYaw },
    matrixYaw,
    gateCenter: {
      x: clamp(bossX * 0.3 + tx * 0.7, -6, 6),
      y: T.skylightGateY,
      z: clamp(bossZ * 0.3 + tz * 0.7, -6, 6),
    },
    windupSec: T.windupSec,
    releaseTime,
    totalDurationSec,
    meteors,

    blasts: [],      // drawn blasts waiting to be handed to the engine
    blastIds: [],    // their ids there (the drawing below is ours, not the generic one)
    hitCtx: null,
    aimed: false,

    wave2Reanchored: false,
    accumulatorReanchored: false,
    castSfxFired: false,
    releaseFired: false,
    interrupted: false,

    accumulatorImpacted: false,
    accumulatorImpactTime: -1,
    accumulatorPos: { x: tx, z: tz },
    crossYaw: matrixYaw,
    crossActive: false,
    crossProgress: 0,
    crossHitFired: false,

    chainCharging: false,
    chainDetonated: false,
    chainLinks: [],

    lastTargetHitTime: -10,
    totalDamageDealt: 0,
    totalHitsLanded: 0,
    finished: false,
    masterHazardId: null,

    // Per-step events for sim tests + persistent visual queue drained by renderer!
    frameEvents: [],
    visualQueue: [],
  };
}

/**
 * Cancel an un-released Matrix Gate cleanly if Mercer is Staggered or Feints during windup!
 * Once meteors are already airborne (t >= releaseTime), physics carries them down naturally.
 */
export function cancelUnlaunchedMatrixRain(rainState, ctx) {
  if (!rainState || rainState.finished) return false;
  if (rainState.hitCtx) return false; // already let go: the cubes in the air keep falling
  rainState.interrupted = true;
  rainState.finished = true;
  const ev = {
    type: 'cast_interrupted',
    x: rainState.castOrigin.x,
    z: rainState.castOrigin.z,
  };
  rainState.frameEvents.push(ev);
  rainState.visualQueue.push(ev);
  if (ctx) {
    normalizeSimContext(ctx).emitVfx('matrix_cast_interrupted', ev);
  }
  return true;
}

/**
 * Pure visible floor-reticle telemetry for fair human-like employee AI (@51).
 * NEVER exposes un-locked future meteors — ONLY visible active cues!
 */
export function getVisibleTelegraphs(rainState) {
  if (!rainState || rainState.finished) return [];
  const zones = [];
  const T = MATRIX_METEOR_TUNING;
  const t = rainState.elapsed;

  if (t < rainState.releaseTime) {
    zones.push({
      id: `${rainState.id}_cast`,
      owner: 'boss',
      kind: 'cast_telegraph',
      shape: 'ring',
      x: rainState.castOrigin.x,
      z: rainState.castOrigin.z,
      innerRadius: T.innerDeadzoneRadius,
      radius: T.arenaSafeRadius,
      impactIn: Math.max(0.05, rainState.releaseTime + T.wave1TelegraphSec - t),
      isDelayed: true,
      safeInnerRadius: T.innerDeadzoneRadius,
      active: false,
    });
  }

  for (const m of rainState.meteors) {
    if (m.stage === 'FALLING') {
      zones.push({
        id: m.id,
        owner: 'boss',
        kind: m.isAccumulator ? 'matrix_accumulator' : 'matrix_meteor',
        shape: 'circle',
        x: m.x,
        z: m.z,
        radius: m.radius,
        impactIn: Math.max(0, m.impactTime - t),
        detonateAt: m.impactTime,
        isDelayed: m.isAccumulator,
        active: false,
      });
    } else if (m.stage === 'CHAIN_CHARGING') {
      const eta = Math.max(0, (rainState.accumulatorImpactTime + T.chainChargeSec) - t);
      zones.push({
        id: `${m.id}_chain`,
        owner: 'boss',
        kind: 'matrix_chain_pulse',
        shape: 'circle',
        x: m.x,
        z: m.z,
        radius: T.chainRadius,
        impactIn: eta,
        detonateAt: rainState.accumulatorImpactTime + T.chainChargeSec,
        isDelayed: false,
        active: false,
      });
    }
  }

  return zones;
}

function reanchorWave2ToTarget(state, ctx) {
  const target = ctx.target;
  if (!target || state.isSystolic) return;
  const bPos = readEntityPos(ctx.boss, state.castOrigin.x, state.castOrigin.z);
  const tPos = readEntityPos(target, state.accumulatorPos.x, state.accumulatorPos.z);
  const { vx: tvx, vz: tvz } = readEntityVel(target);

  let dirX = tPos.x - bPos.x;
  let dirZ = tPos.z - bPos.z;
  const d = hypot2(dirX, dirZ);
  if (d > 0.25) {
    dirX /= d;
    dirZ /= d;
  } else {
    dirX = Math.sin(state.matrixYaw);
    dirZ = Math.cos(state.matrixYaw);
  }
  const yaw = Math.atan2(dirX, dirZ);
  const mf = getForwardFromYaw(yaw);
  const mr = getRightFromYaw(yaw);
  const anchorX = tPos.x + clamp(tvx * 0.25, -2.2, 2.2);
  const anchorZ = tPos.z + clamp(tvz * 0.25, -2.2, 2.2);

  const offsets = [
    { fwd: 0.7, side: -3.0 },
    { fwd: 0.7, side: 3.0 },
    { fwd: 3.1, side: -1.9 },
    { fwd: 3.1, side: 1.9 },
    { fwd: -2.0, side: -2.3 },
    { fwd: -2.0, side: 2.3 },
  ];

  let k = 0;
  for (const m of state.meteors) {
    if (m.wave !== 2 || m.stage !== 'SCHEDULED') continue;
    const off = offsets[k % offsets.length];
    k++;
    const p = enforceInnerDeadzone(
      anchorX + mf.x * off.fwd + mr.x * off.side,
      anchorZ + mf.z * off.fwd + mr.z * off.side,
      bPos.x,
      bPos.z
    );
    const dx = m.skyX - m.x;
    const dz = m.skyZ - m.z;
    m.x = p.x;
    m.z = p.z;
    m.skyX = p.x + dx;
    m.skyZ = p.z + dz;
  }
}

function reanchorAccumulatorToTarget(state, ctx) {
  const target = ctx.target;
  if (!target) return;
  const T = MATRIX_METEOR_TUNING;
  const tPos = readEntityPos(target, state.accumulatorPos.x, state.accumulatorPos.z);
  const { vx: tvx, vz: tvz } = readEntityVel(target);

  const lead = isTargetHealing(target) ? 0.15 : 0.30;
  const p = clampToArena(
    tPos.x + clamp(tvx * lead, -2.0, 2.0),
    tPos.z + clamp(tvz * lead, -2.0, 2.0),
    T.arenaSafeRadius - 1.5
  );

  for (const m of state.meteors) {
    if (!m.isAccumulator || m.stage !== 'SCHEDULED') continue;
    const dx = m.skyX - m.x;
    const dz = m.skyZ - m.z;
    m.x = p.x;
    m.z = p.z;
    m.skyX = p.x + dx;
    m.skyZ = p.z + dz;
    state.accumulatorPos.x = p.x;
    state.accumulatorPos.z = p.z;
  }
}

function getScaledDamage(state, baseDmg, target, isAccumulator = false) {
  const T = MATRIX_METEOR_TUNING;
  let dmg = baseDmg;
  if (isAccumulator && isTargetInRollRecovery(target)) {
    dmg = Math.round(dmg * T.accumulatorRollCatchMult);
  }
  if (state.elapsed - state.lastTargetHitTime < T.multiHitWindowSec) {
    dmg = Math.round(dmg * T.multiHitScale);
  }
  // Enforce fair cumulative per-cast damage budget (no cheap single-cast 100-to-0 deletion!)
  const remainingBudget = Math.max(12, T.maxDamagePerCast - state.totalDamageDealt);
  if (dmg > remainingBudget) {
    dmg = Math.max(12, Math.round(remainingBudget));
  }
  return dmg;
}

/**
 * Hand a drawn blast to the engine: same spot, same moment, and the employee can see it coming.
 * `at` is on the shower's own clock; the hazard follows that clock, so picture and hit can't drift apart.
 */
function queueBlast(state, blast) {
  state.blasts.push(blast);
}

function flushBlasts(state) {
  const ctx = state.hitCtx; // the engine's context, known from the moment Jett lets go
  if (!ctx) return;
  while (state.blasts.length > 0) {
    const b = state.blasts.shift();
    if (b.box) { ctx.spawnHitbox(b.box); continue; }
    const rate = MATRIX_METEOR_TUNING.clockRate;
    const id = ctx.spawnHazard({
      kind: 'matrix_blast',
      visualTag: 'p2_matrix_meteor',
      x: b.x,
      z: b.z,
      radius: b.radius,
      damage: b.damage,
      poiseDamage: b.poiseDamage,
      detonateDelay: Math.max(0, (b.at - state.elapsed) / rate),
      duration: 0.12,
      tick(h, engine) {
        if (h.detonated) return;
        if (state.finished || (b.cube && b.cube.stage === 'DISSOLVED')) { h.expiresAt = -1; return; }
        if (b.cube) { h.x = b.cube.x; h.z = b.cube.z; }
        h.damage = getScaledDamage(state, b.damage, engine.empBrain?.state, b.isAccumulator);
        h.detonateAt = engine.simTime + Math.max(0, (b.at - state.elapsed) / rate);
        h.expiresAt = h.detonateAt + 0.12;
      },
    });
    if (id) state.blastIds.push(id);
  }
}

function pushEvent(state, ev) {
  state.frameEvents.push(ev);
  state.visualQueue.push(ev);
  if (state.visualQueue.length > 64) state.visualQueue.shift();
}

/**
 * Advance a MatrixRainInstance by `dt` seconds (60Hz fixed sim step).
 * Completely headless-safe & deterministic. Returns true while active, false when finished.
 */
export function stepMatrixRain(state, rawCtx, dt = 1 / 60) {
  if (!state || typeof state !== 'object' || state.finished || !Array.isArray(state.meteors)) {
    return false;
  }
  const T = MATRIX_METEOR_TUNING;
  const ctx = normalizeSimContext(rawCtx, dt);
  if (!Array.isArray(state.frameEvents)) state.frameEvents = [];
  if (!Array.isArray(state.visualQueue)) state.visualQueue = [];
  state.frameEvents.length = 0;

  const prevElapsed = state.elapsed;
  state.elapsed += ctx.dt;
  const t = state.elapsed;

  // 1. Cast Windup Start Cue (6 upward tractor beams + Skylight 4x4 Gate!)
  if (!state.castSfxFired) {
    state.castSfxFired = true;
    ctx.emitSfx(T.sfxCast, {
      pos: { x: state.castOrigin.x, y: 2.0, z: state.castOrigin.z },
      volume: 0.9,
      pitch: 1.05,
    });
    ctx.emitVfx('matrix_rain_cast_gate', {
      x: state.gateCenter.x,
      y: state.gateCenter.y,
      z: state.gateCenter.z,
      bossX: state.castOrigin.x,
      bossZ: state.castOrigin.z,
      isSystolic: state.isSystolic,
      duration: state.totalDurationSec,
    });
    ctx.requestBroadcastShot('skylight_wide_barrage');
    pushEvent(state, {
      type: 'cast_start',
      isSystolic: state.isSystolic,
      bossX: state.castOrigin.x,
      bossZ: state.castOrigin.z,
      gateX: state.gateCenter.x,
      gateY: state.gateCenter.y,
      gateZ: state.gateCenter.z,
    });
  }

  // 2. Boss Directional Steering during Windup (aim the systolic / chevron orientation!)
  if (t < state.releaseTime && ctx.input) {
    const moveX = clamp(Number(ctx.input.steerX || 0), -1, 1);
    if (Math.abs(moveX) > 0.08) {
      state.matrixYaw -= moveX * 0.95 * ctx.dt; // right makes the angle smaller
    }
  }

  // 3. Release Beat (windup -> active)
  if (!state.releaseFired && t >= state.releaseTime) {
    state.releaseFired = true;
    const bPos = readEntityPos(ctx.boss, state.castOrigin.x, state.castOrigin.z);
    ctx.addCameraTrauma(0.24, 3.0);
    ctx.emitVfx('matrix_rain_release', {
      x: bPos.x,
      y: 2.2,
      z: bPos.z,
      isSystolic: state.isSystolic,
    });
    pushEvent(state, { type: 'release', mode: state.mode, x: bPos.x, z: bPos.z });
  }

  // 4. Re-anchor Wave 2 right when Wave 2 begins locking (fair observable pursuit!)
  if (!state.wave2Reanchored && !state.isSystolic && t >= state.releaseTime + T.wave2StartOffset - 0.02) {
    state.wave2Reanchored = true;
    reanchorWave2ToTarget(state, ctx);
  }

  // 5. Re-anchor Wave 3 V-9000 Apex Accumulator right when its 0.90s telegraph begins!
  const accStart = state.releaseTime + (state.isSystolic ? T.accumulatorStartOffsetSystolic : T.accumulatorStartOffsetBroadcast);
  if (!state.accumulatorReanchored && t >= accStart - 0.02) {
    state.accumulatorReanchored = true;
    reanchorAccumulatorToTarget(state, ctx);
  }

  // 6. Step Every Meteor in the Matrix
  for (const m of state.meteors) {
    if (m.stage === 'SCHEDULED' && t >= m.lockTime) {
      m.stage = 'FALLING';
      m.progress = 0;
      m.y = m.skyY;

      queueBlast(state, {
        cube: m,
        x: m.x,
        z: m.z,
        radius: m.radius,
        damage: m.damage,
        poiseDamage: m.poiseDamage,
        isAccumulator: m.isAccumulator,
        at: m.impactTime,
      });
      m.telegraphId = ctx.spawnTelegraph({
        shape: TELEGRAPH_SHAPE.CIRCLE,
        x: m.x,
        z: m.z,
        radius: m.radius,
        duration: m.telegraphSec / T.clockRate,
        color: m.isAccumulator ? '#ffc845' : '#1aff7a',
        style: m.isAccumulator ? 'gold' : 'emerald',
        isDelayed: m.isAccumulator,
      });

      ctx.emitSfx(T.sfxMeteorFall, {
        pos: { x: m.x, y: 6.0, z: m.z },
        volume: m.isAccumulator ? 0.95 : 0.44,
        pitch: m.isAccumulator ? 0.72 : (0.94 + (m.index % 5) * 0.04),
        stepIndex: m.index % 7,
      });

      pushEvent(state, {
        type: m.isAccumulator ? 'accumulator_locked' : 'meteor_locked',
        id: m.id,
        x: m.x,
        z: m.z,
        radius: m.radius,
        telegraphSec: m.telegraphSec,
      });
    }

    if (m.stage === 'FALLING') {
      const p = clamp((t - m.lockTime) / m.telegraphSec, 0, 1);
      m.progress = p;

      const fallCurve = m.isAccumulator
        ? (p < 0.35 ? Math.pow(p / 0.35, 1.4) * 0.14 : 0.14 + Math.pow((p - 0.35) / 0.65, 2.75) * 0.86)
        : Math.pow(p, 2.35);

      m.y = m.skyY * (1 - fallCurve);
      m.spinYaw += m.spinRate * ctx.dt;

      const remaining = m.impactTime - t;
      m.snapFlash = remaining <= T.accumulatorSnapWindowSec
        ? clamp(1 - remaining / T.accumulatorSnapWindowSec, 0, 1)
        : 0;

      if (t >= m.impactTime) {
        m.stage = m.isAccumulator ? 'DETONATED' : 'EMBEDDED';
        m.progress = 1;
        m.y = 0;
        m.embeddedAge = 0;

        const scaledDmg = getScaledDamage(state, m.damage, ctx.target, m.isAccumulator);
        ctx.wreckProps(m.x, m.z, m.radius * 1.45, m.isAccumulator ? 26 : 11);

        ctx.emitSfx(m.isAccumulator ? T.sfxAccumulatorImpact : T.sfxMeteorImpact, {
          pos: { x: m.x, y: 0.4, z: m.z },
          volume: m.isAccumulator ? 1.0 : 0.70,
          pitch: m.isAccumulator ? 0.78 : (0.92 + (m.index % 4) * 0.05),
        });
        if (m.isAccumulator) {
          ctx.emitSfx(T.sfxMarbleCrack, {
            pos: { x: m.x, y: 0.1, z: m.z },
            volume: 0.9,
            pitch: 0.85,
          });
        }

        ctx.emitVfx(m.isAccumulator ? 'matrix_accumulator_impact' : 'matrix_meteor_impact', {
          x: m.x,
          y: 0.02,
          z: m.z,
          radius: m.radius,
          isAccumulator: m.isAccumulator,
          color: m.isAccumulator ? '#ffc845' : '#1aff7a',
          // The rig below draws ring, splinters, light and scorch for each one; fifteen more explosions on top of that in
          // two seconds were the flashing of this attack.
          internal: !m.isAccumulator,
        });

        ctx.addCameraTrauma(m.isAccumulator ? 0.68 : 0.16, m.isAccumulator ? 6.5 : 0.8);

        pushEvent(state, {
          type: m.isAccumulator ? 'accumulator_impact' : 'meteor_impact',
          id: m.id,
          x: m.x,
          z: m.z,
          radius: m.radius,
          damage: scaledDmg,
        });

        if (m.isAccumulator) {
          state.accumulatorImpacted = true;
          state.accumulatorImpactTime = t;
          state.accumulatorPos.x = m.x;
          state.accumulatorPos.z = m.z;
          state.crossYaw = state.matrixYaw;
          state.crossActive = true;
          state.crossProgress = 0;

          state.chainCharging = true;
          state.chainLinks.length = 0;
          for (const other of state.meteors) {
            if (!other.isAccumulator && other.stage === 'EMBEDDED') {
              other.stage = 'CHAIN_CHARGING';
              other.chainChargeProgress = 0;
              state.chainLinks.push({
                ax: m.x,
                az: m.z,
                bx: other.x,
                bz: other.z,
                intensity: 1.0,
              });
              ctx.spawnTelegraph({
                shape: TELEGRAPH_SHAPE.CIRCLE,
                x: other.x,
                z: other.z,
                radius: T.chainRadius,
                duration: T.chainChargeSec / T.clockRate,
                color: '#ffc845',
                style: 'gold',
              });
              // Those next to the employee he can see coming; the rest just go off where they lie.
              const near = ctx.target && hypot2(other.x - ctx.target.x, other.z - ctx.target.z) < 3.2;
              queueBlast(state, near ? {
                cube: other,
                x: other.x,
                z: other.z,
                radius: T.chainRadius,
                damage: T.chainDamage,
                poiseDamage: T.chainPoiseDamage,
                at: t + T.chainChargeSec,
              } : { box: {
                shape: HITBOX_SHAPE.CYLINDER,
                x: other.x,
                z: other.z,
                radius: T.chainRadius,
                damage: T.chainDamage,
                poiseDamage: T.chainPoiseDamage,
                hitDelaySec: T.chainChargeSec / T.clockRate,
                durationSec: 0.12,
              } });
            }
          }

          for (let arm = 0; arm < 4; arm++) {
            const armYaw = state.crossYaw + arm * (Math.PI * 0.5);
            ctx.spawnTelegraph({
              shape: TELEGRAPH_SHAPE.LINE,
              x: m.x + Math.sin(armYaw) * (T.crossArmLength * 0.5),
              z: m.z + Math.cos(armYaw) * (T.crossArmLength * 0.5),
              yaw: armYaw,
              width: T.crossArmWidth,
              length: T.crossArmLength,
              duration: 0.24,
              color: '#1aff7a',
              style: 'emerald',
            });
          }

          pushEvent(state, {
            type: 'chain_charge_start',
            x: m.x,
            z: m.z,
            linkedCubes: state.chainLinks.length,
          });
        }
      }
    } else if (m.stage === 'EMBEDDED') {
      m.embeddedAge += ctx.dt;
    } else if (m.stage === 'CHAIN_CHARGING') {
      m.embeddedAge += ctx.dt;
      m.chainChargeProgress = clamp((t - state.accumulatorImpactTime) / T.chainChargeSec, 0, 1);
    } else if (m.stage === 'DETONATED') {
      m.dissolveProgress = clamp(m.dissolveProgress + ctx.dt / T.cubeDissolveSec, 0, 1);
      if (m.dissolveProgress >= 1) {
        m.stage = 'DISSOLVED';
      }
    }
  }

  // 7. Propagate 4-Way Orthogonal Matrix Shock-Cross Beams
  if (state.crossActive) {
    const crossDuration = T.crossArmLength / T.crossTravelSpeed;
    const dtSinceAcc = t - state.accumulatorImpactTime;
    state.crossProgress = clamp(dtSinceAcc / crossDuration, 0, 1);

    if (!state.crossHitFired && dtSinceAcc >= 0.10) {
      state.crossHitFired = true;
      const crossDmg = getScaledDamage(state, T.crossDamage, ctx.target, false);
      for (let arm = 0; arm < 4; arm++) {
        const armYaw = state.crossYaw + arm * (Math.PI * 0.5);
        const cx = state.accumulatorPos.x + Math.sin(armYaw) * (T.crossArmLength * 0.5);
        const cz = state.accumulatorPos.z + Math.cos(armYaw) * (T.crossArmLength * 0.5);
        queueBlast(state, { box: {
          shape: HITBOX_SHAPE.BOX,
          x: cx,
          y: 0,
          z: cz,
          yaw: armYaw,
          width: T.crossArmWidth,
          length: T.crossArmLength,
          height: 1.9,
          damage: crossDmg,
          poiseDamage: T.crossPoiseDamage,
          staminaDamage: T.crossStaminaDamage,
          knockback: T.crossKnockback,
          damageType: DAMAGE_TYPE.SILICON_ENERGY,
          unblockable: false,
          destroysProps: true,
          durationSec: 0.24 / T.clockRate,
          meta: { attackId: 'p2_matrix_meteor', isShockCross: true, arm },
        } });
        ctx.wreckProps(cx, cz, T.crossArmLength * 0.45, 14);
      }
      pushEvent(state, {
        type: 'cross_trench_pulse',
        x: state.accumulatorPos.x,
        z: state.accumulatorPos.z,
      });
    }

    if (dtSinceAcc >= crossDuration + 0.28) {
      state.crossActive = false;
    }
  }

  // 7b. SYSTOLIC CONVERGENCE SYNERGY (@38 singularity-flow Route #6):
  // If Mercer chains into Six-Wing Cooling Maelstrom (p2_fan_maelstrom) while our Matrix Dice are
  // embedded in the floor, hurricane suction drags embedded dice slightly inward & supercharges
  // their Resonant Chain-Pulse radius by +18%!
  const activeBossAtkId = ctx.boss?.activeAttack?.attackId || ctx.boss?.currentAttack?.id || null;
  if (activeBossAtkId === 'p2_fan_maelstrom') {
    const bPos = readEntityPos(ctx.boss, state.castOrigin.x, state.castOrigin.z);
    if (!state.systolicConvergenceTriggered) {
      state.systolicConvergenceTriggered = true;
      ctx.emitVfx('matrix_systolic_convergence', {
        x: bPos.x,
        y: 0.6,
        z: bPos.z,
        color: '#00ffaa',
      });
      pushEvent(state, { type: 'systolic_convergence', x: bPos.x, z: bPos.z });
    }
    for (const m of state.meteors) {
      if (m.isAccumulator || (m.stage !== 'EMBEDDED' && m.stage !== 'CHAIN_CHARGING')) continue;
      const dx = bPos.x - m.x;
      const dz = bPos.z - m.z;
      const d = hypot2(dx, dz);
      if (d > 2.2) {
        const pull = Math.min(d - 2.2, 1.8 * ctx.dt);
        m.x += (dx / d) * pull;
        m.z += (dz / d) * pull;
        m.spinYaw += 2.2 * ctx.dt;
      }
    }
    // Keep optical-fiber chain link endpoints locked onto pulled cubes
    if (state.chainCharging && state.chainLinks.length > 0) {
      let li = 0;
      for (const m of state.meteors) {
        if (!m.isAccumulator && m.stage === 'CHAIN_CHARGING' && state.chainLinks[li]) {
          state.chainLinks[li].bx = m.x;
          state.chainLinks[li].bz = m.z;
          li++;
        }
      }
    }
  }

  // 8. Resonant Embedded-Cube Chain Detonation (+0.50s after Accumulator impact!)
  if (state.chainCharging && !state.chainDetonated && t >= state.accumulatorImpactTime + T.chainChargeSec) {
    state.chainDetonated = true;
    state.chainCharging = false;

    const chainRadius = state.systolicConvergenceTriggered ? T.chainRadius * 1.18 : T.chainRadius;
    let poppedCount = 0;
    const poppedPositions = [];

    for (const m of state.meteors) {
      if (m.stage !== 'CHAIN_CHARGING') continue;
      m.stage = 'DETONATED';
      m.dissolveProgress = 0;
      poppedCount++;
      poppedPositions.push({ x: m.x, z: m.z });

      ctx.emitVfx('matrix_chain_pop', {
        x: m.x,
        y: 0.35,
        z: m.z,
        radius: chainRadius,
        color: state.systolicConvergenceTriggered ? '#00ffaa' : '#ffc845',
      });
    }

    if (poppedCount > 0) {
      ctx.emitSfx(T.sfxChainPop, {
        pos: { x: state.accumulatorPos.x, y: 0.8, z: state.accumulatorPos.z },
        volume: 0.92,
        pitch: 1.08,
      });
      ctx.addCameraTrauma(0.36, 2.5);
      pushEvent(state, {
        type: 'chain_detonate',
        count: poppedCount,
        x: state.accumulatorPos.x,
        z: state.accumulatorPos.z,
        positions: poppedPositions,
      });
    }
  }

  flushBlasts(state);

  // 9. Completion check
  if (t >= state.totalDurationSec || (prevElapsed < state.totalDurationSec && state.meteors.every((m) => m.stage === 'DISSOLVED'))) {
    state.finished = true;
    return false;
  }

  return true;
}

// ============================================================================
// 4. POSE HINT FOR BOSS ANIMATION (@22 / @23)
// ============================================================================

export function getMatrixMeteorPoseHint(elapsed) {
  const T = MATRIX_METEOR_TUNING;
  if (elapsed < T.windupSec) {
    const p = clamp(elapsed / T.windupSec, 0, 1);
    const ease = 1 - Math.pow(1 - p, 2);
    return {
      stage: 'WINDUP',
      wingFormation: 'hex_halo',
      hoverOffsetY: 0.85 * ease,
      wingFlare: 0.95 * ease,
      wingSpread: 0.85 + 0.45 * ease,
      wingPitch: -0.45 * ease,
      fanRpmMult: 1.0 + 2.2 * ease,
      armRaise: 1.0 * ease,
      haloSpinMult: 3.0,
      emissiveBoost: 0.8 + 1.4 * ease,
      colorAccent: '#1aff7a',
    };
  }
  if (elapsed < T.windupSec + T.activeSec) {
    const p = clamp((elapsed - T.windupSec) / T.activeSec, 0, 1);
    return {
      stage: 'ACTIVE',
      wingFormation: 'x_flare',
      hoverOffsetY: 0.85 - 0.55 * p,
      wingFlare: 1.0,
      wingSpread: 1.35,
      wingPitch: 0.22 * p,
      fanRpmMult: 3.6,
      armRaise: 1.0 - 1.2 * p,
      haloSpinMult: 4.5,
      emissiveBoost: 2.4,
      colorAccent: '#ffc845',
    };
  }
  const recP = clamp((elapsed - T.windupSec - T.activeSec) / Math.max(0.01, T.recoverySec), 0, 1);
  return {
    stage: 'RECOVERY',
    wingFormation: 'normal',
    hoverOffsetY: 0.30 * (1 - recP),
    wingFlare: 0.35 * (1 - recP),
    wingSpread: 0.55,
    wingPitch: 0.1 * (1 - recP),
    fanRpmMult: 1.2 - 0.2 * recP,
    armRaise: -0.2 * (1 - recP),
    haloSpinMult: 1.4,
    emissiveBoost: 0.45 * (1 - recP),
    ventSteam: recP < 0.78,
    colorAccent: '#00f0a8',
  };
}

// ============================================================================
// 5. TRIPLE-A THREE.JS + CUSTOM GLSL VISUALS (ZERO TOP-LEVEL THREE IMPORTS!)
//    Total Draw Calls: <= 10 | Triangles: ~9,200 | Per-Frame GC Allocations: 0
// ============================================================================

const MAX_METEORS = 20;
const MAX_SHARDS = 180;
const MAX_RINGS = 24;
const MAX_LINKS = 20;

function buildMatrixDieGeometry(THREE) {
  const positions = [];
  const normals = [];
  const uvs = [];
  const parts = []; // 0 = silicon die face, 1 = copper/gold chamfer edge, 2 = corner cap

  const h = 0.5;
  const b = 0.13;
  const c = h - b;

  const pushTri = (a, bPt, cPt, n, uvA, uvB, uvC, part) => {
    positions.push(a[0], a[1], a[2], bPt[0], bPt[1], bPt[2], cPt[0], cPt[1], cPt[2]);
    normals.push(n[0], n[1], n[2], n[0], n[1], n[2], n[0], n[1], n[2]);
    uvs.push(uvA[0], uvA[1], uvB[0], uvB[1], uvC[0], uvC[1]);
    parts.push(part, part, part);
  };

  const pushQuad = (p0, p1, p2, p3, n, part) => {
    pushTri(p0, p1, p2, n, [0, 0], [1, 0], [1, 1], part);
    pushTri(p0, p2, p3, n, [0, 0], [1, 1], [0, 1], part);
  };

  const faceFrames = [
    { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
    { n: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0] },
    { n: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0] },
    { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
    { n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1] },
    { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
  ];

  const pt = (f, sx, sy, sz) => [
    f.n[0] * sz + f.u[0] * sx + f.v[0] * sy,
    f.n[1] * sz + f.u[1] * sx + f.v[1] * sy,
    f.n[2] * sz + f.u[2] * sx + f.v[2] * sy,
  ];

  for (const f of faceFrames) {
    pushQuad(
      pt(f, -c, -c, h),
      pt(f, c, -c, h),
      pt(f, c, c, h),
      pt(f, -c, c, h),
      f.n,
      0
    );
  }

  const invSq2 = 1 / Math.sqrt(2);
  const signs = [-1, 1];
  for (const sy of signs) {
    for (const sz of signs) {
      const n = [0, sy * invSq2, sz * invSq2];
      const p0 = [-c, sy * h, sz * c];
      const p1 = [c, sy * h, sz * c];
      const p2 = [c, sy * c, sz * h];
      const p3 = [-c, sy * c, sz * h];
      if (sy * sz > 0) pushQuad(p0, p3, p2, p1, n, 1);
      else pushQuad(p0, p1, p2, p3, n, 1);
    }
  }
  for (const sx of signs) {
    for (const sz of signs) {
      const n = [sx * invSq2, 0, sz * invSq2];
      const p0 = [sx * h, -c, sz * c];
      const p1 = [sx * h, c, sz * c];
      const p2 = [sx * c, c, sz * h];
      const p3 = [sx * c, -c, sz * h];
      if (sx * sz > 0) pushQuad(p0, p1, p2, p3, n, 1);
      else pushQuad(p0, p3, p2, p1, n, 1);
    }
  }
  for (const sx of signs) {
    for (const sy of signs) {
      const n = [sx * invSq2, sy * invSq2, 0];
      const p0 = [sx * h, sy * c, -c];
      const p1 = [sx * h, sy * c, c];
      const p2 = [sx * c, sy * h, c];
      const p3 = [sx * c, sy * h, -c];
      if (sx * sy > 0) pushQuad(p0, p3, p2, p1, n, 1);
      else pushQuad(p0, p1, p2, p3, n, 1);
    }
  }

  const invSq3 = 1 / Math.sqrt(3);
  for (const sx of signs) {
    for (const sy of signs) {
      for (const sz of signs) {
        const n = [sx * invSq3, sy * invSq3, sz * invSq3];
        const px = [sx * h, sy * c, sz * c];
        const py = [sx * c, sy * h, sz * c];
        const pz = [sx * c, sy * c, sz * h];
        if (sx * sy * sz > 0) pushTri(px, py, pz, n, [0, 0], [1, 0], [0.5, 1], 2);
        else pushTri(px, pz, py, n, [0, 0], [1, 0], [0.5, 1], 2);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('aPart', new THREE.Float32BufferAttribute(parts, 1));
  geo.computeBoundingSphere();
  return geo;
}

function createMatrixDieMaterial(THREE) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: true,
    side: THREE.FrontSide,
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      attribute float aPart;
      attribute vec4 aMeteorData; // x=heatCharge, y=isAccumulator, z=snapFlash, w=dissolve

      varying vec2 vUv;
      varying float vPart;
      varying vec4 vData;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;

      void main() {
        vUv = uv;
        vPart = aPart;
        vData = aMeteorData;

        mat4 instMat = instanceMatrix;
        vec4 worldPos = modelMatrix * instMat * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;

        mat3 normMat = mat3(modelMatrix) * mat3(instMat);
        vWorldNormal = normalize(normMat * normal);

        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;

      varying vec2 vUv;
      varying float vPart;
      varying vec4 vData;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;

      float hash21(vec2 p) {
        p = fract(p * vec2(234.34, 435.345));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }

      void main() {
        float heat = vData.x;
        float isAcc = vData.y;
        float snap = vData.z;
        float dissolve = vData.w;

        if (dissolve > 0.001) {
          vec2 cell = floor(vUv * 8.0);
          float h = hash21(cell + floor(vWorldPos.xz * 2.0));
          if (h < dissolve) discard;
        }

        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(vec3(0.35, 0.92, 0.25));
        vec3 H = normalize(L + V);

        float ndotl = max(dot(N, L), 0.0);
        float spec = pow(max(dot(N, H), 0.0), 42.0);
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.8);

        vec3 obsidian = vec3(0.045, 0.06, 0.08);
        vec3 emerald = vec3(0.10, 1.0, 0.48);
        vec3 cyanCore = vec3(0.08, 0.94, 0.85);
        vec3 copperGold = vec3(0.92, 0.66, 0.26);
        vec3 hotWhiteGold = vec3(1.55, 1.42, 1.02);

        vec3 accent = mix(emerald, copperGold, isAcc * 0.72);
        vec3 col = obsidian * (0.45 + 0.85 * ndotl);

        if (vPart < 0.5) {
          vec2 g = vUv * 4.0;
          vec2 cellId = floor(g);
          vec2 f = fract(g);

          float gridLines = max(
            1.0 - smoothstep(0.04, 0.09, min(f.x, 1.0 - f.x)),
            1.0 - smoothstep(0.04, 0.09, min(f.y, 1.0 - f.y))
          );

          float diagWave = sin((cellId.x + cellId.y) * 1.15 - uTime * 7.0);
          float activeCell = smoothstep(0.35, 0.95, diagWave);

          vec2 padD = abs(f - 0.5);
          float pad = 1.0 - smoothstep(0.24, 0.30, max(padD.x, padD.y));

          vec2 cPos = abs(vUv - 0.5);
          float diamond = 1.0 - smoothstep(0.16, 0.22, cPos.x + cPos.y);

          float rim = 1.0 - smoothstep(0.04, 0.08, min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y)));

          float emissiveMask = gridLines * 0.55 + pad * activeCell * 0.65 + diamond * 1.35 + rim * 0.5;
          vec3 traceCol = mix(accent, cyanCore, activeCell * 0.45);
          traceCol = mix(traceCol, hotWhiteGold, clamp(heat * 0.85 + snap, 0.0, 1.0));

          float hdrBoost = 1.05 + heat * 1.35 + isAcc * 0.45 + snap * 1.1;
          col += traceCol * emissiveMask * hdrBoost;
          col += vec3(0.42, 0.52, 0.58) * spec * 0.65;
          col += accent * fresnel * (0.55 + heat * 0.9);
        } else if (vPart < 1.5) {
          vec3 metalBase = mix(vec3(0.74, 0.46, 0.22), copperGold, 0.55 + isAcc * 0.45);
          col = metalBase * (0.38 + 0.95 * ndotl) + vec3(1.0, 0.92, 0.72) * spec * 1.1;
          col += mix(accent, hotWhiteGold, heat + snap) * (0.22 + heat * 0.95 + fresnel * 0.7);
        } else {
          vec3 nodeCol = mix(emerald, hotWhiteGold, clamp(isAcc * 0.5 + heat + snap, 0.0, 1.0));
          col = nodeCol * (1.25 + heat * 1.1 + snap);
        }

        if (dissolve > 0.001) {
          col += hotWhiteGold * dissolve * 1.4;
        }

        gl_FragColor = vec4(col, 1.0 - dissolve * 0.35);
      }
    `,
  });
}

function createReticleMaterial(THREE) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      attribute vec4 aReticleData; // x=progress, y=isAccumulator, z=snapFlash, w=opacity
      varying vec2 vUv;
      varying vec4 vData;
      void main() {
        vUv = uv;
        vData = aReticleData;
        vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying vec4 vData;

      float sdBox(vec2 p, vec2 b) {
        vec2 d = abs(p) - b;
        return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
      }

      void main() {
        float prog = clamp(vData.x, 0.0, 1.0);
        float isAcc = vData.y;
        float snap = vData.z;
        float opacity = vData.w;
        if (opacity <= 0.005) discard;

        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.02) discard;

        float ang = isAcc > 0.5 ? (uTime * 1.25) : 0.78539816;
        float ca = cos(ang), sa = sin(ang);
        vec2 rp = mat2(ca, -sa, sa, ca) * p;

        float outerRing = smoothstep(0.93, 0.965, r) * (1.0 - smoothstep(0.985, 1.0, r));
        float innerFillMask = 1.0 - smoothstep(0.96, 1.0, r);

        float theta = atan(p.y, p.x);
        float brackets = smoothstep(0.45, 0.75, cos(theta * (isAcc > 0.5 ? 8.0 : 4.0)));
        float bracketArc = smoothstep(0.84, 0.90, r) * (1.0 - smoothstep(0.92, 0.95, r)) * brackets;

        float boxHalf = mix(0.10, 0.69, pow(prog, 0.88));
        float dBox = sdBox(rp, vec2(boxHalf));
        float convEdge = smoothstep(0.05, 0.0, abs(dBox));
        float convFill = (1.0 - smoothstep(-0.02, 0.02, dBox)) * 0.24;

        vec2 mGrid = abs(fract(p * 4.0) - 0.5);
        float scanGrid = (1.0 - smoothstep(0.0, 0.06, min(mGrid.x, mGrid.y))) * innerFillMask * 0.16;

        float crossPreview = 0.0;
        if (isAcc > 0.5) {
          float armX = (1.0 - smoothstep(0.03, 0.07, abs(p.y))) * smoothstep(0.18, 0.95, abs(p.x));
          float armY = (1.0 - smoothstep(0.03, 0.07, abs(p.x))) * smoothstep(0.18, 0.95, abs(p.y));
          crossPreview = max(armX, armY) * (0.45 + 0.55 * prog) * innerFillMask;
        }

        float centerDot = 1.0 - smoothstep(0.04, 0.09, r);

        vec3 emerald = vec3(0.10, 1.0, 0.48);
        vec3 cyan = vec3(0.08, 0.92, 1.0);
        vec3 gold = vec3(1.0, 0.78, 0.24);
        vec3 hotWhite = vec3(1.6, 1.48, 1.15);

        vec3 baseCol = mix(emerald, gold, isAcc);
        vec3 leadCol = mix(cyan, hotWhite, clamp(prog * 0.7 + snap, 0.0, 1.0));

        float intensity = outerRing * 1.15 + bracketArc * 0.9 + convEdge * 1.45 + convFill + scanGrid + crossPreview * 0.85 + centerDot * 0.75;
        vec3 finalCol = mix(baseCol, leadCol, clamp(convEdge + snap * 0.9, 0.0, 1.0));
        finalCol *= (0.85 + prog * 0.75 + snap * 1.35);

        float alpha = clamp(intensity * opacity, 0.0, 1.0);
        gl_FragColor = vec4(finalCol, alpha);
      }
    `,
  });
}

function createSkylightGateMaterial(THREE) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uIsSystolic: { value: 0 },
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
      uniform float uIsSystolic;
      varying vec2 vUv;

      void main() {
        if (uOpacity <= 0.005) discard;
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;

        vec2 g = (p * 0.5 + 0.5) * 4.0;
        vec2 id = floor(g);
        vec2 f = fract(g);
        float line = max(
          1.0 - smoothstep(0.02, 0.055, min(f.x, 1.0 - f.x)),
          1.0 - smoothstep(0.02, 0.055, min(f.y, 1.0 - f.y))
        );
        float outerRing = smoothstep(0.92, 0.96, r) * (1.0 - smoothstep(0.985, 1.0, r));
        float innerRing = smoothstep(0.68, 0.71, r) * (1.0 - smoothstep(0.72, 0.74, r));

        float wave = smoothstep(0.4, 1.0, sin((id.x + id.y) * 1.1 - uTime * 7.0));
        float radialFade = 1.0 - smoothstep(0.65, 0.99, r);

        vec3 emerald = vec3(0.10, 1.0, 0.48);
        vec3 gold = vec3(1.0, 0.80, 0.28);
        vec3 col = mix(emerald, gold, uIsSystolic * 0.45 + wave * 0.35);

        float alpha = (line * (0.35 + 0.55 * wave) * radialFade + outerRing * 1.2 + innerRing * 0.7) * uOpacity;
        gl_FragColor = vec4(col * 1.35, clamp(alpha, 0.0, 0.92));
      }
    `,
  });
}

function createCometTrailMaterial(THREE) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      attribute vec2 aTrailData; // x=intensity, y=isAccumulator
      varying vec2 vUv;
      varying vec2 vData;
      void main() {
        vUv = uv;
        vData = aTrailData;
        vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying vec2 vData;

      void main() {
        float intensity = vData.x;
        float isAcc = vData.y;
        if (intensity <= 0.005) discard;

        float tailFade = pow(1.0 - vUv.y, 1.65) * smoothstep(0.0, 0.08, vUv.y);
        float streak = 0.65 + 0.35 * sin(vUv.x * 25.1327 + vUv.y * 14.0 - uTime * 10.0);

        vec3 emerald = vec3(0.12, 1.0, 0.55);
        vec3 cyan = vec3(0.10, 0.92, 1.0);
        vec3 gold = vec3(1.15, 0.82, 0.25);
        vec3 hotCore = vec3(1.5, 1.5, 1.25);

        vec3 col = mix(mix(emerald, cyan, vUv.y), gold, isAcc * 0.8);
        col = mix(hotCore, col, smoothstep(0.0, 0.35, vUv.y));

        gl_FragColor = vec4(col * 1.25, tailFade * streak * intensity * 0.82);
      }
    `,
  });
}

/**
 * Custom GLSL 4-Way Orthogonal Matrix Shock-Cross Energy Trench Shader!
 * Renders outward-racing electric chevrons + blinding white-gold center filament + molten borders.
 */
function createShockCrossMaterial(THREE) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
    uniforms: {
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uOpacity: { value: 0 },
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
      uniform float uOpacity;
      varying vec2 vUv;

      void main() {
        if (uOpacity <= 0.005) discard;
        // vUv.x across width [0..1], vUv.y along full arm length [0..1] (center at 0.5!)
        float across = abs(vUv.x * 2.0 - 1.0);
        float along = abs(vUv.y * 2.0 - 1.0); // 0 at Accumulator center, 1 at outer tip

        // Wavefront mask propagating outward from center!
        float tipFront = clamp(uProgress * 1.25, 0.05, 1.0);
        float frontMask = 1.0 - smoothstep(tipFront - 0.12, tipFront, along);
        float tipFlare = smoothstep(0.14, 0.0, abs(along - tipFront)) * (1.0 - across);

        // Crisp electric core + molten emerald trench edges
        float core = exp(-across * 5.2);
        float edgeTrim = smoothstep(0.76, 0.90, across) * (1.0 - smoothstep(0.94, 1.0, across));
        float chevron = fract(along * 10.0 - uTime * 2.2 - across * 0.45);
        float chevBand = smoothstep(0.0, 0.14, chevron) * (1.0 - smoothstep(0.14, 0.36, chevron));

        vec3 emerald = vec3(0.10, 1.0, 0.52);
        vec3 gold = vec3(1.25, 0.92, 0.34);
        vec3 hotWhite = vec3(1.65, 1.55, 1.25);

        vec3 col = mix(emerald, gold, chevBand * 0.7 + edgeTrim * 0.5);
        col = mix(col, hotWhite, clamp(core * 0.85 + tipFlare, 0.0, 1.0));

        float alpha = (core * 1.15 + edgeTrim * 0.75 + chevBand * (1.0 - across) * 0.65 + tipFlare * 1.3) * frontMask * uOpacity;
        if (alpha <= 0.005) discard;
        gl_FragColor = vec4(col * 1.25, clamp(alpha, 0.0, 1.0));
      }
    `,
  });
}

/**
 * Custom GLSL Volumetric 3D Optical-Fiber Conduit Shader (replaces 1px LineSegments!).
 * Sends crackling high-speed golden-emerald energy packets from Accumulator -> Embedded Cubes!
 */
function createConduitMaterial(THREE) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uCharge: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uCharge;
      varying vec2 vUv;

      void main() {
        // vUv.y travels 0 (Accumulator crater) -> 1 (Embedded Matrix Cube!)
        float pulse = fract(vUv.y * 3.0 - uTime * 2.2);
        float packet = smoothstep(0.0, 0.16, pulse) * (1.0 - smoothstep(0.16, 0.45, pulse));
        float core = 0.55 + 0.45 * sin(vUv.y * 28.0 - uTime * 10.0);
        vec3 emerald = vec3(0.12, 1.0, 0.55);
        vec3 gold = vec3(1.35, 0.96, 0.30);
        vec3 white = vec3(1.65, 1.58, 1.25);

        vec3 col = mix(emerald, gold, clamp(uCharge * 0.75 + packet * 0.6, 0.0, 1.0));
        col = mix(col, white, packet * uCharge);

        float alpha = (0.45 + packet * 0.85) * core * clamp(0.4 + uCharge * 0.8, 0.0, 1.0);
        gl_FragColor = vec4(col * 1.3, clamp(alpha, 0.0, 0.95));
      }
    `,
  });
}

function createShockRingMaterial(THREE) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aRingData; // x=lifeProgress, y=isGold, z=opacity
      varying vec2 vUv;
      varying vec3 vData;
      void main() {
        vUv = uv;
        vData = aRingData;
        vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vData;
      void main() {
        float p = vData.x;
        float isGold = vData.y;
        float op = vData.z;
        if (op <= 0.005) discard;

        vec2 uv = vUv * 2.0 - 1.0;
        float r = length(uv);
        float band = smoothstep(0.68, 0.86, r) * (1.0 - smoothstep(0.92, 1.0, r));
        float innerHalo = smoothstep(0.45, 0.85, r) * (1.0 - smoothstep(0.88, 0.98, r)) * 0.38;
        float sparks = 0.75 + 0.25 * sin(atan(uv.y, uv.x) * 16.0 + uTime * 8.0);

        vec3 emerald = vec3(0.12, 1.0, 0.52);
        vec3 gold = vec3(1.25, 0.86, 0.26);
        vec3 col = mix(emerald, gold, isGold) * (1.45 - p * 0.45);
        float alpha = (band + innerHalo) * sparks * (1.0 - p) * op;
        if (alpha <= 0.005) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/**
 * Resolve the active MatrixRainState from ANY caller shape:
 * - Direct rainState object (unit tests / custom rigs)
 * - Full GameEngine simState (src/render/vfx.js plugin host!)
 * - Module-level live active state ring buffer fallback
 */
function resolveActiveRainState(simOrRainState) {
  if (simOrRainState && Array.isArray(simOrRainState.meteors)) {
    return simOrRainState;
  }
  const activeCustom = simOrRainState?.boss?.activeAttack?.custom?.rainState;
  if (activeCustom && Array.isArray(activeCustom.meteors) && !activeCustom.finished) {
    return activeCustom;
  }
  if (Array.isArray(simOrRainState?.hazards)) {
    for (let i = simOrRainState.hazards.length - 1; i >= 0; i--) {
      const h = simOrRainState.hazards[i];
      if (h && (h.visualTag === 'p2_matrix_meteor' || h.kind === 'matrix_meteor_rain_controller')) {
        if (h.state && Array.isArray(h.state.meteors) && !h.state.finished) {
          return h.state;
        }
      }
    }
  }
  const pInsts = simOrRainState?.bossController?.persistentInstances;
  if (Array.isArray(pInsts)) {
    for (let i = pInsts.length - 1; i >= 0; i--) {
      const h = pInsts[i];
      if (h && (h.visualTag === 'p2_matrix_meteor' || h.kind === 'matrix_meteor_rain_controller')) {
        if (h.state && Array.isArray(h.state.meteors) && !h.state.finished) {
          return h.state;
        }
      }
    }
  }
  // The running shower hangs on the real boss (the engine's `boss` here is a copy). None there: none is falling,
  // e.g. because the next employee came in.
  const bc = simOrRainState?.simState?.bossController;
  if (bc) {
    const run = (bc.persistentInstances || []).filter((h) => h.kind === 'matrix_meteor_rain_controller' && !h.state?.finished);
    return run.length ? run[run.length - 1].state : null;
  }
  // Fallback: latest active rain state created by onWindup
  for (let i = _liveRainStates.length - 1; i >= 0; i--) {
    if (!_liveRainStates[i].finished) return _liveRainStates[i];
  }
  return null;
}

// Per-scene idempotency cache so calling both vfx.registerAttackRegistry & createVisualControllers
// NEVER double-mounts meshes or wastes WebGL draw calls!
const _sceneRigCache = new WeakMap();

/**
 * Create the complete AAA Three.js visual rig for Matrix-Core Meteor Rain.
 * Zero top-level Three.js imports: receives `THREE` dynamically in browser context!
 */
export function createVisuals(THREE, renderCtx = {}) {
  const cacheKey = renderCtx?.scene || renderCtx?.rootGroup || null;
  if (cacheKey && _sceneRigCache.has(cacheKey)) {
    const existing = _sceneRigCache.get(cacheKey);
    if (existing && !existing._disposed) {
      renderCtx._matrixMeteorRig = existing;
      return existing;
    }
  }

  const root = new THREE.Group();
  root.name = 'vfx_p2_matrix_meteor';
  root.visible = false; // Zero draw calls when idle or in Phase 1!

  // 1. Overhead Skylight 4x4 Holographic Matrix Gate (1 draw call)
  const gateGeo = new THREE.PlaneGeometry(15.5, 15.5);
  gateGeo.rotateX(-Math.PI / 2);
  const gateMat = createSkylightGateMaterial(THREE);
  const gateMesh = new THREE.Mesh(gateGeo, gateMat);
  gateMesh.visible = false;
  gateMesh.frustumCulled = false;
  root.add(gateMesh);

  // 2. Instanced Sculpted Chamfered Matrix-Core Silicon Dice (1 draw call for all 20!)
  const dieGeo = buildMatrixDieGeometry(THREE);
  const meteorDataArr = new Float32Array(MAX_METEORS * 4);
  const meteorDataAttr = new THREE.InstancedBufferAttribute(meteorDataArr, 4);
  dieGeo.setAttribute('aMeteorData', meteorDataAttr);
  const dieMat = createMatrixDieMaterial(THREE);
  const dieInst = new THREE.InstancedMesh(dieGeo, dieMat, MAX_METEORS);
  dieInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  dieInst.frustumCulled = false;
  root.add(dieInst);

  // 3. Instanced Diegetic Floor Lock-On Matrix Reticles (1 draw call, Y = 0.032)
  const retGeo = new THREE.PlaneGeometry(2.0, 2.0);
  retGeo.rotateX(-Math.PI / 2);
  const retDataArr = new Float32Array(MAX_METEORS * 4);
  const retDataAttr = new THREE.InstancedBufferAttribute(retDataArr, 4);
  retGeo.setAttribute('aReticleData', retDataAttr);
  const retMat = createReticleMaterial(THREE);
  const retInst = new THREE.InstancedMesh(retGeo, retMat, MAX_METEORS);
  retInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  retInst.frustumCulled = false;
  root.add(retInst);

  // 4. Instanced Atmospheric Re-Entry Plasma Comet Trails (1 draw call)
  const trailGeo = new THREE.CylinderGeometry(0.18, 0.74, 1.0, 10, 1, true);
  trailGeo.translate(0, 0.5, 0);
  const trailDataArr = new Float32Array(MAX_METEORS * 2);
  const trailDataAttr = new THREE.InstancedBufferAttribute(trailDataArr, 2);
  trailGeo.setAttribute('aTrailData', trailDataAttr);
  const trailMat = createCometTrailMaterial(THREE);
  const trailInst = new THREE.InstancedMesh(trailGeo, trailMat, MAX_METEORS);
  trailInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  trailInst.frustumCulled = false;
  root.add(trailInst);

  // 5. Instanced Vertical Laser Plumb-Lines connecting Skylight -> Floor Reticle (1 draw call)
  const plumbGeo = new THREE.CylinderGeometry(0.025, 0.045, 1.0, 6, 1, true);
  plumbGeo.translate(0, 0.5, 0);
  const plumbMat = new THREE.MeshBasicMaterial({
    color: 0x38ff8c,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const plumbInst = new THREE.InstancedMesh(plumbGeo, plumbMat, MAX_METEORS);
  plumbInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  plumbInst.frustumCulled = false;
  root.add(plumbInst);

  // 6. V-9000 Apex Accumulator Dual-Ring Golden Gyro-Cage
  const gyroGroup = new THREE.Group();
  gyroGroup.visible = false;
  const gyroRingMat = new THREE.MeshBasicMaterial({
    color: 0xffd258,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const gyroOuter = new THREE.Mesh(new THREE.TorusGeometry(1.58, 0.055, 8, 36), gyroRingMat);
  const gyroInner = new THREE.Mesh(new THREE.TorusGeometry(1.24, 0.045, 8, 28), gyroRingMat);
  gyroGroup.add(gyroOuter, gyroInner);
  root.add(gyroGroup);

  // 7. Custom GLSL 4-Way Orthogonal Matrix Shock-Cross Energy Trenches (Y = 0.036)
  const crossGroup = new THREE.Group();
  crossGroup.visible = false;
  const crossMat = createShockCrossMaterial(THREE);
  const armGeo = new THREE.PlaneGeometry(MATRIX_METEOR_TUNING.crossArmWidth * 1.15, MATRIX_METEOR_TUNING.crossArmLength * 2);
  armGeo.rotateX(-Math.PI / 2);
  const armA = new THREE.Mesh(armGeo, crossMat);
  const armB = new THREE.Mesh(armGeo, crossMat);
  armB.rotation.y = Math.PI * 0.5;
  crossGroup.add(armA, armB);
  root.add(crossGroup);

  // 8. Volumetric 3D Optical-Fiber Resonant Chain Conduits (InstancedMesh, 1 draw call!)
  const conduitGeo = new THREE.CylinderGeometry(0.055, 0.055, 1.0, 6, 1, true);
  conduitGeo.translate(0, 0.5, 0); // Base at Accumulator, extends along +Y to length L
  const conduitMat = createConduitMaterial(THREE);
  const conduitInst = new THREE.InstancedMesh(conduitGeo, conduitMat, MAX_LINKS);
  conduitInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  conduitInst.frustumCulled = false;
  root.add(conduitInst);

  // 9. Pooled Expanding Impact & Chain-Pulse Shockwave Rings (1 draw call)
  const ringGeo = new THREE.PlaneGeometry(2.0, 2.0);
  ringGeo.rotateX(-Math.PI / 2);
  const ringDataArr = new Float32Array(MAX_RINGS * 3);
  const ringDataAttr = new THREE.InstancedBufferAttribute(ringDataArr, 3);
  ringGeo.setAttribute('aRingData', ringDataAttr);
  const ringMat = createShockRingMaterial(THREE);
  const ringInst = new THREE.InstancedMesh(ringGeo, ringMat, MAX_RINGS);
  ringInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  ringInst.frustumCulled = false;
  root.add(ringInst);

  // 10. Pooled Obsidian/Emerald Shatter Shards & Rising Data Cubes (1 draw call)
  const shardGeo = new THREE.BoxGeometry(0.22, 0.22, 0.22);
  const shardMat = new THREE.MeshBasicMaterial({
    color: 0x6dffaa,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const shardInst = new THREE.InstancedMesh(shardGeo, shardMat, MAX_SHARDS);
  shardInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  shardInst.frustumCulled = false;
  root.add(shardInst);

  // Mount into @16 vfx.js plugin rootGroup (or fallback to scene)
  const parentObj = renderCtx.rootGroup || renderCtx.scene;
  if (parentObj && typeof parentObj.add === 'function') {
    parentObj.add(root);
  }

  // Pre-allocated pools & math scratch objects (ZERO per-frame GC!)
  const rings = Array.from({ length: MAX_RINGS }, () => ({
    active: false, x: 0, z: 0, maxR: 3, age: 0, life: 0.45, isGold: 0,
  }));
  let ringCursor = 0;

  const shards = Array.from({ length: MAX_SHARDS }, () => ({
    active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, scale: 1, age: 0, life: 0.75, riseMode: false,
  }));
  let shardCursor = 0;

  const _mat = new THREE.Matrix4();
  const _pos = new THREE.Vector3();
  const _quat = new THREE.Quaternion();
  const _scale = new THREE.Vector3();
  const _euler = new THREE.Euler();
  const _axis = new THREE.Vector3();
  const _qSpin = new THREE.Quaternion();
  const _zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);

  for (let i = 0; i < MAX_METEORS; i++) {
    dieInst.setMatrixAt(i, _zeroMat);
    retInst.setMatrixAt(i, _zeroMat);
    trailInst.setMatrixAt(i, _zeroMat);
    plumbInst.setMatrixAt(i, _zeroMat);
  }
  for (let i = 0; i < MAX_LINKS; i++) conduitInst.setMatrixAt(i, _zeroMat);
  for (let i = 0; i < MAX_RINGS; i++) ringInst.setMatrixAt(i, _zeroMat);
  for (let i = 0; i < MAX_SHARDS; i++) shardInst.setMatrixAt(i, _zeroMat);

  let visualTime = 0;
  let burstSeed = 9137;
  const nextVisRand = () => {
    burstSeed = (Math.imul(burstSeed, 1664525) + 1013904223) >>> 0;
    return burstSeed / 4294967296;
  };

  const spawnShockRing = (x, z, maxR, life, isGold) => {
    const r = rings[ringCursor];
    ringCursor = (ringCursor + 1) % MAX_RINGS;
    r.active = true;
    r.x = x;
    r.z = z;
    r.maxR = maxR;
    r.age = 0;
    r.life = life;
    r.isGold = isGold ? 1 : 0;
  };

  const spawnShardBurst = (x, y, z, count, speed, riseMode = false) => {
    for (let i = 0; i < count; i++) {
      const s = shards[shardCursor];
      shardCursor = (shardCursor + 1) % MAX_SHARDS;
      const a = nextVisRand() * Math.PI * 2;
      const spd = speed * (0.45 + nextVisRand() * 0.85);
      s.active = true;
      s.x = x + (nextVisRand() - 0.5) * 0.8;
      s.y = y + nextVisRand() * 0.5;
      s.z = z + (nextVisRand() - 0.5) * 0.8;
      s.vx = Math.cos(a) * spd;
      s.vy = riseMode ? (2.8 + nextVisRand() * 4.5) : (4.2 + nextVisRand() * 6.5);
      s.vz = Math.sin(a) * spd;
      s.rx = nextVisRand() * Math.PI;
      s.ry = nextVisRand() * Math.PI;
      s.scale = 0.55 + nextVisRand() * 1.15;
      s.age = 0;
      s.life = riseMode ? (0.65 + nextVisRand() * 0.45) : (0.45 + nextVisRand() * 0.40);
      s.riseMode = riseMode;
    }
  };

  // Bridge to @16 vfx.js shared decals, flash lights, domes, and 6-wing beams!
  const vfxHost = renderCtx.vfx || null;

  const triggerWorldImpactExtras = (x, z, radius, isAcc) => {
    const colorHex = isAcc ? 0xffc845 : 0x1aff7a;
    if (vfxHost) {
      if (typeof vfxHost.spawnDecal === 'function') {
        vfxHost.spawnDecal({
          pos: { x, y: 0, z },
          type: 'scorch',
          radius: isAcc ? radius * 1.15 : radius * 0.78,
          duration: isAcc ? 34 : 20,
          color: colorHex,
        });
      }
      if (typeof vfxHost.spawnFlashLight === 'function') {
        vfxHost.spawnFlashLight({ x, y: isAcc ? 2.0 : 1.0, z }, colorHex, isAcc ? 18 : 8, isAcc ? 0.45 : 0.22);
      }
      if (isAcc && typeof vfxHost.spawnShockwave === 'function') {
        vfxHost.spawnShockwave({
          pos: { x, y: 0.12, z },
          dome: true,
          startRadius: 0.6,
          endRadius: radius * 1.65,
          duration: 0.54,
          color: 0xffc845,
          coreColor: 0xfff3c4,
        });
      }
    }
    const matLib = renderCtx.materials || renderCtx.arenaMaterials;
    if (matLib && typeof matLib.flashImpact === 'function') {
      _pos.set(x, isAcc ? 2.0 : 1.1, z);
      if (isAcc) matLib.flashImpact(colorHex, 9.0, _pos); // the room itself lights up for the big one only
    }
  };

  const fireSixWingTractorBeams = (bossX, bossZ, gateX, gateY, gateZ, isSystolic, bossModel = null) => {
    if (!vfxHost || typeof vfxHost.spawnBeam !== 'function') return;
    const beamColor = isSystolic ? 0xffc845 : 0x1aff7a;
    const wingTips = bossModel?.anchors?.wingTips || bossModel?.sockets?.wingTips || null;
    for (let w = 0; w < 6; w++) {
      const ang = (w / 6) * Math.PI * 2;
      let sx = bossX + Math.cos(ang) * 2.1;
      let sy = 2.3;
      let sz = bossZ + Math.sin(ang) * 2.1;
      const tipObj = wingTips?.[w];
      if (tipObj && typeof tipObj.getWorldPosition === 'function') {
        tipObj.getWorldPosition(_pos);
        if (Number.isFinite(_pos.x + _pos.y + _pos.z)) {
          sx = _pos.x;
          sy = _pos.y;
          sz = _pos.z;
        }
      }
      const ex = gateX + Math.cos(ang) * 4.8;
      const ez = gateZ + Math.sin(ang) * 4.8;
      vfxHost.spawnBeam({
        start: { x: sx, y: sy, z: sz },
        end: { x: ex, y: gateY, z: ez },
        radius: 0.09,
        duration: MATRIX_METEOR_TUNING.windupSec + 0.16,
        color: beamColor,
      });
    }
  };

  // Optional @22 Silicon Seraph reactive wing/fan/core hooks (fault-isolated, zero-dep!)
  const driveSeraphModelHooks = (bossModel, rainState) => {
    if (!bossModel || typeof bossModel !== 'object' || !rainState || rainState.finished) return;
    const pose = getMatrixMeteorPoseHint(rainState.elapsed || 0);
    if (!pose) return;
    const accentHex = rainState.isSystolic ? 0xffc845 : 0x1aff7a;
    if (pose.stage === 'WINDUP') {
      const p = clamp((rainState.elapsed || 0) / MATRIX_METEOR_TUNING.windupSec, 0, 1);
      bossModel.setWingFormation?.('hex_halo', p);
      bossModel.setWingSpread?.(0.85 + 0.50 * p);
      bossModel.setFanSpeed?.(2.5 + 4.5 * p);
      bossModel.setCoreCharge?.(0.4 + 0.9 * p);
      bossModel.setTelegraph?.(0.6 + 0.7 * p, accentHex);
      bossModel.setEmissiveBoost?.(0.8 + 1.4 * p);
    } else if (pose.stage === 'ACTIVE') {
      bossModel.setWingFormation?.('x_flare', 1.0);
      bossModel.setWingSpread?.(1.42);
      bossModel.setFanSpeed?.(7.2);
      bossModel.setCoreCharge?.(1.45);
      bossModel.setTelegraph?.(1.4, 0xffc845);
      bossModel.setEmissiveBoost?.(2.6);
    } else if (rainState.elapsed < MATRIX_METEOR_TUNING.windupSec + MATRIX_METEOR_TUNING.activeSec + MATRIX_METEOR_TUNING.recoverySec) {
      bossModel.setWingFormation?.('normal', 0.45);
      bossModel.setOverheat?.(0.75);
      bossModel.setFanSpeed?.(2.8);
    }
  };

  const rig = {
    root,

    update(arg1, arg2) {
      // Polymorphic signature: accepts BOTH rig.update(simState, dt) AND rig.update(dt, simState)!
      let simOrRainState = arg1;
      let dt = arg2;
      if (typeof arg1 === 'number') {
        dt = arg1;
        simOrRainState = arg2;
      }
      const stepDt = (typeof dt === 'number' && Number.isFinite(dt) && dt >= 0) ? Math.min(dt, 0.1) : (1 / 60);

      visualTime += stepDt;
      dieMat.uniforms.uTime.value = visualTime;
      retMat.uniforms.uTime.value = visualTime;
      gateMat.uniforms.uTime.value = visualTime;
      trailMat.uniforms.uTime.value = visualTime;
      crossMat.uniforms.uTime.value = visualTime;
      conduitMat.uniforms.uTime.value = visualTime;
      ringMat.uniforms.uTime.value = visualTime;

      const rainState = resolveActiveRainState(simOrRainState);
      const bossModel = simOrRainState?.bossModel || renderCtx?.bossModel || null;

      // Tell @16 vfx.js we render this persistent controller ourselves (prevent duplicate sphere)
      if (rainState?.masterHazardId && typeof renderCtx.markEntityHandled === 'function') {
        renderCtx.markEntityHandled(rainState.masterHazardId);
        while (rainState.blastIds.length > 0) renderCtx.markEntityHandled(rainState.blastIds.pop());
      }

      // Drive @22 Silicon Seraph wing formations, turbo-fan RPM, core charge & telegraph glow!
      if (rainState && !rainState.finished) {
        driveSeraphModelHooks(bossModel, rainState);
      }

      // Drain dedicated visualQueue (lossless even across multi-substep 60Hz ticks!)
      if (rainState && Array.isArray(rainState.visualQueue) && rainState.visualQueue.length > 0) {
        while (rainState.visualQueue.length > 0) {
          const ev = rainState.visualQueue.shift();
          if (!ev) continue;
          if (ev.type === 'cast_start') {
            fireSixWingTractorBeams(ev.bossX ?? 0, ev.bossZ ?? 0, ev.gateX ?? 0, ev.gateY ?? 13.6, ev.gateZ ?? 0, Boolean(ev.isSystolic), bossModel);
          } else if (ev.type === 'meteor_impact') {
            spawnShockRing(ev.x ?? 0, ev.z ?? 0, (ev.radius ?? 2.0) * 1.55, 0.42, false);
            spawnShardBurst(ev.x ?? 0, 0.25, ev.z ?? 0, 10, 6.2, false);
            triggerWorldImpactExtras(ev.x ?? 0, ev.z ?? 0, ev.radius ?? 2.0, false);
          } else if (ev.type === 'accumulator_impact') {
            spawnShockRing(ev.x ?? 0, ev.z ?? 0, (ev.radius ?? 3.35) * 1.9, 0.65, true);
            spawnShockRing(ev.x ?? 0, ev.z ?? 0, (ev.radius ?? 3.35) * 1.15, 0.38, false);
            spawnShardBurst(ev.x ?? 0, 0.4, ev.z ?? 0, 26, 9.8, false);
            triggerWorldImpactExtras(ev.x ?? 0, ev.z ?? 0, ev.radius ?? 3.35, true);
          } else if (ev.type === 'chain_detonate') {
            const pts = ev.positions || [];
            for (const pt of pts) {
              spawnShockRing(pt.x ?? 0, pt.z ?? 0, MATRIX_METEOR_TUNING.chainRadius * 1.55, 0.42, true);
              spawnShardBurst(pt.x ?? 0, 0.45, pt.z ?? 0, 7, 3.4, true);
            }
            if (vfxHost && typeof vfxHost.spawnFlashLight === 'function') {
              vfxHost.spawnFlashLight({ x: ev.x ?? 0, y: 1.5, z: ev.z ?? 0 }, 0xffd85c, 12, 0.34);
            }
          } else if (ev.type === 'cast_interrupted') {
            spawnShardBurst(ev.x ?? 0, 2.2, ev.z ?? 0, 16, 4.8, true);
          }
        }
      }

      // 1. Skylight Holographic 4x4 Matrix Gate
      if (rainState && !rainState.finished && rainState.gateCenter) {
        const elapsed = Number(rainState.elapsed || 0);
        const totalDur = Math.max(0.5, Number(rainState.totalDurationSec || 4.0));
        const fadeIn = clamp(elapsed / 0.30, 0, 1);
        const fadeOut = clamp((totalDur - elapsed) / 0.65, 0, 1);
        const gateOp = fadeIn * fadeOut;
        gateMesh.visible = gateOp > 0.01;
        gateMesh.position.set(
          Number(rainState.gateCenter.x || 0),
          Number(rainState.gateCenter.y ?? MATRIX_METEOR_TUNING.skylightGateY),
          Number(rainState.gateCenter.z || 0)
        );
        gateMesh.rotation.y = Number(rainState.matrixYaw || 0) + visualTime * 0.22;
        gateMat.uniforms.uOpacity.value = gateOp;
        gateMat.uniforms.uIsSystolic.value = rainState.isSystolic ? 1.0 : 0.0;
      } else {
        gateMesh.visible = false;
      }

      // 2. Instanced Meteors, Reticles, Comet Trails & Plumb-Lines
      gyroGroup.visible = false;
      const meteors = rainState?.meteors || [];

      for (let i = 0; i < MAX_METEORS; i++) {
        const m = meteors[i];
        if (!m || m.stage === 'SCHEDULED' || m.stage === 'DISSOLVED' || rainState?.finished) {
          dieInst.setMatrixAt(i, _zeroMat);
          retInst.setMatrixAt(i, _zeroMat);
          trailInst.setMatrixAt(i, _zeroMat);
          plumbInst.setMatrixAt(i, _zeroMat);
          retDataArr[i * 4 + 3] *= 0.82; // soft-rig.js lets the parked instance shrink away meanwhile
          trailDataArr[i * 2] *= 0.82;
          continue;
        }

        m.viewSnap = m.snapFlash > (m.viewSnap ?? 0) ? Math.min(m.snapFlash, (m.viewSnap ?? 0) + stepDt * 11) : Math.max(m.snapFlash, (m.viewSnap ?? 0) - stepDt * 5); // swells, never snaps
        const isFalling = m.stage === 'FALLING';
        const isEmbedded = m.stage === 'EMBEDDED' || m.stage === 'CHAIN_CHARGING';
        const isDetonated = m.stage === 'DETONATED';

        if (isFalling) {
          const p = m.progress;
          const x = m.skyX + (m.x - m.skyX) * p;
          const z = m.skyZ + (m.z - m.skyZ) * p;
          const y = m.y + m.scale * 0.45;
          _pos.set(x, y, z);
          _euler.set(m.spinYaw * 0.7, m.spinYaw, m.tiltAngle);
          _quat.setFromEuler(_euler);
          const sc = m.scale * (0.85 + 0.15 * p);
          _scale.set(sc, sc, sc);
          _mat.compose(_pos, _quat, _scale);
          dieInst.setMatrixAt(i, _mat);

          meteorDataArr[i * 4 + 0] = p * 0.65;
          meteorDataArr[i * 4 + 1] = m.isAccumulator ? 1.0 : 0.0;
          meteorDataArr[i * 4 + 2] = m.viewSnap;
          meteorDataArr[i * 4 + 3] = 0.0;

          // Floor Lock-On Reticle (Y = 0.032)
          _pos.set(m.x, 0.032, m.z);
          _quat.identity();
          _scale.set(m.radius, 1.0, m.radius);
          _mat.compose(_pos, _quat, _scale);
          retInst.setMatrixAt(i, _mat);
          retDataArr[i * 4 + 0] = p;
          retDataArr[i * 4 + 1] = m.isAccumulator ? 1.0 : 0.0;
          retDataArr[i * 4 + 2] = m.viewSnap;
          retDataArr[i * 4 + 3] = clamp(p * 3.5, 0.25, 1.0);

          // Atmospheric Re-Entry Plasma Comet Trail
          const trailLen = (m.isAccumulator ? 10.5 : 6.2) * (0.35 + 0.65 * p);
          const trailR = m.scale * 0.78;
          _pos.set(x, y, z);
          const dx = m.skyX - m.x;
          const dz = m.skyZ - m.z;
          const dy = Math.max(4.0, m.skyY);
          _axis.set(dx, dy, dz).normalize();
          _quat.setFromUnitVectors(THREE.Object3D.DEFAULT_UP, _axis);
          _scale.set(trailR, trailLen, trailR);
          _mat.compose(_pos, _quat, _scale);
          trailInst.setMatrixAt(i, _mat);
          trailDataArr[i * 2 + 0] = clamp(p * 1.4, 0.2, 1.0);
          trailDataArr[i * 2 + 1] = m.isAccumulator ? 1.0 : 0.0;

          // Vertical Laser Plumb-Line
          _pos.set(m.x, 0.04, m.z);
          _quat.identity();
          _scale.set(m.isAccumulator ? 1.8 : 1.0, MATRIX_METEOR_TUNING.skylightGateY, m.isAccumulator ? 1.8 : 1.0);
          _mat.compose(_pos, _quat, _scale);
          plumbInst.setMatrixAt(i, _mat);

          if (m.isAccumulator) {
            gyroGroup.visible = true;
            gyroGroup.position.set(x, y, z);
            gyroOuter.rotation.set(visualTime * 2.4, visualTime * 1.7, 0);
            gyroInner.rotation.set(-visualTime * 3.2, visualTime * 2.1, Math.PI * 0.35);
            const gScale = 1.0 + m.viewSnap * 0.35;
            gyroGroup.scale.set(gScale, gScale, gScale);
          }
        } else if (isEmbedded || isDetonated) {
          const charge = m.stage === 'CHAIN_CHARGING' ? m.chainChargeProgress : 0;
          const vib = charge > 0 ? Math.sin(visualTime * 14.0 + i) * 0.03 * charge : 0;
          const embedY = m.scale * 0.36 + (isDetonated ? m.dissolveProgress * 0.4 : 0);

          _pos.set(m.x + vib, embedY, m.z - vib);
          _axis.set(Math.cos(m.tiltAxis), 0, Math.sin(m.tiltAxis));
          _quat.setFromAxisAngle(_axis, m.tiltAngle);
          _qSpin.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, m.spinYaw);
          _quat.multiply(_qSpin);

          const swell = 1.0 + charge * 0.24;
          const sc = m.scale * swell * (isDetonated ? (1 - m.dissolveProgress * 0.35) : 1);
          _scale.set(sc, sc, sc);
          _mat.compose(_pos, _quat, _scale);
          dieInst.setMatrixAt(i, _mat);

          meteorDataArr[i * 4 + 0] = 0.25 + charge * 0.95;
          meteorDataArr[i * 4 + 1] = m.isAccumulator ? 1.0 : 0.0;
          meteorDataArr[i * 4 + 2] = charge > 0.78 ? (charge - 0.78) / 0.22 : 0.0;
          meteorDataArr[i * 4 + 3] = isDetonated ? m.dissolveProgress : 0.0;

          if (m.stage === 'CHAIN_CHARGING') {
            _pos.set(m.x, 0.034, m.z);
            _quat.identity();
            _scale.set(MATRIX_METEOR_TUNING.chainRadius, 1.0, MATRIX_METEOR_TUNING.chainRadius);
            _mat.compose(_pos, _quat, _scale);
            retInst.setMatrixAt(i, _mat);
            retDataArr[i * 4 + 0] = charge;
            retDataArr[i * 4 + 1] = 1.0;
            retDataArr[i * 4 + 2] = charge > 0.75 ? 1.0 : 0.0;
            retDataArr[i * 4 + 3] = 0.95;
          } else {
            retInst.setMatrixAt(i, _zeroMat);
            retDataArr[i * 4 + 3] *= 0.82; // soft-rig.js lets the parked instance shrink away meanwhile
          }

          trailInst.setMatrixAt(i, _zeroMat);
          plumbInst.setMatrixAt(i, _zeroMat);
          trailDataArr[i * 2] *= 0.82;
        }
      }

      dieInst.instanceMatrix.needsUpdate = true;
      meteorDataAttr.needsUpdate = true;
      retInst.instanceMatrix.needsUpdate = true;
      retDataAttr.needsUpdate = true;
      trailInst.instanceMatrix.needsUpdate = true;
      trailDataAttr.needsUpdate = true;
      plumbInst.instanceMatrix.needsUpdate = true;

      // 3. Custom GLSL 4-Way Orthogonal Matrix Shock-Cross Floor Trenches
      if (rainState && rainState.crossActive && rainState.accumulatorPos) {
        crossGroup.visible = true;
        crossGroup.position.set(Number(rainState.accumulatorPos.x || 0), 0.036, Number(rainState.accumulatorPos.z || 0));
        crossGroup.rotation.y = Number(rainState.crossYaw || 0);
        const fade = clamp(1.0 - Math.max(0, Number(rainState.crossProgress || 0) - 0.65) / 0.35, 0, 1);
        crossMat.uniforms.uProgress.value = Number(rainState.crossProgress || 0);
        crossMat.uniforms.uOpacity.value = 0.95 * fade;
      } else {
        crossGroup.visible = false;
        crossMat.uniforms.uOpacity.value = 0;
      }

      // 4. Volumetric 3D Optical-Fiber Resonant Chain Conduits
      const links = (rainState && rainState.chainCharging) ? rainState.chainLinks : [];
      const chainCharge = rainState && rainState.chainCharging
        ? clamp((rainState.elapsed - rainState.accumulatorImpactTime) / MATRIX_METEOR_TUNING.chainChargeSec, 0, 1)
        : 0;
      conduitMat.uniforms.uCharge.value += (chainCharge - conduitMat.uniforms.uCharge.value) * 0.22;

      for (let i = 0; i < MAX_LINKS; i++) {
        const lnk = links[i];
        if (!lnk) {
          conduitInst.setMatrixAt(i, _zeroMat);
          continue;
        }
        const dx = lnk.bx - lnk.ax;
        const dz = lnk.bz - lnk.az;
        const len = Math.max(0.01, Math.hypot(dx, dz));
        _pos.set(lnk.ax, 0.52, lnk.az);
        _axis.set(dx / len, 0, dz / len);
        _quat.setFromUnitVectors(THREE.Object3D.DEFAULT_UP, _axis);
        const thick = 0.85 + chainCharge * 0.9;
        _scale.set(thick, len, thick);
        _mat.compose(_pos, _quat, _scale);
        conduitInst.setMatrixAt(i, _mat);
      }
      conduitInst.instanceMatrix.needsUpdate = true;

      // 5. Pooled Shockwave Rings
      let hasActiveRing = false;
      for (let i = 0; i < MAX_RINGS; i++) {
        const r = rings[i];
        if (!r.active) {
          ringInst.setMatrixAt(i, _zeroMat);
          ringDataArr[i * 3 + 2] = 0;
          continue;
        }
        r.age += stepDt;
        const p = r.age / r.life;
        if (p >= 1) {
          r.active = false;
          ringInst.setMatrixAt(i, _zeroMat);
          ringDataArr[i * 3 + 2] = 0;
          continue;
        }
        hasActiveRing = true;
        const curR = r.maxR * (0.25 + 0.75 * (1 - Math.pow(1 - p, 2)));
        _pos.set(r.x, 0.038, r.z);
        _quat.identity();
        _scale.set(curR, 1.0, curR);
        _mat.compose(_pos, _quat, _scale);
        ringInst.setMatrixAt(i, _mat);
        ringDataArr[i * 3 + 0] = p;
        ringDataArr[i * 3 + 1] = r.isGold;
        ringDataArr[i * 3 + 2] = 1.0;
      }
      ringInst.instanceMatrix.needsUpdate = true;
      ringDataAttr.needsUpdate = true;

      // 6. Pooled Obsidian/Emerald Shatter Shards & Rising Data Cubes
      let hasActiveShard = false;
      for (let i = 0; i < MAX_SHARDS; i++) {
        const s = shards[i];
        if (!s.active) {
          shardInst.setMatrixAt(i, _zeroMat);
          continue;
        }
        s.age += stepDt;
        const p = s.age / s.life;
        if (p >= 1) {
          s.active = false;
          shardInst.setMatrixAt(i, _zeroMat);
          continue;
        }
        hasActiveShard = true;
        s.x += s.vx * stepDt;
        s.y += s.vy * stepDt;
        s.z += s.vz * stepDt;
        if (s.riseMode) {
          s.vx *= 0.96;
          s.vz *= 0.96;
        } else {
          s.vy -= 18.5 * stepDt;
          if (s.y < 0.08) {
            s.y = 0.08;
            s.vy *= -0.35;
            s.vx *= 0.72;
            s.vz *= 0.72;
          }
        }
        s.rx += 5.5 * stepDt;
        s.ry += 4.2 * stepDt;
        const sc = s.scale * (1 - p);
        _pos.set(s.x, s.y, s.z);
        _euler.set(s.rx, s.ry, 0);
        _quat.setFromEuler(_euler);
        _scale.set(sc, sc, sc);
        _mat.compose(_pos, _quat, _scale);
        shardInst.setMatrixAt(i, _mat);
      }
      shardInst.instanceMatrix.needsUpdate = true;

      // Hide entire group (0 WebGL draw calls!) whenever attack is idle/P1 and pools are empty
      const phaseOk = !simOrRainState?.boss || simOrRainState.boss.phase !== 1;
      root.visible = phaseOk && Boolean((rainState && !rainState.finished) || hasActiveRing || hasActiveShard);
    },

    dispose() {
      rig._disposed = true;
      if (cacheKey && _sceneRigCache.get(cacheKey) === rig) {
        _sceneRigCache.delete(cacheKey);
      }
      if (root.parent) root.parent.remove(root);
      gateGeo.dispose();
      gateMat.dispose();
      dieGeo.dispose();
      dieMat.dispose();
      retGeo.dispose();
      retMat.dispose();
      trailGeo.dispose();
      trailMat.dispose();
      plumbGeo.dispose();
      plumbMat.dispose();
      gyroOuter.geometry.dispose();
      gyroInner.geometry.dispose();
      gyroRingMat.dispose();
      armGeo.dispose();
      crossMat.dispose();
      conduitGeo.dispose();
      conduitMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      shardGeo.dispose();
      shardMat.dispose();
    },
  };

  renderCtx._matrixMeteorRig = rig;
  if (cacheKey) _sceneRigCache.set(cacheKey, rig);
  return rig;
}

// ============================================================================
// 6. CANONICAL ATTACK DEFINITION EXPORT (COMPATIBLE WITH @11, @19, @38, @16)
// ============================================================================

const T = MATRIX_METEOR_TUNING;

function startWindupHook(rawCtx) {
  const ctx = normalizeSimContext(rawCtx);
  const rainState = createMatrixRainState(rawCtx);
  registerLiveRainState(rainState);

  if (ctx.scratch && typeof ctx.scratch === 'object') {
    ctx.scratch.rainState = rainState;
  }

  // The one clock of the shower: the boss controller carries this along every step, from the button to the last cube,
  // also while Jett already does something else. Nothing else may step it.
  rainState.masterHazardId = ctx.spawnHazard({
    kind: 'matrix_meteor_rain_controller',
    owner: 'boss',
    attackId: 'p2_matrix_meteor',
    x: rainState.gateCenter.x,
    y: 0,
    z: rainState.gateCenter.z,
    radius: 0,
    detonateAt: null,
    tickDamage: 0,
    duration: rainState.totalDurationSec + 0.15,
    visualTag: 'p2_matrix_meteor',
    state: rainState,
    getVisibleTelegraphs: () => getVisibleTelegraphs(rainState),
    onTick(inst, dt, boss, world) {
      if (rainState.finished) { inst.expired = true; return; }
      const step = typeof dt === 'number' && Number.isFinite(dt) ? dt : (1 / 60);
      // Where the employee is right now: the cubes are aimed with it (hits are up to the engine).
      const p = world?.targetPos;
      const target = p ? { x: p.x, z: p.z, vx: world.targetVel?.x || 0, vz: world.targetVel?.z || 0, actionState: world.targetState } : null;
      const live = { ...rawCtx, boss: boss || rawCtx?.boss, target, input: boss?.attackContext?.scratch?.rainState === rainState ? boss.attackContext.input : null };
      if (target && !rainState.aimed) aimWholeShower(rainState, { ...live, input: null });
      if (!stepMatrixRain(rainState, live, step * T.clockRate)) inst.expired = true;
    },
  });

  // Fire initial t=0 cast skylight gate & 6-wing tractor beam cue immediately!
  stepMatrixRain(rainState, rawCtx, 0);
}

/** At the press of the button the attack doesn't know the employee yet; one step later it does and lays the cubes round him. */
function aimWholeShower(state, ctx) {
  state.aimed = true;
  const planned = createMatrixRainState(ctx);
  for (const key of ['mode', 'isSystolic', 'matrixYaw', 'gateCenter', 'totalDurationSec', 'meteors', 'accumulatorPos', 'crossYaw']) {
    state[key] = planned[key];
  }
}

function tickHook(rawCtx) {
  if (typeof rawCtx?.wasEmitted === 'function') return; // the engine's extra call
  const ctx = normalizeSimContext(rawCtx);
  if (!ctx.scratch?.rainState) return;
  ctx.setPoseHint(getMatrixMeteorPoseHint(ctx.elapsed));
}

function activeHook(rawCtx) {
  const ctx = normalizeSimContext(rawCtx);
  const rainState = ctx.scratch?.rainState;
  if (!rainState) return;
  if (typeof rawCtx?.wasEmitted === 'function') {
    rainState.hitCtx = rawCtx; // from now on the falling cubes can hit
    flushBlasts(rainState);
  }
  const f = getForwardFromYaw(readEntityYaw(ctx.boss, 0));
  ctx.applyBossImpulse(-f.x * 1.8, -f.z * 1.8, 0);
}

export const attack = {
  id: 'p2_matrix_meteor',
  ownsHits: true, // the cubes hit where they land, no stand-in
  name: 'Matrix-Core Meteor Rain',
  shortName: 'Matrix Meteors',
  phase: 2,

  // Locked 6x2 canonical slot + backward-compatible aliases
  slot: 'OVERCLOCK_TAP',
  charterSlot: 'slot6_tap',
  legacySlot: 'AREA_TAP',
  buttonGroup: 'OVERCLOCK',
  gesture: 'TAP',

  category: 'barrage',
  shortDesc: '3-wave sky bombardment of FP4 Matrix Dice & delayed Apex Accumulator (+ Forward/Overclock Systolic 4x4 grid!)',

  // Spec-verified numeric timing & damage envelope (notes/soulslike-combat-spec.md)
  windupSec: T.windupSec,
  activeSec: T.activeSec,
  recoverySec: T.recoverySec,
  cooldownSec: T.cooldownSec,
  heatCost: T.heatCost,
  overclockGain: T.overclockGain,
  overclockCost: 0,
  damage: T.wave1Damage,
  baseDamage: T.wave1Damage,

  // Tactical AI & WorkLink metadata
  minRange: 3.5,
  maxRange: 17.5,
  trackingSpeedMult: 0.48,
  hyperArmor: 0.65,
  hasHyperArmor: true,
  canFeint: true,
  isDelayedRollCatch: true,
  isAntiHeal: true,
  isGrab: false,
  isUnblockable: false,
  maxComboSteps: 1,
  tags: ['barrage', 'stamina_shred', 'multi_beat', 'zoning', 'delayed_finisher', 'anti_heal'],
  worklinkTags: ['barrage', 'stamina_shred', 'multi_beat', 'zoning', 'delayed_finisher', 'anti_heal'],

  worklinkMeta: {
    hasInnerDeadzone: true,
    innerDeadzoneRadius: T.innerDeadzoneRadius,
    hasDelayedFinisher: true,
    finisherTelegraphSec: T.accumulatorTelegraphSec,
    supportsPersistentWaves: true,
    counterHint: 'Rush inside his wings during the skylight lock-on, and wait for the gold ring on the giant cube!',
    chatCallouts: [
      'Watch the giant golden die — it drops way later than the small ones!',
      'There is a blind spot right under his wings while he casts the Matrix!',
      'Do not panic-roll the first cube — the second wave catches your recovery!',
      'Four-bit precision meteors?! Who approved the skylight aperture?!',
    ],
  },

  telegraph: {
    shape: TELEGRAPH_SHAPE.RING,
    innerRadius: T.innerDeadzoneRadius,
    radius: 13.5,
    followBoss: false,
    trackTarget: false,
    lockBeforeActiveSec: 0.18,
    color: '#1aff7a',
  },

  // Dynamic meteor & chain hitboxes are spawned precisely by stepMatrixRain()
  hitboxes: [],

  // Animation, voice & audio hooks (matches @23 boss-anim & @92 boss-sfx-layers)
  animId: 'p2_matrix_meteor',
  animAliases: ['p2_matrix_meteor', 'meteor'],
  voiceKey: 'jett_p2_matrix_meteor',
  barkLines: [
    'Let us scale the cluster.',
    'Four-bit precision. Zero survivors.',
    'Matrix multiply. Accumulate. Terminate.',
  ],
  sfxWindup: T.sfxCast,
  sfxActive: T.sfxMeteorFall,
  sfxImpact: T.sfxMeteorImpact,

  // @11 / @38 canonical hooks
  onWindup: startWindupHook,
  onTick: tickHook,
  onActive: activeHook,
  onRecovery(rawCtx) {
    const ctx = normalizeSimContext(rawCtx);
    ctx.setPoseHint(getMatrixMeteorPoseHint(T.windupSec + T.activeSec + 0.05));
  },
  onHit(rawCtx, hitResult) {
    const ctx = normalizeSimContext(rawCtx);
    const rainState = ctx.scratch?.rainState;
    if (rainState) {
      rainState.lastTargetHitTime = rainState.elapsed;
      rainState.totalHitsLanded++;
      const dmg = Number(hitResult?.damage ?? T.wave1Damage);
      if (Number.isFinite(dmg) && dmg > 0) {
        rainState.totalDamageDealt += dmg;
      }
    }
    // Espresso Flask Thermal Boil-Over: intercepting a retreating healer shatters their flask!
    if (isTargetHealing(ctx.target) || hitResult?.reason === 'HEAL_INTERCEPT') {
      if (typeof rawCtx?.shatterTargetFlask === 'function') {
        rawCtx.shatterTargetFlask(3.5);
      }
      const tPos = readEntityPos(ctx.target, 0, 0);
      ctx.emitVfx('matrix_heal_intercept', { x: tPos.x, y: 1.2, z: tPos.z, color: '#ffc845' });
      ctx.addCameraTrauma(0.40, 3.5);
    }
    if (hitResult?.isRollCatch || hitResult?.reason === 'ROLL_CATCH') {
      ctx.addCameraTrauma(0.35, 3.0);
    }
  },
  onFeint(rawCtx) {
    const ctx = normalizeSimContext(rawCtx);
    cancelUnlaunchedMatrixRain(ctx.scratch?.rainState, rawCtx);
  },
  onStaggerCancel(rawCtx) {
    const ctx = normalizeSimContext(rawCtx);
    cancelUnlaunchedMatrixRain(ctx.scratch?.rainState, rawCtx);
  },

  // @19 BossController alias hooks
  onWindupStart: startWindupHook,
  onWindupTick(attackContext, dt) {
    tickHook(attackContext, dt);
  },
  onActiveStart: activeHook,
  onActiveTick(attackContext, dt) {
    tickHook(attackContext, dt);
  },

  // Polymorphic persistent tick: handles BOTH onPersistentTick(rainState, ctx, dt)
  // AND onPersistentTick(ctx, dt) called standalone by @38 registry / @3 deep audit!
  createPersistentState: createMatrixRainState,
  onPersistentTick(arg1, arg2, arg3) {
    if (!arg1 || typeof arg1 !== 'object') return false;
    // Signature A: (rainState, ctx, dt)
    if (Array.isArray(arg1.meteors)) {
      return stepMatrixRain(arg1, arg2, typeof arg3 === 'number' ? arg3 : (1 / 60));
    }
    // Signature B: (ctx, dt)
    const rawCtx = arg1;
    const dt = typeof arg2 === 'number' && Number.isFinite(arg2) ? arg2 : Number(rawCtx.dt ?? (1 / 60));
    const directState =
      rawCtx.scratch?.rainState ||
      rawCtx.custom?.rainState ||
      rawCtx.boss?.activeAttack?.custom?.rainState ||
      null;
    if (directState && Array.isArray(directState.meteors) && !directState.finished) {
      if (rawCtx.tick !== undefined && directState._lastSteppedTick === rawCtx.tick) return true;
      if (rawCtx.tick !== undefined) directState._lastSteppedTick = rawCtx.tick;
      return stepMatrixRain(directState, rawCtx, dt);
    }
    // Also advance any live persistent rain instances cleanly (and prune completed ones)
    let anyActive = false;
    for (let i = _liveRainStates.length - 1; i >= 0; i--) {
      const st = _liveRainStates[i];
      if (!st || st.finished) {
        _liveRainStates.splice(i, 1);
        continue;
      }
      if (rawCtx.tick !== undefined && st._lastSteppedTick === rawCtx.tick) {
        anyActive = true;
        continue;
      }
      if (rawCtx.tick !== undefined) st._lastSteppedTick = rawCtx.tick;
      if (stepMatrixRain(st, rawCtx, dt)) {
        anyActive = true;
      } else {
        _liveRainStates.splice(i, 1);
      }
    }
    return anyActive;
  },
  getVisibleTelegraphs,
  getPoseHint: getMatrixMeteorPoseHint,

  // Browser-only Three.js + Custom GLSL Visuals Factory (never imported headlessly!)
  createVisuals,
  updateVisuals(THREE, renderCtx, simState, dt, existingRig) {
    if (!renderCtx && !existingRig) return null;
    const rig = existingRig || renderCtx?._matrixMeteorRig || (THREE ? createVisuals(THREE, renderCtx || {}) : null);
    if (!rig || typeof rig.update !== 'function') return null;
    if (renderCtx) renderCtx._matrixMeteorRig = rig;
    rig.update(simState, dt);
    return rig;
  },
  disposeVisuals(THREE, renderCtx) {
    // Handles both (THREE, renderCtx) per @16 vfx.js and (renderCtx) direct calls
    const targetCtx = renderCtx || THREE;
    if (targetCtx?._matrixMeteorRig) {
      targetCtx._matrixMeteorRig.dispose();
      targetCtx._matrixMeteorRig = null;
    }
  },
};

export default attack;
