/**
 * Phase 1 Attack 02 — SPINNING CHAIR CLEAVE ("360° Executive Pivot")
 * Owner: Session 27 (@attacks1)
 *
 * Signature delayed 360-degree centrifugal roll-catcher on Jett Mercer's executive chair.
 * Tuned to notes/soulslike-combat-spec.md (Archetype #2: Delayed Heavy / Roll-Catch)
 * and notes/art-direction-bible.md ("Dark Luxury Silicon Gothic").
 *
 * UNIVERSAL PURE-SIM & RENDER CONTRACT:
 * - ZERO top-level Three.js or DOM imports (100% Node 24 headless balance-sim safe!).
 * - Supports ALL THREE studio sim callers over one unified pure-sim state machine:
 *     1) P1AttackRegistry (@25): onStart(ctx) / onUpdate(inst, ctx, dt) / onCancel(inst, ctx, reason)
 *     2) BossController  (@19): onWindupStart / onWindupTick / onHoldTick / onActiveStart / onActiveTick / onRecoveryStart / onEnd
 *     3) GameEngine      (@11): onWindup / onTick / onActive / onRecovery / onHit
 * - Integrates cleanly with VFXManager.registerPluginVisuals (@16):
 *     createVisuals(THREE, ctx) / updateVisuals(THREE, ctx, simState, dt) / disposeVisuals(THREE, ctx)
 * - Uses canonical recorded Boss voice ('boss_p1_02_cleave': "Time for your 360 review!")
 *   and canonical studio SFX IDs from src/audio/boss-sfx-layers.js (@92).
 * - ZERO forbidden real names or trademarks.
 */

import {
  ATTACK_SLOTS,
  DAMAGE_TYPE,
  HITBOX_SHAPE,
  TELEGRAPH_SHAPE,
  WORLD,
} from '../../contracts/constants.js';
import { onOneClock } from '../one-clock.js';
import { glide } from './soft.js';
import { FLOOR, floorMark, floorY } from '../../render/floor-order.js';

// ============================================================================
// TUNABLE COMBAT SPEC (aligned with notes/soulslike-combat-spec.md @ 60Hz)
// ============================================================================
export const CHAIR_CLEAVE_CONFIG = Object.freeze({
  id: 'p1_chair_cleave',
  name: 'Spinning Chair Cleave',
  shortName: 'Chair Cleave',
  subtitle: 'The 360° Executive Pivot',
  phase: 1,
  slot: ATTACK_SLOTS.STRIKE_HOLD,
  registrySlot: 'light_hold',
  category: 'delayed',

  // Core envelope (Archetype #2: Delayed Heavy / Roll-Catch — anti-spam tuned per @25/@96!)
  windupSec: 0.62,                 // Base coil (0.40s) + min hitch tension (0.22s)
  coilDurationSec: 0.40,           // Initial windup before Margit hitch bait twitch
  releaseGlintLeadSec: 0.10,       // Mandatory final 100ms specular flash for fair AI/player reads
  activeSec: 0.86,                 // Covers Spin 1 + delayed centrifugal burst + Over-Torque Spin 2
  recoverySec: 0.88,               // Honest punishable opening (steam vent + silver-hair slick)
  overtorqueRecoveryAddSec: 0.26,  // Extra recovery penalty if player commits to 720° Over-Torque
  vertigoWindowSec: 5.5,           // Repeating Chair Cleave inside 5.5s triggers Executive Vertigo tax!
  vertigoRecoveryAddSec: 0.16,     // Extra dizzy recovery wobble if spammed back-to-back
  vertigoHeatAdd: 6,               // Extra bearing-overheat tax on consecutive spin spam
  momentumPivotMinSpeed: 3.0,      // Casting while rolling >= 3.0 m/s converts speed into Momentum Pivot!
  momentumPivotRadiusBonus: 0.35,  // +0.35m outer centrifugal reach on kinetic Momentum Pivot
  cooldownSec: 3.8,
  heatCost: 16,
  overtorqueHeatAdd: 6,
  overclockGain: 14,
  rollCatchOverclockBonus: 8,

  // Hold-to-Delay ("Margit Timing" — player controls release to defeat WorkLink learning!)
  holdWindow: Object.freeze({
    minSec: 0.0,
    maxSec: 0.62,                  // Total windup ranges 0.62s .. 1.24s
    overtorqueThresholdSec: 0.26,  // Holding >= 0.26s arms off-beat 2nd 360° over-rotation!
    trackRateRad: 1.65,            // Fair slow chair tracking during hold
    commitLockSec: 0.14,           // Facing locks cleanly before release
    bonusDamageMult: 1.16,
  }),

  // Spin 1: True rotating 360° swept blade sector (matched 1:1 to visual plasma ribbon!)
  spin1: Object.freeze({
    startSec: 0.0,
    durationSec: 0.25,             // Blistering 360° rotation in 15 frames
    sectorCount: 6,                // 6 non-overlapping 60° sequential cone sectors sweep 360°
    sectorAngleRad: Math.PI / 3,   // Exact 60° prevents adjacent sector double-hits!
    radius: 4.9,
    innerRadius: 0.0,              // Covers point-blank cleanly with ZERO separate overlapping chassis hitbox!
    damage: 102,                   // ~34% of 300 HP base employee (128 on 1.25x roll-catch!)
    staminaDamage: 55,             // Guard-breaks shield turtles (Toby)
    poiseDamage: 52,
    knockback: 7.4,
    hitstopSec: 0.085,
    driftSpeed: 9.2,               // Forward centrifugal slide (~2.1m)
    overtorqueDriftSpeed: 11.4,    // Stronger lunge when over-torqued (~2.7m)
    angularSpeedRad: 25.13,        // ~4 rev/s visual spin velocity
    propWreckRadius: 5.8,
    propWreckForce: 18.0,
  }),

  // Delayed Outer Centrifugal Backlash (+0.50s after Spin 1 start -> past 0.40s roll i-frames!)
  // Safe inside < 4.6m (rewards disciplined inward roll!), shreds outward back-rollers!
  centrifugal: Object.freeze({
    triggerSec: 0.50,
    durationSec: 0.20,
    innerRadius: 4.6,
    outerRadius: 7.5,
    damage: 54,
    staminaDamage: 28,
    poiseDamage: 26,
    knockback: 6.2,
    shardCountBase: 6,
    shardCountOvertorque: 8,
    shardSpawnRadius: 1.8,
    shardSpeed: 13.6,
    shardRadius: 0.40,
    shardLifeSec: 0.72,
    shardDamage: 34,
    shardStaminaDamage: 18,
    shardPoiseDamage: 16,
  }),

  // Over-Torque Bonus: Off-beat caster-catch stutter -> 2nd 360° spin ("Full 360° Synergy")
  spin2: Object.freeze({
    stutterStartSec: 0.26,
    startSec: 0.56,                // +0.56s gap from Spin 1 catches double panic-rollers!
    durationSec: 0.24,
    sectorCount: 6,
    sectorAngleRad: Math.PI / 3,
    radius: 5.35,
    damage: 76,
    staminaDamage: 48,
    poiseDamage: 46,
    knockback: 8.8,
    hitstopSec: 0.105,
    driftSpeed: 6.6,
    propWreckRadius: 6.4,
    propWreckForce: 22.0,
  }),

  // Canonical Studio SFX IDs (all verified in src/audio/boss-sfx-layers.js @92!)
  sfx: Object.freeze({
    telegraph: 'boss_telegraph_heavy',
    coil: 'boss_telegraph_heavy',
    hitch: 'boss_chair_brake',
    overtorque: 'boss_telegraph_heavy',
    snap: 'boss_telegraph_light',
    active: 'p1_02_cleave_spin',
    spin1: 'p1_02_cleave_spin',
    secondary: 'boss_chair_spin',
    centrifugal: 'boss_chair_spin',
    stutter: 'boss_chair_brake',
    spin2: 'p1_02_cleave_spin',
    vent: 'p2_09_thermal_vent',
    impact: 'boss_hit_heavy',
    rollCatch: 'boss_hitstop_crunch',
    guardBreak: 'boss_guard_break',
  }),

  // Canonical recorded Boss voice ID in src/audio/voice-boss-manifest.js (@90)
  voiceKey: 'boss_p1_02_cleave', // "Time for your 360 review!"

  barks: Object.freeze([
    'Time for your 360 review!',
    'Full 360 pivot.',
    'Let us circle back.',
    'Watch the torque.',
  ]),

  // WorkLink call-learning tags
  worklinkTags: Object.freeze([
    'spin',
    'delayed',
    'roll_catch',
    '360',
    'melee',
    'anti_flank',
    'guard_break',
    'hold_delay',
    'room_wreck',
  ]),
});

// Module-level cross-cast defaults & live visual bridge (resettable for deterministic tests!)
let _lastDefaultSpinDir = 1;
let _castSerial = 0;
let _lastCastSimTime = -999;
let _latestVisualState = null;

export function resetChairCleaveRuntime() {
  _lastDefaultSpinDir = 1;
  _castSerial = 0;
  _lastCastSimTime = -999;
  _latestVisualState = null;
}

export function getLatestChairCleaveVisualState() {
  return _latestVisualState;
}

// ============================================================================
// PURE-SIM MATH & ADAPTER HELPERS (Node 24 + Browser safe)
// ============================================================================

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function normalizeAngle(a) {
  let r = a;
  r = Number.isFinite(r) ? r - Math.PI * 2 * Math.round(r / (Math.PI * 2)) : 0;
  return r;
}

function lerpAngle(from, to, t) {
  return from + normalizeAngle(to - from) * clamp(t, 0, 1);
}

function getBossX(boss) {
  return Number(boss?.pos?.x ?? boss?.x ?? 0);
}

function getBossZ(boss) {
  return Number(boss?.pos?.z ?? boss?.z ?? 0);
}

function getBossYaw(boss) {
  return Number(boss?.facingYaw ?? boss?.yaw ?? 0);
}

function setBossYaw(boss, yaw) {
  if (!boss) return;
  if ('facingYaw' in boss) boss.facingYaw = yaw;
  if ('yaw' in boss) boss.yaw = yaw;
}

function setBossTilt(boss, pitch, roll) {
  if (!boss) return;
  if ('tiltX' in boss) boss.tiltX = pitch;
  if ('tiltZ' in boss) boss.tiltZ = roll;
  if ('tiltPitch' in boss) boss.tiltPitch = pitch;
  if ('tiltRoll' in boss) boss.tiltRoll = roll;
}

function setBossSpinVel(boss, spinVel, dt) {
  if (!boss) return;
  if ('angularVel' in boss) boss.angularVel = spinVel;
  if ('chairSpinVel' in boss) boss.chairSpinVel = spinVel;
  if ('chairYaw' in boss && dt > 0) {
    boss.chairYaw = normalizeAngle((boss.chairYaw || 0) + spinVel * dt);
  }
}

function getTargetPos(ctx) {
  const t = ctx?.target || ctx?.world?.targetPos || ctx?.targetPos || null;
  if (!t) return null;
  const x = Number(t.pos?.x ?? t.x);
  const z = Number(t.pos?.z ?? t.z);
  if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
  return { x, z };
}

function computeWallSafeImpulse(boss, dirX, dirZ, speed) {
  const wallLimit = (WORLD.ARENA_RADIUS || 18.0) - 1.3;
  const bx = getBossX(boss);
  const bz = getBossZ(boss);
  const dist = Math.hypot(bx, bz);
  if (dist > wallLimit - 2.0) {
    const outDot = (bx * dirX + bz * dirZ) / Math.max(0.001, dist);
    if (outDot > 0) {
      const dampen = clamp((wallLimit - dist) / 2.0, 0.15, 1.0);
      return { vx: dirX * speed * dampen, vz: dirZ * speed * dampen };
    }
  }
  return { vx: dirX * speed, vz: dirZ * speed };
}

function safeEmitVfx(ctx, kind, payload) {
  if (typeof ctx?.emitVfx === 'function') {
    // Support both GameEngine emitVfx(kind, payload) and Registry emitVfx({ type, ... })
    if (ctx.emitVfx.length === 1) {
      ctx.emitVfx({ type: kind, kind, attackId: CHAIR_CLEAVE_CONFIG.id, ...payload });
    } else {
      ctx.emitVfx(kind, payload);
    }
  } else if (typeof ctx?.emit === 'function') {
    ctx.emit('fx:vfx:burst', { kind, ...payload });
  }
}

function safeEmitSfx(ctx, id, opts) {
  if (!id) return;
  if (typeof ctx?.emitSfx === 'function') {
    ctx.emitSfx(id, opts);
  } else if (typeof ctx?.emit === 'function') {
    ctx.emit('audio:sfx', { id, ...opts });
  }
}

function safeSpawnTelegraph(ctx, spec) {
  if (typeof ctx?.spawnTelegraph === 'function') {
    return ctx.spawnTelegraph(spec);
  }
  if (typeof ctx?.emitTelegraph === 'function') {
    return ctx.emitTelegraph({
      id: spec.id || `${CHAIR_CLEAVE_CONFIG.id}_${spec.label || 'tel'}`,
      kind: String(spec.shape || 'circle').toLowerCase(),
      x: spec.x,
      z: spec.z,
      yaw: spec.yaw || 0,
      radius: spec.radius,
      innerRadius: spec.innerRadius || 0,
      outerRadius: spec.radius,
      progress: spec.progress ?? 0,
      dangerAt: spec.dangerAt ?? spec.duration ?? 0.5,
      color: spec.color || '#e6b84c',
    });
  }
  return null;
}

function safeSpawnHitbox(ctx, spec) {
  if (typeof ctx?.spawnHitbox === 'function') {
    ctx.spawnHitbox(spec);
    return;
  }
  if (typeof ctx?.emitHitbox === 'function') {
    ctx.emitHitbox({
      id: spec.hitId || `${CHAIR_CLEAVE_CONFIG.id}_hit`,
      kind: String(spec.shape || 'cone').toLowerCase(),
      x: spec.x,
      z: spec.z,
      yaw: spec.yaw || 0,
      radius: spec.radius,
      innerRadius: spec.innerRadius || 0,
      angle: spec.angle,
      damage: spec.damage,
      poiseDamage: spec.poiseDamage,
      staminaPressure: spec.staminaDamage,
      staminaDamage: spec.staminaDamage,
      knockback: spec.knockback,
      unblockable: Boolean(spec.unblockable),
      unparryable: false,
      guardBreak: (spec.staminaDamage || 0) >= 45,
      hitstop: spec.hitstopSec || CHAIR_CLEAVE_CONFIG.spin1.hitstopSec,
      isRollCatchCandidate: true,
      tag: spec.hitId || CHAIR_CLEAVE_CONFIG.id,
      hitOnceKey: spec.hitOnceKey || spec.hitId,
    });
    return;
  }
  if (typeof ctx?.emit === 'function') {
    ctx.emit('boss:attack_hitbox', spec);
  }
}

function safeSpawnProjectile(ctx, spec) {
  if (typeof ctx?.spawnProjectile === 'function') {
    return ctx.spawnProjectile(spec);
  }
  // Registry/BossController fallback: spawn self-advancing pure-sim projectile hazard!
  if (typeof ctx?.spawnHazard === 'function') {
    const wallR = (WORLD.ARENA_RADIUS || 18.0) - 0.5;
    return ctx.spawnHazard({
      id: `${CHAIR_CLEAVE_CONFIG.id}_shard_${_castSerial}_${Math.round(spec.x * 10)}_${Math.round(spec.z * 10)}`,
      kind: spec.kind,
      visualTag: spec.visualTag,
      duration: spec.lifeSec || 0.72,
      x: spec.x,
      y: spec.y,
      z: spec.z,
      vx: spec.vx,
      vz: spec.vz,
      radius: spec.radius,
      data: { hit: false },
      update(h, hctx, dt) {
        h.x += h.vx * dt;
        h.z += h.vz * dt;
        if (h.x * h.x + h.z * h.z >= wallR * wallR) {
          h.done = true;
          h.expired = true;
          return;
        }
        hctx?.emitHitbox?.({
          id: h.id,
          kind: 'circle',
          x: h.x,
          z: h.z,
          radius: h.radius,
          damage: spec.damage,
          poiseDamage: spec.poiseDamage,
          staminaPressure: spec.staminaDamage,
          knockback: spec.knockback || 4.0,
          hitstop: 0.045,
          isRollCatchCandidate: true,
          tag: `${CHAIR_CLEAVE_CONFIG.id}_shard`,
          hitOnceKey: h.id,
        });
      },
      onTick(h, dt) {
        h.x += h.vx * dt;
        h.z += h.vz * dt;
        if (h.x * h.x + h.z * h.z >= wallR * wallR) h.expired = true;
      },
    });
  }
  return null;
}

function safeCameraTrauma(ctx, amount, fovKick = 0) {
  if (typeof ctx?.addCameraTrauma === 'function') {
    ctx.addCameraTrauma(amount, fovKick);
  } else if (typeof ctx?.emit === 'function') {
    ctx.emit('fx:camera:trauma', { amount, fovKick });
  }
}

function safeBossImpulse(ctx, vx, vz, spin = 0) {
  if (typeof ctx?.applyBossImpulse === 'function') {
    ctx.applyBossImpulse(vx, vz, spin);
    return;
  }
  const b = ctx?.boss;
  if (!b) return;
  if (b.vel) {
    b.vel.x += vx;
    b.vel.z += vz;
  } else {
    b.vx = (b.vx || 0) + vx;
    b.vz = (b.vz || 0) + vz;
  }
  if ('angularVel' in b) b.angularVel = (b.angularVel || 0) + spin;
  if ('chairSpinVel' in b) b.chairSpinVel = (b.chairSpinVel || 0) + spin;
}

function safeWreckProps(ctx, x, z, radius, force) {
  if (typeof ctx?.wreckPropsInRadius === 'function') {
    ctx.wreckPropsInRadius(x, z, radius, force);
  } else if (typeof ctx?.applyRoomDestruction === 'function') {
    ctx.applyRoomDestruction(x, z, radius, clamp(force / 24, 0.4, 1.0), CHAIR_CLEAVE_CONFIG.id);
  } else if (typeof ctx?.emit === 'function') {
    ctx.emit('arena:wreck_radius', { x, z, radius, force, attackId: CHAIR_CLEAVE_CONFIG.id });
  }
}

// ============================================================================
// UNIFIED PURE-SIM CAST STATE MACHINE (shared by all 3 callers!)
// ============================================================================

function createInitialCastState(ctx) {
  _castSerial += 1;
  const boss = ctx?.boss || { x: 0, z: 0, yaw: 0 };
  const bx = getBossX(boss);
  const bz = getBossZ(boss);
  const byaw = getBossYaw(boss);
  const target = getTargetPos(ctx);

  // Player agency: lateral steer chooses CW (+1) vs CCW (-1) spin direction!
  // Otherwise bias toward target's strafe flank or alternate from last cast to foil WorkLink reads.
  let spinDir = _lastDefaultSpinDir;
  const moveX = ctx?.input?.moveX ?? ctx?.moveX ?? boss?.moveInputLocal?.x ?? 0;
  if (Math.abs(moveX) > 0.22) {
    spinDir = moveX > 0 ? 1 : -1;
  } else if (target) {
    const dx = target.x - bx;
    const dz = target.z - bz;
    // Right-handed Y-up (+Z forward) character right vector = (-cos(yaw), 0, +sin(yaw))
    const rightX = -Math.cos(byaw);
    const rightZ = Math.sin(byaw);
    const sideDot = dx * rightX + dz * rightZ;
    spinDir = Math.abs(sideDot) > 0.45 ? (sideDot >= 0 ? 1 : -1) : -_lastDefaultSpinDir;
  } else {
    spinDir = -_lastDefaultSpinDir;
  }
  _lastDefaultSpinDir = spinDir;

  let driftYaw = byaw;
  if (target) {
    const dx = target.x - bx;
    const dz = target.z - bz;
    if (dx * dx + dz * dz > 0.04) {
      driftYaw = Math.atan2(dx, dz);
    }
  }

  // Kinetic Momentum Pivot: launching out of a brisk chair roll converts momentum into tighter spin!
  const bvx = Number(boss?.vel?.x ?? boss?.vx ?? 0);
  const bvz = Number(boss?.vel?.z ?? boss?.vz ?? 0);
  const launchSpeed = Math.hypot(bvx, bvz);
  const momentumPivot = launchSpeed >= CHAIR_CLEAVE_CONFIG.momentumPivotMinSpeed;

  // Consecutive Spin "Executive Vertigo" anti-spam check
  const nowSim = Number(ctx?.simTime ?? boss?.simTime ?? _castSerial * 10);
  const vertigoTriggered =
    Number.isFinite(nowSim) &&
    _lastCastSimTime > -900 &&
    nowSim >= _lastCastSimTime &&
    nowSim - _lastCastSimTime <= CHAIR_CLEAVE_CONFIG.vertigoWindowSec;
  _lastCastSimTime = nowSim;

  const st = {
    serial: _castSerial,
    stage: 'WINDUP',
    phase: 'windup', // P1AttackRegistry string alias
    done: false,
    spinDir,
    momentumPivot,
    vertigoTriggered,
    startYaw: byaw,
    lockedYaw: byaw,
    driftYaw,
    elapsed: 0,
    windupElapsed: 0,
    holdElapsed: 0,
    activeElapsed: 0,
    recoveryElapsed: 0,
    maxHoldSeen: 0,
    overtorqued: false,
    overtorqueTelegraphSpawned: false,
    hitchFired: false,
    releaseGlintFired: false,
    spin1StartFired: false,
    spin1SectorsSpawned: 0,
    spin1HitLanded: false,
    spin1PropsWrecked: false,
    centrifugalFired: false,
    stutterFired: false,
    spin2StartFired: false,
    spin2SectorsSpawned: 0,
    spin2HitLanded: false,
    spin2PropsWrecked: false,
    recoveryInit: false,
    recoveryExtended: false,
    hitCount: 0,
    rollCatchCount: 0,
    // Visual snapshot read by createVisuals/updateVisuals & boss-anim.js
    visual: {
      serial: _castSerial,
      active: true,
      stage: 'WINDUP',
      spinDir,
      momentumPivot,
      vertigoTriggered,
      originX: bx,
      originZ: bz,
      baseYaw: byaw,
      bladeAngle: byaw - spinDir * 2.1,
      bladeExtend: 0,
      coilT: 0,
      holdT: 0,
      overtorqued: false,
      hitchPulse: 0,
      glintFlash: 0,
      spin1Progress: 0,
      spin2Progress: 0,
      centrifugalProgress: 0,
      stutterPulse: 0,
      steamVent: 0,
      skidAge: -1,
      chairTiltX: 0,
      chairTiltZ: 0,
      animPose: 'chair_cleave_coil',
      // One-shot burst counters observed by browser VFXManager bridge
      burstSeq: {
        hitch: 0,
        overtorque: 0,
        glint: 0,
        spin1: 0,
        centrifugal: 0,
        stutter: 0,
        spin2: 0,
      },
    },
  };

  _latestVisualState = st.visual;
  return st;
}

function getAttackBag(ctx) {
  if (!ctx) return null;
  if (ctx._chairCleaveState) return ctx._chairCleaveState;
  const host =
    (ctx?.boss?.activeAttack && ctx.boss.activeAttack.custom) ||
    (ctx && typeof ctx.scratch === 'object' && ctx.scratch !== null ? ctx.scratch : null);
  if (host) {
    if (!host.chairCleave) {
      host.chairCleave = createInitialCastState(ctx);
    }
    return host.chairCleave;
  }
  ctx._chairCleaveState = createInitialCastState(ctx);
  return ctx._chairCleaveState;
}

function spawnSweepSector(ctx, st, sectorIndex, isSpin2) {
  const boss = ctx.boss;
  const bx = getBossX(boss);
  const bz = getBossZ(boss);
  const cfg = isSpin2 ? CHAIR_CLEAVE_CONFIG.spin2 : CHAIR_CLEAVE_CONFIG.spin1;
  const stepAngle = (Math.PI * 2) / cfg.sectorCount;
  const leadOffset = -st.spinDir * 0.95;
  const sectorYaw = normalizeAngle(st.lockedYaw + leadOffset + st.spinDir * (sectorIndex * stepAngle));

  // Always update visual blade angle for crisp 360° ribbon sync,
  // but NEVER spawn extra damage sectors if this spin already landed a clean hit!
  st.visual.bladeAngle = sectorYaw + st.spinDir * (cfg.sectorAngleRad * 0.45);
  if ((!isSpin2 && st.spin1HitLanded) || (isSpin2 && st.spin2HitLanded)) return;

  const dmgMult = !isSpin2 && st.overtorqued ? CHAIR_CLEAVE_CONFIG.holdWindow.bonusDamageMult : 1.0;
  const damage = Math.round(cfg.damage * dmgMult);
  const hitKey = `${CHAIR_CLEAVE_CONFIG.id}_${st.serial}_${isSpin2 ? 'spin2' : 'spin1'}`;

  safeSpawnHitbox(ctx, {
    shape: HITBOX_SHAPE.CONE,
    x: bx,
    y: 0.9,
    z: bz,
    yaw: sectorYaw,
    radius: cfg.radius,
    innerRadius: 0.0,
    angle: cfg.sectorAngleRad,
    offsetForward: 0,
    offsetRight: 0,
    damage,
    staminaDamage: cfg.staminaDamage,
    poiseDamage: cfg.poiseDamage,
    knockback: cfg.knockback,
    damageType: isSpin2 ? DAMAGE_TYPE.SILICON_ENERGY : DAMAGE_TYPE.PHYSICAL,
    unblockable: false,
    isGrab: false,
    destroysProps: true,
    durationSec: cfg.durationSec / cfg.sectorCount,
    hitstopSec: cfg.hitstopSec,
    hitId: hitKey,
    hitOnceKey: hitKey,
    isDelayedRollCatch: true,
  });
}

function triggerCentrifugalBacklash(ctx, st) {
  const boss = ctx.boss;
  const bx = getBossX(boss);
  const bz = getBossZ(boss);
  const c = CHAIR_CLEAVE_CONFIG.centrifugal;
  const ringKey = `${CHAIR_CLEAVE_CONFIG.id}_${st.serial}_centrifugal_ring`;

  // 1. Expanding outer annulus hitbox (4.6m .. 7.5m, +0.35m on kinetic Momentum Pivot!)
  const outerR = c.outerRadius + (st.momentumPivot ? CHAIR_CLEAVE_CONFIG.momentumPivotRadiusBonus : 0);
  safeSpawnHitbox(ctx, {
    shape: HITBOX_SHAPE.RING,
    x: bx,
    y: 0.7,
    z: bz,
    yaw: getBossYaw(boss),
    innerRadius: c.innerRadius,
    radius: outerR,
    height: 1.5,
    offsetForward: 0,
    offsetRight: 0,
    damage: c.damage,
    staminaDamage: c.staminaDamage,
    poiseDamage: c.poiseDamage,
    knockback: c.knockback,
    damageType: DAMAGE_TYPE.SHOCKWAVE,
    unblockable: false,
    isGrab: false,
    destroysProps: true,
    durationSec: c.durationSec,
    hitId: ringKey,
    hitOnceKey: ringKey,
    isDelayedRollCatch: true,
  });

  // 2. Tangential spiral shrapnel projectiles (molten caster sparks + shredded 360-review NDA shards!)
  const count = st.overtorqued ? c.shardCountOvertorque : c.shardCountBase;
  const baseAngle = st.lockedYaw + st.spinDir * 0.35;
  for (let i = 0; i < count; i++) {
    const theta = baseAngle + (i / count) * Math.PI * 2;
    const launchAngle = theta + st.spinDir * 0.56; // 32° tangential ejection
    const spawnX = bx + Math.sin(theta) * c.shardSpawnRadius;
    const spawnZ = bz + Math.cos(theta) * c.shardSpawnRadius;
    const vx = Math.sin(launchAngle) * c.shardSpeed;
    const vz = Math.cos(launchAngle) * c.shardSpeed;

    safeSpawnProjectile(ctx, {
      kind: 'chair_cleave_nda_spark',
      owner: 'boss',
      attackId: CHAIR_CLEAVE_CONFIG.id,
      x: spawnX,
      y: 0.95,
      z: spawnZ,
      vx,
      vy: 0.25,
      vz,
      speed: c.shardSpeed,
      radius: c.shardRadius,
      damage: c.shardDamage,
      staminaDamage: c.shardStaminaDamage,
      poiseDamage: c.shardPoiseDamage,
      knockback: 4.2,
      damageType: DAMAGE_TYPE.SILICON_ENERGY,
      lifetime: c.shardLifeSec,
      lifeSec: c.shardLifeSec,
      maxLifeSec: c.shardLifeSec,
      destroysProps: true,
      visualTag: 'chair_cleave_nda_spark',
      spinDir: st.spinDir,
      color: st.overtorqued ? '#ffd666' : '#4cff1a',
    });
  }

  st.visual.burstSeq.centrifugal += 1;
  safeWreckProps(ctx, bx, bz, c.outerRadius + 0.4, 14.0);
  safeCameraTrauma(ctx, 0.34, 2.2);
  safeEmitSfx(ctx, CHAIR_CLEAVE_CONFIG.sfx.centrifugal, {
    pos: { x: bx, y: 0.8, z: bz },
    volume: 0.92,
    pitch: st.overtorqued ? 1.12 : 1.0,
  });
  safeEmitVfx(ctx, 'shockwave', {
    pos: { x: bx, y: 0.12, z: bz },
    color: st.overtorqued ? 0xffc845 : 0x4cff1a,
    scale: 1.08,
    meta: { radius: c.outerRadius, duration: 0.42, spinDir: st.spinDir, tag: 'chair_cleave_centrifugal' },
  });
}

// --- Unified stage step helpers ---

function beginWindup(ctx, st) {
  const boss = ctx.boss;
  const bx = getBossX(boss);
  const bz = getBossZ(boss);
  const byaw = getBossYaw(boss);

  st.stage = 'WINDUP';
  st.phase = 'windup';
  st.startYaw = byaw;
  st.lockedYaw = byaw;
  st.visual.stage = 'WINDUP';
  st.visual.animPose = 'chair_cleave_coil';
  st.visual.originX = bx;
  st.visual.originZ = bz;
  st.visual.baseYaw = byaw;
  _latestVisualState = st.visual;

  // Counter-torque chair coil kick + heel-brake settle
  safeBossImpulse(ctx, -Math.sin(byaw) * 1.4, -Math.cos(byaw) * 1.4, -3.4 * st.spinDir);

  // Outer dashed emerald centrifugal danger ring telegraph (4.6m .. 7.5m)
  safeSpawnTelegraph(ctx, {
    shape: TELEGRAPH_SHAPE.RING,
    innerRadius: CHAIR_CLEAVE_CONFIG.centrifugal.innerRadius,
    radius: CHAIR_CLEAVE_CONFIG.centrifugal.outerRadius,
    x: bx,
    z: bz,
    yaw: byaw,
    followBoss: true,
    lockBeforeActiveSec: 0.14,
    duration: CHAIR_CLEAVE_CONFIG.windupSec + CHAIR_CLEAVE_CONFIG.centrifugal.triggerSec,
    color: '#4cff1a',
    style: 'emerald',
    spinDir: st.spinDir,
    label: 'centrifugal_outer',
  });

  safeEmitSfx(ctx, CHAIR_CLEAVE_CONFIG.sfx.coil, {
    pos: { x: bx, y: 0.8, z: bz },
    volume: 0.86,
    pitch: 1.0,
  });
  safeEmitVfx(ctx, 'caster_sparks', {
    pos: { x: bx, y: 0.12, z: bz },
    scale: 1.25,
    meta: { tag: 'chair_cleave_coil', spinDir: st.spinDir, radius: CHAIR_CLEAVE_CONFIG.spin1.radius },
  });
}

function tickWindupStage(ctx, st, dt, delayHeldSec, totalWindupSec) {
  const boss = ctx.boss;
  const bx = getBossX(boss);
  const bz = getBossZ(boss);
  let byaw = getBossYaw(boss);

  st.windupElapsed += dt;
  const delayHeld = Math.max(0, delayHeldSec || 0);
  if (delayHeld > st.maxHoldSeen) st.maxHoldSeen = delayHeld;

  const coilT = clamp(st.windupElapsed / CHAIR_CLEAVE_CONFIG.coilDurationSec, 0, 1);
  const holdT = clamp(delayHeld / CHAIR_CLEAVE_CONFIG.holdWindow.maxSec, 0, 1);
  const remaining = Math.max(0, totalWindupSec - st.windupElapsed);

  const easeCoil = 1 - (1 - coilT) * (1 - coilT);
  const twistAngle = -st.spinDir * (2.25 * easeCoil + 0.35 * holdT);
  const tiltX = -0.22 * easeCoil - 0.08 * holdT;
  const tiltZ = st.spinDir * (0.18 * easeCoil + 0.08 * holdT);
  setBossTilt(boss, tiltX, tiltZ);
  if (boss && 'chairWheelSpin' in boss) {
    boss.chairWheelSpin = (boss.chairWheelSpin || 0) + dt * (8.0 + 18.0 * holdT);
  }

  // Fair tracking during coil & early hold; locks cleanly during final commit window!
  const target = getTargetPos(ctx);
  if (target && remaining > CHAIR_CLEAVE_CONFIG.holdWindow.commitLockSec) {
    const dx = target.x - bx;
    const dz = target.z - bz;
    if (dx * dx + dz * dz > 0.09) {
      const desiredYaw = Math.atan2(dx, dz);
      const trackRate =
        st.windupElapsed < CHAIR_CLEAVE_CONFIG.coilDurationSec
          ? 3.1
          : CHAIR_CLEAVE_CONFIG.holdWindow.trackRateRad;
      byaw = lerpAngle(byaw, desiredYaw, clamp(trackRate * dt, 0, 1));
      setBossYaw(boss, byaw);
    }
  }

  st.visual.originX = bx;
  st.visual.originZ = bz;
  st.visual.baseYaw = byaw;
  st.visual.bladeAngle = byaw + twistAngle;
  st.visual.bladeExtend = clamp(easeCoil * 1.15, 0, 1);
  st.visual.coilT = easeCoil;
  st.visual.holdT = holdT;
  st.visual.chairTiltX = tiltX;
  st.visual.chairTiltZ = tiltZ;

  // Emit continuous registry telegraph update when running under P1AttackRegistry
  if (typeof ctx?.emitTelegraph === 'function') {
    ctx.emitTelegraph({
      id: `${CHAIR_CLEAVE_CONFIG.id}_inner_${st.serial}`,
      kind: 'circle',
      x: bx,
      z: bz,
      radius: st.overtorqued ? CHAIR_CLEAVE_CONFIG.spin2.radius : CHAIR_CLEAVE_CONFIG.spin1.radius,
      progress: clamp(st.windupElapsed / Math.max(0.1, totalWindupSec), 0, 0.99),
      dangerAt: remaining,
      color: st.overtorqued ? '#ffd666' : '#e6b84c',
    });
  }

  // BEAT A: MARGIT HITCH TWITCH (at 0.40s — baits early panic-rollers!)
  if (!st.hitchFired && st.windupElapsed >= CHAIR_CLEAVE_CONFIG.coilDurationSec) {
    st.hitchFired = true;
    st.visual.hitchPulse = 1.0;
    st.visual.burstSeq.hitch += 1;
    st.visual.animPose = 'chair_cleave_hitch';
    st.visual.bladeAngle += st.spinDir * 0.22;
    safeEmitSfx(ctx, CHAIR_CLEAVE_CONFIG.sfx.hitch, {
      pos: { x: bx, y: 0.4, z: bz },
      volume: 0.85,
      pitch: 1.0,
    });
    safeEmitVfx(ctx, 'caster_sparks', {
      pos: { x: bx, y: 0.15, z: bz },
      scale: 1.75,
      meta: { tag: 'chair_cleave_hitch', spinDir: st.spinDir },
    });
  }

  // BEAT B: OVER-TORQUE ARMED (holding >= 0.26s unlocks off-beat 2nd 360° spin!)
  if (
    !st.overtorqued &&
    delayHeld >= CHAIR_CLEAVE_CONFIG.holdWindow.overtorqueThresholdSec
  ) {
    st.overtorqued = true;
    st.visual.overtorqued = true;
    st.visual.hitchPulse = 1.0;
    st.visual.burstSeq.overtorque += 1;
    st.visual.animPose = 'chair_cleave_overtorque_hold';

    if (!st.overtorqueTelegraphSpawned) {
      st.overtorqueTelegraphSpawned = true;
      safeSpawnTelegraph(ctx, {
        shape: TELEGRAPH_SHAPE.CIRCLE,
        radius: CHAIR_CLEAVE_CONFIG.spin2.radius,
        innerRadius: 0.5,
        x: bx,
        z: bz,
        yaw: byaw,
        followBoss: true,
        lockBeforeActiveSec: 0.12,
        duration: Math.max(0.35, remaining + CHAIR_CLEAVE_CONFIG.spin2.startSec),
        color: '#ffd666',
        style: 'gold',
        label: 'overtorque_spin2',
      });
    }

    safeCameraTrauma(ctx, 0.14, 1.4);
    safeEmitSfx(ctx, CHAIR_CLEAVE_CONFIG.sfx.overtorque, {
      pos: { x: bx, y: 0.8, z: bz },
      volume: 0.9,
      pitch: 1.18,
    });
    safeEmitVfx(ctx, 'shockwave', {
      pos: { x: bx, y: 0.2, z: bz },
      color: 0xffc845,
      scale: 0.65,
      meta: { radius: CHAIR_CLEAVE_CONFIG.spin2.radius, duration: 0.3, tag: 'chair_cleave_overtorque' },
    });
  }

  // BEAT C: MANDATORY 0.10s PRE-RELEASE SPECULAR GLINT (fair AI + player cue!)
  if (!st.releaseGlintFired && remaining <= CHAIR_CLEAVE_CONFIG.releaseGlintLeadSec) {
    st.releaseGlintFired = true;
    st.visual.glintFlash = 1.0;
    st.visual.burstSeq.glint += 1;
    safeEmitSfx(ctx, CHAIR_CLEAVE_CONFIG.sfx.snap, {
      pos: { x: bx, y: 1.4, z: bz },
      volume: 0.88,
      pitch: st.overtorqued ? 1.18 : 1.04,
    });
  }
}

function beginActive(ctx, st, delayHeldSec) {
  const boss = ctx.boss;
  const bx = getBossX(boss);
  const bz = getBossZ(boss);
  const byaw = getBossYaw(boss);
  const held = Math.max(st.maxHoldSeen, delayHeldSec || 0);

  st.overtorqued = st.overtorqued || held >= CHAIR_CLEAVE_CONFIG.holdWindow.overtorqueThresholdSec;
  st.stage = 'ACTIVE';
  st.phase = 'active';
  st.activeElapsed = 0;
  st.spin1StartFired = true;
  st.lockedYaw = byaw || st.startYaw;

  const target = getTargetPos(ctx);
  if (target) {
    const dx = target.x - bx;
    const dz = target.z - bz;
    if (dx * dx + dz * dz > 0.09) {
      st.driftYaw = Math.atan2(dx, dz);
    }
  } else {
    st.driftYaw = st.lockedYaw;
  }

  // Apply centrifugal forward chair drift + ferocious executive spin velocity!
  const driftSpeed = st.overtorqued
    ? CHAIR_CLEAVE_CONFIG.spin1.overtorqueDriftSpeed
    : CHAIR_CLEAVE_CONFIG.spin1.driftSpeed;
  const safeVel = computeWallSafeImpulse(
    boss,
    Math.sin(st.driftYaw),
    Math.cos(st.driftYaw),
    driftSpeed
  );
  safeBossImpulse(
    ctx,
    safeVel.vx,
    safeVel.vz,
    st.spinDir * CHAIR_CLEAVE_CONFIG.spin1.angularSpeedRad
  );

  // Fire initial sector 0 immediately on frame 0 of ACTIVE (innerRadius=0 covers point-blank w/ ZERO double-hit!)
  spawnSweepSector(ctx, st, 0, false);
  st.spin1SectorsSpawned = 1;

  if (st.overtorqued && boss && typeof boss.heat === 'number') {
    boss.heat = Math.min(100, boss.heat + CHAIR_CLEAVE_CONFIG.overtorqueHeatAdd);
  }

  st.visual.stage = 'ACTIVE';
  st.visual.overtorqued = st.overtorqued;
  st.visual.baseYaw = st.lockedYaw;
  st.visual.bladeExtend = 1.0;
  st.visual.skidAge = 0;
  st.visual.burstSeq.spin1 += 1;
  st.visual.animPose = st.overtorqued ? 'chair_cleave_spin_overtorque' : 'chair_cleave_spin';
  _latestVisualState = st.visual;

  safeCameraTrauma(ctx, st.overtorqued ? 0.36 : 0.24, st.overtorqued ? 3.8 : 2.4);
  safeEmitSfx(ctx, CHAIR_CLEAVE_CONFIG.sfx.spin1, {
    pos: { x: bx, y: 0.9, z: bz },
    volume: 0.96,
    pitch: st.overtorqued ? 1.08 : 1.0,
  });
  safeEmitVfx(ctx, 'shockwave', {
    pos: { x: bx, y: 0.14, z: bz },
    color: st.overtorqued ? 0xffc845 : 0x4cff1a,
    scale: 0.92,
    meta: { radius: CHAIR_CLEAVE_CONFIG.spin1.radius, duration: 0.34, tag: 'chair_cleave_spin1' },
  });
}

function tickActiveStage(ctx, st, dt) {
  const boss = ctx.boss;
  const bx = getBossX(boss);
  const bz = getBossZ(boss);

  if (!st.spin1StartFired) {
    beginActive(ctx, st, ctx?.delayHeldSec ?? st.holdElapsed ?? 0);
  }

  st.activeElapsed += dt;
  const t = st.activeElapsed;
  const s1 = CHAIR_CLEAVE_CONFIG.spin1;
  const s2 = CHAIR_CLEAVE_CONFIG.spin2;
  const cent = CHAIR_CLEAVE_CONFIG.centrifugal;

  // --- SPIN 1: Sequential 6-sector 360° angular sweep (0.00s -> 0.25s) ---
  if (t <= s1.durationSec + dt) {
    const spin1T = clamp(t / s1.durationSec, 0, 1);
    st.visual.spin1Progress = spin1T;
    if (boss && 'chairWheelSpin' in boss) {
      boss.chairWheelSpin = (boss.chairWheelSpin || 0) + dt * 36.0;
    }
    const tiltX = 0.14 * Math.sin(spin1T * Math.PI);
    const tiltZ = -st.spinDir * 0.26 * Math.sin(spin1T * Math.PI);
    setBossTilt(boss, tiltX, tiltZ);
    setBossSpinVel(boss, st.spinDir * s1.angularSpeedRad * (1 - spin1T * 0.3), dt);

    const targetSector = Math.min(s1.sectorCount - 1, Math.floor(spin1T * s1.sectorCount));
    while (st.spin1SectorsSpawned <= targetSector) {
      spawnSweepSector(ctx, st, st.spin1SectorsSpawned, false);
      st.spin1SectorsSpawned += 1;
    }

    if (!st.spin1PropsWrecked && t >= 0.08) {
      st.spin1PropsWrecked = true;
      safeWreckProps(ctx, bx, bz, s1.propWreckRadius, s1.propWreckForce);
    }
  } else {
    st.visual.spin1Progress = 1.0;
  }

  // --- DELAYED CENTRIFUGAL BACKLASH (+0.50s -> catches back-rollers!) ---
  if (!st.centrifugalFired && t >= cent.triggerSec) {
    st.centrifugalFired = true;
    triggerCentrifugalBacklash(ctx, st);
  }
  if (st.centrifugalFired) {
    st.visual.centrifugalProgress = clamp((t - cent.triggerSec) / (cent.durationSec + 0.18), 0, 1);
  }

  // --- OVER-TORQUE BONUS: OFF-BEAT STUTTER (0.26s) -> SPIN 2 (0.56s..0.80s) ---
  if (st.overtorqued) {
    if (!st.stutterFired && t >= s2.stutterStartSec) {
      st.stutterFired = true;
      st.visual.stutterPulse = 1.0;
      st.visual.glintFlash = 0.85;
      st.visual.burstSeq.stutter += 1;
      st.visual.animPose = 'chair_cleave_stutter';

      setBossSpinVel(boss, st.spinDir * 4.5, dt);
      const target = getTargetPos(ctx);
      if (target) {
        const dx = target.x - bx;
        const dz = target.z - bz;
        if (dx * dx + dz * dz > 0.09) {
          st.driftYaw = Math.atan2(dx, dz);
          st.lockedYaw = lerpAngle(st.lockedYaw, st.driftYaw, 0.35);
        }
      }

      safeEmitSfx(ctx, CHAIR_CLEAVE_CONFIG.sfx.stutter, {
        pos: { x: bx, y: 0.4, z: bz },
        volume: 0.9,
        pitch: 1.08,
      });
      safeEmitVfx(ctx, 'caster_sparks', {
        pos: { x: bx, y: 0.12, z: bz },
        scale: 2.0,
        meta: { tag: 'chair_cleave_stutter', spinDir: st.spinDir },
      });
    }

    if (!st.spin2StartFired && t >= s2.startSec) {
      st.spin2StartFired = true;
      st.visual.burstSeq.spin2 += 1;
      st.visual.animPose = 'chair_cleave_spin2';

      const safeVel2 = computeWallSafeImpulse(
        boss,
        Math.sin(st.driftYaw),
        Math.cos(st.driftYaw),
        s2.driftSpeed
      );
      safeBossImpulse(
        ctx,
        safeVel2.vx,
        safeVel2.vz,
        st.spinDir * (s1.angularSpeedRad * 1.12)
      );

      safeCameraTrauma(ctx, 0.42, 4.4);
      safeEmitSfx(ctx, CHAIR_CLEAVE_CONFIG.sfx.spin2, {
        pos: { x: bx, y: 0.9, z: bz },
        volume: 1.0,
        pitch: 1.14,
      });
      safeEmitVfx(ctx, 'shockwave', {
        pos: { x: bx, y: 0.16, z: bz },
        color: 0xffd666,
        scale: 1.05,
        meta: { radius: s2.radius, duration: 0.36, tag: 'chair_cleave_spin2' },
      });
    }

    if (st.spin2StartFired && t <= s2.startSec + s2.durationSec + dt) {
      const spin2T = clamp((t - s2.startSec) / s2.durationSec, 0, 1);
      st.visual.spin2Progress = spin2T;
      if (boss && 'chairWheelSpin' in boss) {
        boss.chairWheelSpin = (boss.chairWheelSpin || 0) + dt * 42.0;
      }
      const tiltX = 0.18 * Math.sin(spin2T * Math.PI);
      const tiltZ = -st.spinDir * 0.30 * Math.sin(spin2T * Math.PI);
      setBossTilt(boss, tiltX, tiltZ);
      setBossSpinVel(boss, st.spinDir * s1.angularSpeedRad * 1.12 * (1 - spin2T * 0.25), dt);

      const targetSector2 = Math.min(s2.sectorCount - 1, Math.floor(spin2T * s2.sectorCount));
      while (st.spin2SectorsSpawned <= targetSector2) {
        spawnSweepSector(ctx, st, st.spin2SectorsSpawned, true);
        st.spin2SectorsSpawned += 1;
      }

      if (!st.spin2PropsWrecked && t >= s2.startSec + 0.08) {
        st.spin2PropsWrecked = true;
        safeWreckProps(ctx, bx, bz, s2.propWreckRadius, s2.propWreckForce);
      }
    } else if (st.spin2StartFired) {
      st.visual.spin2Progress = 1.0;
    }
  } else if (t > s1.durationSec + 0.06) {
    setBossSpinVel(boss, (boss?.angularVel ?? boss?.chairSpinVel ?? 0) * Math.max(0, 1 - dt * 6.5), dt);
    setBossTilt(
      boss,
      (boss?.tiltX ?? boss?.tiltPitch ?? 0) * Math.max(0, 1 - dt * 5.0),
      (boss?.tiltZ ?? boss?.tiltRoll ?? 0) * Math.max(0, 1 - dt * 5.0)
    );
  }

  st.visual.originX = bx;
  st.visual.originZ = bz;
  st.visual.chairTiltX = boss?.tiltX ?? boss?.tiltPitch ?? 0;
  st.visual.chairTiltZ = boss?.tiltZ ?? boss?.tiltRoll ?? 0;
}

function beginRecovery(ctx, st) {
  const boss = ctx.boss;
  const bx = getBossX(boss);
  const bz = getBossZ(boss);

  st.recoveryInit = true;
  st.stage = 'RECOVERY';
  st.phase = 'recovery';
  st.recoveryElapsed = 0;
  st.visual.stage = 'RECOVERY';
  st.visual.animPose = 'chair_cleave_hair_slick';
  st.visual.steamVent = 1.0;

  // Honest risk/reward: Over-Torqued 720° AND consecutive-spin Executive Vertigo extend recovery!
  const extraRec =
    (st.overtorqued ? CHAIR_CLEAVE_CONFIG.overtorqueRecoveryAddSec : 0) +
    (st.vertigoTriggered ? CHAIR_CLEAVE_CONFIG.vertigoRecoveryAddSec : 0);
  if (extraRec > 0 && !st.recoveryExtended) {
    st.recoveryExtended = true;
    if (boss?.activeAttack) {
      boss.activeAttack.recoverySec =
        (boss.activeAttack.recoverySec || CHAIR_CLEAVE_CONFIG.recoverySec) + extraRec;
    }
    if (boss && typeof boss.stateDuration === 'number' && boss.state === 'RECOVERY') {
      boss.stateDuration += extraRec;
    }
  }
  if (st.vertigoTriggered && boss && typeof boss.heat === 'number') {
    boss.heat = Math.min(100, boss.heat + CHAIR_CLEAVE_CONFIG.vertigoHeatAdd);
  }

  safeEmitSfx(ctx, CHAIR_CLEAVE_CONFIG.sfx.vent, {
    pos: { x: bx, y: 0.6, z: bz },
    volume: 0.72,
    pitch: st.overtorqued ? 0.9 : 1.0,
  });
}

function tickRecoveryStage(ctx, st, dt) {
  const boss = ctx.boss;
  if (!st.recoveryInit) beginRecovery(ctx, st);
  st.recoveryElapsed += dt;

  const totalRec =
    boss?.activeAttack?.recoverySec ||
    CHAIR_CLEAVE_CONFIG.recoverySec +
      (st.overtorqued ? CHAIR_CLEAVE_CONFIG.overtorqueRecoveryAddSec : 0) +
      (st.vertigoTriggered ? CHAIR_CLEAVE_CONFIG.vertigoRecoveryAddSec : 0);
  const recT = clamp(st.recoveryElapsed / Math.max(0.1, totalRec), 0, 1);

  const wobble = Math.sin(st.recoveryElapsed * 14.0) * Math.exp(-st.recoveryElapsed * 4.5);
  setBossSpinVel(boss, (boss?.angularVel ?? boss?.chairSpinVel ?? 0) * Math.max(0, 1 - dt * 8.0), dt);
  setBossTilt(boss, -0.06 * (1 - recT), st.spinDir * 0.14 * wobble);

  st.visual.originX = getBossX(boss);
  st.visual.originZ = getBossZ(boss);
  st.visual.bladeExtend = clamp(1.0 - recT * 1.45, 0, 1);
  st.visual.steamVent = clamp(Math.sin(recT * Math.PI) * (st.overtorqued ? 1.25 : 0.9), 0, 1.25);
  st.visual.chairTiltX = boss?.tiltX ?? boss?.tiltPitch ?? 0;
  st.visual.chairTiltZ = boss?.tiltZ ?? boss?.tiltRoll ?? 0;

  if (recT >= 0.99) {
    st.visual.active = false;
    return true; // recovery finished
  }
  return false;
}

function decayVisualPulses(st, dt) {
  st.visual.hitchPulse = Math.max(0, st.visual.hitchPulse - dt * 4.5);
  st.visual.glintFlash = Math.max(0, st.visual.glintFlash - dt * 8.5);
  st.visual.stutterPulse = Math.max(0, st.visual.stutterPulse - dt * 4.0);
  if (st.visual.skidAge >= 0) st.visual.skidAge += dt;
}

// ============================================================================
// ATTACK DEFINITION EXPORT (Universal: @11 GameEngine + @19 Boss + @25 Registry)
// ============================================================================

export const attack = {
  id: CHAIR_CLEAVE_CONFIG.id,
  name: CHAIR_CLEAVE_CONFIG.name,
  shortName: CHAIR_CLEAVE_CONFIG.shortName,
  subtitle: CHAIR_CLEAVE_CONFIG.subtitle,
  phase: CHAIR_CLEAVE_CONFIG.phase,
  slot: CHAIR_CLEAVE_CONFIG.slot,
  registrySlot: CHAIR_CLEAVE_CONFIG.registrySlot,
  category: CHAIR_CLEAVE_CONFIG.category,
  family: 'aoe_spin',
  tacticalRole: 'Variable-delay 360° centrifugal cleave + outer shrapnel ring catching panic-rollers',
  gestureKbm: 'Hold LMB',
  gesturePad: 'Hold RB',
  shortDesc:
    'Hold LMB/RB to delay the coil. Releases a 360° centrifugal cleave + outer shrapnel ring; full charge adds an off-beat 2nd spin.',

  // Structured objects for P1AttackRegistry (@25)
  timing: {
    windup: CHAIR_CLEAVE_CONFIG.windupSec,
    active: CHAIR_CLEAVE_CONFIG.activeSec,
    recovery: CHAIR_CLEAVE_CONFIG.recoverySec,
    total: CHAIR_CLEAVE_CONFIG.windupSec + CHAIR_CLEAVE_CONFIG.activeSec + CHAIR_CLEAVE_CONFIG.recoverySec,
    holdWindow: CHAIR_CLEAVE_CONFIG.holdWindow,
  },
  resources: {
    cooldown: CHAIR_CLEAVE_CONFIG.cooldownSec,
    heatCost: CHAIR_CLEAVE_CONFIG.heatCost,
    ultCost: 0,
    ultGain: CHAIR_CLEAVE_CONFIG.overclockGain,
  },
  combat: {
    damage: CHAIR_CLEAVE_CONFIG.spin1.damage,
    poiseDamage: CHAIR_CLEAVE_CONFIG.spin1.poiseDamage,
    staminaPressure: CHAIR_CLEAVE_CONFIG.spin1.staminaDamage,
    minRange: 0.0,
    maxRange: CHAIR_CLEAVE_CONFIG.centrifugal.outerRadius,
    hyperArmor: 0.85,
    turnRate: 1.8,
    hitstop: CHAIR_CLEAVE_CONFIG.spin1.hitstopSec,
    unblockable: false,
    unparryable: false,
    guardBreak: true,
    antiHeal: false,
    roomDestruction: 0.72,
    rollCatchScore: 0.96,
  },

  // Flat aliases for src/contracts/attack.js (@11), BossController (@19), & spec-auditor (@7)
  windupSec: CHAIR_CLEAVE_CONFIG.windupSec,
  activeSec: CHAIR_CLEAVE_CONFIG.activeSec,
  recoverySec: CHAIR_CLEAVE_CONFIG.recoverySec,
  windup: CHAIR_CLEAVE_CONFIG.windupSec,
  active: CHAIR_CLEAVE_CONFIG.activeSec,
  recovery: CHAIR_CLEAVE_CONFIG.recoverySec,
  cooldownSec: CHAIR_CLEAVE_CONFIG.cooldownSec,
  cooldown: CHAIR_CLEAVE_CONFIG.cooldownSec,
  heatCost: CHAIR_CLEAVE_CONFIG.heatCost,
  overclockGain: CHAIR_CLEAVE_CONFIG.overclockGain,
  overclockCost: 0,
  damage: CHAIR_CLEAVE_CONFIG.spin1.damage,
  poiseDamage: CHAIR_CLEAVE_CONFIG.spin1.poiseDamage,
  staminaDamage: CHAIR_CLEAVE_CONFIG.spin1.staminaDamage,
  range: CHAIR_CLEAVE_CONFIG.spin1.radius,
  radius: CHAIR_CLEAVE_CONFIG.spin1.radius,
  arcRad: Math.PI * 2,
  spinVel: CHAIR_CLEAVE_CONFIG.spin1.angularSpeedRad,
  minRange: 0.0,
  maxRange: CHAIR_CLEAVE_CONFIG.centrifugal.outerRadius,
  trackingSpeedMult: 0.46,
  canFeint: true,
  isDelayedRollCatch: true,
  isAntiHeal: false,
  isGrab: false,
  isUnblockable: false,
  guardBreak: true,
  hasHyperArmor: true,
  hyperArmor: 0.85,
  hitstopTier: 'heavy',
  maxComboSteps: 1,
  holdWindow: CHAIR_CLEAVE_CONFIG.holdWindow,
  tags: CHAIR_CLEAVE_CONFIG.worklinkTags,
  safePocket: 'close_inward_after_spin1',

  // Public visual cue envelope for fair human-like AI (ZERO input reading!)
  visibleCue: Object.freeze({
    visualFamily: 'delayed_360_cleave',
    threatShape: 'circle',
    dangerRadius: CHAIR_CLEAVE_CONFIG.spin1.radius,
    outerDangerRadius: CHAIR_CLEAVE_CONFIG.centrifugal.outerRadius,
    apparentWindup: CHAIR_CLEAVE_CONFIG.windupSec,
    isDelayed: true,
    isAoE: true,
    isGrab: false,
    isUnblockable: false,
    hasReleaseGlint: true,
    releaseGlintLeadSec: CHAIR_CLEAVE_CONFIG.releaseGlintLeadSec,
  }),

  // Amber-gold diegetic telegraph per notes/soulslike-combat-spec.md (Amber-Gold = Delayed/Holdable!)
  telegraph: {
    shape: TELEGRAPH_SHAPE.CIRCLE,
    radius: CHAIR_CLEAVE_CONFIG.spin1.radius,
    innerRadius: 0.4,
    offsetForward: 0,
    offsetRight: 0,
    followBoss: true,
    trackTarget: false,
    lockBeforeActiveSec: CHAIR_CLEAVE_CONFIG.holdWindow.commitLockSec,
    color: '#e6b84c',
    style: 'amber',
  },

  // Dynamic 6-sector 360° blade arcs + delayed outer annulus are spawned cleanly by hooks
  hitboxes: [],

  staticHitboxSummary: Object.freeze([
    {
      label: 'Spin 1 360° Swept Cleave',
      shape: HITBOX_SHAPE.CYLINDER,
      radius: CHAIR_CLEAVE_CONFIG.spin1.radius,
      damage: CHAIR_CLEAVE_CONFIG.spin1.damage,
      staminaDamage: CHAIR_CLEAVE_CONFIG.spin1.staminaDamage,
      hitDelaySec: 0.04,
      durationSec: CHAIR_CLEAVE_CONFIG.spin1.durationSec,
    },
    {
      label: 'Delayed Centrifugal Outer Ring',
      shape: HITBOX_SHAPE.RING,
      innerRadius: CHAIR_CLEAVE_CONFIG.centrifugal.innerRadius,
      radius: CHAIR_CLEAVE_CONFIG.centrifugal.outerRadius,
      damage: CHAIR_CLEAVE_CONFIG.centrifugal.damage,
      staminaDamage: CHAIR_CLEAVE_CONFIG.centrifugal.staminaDamage,
      hitDelaySec: CHAIR_CLEAVE_CONFIG.centrifugal.triggerSec,
      durationSec: CHAIR_CLEAVE_CONFIG.centrifugal.durationSec,
    },
  ]),

  // Canonical Animation, Voice, and SFX hooks
  anim: 'p1_chair_cleave',
  animId: 'p1_chair_cleave',
  animPose: 'chair_cleave',
  voiceKey: CHAIR_CLEAVE_CONFIG.voiceKey,
  sfx: CHAIR_CLEAVE_CONFIG.sfx,
  sfxWindup: CHAIR_CLEAVE_CONFIG.sfx.coil,
  sfxActive: CHAIR_CLEAVE_CONFIG.sfx.spin1,

  // ==========================================================================
  // LIFECYCLE 1: P1AttackRegistry (@25) — onStart / onUpdate / onCancel
  // ==========================================================================
  onStart(ctx) {
    const st = createInitialCastState(ctx);
    beginWindup(ctx, st);
    return st;
  },

  onUpdate(inst, ctx, dt = 1 / 60) {
    if (!inst || inst.done) return 'done';
    inst.elapsed += dt;
    decayVisualPulses(inst, dt);

    const hw = CHAIR_CLEAVE_CONFIG.holdWindow;

    if (inst.phase === 'windup') {
      const totalW = CHAIR_CLEAVE_CONFIG.windupSec;
      tickWindupStage(ctx, inst, dt, 0, totalW);
      if (inst.windupElapsed >= totalW) {
        if (ctx?.input?.isHeld && hw && hw.maxSec > 0) {
          inst.phase = 'hold';
          inst.stage = 'WINDUP';
        } else {
          beginActive(ctx, inst, 0);
        }
      }
      return inst.phase;
    }

    if (inst.phase === 'hold') {
      inst.holdElapsed += dt;
      const totalW = CHAIR_CLEAVE_CONFIG.windupSec + hw.maxSec;
      tickWindupStage(ctx, inst, dt, inst.holdElapsed, totalW);
      if (!ctx?.input?.isHeld || inst.holdElapsed >= hw.maxSec) {
        beginActive(ctx, inst, inst.holdElapsed);
      }
      return inst.phase;
    }

    if (inst.phase === 'active') {
      tickActiveStage(ctx, inst, dt);
      const activeDur = inst.overtorqued
        ? CHAIR_CLEAVE_CONFIG.activeSec
        : Math.max(CHAIR_CLEAVE_CONFIG.centrifugal.triggerSec + CHAIR_CLEAVE_CONFIG.centrifugal.durationSec, 0.72);
      if (inst.activeElapsed >= activeDur) {
        beginRecovery(ctx, inst);
      }
      return inst.phase;
    }

    if (inst.phase === 'recovery') {
      const finished = tickRecoveryStage(ctx, inst, dt);
      if (finished) {
        inst.phase = 'done';
        inst.stage = 'DONE';
        inst.done = true;
        return 'done';
      }
      return 'recovery';
    }

    inst.done = true;
    return 'done';
  },

  onCancel(inst, ctx, _reason) {
    if (!inst) return;
    inst.done = true;
    inst.phase = 'done';
    inst.stage = 'DONE';
    if (inst.visual) {
      inst.visual.active = false;
      inst.visual.bladeExtend = 0;
      inst.visual.steamVent = 0;
    }
    if (ctx?.boss) {
      setBossSpinVel(ctx.boss, 0, 0);
      setBossTilt(ctx.boss, 0, 0);
    }
  },

  // ==========================================================================
  // LIFECYCLE 2: BossController (@19) — onWindupStart .. onEnd
  // ==========================================================================
  onWindupStart(attackCtx) {
    const st = createInitialCastState(attackCtx);
    attackCtx._chairCleaveState = st;
    beginWindup(attackCtx, st);
  },

  onWindupTick(attackCtx, dt) {
    const st = getAttackBag(attackCtx);
    if (!st) return;
    decayVisualPulses(st, dt);
    const totalW = attackCtx?.boss?.stateDuration || CHAIR_CLEAVE_CONFIG.windupSec;
    tickWindupStage(attackCtx, st, dt, 0, totalW);
  },

  onHoldTick(attackCtx, dt) {
    const st = getAttackBag(attackCtx);
    if (!st) return;
    decayVisualPulses(st, dt);
    const held = attackCtx?.boss?.holdDelayElapsed || (st.holdElapsed += dt);
    const totalW = CHAIR_CLEAVE_CONFIG.windupSec + CHAIR_CLEAVE_CONFIG.holdWindow.maxSec;
    tickWindupStage(attackCtx, st, dt, held, totalW);
  },

  onActiveStart(attackCtx) {
    const st = getAttackBag(attackCtx);
    if (!st) return;
    const held = attackCtx?.boss?.holdDelayElapsed || st.maxHoldSeen || 0;
    beginActive(attackCtx, st, held);
  },

  onActiveTick(attackCtx, dt) {
    const st = getAttackBag(attackCtx);
    if (!st) return;
    decayVisualPulses(st, dt);
    tickActiveStage(attackCtx, st, dt);
  },

  onRecoveryStart(attackCtx) {
    const st = getAttackBag(attackCtx);
    if (!st) return;
    beginRecovery(attackCtx, st);
  },

  onEnd(attackCtx, reason) {
    const st = attackCtx?._chairCleaveState;
    if (st) {
      attack.onCancel(st, attackCtx, reason);
    }
  },

  // ==========================================================================
  // LIFECYCLE 3: GameEngine / src/contracts/attack.js (@11)
  // ==========================================================================
  onWindup(ctx) {
    const st = getAttackBag(ctx);
    if (!st) return;
    beginWindup(ctx, st);
  },

  onActive(ctx) {
    const st = getAttackBag(ctx);
    if (!st) return;
    beginActive(ctx, st, ctx.delayHeldSec || 0);
  },

  onTick(ctx) {
    const boss = ctx?.boss;
    const dt = ctx?.dt || 1 / 60;
    const st = getAttackBag(ctx);
    if (!st || !boss) return;

    const stage = boss.activeAttack?.stage || st.stage || 'WINDUP';
    st.stage = stage;
    st.visual.stage = stage;
    decayVisualPulses(st, dt);

    if (stage === 'WINDUP') {
      const delayHeld = Math.max(0, ctx.delayHeldSec || 0);
      const totalW = (boss.activeAttack?.windupSec || CHAIR_CLEAVE_CONFIG.windupSec) + delayHeld;
      tickWindupStage(ctx, st, dt, delayHeld, totalW);
    } else if (stage === 'ACTIVE') {
      tickActiveStage(ctx, st, dt);
    } else if (stage === 'RECOVERY') {
      tickRecoveryStage(ctx, st, dt);
    }
  },

  onRecovery(ctx) {
    const st = getAttackBag(ctx);
    if (!st) return;
    beginRecovery(ctx, st);
  },

  onHit(ctx, hitResult) {
    const boss = ctx?.boss;
    const st = getAttackBag(ctx);
    if (st) {
      st.hitCount += 1;
      if (hitResult?.isRollCatch) st.rollCatchCount += 1;
      // Prevent any remaining rotating sectors in the same 360° spin from double-hitting the same target!
      if (st.activeElapsed < CHAIR_CLEAVE_CONFIG.spin1.durationSec + 0.08) {
        st.spin1HitLanded = true;
      } else if (st.overtorqued && st.activeElapsed >= CHAIR_CLEAVE_CONFIG.spin2.startSec - 0.02) {
        st.spin2HitLanded = true;
      }
    }

    const isRollCatch = Boolean(hitResult?.isRollCatch);
    const isGuardBreak = Boolean(hitResult?.guardBroken);
    const pos = hitResult?.pos || { x: getBossX(boss), y: 1.0, z: getBossZ(boss) };

    if (isRollCatch && boss && typeof boss.overclock === 'number') {
      boss.overclock = Math.min(100, boss.overclock + CHAIR_CLEAVE_CONFIG.rollCatchOverclockBonus);
    }

    safeCameraTrauma(ctx, isRollCatch || isGuardBreak ? 0.48 : 0.28, isRollCatch ? 4.5 : 2.2);
    const sfxId = isGuardBreak
      ? CHAIR_CLEAVE_CONFIG.sfx.guardBreak
      : isRollCatch
      ? CHAIR_CLEAVE_CONFIG.sfx.rollCatch
      : CHAIR_CLEAVE_CONFIG.sfx.impact;
    safeEmitSfx(ctx, sfxId, {
      pos,
      volume: isRollCatch || isGuardBreak ? 1.0 : 0.88,
      pitch: isRollCatch ? 1.1 : 1.0,
    });
    safeEmitVfx(ctx, isRollCatch ? 'roll_catch' : 'heavy_hit', {
      pos,
      meta: { isRollCatch, isGuardBreak, overtorqued: Boolean(st?.overtorqued) },
    });
  },

  // ==========================================================================
  // AAA BROWSER-ONLY 3D VISUALS (ZERO top-level Three.js imports!)
  // Fully compatible with VFXManager.registerPluginVisuals (@16) AND direct callers!
  // ==========================================================================
  createVisuals(THREE, ctx = {}) {
    const rig = createChairCleaveVisuals(THREE, ctx);
    if (ctx && typeof ctx === 'object') {
      ctx._chairCleaveRig = rig;
    }
    return rig;
  },

  updateVisuals(THREE, ctxOrRig, simState, dt = 1 / 60) {
    const rig = ctxOrRig?._chairCleaveRig || ctxOrRig;
    if (!rig || typeof rig.update !== 'function') return;
    rig.update(simState, dt, ctxOrRig?.vfx || null);
  },

  disposeVisuals(THREEOrRig, maybeCtx) {
    const rig = maybeCtx?._chairCleaveRig || THREEOrRig?._chairCleaveRig || THREEOrRig;
    if (rig && typeof rig.dispose === 'function') {
      rig.dispose();
    }
    if (maybeCtx && typeof maybeCtx === 'object') {
      maybeCtx._chairCleaveRig = null;
    }
  },
};

// ============================================================================
// CUSTOM THREE.JS + GLSL VISUAL RIG (Dark Luxury Silicon Gothic, Poster-Ready!)
// Pre-allocated pooled meshes & scratch math -> ZERO per-frame GC thrash!
// ============================================================================

function createNdaPaperTexture(THREE) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 160;
  const c = canvas.getContext('2d');
  if (!c) return null;

  // Crisp ivory executive memo stock with dark header & Verdant accent stripe
  c.fillStyle = '#ebeae2';
  c.fillRect(0, 0, 128, 160);
  c.fillStyle = '#11161b';
  c.fillRect(10, 10, 108, 14);
  c.fillStyle = '#4cff1a';
  c.fillRect(10, 26, 52, 4);

  // Redacted performance-review paragraphs
  c.fillStyle = '#2c333c';
  for (let row = 0; row < 7; row++) {
    const y = 38 + row * 12;
    c.fillRect(12, y, row % 3 === 2 ? 72 : 100, 4);
    if (row === 2 || row === 5) {
      c.fillStyle = '#0d1014';
      c.fillRect(42, y - 1, 56, 7);
      c.fillStyle = '#2c333c';
    }
  }

  // Diagonal crimson "360 REVIEW" stamp matching Jett's recorded line!
  c.save();
  c.translate(64, 98);
  c.rotate(-0.32);
  c.strokeStyle = '#ff2a4b';
  c.lineWidth = 4;
  c.strokeRect(-48, -14, 96, 28);
  c.fillStyle = '#ff2a4b';
  c.font = 'bold 14px monospace';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('360 REVIEW', 0, 1);
  c.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Procedural brushed-titanium VTX-9090 Silicon Torque-Blade prop
 * that telescopes out from Jett's jacket collar during Spinning Chair Cleave.
 */
function buildTorqueBladeMesh(THREE) {
  const bladeRoot = new THREE.Group();
  bladeRoot.name = 'ChairCleaveTorqueBlade';

  const gunmetalMat = new THREE.MeshStandardMaterial({
    color: 0x20262e,
    metalness: 0.92,
    roughness: 0.24,
  });
  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xd87a3c,
    metalness: 0.95,
    roughness: 0.2,
    emissive: 0x522106,
    emissiveIntensity: 0.55,
  });
  const plasmaEdgeMat = new THREE.MeshBasicMaterial({
    color: 0x6dff42,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.064, 0.50, 8), gunmetalMat);
  hilt.rotation.x = Math.PI * 0.5;
  hilt.position.set(-0.20, 0, 0.68);
  bladeRoot.add(hilt);

  // VTX-9090 Foundry chamfered triangular Prism heatsink crossguard collar
  const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.20, 3), gunmetalMat);
  guard.rotation.x = Math.PI * 0.5;
  guard.position.set(-0.18, 0.01, 0.96);
  bladeRoot.add(guard);

  const guardRing = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.022, 4, 3), copperMat);
  guardRing.position.set(-0.18, 0.01, 1.07);
  bladeRoot.add(guardRing);

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.22, 3.55), gunmetalMat);
  body.position.set(-0.16, 0, 2.82);
  bladeRoot.add(body);

  for (const side of [-1, 1]) {
    const busbar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 3.30, 6), copperMat);
    busbar.rotation.x = Math.PI * 0.5;
    busbar.position.set(-0.16 + side * 0.058, 0.06, 2.75);
    bladeRoot.add(busbar);
  }

  const edge = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.085, 3.82), plasmaEdgeMat);
  edge.position.set(-0.085, -0.065, 2.88);
  bladeRoot.add(edge);

  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.58, 4), plasmaEdgeMat);
  tip.rotation.x = Math.PI * 0.5;
  tip.position.set(-0.14, 0, 4.86);
  bladeRoot.add(tip);

  return { group: bladeRoot, edgeMat: plasmaEdgeMat, copperMat, gunmetalMat };
}

/**
 * Custom GLSL swept 360° emerald-gold plasma cleave ribbon.
 */
function buildPlasmaCleaveRibbon(THREE, innerR, outerR, colorHex, hotHex) {
  const segs = 72;
  const positions = new Float32Array((segs + 1) * 2 * 3);
  const uvs = new Float32Array((segs + 1) * 2 * 2);
  const indices = [];

  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const ang = u * Math.PI * 2;
    const s = Math.sin(ang);
    const c = Math.cos(ang);

    const vi = i * 2;
    positions[vi * 3 + 0] = s * innerR;
    positions[vi * 3 + 1] = 0.09 * Math.sin(ang * 2.0);
    positions[vi * 3 + 2] = c * innerR;
    uvs[vi * 2 + 0] = u;
    uvs[vi * 2 + 1] = 0.0;

    positions[(vi + 1) * 3 + 0] = s * outerR;
    positions[(vi + 1) * 3 + 1] = -0.06 * Math.sin(ang * 2.0);
    positions[(vi + 1) * 3 + 2] = c * outerR;
    uvs[(vi + 1) * 2 + 0] = u;
    uvs[(vi + 1) * 2 + 1] = 1.0;

    if (i < segs) {
      const a = vi;
      const b = vi + 1;
      const d = vi + 2;
      const e = vi + 3;
      indices.push(a, b, d, b, e, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uOpacity: { value: 0 },
      uSpinDir: { value: 1 },
      uColor: { value: new THREE.Color(colorHex) },
      uHotColor: { value: new THREE.Color(hotHex) },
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
      uniform float uSpinDir;
      uniform vec3 uColor;
      uniform vec3 uHotColor;
      varying vec2 vUv;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.12);
        return fract(p.x * p.y);
      }
      float noise2(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        float theta = uSpinDir > 0.0 ? vUv.x : (1.0 - vUv.x);
        float head = clamp(uProgress * 1.14, 0.0, 1.18);
        float trailLen = 0.58;
        float distBehind = head - theta;

        if (distBehind < 0.0 || distBehind > trailLen) discard;
        float age = distBehind / trailLen;

        float radialEdge = smoothstep(0.0, 0.24, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
        float razorEdge = smoothstep(0.66, 0.96, vUv.y) * (1.0 - age * 0.6);
        float streaks = noise2(vec2(theta * 18.0 - uTime * 9.0, vUv.y * 7.0));
        float dissolve = smoothstep(age * 0.72, age * 0.72 + 0.34, streaks + 0.26);

        float headFlare = exp(-age * 9.0);
        float tailFade = pow(1.0 - age, 1.42);

        vec3 col = mix(uColor, uHotColor, clamp(razorEdge * 1.15 + headFlare * 0.92, 0.0, 1.0));
        col *= (1.1 + razorEdge * 0.75 + headFlare * 0.85);

        float alpha = radialEdge * tailFade * dissolve * uOpacity;
        if (alpha < 0.006) discard;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 21;
  mesh.visible = false;
  return { mesh, mat };
}

/**
 * Custom GLSL diegetic obsidian floor torque ring:
 * - Amber-gold rotating directional chevrons (CW vs CCW!)
 * - Inward-contracting Margit hitch tension pulse
 * - Outer dashed emerald centrifugal boundary + cooling circular caster-skid ring!
 */
function buildFloorTorqueRing(THREE) {
  const outerMax = CHAIR_CLEAVE_CONFIG.centrifugal.outerRadius + 0.4;
  const geo = new THREE.PlaneGeometry(outerMax * 2, outerMax * 2);
  geo.rotateX(-Math.PI * 0.5);

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    uniforms: {
      uTime: { value: 0 },
      uTurn: { value: 0 },
      uSpinDir: { value: 1 },
      uCoilT: { value: 0 },
      uHoldT: { value: 0 },
      uHitchPulse: { value: 0 },
      uOvertorque: { value: 0 },
      uCentrifugalT: { value: 0 },
      uSkidHeat: { value: 0 },
      uOpacity: { value: 0 },
      uAmber: { value: new THREE.Color(0xe6b84c) },
      uEmerald: { value: new THREE.Color(0x4cff1a) },
      uHot: { value: new THREE.Color(0xfff3c4) },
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
      uniform float uTurn;
      uniform float uSpinDir;
      uniform float uCoilT;
      uniform float uHoldT;
      uniform float uHitchPulse;
      uniform float uOvertorque;
      uniform float uCentrifugalT;
      uniform float uSkidHeat;
      uniform float uOpacity;
      uniform vec3 uAmber;
      uniform vec3 uEmerald;
      uniform vec3 uHot;
      varying vec2 vUv;

      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;
        float ang = atan(p.x, p.y);

        float rInner = 0.62;
        float rOuter = 0.95;

        // 1. Primary amber-gold cleave boundary + rotating CW/CCW chevrons
        float innerRim = smoothstep(0.025, 0.0, abs(r - rInner));
        float chevBand = smoothstep(rInner - 0.14, rInner - 0.10, r) * (1.0 - smoothstep(rInner - 0.02, rInner, r));
        float chevWave = sin(ang * 12.0 - uSpinDir * uTurn - (rInner - r) * 28.0);
        float chevrons = smoothstep(0.55, 0.92, chevWave) * chevBand;

        // 2. Contracting Margit hitch tension ring
        float contractR = mix(rInner, 0.14, clamp(uHoldT * 0.85 + uHitchPulse * 0.45, 0.0, 1.0));
        float hitchRing = smoothstep(0.028, 0.0, abs(r - contractR)) * (0.4 + uHoldT * 0.9 + uHitchPulse * 1.4);

        // 3. Outer dashed emerald centrifugal boundary
        float outerDash = smoothstep(0.0, 0.3, sin(ang * 24.0 + uSpinDir * uTime * 3.0));
        float outerRim = smoothstep(0.018, 0.0, abs(r - rOuter)) * outerDash * 0.55;

        // 4. Expanding centrifugal shockwave annulus (fires at +0.50s!)
        float waveR = mix(0.58, 0.97, uCentrifugalT);
        float centWave = smoothstep(0.065, 0.0, abs(r - waveR)) * sin(uCentrifugalT * 3.14159) * 1.1;

        // 5. Cooling circular twin-track caster skid ring
        float skid1 = smoothstep(0.018, 0.0, abs(r - 0.15));
        float skid2 = smoothstep(0.018, 0.0, abs(r - 0.21));
        float skid = (skid1 + skid2) * uSkidHeat * 1.3;

        vec3 baseCol = mix(uAmber, uHot, clamp(uOvertorque * 0.55 + uHitchPulse * 0.6, 0.0, 1.0));
        vec3 col =
          baseCol * min(innerRim * 1.2 + chevrons * 0.95 + hitchRing * 0.9, 1.35) * uOpacity +
          uEmerald * (outerRim * uOpacity + centWave * 1.3) +
          mix(uEmerald, uHot, uSkidHeat) * skid;

        float alpha = clamp(
          (innerRim + chevrons * 0.7 + hitchRing * 0.8 + outerRim) * uOpacity +
          centWave * 0.85 +
          skid * 0.8,
          0.0,
          1.0
        );
        if (alpha < 0.005) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = floorY(FLOOR.RIM);
  mesh.frustumCulled = false;
  floorMark(mesh, FLOOR.RIM);
  return { mesh, mat };
}

/**
 * Derive a clean visual state whether driven by custom hooks, BossController snapshot,
 * or GameEngine simState.
 */
function resolveVisualState(rawState) {
  if (!rawState) return _latestVisualState;
  const direct =
    rawState?.boss?.activeAttack?.custom?.chairCleave?.visual ||
    rawState?.activeAttack?.custom?.chairCleave?.visual ||
    rawState?.chairCleave?.visual ||
    rawState?.custom?.chairCleave?.visual ||
    rawState?.visual;
  if (direct && typeof direct === 'object' && 'originX' in direct) {
    return direct;
  }

  // Fallback synthesis from BossController snapshot if attack hooks weren't ticked
  const boss = rawState?.boss || rawState;
  const isThisAttack =
    boss?.attackId === CHAIR_CLEAVE_CONFIG.id ||
    boss?.currentAttack === CHAIR_CLEAVE_CONFIG.id ||
    boss?.activeAttack?.attackId === CHAIR_CLEAVE_CONFIG.id;

  if (_latestVisualState && (_latestVisualState.active || (_latestVisualState.skidAge >= 0 && _latestVisualState.skidAge < 5.5))) {
    // Keep position smoothly locked to latest rendered boss coords if available!
    if (isThisAttack && boss) {
      _latestVisualState.originX = getBossX(boss);
      _latestVisualState.originZ = getBossZ(boss);
    }
    return _latestVisualState;
  }

  if (!isThisAttack || !boss) return null;

  const stName = String(boss.state || boss.actionState || '').toUpperCase();
  const prog = clamp(Number(boss.stateProgress ?? 0), 0, 1);
  const held = Number(boss.holdDelayElapsed ?? 0);
  const stage =
    stName === 'ACTIVE'
      ? 'ACTIVE'
      : stName === 'RECOVERY'
      ? 'RECOVERY'
      : stName.includes('WINDUP') || stName === 'PRE_COMMIT'
      ? 'WINDUP'
      : 'IDLE';

  if (stage === 'IDLE') return null;

  return {
    serial: 0,
    active: true,
    stage,
    spinDir: 1,
    originX: getBossX(boss),
    originZ: getBossZ(boss),
    baseYaw: getBossYaw(boss),
    bladeAngle: getBossYaw(boss) + (stage === 'ACTIVE' ? prog * Math.PI * 2 : -1.9),
    bladeExtend: stage === 'RECOVERY' ? clamp(1 - prog * 1.4, 0, 1) : 1.0,
    coilT: stage === 'WINDUP' ? prog : 1.0,
    holdT: clamp(held / CHAIR_CLEAVE_CONFIG.holdWindow.maxSec, 0, 1),
    overtorqued: held >= CHAIR_CLEAVE_CONFIG.holdWindow.overtorqueThresholdSec,
    hitchPulse: stage === 'WINDUP' && prog > 0.6 && prog < 0.8 ? 0.8 : 0,
    glintFlash: stage === 'WINDUP' && prog > 0.85 ? 1.0 : 0,
    spin1Progress: stage === 'ACTIVE' ? clamp(prog * 2.4, 0, 1) : 0,
    spin2Progress: stage === 'ACTIVE' && held >= 0.26 ? clamp((prog - 0.55) * 2.5, 0, 1) : 0,
    centrifugalProgress: stage === 'ACTIVE' ? clamp((prog - 0.45) * 2.2, 0, 1) : 0,
    stutterPulse: 0,
    steamVent: stage === 'RECOVERY' ? Math.sin(prog * Math.PI) : 0,
    skidAge: stage === 'ACTIVE' ? prog * 0.8 : stage === 'RECOVERY' ? 0.8 + prog : -1,
    chairTiltX: boss.tiltPitch ?? boss.tiltX ?? 0,
    chairTiltZ: boss.tiltRoll ?? boss.tiltZ ?? 0,
  };
}

/**
 * Full pooled Three.js VFX assembly for Spinning Chair Cleave.
 * Draw calls when active: ~8 (blade, ribbon1, ribbon2, floorRing, vortexRings, NDA InstancedMesh, Spark InstancedMesh, Steam InstancedMesh).
 */
export function createChairCleaveVisuals(THREE, ctx = {}) {
  const root = new THREE.Group();
  root.name = 'ChairCleaveVFXRoot';

  const blade = buildTorqueBladeMesh(THREE);
  blade.group.position.y = 0.96; // Millimeter-matched to Jett's seated outstretched wrist height (model-p1.js)
  blade.group.visible = false;
  root.add(blade.group);

  const ribbon1 = buildPlasmaCleaveRibbon(
    THREE,
    1.05, // Keeps Jett's iconic quilted-leather silhouette unobstructed in behind-boss gameplay cam!
    CHAIR_CLEAVE_CONFIG.spin1.radius,
    0x28d800,
    0xfff3c4
  );
  ribbon1.mesh.position.y = 0.94;
  root.add(ribbon1.mesh);

  const ribbon2 = buildPlasmaCleaveRibbon(
    THREE,
    1.05,
    CHAIR_CLEAVE_CONFIG.spin2.radius,
    0x4cff1a,
    0xffd666
  );
  ribbon2.mesh.position.y = 1.04;
  root.add(ribbon2.mesh);

  // Dynamic aerodynamic centrifugal wind-shear speed rings (3 tilted halos)
  const vortexGroup = new THREE.Group();
  const vortexMat = new THREE.MeshBasicMaterial({
    color: 0x8dff66,
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const vortexGeos = [];
  for (let i = 0; i < 3; i++) {
    const r = 2.0 + i * 1.15;
    const g = new THREE.RingGeometry(r, r + 0.09, 48, 1, 0, Math.PI * 1.35);
    g.rotateX(-Math.PI * 0.5);
    vortexGeos.push(g);
    const m = new THREE.Mesh(g, vortexMat);
    m.position.y = 0.45 + i * 0.42;
    m.rotation.z = (i - 1) * 0.08;
    vortexGroup.add(m);
  }
  vortexGroup.visible = false;
  root.add(vortexGroup);

  const floorRing = buildFloorTorqueRing(THREE);
  root.add(floorRing.mesh);

  // Specular anamorphic rimless-glasses diamond glint starburst (custom GLSL — zero hard box edges!)
  const glintGeo = new THREE.PlaneGeometry(1.1, 0.65);
  const glintMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uOpacity: { value: 0 },
      uColor: { value: new THREE.Color(0xfff7d6) },
      uRimColor: { value: new THREE.Color(0x4cff1a) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      uniform vec3 uColor;
      uniform vec3 uRimColor;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        // Razor-sharp horizontal anamorphic streak + delicate vertical glint + diamond core
        float hStreak = exp(-abs(p.y) * 18.0) * exp(-abs(p.x) * 2.2);
        float vStreak = exp(-abs(p.x) * 14.0) * exp(-abs(p.y) * 3.8);
        float core = exp(-length(p) * 5.2);
        float intensity = clamp(hStreak * 1.15 + vStreak * 0.85 + core * 1.4, 0.0, 2.2);
        float alpha = clamp(intensity * uOpacity, 0.0, 1.0);
        if (alpha < 0.01) discard;
        vec3 col = mix(uRimColor, uColor, clamp(core + hStreak * 0.65, 0.0, 1.0)) * (1.0 + intensity * 0.5);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  const glintGroup = new THREE.Group();
  const glintMesh = new THREE.Mesh(glintGeo, glintMat);
  glintMesh.position.z = 0.16; // Positioned right across Jett's rimless rectangular glasses!
  glintGroup.add(glintMesh);
  glintGroup.position.y = 1.54; // Exact rimless-glasses eye-level glint height (boss-p1-turnaround.png!)
  glintGroup.visible = false;
  root.add(glintGroup);

  // Instanced Swirling Shredded "360 REVIEW" NDA Memos (28 crisp fluttering sheets)
  const NDA_COUNT = 28;
  const ndaTex = createNdaPaperTexture(THREE);
  const ndaGeo = new THREE.PlaneGeometry(0.28, 0.36);
  const ndaMat = new THREE.MeshStandardMaterial({
    color: 0xf4f2e8,
    map: ndaTex || null,
    roughness: 0.72,
    metalness: 0.05,
    emissive: 0x102814,
    emissiveIntensity: 0.35,
    side: THREE.DoubleSide,
  });
  const ndaMesh = new THREE.InstancedMesh(ndaGeo, ndaMat, NDA_COUNT);
  ndaMesh.frustumCulled = false;
  ndaMesh.visible = false;
  root.add(ndaMesh);

  // Instanced Molten Caster Sparks (64 velocity-stretched HDR streaks)
  const SPARK_COUNT = 64;
  const sparkGeo = new THREE.BoxGeometry(0.032, 0.032, 0.34);
  const sparkMat = new THREE.MeshBasicMaterial({
    color: 0x9bff5e,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sparkMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, SPARK_COUNT);
  sparkMesh.frustumCulled = false;
  sparkMesh.visible = false;
  root.add(sparkMesh);

  // Instanced Hydraulic Coolant Steam Vent Plumes (18 soft additive puffs during recovery)
  const STEAM_COUNT = 18;
  const steamGeo = new THREE.IcosahedronGeometry(0.18, 1);
  const steamMat = new THREE.MeshBasicMaterial({
    color: 0x7affb0,
    transparent: true,
    opacity: 0.38,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const steamMesh = new THREE.InstancedMesh(steamGeo, steamMat, STEAM_COUNT);
  steamMesh.frustumCulled = false;
  steamMesh.visible = false;
  root.add(steamMesh);

  // Instanced Executive Vertigo Dizzy-Prisms (4 orbiting emerald-gold stars above silver hair ONLY on consecutive spin spam!)
  const VERTIGO_COUNT = 4;
  const vertigoGeo = new THREE.OctahedronGeometry(0.065, 0);
  const vertigoMat = new THREE.MeshBasicMaterial({
    color: 0xffd666,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const vertigoMesh = new THREE.InstancedMesh(vertigoGeo, vertigoMat, VERTIGO_COUNT);
  vertigoMesh.frustumCulled = false;
  vertigoMesh.visible = false;
  root.add(vertigoMesh);

  const ndaSeeds = Array.from({ length: NDA_COUNT }, (_, i) => ({
    angle0: (i / NDA_COUNT) * Math.PI * 2,
    radius0: 1.3 + (i % 7) * 0.48,
    height0: 0.35 + (((i * 37) % 100) / 100) * 1.45,
    spinRate: 4.5 + (i % 5) * 2.1,
    tumbleRate: 6.0 + (i % 4) * 3.4,
    outSpeed: 4.8 + (i % 6) * 1.2,
  }));

  const sparkSeeds = Array.from({ length: SPARK_COUNT }, (_, i) => ({
    casterIdx: i % 5,
    phase: (i / SPARK_COUNT) * Math.PI * 2,
    speed: 3.5 + (i % 8) * 1.35,
    lift: 0.4 + (i % 5) * 0.38,
  }));

  const dummy = new THREE.Object3D();
  const seenBurst = { serial: -1, hitch: 0, overtorque: 0, glint: 0, spin1: 0, centrifugal: 0, stutter: 0, spin2: 0 };
  let timeAcc = 0;
  let turn = 0; // way the chevrons have turned
  let sparkClock = 0;
  /** What the picture shows of the sim's switches: each value walks to its goal instead of jumping there. */
  const soft = { ring: 0, skid: 0, hitch: 0, hot: 0, glint: 0, nda: 0, spark: 0, vent: 0 };

  const parent = ctx?.rootGroup || ctx?.scene || null;
  if (parent && typeof parent.add === 'function') {
    parent.add(root);
  }

  return {
    root,

    update(rawState, dt = 1 / 60, vfxMgr = null) {
      timeAcc += dt;
      const vis = resolveVisualState(rawState);

      const isActive = Boolean(vis && (vis.active || (vis.skidAge >= 0 && vis.skidAge < 5.5)));
      root.visible = isActive;
      if (!isActive) return;

      const ox = vis.originX || 0;
      const oz = vis.originZ || 0;
      root.position.set(ox, 0, oz);
      const spinDir = vis.spinDir || 1;
      const stage = vis.active === false ? 'IDLE' : vis.stage || 'WINDUP';
      turn += dt * (5.0 + (vis.holdT || 0) * 3.0);

      // Trigger one-shot dynamic flash lights, decals & GPU particle bursts in VFXManager (@16)!
      const vfx = vfxMgr || ctx?.vfx || null;
      if (vfx && vis.burstSeq) {
        if (seenBurst.serial !== vis.serial) {
          seenBurst.serial = vis.serial;
          seenBurst.hitch = 0;
          seenBurst.overtorque = 0;
          seenBurst.glint = 0;
          seenBurst.spin1 = 0;
          seenBurst.centrifugal = 0;
          seenBurst.stutter = 0;
          seenBurst.spin2 = 0;
        }
        if (vis.burstSeq.glint > seenBurst.glint) {
          seenBurst.glint = vis.burstSeq.glint;
          vfx.spawnFlashLight?.({ x: ox, y: 1.6, z: oz }, 0xfff3c4, 9.0, 0.16);
        }
        if (vis.burstSeq.spin1 > seenBurst.spin1) {
          seenBurst.spin1 = vis.burstSeq.spin1;
          vfx.spawnFlashLight?.({ x: ox, y: 1.1, z: oz }, vis.overtorqued ? 0xffc845 : 0x4cff1a, 13.0, 0.32);
          vfx.spawnDecal?.({ pos: { x: ox, y: 0.02, z: oz }, type: 'skid', radius: 2.2, duration: 18, color: 0x4cff1a });
          vfx.spawnCasterSparks?.({ x: ox, y: 0.08, z: oz }, null, 2.4);
        }
        if (vis.burstSeq.centrifugal > seenBurst.centrifugal) {
          seenBurst.centrifugal = vis.burstSeq.centrifugal;
          vfx.spawnShockwave?.({
            pos: { x: ox, y: 0.09, z: oz },
            endRadius: CHAIR_CLEAVE_CONFIG.centrifugal.outerRadius + 0.3,
            duration: 0.42,
            color: vis.overtorqued ? 0xffc845 : 0x4cff1a,
            coreColor: 0xfff3c4,
          });
        }
        if (vis.burstSeq.spin2 > seenBurst.spin2) {
          seenBurst.spin2 = vis.burstSeq.spin2;
          vfx.spawnFlashLight?.({ x: ox, y: 1.2, z: oz }, 0xffd666, 16.0, 0.38);
          vfx.spawnCasterSparks?.({ x: ox, y: 0.08, z: oz }, null, 3.0);
        }
      }

      // 1. VTX-9090 Torque-Blade prop (extends on coil, flares copper/gold on Over-Torque!)
      const ext = clamp(vis.bladeExtend ?? 0, 0, 1);
      blade.group.visible = ext > 0.02;
      if (blade.group.visible) {
        blade.group.rotation.y = vis.bladeAngle || 0;
        blade.group.rotation.z = (vis.chairTiltZ || 0) * 0.7;
        blade.group.scale.set(1, 1, 0.25 + 0.75 * ext);
        blade.edgeMat.color.setHex(vis.overtorqued ? 0xffe478 : 0x52ff2a);
        blade.edgeMat.opacity = 0.84 + 0.06 * Math.sin(timeAcc * 7.0);
        blade.copperMat.emissiveIntensity = vis.overtorqued ? 1.85 : 0.55 + (vis.holdT || 0) * 0.8;
      }

      // 2. Swept 360° Plasma Cleave Ribbons (Spin 1 + Over-Torque Spin 2)
      const s1p = vis.spin1Progress || 0;
      const showR1 = stage === 'ACTIVE' && s1p > 0.001 && s1p < 1.0;
      ribbon1.mesh.visible = showR1;
      if (showR1) {
        ribbon1.mesh.rotation.y = (vis.baseYaw || 0) - spinDir * 0.95;
        ribbon1.mat.uniforms.uTime.value = timeAcc;
        ribbon1.mat.uniforms.uProgress.value = s1p;
        ribbon1.mat.uniforms.uSpinDir.value = spinDir;
        ribbon1.mat.uniforms.uOpacity.value = Math.sin(clamp(s1p, 0, 1) * Math.PI) * 1.08;
      }

      const s2p = vis.spin2Progress || 0;
      const showR2 = stage === 'ACTIVE' && Boolean(vis.overtorqued) && s2p > 0.001 && s2p < 1.0;
      ribbon2.mesh.visible = showR2;
      if (showR2) {
        ribbon2.mesh.rotation.y = (vis.baseYaw || 0) - spinDir * 0.95;
        ribbon2.mat.uniforms.uTime.value = timeAcc;
        ribbon2.mat.uniforms.uProgress.value = s2p;
        ribbon2.mat.uniforms.uSpinDir.value = spinDir;
        ribbon2.mat.uniforms.uOpacity.value = Math.sin(clamp(s2p, 0, 1) * Math.PI) * 1.18;
      }

      // 2b. Aerodynamic wind-shear vortex speed-lines
      vortexGroup.visible = showR1 || showR2;
      if (vortexGroup.visible) {
        vortexGroup.rotation.y += spinDir * dt * 9.0;
        vortexMat.color.setHex(showR2 ? 0xffdf78 : 0x7bff52);
        vortexMat.opacity = 0.44 * Math.min(1, Math.sin(clamp(showR2 ? s2p : s1p, 0, 1) * Math.PI) * 1.4);
      }

      // 3. Floor Diegetic Torque Ring + Cooling Caster Skid Burn
      const skidHeat = (soft.skid = glide(soft.skid, vis.skidAge >= 0 ? Math.exp(-vis.skidAge * 0.62) : 0, dt, 6, 3));
      const ringOp = (soft.ring = glide(
        soft.ring,
        stage === 'WINDUP' ? clamp((vis.coilT || 0) * 1.1, 0, 0.85) : stage === 'ACTIVE' ? 0.6 : 0.0,
        dt, 6, 2.2
      ));
      soft.hitch = glide(soft.hitch, vis.hitchPulse || 0, dt, 5, 3);
      soft.hot = glide(soft.hot, vis.overtorqued ? 1.0 : 0.0, dt, 4, 3);
      floorRing.mesh.visible = ringOp > 0.01 || skidHeat > 0.03 || (vis.centrifugalProgress || 0) > 0;
      if (floorRing.mesh.visible) {
        const u = floorRing.mat.uniforms;
        u.uTime.value = timeAcc;
        u.uTurn.value = turn;
        u.uSpinDir.value = spinDir;
        u.uCoilT.value = vis.coilT || 0;
        u.uHoldT.value = vis.holdT || 0;
        u.uHitchPulse.value = soft.hitch;
        u.uOvertorque.value = soft.hot;
        u.uCentrifugalT.value = vis.centrifugalProgress || 0;
        u.uSkidHeat.value = skidHeat;
        u.uOpacity.value = ringOp;
      }

      // 4. Rimless-Glasses / Blade Release Glint Starburst (0.10s pre-active cue!)
      const gf = (soft.glint = glide(soft.glint, vis.glintFlash || 0, dt, 8, 3));
      glintGroup.visible = gf > 0.03;
      if (glintGroup.visible) {
        glintMat.uniforms.uOpacity.value = clamp(gf, 0, 1);
        glintMat.uniforms.uRimColor.value.setHex(vis.overtorqued ? 0xffc845 : 0x4cff1a);
        const sc = 0.7 + gf * 0.85;
        glintGroup.scale.set(sc, sc, 1);
        glintGroup.rotation.y = vis.baseYaw || 0;
      }

      // 5. Instanced Swirling Shredded "360 REVIEW" NDA Memos
      soft.nda = glide(soft.nda, stage === 'ACTIVE' ? 1 : 0, dt, 8, 1.6);
      const showNda = soft.nda > 0.01;
      ndaMesh.visible = showNda;
      if (showNda) {
        const burstT = vis.centrifugalProgress || 0;
        for (let i = 0; i < NDA_COUNT; i++) {
          const seed = ndaSeeds[i];
          const orbitAng = seed.angle0 + spinDir * (timeAcc * seed.spinRate);
          const r = seed.radius0 + burstT * seed.outSpeed;
          const y = Math.max(0.08, seed.height0 + Math.sin(timeAcc * 4.0 + i) * 0.25 - burstT * 0.55);
          dummy.position.set(Math.sin(orbitAng) * r, y, Math.cos(orbitAng) * r);
          dummy.rotation.set(
            timeAcc * seed.tumbleRate,
            orbitAng + timeAcc * 3.0,
            timeAcc * (seed.tumbleRate * 0.7)
          );
          const sc = soft.nda;
          dummy.scale.set(sc, sc, sc);
          dummy.updateMatrix();
          ndaMesh.setMatrixAt(i, dummy.matrix);
        }
        ndaMesh.instanceMatrix.needsUpdate = true;
      }

      // 6. Instanced Molten Caster Sparks (spraying off 5 wheel positions!)
      const sparkGoal =
        stage === 'ACTIVE'
          ? 1.0
          : stage === 'WINDUP'
          ? clamp((vis.coilT || 0) * 0.65 + (vis.holdT || 0) * 0.6 + (vis.hitchPulse || 0), 0, 1)
          : 0.0;
      const sparkIntensity = (soft.spark = glide(soft.spark, sparkGoal, dt, 5, 3));
      sparkClock += dt * (2.6 + sparkIntensity * 2.2);
      sparkMesh.visible = sparkIntensity > 0.02;
      if (sparkMesh.visible) {
        sparkMat.color.setHex(vis.overtorqued ? 0xffd666 : 0x6dff42);
        for (let i = 0; i < SPARK_COUNT; i++) {
          const sp = sparkSeeds[i];
          const life = (sparkClock + sp.phase) % 1.0;
          const casterAng = (sp.casterIdx / 5) * Math.PI * 2 + (vis.baseYaw || 0) + spinDir * timeAcc * 14.0;
          const tangentAng = casterAng - spinDir * 1.15;
          const dist = 0.56 + life * sp.speed * (0.4 + sparkIntensity * 0.9);
          const x = Math.sin(casterAng) * 0.56 + Math.sin(tangentAng) * (dist - 0.56);
          const z = Math.cos(casterAng) * 0.56 + Math.cos(tangentAng) * (dist - 0.56);
          const y = 0.06 + life * sp.lift - life * life * 0.45;
          dummy.position.set(x, Math.max(0.03, y), z);
          dummy.rotation.set(0, tangentAng, 0);
          const s = (1.0 - life) * sparkIntensity;
          dummy.scale.set(s, s, s * (0.8 + sparkIntensity * 1.4));
          dummy.updateMatrix();
          sparkMesh.setMatrixAt(i, dummy.matrix);
        }
        sparkMesh.instanceMatrix.needsUpdate = true;
      }

      // 7. Twin Hydraulic Coolant Steam Plumes (clear visual recovery punish tell!)
      const vent = (soft.vent = glide(soft.vent, stage === 'RECOVERY' ? vis.steamVent || 0 : 0, dt, 3, 3));
      steamMesh.visible = vent > 0.04;
      if (steamMesh.visible) {
        steamMat.opacity = clamp(vent * 0.36, 0, 0.45);
        for (let i = 0; i < STEAM_COUNT; i++) {
          const side = i % 2 === 0 ? 1 : -1;
          const life = (timeAcc * 1.9 + i * 0.17) % 1.0;
          const sideAng = (vis.baseYaw || 0) + side * Math.PI * 0.5;
          const spread = 0.38 + life * 1.45;
          dummy.position.set(
            Math.sin(sideAng) * spread,
            0.34 + life * 0.85,
            Math.cos(sideAng) * spread
          );
          dummy.rotation.set(life * 2.0, i, life * 1.5);
          const sc = (0.45 + life * 1.65) * (1.0 - life * 0.7) * vent;
          dummy.scale.set(sc, sc, sc);
          dummy.updateMatrix();
          steamMesh.setMatrixAt(i, dummy.matrix);
        }
        steamMesh.instanceMatrix.needsUpdate = true;
      }
      // 8. Executive Vertigo Dizzy-Prisms (hilarious subtle anti-spam tell above Jett's silver hair!)
      const showVertigo = stage === 'RECOVERY' && Boolean(vis.vertigoTriggered) && vent > 0.08;
      vertigoMesh.visible = showVertigo;
      if (showVertigo) {
        vertigoMat.opacity = clamp(vent * 0.92, 0, 1);
        for (let i = 0; i < VERTIGO_COUNT; i++) {
          const ang = timeAcc * 5.8 * spinDir + (i / VERTIGO_COUNT) * Math.PI * 2;
          dummy.position.set(
            Math.sin(ang) * 0.34,
            1.88 + Math.sin(timeAcc * 7.5 + i * 1.5) * 0.04,
            Math.cos(ang) * 0.34
          );
          dummy.rotation.set(timeAcc * 4.0, ang, timeAcc * 3.0);
          const sc = 0.75 + 0.35 * Math.sin(timeAcc * 9.0 + i);
          dummy.scale.set(sc, sc, sc);
          dummy.updateMatrix();
          vertigoMesh.setMatrixAt(i, dummy.matrix);
        }
        vertigoMesh.instanceMatrix.needsUpdate = true;
      }
    },

    dispose() {
      if (root.parent) root.parent.remove(root);
      blade.group.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
      });
      blade.gunmetalMat.dispose();
      blade.copperMat.dispose();
      blade.edgeMat.dispose();
      ribbon1.mesh.geometry.dispose();
      ribbon1.mat.dispose();
      ribbon2.mesh.geometry.dispose();
      ribbon2.mat.dispose();
      for (const g of vortexGeos) g.dispose();
      vortexMat.dispose();
      floorRing.mesh.geometry.dispose();
      floorRing.mat.dispose();
      glintGeo.dispose();
      glintMat.dispose();
      ndaGeo.dispose();
      ndaMat.dispose();
      if (ndaTex) ndaTex.dispose();
      sparkGeo.dispose();
      sparkMat.dispose();
      steamGeo.dispose();
      steamMat.dispose();
      vertigoGeo.dispose();
      vertigoMat.dispose();
    },
  };
}

onOneClock(attack, { activeSpeed: 2 }); // sound, picture and hit of one blow in one moment

export default attack;
