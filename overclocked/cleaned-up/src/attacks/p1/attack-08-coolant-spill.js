/**
 * Phase 1 Attack 08: Liquid-Coolant Arc & Ignite ("135 kW Direct-to-Chip Thermal Flush")
 * Owner: Session 33 (@attacks1)
 *
 * PURE HEADLESS ESM — ZERO top-level Three.js or DOM imports!
 * Executes identically in Node 24 headless balance sims and 60fps browser WebGL2.
 * Custom AAA Three.js + GLSL visuals attach via createVisuals / updateVisuals / disposeVisuals.
 *
 * FULL TRI-CONTRACT COMPATIBILITY:
 *  - src/contracts/attack.js & src/sim/game-engine.js (@11): onWindup / onActive / onTick / onRecovery / onHit
 *  - src/attacks/p1/registry.js (@25): timing / resources / combat / sfx / onStart / onUpdate / onCancel
 *  - src/boss/boss-controller.js (@19): onWindupStart / onWindupTick / onActiveStart / onActiveTick
 *  - src/render/vfx.js (@16): registerPluginVisuals + handleVfxCue ('coolant_splash', 'coolant_ignite', 'shockwave')
 *
 * REVERSE-SOULSLIKE FLOW (tuned to notes/soulslike-combat-spec.md Archetype 3 + 5):
 *  1. Windup (0.48s, feintable first 45%): Executive chair kickback + VGX-7200 brushed-titanium
 *     coolant manifold unclamps with pressurized mist & cyan arc floor telegraph.
 *     - Live steer moveX (< -0.25): Sweep CCW (R->L) vs CW (L->R).
 *     - Live steer moveY (> +0.35): High-Pressure Anti-Heal Lance (76 deg, 14.5m reach).
 *     - Live steer moveY (< -0.35): Defensive Recoil Moat (2.7-8.4m tight crescent + heavy kickback).
 *  2. Active Beat 1 — Pressurized Coolant Spray (0.00s..0.44s):
 *     - Recoil-driven chair swivel lays 7 organic iridescent conductive coolant pools on the floor.
 *     - Light soak + guard chip (hitOnceKey prevents multi-spray stacking); agile players CAN i-frame it.
 *  3. Bait Delay — 135 kW Copper Busbar Raise (0.44s..0.98s, 0.54s tension window):
 *     - Spray cuts off! Jett hoists a gleaming reddish-gold 135 kW Copper Busbar crackling with plasma.
 *     - Puddles boil with visible electric veins + crisp 0.10s final release glint (fair AI/human read!).
 *     - WorkLink Anti-Learning Mind-Game (live steering during busbar raise):
 *       * Neutral: Standard domino ignition (Node 0 -> 6, geyser at Node 6).
 *       * Back (moveY < -0.35) or Hold: REVERSE ARC (Node 6 -> 0, races INWARD to catch inward-rollers!).
 *       * Forward (moveY > +0.35): DUAL-END PINCER (0->3 & 6->3, converging center geyser at Node 3!).
 *  4. Active Beat 2 — Domino Voltage Ignition & 135 kW Thermal Overload Geyser (0.98s..1.48s):
 *     - Jagged 3D plasma lightning leaps puddle-by-puddle (72ms stagger) dead-center in the 0.54-0.96s
 *       Soulslike Roll-Catch window, culminating in the towering 135 kW Thermal Overload Geyser!
 *     - Total cast damage strictly capped (<= 148) per Archetype 3 spec.
 *     - Cross-cast Conductive Chain-Flash arcs to lingering coolant pools within 4.4m!
 *  5. Honest Soulslike Recovery (0.82s): Steam vents from manifold & leather cuffs — fair punish opening!
 */

import {
  ATTACK_SLOTS,
  DAMAGE_TYPE,
  HITBOX_SHAPE,
  TELEGRAPH_SHAPE,
  WORLD,
} from '../../contracts/constants.js';

// ============================================================================
// TUNABLE COMBAT CONSTANTS (Synced to notes/soulslike-combat-spec.md)
// ============================================================================
export const TUNING = {
  // Core Timing (seconds, 60Hz fixed sim — Archetype 3 Multi-Beat / Stamina Shred)
  windup: 0.48,                 // Spec: 0.45-0.60s (feintable first 45%)
  sprayDuration: 0.44,          // Beat 1: pressurized coolant arc sweep
  busbarDelay: 0.54,            // Bait delay (Spec multi-beat gap: 0.48-0.62s > 0.40s roll i-frames!)
  dominoStep: 0.072,            // 72ms per puddle node across 7 nodes (~0.43s wave)
  active: 1.48,                 // Total active span (spray + bait pause + domino ignition)
  recovery: 0.82,               // Spec honest punish window: 0.78-1.00s
  cooldown: 5.5,                // Anti-spam cooldown
  heatCost: 18,                 // Spec Archetype 3 heat: +18..+20
  ultGain: 12,                  // Overclock meter gain on clean connect
  ultCost: 0,
  hyperArmor: 0.65,
  turnRate: 1.7,                // rad/s windup tracking before lock
  trackingLockRatio: 0.68,      // Locks aim cleanly before spray starts (fair soulslike tell!)
  releaseGlintLeadSec: 0.10,    // Final 0.10s bright release flash per 3-stage telegraph grammar

  // Swept Crescent Geometry (clamped strictly inside ARENA_WALL_RADIUS)
  puddleCount: 7,
  standardInnerRadius: 3.3,
  standardOuterRadius: 11.4,
  standardArcRad: 2.46,         // ~141 deg sweeping moat
  lanceInnerRadius: 4.8,
  lanceOuterRadius: 14.6,       // Long-range anti-heal snipe against retreating Espresso drinkers!
  lanceArcRad: 1.32,            // ~76 deg concentrated pressure lance
  moatInnerRadius: 2.6,
  moatOuterRadius: 8.4,         // Tight defensive crescent vs greedy rushers
  moatArcRad: 2.72,             // ~156 deg defensive arc
  puddleRadius: 1.82,
  puddleExplosionRadius: 2.08,
  geyserRadius: 2.76,

  // Chair Recoil Physics
  windupKickbackSpeed: 2.6,
  defensiveKickbackSpeed: 4.1,
  sprayChairSpinVel: 1.9,

  // Damage, Poise, Guard Pressure & Caps (Spec Archetype 3: 38-55/hit, <= 150 max!)
  damage: 94,                   // Representative single-beat headline for balance tables
  poiseDamage: 42,
  staminaPressure: 44,
  minRange: 2.4,
  maxRange: 14.2,
  hitstop: 0.065,

  sprayDamage: 27,
  sprayStaminaDamage: 18,
  sprayPoiseDamage: 14,
  sprayKnockback: 3.2,
  sprayHitstop: 0.045,

  nodeDamage: 44,
  nodeStaminaDamage: 26,
  nodePoiseDamage: 30,
  nodeKnockback: 6.2,
  nodeHitstop: 0.065,

  geyserDamage: 63,
  geyserStaminaDamage: 42,
  geyserPoiseDamage: 48,
  geyserKnockback: 9.2,
  geyserHitstop: 0.085,

  // Hard cap per cast so overlapping hitboxes never exceed Archetype 3 ceiling (<= 150)
  maxTotalDamagePerCast: 148,
  rollCatchBonusMult: 1.25,

  // Conductive Pool & Residue Effects
  wetPuddleDuration: 4.8,
  residueDuration: 3.6,
  wetMoveSpeedMult: 0.86,
  wetStaminaRegenMult: 0.72,
  residueStaminaRegenMult: 0.80,
  chainFlashRadius: 4.4,
  chainFlashDamage: 26,

  arenaMargin: 1.45,
};

// ============================================================================
// PURE MATH & ADAPTER HELPERS (Zero Allocations / Deterministic)
// ============================================================================
function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function clampToArena(x, z, margin = TUNING.arenaMargin) {
  const maxR = Math.max(2.0, (WORLD.ARENA_RADIUS || 18.0) - margin);
  const d2 = x * x + z * z;
  if (d2 > maxR * maxR) {
    const inv = maxR / Math.sqrt(d2);
    return { x: x * inv, z: z * inv };
  }
  return { x, z };
}

function wrapAngle(a) {
  let r = a;
  r = Number.isFinite(r) ? r - Math.PI * 2 * Math.round(r / (Math.PI * 2)) : 0;
  return r;
}

function getBossCoords(boss) {
  if (!boss) return { x: 0, y: 0, z: 0, yaw: 0 };
  const x = Number(boss.x ?? boss.pos?.x ?? 0);
  const y = Number(boss.y ?? boss.pos?.y ?? 0);
  const z = Number(boss.z ?? boss.pos?.z ?? 0);
  const yaw = Number(boss.yaw ?? 0);
  return { x, y, z, yaw };
}

function readInputAxes(ctx) {
  const inp = ctx?.input || ctx?.boss?.lastInput || null;
  if (!inp) return { moveX: 0, moveY: 0, held: false, justReleased: false };
  // moveX: which way round the arc is swept, the yaw turns up to the LEFT on screen, so D (steerX +1)
  // counts as -1 and sweeps to the right. moveY: W is +1, S is -1, whichever way Jett faces.
  const moveX = inp.steerX != null ? -(Number(inp.steerX) || 0) : Number(inp.relRight ?? inp.moveX ?? 0) || 0;
  let moveY = 0;
  if (inp.steerY != null) moveY = Number(inp.steerY) || 0;
  else if (inp.relFwd != null) moveY = Number(inp.relFwd) || 0;
  else if (inp.moveY != null) moveY = Number(inp.moveY) || 0;
  else if (inp.moveZ != null) moveY = -(Number(inp.moveZ) || 0);
  const held = Boolean(inp.isHeld || inp.attackHeld || (ctx?.delayHeldSec ?? 0) > 0.05);
  const justReleased = Boolean(inp.justReleased);
  return { moveX, moveY, held, justReleased };
}

// Unified context dispatchers bridging @11 (game-engine), @19 (boss-controller), and @25 (registry)
function emitTelegraphUnified(ctx, spec) {
  if (typeof ctx.spawnTelegraph === 'function') {
    return ctx.spawnTelegraph(spec);
  }
  if (typeof ctx.emitTelegraph === 'function') {
    return ctx.emitTelegraph({
      id: spec.id || `coolant_tg_${Math.round((spec.x || 0) * 10)}_${Math.round((spec.z || 0) * 10)}`,
      kind: String(spec.shape || spec.kind || 'circle').toLowerCase(),
      x: spec.x ?? 0,
      z: spec.z ?? 0,
      yaw: spec.yaw ?? 0,
      radius: spec.radius ?? 2.0,
      innerRadius: spec.innerRadius ?? 0,
      outerRadius: spec.radius ?? 2.0,
      angle: spec.angle ?? Math.PI * 2,
      progress: spec.progress ?? 0,
      dangerAt: spec.duration ?? 0.5,
      color: spec.color || '#14e8ff',
      style: spec.style || 'coolant',
    });
  }
  if (typeof ctx.emit === 'function') {
    ctx.emit('world:telegraph:spawn', spec);
  }
  return null;
}

function emitHitboxUnified(ctx, hb) {
  if (typeof ctx.spawnHitbox === 'function') {
    return ctx.spawnHitbox(hb);
  }
  if (typeof ctx.emitHitbox === 'function') {
    return ctx.emitHitbox({
      id: hb.id || `${hb.tag || 'coolant'}_${hb.nodeIndex ?? 0}`,
      kind: hb.shape === HITBOX_SHAPE.RING ? 'ring' : 'circle',
      x: hb.x ?? 0,
      z: hb.z ?? 0,
      yaw: hb.yaw ?? 0,
      radius: hb.radius ?? 2.0,
      innerRadius: hb.innerRadius ?? 0,
      damage: hb.damage ?? 0,
      poiseDamage: hb.poiseDamage ?? 24,
      staminaPressure: hb.staminaDamage ?? 22,
      knockback: hb.knockback ?? 5.0,
      unblockable: Boolean(hb.unblockable),
      unparryable: true,
      guardBreak: Boolean(hb.guardBreak),
      antiHeal: true,
      hitstop: hb.hitstop ?? TUNING.hitstop,
      isRollCatchCandidate: Boolean(hb.isRollCatchWindow),
      tag: hb.tag || 'p1_coolant_spill',
      hitOnceKey: hb.hitOnceKey || `${hb.tag}_${hb.nodeIndex ?? 0}`,
    });
  }
  if (typeof ctx.emit === 'function') {
    ctx.emit('boss:hitbox_pulse', hb);
  }
  return null;
}

function emitVfxUnified(ctx, kind, payload = {}) {
  if (typeof ctx.emitVfx === 'function') {
    // @11 expects (kind, payload); @25 expects ({ kind, ...payload }). Pass compatible args!
    if (ctx.emitVfx.length === 1) {
      ctx.emitVfx({ kind, ...payload, meta: payload });
    } else {
      ctx.emitVfx(kind, payload);
    }
  } else if (typeof ctx.emit === 'function') {
    ctx.emit('fx:vfx:burst', { kind, ...payload, meta: payload });
  }
}

function emitSfxUnified(ctx, sfxId, opts = {}) {
  if (typeof ctx.emitSfx === 'function') {
    ctx.emitSfx(sfxId, opts);
  } else if (typeof ctx.emit === 'function') {
    ctx.emit('audio:sfx', { id: sfxId, ...opts });
  }
}

function emitCameraUnified(ctx, shake, fovPunch = 0) {
  if (typeof ctx.addCameraTrauma === 'function') {
    ctx.addCameraTrauma(shake, fovPunch);
  } else if (typeof ctx.emitCamera === 'function') {
    ctx.emitCamera({ shake, fovPunch });
  } else if (typeof ctx.emit === 'function') {
    ctx.emit('fx:camera:trauma', { amount: shake, fovKick: fovPunch });
  }
}

function wreckPropsUnified(ctx, x, z, radius, force) {
  if (typeof ctx.wreckPropsInRadius === 'function') {
    ctx.wreckPropsInRadius(x, z, radius, force);
  }
  if (typeof ctx.impulseProps === 'function') {
    ctx.impulseProps(x, z, radius, force);
  }
  if (typeof ctx.applyRoomDestruction === 'function') {
    ctx.applyRoomDestruction(x, z, radius, force, 'coolant_spill');
  }
}

function applyBossImpulseUnified(ctx, vx, vz, spin = 0) {
  if (typeof ctx.applyBossImpulse === 'function') {
    ctx.applyBossImpulse(vx, vz, spin);
  } else if (ctx.boss) {
    if (typeof ctx.boss.vx === 'number') ctx.boss.vx += vx;
    if (typeof ctx.boss.vz === 'number') ctx.boss.vz += vz;
    if (ctx.boss.vel) {
      ctx.boss.vel.x += vx;
      ctx.boss.vel.z += vz;
    }
    if (typeof ctx.boss.angularVel === 'number') ctx.boss.angularVel += spin;
    if (typeof ctx.boss.chairSpinVel === 'number') ctx.boss.chairSpinVel += spin;
  }
}

// ============================================================================
// PUDDLE LAYOUT & DOMINO IGNITION SCHEDULER
// ============================================================================
function buildPuddleLayout(originX, originZ, baseYaw, sweepDir, mode) {
  let innerR = TUNING.standardInnerRadius;
  let outerR = TUNING.standardOuterRadius;
  let arcSpan = TUNING.standardArcRad;

  if (mode === 'lance') {
    innerR = TUNING.lanceInnerRadius;
    outerR = TUNING.lanceOuterRadius;
    arcSpan = TUNING.lanceArcRad;
  } else if (mode === 'moat') {
    innerR = TUNING.moatInnerRadius;
    outerR = TUNING.moatOuterRadius;
    arcSpan = TUNING.moatArcRad;
  }

  const count = TUNING.puddleCount;
  const nodes = [];
  for (let i = 0; i < count; i++) {
    const t = count > 1 ? i / (count - 1) : 0.5;
    const arcOffset = (t - 0.5) * arcSpan * sweepDir;
    const angle = baseYaw + arcOffset;

    let dist;
    if (mode === 'lance') {
      dist = innerR + (outerR - innerR) * (0.12 + 0.88 * t);
    } else if (mode === 'moat') {
      const arch = Math.sin(t * Math.PI);
      dist = innerR + (outerR - innerR) * (0.28 + 0.58 * arch + 0.14 * t);
    } else {
      const arch = Math.sin(t * Math.PI);
      dist = innerR + (outerR - innerR) * (0.22 + 0.42 * arch + 0.36 * t);
    }

    const pos = clampToArena(
      originX + Math.sin(angle) * dist,
      originZ + Math.cos(angle) * dist
    );
    const radius = TUNING.puddleRadius * (0.92 + 0.18 * Math.sin(t * Math.PI) + 0.08 * t);

    nodes.push({
      index: i,
      t,
      x: pos.x,
      z: pos.z,
      angle,
      dist,
      radius,
      spawned: false,
      spawnTime: 0,
      ignited: false,
      igniteTime: 0,
      charge: 0,
      isGeyser: false,
      hazardId: null,
      telegraphId: null,
      seed: (i + 1) * 1.6180339,
    });
  }
  return nodes;
}

function buildIgnitionSchedule(pattern, count, startTime) {
  const schedule = [];
  const step = TUNING.dominoStep;

  if (pattern === 'reverse') {
    for (let k = 0; k < count; k++) {
      const idx = count - 1 - k;
      schedule.push({
        nodeIndex: idx,
        waveOrder: k,
        triggerAt: startTime + k * step,
        isGeyser: k === count - 1,
        fromIndex: k === 0 ? -1 : count - k,
      });
    }
  } else if (pattern === 'pincer') {
    const mid = Math.floor(count / 2);
    let wave = 0;
    for (let offset = 0; offset < mid; offset++) {
      const leftIdx = offset;
      const rightIdx = count - 1 - offset;
      const t = startTime + wave * (step * 1.25);
      schedule.push({
        nodeIndex: leftIdx,
        waveOrder: wave,
        triggerAt: t,
        isGeyser: false,
        fromIndex: offset === 0 ? -1 : leftIdx - 1,
      });
      if (rightIdx !== leftIdx) {
        schedule.push({
          nodeIndex: rightIdx,
          waveOrder: wave,
          triggerAt: t,
          isGeyser: false,
          fromIndex: offset === 0 ? -1 : rightIdx + 1,
        });
      }
      wave++;
    }
    schedule.push({
      nodeIndex: mid,
      waveOrder: wave,
      triggerAt: startTime + wave * (step * 1.25) + 0.04,
      isGeyser: true,
      fromIndex: mid - 1,
      fromIndexAlt: mid + 1,
    });
  } else {
    for (let k = 0; k < count; k++) {
      schedule.push({
        nodeIndex: k,
        waveOrder: k,
        triggerAt: startTime + k * step,
        isGeyser: k === count - 1,
        fromIndex: k === 0 ? -1 : k - 1,
      });
    }
  }
  return schedule;
}

// Cross-cast conductive pool tracker (enables secondary Chain-Flash across overlapping casts!)
const RECENT_CONDUCTIVE_POOLS = [];
const MAX_TRACKED_POOLS = 21;

function recordConductivePool(x, z, radius, expireSimTime) {
  RECENT_CONDUCTIVE_POOLS.push({ x, z, radius, expireSimTime, chainFlashed: false });
  while (RECENT_CONDUCTIVE_POOLS.length > MAX_TRACKED_POOLS) {
    RECENT_CONDUCTIVE_POOLS.shift();
  }
}

function pruneConductivePools(nowSimTime) {
  for (let i = RECENT_CONDUCTIVE_POOLS.length - 1; i >= 0; i--) {
    const p = RECENT_CONDUCTIVE_POOLS[i];
    if (p.expireSimTime <= nowSimTime || p.expireSimTime - nowSimTime > 20.0) {
      RECENT_CONDUCTIVE_POOLS.splice(i, 1);
    }
  }
}

// Live render snapshot bridge so @16 VFXManager.updateVisuals(THREE, ctx, simState, dt)
// ALWAYS sees the live procedural coolant state even if simState strips custom scratch fields!
let LATEST_RENDER_SNAPSHOT = null;

function createCoolantState(ctx) {
  const b = getBossCoords(ctx?.boss);
  const castId = Math.round((Number(ctx?.simTime ?? ctx?.time ?? 0) * 1000) + Math.abs(b.x * 13 + b.z * 7));
  const st = {
    castId,
    active: true,
    done: false,
    phase: 'windup', // 'windup' | 'spray' | 'busbar_raise' | 'ignite' | 'recovery' | 'done'
    elapsed: 0,
    simTimeAnchor: Number(ctx?.simTime ?? ctx?.time ?? 0),
    mode: 'standard',         // 'standard' | 'lance' | 'moat'
    sweepDir: 1,              // +1 CW (L->R) | -1 CCW (R->L)
    ignitionPattern: 'standard', // 'standard' | 'reverse' | 'pincer'
    lockedYaw: b.yaw,
    originX: b.x,
    originZ: b.z,
    aimLocked: false,
    activeElapsed: 0,
    spraySpawnedCount: 0,
    busbarRaised: false,
    releaseGlintFired: false,
    ignitionStarted: false,
    recoveryStarted: false,
    schedule: [],
    firedScheduleIndices: new Set(),
    nodes: [],
    nozzleTip: { x: b.x, y: b.y + 1.08, z: b.z },
    activeJetTarget: null,
    activeArcs: [],
    eruptions: [],
    // Strict damage-budget bookkeeping (guarantees <= 148 max per cast!)
    scheduledViaGameEngine: false,
    damageDealtThisCast: 0,
    sprayHitConnected: false,
    sprayDamageCommitted: 0,
    nodeHitCount: 0,
    geyserHitConnected: false,
    windupTelegraphId: null,
    visualState: null, // circular alias set right below
  };
  st.visualState = st;
  LATEST_RENDER_SNAPSHOT = st;
  return st;
}

function getOrInitState(ctx) {
  if (!ctx.scratch) ctx.scratch = {};
  if (!ctx.scratch.coolant) {
    ctx.scratch.coolant = createCoolantState(ctx);
  }
  return ctx.scratch.coolant;
}

// ============================================================================
// UNIFIED PURE-SIM STATE MACHINE (Drives @11, @19, and @25 identically!)
// ============================================================================
/**
 * W throws the coolant far and narrow, S pours it close and wide. Everybody rolls forward while they press E, so W only
 * means "far" when the employee really stands beyond the normal arc.
 */
function pickReach(st, ctx, moveY) {
  if (moveY < -0.35) { st.mode = 'moat'; return; }
  if (moveY <= 0.35) return;
  const b = getBossCoords(ctx?.boss);
  const t = ctx?.target || ctx?.aim;
  const far = !t || Math.hypot((t.x ?? t.pos?.x ?? 0) - b.x, (t.z ?? t.pos?.z ?? 0) - b.z) > TUNING.standardOuterRadius - 1.5;
  st.mode = far ? 'lance' : 'standard';
}

function beginWindup(st, ctx) {
  const b = getBossCoords(ctx?.boss);
  const { moveX, moveY } = readInputAxes(ctx);

  st.phase = 'windup';
  st.active = true;
  st.done = false;
  st.elapsed = 0;
  st.lockedYaw = b.yaw;
  st.originX = b.x;
  st.originZ = b.z;
  st.aimLocked = false;
  st.activeElapsed = 0;
  st.spraySpawnedCount = 0;
  st.busbarRaised = false;
  st.releaseGlintFired = false;
  st.ignitionStarted = false;
  st.recoveryStarted = false;
  st.damageDealtThisCast = 0;
  st.sprayHitConnected = false;
  st.sprayDamageCommitted = 0;
  st.nodeHitCount = 0;
  st.geyserHitConnected = false;
  st.firedScheduleIndices.clear();
  st.activeArcs.length = 0;
  st.eruptions.length = 0;
  st.nodes.length = 0;

  st.sweepDir = moveX < -0.25 ? -1 : 1;
  st.mode = 'standard';
  pickReach(st, ctx, moveY);

  // Executive chair kickback on manifold unclamp!
  const fwdX = Math.sin(b.yaw);
  const fwdZ = Math.cos(b.yaw);
  const kick = st.mode === 'moat' ? TUNING.defensiveKickbackSpeed : TUNING.windupKickbackSpeed;
  applyBossImpulseUnified(ctx, -fwdX * kick, -fwdZ * kick, -st.sweepDir * 0.65);

  if (typeof ctx.setPoseHint === 'function') ctx.setPoseHint('coolant_spill');
  emitSfxUnified(ctx, 'p1_08_coolant_splash', {
    pos: { x: b.x, y: 1.0, z: b.z },
    volume: 0.72,
    pitch: st.mode === 'lance' ? 1.18 : 1.05,
  });
  emitVfxUnified(ctx, 'telegraph', {
    pos: { x: b.x, y: 0.04, z: b.z },
    shape: 'cone',
    style: 'coolant',
    color: '#14e8ff',
    radius: st.mode === 'lance' ? TUNING.lanceOuterRadius : st.mode === 'moat' ? TUNING.moatOuterRadius : TUNING.standardOuterRadius,
    halfAngle: (st.mode === 'lance' ? TUNING.lanceArcRad : st.mode === 'moat' ? TUNING.moatArcRad : TUNING.standardArcRad) * 0.5,
    yaw: b.yaw,
    duration: TUNING.windup,
  });

  const arcSpan = st.mode === 'lance' ? TUNING.lanceArcRad : st.mode === 'moat' ? TUNING.moatArcRad : TUNING.standardArcRad;
  const outerR = st.mode === 'lance' ? TUNING.lanceOuterRadius : st.mode === 'moat' ? TUNING.moatOuterRadius : TUNING.standardOuterRadius;
  const innerR = st.mode === 'lance' ? TUNING.lanceInnerRadius : st.mode === 'moat' ? TUNING.moatInnerRadius : TUNING.standardInnerRadius;

  st.windupTelegraphId = emitTelegraphUnified(ctx, {
    shape: TELEGRAPH_SHAPE.ARC,
    x: b.x,
    z: b.z,
    yaw: b.yaw,
    radius: outerR,
    innerRadius: innerR,
    angle: arcSpan,
    duration: TUNING.windup,
    followBoss: true,
    lockBeforeActiveSec: TUNING.windup * (1 - TUNING.trackingLockRatio),
    color: '#14e8ff',
    style: 'coolant',
  });
}

function beginActiveSpray(st, ctx) {
  const b = getBossCoords(ctx?.boss);
  st.phase = 'spray';
  st.aimLocked = true;
  st.activeElapsed = 0;
  st.originX = b.x;
  st.originZ = b.z;
  st.lockedYaw = b.yaw;
  st.scheduledViaGameEngine = false;

  st.nodes = buildPuddleLayout(st.originX, st.originZ, st.lockedYaw, st.sweepDir, st.mode);

  const fwdX = Math.sin(st.lockedYaw);
  const fwdZ = Math.cos(st.lockedYaw);
  applyBossImpulseUnified(ctx, -fwdX * 2.8, -fwdZ * 2.8, st.sweepDir * TUNING.sprayChairSpinVel);

  if (typeof ctx.setPoseHint === 'function') ctx.setPoseHint('coolant_spill');
  emitSfxUnified(ctx, 'p1_08_coolant_splash', {
    pos: { x: st.originX, y: 1.0, z: st.originZ },
    volume: 0.95,
    pitch: st.mode === 'lance' ? 1.14 : 1.0,
  });
  emitCameraUnified(ctx, 0.14, 1.2);
  if (typeof ctx.requestBroadcastShot === 'function') ctx.requestBroadcastShot('wide_action');
}

/** GameEngine calls onActive/onTick a second time in the same step; only what is handed over in that call can hit. */
function isEngineCall(ctx) {
  return typeof ctx?.wasEmitted === 'function';
}

/**
 * The blows of this cast, handed over once in the engine's call: seven jets, then a puddle under each of them that goes
 * off in the very step in which its spark is drawn (the order can still change while the busbar is up).
 */
function scheduleBlows(st, ctx) {
  st.scheduledViaGameEngine = true;
  const igniteStartT = TUNING.sprayDuration + TUNING.busbarDelay;
  if (!st.schedule.length) st.schedule = buildIgnitionSchedule('standard', st.nodes.length, igniteStartT);

  for (let i = 0; i < st.nodes.length; i++) {
    const node = st.nodes[i];
    ctx.spawnHitbox({
      shape: HITBOX_SHAPE.CYLINDER,
      x: node.x,
      y: 0.9,
      z: node.z,
      yaw: node.angle,
      radius: node.radius * 0.95,
      height: 1.65,
      damage: TUNING.sprayDamage,
      staminaDamage: TUNING.sprayStaminaDamage,
      poiseDamage: TUNING.sprayPoiseDamage,
      knockback: TUNING.sprayKnockback,
      damageType: DAMAGE_TYPE.THERMAL,
      hitDelaySec: (i / Math.max(1, st.nodes.length - 1)) * (TUNING.sprayDuration * 0.85),
      durationSec: 0.14,
      destroysProps: true,
      tag: 'coolant_spray_jet',
    });
  }

  const cast = st.castId;
  for (const item of st.schedule) {
    const node = st.nodes[item.nodeIndex];
    ctx.spawnHazard({
      kind: 'coolant_puddle',
      x: node.x,
      z: node.z,
      radius: item.isGeyser ? TUNING.geyserRadius : TUNING.puddleExplosionRadius,
      damage: item.isGeyser ? TUNING.geyserDamage : TUNING.nodeDamage,
      poiseDamage: item.isGeyser ? TUNING.geyserPoiseDamage : TUNING.nodePoiseDamage,
      detonateDelay: item.triggerAt,
      activeDuration: item.isGeyser ? 0.24 : 0.18,
      visualTag: 'coolant_puddle',
      color: item.isGeyser ? '#b8ffd8' : '#14e8ff',
      tick(h, engine) {
        if (h.detonated) return;
        const live = st.castId === cast && engine?.bossController?.attackContext?.scratch?.coolant === st;
        if (!live) { h.expiresAt = -1; return; } // cast broken off: the puddle just lies there
        const plan = st.schedule.find((it) => it.nodeIndex === node.index);
        if (!plan) return;
        h.detonateAt = node.ignited ? engine.simTime : Math.max(engine.simTime + 1 / 60, engine.simTime + plan.triggerAt - st.activeElapsed);
        h.radius = plan.isGeyser ? TUNING.geyserRadius : TUNING.puddleExplosionRadius;
        h.damage = plan.isGeyser ? TUNING.geyserDamage : TUNING.nodeDamage;
        h.expiresAt = h.detonateAt + (plan.isGeyser ? 0.24 : 0.18);
      },
    });
  }
}

function beginRecovery(st, ctx) {
  if (st.recoveryStarted) return;
  st.recoveryStarted = true;
  st.phase = 'recovery';
  st.activeJetTarget = null;
  const b = getBossCoords(ctx?.boss);

  if (typeof ctx.setPoseHint === 'function') ctx.setPoseHint('coolant_steam_vent');
  emitSfxUnified(ctx, 'boss_telegraph_light', {
    pos: { x: b.x, y: 1.1, z: b.z },
    volume: 0.45,
    pitch: 0.62,
  });
  emitVfxUnified(ctx, 'caster_sparks', {
    pos: { x: b.x, y: 0.95, z: b.z },
    color: '#a8f4ff',
    scale: 0.9,
  });
}

function stepCoolantState(st, ctx, elapsed, dt) {
  st.elapsed = elapsed;
  const b = getBossCoords(ctx?.boss);
  const nowSim = Number(ctx?.simTime ?? ctx?.time ?? (st.simTimeAnchor + elapsed));

  // Keep nozzle tip locked to Jett's TRUE right hand (local -X = character right when yaw=0 faces +Z!)
  const charRightX = -Math.cos(b.yaw);
  const charRightZ = Math.sin(b.yaw);
  const fwdX = Math.sin(b.yaw);
  const fwdZ = Math.cos(b.yaw);
  st.nozzleTip.x = b.x + charRightX * 0.40 + fwdX * 0.72;
  st.nozzleTip.y = b.y + 1.04;
  st.nozzleTip.z = b.z + charRightZ * 0.40 + fwdZ * 0.72;

  // Age procedural lightning arcs & volumetric plasma plumes
  for (let i = st.activeArcs.length - 1; i >= 0; i--) {
    st.activeArcs[i].age += dt;
    if (st.activeArcs[i].age >= st.activeArcs[i].life) st.activeArcs.splice(i, 1);
  }
  for (let i = st.eruptions.length - 1; i >= 0; i--) {
    st.eruptions[i].age += dt;
    if (st.eruptions[i].age >= st.eruptions[i].life) st.eruptions.splice(i, 1);
  }

  // ---- STAGE 0: WINDUP ----
  if (elapsed < TUNING.windup) {
    const ratio = elapsed / TUNING.windup;
    const { moveX, moveY } = readInputAxes(ctx);
    if (ratio < TUNING.trackingLockRatio) {
      if (Math.abs(moveX) > 0.30) st.sweepDir = moveX < 0 ? -1 : 1;
      pickReach(st, ctx, moveY);
      st.originX = b.x;
      st.originZ = b.z;
      st.lockedYaw = b.yaw;
    } else if (!st.aimLocked) {
      st.aimLocked = true;
      emitVfxUnified(ctx, 'hit', {
        pos: { ...st.nozzleTip },
        color: '#7cffef',
        scale: 0.7,
      });
    }
    return 'windup';
  }

  // Ensure spray initialized cleanly even if caller didn't separately call onActive
  if (st.nodes.length === 0) {
    beginActiveSpray(st, ctx);
  }

  const activeT = elapsed - TUNING.windup;
  st.activeElapsed = activeT;

  // ---- STAGE 1A: PRESSURIZED COOLANT SPRAY (0.00s .. 0.44s) ----
  if (activeT <= TUNING.sprayDuration + dt) {
    st.phase = 'spray';
    const prog = clamp(activeT / TUNING.sprayDuration, 0, 1);
    const targetCount = Math.min(st.nodes.length, Math.floor(prog * st.nodes.length) + 1);

    while (st.spraySpawnedCount < targetCount) {
      const node = st.nodes[st.spraySpawnedCount];
      st.spraySpawnedCount++;

      node.spawned = true;
      node.spawnTime = activeT;
      st.activeJetTarget = { x: node.x, y: 0.05, z: node.z };

      // Spray damage strictly capped to 1 spray connect per cast via shared hitOnceKey & guard!
      const allowSprayDmg = !st.scheduledViaGameEngine && !st.sprayHitConnected && st.damageDealtThisCast < TUNING.maxTotalDamagePerCast;
      const sprayDmg = allowSprayDmg
        ? Math.min(TUNING.sprayDamage, TUNING.maxTotalDamagePerCast - st.damageDealtThisCast)
        : 0;

      if (sprayDmg > 0) {
        emitHitboxUnified(ctx, {
          shape: HITBOX_SHAPE.CYLINDER,
          x: node.x,
          y: 0,
          z: node.z,
          yaw: node.angle,
          radius: node.radius * 0.95,
          height: 1.65,
          damage: sprayDmg,
          staminaDamage: TUNING.sprayStaminaDamage,
          poiseDamage: TUNING.sprayPoiseDamage,
          knockback: TUNING.sprayKnockback,
          damageType: DAMAGE_TYPE.THERMAL,
          unblockable: false,
          isGrab: false,
          destroysProps: true,
          durationSec: 0.12,
          hitstop: TUNING.sprayHitstop,
          tag: 'coolant_spray_jet',
          hitOnceKey: `coolant_spray_${st.castId}`, // shared key: target takes spray at most ONCE!
          nodeIndex: node.index,
        });
      }

      // Spawn persistent conductive coolant puddle hazard on the floor (matches AttackSynergyEngine 'coolant_puddle'!)
      if (!st.scheduledViaGameEngine && typeof ctx.spawnHazard === 'function') {
        const nodeDelay = (TUNING.sprayDuration - activeT) + TUNING.busbarDelay + node.index * TUNING.dominoStep;
        node.hazardId = ctx.spawnHazard({
          id: `coolant_pool_${st.castId}_${node.index}`,
          kind: 'coolant_puddle',
          owner: 'boss',
          x: node.x,
          z: node.z,
          pos: { x: node.x, y: 0.04, z: node.z },
          radius: node.radius,
          damage: node.index === st.nodes.length - 1 ? TUNING.geyserDamage : TUNING.nodeDamage,
          detonateDelaySec: nodeDelay,
          duration: TUNING.wetPuddleDuration,
          conductive: true,
          damagePerSec: 0,
          moveSpeedMult: TUNING.wetMoveSpeedMult,
          staminaRegenMult: TUNING.wetStaminaRegenMult,
          detonateAt: nowSim + nodeDelay,
          visualTag: 'coolant_puddle',
          color: '#14e8ff',
        });
      }

      recordConductivePool(node.x, node.z, node.radius, nowSim + TUNING.wetPuddleDuration);
      wreckPropsUnified(ctx, node.x, node.z, node.radius * 1.15, 7.5);

      // Fires @16 VFXManager's native GLSL iridescent coolant puddle decal!
      emitVfxUnified(ctx, 'coolant_splash', {
        pos: { x: node.x, y: 0.05, z: node.z },
        from: { ...st.nozzleTip },
        radius: node.radius,
        duration: TUNING.wetPuddleDuration,
        color: '#14e8ff',
        nodeIndex: node.index,
      });
    }

    // Swivel chair smoothly along the sweeping pressurized jet
    if (ctx.boss && st.nodes.length > 0) {
      const lastIdx = Math.max(0, st.spraySpawnedCount - 1);
      const aimAngle = st.nodes[lastIdx].angle;
      const delta = wrapAngle(aimAngle - b.yaw);
      if (typeof ctx.boss.yaw === 'number') {
        ctx.boss.yaw = wrapAngle(b.yaw + clamp(delta, -4.5 * dt, 4.5 * dt));
      }
    }
    return 'active';
  }

  // ---- STAGE 1B: 135 kW COPPER BUSBAR BAIT PAUSE (0.44s .. 0.98s) ----
  const igniteStartT = TUNING.sprayDuration + TUNING.busbarDelay;
  if (activeT < igniteStartT) {
    st.phase = 'busbar_raise';
    st.activeJetTarget = null;
    const pauseT = activeT - TUNING.sprayDuration;
    const pauseRatio = clamp(pauseT / TUNING.busbarDelay, 0, 1);

    if (!st.busbarRaised) {
      st.busbarRaised = true;
      const { moveY, held } = readInputAxes(ctx);
      if (moveY < -0.35 || held) st.ignitionPattern = 'reverse';
      else if (moveY > 0.35) st.ignitionPattern = 'pincer';
      else st.ignitionPattern = 'standard';

      st.schedule = buildIgnitionSchedule(st.ignitionPattern, st.nodes.length, igniteStartT);

      // Spawn crisp staggered floor ignition telegraphs (fair for humans & @51 AI!)
      for (const item of st.schedule) {
        const node = st.nodes[item.nodeIndex];
        node.isGeyser = item.isGeyser;
        const timeUntilPop = Math.max(0.15, item.triggerAt - activeT);
        node.telegraphId = emitTelegraphUnified(ctx, {
          shape: TELEGRAPH_SHAPE.CIRCLE,
          x: node.x,
          z: node.z,
          yaw: node.angle,
          radius: item.isGeyser ? TUNING.geyserRadius : TUNING.puddleExplosionRadius,
          duration: timeUntilPop,
          followBoss: false,
          delayPulse: true,
          color: item.isGeyser ? '#b8ffd8' : '#14e8ff',
          style: item.isGeyser ? 'emerald' : 'coolant',
        });
      }

      if (typeof ctx.setPoseHint === 'function') ctx.setPoseHint('coolant_busbar_raise');
      emitSfxUnified(ctx, 'boss_telegraph_heavy', {
        pos: { x: b.x, y: 1.5, z: b.z },
        volume: 0.88,
        pitch: st.ignitionPattern === 'reverse' ? 1.15 : st.ignitionPattern === 'pincer' ? 1.24 : 1.05,
      });
    }

    for (const item of st.schedule) {
      const node = st.nodes[item.nodeIndex];
      const leadBias = 1.0 - item.waveOrder * 0.08;
      node.charge = clamp(pauseRatio * (0.85 + 0.35 * leadBias), 0, 1);
    }

    // Wet-coolant traction / stamina-regen pressure while target stands on live pool
    if (ctx.target && typeof ctx.applyTargetDebuff === 'function') {
      const tx = Number(ctx.target.x ?? ctx.target.pos?.x ?? 0);
      const tz = Number(ctx.target.z ?? ctx.target.pos?.z ?? 0);
      for (const node of st.nodes) {
        const dx = tx - node.x;
        const dz = tz - node.z;
        if (dx * dx + dz * dz <= node.radius * node.radius) {
          ctx.applyTargetDebuff('coolant_soaked', 0.25, TUNING.wetStaminaRegenMult);
          break;
        }
      }
    }

    // Crisp 0.10s Release Glint right before the Copper Busbar slams down!
    if (!st.releaseGlintFired && (igniteStartT - activeT) <= TUNING.releaseGlintLeadSec) {
      st.releaseGlintFired = true;
      emitVfxUnified(ctx, 'heavy_hit', {
        pos: { x: b.x, y: 1.85, z: b.z },
        color: '#fff3c4',
        scale: 1.1,
      });
      emitSfxUnified(ctx, 'p1_08_coolant_ignite', {
        pos: { x: b.x, y: 1.4, z: b.z },
        volume: 0.78,
        pitch: 1.25,
      });
    }
    return 'active';
  }

  // ---- STAGE 1C: DOMINO VOLTAGE IGNITION & 135 kW THERMAL OVERLOAD GEYSER ----
  if (activeT <= TUNING.active + dt) {
    st.phase = 'ignite';

    if (!st.ignitionStarted) {
      st.ignitionStarted = true;
      if (typeof ctx.setPoseHint === 'function') ctx.setPoseHint('coolant_spill');
      emitCameraUnified(ctx, 0.28, 2.4);
      if (typeof ctx.requestBroadcastShot === 'function') ctx.requestBroadcastShot('dramatic_low');
    }

    for (let sIdx = 0; sIdx < st.schedule.length; sIdx++) {
      if (st.firedScheduleIndices.has(sIdx)) continue;
      const item = st.schedule[sIdx];
      if (activeT < item.triggerAt) continue;

      st.firedScheduleIndices.add(sIdx);
      const node = st.nodes[item.nodeIndex];
      node.ignited = true;
      node.igniteTime = activeT;
      node.charge = 1.0;

      // Enforce strict Archetype 3 damage cap per cast (<= 148 total!)
      const remainingBudget = Math.max(0, TUNING.maxTotalDamagePerCast - st.damageDealtThisCast);
      const rawDmg = item.isGeyser ? TUNING.geyserDamage : TUNING.nodeDamage;
      const cappedDmg = (!st.scheduledViaGameEngine && remainingBudget > 0) ? Math.min(rawDmg, remainingBudget) : 0;

      if (cappedDmg > 0) {
        emitHitboxUnified(ctx, {
          shape: HITBOX_SHAPE.CYLINDER,
          x: node.x,
          y: 0,
          z: node.z,
          yaw: node.angle,
          radius: item.isGeyser ? TUNING.geyserRadius : TUNING.puddleExplosionRadius,
          height: item.isGeyser ? 5.2 : 3.2,
          damage: cappedDmg,
          staminaDamage: item.isGeyser ? TUNING.geyserStaminaDamage : TUNING.nodeStaminaDamage,
          poiseDamage: item.isGeyser ? TUNING.geyserPoiseDamage : TUNING.nodePoiseDamage,
          knockback: item.isGeyser ? TUNING.geyserKnockback : TUNING.nodeKnockback,
          damageType: DAMAGE_TYPE.SILICON_ENERGY,
          unblockable: false,
          guardBreak: item.isGeyser,
          isGrab: false,
          destroysProps: true,
          durationSec: item.isGeyser ? 0.18 : 0.14,
          hitstop: item.isGeyser ? TUNING.geyserHitstop : TUNING.nodeHitstop,
          isRollCatchWindow: true,
          tag: item.isGeyser ? 'coolant_overload_geyser' : 'coolant_voltage_node',
          // Normal nodes share wave hitOnceKey so adjacent puddles don't unfairly double-hit;
          // Final 135 kW Geyser has its own key as the dramatic climax beat!
          hitOnceKey: item.isGeyser
            ? `coolant_geyser_${st.castId}`
            : `coolant_wave_${st.castId}_${Math.floor(item.waveOrder / 2)}`,
          nodeIndex: node.index,
        });
      }

      wreckPropsUnified(
        ctx,
        node.x,
        node.z,
        item.isGeyser ? TUNING.geyserRadius * 1.45 : TUNING.puddleExplosionRadius * 1.25,
        item.isGeyser ? 16.0 : 10.5
      );

      // Register procedural jagged 3D lightning bolt segment (longer life on initial Busbar strike so hand-to-floor arc blazes clearly!)
      const fromNode = item.fromIndex >= 0 ? st.nodes[item.fromIndex] : null;
      const busbarHandX = b.x - Math.cos(b.yaw) * 0.34 + Math.sin(b.yaw) * 0.62;
      const busbarHandZ = b.z + Math.sin(b.yaw) * 0.34 + Math.cos(b.yaw) * 0.62;
      const fromX = fromNode ? fromNode.x : busbarHandX;
      const fromY = fromNode ? 0.42 : 1.15;
      const fromZ = fromNode ? fromNode.z : busbarHandZ;
      const isBusbarLead = item.fromIndex < 0;

      st.activeArcs.push({
        fromX, fromY, fromZ,
        toX: node.x, toY: 0.28, toZ: node.z,
        age: 0,
        life: item.isGeyser ? 0.50 : isBusbarLead ? 0.44 : 0.36,
        isGeyser: item.isGeyser || isBusbarLead,
        seed: node.seed * 7.3,
      });

      if (item.fromIndexAlt != null && st.nodes[item.fromIndexAlt]) {
        const alt = st.nodes[item.fromIndexAlt];
        st.activeArcs.push({
          fromX: alt.x, fromY: 0.35, fromZ: alt.z,
          toX: node.x, toY: 0.25, toZ: node.z,
          age: 0,
          life: 0.42,
          isGeyser: true,
          seed: node.seed * 13.7,
        });
      }

      st.eruptions.push({
        x: node.x,
        z: node.z,
        age: 0,
        life: item.isGeyser ? 0.78 : 0.52,
        radius: item.isGeyser ? TUNING.geyserRadius : TUNING.puddleExplosionRadius,
        isGeyser: item.isGeyser,
      });

      // Trigger @16 VFXManager coolant ignition + shockwave on final 135 kW Geyser!
      const wavePitch = 0.92 + item.waveOrder * 0.08;
      emitSfxUnified(ctx, 'p1_08_coolant_ignite', {
        pos: { x: node.x, y: 0.8, z: node.z },
        volume: item.isGeyser ? 1.0 : 0.82,
        pitch: item.isGeyser ? 0.88 : wavePitch,
      });
      emitVfxUnified(ctx, 'coolant_ignite', {
        pos: { x: node.x, y: 0.1, z: node.z },
        radius: item.isGeyser ? TUNING.geyserRadius : TUNING.puddleExplosionRadius,
      });
      if (item.isGeyser) {
        emitVfxUnified(ctx, 'shockwave', {
          pos: { x: node.x, y: 0.12, z: node.z },
          radius: TUNING.geyserRadius * 2.1,
          duration: 0.52,
          color: '#14e8ff',
          dome: true,
        });
        emitCameraUnified(ctx, 0.52, 4.5);

        // Cross-cast Conductive Chain-Flash to nearby lingering pools
        pruneConductivePools(nowSim);
        let flashCount = 0;
        for (const pool of RECENT_CONDUCTIVE_POOLS) {
          if (pool.chainFlashed || flashCount >= 2) continue;
          const dx = pool.x - node.x;
          const dz = pool.z - node.z;
          const d2 = dx * dx + dz * dz;
          if (d2 > 0.8 && d2 <= TUNING.chainFlashRadius * TUNING.chainFlashRadius) {
            pool.chainFlashed = true;
            flashCount++;
            const bonusBudget = Math.max(0, TUNING.maxTotalDamagePerCast - st.damageDealtThisCast);
            if (bonusBudget > 0) {
              emitHitboxUnified(ctx, {
                shape: HITBOX_SHAPE.CYLINDER,
                x: pool.x,
                y: 0,
                z: pool.z,
                radius: pool.radius * 0.95,
                height: 2.5,
                damage: Math.min(TUNING.chainFlashDamage, bonusBudget),
                staminaDamage: 16,
                poiseDamage: 14,
                knockback: 4.5,
                damageType: DAMAGE_TYPE.SILICON_ENERGY,
                durationSec: 0.12,
                tag: 'coolant_chain_flash',
                hitOnceKey: `coolant_chain_${st.castId}_${flashCount}`,
              });
            }
            st.activeArcs.push({
              fromX: node.x, fromY: 0.9, fromZ: node.z,
              toX: pool.x, toY: 0.2, toZ: pool.z,
              age: 0,
              life: 0.34,
              isGeyser: false,
              seed: (pool.x + pool.z) * 5.1,
            });
            emitVfxUnified(ctx, 'coolant_ignite', {
              pos: { x: pool.x, y: 0.1, z: pool.z },
              radius: pool.radius,
            });
          }
        }
      }

      // Lingering scorched dielectric residue hazard
      if (!st.scheduledViaGameEngine && typeof ctx.spawnHazard === 'function') {
        ctx.spawnHazard({
          id: `coolant_residue_${st.castId}_${node.index}`,
          kind: 'coolant_puddle',
          owner: 'boss',
          x: node.x,
          z: node.z,
          pos: { x: node.x, y: 0.03, z: node.z },
          radius: node.radius * 0.9,
          damage: 0,
          detonateDelaySec: TUNING.residueDuration,
          duration: TUNING.residueDuration,
          conductive: true,
          damagePerSec: 0,
          staminaRegenMult: TUNING.residueStaminaRegenMult,
          visualTag: 'coolant_scorch',
        });
      }
    }
    return 'active';
  }

  // ---- STAGE 2: HONEST RECOVERY (Steam-Vent Punish Window) ----
  beginRecovery(st, ctx);

  if (elapsed >= TUNING.windup + TUNING.active + TUNING.recovery) {
    st.phase = 'done';
    st.active = false;
    st.done = true;
    return 'done';
  }
  return 'recovery';
}

// ============================================================================
// CANONICAL ATTACK EXPORT (Bridges @11, @19, @25, and @16 seamlessly!)
// ============================================================================
export const attack = {
  // Identity & Locked Slot Binding
  id: 'p1_coolant_spill',
  phase: 1,
  slot: ATTACK_SLOTS.DEPLOY_TAP, // Canonical @11 6x2 enum ('DEPLOY_TAP' = E/Y Tap)
  altSlots: ['special_back', 'slot4_tap'],
  name: 'Liquid-Coolant Arc & Ignite',
  shortName: 'Coolant Ignite',
  subtitle: '135 kW Thermal Overload',
  tacticalRole: 'Conductive coolant moat -> delayed Copper Busbar domino ignition (steer S/W to flip wave!)',
  shortDesc: 'Pressurized coolant arc -> delayed 135 kW Copper Busbar chain-lightning. Steer S/W to reverse or pincer!',
  category: 'zone',
  archetype: 'multi_beat_zoning',

  // Flat @11 contract frame data
  windupSec: TUNING.windup,
  activeSec: TUNING.active,
  recoverySec: TUNING.recovery,
  cooldownSec: TUNING.cooldown,
  heatCost: TUNING.heatCost,
  overclockGain: TUNING.ultGain,
  overclockCost: 0,
  minRange: TUNING.minRange,
  maxRange: TUNING.maxRange,
  trackingSpeedMult: 0.42,
  canFeint: true,
  isDelayedRollCatch: true,
  isAntiHeal: true,
  isGrab: false,
  isUnblockable: false,
  hasHyperArmor: true,
  maxComboSteps: 1,

  // Nested @25 registry contract metadata
  timing: {
    windup: TUNING.windup,
    active: TUNING.active,
    recovery: TUNING.recovery,
    total: TUNING.windup + TUNING.active + TUNING.recovery,
    holdWindow: null,
    comboSteps: null,
  },
  resources: {
    cooldown: TUNING.cooldown,
    heatCost: TUNING.heatCost,
    ultCost: TUNING.ultCost,
    ultGain: TUNING.ultGain,
  },
  combat: {
    damage: TUNING.damage,
    poiseDamage: TUNING.poiseDamage,
    staminaPressure: TUNING.staminaPressure,
    minRange: TUNING.minRange,
    maxRange: TUNING.maxRange,
    hyperArmor: TUNING.hyperArmor,
    turnRate: TUNING.turnRate,
    hitstop: TUNING.hitstop,
    unblockable: false,
    unparryable: true,
    guardBreak: true,
    antiHeal: true,
    roomDestruction: 0.55,
    rollCatchScore: 0.90,
  },

  tags: [
    'zone',
    'trap',
    'delayed',
    'multi_beat',
    'electric',
    'stamina_drain',
    'anti_heal',
    'roll_catch',
    'steerable',
    'room_wreck',
  ],

  worklinkHints: {
    family: 'coolant_zone',
    apparentWindupSec: TUNING.windup,
    delayedImpactSec: TUNING.windup + TUNING.sprayDuration + TUNING.busbarDelay,
    safePockets: ['behind_boss', 'inner_point_blank', 'outside_arc'],
    calloutLines: [
      "Don't punish right after the coolant spray—watch the copper busbar!",
      "He's running 135 kilowatts through the puddles—roll against the spark wave!",
      "Careful, he reversed the busbar arc! Don't blindly roll inward!",
    ],
  },

  telegraph: {
    shape: TELEGRAPH_SHAPE.ARC,
    radius: TUNING.standardOuterRadius,
    innerRadius: TUNING.standardInnerRadius,
    angle: TUNING.standardArcRad,
    offsetForward: 0,
    followBoss: true,
    lockBeforeActiveSec: 0.15,
    color: '#14e8ff',
    style: 'coolant',
  },

  // Dynamic multi-beat hitboxes are spawned in stepCoolantState to avoid duplicate spawns
  hitboxes: [],

  // Animation & Canonical Audio IDs (@23 boss-anim + @88 audio-budget + @90 voice-boss-manifest)
  animId: 'p1_coolant_spill',
  animPose: 'coolant_spill',
  voiceKey: 'boss_p1_08_coolant',
  voiceAltKey: 'boss_p1_08_coolant_alt',
  barkLines: [
    'Direct to chip. High voltage.',
    'Direct-to-chip liquid cooling. Mind the floor.',
  ],
  sfx: {
    telegraph: 'boss_telegraph_light',
    active: 'p1_08_coolant_splash',
    detonate: 'p1_08_coolant_ignite',
    secondary: 'p1_08_coolant_ignite',
    impact: 'p1_08_coolant_ignite',
    bark: 'boss_p1_08_coolant',
  },
  sfxWindup: 'boss_telegraph_light',
  sfxActive: 'p1_08_coolant_splash',
  sfxDetonate: 'p1_08_coolant_ignite',

  // ==========================================================================
  // LIFECYCLE ADAPTERS: @25 P1AttackRegistry (onStart / onUpdate / onCancel)
  // ==========================================================================
  onStart(ctx) {
    const st = createCoolantState(ctx);
    beginWindup(st, ctx);
    return st;
  },

  onUpdate(inst, ctx, dt = 1 / 60) {
    if (!inst) return 'done';
    const nextElapsed = (inst.elapsed || 0) + (Number(dt) || 1 / 60);
    return stepCoolantState(inst, ctx, nextElapsed, Number(dt) || 1 / 60);
  },

  onCancel(inst, _ctx, _reason) {
    if (inst) {
      inst.active = false;
      inst.done = true;
      inst.phase = 'done';
      inst.activeJetTarget = null;
    }
  },

  // ==========================================================================
  // LIFECYCLE ADAPTERS: @11 game-engine.js (onWindup / onActive / onTick / onRecovery / onHit)
  // ==========================================================================
  onWindup(ctx) {
    const st = getOrInitState(ctx);
    beginWindup(st, ctx);
  },

  onActive(ctx) {
    const st = getOrInitState(ctx);
    if (isEngineCall(ctx)) {
      if (st.nodes.length) scheduleBlows(st, ctx);
      return;
    }
    st.activeSince = Number(ctx.elapsed) || 0;
    beginActiveSpray(st, ctx);
  },

  onTick(ctx) {
    if (isEngineCall(ctx)) return; // the controller has just moved this cast's clock
    const st = getOrInitState(ctx);
    const dt = Number(ctx.dt || 1 / 60);
    let elapsed = Number(ctx.elapsed ?? (st.elapsed + dt));
    // A chained or feinted-out-of windup can be shorter than the written one: count from when the spray really began
    if (st.activeSince != null) elapsed = TUNING.windup + (elapsed - st.activeSince);
    else elapsed = Math.min(elapsed, TUNING.windup * 0.999);
    stepCoolantState(st, ctx, elapsed, dt);
  },

  onRecovery(ctx) {
    const st = getOrInitState(ctx);
    beginRecovery(st, ctx);
  },

  // Over, feinted or broken off: hose and busbar leave Jett's hands, the puddles dry up by themselves
  onEnd(ctx) {
    const st = ctx?.scratch?.coolant;
    if (!st) return;
    st.phase = 'done';
    st.active = false;
    st.done = true;
    st.activeJetTarget = null;
  },

  onHit(ctx, hitResult) {
    const st = getOrInitState(ctx);
    const dmg = Number(hitResult?.damage ?? 0);
    const tag = hitResult?.tag || '';

    // Prevent double-counting spray hits if a harness invokes onHit per cylinder
    if (tag === 'coolant_spray_jet') {
      if (st.sprayHitConnected) return;
      st.sprayHitConnected = true;
      st.damageDealtThisCast = Math.min(TUNING.maxTotalDamagePerCast, st.damageDealtThisCast + dmg);
      if (typeof ctx.applyTargetDebuff === 'function') {
        ctx.applyTargetDebuff('coolant_soaked', 2.4, TUNING.wetStaminaRegenMult);
      }
      emitCameraUnified(ctx, 0.14, 0.8);
      return;
    }

    if (dmg > 0) {
      st.damageDealtThisCast = Math.min(TUNING.maxTotalDamagePerCast, st.damageDealtThisCast + dmg);
    }
    if (tag === 'coolant_overload_geyser') {
      st.geyserHitConnected = true;
      emitCameraUnified(ctx, 0.45, 3.8);
      emitVfxUnified(ctx, 'heavy_hit', {
        pos: hitResult?.pos || (ctx.target ? { x: ctx.target.x, y: 1.0, z: ctx.target.z } : null),
        color: '#b8ffd8',
        scale: 1.5,
      });
    } else {
      st.nodeHitCount++;
      emitCameraUnified(ctx, 0.26, 2.0);
      emitVfxUnified(ctx, 'hit', {
        pos: hitResult?.pos || (ctx.target ? { x: ctx.target.x, y: 1.0, z: ctx.target.z } : null),
        color: '#14e8ff',
        scale: 1.2,
      });
    }
  },

  // ==========================================================================
  // LIFECYCLE ADAPTERS: @19 boss-controller.js (onWindupStart / onWindupTick / onActiveStart / onActiveTick)
  // ==========================================================================
  onWindupStart(attackCtx) {
    const st = getOrInitState(attackCtx);
    beginWindup(st, attackCtx);
  },

  onWindupTick(attackCtx, dt, progress) {
    const st = getOrInitState(attackCtx);
    const stepDt = Number(dt || 1 / 60);
    const elapsed = clamp(Number(progress ?? 0), 0, 0.999) * TUNING.windup;
    stepCoolantState(st, attackCtx, elapsed, stepDt);
  },

  onActiveStart(attackCtx) {
    const st = getOrInitState(attackCtx);
    // Avoid re-initializing if GameEngine._materializeBossAttackActive already called onActive()
    if (!st.scheduledViaGameEngine) {
      beginActiveSpray(st, attackCtx);
    }
  },

  onActiveTick(attackCtx, dt, progress) {
    const st = getOrInitState(attackCtx);
    const stepDt = Number(dt || 1 / 60);
    const elapsed = TUNING.windup + clamp(Number(progress ?? 0), 0, 1) * TUNING.active;
    stepCoolantState(st, attackCtx, elapsed, stepDt);
  },

  // ==========================================================================
  // BESPOKE AAA THREE.JS + CUSTOM GLSL VISUALS (Headless-Safe — receives THREE!)
  // Works with BOTH @16 VFXManager (THREE, ctx, simState, dt) AND @25 (THREE, ctx, visHandle, inst, dt)
  // ==========================================================================

  createVisuals(THREE, ctx = {}) {
    if (!THREE) return null;

    const root = new THREE.Group();
    root.name = 'Attack08_CoolantArcIgnite_VFX';
    root.visible = false;

    // ------------------------------------------------------------------------
    // 1. VGX-7200 LIQUID-COOLANT MANIFOLD + 135 kW POLISHED COPPER BUSBAR
    // ------------------------------------------------------------------------
    const propGroup = new THREE.Group();
    propGroup.name = 'VGX7200_Manifold_And_Busbar';
    root.add(propGroup);

    const titaniumMat = new THREE.MeshStandardMaterial({
      color: 0x3b444f,
      metalness: 0.92,
      roughness: 0.24,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd4a448,
      metalness: 0.94,
      roughness: 0.22,
    });
    const coolantGlowMat = new THREE.MeshStandardMaterial({
      color: 0x0af0d8,
      emissive: 0x14ff99,
      emissiveIntensity: 2.4,
      roughness: 0.15,
      metalness: 0.1,
    });
    const copperBusbarMat = new THREE.MeshStandardMaterial({
      color: 0xd87a3c,
      emissive: 0xff6e24,
      emissiveIntensity: 0.4,
      metalness: 0.95,
      roughness: 0.18,
    });

    const manifoldGroup = new THREE.Group();
    const barrelGeo = new THREE.CylinderGeometry(0.075, 0.095, 0.62, 12);
    barrelGeo.rotateX(Math.PI / 2);
    manifoldGroup.add(new THREE.Mesh(barrelGeo, titaniumMat));

    const collarGeo = new THREE.CylinderGeometry(0.105, 0.105, 0.11, 12);
    collarGeo.rotateX(Math.PI / 2);
    const collarMesh = new THREE.Mesh(collarGeo, brassMat);
    collarMesh.position.z = 0.22;
    manifoldGroup.add(collarMesh);

    const tubeGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.48, 8);
    tubeGeo.rotateX(Math.PI / 2);
    const tubeMesh = new THREE.Mesh(tubeGeo, coolantGlowMat);
    tubeMesh.position.set(0, 0.085, -0.02);
    manifoldGroup.add(tubeMesh);

    const tipGeo = new THREE.CylinderGeometry(0.055, 0.082, 0.14, 12);
    tipGeo.rotateX(Math.PI / 2);
    const tipMesh = new THREE.Mesh(tipGeo, titaniumMat);
    tipMesh.position.z = 0.36;
    manifoldGroup.add(tipMesh);
    propGroup.add(manifoldGroup);

    // 135 kW Polished Twin-Rail Copper Busbar (foreshadows Phase 2 Silicon Seraph busbars!)
    const busbarGroup = new THREE.Group();
    const railGeo = new THREE.BoxGeometry(0.036, 0.86, 0.048);
    const railL = new THREE.Mesh(railGeo, copperBusbarMat);
    railL.position.x = -0.042;
    const railR = new THREE.Mesh(railGeo, copperBusbarMat);
    railR.position.x = 0.042;
    busbarGroup.add(railL, railR);

    const clampGeo = new THREE.BoxGeometry(0.16, 0.07, 0.075);
    const clampTop = new THREE.Mesh(clampGeo, titaniumMat);
    clampTop.position.y = 0.22;
    const clampBot = new THREE.Mesh(clampGeo, titaniumMat);
    clampBot.position.y = -0.22;
    const emeraldBridge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.36, 0.03), coolantGlowMat);
    busbarGroup.add(clampTop, clampBot, emeraldBridge);

    // Crisp 3-plane crossed anamorphic plasma arc flare (replaces blocky octahedron!)
    const arcCrownMesh = new THREE.Group();
    arcCrownMesh.position.y = 0.48;
    const starMat = new THREE.MeshBasicMaterial({
      color: 0x88fff8,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const spikeGeoA = new THREE.PlaneGeometry(0.56, 0.08);
    const spikeGeoB = new THREE.PlaneGeometry(0.08, 0.56);
    const spikeGeoC = new THREE.PlaneGeometry(0.36, 0.05);
    const s1 = new THREE.Mesh(spikeGeoA, starMat);
    const s2 = new THREE.Mesh(spikeGeoB, starMat);
    const s3 = new THREE.Mesh(spikeGeoC, starMat);
    s3.rotation.y = Math.PI * 0.5;
    s3.rotation.z = Math.PI * 0.25;
    arcCrownMesh.add(s1, s2, s3);
    busbarGroup.add(arcCrownMesh);
    busbarGroup.visible = false;
    propGroup.add(busbarGroup);

    // ------------------------------------------------------------------------
    // 2. SHADER #1: INSTANCED IRIDESCENT LIQUID-COOLANT PUDDLES (1 Draw Call, 1 Shader!)
    // ------------------------------------------------------------------------
    const puddleCount = TUNING.puddleCount;
    const puddleGeo = new THREE.PlaneGeometry(2.0, 2.0, 1, 1);
    puddleGeo.rotateX(-Math.PI / 2);
    const puddleParamsData = new Float32Array(puddleCount * 4); // charge, ignited, cooldown, opacity
    const puddleMetaData = new Float32Array(puddleCount * 2);   // seed, isGeyser
    for (let i = 0; i < puddleCount; i++) {
      puddleMetaData[i * 2 + 0] = (i + 1) * 1.73;
      puddleMetaData[i * 2 + 1] = 0;
    }
    const puddleParamsAttr = new THREE.InstancedBufferAttribute(puddleParamsData, 4);
    puddleParamsAttr.setUsage(THREE.DynamicDrawUsage);
    const puddleMetaAttr = new THREE.InstancedBufferAttribute(puddleMetaData, 2);
    puddleMetaAttr.setUsage(THREE.DynamicDrawUsage);
    puddleGeo.setAttribute('aPuddleParams', puddleParamsAttr);
    puddleGeo.setAttribute('aPuddleMeta', puddleMetaAttr);

    const puddleMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      uniforms: { uTime: { value: 0 } },
      vertexShader: /* glsl */ `
        attribute vec4 aPuddleParams;
        attribute vec2 aPuddleMeta;
        varying vec2 vUv;
        varying vec4 vParams;
        varying vec2 vMeta;
        void main() {
          vUv = uv;
          vParams = aPuddleParams;
          vMeta = aPuddleMeta;
          vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        varying vec2 vUv;
        varying vec4 vParams; // x=charge, y=ignited, z=cooldown, w=opacity
        varying vec2 vMeta;   // x=seed, y=isGeyser

        float hash21(vec2 p) {
          p = fract(p * vec2(127.1, 311.7));
          p += dot(p, p + 34.53);
          return fract(p.x * p.y);
        }

        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
            mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }

        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          mat2 r = mat2(0.8, -0.6, 0.6, 0.8);
          for (int i = 0; i < 4; i++) {
            v += a * noise(p);
            p = r * p * 2.05 + vec2(11.3, 19.7);
            a *= 0.5;
          }
          return v;
        }

        float ridgeVeins(vec2 p, float t) {
          float n1 = abs(noise(p * 3.8 + vec2(t * 1.6, -t * 1.1)) - 0.5) * 2.0;
          float n2 = abs(noise(p * 7.6 - vec2(t * 2.4, t * 1.9)) - 0.5) * 2.0;
          float v1 = pow(clamp(1.0 - n1, 0.0, 1.0), 7.5);
          float v2 = pow(clamp(1.0 - n2, 0.0, 1.0), 6.0) * 0.65;
          return clamp(v1 + v2, 0.0, 1.0);
        }

        void main() {
          float uCharge = vParams.x;
          float uIgnited = vParams.y;
          float uCooldown = vParams.z;
          float uOpacity = vParams.w;
          float uSeed = vMeta.x;
          float uIsGeyser = vMeta.y;

          if (uOpacity < 0.01) discard;
          vec2 p = vUv * 2.0 - 1.0;
          float r = length(p);
          if (r > 1.0) discard;

          vec2 sp = p * 2.3 + vec2(uSeed * 3.1, uSeed * 1.7);
          float blob = fbm(sp + vec2(uTime * 0.14, -uTime * 0.11));
          float splashLobes = sin(atan(p.y, p.x) * 5.0 + uSeed * 4.0) * 0.08;
          float dist = r + (blob - 0.5) * 0.42 + splashLobes;
          float mask = 1.0 - smoothstep(0.68, 0.94, dist);
          if (mask < 0.01) discard;

          float ripple = sin(dist * 18.0 - uTime * 4.2 + blob * 5.5) * 0.5 + 0.5;
          float rimMeniscus = smoothstep(0.55, 0.82, dist) * mask;
          float specSheen = smoothstep(0.62, 0.96, noise(p * 6.0 + vec2(uTime * 0.85, -uTime * 0.4)));

          vec3 deepLiquid = vec3(0.012, 0.14, 0.21);
          vec3 brightCyan = vec3(0.05, 0.82, 0.96);
          vec3 verdantGlow = vec3(0.12, 1.38, 0.58);
          vec3 col = mix(deepLiquid, brightCyan, 0.34 + 0.30 * ripple + 0.28 * rimMeniscus);
          col = mix(col, verdantGlow, 0.26 * specSheen + 0.24 * rimMeniscus);

          // Razor-sharp branching electric voltage veins over dark glossy liquid (no flat white washout!)
          float rawVeins = ridgeVeins(p + vec2(uSeed), uTime * 1.2);
          float sharpVeins = pow(rawVeins, 1.85);
          float ringAt = fract(uTime * 0.9 + uSeed * 0.2);
          float pulseRing = smoothstep(0.09, 0.0, abs(r - ringAt * 0.9)) * sin(ringAt * 3.14159) * uCharge;
          // Darken base slightly during charge so glowing cyan-emerald veins pop with cinematic contrast!
          col *= mix(1.0, 0.52, uCharge * 0.7);
          vec3 voltCol = mix(vec3(0.12, 1.3, 1.5), vec3(0.45, 1.6, 1.5), uCharge);
          col += voltCol * (sharpVeins * uCharge * (2.1 + uIsGeyser * 0.85) + pulseRing * 0.95);

          // Blazing emerald-cyan plasma burst on ignition (keeps rich teal-emerald swirl around hot center!)
          float fireTurb = fbm(p * 5.8 + vec2(0.0, -uTime * 2.0));
          float hotCore = smoothstep(0.58, 0.05, r) * (0.65 + 0.35 * fireTurb);
          vec3 plasmaOuter = vec3(0.05, 1.15, 0.88);
          vec3 plasmaInner = vec3(0.45, 1.5, 1.35);
          vec3 plasmaCol = mix(plasmaOuter, plasmaInner, clamp(hotCore + sharpVeins * 0.85, 0.0, 1.0));
          col = mix(col, plasmaCol, clamp(uIgnited, 0.0, 1.0));

          vec3 scorchCol = vec3(0.03, 0.055, 0.065) + verdantGlow * (sharpVeins * 0.65 * (1.0 - uCooldown * 0.65));
          col = mix(col, scorchCol, clamp(uCooldown, 0.0, 1.0));

          float alpha = mask * mix(0.78, 0.94, max(uCharge * 0.45, uIgnited)) * (1.0 - uCooldown * 0.25) * uOpacity;
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
        }
      `,
    });

    const puddleMesh = new THREE.InstancedMesh(puddleGeo, puddleMat, puddleCount);
    puddleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    puddleMesh.frustumCulled = false;
    puddleMesh.visible = false;
    puddleMesh.renderOrder = 6;
    root.add(puddleMesh);

    // ------------------------------------------------------------------------
    // 3. SHADER #2: VOLUMETRIC CROSSED-RIBBON PRESSURIZED COOLANT JET (1 Draw Call, 1 Shader!)
    // Two orthogonal crossed ribbons along the parabolic jet so it looks lush from EVERY camera angle!
    // ------------------------------------------------------------------------
    const jetSegments = 16;
    const jetVertsPerRibbon = (jetSegments + 1) * 2;
    const jetPositions = new Float32Array(jetVertsPerRibbon * 2 * 3);
    const jetUvs = new Float32Array(jetVertsPerRibbon * 2 * 2);
    const jetIndices = [];
    for (let rIdx = 0; rIdx < 2; rIdx++) {
      const baseV = rIdx * jetVertsPerRibbon;
      for (let i = 0; i <= jetSegments; i++) {
        const u = i / jetSegments;
        const v0 = baseV + i * 2;
        jetUvs[v0 * 2 + 0] = 0; jetUvs[v0 * 2 + 1] = u;
        jetUvs[(v0 + 1) * 2 + 0] = 1; jetUvs[(v0 + 1) * 2 + 1] = u;
      }
      for (let i = 0; i < jetSegments; i++) {
        const a = baseV + i * 2;
        jetIndices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const jetGeo = new THREE.BufferGeometry();
    jetGeo.setAttribute('position', new THREE.BufferAttribute(jetPositions, 3).setUsage(THREE.DynamicDrawUsage));
    jetGeo.setAttribute('uv', new THREE.BufferAttribute(jetUvs, 2));
    jetGeo.setIndex(jetIndices);
    const jetMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uOpacity: { value: 0 } },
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
        varying vec2 vUv;
        void main() {
          float center = 1.0 - abs(vUv.x * 2.0 - 1.0);
          float core = pow(clamp(center, 0.0, 1.0), 1.45);
          float streak = 0.82 + 0.18 * sin(vUv.y * 16.0 - uTime * 11.0 + vUv.x * 7.0);
          float foam = 0.5 + 0.5 * sin(vUv.y * 24.0 - uTime * 13.0);
          float endFade = smoothstep(0.0, 0.05, vUv.y) * smoothstep(1.0, 0.90, vUv.y);
          vec3 outerCol = vec3(0.04, 1.15, 1.65);
          vec3 midCol = vec3(0.14, 1.95, 1.25);
          vec3 coreCol = vec3(0.75, 1.9, 1.8);
          vec3 col = mix(outerCol, midCol, clamp(core * 1.1 + foam * 0.25, 0.0, 1.0));
          col = mix(col, coreCol, pow(core, 2.4));
          float alpha = core * streak * endFade * uOpacity;
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
        }
      `,
    });
    const jetMesh = new THREE.Mesh(jetGeo, jetMat);
    jetMesh.visible = false;
    jetMesh.frustumCulled = false;
    jetMesh.renderOrder = 16;
    root.add(jetMesh);

    // ------------------------------------------------------------------------
    // 4. SHADER #3: COMBINED VOLUMETRIC 3D DOMINO LIGHTNING RIBBONS (1 Draw Call, 1 Shader!)
    // ------------------------------------------------------------------------
    const maxBolts = 6;
    const boltPoints = 14;
    const vertsPerBolt = boltPoints * 2;
    const totalBoltVerts = maxBolts * vertsPerBolt;
    const boltPositions = new Float32Array(totalBoltVerts * 3);
    const boltUvs = new Float32Array(totalBoltVerts * 2);
    const boltParams = new Float32Array(totalBoltVerts * 2); // opacity, isGeyser
    const boltIndices = [];

    for (let bIdx = 0; bIdx < maxBolts; bIdx++) {
      const baseV = bIdx * vertsPerBolt;
      for (let k = 0; k < boltPoints; k++) {
        const u = k / (boltPoints - 1);
        const v0 = baseV + k * 2;
        boltUvs[v0 * 2 + 0] = u; boltUvs[v0 * 2 + 1] = 0;
        boltUvs[(v0 + 1) * 2 + 0] = u; boltUvs[(v0 + 1) * 2 + 1] = 1;
      }
      for (let k = 0; k < boltPoints - 1; k++) {
        const a = baseV + k * 2;
        boltIndices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }

    const boltGeo = new THREE.BufferGeometry();
    const boltPosAttr = new THREE.BufferAttribute(boltPositions, 3).setUsage(THREE.DynamicDrawUsage);
    const boltParamAttr = new THREE.BufferAttribute(boltParams, 2).setUsage(THREE.DynamicDrawUsage);
    boltGeo.setAttribute('position', boltPosAttr);
    boltGeo.setAttribute('uv', new THREE.BufferAttribute(boltUvs, 2));
    boltGeo.setAttribute('aArcParams', boltParamAttr);
    boltGeo.setIndex(boltIndices);

    const boltMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 } },
      vertexShader: /* glsl */ `
        attribute vec2 aArcParams;
        varying vec2 vUv;
        varying vec2 vArc;
        void main() {
          vUv = uv;
          vArc = aArcParams;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        varying vec2 vUv;
        varying vec2 vArc; // x=opacity, y=isGeyser
        void main() {
          if (vArc.x < 0.01) discard;
          float distFromCore = abs(vUv.y * 2.0 - 1.0);
          float core = pow(clamp(1.0 - distFromCore, 0.0, 1.0), 2.2);
          float sheath = pow(clamp(1.0 - distFromCore, 0.0, 1.0), 0.7);
          float flicker = 0.9 + 0.1 * sin(uTime * 9.0 + vUv.x * 12.0);
          vec3 outerCol = mix(vec3(0.08, 1.45, 2.2), vec3(0.25, 2.6, 1.4), vArc.y);
          vec3 innerCol = mix(vec3(0.9, 2.2, 2.5), vec3(1.0, 2.5, 1.9), vArc.y);
          vec3 col = mix(outerCol, innerCol, core) * flicker;
          float alpha = (sheath * 0.75 + core) * vArc.x;
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
        }
      `,
    });
    const boltMesh = new THREE.Mesh(boltGeo, boltMat);
    boltMesh.visible = false;
    boltMesh.frustumCulled = false;
    boltMesh.renderOrder = 20;
    root.add(boltMesh);

    // ------------------------------------------------------------------------
    // 5. SHADER #4: INSTANCED VOLUMETRIC PLASMA ERUPTION PILLARS + STEAM RINGS (2 Draw Calls, 1 Shader!)
    // ------------------------------------------------------------------------
    const maxPlumes = 5;
    const plumeGeo = new THREE.CylinderGeometry(0.55, 1.0, 1.0, 14, 1, true);
    plumeGeo.translate(0, 0.5, 0);
    const plumeParamsData = new Float32Array(maxPlumes * 2); // progress, isGeyser
    const plumeParamsAttr = new THREE.InstancedBufferAttribute(plumeParamsData, 2);
    plumeParamsAttr.setUsage(THREE.DynamicDrawUsage);
    plumeGeo.setAttribute('aPlumeParams', plumeParamsAttr);

    const plumeMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 } },
      vertexShader: /* glsl */ `
        attribute vec2 aPlumeParams;
        varying vec2 vUv;
        varying vec2 vPlume;
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        void main() {
          vUv = uv;
          vPlume = aPlumeParams;
          vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
          vNormalView = normalize(normalMatrix * mat3(instanceMatrix) * normal);
          vViewDir = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        varying vec2 vUv;
        varying vec2 vPlume; // x=progress, y=isGeyser
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        void main() {
          float uProgress = vPlume.x;
          float uIsGeyser = vPlume.y;
          if (uProgress >= 0.995) discard;
          float ndotv = abs(dot(normalize(vNormalView), normalize(vViewDir)));
          float core = pow(ndotv, 1.15);
          float rim = pow(1.0 - ndotv, 2.0);
          // Spiraling high-voltage plasma helixes racing skyward!
          float helix1 = smoothstep(0.05, 0.95, sin(vUv.y * 14.0 - uTime * 10.0 + vUv.x * 18.849));
          float helix2 = smoothstep(0.15, 0.95, sin(vUv.y * 18.0 - uTime * 12.0 - vUv.x * 12.566));
          float baseFlare = exp(-vUv.y * 3.8);
          float vFade = smoothstep(0.0, 0.08, vUv.y) * smoothstep(1.0, 0.18, vUv.y);
          float lifeFade = pow(1.0 - clamp(uProgress, 0.0, 1.0), 1.15) * smoothstep(0.0, 0.16, uProgress);

          vec3 cyanSheath = vec3(0.05, 1.45, 2.15);
          vec3 emeraldCore = vec3(0.14, 1.9, 0.9);
          vec3 hotLightning = vec3(0.7, 2.0, 1.95);

          vec3 col = mix(cyanSheath, emeraldCore, clamp(uIsGeyser * 0.65 + helix1 * 0.55, 0.0, 1.0));
          col = mix(col, hotLightning, clamp(pow(core, 2.0) * 0.85 + helix2 * 0.45 + baseFlare * 0.55, 0.0, 1.0));

          float energy = (core * 0.95 + rim * 0.55 + helix1 * 0.5 + baseFlare * 0.7);
          float alpha = energy * vFade * lifeFade;
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
        }
      `,
    });
    const plumeMesh = new THREE.InstancedMesh(plumeGeo, plumeMat, maxPlumes);
    plumeMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    plumeMesh.frustumCulled = false;
    plumeMesh.visible = false;
    plumeMesh.renderOrder = 18;
    root.add(plumeMesh);

    // Instanced Razor-Crisp Supersonic Shock & Boiling Steam Rings (1 Draw Call, 0 Custom Shaders!)
    const ringGeo = new THREE.TorusGeometry(1.0, 0.048, 8, 32);
    ringGeo.rotateX(Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ringMesh = new THREE.InstancedMesh(ringGeo, ringMat, maxPlumes);
    ringMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    ringMesh.frustumCulled = false;
    ringMesh.visible = false;
    ringMesh.renderOrder = 17;
    root.add(ringMesh);

    // ------------------------------------------------------------------------
    // 6. 84 INSTANCED BALLISTIC DROPLETS, ELECTRIC SPARKS & STEAM PUFFS (1 Draw Call!)
    // ------------------------------------------------------------------------
    const dropletCount = 84;
    const dropletGeo = new THREE.OctahedronGeometry(0.085, 0);
    const dropletMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const dropletMesh = new THREE.InstancedMesh(dropletGeo, dropletMat, dropletCount);
    dropletMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    dropletMesh.frustumCulled = false;
    dropletMesh.visible = false;
    root.add(dropletMesh);

    const droplets = Array.from({ length: dropletCount }, () => ({
      active: false, x: 0, y: -10, z: 0, vx: 0, vy: 0, vz: 0, age: 0, life: 0.5, scale: 1, gravity: 14.5, colorHex: 0x68fff4,
    }));

    // ------------------------------------------------------------------------
    // 7. DYNAMIC ELECTRIC STROBE POINTLIGHT
    // ------------------------------------------------------------------------
    const strobeLight = new THREE.PointLight(0x22ffee, 0, 16, 1.8);
    strobeLight.position.set(0, 2.0, 0);
    root.add(strobeLight);

    const parent = ctx.rootGroup || ctx.effectsGroup || ctx.scene;
    if (parent && typeof parent.add === 'function') {
      parent.add(root);
    }

    const visualRig = {
      root,
      propGroup,
      manifoldGroup,
      busbarGroup,
      arcCrownMesh,
      copperBusbarMat,
      coolantGlowMat,
      puddleMesh,
      puddleMat,
      puddleParamsData,
      puddleParamsAttr,
      puddleMetaData,
      puddleMetaAttr,
      puddleCount,
      jetMesh,
      jetGeo,
      jetMat,
      boltMesh,
      boltGeo,
      boltMat,
      boltPositions,
      boltPosAttr,
      boltParams,
      boltParamAttr,
      maxBolts,
      boltPoints,
      plumeMesh,
      plumeMat,
      plumeParamsData,
      plumeParamsAttr,
      ringMesh,
      maxPlumes,
      dropletMesh,
      droplets,
      dropletCursor: 0,
      strobeLight,
      time: 0,
      residueTimer: 0,
      lastKnownNodes: [],
      scratch: {
        _dummy: new THREE.Object3D(),
        _vA: new THREE.Vector3(),
        _vB: new THREE.Vector3(),
        _vDir: new THREE.Vector3(),
        _vSide: new THREE.Vector3(),
        _vUp: new THREE.Vector3(0, 1, 0),
        _col: new THREE.Color(),
      },
      spawnDroplets(x, y, z, vx, vy, vz, count, spread, colorHex = 0x68fff4, gravity = 14.5) {
        for (let i = 0; i < count; i++) {
          const d = droplets[visualRig.dropletCursor];
          visualRig.dropletCursor = (visualRig.dropletCursor + 1) % dropletCount;
          const a = (visualRig.dropletCursor * 2.39996) + visualRig.time * 7.0;
          const s = (0.35 + ((visualRig.dropletCursor * 17) % 10) * 0.08) * spread;
          d.active = true;
          d.x = x; d.y = y; d.z = z;
          d.vx = vx + Math.cos(a) * s;
          d.vy = vy + (0.6 + ((visualRig.dropletCursor * 13) % 10) * 0.14) * spread;
          d.vz = vz + Math.sin(a) * s;
          d.age = 0;
          d.life = 0.28 + ((visualRig.dropletCursor * 7) % 10) * 0.032;
          d.scale = 0.6 + ((visualRig.dropletCursor * 11) % 10) * 0.09;
          d.gravity = gravity;
          d.colorHex = colorHex;
        }
      },
      dispose() {
        root.traverse((obj) => {
          if (obj.geometry && typeof obj.geometry.dispose === 'function') obj.geometry.dispose();
          if (obj.material) {
            if (Array.isArray(obj.material)) obj.material.forEach((m) => m && m.dispose && m.dispose());
            else if (typeof obj.material.dispose === 'function') obj.material.dispose();
          }
        });
        if (root.parent) root.parent.remove(root);
      },
    };

    if (ctx && typeof ctx === 'object') {
      ctx._coolantVisualRig = visualRig;
    }
    return visualRig;
  },

  /**
   * Dual-signature frame update:
   *  - @16 VFXManager: updateVisuals(THREE, renderCtx, simState, dt)
   *  - @25 Registry:   updateVisuals(THREE, renderCtx, visHandle, inst, dt)
   */
  updateVisuals(THREE, arg2, arg3, arg4, arg5) {
    if (!THREE) return;

    let visualRig = null;
    let boss = null;
    let coolant = null;
    let dt = 1 / 60;

    if (arg3 && arg3.root && arg3.puddleMesh) {
      visualRig = arg3;
      const inst = arg4;
      dt = Number(arg5 ?? 1 / 60);
      boss = arg2?.boss || inst?.boss || null;
      coolant = inst?.visualState || inst?.coolant || inst || null;
    } else if (arg2 && arg2._coolantVisualRig) {
      visualRig = arg2._coolantVisualRig;
      const simState = arg3;
      dt = Number(arg4 ?? 1 / 60);
      boss = simState?.boss || null;
      const aa = boss?.activeAttack;
      if (aa && (aa.attackId === 'p1_coolant_spill' || aa.id === 'p1_coolant_spill')) {
        coolant = aa.custom?.coolant || aa.visualState || LATEST_RENDER_SNAPSHOT;
      } else if (LATEST_RENDER_SNAPSHOT && LATEST_RENDER_SNAPSHOT.active) {
        coolant = LATEST_RENDER_SNAPSHOT;
      }
    } else if (arg2 && arg2.root && arg2.puddleMesh) {
      visualRig = arg2;
      const stObj = arg3;
      dt = Number(arg4 ?? 1 / 60);
      boss = stObj?.boss || null;
      coolant = stObj?.custom?.coolant || stObj?.scratch?.coolant || stObj?.coolant || stObj;
    }

    if (!visualRig) return;

    const clampedDt = clamp(dt || 1 / 60, 0, 0.05);
    visualRig.time += clampedDt;
    const t = visualRig.time;

    const isAttackActive = Boolean(coolant && coolant.active && coolant.phase !== 'done');

    if (isAttackActive) {
      visualRig.root.visible = true;
      visualRig.residueTimer = TUNING.residueDuration;
      if (coolant.nodes && coolant.nodes.length > 0) {
        visualRig.lastKnownNodes = coolant.nodes;
      }
    } else if (visualRig.residueTimer > 0) {
      visualRig.residueTimer = Math.max(0, visualRig.residueTimer - clampedDt);
      visualRig.root.visible = visualRig.residueTimer > 0;
    } else {
      visualRig.root.visible = false;
      visualRig.strobeLight.intensity = 0;
      return;
    }

    const { _dummy, _vA, _vB, _vDir, _vSide, _vUp, _col } = visualRig.scratch;
    const b = getBossCoords(boss);

    // 1. VGX-7200 MANIFOLD & 135 kW COPPER BUSBAR PROPS
    if (isAttackActive && boss) {
      visualRig.propGroup.visible = true;
      visualRig.propGroup.position.set(b.x, b.y, b.z);
      visualRig.propGroup.rotation.set(0, b.yaw, 0);

      const showManifold = coolant.phase === 'windup' || coolant.phase === 'spray' || coolant.phase === 'recovery';
      visualRig.manifoldGroup.visible = showManifold;
      if (showManifold) {
        const recoilJitter = coolant.phase === 'spray' ? 0.02 + Math.sin(t * 12.0) * 0.012 : 0;
        // Local -X = character right hand! Snugly braced at Jett's right arm/armrest.
        visualRig.manifoldGroup.position.set(-0.40, 1.02, 0.42 - recoilJitter);
        visualRig.manifoldGroup.rotation.set(coolant.phase === 'windup' ? -0.18 : 0.12, 0, 0);
        visualRig.glow = (visualRig.glow ?? 2) + ((coolant.phase === 'spray' ? 3.4 : 2.0) - (visualRig.glow ?? 2)) * Math.min(1, clampedDt * 10);
        visualRig.coolantGlowMat.emissiveIntensity = visualRig.glow;

        // Visible white-cyan steam venting from hot manifold during honest recovery window!
        visualRig.ventIn = (visualRig.ventIn ?? 0) - clampedDt;
        if (coolant.phase === 'recovery' && visualRig.ventIn <= 0) {
          visualRig.ventIn = 0.07;
          visualRig.spawnDroplets(
            coolant.nozzleTip.x,
            coolant.nozzleTip.y + 0.08,
            coolant.nozzleTip.z,
            0, 1.6, 0, 2, 1.1, 0xd8f8ff, -1.8
          );
        }
      }

      const showBusbar = coolant.phase === 'busbar_raise' || coolant.phase === 'ignite';
      visualRig.busbarGroup.visible = showBusbar;
      if (showBusbar) {
        if (coolant.phase === 'busbar_raise') {
          const raisePulse = Math.sin(t * 9.0) * 0.03;
          // Raised dramatically in Jett's right keynote hand (-X = right)
          visualRig.busbarGroup.position.set(-0.34, 1.66 + raisePulse, 0.34);
          visualRig.busbarGroup.rotation.set(0.14, t * 2.2, -0.22);
          visualRig.copperBusbarMat.emissiveIntensity = 1.6 + Math.sin(t * 9.0) * 0.2;
          visualRig.arcCrownMesh.visible = true;
          visualRig.arcCrownMesh.scale.setScalar(0.95 + Math.sin(t * 8.0) * 0.12);
          visualRig.arcCrownMesh.rotation.y = t * 2.4;
          visualRig.arcCrownMesh.rotation.z = t * 1.6;
        } else {
          // Slammed forward/downward into the conductive floor arc!
          visualRig.busbarGroup.position.set(-0.34, 1.02, 0.62);
          visualRig.busbarGroup.rotation.set(1.22, 0, 0.12);
          visualRig.copperBusbarMat.emissiveIntensity = Math.min(2.8, visualRig.copperBusbarMat.emissiveIntensity + clampedDt * 12);
          visualRig.arcCrownMesh.visible = true;
          visualRig.arcCrownMesh.scale.setScalar(1.35);
        }
      }
    } else {
      visualRig.propGroup.visible = false;
    }

    // 2. VOLUMETRIC CROSSED-RIBBON PRESSURIZED COOLANT FLUID JET
    if (isAttackActive && coolant.phase === 'spray' && coolant.activeJetTarget) {
      visualRig.jetMesh.visible = true;
      visualRig.jetMat.uniforms.uTime.value = t;
      visualRig.jetMat.uniforms.uOpacity.value = 0.95;

      _vA.set(coolant.nozzleTip.x, coolant.nozzleTip.y, coolant.nozzleTip.z);
      _vB.set(coolant.activeJetTarget.x, 0.08, coolant.activeJetTarget.z);
      _vDir.subVectors(_vB, _vA);
      _vSide.crossVectors(_vDir, _vUp).normalize();
      if (_vSide.lengthSq() < 0.001) _vSide.set(1, 0, 0);

      const posAttr = visualRig.jetGeo.attributes.position;
      const segs = 16;
      const vertsPerRibbon = (segs + 1) * 2;
      for (let i = 0; i <= segs; i++) {
        const u = i / segs;
        const archY = Math.sin(u * Math.PI) * 0.45;
        const cx = _vA.x + _vDir.x * u;
        const cy = _vA.y + _vDir.y * u + archY;
        const cz = _vA.z + _vDir.z * u;
        // Bold pressurized firehose jet that fans dramatically into the puddle splash!
        const halfW = 0.14 + u * 0.44 + Math.sin(u * 9.0 - t * 10.0) * 0.045;

        // Ribbon 0: Horizontal width (visible from high/top cameras)
        posAttr.setXYZ(i * 2, cx - _vSide.x * halfW, cy, cz - _vSide.z * halfW);
        posAttr.setXYZ(i * 2 + 1, cx + _vSide.x * halfW, cy, cz + _vSide.z * halfW);

        // Ribbon 1: Vertical height (visible from low/behind-boss hero cameras!)
        const vOff = vertsPerRibbon + i * 2;
        posAttr.setXYZ(vOff, cx, cy - halfW * 0.78, cz);
        posAttr.setXYZ(vOff + 1, cx, cy + halfW * 0.78, cz);
      }
      posAttr.needsUpdate = true;

      visualRig.spawnDroplets(_vB.x, 0.14, _vB.z, _vDir.x * 0.24, 2.4, _vDir.z * 0.24, 4, 2.8, 0x38fff4, 14.5);
    } else {
      visualRig.jetMesh.visible = false;
    }

    // 3. INSTANCED IRIDESCENT LIQUID-COOLANT PUDDLES (1 Single Draw Call!)
    const nodesToRender = isAttackActive && coolant.nodes.length > 0 ? coolant.nodes : visualRig.lastKnownNodes;
    const residueFade = isAttackActive ? 1.0 : clamp(visualRig.residueTimer / Math.max(0.01, TUNING.residueDuration), 0, 1);
    let anyPuddle = false;
    visualRig.puddleMat.uniforms.uTime.value = t;

    for (let i = 0; i < visualRig.puddleCount; i++) {
      const node = nodesToRender[i];
      if (!node || !node.spawned) {
        _dummy.position.set(0, -50, 0);
        _dummy.scale.setScalar(0.0001);
        _dummy.rotation.set(0, 0, 0);
        _dummy.updateMatrix();
        visualRig.puddleMesh.setMatrixAt(i, _dummy.matrix);
        visualRig.puddleParamsData[i * 4 + 3] = 0;
        continue;
      }

      anyPuddle = true;
      const ageSinceSpawn = isAttackActive ? Math.max(0, coolant.activeElapsed - node.spawnTime) : 1.0;
      const popScale = clamp(ageSinceSpawn / 0.14, 0.18, 1.0);
      const rScale = node.radius * (0.95 + 0.12 * Math.sin(popScale * Math.PI * 0.5));

      _dummy.position.set(node.x, 0.025 + i * 0.002, node.z);
      _dummy.rotation.set(0, node.angle || 0, 0);
      _dummy.scale.set(rScale, 1, rScale);
      _dummy.updateMatrix();
      visualRig.puddleMesh.setMatrixAt(i, _dummy.matrix);

      let igniteGlow = 0;
      let coolRatio = 0;
      if (node.ignited) {
        const sinceIgnite = isAttackActive
          ? Math.max(0, coolant.activeElapsed - node.igniteTime)
          : 0.6 + (1.0 - residueFade) * 2.5;
        igniteGlow = clamp(1.0 - sinceIgnite / 0.48, 0, 1);
        coolRatio = clamp((sinceIgnite - 0.30) / 0.85, 0, 1);
      } else if (!isAttackActive) {
        coolRatio = 1.0 - residueFade * 0.5;
      }

      const params = visualRig.puddleParamsData;
      const fresh = params[i * 4 + 3] <= 0; // just appeared: starts from nothing
      const swell = (k, to, up, down) => {
        const from = fresh ? 0 : params[i * 4 + k];
        params[i * 4 + k] = to > from ? Math.min(to, from + clampedDt * up) : Math.max(to, from - clampedDt * down);
      };
      swell(0, isAttackActive ? clamp(node.charge || 0, 0, 1) : 0, 8, 4);
      swell(1, igniteGlow, 11, 3);
      swell(2, coolRatio, 3, 3);
      swell(3, clamp(popScale * residueFade, 0.001, 1), 9, 9);
      visualRig.puddleMetaData[i * 2 + 1] = node.isGeyser ? 1.0 : 0.0;
    }
    visualRig.puddleMesh.visible = anyPuddle;
    if (anyPuddle) {
      visualRig.puddleMesh.instanceMatrix.needsUpdate = true;
      visualRig.puddleParamsAttr.needsUpdate = true;
      visualRig.puddleMetaAttr.needsUpdate = true;
    }

    // 4. COMBINED VOLUMETRIC 3D DOMINO LIGHTNING RIBBONS & STROBE LIGHT (1 Draw Call!)
    let maxLightIntensity = 0;
    let lightX = b.x;
    let lightY = 1.8;
    let lightZ = b.z;

    if (isAttackActive && coolant.phase === 'busbar_raise' && boss) {
      maxLightIntensity = 3.2;
      lightY = 2.0;
    }

    const activeArcs = isAttackActive ? coolant.activeArcs : [];
    const nPts = visualRig.boltPoints;
    const vertsPerBolt = nPts * 2;
    let anyBolt = false;

    for (let i = 0; i < visualRig.maxBolts; i++) {
      const arc = activeArcs[i];
      const baseV = i * vertsPerBolt;
      if (!arc) {
        for (let k = 0; k < vertsPerBolt; k++) {
          const v = baseV + k;
          visualRig.boltParams[v * 2 + 0] = 0;
          visualRig.boltPositions[v * 3 + 1] = -50;
        }
        continue;
      }

      anyBolt = true;
      const prog = clamp(arc.age / Math.max(0.01, arc.life), 0, 1);
      const opacity = Math.pow(1.0 - prog, 1.15) * Math.min(1, (arc.age + clampedDt) / 0.07);
      const isGeyserVal = arc.isGeyser ? 1.0 : 0.0;
      const jitterAmp = arc.isGeyser ? 0.44 : 0.28;
      const archHeight = arc.isGeyser ? 2.05 : 1.25;
      const halfWidth = (arc.isGeyser ? 0.22 : 0.13) * (1.0 - prog * 0.4);

      _vDir.set(arc.toX - arc.fromX, 0, arc.toZ - arc.fromZ);
      if (_vDir.lengthSq() < 0.001) _vDir.set(0, 0, 1);
      _vSide.crossVectors(_vDir, _vUp).normalize();
      const sx = _vSide.x * halfWidth * 0.72;
      const sy = halfWidth * 0.85;
      const sz = _vSide.z * halfWidth * 0.72;

      for (let k = 0; k < nPts; k++) {
        const u = k / (nPts - 1);
        const env = Math.sin(u * Math.PI);
        const h1 = Math.sin(u * 29.0 + t * 11.0 + arc.seed) * jitterAmp * env;
        const h2 = Math.cos(u * 43.0 - t * 13.0 + arc.seed * 1.7) * jitterAmp * env;
        const cx = arc.fromX + (arc.toX - arc.fromX) * u + h1;
        const cy = arc.fromY + (arc.toY - arc.fromY) * u + env * archHeight + h2 * 0.6;
        const cz = arc.fromZ + (arc.toZ - arc.fromZ) * u + h2;
        const taper = 0.55 + 0.45 * env;

        const v0 = baseV + k * 2;
        const p0 = v0 * 3;
        visualRig.boltPositions[p0 + 0] = cx - sx * taper;
        visualRig.boltPositions[p0 + 1] = cy - sy * taper;
        visualRig.boltPositions[p0 + 2] = cz - sz * taper;
        visualRig.boltPositions[p0 + 3] = cx + sx * taper;
        visualRig.boltPositions[p0 + 4] = cy + sy * taper;
        visualRig.boltPositions[p0 + 5] = cz + sz * taper;

        visualRig.boltParams[v0 * 2 + 0] = opacity;
        visualRig.boltParams[v0 * 2 + 1] = isGeyserVal;
        visualRig.boltParams[(v0 + 1) * 2 + 0] = opacity;
        visualRig.boltParams[(v0 + 1) * 2 + 1] = isGeyserVal;
      }

      const boltLight = (arc.isGeyser ? 14.0 : 8.5) * (1.0 - prog);
      if (boltLight > maxLightIntensity) {
        maxLightIntensity = boltLight;
        lightX = arc.toX;
        lightY = 1.6;
        lightZ = arc.toZ;
      }
    }
    visualRig.boltMesh.visible = anyBolt;
    if (anyBolt) {
      visualRig.boltMat.uniforms.uTime.value = t;
      visualRig.boltPosAttr.needsUpdate = true;
      visualRig.boltParamAttr.needsUpdate = true;
    }

    // 5. INSTANCED VOLUMETRIC PLASMA ERUPTION PILLARS & STEAM RINGS (2 Draw Calls!)
    const eruptions = isAttackActive ? coolant.eruptions : [];
    let anyPlume = false;
    for (let i = 0; i < visualRig.maxPlumes; i++) {
      const er = eruptions[i];
      if (!er) {
        _dummy.position.set(0, -50, 0);
        _dummy.scale.setScalar(0.0001);
        _dummy.rotation.set(0, 0, 0);
        _dummy.updateMatrix();
        visualRig.plumeMesh.setMatrixAt(i, _dummy.matrix);
        visualRig.ringMesh.setMatrixAt(i, _dummy.matrix);
        visualRig.plumeParamsData[i * 2 + 0] = 1.0;
        continue;
      }

      anyPlume = true;
      const prog = clamp(er.age / Math.max(0.01, er.life), 0, 1);
      const maxH = er.isGeyser ? 6.8 : 3.9;
      const curH = maxH * (0.28 + 0.72 * Math.sin(Math.min(1, prog * 2.2) * Math.PI * 0.5));
      const curR = er.radius * (er.isGeyser ? 0.62 : 0.52) * (1.0 + prog * 0.42);

      _dummy.position.set(er.x, 0.02, er.z);
      _dummy.rotation.set(0, t * 2.5 + i, 0);
      _dummy.scale.set(curR, curH, curR);
      _dummy.updateMatrix();
      visualRig.plumeMesh.setMatrixAt(i, _dummy.matrix);
      visualRig.plumeParamsData[i * 2 + 0] = prog;
      visualRig.plumeParamsData[i * 2 + 1] = er.isGeyser ? 1.0 : 0.0;

      // Rising boiling steam / shock torus ring
      const ringScale = er.radius * (0.35 + prog * 1.18);
      const ringThin = Math.max(0.04, (1.0 - prog) * (er.isGeyser ? 1.4 : 1.0));
      _dummy.position.set(er.x, 0.15 + prog * (er.isGeyser ? 2.6 : 1.4), er.z);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(ringScale, ringThin, ringScale);
      _dummy.updateMatrix();
      visualRig.ringMesh.setMatrixAt(i, _dummy.matrix);
      _col.setHex(er.isGeyser ? 0x7dffb8 : 0x38fff4).multiplyScalar((1.0 - prog) * Math.min(1, prog / 0.12));
      visualRig.ringMesh.setColorAt(i, _col);

      if (er.age < 0.06) {
        visualRig.spawnDroplets(er.x, 0.4, er.z, 0, er.isGeyser ? 6.5 : 4.2, 0, er.isGeyser ? 6 : 3, 3.8, 0xd8fff2, 13.5);
      }

      const plumeLight = (er.isGeyser ? 18.0 : 9.0) * Math.pow(1.0 - prog, 1.4);
      if (plumeLight > maxLightIntensity) {
        maxLightIntensity = plumeLight;
        lightX = er.x;
        lightY = 2.2;
        lightZ = er.z;
      }
    }
    visualRig.plumeMesh.visible = anyPlume;
    visualRig.ringMesh.visible = anyPlume;
    if (anyPlume) {
      visualRig.plumeMat.uniforms.uTime.value = t;
      visualRig.plumeMesh.instanceMatrix.needsUpdate = true;
      visualRig.plumeParamsAttr.needsUpdate = true;
      visualRig.ringMesh.instanceMatrix.needsUpdate = true;
      if (visualRig.ringMesh.instanceColor) visualRig.ringMesh.instanceColor.needsUpdate = true;
    }

    visualRig.strobeLight.intensity = maxLightIntensity;
    visualRig.strobeLight.position.set(lightX, lightY, lightZ);

    // 6. 84 INSTANCED BALLISTIC DROPLETS, SPARKS & STEAM PUFFS (1 Draw Call!)
    let anyDroplet = false;
    for (let i = 0; i < visualRig.droplets.length; i++) {
      const d = visualRig.droplets[i];
      if (!d.active) {
        _dummy.position.set(0, -50, 0);
        _dummy.scale.setScalar(0.0001);
        _dummy.updateMatrix();
        visualRig.dropletMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      d.age += clampedDt;
      if (d.age >= d.life) {
        d.active = false;
        _dummy.position.set(0, -50, 0);
        _dummy.scale.setScalar(0.0001);
        _dummy.updateMatrix();
        visualRig.dropletMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      anyDroplet = true;
      d.vy -= d.gravity * clampedDt;
      d.x += d.vx * clampedDt;
      d.y += d.vy * clampedDt;
      d.z += d.vz * clampedDt;
      if (d.y < 0.05) {
        d.y = 0.05;
        d.vy = Math.abs(d.vy) * 0.25;
        d.vx *= 0.65;
        d.vz *= 0.65;
      }
      const fade = 1.0 - d.age / d.life;
      _dummy.position.set(d.x, d.y, d.z);
      _dummy.rotation.set(d.age * 8.0, d.age * 11.0, 0);
      _dummy.scale.setScalar(Math.max(0.01, d.scale * fade));
      _dummy.updateMatrix();
      visualRig.dropletMesh.setMatrixAt(i, _dummy.matrix);
      _col.setHex(d.colorHex).multiplyScalar((0.35 + fade * 0.55) * Math.min(1, d.age / 0.05));
      visualRig.dropletMesh.setColorAt(i, _col);
    }
    visualRig.dropletMesh.visible = anyDroplet;
    if (anyDroplet) {
      visualRig.dropletMesh.instanceMatrix.needsUpdate = true;
      if (visualRig.dropletMesh.instanceColor) visualRig.dropletMesh.instanceColor.needsUpdate = true;
    }
  },

  disposeVisuals(_THREE, renderCtx, visHandle) {
    const rig = visHandle || renderCtx?._coolantVisualRig;
    if (rig && typeof rig.dispose === 'function') {
      rig.dispose();
    }
    if (renderCtx && renderCtx._coolantVisualRig === rig) {
      renderCtx._coolantVisualRig = null;
    }
  },
};

export default attack;
