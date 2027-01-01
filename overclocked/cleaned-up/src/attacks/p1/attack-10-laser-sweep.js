/**
 * src/attacks/p1/attack-10-laser-sweep.js
 * Phase 1 Attack #10 — KEYNOTE LASER SWEEP ("Next Slide — Path-Traced")
 * Owner: Session 35 (@attacks1)
 * Slot: ATTACK_SLOTS.KEYNOTE_HOLD (Hold Q / Hold X — slot3 Hold; alt alias special_fwd)
 *
 * Pure Native ES Module (.js):
 *  - ZERO top-level Three.js or DOM imports (100% headless Node 24 safe for @96 balance sims!)
 *  - Universal sim adapter: seamlessly supports src/contracts/attack.js, src/attacks/p1/registry.js,
 *    and src/boss/boss-controller.js lifecycles through one deterministic 60Hz core!
 *  - Custom AAA Three.js shader/mesh visuals via createVisuals(THREE, ctx) / updateVisuals(...) /
 *    disposeVisuals(...), directly integrated with src/render/vfx.js (VFXManager).
 *  - Zero forbidden real-world trademarks (strictly Verdant Silicon / KeyPulse / PrismTrace / WorkLink).
 *
 * Reverse-Soulslike Design (tuned to notes/soulslike-combat-spec.md):
 *  1. Clear 0.56s telegraph (Liquid-Cooled Prism Keynote Clicker + holographic targeting laser +
 *     diegetic floor sweep-arc with visible <2.8m close-in blindspot + final 0.10s white-gold
 *     Release Flash so fair human-like AI & players always read timing cleanly).
 *  2. Live Hold-to-Delay ("Optics Focus", up to +0.36s) & A/D sweep-direction steering (CW vs CCW)
 *     to outplay WorkLink call-learning and bait early rolls.
 *  3. Sweeping PrismTrace Emerald Laser (0.46s, ~108 deg arc, 2.8m..26m) with heavy rolly-chair
 *     photon recoil and caster sparks.
 *  4. Signature Twist A — Real-Time Wall Ray-Bounce ("Global Illumination"): Primary beam optically
 *     reflects off the curved glass penthouse perimeter (R = 17.8m), sweeping a secondary cyan-emerald
 *     reflected ray across edge-camping heal-fishers and shattering perimeter props.
 *  5. Signature Twist B — Delayed Domino Photonic Detonation Line ("Path-Traced"): Carves a glowing
 *     molten silicon scar & 9 sequential nodes along the swept floor arc; 0.52s after carving
 *     (mathematically exceeding 0.35-0.40s roll i-frames!), nodes erupt sequentially in 5.5m emerald
 *     crystalline photonic pillars catching i-frame rollers who stop to heal or sprint back over the trench!
 *  6. Environmental & Cross-Attack Synergies:
 *     - Ignites active Liquid-Coolant puddles (#08) sliced by the beam or domino pillars!
 *     - Triggers East Keynote Kitchen GPU Oven optical overheat when swept across (+19.6, 0)!
 *  7. Honest Counterplay: Deliberate <2.8m point-blank blindspot + 0.74s clicker-overheat vent recovery
 *     with slow turn rate so aggressive inward-rollers get a real flank punish window.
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
// TUNABLE COMBAT CONSTANTS (synced to notes/soulslike-combat-spec.md)
// ============================================================================

export const LASER_SWEEP_CONFIG = Object.freeze({
  id: 'p1_laser_sweep',
  name: 'Keynote Laser Sweep',
  shortName: 'Laser Sweep',
  subtitle: 'Next Slide — Path-Traced',
  slot: ATTACK_SLOTS.KEYNOTE_HOLD,
  slotAlias: 'special_fwd',

  // Timing envelope (Archetype #5: Long-Range Anti-Heal + Two-Beat Echo)
  windupSec: 0.56,            // spec: 0.48–0.65s
  releaseFlashSec: 0.10,      // spec: mandatory final 0.10s bright snap cue for fair AI/player reads
  holdMinSec: 0.0,
  holdMaxSec: 0.36,           // optional "Optics Focus" hold-delay to break WorkLink muscle memory
  activeSec: 0.46,            // spec: 0.20–0.50s sweep
  sweepSec: 0.34,             // the beam crosses its arc in this time, then burns on at the end of it
  recoverySec: 0.74,          // spec: 0.60–0.80s honest clicker overheat opening
  cooldownSec: 4.2,

  // Resources
  heatCost: 18,
  overclockGain: 12,
  overclockCost: 0,
  hyperArmor: 0.55,
  trackingSpeedMult: 0.42,
  turnRateRad: 1.6,           // rad/s during windup (locks before release flash!)
  trackingLockBeforeSec: 0.14,

  // Spatial geometry & optical ray-bounce
  blindspotRange: 2.8,        // deliberate close-in safe pocket for rush-in counterplay
  maxRange: 26.0,
  arenaWallRadius: 17.8,      // optical reflection perimeter (just inside 18.0m arena wall)
  emitterHeight: 1.38,        // Keynote Clicker world Y height
  emitterForwardOffset: 0.72,
  emitterRightOffset: 0.34,

  // Sweep arc (radians)
  baseSweepArcRad: 1.88,      // ~108 degrees
  overclockSweepArcRad: 2.18, // ~125 degrees at full Optics Focus hold
  baseBounceMaxLen: 17.5,
  overclockBounceMaxLen: 23.5,

  // Primary sweeping beam damage (Archetype #5 spec: 75–105 dmg, 30 stam, 0.075s hitstop)
  primaryDamage: 86,
  primaryOverclockBonus: 32,  // at max Optics Focus hold (total 118)
  chargeBonus: 0.3,           // bounce and floor blasts gain this share at full hold
  primaryStaminaDamage: 30,
  primaryPoiseDamage: 34,
  primaryKnockback: 7.5,
  primaryBeamWidth: 1.05,
  hitstopPrimarySec: 0.075,

  // Secondary Wall Ray-Bounce ("Global Illumination") beam damage
  bounceDamage: 58,
  bounceStaminaDamage: 24,
  bouncePoiseDamage: 24,
  bounceKnockback: 5.5,
  bounceBeamWidth: 0.82,
  hitstopBounceSec: 0.065,

  // Cross-Attack Synergy — 3x Wafer Prism Refraction Split (Laser #10 + Wafer Discus #03!)
  waferRefractRadius: 1.75,
  waferRefractDamage: 42,
  waferRefractStaminaDamage: 22,
  waferRefractPoiseDamage: 20,
  waferRefractLength: 13.5,
  waferRefractWidth: 0.72,
  waferRefractSpreadRad: 0.66, // +/- 38 deg fan + center ray

  // Delayed Domino Photonic Detonation Line ("Path-Traced" Two-Beat Echo!)
  detonationNodeCount: 9,
  detonationDelaySec: 0.52,   // spec: 0.48–0.62s gap mathematically exceeds 0.35–0.40s roll i-frames!
  detonationRadius: 1.55,
  detonationDamage: 52,
  detonationStaminaDamage: 24,
  detonationPoiseDamage: 28,
  detonationKnockback: 6.5,
  detonationActiveSec: 0.16,
  scarMinDist: 4.2,
  scarMaxDist: 15.6,

  // Chair physics recoil & room destruction
  chairRecoilImpulse: 5.2,    // backward kick from photon thrust
  chairSpinImpulse: 1.15,     // subtle swivel torque matching sweep direction
  propWreckRadius: 2.35,
  propWreckForce: 14.0,
  propWreckIntervalSec: 0.08,

  // East Keynote Kitchen GPU Oven optical synergy (Zone 02 @68)
  eastOvenX: 19.6,
  eastOvenZ: 0.0,
  eastOvenTriggerRadius: 3.4,

  // Hitbox slice cadence (30Hz swept segments -> zero tunneling across 60Hz ticks)
  beamSliceIntervalSec: 0.032,
  beamSliceDurationSec: 0.055,

  // Canonical audio IDs (verified 1:1 against src/audio/sfx-boss-manifest.js & voice-boss-manifest.js)
  sfxWindup: 'boss_telegraph_heavy',
  sfxReleaseFlash: 'p2_02_prism_chime',
  sfxActive: 'p1_10_laser_sweep',
  sfxDetonate: 'p1_10_laser_detonate',
  sfxVent: 'p2_09_thermal_vent',
  sfxChairRecoil: 'boss_chair_brake',
  sfxWallGlass: 'env_glass_shatter',
  sfxHitHeavy: 'boss_hit_heavy',
  voiceKey: 'boss_p1_10_laser',
});

// ============================================================================
// PURE MATHEMATICAL & OPTICAL GEOMETRY HELPERS (HEADLESS-SAFE)
// ============================================================================

export function normalizeAngle(a) {
  let r = a;
  r = Number.isFinite(r) ? r - Math.PI * 2 * Math.round(r / (Math.PI * 2)) : 0;
  return r;
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

/** World-convention forward unit vector for yaw (yaw = 0 faces +Z). */
export function forwardFromYaw(yaw) {
  return { x: Math.sin(yaw), z: Math.cos(yaw) };
}

/** World-convention true character-right unit vector (F x Up = (-cos(yaw), 0, sin(yaw))). */
export function rightFromYaw(yaw) {
  return { x: -Math.cos(yaw), z: Math.sin(yaw) };
}

/**
 * Exact 2D analytical ray-circle intersection & optical law-of-reflection bounce solver.
 * Solves ray P(t) = (ox, oz) + t * (dx, dz) against circle x^2 + z^2 = R^2.
 */
export function intersectRayArena(
  ox,
  oz,
  dx,
  dz,
  arenaRadius = LASER_SWEEP_CONFIG.arenaWallRadius,
  maxPrimaryLen = LASER_SWEEP_CONFIG.maxRange,
  maxBounceLen = LASER_SWEEP_CONFIG.baseBounceMaxLen
) {
  const b = ox * dx + oz * dz;
  const c = ox * ox + oz * oz - arenaRadius * arenaRadius;
  const disc = b * b - c;

  let hitWall = false;
  let primaryDist = maxPrimaryLen;

  if (disc >= 0) {
    const sqrtDisc = Math.sqrt(disc);
    let t = -b + sqrtDisc;
    if (c > 0 && -b - sqrtDisc > 0.05) {
      t = -b - sqrtDisc;
    }
    if (t > 0.25 && t <= maxPrimaryLen) {
      primaryDist = t;
      hitWall = true;
    }
  }

  const hx = ox + dx * primaryDist;
  const hz = oz + dz * primaryDist;

  if (!hitWall) {
    return {
      hitWall: false,
      primaryDist,
      hx,
      hz,
      nx: 0,
      nz: 0,
      rx: 0,
      rz: 0,
      bounceYaw: Math.atan2(dx, dz),
      bounceDist: 0,
      bx: hx,
      bz: hz,
    };
  }

  const hLen = Math.hypot(hx, hz) || 1;
  const nx = -hx / hLen;
  const nz = -hz / hLen;

  // Optical law of reflection: R = D - 2 * (D . N) * N
  const dDotN = dx * nx + dz * nz;
  let rx = dx - 2 * dDotN * nx;
  let rz = dz - 2 * dDotN * nz;
  const rLen = Math.hypot(rx, rz) || 1;
  rx /= rLen;
  rz /= rLen;

  const hDotR = hx * rx + hz * rz;
  const chordDist = Math.max(0, -2 * hDotR);
  const bounceDist = clamp(chordDist, 0, maxBounceLen);
  const bx = hx + rx * bounceDist;
  const bz = hz + rz * bounceDist;

  return {
    hitWall: true,
    primaryDist,
    hx,
    hz,
    nx,
    nz,
    rx,
    rz,
    bounceYaw: Math.atan2(rx, rz),
    bounceDist,
    bx,
    bz,
  };
}

/** Read boss position/yaw cleanly across BossState (`x,y,z,yaw`) and BossController (`pos,facingYaw`). */
function readBossTransform(boss) {
  if (!boss) return { x: 0, y: 0, z: 0, yaw: 0 };
  return {
    x: Number(boss.x ?? boss.pos?.x ?? 0),
    y: Number(boss.y ?? boss.pos?.y ?? 0),
    z: Number(boss.z ?? boss.pos?.z ?? 0),
    yaw: Number(boss.yaw ?? boss.facingYaw ?? 0),
  };
}

function readTargetTransform(target) {
  if (!target) return null;
  return {
    x: Number(target.x ?? target.pos?.x ?? 0),
    y: Number(target.y ?? target.pos?.y ?? 0),
    z: Number(target.z ?? target.pos?.z ?? 0),
    vx: Number(target.vx ?? target.vel?.x ?? 0),
    vz: Number(target.vz ?? target.vel?.z ?? 0),
    isHealing: Boolean(target.isHealing || target.actionState === 'HEALING' || target.state === 'heal'),
  };
}

/**
 * Computes exact primary + wall-bounce beam geometry from boss pose & current beam yaw.
 */
export function computeBeamGeometry(
  boss,
  beamYaw,
  chargeRatio = 0,
  cfg = LASER_SWEEP_CONFIG
) {
  const b = readBossTransform(boss);
  const fBoss = forwardFromYaw(b.yaw);
  const rBoss = rightFromYaw(b.yaw);
  const ox = b.x + fBoss.x * cfg.emitterForwardOffset + rBoss.x * cfg.emitterRightOffset;
  const oz = b.z + fBoss.z * cfg.emitterForwardOffset + rBoss.z * cfg.emitterRightOffset;
  const oy = b.y + cfg.emitterHeight;

  const dx = Math.sin(beamYaw);
  const dz = Math.cos(beamYaw);
  const maxBounceLen = lerp(cfg.baseBounceMaxLen, cfg.overclockBounceMaxLen, clamp(chargeRatio, 0, 1));
  const hit = intersectRayArena(ox, oz, dx, dz, cfg.arenaWallRadius, cfg.maxRange, maxBounceLen);

  // Active hitbox begins beyond the intentional close-in blindspot (2.8m)
  const activeStartDist = Math.min(cfg.blindspotRange, Math.max(0.5, hit.primaryDist - 0.5));
  const activeLen = Math.max(0, hit.primaryDist - activeStartDist);
  const startX = ox + dx * activeStartDist;
  const startZ = oz + dz * activeStartDist;

  return {
    ox,
    oy,
    oz,
    dx,
    dz,
    beamYaw,
    activeStartDist,
    activeLen,
    startX,
    startZ,
    ...hit,
  };
}

/** Shortest squared distance from point (px, pz) to 2D line segment A->B. */
export function pointToSegmentDistSq(px, pz, ax, az, bx, bz) {
  const abx = bx - ax;
  const abz = bz - az;
  const abLenSq = abx * abx + abz * abz;
  if (abLenSq <= 1e-8) {
    const dx = px - ax;
    const dz = pz - az;
    return { distSq: dx * dx + dz * dz, t: 0, cx: ax, cz: az };
  }
  const t = clamp(((px - ax) * abx + (pz - az) * abz) / abLenSq, 0, 1);
  const cx = ax + abx * t;
  const cz = az + abz * t;
  const dx = px - cx;
  const dz = pz - cz;
  return { distSq: dx * dx + dz * dz, t, cx, cz };
}

/**
 * Picks CW (-1) vs CCW (+1) sweep direction from player input or target lateral motion.
 * Player A/D or Left-Stick steering overrides neutral so bosses can intentionally mix up
 * WorkLink call-learning reads!
 */
export function resolveSweepDirection(boss, target, moveX = 0, randVal = 0.5) {
  if (moveX < -0.22) return 1;
  if (moveX > 0.22) return -1;

  const b = readBossTransform(boss);
  const t = readTargetTransform(target);
  if (t && (Math.abs(t.vx) > 0.4 || Math.abs(t.vz) > 0.4)) {
    const r = rightFromYaw(b.yaw);
    const latVel = t.vx * r.x + t.vz * r.z;
    if (Math.abs(latVel) > 0.4) {
      return latVel > 0 ? -1 : 1;
    }
  }
  return randVal >= 0.5 ? 1 : -1;
}

// ============================================================================
// CONTEXT ADAPTER HELPERS (BRIDGES CONTRACTS + REGISTRY + BOSS-CONTROLLER)
// ============================================================================

function getAttackBag(ctx, explicitBag = null) {
  if (explicitBag && typeof explicitBag === 'object') return explicitBag;
  if (!ctx) return {};
  if (ctx._bag && typeof ctx._bag === 'object') return ctx._bag;
  if (ctx.scratch && typeof ctx.scratch === 'object' && !Array.isArray(ctx.scratch)) {
    return ctx.scratch;
  }
  if (ctx.boss?.activeAttack?.custom) {
    return ctx.boss.activeAttack.custom;
  }
  if (Array.isArray(ctx.scratch)) {
    if (!ctx.scratch[0] || typeof ctx.scratch[0] !== 'object') {
      ctx.scratch[0] = {};
    }
    return ctx.scratch[0];
  }
  ctx._bag = {};
  return ctx._bag;
}

function getSafeInput(ctx) {
  const inp = ctx?.input || ctx?.boss?.input || ctx?.world?.input || null;
  return {
    moveX: Number(inp?.steerX ?? inp?.moveX ?? inp?.relRight ?? 0), // right = +1, as the player sees it
    moveZ: Number(inp?.moveZ ?? inp?.moveY ?? inp?.relFwd ?? 0),
    isHeld: Boolean(inp?.isHeld ?? inp?.attackHeld ?? false),
    holdDuration: Number(ctx?.delayHeldSec ?? inp?.holdDuration ?? inp?.holdTime ?? ctx?.boss?.holdDelayElapsed ?? 0),
  };
}

function getSafeTarget(ctx) {
  return ctx?.target || ctx?.world?.employee || ctx?.world?.target || ctx?.aim || null;
}

/** The engine calls the hooks a second time in the same step; only its context can land hits. */
function isEngineCtx(ctx) {
  return typeof ctx?.wasEmitted === 'function';
}

function emitVfxSafe(ctx, kind, payload) {
  if (typeof ctx?.emitVfx === 'function') {
    // Support both emitVfx(kind, payload) [contracts] and emitVfx({ type, ... }) [registry]
    if (ctx.emitVfx.length >= 2) {
      ctx.emitVfx(kind, payload);
    } else {
      ctx.emitVfx({ type: kind, attackId: LASER_SWEEP_CONFIG.id, ...payload });
    }
  } else if (typeof ctx?.emit === 'function') {
    ctx.emit('fx:vfx:burst', { kind, attackId: LASER_SWEEP_CONFIG.id, ...payload });
  }
}

function emitSfxSafe(ctx, id, opts) {
  if (typeof ctx?.emitSfx === 'function') {
    ctx.emitSfx(id, opts);
  } else if (typeof ctx?.emit === 'function') {
    ctx.emit('audio:sfx', { id, ...(opts || {}) });
  }
}

function wreckPropsSafe(ctx, x, z, radius, force) {
  if (typeof ctx?.wreckPropsInRadius === 'function') {
    ctx.wreckPropsInRadius(x, z, radius, force);
  } else if (typeof ctx?.applyRoomDestruction === 'function') {
    ctx.applyRoomDestruction(x, z, radius, force / 20, LASER_SWEEP_CONFIG.id);
  } else if (typeof ctx?.impulseProps === 'function') {
    ctx.impulseProps(x, z, radius, force);
  } else if (typeof ctx?.emit === 'function') {
    ctx.emit('arena:impact', { x, y: 0.5, z, radius, power: force / 16, kind: 'laser_sweep' });
  }
}

function emitTelegraphSafe(ctx, spec) {
  if (typeof ctx?.spawnTelegraph === 'function') {
    return ctx.spawnTelegraph(spec);
  }
  if (typeof ctx?.emitTelegraph === 'function') {
    return ctx.emitTelegraph({
      id: spec.id || `${LASER_SWEEP_CONFIG.id}_tel`,
      kind: String(spec.shape || 'line').toLowerCase(),
      x: spec.x,
      z: spec.z,
      yaw: spec.yaw ?? 0,
      radius: spec.radius ?? 1.5,
      innerRadius: spec.innerRadius ?? 0,
      outerRadius: spec.radius ?? 1.5,
      length: spec.length ?? 16,
      width: spec.width ?? 1.0,
      angle: spec.angle ?? 1.5,
      progress: spec.progress ?? 0.5,
      dangerAt: spec.duration ?? 0.5,
      color: spec.color ?? '#4cff1a',
    });
  }
  return null;
}

function spawnBeamHitbox(ctx, ax, az, bx, bz, width, spec) {
  const dx = bx - ax;
  const dz = bz - az;
  const length = Math.hypot(dx, dz);
  if (length < 0.25) return;
  const yaw = Math.atan2(dx, dz);
  const mx = (ax + bx) * 0.5;
  const mz = (az + bz) * 0.5;

  const payload = {
    id: `${spec.hitGroup || 'p1_laser'}_${Math.round((ctx.elapsed || 0) * 1000)}`,
    shape: HITBOX_SHAPE.BEAM,
    kind: 'line',
    x: ax,
    y: 0.9,
    z: az,
    centerX: mx,
    centerZ: mz,
    endX: bx,
    endZ: bz,
    yaw,
    length,
    width,
    radius: width * 0.5,
    height: 2.2,
    offsetForward: 0,
    offsetRight: 0,
    damage: spec.damage,
    staminaDamage: spec.staminaDamage,
    staminaPressure: spec.staminaDamage,
    poiseDamage: spec.poiseDamage,
    knockback: spec.knockback,
    damageType: DAMAGE_TYPE.SILICON_ENERGY,
    unblockable: false,
    unparryable: true,
    isGrab: false,
    isAntiHeal: true,
    antiHeal: true,
    hitstop: spec.hitstop ?? LASER_SWEEP_CONFIG.hitstopPrimarySec,
    destroysProps: true,
    hitGroup: spec.hitGroup,
    hitOnceKey: spec.hitGroup,
    tag: LASER_SWEEP_CONFIG.id,
    meta: spec.meta,
    durationSec: spec.durationSec ?? LASER_SWEEP_CONFIG.beamSliceDurationSec,
  };

  if (typeof ctx?.spawnHitbox === 'function') {
    ctx.spawnHitbox(payload);
  } else if (typeof ctx?.emitHitbox === 'function') {
    ctx.emitHitbox(payload);
  } else if (typeof ctx?.emit === 'function') {
    ctx.emit('boss:hitbox', payload);
  }
}

function spawnDominoExplosionHitbox(ctx, node, cfg) {
  const payload = {
    id: `p1_laser_detonate_${node.idx}`,
    shape: HITBOX_SHAPE.CYLINDER,
    kind: 'circle',
    x: node.x,
    y: 0,
    z: node.z,
    radius: node.radius,
    height: 5.5,
    damage: cfg.detonationDamage,
    staminaDamage: cfg.detonationStaminaDamage,
    staminaPressure: cfg.detonationStaminaDamage,
    poiseDamage: cfg.detonationPoiseDamage,
    knockback: cfg.detonationKnockback,
    damageType: DAMAGE_TYPE.SILICON_ENERGY,
    unblockable: false,
    unparryable: true,
    isGrab: false,
    isAntiHeal: true,
    antiHeal: true,
    isRollCatchCandidate: true,
    hitstop: 0.065,
    destroysProps: true,
    hitGroup: `p1_laser_detonate_${node.idx}`,
    hitOnceKey: `p1_laser_detonate_${node.idx}_${Math.round(node.carvedAt * 100)}`,
    tag: `${cfg.id}_detonate`,
    meta: { beamKind: 'domino_detonation', nodeIndex: node.idx },
    durationSec: cfg.detonationActiveSec,
  };

  if (typeof ctx?.spawnHitbox === 'function') {
    ctx.spawnHitbox(payload);
  } else if (typeof ctx?.emitHitbox === 'function') {
    ctx.emitHitbox(payload);
  } else if (typeof ctx?.emit === 'function') {
    ctx.emit('boss:hitbox', payload);
  }
}

// ============================================================================
// CORE DETERMINISTIC 60Hz SIMULATION STEP (SHARED BY ALL HOOK FAMILIES)
// ============================================================================

function initCastState(bag, ctx) {
  const b = readBossTransform(ctx.boss);
  const t = readTargetTransform(getSafeTarget(ctx));
  const inp = getSafeInput(ctx);
  const randVal = typeof ctx.rand === 'function' ? ctx.rand() : (typeof ctx.rng === 'function' ? ctx.rng() : 0.5);

  let aimYaw = b.yaw;
  let targetDist = 10.0;
  if (t) {
    const dx = t.x - b.x;
    const dz = t.z - b.z;
    targetDist = Math.hypot(dx, dz);
    if (targetDist > 0.1) {
      aimYaw = Math.atan2(dx, dz);
    }
  }

  const sweepDir = resolveSweepDirection(ctx.boss, getSafeTarget(ctx), inp.moveX, randVal);
  const sweepArc = LASER_SWEEP_CONFIG.baseSweepArcRad;
  const startYaw = normalizeAngle(aimYaw - sweepDir * sweepArc * 0.5);
  const endYaw = normalizeAngle(aimYaw + sweepDir * sweepArc * 0.5);

  bag.stage = 'WINDUP';
  bag.aimYaw = aimYaw;
  bag.sweepDir = sweepDir;
  bag.sweepArc = sweepArc;
  bag.startYaw = startYaw;
  bag.endYaw = endYaw;
  bag.currentBeamYaw = startYaw;
  bag.chargeRatio = 0;
  bag.releaseFlashFired = false;
  bag.activeStarted = false;
  bag.recoveryStarted = false;
  bag.activeElapsed = 0;
  bag.sliceTimer = 0;
  bag.wreckTimer = 0;
  bag.nextNodeIndex = 0;
  bag.scarDistance = clamp(targetDist, LASER_SWEEP_CONFIG.scarMinDist, LASER_SWEEP_CONFIG.scarMaxDist);
  bag.ovenSynergyFired = false;
  bag.waferRefract = null; // { x, z, baseYaw, triggeredAt, rays: [{ bx, bz, yaw }] }
  bag.scarPoints = [];
  bag.ribbonPoints = []; // continuous floor carve points [{ x, z, carvedAt }]
  bag.beamGeom = computeBeamGeometry(ctx.boss, startYaw, 0);

  if (typeof ctx.setPoseHint === 'function') {
    ctx.setPoseHint('keynote_pointer_aim');
  }
  if (typeof ctx.requestBroadcastShot === 'function') {
    ctx.requestBroadcastShot('hero_laser_windup');
  }

  bag.sightlineTelegraphId = emitTelegraphSafe(ctx, {
    id: `${LASER_SWEEP_CONFIG.id}_sightline`,
    shape: TELEGRAPH_SHAPE.LINE,
    x: bag.beamGeom.startX,
    z: bag.beamGeom.startZ,
    yaw: startYaw,
    length: bag.beamGeom.activeLen,
    width: 0.45,
    duration: LASER_SWEEP_CONFIG.windupSec,
    color: '#4cff1a',
  });

  emitSfxSafe(ctx, LASER_SWEEP_CONFIG.sfxWindup, {
    pos: { x: b.x, y: LASER_SWEEP_CONFIG.emitterHeight, z: b.z },
    volume: 0.85,
    pitch: 1.15,
  });


  return bag;
}

function beginActiveSweep(bag, ctx) {
  const b = readBossTransform(ctx.boss);
  const cfg = LASER_SWEEP_CONFIG;

  if (!bag.sweepDir) {
    initCastState(bag, ctx);
  }

  bag.stage = 'ACTIVE';
  bag.activeStarted = true;
  bag.activeElapsed = 0;
  bag.sliceTimer = 0;
  bag.wreckTimer = 0;
  bag.lastSliceYaw = null;
  bag.sweepDone = false;

  const heldSec = getSafeInput(ctx).holdDuration || bag.chargeRatio * cfg.holdMaxSec || 0;
  const charge = clamp(heldSec / Math.max(0.01, cfg.holdMaxSec), 0, 1);
  bag.chargeRatio = charge;
  bag.sweepArc = lerp(cfg.baseSweepArcRad, cfg.overclockSweepArcRad, charge);
  bag.startYaw = normalizeAngle(bag.aimYaw - bag.sweepDir * bag.sweepArc * 0.5);
  bag.endYaw = normalizeAngle(bag.aimYaw + bag.sweepDir * bag.sweepArc * 0.5);
  bag.currentBeamYaw = bag.startYaw;
  bag.beamGeom = computeBeamGeometry(ctx.boss, bag.currentBeamYaw, charge);

  // Heavy photon-thrust rolly-chair recoil opposite aim direction!
  if (typeof ctx.applyBossImpulse === 'function') {
    const f = forwardFromYaw(bag.aimYaw);
    ctx.applyBossImpulse(
      -f.x * cfg.chairRecoilImpulse,
      -f.z * cfg.chairRecoilImpulse,
      bag.sweepDir * cfg.chairSpinImpulse
    );
  }

  if (typeof ctx.setPoseHint === 'function') {
    ctx.setPoseHint('keynote_pointer_fire');
  }
  if (typeof ctx.requestBroadcastShot === 'function') {
    ctx.requestBroadcastShot('wide_laser_sweep');
  }
  if (typeof ctx.addCameraTrauma === 'function') {
    ctx.addCameraTrauma(0.28 + charge * 0.14, 2.5 + charge * 2.0);
  } else if (typeof ctx.emitCamera === 'function') {
    ctx.emitCamera({ shake: 0.30 + charge * 0.14, fovPunch: 2.5 + charge * 2.0 });
  }

  emitSfxSafe(ctx, cfg.sfxActive, {
    pos: { x: b.x, y: cfg.emitterHeight, z: b.z },
    volume: 1.0,
    pitch: 1.0 + charge * 0.08,
  });
  emitSfxSafe(ctx, cfg.sfxChairRecoil, {
    pos: { x: b.x, y: 0.15, z: b.z },
    volume: 0.55,
    pitch: 1.05,
  });

}

function stepLaserSweep(bag, ctx, stage, elapsed, windupTotal, activeDur, dt) {
  const boss = ctx.boss;
  const b = readBossTransform(boss);
  const t = readTargetTransform(getSafeTarget(ctx));
  const cfg = LASER_SWEEP_CONFIG;

  if (!bag.sweepDir) {
    initCastState(bag, ctx);
  }

  // ------------------------------------------------------------------
  // 1. WINDUP / HOLD: Steerable aim, Hold-Delay Optics Focus, Release Flash
  // ------------------------------------------------------------------
  if (stage === 'WINDUP' || stage === 'HOLD') {
    const inp = getSafeInput(ctx);
    const timeToActive = stage === 'HOLD' ? 0.08 : Math.max(0, windupTotal - elapsed);
    bag.chargeRatio = clamp(inp.holdDuration / Math.max(0.01, cfg.holdMaxSec), 0, 1);

    if (timeToActive > cfg.trackingLockBeforeSec) {
      if (inp.moveX < -0.25) bag.sweepDir = 1;
      else if (inp.moveX > 0.25) bag.sweepDir = -1;

      if (t) {
        const dx = t.x - b.x;
        const dz = t.z - b.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.2) {
          const desiredYaw = Math.atan2(dx, dz);
          const diff = normalizeAngle(desiredYaw - bag.aimYaw);
          const maxStep = cfg.turnRateRad * dt;
          bag.aimYaw = normalizeAngle(bag.aimYaw + clamp(diff, -maxStep, maxStep));
          bag.scarDistance = lerp(
            bag.scarDistance,
            clamp(dist, cfg.scarMinDist, cfg.scarMaxDist),
            clamp(dt * 4.5, 0, 1)
          );
        }
      }
    }

    bag.sweepArc = lerp(cfg.baseSweepArcRad, cfg.overclockSweepArcRad, bag.chargeRatio);
    bag.startYaw = normalizeAngle(bag.aimYaw - bag.sweepDir * bag.sweepArc * 0.5);
    bag.endYaw = normalizeAngle(bag.aimYaw + bag.sweepDir * bag.sweepArc * 0.5);
    bag.currentBeamYaw = bag.startYaw;
    bag.beamGeom = computeBeamGeometry(boss, bag.startYaw, bag.chargeRatio);

    // Mandatory final 0.10s Release Flash glint + crystalline snap chime (fair AI + player cue!)
    if (!bag.releaseFlashFired && timeToActive <= cfg.releaseFlashSec) {
      bag.releaseFlashFired = true;
      emitSfxSafe(ctx, cfg.sfxReleaseFlash, {
        pos: { x: bag.beamGeom.ox, y: bag.beamGeom.oy, z: bag.beamGeom.oz },
        volume: 0.78,
        pitch: 1.22,
      });
      emitVfxSafe(ctx, 'impact_flare', {
        pos: { x: bag.beamGeom.ox, y: bag.beamGeom.oy, z: bag.beamGeom.oz },
        color: 0xfff3c4,
        rimColor: 0x4cff1a,
        scale: 1.65 + bag.chargeRatio * 0.45,
        duration: 0.14,
      });
    }
  }

  // ------------------------------------------------------------------
  // 2. ACTIVE: Sweeping Laser + Wall Ray-Bounce + Molten Scar Carving
  // ------------------------------------------------------------------
  if (stage === 'ACTIVE') {
    if (!bag.activeStarted) {
      beginActiveSweep(bag, ctx);
    }
    bag.activeElapsed += dt;
    const u = clamp(bag.activeElapsed / Math.max(0.05, cfg.sweepSec), 0, 1);
    const easedU = u * u * (3 - 2 * u);
    const beamYaw = normalizeAngle(bag.startYaw + bag.sweepDir * bag.sweepArc * easedU);
    bag.currentBeamYaw = beamYaw;

    // Smoothly turn chair torso with sweep inertia
    const yawDiff = normalizeAngle(beamYaw - b.yaw);
    const nextYaw = normalizeAngle(b.yaw + clamp(yawDiff, -1.9 * dt, 1.9 * dt));
    if (typeof boss.yaw === 'number') boss.yaw = nextYaw;
    if (typeof boss.facingYaw === 'number') boss.facingYaw = nextYaw;

    const geom = computeBeamGeometry(boss, beamYaw, bag.chargeRatio);
    bag.beamGeom = geom;

    // Record continuous floor-carve ribbon trail point matching the exact oscillating scar curve
    const waveRibbon = Math.sin(u * Math.PI * 2.0) * 1.45;
    const maxSafeRibbonD = Math.max(cfg.scarMinDist, Math.min(cfg.scarMaxDist, geom.primaryDist - 0.85));
    const carveDist = clamp(bag.scarDistance + waveRibbon, cfg.scarMinDist, maxSafeRibbonD);
    const rxRaw = geom.ox + geom.dx * carveDist;
    const rzRaw = geom.oz + geom.dz * carveDist;
    const rLenRibbon = Math.hypot(rxRaw, rzRaw);
    const maxRibbonR = (WORLD?.ARENA_RADIUS ?? 18.0) - 1.0;
    const rx = rLenRibbon > maxRibbonR ? (rxRaw / rLenRibbon) * maxRibbonR : rxRaw;
    const rz = rLenRibbon > maxRibbonR ? (rzRaw / rLenRibbon) * maxRibbonR : rzRaw;
    if (bag.ribbonPoints.length < 36) {
      const prev = bag.ribbonPoints[bag.ribbonPoints.length - 1];
      if (!prev || Math.hypot(rx - prev.x, rz - prev.z) >= 0.42) {
        bag.ribbonPoints.push({ x: rx, z: rz, carvedAt: elapsed });
      }
    }

    // A) Continuous swept beam hitboxes (Primary + Reflected Global Illumination Bounce!)
    // Every step, at the place inside the arc just swept that lies nearest to the target: nobody is
    // hit before the drawn beam is there, and nobody slips through between two pictures.
    const hitCtx = bag.hitCtx || ctx;
    const prevYaw = bag.lastSliceYaw ?? bag.startYaw;
    bag.lastSliceYaw = beamYaw;
    const stepYaw = normalizeAngle(beamYaw - prevYaw);
    let sliceGeom = geom;
    if (t && Math.abs(stepYaw) > 1e-4) {
      const toTarget = normalizeAngle(Math.atan2(t.x - geom.ox, t.z - geom.oz) - prevYaw);
      const f = clamp(toTarget / stepYaw, 0, 1);
      if (f < 1) sliceGeom = computeBeamGeometry(boss, normalizeAngle(prevYaw + stepYaw * f), bag.chargeRatio);
    }
    if (u < 1 || !bag.sweepDone) {
      if (u >= 1) bag.sweepDone = true;

      const primaryDmg = Math.round(cfg.primaryDamage + cfg.primaryOverclockBonus * bag.chargeRatio);
      spawnBeamHitbox(hitCtx, sliceGeom.startX, sliceGeom.startZ, sliceGeom.hx, sliceGeom.hz, cfg.primaryBeamWidth, {
        damage: primaryDmg,
        staminaDamage: cfg.primaryStaminaDamage,
        poiseDamage: cfg.primaryPoiseDamage,
        knockback: cfg.primaryKnockback,
        hitstop: cfg.hitstopPrimarySec,
        hitGroup: 'p1_laser_primary',
        meta: { beamKind: 'primary', isAntiHeal: true },
      });

      if (geom.hitWall && geom.bounceDist > 1.2) {
        spawnBeamHitbox(hitCtx, geom.hx, geom.hz, geom.bx, geom.bz, cfg.bounceBeamWidth, {
          damage: Math.round(cfg.bounceDamage * (1 + cfg.chargeBonus * bag.chargeRatio)),
          staminaDamage: cfg.bounceStaminaDamage,
          poiseDamage: cfg.bouncePoiseDamage,
          knockback: cfg.bounceKnockback,
          hitstop: cfg.hitstopBounceSec,
          hitGroup: 'p1_laser_bounce',
          meta: { beamKind: 'wall_bounce', isAntiHeal: true, styleTag: 'GLOBAL_ILLUMINATION' },
        });
      }
    }

    // B) East Keynote Kitchen GPU Oven optical glare synergy (checked EVERY active tick!)
    if (!bag.ovenSynergyFired) {
      const extX = geom.hx + geom.dx * 2.6;
      const extZ = geom.hz + geom.dz * 2.6;
      const ovenHit = pointToSegmentDistSq(cfg.eastOvenX, cfg.eastOvenZ, geom.ox, geom.oz, extX, extZ);
      if (ovenHit.distSq <= cfg.eastOvenTriggerRadius * cfg.eastOvenTriggerRadius) {
        bag.ovenSynergyFired = true;
        wreckPropsSafe(ctx, cfg.eastOvenX, cfg.eastOvenZ, 3.6, 28.0);
        emitVfxSafe(ctx, 'impact_flare', {
          pos: { x: cfg.eastOvenX - 1.2, y: 1.15, z: cfg.eastOvenZ },
          color: 0xff6b1a,
          rimColor: 0x4cff1a,
          scale: 3.0,
          duration: 0.38,
        });
        emitSfxSafe(ctx, cfg.sfxWallGlass, {
          pos: { x: cfg.eastOvenX, y: 1.0, z: cfg.eastOvenZ },
          volume: 0.9,
        });
        if (typeof ctx.emitEvent === 'function') {
          ctx.emitEvent('attack:laser_oven_glare', { x: cfg.eastOvenX, z: cfg.eastOvenZ });
        }
      }
    }

    // B2) Cross-Attack Synergy — PRISM REFRACTION SPLIT (Laser #10 slicing active Wafer Discus #03!)
    if (!bag.waferRefract) {
      const worldProjs = ctx.projectiles || ctx.world?.projectiles || [];
      const worldHazs = ctx.hazards || ctx.world?.hazards || [];
      const candidates = [...worldProjs, ...worldHazs];
      for (let i = 0; i < candidates.length; i++) {
        const obj = candidates[i];
        if (!obj) continue;
        const tag = `${obj.id || ''} ${obj.kind || ''} ${obj.visualTag || ''} ${obj.attackId || ''}`.toLowerCase();
        if (!/(wafer|discus|refractor|prism_halo)/.test(tag)) continue;
        const ox = Number(obj.x ?? obj.pos?.x ?? NaN);
        const oz = Number(obj.z ?? obj.pos?.z ?? NaN);
        if (!Number.isFinite(ox) || !Number.isFinite(oz)) continue;
        const seg = pointToSegmentDistSq(ox, oz, geom.ox, geom.oz, geom.hx, geom.hz);
        if (seg.distSq <= cfg.waferRefractRadius * cfg.waferRefractRadius) {
          const offsets = [-cfg.waferRefractSpreadRad, 0, cfg.waferRefractSpreadRad];
          const rays = offsets.map((off) => {
            const ryaw = normalizeAngle(beamYaw + off);
            const rdx = Math.sin(ryaw);
            const rdz = Math.cos(ryaw);
            const rHit = intersectRayArena(ox, oz, rdx, rdz, cfg.arenaWallRadius, cfg.waferRefractLength, 0);
            spawnBeamHitbox(hitCtx, ox, oz, rHit.hx, rHit.hz, cfg.waferRefractWidth, {
              damage: cfg.waferRefractDamage,
              staminaDamage: cfg.waferRefractStaminaDamage,
              poiseDamage: cfg.waferRefractPoiseDamage,
              knockback: 5.5,
              hitstop: 0.07,
              hitGroup: 'p1_laser_wafer_refract',
              durationSec: 0.22,
              meta: { beamKind: 'wafer_refraction', isAntiHeal: true, styleTag: 'PRISM_REFRACTION_SPLIT' },
            });
            return { yaw: ryaw, bx: rHit.hx, bz: rHit.hz };
          });
          bag.waferRefract = { x: ox, z: oz, baseYaw: beamYaw, triggeredAt: elapsed, rays };
          emitSfxSafe(ctx, cfg.sfxReleaseFlash, { pos: { x: ox, y: 1.2, z: oz }, volume: 0.95, pitch: 1.45 });
          if (typeof ctx.addCameraTrauma === 'function') ctx.addCameraTrauma(0.32, 3.0);
          emitVfxSafe(ctx, 'synergy_prism_split', { pos: { x: ox, y: 1.2, z: oz }, rays });
          if (typeof ctx.emitEvent === 'function') {
            ctx.emitEvent('synergy:prism_refraction_trigger', { x: ox, z: oz, rays });
          }
          break;
        }
      }
    }

    // C) Wreck perimeter props as beam sweeps across glass curtain walls & furniture
    bag.wreckTimer -= dt;
    if (geom.hitWall && bag.wreckTimer <= 0) {
      bag.wreckTimer = cfg.propWreckIntervalSec;
      wreckPropsSafe(ctx, geom.hx, geom.hz, cfg.propWreckRadius, cfg.propWreckForce);
      emitVfxSafe(ctx, 'sparks', {
        pos: { x: geom.hx, y: 0.6, z: geom.hz },
        dir: { x: geom.nx, y: 0.6, z: geom.nz },
        color: 0x14e8ff,
        count: 8,
      });
    }

    // D) Carve 9 sequential Molten Silicon Detonation Nodes along swept path ("Path-Traced")
    const nodeCount = cfg.detonationNodeCount;
    while (bag.nextNodeIndex < nodeCount) {
      const thresholdU = (bag.nextNodeIndex + 0.5) / nodeCount;
      if (u < thresholdU) break;

      const idx = bag.nextNodeIndex;
      bag.nextNodeIndex++;

      const waveOffset = Math.sin((idx / Math.max(1, nodeCount - 1)) * Math.PI * 2.0) * 1.45;
      const maxSafeDist = Math.max(cfg.scarMinDist, Math.min(cfg.scarMaxDist, geom.primaryDist - 0.85));
      const nodeDist = clamp(bag.scarDistance + waveOffset, cfg.scarMinDist, maxSafeDist);
      const nx = geom.ox + geom.dx * nodeDist;
      const nz = geom.oz + geom.dz * nodeDist;

      const rFromCenter = Math.hypot(nx, nz);
      const maxArenaR = (WORLD?.ARENA_RADIUS ?? 18.0) - 1.0;
      const clampedX = rFromCenter > maxArenaR ? (nx / rFromCenter) * maxArenaR : nx;
      const clampedZ = rFromCenter > maxArenaR ? (nz / rFromCenter) * maxArenaR : nz;

      const detonateAt = elapsed + cfg.detonationDelaySec;
      const node = {
        idx,
        x: clampedX,
        z: clampedZ,
        carvedAt: elapsed,
        detonateAt,
        detonated: false,
        detonatedAt: -1,
        radius: cfg.detonationRadius,
        engineManaged: false,
        hazardId: null,
      };

      // Spawn persistent delayed hazard (works with contracts, registry.js, AND boss-controller.js!)
      if (typeof hitCtx.spawnHazard === 'function') {
        const hid = hitCtx.spawnHazard({
          id: `${cfg.id}_node_${idx}_${Math.round(elapsed * 1000)}`,
          kind: 'laser_photonic_node',
          owner: 'boss',
          x: clampedX,
          y: 0,
          z: clampedZ,
          radius: cfg.detonationRadius,
          duration: cfg.detonationDelaySec + cfg.detonationActiveSec + 0.05,
          detonateDelay: cfg.detonationDelaySec,
          detonateDelaySec: cfg.detonationDelaySec,
          activeDuration: cfg.detonationActiveSec,
          detonateAt: cfg.detonationDelaySec,
          damage: Math.round(cfg.detonationDamage * (1 + cfg.chargeBonus * bag.chargeRatio)),
          staminaDamage: cfg.detonationStaminaDamage,
          poiseDamage: cfg.detonationPoiseDamage,
          knockback: cfg.detonationKnockback,
          damageType: DAMAGE_TYPE.SILICON_ENERGY,
          isAntiHeal: true,
          isDelayedRollCatch: true,
          visualTag: 'p1_laser_scar_node',
          color: '#4cff1a',
          attackId: cfg.id,
          data: { t: 0, fired: false },
          // Registry persistent hazard runner callback (keeps detonating even after boss recovery!)
          update(h, hctx, hdt) {
            const step = typeof hdt === 'number' ? hdt : 1 / 60;
            h.data.t += step;
            if (!h.data.fired && h.data.t >= cfg.detonationDelaySec) {
              h.data.fired = true;
              node.detonated = true;
              node.detonatedAt = elapsed + h.data.t;
              spawnDominoExplosionHitbox(hctx, node, cfg);
              wreckPropsSafe(hctx, node.x, node.z, node.radius * 1.15, 9.0);
              if (node.idx % 3 === 0) {
                emitSfxSafe(hctx, cfg.sfxDetonate, { pos: { x: node.x, y: 0.6, z: node.z }, volume: 0.85 });
              }
            }
          },
          // BossController persistent instance runner callback (safe if called with GameEngine arg order too)
          onTick(inst, arg2, arg3) {
            if (typeof arg2 !== 'number') return; // GameEngine manages detonateDelay natively!
            inst.data.t += arg2;
            if (!inst.data.fired && inst.data.t >= cfg.detonationDelaySec) {
              inst.data.fired = true;
              node.detonated = true;
              arg3?._emit?.('boss:hazard_detonate', {
                attackId: cfg.id,
                kind: 'laser_photonic_node',
                x: node.x,
                z: node.z,
                radius: node.radius,
                damage: cfg.detonationDamage,
                poiseDamage: cfg.detonationPoiseDamage,
                staminaDamage: cfg.detonationStaminaDamage,
              });
            }
          },
        });
        if (hid) {
          node.engineManaged = true;
          node.hazardId = hid;
        }
      }

      emitTelegraphSafe(ctx, {
        id: `${cfg.id}_scar_${idx}`,
        shape: TELEGRAPH_SHAPE.CIRCLE,
        x: clampedX,
        z: clampedZ,
        radius: cfg.detonationRadius,
        duration: cfg.detonationDelaySec,
        color: '#4cff1a',
        delayPulse: true,
      });

      bag.scarPoints.push(node);

      emitVfxSafe(ctx, 'decal', {
        type: 'scorch',
        pos: { x: clampedX, y: 0.012, z: clampedZ },
        radius: 1.15,
        color: 0x4cff1a,
        duration: 7.5,
      });
    }
  }

  // ------------------------------------------------------------------
  // 3. DELAYED DOMINO PHOTONIC DETONATION WAVE (late ACTIVE + RECOVERY!)
  // ------------------------------------------------------------------
  if (bag.scarPoints && bag.scarPoints.length > 0) {
    for (let i = 0; i < bag.scarPoints.length; i++) {
      const node = bag.scarPoints[i];
      if (node.detonated) continue;
      if (elapsed >= node.detonateAt) {
        node.detonated = true;
        node.detonatedAt = elapsed;

        if (!node.engineManaged) {
          spawnDominoExplosionHitbox(ctx, node, cfg);
        }

        wreckPropsSafe(ctx, node.x, node.z, node.radius * 1.15, 9.0);

        if (node.idx % 3 === 0) {
          emitSfxSafe(ctx, cfg.sfxDetonate, {
            pos: { x: node.x, y: 0.6, z: node.z },
            volume: 0.85,
            pitch: 0.96 + node.idx * 0.025,
          });
        }

        if (typeof ctx.addCameraTrauma === 'function') {
          ctx.addCameraTrauma(0.085, 0.4);
        } else if (typeof ctx.emitCamera === 'function') {
          ctx.emitCamera({ shake: 0.09, fovPunch: 0.4 });
        }

        emitVfxSafe(ctx, 'shockwave', {
          pos: { x: node.x, y: 0.04, z: node.z },
          radius: node.radius * 1.45,
          color: 0x4cff1a,
          coreColor: 0xfff3c4,
          duration: 0.34,
        });
      }
    }
  }
}

// ============================================================================
// ATTACK DEFINITION EXPORT (PURE HEADLESS SIM + CUSTOM THREE.JS VISUALS)
// ============================================================================

export const attack = {
  // Identity & locked slots
  id: LASER_SWEEP_CONFIG.id,
  name: LASER_SWEEP_CONFIG.name,
  shortName: LASER_SWEEP_CONFIG.shortName,
  subtitle: LASER_SWEEP_CONFIG.subtitle,
  phase: 1,
  slot: LASER_SWEEP_CONFIG.slot,
  slotAlias: LASER_SWEEP_CONFIG.slotAlias,
  altSlots: ['special_fwd', 'slot3_hold'],
  gestureKbm: 'Hold Q (A/D Steer)',
  gesturePad: 'Hold X (Stick Steer)',
  tacticalRole: 'Long-range sweeping anti-heal laser + wall ray-bounce + delayed domino detonation',
  category: 'ranged',
  family: 'beam',
  shortDesc: 'Sweeping PrismTrace laser with optical wall bounce & delayed photonic detonation line.',

  // Flat frame-data fields (src/contracts/attack.js & notes/sim/spec-auditor.mjs)
  windupSec: LASER_SWEEP_CONFIG.windupSec,
  activeSec: LASER_SWEEP_CONFIG.activeSec,
  recoverySec: LASER_SWEEP_CONFIG.recoverySec,
  cooldownSec: LASER_SWEEP_CONFIG.cooldownSec,
  damage: LASER_SWEEP_CONFIG.primaryDamage,
  poiseDamage: LASER_SWEEP_CONFIG.primaryPoiseDamage,
  staminaDamage: LASER_SWEEP_CONFIG.primaryStaminaDamage,
  heatCost: LASER_SWEEP_CONFIG.heatCost,
  overclockGain: LASER_SWEEP_CONFIG.overclockGain,
  overclockCost: LASER_SWEEP_CONFIG.overclockCost,
  hyperArmor: LASER_SWEEP_CONFIG.hyperArmor,
  hasHyperArmor: true,

  // Nested metadata blocks (src/attacks/p1/registry.js & notes/p1-attack-spec.md)
  timing: {
    windup: LASER_SWEEP_CONFIG.windupSec,
    active: LASER_SWEEP_CONFIG.activeSec,
    recovery: LASER_SWEEP_CONFIG.recoverySec,
    total: LASER_SWEEP_CONFIG.windupSec + LASER_SWEEP_CONFIG.activeSec + LASER_SWEEP_CONFIG.recoverySec,
    holdWindow: {
      minSec: LASER_SWEEP_CONFIG.holdMinSec,
      maxSec: LASER_SWEEP_CONFIG.holdMaxSec,
      trackRateRad: 1.55,
      bonusDamageMult: 1.16,
    },
    comboSteps: null,
  },
  resources: {
    cooldown: LASER_SWEEP_CONFIG.cooldownSec,
    heatCost: LASER_SWEEP_CONFIG.heatCost,
    ultCost: 0,
    ultGain: LASER_SWEEP_CONFIG.overclockGain,
  },
  combat: {
    damage: LASER_SWEEP_CONFIG.primaryDamage,
    poiseDamage: LASER_SWEEP_CONFIG.primaryPoiseDamage,
    staminaPressure: LASER_SWEEP_CONFIG.primaryStaminaDamage,
    minRange: LASER_SWEEP_CONFIG.blindspotRange,
    maxRange: LASER_SWEEP_CONFIG.maxRange,
    hyperArmor: LASER_SWEEP_CONFIG.hyperArmor,
    turnRate: LASER_SWEEP_CONFIG.turnRateRad,
    hitstop: LASER_SWEEP_CONFIG.hitstopPrimarySec,
    unblockable: false,
    unparryable: true,
    guardBreak: false,
    antiHeal: true,
    roomDestruction: 0.65,
    rollCatchScore: 0.88,
  },
  holdWindow: {
    minSec: LASER_SWEEP_CONFIG.holdMinSec,
    maxSec: LASER_SWEEP_CONFIG.holdMaxSec,
    trackRateRad: 1.55,
    bonusDamageMult: 1.16,
  },

  // AI / WorkLink Call-Learning tags
  minRange: LASER_SWEEP_CONFIG.blindspotRange,
  maxRange: LASER_SWEEP_CONFIG.maxRange,
  trackingSpeedMult: LASER_SWEEP_CONFIG.trackingSpeedMult,
  canFeint: true,
  isDelayedRollCatch: true,
  isAntiHeal: true,
  isGrab: false,
  isUnblockable: false,
  maxComboSteps: 1,
  tags: ['beam', 'ranged', 'anti_heal', 'wall_bounce', 'delayed', 'sweeping', 'steerable'],
  worklinkTags: ['ranged', 'anti_heal', 'sweeping_beam', 'wall_bounce', 'delayed_detonation', 'steerable'],

  // Default declarative telegraph (for fair AI perception + HUD)
  telegraph: {
    shape: TELEGRAPH_SHAPE.ARC,
    radius: 17.6,
    innerRadius: LASER_SWEEP_CONFIG.blindspotRange,
    angle: LASER_SWEEP_CONFIG.baseSweepArcRad,
    offsetForward: 0,
    offsetRight: 0,
    followBoss: true,
    lockBeforeActiveSec: LASER_SWEEP_CONFIG.trackingLockBeforeSec,
    color: '#4cff1a',
  },

  // Dynamic sweeping beam & domino hitboxes are spawned cleanly in simulation hooks
  ownsHits: true, // only the drawn beam and the drawn blasts hit: no invisible stand-in from the engine
  hitboxes: [],

  // Animation, voice & canonical SFX
  animId: 'p1_laser_sweep',
  animPose: 'p1_laser_sweep',
  poseHint: 'keynote_pointer_aim',
  voiceKey: LASER_SWEEP_CONFIG.voiceKey,
  sfxWindup: LASER_SWEEP_CONFIG.sfxWindup,
  sfxActive: LASER_SWEEP_CONFIG.sfxActive,
  sfx: {
    telegraph: LASER_SWEEP_CONFIG.sfxWindup,
    active: LASER_SWEEP_CONFIG.sfxActive,
    secondary: LASER_SWEEP_CONFIG.sfxDetonate,
    bark: LASER_SWEEP_CONFIG.voiceKey,
  },
  barks: [
    'Prism-traced in real time!',
    'Notice the global illumination.',
    'Let me highlight Q4 guidance.',
  ],

  // --------------------------------------------------------------------------
  // HOOK FAMILY 1: src/contracts/attack.js (GameEngine)
  // --------------------------------------------------------------------------
  onWindup(ctx) {
    initCastState(getAttackBag(ctx), ctx);
  },

  onActive(ctx) {
    const bag = getAttackBag(ctx);
    if (isEngineCtx(ctx)) {
      bag.hitCtx = ctx;
      return;
    }
    beginActiveSweep(bag, ctx);
  },

  onTick(ctx) {
    if (isEngineCtx(ctx)) return;
    const bag = getAttackBag(ctx);
    const atkState = ctx.boss?.activeAttack;
    const stage = atkState?.stage || bag.stage || 'WINDUP';
    const elapsed = ctx.elapsed ?? atkState?.elapsed ?? 0;
    const windupTotal = (atkState?.windupSec ?? LASER_SWEEP_CONFIG.windupSec) + (ctx.delayHeldSec || 0);
    const activeDur = atkState?.activeSec ?? LASER_SWEEP_CONFIG.activeSec;
    stepLaserSweep(bag, ctx, stage, elapsed, windupTotal, activeDur, ctx.dt || 1 / 60);
  },

  onRecovery(ctx) {
    const bag = getAttackBag(ctx);
    bag.stage = 'RECOVERY';
    bag.recoveryStarted = true;
    if (typeof ctx.setPoseHint === 'function') {
      ctx.setPoseHint('keynote_pointer_cooldown');
    }
    const b = readBossTransform(ctx.boss);
    emitSfxSafe(ctx, LASER_SWEEP_CONFIG.sfxVent, {
      pos: { x: b.x, y: LASER_SWEEP_CONFIG.emitterHeight, z: b.z },
      volume: 0.62,
      pitch: 1.15,
    });
  },

  onHit(ctx, hitResult) {
    const b = readBossTransform(ctx.boss);
    const t = readTargetTransform(getSafeTarget(ctx));
    const cfg = LASER_SWEEP_CONFIG;
    const beamKind = hitResult?.meta?.beamKind || 'primary';
    const wasHealing = Boolean(hitResult?.isHealIntercept || t?.isHealing);

    if (wasHealing) {
      if (typeof ctx.addCameraTrauma === 'function') ctx.addCameraTrauma(0.45, 4.5);
      if (typeof ctx.shatterTargetFlask === 'function') ctx.shatterTargetFlask(2.0);
      emitVfxSafe(ctx, 'impact_flare', {
        pos: { x: t?.x ?? b.x, y: 1.25, z: t?.z ?? b.z },
        color: 0xffc845,
        rimColor: 0x4cff1a,
        scale: 2.6,
        duration: 0.32,
      });
    } else if (beamKind === 'wall_bounce') {
      if (typeof ctx.addCameraTrauma === 'function') ctx.addCameraTrauma(0.35, 3.0);
      emitVfxSafe(ctx, 'impact_flare', {
        pos: { x: t?.x ?? b.x, y: 1.1, z: t?.z ?? b.z },
        color: 0x14e8ff,
        rimColor: 0x4cff1a,
        scale: 2.3,
        duration: 0.28,
      });
    } else if (typeof ctx.addCameraTrauma === 'function') {
      ctx.addCameraTrauma(0.24, 1.5);
    }

    emitSfxSafe(ctx, cfg.sfxHitHeavy, {
      pos: { x: t?.x ?? b.x, y: 1.1, z: t?.z ?? b.z },
      volume: wasHealing ? 1.0 : 0.85,
      pitch: beamKind === 'wall_bounce' ? 1.18 : 1.0,
    });
  },

  // --------------------------------------------------------------------------
  // HOOK FAMILY 2: src/attacks/p1/registry.js (P1AttackRegistry)
  // --------------------------------------------------------------------------
  onStart(ctx) {
    const bag = {};
    initCastState(bag, ctx);
    return {
      id: LASER_SWEEP_CONFIG.id,
      elapsed: 0,
      phase: 'windup',
      holdElapsed: 0,
      done: false,
      bag,
      visualState: bag,
    };
  },

  onUpdate(inst, ctx, dt) {
    if (!inst || inst.done) return 'done';
    const cfg = LASER_SWEEP_CONFIG;
    inst.elapsed += dt;

    let stage = 'WINDUP';
    if (inst.phase === 'windup') {
      stage = 'WINDUP';
      if (inst.elapsed >= cfg.windupSec) {
        if (ctx.input?.isHeld && inst.holdElapsed < cfg.holdMaxSec) {
          inst.phase = 'hold';
          stage = 'HOLD';
        } else {
          inst.phase = 'active';
          inst.activeStart = inst.elapsed;
          stage = 'ACTIVE';
          beginActiveSweep(inst.bag, { ...ctx, delayHeldSec: inst.holdElapsed });
        }
      }
    } else if (inst.phase === 'hold') {
      inst.holdElapsed += dt;
      stage = 'HOLD';
      if (!ctx.input?.isHeld || inst.holdElapsed >= cfg.holdMaxSec) {
        inst.phase = 'active';
        inst.activeStart = inst.elapsed;
        stage = 'ACTIVE';
        beginActiveSweep(inst.bag, { ...ctx, delayHeldSec: inst.holdElapsed });
      }
    } else if (inst.phase === 'active') {
      stage = 'ACTIVE';
      if (inst.elapsed - (inst.activeStart ?? cfg.windupSec) >= cfg.activeSec) {
        inst.phase = 'recovery';
        inst.recoveryStart = inst.elapsed;
        stage = 'RECOVERY';
        attack.onRecovery({ ...ctx, scratch: inst.bag });
      }
    } else if (inst.phase === 'recovery') {
      stage = 'RECOVERY';
      if (inst.elapsed - (inst.recoveryStart ?? (cfg.windupSec + cfg.activeSec)) >= cfg.recoverySec) {
        inst.phase = 'done';
        inst.done = true;
        return 'done';
      }
    }

    const windupTotal = cfg.windupSec + inst.holdElapsed;
    stepLaserSweep(inst.bag, { ...ctx, elapsed: inst.elapsed, delayHeldSec: inst.holdElapsed, dt }, stage, inst.elapsed, windupTotal, cfg.activeSec, dt);
    return inst.phase;
  },

  onCancel(inst) {
    if (inst) {
      inst.done = true;
      inst.phase = 'done';
    }
  },

  // --------------------------------------------------------------------------
  // HOOK FAMILY 3: src/boss/boss-controller.js (BossController)
  // --------------------------------------------------------------------------
  onWindupStart(attackCtx) {
    attackCtx.custom = attackCtx.custom || {};
    initCastState(attackCtx.custom, attackCtx);
  },

  onWindupTick(attackCtx, dt, progress) {
    const bag = attackCtx.custom || (attackCtx.custom = {});
    const windupSec = LASER_SWEEP_CONFIG.windupSec;
    stepLaserSweep(bag, { ...attackCtx, dt }, 'WINDUP', progress * windupSec, windupSec, LASER_SWEEP_CONFIG.activeSec, dt);
  },

  onHoldTick(attackCtx, dt, holdFrac) {
    const bag = attackCtx.custom || (attackCtx.custom = {});
    const held = holdFrac * LASER_SWEEP_CONFIG.holdMaxSec;
    const windupTotal = LASER_SWEEP_CONFIG.windupSec + held;
    stepLaserSweep(bag, { ...attackCtx, delayHeldSec: held, dt }, 'HOLD', windupTotal - 0.08, windupTotal, LASER_SWEEP_CONFIG.activeSec, dt);
  },

  onActiveStart(attackCtx) {
    const bag = attackCtx.custom || (attackCtx.custom = {});
    beginActiveSweep(bag, attackCtx);
  },

  onActiveTick(attackCtx, dt, progress) {
    const bag = attackCtx.custom || (attackCtx.custom = {});
    const windupTotal = LASER_SWEEP_CONFIG.windupSec + (attackCtx.boss?.holdDelayElapsed || 0);
    const elapsed = windupTotal + progress * LASER_SWEEP_CONFIG.activeSec;
    stepLaserSweep(bag, { ...attackCtx, elapsed, dt }, 'ACTIVE', elapsed, windupTotal, LASER_SWEEP_CONFIG.activeSec, dt);
  },

  onRecoveryStart(attackCtx) {
    const bag = attackCtx.custom || (attackCtx.custom = {});
    attack.onRecovery({ ...attackCtx, scratch: bag });
  },

  // ==========================================================================
  // CUSTOM TRIPLE-A THREE.JS VISUALS (ZERO TOP-LEVEL THREE IMPORTS!)
  // Integrated with src/render/vfx.js (VFXManager):
  //   createVisuals(THREE, ctx)
  //   updateVisuals(THREE, ctx, simState, dt)
  //   disposeVisuals(THREE, ctx)
  // Lean budget: ~12 pooled draw calls active, 0 when idle, zero per-frame GC!
  // ==========================================================================

  createVisuals(THREE, ctx = {}) {
    if (!THREE) return null;

    const root = new THREE.Group();
    root.name = 'vfx_p1_laser_sweep';
    root.visible = false;

    const disposables = [];
    const track = (res) => {
      if (res) disposables.push(res);
      return res;
    };

    // ------------------------------------------------------------------------
    // 1. THE PROP: Liquid-Cooled Prism Keynote Clicker
    // ------------------------------------------------------------------------
    const clickerGroup = new THREE.Group();
    const clickerBodyGeo = track(new THREE.BoxGeometry(0.085, 0.055, 0.34));
    const clickerBodyMat = track(new THREE.MeshStandardMaterial({
      color: 0x1b2028,
      metalness: 0.9,
      roughness: 0.22,
    }));
    clickerGroup.add(new THREE.Mesh(clickerBodyGeo, clickerBodyMat));

    const finGeo = track(new THREE.BoxGeometry(0.12, 0.012, 0.038));
    const finMat = track(new THREE.MeshBasicMaterial({
      color: new THREE.Color(0.35, 2.4, 0.7),
      transparent: true,
      opacity: 0.95,
    }));
    for (let i = 0; i < 4; i++) {
      const fin = new THREE.Mesh(finGeo, finMat);
      fin.position.set(0, 0.025, -0.07 + i * 0.052);
      clickerGroup.add(fin);
    }

    const lensGeo = track(new THREE.OctahedronGeometry(0.055, 0));
    const lensMat = track(new THREE.MeshBasicMaterial({
      color: new THREE.Color(1.7, 3.8, 1.6),
      transparent: true,
      opacity: 0.95,
    }));
    const emitterLens = new THREE.Mesh(lensGeo, lensMat);
    emitterLens.position.set(0, 0.005, 0.195);
    clickerGroup.add(emitterLens);
    root.add(clickerGroup);

    // ------------------------------------------------------------------------
    // 2. DIEGETIC GROUND SWEEP-ARC SLIDE-GRID TELEGRAPH (Custom GLSL)
    // ------------------------------------------------------------------------
    const arcGeo = track(new THREE.PlaneGeometry(36.0, 36.0));
    arcGeo.rotateX(-Math.PI * 0.5);
    const arcMat = track(new THREE.ShaderMaterial({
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
        uSweepProgress: { value: 0 },
        uHalfAngle: { value: LASER_SWEEP_CONFIG.baseSweepArcRad * 0.5 },
        uInnerRatio: { value: LASER_SWEEP_CONFIG.blindspotRange / 18.0 },
        uSweepDir: { value: 1.0 },
        uSnap: { value: 0.0 },
        uColor: { value: new THREE.Color(0x30ff68) },
        uHotColor: { value: new THREE.Color(0xc8ffb0) },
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
        uniform float uProgress;
        uniform float uSweepProgress;
        uniform float uHalfAngle;
        uniform float uInnerRatio;
        uniform float uSweepDir;
        uniform float uSnap;
        uniform vec3 uColor;
        uniform vec3 uHotColor;
        varying vec2 vUv;

        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          float r = length(p);
          if (r > 1.0 || r < uInnerRatio * 0.85) discard;

          float ang = atan(p.x, -p.y);
          float absA = abs(ang);

          float inArc = 1.0 - smoothstep(uHalfAngle - 0.025, uHalfAngle + 0.015, absA);
          float inRad = smoothstep(uInnerRatio - 0.012, uInnerRatio + 0.012, r) * (1.0 - smoothstep(0.97, 1.0, r));
          float mask = inArc * inRad;

          float innerRing = smoothstep(0.016, 0.0, abs(r - uInnerRatio)) * inArc;
          float outerRing = smoothstep(0.016, 0.0, abs(r - 0.98)) * inArc;
          float sideEdge = smoothstep(0.022, 0.0, abs(absA - uHalfAngle)) * inRad;

          float radialRings = smoothstep(0.014, 0.0, abs(fract(r * 6.0 - uTime * 0.6) - 0.5)) * mask * 0.35;
          float spokeLines = smoothstep(0.025, 0.0, abs(fract((ang / max(0.2, uHalfAngle)) * 4.0) - 0.5)) * mask * 0.25;

          float startA = -uSweepDir * uHalfAngle;
          float sweepA = startA + uSweepDir * (uHalfAngle * 2.0) * uSweepProgress;
          float needle = smoothstep(0.055, 0.0, abs(ang - sweepA)) * inRad;

          float fillR = mix(uInnerRatio, 0.98, clamp(uProgress, 0.0, 1.0));
          float fillMask = (1.0 - smoothstep(fillR - 0.03, fillR + 0.01, r)) * mask;
          float chargeEdge = smoothstep(0.025, 0.0, abs(r - fillR)) * mask;

          float intensity = mask * 0.11 + fillMask * 0.16 + radialRings + spokeLines
                          + (innerRing + outerRing + sideEdge) * 1.15
                          + chargeEdge * 1.1 + needle * 1.5 + uSnap * mask * 0.18;

          vec3 col = mix(uColor, uHotColor, clamp(needle * 0.7 + chargeEdge * 0.5 + uSnap * 0.2, 0.0, 1.0));
          col *= (0.95 + uSnap * 0.2 + needle * 0.35);

          float alpha = clamp(intensity * uOpacity, 0.0, 0.95);
          if (alpha < 0.005) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));
    const sweepArcMesh = new THREE.Mesh(arcGeo, arcMat);
    sweepArcMesh.position.y = floorY(FLOOR.RIM);
    floorMark(sweepArcMesh, FLOOR.RIM);
    root.add(sweepArcMesh);

    // ------------------------------------------------------------------------
    // 3. VOLUMETRIC PRISMTRACE LASER BEAMS (Primary + Optical Wall-Bounce!)
    // ------------------------------------------------------------------------
    const unitBeamGeo = track(new THREE.CylinderGeometry(1, 1, 1, 16, 1, true));
    unitBeamGeo.translate(0, 0.5, 0);

    const makeLaserBeamMat = (coreHex, sheathHex, scrollSpeed) =>
      track(new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uOpacity: { value: 0 },
          uIntensity: { value: 3.0 },
          uScrollSpeed: { value: scrollSpeed },
          uCoreColor: { value: new THREE.Color(coreHex) },
          uSheathColor: { value: new THREE.Color(sheathHex) },
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          varying vec3 vNormalV;
          varying vec3 vViewD;
          void main() {
            vUv = uv;
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vNormalV = normalize(normalMatrix * normal);
            vViewD = normalize(-mv.xyz);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform float uOpacity;
          uniform float uIntensity;
          uniform float uScrollSpeed;
          uniform vec3 uCoreColor;
          uniform vec3 uSheathColor;
          varying vec2 vUv;
          varying vec3 vNormalV;
          varying vec3 vViewD;

          void main() {
            float ndotv = abs(dot(normalize(vNormalV), normalize(vViewD)));
            float core = pow(ndotv, 2.8);
            float sheath = pow(ndotv, 0.72);

            float h1 = smoothstep(0.60, 0.96, sin(vUv.y * 34.0 - uTime * 11.0 + vUv.x * 12.566));
            float h2 = smoothstep(0.66, 0.96, sin(vUv.y * 24.0 - uTime * 8.0 - vUv.x * 12.566));
            float pulse = 0.96 + 0.04 * sin(uTime * 9.0 + vUv.y * 14.0);
            float capFade = smoothstep(0.0, 0.03, vUv.y) * smoothstep(1.0, 0.97, vUv.y);

            vec3 col = mix(uSheathColor, uCoreColor, clamp(core * 0.8 + (h1 + h2) * 0.22, 0.0, 0.7)); // stays green: it used to burn out to a white band
            col *= uIntensity * (sheath * 0.72 + core * 1.05 + (h1 + h2) * 0.4) * pulse;

            float alpha = clamp((sheath * 0.86 + core) * capFade * uOpacity, 0.0, 1.0);
            if (alpha < 0.005) discard;
            gl_FragColor = vec4(col, alpha);
          }
        `,
      }));

    const primaryBeamMat = makeLaserBeamMat(0xf6ffec, 0x26ff62, 10.0);
    const primaryBeamMesh = new THREE.Mesh(unitBeamGeo, primaryBeamMat);
    primaryBeamMesh.frustumCulled = false;
    primaryBeamMesh.renderOrder = 18;
    root.add(primaryBeamMesh);

    const bounceBeamMat = makeLaserBeamMat(0xe8ffff, 0x14e8ff, 13.0);
    const bounceBeamMesh = new THREE.Mesh(unitBeamGeo, bounceBeamMat);
    bounceBeamMesh.frustumCulled = false;
    bounceBeamMesh.renderOrder = 18;
    root.add(bounceBeamMesh);

    // Pooled 3x Wafer Prism Refraction Split beams (shares bounceBeamMat -> ZERO extra shaders!)
    const refractBeamsInst = new THREE.InstancedMesh(unitBeamGeo, bounceBeamMat, 3);
    refractBeamsInst.frustumCulled = false;
    refractBeamsInst.renderOrder = 18;
    root.add(refractBeamsInst);

    // ------------------------------------------------------------------------
    // 4. CONTINUOUS CARVED MOLTEN SILICON FLOOR SCAR RIBBON (1 draw call!)
    // ------------------------------------------------------------------------
    const maxRibbonPts = 36;
    const ribbonPositions = new Float32Array(maxRibbonPts * 2 * 3);
    const ribbonUvs = new Float32Array(maxRibbonPts * 2 * 2);
    const ribbonIndices = [];
    for (let i = 0; i < maxRibbonPts - 1; i++) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      ribbonIndices.push(a, b, c, b, d, c);
    }
    const ribbonGeo = track(new THREE.BufferGeometry());
    const ribbonPosAttr = new THREE.BufferAttribute(ribbonPositions, 3).setUsage(THREE.DynamicDrawUsage);
    const ribbonUvAttr = new THREE.BufferAttribute(ribbonUvs, 2).setUsage(THREE.DynamicDrawUsage);
    ribbonGeo.setAttribute('position', ribbonPosAttr);
    ribbonGeo.setAttribute('uv', ribbonUvAttr);
    ribbonGeo.setIndex(ribbonIndices);
    ribbonGeo.setDrawRange(0, 0);

    const ribbonMat = track(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uHotColor: { value: new THREE.Color(0xfff4c2) },
        uMoltenColor: { value: new THREE.Color(0x36ff6e) },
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
        uniform vec3 uHotColor;
        uniform vec3 uMoltenColor;
        varying vec2 vUv;
        void main() {
          float edge = abs(vUv.y * 2.0 - 1.0);
          float core = exp(-edge * edge * 7.5);
          float cracks = 0.8 + 0.2 * sin(vUv.x * 46.0 - uTime * 6.0) * sin(vUv.y * 12.0 + uTime * 3.0);
          float ends = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
          vec3 col = mix(uMoltenColor, uHotColor, clamp(core * 0.8, 0.0, 1.0)) * (1.6 * cracks);
          float alpha = clamp((core * 1.1 + (1.0 - edge) * 0.4) * ends * uOpacity, 0.0, 1.0);
          if (alpha < 0.005) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));
    const scarRibbonMesh = new THREE.Mesh(ribbonGeo, ribbonMat);
    scarRibbonMesh.frustumCulled = false;
    floorMark(scarRibbonMesh, FLOOR.SCORCH);
    root.add(scarRibbonMesh);

    // ------------------------------------------------------------------------
    // 5. ANAMORPHIC LENS FLARE & WALL REFRACTION STAR NODES
    // ------------------------------------------------------------------------
    // Shared single StarFlare ShaderMaterial across Emitter + Wall-Bounce flares!
    // Built as a 2-plane crossed 3D star mesh so BOTH gameplayCamera AND the WorkLink Jumbotron
    // broadcastCamera see a crisp dazzling optical flare from every angle (never edge-on!).
    const flareGeo = track(new THREE.BufferGeometry());
    const fPos = new Float32Array([
      // Plane 1 (XY)
      -0.5, -0.5, 0,  0.5, -0.5, 0,  0.5, 0.5, 0,  -0.5, -0.5, 0,  0.5, 0.5, 0,  -0.5, 0.5, 0,
      // Plane 2 (ZY, orthogonal 90 deg)
      0, -0.5, -0.5,  0, -0.5, 0.5,  0, 0.5, 0.5,  0, -0.5, -0.5,  0, 0.5, 0.5,  0, 0.5, -0.5,
      // Plane 3 (XZ, horizontal glint for top-down & jumbotron cams)
      -0.5, 0, -0.5,  0.5, 0, -0.5,  0.5, 0, 0.5,  -0.5, 0, -0.5,  0.5, 0, 0.5,  -0.5, 0, 0.5,
    ]);
    const fUv = new Float32Array([
      0, 0,  1, 0,  1, 1,  0, 0,  1, 1,  0, 1,
      0, 0,  1, 0,  1, 1,  0, 0,  1, 1,  0, 1,
      0, 0,  1, 0,  1, 1,  0, 0,  1, 1,  0, 1,
    ]);
    flareGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
    flareGeo.setAttribute('uv', new THREE.BufferAttribute(fUv, 2));
    const starFlareMat = track(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uOpacity: { value: 0 },
        uPulse: { value: 1 },
        uColorA: { value: new THREE.Color(0xfff5cc) },
        uColorB: { value: new THREE.Color(0x3cff6a) },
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
        uniform float uPulse;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        varying vec2 vUv;
        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          float r = length(p);
          if (r > 1.0) discard;
          float anamorphicH = exp(-abs(p.y) * 18.0) * exp(-abs(p.x) * 2.0);
          float crossV = exp(-abs(p.x) * 15.0) * exp(-abs(p.y) * 3.8);
          float core = exp(-r * 5.0);
          float shape = (core * 1.5 + anamorphicH * 1.25 + crossV * 0.85) * uPulse;
          vec3 col = mix(uColorB, uColorA, clamp(core + anamorphicH * 0.5, 0.0, 1.0)) * 1.9;
          float alpha = clamp(shape * uOpacity, 0.0, 1.0);
          if (alpha < 0.005) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));

    const emitterFlareMesh = new THREE.Mesh(flareGeo, starFlareMat);
    emitterFlareMesh.renderOrder = 22;
    const wallBounceFlareMesh = new THREE.Mesh(flareGeo, starFlareMat);
    wallBounceFlareMesh.renderOrder = 22;
    root.add(emitterFlareMesh);
    root.add(wallBounceFlareMesh);

    // ------------------------------------------------------------------------
    // 6. INSTANCED PHOTONIC DETONATION PILLARS + CHARGE RINGS + PRISM SHARDS
    // ------------------------------------------------------------------------
    const maxNodes = LASER_SWEEP_CONFIG.detonationNodeCount;

    const ringGeo = track(new THREE.RingGeometry(0.68, 1.0, 24));
    ringGeo.rotateX(-Math.PI * 0.5);
    const ringMat = track(new THREE.MeshBasicMaterial({
      color: new THREE.Color(0.35, 1.8, 0.56),
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const nodeRingsInst = new THREE.InstancedMesh(ringGeo, ringMat, maxNodes);
    nodeRingsInst.frustumCulled = false;
    floorMark(nodeRingsInst, FLOOR.WAVE);
    // own brightness per ring, so that each one can fade; made here so that its program is built while loading
    const ringShade = new THREE.Color();
    for (let i = 0; i < maxNodes; i++) nodeRingsInst.setColorAt(i, ringShade.setScalar(1));
    root.add(nodeRingsInst);

    const pillarGeo = track(new THREE.CylinderGeometry(0.45, 1.15, 1.0, 6, 1, true));
    pillarGeo.translate(0, 0.5, 0);
    const pillarMat = track(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(0x28ff6a) },
        uCoreColor: { value: new THREE.Color(0xfff6d2) },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vNormalV;
        varying vec3 vViewD;
        void main() {
          vUv = uv;
          vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
          vNormalV = normalize(normalMatrix * mat3(instanceMatrix) * normal);
          vViewD = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uColor;
        uniform vec3 uCoreColor;
        varying vec2 vUv;
        varying vec3 vNormalV;
        varying vec3 vViewD;
        void main() {
          float ndotv = abs(dot(normalize(vNormalV), normalize(vViewD)));
          float fresnel = pow(1.0 - ndotv, 1.55);
          float core = pow(ndotv, 1.75);
          float heightFade = smoothstep(0.0, 0.07, vUv.y) * pow(1.0 - vUv.y, 0.82);
          float streak = 0.88 + 0.12 * sin(vUv.y * 22.0 - uTime * 12.0);
          vec3 col = mix(uColor, uCoreColor, clamp(core * 0.9 + (1.0 - vUv.y) * 0.5, 0.0, 1.0));
          col *= (1.3 + fresnel * 0.9) * streak;
          float alpha = clamp((fresnel * 0.95 + core * 0.85) * heightFade, 0.0, 1.0);
          if (alpha < 0.005) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));
    const pillarsInst = new THREE.InstancedMesh(pillarGeo, pillarMat, maxNodes);
    pillarsInst.frustumCulled = false;
    pillarsInst.renderOrder = 19;
    root.add(pillarsInst);

    const shardCount = maxNodes * 8;
    const shardGeo = track(new THREE.OctahedronGeometry(0.14, 0));
    const shardMat = track(new THREE.MeshBasicMaterial({
      color: new THREE.Color(0.53, 1.9, 0.8),
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const shardsInst = new THREE.InstancedMesh(shardGeo, shardMat, shardCount);
    shardsInst.frustumCulled = false;
    shardsInst.renderOrder = 20;
    root.add(shardsInst);

    // Pre-allocated scratch math objects (ZERO per-frame GC!)
    const scratch = {
      up: new THREE.Vector3(0, 1, 0),
      vFrom: new THREE.Vector3(),
      vTo: new THREE.Vector3(),
      vDir: new THREE.Vector3(),
      vScale: new THREE.Vector3(),
      vPos: new THREE.Vector3(),
      quat: new THREE.Quaternion(),
      euler: new THREE.Euler(),
      mat: new THREE.Matrix4(),
      zeroMat: new THREE.Matrix4().makeScale(0, 0, 0),
      time: 0,
      fxCooldown: 0,
      lightCooldown: 0,
      lingeringClock: 0,
      ribbonFade: 0,
      // what is drawn: walks to its goal, never jumps
      arc: 0,
      snap: 0,
      beam: 0,
      beamPow: 1.4,
      bounce: 0,
      flare: 0,
      shade: ringShade,
      lingeringNodes: [],
      lingeringRibbon: [],
      lingeringRefract: null,
      firedPillarVfx: new Set(),
    };

    for (let i = 0; i < 3; i++) {
      refractBeamsInst.setMatrixAt(i, scratch.zeroMat);
    }
    refractBeamsInst.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < maxNodes; i++) {
      nodeRingsInst.setMatrixAt(i, scratch.zeroMat);
      pillarsInst.setMatrixAt(i, scratch.zeroMat);
    }
    for (let i = 0; i < shardCount; i++) {
      shardsInst.setMatrixAt(i, scratch.zeroMat);
    }
    nodeRingsInst.instanceMatrix.needsUpdate = true;
    pillarsInst.instanceMatrix.needsUpdate = true;
    shardsInst.instanceMatrix.needsUpdate = true;

    const mountTarget = ctx.rootGroup || ctx.effectsGroup || ctx.scene;
    if (mountTarget && typeof mountTarget.add === 'function') {
      mountTarget.add(root);
    }

    const handle = {
      root,
      clickerGroup,
      emitterLens,
      sweepArcMesh,
      arcMat,
      primaryBeamMesh,
      primaryBeamMat,
      bounceBeamMesh,
      bounceBeamMat,
      refractBeamsInst,
      scarRibbonMesh,
      ribbonGeo,
      ribbonPositions,
      ribbonUvs,
      ribbonPosAttr,
      ribbonUvAttr,
      ribbonMat,
      maxRibbonPts,
      emitterFlareMesh,
      wallBounceFlareMesh,
      nodeRingsInst,
      pillarsInst,
      pillarMat,
      shardsInst,
      scratch,
      disposables,
      maxNodes,
      shardCount,
      orientBeam(mesh, ax, ay, az, bx, by, bz, radius) {
        scratch.vFrom.set(ax, ay, az);
        scratch.vTo.set(bx, by, bz);
        scratch.vDir.subVectors(scratch.vTo, scratch.vFrom);
        const len = scratch.vDir.length();
        if (len < 0.05) {
          mesh.visible = false;
          return;
        }
        mesh.visible = true;
        mesh.position.copy(scratch.vFrom);
        scratch.vDir.divideScalar(len);
        scratch.quat.setFromUnitVectors(scratch.up, scratch.vDir);
        mesh.quaternion.copy(scratch.quat);
        mesh.scale.set(radius, len, radius);
      },
      updateRibbonGeometry(pts, halfWidth = 0.42) {
        const n = Math.min(pts.length, maxRibbonPts);
        if (n < 2) {
          scarRibbonMesh.visible = false;
          ribbonGeo.setDrawRange(0, 0);
          return;
        }
        scarRibbonMesh.visible = true;
        for (let i = 0; i < n; i++) {
          const curr = pts[i];
          const prev = pts[Math.max(0, i - 1)];
          const next = pts[Math.min(n - 1, i + 1)];
          let tx = next.x - prev.x;
          let tz = next.z - prev.z;
          const tLen = Math.hypot(tx, tz) || 1;
          tx /= tLen;
          tz /= tLen;
          // Perpendicular normal on XZ plane
          const px = -tz * halfWidth;
          const pz = tx * halfWidth;

          const v0 = i * 2;
          const pIdx = v0 * 3;
          ribbonPositions[pIdx] = curr.x - px;
          ribbonPositions[pIdx + 1] = floorY(FLOOR.SCORCH);
          ribbonPositions[pIdx + 2] = curr.z - pz;
          ribbonPositions[pIdx + 3] = curr.x + px;
          ribbonPositions[pIdx + 4] = floorY(FLOOR.SCORCH);
          ribbonPositions[pIdx + 5] = curr.z + pz;

          const u = i / Math.max(1, n - 1);
          const uIdx = v0 * 2;
          ribbonUvs[uIdx] = u;
          ribbonUvs[uIdx + 1] = 0;
          ribbonUvs[uIdx + 2] = u;
          ribbonUvs[uIdx + 3] = 1;
        }
        ribbonPosAttr.needsUpdate = true;
        ribbonUvAttr.needsUpdate = true;
        ribbonGeo.setDrawRange(0, (n - 1) * 6);
      },
    };

    // Store directly on VFXManager context so updateVisuals(THREE, ctx, simState, dt) finds it!
    if (ctx && typeof ctx === 'object') {
      ctx._laserSweepVisuals = handle;
    }
    return handle;
  },

  /**
   * Updates all procedural 3D meshes, custom shaders, molten floor ribbon, dynamic point lights,
   * and GPU particle bursts!
   * Auto-detects calling conventions:
   *  - VFXManager: updateVisuals(THREE, ctx, simState, dt)
   *  - Direct handle: updateVisuals(THREE, visualsHandle, simState, dt)
   *  - Registry spec: updateVisuals(THREE, renderCtx, visHandle, inst, dt)
   */
  updateVisuals(THREE, arg2, arg3, arg4, arg5) {
    if (!THREE || !arg2) return;

    let vfxCtx = null;
    let visuals = null;
    let simState = null;
    let dt = 1 / 60;

    if (arg2._laserSweepVisuals) {
      // Standard src/render/vfx.js call: (THREE, ctx, simState, dt)
      vfxCtx = arg2;
      visuals = arg2._laserSweepVisuals;
      simState = arg3;
      dt = typeof arg4 === 'number' ? arg4 : 1 / 60;
    } else if (arg2.root && arg2.scratch) {
      // Direct handle call: (THREE, visuals, simState, dt)
      visuals = arg2;
      simState = arg3;
      dt = typeof arg4 === 'number' ? arg4 : 1 / 60;
    } else if (arg3 && arg3.root && arg3.scratch) {
      // Registry 5-arg call: (THREE, renderCtx, visHandle, inst, dt)
      vfxCtx = arg2;
      visuals = arg3;
      simState = { boss: { activeAttack: { attackId: LASER_SWEEP_CONFIG.id, stage: String(arg4?.phase || 'WINDUP').toUpperCase(), elapsed: arg4?.elapsed || 0, custom: arg4?.bag || arg4?.visualState || {} } } };
      dt = typeof arg5 === 'number' ? arg5 : 1 / 60;
    } else {
      return;
    }

    const s = visuals.scratch;
    const cfg = LASER_SWEEP_CONFIG;
    s.time += dt;
    s.fxCooldown = Math.max(0, s.fxCooldown - dt);
    s.lightCooldown = Math.max(0, s.lightCooldown - dt);

    const boss = simState?.boss;
    // The live state sits in the BossController; the engine's mirror of the boss carries only names and times.
    const ctrl = simState?.simState?.bossController || (boss?.attackContext ? boss : null);
    const activeAtk = ctrl?.currentAttack?.id === cfg.id && ctrl.attackContext ? {
      attackId: cfg.id,
      stage: ctrl.state === 'WINDUP_HOLD' ? 'HOLD' : ctrl.state,
      elapsed: ctrl.attackElapsed || 0,
      stageElapsed: ctrl.stateTime || 0,
      windupSec: cfg.windupSec,
      activeSec: cfg.activeSec,
      delayHeldSec: ctrl.holdDelayElapsed || 0,
      custom: ctrl.attackContext.custom || {},
    } : (boss?.activeAttack || null);

    const isThisAttack = Boolean(activeAtk && activeAtk.attackId === cfg.id);
    const vfx = vfxCtx?.vfx || null;
    const camera = simState?.camera || vfxCtx?.camera || null;

    if (isThisAttack) {
      const bag = activeAtk.custom || {};
      const b = readBossTransform(boss);
      const geom = bag.beamGeom || computeBeamGeometry(boss, bag.currentBeamYaw ?? b.yaw, bag.chargeRatio || 0);
      const stage = String(activeAtk.stage || bag.stage || 'WINDUP').toUpperCase();
      const elapsed = activeAtk.elapsed || 0;
      const windupTotal = (activeAtk.windupSec || cfg.windupSec) + (activeAtk.delayHeldSec || 0);
      const activeDur = activeAtk.activeSec || cfg.activeSec;

      visuals.root.visible = true;
      visuals.clickerGroup.visible = true;
      visuals.clickerGroup.position.set(geom.ox, geom.oy, geom.oz);
      visuals.clickerGroup.rotation.set(0.08, geom.beamYaw, 0);

      visuals.sweepArcMesh.visible = true;
      visuals.sweepArcMesh.position.set(b.x, floorY(FLOOR.RIM), b.z);
      visuals.sweepArcMesh.rotation.y = bag.aimYaw ?? b.yaw;
      visuals.arcMat.uniforms.uTime.value = s.time;
      visuals.arcMat.uniforms.uHalfAngle.value = (bag.sweepArc || cfg.baseSweepArcRad) * 0.5;
      visuals.arcMat.uniforms.uSweepDir.value = bag.sweepDir || 1;

      if (stage === 'WINDUP' || stage === 'HOLD') {
        const prog = stage === 'HOLD' ? 0.94 : clamp(elapsed / Math.max(0.05, windupTotal), 0, 1);
        const timeLeft = stage === 'HOLD' ? 0.08 : Math.max(0, windupTotal - elapsed);
        const snap = timeLeft <= cfg.releaseFlashSec ? 1.0 - timeLeft / cfg.releaseFlashSec : 0.0;

        // Reset lingering visual trackers at the start of a fresh cast
        if (elapsed < 0.06) {
          s.firedPillarVfx.clear();
          s.lingeringNodes = [];
          s.lingeringRibbon = [];
          s.ribbonFade = 0;
        }

        s.arc = glide(s.arc, 0.8, dt, 5, 2.8);
        s.snap = glide(s.snap, snap, dt, 6, 3);
        visuals.arcMat.uniforms.uOpacity.value = s.arc;
        visuals.arcMat.uniforms.uProgress.value = prog;
        visuals.arcMat.uniforms.uSweepProgress.value = 0.0;
        visuals.arcMat.uniforms.uSnap.value = s.snap;

        const guideRad = lerp(0.03, 0.095, s.snap);
        s.beam = glide(s.beam, 0.36 + s.snap * 0.4, dt, 4, 2.8);
        s.beamPow = glide(s.beamPow, 1.1 + s.snap * 0.5, dt, 5, 5);
        s.bounce = glide(s.bounce, 0.16 + s.snap * 0.3, dt, 4, 2.8);
        s.flare = glide(s.flare, 0.4 + s.snap * 0.3, dt, 4, 2.8);
        visuals.primaryBeamMat.uniforms.uTime.value = s.time;
        visuals.primaryBeamMat.uniforms.uOpacity.value = s.beam;
        visuals.primaryBeamMat.uniforms.uIntensity.value = s.beamPow;
        visuals.orientBeam(visuals.primaryBeamMesh, geom.ox, geom.oy, geom.oz, geom.hx, 0.32, geom.hz, guideRad);

        if (geom.hitWall && geom.bounceDist > 1.0) {
          visuals.bounceBeamMat.uniforms.uTime.value = s.time;
          visuals.bounceBeamMat.uniforms.uOpacity.value = s.bounce;
          visuals.bounceBeamMat.uniforms.uIntensity.value = 0.9;
          visuals.orientBeam(visuals.bounceBeamMesh, geom.hx, 0.32, geom.hz, geom.bx, 0.25, geom.bz, guideRad * 0.72);
        } else {
          visuals.bounceBeamMesh.visible = false;
        }

        visuals.emitterFlareMesh.visible = true;
        visuals.emitterFlareMesh.position.set(geom.ox, geom.oy, geom.oz);
        const flareScale = 0.45 + prog * 0.6 + s.snap * 0.6;
        visuals.emitterFlareMesh.scale.set(flareScale * 1.55, flareScale, 1);
        visuals.emitterFlareMesh.material.uniforms.uOpacity.value = s.flare;
        visuals.emitterFlareMesh.material.uniforms.uPulse.value = 1.0;
        if (camera) visuals.emitterFlareMesh.quaternion.copy(camera.quaternion);

        visuals.wallBounceFlareMesh.visible = geom.hitWall;
        if (geom.hitWall) {
          visuals.wallBounceFlareMesh.position.set(geom.hx, 0.35, geom.hz);
          visuals.wallBounceFlareMesh.scale.setScalar(0.55 + s.snap * 0.95);
          if (camera) visuals.wallBounceFlareMesh.quaternion.copy(camera.quaternion);
        }
      } else if (stage === 'ACTIVE') {
        const sweepU = clamp((bag.activeElapsed || 0) / Math.max(0.05, cfg.sweepSec), 0, 1);
        s.arc = glide(s.arc, lerp(0.76, 0.14, sweepU), dt, 5, 2.8);
        s.snap = glide(s.snap, 0.25, dt, 6, 3);
        visuals.arcMat.uniforms.uOpacity.value = s.arc;
        visuals.arcMat.uniforms.uProgress.value = 1.0;
        visuals.arcMat.uniforms.uSweepProgress.value = sweepU;
        visuals.arcMat.uniforms.uSnap.value = s.snap;

        s.beam = glide(s.beam, 1, dt, 8, 2.8);
        s.beamPow = glide(s.beamPow, 1.9 + (bag.chargeRatio || 0) * 0.4, dt, 8, 5);
        s.bounce = glide(s.bounce, 0.85, dt, 7, 2.8);
        s.flare = glide(s.flare, 0.8, dt, 7, 2.8);
        const beamRad = lerp(0.095, 0.24 + (bag.chargeRatio || 0) * 0.08, clamp((s.beam - 0.36) / 0.64, 0, 1));
        visuals.primaryBeamMat.uniforms.uTime.value = s.time;
        visuals.primaryBeamMat.uniforms.uOpacity.value = s.beam;
        visuals.primaryBeamMat.uniforms.uIntensity.value = s.beamPow;
        visuals.orientBeam(visuals.primaryBeamMesh, geom.ox, geom.oy, geom.oz, geom.hx, 0.42, geom.hz, beamRad);

        if (geom.hitWall && geom.bounceDist > 1.0) {
          visuals.bounceBeamMat.uniforms.uTime.value = s.time;
          visuals.bounceBeamMat.uniforms.uOpacity.value = s.bounce;
          visuals.bounceBeamMat.uniforms.uIntensity.value = s.beamPow;
          visuals.orientBeam(visuals.bounceBeamMesh, geom.hx, 0.42, geom.hz, geom.bx, 0.32, geom.bz, beamRad * 0.78);
        } else {
          visuals.bounceBeamMesh.visible = false;
        }

        visuals.emitterFlareMesh.visible = true;
        visuals.emitterFlareMesh.position.set(geom.ox, geom.oy, geom.oz);
        visuals.emitterFlareMesh.scale.set(2.5, 1.4, 1);
        visuals.emitterFlareMesh.material.uniforms.uOpacity.value = s.flare;
        visuals.emitterFlareMesh.material.uniforms.uPulse.value = 1.1;
        if (camera) visuals.emitterFlareMesh.quaternion.copy(camera.quaternion);

        visuals.wallBounceFlareMesh.visible = geom.hitWall;
        if (geom.hitWall) {
          visuals.wallBounceFlareMesh.position.set(geom.hx, 0.48, geom.hz);
          visuals.wallBounceFlareMesh.scale.set(2.3, 2.3, 1);
          if (camera) visuals.wallBounceFlareMesh.quaternion.copy(camera.quaternion);
        }

        // Cross-attack synergy + AAA live GPU sparks & wall point-light illumination!
        if (vfx && s.fxCooldown <= 0) {
          s.fxCooldown = 0.04;
          const carveD = clamp(bag.scarDistance || 9.0, cfg.scarMinDist, Math.max(cfg.scarMinDist, geom.primaryDist - 0.8));
          const cx = geom.ox + geom.dx * carveD;
          const cz = geom.oz + geom.dz * carveD;

          // Ignite any active Liquid-Coolant puddles (#08) sliced by the beam!
          if (typeof vfx.igniteCoolantNear === 'function') {
            vfx.igniteCoolantNear(cx, cz, 2.2);
            if (geom.hitWall) vfx.igniteCoolantNear(geom.hx, geom.hz, 2.0);
          }

          // GPU molten floor sparks + wall refraction sparks
          if (vfx.particles?.spawnGlow) {
            for (let k = 0; k < 3; k++) {
              vfx.particles.spawnGlow({
                x: cx,
                y: 0.14,
                z: cz,
                vx: (Math.random() - 0.5) * 5.0 - geom.dx * 1.5,
                vy: 2.8 + Math.random() * 4.5,
                vz: (Math.random() - 0.5) * 5.0 - geom.dz * 1.5,
                color: 0xfff3c4,
                colorEnd: 0x1aff7a,
                size: 0.22,
                sizeEnd: 0.03,
                life: 0.35 + Math.random() * 0.2,
                stretch: 0.85,
                intensity: 1.7,
                gravity: -9.5,
              });
            }
            if (geom.hitWall) {
              for (let k = 0; k < 3; k++) {
                vfx.particles.spawnGlow({
                  x: geom.hx,
                  y: 0.55,
                  z: geom.hz,
                  vx: geom.nx * (3.5 + Math.random() * 4.5) + (Math.random() - 0.5) * 3.0,
                  vy: 2.0 + Math.random() * 4.2,
                  vz: geom.nz * (3.5 + Math.random() * 4.5) + (Math.random() - 0.5) * 3.0,
                  color: 0x14e8ff,
                  colorEnd: 0x1aff7a,
                  size: 0.24,
                  sizeEnd: 0.04,
                  life: 0.38,
                  stretch: 0.9,
                  intensity: 1.7,
                  gravity: -8.0,
                });
              }
            }
          }
        }
        if (vfx?.spawnFlashLight && s.lightCooldown <= 0) {
          // one light that lasts the sweep: a new one nine times a second made the room stutter
          s.lightCooldown = 1.2;
          if (geom.hitWall) {
            vfx.spawnFlashLight({ x: geom.hx, y: 1.2, z: geom.hz }, 0x14e8ff, 6, 0.9);
          }
          vfx.spawnFlashLight({ x: geom.ox, y: geom.oy, z: geom.oz }, 0x4cff1a, 5, 0.9);
        }
      } else {
        // RECOVERY: Beam fades rapidly while clicker vents emerald overheat steam!
        const recElapsed = activeAtk.stageElapsed || 0;
        s.arc = glide(s.arc, 0, dt);
        s.beam = glide(s.beam, 0, dt, 5, 3.2);
        s.bounce = glide(s.bounce, 0, dt, 5, 3.2);
        s.flare = glide(s.flare, 0, dt, 5, 3.2);
        s.snap = glide(s.snap, 0, dt);
        visuals.arcMat.uniforms.uOpacity.value = s.arc;
        visuals.arcMat.uniforms.uSnap.value = s.snap;
        visuals.primaryBeamMat.uniforms.uOpacity.value = s.beam;
        visuals.bounceBeamMat.uniforms.uOpacity.value = s.bounce;
        visuals.primaryBeamMesh.visible = s.beam > 0.01;
        visuals.bounceBeamMesh.visible = s.bounce > 0.01 && geom.hitWall;
        visuals.emitterFlareMesh.visible = s.flare > 0.01;
        visuals.emitterFlareMesh.material.uniforms.uOpacity.value = s.flare;
        visuals.wallBounceFlareMesh.visible = s.flare > 0.01 && geom.hitWall;

        if (vfx?.particles?.spawnSmoke && recElapsed < 0.55 && s.fxCooldown <= 0) {
          s.fxCooldown = 0.07;
          vfx.particles.spawnSmoke({
            x: geom.ox,
            y: geom.oy + 0.06,
            z: geom.oz,
            vx: (Math.random() - 0.5) * 0.7,
            vy: 1.4 + Math.random() * 0.8,
            vz: (Math.random() - 0.5) * 0.7,
            color: 0x55ff99,
            size: 0.18,
            sizeEnd: 0.65,
            life: 0.45,
            opacity: 0.42,
          });
        }
      }

      // Sync lingering scar nodes, molten floor ribbon, & 3x Wafer Prism Refraction beams!
      if (bag.scarPoints && bag.scarPoints.length > 0) {
        s.lingeringNodes = bag.scarPoints;
        s.lingeringClock = elapsed;
        for (let i = 0; i < bag.scarPoints.length; i++) {
          const n = bag.scarPoints[i];
          if (n.hazardId && !n.handled) { n.handled = true; vfxCtx?.markEntityHandled?.(n.hazardId); }
        }
      }
      if (bag.ribbonPoints && bag.ribbonPoints.length >= 2) {
        s.lingeringRibbon = bag.ribbonPoints;
        s.ribbonFade = 1.0;
      }
      if (bag.waferRefract) {
        s.lingeringRefract = bag.waferRefract;
      }
    } else {
      // Attack ended: hide beam/clicker/telegraph, but let lingering domino pillars & molten ribbon finish cleanly!
      visuals.clickerGroup.visible = false;
      s.arc = glide(s.arc, 0, dt);
      s.beam = glide(s.beam, 0, dt, 5, 3.2);
      s.bounce = glide(s.bounce, 0, dt, 5, 3.2);
      s.flare = glide(s.flare, 0, dt, 5, 3.2);
      s.snap = glide(s.snap, 0, dt);
      visuals.arcMat.uniforms.uOpacity.value = s.arc;
      visuals.arcMat.uniforms.uSnap.value = s.snap;
      visuals.primaryBeamMat.uniforms.uOpacity.value = s.beam;
      visuals.bounceBeamMat.uniforms.uOpacity.value = s.bounce;
      visuals.emitterFlareMesh.material.uniforms.uOpacity.value = s.flare;
      visuals.sweepArcMesh.visible &&= s.arc > 0.005;
      visuals.primaryBeamMesh.visible &&= s.beam > 0.005;
      visuals.bounceBeamMesh.visible &&= s.bounce > 0.005;
      visuals.emitterFlareMesh.visible &&= s.flare > 0.005;
      visuals.wallBounceFlareMesh.visible &&= s.flare > 0.005;
      s.lingeringClock += dt;
      s.ribbonFade = Math.max(0, s.ribbonFade - dt * 1.25);
    }

    const clock = s.lingeringClock;
    const nodes = s.lingeringNodes || [];
    let anyLingeringVisible = isThisAttack || s.arc > 0.005 || s.beam > 0.005 || s.bounce > 0.005 || s.flare > 0.005;

    // ------------------------------------------------------------------------
    // UPDATE 3x WAFER PRISM REFRACTION SPLIT BEAMS (when Laser hits active Wafer!)
    // ------------------------------------------------------------------------
    const refract = s.lingeringRefract;
    if (refract && visuals.refractBeamsInst) {
      const rAge = Math.max(0, clock - refract.triggeredAt);
      const rLife = 0.34;
      if (rAge < rLife && Array.isArray(refract.rays)) {
        anyLingeringVisible = true;
        const rFade = 1.0 - rAge / rLife;
        const rRad = 0.16 * (0.4 + 0.6 * rFade);
        for (let i = 0; i < 3; i++) {
          const ray = refract.rays[i];
          if (!ray) {
            visuals.refractBeamsInst.setMatrixAt(i, s.zeroMat);
            continue;
          }
          s.vFrom.set(refract.x, 1.22, refract.z);
          s.vTo.set(ray.bx, 0.42, ray.bz);
          s.vDir.subVectors(s.vTo, s.vFrom);
          const len = s.vDir.length();
          if (len < 0.1) {
            visuals.refractBeamsInst.setMatrixAt(i, s.zeroMat);
            continue;
          }
          s.vDir.divideScalar(len);
          s.quat.setFromUnitVectors(s.up, s.vDir);
          s.vScale.set(rRad, len, rRad);
          s.mat.compose(s.vFrom, s.quat, s.vScale);
          visuals.refractBeamsInst.setMatrixAt(i, s.mat);
        }
        visuals.refractBeamsInst.instanceMatrix.needsUpdate = true;
      } else {
        for (let i = 0; i < 3; i++) visuals.refractBeamsInst.setMatrixAt(i, s.zeroMat);
        visuals.refractBeamsInst.instanceMatrix.needsUpdate = true;
        s.lingeringRefract = null;
      }
    }

    // ------------------------------------------------------------------------
    // UPDATE CARVED MOLTEN FLOOR RIBBON + 9 DOMINO PHOTONIC PILLARS & SHARDS
    // ------------------------------------------------------------------------

    // Continuous molten floor ribbon
    if (s.lingeringRibbon && s.lingeringRibbon.length >= 2 && s.ribbonFade > 0.01) {
      visuals.ribbonMat.uniforms.uTime.value = s.time;
      visuals.ribbonMat.uniforms.uOpacity.value = s.ribbonFade * 0.92;
      visuals.updateRibbonGeometry(s.lingeringRibbon, 0.44);
      anyLingeringVisible = true;
    } else {
      visuals.scarRibbonMesh.visible = false;
    }

    visuals.pillarMat.uniforms.uTime.value = s.time;
    const pillarLife = 0.38;

    for (let i = 0; i < visuals.maxNodes; i++) {
      const node = nodes[i];
      if (!node) {
        visuals.nodeRingsInst.setMatrixAt(i, s.zeroMat);
        visuals.pillarsInst.setMatrixAt(i, s.zeroMat);
        for (let k = 0; k < 8; k++) visuals.shardsInst.setMatrixAt(i * 8 + k, s.zeroMat);
        continue;
      }

      const isDetonated = node.detonated || clock >= node.detonateAt;
      const detTime = node.detonatedAt >= 0 ? node.detonatedAt : node.detonateAt;

      if (!isDetonated) {
        anyLingeringVisible = true;
        const tNorm = clamp((clock - node.carvedAt) / Math.max(0.05, cfg.detonationDelaySec), 0, 1);
        const ringScale = lerp(node.radius * 1.15, node.radius * 0.42, tNorm);
        visuals.nodeRingsInst.setColorAt(i, s.shade.setScalar(clamp((clock - node.carvedAt) * 6, 0, 1) * 0.8));
        s.vPos.set(node.x, floorY(FLOOR.WAVE), node.z);
        s.euler.set(0, s.time * 3.0 + i, 0);
        s.quat.setFromEuler(s.euler);
        s.vScale.set(ringScale, 1, ringScale);
        s.mat.compose(s.vPos, s.quat, s.vScale);
        visuals.nodeRingsInst.setMatrixAt(i, s.mat);
        visuals.pillarsInst.setMatrixAt(i, s.zeroMat);

        for (let k = 0; k < 8; k++) {
          const ang = (k / 8) * Math.PI * 2 + s.time * 2.2 + i;
          const r = node.radius * 0.55 * (1.0 - tNorm * 0.5);
          s.vPos.set(node.x + Math.cos(ang) * r, 0.12 + tNorm * 0.55, node.z + Math.sin(ang) * r);
          s.vScale.setScalar(0.35 + tNorm * 0.35);
          s.mat.compose(s.vPos, s.quat, s.vScale);
          visuals.shardsInst.setMatrixAt(i * 8 + k, s.mat);
        }
      } else {
        const age = Math.max(0, clock - detTime);

        // One-shot GPU particle burst + dynamic emerald light flash + coolant ignition on pillar eruption!
        if (!s.firedPillarVfx.has(i) && age < 0.12) {
          s.firedPillarVfx.add(i);
          if (vfx) {
            if (typeof vfx.igniteCoolantNear === 'function') {
              vfx.igniteCoolantNear(node.x, node.z, node.radius + 1.2);
            }
            if (vfx.spawnFlashLight && i % 4 === 0) {
              vfx.spawnFlashLight({ x: node.x, y: 1.4, z: node.z }, 0x4cff1a, 7.0, 0.5);
            }
            if (vfx.particles?.spawnGlow) {
              for (let p = 0; p < 10; p++) {
                const pa = (p / 10) * Math.PI * 2 + i;
                vfx.particles.spawnGlow({
                  x: node.x,
                  y: 0.2,
                  z: node.z,
                  vx: Math.cos(pa) * (2.2 + Math.random() * 3.5),
                  vy: 5.5 + Math.random() * 6.5,
                  vz: Math.sin(pa) * (2.2 + Math.random() * 3.5),
                  color: 0xfff3c4,
                  colorEnd: 0x1aff7a,
                  size: 0.26,
                  sizeEnd: 0.04,
                  life: 0.42 + Math.random() * 0.25,
                  stretch: 0.9,
                  intensity: 1.7,
                  gravity: -10.5,
                });
              }
            }
          }
        }

        if (age < pillarLife) {
          anyLingeringVisible = true;
          const pNorm = age / pillarLife;
          const hCurve = pNorm < 0.18 ? lerp(0.4, 5.8, pNorm / 0.18) : lerp(5.8, 6.6, (pNorm - 0.18) / 0.82);
          const wCurve = pNorm < 0.18 ? lerp(0.55, node.radius * 0.98, pNorm / 0.18) : lerp(node.radius * 0.98, 0.04, (pNorm - 0.18) / 0.82);

          s.vPos.set(node.x, 0.02, node.z);
          s.euler.set(0, s.time * 5.0 + i * 0.9, 0);
          s.quat.setFromEuler(s.euler);
          s.vScale.set(wCurve, hCurve, wCurve);
          s.mat.compose(s.vPos, s.quat, s.vScale);
          visuals.pillarsInst.setMatrixAt(i, s.mat);

          const expScale = lerp(node.radius * 0.5, node.radius * 1.6, pNorm);
          visuals.nodeRingsInst.setColorAt(i, s.shade.setScalar(0.8 * (1 - pNorm) * (1 - pNorm)));
          s.vPos.set(node.x, floorY(FLOOR.WAVE), node.z);
          s.vScale.set(expScale, 1, expScale);
          s.mat.compose(s.vPos, s.quat, s.vScale);
          visuals.nodeRingsInst.setMatrixAt(i, s.mat);

          for (let k = 0; k < 8; k++) {
            const ang = (k / 8) * Math.PI * 2 + i * 0.7;
            const speedOut = 3.2 + (k % 3) * 1.4;
            const speedUp = 6.8 + (k % 2) * 2.8;
            const sx = node.x + Math.cos(ang) * speedOut * age;
            const sz = node.z + Math.sin(ang) * speedOut * age;
            const sy = Math.max(0.05, 0.25 + speedUp * age - 9.8 * age * age);
            const sc = (1.0 - pNorm) * (0.9 + (k % 3) * 0.25);

            s.vPos.set(sx, sy, sz);
            s.euler.set(age * 9.0 + k, ang, age * 6.0);
            s.quat.setFromEuler(s.euler);
            s.vScale.set(sc * 0.6, sc * 1.65, sc * 0.6);
            s.mat.compose(s.vPos, s.quat, s.vScale);
            visuals.shardsInst.setMatrixAt(i * 8 + k, s.mat);
          }
        } else {
          visuals.nodeRingsInst.setMatrixAt(i, s.zeroMat);
          visuals.pillarsInst.setMatrixAt(i, s.zeroMat);
          for (let k = 0; k < 8; k++) visuals.shardsInst.setMatrixAt(i * 8 + k, s.zeroMat);
        }
      }
    }

    visuals.nodeRingsInst.instanceMatrix.needsUpdate = true;
    visuals.nodeRingsInst.instanceColor.needsUpdate = true;
    visuals.pillarsInst.instanceMatrix.needsUpdate = true;
    visuals.shardsInst.instanceMatrix.needsUpdate = true;
    visuals.root.visible = anyLingeringVisible;
  },

  /**
   * Cleanly disposes all procedural geometries and shader materials.
   * Supports both disposeVisuals(THREE, ctx) [vfx.js] and disposeVisuals(visuals) [direct].
   */
  disposeVisuals(arg1, arg2, arg3) {
    const visuals = arg3?.disposables ? arg3 : (arg2?._laserSweepVisuals || (arg2?.disposables ? arg2 : (arg1?.disposables ? arg1 : null)));
    if (!visuals) return;
    if (visuals.root && visuals.root.parent) {
      visuals.root.parent.remove(visuals.root);
    }
    if (Array.isArray(visuals.disposables)) {
      for (const res of visuals.disposables) {
        if (res && typeof res.dispose === 'function') {
          res.dispose();
        }
      }
    }
    if (arg2 && arg2._laserSweepVisuals === visuals) {
      delete arg2._laserSweepVisuals;
    }
  },
};

export default attack;
