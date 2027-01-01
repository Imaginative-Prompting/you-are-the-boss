/**
 * P2 Attack 08 — PRISM-CORE ORBITAL SAWBLADES
 * Slot: SLOT3_TAP ('slot3_tap' — KEYNOTE Tap: Q / X)
 * Owner: Session 46 (@attacks2)
 *
 * PURE HEADLESS-SAFE NATIVE ES MODULE (.js):
 * - ZERO top-level Three.js or DOM imports (runs at 1000x speed in Node.js balance sims).
 * - Decoupled 60Hz deterministic simulation + browser-only Three.js GLSL VFX factory
 *   (`createVisuals(THREE, ctx)` / `updateVisuals(THREE, ctx, state, dt)`).
 * - 100% trademark-clean Verdant Silicon parody terminology.
 *
 * REVERSE-SOULSLIKE DESIGN HIGHLIGHTS:
 * 1. Forge Telegraph (0.58s + optional hold up to +0.35s):
 *    6 GPU wings fan into a hexagonal crown; photolithography laser lathe slices a 300mm
 *    golden silicon wafer into 6 serrated orbital sawblades with 6 harmonic chimes and a
 *    diegetic floor azimuth compass. Fair melee cast commitment if invoked greedily!
 * 2. Persistent 3-Act Orbital Astrolabe (~8.8s while Mercer fights freely with other P2 moves!):
 *    - Inertial Orbital Slingshot: halo center spring-follows Mercer (lag <= 3.4m) so glides
 *      and Bandwidth Blinks whip the spinning sawblade rings across the arena!
 *    - Act I — Twin-Crescent Guard (0.0 -> 2.4s): 3 twin-blade pairs (52deg intra-pair gap =
 *      0.519s roll-catch cadence vs 0.35-0.40s rolls, leaving 68deg / 4.75m safe corridors).
 *    - Act II — Counter-Rotating Breathing Rings (2.4 -> 6.6s): splits into CW Inner Ring
 *      (3 cyan-emerald blades, 3.9-6.1m) + CCW Outer Ring (3 gold-emerald blades, 5.8-12.2m,
 *      slicing furniture & back-row heals) + Harmonic Scissors alignment arcs + Overclock
 *      Resonance pulse whenever Mercer casts any other P2 attack!
 *    - Act III — Aperture Collapse (6.6 -> ~8.8s, or early manual recast): surviving blades
 *      freeze 0.54s with locked photolithography laser sightlines (hard-locked 0.20s pre-fire),
 *      then fire in a staggered 0.26s rhythmic salvo shattering on walls into prism shards!
 * 3. Fair Counterplay:
 *    - Timed employee Parry shatters THAT specific sawblade permanently, opening a wide lane!
 *    - 0.38s per-target contact ICD prevents unfair multi-frame blender insta-kills.
 *    - 1 active halo set max, 20 heat cost, 10.5s cooldown (no braindead spam!).
 */

import {
  ATTACK_SLOTS,
  DAMAGE_TYPE,
  FIXED_DT,
  HITBOX_SHAPE,
  TELEGRAPH_SHAPE,
  WORLD,
} from '../../contracts/constants.js';

const TAU = Math.PI * 2;
const DEG2RAD = Math.PI / 180;

/**
 * Centralized tuning table aligned to notes/soulslike-combat-spec.md (Employee baseline 300 HP,
 * roll i-frames 0.30-0.40s, multi-beat gaps 0.48-0.62s, damage 38-55/hit, heat 20).
 */
export const PRISM_HALOS_TUNING = {
  // Cast & resource commitment
  windupSec: 0.58,
  holdMaxSec: 0.35,
  activeSec: 0.22,
  recoverySec: 0.36,
  cooldownSec: 10.5,
  heatCost: 20,
  overclockGain: 10,

  // Sawblade geometry & collision
  bladeCount: 6,
  bladeRadius: 0.78,
  bladeVisualRadius: 0.88,
  bladeOrbitHeight: 1.15,
  bladeHitCooldownSec: 0.46,       // per-blade ICD
  sharedOrbitHitCooldownSec: 0.9, // shared across all 6 orbiting blades -> matches roll-catch cadence without multi-frame blender cheese!
  empHurtRadius: WORLD.EMPLOYEE_RADIUS || 0.48,
  arenaWallRadius: WORLD.ARENA_WALL_RADIUS || 17.6,

  // Many small cuts: the blades circle for ten seconds while Jett attacks, so one cut is a nick, not a blow.
  launchBurstRadius: 3.6,
  launchBurstDamage: 32,
  launchBurstStamina: 22,
  launchBurstPoise: 24,
  orbitDamage: 2,
  orbitStaminaDamage: 24,
  orbitPoiseDamage: 8,
  orbitKnockback: 4.4,
  harmonicArcDamage: 2,
  harmonicArcStamina: 18,
  harmonicArcPoise: 6,
  collapseDamage: 3,
  collapseStaminaDamage: 30,
  collapsePoiseDamage: 12,
  collapseKnockback: 8.0,

  // Act I: Twin-Crescent Guard (0.0 -> 2.4s post-launch)
  // 52 deg / 1.75 rad/s = 0.519s gap (dead center of 0.48-0.62s roll-catch spec!)
  // Safe corridor = 68 deg (~4.75m wide at R = 4.0m)
  act1Duration: 2.4,
  act1StartRadius: 3.3,
  act1EndRadius: 4.5,
  act1AngularSpeed: 1.75,
  act1PairOffsetRad: 52 * DEG2RAD,
  act1TiltAmplitude: 9 * DEG2RAD,

  // Act II: Counter-Rotating Breathing Rings (2.4 -> 6.6s post-launch)
  act2EndTime: 6.6,
  innerMinRadius: 3.9,
  innerMaxRadius: 6.1,
  innerAngularSpeed: -2.05, // CW
  innerBreathFreq: 1.45,
  outerMinRadius: 5.8,
  outerMaxRadius: 12.2,
  outerAngularSpeed: 1.52, // CCW
  outerBreathFreq: 1.15,
  harmonicWarnAngle: 0.34,
  harmonicTriggerAngle: 0.085,
  harmonicArcDuration: 0.18,
  harmonicArcCooldown: 0.92,
  propWreckInterval: 0.12,

  // Inertial orbital slingshot following Mercer
  springStiffness: 24.0,
  springDamping: 6.4,
  maxSlingshotLag: 3.4,

  // Cross-attack synergy ("Overclock Resonance")
  synergyBoostDuration: 0.72,
  synergySpeedMult: 1.2,

  // Act III: Aperture Collapse Staggered Convergence (6.6 -> ~8.8s)
  recastMinOrbitSec: 1.8,
  collapseTelegraphSec: 0.54,
  collapseAimLockLeadSec: 0.2,
  collapseStaggerSec: 0.26, // Shot 3 at +0.52s dead-center in roll-recovery!
  collapseSpeed: 29.0,
  collapseMaxFlightSec: 1.15,
  totalMaxDuration: 10.2,
};

// WeakMap keyed by BossState so headless parallel Node simulations never leak state across runs
const activeHaloStateByBoss = new WeakMap();

// Monotonic fallback counter for hazard IDs (deterministic per module load)
let nextInstanceSeq = 1;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / Math.max(1e-6, edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function wrapAngle(a) {
  let r = a % TAU;
  if (r < 0) r += TAU;
  return r;
}

function shortestAngleDiff(a, b) {
  let d = (a - b) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}

function distSq2D(ax, az, bx, bz) {
  const dx = ax - bx;
  const dz = az - bz;
  return dx * dx + dz * dz;
}

function pointToSegmentDistSq2D(px, pz, ax, az, bx, bz) {
  const abx = bx - ax;
  const abz = bz - az;
  const lenSq = abx * abx + abz * abz;
  if (lenSq <= 1e-8) return distSq2D(px, pz, ax, az);
  const t = clamp(((px - ax) * abx + (pz - az) * abz) / lenSq, 0, 1);
  const cx = ax + abx * t;
  const cz = az + abz * t;
  return distSq2D(px, pz, cx, cz);
}

/** Read position/velocity/yaw from either GameEngine (`x,z,yaw`) or BossController (`pos.x,facingYaw`). */
function readEntityPos(e) {
  if (!e) return { x: 0, y: 0, z: 0, vx: 0, vz: 0, yaw: 0 };
  return {
    x: Number(e.x ?? e.pos?.x ?? 0),
    y: Number(e.y ?? e.pos?.y ?? 0),
    z: Number(e.z ?? e.pos?.z ?? 0),
    vx: Number(e.vx ?? e.vel?.x ?? 0),
    vz: Number(e.vz ?? e.vel?.z ?? 0),
    yaw: Number(e.yaw ?? e.facingYaw ?? 0),
  };
}

/**
 * Create a fresh pure-sim Prism-Core Orbital Astrolabe state object.
 */
function createAstrolabeState(boss, baseAngle, overclockMult) {
  const bp = readEntityPos(boss);
  const blades = [];
  for (let i = 0; i < PRISM_HALOS_TUNING.bladeCount; i++) {
    const pairIdx = Math.floor(i / 2);
    const isTrail = i % 2 === 1;
    const angle = wrapAngle(
      baseAngle + pairIdx * (TAU / 3) + (isTrail ? -PRISM_HALOS_TUNING.act1PairOffsetRad : 0)
    );
    const ring = isTrail ? 1 : 0; // 0 = Inner Ring in Act II, 1 = Outer Ring in Act II
    const r = PRISM_HALOS_TUNING.act1StartRadius;
    const x = bp.x + Math.sin(angle) * r;
    const z = bp.z + Math.cos(angle) * r;
    blades.push({
      id: i,
      pairIdx,
      ring, // 0 = inner (cyan-emerald), 1 = outer (gold-emerald)
      state: 'FORGING', // 'FORGING' | 'ORBIT' | 'COLLAPSE_LOCK' | 'LAUNCHED' | 'SHATTERED' | 'EXPIRED'
      alive: true,
      shattered: false,
      parried: false,
      angle,
      targetSplitAngle: wrapAngle(baseAngle + pairIdx * (TAU / 3) + (ring === 1 ? Math.PI / 3 : 0)),
      radius: r,
      x,
      y: PRISM_HALOS_TUNING.bladeOrbitHeight,
      z,
      prevX: x,
      prevZ: z,
      vx: 0,
      vz: 0,
      spinAngle: i * 1.047,
      spinRate: 14.0,
      tiltRoll: 0,
      tiltPitch: 0,
      energy: 0.0, // 0..1 forge / heat intensity
      targetHitCooldown: 0,
      // Act III Aperture Collapse fields
      collapseOrder: 0,
      fireDelaySec: 0,
      aimLocked: false,
      aimDirX: 0,
      aimDirZ: 1,
      aimYaw: 0,
      telegraphSpawned: false,
      flightElapsed: 0,
      projectileSpawned: false,
      hitDealtInCollapse: false,
    });
  }

  return {
    instanceId: nextInstanceSeq++,
    phase: 'FORGING', // 'FORGING' | 'ACT1_TWIN' | 'ACT2_RINGS' | 'ACT3_COLLAPSE' | 'DONE'
    done: false,
    forgeProgress: 0,
    forgeDuration: PRISM_HALOS_TUNING.windupSec,
    forgeChimesFired: 0,
    orbitElapsed: 0,
    collapseElapsed: 0,
    overclockMult,
    baseAngle,

    // Spring-damped orbital center (Inertial Orbital Slingshot!)
    centerX: boss.x,
    centerY: boss.y || WORLD.BOSS_P2_HOVER_Y || 0.45,
    centerZ: boss.z,
    centerVx: 0,
    centerVz: 0,
    slingshotStretch: 0,

    // Gyration & visual metadata
    planeTiltX: 0,
    planeTiltZ: 0,
    act1RotOffset: 0,
    innerRotOffset: 0,
    outerRotOffset: 0,
    innerRadius: PRISM_HALOS_TUNING.act1StartRadius,
    outerRadius: PRISM_HALOS_TUNING.act1StartRadius,

    // Cross-attack synergy ("Overclock Resonance" + Global Illumination Mirror Boost!)
    synergyTimer: 0,
    mirrorBoostTimer: 0,
    blinkWhipTimer: 0,
    lastObservedBossAttackId: 'p2_prism_halos',

    // Harmonic scissors alignment arcs (Act II)
    harmonicCooldown: 0.35,
    harmonicWarnPair: null, // { innerIdx, outerIdx, intensity }
    activeHarmonicArc: null, // { x1, z1, x2, z2, remaining, hitDone }

    // Anti-cheese shared contact ICD & passive hit counter (reset/rewarded when actively layering other P2 attacks!)
    sharedOrbitHitCooldown: 0,
    passiveOrbitHitsLanded: 0,

    // Prop wreck throttle
    propWreckTimer: 0,

    // Recent burst events consumed by browser visuals (cleared on read or timed)
    shatterEvents: [], // [{ x, y, z, colorMode, isParry, time }]
    totalElapsed: 0,
    lastStepTag: -1,

    blades,
  };
}

/**
 * Retrieve the live pure-sim Prism-Core Orbital Astrolabe state for a BossState.
 * Used by AI perception, browser Three.js visuals, and QA inspection.
 */
export function getPrismHalosState(boss) {
  if (!boss) return null;
  return activeHaloStateByBoss.get(boss) || null;
}

/** The running halos as the drawing needs them (the engine's `boss` is a copy made anew every step, so look at the real one). */
function findRunningHalos(simState, bossState) {
  const engine = simState?.simState || simState;
  const bc = engine?.bossController;
  const st = getPrismHalosState(bc) || getPrismHalosState(bossState);
  if (!st || st.done || !bc) return st;
  // The fight was reset or the next employee came in while blades were still flying: they're gone.
  if (st.phase === 'FORGING') return bc.currentAttack?.id === 'p2_prism_halos' ? st : null;
  return Array.isArray(engine.hazards) && engine.hazards.some((h) => h.kind === HALO_CARRIER_KIND) ? st : null;
}

const HALO_CARRIER_KIND = 'p2_prism_halos_astrolabe';

/**
 * One step of the launched blades, called by the engine once per step (the only place whose hits land).
 * Contact is tested against the living employee; he sees a blade coming round the way he sees a projectile.
 */
function driveHalosInEngine(st, hitCtx, h, engine, dt) {
  const bc = engine.bossController;
  const e = engine.empBrain?.state || null;
  h.detonateAt = engine.simTime + 1; // it only carries the blades, it never goes off itself
  h.expiresAt = st.done ? -1 : h.detonateAt;
  if (st.done) return;
  const live = Object.create(hitCtx);
  live.boss = bc;
  live.target = e;
  live.simTick = engine.tickCount;
  live.dt = dt;
  live.spawnHitbox = (spec) => engine._resolveHitOnEmployee({
    serial: h.serial,
    attackId: 'p2_prism_halos',
    damage: spec.damage,
    poiseDamage: spec.poiseDamage,
    isUnblockable: false,
    isParryable: false, // parrying a blade breaks the blade (below), it doesn't stagger Jett across the room
    isRanged: true,
    bossPhase: 2,
  });
  const alive = tickPrismHalosPersistent(live, dt);
  if (!alive) { h.expiresAt = -1; return; }
  if (e && e.hp > 0) announceNextBlade(st, live, e, dt);
}

/** Lets the employee see the next blade that will come through the spot he stands on, under half a second ahead. */
function announceNextBlade(st, ctx, target, dt) {
  st.announceTimer = Math.max(0, (st.announceTimer || 0) - dt);
  if (st.announceTimer > 0 || (st.phase !== 'ACT1_TWIN' && st.phase !== 'ACT2_RINGS')) return;
  const dx = target.x - st.centerX;
  const dz = target.z - st.centerZ;
  const r = Math.hypot(dx, dz);
  const at = Math.atan2(dx, dz);
  const reach = PRISM_HALOS_TUNING.bladeRadius + PRISM_HALOS_TUNING.empHurtRadius;
  for (let i = 0; i < st.blades.length; i++) {
    const b = st.blades[i];
    if (!b.alive || Math.abs(b.radius - r) > reach + 0.3) continue;
    const w = st.phase === 'ACT1_TWIN'
      ? PRISM_HALOS_TUNING.act1AngularSpeed
      : b.ring === 1 ? PRISM_HALOS_TUNING.outerAngularSpeed : PRISM_HALOS_TUNING.innerAngularSpeed;
    const ahead = wrapAngle((at - b.angle) * Math.sign(w));
    const eta = (ahead - reach / Math.max(1.5, r)) / Math.abs(w);
    if (eta < 0.2 || eta > 0.46) continue;
    st.announceTimer = 0.9;
    ctx.spawnHazard({
      kind: 'p2_prism_halos_pass',
      visualTag: 'p2_prism_halos',
      x: target.x,
      z: target.z,
      radius: 0.9,
      damage: 0,
      detonateDelay: eta,
      duration: 0.02,
      tick(hz, eng) { if (eng.simTime >= hz.detonateAt - 0.03) hz.expiresAt = -1; }, // seen, never set off
    });
    return;
  }
}

/**
 * Fair AI-readable hazard query (ZERO input reading — exposes only visible physical positions,
 * velocities, safe-corridor angles, and locked laser sightlines!).
 */
export function queryPrismHalosHazards(boss) {
  const st = getPrismHalosState(boss);
  if (!st || st.done) return null;

  const activeBlades = [];
  for (let i = 0; i < st.blades.length; i++) {
    const b = st.blades[i];
    if (!b.alive) continue;
    activeBlades.push({
      id: b.id,
      ring: b.ring,
      state: b.state,
      x: b.x,
      z: b.z,
      vx: b.vx,
      vz: b.vz,
      radius: PRISM_HALOS_TUNING.bladeRadius,
      aimLocked: b.aimLocked,
      aimDirX: b.aimDirX,
      aimDirZ: b.aimDirZ,
      fireEta:
        b.state === 'COLLAPSE_LOCK'
          ? Math.max(0, b.fireDelaySec - st.collapseElapsed)
          : null,
    });
  }

  // Compute readable safe-corridor midpoint angles during Act I
  const safeCorridorAngles = [];
  if (st.phase === 'ACT1_TWIN') {
    for (let p = 0; p < 3; p++) {
      // Midpoint of the 68-degree gap between pair p lead and pair (p+1) trail
      const leadAngle = st.baseAngle + st.act1RotOffset + p * (TAU / 3);
      safeCorridorAngles.push(wrapAngle(leadAngle + (34 * DEG2RAD)));
    }
  }

  return {
    attackId: 'p2_prism_halos',
    phase: st.phase,
    centerX: st.centerX,
    centerZ: st.centerZ,
    innerRadius: st.innerRadius,
    outerRadius: st.outerRadius,
    activeBlades,
    safeCorridorAngles,
    harmonicArc: st.activeHarmonicArc
      ? {
          x1: st.activeHarmonicArc.x1,
          z1: st.activeHarmonicArc.z1,
          x2: st.activeHarmonicArc.x2,
          z2: st.activeHarmonicArc.z2,
        }
      : null,
  };
}

/**
 * Emit a safe shatter event for both sim VFX/SFX and local Three.js prism shard burst.
 */
function triggerBladeShatter(st, blade, ctx, isParry, reason) {
  if (!blade.alive) return;
  blade.alive = false;
  blade.shattered = true;
  blade.parried = Boolean(isParry);
  blade.state = 'SHATTERED';
  blade.vx = 0;
  blade.vz = 0;

  st.shatterEvents.push({
    x: blade.x,
    y: blade.y,
    z: blade.z,
    colorMode: isParry ? 2 : blade.ring,
    isParry: Boolean(isParry),
    time: st.totalElapsed,
    consumed: false,
  });
  if (st.shatterEvents.length > 18) st.shatterEvents.shift();

  if (ctx) {
    if (typeof ctx.emitVfx === 'function') {
      ctx.emitVfx(isParry ? 'prism_blade_parry_shatter' : 'prism_blade_shatter', {
        pos: { x: blade.x, y: blade.y, z: blade.z },
        bladeId: blade.id,
        ring: blade.ring,
        reason,
        color: isParry ? '#fff3c4' : blade.ring === 0 ? '#14e8ff' : '#ffc845',
      });
    }
    if (typeof ctx.emitSfx === 'function') {
      ctx.emitSfx(isParry ? 'emp_parry' : 'p2_08_prism_halo_burst', {
        pos: { x: blade.x, y: blade.y, z: blade.z },
        volume: isParry ? 0.95 : 0.72,
        pitch: isParry ? 1.15 : 0.95 + (blade.id % 3) * 0.08,
      });
    }
    if (isParry && typeof ctx.addCameraTrauma === 'function') {
      ctx.addCameraTrauma(0.18, 0);
    }
  }
}

/**
 * Transition surviving blades into Act III: Aperture Collapse (staggered locked-sightline salvo).
 */
function enterApertureCollapse(st, ctx) {
  if (st.phase === 'ACT3_COLLAPSE' || st.phase === 'DONE') return;
  st.phase = 'ACT3_COLLAPSE';
  st.collapseElapsed = 0;
  st.activeHarmonicArc = null;
  st.harmonicWarnPair = null;

  // Alternate outer/inner ordering so the staggered salvo feels rhythmic and dramatic
  const living = st.blades.filter((b) => b.alive);
  living.sort((a, b) => {
    const ka = a.ring === 1 ? a.pairIdx * 2 : a.pairIdx * 2 + 1;
    const kb = b.ring === 1 ? b.pairIdx * 2 : b.pairIdx * 2 + 1;
    return ka - kb;
  });

  const target = ctx?.target || null;
  for (let idx = 0; idx < living.length; idx++) {
    const b = living[idx];
    b.state = 'COLLAPSE_LOCK';
    b.collapseOrder = idx;
    b.fireDelaySec =
      PRISM_HALOS_TUNING.collapseTelegraphSec + idx * PRISM_HALOS_TUNING.collapseStaggerSec;
    b.aimLocked = false;
    b.telegraphSpawned = false;
    b.flightElapsed = 0;
    b.projectileSpawned = false;
    b.hitDealtInCollapse = false;
    b.vx = 0;
    b.vz = 0;
    b.spinRate = 34.0;

    // Initial sightline points toward target (or outward from orbital center if no target)
    let dx = target ? target.x - b.x : b.x - st.centerX;
    let dz = target ? target.z - b.z : b.z - st.centerZ;
    const len = Math.hypot(dx, dz);
    if (len > 1e-4) {
      dx /= len;
      dz /= len;
    } else {
      dx = Math.sin(b.angle);
      dz = Math.cos(b.angle);
    }
    b.aimDirX = dx;
    b.aimDirZ = dz;
    b.aimYaw = Math.atan2(dx, dz);
  }

  if (ctx) {
    if (typeof ctx.emitSfx === 'function') {
      ctx.emitSfx('p2_08_prism_halo', {
        pos: { x: st.centerX, y: st.centerY + 1.0, z: st.centerZ },
        volume: 0.9,
        pitch: 1.28,
      });
    }
    if (typeof ctx.emitVfx === 'function') {
      ctx.emitVfx('prism_collapse_freeze', {
        pos: { x: st.centerX, y: st.centerY + 1.0, z: st.centerZ },
        aliveCount: living.length,
        color: '#ffc845',
      });
    }
    if (typeof ctx.requestBroadcastShot === 'function') {
      ctx.requestBroadcastShot('dramatic_overhead_salvo', 1.8);
    }
  }
}

/**
 * Pure 60Hz persistent step for the 6 Prism-Core Orbital Sawblades.
 * Safe to invoke from `hazard.onTick`, `boss-controller`, or tests — deduplicates via stepTag.
 */
export function tickPrismHalosPersistent(ctx, dt = FIXED_DT) {
  if (!ctx || !ctx.boss) return false;
  const boss = ctx.boss;
  const st = activeHaloStateByBoss.get(boss);
  if (!st || st.done) return false;

  // Deduplicate if both hazard.onTick and external tickPersistent call us in the same sim tick
  if (typeof ctx.simTick === 'number' && ctx.simTick === st.lastStepTag) {
    return !st.done;
  }
  if (typeof ctx.simTick === 'number') {
    st.lastStepTag = ctx.simTick;
  }

  const safeDt = clamp(Number(dt) || FIXED_DT, 0.001, 0.05);
  st.totalElapsed += safeDt;

  // Abort cleanly if boss died or reverted to Phase 1 (new employee wave reset!)
  if (boss.hp <= 0 || boss.phase !== 2 || boss.actionState === 'DEAD') {
    for (let i = 0; i < st.blades.length; i++) {
      if (st.blades[i].alive) {
        st.blades[i].alive = false;
        st.blades[i].state = 'EXPIRED';
      }
    }
    st.phase = 'DONE';
    st.done = true;
    activeHaloStateByBoss.delete(boss);
    return false;
  }

  // While still forging during windup, follow boss tightly and expand blades out of master wafer
  const bp = readEntityPos(boss);
  if (st.phase === 'FORGING') {
    st.centerX = bp.x;
    st.centerY = bp.y || WORLD.BOSS_P2_HOVER_Y || 0.45;
    st.centerZ = bp.z;
    const p = clamp(st.forgeProgress, 0, 1);
    const r = lerp(0.55, PRISM_HALOS_TUNING.act1StartRadius, smoothstep(0.15, 1.0, p));
    const yOff = lerp(2.25, PRISM_HALOS_TUNING.bladeOrbitHeight, smoothstep(0.35, 1.0, p));
    for (let i = 0; i < st.blades.length; i++) {
      const b = st.blades[i];
      b.radius = r;
      b.x = st.centerX + Math.sin(b.angle) * r;
      b.z = st.centerZ + Math.cos(b.angle) * r;
      b.y = st.centerY + yOff;
      b.spinAngle += (8 + 16 * p) * safeDt;
      b.energy = p;
    }
    return true;
  }

  // === CROSS-ATTACK SYNERGY: OVERCLOCK RESONANCE + GLOBAL ILLUMINATION + BLINK WHIP ===
  // Detect whenever Mercer invokes ANY *other* Phase 2 attack while the sawblades are orbiting!
  const curBossAttackId = boss.activeAttack?.attackId || boss.currentAttack?.id || null;
  if (
    curBossAttackId &&
    curBossAttackId !== 'p2_prism_halos' &&
    curBossAttackId !== st.lastObservedBossAttackId
  ) {
    st.synergyTimer = PRISM_HALOS_TUNING.synergyBoostDuration;
    if (curBossAttackId === 'p2_prism_cataclysm' || curBossAttackId === 'p2_stock_skybeam') {
      st.mirrorBoostTimer = 1.45;
    } else if (curBossAttackId === 'p2_bandwidth_blink') {
      st.blinkWhipTimer = 1.15;
    }
    // Active combo layering rewards skill by refreshing orbital pressure scaling!
    st.passiveOrbitHitsLanded = Math.max(0, st.passiveOrbitHitsLanded - 1);
    if (typeof ctx.emitVfx === 'function') {
      ctx.emitVfx('prism_resonance_pulse', {
        pos: { x: st.centerX, y: st.centerY + 1.1, z: st.centerZ },
        linkedAttackId: curBossAttackId,
        color: st.mirrorBoostTimer > 0 ? '#38f8c4' : '#fff3c4',
      });
    }
  }
  st.lastObservedBossAttackId = curBossAttackId;
  if (st.synergyTimer > 0) st.synergyTimer = Math.max(0, st.synergyTimer - safeDt);
  if (st.mirrorBoostTimer > 0) st.mirrorBoostTimer = Math.max(0, st.mirrorBoostTimer - safeDt);
  if (st.blinkWhipTimer > 0) st.blinkWhipTimer = Math.max(0, st.blinkWhipTimer - safeDt);
  const synergySpeedMult =
    st.mirrorBoostTimer > 0
      ? 1.32
      : st.synergyTimer > 0
        ? PRISM_HALOS_TUNING.synergySpeedMult
        : 1.0;

  // === INERTIAL ORBITAL SLINGSHOT ===
  // Center spring-follows Mercer so aggressive glides & Bandwidth Blinks whip the rings!
  const dxBoss = bp.x - st.centerX;
  const dzBoss = bp.z - st.centerZ;
  const ax =
    dxBoss * PRISM_HALOS_TUNING.springStiffness - st.centerVx * PRISM_HALOS_TUNING.springDamping;
  const az =
    dzBoss * PRISM_HALOS_TUNING.springStiffness - st.centerVz * PRISM_HALOS_TUNING.springDamping;
  st.centerVx += ax * safeDt;
  st.centerVz += az * safeDt;
  st.centerX += st.centerVx * safeDt;
  st.centerZ += st.centerVz * safeDt;
  st.centerY = lerp(st.centerY, bp.y || WORLD.BOSS_P2_HOVER_Y || 0.45, clamp(safeDt * 8, 0, 1));

  // Clamp maximum elastic lag so Blink whips cleanly without detaching across the map
  const lagX = st.centerX - bp.x;
  const lagZ = st.centerZ - bp.z;
  const lagDist = Math.hypot(lagX, lagZ);
  if (lagDist > PRISM_HALOS_TUNING.maxSlingshotLag) {
    const scale = PRISM_HALOS_TUNING.maxSlingshotLag / lagDist;
    st.centerX = bp.x + lagX * scale;
    st.centerZ = bp.z + lagZ * scale;
  }
  st.slingshotStretch = clamp(lagDist / PRISM_HALOS_TUNING.maxSlingshotLag, 0, 1);

  const target = ctx.target || null;
  const isOrbitPhase = st.phase === 'ACT1_TWIN' || st.phase === 'ACT2_RINGS';

  if (isOrbitPhase) {
    st.orbitElapsed += safeDt;

    // Transition Act I -> Act II at 2.4s
    if (st.phase === 'ACT1_TWIN' && st.orbitElapsed >= PRISM_HALOS_TUNING.act1Duration) {
      st.phase = 'ACT2_RINGS';
      st.innerRotOffset = st.act1RotOffset;
      st.outerRotOffset = st.act1RotOffset;
      if (typeof ctx.emitSfx === 'function') {
        ctx.emitSfx('p2_08_prism_halo_burst', {
          pos: { x: st.centerX, y: st.centerY + 1.1, z: st.centerZ },
          volume: 0.85,
          pitch: 1.16,
        });
      }
      if (typeof ctx.emitVfx === 'function') {
        ctx.emitVfx('prism_ring_bifurcate', {
          pos: { x: st.centerX, y: st.centerY + 1.1, z: st.centerZ },
          color: '#14e8ff',
        });
      }
      if (typeof ctx.addCameraTrauma === 'function') {
        ctx.addCameraTrauma(0.16, 1.2);
      }
    }

    // Transition Act II -> Act III (Aperture Collapse) at 6.6s
    if (st.phase === 'ACT2_RINGS' && st.orbitElapsed >= PRISM_HALOS_TUNING.act2EndTime) {
      enterApertureCollapse(st, ctx);
    }
  }

  // === UPDATE BLADES FOR ACT I & ACT II ===
  if (st.phase === 'ACT1_TWIN' || st.phase === 'ACT2_RINGS') {
    const tiltPhase = st.orbitElapsed * 1.4;
    st.planeTiltX = Math.sin(tiltPhase) * PRISM_HALOS_TUNING.act1TiltAmplitude;
    st.planeTiltZ = Math.cos(tiltPhase * 0.85) * PRISM_HALOS_TUNING.act1TiltAmplitude;

    if (st.phase === 'ACT1_TWIN') {
      const t1 = clamp(st.orbitElapsed / PRISM_HALOS_TUNING.act1Duration, 0, 1);
      st.act1RotOffset += PRISM_HALOS_TUNING.act1AngularSpeed * synergySpeedMult * safeDt;
      const curR =
        lerp(
          PRISM_HALOS_TUNING.act1StartRadius,
          PRISM_HALOS_TUNING.act1EndRadius,
          smoothstep(0, 1, t1)
        ) * st.overclockMult;
      st.innerRadius = curR;
      st.outerRadius = curR;

      for (let i = 0; i < st.blades.length; i++) {
        const b = st.blades[i];
        if (!b.alive) continue;
        b.state = 'ORBIT';
        b.prevX = b.x;
        b.prevZ = b.z;
        const pairBase = st.baseAngle + st.act1RotOffset + b.pairIdx * (TAU / 3);
        const offset = b.ring === 1 ? -PRISM_HALOS_TUNING.act1PairOffsetRad : 0;
        b.angle = wrapAngle(pairBase + offset);
        b.radius = curR;
        b.x = st.centerX + Math.sin(b.angle) * curR;
        b.z = st.centerZ + Math.cos(b.angle) * curR;
        // Subtle gyroscopic wave kept squarely inside employee waist-chest height
        const gyroY = Math.sin(b.angle + tiltPhase) * 0.28;
        b.y = PRISM_HALOS_TUNING.bladeOrbitHeight + gyroY;
        b.vx = (b.x - b.prevX) / safeDt;
        b.vz = (b.z - b.prevZ) / safeDt;
        b.spinRate = 18.0 * synergySpeedMult;
        b.spinAngle += b.spinRate * safeDt;
        b.tiltRoll = Math.cos(b.angle) * st.planeTiltZ;
        b.tiltPitch = Math.sin(b.angle) * st.planeTiltX;
        b.energy = st.synergyTimer > 0 ? 1.0 : 0.72;
      }
    } else {
      // ACT II: Counter-Rotating Concentric Breathing Rings
      const t2 = st.orbitElapsed - PRISM_HALOS_TUNING.act1Duration;
      const splitBlend = smoothstep(0, 0.55, t2);
      st.innerRotOffset += PRISM_HALOS_TUNING.innerAngularSpeed * synergySpeedMult * safeDt;
      st.outerRotOffset += PRISM_HALOS_TUNING.outerAngularSpeed * synergySpeedMult * safeDt;

      // Inner ring breathes cleanly 3.9m <-> 6.1m (polices greedy melee dives)
      const innerWave = 0.5 - 0.5 * Math.cos(t2 * PRISM_HALOS_TUNING.innerBreathFreq * Math.PI);
      st.innerRadius = lerp(
        PRISM_HALOS_TUNING.act1EndRadius,
        lerp(PRISM_HALOS_TUNING.innerMinRadius, PRISM_HALOS_TUNING.innerMaxRadius, innerWave),
        splitBlend
      );

      // Outer ring surges out to 12.2m, breathes in to 7.4m, and sweeps back out to cut off heals!
      const outerWave = 0.5 - 0.5 * Math.cos(t2 * PRISM_HALOS_TUNING.outerBreathFreq * Math.PI);
      const targetOuterR =
        lerp(PRISM_HALOS_TUNING.outerMinRadius, PRISM_HALOS_TUNING.outerMaxRadius, outerWave) *
        st.overclockMult;
      st.outerRadius = Math.min(
        PRISM_HALOS_TUNING.arenaWallRadius - 0.9,
        lerp(PRISM_HALOS_TUNING.act1EndRadius, targetOuterR, splitBlend)
      );

      for (let i = 0; i < st.blades.length; i++) {
        const b = st.blades[i];
        if (!b.alive) continue;
        b.state = 'ORBIT';
        b.prevX = b.x;
        b.prevZ = b.z;
        const isOuter = b.ring === 1;
        const r = isOuter ? st.outerRadius : st.innerRadius;
        const rot = isOuter ? st.outerRotOffset : st.innerRotOffset;
        const phaseShift = isOuter
          ? lerp(-PRISM_HALOS_TUNING.act1PairOffsetRad, Math.PI / 3, splitBlend)
          : 0;
        b.angle = wrapAngle(st.baseAngle + rot + b.pairIdx * (TAU / 3) + phaseShift);
        b.radius = r;

        // Clamp individual blade cleanly inside arena perimeter wall
        let bx = st.centerX + Math.sin(b.angle) * r;
        let bz = st.centerZ + Math.cos(b.angle) * r;
        const distFromOrigin = Math.hypot(bx, bz);
        const maxR = PRISM_HALOS_TUNING.arenaWallRadius - 0.65;
        if (distFromOrigin > maxR) {
          const clampScale = maxR / distFromOrigin;
          bx *= clampScale;
          bz *= clampScale;
        }
        b.x = bx;
        b.z = bz;
        b.y =
          PRISM_HALOS_TUNING.bladeOrbitHeight +
          (isOuter ? 0.14 * Math.sin(t2 * 3.0 + b.pairIdx) : -0.08 * Math.cos(t2 * 3.5 + b.pairIdx));
        b.vx = (b.x - b.prevX) / safeDt;
        b.vz = (b.z - b.prevZ) / safeDt;
        b.spinRate = (isOuter ? 22.0 : -24.0) * synergySpeedMult;
        b.spinAngle += b.spinRate * safeDt;
        b.tiltRoll = (isOuter ? 0.12 : -0.14) * Math.sin(b.angle);
        b.tiltPitch = (isOuter ? 0.1 : -0.1) * Math.cos(b.angle);
        b.energy = st.synergyTimer > 0 ? 1.0 : isOuter ? 0.9 : 0.8;
      }

      // === HARMONIC SCISSORS ALIGNMENT ARCS (INNER <-> OUTER BRIDGE) ===
      if (st.harmonicCooldown > 0) st.harmonicCooldown = Math.max(0, st.harmonicCooldown - safeDt);
      if (st.activeHarmonicArc) {
        st.activeHarmonicArc.remaining -= safeDt;
        if (st.activeHarmonicArc.remaining <= 0) {
          st.activeHarmonicArc = null;
        }
      }

      st.harmonicWarnPair = null;
      if (splitBlend > 0.7 && !st.activeHarmonicArc) {
        let bestDiff = PRISM_HALOS_TUNING.harmonicWarnAngle;
        let bestInner = null;
        let bestOuter = null;
        for (let i = 0; i < st.blades.length; i++) {
          const bi = st.blades[i];
          if (!bi.alive || bi.ring !== 0) continue;
          for (let j = 0; j < st.blades.length; j++) {
            const bo = st.blades[j];
            if (!bo.alive || bo.ring !== 1) continue;
            const d = Math.abs(shortestAngleDiff(bi.angle, bo.angle));
            if (d < bestDiff) {
              bestDiff = d;
              bestInner = bi;
              bestOuter = bo;
            }
          }
        }
        if (bestInner && bestOuter) {
          const warnT = 1 - bestDiff / PRISM_HALOS_TUNING.harmonicWarnAngle;
          st.harmonicWarnPair = {
            innerIdx: bestInner.id,
            outerIdx: bestOuter.id,
            intensity: clamp(warnT, 0, 1),
          };
          if (bestDiff <= PRISM_HALOS_TUNING.harmonicTriggerAngle && st.harmonicCooldown <= 0) {
            st.harmonicCooldown = PRISM_HALOS_TUNING.harmonicArcCooldown;
            st.activeHarmonicArc = {
              x1: bestInner.x,
              z1: bestInner.z,
              x2: bestOuter.x,
              z2: bestOuter.z,
              remaining: PRISM_HALOS_TUNING.harmonicArcDuration,
              hitDone: false,
            };
            if (typeof ctx.emitSfx === 'function') {
              ctx.emitSfx('p2_08_prism_halo', {
                pos: {
                  x: (bestInner.x + bestOuter.x) * 0.5,
                  y: PRISM_HALOS_TUNING.bladeOrbitHeight,
                  z: (bestInner.z + bestOuter.z) * 0.5,
                },
                volume: 0.55,
                pitch: 1.45,
              });
            }
          }
        }
      }

      // Check Harmonic Scissors Arc collision against target
      if (st.activeHarmonicArc && !st.activeHarmonicArc.hitDone && target && target.hp > 0) {
        const arc = st.activeHarmonicArc;
        const segDistSq = pointToSegmentDistSq2D(
          target.x,
          target.z,
          arc.x1,
          arc.z1,
          arc.x2,
          arc.z2
        );
        const hitR = PRISM_HALOS_TUNING.empHurtRadius + 0.42;
        if (segDistSq <= hitR * hitR && !target.isInvulnerable) {
          arc.hitDone = true;
          if (typeof ctx.spawnHitbox === 'function') {
            ctx.spawnHitbox({
              attackId: 'p2_prism_halos',
              shape: HITBOX_SHAPE.SPHERE,
              x: target.x,
              y: PRISM_HALOS_TUNING.bladeOrbitHeight,
              z: target.z,
              radius: 0.85,
              damage: PRISM_HALOS_TUNING.harmonicArcDamage,
              staminaDamage: PRISM_HALOS_TUNING.harmonicArcStamina,
              poiseDamage: PRISM_HALOS_TUNING.harmonicArcPoise,
              knockback: 2.8,
              damageType: DAMAGE_TYPE.SILICON_ENERGY,
              destroysProps: false,
              durationSec: 0.05,
            });
          }
        }
      }
    }

    // === ORBITAL CONTACT HIT CHECKS + SKILLED PARRY SHATTER + ARENA PROP CLEAVING ===
    if (st.sharedOrbitHitCooldown > 0) {
      st.sharedOrbitHitCooldown = Math.max(0, st.sharedOrbitHitCooldown - safeDt);
    }
    st.propWreckTimer -= safeDt;
    const doPropWreck = st.propWreckTimer <= 0;
    if (doPropWreck) st.propWreckTimer = PRISM_HALOS_TUNING.propWreckInterval;

    for (let i = 0; i < st.blades.length; i++) {
      const b = st.blades[i];
      if (!b.alive) continue;
      if (b.targetHitCooldown > 0) b.targetHitCooldown = Math.max(0, b.targetHitCooldown - safeDt);

      // Slice Penthouse furniture, monitors, and chairs along the sweeping outer arc!
      if (doPropWreck && b.radius >= 6.8 && typeof ctx.wreckPropsInRadius === 'function') {
        ctx.wreckPropsInRadius(b.x, b.z, PRISM_HALOS_TUNING.bladeRadius + 0.45, 1.0);
      }

      if (!target || target.hp <= 0 || b.targetHitCooldown > 0 || st.sharedOrbitHitCooldown > 0) continue;

      // Swept segment distance from prev -> current blade pos against employee hurtbox
      const hitDist = PRISM_HALOS_TUNING.bladeRadius + PRISM_HALOS_TUNING.empHurtRadius;
      const dSq = pointToSegmentDistSq2D(target.x, target.z, b.prevX, b.prevZ, b.x, b.z);
      if (dSq > hitDist * hitDist) continue;

      // FAIR COUNTERPLAY: Skilled employee Parry shatters THIS individual sawblade!
      if (target.isParrying) {
        triggerBladeShatter(st, b, ctx, true, 'parried');
        continue;
      }

      // Respect genuine soulslike roll i-frames!
      if (target.isInvulnerable) continue;

      b.targetHitCooldown = PRISM_HALOS_TUNING.bladeHitCooldownSec;
      st.sharedOrbitHitCooldown = PRISM_HALOS_TUNING.sharedOrbitHitCooldownSec;
      st.passiveOrbitHitsLanded++;

      // Anti-cheese scaling: passive run-away hits scale down after 2 hits (100% -> 70% -> 45%);
      // actively chaining other P2 attacks (Overclock Resonance) restores full pressure!
      const passiveScale =
        st.synergyTimer > 0 || st.mirrorBoostTimer > 0
          ? 1.0
          : st.passiveOrbitHitsLanded <= 2
            ? 1.0
            : st.passiveOrbitHitsLanded === 3
              ? 0.7
              : 0.45;
      const scaledOrbitDmg = Math.round(PRISM_HALOS_TUNING.orbitDamage * passiveScale);

      // Anti-heal bonus if outer ring catches a back-row flask sipper!
      if (target.isHealing && typeof ctx.shatterTargetFlask === 'function') {
        ctx.shatterTargetFlask(2.5);
      }

      if (typeof ctx.spawnHitbox === 'function') {
        ctx.spawnHitbox({
          attackId: 'p2_prism_halos',
          shape: HITBOX_SHAPE.SPHERE,
          x: b.x,
          y: b.y,
          z: b.z,
          radius: PRISM_HALOS_TUNING.bladeRadius + 0.15,
          damage: scaledOrbitDmg,
          staminaDamage: PRISM_HALOS_TUNING.orbitStaminaDamage,
          poiseDamage: PRISM_HALOS_TUNING.orbitPoiseDamage,
          knockback: PRISM_HALOS_TUNING.orbitKnockback,
          damageType: DAMAGE_TYPE.SILICON_ENERGY,
          destroysProps: true,
          durationSec: 0.05,
        });
      }
      if (typeof ctx.emitVfx === 'function') {
        ctx.emitVfx('prism_sawblade_slash', {
          pos: { x: target.x, y: b.y, z: target.z },
          dir: { x: b.vx, z: b.vz },
          ring: b.ring,
          color: b.ring === 0 ? '#14e8ff' : '#ffc845',
        });
      }
    }
  }

  // === ACT III: APERTURE COLLAPSE (LOCKED LASER SIGHTLINES + STAGGERED SALVO) ===
  if (st.phase === 'ACT3_COLLAPSE') {
    st.collapseElapsed += safeDt;
    let anyAlive = false;

    for (let i = 0; i < st.blades.length; i++) {
      const b = st.blades[i];
      if (!b.alive) continue;
      anyAlive = true;

      if (b.state === 'COLLAPSE_LOCK') {
        const timeUntilFire = b.fireDelaySec - st.collapseElapsed;
        b.spinRate = 38.0 + 18.0 * clamp(1 - timeUntilFire / 0.6, 0, 1);
        b.spinAngle += b.spinRate * safeDt;
        b.energy = 1.0;

        // Track target smoothly UNTIL collapseAimLockLeadSec (0.20s) before fire, then HARD-LOCK!
        if (!b.aimLocked && timeUntilFire > PRISM_HALOS_TUNING.collapseAimLockLeadSec && target) {
          const dx = target.x - b.x;
          const dz = target.z - b.z;
          const len = Math.hypot(dx, dz);
          if (len > 1e-4) {
            const wantX = dx / len;
            const wantZ = dz / len;
            const blend = clamp(safeDt * 12.0, 0, 1);
            let nx = lerp(b.aimDirX, wantX, blend);
            let nz = lerp(b.aimDirZ, wantZ, blend);
            const nLen = Math.hypot(nx, nz) || 1;
            b.aimDirX = nx / nLen;
            b.aimDirZ = nz / nLen;
            b.aimYaw = Math.atan2(b.aimDirX, b.aimDirZ);
          }
        } else if (!b.aimLocked) {
          // HARD-LOCK aim 0.20s before firing -> fair, readable dodge cue!
          b.aimLocked = true;
          if (!b.telegraphSpawned && typeof ctx.spawnTelegraph === 'function') {
            b.telegraphSpawned = true;
            ctx.spawnTelegraph({
              shape: TELEGRAPH_SHAPE.LINE,
              x: b.x,
              z: b.z,
              yaw: b.aimYaw,
              length: 22.0,
              width: PRISM_HALOS_TUNING.bladeRadius * 1.9,
              duration: PRISM_HALOS_TUNING.collapseAimLockLeadSec + 0.14,
              impactIn: PRISM_HALOS_TUNING.collapseAimLockLeadSec,
              color: '#ffc845',
            });
          }
        }

        // Launch blade along its locked sightline!
        if (timeUntilFire <= 0) {
          b.state = 'LAUNCHED';
          b.vx = b.aimDirX * PRISM_HALOS_TUNING.collapseSpeed;
          b.vz = b.aimDirZ * PRISM_HALOS_TUNING.collapseSpeed;
          b.flightElapsed = 0;

          if (typeof ctx.emitSfx === 'function') {
            ctx.emitSfx('p2_08_prism_halo_burst', {
              pos: { x: b.x, y: b.y, z: b.z },
              volume: 0.78,
              pitch: 1.0 + b.collapseOrder * 0.06,
            });
          }
          if (typeof ctx.addCameraTrauma === 'function') {
            ctx.addCameraTrauma(0.11, 0);
          }
          // Also mirror via engine spawnProjectile if engine tracks projectiles for UI/AI telemetry
          if (!b.projectileSpawned && typeof ctx.spawnProjectile === 'function') {
            b.projectileSpawned = true;
            ctx.spawnProjectile({
              attackId: 'p2_prism_halos',
              kind: 'prism_collapse_sawblade',
              owner: 'boss',
              x: b.x,
              y: b.y,
              z: b.z,
              vx: b.vx,
              vz: b.vz,
              radius: PRISM_HALOS_TUNING.bladeRadius,
              damage: PRISM_HALOS_TUNING.collapseDamage,
              staminaDamage: PRISM_HALOS_TUNING.collapseStaminaDamage,
              poiseDamage: PRISM_HALOS_TUNING.collapsePoiseDamage,
              knockback: PRISM_HALOS_TUNING.collapseKnockback,
              damageType: DAMAGE_TYPE.SILICON_ENERGY,
              lifetime: PRISM_HALOS_TUNING.collapseMaxFlightSec,
              destroysProps: true,
              visualTag: 'prism_sawblade_lance',
            });
          }
        }
      } else if (b.state === 'LAUNCHED') {
        b.flightElapsed += safeDt;
        b.prevX = b.x;
        b.prevZ = b.z;
        b.x += b.vx * safeDt;
        b.z += b.vz * safeDt;
        b.spinAngle += 46.0 * safeDt;

        // Slice props along the lance flight path
        if (typeof ctx.wreckPropsInRadius === 'function') {
          ctx.wreckPropsInRadius(b.x, b.z, PRISM_HALOS_TUNING.bladeRadius + 0.35, 1.0);
        }

        // Direct swept collision fallback (handles parry shatter + anti-heal flask shatter!)
        if (!b.hitDealtInCollapse && target && target.hp > 0) {
          const hitDist = PRISM_HALOS_TUNING.bladeRadius + PRISM_HALOS_TUNING.empHurtRadius;
          const dSq = pointToSegmentDistSq2D(target.x, target.z, b.prevX, b.prevZ, b.x, b.z);
          if (dSq <= hitDist * hitDist) {
            if (target.isParrying) {
              triggerBladeShatter(st, b, ctx, true, 'collapse_parried');
              continue;
            }
            if (!target.isInvulnerable) {
              b.hitDealtInCollapse = true;
              if (target.isHealing && typeof ctx.shatterTargetFlask === 'function') {
                ctx.shatterTargetFlask(3.5);
              }
              if (!b.projectileSpawned && typeof ctx.spawnHitbox === 'function') {
                ctx.spawnHitbox({
                  shape: HITBOX_SHAPE.SPHERE,
                  x: b.x,
                  y: b.y,
                  z: b.z,
                  radius: PRISM_HALOS_TUNING.bladeRadius + 0.2,
                  damage: PRISM_HALOS_TUNING.collapseDamage,
                  staminaDamage: PRISM_HALOS_TUNING.collapseStaminaDamage,
                  poiseDamage: PRISM_HALOS_TUNING.collapsePoiseDamage,
                  knockback: PRISM_HALOS_TUNING.collapseKnockback,
                  damageType: DAMAGE_TYPE.SILICON_ENERGY,
                  destroysProps: true,
                  durationSec: 0.05,
                });
              }
              triggerBladeShatter(st, b, ctx, false, 'target_impact');
              continue;
            }
          }
        }

        // Shatter dramatically on the Penthouse perimeter wall or max flight time!
        const distFromCenter = Math.hypot(b.x, b.z);
        if (
          distFromCenter >= PRISM_HALOS_TUNING.arenaWallRadius ||
          b.flightElapsed >= PRISM_HALOS_TUNING.collapseMaxFlightSec
        ) {
          triggerBladeShatter(st, b, ctx, false, 'wall_impact');
        }
      }
    }

    if (!anyAlive || st.totalElapsed >= PRISM_HALOS_TUNING.totalMaxDuration) {
      st.phase = 'DONE';
      st.done = true;
      activeHaloStateByBoss.delete(boss);
      return false;
    }
  }

  return !st.done;
}

// ============================================================================
// BROWSER-ONLY THREE.JS AAA VISUAL FACTORY (ZERO TOP-LEVEL THREE IMPORTS!)
// Total Draw Calls: 6 (~2,400 tris, 100% pre-allocated, ZERO per-frame GC!)
// ============================================================================

/**
 * Procedural 300mm Serrated Silicon Wafer Sawblade BufferGeometry.
 * 18 asymmetrical razor saw-teeth + chamfered beveled wafer disk + recessed collar.
 */
function buildSerratedWaferGeometry(THREE) {
  const teeth = 18;
  const subPerTooth = 2;
  const segs = teeth * subPerTooth; // 36 angular segments
  const rInner = 0.24;
  const rWafer = 0.66;
  const rTip = PRISM_HALOS_TUNING.bladeVisualRadius; // 0.88m
  const hHub = 0.048;
  const hWafer = 0.022;
  const hEdge = 0.004;

  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  // Ring definitions: [radiusFunc(idx), yTop, yBot, radialU]
  // Build top and bottom rings + beveled outer tooth wall
  function outerRadiusAt(k) {
    // Even index = sharp swept tip, odd index = root gullet
    return k % 2 === 0 ? rTip : rWafer;
  }

  function angleAt(k) {
    const toothIdx = Math.floor(k / 2);
    const base = (toothIdx / teeth) * TAU;
    // Skew tooth tip forward for an aggressive directional circular-saw profile
    return k % 2 === 0 ? base + (0.14 / teeth) * TAU : base + (0.62 / teeth) * TAU;
  }

  const ringCount = 3; // 0: inner hub edge, 1: wafer shoulder, 2: serrated tip/gullet
  const vertsPerSide = (segs + 1) * ringCount;

  // Build TOP (+Y) and BOTTOM (-Y) faces
  for (let side = 0; side < 2; side++) {
    const ySign = side === 0 ? 1 : -1;
    for (let rIdx = 0; rIdx < ringCount; rIdx++) {
      for (let k = 0; k <= segs; k++) {
        const ang = angleAt(k % segs);
        const r = rIdx === 0 ? rInner : rIdx === 1 ? rWafer : outerRadiusAt(k % segs);
        const y = (rIdx === 0 ? hHub : rIdx === 1 ? hWafer : hEdge) * ySign;
        const px = Math.cos(ang) * r;
        const pz = Math.sin(ang) * r;

        positions.push(px, y, pz);
        // Subtle beveled normal so specular catches the chamfered wafer ridges
        const slope = rIdx === 0 ? 0.12 : rIdx === 1 ? 0.22 : 0.35;
        const nx = Math.cos(ang) * slope;
        const nz = Math.sin(ang) * slope;
        const ny = ySign * Math.sqrt(Math.max(0.01, 1 - slope * slope));
        normals.push(nx, ny, nz);
        uvs.push(px / rTip * 0.5 + 0.5, pz / rTip * 0.5 + 0.5);
      }
    }

    const baseOffset = side * vertsPerSide;
    for (let rIdx = 0; rIdx < ringCount - 1; rIdx++) {
      for (let k = 0; k < segs; k++) {
        const a = baseOffset + rIdx * (segs + 1) + k;
        const b = a + 1;
        const c = a + (segs + 1);
        const d = c + 1;
        if (side === 0) {
          indices.push(a, c, b, b, c, d);
        } else {
          indices.push(a, b, c, b, d, c);
        }
      }
    }
  }

  // Stitch outer serrated rim wall (connect top outer ring to bottom outer ring)
  const rimStart = positions.length / 3;
  for (let k = 0; k <= segs; k++) {
    const ang = angleAt(k % segs);
    const r = outerRadiusAt(k % segs);
    const px = Math.cos(ang) * r;
    const pz = Math.sin(ang) * r;
    const nx = Math.cos(ang);
    const nz = Math.sin(ang);
    positions.push(px, hEdge, pz, px, -hEdge, pz);
    normals.push(nx, 0, nz, nx, 0, nz);
    uvs.push(k / segs, 1, k / segs, 0);
  }
  for (let k = 0; k < segs; k++) {
    const a = rimStart + k * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, b, c, b, d, c);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

/**
 * Custom GLSL Holographic Thin-Film Silicon Diffraction & Superheated Plasma Teeth Shader.
 */
function createSawbladeShaderMaterial(THREE) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: true,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uResonance: { value: 0 },
    },
    vertexShader: /* glsl */ `
      attribute vec4 aBladeMeta; // x: ringMode (0=cyan-emerald, 1=gold-emerald, 2=collapse-gold), y: energy, z: spinBlur, w: opacity
      varying vec3 vLocalPos;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec4 vMeta;

      void main() {
        vLocalPos = position;
        vMeta = aBladeMeta;
        mat4 instMat = instanceMatrix;
        vec4 worldPos = modelMatrix * instMat * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        mat3 normalMat = mat3(modelMatrix) * mat3(instMat);
        vWorldNormal = normalize(normalMat * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uResonance;
      varying vec3 vLocalPos;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec4 vMeta;

      void main() {
        float near = smoothstep(1.4, 3.4, distance(cameraPosition, vWorldPos)); // never a wall in front of the camera
        if (vMeta.w * near <= 0.02) discard;

        float r = length(vLocalPos.xz);
        float normR = clamp(r / 0.88, 0.0, 1.0);
        float ang = atan(vLocalPos.z, vLocalPos.x);

        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 N = normalize(vWorldNormal);
        float ndotv = abs(dot(N, V));
        float fresnel = pow(1.0 - ndotv, 2.4);

        // Photolithography rectangular silicon die-grid etched onto wafer face
        vec2 dieCoord = vLocalPos.xz * 14.0;
        vec2 dieF = abs(fract(dieCoord) - 0.5);
        float dieLine = smoothstep(0.45, 0.495, max(dieF.x, dieF.y));
        float subDie = smoothstep(0.43, 0.49, max(abs(fract(vLocalPos.xz * 28.0).x - 0.5), abs(fract(vLocalPos.xz * 28.0).y - 0.5)));

        // Radial wafer coolant vents (6 slots) + concentric lithography bus tracks
        float radialVent = smoothstep(0.94, 0.99, cos(ang * 6.0)) * smoothstep(0.32, 0.40, normR) * (1.0 - smoothstep(0.62, 0.68, normR));
        float ringTrace = smoothstep(0.018, 0.004, abs(normR - 0.52)) + smoothstep(0.022, 0.005, abs(normR - 0.73));

        // Thin-film rainbow silicon diffraction grating
        float diffPhase = ndotv * 7.5 + sin(ang * 6.0 + normR * 12.0) * 0.7 + uTime * 1.6;
        vec3 obsidianSilicon = vec3(0.045, 0.068, 0.092);
        vec3 waferGold = vec3(0.96, 0.76, 0.28);
        vec3 verdantEmerald = vec3(0.10, 1.0, 0.48);
        vec3 coolantCyan = vec3(0.08, 0.91, 1.0);
        vec3 plasmaWhiteGold = vec3(1.0, 0.95, 0.78);

        vec3 spectrum = mix(waferGold, verdantEmerald, 0.5 + 0.5 * sin(diffPhase));
        spectrum = mix(spectrum, coolantCyan, 0.35 + 0.35 * cos(diffPhase * 1.3));

        // Ring mode tint: 0 = Inner Cyan-Emerald, 1 = Outer Gold-Emerald, 2 = Collapse Molten White-Gold
        vec3 edgeColor = mix(coolantCyan, waferGold, clamp(vMeta.x, 0.0, 1.0));
        edgeColor = mix(edgeColor, verdantEmerald, 0.38);
        edgeColor = mix(edgeColor, mix(waferGold, plasmaWhiteGold, 0.45), smoothstep(1.02, 1.9, vMeta.x));
        edgeColor = mix(edgeColor, plasmaWhiteGold, uResonance * 0.6);

        // Wafer interior: dark silicon base + bright diffractive die grid
        vec3 col = obsidianSilicon;
        col += spectrum * (0.28 + 0.55 * fresnel) * (1.0 - smoothstep(0.72, 0.85, normR));
        col += edgeColor * (dieLine * 0.55 + subDie * 0.20 + ringTrace * 0.95 + radialVent * 1.1) * (0.65 + 0.35 * vMeta.y);

        // Superheated serrated cutting teeth (HDR > 1.4 triggers crisp selective UnrealBloomPass!)
        float toothBand = smoothstep(0.70, 0.94, normR);
        float spinShimmer = 0.92 + 0.08 * sin(ang * 18.0 - uTime * 9.0);
        float hdrEdge = toothBand * (1.20 + 0.85 * vMeta.y + 0.4 * uResonance) * spinShimmer;
        col += edgeColor * hdrEdge;

        // Inner copper-gold busbar shoulder glow
        float innerRim = smoothstep(0.35, 0.26, normR);
        col = mix(col, vec3(0.88, 0.48, 0.24) * 1.25, innerRim * 0.75);

        gl_FragColor = vec4(col, vMeta.w * near);
      }
    `,
  });
}

/**
 * Custom GLSL Diegetic Floor Azimuth Projection Compass Shader.
 * Clearly shows Act I safe corridors (68deg dark pockets) and Act II dual concentric breathing tracks!
 */
function createFloorCompassMaterial(THREE) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uMode: { value: 0 }, // 0=forge, 1=act1 twin-crescent, 2=act2 dual-rings, 3=collapse
      uInnerRadius: { value: 3.5 },
      uOuterRadius: { value: 4.5 },
      uMaxPlaneRadius: { value: 14.0 },
      uBaseAngle: { value: 0 },
      uInnerAngle: { value: 0 },
      uOuterAngle: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vWorldXZ;
      void main() {
        vWorldXZ = position.xz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      uniform float uMode;
      uniform float uInnerRadius;
      uniform float uOuterRadius;
      uniform float uMaxPlaneRadius;
      uniform float uBaseAngle;
      uniform float uInnerAngle;
      uniform float uOuterAngle;
      varying vec2 vWorldXZ;

      const float TAU = 6.28318530718;

      void main() {
        if (uOpacity <= 0.01) discard;
        float r = length(vWorldXZ);
        if (r > uMaxPlaneRadius) discard;

        // Match game yaw convention: x = sin(ang), z = cos(ang) -> ang = atan(x, z)
        float ang = atan(vWorldXZ.x, vWorldXZ.y);
        vec3 col = vec3(0.0);
        float alpha = 0.0;

        vec3 emerald = vec3(0.10, 1.0, 0.48);
        vec3 cyan = vec3(0.08, 0.90, 1.0);
        vec3 gold = vec3(1.0, 0.78, 0.27);

        // Hexagonal center compass reticle (subtle silicon geometry)
        float hexAng = mod(ang + TAU, TAU / 6.0) - TAU / 12.0;
        float hexR = r * cos(hexAng);
        float hexRing = smoothstep(0.11, 0.02, abs(hexR - 2.1));
        col += emerald * hexRing * 0.25;
        alpha += hexRing * 0.22;

        if (uMode < 1.5) {
          // Forge & Act I: Highlight the 3 Twin-Blade Arcs vs 3 dim readable safe corridors!
          float band = smoothstep(0.55, 0.08, abs(r - uInnerRadius));
          float fineLine = smoothstep(0.09, 0.015, abs(r - uInnerRadius));
          float relAng = mod(ang - uBaseAngle + TAU * 4.0, TAU / 3.0);
          // Safe corridor lies between 0..68 deg? Blade pair sits at [0, -52 deg] -> mod 120: [68..120 deg]
          float inBladeArc = smoothstep(1.12, 1.24, relAng) + smoothstep(0.12, 0.0, relAng);
          float chevron = 0.75 + 0.25 * sin(relAng * 18.0 - uTime * 7.0);
          vec3 arcCol = mix(emerald, gold, inBladeArc * 0.65);
          col += arcCol * (fineLine * 0.95 + band * inBladeArc * 0.45 * chevron);
          alpha += fineLine * 0.70 + band * inBladeArc * 0.36;
        } else if (uMode < 2.5) {
          // Act II: Counter-rotating dual dashed orbital rings (Cyan Inner + Gold Outer)
          float innerRing = smoothstep(0.12, 0.02, abs(r - uInnerRadius));
          float innerDash = smoothstep(0.15, 0.35, sin((ang - uInnerAngle) * 12.0));
          float outerRing = smoothstep(0.16, 0.025, abs(r - uOuterRadius));
          float outerDash = smoothstep(0.10, 0.35, sin((ang - uOuterAngle) * 18.0));
          float innerGlow = smoothstep(0.45, 0.05, abs(r - uInnerRadius)) * 0.22;
          float outerGlow = smoothstep(0.55, 0.05, abs(r - uOuterRadius)) * 0.22;
          col += cyan * (innerRing * (0.45 + 0.55 * innerDash) + innerGlow);
          col += gold * (outerRing * (0.45 + 0.55 * outerDash) + outerGlow);
          alpha += innerRing * 0.72 + outerRing * 0.72 + innerGlow + outerGlow;
        } else {
          // Act III: Aperture Collapse golden containment flash
          float ring = smoothstep(0.18, 0.02, abs(r - uOuterRadius));
          float pulse = 0.9 + 0.1 * sin(uTime * 5.0);
          col += gold * ring * 1.2 * pulse;
          alpha += ring * 0.65 * pulse;
        }

        alpha = clamp(alpha * uOpacity, 0.0, 0.92);
        gl_FragColor = vec4(col * uOpacity, alpha);
      }
    `,
  });
}

/**
 * Custom GLSL Serrated Energy Ribbon Trail Shader (all 6 blade wakes in 1 single draw call!).
 */
function createRibbonTrailMaterial(THREE) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aAlpha;
      varying vec2 vUv;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vUv = uv;
        vColor = aColor;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vAlpha = aAlpha * smoothstep(1.6, 4.5, length(mv.xyz));
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        if (vAlpha <= 0.01) discard;
        // Longitudinal fade from crisp bright head (u=0) to ionized wisp (u=1)
        float headFade = pow(1.0 - vUv.x, 1.75);
        // Serrated saw-tooth transverse energy streaks!
        float edgeMask = 1.0 - abs(vUv.y * 2.0 - 1.0);
        float core = pow(clamp(edgeMask, 0.0, 1.0), 1.4);
        float serration = 0.75 + 0.25 * sin(vUv.x * 36.0 - uTime * 10.0);
        float a = headFade * core * vAlpha * serration;
        gl_FragColor = vec4(vColor * (1.25 + 0.55 * headFade), a * 0.78);
      }
    `,
  });
}

/**
 * Crossed-plane (Horizontal + Vertical X-Cross) unit laser beam geometry extending along +Z [0..1].
 * Looks thick, crisp, and volumetric from BOTH low behind-boss camera and overhead broadcast cam!
 */
function buildCrossedBeamGeometry(THREE) {
  const positions = new Float32Array([
    // Horizontal quad (XZ plane, width along X [-0.5..0.5], length along Z [0..1])
    -0.5, 0, 0,   0.5, 0, 0,   -0.5, 0, 1,   0.5, 0, 1,
    // Vertical quad (YZ plane, height along Y [-0.5..0.5], length along Z [0..1])
    0, -0.5, 0,   0, 0.5, 0,   0, -0.5, 1,   0, 0.5, 1,
  ]);
  const uvs = new Float32Array([
    0, 0,  1, 0,  0, 1,  1, 1,
    0, 0,  1, 0,  0, 1,  1, 1,
  ]);
  const indices = [
    0, 2, 1,  1, 2, 3,
    4, 6, 5,  5, 6, 7,
  ];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

/**
 * Custom GLSL Volumetric Core + Halo Laser Beam Material (InstancedMesh color compatible).
 */
function createLaserBeamMaterial(THREE) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vInstColor;
      void main() {
        vUv = uv;
        #ifdef USE_INSTANCING_COLOR
          vInstColor = instanceColor;
        #else
          vInstColor = vec3(0.10, 1.0, 0.48);
        #endif
        vec4 worldPos = modelMatrix * instanceMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vInstColor;
      void main() {
        // Transverse core-to-halo falloff (u=0.5 is blazing hot center)
        float distFromCore = abs(vUv.x * 2.0 - 1.0);
        float core = pow(clamp(1.0 - distFromCore, 0.0, 1.0), 3.2);
        float halo = pow(clamp(1.0 - distFromCore, 0.0, 1.0), 1.35) * 0.55;
        // High-speed optical pulse travelling down length vUv.y
        float pulse = 0.88 + 0.12 * sin(vUv.y * 28.0 - uTime * 12.0);
        float endFade = smoothstep(0.0, 0.03, vUv.y) * (1.0 - smoothstep(0.92, 1.0, vUv.y));
        vec3 col = mix(vInstColor, vec3(1.0, 0.94, 0.70), core * 0.5) * (core * 1.7 + halo) * pulse;
        float alpha = clamp((core + halo) * endFade * 0.92, 0.0, 1.0);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/**
 * Custom GLSL Master Forge Wafer Shader showing 6 glowing laser-split cut lines during windup!
 */
function createForgeWaferMaterial(THREE) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uOpacity: { value: 0 },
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
      uniform float uProgress;
      uniform float uOpacity;
      varying vec3 vLocal;
      void main() {
        if (uOpacity <= 0.01) discard;
        float r = length(vLocal.xz) / 1.15;
        float ang = atan(vLocal.z, vLocal.x);
        // Die-grid micro-lines
        vec2 g = abs(fract(vLocal.xz * 8.0) - 0.5);
        float die = smoothstep(0.42, 0.49, max(g.x, g.y));
        // 6 radial photolithography split seams carving the wafer apart!
        float cutSeam = smoothstep(0.955, 0.996, abs(cos(ang * 3.0)));
        float outerRim = smoothstep(0.84, 0.98, r);
        vec3 gold = vec3(1.0, 0.78, 0.27);
        vec3 emerald = vec3(0.10, 1.0, 0.48);
        vec3 whiteHot = vec3(1.0, 0.97, 0.85);
        vec3 col = mix(gold, emerald, 0.35 + 0.35 * sin(r * 14.0 - uTime * 8.0)) * (0.45 + die * 0.65 + outerRim * 1.4);
        col += mix(emerald, whiteHot, uProgress) * cutSeam * (1.2 + uProgress * 1.8);
        gl_FragColor = vec4(col * uOpacity, clamp((0.55 + outerRim * 0.45 + cutSeam * 0.6) * uOpacity, 0.0, 1.0));
      }
    `,
  });
}

// Per-scene WeakMap guarantees idempotent visual mounting (ZERO duplicate draw calls when
// src/main.js calls both vfx.registerAttackRegistry AND p2Registry.createVisualControllers!)
const visualsByScene = new WeakMap();

/**
 * Create the complete browser-only Three.js visual rig for Prism-Core Orbital Sawblades.
 * Receives `THREE` as argument (ZERO top-level `three` imports!).
 */
function createPrismHalosVisuals(THREE, ctx) {
  const sceneKey = ctx?.scene || ctx?.rootGroup || ctx || null;
  if (sceneKey && typeof sceneKey === 'object') {
    const existing = visualsByScene.get(sceneKey);
    if (existing && !existing._disposed) {
      if (ctx && typeof ctx === 'object') ctx.__prismHalosRig = existing;
      if (ctx?.bossModel && !existing._bossModel) existing._bossModel = ctx.bossModel;
      return existing;
    }
  }
  const parentContainer = ctx?.rootGroup || ctx?.scene || ctx;
  const sharedVfx = ctx?.vfx || null;
  const root = new THREE.Group();
  root.name = 'p2_prism_halos_vfx';
  root.frustumCulled = false;

  // 1. 6 Serrated Silicon Wafer Sawblades (1 InstancedMesh draw call)
  const bladeGeo = buildSerratedWaferGeometry(THREE);
  const bladeMetaArr = new Float32Array(PRISM_HALOS_TUNING.bladeCount * 4);
  const bladeMetaAttr = new THREE.InstancedBufferAttribute(bladeMetaArr, 4);
  bladeGeo.setAttribute('aBladeMeta', bladeMetaAttr);
  const bladeMat = createSawbladeShaderMaterial(THREE);
  const bladeMesh = new THREE.InstancedMesh(bladeGeo, bladeMat, PRISM_HALOS_TUNING.bladeCount);
  bladeMesh.frustumCulled = false;
  bladeMesh.count = PRISM_HALOS_TUNING.bladeCount;
  root.add(bladeMesh);

  // 2. 6 Copper-Busbar Center Hubs + Glowing Plasma Core Irises (1 InstancedMesh draw call)
  const hubGeo = new THREE.CylinderGeometry(0.22, 0.25, 0.14, 6);
  const hubMat = new THREE.MeshStandardMaterial({
    color: 0xd87a3c,
    metalness: 0.92,
    roughness: 0.24,
    emissive: 0x1aff7a,
    emissiveIntensity: 0.95,
  });
  const hubMesh = new THREE.InstancedMesh(hubGeo, hubMat, PRISM_HALOS_TUNING.bladeCount);
  hubMesh.frustumCulled = false;
  root.add(hubMesh);

  // 3. Windup Master Forge Wafer (custom GLSL holographic wafer carved by 6 laser seams!)
  const forgeWaferGeo = new THREE.CylinderGeometry(1.15, 1.15, 0.05, 24);
  const forgeWaferMat = createForgeWaferMaterial(THREE);
  const forgeWaferMesh = new THREE.Mesh(forgeWaferGeo, forgeWaferMat);
  forgeWaferMesh.visible = false;
  root.add(forgeWaferMesh);

  // 4. Diegetic Floor Azimuth Compass Projection Disc (1 draw call)
  const floorPlaneRadius = 14.2;
  const floorGeo = new THREE.PlaneGeometry(floorPlaneRadius * 2, floorPlaneRadius * 2);
  floorGeo.rotateX(-Math.PI / 2);
  const floorMat = createFloorCompassMaterial(THREE);
  floorMat.uniforms.uMaxPlaneRadius.value = floorPlaneRadius;
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.position.y = 0.04;
  floorMesh.frustumCulled = false;
  floorMesh.visible = false;
  root.add(floorMesh);

  // 5. Dynamic 6-Blade Sweeping Curved Ribbon Trails (28 samples = ~50deg sweeping comet wake, 1 draw call!)
  const TRAIL_SAMPLES = 28;
  const BLADE_N = PRISM_HALOS_TUNING.bladeCount;
  const totalVerts = BLADE_N * TRAIL_SAMPLES * 2;
  const trailPositions = new Float32Array(totalVerts * 3);
  const trailUvs = new Float32Array(totalVerts * 2);
  const trailColors = new Float32Array(totalVerts * 3);
  const trailAlphas = new Float32Array(totalVerts);
  const trailIndices = [];
  for (let b = 0; b < BLADE_N; b++) {
    const baseV = b * TRAIL_SAMPLES * 2;
    for (let s = 0; s < TRAIL_SAMPLES; s++) {
      const u = s / (TRAIL_SAMPLES - 1);
      const vi = baseV + s * 2;
      trailUvs[vi * 2] = u;
      trailUvs[vi * 2 + 1] = 0;
      trailUvs[(vi + 1) * 2] = u;
      trailUvs[(vi + 1) * 2 + 1] = 1;
      if (s < TRAIL_SAMPLES - 1) {
        const a = vi;
        const c = vi + 1;
        const d = vi + 2;
        const e = vi + 3;
        trailIndices.push(a, c, d, c, e, d);
      }
    }
  }
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
  trailGeo.setAttribute('uv', new THREE.BufferAttribute(trailUvs, 2));
  trailGeo.setAttribute('aColor', new THREE.BufferAttribute(trailColors, 3));
  trailGeo.setAttribute('aAlpha', new THREE.BufferAttribute(trailAlphas, 1));
  trailGeo.setIndex(trailIndices);
  const trailMat = createRibbonTrailMaterial(THREE);
  const trailMesh = new THREE.Mesh(trailGeo, trailMat);
  trailMesh.frustumCulled = false;
  root.add(trailMesh);

  // Pre-allocated ring buffer of world positions per blade
  const trailHistory = [];
  for (let b = 0; b < BLADE_N; b++) {
    const pts = [];
    for (let s = 0; s < TRAIL_SAMPLES; s++) {
      pts.push({ x: 0, y: -50, z: 0, valid: false });
    }
    trailHistory.push(pts);
  }

  // 6. Volumetric Crossed-Plane Additive Laser Beams (Forge Cutters + Crescent Bridges + Harmonic Arc + Collapse Sightlines)
  // Max 8 beams in 1 single InstancedMesh draw call!
  const MAX_BEAMS = 8;
  const beamGeo = buildCrossedBeamGeometry(THREE);
  const beamMat = createLaserBeamMaterial(THREE);
  const beamMesh = new THREE.InstancedMesh(beamGeo, beamMat, MAX_BEAMS);
  beamMesh.frustumCulled = false;
  const beamInstanceColors = [];
  for (let i = 0; i < MAX_BEAMS; i++) {
    beamInstanceColors.push(new THREE.Color(0x1aff7a));
    beamMesh.setColorAt(i, beamInstanceColors[i]);
  }
  root.add(beamMesh);

  // 7. Pooled 72-Shard Iridescent Prism Shatter Particles (1 InstancedMesh draw call, ZERO GC!)
  const MAX_SHARDS = 72;
  const shardGeo = new THREE.OctahedronGeometry(0.14, 0);
  shardGeo.scale(1.6, 0.25, 0.9);
  const shardMat = new THREE.MeshStandardMaterial({
    color: 0xffc845,
    emissive: 0x1aff7a,
    emissiveIntensity: 1.4,
    metalness: 0.9,
    roughness: 0.15,
    transparent: true,
    opacity: 0.95,
  });
  const shardMesh = new THREE.InstancedMesh(shardGeo, shardMat, MAX_SHARDS);
  shardMesh.frustumCulled = false;
  const shards = [];
  for (let i = 0; i < MAX_SHARDS; i++) {
    shards.push({
      active: false,
      x: 0,
      y: -50,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      rx: 0,
      ry: 0,
      rz: 0,
      vrx: 0,
      vry: 0,
      vrz: 0,
      age: 0,
      life: 0.8,
      scale: 1,
    });
    shardMesh.setColorAt(i, new THREE.Color(0xffc845));
  }
  root.add(shardMesh);

  if (parentContainer && typeof parentContainer.add === 'function') {
    parentContainer.add(root);
  }

  // Pre-allocated scratch math objects (ZERO per-frame GC!)
  const tmpMat = new THREE.Matrix4();
  const tmpPos = new THREE.Vector3();
  const tmpTipPos = new THREE.Vector3();
  const tmpQuat = new THREE.Quaternion();
  const tmpEuler = new THREE.Euler(0, 0, 0, 'YXZ');
  const tmpScale = new THREE.Vector3(1, 1, 1);
  const hideMat = new THREE.Matrix4().makeScale(0, 0, 0);
  const tmpColor = new THREE.Color();

  // Deterministic visual shard RNG
  let vfxSeed = 0x51a7f3;
  function nextVfxRand() {
    vfxSeed = (vfxSeed * 1664525 + 1013904223) >>> 0;
    return vfxSeed / 4294967296;
  }

  let shardCursor = 0;
  function spawnShardBurst(x, y, z, colorMode, count) {
    const cHex = colorMode === 2 ? 0xfff3c4 : colorMode === 0 ? 0x14e8ff : 0xffc845;
    tmpColor.setHex(cHex);
    for (let k = 0; k < count; k++) {
      const sh = shards[shardCursor];
      shardCursor = (shardCursor + 1) % MAX_SHARDS;
      const a = nextVfxRand() * TAU;
      const spd = 4.5 + nextVfxRand() * 9.5;
      sh.active = true;
      sh.x = x + (nextVfxRand() - 0.5) * 0.35;
      sh.y = y + (nextVfxRand() - 0.5) * 0.25;
      sh.z = z + (nextVfxRand() - 0.5) * 0.35;
      sh.vx = Math.cos(a) * spd;
      sh.vy = 2.8 + nextVfxRand() * 5.2;
      sh.vz = Math.sin(a) * spd;
      sh.rx = nextVfxRand() * TAU;
      sh.ry = nextVfxRand() * TAU;
      sh.rz = nextVfxRand() * TAU;
      sh.vrx = (nextVfxRand() - 0.5) * 20;
      sh.vry = (nextVfxRand() - 0.5) * 20;
      sh.vrz = (nextVfxRand() - 0.5) * 20;
      sh.age = 0;
      sh.life = 0.65 + nextVfxRand() * 0.55;
      sh.scale = 0.7 + nextVfxRand() * 0.9;
      shardMesh.setColorAt(shardCursor === 0 ? MAX_SHARDS - 1 : shardCursor - 1, tmpColor);
    }
    if (shardMesh.instanceColor) shardMesh.instanceColor.needsUpdate = true;
  }

  // Everything that would switch follows its goal within a few pictures and fades over many
  const soft = {
    dt: 1 / 60,
    floor: 0,
    mode: 0.5,
    res: 0,
    forge: 0,
    waferTurn: 0,
    lock: new Float32Array(BLADE_N),
    lockPose: Array.from({ length: BLADE_N }, () => ({ x: 0, y: 0, z: 0, yaw: 0 })),
    ring: new Float32Array(BLADE_N).fill(0.65),
    trail: new Float32Array(BLADE_N * 4).fill(0.5),
    arc: 0,
    arcPose: { x: 0, z: 0, yaw: 0, len: 1 },
    warn: 0,
    warnPose: { x: 0, z: 0, yaw: 0, len: 1 },
    bridge: 0,
    ending: 0,
  };
  const softGold = new THREE.Color(0xffc845);
  const toward = (now, goal, up = 14, down = 9) => now + (goal - now) * (1 - Math.exp(-soft.dt * (goal > now ? up : down)));

  let lastInstanceId = -1;
  let lastVisualPhase = null;
  let visualClock = 0;

  function resetTrails() {
    for (let b = 0; b < BLADE_N; b++) {
      for (let s = 0; s < TRAIL_SAMPLES; s++) {
        trailHistory[b][s].valid = false;
      }
    }
    trailAlphas.fill(0);
    trailGeo.attributes.aAlpha.needsUpdate = true;
  }

  /** Shrinks what an instanced mesh shows; lines keep their length and only get thinner. */
  function fadeInstances(mesh, count, k, keepLength) {
    for (let i = 0; i < count; i++) {
      mesh.getMatrixAt(i, tmpMat);
      const e = tmpMat.elements;
      for (let c = 0; c < (keepLength ? 7 : 11); c++) if (c % 4 !== 3) e[c] *= k;
      mesh.setMatrixAt(i, tmpMat);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  function hideAll() {
    for (let i = 0; i < BLADE_N; i++) {
      bladeMesh.setMatrixAt(i, hideMat);
      hubMesh.setMatrixAt(i, hideMat);
      bladeMetaArr[i * 4 + 3] = 0;
    }
    bladeMesh.instanceMatrix.needsUpdate = true;
    hubMesh.instanceMatrix.needsUpdate = true;
    bladeMetaAttr.needsUpdate = true;
    for (let i = 0; i < MAX_BEAMS; i++) {
      beamMesh.setMatrixAt(i, hideMat);
    }
    beamMesh.instanceMatrix.needsUpdate = true;
    forgeWaferMesh.visible = false;
    floorMesh.visible = false;
    root.visible = false;
    resetTrails();
  }

  hideAll();

  const rig = {
    root,
    _disposed: false,
    _bossModel: ctx?.bossModel || null,
    update(bossState, dt, simState = null, pluginCtx = null) {
      if (rig._disposed) return;
      // Tolerate both update(bossState, dt, simState, ctx) AND update(dt, state) calling conventions!
      if (typeof bossState === 'number') {
        const tmpDt = bossState;
        const maybeState = dt;
        dt = tmpDt;
        simState = maybeState && typeof maybeState === 'object' ? maybeState : simState;
        bossState = maybeState?.boss || maybeState?.sim?.boss || maybeState || null;
      }
      const safeDt = clamp(Number(dt) || FIXED_DT, 0.001, 0.05);
      visualClock += safeDt;
      soft.dt = safeDt;
      const vfx = pluginCtx?.vfx || sharedVfx;

      // Mark our custom hazards & collapse lances handled so generic VFX spheres don't double-render
      const markHandled = pluginCtx?.markEntityHandled || ctx?.markEntityHandled;
      if (typeof markHandled === 'function' && simState) {
        if (Array.isArray(simState.hazards)) {
          for (let i = 0; i < simState.hazards.length; i++) {
            const h = simState.hazards[i];
            if (h && (h.kind === 'p2_prism_halos_astrolabe' || h.visualTag === 'p2_prism_halos') && h.id) {
              markHandled(h.id);
            }
          }
        }
        if (Array.isArray(simState.projectiles)) {
          for (let i = 0; i < simState.projectiles.length; i++) {
            const p = simState.projectiles[i];
            if (p && (p.kind === 'prism_collapse_sawblade' || p.visualTag === 'prism_sawblade_lance') && p.id) {
              markHandled(p.id);
            }
          }
        }
      }

      // Update pooled prism shatter shards even after orbit ends!
      let anyShardActive = false;
      for (let i = 0; i < MAX_SHARDS; i++) {
        const sh = shards[i];
        if (!sh.active) {
          shardMesh.setMatrixAt(i, hideMat);
          continue;
        }
        sh.age += safeDt;
        if (sh.age >= sh.life) {
          sh.active = false;
          shardMesh.setMatrixAt(i, hideMat);
          continue;
        }
        anyShardActive = true;
        sh.vy -= 18.0 * safeDt;
        sh.x += sh.vx * safeDt;
        sh.y += sh.vy * safeDt;
        sh.z += sh.vz * safeDt;
        if (sh.y < 0.06) {
          sh.y = 0.06;
          sh.vy = Math.abs(sh.vy) * 0.42;
          sh.vx *= 0.72;
          sh.vz *= 0.72;
        }
        sh.rx += sh.vrx * safeDt;
        sh.ry += sh.vry * safeDt;
        sh.rz += sh.vrz * safeDt;
        const fade = 1 - smoothstep(0.6, 1.0, sh.age / sh.life);
        tmpPos.set(sh.x, sh.y, sh.z);
        tmpEuler.set(sh.rx, sh.ry, sh.rz);
        tmpQuat.setFromEuler(tmpEuler);
        tmpScale.setScalar(sh.scale * fade);
        tmpMat.compose(tmpPos, tmpQuat, tmpScale);
        shardMesh.setMatrixAt(i, tmpMat);
      }
      shardMesh.instanceMatrix.needsUpdate = true;

      const st = findRunningHalos(simState, bossState);
      if (!st || st.done) {
        if (lastInstanceId !== -1) {
          // Over: blades, lines and wakes shrink and fade away, nothing is simply gone
          soft.ending += safeDt;
          fadeInstances(bladeMesh, BLADE_N, Math.exp(-safeDt * 14), false);
          fadeInstances(hubMesh, BLADE_N, Math.exp(-safeDt * 14), false);
          fadeInstances(beamMesh, MAX_BEAMS, Math.exp(-safeDt * 14), true);
          soft.floor = toward(soft.floor, 0);
          floorMat.uniforms.uOpacity.value = soft.floor;
          soft.forge = toward(soft.forge, 0);
          forgeWaferMat.uniforms.uOpacity.value = soft.forge;
          const out = Math.exp(-safeDt * 10);
          for (let k = 0; k < trailAlphas.length; k++) trailAlphas[k] *= out;
          trailGeo.attributes.aAlpha.needsUpdate = true;
          if (soft.ending > 0.4) {
            hideAll();
            lastInstanceId = -1;
            lastVisualPhase = null;
            soft.ending = soft.floor = soft.forge = soft.res = soft.arc = soft.warn = soft.bridge = 0;
            soft.lock.fill(0);
          }
        }
        root.visible = anyShardActive || lastInstanceId !== -1;
        return;
      }
      soft.ending = 0;

      root.visible = true;
      if (st.instanceId !== lastInstanceId) {
        resetTrails();
        lastInstanceId = st.instanceId;
        lastVisualPhase = null;
      }

      // Trigger high-craft dynamic lighting & shockwaves on phase transitions via @16 VFX lib!
      if (st.phase !== lastVisualPhase) {
        lastVisualPhase = st.phase;
        if (vfx) {
          const pCenter = { x: st.centerX, y: st.centerY + 1.0, z: st.centerZ };
          if (st.phase === 'ACT1_TWIN') {
            if (typeof vfx.spawnFlashLight === 'function') vfx.spawnFlashLight(pCenter, 0x1aff7a, 8, 0.45);
            if (typeof vfx.spawnShockwave === 'function') {
              vfx.spawnShockwave({ pos: { x: st.centerX, y: 0.12, z: st.centerZ }, startRadius: 1.2, endRadius: 5.5, duration: 0.42, color: 0x1aff7a, coreColor: 0xffc845 });
            }
          } else if (st.phase === 'ACT2_RINGS') {
            if (typeof vfx.spawnFlashLight === 'function') vfx.spawnFlashLight(pCenter, 0x14e8ff, 7, 0.42);
            if (typeof vfx.spawnShockwave === 'function') {
              vfx.spawnShockwave({ pos: { x: st.centerX, y: 0.14, z: st.centerZ }, startRadius: 3.5, endRadius: 10.5, duration: 0.5, color: 0x14e8ff, coreColor: 0xffc845 });
            }
          } else if (st.phase === 'ACT3_COLLAPSE') {
            if (typeof vfx.spawnFlashLight === 'function') vfx.spawnFlashLight(pCenter, 0xffc845, 10.5, 0.55);
          }
        }
      }

      // Reactive P2 Silicon Seraph wing formation sync (@22 model-p2.js)
      const p2Model = simState?.bossModelP2 || pluginCtx?.bossModel || rig._bossModel || null;
      if (p2Model) {
        if (st.phase === 'FORGING') {
          if (typeof p2Model.setWingFormation === 'function') p2Model.setWingFormation('hex_halo', 0.9);
          if (typeof p2Model.setFanSpeed === 'function') p2Model.setFanSpeed(2.2 + st.forgeProgress * 3.6);
          if (typeof p2Model.setCoreCharge === 'function') p2Model.setCoreCharge(0.5 + st.forgeProgress * 0.95);
          if (typeof p2Model.setTelegraph === 'function') p2Model.setTelegraph(0.7 + st.forgeProgress * 0.7, 0x1aff7a);
        } else if (st.phase === 'ACT3_COLLAPSE' && st.collapseElapsed < 0.55) {
          if (typeof p2Model.setCoreCharge === 'function') p2Model.setCoreCharge(1.2);
          if (typeof p2Model.setTelegraph === 'function') p2Model.setTelegraph(1.1, 0xffc845);
        }
      }

      // Consume any newly queued blade shatter bursts (+ dynamic floor lights & scorch decals!)
      for (let i = 0; i < st.shatterEvents.length; i++) {
        const ev = st.shatterEvents[i];
        if (!ev.consumed) {
          ev.consumed = true;
          spawnShardBurst(ev.x, ev.y, ev.z, ev.colorMode, ev.isParry ? 18 : 12);
          if (vfx) {
            const cHex = ev.isParry ? 0xfff3c4 : ev.colorMode === 0 ? 0x14e8ff : 0xffc845;
            if (typeof vfx.spawnFlashLight === 'function') {
              vfx.spawnFlashLight({ x: ev.x, y: ev.y, z: ev.z }, cHex, ev.isParry ? 9 : 6, 0.38);
            }
            if (typeof vfx.spawnImpactFlare === 'function') {
              vfx.spawnImpactFlare({ x: ev.x, y: ev.y, z: ev.z }, { color: cHex, scale: ev.isParry ? 2.1 : 1.3 });
            }
            if (!ev.isParry && typeof vfx.spawnDecal === 'function') {
              vfx.spawnDecal({ pos: { x: ev.x, y: 0.03, z: ev.z }, type: 'scorch', radius: 1.25, duration: 14, color: cHex });
            }
          }
        }
      }

      const resonance = (soft.res = toward(
        soft.res,
        Math.max(
          clamp(st.synergyTimer / PRISM_HALOS_TUNING.synergyBoostDuration, 0, 1),
          clamp((st.mirrorBoostTimer || 0) / 1.45, 0, 1)
        ),
        10,
        6
      ));
      bladeMat.uniforms.uTime.value = visualClock;
      bladeMat.uniforms.uResonance.value = resonance;
      trailMat.uniforms.uTime.value = visualClock;
      beamMat.uniforms.uTime.value = visualClock;

      // Update Windup Master Forge Wafer (custom GLSL laser-carved 300mm wafer!)
      if (st.phase === 'FORGING') {
        const p = clamp(st.forgeProgress, 0, 1);
        soft.waferTurn = (soft.waferTurn + (6 + 8 * p) * safeDt) % (Math.PI * 2);
        soft.forge = toward(soft.forge, (1 - smoothstep(0.78, 1.0, p)) * 0.92);
        forgeWaferMesh.visible = true;
        forgeWaferMesh.position.set(st.centerX, st.centerY + 2.35, st.centerZ);
        forgeWaferMesh.rotation.y = soft.waferTurn;
        forgeWaferMesh.scale.setScalar(lerp(1.28, 0.28, smoothstep(0.55, 1.0, p)));
        forgeWaferMat.uniforms.uTime.value = visualClock;
        forgeWaferMat.uniforms.uProgress.value = p;
        forgeWaferMat.uniforms.uOpacity.value = soft.forge;
      } else {
        soft.forge = toward(soft.forge, 0);
        forgeWaferMat.uniforms.uOpacity.value = soft.forge;
        forgeWaferMesh.visible = soft.forge > 0.004;
      }

      // Update Floor Azimuth Compass
      floorMesh.visible = st.phase !== 'DONE';
      floorMesh.position.set(st.centerX, 0.04, st.centerZ);
      floorMat.uniforms.uTime.value = visualClock;
      floorMat.uniforms.uInnerRadius.value = st.innerRadius;
      floorMat.uniforms.uOuterRadius.value = st.outerRadius;
      floorMat.uniforms.uBaseAngle.value = st.baseAngle + st.act1RotOffset;
      floorMat.uniforms.uInnerAngle.value = st.baseAngle + st.innerRotOffset;
      floorMat.uniforms.uOuterAngle.value = st.baseAngle + st.outerRotOffset;
      const modeTo = st.phase === 'FORGING' ? 0.5 : st.phase === 'ACT1_TWIN' ? 1.0 : st.phase === 'ACT2_RINGS' ? 2.0 : 3.0;
      const floorTo =
        modeTo === 0.5
          ? clamp(st.forgeProgress * 1.2, 0, 0.85)
          : modeTo === 1.0
            ? 0.82
            : modeTo === 2.0
              ? 0.88
              : Math.max(0, 0.9 - st.collapseElapsed * 0.55);
      if (modeTo === soft.mode || (modeTo < 1.5 && soft.mode < 1.5)) {
        soft.mode = modeTo;
        soft.floor = toward(soft.floor, floorTo, 12, 8);
      } else {
        // One drawing fades out before the next one fades in
        soft.floor = Math.max(0, soft.floor - safeDt * 8);
        if (soft.floor <= 0.02) soft.mode = modeTo;
      }
      floorMat.uniforms.uMode.value = soft.mode;
      floorMat.uniforms.uOpacity.value = soft.floor;

      // Update 6 Sawblades, Hubs, Ribbon Trails & Beams
      let beamIdx = 0;

      // Forge laser-lathe cutter beams during windup (anchors to @22's 6 real Seraph wing tips when available!)
      if (st.phase === 'FORGING') {
        const p = clamp(st.forgeProgress, 0, 1);
        const wingTips = p2Model?.anchors?.wingTips || p2Model?.sockets?.wingTips || null;
        for (let i = 0; i < BLADE_N && beamIdx < MAX_BEAMS; i++) {
          const b = st.blades[i];
          let sx = st.centerX;
          let sy = st.centerY + 2.2;
          let sz = st.centerZ;
          if (wingTips && wingTips[i] && typeof wingTips[i].getWorldPosition === 'function') {
            wingTips[i].getWorldPosition(tmpTipPos);
            sx = tmpTipPos.x;
            sy = tmpTipPos.y;
            sz = tmpTipPos.z;
          }
          const dx = b.x - sx;
          const dy = b.y - sy;
          const dz = b.z - sz;
          const horiz = Math.hypot(dx, dz);
          const len = Math.max(0.4, Math.hypot(horiz, dy));
          const yaw = Math.atan2(dx, dz);
          const pitch = -Math.atan2(dy, Math.max(1e-4, horiz));
          tmpPos.set(sx, sy, sz);
          tmpEuler.set(pitch, yaw, 0);
          tmpQuat.setFromEuler(tmpEuler);
          // Crossed-plane beams scale both width (X) and vertical thickness (Y) equally for 3D volumetric visibility!
          const beamW = (0.10 + 0.012 * Math.sin(visualClock * 6 + i)) * Math.min(1, p / 0.15) * (1 - smoothstep(0.86, 1.0, p));
          tmpScale.set(beamW, beamW, len);
          tmpMat.compose(tmpPos, tmpQuat, tmpScale);
          beamMesh.setMatrixAt(beamIdx, tmpMat);
          tmpColor.setHex(0x1aff7a).lerp(softGold, smoothstep(0.6, 0.86, p));
          beamMesh.setColorAt(beamIdx, tmpColor);
          beamIdx++;
        }
      }

      for (let i = 0; i < BLADE_N; i++) {
        const b = st.blades[i];
        const hist = trailHistory[i];

        if (!b.alive) {
          bladeMesh.getMatrixAt(i, tmpMat);
          for (let c = 0; c < 11; c++) if (c % 4 !== 3) tmpMat.elements[c] *= Math.exp(-safeDt * 22);
          bladeMesh.setMatrixAt(i, tmpMat);
          hubMesh.getMatrixAt(i, tmpMat);
          for (let c = 0; c < 11; c++) if (c % 4 !== 3) tmpMat.elements[c] *= Math.exp(-safeDt * 22);
          hubMesh.setMatrixAt(i, tmpMat);
          // Fade out dead blade's ribbon trail smoothly
          for (let s = 0; s < TRAIL_SAMPLES; s++) {
            const vi = (i * TRAIL_SAMPLES + s) * 2;
            trailAlphas[vi] *= 0.82;
            trailAlphas[vi + 1] *= 0.82;
          }
          continue;
        }

        // Compose sawblade transform
        const bladeScale = st.phase === 'FORGING' ? lerp(0.04, 1.0, smoothstep(0.0, 0.9, st.forgeProgress)) : 1.0;
        tmpPos.set(b.x, b.y, b.z);
        tmpEuler.set(b.tiltPitch, b.spinAngle, b.tiltRoll);
        tmpQuat.setFromEuler(tmpEuler);
        tmpScale.setScalar(bladeScale);
        tmpMat.compose(tmpPos, tmpQuat, tmpScale);
        bladeMesh.setMatrixAt(i, tmpMat);

        // Hub transform (counter-rotates slightly for mechanical precision look)
        tmpEuler.set(b.tiltPitch, -b.spinAngle * 0.35, b.tiltRoll);
        tmpQuat.setFromEuler(tmpEuler);
        tmpMat.compose(tmpPos, tmpQuat, tmpScale);
        hubMesh.setMatrixAt(i, tmpMat);

        // Per-instance shader metadata
        let ringMode = st.phase === 'ACT2_RINGS' ? b.ring : 0.65;
        if (b.state === 'COLLAPSE_LOCK' || b.state === 'LAUNCHED') ringMode = 2.0;
        soft.ring[i] = toward(soft.ring[i], ringMode, 9, 9);
        bladeMetaArr[i * 4 + 0] = soft.ring[i];
        bladeMetaArr[i * 4 + 1] = b.energy;
        bladeMetaArr[i * 4 + 2] = clamp(Math.abs(b.spinRate) / 40.0, 0, 1);
        bladeMetaArr[i * 4 + 3] = 1.0;

        // Shift ribbon trail history & write strip vertices
        for (let s = TRAIL_SAMPLES - 1; s > 0; s--) {
          hist[s].x = hist[s - 1].x;
          hist[s].y = hist[s - 1].y;
          hist[s].z = hist[s - 1].z;
          hist[s].valid = hist[s - 1].valid;
        }
        hist[0].x = b.x;
        hist[0].y = b.y;
        hist[0].z = b.z;
        hist[0].valid = st.phase !== 'FORGING';

        // Trail color by ring/state
        let cr = 0.1;
        let cg = 1.0;
        let cb = 0.55;
        if (b.state === 'COLLAPSE_LOCK' || b.state === 'LAUNCHED') {
          cr = 1.0;
          cg = 0.92;
          cb = 0.62;
        } else if (st.phase === 'ACT2_RINGS') {
          if (b.ring === 0) {
            cr = 0.08;
            cg = 0.92;
            cb = 1.0;
          } else {
            cr = 1.0;
            cg = 0.78;
            cb = 0.27;
          }
        }
        if (resonance > 0.1) {
          cr = lerp(cr, 1.0, resonance * 0.55);
          cg = lerp(cg, 0.95, resonance * 0.55);
          cb = lerp(cb, 0.72, resonance * 0.55);
        }

        const wake = soft.trail;
        cr = wake[i * 4] = toward(wake[i * 4], cr, 9, 9);
        cg = wake[i * 4 + 1] = toward(wake[i * 4 + 1], cg, 9, 9);
        cb = wake[i * 4 + 2] = toward(wake[i * 4 + 2], cb, 9, 9);
        wake[i * 4 + 3] = toward(wake[i * 4 + 3], st.phase === 'FORGING' ? 0 : b.state === 'COLLAPSE_LOCK' ? 0.25 : 0.85, 9, 9);

        const blinkBoost = (st.blinkWhipTimer || 0) > 0 ? 1.38 : 1.0;
        const ribbonHalfWidth = (b.state === 'LAUNCHED' ? 0.56 : 0.44) * blinkBoost;
        for (let s = 0; s < TRAIL_SAMPLES; s++) {
          const pCur = hist[s];
          const pNext = hist[Math.min(s + 1, TRAIL_SAMPLES - 1)];
          const vi = (i * TRAIL_SAMPLES + s) * 2;
          if (!pCur.valid) {
            trailAlphas[vi] = 0;
            trailAlphas[vi + 1] = 0;
            continue;
          }
          // Compute perpendicular side vector in XZ plane
          let tx = pCur.x - pNext.x;
          let tz = pCur.z - pNext.z;
          const tLen = Math.hypot(tx, tz);
          let sx = 0;
          let sz = 1;
          if (tLen > 1e-4) {
            sx = -tz / tLen;
            sz = tx / tLen;
          }
          const w = ribbonHalfWidth * (1 - (s / TRAIL_SAMPLES) * 0.62);
          // Subtle 18-deg vertical tilt gives comet ribbons rich silhouette from low behind-boss camera too!
          const vyTilt = w * 0.30;
          const v0 = vi * 3;
          const v1 = (vi + 1) * 3;
          trailPositions[v0] = pCur.x + sx * w;
          trailPositions[v0 + 1] = pCur.y + vyTilt;
          trailPositions[v0 + 2] = pCur.z + sz * w;
          trailPositions[v1] = pCur.x - sx * w;
          trailPositions[v1 + 1] = pCur.y - vyTilt;
          trailPositions[v1 + 2] = pCur.z - sz * w;

          trailColors[v0] = cr;
          trailColors[v0 + 1] = cg;
          trailColors[v0 + 2] = cb;
          trailColors[v1] = cr;
          trailColors[v1 + 1] = cg;
          trailColors[v1 + 2] = cb;

          const baseA = wake[i * 4 + 3];
          trailAlphas[vi] = baseA;
          trailAlphas[vi + 1] = baseA;
        }

      }

      // Every line below grows and shrinks in width; where it last lay is kept while it fades
      const drawLine = (x, y, z, yaw, w, len, hex) => {
        if (w <= 0.008 || beamIdx >= MAX_BEAMS) return;
        tmpPos.set(x, y, z);
        tmpEuler.set(0, yaw, 0);
        tmpQuat.setFromEuler(tmpEuler);
        tmpScale.set(w, w, len);
        tmpMat.compose(tmpPos, tmpQuat, tmpScale);
        beamMesh.setMatrixAt(beamIdx, tmpMat);
        tmpColor.setHex(hex);
        beamMesh.setColorAt(beamIdx, tmpColor);
        beamIdx++;
      };

      // Act III Photolithography Lock-On Laser Sightlines!
      for (let i = 0; i < BLADE_N; i++) {
        const b = st.blades[i];
        const pose = soft.lockPose[i];
        const locking = b.alive && b.state === 'COLLAPSE_LOCK';
        if (locking) {
          pose.x = b.x;
          pose.y = b.y;
          pose.z = b.z;
          pose.yaw = b.aimYaw;
        }
        soft.lock[i] = toward(soft.lock[i], locking ? (b.aimLocked ? 0.24 : 0.09) : 0, 14, 12);
        drawLine(pose.x, pose.y, pose.z, pose.yaw, soft.lock[i], 22.0, 0xffd070);
      }

      // Act II Harmonic Scissors Alignment Arc / Warning Filament
      const arc = st.activeHarmonicArc;
      if (arc) {
        const dx = arc.x2 - arc.x1;
        const dz = arc.z2 - arc.z1;
        soft.arcPose.x = arc.x1;
        soft.arcPose.z = arc.z1;
        soft.arcPose.yaw = Math.atan2(dx, dz);
        soft.arcPose.len = Math.hypot(dx, dz);
      }
      soft.arc = toward(soft.arc, arc ? 0.36 : 0, 14, 10);
      drawLine(soft.arcPose.x, PRISM_HALOS_TUNING.bladeOrbitHeight, soft.arcPose.z, soft.arcPose.yaw, soft.arc, soft.arcPose.len, 0xffe2a0);

      const warnPair = !arc && st.harmonicWarnPair;
      const bi = warnPair && st.blades[warnPair.innerIdx];
      const bo = warnPair && st.blades[warnPair.outerIdx];
      const warning = !!(bi && bo && bi.alive && bo.alive);
      if (warning) {
        const dx = bo.x - bi.x;
        const dz = bo.z - bi.z;
        soft.warnPose.x = bi.x;
        soft.warnPose.z = bi.z;
        soft.warnPose.yaw = Math.atan2(dx, dz);
        soft.warnPose.len = Math.hypot(dx, dz);
      }
      soft.warn = toward(soft.warn, warning ? 0.07 + 0.12 * warnPair.intensity : 0, 14, 10);
      drawLine(soft.warnPose.x, PRISM_HALOS_TUNING.bladeOrbitHeight, soft.warnPose.z, soft.warnPose.yaw, soft.warn, soft.warnPose.len, 0x14e8ff);

      // Act I Twin-Blade Danger Crescent Bridges (visually separates 52deg blade pairs from 68deg safe corridors!)
      soft.bridge = toward(soft.bridge, st.phase === 'ACT1_TWIN' ? 0.1 : 0, 12, 10);
      if (soft.bridge > 0.008) {
        for (let pair = 0; pair < 3; pair++) {
          const bLead = st.blades[pair * 2];
          const bTrail = st.blades[pair * 2 + 1];
          if (!bLead || !bTrail || !bLead.alive || !bTrail.alive) continue;
          const dx = bTrail.x - bLead.x;
          const dz = bTrail.z - bLead.z;
          drawLine(bLead.x, (bLead.y + bTrail.y) * 0.5, bLead.z, Math.atan2(dx, dz), soft.bridge, Math.hypot(dx, dz), 0x1aff7a);
        }
      }

      // Hide unused beam slots
      for (let k = beamIdx; k < MAX_BEAMS; k++) {
        beamMesh.setMatrixAt(k, hideMat);
      }

      bladeMesh.instanceMatrix.needsUpdate = true;
      hubMesh.instanceMatrix.needsUpdate = true;
      bladeMetaAttr.needsUpdate = true;
      beamMesh.instanceMatrix.needsUpdate = true;
      if (beamMesh.instanceColor) beamMesh.instanceColor.needsUpdate = true;
      trailGeo.attributes.position.needsUpdate = true;
      trailGeo.attributes.aColor.needsUpdate = true;
      trailGeo.attributes.aAlpha.needsUpdate = true;
    },

    dispose() {
      if (rig._disposed) return;
      rig._disposed = true;
      if (sceneKey && typeof sceneKey === 'object') {
        visualsByScene.delete(sceneKey);
      }
      if (root.parent) root.parent.remove(root);
      bladeGeo.dispose();
      bladeMat.dispose();
      hubGeo.dispose();
      hubMat.dispose();
      forgeWaferGeo.dispose();
      forgeWaferMat.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      trailGeo.dispose();
      trailMat.dispose();
      beamGeo.dispose();
      beamMat.dispose();
      shardGeo.dispose();
      shardMat.dispose();
    },
  };

  // Store on plugin ctx AND scene WeakMap so src/render/vfx.js + P2Registry share 1 exact rig!
  if (sceneKey && typeof sceneKey === 'object') {
    visualsByScene.set(sceneKey, rig);
  }
  if (ctx && typeof ctx === 'object') {
    ctx.__prismHalosRig = rig;
  }
  return rig;
}

// ============================================================================
// CANONICAL ATTACK DEFINITION EXPORT
// ============================================================================

export const attack = {
  id: 'p2_prism_halos',
  ownsHits: true, // the blades hit where they are drawn, no stand-in
  name: 'Prism-Core Orbital Sawblades',
  phase: 2,
  slot: ATTACK_SLOTS.SLOT3_TAP, // 'slot3_tap' — KEYNOTE Tap (Q / X)
  category: 'area',
  tags: [
    'persistent_orbital',
    'multi_beat',
    'roll_catch',
    'stamina_shred',
    'anti_heal',
    'room_wreck',
    'parryable_blades',
  ],
  shortDesc: 'Forge 6 expanding silicon wafer sawblades that orbit you while you keep fighting.',

  windupSec: PRISM_HALOS_TUNING.windupSec,
  holdMaxSec: PRISM_HALOS_TUNING.holdMaxSec,
  activeSec: PRISM_HALOS_TUNING.activeSec,
  recoverySec: PRISM_HALOS_TUNING.recoverySec,
  cooldownSec: PRISM_HALOS_TUNING.cooldownSec,
  heatCost: PRISM_HALOS_TUNING.heatCost,
  overclockGain: PRISM_HALOS_TUNING.overclockGain,
  overclockCost: 0,

  minRange: 2.5,
  maxRange: 12.2,
  trackingSpeedMult: 0.52,
  hyperArmorMult: 0.65,
  canFeint: true,
  isDelayedRollCatch: true,
  isAntiHeal: true,
  isGrab: false,
  isUnblockable: false,
  unparryable: false,
  hasHyperArmor: true,
  maxComboSteps: 1,

  telegraph: {
    shape: TELEGRAPH_SHAPE.RING,
    innerRadius: 2.4,
    radius: PRISM_HALOS_TUNING.launchBurstRadius,
    color: '#1aff7a',
    followBoss: true,
    lockBeforeActiveSec: 0.14,
  },

  // Initial close-range wafer-split launch pulse (persistent orbital hits fire from hazard tick!)
  hitboxes: [
    {
      shape: HITBOX_SHAPE.RING,
      innerRadius: 1.4,
      radius: PRISM_HALOS_TUNING.launchBurstRadius,
      height: 2.4,
      offsetForward: 0,
      offsetRight: 0,
      damage: PRISM_HALOS_TUNING.launchBurstDamage,
      staminaDamage: PRISM_HALOS_TUNING.launchBurstStamina,
      poiseDamage: PRISM_HALOS_TUNING.launchBurstPoise,
      knockback: 5.5,
      damageType: DAMAGE_TYPE.SILICON_ENERGY,
      unblockable: false,
      destroysProps: true,
      hitDelaySec: 0.0,
      durationSec: 0.16,
    },
  ],

  animId: 'p2_prism_halos',
  voiceKey: 'jett_p2_prism_halos',
  sfxWindup: 'p2_08_prism_halo',
  sfxActive: 'p2_08_prism_halo_burst',

  holdWindow: {
    minSec: 0,
    maxSec: PRISM_HALOS_TUNING.holdMaxSec,
    trackRateRad: 1.8,
    bonusDamageMult: 1.12,
  },

  worklinkTags: [
    'persistent_orbital',
    'multi_beat',
    'roll_catch',
    'anti_heal',
    'parryable_blades',
  ],

  // WorkLink Live Call-Learning hints for @51/@77
  worklinkHints: {
    counterAdvice: 'Weave through the wide 68-degree gaps or parry a sawblade to shatter it!',
    collapseAdvice: 'When the rings freeze gold, dodge perpendicular to the laser sightlines!',
    parryableIndividualBlades: true,
    persistentHazard: true,
  },

  /**
   * Windup start: either trigger Early Manual Aperture Collapse if halos are ALREADY active,
   * or begin the 6-chime laser-lathe wafer forge!
   */
  onWindup(ctx) {
    const boss = ctx.boss;
    const existing = activeHaloStateByBoss.get(boss);

    // If halos are already orbiting (e.g. Practice Mode or early recast), trigger manual Aperture Collapse!
    if (
      existing &&
      !existing.done &&
      (existing.phase === 'ACT1_TWIN' || existing.phase === 'ACT2_RINGS') &&
      existing.orbitElapsed >= PRISM_HALOS_TUNING.recastMinOrbitSec
    ) {
      ctx.custom.isManualCollapseRecast = true;
      enterApertureCollapse(existing, ctx);
      if (typeof ctx.setPoseHint === 'function') {
        ctx.setPoseHint('p2_prism_collapse_snap', 0.18);
      }
      return;
    }

    ctx.custom.isManualCollapseRecast = false;
    const bp = readEntityPos(boss);
    // Align initial twin-crescent phase toward locked target so opening geometry reads crisply
    let baseAngle = bp.yaw;
    const aimAt = ctx.target || ctx.aim;
    if (aimAt) {
      const tp = readEntityPos(aimAt);
      baseAngle = Math.atan2(tp.x - bp.x, tp.z - bp.z) + 26 * DEG2RAD;
    }
    const st = createAstrolabeState(boss, baseAngle, 1.0);
    st.forgeDuration = PRISM_HALOS_TUNING.windupSec;
    activeHaloStateByBoss.set(boss, st);
    ctx.custom.astrolabe = st;

    if (typeof ctx.setPoseHint === 'function') {
      ctx.setPoseHint('p2_prism_halos', 0.25);
    }
    // Drive @22 model-p2.js reactive wing formation directly via bossState fields
    boss.wingFormation = 'hex_halo';
    boss.wingFormationBlend = 0.85;
    boss.fanSpeed = 2.6;
    boss.coreCharge = 0.65;
    boss.telegraph = 0.75;
    boss.telegraphColor = 0x1aff7a;

    if (typeof ctx.emitVfx === 'function') {
      ctx.emitVfx('prism_forge_start', {
        pos: { x: bp.x, y: (bp.y || 0.45) + 2.3, z: bp.z },
        color: '#ffc845',
      });
    }
  },

  /**
   * 60Hz tick during windup/active/recovery:
   * - Plays 6 ascending crystalline laser-lathe chimes during windup
   * - Allows player directional steer + hold overclock during forge
   * - Cancels cleanly if boss gets staggered/feinted before launch
   */
  onTick(ctx) {
    if (typeof ctx.wasEmitted === 'function') return; // the engine's own call: the blades have one clock
    if (ctx.custom.isManualCollapseRecast) return;
    const st = ctx.custom.astrolabe || activeHaloStateByBoss.get(ctx.boss);
    if (!st || st.done) return;

    if (st.phase === 'FORGING') {
      // Cancel forge cleanly if boss feinted or got staggered before blades launched
      if (
        ctx.boss.actionState === 'STAGGERED' ||
        ctx.boss.actionState === 'FEINT_SWIVEL' ||
        ctx.boss.actionState === 'DEAD'
      ) {
        st.phase = 'DONE';
        st.done = true;
        activeHaloStateByBoss.delete(ctx.boss);
        return;
      }

      const totalWindup = PRISM_HALOS_TUNING.windupSec + (ctx.delayHeldSec || 0);
      st.forgeDuration = totalWindup;
      st.forgeProgress = clamp(ctx.elapsed / Math.max(0.1, totalWindup), 0, 1);

      // Optional Overclock Hold: subtle outer sweep expansion (+12%) & player-steered phase rotation
      const holdRatio = clamp(
        (ctx.delayHeldSec || ctx.input?.holdDuration || 0) / PRISM_HALOS_TUNING.holdMaxSec,
        0,
        1
      );
      st.overclockMult = 1.0 + holdRatio * 0.12;
      const steerX = -(ctx.input?.steerX || 0); // turning right makes the angle smaller
      if (Math.abs(steerX) > 0.15) {
        st.baseAngle = wrapAngle(st.baseAngle + steerX * 1.4 * ctx.dt);
        for (let i = 0; i < st.blades.length; i++) {
          const b = st.blades[i];
          const offset = b.ring === 1 ? -PRISM_HALOS_TUNING.act1PairOffsetRad : 0;
          b.angle = wrapAngle(st.baseAngle + b.pairIdx * (TAU / 3) + offset);
        }
      }

      // 6 crisp ascending harmonic lathe chimes as the wafer splits into 6 sawblades
      const expectedChimes = Math.min(6, Math.floor(st.forgeProgress * 6.3));
      while (st.forgeChimesFired < expectedChimes) {
        const chimeIdx = st.forgeChimesFired;
        st.forgeChimesFired++;
        if (typeof ctx.emitSfx === 'function') {
          ctx.emitSfx('p2_08_prism_halo', {
            pos: { x: ctx.boss.x, y: (ctx.boss.y || 0.45) + 2.2, z: ctx.boss.z },
            volume: 0.42 + chimeIdx * 0.05,
            pitch: 0.88 + chimeIdx * 0.075,
          });
        }
      }

      // Subtle rising seraph hover lift + wing spool during forge
      ctx.boss.wingFormation = 'hex_halo';
      ctx.boss.wingFormationBlend = 0.85 + st.forgeProgress * 0.15;
      ctx.boss.fanSpeed = 2.6 + st.forgeProgress * 3.4;
      ctx.boss.coreCharge = 0.65 + st.forgeProgress * 0.8;
      ctx.boss.telegraph = 0.75 + st.forgeProgress * 0.65;
      if (typeof ctx.moveBoss === 'function') {
        const liftY = (WORLD.BOSS_P2_HOVER_Y || 0.45) + Math.sin(st.forgeProgress * Math.PI) * 0.55;
        ctx.moveBoss(0, 0, liftY);
      }

      tickPrismHalosPersistent(ctx, ctx.dt);
    }
  },

  /**
   * Active launch: locks the 6 serrated silicon sawblades into persistent orbit and spawns
   * the persistent HazardEntity so the astrolabe outlives recovery while Mercer fights freely!
   */
  onActive(ctx) {
    if (ctx.custom.isManualCollapseRecast) return;
    const boss = ctx.boss;
    const st = ctx.custom.astrolabe || activeHaloStateByBoss.get(boss);
    if (!st || st.done) return;

    // Second call, from the engine: from here on the engine carries the blades, one step at a time, until they're spent.
    if (typeof ctx.wasEmitted === 'function') {
      ctx.spawnHazard({
        kind: HALO_CARRIER_KIND,
        x: st.centerX,
        z: st.centerZ,
        radius: 0,
        damage: 0,
        duration: PRISM_HALOS_TUNING.totalMaxDuration,
        visualTag: 'p2_prism_halos',
        tick: (h, engine, dt) => driveHalosInEngine(st, ctx, h, engine, dt),
      });
      return;
    }

    st.phase = 'ACT1_TWIN';
    st.forgeProgress = 1.0;
    st.orbitElapsed = 0;
    const bp = readEntityPos(boss);
    st.centerX = bp.x;
    st.centerY = bp.y || WORLD.BOSS_P2_HOVER_Y || 0.45;
    st.centerZ = bp.z;
    st.centerVx = bp.vx;
    st.centerVz = bp.vz;

    for (let i = 0; i < st.blades.length; i++) {
      st.blades[i].state = 'ORBIT';
      st.blades[i].energy = 0.85;
    }

    if (typeof ctx.setPoseHint === 'function') {
      ctx.setPoseHint('p2_prism_halos', 0.2);
    }
    if (typeof ctx.emitSfx === 'function') {
      ctx.emitSfx('p2_08_prism_halo_burst', {
        pos: { x: bp.x, y: st.centerY + 1.1, z: bp.z },
        volume: 0.92,
        pitch: 1.0,
      });
      ctx.emitSfx('p2_08_prism_halo_hum', {
        pos: { x: bp.x, y: st.centerY + 1.1, z: bp.z },
        volume: 0.52,
        pitch: 1.0,
      });
    }
    if (typeof ctx.addCameraTrauma === 'function') {
      ctx.addCameraTrauma(0.26, 2.4);
    }
    if (typeof ctx.requestBroadcastShot === 'function') {
      ctx.requestBroadcastShot('hero_orbit_wide', 1.6);
    }
    if (typeof ctx.wreckPropsInRadius === 'function') {
      ctx.wreckPropsInRadius(bp.x, bp.z, PRISM_HALOS_TUNING.launchBurstRadius + 0.5, 10.0);
    }
  },

  onRecovery(ctx) {
    if (ctx?.boss) {
      ctx.boss.wingFormation = 'normal';
      ctx.boss.wingFormationBlend = 1.0;
      ctx.boss.fanSpeed = 1.6;
      ctx.boss.coreCharge = 0.2;
      ctx.boss.telegraph = 0;
    }
    if (typeof ctx.setPoseHint === 'function') {
      ctx.setPoseHint('p2_seraph_hover_neutral', 0.25);
    }
  },

  /**
   * Clean abort when Boss feints windup (baits rolls/parries) or gets poise-broken during Forge!
   */
  onFeint(ctx) {
    const boss = ctx?.boss;
    if (!boss) return;
    boss.wingFormation = 'normal';
    boss.wingFormationBlend = 1.0;
    boss.fanSpeed = 1.4;
    boss.coreCharge = 0;
    boss.telegraph = 0;
    const st = activeHaloStateByBoss.get(boss);
    if (st && st.phase === 'FORGING') {
      for (let i = 0; i < st.blades.length; i++) {
        if (st.blades[i].alive) {
          triggerBladeShatter(st, st.blades[i], ctx, false, 'feint_cancel');
        }
      }
      st.phase = 'DONE';
      st.done = true;
      activeHaloStateByBoss.delete(boss);
    }
  },

  onStaggerCancel(ctx) {
    attack.onFeint(ctx);
  },

  onHit(ctx, hitResult) {
    if (typeof ctx.addCameraTrauma === 'function') {
      ctx.addCameraTrauma(hitResult?.isRollCatch ? 0.34 : 0.2, 0);
    }
  },

  // Expose persistent tick (called automatically by @38 registry.tickPersistent!) & AI queries
  onPersistentTick: tickPrismHalosPersistent,
  tickPersistent: tickPrismHalosPersistent,
  queryHazards: queryPrismHalosHazards,
  getState: getPrismHalosState,

  /**
   * Browser-only Three.js visual factory (receives THREE dynamically; NEVER imported at top level!).
   * Compatible with BOTH src/render/vfx.js (stores rig on ctx.__prismHalosRig) AND direct callers!
   */
  createVisuals(THREE, ctx) {
    return createPrismHalosVisuals(THREE, ctx);
  },

  /**
   * Browser-only per-frame visual update hook.
   * Compatible with BOTH:
   * - src/render/vfx.js: updateVisuals(THREE, ctx, simState, dt)
   * - Direct callers: updateVisuals(THREE, ctx, visualRig, dt)
   */
  updateVisuals(THREE, ctx, simStateOrRig, dt) {
    const rig =
      ctx?.__prismHalosRig ||
      (simStateOrRig && typeof simStateOrRig.update === 'function' ? simStateOrRig : null);
    if (!rig || typeof rig.update !== 'function') return;
    const isRigArg = simStateOrRig === rig;
    const simState = isRigArg ? ctx?.sim || null : simStateOrRig;
    const bossState =
      simState?.boss ||
      simState?.sim?.boss ||
      ctx?.boss ||
      ctx?.sim?.boss ||
      null;
    if (bossState) {
      rig.update(bossState, dt, simState, ctx);
    }
  },

  /**
   * Browser-only teardown called by src/render/vfx.js unregisterPluginVisuals().
   */
  disposeVisuals(_THREE, ctx) {
    if (ctx?.__prismHalosRig && typeof ctx.__prismHalosRig.dispose === 'function') {
      ctx.__prismHalosRig.dispose();
      ctx.__prismHalosRig = null;
    }
  },
};

export default attack;
