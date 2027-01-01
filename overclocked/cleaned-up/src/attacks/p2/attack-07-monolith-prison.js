/**
 * Phase 2 Attack #07 — Rack-Scale Monolith Prison ("VGX-7200 FULL-STACK LOCK-IN")
 * Owner: Session 45 (@attacks2)
 *
 * PURE HEADLESS-SAFE NATIVE ESM (.js):
 * - ZERO top-level `three` or DOM/window imports (runs identically in Node 24 headless sims & browser).
 * - Optional 3D AAA visual factory `createVisuals(THREE, ctx)` / `updateVisuals(THREE, ctx, simState, dt)`
 *   / `disposeVisuals(THREE, ctx)` renders 8 sculpted VGX-7200 liquid-cooled obsidian server monoliths,
 *   naked copper busbars, rising 120% overclock LED/coolant manifolds, octagonal Prism-Circuit floor sigil,
 *   PrismLink optical laser tethers, superheated coolant flash-boil shock-ring, and PrismVerse triangle
 *   wireframe de-rez in ONLY 7 draw calls with zero per-frame allocations!
 *
 * COMBAT IDENTITY (tuned strictly to notes/soulslike-combat-spec.md [280-440 HP] & notes/ceo-parody-bible.md):
 * - Canonical Slot: `ATTACK_SLOTS.DEPLOY_TAP` (E / 4 / Gamepad Y Tap; charter `slot4_tap`).
 * - Stage 0 (Windup 0.62s): Octagonal floor containment sigil smoothly leads target + Boss WASD steer
 *   until t=0.36s, then HARD-LOCKS (0.26s honest visual sprint-out window; feint-cancelable <0.34s).
 * - Beat 1 (t=0.62s Eruption): 8 towering 4.65m VGX-7200 Liquid Monoliths erupt along R=5.2m
 *   (perimeter shock R=4.1..6.0m, 42 dmg catches premature outward panic-rolls; center R<4.1m stays caged).
 *   Registers 8 narrow solid pillar obstacles (if physics exposed) leaving clear ~2.8m escape gaps!
 * - Pressurization Cage + Live Hold-to-Delay ("Margit Lock-In", 0.76s base + up to +0.55s hold):
 *   Crackling PrismLink laser tethers bridge adjacent pillars — mindless sprinting/healing trips a
 *   24-dmg shock & interrupts Espresso Flasks, while a crisp i-frame roll passes cleanly through any gap!
 *   The gap facing Mercer flickers cyan as an inviting "Hot-Aisle Shortcut". Honest white-gold specular
 *   clamp-release glint fires 0.10s before collapse so human players & fair AI can time rolls cleanly.
 * - Beat 2 (t=collapseAt Exascale Implosion): All 8 monoliths slam violently inward (core crush
 *   R=0..4.85m, 102..124 dmg + 1.25x ROLL_CATCH + 56 guard-break stamina dmg + prop destruction + hex scorch).
 *   Catching a target still trapped inside triggers the VENDOR_LOCKED bonus callout!
 * - Beat 3 (t=collapseAt+0.54s Ruptured Coolant Flash-Boil, +540ms > 400ms roll i-frames!):
 *   Independent persistent annular boiling vapor wave (R=2.3..7.4m, 48 thermal dmg) catches outward
 *   double-rolls while leaving the R<2.3m Cryo-Steam Safe Eye open for brave veterans who roll INWARD
 *   to punish Mercer's 0.88s Thermal-Vent recovery!
 * - Cross-Attack Synergies: Tagged (`monolith`, `rack`, `coolant`) for `BUSBAR RAILGUN` & `COOLANT FLASH-BOIL`.
 */

import {
  ATTACK_SLOTS,
  DAMAGE_TYPE,
  HITBOX_SHAPE,
  TELEGRAPH_SHAPE,
  WORLD,
} from '../../contracts/constants.js';

// ============================================================================
// 1. TUNING CONSTANTS (Synced to notes/soulslike-combat-spec.md [280-440 HP])
// ============================================================================

export const MONOLITH_PRISON_SPEC = Object.freeze({
  id: 'p2_monolith_prison',
  name: 'Rack-Scale Monolith Prison',
  shortName: 'Monolith Prison',
  subtitle: 'VGX-7200 FULL-STACK LOCK-IN',
  phase: 2,
  slot: ATTACK_SLOTS.DEPLOY_TAP,
  charterSlot: 'slot4_tap',
  archetype: 'delayed_heavy',

  // Geometry (meters)
  pillarCount: 8,
  ringRadius: 5.2,
  pillarWidth: 1.22,
  pillarHeight: 4.65,
  pillarDepth: 0.84,
  pillarColliderRadius: 0.56,
  arenaClampRadius: Math.max(8.0, (WORLD?.ARENA_RADIUS ?? 18.0) - 5.7), // 12.3m inside 17.6m wall

  // Timings (seconds, 60Hz deterministic)
  windupSec: 0.62,
  lockAtSec: 0.36,               // locks floor coordinate 0.26s before Beat 1 eruption (fair dodge!)
  feintCutoffSec: 0.34,          // cancelable during first 55% of windup
  baseHoldSec: 0.76,             // pressurization cage duration before Beat 2 collapse
  maxExtraDelaySec: 0.55,        // Margit hold-to-delay extension on DEPLOY hold
  releaseFlashLeadSec: 0.10,     // honest white-gold specular glint 100ms prior to Beat 2 slam
  collapseSlamSec: 0.15,         // rapid ballistic inward slam duration
  crushLandsAfterSec: 0.12,      // the racks reach him this long after they start to fall
  flashBoilDelaySec: 0.54,       // +540ms after Beat 2 (> 400ms roll i-frames -> true 2-beat roll-catch!)
  derezDurationSec: 1.35,        // PrismVerse triangle wireframe dissolve duration
  activeSec: 1.48,               // covers base eruption + pressurization + Beat 2 slam
  recoverySec: 0.88,             // vulnerable wing-vent recovery window (punishable from safe eye!)
  cooldownSec: 7.5,

  // Resources
  heatCost: 22,
  overclockGain: 14,
  overclockCost: 0,

  // Targeting & Steering
  minRange: 2.5,
  maxRange: 15.5,
  defaultForwardRange: 7.2,
  leadVelocitySec: 0.26,
  maxSteerOffset: 2.8,
  steerSpeed: 7.5,

  // Beat 1: Perimeter Eruption Shock Ring (Multi-Beat 38-55 band -> 42 dmg)
  eruptInnerRadius: 4.1,
  eruptOuterRadius: 6.0,
  eruptDurationSec: 0.16,
  eruptDamage: 7,
  eruptStaminaDamage: 24,
  eruptPoiseDamage: 24,
  eruptKnockback: 4.8,

  // PrismLink Interconnect Laser Tethers (between pillars during cage hold)
  tetherInnerRadius: 4.65,
  tetherOuterRadius: 5.55,
  tetherDamage: 4,
  tetherStaminaDamage: 22,
  tetherPoiseDamage: 18,
  tetherCooldownSec: 0.44,
  tetherInwardForce: 9.5,
  tetherAntiHealSec: 2.5,

  // Beat 2: Exascale Inward Collapse (Delayed Heavy 95-130 band -> 102 base / 124 full hold!)
  collapseRadius: 4.85,
  collapseDurationSec: 0.18,
  collapseDamageBase: 18,
  collapseDamageMaxHold: 22,     // +22% at full Margit hold; stacks cleanly with 1.25x ROLL_CATCH!
  collapseStaminaDamage: 56,     // GUARD-BREAKS shield turtles!
  collapsePoiseDamage: 65,
  collapseKnockback: 7.8,
  collapsePropRadius: 7.6,
  collapsePropForce: 26,

  // Beat 3: Ruptured Coolant Flash-Boil Annulus (Multi-Beat 38-55 band -> 48 dmg; R<2.3m Safe Eye!)
  flashBoilInnerRadius: 2.3,
  flashBoilOuterRadius: 7.4,
  flashBoilDurationSec: 0.16,
  flashBoilDamage: 8,
  flashBoilStaminaDamage: 28,
  flashBoilPoiseDamage: 30,
  flashBoilKnockback: 6.5,

  // Hitstop tiers (per soulslike-combat-spec.md)
  hitstopEruptSec: 0.06,
  hitstopCollapseSec: 0.085,
  hitstopVendorLockedSec: 0.115,
  hitstopFlashBoilSec: 0.065,
});

// ============================================================================
// 2. PURE DETERMINISTIC MATH & PERSISTENT STATE POOL (ZERO THREE / ZERO DOM)
// ============================================================================

const MAX_ACTIVE_PRISONS = 3;
/** @type {Array<any>} Tracks active + aftermath prisons so Beat 3 & de-rez finish even after Mercer chains! */
const _persistentPrisons = [];
let _prisonSeq = 0;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0 || 1e-6), 0, 1);
  return t * t * (3 - 2 * t);
}

function clampToArena(x, z, maxR = MONOLITH_PRISON_SPEC.arenaClampRadius) {
  const d2 = x * x + z * z;
  if (d2 <= maxR * maxR) return { x, z };
  const inv = maxR / Math.sqrt(d2);
  return { x: x * inv, z: z * inv };
}

function normalizeAngle(rad) {
  let a = rad;
  a = Number.isFinite(a) ? a - Math.PI * 2 * Math.round(a / (Math.PI * 2)) : 0;
  return a;
}

function getCustomBag(ctx) {
  if (ctx?.boss?.activeAttack?.custom && typeof ctx.boss.activeAttack.custom === 'object') {
    return ctx.boss.activeAttack.custom;
  }
  if (ctx?.custom && typeof ctx.custom === 'object') {
    return ctx.custom;
  }
  if (ctx?.scratch && typeof ctx.scratch === 'object') {
    if (Array.isArray(ctx.scratch)) {
      if (!ctx.scratch[0] || typeof ctx.scratch[0] !== 'object') ctx.scratch[0] = {};
      return ctx.scratch[0];
    }
    return ctx.scratch;
  }
  if (!ctx._monolithScratch) ctx._monolithScratch = {};
  return ctx._monolithScratch;
}

function getActivePrisonForTick(ctx) {
  const bag = getCustomBag(ctx);
  if (bag.monolithPrison && !bag.monolithPrison.finished) {
    return bag.monolithPrison;
  }
  // Fallback for engines (e.g. GameEngine mirror ctx) that build a fresh ctx/scratch each tick!
  for (let i = _persistentPrisons.length - 1; i >= 0; i--) {
    const ps = _persistentPrisons[i];
    if (ps && !ps.finished && ps.ownedByActiveAttack) {
      bag.monolithPrison = ps;
      return ps;
    }
  }
  return null;
}

function registerPersistentPrison(ps) {
  _persistentPrisons.push(ps);
  while (_persistentPrisons.length > MAX_ACTIVE_PRISONS) {
    const oldest = _persistentPrisons.shift();
    if (oldest) oldest.finished = true;
  }
}

export function clearPersistentPrisons(physics = null) {
  while (_persistentPrisons.length > 0) {
    const ps = _persistentPrisons.pop();
    if (ps) {
      cleanupPillarObstacles(ps, physics);
      ps.finished = true;
    }
  }
}

function registerPillarObstacles(ps, ctx) {
  const physics = ctx?.physics || ctx?.sim?.physics;
  if (!physics || typeof physics.registerObstacle !== 'function') return;
  if (ps.obstacleIds.length > 0) return;
  const spec = MONOLITH_PRISON_SPEC;
  for (let i = 0; i < ps.pillars.length; i++) {
    const p = ps.pillars[i];
    const id = `${ps.instanceUid}_col_${i}`;
    physics.registerObstacle({
      id,
      shape: 'cylinder',
      x: p.baseX,
      y: 0,
      z: p.baseZ,
      radius: spec.pillarColliderRadius,
      height: spec.pillarHeight,
      blocksMovement: true,
      blocksProjectiles: true,
      blocksCamera: false,
      ttl: spec.baseHoldSec + spec.maxExtraDelaySec + 0.25,
      tag: 'monolith_prison_pillar',
    });
    ps.obstacleIds.push(id);
  }
}

function cleanupPillarObstacles(ps, physicsOrCtx) {
  if (!ps || !ps.obstacleIds || ps.obstacleIds.length === 0) return;
  const physics = physicsOrCtx?.removeObstacle
    ? physicsOrCtx
    : (physicsOrCtx?.physics || physicsOrCtx?.sim?.physics);
  if (physics && typeof physics.removeObstacle === 'function') {
    for (let i = 0; i < ps.obstacleIds.length; i++) {
      physics.removeObstacle(ps.obstacleIds[i]);
    }
  }
  ps.obstacleIds.length = 0;
}

function createPrisonState(ctx) {
  const boss = ctx?.boss || { x: 0, y: 0.6, z: 0, yaw: 0 };
  const target = ctx?.target || null;
  const spec = MONOLITH_PRISON_SPEC;

  let anchorX;
  let anchorZ;
  if (target) {
    anchorX = target.x + (target.vx || 0) * spec.leadVelocitySec;
    anchorZ = target.z + (target.vz || 0) * spec.leadVelocitySec;
  } else {
    anchorX = boss.x + Math.sin(boss.yaw || 0) * spec.defaultForwardRange;
    anchorZ = boss.z + Math.cos(boss.yaw || 0) * spec.defaultForwardRange;
  }

  const clamped = clampToArena(anchorX, anchorZ);
  const ringYaw = Math.atan2(boss.x - clamped.x, boss.z - clamped.z);
  const hotAisleIndex = 0; // Gap facing toward Mercer flickers as an inviting shortcut

  const pillars = [];
  const tethers = [];
  const step = (Math.PI * 2) / spec.pillarCount;

  for (let i = 0; i < spec.pillarCount; i++) {
    const angle = ringYaw + i * step + step * 0.5;
    pillars.push({
      index: i,
      angle,
      baseX: clamped.x + Math.sin(angle) * spec.ringRadius,
      baseZ: clamped.z + Math.cos(angle) * spec.ringRadius,
      rise: 0,        // 0 = retracted, 1 = full 4.65m height
      leanRad: 0,     // 0 = upright, 0.314 = tense inward lean, 1.41 = slammed flat inward
      shake: 0,       // 0..1 seismic tremor
      load: 0,        // 0..1.25 rack load bar (1.0+ = OVERCLOCK)
      temp: 0,        // 0..1 copper busbar thermal glow
      flash: 0,       // 0..1 honest 100ms white-gold snap tell
      derez: 0,       // 0..1 PrismVerse triangle wireframe dissolve
      shattered: false,
    });
    tethers.push({
      index: i,
      fromIdx: i,
      toIdx: (i + 1) % spec.pillarCount,
      intact: false,
      power: 0,
      isHotAisle: i === hotAisleIndex,
      sparkTimer: 0,
    });
  }

  _prisonSeq += 1;
  return {
    id: spec.id,
    instanceUid: `monolith_${_prisonSeq}_${Math.floor((ctx?.rand ? ctx.rand() : 0.5) * 1e6)}`,
    stage: 'windup', // 'windup' | 'erupting' | 'pressurizing' | 'collapsing' | 'flash_boil' | 'derez' | 'done'
    elapsed: 0,
    ageAfterCollapse: 0,
    lastSteppedTick: -1,
    ownedByActiveAttack: true,
    centerX: clamped.x,
    centerZ: clamped.z,
    steerOffsetX: 0,
    steerOffsetZ: 0,
    ringYaw,
    ringRadius: spec.ringRadius,
    locked: false,
    lockFlash: 0,
    hotAisleIndex,
    hotAisleAngle: ringYaw,

    // Deterministic event milestones
    erupted: false,
    eruptedAt: spec.windupSec,
    holdExtensionSec: 0,
    collapseAt: spec.windupSec + spec.baseHoldSec,
    releaseFlashSent: false,
    collapsed: false,
    flashBoilAt: spec.windupSec + spec.baseHoldSec + spec.flashBoilDelaySec,
    flashBoilFired: false,
    flashBoilProgress: 0,
    derezProgress: 0,
    finished: false,
    feinted: false,

    // Combat reactivity flags
    wasTargetInsideOnErupt: false,
    wasTargetInsideOnCollapse: false,
    escapedViaIFrames: false,
    vendorLockedTriggered: false,
    tetherCooldown: 0,
    tetherZaps: 0,
    hitCount: 0,

    // Runtime handles
    sigilTelegraphId: null,
    rackAnchorHazardId: null,
    flashBoilTelegraphId: null,
    flashBoilHazardId: null,
    obstacleIds: [],
    pillars,
    tethers,
    telegraphZones: [],
  };
}

function recomputePillarAnchors(ps) {
  const spec = MONOLITH_PRISON_SPEC;
  const step = (Math.PI * 2) / spec.pillarCount;
  for (let i = 0; i < ps.pillars.length; i++) {
    const p = ps.pillars[i];
    p.angle = ps.ringYaw + i * step + step * 0.5;
    p.baseX = ps.centerX + Math.sin(p.angle) * ps.ringRadius;
    p.baseZ = ps.centerZ + Math.cos(p.angle) * ps.ringRadius;
  }
  ps.hotAisleAngle = ps.ringYaw;
}

/**
 * Build fair AI visible telegraph descriptors (ZERO input reading!).
 */
function updateTelegraphZones(ps) {
  const spec = MONOLITH_PRISON_SPEC;
  const zones = [];
  const t = ps.elapsed;

  if (!ps.erupted && !ps.feinted) {
    zones.push({
      id: `${ps.instanceUid}_erupt_ring`,
      shape: TELEGRAPH_SHAPE.RING,
      x: ps.centerX,
      z: ps.centerZ,
      innerRadius: spec.eruptInnerRadius,
      radius: spec.eruptOuterRadius,
      impactIn: Math.max(0, ps.eruptedAt - t),
      isLocked: ps.locked,
      isDelayed: false,
      isReleaseFlash: ps.locked && (ps.eruptedAt - t) <= 0.14,
      safePocket: { x: ps.centerX, z: ps.centerZ, radius: spec.eruptInnerRadius - 0.3 },
    });
  }

  if (ps.erupted && !ps.collapsed) {
    const eta = Math.max(0, ps.collapseAt - t);
    zones.push({
      id: `${ps.instanceUid}_collapse_core`,
      shape: TELEGRAPH_SHAPE.CIRCLE,
      x: ps.centerX,
      z: ps.centerZ,
      radius: spec.collapseRadius,
      impactIn: eta,
      isLocked: true,
      isDelayed: true,
      isReleaseFlash: eta <= spec.releaseFlashLeadSec,
      escapeGapAngle: ps.hotAisleAngle,
      requiresIFrameToCrossRing: true,
    });
  }

  if (ps.collapsed && !ps.flashBoilFired) {
    const eta = Math.max(0, ps.flashBoilAt - t);
    zones.push({
      id: `${ps.instanceUid}_flash_boil`,
      shape: TELEGRAPH_SHAPE.RING,
      x: ps.centerX,
      z: ps.centerZ,
      innerRadius: spec.flashBoilInnerRadius,
      radius: spec.flashBoilOuterRadius,
      impactIn: eta,
      isLocked: true,
      isDelayed: true,
      isReleaseFlash: eta <= 0.12,
      safePocket: { x: ps.centerX, z: ps.centerZ, radius: spec.flashBoilInnerRadius - 0.2 },
    });
  }

  ps.telegraphZones = zones;
  return zones;
}

function getIsButtonHeld(ctx) {
  if (!ctx) return false;
  if (ctx.input && typeof ctx.input.isHeld === 'boolean') return ctx.input.isHeld;
  if (typeof ctx.attackHeld === 'boolean') return ctx.attackHeld;
  const active = ctx.boss?.activeAttack;
  if (active && typeof active.delayHeldSec === 'number' && active.delayHeldSec > 0.01) {
    return true;
  }
  return Boolean(ctx.delayHeldSec && ctx.delayHeldSec > 0.01);
}

function safeEmitVfx(ctx, kind, payload) {
  if (typeof ctx?.emitVfx === 'function') ctx.emitVfx(kind, payload);
}

function safeEmitSfx(ctx, id, opts) {
  if (typeof ctx?.emitSfx === 'function') ctx.emitSfx(id, opts);
}

function safeWreckProps(ctx, x, z, radius, force) {
  if (typeof ctx?.wreckPropsInRadius === 'function') {
    ctx.wreckPropsInRadius(x, z, radius, force);
  } else if (typeof ctx?.impulseProps === 'function') {
    ctx.impulseProps(x, z, radius, force);
  }
}

/**
 * Emits rich Silicon Seraph pose + @22 model-p2 reactive wing/fan/core/halberd hints!
 */
function safeSetPose(ctx, pose) {
  if (typeof ctx?.setPoseHint === 'function') {
    ctx.setPoseHint(pose);
  } else if (ctx?.boss) {
    ctx.boss.poseHint = pose;
  }
}

// ============================================================================
// 3. BEAT EXECUTION FUNCTIONS (Pure 60Hz Deterministic Simulation)
// ============================================================================

function triggerBeat1Eruption(ps, ctx) {
  if (ps.erupted || ps.feinted) return;
  const spec = MONOLITH_PRISON_SPEC;
  ps.erupted = true;
  ps.locked = true;
  ps.eruptedAt = ps.elapsed;
  ps.collapseAt = ps.eruptedAt + spec.baseHoldSec;
  ps.flashBoilAt = ps.collapseAt + spec.flashBoilDelaySec;
  ps.stage = 'erupting';

  const target = ctx?.target;
  if (target) {
    const d = Math.hypot(target.x - ps.centerX, target.z - ps.centerZ);
    ps.wasTargetInsideOnErupt = d < spec.ringRadius;
  }

  for (let i = 0; i < ps.tethers.length; i++) {
    ps.tethers[i].intact = true;
    ps.tethers[i].power = ps.tethers[i].isHotAisle ? 0.55 : 1.0;
  }

  // Register 8 narrow solid pillar obstacles so players/AI weave cleanly through the 8 gaps
  registerPillarObstacles(ps, ctx);

  // Register a spatial rack-anchor hazard so AttackSynergyEngine (@6) triggers BUSBAR RAILGUN
  // when Mercer chains Wafer-Halberd Cross-Judgment / Blink / Quake through the Monolith Prison!
  if (typeof ctx?.spawnHazard === 'function') {
    ps.rackAnchorHazardId = ctx.spawnHazard({
      kind: 'monolith_rack_pillar',
      owner: 'boss',
      attackId: spec.id,
      x: ps.centerX,
      y: 0,
      z: ps.centerZ,
      shape: HITBOX_SHAPE.RING,
      innerRadius: spec.eruptInnerRadius,
      radius: spec.ringRadius,
      detonateAt: null,
      detonateDelay: spec.baseHoldSec + spec.maxExtraDelaySec + 0.6,
      activeDuration: 0.1,
      detonateDamage: 0,
      tickDamage: 0,
      poiseDamage: 0,
      duration: spec.baseHoldSec + spec.maxExtraDelaySec + 0.8,
      damage: 0,
      visualTag: 'monolith_rack_cage',
    });
  }

  // Beat 1 Perimeter Ring Hitbox (catches premature outward panic-rolls!)
  if (typeof ctx?.spawnHitbox === 'function') {
    ctx.spawnHitbox({
      id: `${ps.instanceUid}_beat1_erupt`,
      shape: HITBOX_SHAPE.RING,
      x: ps.centerX,
      y: 0,
      z: ps.centerZ,
      yaw: ps.ringYaw,
      innerRadius: spec.eruptInnerRadius,
      radius: spec.eruptOuterRadius,
      height: spec.pillarHeight,
      damage: spec.eruptDamage,
      staminaDamage: spec.eruptStaminaDamage,
      poiseDamage: spec.eruptPoiseDamage,
      knockback: spec.eruptKnockback,
      damageType: DAMAGE_TYPE.SHOCKWAVE,
      unblockable: false,
      isGrab: false,
      destroysProps: true,
      durationSec: spec.eruptDurationSec,
      hitstopSec: spec.hitstopEruptSec,
      beatTag: 'MONOLITH_ERUPTION',
    });
  }

  // Telegraph the delayed inward collapse core for players & fair AI
  if (typeof ctx?.spawnTelegraph === 'function') {
    ctx.spawnTelegraph({
      shape: TELEGRAPH_SHAPE.CIRCLE,
      x: ps.centerX,
      z: ps.centerZ,
      yaw: ps.ringYaw,
      radius: spec.collapseRadius,
      duration: spec.baseHoldSec + 0.14,
      color: '#ffaa22',
      style: 'amber',
      isDelayed: true,
    });
  }

  safeWreckProps(ctx, ps.centerX, ps.centerZ, spec.eruptOuterRadius + 0.4, 16);
  ctx?.addCameraTrauma?.(0.42, 2.2);
  safeSetPose(ctx, {
    pose: 'seraph_prison_command',
    wingFormation: 'x_flare',
    wingSpread: 1.35,
    fanSpeed: 6.2,
    coreCharge: 1.15,
    telegraph: 1.1,
    telegraphColor: 0xffaa22,
    hoverLift: 0.72,
  });

  safeEmitVfx(ctx, 'monolith_prison_erupt', {
    x: ps.centerX,
    z: ps.centerZ,
    radius: ps.ringRadius,
    yaw: ps.ringYaw,
    pillars: ps.pillars.map((p) => ({ x: p.baseX, z: p.baseZ, angle: p.angle })),
  });
  // Exact studio audio ID in src/audio/audio-manager.js & boss-sfx-layers.js!
  safeEmitSfx(ctx, 'p2_07_monolith_rise', { x: ps.centerX, z: ps.centerZ, volume: 0.98 });
}

function evaluatePrismLinkTethers(ps, ctx, dt) {
  const spec = MONOLITH_PRISON_SPEC;
  const target = ctx?.target;
  if (!target) return;

  if (ps.tetherCooldown > 0) ps.tetherCooldown = Math.max(0, ps.tetherCooldown - dt);
  for (let i = 0; i < ps.tethers.length; i++) {
    if (ps.tethers[i].sparkTimer > 0) {
      ps.tethers[i].sparkTimer = Math.max(0, ps.tethers[i].sparkTimer - dt);
    }
  }

  const dx = target.x - ps.centerX;
  const dz = target.z - ps.centerZ;
  const dist = Math.hypot(dx, dz);

  if (dist < spec.tetherInnerRadius || dist > spec.tetherOuterRadius) return;

  const angleFromCenter = Math.atan2(dx, dz);
  const relAngle = normalizeAngle(angleFromCenter - ps.ringYaw);
  const step = (Math.PI * 2) / spec.pillarCount;
  const segIdx =
    ((Math.floor(((relAngle + Math.PI * 2) % (Math.PI * 2)) / step) % spec.pillarCount) +
      spec.pillarCount) %
    spec.pillarCount;
  const tether = ps.tethers[segIdx];
  if (!tether || !tether.intact) return;

  // Fair Soulslike Skill: i-frame Dodge Roll phases cleanly right through the PrismLink laser gap!
  if (target.isInvulnerable) {
    if (!ps.escapedViaIFrames) {
      ps.escapedViaIFrames = true;
      tether.sparkTimer = 0.35;
      safeEmitVfx(ctx, 'prismlink_iframe_phase', {
        x: target.x,
        y: 1.0,
        z: target.z,
        color: '#14e8ff',
        reason: 'DODGED_IFRAMES',
      });
      safeEmitSfx(ctx, 'emp_dodge', { x: target.x, z: target.z, volume: 0.72, pitch: 1.25 });
    }
    return;
  }

  // Hot-Aisle Shortcut gap has slightly narrower snare thickness so observant players can slip out
  if (tether.isHotAisle && Math.abs(dist - spec.ringRadius) > 0.22) {
    return;
  }

  if (ps.tetherCooldown > 0) return;

  // Tripped PrismLink Tether! Chip shock + interrupt Espresso Flask + inward repulsion
  ps.tetherCooldown = spec.tetherCooldownSec;
  ps.tetherZaps += 1;
  tether.sparkTimer = 0.45;

  if (typeof ctx?.spawnHitbox === 'function') {
    ctx.spawnHitbox({
      id: `${ps.instanceUid}_tether_${ps.tetherZaps}`,
      shape: HITBOX_SHAPE.SPHERE,
      x: target.x,
      y: 1.0,
      z: target.z,
      radius: 0.95,
      damage: spec.tetherDamage,
      staminaDamage: spec.tetherStaminaDamage,
      poiseDamage: spec.tetherPoiseDamage,
      knockback: 2.4,
      damageType: DAMAGE_TYPE.SILICON_ENERGY,
      unblockable: false,
      isGrab: false,
      destroysProps: false,
      durationSec: 0.08,
      hitstopSec: 0.04,
      beatTag: 'PRISMLINK_TETHER',
    });
  }

  if (target.isHealing && typeof ctx?.shatterTargetFlask === 'function') {
    ctx.shatterTargetFlask(spec.tetherAntiHealSec);
  }

  if (dist > 0.01 && typeof ctx?.applyTargetForce === 'function') {
    const inv = 1 / dist;
    ctx.applyTargetForce(-dx * inv * spec.tetherInwardForce, -dz * inv * spec.tetherInwardForce, 12);
  }

  safeEmitVfx(ctx, 'prismlink_tether_zap', {
    x: target.x,
    y: 1.05,
    z: target.z,
    centerX: ps.centerX,
    centerZ: ps.centerZ,
    segment: segIdx,
  });
  safeEmitSfx(ctx, 'p2_07_monolith_rise', { x: target.x, z: target.z, volume: 0.55, pitch: 1.55 });
}

function triggerBeat2Collapse(ps, ctx) {
  if (ps.collapsed || ps.feinted) return;
  const spec = MONOLITH_PRISON_SPEC;
  ps.collapsed = true;
  ps.stage = 'collapsing';
  ps.ageAfterCollapse = 0;
  ps.flashBoilAt = ps.elapsed + spec.flashBoilDelaySec;

  // Release temporary upright pillar obstacles as racks tear loose and slam flat inward!
  cleanupPillarObstacles(ps, ctx);

  for (let i = 0; i < ps.tethers.length; i++) {
    ps.tethers[i].intact = false;
    ps.tethers[i].power = 0;
    ps.tethers[i].sparkTimer = 0.5;
  }

  // Scale collapse damage smoothly with Margit hold-to-delay charge (102 -> 124!)
  const holdFrac = clamp(ps.holdExtensionSec / spec.maxExtraDelaySec, 0, 1);
  const dmg = Math.round(lerp(spec.collapseDamageBase, spec.collapseDamageMaxHold, holdFrac));

  const target = ctx?.target;
  const targetDist = target ? Math.hypot(target.x - ps.centerX, target.z - ps.centerZ) : 999;
  ps.wasTargetInsideOnCollapse = targetDist <= spec.collapseRadius;
  const isVendorLocked = ps.wasTargetInsideOnErupt && ps.wasTargetInsideOnCollapse && !ps.escapedViaIFrames;
  if (isVendorLocked) ps.vendorLockedTriggered = true;

  // Beat 2 Core Crushing Implosion Hitbox!
  if (typeof ctx?.spawnHitbox === 'function') {
    ctx.spawnHitbox({
      id: `${ps.instanceUid}_beat2_collapse`,
      shape: HITBOX_SHAPE.CYLINDER,
      x: ps.centerX,
      y: 0,
      z: ps.centerZ,
      yaw: ps.ringYaw,
      radius: spec.collapseRadius,
      height: 3.4,
      damage: dmg,
      staminaDamage: spec.collapseStaminaDamage,
      poiseDamage: spec.collapsePoiseDamage,
      knockback: spec.collapseKnockback,
      damageType: DAMAGE_TYPE.PHYSICAL,
      unblockable: false,
      isGrab: false,
      destroysProps: true,
      durationSec: spec.collapseDurationSec,
      hitstopSec: isVendorLocked ? spec.hitstopVendorLockedSec : spec.hitstopCollapseSec,
      isDelayedRollCatch: true,
      beatTag: isVendorLocked ? 'VENDOR_LOCKED_CRUSH' : 'MONOLITH_COLLAPSE',
    });
  }

  safeWreckProps(ctx, ps.centerX, ps.centerZ, spec.collapsePropRadius, spec.collapsePropForce);
  ctx?.addCameraTrauma?.(isVendorLocked ? 0.92 : 0.76, 5.4);
  ctx?.requestBroadcastShot?.('impact_crane', { x: ps.centerX, z: ps.centerZ, duration: 0.9 });

  // The coolant blast is announced on the floor
  if (typeof ctx?.spawnTelegraph === 'function') {
    ps.flashBoilTelegraphId = ctx.spawnTelegraph({
      shape: TELEGRAPH_SHAPE.RING,
      x: ps.centerX,
      z: ps.centerZ,
      yaw: ps.ringYaw,
      innerRadius: spec.flashBoilInnerRadius,
      radius: spec.flashBoilOuterRadius,
      duration: spec.flashBoilDelaySec,
      color: '#14e8ff',
      style: 'coolant',
      isDelayed: true,
    });
  }

  safeEmitVfx(ctx, 'monolith_prison_collapse', {
    x: ps.centerX,
    z: ps.centerZ,
    radius: spec.collapseRadius,
    decalType: 'scorch',
    decalRadius: spec.collapseRadius + 1.2,
    vendorLocked: isVendorLocked,
    holdFrac,
  });
  // Exact studio audio ID in src/audio/audio-manager.js & boss-sfx-layers.js!
  safeEmitSfx(ctx, 'p2_07_monolith_crush', {
    x: ps.centerX,
    z: ps.centerZ,
    volume: 1.0,
    pitch: 1.0 - holdFrac * 0.08,
  });

  safeSetPose(ctx, {
    pose: 'seraph_prison_crush',
    wingFormation: 'cocoon',
    wingSpread: 0.42,
    fanSpeed: 7.8,
    coreCharge: 1.5,
    emissiveBoost: 3.4,
    hoverLift: 0.44,
  });
}

function triggerBeat3FlashBoil(ps, ctx) {
  if (ps.flashBoilFired || ps.feinted) return;
  const spec = MONOLITH_PRISON_SPEC;
  ps.flashBoilFired = true;
  ps.stage = 'flash_boil';
  ps.flashBoilProgress = 0;

  if (!ps.flashBoilHazardId && typeof ctx?.spawnHitbox === 'function') {
    ctx.spawnHitbox({
      id: `${ps.instanceUid}_beat3_flashboil`,
      shape: HITBOX_SHAPE.RING,
      x: ps.centerX,
      y: 0,
      z: ps.centerZ,
      yaw: ps.ringYaw,
      innerRadius: spec.flashBoilInnerRadius,
      radius: spec.flashBoilOuterRadius,
      height: 2.2,
      damage: spec.flashBoilDamage,
      staminaDamage: spec.flashBoilStaminaDamage,
      poiseDamage: spec.flashBoilPoiseDamage,
      knockback: spec.flashBoilKnockback,
      damageType: DAMAGE_TYPE.THERMAL,
      unblockable: false,
      isGrab: false,
      destroysProps: true,
      durationSec: spec.flashBoilDurationSec,
      hitstopSec: spec.hitstopFlashBoilSec,
      beatTag: 'COOLANT_FLASH_BOIL',
    });
  }

  safeWreckProps(ctx, ps.centerX, ps.centerZ, spec.flashBoilOuterRadius, 14);
  ctx?.addCameraTrauma?.(0.46, 2.6);
  safeEmitVfx(ctx, 'monolith_coolant_flashboil', {
    x: ps.centerX,
    z: ps.centerZ,
    innerRadius: spec.flashBoilInnerRadius,
    outerRadius: spec.flashBoilOuterRadius,
    decalType: 'coolant',
  });
  safeEmitSfx(ctx, 'p2_07_monolith_crush', { x: ps.centerX, z: ps.centerZ, volume: 0.85, pitch: 1.38 });
}

/**
 * The hits of the drawn cage, handed to the engine when the racks shoot up: the ring they come up in, the laser gaps,
 * the racks falling inward and the coolant blast. Each goes off when its picture does (all follow the cage's own clock),
 * and the employee can see the crash and the blast coming.
 */
function landPrisonHits(ps, ctx) {
  if (ps.hitsLanded) return;
  ps.hitsLanded = true;
  const spec = MONOLITH_PRISON_SPEC;
  ctx.spawnHitbox({
    shape: HITBOX_SHAPE.RING,
    x: ps.centerX,
    z: ps.centerZ,
    yaw: ps.ringYaw,
    innerRadius: spec.eruptInnerRadius,
    radius: spec.eruptOuterRadius,
    damage: spec.eruptDamage,
    poiseDamage: spec.eruptPoiseDamage,
    durationSec: spec.eruptDurationSec,
  });

  const spot = { x: ps.centerX, z: ps.centerZ, visualTag: 'monolith_rack_cage' };
  ps.hitHazardIds = [
    ctx.spawnHazard({
      ...spot,
      kind: 'monolith_crush',
      radius: spec.collapseRadius,
      damage: spec.collapseDamageBase,
      poiseDamage: spec.collapsePoiseDamage,
      detonateDelay: spec.baseHoldSec + spec.crushLandsAfterSec,
      duration: 0.12,
      tick(h, engine, dt) {
        if (h.detonated) return;
        if (ps.finished || ps.feinted) { h.expiresAt = -1; return; }
        const e = engine.empBrain?.state;
        if (e && ps.erupted && !ps.collapsed && ps.elapsed - ps.eruptedAt >= 0.14) {
          evaluatePrismLinkTethers(ps, {
            target: e,
            spawnHitbox: ctx.spawnHitbox,
            emitVfx: ctx.emitVfx,
            emitSfx: ctx.emitSfx,
            applyTargetForce: (fx, fz) => { e.vx += fx * dt; e.vz += fz * dt; },
          }, dt);
        }
        const holdFrac = clamp(ps.holdExtensionSec / spec.maxExtraDelaySec, 0, 1);
        h.damage = lerp(spec.collapseDamageBase, spec.collapseDamageMaxHold, holdFrac);
        h.detonateAt = engine.simTime + Math.max(0, ps.collapseAt + spec.crushLandsAfterSec - ps.elapsed);
        h.expiresAt = h.detonateAt + 0.12;
      },
    }),
    ctx.spawnHazard({
      ...spot,
      kind: 'monolith_coolant_flashboil',
      radius: spec.flashBoilOuterRadius,
      damage: spec.flashBoilDamage,
      poiseDamage: spec.flashBoilPoiseDamage,
      detonateDelay: spec.baseHoldSec + spec.flashBoilDelaySec,
      duration: spec.flashBoilDurationSec,
      tick(h, engine) {
        if (ps.finished || ps.feinted) { h.expiresAt = -1; return; }
        const e = engine.empBrain?.state;
        if (!h.detonated) {
          h.detonateAt = engine.simTime + Math.max(0, ps.flashBoilAt - ps.elapsed);
          h.expiresAt = h.detonateAt + spec.flashBoilDurationSec;
        }
        // the calm eye in the middle: whoever stands there isn't touched
        if (e && Math.hypot(e.x - h.x, e.z - h.z) < spec.flashBoilInnerRadius - 0.3 && engine.simTime >= h.detonateAt) h.hitDone = true;
      },
    }),
  ];
}

/**
 * Pure deterministic 60Hz kinematics step. The cage has one clock: the boss controller carries it (see onWindup).
 */
function stepPrisonKinematics(ps, ctx, dt) {
  if (!ps || ps.finished) return;
  const spec = MONOLITH_PRISON_SPEC;

  // Prevent double-stepping in the same simulation tick if both onTick & onPersistentTick fire
  const tickId = typeof ctx?.tick === 'number' ? ctx.tick : (typeof ctx?.sim?.tickCount === 'number' ? ctx.sim.tickCount : -1);
  if (tickId >= 0 && ps.lastSteppedTick === tickId) return;
  if (tickId >= 0) ps.lastSteppedTick = tickId;

  ps.elapsed += dt;

  // If feint-canceled early during windup, rapidly dissolve sigil & finish cleanly
  if (ps.feinted) {
    ps.derezProgress = clamp(ps.derezProgress + dt * 4.5, 0, 1);
    if (ps.derezProgress >= 1.0) {
      ps.stage = 'done';
      ps.finished = true;
    }
    updateTelegraphZones(ps);
    return;
  }

  // --------------------------------------------------------------------------
  // STAGE 0: WINDUP — Track Target + Boss WASD Steering -> HARD LOCK at 0.36s
  // --------------------------------------------------------------------------
  if (!ps.erupted) {
    if (!ps.locked) {
      const target = ctx?.target;
      const boss = ctx?.boss;

      if (target) {
        const desiredX = target.x + (target.vx || 0) * spec.leadVelocitySec;
        const desiredZ = target.z + (target.vz || 0) * spec.leadVelocitySec;
        const followRate = clamp(dt * 8.0, 0, 1);
        ps.centerX = lerp(ps.centerX, desiredX + ps.steerOffsetX, followRate);
        ps.centerZ = lerp(ps.centerZ, desiredZ + ps.steerOffsetZ, followRate);
      }

      // Live Boss Directional Steering (WASD / Left Stick nudges prison placement!)
      // Right-handed Y-up (+Z forward at yaw 0): fwd=(sin,0,cos), right=(-cos,0,+sin)
      const moveX = ctx?.input?.steerX ?? 0;
      const moveZ = ctx?.input?.steerY ?? 0;
      if (Math.abs(moveX) > 0.05 || Math.abs(moveZ) > 0.05) {
        const yaw = boss?.yaw || 0;
        const fwdX = Math.sin(yaw);
        const fwdZ = Math.cos(yaw);
        const rightX = -Math.cos(yaw);
        const rightZ = Math.sin(yaw);
        const dx = (rightX * moveX + fwdX * moveZ) * spec.steerSpeed * dt;
        const dz = (rightZ * moveX + fwdZ * moveZ) * spec.steerSpeed * dt;
        ps.steerOffsetX = clamp(ps.steerOffsetX + dx, -spec.maxSteerOffset, spec.maxSteerOffset);
        ps.steerOffsetZ = clamp(ps.steerOffsetZ + dz, -spec.maxSteerOffset, spec.maxSteerOffset);
        ps.centerX += dx * 0.45;
        ps.centerZ += dz * 0.45;
      }

      const clamped = clampToArena(ps.centerX, ps.centerZ);
      ps.centerX = clamped.x;
      ps.centerZ = clamped.z;
      if (boss) {
        ps.ringYaw = Math.atan2(boss.x - ps.centerX, boss.z - ps.centerZ);
      }
      recomputePillarAnchors(ps);

      // Lock coordinate cleanly at t=0.36s (0.26s honest pre-eruption sprint-out window!)
      if (ps.elapsed >= spec.lockAtSec) {
        ps.locked = true;
        ps.lockFlash = 1.0;
        safeEmitVfx(ctx, 'monolith_sigil_lock', {
          x: ps.centerX,
          z: ps.centerZ,
          radius: ps.ringRadius,
        });
        safeEmitSfx(ctx, 'p2_07_monolith_rise', { x: ps.centerX, z: ps.centerZ, volume: 0.65, pitch: 1.4 });
      }
    } else {
      ps.lockFlash = Math.max(0, ps.lockFlash - dt * 4.5);
    }

    const preErupt = smoothstep(spec.lockAtSec, spec.windupSec, ps.elapsed);
    for (let i = 0; i < ps.pillars.length; i++) {
      ps.pillars[i].rise = preErupt * 0.08;
      ps.pillars[i].load = preErupt * 0.15;
    }

    // Auto-trigger Beat 1 in standalone/custom harnesses where onActive isn't invoked externally
    if (ps.elapsed >= spec.windupSec && !ctx?.boss?.activeAttack) {
      triggerBeat1Eruption(ps, ctx);
    }

    updateTelegraphZones(ps);
    return;
  }

  // --------------------------------------------------------------------------
  // STAGE 1 & 2: ERUPTION RISE + PRESSURIZATION CAGE + MARGIT HOLD-TO-DELAY
  // --------------------------------------------------------------------------
  if (!ps.collapsed) {
    const sinceErupt = ps.elapsed - ps.eruptedAt;

    // Live Margit Hold-to-Delay: holding button extends collapse up to +0.55s!
    const isHeld = getIsButtonHeld(ctx);
    if (isHeld && sinceErupt >= 0.18 && ps.holdExtensionSec < spec.maxExtraDelaySec) {
      const add = Math.min(dt, spec.maxExtraDelaySec - ps.holdExtensionSec);
      ps.holdExtensionSec += add;
      ps.collapseAt += add;
      ps.flashBoilAt = ps.collapseAt + spec.flashBoilDelaySec;

      if (ctx?.boss?.activeAttack && ctx.boss.activeAttack.stage === 'ACTIVE') {
        const neededActive = (ps.collapseAt - ps.eruptedAt) + spec.collapseSlamSec;
        if (ctx.boss.activeAttack.activeSec < neededActive) {
          ctx.boss.activeAttack.activeSec = neededActive;
        }
      }
    }

    const riseT = clamp(sinceErupt / 0.19, 0, 1);
    const riseCurve = riseT < 0.78
      ? smoothstep(0, 0.78, riseT) * 1.04
      : lerp(1.04, 1.0, (riseT - 0.78) / 0.22);

    const holdDur = Math.max(0.1, ps.collapseAt - ps.eruptedAt);
    const pressFrac = clamp(sinceErupt / holdDur, 0, 1);
    const timeToCollapse = ps.collapseAt - ps.elapsed;

    ps.stage = sinceErupt < 0.22 ? 'erupting' : 'pressurizing';

    // Honest 100ms White-Gold Specular Release Flash ("THE SNAP TELL" for human players & AI!)
    if (!ps.releaseFlashSent && timeToCollapse <= spec.releaseFlashLeadSec) {
      ps.releaseFlashSent = true;
      safeSetPose(ctx, {
        pose: 'seraph_prison_snap_glint',
        wingFormation: 'x_flare',
        wingSpread: 1.52,
        fanSpeed: 8.0,
        coreCharge: 1.45,
        telegraph: 1.5,
        telegraphColor: 0xfff3c4,
        emissiveBoost: 2.8,
        hoverLift: 0.78,
      });
      safeEmitVfx(ctx, 'monolith_release_flash', {
        x: ps.centerX,
        z: ps.centerZ,
        radius: ps.ringRadius,
        color: '#fff3c4',
      });
      safeEmitSfx(ctx, 'p2_07_monolith_rise', { x: ps.centerX, z: ps.centerZ, volume: 0.9, pitch: 1.85 });
    }

    for (let i = 0; i < ps.pillars.length; i++) {
      const p = ps.pillars[i];
      p.rise = riseCurve;
      p.leanRad = smoothstep(0.12, 0.98, pressFrac) * 0.314;
      p.shake = smoothstep(0.25, 1.0, pressFrac);
      p.load = lerp(0.15, 1.24, pressFrac);
      p.temp = smoothstep(0.2, 1.0, pressFrac);
      p.flash = timeToCollapse <= spec.releaseFlashLeadSec
        ? clamp(1.0 - Math.max(0, timeToCollapse) / spec.releaseFlashLeadSec, 0, 1)
        : 0;
    }

    // The laser gaps are tested in the engine (the crush hazard's tick), where a hit counts.

    if (ps.elapsed >= ps.collapseAt) {
      triggerBeat2Collapse(ps, ctx);
    }

    updateTelegraphZones(ps);
    return;
  }

  // --------------------------------------------------------------------------
  // STAGE 3, 4 & 5: INWARD SLAM BALLISTICS -> BEAT 3 FLASH-BOIL -> DE-REZ
  // --------------------------------------------------------------------------
  ps.ageAfterCollapse += dt;

  const slamT = clamp(ps.ageAfterCollapse / spec.collapseSlamSec, 0, 1);
  const slamEase = slamT * slamT * (2.2 - 1.2 * slamT);
  const bounce = slamT >= 1.0
    ? Math.sin(clamp((ps.ageAfterCollapse - spec.collapseSlamSec) / 0.18, 0, 1) * Math.PI) * -0.045
    : 0;
  const slamLean = lerp(0.314, 1.41, slamEase) + bounce;

  if (!ps.flashBoilFired && ps.elapsed >= ps.flashBoilAt) {
    triggerBeat3FlashBoil(ps, ctx);
  }

  if (ps.flashBoilFired) {
    ps.flashBoilProgress = clamp((ps.elapsed - ps.flashBoilAt) / 0.62, 0, 1);
  }

  const derezStartAge = spec.flashBoilDelaySec + 0.30;
  if (ps.ageAfterCollapse >= derezStartAge) {
    ps.stage = 'derez';
    ps.derezProgress = clamp((ps.ageAfterCollapse - derezStartAge) / spec.derezDurationSec, 0, 1);
    if (ps.derezProgress >= 1.0) {
      ps.stage = 'done';
      ps.finished = true;
    }
  }

  const coolFade = Math.exp(-ps.ageAfterCollapse * 1.15);
  for (let i = 0; i < ps.pillars.length; i++) {
    const p = ps.pillars[i];
    p.rise = 1.0;
    p.leanRad = slamLean;
    p.shake = slamT < 1.0 ? 1.0 : Math.max(0, 1.0 - (ps.ageAfterCollapse - spec.collapseSlamSec) * 4.5);
    p.load = Math.max(0, 1.24 * coolFade);
    p.temp = clamp(coolFade * 1.1, 0, 1);
    p.flash = Math.max(0, 1.0 - ps.ageAfterCollapse * 7.5);
    p.derez = ps.derezProgress;
    p.shattered = slamT >= 0.92;
  }

  updateTelegraphZones(ps);
}

// ============================================================================
// 4. TRIPLE-A THREE.JS VISUAL FACTORY (ZERO TOP-LEVEL THREE IMPORT, 7 DRAW CALLS)
// ============================================================================

const _cachedRackTextures = new WeakMap();
const _rigByScene = new WeakMap();

function getOrCreateMonolithTextures(THREE) {
  if (_cachedRackTextures.has(THREE)) return _cachedRackTextures.get(THREE);
  if (typeof document === 'undefined' || !document.createElement) {
    _cachedRackTextures.set(THREE, null);
    return null;
  }

  const w = 512;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d');
  if (!g) return null;

  const bg = g.createLinearGradient(0, 0, w, 0);
  bg.addColorStop(0.0, '#101419');
  bg.addColorStop(0.12, '#1d242c');
  bg.addColorStop(0.5, '#0c1014');
  bg.addColorStop(0.88, '#1d242c');
  bg.addColorStop(1.0, '#0a0d11');
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);

  // Chamfered brushed-titanium structural side rails
  g.fillStyle = '#2b333e';
  g.fillRect(0, 0, 34, h);
  g.fillRect(w - 34, 0, 34, h);
  g.fillStyle = '#485566';
  g.fillRect(34, 0, 4, h);
  g.fillRect(w - 38, 0, 4, h);

  g.fillStyle = 'rgba(255,255,255,0.025)';
  for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1);

  // 12 Stacked VGX-7200 Liquid-Cooled Compute Blade Bays
  const bayCount = 12;
  const topPad = 86;
  const botPad = 76;
  const baySpan = (h - topPad - botPad) / bayCount;

  for (let i = 0; i < bayCount; i++) {
    const y0 = topPad + i * baySpan;
    const bh = baySpan - 10;

    g.fillStyle = '#07090c';
    g.fillRect(46, y0, w - 92, bh);

    const plate = g.createLinearGradient(46, y0, 46, y0 + bh);
    plate.addColorStop(0, '#232a33');
    plate.addColorStop(0.5, '#151a21');
    plate.addColorStop(1, '#0e1217');
    g.fillStyle = plate;
    g.fillRect(52, y0 + 4, w - 104, bh - 8);

    // Diagonal thermal intake louvers
    g.strokeStyle = '#06080b';
    g.lineWidth = 3;
    for (let lx = 74; lx < w - 140; lx += 14) {
      g.beginPath();
      g.moveTo(lx, y0 + 10);
      g.lineTo(lx + 10, y0 + bh - 10);
      g.stroke();
    }

    // Steel quick-disconnect liquid coolant couplers
    g.strokeStyle = '#8b9ab0';
    g.lineWidth = 2.5;
    g.beginPath();
    g.arc(w - 92, y0 + bh * 0.5, 9, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = '#18b86a';
    g.beginPath();
    g.arc(w - 92, y0 + bh * 0.5, 4, 0, Math.PI * 2);
    g.fill();

    g.fillStyle = 'rgba(180,210,235,0.12)';
    g.fillRect(52, y0 + 4, w - 104, 2);
  }

  // Header Crest: Verdant Silicon Equilateral Prism Emblem + "VGX-7200 // 135kW"
  g.fillStyle = '#141a21';
  g.fillRect(42, 16, w - 84, 58);
  g.strokeStyle = '#2eff8a';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(86, 26);
  g.lineTo(106, 62);
  g.lineTo(66, 62);
  g.closePath();
  g.stroke();

  g.fillStyle = '#b9ffd6';
  g.font = '700 24px monospace';
  g.fillText('VGX-7200 // 135kW', 124, 53);

  // Bottom Floor Clamp Plate with copper hazard notches
  g.fillStyle = '#1f252e';
  g.fillRect(36, h - 66, w - 72, 54);
  g.fillStyle = '#d87a3c';
  for (let x = 52; x < w - 68; x += 36) g.fillRect(x, h - 54, 18, 12);

  const tex = new THREE.CanvasTexture(canvas);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;

  _cachedRackTextures.set(THREE, tex);
  return tex;
}

const SHARED_GLSL_NOISE = /* glsl */ `
float mpHash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float mpNoise2D(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mpHash21(i), mpHash21(i + vec2(1.0, 0.0)), u.x),
    mix(mpHash21(i + vec2(0.0, 1.0)), mpHash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}
float mpFbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    v += a * mpNoise2D(p);
    p = rot * p * 2.02 + vec2(11.7, 23.4);
    a *= 0.5;
  }
  return v;
}
float mpTriWire(vec2 p) {
  vec2 q = vec2(p.x * 1.1547, p.y + p.x * 0.57735);
  vec2 f = fract(q);
  float d1 = min(f.x, 1.0 - f.x);
  float d2 = min(f.y, 1.0 - f.y);
  float d3 = abs(f.x + f.y - 1.0) * 0.7071;
  float edge = min(min(d1, d2), d3);
  return 1.0 - smoothstep(0.02, 0.065, edge);
}
`;

/**
 * Creates the complete 7-draw-call AAA Three.js visual rig for Rack-Scale Monolith Prison.
 * Works cleanly with BOTH `src/render/vfx.js` (uses `ctx.rootGroup`) AND `p2/registry.js` (`ctx.scene`)!
 */
export function createVisuals(THREE, ctx = {}) {
  // Idempotency guard per scene: prevents double-mounting when BOTH vfx.registerAttackRegistry
  // and p2Registry.createVisualControllers invoke createVisuals on the same Three.js scene!
  const targetScene = ctx?.scene || null;
  if (targetScene && _rigByScene.has(targetScene)) {
    const existing = _rigByScene.get(targetScene);
    if (ctx && typeof ctx === 'object') {
      ctx._monolithVisualRig = existing;
      if (ctx.bossModel) existing._bossModelRef = ctx.bossModel;
      if (ctx.vfx) existing._vfxRef = ctx.vfx;
    }
    return existing;
  }

  const spec = MONOLITH_PRISON_SPEC;
  const root = new THREE.Group();
  root.name = 'P2_MonolithPrison_VFX';
  root.visible = false;

  const rackTex = getOrCreateMonolithTextures(THREE);

  // 1. VGX-7200 Liquid Monolith Chassis (InstancedMesh x 8, base pivot)
  const chassisGeo = new THREE.BoxGeometry(spec.pillarWidth, spec.pillarHeight, spec.pillarDepth);
  chassisGeo.translate(0, spec.pillarHeight * 0.5, 0);

  const chassisMat = new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uMap: { value: rackTex },
      uHasMap: { value: rackTex ? 1.0 : 0.0 },
      uTemp: { value: 0 },
      uFlash: { value: 0 },
      uDerez: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vNormalWorld;
      varying vec3 vViewDir;
      varying float vLocalY;
      void main() {
        vUv = uv;
        vLocalY = position.y / ${spec.pillarHeight.toFixed(2)};
        vec4 localPos = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          vec4 worldPos = modelMatrix * instanceMatrix * localPos;
          mat3 instNorm = mat3(modelMatrix) * mat3(instanceMatrix);
        #else
          vec4 worldPos = modelMatrix * localPos;
          mat3 instNorm = mat3(modelMatrix);
        #endif
        vWorldPos = worldPos.xyz;
        vNormalWorld = normalize(instNorm * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform sampler2D uMap;
      uniform float uHasMap;
      uniform float uTemp;
      uniform float uFlash;
      uniform float uDerez;

      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vNormalWorld;
      varying vec3 vViewDir;
      varying float vLocalY;

      ${SHARED_GLSL_NOISE}

      void main() {
        float triEdge = mpTriWire(vWorldPos.xy * 2.6 + vWorldPos.zy * 2.6);
        float noiseVal = mpNoise2D(vWorldPos.xz * 2.2 + vec2(0.0, vLocalY * 4.5));
        float cutLine = uDerez * 1.25 - 0.12;
        float dissolveMask = (vLocalY * 0.65 + noiseVal * 0.35);
        if (uDerez > 0.001 && dissolveMask < cutLine) discard;
        float derezBand = smoothstep(cutLine + 0.24, cutLine, dissolveMask) * step(0.001, uDerez);

        vec3 baseCol = vec3(0.07, 0.09, 0.11);
        if (uHasMap > 0.5) baseCol = texture2D(uMap, vUv).rgb;

        vec3 N = normalize(vNormalWorld);
        vec3 V = normalize(vViewDir);
        vec3 keyDir = normalize(vec3(0.45, 0.85, 0.35));
        vec3 rimDir = normalize(vec3(-0.6, 0.4, -0.7));
        float ndl = max(dot(N, keyDir), 0.0);
        float spec = pow(max(dot(reflect(-keyDir, N), V), 0.0), 36.0);
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.8);
        float backRim = max(dot(N, rimDir), 0.0);

        vec3 lit = baseCol * (0.28 + 0.95 * ndl)
                 + vec3(0.75, 0.88, 0.98) * spec * 0.45
                 + vec3(0.10, 1.00, 0.50) * (fresnel * 0.45 + backRim * 0.18);

        float edgeBevel = smoothstep(0.40, 0.495, max(abs(vUv.x - 0.5), abs(vUv.y - 0.5)));
        vec3 heatCol = mix(vec3(0.12, 1.4, 0.55), vec3(2.4, 1.2, 0.25), uTemp);
        lit += heatCol * edgeBevel * (0.25 + uTemp * 1.35);

        lit += vec3(2.8, 2.55, 1.85) * uFlash * (0.55 + fresnel * 1.4);

        vec3 wireCol = vec3(0.18, 2.5, 1.05) * (0.85 + triEdge * 2.2);
        vec3 finalCol = mix(lit, wireCol, clamp(derezBand * 1.3 + uDerez * triEdge * 0.85, 0.0, 1.0));

        float alpha = clamp(1.0 - uDerez * 0.35 + derezBand * 0.5, 0.0, 1.0);
        gl_FragColor = vec4(finalCol, alpha);
      }
    `,
  });

  const chassisInst = new THREE.InstancedMesh(chassisGeo, chassisMat, spec.pillarCount);
  chassisInst.castShadow = true;
  chassisInst.receiveShadow = true;
  chassisInst.frustumCulled = false;
  root.add(chassisInst);

  // 2. Exposed Naked Copper Busbars (InstancedMesh x 16)
  const busbarGeo = new THREE.BoxGeometry(0.13, spec.pillarHeight * 0.92, 0.14);
  busbarGeo.translate(0, spec.pillarHeight * 0.48, 0);

  const busbarMat = new THREE.MeshStandardMaterial({
    color: 0xd87a3c,
    metalness: 0.92,
    roughness: 0.22,
    emissive: new THREE.Color(0x5a2408),
    emissiveIntensity: 0.35,
  });

  const busbarInst = new THREE.InstancedMesh(busbarGeo, busbarMat, spec.pillarCount * 2);
  busbarInst.frustumCulled = false;
  root.add(busbarInst);

  // 3. Rising 120% Overclock LED & Liquid-Coolant Manifolds (InstancedMesh x 8)
  const manifoldGeo = new THREE.PlaneGeometry(spec.pillarWidth * 0.78, spec.pillarHeight * 0.86);
  manifoldGeo.translate(0, spec.pillarHeight * 0.49, 0);

  const manifoldMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uLoad: { value: 0 },
      uFlash: { value: 0 },
      uOpacity: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        #ifdef USE_INSTANCING
          vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
        #else
          vec4 wp = modelMatrix * vec4(position, 1.0);
        #endif
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uLoad;
      uniform float uFlash;
      uniform float uOpacity;
      varying vec2 vUv;

      ${SHARED_GLSL_NOISE}

      void main() {
        float leftTube = smoothstep(0.085, 0.03, abs(vUv.x - 0.11));
        float rightTube = smoothstep(0.085, 0.03, abs(vUv.x - 0.89));
        float tubes = max(leftTube, rightTube);
        float bubbles = 0.65 + 0.35 * sin(vUv.y * 26.0 - uTime * 9.0);
        float bubbleNoise = mpNoise2D(vec2(vUv.x * 16.0, vUv.y * 14.0 - uTime * 4.5));
        vec3 coolantCol = mix(vec3(0.08, 1.75, 0.85), vec3(0.35, 2.35, 2.65), bubbleNoise * 0.6 + uLoad * 0.25);

        float inMeterX = smoothstep(0.24, 0.27, vUv.x) * (1.0 - smoothstep(0.73, 0.76, vUv.x));
        float segY = fract(vUv.y * 10.0);
        float segMask = smoothstep(0.14, 0.22, segY) * (1.0 - smoothstep(0.78, 0.86, segY));
        float segIndex = floor(vUv.y * 10.0) / 10.0;
        float litSeg = step(segIndex, uLoad);
        float overclockPulse = uLoad > 0.96 ? (0.9 + 0.1 * sin(uTime * 9.0)) : 1.0;

        vec3 ledCol = segIndex < 0.62
          ? vec3(0.15, 2.0, 0.65)
          : (segIndex < 0.85 ? vec3(2.4, 1.45, 0.20) : vec3(2.8, 0.35, 0.28));
        ledCol *= overclockPulse;

        float ledAlpha = inMeterX * segMask * litSeg * 0.92;
        float tubeAlpha = tubes * (0.65 + 0.35 * bubbles);

        vec3 col = coolantCol * tubeAlpha + ledCol * ledAlpha;
        col += vec3(3.0, 2.8, 2.0) * uFlash * (tubes + inMeterX * segMask);

        float alpha = clamp((tubeAlpha + ledAlpha + uFlash * 0.75) * uOpacity, 0.0, 1.0);
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const manifoldInst = new THREE.InstancedMesh(manifoldGeo, manifoldMat, spec.pillarCount);
  manifoldInst.frustumCulled = false;
  root.add(manifoldInst);

  // 4. Octagonal Prism-Circuit Containment Floor Sigil + Cryo Safe-Eye (1 DC)
  const sigilRadius = spec.ringRadius + 2.4;
  const sigilGeo = new THREE.PlaneGeometry(sigilRadius * 2, sigilRadius * 2);
  sigilGeo.rotateX(-Math.PI * 0.5);

  const sigilMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    uniforms: {
      uTime: { value: 0 },
      uWindup: { value: 0 },
      uLocked: { value: 0 },
      uLockFlash: { value: 0 },
      uPress: { value: 0 },
      uFlash: { value: 0 },
      uCollapsed: { value: 0 },
      uSafeEye: { value: 0 },
      uOpacity: { value: 1.0 },
      uHotAngle: { value: 0 },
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
      uniform float uWindup;
      uniform float uLocked;
      uniform float uLockFlash;
      uniform float uPress;
      uniform float uFlash;
      uniform float uCollapsed;
      uniform float uSafeEye;
      uniform float uOpacity;
      uniform float uHotAngle;

      varying vec2 vUv;

      ${SHARED_GLSL_NOISE}

      void main() {
        vec2 p = (vUv * 2.0 - 1.0) * ${(sigilRadius / spec.ringRadius).toFixed(4)};
        float r = length(p);
        if (r > 1.45) discard;

        float ang = atan(p.x, p.y);
        float sector = 3.14159265 / 4.0;
        float octA = mod(ang + sector * 0.5, sector) - sector * 0.5;
        float octR = r * cos(octA) / cos(sector * 0.5);

        float outerRing = smoothstep(0.055, 0.0, abs(octR - 1.0));
        float innerRing = smoothstep(0.04, 0.0, abs(r - 0.80)) * (1.0 - uCollapsed * 0.7);
        float interior = 1.0 - smoothstep(0.98, 1.02, octR);

        float spokeD = abs(sin((ang - sector * 0.5) * 4.0));
        float spokes = smoothstep(0.07, 0.0, spokeD * max(r, 0.18)) * interior * smoothstep(0.14, 0.25, r);
        float inwardFlow = smoothstep(0.25, 0.9, sin(r * 18.0 + uTime * 9.0));

        float cAng = ang + uTime * 1.8;
        vec2 cp = vec2(sin(cAng), cos(cAng)) * r * 3.2;
        float tri = mpTriWire(cp * 1.4) * smoothstep(0.42, 0.16, r);

        float waveR = mix(1.0, 0.08, uPress);
        float pressBand = smoothstep(0.08, 0.0, abs(r - waveR)) * interior * step(0.001, uPress) * (1.0 - uCollapsed);
        float fillTint = (1.0 - smoothstep(waveR - 0.04, waveR + 0.06, r)) * interior * uPress * 0.28 * (1.0 - uCollapsed);

        float hotDelta = abs(atan(sin(ang - uHotAngle), cos(ang - uHotAngle)));
        float hotMark = smoothstep(0.32, 0.05, hotDelta) * smoothstep(0.12, 0.0, abs(r - 0.96)) * uLocked * (1.0 - uCollapsed);

        float eyeR = ${(spec.flashBoilInnerRadius / spec.ringRadius).toFixed(4)};
        float eyeBorder = smoothstep(0.045, 0.0, abs(r - eyeR)) * uSafeEye;
        float eyeFill = (1.0 - smoothstep(eyeR - 0.06, eyeR, r)) * uSafeEye * (0.22 + 0.12 * mpFbm(p * 4.0 + uTime * 0.6));

        float cracks = mpTriWire(p * 3.8) * smoothstep(0.95, 0.15, r) * uCollapsed * 0.65;

        vec3 baseEmerald = vec3(0.10, 1.85, 0.65);
        vec3 amberGold = vec3(2.35, 1.35, 0.22);
        vec3 sigilCol = mix(baseEmerald, amberGold, clamp(uPress * 0.95, 0.0, 1.0));
        vec3 hotCol = vec3(0.25, 2.2, 2.45);
        vec3 eyeCol = vec3(0.14, 2.15, 2.40);

        float baseAlpha = (outerRing * (0.9 + uLocked * 0.7) + innerRing * 0.45 + spokes * (0.38 + inwardFlow * 0.55) + tri * 0.75) * (0.35 + 0.65 * uWindup);
        vec3 col = sigilCol * (baseAlpha + pressBand * 2.1 + fillTint + cracks)
                 + hotCol * hotMark * (1.6 + 0.15 * sin(uTime * 9.0))
                 + eyeCol * (eyeBorder * 1.8 + eyeFill * 1.1)
                 + vec3(2.6, 2.4, 1.6) * (uLockFlash * outerRing * 2.2 + uFlash * interior * 1.35);

        float alpha = clamp((baseAlpha + pressBand + fillTint + hotMark + eyeBorder + eyeFill + cracks + uLockFlash * outerRing + uFlash * interior) * uOpacity, 0.0, 1.0);
        if (alpha < 0.008) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const sigilMesh = new THREE.Mesh(sigilGeo, sigilMat);
  sigilMesh.position.y = 0.035;
  sigilMesh.frustumCulled = false;
  root.add(sigilMesh);

  // 5. PrismLink Optical-Fiber Laser Tethers (InstancedMesh x 16)
  const chordLen = 2 * spec.ringRadius * Math.sin(Math.PI / spec.pillarCount);
  const tetherGeo = new THREE.CylinderGeometry(0.055, 0.055, chordLen, 8, 1, true);
  tetherGeo.rotateZ(Math.PI * 0.5);

  const tetherMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPress: { value: 0 },
      uOpacity: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vColor;
      void main() {
        vUv = uv;
        #ifdef USE_INSTANCING_COLOR
          vColor = instanceColor;
        #else
          vColor = vec3(0.12, 1.0, 0.52);
        #endif
        #ifdef USE_INSTANCING
          vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
        #else
          vec4 wp = modelMatrix * vec4(position, 1.0);
        #endif
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uPress;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vColor;

      void main() {
        float packets = smoothstep(0.55, 0.96, sin(vUv.y * 24.0 - uTime * 11.0));
        float core = smoothstep(0.5, 0.0, abs(vUv.x - 0.5));
        float flicker = 0.95 + 0.05 * sin(uTime * 9.0 + vUv.y * 12.0);
        float endFade = smoothstep(0.0, 0.06, vUv.y) * smoothstep(1.0, 0.94, vUv.y);

        vec3 col = mix(vColor * 1.9, vec3(2.8, 2.9, 2.3), packets * 0.65 + core * 0.45) * flicker;
        float alpha = clamp((0.55 + packets * 0.45) * endFade * uOpacity, 0.0, 1.0);
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const tetherInst = new THREE.InstancedMesh(tetherGeo, tetherMat, spec.pillarCount * 2);
  tetherInst.frustumCulled = false;
  root.add(tetherInst);

  // 6. Beat 3 Superheated Coolant Flash-Boil Annular Shockwave (1 DC)
  const boilGeo = new THREE.PlaneGeometry(spec.flashBoilOuterRadius * 2.25, spec.flashBoilOuterRadius * 2.25);
  boilGeo.rotateX(-Math.PI * 0.5);

  const boilMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -3,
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

      ${SHARED_GLSL_NOISE}

      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;

        float innerNorm = ${(spec.flashBoilInnerRadius / (spec.flashBoilOuterRadius * 1.125)).toFixed(4)};
        float prog = clamp(uProgress, 0.0, 1.0);
        float frontR = mix(innerNorm, 0.92, 1.0 - pow(1.0 - prog, 2.3));
        float bandW = mix(0.24, 0.11, prog);

        float ang = atan(p.y, p.x);
        float steam = mpFbm(vec2(ang * 3.5 + uTime * 1.5, r * 8.0 - uTime * 5.5));
        float arcs = smoothstep(0.72, 0.94, mpNoise2D(vec2(ang * 10.0, r * 14.0 - uTime * 3.0)));

        float eyeCut = smoothstep(innerNorm - 0.02, innerNorm + 0.03, r);
        float crest = smoothstep(bandW, 0.0, abs(r - frontR)) * eyeCut;
        float trail = smoothstep(frontR, innerNorm, r) * smoothstep(frontR - bandW * 2.2, frontR, r) * eyeCut * steam * 0.65;

        float fade = (1.0 - smoothstep(0.55, 1.0, prog)) * smoothstep(0.0, 0.06, prog + 0.04);
        vec3 cyanSteam = vec3(0.08, 2.1, 2.35);
        vec3 emeraldIon = vec3(0.22, 2.55, 1.25);
        vec3 whiteHot = vec3(2.8, 3.0, 2.95);

        vec3 col = mix(cyanSteam, emeraldIon, steam);
        col = mix(col, whiteHot, clamp(crest * 0.75 + arcs * 0.7, 0.0, 1.0));
        float alpha = clamp((crest * 1.2 + trail + arcs * crest * 0.8) * fade * uOpacity, 0.0, 1.0);
        if (alpha < 0.008) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const flashBoilMesh = new THREE.Mesh(boilGeo, boilMat);
  flashBoilMesh.position.y = 0.09;
  flashBoilMesh.visible = false;
  flashBoilMesh.frustumCulled = false;
  root.add(flashBoilMesh);

  // 7. Pooled Marble Chunks, Molten Copper Sparks & Cryo-Steam Cubes (InstancedMesh x 96)
  const PARTICLE_COUNT = 96;
  const debrisGeo = new THREE.BoxGeometry(0.22, 0.22, 0.22);
  const debrisMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.92,
  });
  const debrisInst = new THREE.InstancedMesh(debrisGeo, debrisMat, PARTICLE_COUNT);
  debrisInst.frustumCulled = false;
  root.add(debrisInst);

  // 8. Volumetric 135 kW Exhaust Vapor & Telemetry Curtains (InstancedMesh x 8, Custom GLSL)
  const exhaustGeo = new THREE.CylinderGeometry(0.42, 0.62, 2.55, 8, 1, true);
  exhaustGeo.translate(0, 1.28, 0);

  const exhaustMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPress: { value: 0 },
      uFlash: { value: 0 },
      uBreaker: { value: 0 },
      uOpacity: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        #ifdef USE_INSTANCING
          vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
        #else
          vec4 wp = modelMatrix * vec4(position, 1.0);
        #endif
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uPress;
      uniform float uFlash;
      uniform float uBreaker;
      uniform float uOpacity;
      varying vec2 vUv;

      ${SHARED_GLSL_NOISE}

      void main() {
        float plume = mpFbm(vec2(vUv.x * 5.0, vUv.y * 4.5 - uTime * 3.2));
        float ticks = smoothstep(0.74, 0.94, sin(vUv.y * 38.0 - uTime * 9.0)) * 0.45;
        float vFade = smoothstep(0.0, 0.14, vUv.y) * pow(1.0 - vUv.y, 1.45);
        vec3 baseCol = mix(vec3(0.08, 1.75, 0.95), vec3(2.4, 1.3, 0.24), uPress);
        baseCol = mix(baseCol, vec3(2.4, 0.25, 0.32), uBreaker);
        vec3 col = baseCol * (0.65 + plume * 1.15 + ticks) + vec3(2.8, 2.6, 1.9) * uFlash;
        float alpha = clamp((plume * 0.68 + ticks * 0.32 + uFlash * 0.5) * vFade * uOpacity, 0.0, 1.0);
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const exhaustInst = new THREE.InstancedMesh(exhaustGeo, exhaustMat, spec.pillarCount);
  exhaustInst.frustumCulled = false;
  root.add(exhaustInst);

  // 9. Hovering Octagonal PrismLink Telemetry Crown (1 DC — dramatic Jumbotron silhouette!)
  const crownGeo = new THREE.CylinderGeometry(spec.ringRadius, spec.ringRadius * 0.985, 0.46, 8, 1, true);
  const crownMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPress: { value: 0 },
      uFlash: { value: 0 },
      uBreaker: { value: 0 },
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
      uniform float uPress;
      uniform float uFlash;
      uniform float uBreaker;
      uniform float uOpacity;
      varying vec2 vUv;

      void main() {
        float border = smoothstep(0.18, 0.0, vUv.y) + smoothstep(0.82, 1.0, vUv.y);
        float chevrons = smoothstep(0.42, 0.92, sin(vUv.x * 50.2655 - uTime * 10.0));
        float scan = 0.65 + 0.35 * sin(vUv.y * 28.0);
        vec3 col = mix(vec3(0.10, 2.0, 0.85), vec3(2.55, 1.4, 0.22), uPress);
        col = mix(col, vec3(2.6, 0.28, 0.32), uBreaker);
        col = mix(col, vec3(3.0, 2.85, 2.1), uFlash);
        col *= (0.75 + border * 1.45 + chevrons * 0.8) * scan;
        float alpha = clamp((0.28 + border * 0.65 + chevrons * 0.4 + uFlash * 0.6) * uOpacity, 0.0, 1.0);
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  const crownMesh = new THREE.Mesh(crownGeo, crownMat);
  crownMesh.position.y = spec.pillarHeight + 0.15;
  crownMesh.visible = false;
  crownMesh.frustumCulled = false;
  root.add(crownMesh);

  const particles = [];
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    particles.push({
      active: false,
      x: 0, y: -10, z: 0,
      vx: 0, vy: 0, vz: 0,
      rx: 0, ry: 0, rz: 0,
      vrx: 0, vry: 0, vrz: 0,
      scale: 0.1,
      gravity: 16,
      age: 0,
      maxAge: 1,
    });
  }
  let particleCursor = 0;

  const _dummyObj = new THREE.Object3D();
  const _color = new THREE.Color();
  const _emeraldCol = new THREE.Color(0x1aff7a);
  const _hotAisleCol = new THREE.Color(0x14e8ff);
  const _amberCol = new THREE.Color(0xffaa22);
  const _copperEmissiveCold = new THREE.Color(0x552208);
  const _copperEmissiveHot = new THREE.Color(0xffb444);
  const _copperEmissiveFlash = new THREE.Color(0xfff4c8);
  const _qYaw = new THREE.Quaternion();
  const _qLean = new THREE.Quaternion();
  const _axisY = new THREE.Vector3(0, 1, 0);
  const _axisX = new THREE.Vector3(1, 0, 0);
  const _localOffset = new THREE.Vector3();

  let activeInstanceUid = null;
  let spawnedEruptParticles = false;
  let spawnedCollapseParticles = false;
  let spawnedBoilParticles = false;
  let localTime = 0;
  let flashShown = 0, breakerShown = 0, crownSpin = 0;
  const easeTo = (u, target) => { u.value += (target - u.value) * 0.22; };

  function spawnParticle(x, y, z, vx, vy, vz, scale, maxAge, gravity, hexColor) {
    const idx = particleCursor;
    const p = particles[idx];
    particleCursor = (particleCursor + 1) % PARTICLE_COUNT;
    p.active = true;
    p.x = x; p.y = y; p.z = z;
    p.vx = vx; p.vy = vy; p.vz = vz;
    p.rx = (idx * 1.37) % 6.28;
    p.ry = (idx * 2.19) % 6.28;
    p.rz = (idx * 0.83) % 6.28;
    p.vrx = vx * 0.9 + 2.5;
    p.vry = vz * 0.9 - 2.0;
    p.vrz = 3.2;
    p.scale = scale;
    p.gravity = gravity;
    p.age = 0;
    p.maxAge = maxAge;
    _color.setHex(hexColor);
    debrisInst.setColorAt(idx, _color);
    if (debrisInst.instanceColor) debrisInst.instanceColor.needsUpdate = true;
  }

  function burstRingParticles(ps, count, speedUp, speedOut, gravity, colors) {
    for (let i = 0; i < count; i++) {
      const pi = ps.pillars[i % ps.pillars.length];
      const jitter = ((i * 73) % 100) / 100 - 0.5;
      const a = pi.angle + jitter * 0.45;
      const r = ps.ringRadius + jitter * 0.9;
      const px = ps.centerX + Math.sin(a) * r;
      const pz = ps.centerZ + Math.cos(a) * r;
      const out = speedOut * (0.55 + ((i * 37) % 100) / 100);
      spawnParticle(
        px,
        0.2 + ((i * 19) % 100) / 120,
        pz,
        Math.sin(a) * out,
        speedUp * (0.65 + ((i * 53) % 100) / 140),
        Math.cos(a) * out,
        0.16 + ((i * 29) % 100) / 320,
        0.65 + ((i * 41) % 100) / 180,
        gravity,
        colors[i % colors.length]
      );
    }
  }

  function reset() {
    root.visible = false;
    flashBoilMesh.visible = false;
    crownMesh.visible = false;
    activeInstanceUid = null;
    spawnedEruptParticles = false;
    spawnedCollapseParticles = false;
    spawnedBoilParticles = false;
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      particles[i].active = false;
      _dummyObj.position.set(0, -50, 0);
      _dummyObj.scale.set(0.001, 0.001, 0.001);
      _dummyObj.updateMatrix();
      debrisInst.setMatrixAt(i, _dummyObj.matrix);
    }
    debrisInst.instanceMatrix.needsUpdate = true;
  }

  // Attach cleanly into vfx.js's `ctx.rootGroup` (preferred) or `ctx.scene`
  const parentHost = ctx?.rootGroup || ctx?.scene;
  if (parentHost && typeof parentHost.add === 'function') {
    parentHost.add(root);
  }
  reset();

  const rig = {
    root,
    reset,
    _bossModelRef: ctx?.bossModel || null,
    _vfxRef: ctx?.vfx || null,

    /**
     * Supports BOTH `rig.update(ps, dt, vfxHost)` AND `rig.update(dt, simState, vfxHost)`
     * and never throws on null/empty/generic state objects!
     */
    update(arg1, arg2 = 1 / 60, vfxHost = null) {
      let ps;
      let dt;
      if (typeof arg1 === 'number') {
        dt = Number.isFinite(arg1) && arg1 > 0 ? arg1 : 1 / 60;
        ps = resolvePrisonStateForRender(arg2);
      } else {
        dt = typeof arg2 === 'number' && Number.isFinite(arg2) && arg2 > 0 ? arg2 : 1 / 60;
        ps = resolvePrisonStateForRender(arg1);
      }

      if (!ps || ps.finished || !Array.isArray(ps.pillars) || ps.pillars.length === 0) {
        if (root.visible) reset();
        return;
      }

      // Reset burst latches cleanly when a brand-new prison instance starts
      if (ps.instanceUid !== activeInstanceUid) {
        activeInstanceUid = ps.instanceUid;
        spawnedEruptParticles = false;
        spawnedCollapseParticles = false;
        spawnedBoilParticles = false;
      }
      if (typeof ctx?.markEntityHandled === 'function') {
        if (ps.rackAnchorHazardId) ctx.markEntityHandled(ps.rackAnchorHazardId);
        if (ps.hitHazardIds) for (const id of ps.hitHazardIds) ctx.markEntityHandled(id);
      }

      root.visible = true;
      localTime += dt;

      // Every blow of the cage swells over five pictures and dies over twenty; states slide instead of switching.
      const flashNow = ps.pillars[0]?.flash ?? 0;
      flashShown = flashNow > flashShown ? Math.min(flashNow, flashShown + dt * 11) : Math.max(flashNow, flashShown - dt * 3);
      crownSpin += dt * (0.35 + (ps.erupted ? 0.7 : 0));
      sigilMesh.position.set(ps.centerX, 0.035, ps.centerZ);
      flashBoilMesh.position.set(ps.centerX, 0.09, ps.centerZ);

      const windupFrac = clamp(ps.elapsed / spec.windupSec, 0, 1);
      const pressFrac = ps.erupted && !ps.collapsed
        ? clamp((ps.elapsed - ps.eruptedAt) / Math.max(0.1, ps.collapseAt - ps.eruptedAt), 0, 1)
        : (ps.collapsed ? 1.0 : 0.0);
      const safeEyeGlow = ps.collapsed && !ps.finished
        ? clamp(1.0 - ps.derezProgress * 1.4, 0, 1)
        : 0.0;

      sigilMat.uniforms.uTime.value = localTime;
      sigilMat.uniforms.uWindup.value = windupFrac;
      easeTo(sigilMat.uniforms.uLocked, ps.locked ? 1.0 : 0.0);
      easeTo(sigilMat.uniforms.uLockFlash, ps.lockFlash);
      sigilMat.uniforms.uPress.value = pressFrac;
      sigilMat.uniforms.uFlash.value = flashShown;
      easeTo(sigilMat.uniforms.uCollapsed, ps.collapsed ? 1.0 : 0.0);
      easeTo(sigilMat.uniforms.uSafeEye, safeEyeGlow);
      sigilMat.uniforms.uOpacity.value = clamp(1.0 - ps.derezProgress, 0, 1);
      sigilMat.uniforms.uHotAngle.value = ps.hotAisleAngle;

      const sampleP = ps.pillars[0];
      chassisMat.uniforms.uTime.value = localTime;
      chassisMat.uniforms.uTemp.value = sampleP?.temp ?? 0;
      chassisMat.uniforms.uFlash.value = flashShown;
      chassisMat.uniforms.uDerez.value = sampleP?.derez ?? 0;

      manifoldMat.uniforms.uTime.value = localTime;
      manifoldMat.uniforms.uLoad.value = sampleP?.load ?? 0;
      manifoldMat.uniforms.uFlash.value = flashShown;
      easeTo(manifoldMat.uniforms.uOpacity, ps.erupted ? clamp(1.0 - ps.derezProgress * 1.5, 0, 1) : 0.0);

      busbarMat.emissive.copy(_copperEmissiveCold).lerp(_copperEmissiveHot, sampleP?.temp ?? 0).lerp(_copperEmissiveFlash, flashShown);
      busbarMat.emissiveIntensity = (0.35 + (sampleP?.temp ?? 0) * 1.45) * (1 - flashShown) + 2.6 * flashShown;

      // 1-3: 8 VGX-7200 monoliths, 16 copper busbars, 8 coolant/LED manifolds
      for (let i = 0; i < ps.pillars.length; i++) {
        const p = ps.pillars[i];
        const visibleScale = ps.erupted || p.rise > 0.01 ? 1.0 : 0.0001;
        const sinkY = (p.rise - 1.0) * spec.pillarHeight;

        const jitterX = p.shake > 0.01 ? Math.sin(localTime * 16 + i * 2.1) * 0.03 * p.shake : 0;
        const jitterZ = p.shake > 0.01 ? Math.cos(localTime * 18 + i * 1.7) * 0.03 * p.shake : 0;

        const faceInYaw = p.angle + Math.PI;
        _qYaw.setFromAxisAngle(_axisY, faceInYaw);
        _qLean.setFromAxisAngle(_axisX, p.leanRad);

        _dummyObj.position.set(p.baseX + jitterX, sinkY, p.baseZ + jitterZ);
        _dummyObj.quaternion.copy(_qYaw).multiply(_qLean);
        _dummyObj.scale.set(visibleScale, visibleScale, visibleScale);
        _dummyObj.updateMatrix();
        chassisInst.setMatrixAt(i, _dummyObj.matrix);

        _localOffset.set(0, 0, spec.pillarDepth * 0.5 + 0.025).applyQuaternion(_dummyObj.quaternion);
        _dummyObj.position.set(
          p.baseX + jitterX + _localOffset.x,
          sinkY + _localOffset.y,
          p.baseZ + jitterZ + _localOffset.z
        );
        _dummyObj.updateMatrix();
        manifoldInst.setMatrixAt(i, _dummyObj.matrix);

        for (let side = 0; side < 2; side++) {
          const sx = side === 0 ? -(spec.pillarWidth * 0.50 + 0.045) : (spec.pillarWidth * 0.50 + 0.045);
          _localOffset.set(sx, 0, -(spec.pillarDepth * 0.38)).applyQuaternion(_dummyObj.quaternion);
          _dummyObj.position.set(
            p.baseX + jitterX + _localOffset.x,
            sinkY + _localOffset.y,
            p.baseZ + jitterZ + _localOffset.z
          );
          const busScale = visibleScale * clamp(1.0 - ps.derezProgress * 1.2, 0.001, 1.0);
          _dummyObj.scale.set(busScale, busScale, busScale);
          _dummyObj.updateMatrix();
          busbarInst.setMatrixAt(i * 2 + side, _dummyObj.matrix);
        }
      }
      chassisInst.instanceMatrix.needsUpdate = true;
      manifoldInst.instanceMatrix.needsUpdate = true;
      busbarInst.instanceMatrix.needsUpdate = true;

      // 5: 16 PrismLink optical laser tethers
      const tetherVisible = ps.erupted && !ps.collapsed;
      tetherMat.uniforms.uTime.value = localTime;
      tetherMat.uniforms.uPress.value = pressFrac;
      easeTo(tetherMat.uniforms.uOpacity, tetherVisible ? 0.92 : 0.0);

      for (let i = 0; i < ps.tethers.length; i++) {
        const te = ps.tethers[i];
        const pA = ps.pillars[te.fromIdx];
        const pB = ps.pillars[te.toIdx];
        const mx = (pA.baseX + pB.baseX) * 0.5;
        const mz = (pA.baseZ + pB.baseZ) * 0.5;
        const segYaw = Math.atan2(pB.baseX - pA.baseX, pB.baseZ - pA.baseZ) - Math.PI * 0.5;
        const hotFlicker = te.isHotAisle ? 0.82 + 0.18 * Math.sin(localTime * 9.0) : 1.0;
        const railScale = tetherVisible && te.intact ? clamp(pA.rise, 0.01, 1.0) : 0.0001;

        for (let r = 0; r < 2; r++) {
          const idx = i * 2 + r;
          const railY = r === 0 ? 1.05 : 2.35;
          const leanIn = Math.sin(pA.leanRad) * railY;
          const midAngle = Math.atan2(mx - ps.centerX, mz - ps.centerZ);
          _dummyObj.position.set(
            mx - Math.sin(midAngle) * leanIn,
            railY,
            mz - Math.cos(midAngle) * leanIn
          );
          _dummyObj.rotation.set(0, segYaw, 0);
          const thickness = (te.sparkTimer > 0 ? 1.9 : 1.0) * (te.isHotAisle ? 0.65 * hotFlicker : 1.0);
          _dummyObj.scale.set(railScale, railScale * thickness, railScale * thickness);
          _dummyObj.updateMatrix();
          tetherInst.setMatrixAt(idx, _dummyObj.matrix);

          if (te.sparkTimer > 0) _color.copy(_amberCol);
          else if (te.isHotAisle) _color.copy(_hotAisleCol);
          else _color.copy(_emeraldCol).lerp(_amberCol, pressFrac * 0.45);
          tetherInst.setColorAt(idx, _color);
        }
      }
      tetherInst.instanceMatrix.needsUpdate = true;
      if (tetherInst.instanceColor) tetherInst.instanceColor.needsUpdate = true;

      // 6: Beat 3 Superheated Coolant Flash-Boil Annulus
      if (ps.flashBoilFired && ps.flashBoilProgress < 1.0) {
        flashBoilMesh.visible = true;
        boilMat.uniforms.uTime.value = localTime;
        boilMat.uniforms.uProgress.value = ps.flashBoilProgress;
        boilMat.uniforms.uOpacity.value = 1.0;
      } else {
        flashBoilMesh.visible = false;
      }

      // 8 & 9: Volumetric 135 kW Exhaust Plumes & Hovering PrismLink Telemetry Crown
      breakerShown += ((ps.breakerTripped ? 1 : 0) - breakerShown) * 0.2;
      const breakerVal = breakerShown;
      const exhaustVisible = ps.erupted && ps.derezProgress < 0.85;
      exhaustMat.uniforms.uTime.value = localTime;
      exhaustMat.uniforms.uPress.value = pressFrac;
      exhaustMat.uniforms.uFlash.value = flashShown;
      exhaustMat.uniforms.uBreaker.value = breakerVal;
      easeTo(exhaustMat.uniforms.uOpacity, exhaustVisible ? clamp(0.88 * (1.0 - ps.derezProgress * 1.2), 0, 1) : 0.0);

      for (let i = 0; i < ps.pillars.length; i++) {
        const p = ps.pillars[i];
        const eScale = exhaustVisible ? clamp(p.rise, 0.01, 1.0) : 0.0001;
        const faceInYaw = p.angle + Math.PI;
        _qYaw.setFromAxisAngle(_axisY, faceInYaw);
        _qLean.setFromAxisAngle(_axisX, p.leanRad);
        const ventHeight = ps.collapsed ? spec.pillarHeight * 0.62 : spec.pillarHeight * 0.98;
        _localOffset.set(0, ventHeight, 0).applyQuaternion(_qLean).applyQuaternion(_qYaw);
        _dummyObj.position.set(
          p.baseX + _localOffset.x,
          Math.max(0.22, (p.rise - 1.0) * spec.pillarHeight + _localOffset.y),
          p.baseZ + _localOffset.z
        );
        if (ps.collapsed) {
          _dummyObj.quaternion.copy(_qYaw);
          _dummyObj.scale.set(eScale * 0.85, eScale * (1.25 + (1.0 - ps.derezProgress) * 0.65), eScale * 0.85);
        } else {
          _dummyObj.quaternion.copy(_qYaw).multiply(_qLean);
          _dummyObj.scale.set(eScale * 0.78, eScale * (0.72 + pressFrac * 0.55), eScale * 0.78);
        }
        _dummyObj.updateMatrix();
        exhaustInst.setMatrixAt(i, _dummyObj.matrix);
      }
      exhaustInst.instanceMatrix.needsUpdate = true;

      const crownVisible = ps.erupted && !ps.collapsed && !ps.breakerTripped;
      crownMesh.visible = crownVisible;
      if (crownVisible) {
        const curRise = clamp(sampleP?.rise ?? 1, 0, 1);
        const curLean = sampleP?.leanRad ?? 0;
        const tipRadius = Math.max(1.2, spec.ringRadius - spec.pillarHeight * Math.sin(curLean));
        const tipY = Math.max(0.4, (curRise - 1.0) * spec.pillarHeight + spec.pillarHeight * Math.cos(curLean) + 0.08);
        const crownShrink = tipRadius / spec.ringRadius;
        crownMesh.position.set(ps.centerX, tipY, ps.centerZ);
        crownMesh.rotation.y = ps.ringYaw + Math.PI / 8 + crownSpin;
        crownMesh.scale.set(crownShrink, 1.0 + pressFrac * 0.35, crownShrink);
        crownMat.uniforms.uTime.value = localTime;
        crownMat.uniforms.uPress.value = pressFrac;
        crownMat.uniforms.uFlash.value = flashShown;
        crownMat.uniforms.uBreaker.value = breakerVal;
        crownMat.uniforms.uOpacity.value = curRise * 0.92;
      }

      // Direct @22 Silicon Seraph reactive hook integration if bossModel is supplied
      const bossModel = rig._bossModelRef || ctx?.bossModel || vfxHost?.bossModel || null;
      if (bossModel && !ps.collapsed && !ps.breakerTripped) {
        if (!ps.erupted) {
          bossModel.setWingFormation?.('hex_halo', 0.85);
          bossModel.setWingSpread?.(1.25);
          bossModel.setFanSpeed?.(4.8);
          bossModel.setCoreCharge?.(0.85);
          bossModel.setTelegraph?.(0.95, 0x1aff7a);
        } else if ((flashShown) > 0.05) {
          bossModel.setWingFormation?.('x_flare', 1.0);
          bossModel.setWingSpread?.(1.52);
          bossModel.setFanSpeed?.(8.0);
          bossModel.setCoreCharge?.(1.45);
          bossModel.setEmissiveBoost?.(2.8);
          bossModel.setTelegraph?.(1.5, 0xfff3c4);
        } else {
          bossModel.setWingFormation?.('x_flare', 0.9);
          bossModel.setWingSpread?.(1.35);
          bossModel.setFanSpeed?.(6.2 + pressFrac * 1.6);
          bossModel.setCoreCharge?.(1.1 + pressFrac * 0.35);
          bossModel.setTelegraph?.(1.1, 0xffaa22);
        }
      }

      // 7: Particle bursts + shared VFX flash lights & persistent floor scorch decal
      const vfx = vfxHost || rig._vfxRef || ctx?.vfx;
      if (ps.erupted && !spawnedEruptParticles) {
        spawnedEruptParticles = true;
        burstRingParticles(ps, 32, 7.5, 3.8, 18.0, [0x1b222c, 0x1aff7a, 0xd87a3c, 0x2e3744]);
        vfx?.spawnFlashLight?.({ x: ps.centerX, y: 2.2, z: ps.centerZ, color: 0x1aff7a, intensity: 16, distance: 15, duration: 0.35 });
      }
      if (ps.collapsed && !spawnedCollapseParticles) {
        spawnedCollapseParticles = true;
        burstRingParticles(ps, 40, 9.5, 8.2, 16.5, [0xffc845, 0x1aff7a, 0xd87a3c, 0x141920, 0xfff3c4]);
        vfx?.spawnFlashLight?.({ x: ps.centerX, y: 1.8, z: ps.centerZ, color: 0xffc845, intensity: 28, distance: 20, duration: 0.45 });
        vfx?.spawnDecal?.({ type: 'scorch', x: ps.centerX, z: ps.centerZ, radius: spec.collapseRadius + 1.2, color: 0x1aff7a });
      }
      if (ps.flashBoilFired && !spawnedBoilParticles) {
        spawnedBoilParticles = true;
        burstRingParticles(ps, 24, 4.2, 7.6, 2.2, [0x14e8ff, 0x1aff7a, 0xb8ffd8]);
        vfx?.spawnFlashLight?.({ x: ps.centerX, y: 1.2, z: ps.centerZ, color: 0x14e8ff, intensity: 20, distance: 18, duration: 0.4 });
      }

      let anyParticleDirty = false;
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const pt = particles[i];
        if (!pt.active) continue;
        anyParticleDirty = true;
        pt.age += dt;
        if (pt.age >= pt.maxAge) {
          pt.active = false;
          _dummyObj.position.set(0, -50, 0);
          _dummyObj.scale.set(0.001, 0.001, 0.001);
          _dummyObj.updateMatrix();
          debrisInst.setMatrixAt(i, _dummyObj.matrix);
          continue;
        }
        pt.vy -= pt.gravity * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.z += pt.vz * dt;
        if (pt.y < 0.08) {
          pt.y = 0.08;
          pt.vy = Math.abs(pt.vy) * 0.32;
          pt.vx *= 0.72;
          pt.vz *= 0.72;
        }
        pt.rx += pt.vrx * dt;
        pt.ry += pt.vry * dt;
        pt.rz += pt.vrz * dt;
        const lifeFade = 1.0 - pt.age / pt.maxAge;
        const s = pt.scale * (0.25 + 0.75 * lifeFade);
        _dummyObj.position.set(pt.x, pt.y, pt.z);
        _dummyObj.rotation.set(pt.rx, pt.ry, pt.rz);
        _dummyObj.scale.set(s, s, s);
        _dummyObj.updateMatrix();
        debrisInst.setMatrixAt(i, _dummyObj.matrix);
      }
      if (anyParticleDirty) debrisInst.instanceMatrix.needsUpdate = true;
    },

    dispose() {
      if (targetScene && _rigByScene.get(targetScene) === rig) {
        _rigByScene.delete(targetScene);
      }
      if (root.parent) root.parent.remove(root);
      chassisGeo.dispose();
      chassisMat.dispose();
      busbarGeo.dispose();
      busbarMat.dispose();
      manifoldGeo.dispose();
      manifoldMat.dispose();
      sigilGeo.dispose();
      sigilMat.dispose();
      tetherGeo.dispose();
      tetherMat.dispose();
      boilGeo.dispose();
      boilMat.dispose();
      debrisGeo.dispose();
      debrisMat.dispose();
      exhaustGeo.dispose();
      exhaustMat.dispose();
      crownGeo.dispose();
      crownMat.dispose();
    },
  };

  if (targetScene) _rigByScene.set(targetScene, rig);
  if (ctx && typeof ctx === 'object') {
    ctx._monolithVisualRig = rig;
  }
  return rig;
}

/**
 * Resolves the active or lingering PrisonState from either full `simState` (src/render/vfx.js)
 * OR a direct attack state / PrisonState object.
 */
function resolvePrisonStateForRender(simState) {
  if (!simState) {
    return _persistentPrisons.length > 0 ? _persistentPrisons[_persistentPrisons.length - 1] : null;
  }
  // Auto-reset lingering prisons on menu/new wave/Phase 1 reset!
  if (simState.state === 'MENU' || simState.boss?.phase === 1) {
    if (_persistentPrisons.length > 0) clearPersistentPrisons();
    return null;
  }
  const activeAtk = simState.boss?.activeAttack;
  if (activeAtk?.custom?.monolithPrison && !activeAtk.custom.monolithPrison.finished) {
    return activeAtk.custom.monolithPrison;
  }
  // The running cage hangs on the real boss (the engine's `boss` here is a copy). None there: none is standing.
  const bc = simState.simState?.bossController;
  if (bc) {
    const run = (bc.persistentInstances || []).filter((h) => h.kind === 'monolith_cage' && !h.state?.finished);
    return run.length ? run[run.length - 1].state : null;
  }
  if (simState.custom?.monolithPrison) return simState.custom.monolithPrison;
  if (simState.monolithPrison) return simState.monolithPrison;
  if (Array.isArray(simState.pillars) && typeof simState.centerX === 'number') return simState;

  for (let i = _persistentPrisons.length - 1; i >= 0; i--) {
    if (!_persistentPrisons[i].finished) return _persistentPrisons[i];
  }
  return null;
}

/**
 * Browser visual updater matching BOTH `src/render/vfx.js` (`updateVisuals(THREE, ctx, simState, dt)`)
 * and `p2/registry.js` (`updateVisuals(THREE, rig, simState, dt)`).
 */
export function updateVisuals(THREE, ctxOrRig, simState, dt = 1 / 60) {
  if (!ctxOrRig) return null;
  let rig = typeof ctxOrRig.update === 'function' ? ctxOrRig : ctxOrRig._monolithVisualRig;
  if (!rig) {
    rig = createVisuals(THREE, ctxOrRig);
  }
  const ps = resolvePrisonStateForRender(simState);
  rig.update(ps, dt, ctxOrRig.vfx || null);
  return rig;
}

export function disposeVisuals(_THREE, ctxOrRig) {
  const rig = typeof ctxOrRig?.dispose === 'function' ? ctxOrRig : ctxOrRig?._monolithVisualRig;
  if (rig && typeof rig.dispose === 'function') {
    rig.dispose();
  }
  if (ctxOrRig && typeof ctxOrRig === 'object') {
    ctxOrRig._monolithVisualRig = null;
  }
}

// ============================================================================
// 5. CANONICAL ATTACK DEFINITION EXPORT (src/contracts/attack.js compliant!)
// ============================================================================

export const attack = {
  id: MONOLITH_PRISON_SPEC.id,
  ownsHits: true, // the racks hit where they stand and fall, no stand-in
  name: MONOLITH_PRISON_SPEC.name,
  shortName: MONOLITH_PRISON_SPEC.shortName,
  subtitle: MONOLITH_PRISON_SPEC.subtitle,
  phase: 2,
  slot: MONOLITH_PRISON_SPEC.slot,
  charterSlot: MONOLITH_PRISON_SPEC.charterSlot,
  archetype: MONOLITH_PRISON_SPEC.archetype,
  category: 'area',
  tags: ['heavy', 'area', 'delayable', 'roll_catcher', 'anti_heal', 'monolith', 'rack', 'coolant'],
  shortDesc: 'Summons 8 VGX-7200 liquid monoliths around target; hold to delay inward crush + flash-boil ring.',

  // Top-level spec summary stats (read by spec-auditor.mjs & boss-controller.js)
  damage: MONOLITH_PRISON_SPEC.collapseDamageBase,
  staminaDamage: MONOLITH_PRISON_SPEC.collapseStaminaDamage,
  poiseDamage: MONOLITH_PRISON_SPEC.collapsePoiseDamage,

  // Frame timings (seconds @ 60Hz)
  windupSec: MONOLITH_PRISON_SPEC.windupSec,
  activeSec: MONOLITH_PRISON_SPEC.activeSec,
  recoverySec: MONOLITH_PRISON_SPEC.recoverySec,
  cooldownSec: MONOLITH_PRISON_SPEC.cooldownSec,

  // Hold-to-Delay ("Margit Timing") descriptor for @19 BossController, @11 GameEngine & @51 Learning
  holdMaxSec: MONOLITH_PRISON_SPEC.maxExtraDelaySec,
  holdWindow: {
    minSec: 0,
    maxSec: MONOLITH_PRISON_SPEC.maxExtraDelaySec,
    trackRateRad: 1.4,
    bonusDamageMult: 1.22,
  },

  // Resources & anti-spam
  heatCost: MONOLITH_PRISON_SPEC.heatCost,
  overclockGain: MONOLITH_PRISON_SPEC.overclockGain,
  overclockCost: MONOLITH_PRISON_SPEC.overclockCost,

  // Spatial & AI metadata
  minRange: MONOLITH_PRISON_SPEC.minRange,
  maxRange: MONOLITH_PRISON_SPEC.maxRange,
  trackingSpeedMult: 0.48,
  canFeint: true,
  isDelayedRollCatch: true,
  isAntiHeal: true,
  isGrab: false,
  isUnblockable: false,
  hasHyperArmor: true,
  hyperArmorMult: 0.72,
  maxComboSteps: 1,

  // WorkLink Live Call-Learning Tags (consumed by @51 worklink-learning.js & @77 chat)
  worklinkMeta: {
    family: 'delayed_cage_collapse',
    baseImpactDelaySec: MONOLITH_PRISON_SPEC.windupSec + MONOLITH_PRISON_SPEC.baseHoldSec,
    counterHint: 'Roll through a PrismLink gap on eruption, or roll INWARD on the white flash into the cryo safe eye!',
    chatCallouts: {
      learned: 'Wait for the gold clamp-flash, then roll INWARD — the center cools before the steam wave!',
      feinted: 'Wait — he held the racks half a second longer?! My i-frames were gone!',
      vendorLocked: 'He literally boxed them into a 135-kilowatt rack. Peak vendor lock-in.',
    },
  },

  // Default declarative telegraph for engines/AI inspecting static metadata
  telegraph: {
    shape: TELEGRAPH_SHAPE.RING,
    radius: MONOLITH_PRISON_SPEC.eruptOuterRadius,
    innerRadius: MONOLITH_PRISON_SPEC.eruptInnerRadius,
    offsetForward: MONOLITH_PRISON_SPEC.defaultForwardRange,
    followBoss: false,
    trackTarget: true,
    lockBeforeActiveSec: MONOLITH_PRISON_SPEC.windupSec - MONOLITH_PRISON_SPEC.lockAtSec,
    color: '#1aff7a',
  },

  // Multi-beat hooks spawn exact locked-coordinate hitboxes dynamically with Margit hold-delay!
  hitboxes: [],
  fallbackHitboxes: [
    {
      shape: HITBOX_SHAPE.RING,
      innerRadius: MONOLITH_PRISON_SPEC.eruptInnerRadius,
      radius: MONOLITH_PRISON_SPEC.eruptOuterRadius,
      damage: MONOLITH_PRISON_SPEC.eruptDamage,
      staminaDamage: MONOLITH_PRISON_SPEC.eruptStaminaDamage,
      poiseDamage: MONOLITH_PRISON_SPEC.eruptPoiseDamage,
      knockback: MONOLITH_PRISON_SPEC.eruptKnockback,
      damageType: DAMAGE_TYPE.SHOCKWAVE,
      destroysProps: true,
      hitDelaySec: 0,
      durationSec: MONOLITH_PRISON_SPEC.eruptDurationSec,
    },
    {
      shape: HITBOX_SHAPE.CYLINDER,
      radius: MONOLITH_PRISON_SPEC.collapseRadius,
      damage: MONOLITH_PRISON_SPEC.collapseDamageBase,
      staminaDamage: MONOLITH_PRISON_SPEC.collapseStaminaDamage,
      poiseDamage: MONOLITH_PRISON_SPEC.collapsePoiseDamage,
      knockback: MONOLITH_PRISON_SPEC.collapseKnockback,
      damageType: DAMAGE_TYPE.PHYSICAL,
      destroysProps: true,
      hitDelaySec: MONOLITH_PRISON_SPEC.baseHoldSec,
      durationSec: MONOLITH_PRISON_SPEC.collapseDurationSec,
    },
    {
      shape: HITBOX_SHAPE.RING,
      innerRadius: MONOLITH_PRISON_SPEC.flashBoilInnerRadius,
      radius: MONOLITH_PRISON_SPEC.flashBoilOuterRadius,
      damage: MONOLITH_PRISON_SPEC.flashBoilDamage,
      staminaDamage: MONOLITH_PRISON_SPEC.flashBoilStaminaDamage,
      poiseDamage: MONOLITH_PRISON_SPEC.flashBoilPoiseDamage,
      knockback: MONOLITH_PRISON_SPEC.flashBoilKnockback,
      damageType: DAMAGE_TYPE.THERMAL,
      destroysProps: true,
      hitDelaySec: MONOLITH_PRISON_SPEC.baseHoldSec + MONOLITH_PRISON_SPEC.flashBoilDelaySec,
      durationSec: MONOLITH_PRISON_SPEC.flashBoilDurationSec,
    },
  ],

  // Canonical animation, voice & SFX IDs verified across boss-anim.js, dialogue.js & audio-manager.js!
  animId: 'p2_monolith_prison',
  voiceKey: 'boss_p2_07_monolith',
  sfxWindup: 'p2_07_monolith_rise',
  sfxActive: 'p2_07_monolith_rise',
  sfxCollapse: 'p2_07_monolith_crush',
  barks: [
    'A data center in a box—and you are inside it!',
    'Vendor lock-in.',
    'One hundred thirty-five kilowatts — no exit strategy.',
  ],

  // --------------------------------------------------------------------------
  // PURE-SIM LIFECYCLE HOOKS (60Hz Deterministic, Node 24 & Browser Identical)
  // --------------------------------------------------------------------------

  onWindup(ctx) {
    const bag = getCustomBag(ctx);
    const ps = createPrisonState(ctx);
    bag.monolithPrison = ps;
    registerPersistentPrison(ps);

    // The one clock of the cage, from the button to the last rack dissolving, also while Jett does something else.
    ctx.spawnHazard?.({
      kind: 'monolith_cage',
      attackId: MONOLITH_PRISON_SPEC.id,
      x: ps.centerX,
      z: ps.centerZ,
      radius: 0,
      damage: 0,
      duration: 8,
      visualTag: 'monolith_rack_cage',
      state: ps,
      onTick(inst, dt, boss, world) {
        if (ps.finished) { inst.expired = true; return; }
        const p = world?.targetPos;
        const own = boss?.attackContext?.scratch?.monolithPrison === ps ? boss.attackContext.input : null;
        const live = Object.create(ctx);
        live.boss = boss;
        live.target = p ? { x: p.x, z: p.z, vx: world.targetVel?.x || 0, vz: world.targetVel?.z || 0 } : null;
        live.input = own || { isHeld: false, steerX: 0, steerY: 0 };
        stepPrisonKinematics(ps, live, typeof dt === 'number' && dt > 0 ? dt : 1 / 60);
      },
    });

    if (typeof ctx?.spawnTelegraph === 'function') {
      ps.sigilTelegraphId = ctx.spawnTelegraph({
        shape: TELEGRAPH_SHAPE.RING,
        x: ps.centerX,
        z: ps.centerZ,
        yaw: ps.ringYaw,
        innerRadius: MONOLITH_PRISON_SPEC.eruptInnerRadius,
        radius: MONOLITH_PRISON_SPEC.eruptOuterRadius,
        duration: MONOLITH_PRISON_SPEC.windupSec,
        color: '#1aff7a',
        style: 'emerald',
      });
    }

    safeSetPose(ctx, {
      pose: 'seraph_prison_summon',
      wingFormation: 'hex_halo',
      wingSpread: 1.25,
      fanSpeed: 4.8,
      coreCharge: 0.85,
      telegraph: 0.95,
      telegraphColor: 0x1aff7a,
      hoverLift: 0.62,
    });
    safeEmitVfx(ctx, 'monolith_prison_windup', {
      x: ps.centerX,
      z: ps.centerZ,
      radius: ps.ringRadius,
      yaw: ps.ringYaw,
    });
    safeEmitSfx(ctx, 'p2_07_monolith_rise', { x: ps.centerX, z: ps.centerZ, volume: 0.82, pitch: 0.92 });
  },

  onFeint(ctx) {
    const ps = getActivePrisonForTick(ctx);
    if (!ps || ps.erupted) return;
    ps.feinted = true;
    ps.ownedByActiveAttack = false;
    cleanupPillarObstacles(ps, ctx);
    safeEmitVfx(ctx, 'monolith_prison_feint', { x: ps.centerX, z: ps.centerZ, radius: ps.ringRadius });
  },

  /**
   * Emergency Thermal Breaker Counterplay:
   * If a master employee breaks Mercer's Poise BEFORE Beat 2 collapses inward,
   * the 8 monoliths abort the crush ("BREAKER TRIPPED!"), release obstacles, and dissolve!
   */
  onStaggerCancel(ctx) {
    const ps = getActivePrisonForTick(ctx);
    if (!ps || ps.collapsed || ps.finished) return;
    ps.breakerTripped = true;
    ps.feinted = true;
    ps.ownedByActiveAttack = false;
    cleanupPillarObstacles(ps, ctx);
    for (let i = 0; i < ps.tethers.length; i++) {
      ps.tethers[i].intact = false;
      ps.tethers[i].power = 0;
    }
    safeEmitVfx(ctx, 'monolith_breaker_tripped', {
      x: ps.centerX,
      z: ps.centerZ,
      radius: ps.ringRadius,
      tag: 'BREAKER TRIPPED!',
    });
    safeEmitSfx(ctx, 'p2_07_monolith_rise', { x: ps.centerX, z: ps.centerZ, volume: 0.7, pitch: 0.55 });
  },

  onActive(ctx) {
    const ps = getCustomBag(ctx).monolithPrison;
    if (!ps || ps.finished || ps.feinted) return;
    if (typeof ctx.wasEmitted === 'function') landPrisonHits(ps, ctx); // the engine's call: the only one that hits
    else triggerBeat1Eruption(ps, ctx);
  },

  onRecovery(ctx) {
    const ps = getActivePrisonForTick(ctx);
    if (ps) {
      ps.ownedByActiveAttack = false;
      if (ps.erupted && !ps.collapsed && !ps.feinted) {
        triggerBeat2Collapse(ps, ctx);
      }
    }
    safeSetPose(ctx, {
      pose: 'seraph_thermal_vent',
      wingFormation: 'normal',
      wingSpread: 1.45,
      fanSpeed: 2.2,
      overheat: 1.15,
      coreCharge: 0.25,
      hoverLift: 0.28,
    });
    safeEmitVfx(ctx, 'seraph_wing_steam_vent', {
      x: ctx?.boss?.x ?? 0,
      y: (ctx?.boss?.y ?? 0.6) + 1.4,
      z: ctx?.boss?.z ?? 0,
    });
  },

  onHit(ctx, hitResult) {
    const bag = getCustomBag(ctx);
    const ps = bag.monolithPrison;
    if (!ps) return;
    ps.hitCount += 1;

    if (ctx?.target?.isHealing && typeof ctx?.shatterTargetFlask === 'function') {
      ctx.shatterTargetFlask(3.5);
    }

    if (hitResult?.isRollCatch || ps.vendorLockedTriggered) {
      safeEmitVfx(ctx, 'monolith_vendor_locked_impact', {
        x: ctx?.target?.x ?? ps.centerX,
        y: 1.1,
        z: ctx?.target?.z ?? ps.centerZ,
        isRollCatch: Boolean(hitResult?.isRollCatch),
        isVendorLocked: Boolean(ps.vendorLockedTriggered),
        tag: ps.vendorLockedTriggered ? 'VENDOR LOCKED!' : 'ROLL-CATCH!',
      });
    }
  },

  /**
   * Persistent aftermath stepper — supports BOTH:
   * - `p2/registry.js` signature: `onPersistentTick(ctx, dt)`
   * - Direct instance signature:  `onPersistentTick(prisonState, ctx, dt)`
   */
  onPersistentTick(arg1, arg2, arg3) {
    // Direct instance signature: (prisonState, ctx, dt)
    if (arg1 && Array.isArray(arg1.pillars) && typeof arg1.centerX === 'number') {
      const ps = arg1;
      if (ps.finished) return false;
      stepPrisonKinematics(ps, arg2, typeof arg3 === 'number' && arg3 > 0 ? arg3 : 1 / 60);
      return !ps.finished;
    }

    // Registry signature: (ctx, dt)
    const ctx = arg1;
    const dt = typeof arg2 === 'number' && arg2 > 0 ? arg2 : 1 / 60;
    const activePs = ctx?.boss?.activeAttack?.custom?.monolithPrison || null;

    for (let i = _persistentPrisons.length - 1; i >= 0; i--) {
      const ps = _persistentPrisons[i];
      if (ps.finished) {
        cleanupPillarObstacles(ps, ctx);
        _persistentPrisons.splice(i, 1);
        continue;
      }
      // Skip if currently owned and being ticked by boss activeAttack.onTick this frame
      if (ps === activePs) continue;
      stepPrisonKinematics(ps, ctx, dt);
      if (ps.finished) {
        cleanupPillarObstacles(ps, ctx);
        _persistentPrisons.splice(i, 1);
      }
    }
    return _persistentPrisons.length > 0;
  },

  /**
   * Fair AI perception helper: returns only currently visible floor/ring telegraphs.
   */
  getTelegraphZones(stateOrBag) {
    const ps = stateOrBag?.monolithPrison || stateOrBag?.custom?.monolithPrison || stateOrBag;
    if (ps && Array.isArray(ps.telegraphZones)) return ps.telegraphZones;
    if (_persistentPrisons.length > 0) {
      return _persistentPrisons[_persistentPrisons.length - 1].telegraphZones || [];
    }
    return [];
  },

  // Headless-safe browser visual hooks
  createVisuals,
  updateVisuals,
  disposeVisuals,
};

export default attack;
