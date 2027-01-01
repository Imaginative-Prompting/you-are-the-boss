/**
 * Phase 2 Attack 04 — WAFER-HALBERD CROSS-JUDGMENT (`p2_wafer_judgment`)
 * Owner: Session 42 (@attacks2)
 * Slot: SLAM_TAP / slot2_tap (RMB / RT — Tap or Margit Hold-to-Delay)
 *
 * PURE HEADLESS-SAFE NATIVE ES MODULE:
 * - ZERO top-level Three.js or DOM imports (100% Node 24 headless balance-sim safe!).
 * - Exports deterministic 60Hz pure-sim attack logic, staggered twin X-cleave hitboxes,
 *   persistent volcanic silicon X-fissure hazards + delayed Central Caldera Geyser,
 *   fair AI perception & safe-wedge telemetry, Charter Sec 4 hooks (onFeint, onStaggerCancel,
 *   onPersistentTick, setPoseHint, requestBroadcastShot, setBossHoverY, shatterTargetFlask),
 *   AND a zero-allocation custom GLSL Three.js VFX system (<=10 draw calls) compatible with
 *   BOTH VFXManager.registerPluginVisuals (createVisuals/updateVisuals/disposeVisuals)
 *   AND P2Registry.createVisualControllers!
 *
 * REVERSE-SOULSLIKE DESIGN (tuned to notes/soulslike-combat-spec.md):
 * 1. PHOTOLITHOGRAPHY SPLIT & MARGIT HOLD-DELAY (0.58s base + up to 0.65s hold):
 *    - Mercer rises +0.65m..+1.1m; 6 Seraph wings flare into an angelic X-halo ('x_flare');
 *      primary 300mm Wafer-Halberd splits magnetically into TWIN spinning wafer-halberds.
 *    - Twin laser sightlines paint a 16.4m X-crosshair on the obsidian floor, tracking
 *      smoothly during hold and locking 0.12s before release with a crisp 0.10s glint.
 * 2. STAGGERED TWIN X-CLEAVE (Built-in +0.50s Roll-Catch Beat):
 *    - Slash 1 (t=0.00s): Right-to-Left diagonal cleave + lithography cut sears Molten
 *      Trench #1 (+38 deg). Heavy shield-shredding pressure.
 *    - Delayed Hang (+0.14s -> +0.50s): Poised suspension with +/-24 deg capped re-track
 *      & 0.12s amber-gold release cue — snaps right as single-roll i-frames expire!
 *    - Slash 2 (t=0.50s): Left-to-Right counter-diagonal cleave + UNBLOCKABLE Crux Clash
 *      at the X-intersection (4.4m ahead), searing Molten Trench #2 (-38 deg).
 * 3. DELAYED VOLCANIC SILICON FISSURE ERUPTIONS (Persistent Hazards):
 *    - Both 16.4m trenches pressurize visibly (0.54s sizzle + magma glow), then 4 outward
 *      waves along all 4 X-arms erupt as jagged obsidian-emerald crystal spires cutting
 *      clean across back-row Espresso Flask heal lanes!
 *    - Unexpected Finale (+1.16s): Delayed Central Caldera Geyser erupts at the X-Crux
 *      with a helical molten plume & fountain of 36 spinning golden wafer shards!
 * 4. FAIR COUNTERPLAY (Anti-Cheese):
 *    - Diagonal flank wedges beside Mercer (+/-70..115 deg) remain completely safe from
 *      the X-fissures, rewarding brave inward-diagonal rolls with a clean 0.86s wing-vent
 *      punish window! Cooldown 3.4s + Heat 16 prevents mindless spam.
 */

import {
  ATTACK_SLOTS,
  DAMAGE_TYPE,
  HITBOX_SHAPE,
  TELEGRAPH_SHAPE,
  WORLD,
} from '../../contracts/constants.js';

// ============================================================================
// TUNABLE COMBAT & GEOMETRY CONSTANTS (synced to notes/soulslike-combat-spec.md)
// ============================================================================
export const WAFER_JUDGMENT_TUNING = Object.freeze({
  // Timings (seconds, 60Hz deterministic)
  windupSec: 0.58,
  holdMinSec: 0.18,
  holdMaxSec: 0.65,
  holdTrackRateRad: 1.85,
  holdBonusDamageMax: 1.28, // +28% at full Margit hold
  releaseFlashLeadSec: 0.10, // crisp fair visual glint cue for AI & players
  lockBeforeReleaseSec: 0.12,

  // Active stage covers Slash 1 -> Delayed Hang -> Slash 2
  slash1StartSec: 0.0,
  slash1DurationSec: 0.14,
  slash2StartSec: 0.50, // +0.50s beat lands squarely in soulslike 0.48-0.62s roll-catch band!
  slash2DurationSec: 0.14,
  slash2ReTrackMaxRad: 0.42, // ~24 deg capped re-track during hang
  slash2LockLeadSec: 0.12,
  activeSec: 0.66,
  recoverySec: 0.86, // fair vulnerable wing-vent window (spec: 0.68-0.90s)
  cooldownSec: 3.4,
  heatCost: 16,
  overclockGain: 14,
  overclockCost: 0,

  // Hover altitudes (meters)
  baseHoverY: WORLD?.BOSS_P2_HOVER_Y ?? 0.6,
  windupHoverY: 1.28,
  holdExtraHoverY: 0.44,
  cleaveHoverY: 0.72,

  // Colossal X spatial geometry (meters)
  cruxForwardDist: 4.4, // X intersection sits 4.4m ahead of Mercer
  xHalfAngleRad: (38 * Math.PI) / 180, // +/- 38 deg crossing axes
  armBackLen: 5.8, // sweeps back near flanks
  armFrontLen: 10.6, // total arm length = 16.4m!
  trenchWidth: 1.75,

  // Melee cleave envelopes
  slash1ConeRadius: 6.2,
  slash1ConeAngle: 2.25,
  slash2ConeRadius: 6.6,
  slash2ConeAngle: 2.35,
  cruxClashRadius: 2.65,

  // Slash 2 and the eruptions used to be drawn without hitting (after a tap always). Now all of them land,
  // so each one weighs less: together they are worth what the few that hit were worth before.

  // Damage values (Employee baseline HP = 300 per soulslike-combat-spec.md)
  slash1Damage: 58,
  slash1StaminaDamage: 52, // shreds shields
  slash1PoiseDamage: 44,
  slash1BeamDamage: 36,
  slash2BeamDamage: 16,
  slash1BeamStaminaDamage: 24,

  slash2Damage: 28,
  slash2StaminaDamage: 58, // instant guard-break pressure
  slash2PoiseDamage: 30,
  cruxClashDamage: 16, // bonus resonant clash at X-intersection (unblockable)
  cruxClashPoiseDamage: 24,

  // Delayed Volcanic Fissure Eruptions (measured after Slash 2!)
  fissurePressurizeSec: 0.54, // clear bubbling magma warning before wave 1
  fissureWaveStepSec: 0.14, // 0.54, 0.68, 0.82, 0.96s outward cascade
  fissureWaveDistances: Object.freeze([2.6, 5.2, 7.8, 10.2]),
  fissureSpireRadius: 1.48,
  fissureSpireDamage: 14,
  fissureSpireStaminaDamage: 24,
  fissureSpirePoiseDamage: 14,
  fissureActiveDurationSec: 0.3, // hurts while it shoots up

  // Unexpected Finale: Delayed Central Caldera Geyser at X-Crux
  calderaWarnStartSec: 0.84,
  calderaEruptSec: 1.16,
  calderaRadius: 2.9,
  calderaOverclockRadius: 3.45,
  calderaDamage: 22,
  calderaStaminaDamage: 36,
  calderaPoiseDamage: 24,
  calderaActiveDurationSec: 0.24,

  // Post-eruption cooling scar fade
  scarFadeDurationSec: 2.6,
});

// ============================================================================
// PURE DETERMINISTIC MATH HELPERS
// ============================================================================
function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0 || 1), 0, 1);
  return t * t * (3 - 2 * t);
}

function normalizeAngle(rad) {
  let a = rad;
  a = Number.isFinite(a) ? a - Math.PI * 2 * Math.round(a / (Math.PI * 2)) : 0;
  return a;
}

function clampToArenaXZ(x, z, margin = 1.0) {
  const maxR = Math.max(1.0, (WORLD?.ARENA_RADIUS || 18.0) - margin);
  const d2 = x * x + z * z;
  if (d2 <= maxR * maxR) return { x, z };
  const s = maxR / Math.sqrt(d2);
  return { x: x * s, z: z * s };
}

/**
 * Computes the locked world geometry of the Colossal X from boss pose.
 * Convention: yaw 0 faces +Z -> forward = (sin(yaw), cos(yaw)), right = (cos(yaw), -sin(yaw)).
 */
export function computeCrossGeometry(bx, bz, yaw) {
  const fx = Math.sin(yaw);
  const fz = Math.cos(yaw);
  const rx = Math.cos(yaw);
  const rz = -Math.sin(yaw);

  // Place X-Crux ahead of Mercer, pulled inward smoothly near penthouse glass walls
  const rawCx = bx + fx * WAFER_JUDGMENT_TUNING.cruxForwardDist;
  const rawCz = bz + fz * WAFER_JUDGMENT_TUNING.cruxForwardDist;
  const crux = clampToArenaXZ(rawCx, rawCz, 2.6);

  const ha = WAFER_JUDGMENT_TUNING.xHalfAngleRad;
  const yawA = normalizeAngle(yaw + ha); // Slash 1 diagonal (+38 deg)
  const yawB = normalizeAngle(yaw - ha); // Slash 2 counter-diagonal (-38 deg)

  const axA = Math.sin(yawA);
  const azA = Math.cos(yawA);
  const axB = Math.sin(yawB);
  const azB = Math.cos(yawB);

  const back = WAFER_JUDGMENT_TUNING.armBackLen;
  const front = WAFER_JUDGMENT_TUNING.armFrontLen;
  const midShift = (front - back) * 0.5;
  const totalLen = back + front;

  return {
    bossX: bx,
    bossZ: bz,
    yaw,
    fx,
    fz,
    rx,
    rz,
    cruxX: crux.x,
    cruxZ: crux.z,
    yawA,
    yawB,
    axA,
    azA,
    axB,
    azB,
    armALen: totalLen,
    armBLen: totalLen,
    armACenterX: crux.x + axA * midShift,
    armACenterZ: crux.z + azA * midShift,
    armBCenterX: crux.x + axB * midShift,
    armBCenterZ: crux.z + azB * midShift,
    // 4 arm unit vectors radiating from the Crux (2 forward-splayed, 2 backward-flank)
    arms: [
      { id: 0, dx: axA, dz: azA, maxLen: front, armYaw: yawA, isFront: true },
      { id: 1, dx: axB, dz: azB, maxLen: front, armYaw: yawB, isFront: true },
      { id: 2, dx: -axA, dz: -azA, maxLen: back, armYaw: normalizeAngle(yawA + Math.PI), isFront: false },
      { id: 3, dx: -axB, dz: -azB, maxLen: back, armYaw: normalizeAngle(yawB + Math.PI), isFront: false },
    ],
  };
}

/**
 * Pure-sim spatial query for human-like Employee AI (@51) & WorkLink learning!
 * Returns the fair diagonal flank safe pockets where skilled employees can dodge
 * inside the X and punish Mercer's wing-vent recovery cleanly.
 */
export function getSafeWedges(geom) {
  if (!geom) return [];
  return [
    {
      kind: 'flank_right',
      x: geom.bossX + geom.rx * 3.3 + geom.fx * 1.1,
      z: geom.bossZ + geom.rz * 3.3 + geom.fz * 1.1,
      radius: 2.3,
      punishReady: true,
    },
    {
      kind: 'flank_left',
      x: geom.bossX - geom.rx * 3.3 + geom.fx * 1.1,
      z: geom.bossZ - geom.rz * 3.3 + geom.fz * 1.1,
      radius: 2.3,
      punishReady: true,
    },
    {
      kind: 'deep_center',
      x: geom.cruxX + geom.fx * 8.4,
      z: geom.cruxZ + geom.fz * 8.4,
      radius: 2.5,
      punishReady: false,
    },
  ];
}

function getScratch(ctx) {
  if (!ctx) return {};
  if (ctx.scratch && typeof ctx.scratch === 'object') return ctx.scratch;
  if (ctx.boss?.activeAttack?.custom) return ctx.boss.activeAttack.custom;
  if (!ctx._localScratch) ctx._localScratch = {};
  return ctx._localScratch;
}

function safeCall(ctx, method, ...args) {
  const fn = ctx?.[method];
  if (typeof fn === 'function') return fn.apply(ctx, args);
  return undefined;
}

function resetBossStance(ctx) {
  const b = ctx?.boss;
  if (b) {
    b.wingFormation = 'normal';
    b.wingFormationBlend = 0;
    b.twinHalberd = false;
    b.twinBlend = 0;
    b.halberdGlow = 0.35;
    b.fanSpeed = 1.5;
    b.coreCharge = 0.0;
    b.overheat = 0.0;
    b.telegraph = 0.0;
  }
  safeCall(ctx, 'setBossHoverY', WAFER_JUDGMENT_TUNING.baseHoverY);
  safeCall(ctx, 'setPoseHint', {
    wingFormation: 'normal',
    twinHalberd: false,
    halberdGlow: 0.35,
    fanSpeed: 1.5,
    coreCharge: 0.0,
    overheat: 0.0,
    telegraph: 0.0,
  });
}

function applyBossPoseState(ctx, pose) {
  const b = ctx?.boss;
  if (b && pose) {
    if (pose.wingFormation !== undefined) b.wingFormation = pose.wingFormation;
    if (pose.wingFormationBlend !== undefined) b.wingFormationBlend = pose.wingFormationBlend;
    if (pose.twinHalberd !== undefined) b.twinHalberd = pose.twinHalberd;
    if (pose.twinBlend !== undefined) b.twinBlend = pose.twinBlend;
    if (pose.halberdGlow !== undefined) b.halberdGlow = pose.halberdGlow;
    if (pose.halberdGlowColor !== undefined) b.halberdGlowColor = pose.halberdGlowColor;
    if (pose.fanSpeed !== undefined) b.fanSpeed = pose.fanSpeed;
    if (pose.coreCharge !== undefined) b.coreCharge = pose.coreCharge;
    if (pose.overheat !== undefined) b.overheat = pose.overheat;
    if (pose.telegraph !== undefined) b.telegraph = pose.telegraph;
    if (pose.telegraphColor !== undefined) b.telegraphColor = pose.telegraphColor;
  }
  safeCall(ctx, 'setPoseHint', pose);
}

/**
 * Spawns all 12-16 cascading volcanic silicon fissure spire hazards +
 * 1 delayed Central Caldera Geyser along the seared X-trenches.
 */
function spawnVolcanicFissureHazards(ctx, geom, overclockRatio, chargeMult) {
  const T = WAFER_JUDGMENT_TUNING;
  const waveDists = T.fissureWaveDistances;
  const spawnedSpireCoords = [];

  for (let w = 0; w < waveDists.length; w++) {
    const dist = waveDists[w];
    const delaySec = T.fissurePressurizeSec + w * T.fissureWaveStepSec;

    for (let a = 0; a < geom.arms.length; a++) {
      const arm = geom.arms[a];
      if (dist > arm.maxLen + 0.35) continue;

      const rawX = geom.cruxX + arm.dx * dist;
      const rawZ = geom.cruxZ + arm.dz * dist;
      const clamped = clampToArenaXZ(rawX, rawZ, 0.85);
      const radius = T.fissureSpireRadius * (1 + overclockRatio * 0.14);
      const dmg = Math.round(T.fissureSpireDamage * chargeMult);

      spawnedSpireCoords.push({
        x: clamped.x,
        z: clamped.z,
        armIndex: a,
        waveIndex: w,
        delaySec,
        radius,
        height: 4.4 + w * 0.65 + overclockRatio * 1.4,
      });

      // Persistent delayed volcanic fissure hazard (resolves even during/after recovery!)
      // Sets both detonateAt/detonateDamage (game-engine.js) and armDelaySec/damage (registry aliases)
      safeCall(ctx, 'spawnHazard', {
        kind: 'wafer_fissure_spire',
        visualTag: 'p2_wafer_fissure_spire',
        owner: 'boss',
        attackId: 'p2_wafer_judgment',
        x: clamped.x,
        z: clamped.z,
        radius,
        detonateAt: delaySec,
        detonateDamage: dmg,
        armDelaySec: delaySec,
        detonateDelaySec: delaySec,
        duration: delaySec + T.fissureActiveDurationSec,
        activeDuration: T.fissureActiveDurationSec,
        activeDurationSec: T.fissureActiveDurationSec,
        damage: dmg,
        staminaDamage: T.fissureSpireStaminaDamage,
        poiseDamage: T.fissureSpirePoiseDamage,
        knockback: 7.5,
        damageType: DAMAGE_TYPE.THERMAL,
        destroysProps: true,
        sfxDetonate: 'fissure_erupt',
        meta: { armIndex: a, waveIndex: w, overclockRatio },
      });
    }
  }

  // UNEXPECTED FINALE: Delayed Central Caldera Geyser at the X-Crux!
  const calderaRadius = lerp(T.calderaRadius, T.calderaOverclockRadius, overclockRatio);
  const calderaDamage = Math.round(T.calderaDamage * chargeMult);

  // Timeline of the eruptions' sounds and shakes; it runs on after Mercer is out of his recovery.
  const runRec = {
    elapsed: 0,
    geom,
    overclockRatio,
    waveFired: [false, false, false, false],
    calderaWarnFired: false,
    calderaFired: false,
  };

  safeCall(ctx, 'spawnHazard', {
    kind: 'wafer_caldera_geyser',
    visualTag: 'p2_wafer_caldera',
    owner: 'boss',
    attackId: 'p2_wafer_judgment',
    x: geom.cruxX,
    z: geom.cruxZ,
    radius: calderaRadius,
    detonateAt: T.calderaEruptSec,
    detonateDamage: calderaDamage,
    armDelaySec: T.calderaEruptSec,
    detonateDelaySec: T.calderaEruptSec,
    duration: T.calderaEruptSec + T.calderaActiveDurationSec,
    activeDuration: T.calderaActiveDurationSec,
    activeDurationSec: T.calderaActiveDurationSec,
    damage: calderaDamage,
    staminaDamage: T.calderaStaminaDamage,
    poiseDamage: T.calderaPoiseDamage,
    knockback: 11.0,
    damageType: DAMAGE_TYPE.THERMAL,
    unblockable: overclockRatio >= 0.45, // Margit-held Caldera cracks shields!
    destroysProps: true,
    sfxDetonate: 'p2_04_halberd_fissure',
    meta: { isCaldera: true, overclockRatio },
    // The engine ticks this hazard once per step until it is over: that is the clock for all sounds and shakes of the eruptions.
    tick(_h, _engine, dt) {
      stepFissureRun(ctx, runRec, dt);
    },
  });

  return { spires: spawnedSpireCoords, calderaRadius, runRec };
}

/** One step of the eruptions' sounds, shakes and broken furniture (what hits is the hazards themselves). */
function stepFissureRun(ctx, run, dt) {
  const T = WAFER_JUDGMENT_TUNING;
  const g = run.geom;
  const at = (y) => ({ x: g.cruxX, y, z: g.cruxZ });
  run.elapsed += clamp(dt || 1 / 60, 0, 0.05);

  for (let w = 0; w < T.fissureWaveDistances.length; w++) {
    if (run.waveFired[w] || run.elapsed < T.fissurePressurizeSec + w * T.fissureWaveStepSec) continue;
    run.waveFired[w] = true;
    safeCall(ctx, 'emitSfx', 'fissure_erupt', { pos: at(0.5), volume: 0.88 - w * 0.06, pitch: 1.08 - w * 0.06 });
    safeCall(ctx, 'addCameraTrauma', 0.16, null, 1.4);
    if (w >= 2) {
      const d = T.fissureWaveDistances[w];
      safeCall(ctx, 'wreckPropsInRadius', g.cruxX + g.axA * d, g.cruxZ + g.azA * d, 2.4, 12);
      safeCall(ctx, 'wreckPropsInRadius', g.cruxX + g.axB * d, g.cruxZ + g.azB * d, 2.4, 12);
    }
  }
  if (!run.calderaWarnFired && run.elapsed >= T.calderaWarnStartSec) {
    run.calderaWarnFired = true;
    safeCall(ctx, 'emitSfx', 'boss_telegraph_light', { pos: at(0.8), volume: 0.78, pitch: 1.55 });
  }
  if (!run.calderaFired && run.elapsed >= T.calderaEruptSec) {
    run.calderaFired = true;
    safeCall(ctx, 'emitSfx', 'p2_04_halberd_fissure', { pos: at(1.6), volume: 1.0, pitch: 0.86 });
    safeCall(ctx, 'addCameraTrauma', 0.44 + run.overclockRatio * 0.14, null, 4.8);
    safeCall(ctx, 'wreckPropsInRadius', g.cruxX, g.cruxZ, 6.2, 20);
  }
}

/** Slash 1: hits where and when its blade and its burning line are drawn. */
function strikeSlash1(ctx, s, b, geom) {
  const T = WAFER_JUDGMENT_TUNING;
  safeCall(ctx, 'applyBossImpulse', geom.fx * 3.4, geom.fz * 3.4, 1.4);

  // Hitbox 1A: Right-to-Left Colossal Wafer-Halberd Diagonal Cleave Cone
  safeCall(ctx, 'spawnHitbox', {
    shape: HITBOX_SHAPE.CONE,
    x: b.x,
    y: b.y,
    z: b.z,
    yaw: b.yaw,
    radius: T.slash1ConeRadius,
    angle: T.slash1ConeAngle,
    offsetForward: 0.4,
    damage: Math.round(T.slash1Damage * s.chargeMult),
    staminaDamage: T.slash1StaminaDamage,
    poiseDamage: Math.round(T.slash1PoiseDamage * s.chargeMult),
    knockback: 7.5,
    damageType: DAMAGE_TYPE.SILICON_ENERGY,
    destroysProps: true,
    durationSec: T.slash1DurationSec,
  });

  // Hitbox 1B: Projected Lithography Beam along Axis A (sears Molten Trench #1!)
  safeCall(ctx, 'spawnHitbox', {
    shape: HITBOX_SHAPE.BOX,
    x: geom.armACenterX,
    y: 0.4,
    z: geom.armACenterZ,
    yaw: geom.yawA,
    length: geom.armALen,
    width: T.trenchWidth,
    height: 2.2,
    damage: Math.round(T.slash1BeamDamage * s.chargeMult),
    staminaDamage: T.slash1BeamStaminaDamage,
    poiseDamage: 24,
    knockback: 6.0,
    damageType: DAMAGE_TYPE.THERMAL,
    destroysProps: true,
    durationSec: T.slash1DurationSec,
  });

  // Shatter props along Slash 1's diagonal arc!
  safeCall(ctx, 'wreckPropsInRadius', geom.cruxX, geom.cruxZ, 4.4, 14);
  safeCall(ctx, 'wreckPropsInRadius', geom.cruxX + geom.axA * 6.5, geom.cruxZ + geom.azA * 6.5, 3.6, 12);
  safeCall(ctx, 'wreckPropsInRadius', geom.cruxX - geom.axA * 4.2, geom.cruxZ - geom.azA * 4.2, 3.2, 10);
}

// ============================================================================
// ATTACK DEFINITION (100% src/contracts/attack.js & @3/@6/@38 COMPLIANT)
// ============================================================================
export const attack = {
  id: 'p2_wafer_judgment',
  name: 'Wafer-Halberd Cross-Judgment',
  shortName: 'Cross-Judgment',
  phase: 2,
  slot: ATTACK_SLOTS.SLAM_TAP || ATTACK_SLOTS.HEAVY_TAP || 'SLAM_TAP',
  charterSlot: 'slot2_tap',
  legacySlot: 'HEAVY_TAP',
  category: 'delayed',
  shortDesc: 'Twin 300mm wafer X-cleave + delayed volcanic silicon fissures. Hold to delay & roll-catch.',

  // Core frame data (seconds @ 60Hz, tuned to notes/soulslike-combat-spec.md)
  windupSec: WAFER_JUDGMENT_TUNING.windupSec,
  holdMaxSec: WAFER_JUDGMENT_TUNING.holdMaxSec,
  canHoldDelay: true,
  maxHold: WAFER_JUDGMENT_TUNING.holdMaxSec,
  activeSec: WAFER_JUDGMENT_TUNING.activeSec,
  recoverySec: WAFER_JUDGMENT_TUNING.recoverySec,
  cooldownSec: WAFER_JUDGMENT_TUNING.cooldownSec,
  heatCost: WAFER_JUDGMENT_TUNING.heatCost,
  overclockGain: WAFER_JUDGMENT_TUNING.overclockGain,
  overclockCost: WAFER_JUDGMENT_TUNING.overclockCost,
  damage: WAFER_JUDGMENT_TUNING.slash1Damage,
  poiseDamage: WAFER_JUDGMENT_TUNING.slash1PoiseDamage,
  staminaDamage: WAFER_JUDGMENT_TUNING.slash1StaminaDamage,

  // Range, tracking & soulslike properties
  minRange: 1.5,
  maxRange: 14.5,
  trackingSpeedMult: 0.48,
  canFeint: true,
  isDelayedRollCatch: true,
  isAntiHeal: true, // 16.4m splaying fissures slice across back-row Espresso Flask heals
  isGrab: false,
  isUnblockable: false,
  hasHyperArmor: true,
  hyperArmor: 0.85,
  maxComboSteps: 1,

  // Margit Hold-to-Delay contract (consumed by @19 boss-controller & @38 registry)
  holdWindow: {
    minSec: WAFER_JUDGMENT_TUNING.holdMinSec,
    maxSec: WAFER_JUDGMENT_TUNING.holdMaxSec,
    trackRateRad: WAFER_JUDGMENT_TUNING.holdTrackRateRad,
    bonusDamageMult: WAFER_JUDGMENT_TUNING.holdBonusDamageMax,
  },

  // WorkLink Call-Learning & Employee AI perception tags
  tags: [
    'heavy',
    'cleave',
    'delayed',
    'roll_catch',
    'multi_beat',
    'area_denial',
    'fissure',
    'guard_break',
    'anti_heal',
  ],
  worklinkTags: [
    'heavy',
    'cleave',
    'delayed',
    'roll_catch',
    'multi_beat',
    'area_denial',
    'fissure',
    'guard_break',
    'anti_heal',
  ],
  worklinkMeta: {
    visualFamily: 'p2_halberd_cross',
    counterHint: 'Roll diagonally into his flank wedge — stay off the glowing X floor lines!',
    feintBaitHint: 'He held the golden wafer longer! Do not roll on the split chime!',
    safeZoneKind: 'flank_wedges',
    multiBeatGapSec: WAFER_JUDGMENT_TUNING.slash2StartSec,
  },

  // Declarative baseline telegraph (primary wide cleave preview; custom twin X laser lines spawned in onWindup!)
  telegraph: {
    shape: TELEGRAPH_SHAPE.CONE,
    radius: WAFER_JUDGMENT_TUNING.slash1ConeRadius,
    angle: WAFER_JUDGMENT_TUNING.slash1ConeAngle,
    offsetForward: 0.4,
    followBoss: true,
    lockBeforeActiveSec: WAFER_JUDGMENT_TUNING.lockBeforeReleaseSec,
    color: '#ffc845', // Amber-Gold = Delayable Roll-Catch per combat-spec Section 3!
  },

  // Custom hooks spawn our full 2-beat X-cleave + Crux Clash + persistent volcanic fissure hazards.
  hitboxes: [],
  declarativeHitboxes: [
    {
      shape: HITBOX_SHAPE.CONE,
      radius: WAFER_JUDGMENT_TUNING.slash1ConeRadius,
      angle: WAFER_JUDGMENT_TUNING.slash1ConeAngle,
      offsetForward: 0.4,
      damage: WAFER_JUDGMENT_TUNING.slash1Damage,
      staminaDamage: WAFER_JUDGMENT_TUNING.slash1StaminaDamage,
      poiseDamage: WAFER_JUDGMENT_TUNING.slash1PoiseDamage,
      knockback: 7.5,
      damageType: DAMAGE_TYPE.SILICON_ENERGY,
      destroysProps: true,
      hitDelaySec: 0,
      durationSec: WAFER_JUDGMENT_TUNING.slash1DurationSec,
    },
    {
      shape: HITBOX_SHAPE.CONE,
      radius: WAFER_JUDGMENT_TUNING.slash2ConeRadius,
      angle: WAFER_JUDGMENT_TUNING.slash2ConeAngle,
      offsetForward: 0.6,
      damage: WAFER_JUDGMENT_TUNING.slash2Damage,
      staminaDamage: WAFER_JUDGMENT_TUNING.slash2StaminaDamage,
      poiseDamage: WAFER_JUDGMENT_TUNING.slash2PoiseDamage,
      knockback: 10.0,
      damageType: DAMAGE_TYPE.SILICON_ENERGY,
      destroysProps: true,
      hitDelaySec: WAFER_JUDGMENT_TUNING.slash2StartSec,
      durationSec: WAFER_JUDGMENT_TUNING.slash2DurationSec,
    },
  ],

  // Animation & Audio cues (aligned with @22, @23, @88, @92)
  animId: 'p2_wafer_judgment',
  voiceKey: 'jett_p2_cross_judgment',
  sfxWindup: 'wafer_split_charge',
  sfxActive: 'wafer_x_cleave',
  sfxImpact: 'wafer_crux_clash',

  // ==========================================================================
  // PURE 60Hz SIMULATION HOOKS (HEADLESS SAFE — ZERO THREE/DOM)
  // ==========================================================================

  onWindup(ctx) {
    const s = getScratch(ctx);
    const b = ctx.boss;
    const T = WAFER_JUDGMENT_TUNING;
    const geom = computeCrossGeometry(b.x, b.z, b.yaw);
    const safeWedges = getSafeWedges(geom);

    s.stage = 'windup';
    s.geom = geom;
    s.safeWedges = safeWedges;
    s.windupElapsed = 0;
    s.activeElapsed = 0;
    s.recoveryElapsed = 0;
    s.releaseFlashEmitted = false;
    s.slash1Done = false;
    s.slash2CueEmitted = false;
    s.slash2Done = false;
    s.fissuresSpawned = false;
    s.fissureInfo = null;
    s.overclockRatio = 0;
    s.chargeMult = 1.0;
    s.hitCount = 0;
    s.slash2LockYaw = b.yaw;
    s.slash2Locked = false;

    // Imperial hovering ascension + angelic X-flare silhouette (@22 model-p2.js)
    safeCall(ctx, 'setBossHoverY', T.windupHoverY);
    applyBossPoseState(ctx, {
      wingFormation: 'x_flare',
      wingFormationBlend: 1.0,
      twinHalberd: true,
      twinBlend: 1.0,
      halberdGlow: 2.2,
      halberdGlowColor: 0x4cff1a,
      fanSpeed: 5.2,
      coreCharge: 0.85,
      telegraph: 0.9,
      telegraphColor: 0xffc845,
      overheat: 0.25,
    });

    // Dramatic WorkLink Jumbotron low-angle cutaway on the twin wafer split!
    safeCall(ctx, 'requestBroadcastShot', 'dramatic_low_angle', {
      focus: 'boss_x_cleave',
      x: b.x,
      z: b.z,
    });

    // Spawn twin crossing lithography sightline floor telegraphs + fair AI safe-wedge cues!
    safeCall(ctx, 'spawnTelegraph', {
      shape: TELEGRAPH_SHAPE.LINE,
      x: geom.armACenterX,
      z: geom.armACenterZ,
      yaw: geom.yawA,
      length: geom.armALen,
      width: T.trenchWidth,
      duration: T.windupSec,
      color: '#ffc845',
      followBoss: true,
      lockBeforeActiveSec: T.lockBeforeReleaseSec,
    });
    safeCall(ctx, 'spawnTelegraph', {
      shape: TELEGRAPH_SHAPE.LINE,
      x: geom.armBCenterX,
      z: geom.armBCenterZ,
      yaw: geom.yawB,
      length: geom.armBLen,
      width: T.trenchWidth,
      duration: T.windupSec + T.slash2StartSec,
      color: '#4cff1a',
      followBoss: true,
      lockBeforeActiveSec: T.lockBeforeReleaseSec,
    });
    safeCall(ctx, 'publishAiTelegraph', {
      shape: TELEGRAPH_SHAPE.CONE,
      x: b.x,
      z: b.z,
      yaw: b.yaw,
      radius: T.slash1ConeRadius,
      angle: T.slash1ConeAngle,
      impactIn: T.windupSec,
      isDelayed: true,
      color: '#ffc845',
      safeZones: safeWedges,
    });

    safeCall(ctx, 'emitSfx', 'wafer_split_charge', { x: b.x, y: b.y + 1.8, z: b.z, volume: 0.95 });
    safeCall(ctx, 'emitSfx', 'boss_telegraph_heavy', { x: b.x, y: b.y + 1.6, z: b.z, volume: 0.7 });

    safeCall(ctx, 'emitVfx', 'p2_wafer_judgment:windup', {
      bossX: b.x,
      bossY: b.y,
      bossZ: b.z,
      yaw: b.yaw,
      geom,
      safeWedges,
      wingFormation: 'x_flare',
      twinHalberd: true,
    });
  },

  onTick(ctx) {
    if (typeof ctx.wasEmitted === 'function') return; // the engine's second call: the controller has stepped it already
    const s = getScratch(ctx);
    const b = ctx.boss;
    const dt = ctx.dt || 1 / 60;
    const T = WAFER_JUDGMENT_TUNING;
    const stage = b.activeAttack?.stage || s.stage || 'WINDUP';
    const heldSec = Math.max(
      0,
      Number(ctx.delayHeldSec ?? ctx.input?.holdDuration ?? b.activeAttack?.delayHeldSec ?? 0)
    );

    s.overclockRatio = clamp(heldSec / T.holdMaxSec, 0, 1);
    s.chargeMult = lerp(1.0, T.holdBonusDamageMax, s.overclockRatio);

    if (stage === 'WINDUP' || stage === 'WINDUP_HOLD' || s.stage === 'windup') {
      s.windupElapsed = (s.windupElapsed || 0) + dt;
      const totalWindup = (b.activeAttack?.windupSec || T.windupSec) + heldSec;
      const remaining = Math.max(0, totalWindup - s.windupElapsed);

      // Rise even higher during Margit Hold with intensifying Seraph glow!
      safeCall(ctx, 'setBossHoverY', T.windupHoverY + s.overclockRatio * T.holdExtraHoverY);
      applyBossPoseState(ctx, {
        wingFormation: 'x_flare',
        wingFormationBlend: 1.0,
        twinHalberd: true,
        twinBlend: 1.0,
        halberdGlow: 2.2 + s.overclockRatio * 1.3,
        halberdGlowColor: s.overclockRatio > 0.45 ? 0xffd24c : 0x4cff1a,
        fanSpeed: 5.2 + s.overclockRatio * 2.6,
        coreCharge: 0.85 + s.overclockRatio * 0.6,
        telegraph: 0.9 + s.overclockRatio * 0.55,
        telegraphColor: 0xffd24c,
      });

      // Update live cross preview geometry while tracking (locks 0.12s before release!)
      if (remaining > T.lockBeforeReleaseSec) {
        s.geom = computeCrossGeometry(b.x, b.z, b.yaw);
        s.safeWedges = getSafeWedges(s.geom);
      }

      // Final 0.10s Release Glint (fair specular flash + crystalline snap for AI/players!)
      if (!s.releaseFlashEmitted && remaining <= T.releaseFlashLeadSec) {
        s.releaseFlashEmitted = true;
        safeCall(ctx, 'emitVfx', 'p2_wafer_judgment:release_glint', {
          x: b.x,
          y: b.y + 2.1,
          z: b.z,
          yaw: b.yaw,
          geom: s.geom,
          overclockRatio: s.overclockRatio,
        });
        safeCall(ctx, 'emitSfx', 'boss_telegraph_light', {
          x: b.x,
          y: b.y + 2.0,
          z: b.z,
          volume: 0.78,
          pitch: 1.25 + s.overclockRatio * 0.25,
        });
      }

      safeCall(ctx, 'emitVfx', 'p2_wafer_judgment:windup_tick', {
        progress: clamp(s.windupElapsed / Math.max(0.05, T.windupSec), 0, 1),
        overclockRatio: s.overclockRatio,
        bossX: b.x,
        bossY: b.y,
        bossZ: b.z,
        yaw: b.yaw,
        geom: s.geom,
      });
      return;
    }

    if (stage === 'ACTIVE' || s.stage === 'active') {
      s.activeElapsed = (s.activeElapsed || 0) + dt;

      // Between Slash 1 and Slash 2: brief soulslike delayed hang with capped target tracking!
      if (s.slash1Done && !s.slash2Done) {
        const timeToSlash2 = T.slash2StartSec - s.activeElapsed;

        // Capped re-tracking toward target until 0.12s before Slash 2 (fair lateral counterplay!)
        if (!s.slash2Locked && timeToSlash2 > T.slash2LockLeadSec && ctx.target) {
          const toTargetYaw = Math.atan2(ctx.target.x - b.x, ctx.target.z - b.z);
          const deltaFromBase = normalizeAngle(toTargetYaw - s.geom.yaw);
          const clampedTargetYaw = normalizeAngle(
            s.geom.yaw + clamp(deltaFromBase, -T.slash2ReTrackMaxRad, T.slash2ReTrackMaxRad)
          );
          const step = clamp(normalizeAngle(clampedTargetYaw - b.yaw), -2.4 * dt, 2.4 * dt);
          b.yaw = normalizeAngle(b.yaw + step);
          s.slash2LockYaw = b.yaw;
        } else if (!s.slash2Locked && timeToSlash2 <= T.slash2LockLeadSec) {
          s.slash2Locked = true;
          s.slash2LockYaw = b.yaw;
        }

        // Fair 0.12s Amber-Gold Release Glint right before Slash 2 counter-cleave!
        if (!s.slash2CueEmitted && timeToSlash2 <= T.slash2LockLeadSec) {
          s.slash2CueEmitted = true;
          safeCall(ctx, 'emitVfx', 'p2_wafer_judgment:slash2_glint', {
            x: b.x,
            y: b.y + 2.0,
            z: b.z,
            yaw: s.slash2LockYaw,
            overclockRatio: s.overclockRatio,
          });
          safeCall(ctx, 'emitSfx', 'boss_telegraph_light', {
            x: b.x,
            y: b.y + 2.0,
            z: b.z,
            volume: 0.82,
            pitch: 1.45,
          });
        }

        // BEAT 3 — SLASH 2: LEFT-TO-RIGHT COUNTER-DIAGONAL CLEAVE & CRUX CLASH!
        if (s.activeElapsed >= T.slash2StartSec) {
          s.slash2Done = true;
          const g = computeCrossGeometry(b.x, b.z, s.slash2LockYaw);
          // Preserve Slash 1's burned Axis A while locking Axis B from current yaw
          g.yawA = s.geom.yawA;
          g.axA = s.geom.axA;
          g.azA = s.geom.azA;
          g.armACenterX = s.geom.armACenterX;
          g.armACenterZ = s.geom.armACenterZ;
          g.arms[0] = s.geom.arms[0];
          g.arms[2] = s.geom.arms[2];
          s.geom = g;
          s.safeWedges = getSafeWedges(g);

          const hit = s.hitCtx || ctx;
          safeCall(ctx, 'setBossHoverY', T.cleaveHoverY);
          safeCall(ctx, 'applyBossImpulse', Math.sin(b.yaw) * 3.8, Math.cos(b.yaw) * 3.8, -1.8);

          // Hitbox 2A: Colossal Left-to-Right Wafer-Halberd Counter-Cleave Cone
          safeCall(hit, 'spawnHitbox', {
            shape: HITBOX_SHAPE.CONE,
            x: b.x,
            y: b.y,
            z: b.z,
            yaw: b.yaw,
            radius: T.slash2ConeRadius,
            angle: T.slash2ConeAngle,
            offsetForward: 0.6,
            damage: Math.round(T.slash2Damage * s.chargeMult),
            staminaDamage: T.slash2StaminaDamage,
            poiseDamage: Math.round(T.slash2PoiseDamage * s.chargeMult),
            knockback: 10.0,
            damageType: DAMAGE_TYPE.SILICON_ENERGY,
            destroysProps: true,
            durationSec: T.slash2DurationSec,
          });

          // Hitbox 2B: Projected Lithography Beam along Axis B (sears Molten Trench #2!)
          safeCall(hit, 'spawnHitbox', {
            shape: HITBOX_SHAPE.BOX,
            x: g.armBCenterX,
            y: 0.4,
            z: g.armBCenterZ,
            yaw: g.yawB,
            length: g.armBLen,
            width: T.trenchWidth,
            height: 2.2,
            damage: Math.round(T.slash2BeamDamage * s.chargeMult),
            staminaDamage: T.slash1BeamStaminaDamage,
            poiseDamage: 26,
            knockback: 6.5,
            damageType: DAMAGE_TYPE.THERMAL,
            destroysProps: true,
            durationSec: T.slash2DurationSec,
          });

          // Hitbox 2C: UNBLOCKABLE CRUX INTERSECTION CLASH where twin wafers collide!
          safeCall(hit, 'spawnHitbox', {
            shape: HITBOX_SHAPE.CYLINDER,
            x: g.cruxX,
            y: 0.0,
            z: g.cruxZ,
            yaw: b.yaw,
            radius: T.cruxClashRadius * (1 + s.overclockRatio * 0.16),
            height: 3.4,
            damage: Math.round(T.cruxClashDamage * s.chargeMult),
            staminaDamage: 65,
            poiseDamage: Math.round(T.cruxClashPoiseDamage * s.chargeMult),
            knockback: 9.5,
            damageType: DAMAGE_TYPE.SHOCKWAVE,
            unblockable: true,
            destroysProps: true,
            durationSec: 0.14,
          });

          // Shatter penthouse furniture & glass along BOTH diagonal trenches!
          safeCall(hit, 'wreckPropsInRadius', g.cruxX, g.cruxZ, 5.2, 16);
          safeCall(hit, 'wreckPropsInRadius', g.cruxX + g.axB * 6.5, g.cruxZ + g.azB * 6.5, 3.6, 13);
          safeCall(hit, 'wreckPropsInRadius', g.cruxX - g.axB * 4.2, g.cruxZ - g.azB * 4.2, 3.2, 11);

          // Spawn persistent delayed Volcanic Silicon Fissures + Central Caldera Geyser!
          const fissureInfo = spawnVolcanicFissureHazards(hit, g, s.overclockRatio, s.chargeMult);
          s.fissuresSpawned = true;
          s.fissureInfo = fissureInfo;

          // Broadcast wide cinema shot of the glowing X erupting across the Penthouse!
          safeCall(ctx, 'requestBroadcastShot', 'wide_impact', {
            focus: 'x_fissure_crux',
            x: g.cruxX,
            z: g.cruxZ,
          });

          // Thunderous audio + camera weight
          safeCall(ctx, 'emitSfx', 'wafer_x_cleave', { x: b.x, y: b.y + 1.5, z: b.z, volume: 1.0, pitch: 0.92 });
          safeCall(ctx, 'emitSfx', 'wafer_crux_clash', { x: g.cruxX, y: 1.0, z: g.cruxZ, volume: 1.0 });
          safeCall(ctx, 'emitSfx', 'env_marble_crack', { x: g.cruxX, y: 0.1, z: g.cruxZ, volume: 0.9 });
          safeCall(ctx, 'emitSfx', 'fissure_sizzle', { x: g.cruxX, y: 0.2, z: g.cruxZ, volume: 0.85 });
          safeCall(ctx, 'addCameraTrauma', 0.46 + s.overclockRatio * 0.14, 5.5);

          safeCall(ctx, 'emitVfx', 'p2_wafer_judgment:slash2_crux', {
            bossX: b.x,
            bossY: b.y,
            bossZ: b.z,
            yaw: b.yaw,
            geom: g,
            overclockRatio: s.overclockRatio,
            spires: fissureInfo.spires,
            calderaRadius: fissureInfo.calderaRadius,
          });
        }
      }
      return;
    }

    if (stage === 'RECOVERY' || s.stage === 'recovery') {
      s.recoveryElapsed = (s.recoveryElapsed || 0) + dt;
    }
  },

  onActive(ctx) {
    const s = getScratch(ctx);
    const b = ctx.boss;
    const T = WAFER_JUDGMENT_TUNING;
    const heldSec = Math.max(
      0,
      Number(ctx.delayHeldSec ?? ctx.input?.holdDuration ?? b.activeAttack?.delayHeldSec ?? 0)
    );

    // onActive is called twice in the same step: first by the boss-controller, then by the engine (it brings wasEmitted).
    // Only the engine's ctx can hit; it is kept for slash 2 and the eruptions, which the controller's clock fires later.
    if (typeof ctx.wasEmitted === 'function') {
      s.hitCtx = ctx;
      strikeSlash1(ctx, s, b, s.geom || computeCrossGeometry(b.x, b.z, b.yaw));
      return;
    }

    s.hitCtx = null;
    s.stage = 'active';
    s.activeElapsed = 0;
    s.slash1Done = true;
    s.overclockRatio = clamp(heldSec / T.holdMaxSec, 0, 1);
    s.chargeMult = lerp(1.0, T.holdBonusDamageMax, s.overclockRatio);

    const geom = computeCrossGeometry(b.x, b.z, b.yaw);
    s.geom = geom;
    s.safeWedges = getSafeWedges(geom);
    s.slash2LockYaw = b.yaw;

    // Descend slightly with heavy forward cleave momentum
    safeCall(ctx, 'setBossHoverY', T.cleaveHoverY + 0.18);
    safeCall(ctx, 'applyBossImpulse', geom.fx * 3.4, geom.fz * 3.4, 1.4);

    safeCall(ctx, 'emitSfx', 'wafer_x_cleave', { x: b.x, y: b.y + 1.5, z: b.z, volume: 0.96, pitch: 1.06 });
    safeCall(ctx, 'emitSfx', 'p2_04_halberd_cross', { x: geom.cruxX, y: 0.8, z: geom.cruxZ, volume: 0.85 });
    safeCall(ctx, 'addCameraTrauma', 0.30 + s.overclockRatio * 0.1, 3.5);

    safeCall(ctx, 'emitVfx', 'p2_wafer_judgment:slash1', {
      bossX: b.x,
      bossY: b.y,
      bossZ: b.z,
      yaw: b.yaw,
      geom,
      overclockRatio: s.overclockRatio,
    });
  },

  onRecovery(ctx) {
    const s = getScratch(ctx);
    const b = ctx.boss;
    s.stage = 'recovery';
    s.recoveryElapsed = 0;

    // Wing coolant steam vent & re-fuse twin halberds — unmistakable punish opening!
    safeCall(ctx, 'setBossHoverY', WAFER_JUDGMENT_TUNING.baseHoverY);
    applyBossPoseState(ctx, {
      wingFormation: 'normal',
      wingFormationBlend: 0.0,
      twinHalberd: false,
      twinBlend: 0.0,
      halberdGlow: 0.45,
      fanSpeed: 2.0,
      coreCharge: 0.1,
      overheat: 1.15,
      telegraph: 0.0,
    });

    safeCall(ctx, 'emitVfx', 'p2_wafer_judgment:recovery', {
      bossX: b.x,
      bossY: b.y,
      bossZ: b.z,
      yaw: b.yaw,
      geom: s.geom,
      wingFormation: 'normal',
      twinHalberd: false,
    });
  },

  onHit(ctx, hitResult) {
    const s = getScratch(ctx);
    s.hitCount = (s.hitCount || 0) + 1;
    const isRollCatch = Boolean(hitResult?.isRollCatch);
    const isGuardBreak = Boolean(hitResult?.guardBroken);
    const isHealIntercept = Boolean(ctx.target?.isHealing || hitResult?.isHealIntercept);
    const hitX = hitResult?.pos?.x ?? ctx.target?.x ?? ctx.boss?.x ?? 0;
    const hitZ = hitResult?.pos?.z ?? ctx.target?.z ?? ctx.boss?.z ?? 0;

    // Punishing a back-row Espresso Flask sip shatters the flask with 3s anti-heal!
    if (isHealIntercept) {
      safeCall(ctx, 'shatterTargetFlask', 3.0);
    }

    // UNEXPECTED MASTERY BONUS ("100% DIE YIELD — SUPER-CALDERA!"):
    // Connecting BOTH twin slashes OR landing a Roll-Catch / Guard-Break / Heal-Intercept
    // accelerates the active volcanic fissure pressure & supercharges the Central Caldera!
    if (!s.perfectYieldTriggered && (s.hitCount >= 2 || isRollCatch || isGuardBreak || isHealIntercept)) {
      s.perfectYieldTriggered = true;
      s.overclockRatio = Math.min(1, (s.overclockRatio || 0) + 0.35);
      if (s.fissureInfo?.runRec) {
        s.fissureInfo.runRec.overclockRatio = Math.min(1, s.fissureInfo.runRec.overclockRatio + 0.35);
        s.fissureInfo.runRec.elapsed += 0.12;
      }
      safeCall(ctx, 'emitVfx', 'p2_wafer_judgment:perfect_yield', {
        x: s.geom?.cruxX ?? hitX,
        z: s.geom?.cruxZ ?? hitZ,
        reason: isHealIntercept ? 'HEAL_INTERCEPT' : isRollCatch ? 'ROLL_CATCH' : isGuardBreak ? 'GUARD_BREAK' : 'TWIN_CROSS',
        label: '100% DIE YIELD!',
      });
    }

    if (isRollCatch) {
      safeCall(ctx, 'addCameraTrauma', 0.35, 3.5);
      safeCall(ctx, 'emitSfx', 'boss_hitstop_crunch', { x: hitX, y: 1.2, z: hitZ, volume: 1.0 });
    } else if (isGuardBreak) {
      safeCall(ctx, 'addCameraTrauma', 0.38, 4.0);
      safeCall(ctx, 'emitSfx', 'boss_guard_break', { x: hitX, y: 1.2, z: hitZ, volume: 1.0 });
    } else {
      safeCall(ctx, 'emitSfx', 'boss_hit_heavy', { x: hitX, y: 1.2, z: hitZ, volume: 0.9 });
    }

    safeCall(ctx, 'emitVfx', 'p2_wafer_judgment:hit_spark', {
      x: hitX,
      y: 1.2,
      z: hitZ,
      isRollCatch,
      isGuardBreak,
      overclockRatio: s.overclockRatio || 0,
    });
  },

  onFeint(ctx) {
    const s = getScratch(ctx);
    s.stage = 'feinted';
    resetBossStance(ctx);
    safeCall(ctx, 'emitVfx', 'p2_wafer_judgment:cancel', {
      bossX: ctx?.boss?.x ?? 0,
      bossZ: ctx?.boss?.z ?? 0,
      reason: 'feint',
    });
  },

  onStaggerCancel(ctx) {
    const s = getScratch(ctx);
    s.stage = 'stagger_cancelled';
    resetBossStance(ctx);
    safeCall(ctx, 'emitVfx', 'p2_wafer_judgment:cancel', {
      bossX: ctx?.boss?.x ?? 0,
      bossZ: ctx?.boss?.z ?? 0,
      reason: 'stagger',
    });
  },

  onCancel(ctx) {
    const s = getScratch(ctx);
    s.stage = 'cancelled';
    resetBossStance(ctx);
    safeCall(ctx, 'emitVfx', 'p2_wafer_judgment:cancel', {
      bossX: ctx?.boss?.x ?? 0,
      bossZ: ctx?.boss?.z ?? 0,
      reason: 'cancel',
    });
  },

  // Dual-compatible browser visual hooks (VFXManager.registerPluginVisuals + P2Registry.createVisualControllers)
  createVisuals(THREE, ctx) {
    return createVisuals(THREE, ctx);
  },
  updateVisuals(THREE, ctx, simState, dt) {
    return updateVisuals(THREE, ctx, simState, dt);
  },
  disposeVisuals(THREE, ctx) {
    return disposeVisuals(THREE, ctx);
  },
};

// ============================================================================
// AAA THREE.JS VISUAL & CUSTOM GLSL SHADER SYSTEM (ZERO TOP-LEVEL THREE IMPORTS!)
// Draw-call budget: <= 10 draw calls total, ZERO per-frame allocations!
// ============================================================================

const SHADER_NOISE_UTILS = /* glsl */ `
float wjHash(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}
float wjNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(wjHash(i), wjHash(i + vec2(1.0, 0.0)), u.x),
    mix(wjHash(i + vec2(0.0, 1.0)), wjHash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}
float wjFbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    v += a * wjNoise(p);
    p = rot * p * 2.04 + vec2(13.7, 29.3);
    a *= 0.5;
  }
  return v;
}
`;

/**
 * Custom GLSL Material 1: Molten Silicon Lithography Floor Fissure Trench
 */
function createFissureTrenchMaterial(THREE) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
    uniforms: {
      uTime: { value: 0 },
      uCarve: { value: 0 },
      uPressure: { value: 0 },
      uWaveDist: { value: -1 },
      uCool: { value: 0 },
      uOverclock: { value: 0 },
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
      uniform float uCarve;
      uniform float uPressure;
      uniform float uWaveDist;
      uniform float uCool;
      uniform float uOverclock;
      uniform float uOpacity;
      varying vec2 vUv;

      ${SHADER_NOISE_UTILS}

      void main() {
        if (uOpacity <= 0.002) discard;

        float along = vUv.y;
        float across = abs(vUv.x * 2.0 - 1.0);

        float carveMask = 1.0 - smoothstep(uCarve - 0.08, uCarve + 0.02, along);
        float endTaper = smoothstep(0.0, 0.08, along) * (1.0 - smoothstep(0.90, 1.0, along));

        float n1 = wjFbm(vec2(along * 16.0, vUv.x * 5.0 + 3.1));
        float n2 = wjNoise(vec2(along * 38.0 - uTime * 1.4, vUv.x * 9.0));
        float crackWidth = (0.28 + 0.30 * n1 + 0.14 * uPressure) * endTaper;
        float fissureMask = (1.0 - smoothstep(crackWidth - 0.14, crackWidth + 0.12, across)) * carveMask;
        if (fissureMask <= 0.004) discard;

        float coreMask = 1.0 - smoothstep(crackWidth * 0.24, crackWidth * 0.62, across);
        float microCracks = smoothstep(0.55, 0.78, wjFbm(vec2(along * 26.0, across * 14.0 + n1 * 2.2)));
        float magmaFlow = wjFbm(vec2(along * 12.0 - uTime * 2.8, vUv.x * 7.0 + uTime * 0.8));
        float pulse = 0.80 + 0.20 * sin(uTime * 7.0 - along * 14.0);

        float distFromCrux = abs(along - 0.354) * 1.55;
        float waveRing = smoothstep(0.18, 0.0, abs(distFromCrux - uWaveDist)) * step(0.0, uWaveDist);

        vec3 obsidian = vec3(0.04, 0.05, 0.06);
        vec3 magma = vec3(1.25, 0.36, 0.08);
        vec3 waferGold = vec3(1.65, 1.18, 0.30);
        vec3 emerald = vec3(0.28, 1.85, 0.44);
        vec3 whiteHot = vec3(1.65, 1.05, 0.26); // gold, so the cross never burns out to white

        float heat = clamp((0.35 + uPressure * 0.88 + magmaFlow * 0.45 + waveRing * 0.95) * (1.0 - uCool * 0.88), 0.0, 1.65);
        vec3 hotCol = mix(magma, waferGold, clamp(heat * 0.7, 0.0, 1.0));
        hotCol = mix(hotCol, emerald, (0.35 + 0.35 * n2) * (1.0 - uOverclock * 0.35));
        hotCol = mix(hotCol, whiteHot, smoothstep(0.85, 1.45, heat + coreMask * 0.45 + waveRing) * 0.8);

        vec3 col = mix(obsidian, hotCol, clamp(coreMask * 1.15 + microCracks * 0.68 * (0.4 + uPressure), 0.0, 1.0));
        col *= (0.75 + 0.45 * pulse);

        float alpha = fissureMask * uOpacity * (1.0 - smoothstep(0.65, 1.0, uCool));
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.96));
      }
    `,
  });
}

/**
 * Custom GLSL Material 2: Swept Twin Wafer Crescent Slash Ribbon
 */
function createSlashCrescentMaterial(THREE) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uOverclock: { value: 0 },
      uOpacity: { value: 0 },
      uTint: { value: new THREE.Color(0x4cff1a) },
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
      uniform float uOverclock;
      uniform float uOpacity;
      uniform vec3 uTint;
      varying vec2 vUv;

      ${SHADER_NOISE_UTILS}

      void main() {
        if (uOpacity <= 0.002) discard;

        float head = uProgress * 1.28;
        float tail = head - 0.64;
        float arcMask = smoothstep(tail, head - 0.10, vUv.x) * (1.0 - smoothstep(head - 0.03, head + 0.03, vUv.x));

        float n = wjFbm(vec2(vUv.x * 12.0 - uTime * 14.0, vUv.y * 6.0));
        float radial = smoothstep(0.08 + n * 0.16, 0.72, vUv.y) * (1.0 - smoothstep(0.92, 1.0, vUv.y));
        float edgeRazor = smoothstep(0.76, 0.91, vUv.y) * (1.0 - smoothstep(0.93, 1.0, vUv.y));
        float streaks = 0.6 + 0.4 * sin(vUv.y * 42.0 + n * 6.0);

        vec3 emerald = uTint * 1.5;
        vec3 gold = vec3(1.9, 1.4, 0.36);
        vec3 whiteHot = vec3(2.05, 1.80, 0.95);

        vec3 col = mix(emerald, gold, clamp(edgeRazor * 0.9 + uOverclock * 0.45, 0.0, 1.0));
        col = mix(col, whiteHot, smoothstep(0.65, 1.0, edgeRazor) * smoothstep(head - 0.25, head, vUv.x));
        col *= streaks;

        float alpha = arcMask * radial * uOpacity;
        if (alpha <= 0.004) discard;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
      }
    `,
  });
}

/**
 * Custom GLSL Material 3: Photolithography Laser X-Sightlines
 */
function createSightlineMaterial(THREE) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
    uniforms: {
      uTime: { value: 0 },
      uFocus: { value: 0 },
      uFlash: { value: 0 },
      uOverclock: { value: 0 },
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
      uniform float uFocus;
      uniform float uFlash;
      uniform float uOverclock;
      uniform float uOpacity;
      varying vec2 vUv;

      void main() {
        if (uOpacity <= 0.002) discard;
        float across = abs(vUv.x * 2.0 - 1.0);
        float along = vUv.y;
        float endFade = smoothstep(0.0, 0.08, along) * (1.0 - smoothstep(0.92, 1.0, along));

        float railPos = mix(0.82, 0.06, uFocus);
        float rail = smoothstep(0.11, 0.0, abs(across - railPos));
        float centerBeam = smoothstep(mix(0.32, 0.14, uFocus), 0.0, across);

        float chev = 0.70 + 0.30 * sin((abs(along - 0.354) * 32.0 - uTime * 10.0));
        float ticks = smoothstep(0.65, 0.95, sin(along * 70.0));

        vec3 emerald = vec3(0.30, 1.70, 0.44);
        vec3 gold = vec3(1.90, 1.35, 0.30);
        vec3 white = vec3(2.0, 1.70, 0.80);

        vec3 col = mix(emerald, gold, clamp(uFocus * 0.65 + uOverclock * 0.55, 0.0, 1.0));
        col = mix(col, white, clamp(uFlash * 0.55 + centerBeam * 0.35, 0.0, 1.0));

        float intensity = (centerBeam * (0.45 + 0.55 * chev) + rail * (0.75 + 0.35 * ticks)) * endFade;
        float alpha = intensity * uOpacity * (1.0 + uFlash * 0.5);
        if (alpha <= 0.004) discard;
        gl_FragColor = vec4(col * (1.0 + uFlash * 0.25), clamp(alpha, 0.0, 1.0));
      }
    `,
  });
}

/**
 * Custom GLSL Material 4: Volcanic Obsidian-Silicon Crystal Spires (InstancedMesh!)
 */
function createVolcanicSpireMaterial(THREE) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: true,
    uniforms: {
      uTime: { value: 0 },
      uOverclock: { value: 0 },
      uOpacity: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying float vHeightRatio;
      void main() {
        vUv = uv;
        vHeightRatio = clamp(position.y, 0.0, 1.0);
        vec4 worldPos = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vec3 worldNormal = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
        vNormal = worldNormal;
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOverclock;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying float vHeightRatio;

      ${SHADER_NOISE_UTILS}

      void main() {
        vec3 N = normalize(vNormal);
        vec3 V = normalize(vViewDir);
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.4);

        float vein = wjFbm(vec2(vUv.x * 8.0, vHeightRatio * 5.0 - uTime * 3.8));
        float crackGlow = smoothstep(0.45, 0.72, vein);
        float baseMagma = 1.0 - smoothstep(0.0, 0.48, vHeightRatio);
        float tipBlaze = smoothstep(0.72, 1.0, vHeightRatio);
        float ndl = max(dot(N, normalize(vec3(0.4, 0.8, 0.35))), 0.0);

        vec3 obsidian = vec3(0.06, 0.075, 0.09) * (0.45 + 0.85 * ndl);
        vec3 magma = vec3(1.60, 0.48, 0.10);
        vec3 gold = vec3(1.95, 1.38, 0.34);
        vec3 emerald = vec3(0.32, 1.90, 0.48);
        vec3 whiteHot = vec3(2.00, 1.65, 0.80);

        vec3 emissive = mix(magma, emerald, clamp(vHeightRatio * 0.9 - uOverclock * 0.25, 0.0, 1.0));
        emissive = mix(emissive, gold, clamp(fresnel * 0.7 + uOverclock * 0.4, 0.0, 1.0));
        emissive = mix(emissive, whiteHot, tipBlaze * 0.85);

        float glowMask = clamp(baseMagma * 0.95 + crackGlow * 0.85 + fresnel * 0.78 + tipBlaze, 0.0, 1.35);
        vec3 col = obsidian + emissive * glowMask;

        gl_FragColor = vec4(col, uOpacity);
      }
    `,
  });
}

/**
 * Custom GLSL Material 5: Iridescent 300mm Silicon Wafer Diffraction Halo
 */
function createWaferIridescentMaterial(THREE) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOverclock: { value: 0 },
      uOpacity: { value: 0.92 },
    },
    vertexShader: /* glsl */ `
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
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOverclock;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;

      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;

        vec2 dieGrid = abs(fract(p * 11.0) - 0.5);
        float gridLine = smoothstep(0.42, 0.49, max(dieGrid.x, dieGrid.y));

        float ndv = abs(dot(normalize(vNormal), normalize(vViewDir)));
        float phase = ndv * 5.2 + r * 3.4 + uTime * 2.4;
        vec3 irid = vec3(
          0.95 + 0.45 * sin(phase),
          0.95 + 0.55 * sin(phase + 2.094),
          0.55 + 0.55 * sin(phase + 4.188)
        );
        vec3 waferGold = vec3(1.6, 1.18, 0.34);
        vec3 emerald = vec3(0.32, 1.80, 0.46);
        vec3 rimWhite = vec3(2.5, 2.35, 1.95);

        float rim = smoothstep(0.76, 0.98, r);
        vec3 col = mix(waferGold, irid * 1.15, 0.45);
        col = mix(col, emerald, gridLine * 0.65);
        col = mix(col, rimWhite, clamp(rim * 0.85 + uOverclock * 0.45, 0.0, 1.0));

        gl_FragColor = vec4(col, uOpacity * (1.0 - smoothstep(0.95, 1.0, r)));
      }
    `,
  });
}

/**
 * Custom GLSL Material 6: Crux Photolithography X-Star & Caldera Warning Seal
 * Sits on the marble floor at the X-intersection: flashes as an anamorphic X-star
 * during Slash 2's clash, then pressurizes into a glowing white-gold caldera warning ring!
 */
function createCruxSealMaterial(THREE) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -5,
    polygonOffsetUnits: -5,
    uniforms: {
      uTime: { value: 0 },
      uCharge: { value: 0 },    // 0..1 caldera buildup
      uBurst: { value: 0 },     // 0..1 clash / eruption spike
      uOverclock: { value: 0 },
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
      uniform float uCharge;
      uniform float uBurst;
      uniform float uOverclock;
      uniform float uOpacity;
      varying vec2 vUv;

      void main() {
        if (uOpacity <= 0.002) discard;
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;

        // Rotating photolithography reticle rings + anamorphic X crosshairs
        float outerRing = smoothstep(0.90, 0.95, r) * (1.0 - smoothstep(0.97, 1.0, r));
        float fillRing = smoothstep(0.055, 0.0, abs(r - mix(0.18, 0.94, uCharge)));
        float angle = atan(p.y, p.x);
        float ticks = smoothstep(0.2, 0.5, sin(angle * 16.0 + uTime * 5.0));
        float innerHex = smoothstep(0.04, 0.0, abs(r - 0.56)) * (0.45 + 0.55 * ticks);

        // Diagonal X flare beams matching +/-38 deg wafer clash
        vec2 rA = vec2(p.x * 0.788 - p.y * 0.616, p.x * 0.616 + p.y * 0.788);
        vec2 rB = vec2(p.x * 0.788 + p.y * 0.616, -p.x * 0.616 + p.y * 0.788);
        float crossA = smoothstep(0.11, 0.0, abs(rA.x)) * (1.0 - r);
        float crossB = smoothstep(0.11, 0.0, abs(rB.x)) * (1.0 - r);
        float crossStar = max(crossA, crossB) * (0.4 + 0.9 * uBurst);
        float core = exp(-r * r * 9.0) * (0.45 + uCharge * 0.8 + uBurst * 1.4);

        vec3 emerald = vec3(0.32, 1.80, 0.48);
        vec3 gold = vec3(1.95, 1.38, 0.34);
        vec3 white = vec3(2.0, 1.70, 0.78);

        vec3 col = mix(emerald, gold, clamp(uCharge * 0.75 + uOverclock * 0.45, 0.0, 1.0));
        col = mix(col, white, clamp(core * 0.6 + uBurst * 0.5, 0.0, 1.0));

        float mask = outerRing * 0.9 + fillRing * 1.15 + innerHex * 0.65 + crossStar + core;
        float alpha = clamp(mask * uOpacity, 0.0, 1.0);
        if (alpha <= 0.004) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/**
 * Custom GLSL Material 7: Helical Central Caldera Molten Silicon Geyser Column
 */
function createCalderaColumnMaterial(THREE) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0 },
      uOverclock: { value: 0 },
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
      uniform float uIntensity;
      uniform float uOverclock;
      varying vec2 vUv;

      ${SHADER_NOISE_UTILS}

      void main() {
        if (uIntensity <= 0.002) discard;
        float helixA = sin(vUv.x * 18.8495 - vUv.y * 12.0 - uTime * 14.0);
        float helixB = sin(vUv.x * 12.5663 + vUv.y * 9.0 - uTime * 11.0);
        float turb = wjFbm(vec2(vUv.x * 8.0, vUv.y * 6.0 - uTime * 9.0));
        float ribbons = smoothstep(-0.15, 0.75, helixA * 0.6 + helixB * 0.4 + turb * 0.5);

        float vFade = smoothstep(0.0, 0.08, vUv.y) * (1.0 - smoothstep(0.68, 1.0, vUv.y));
        vec3 magma = vec3(1.7, 0.52, 0.12);
        vec3 gold = vec3(2.1, 1.55, 0.42);
        vec3 emerald = vec3(0.38, 2.0, 0.56);
        vec3 white = vec3(2.05, 1.75, 0.80);

        vec3 col = mix(magma, emerald, clamp(vUv.y * 0.85, 0.0, 1.0));
        col = mix(col, gold, clamp(ribbons * 0.7 + uOverclock * 0.4, 0.0, 1.0));
        col = mix(col, white, smoothstep(0.75, 1.0, ribbons) * (1.0 - vUv.y * 0.6));

        float alpha = (0.28 + ribbons * 0.72) * vFade * uIntensity;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
      }
    `,
  });
}

function buildJaggedSpireGeometry(THREE) {
  const geo = new THREE.ConeGeometry(1.0, 1.0, 6, 4, false);
  geo.translate(0, 0.5, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ang = Math.atan2(z, x);
    const jag = 1.0 + 0.22 * Math.sin(ang * 3.0 + y * 5.2) + 0.14 * Math.cos(ang * 5.0 - y * 8.1);
    const leanX = y * y * 0.14;
    pos.setXYZ(i, x * jag + leanX, y, z * jag);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildCrescentArcGeometry(THREE, innerR = 1.4, outerR = 6.9, arcRad = 2.55, segs = 36) {
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const theta = (u - 0.5) * arcRad;
    const s = Math.sin(theta);
    const c = Math.cos(theta);
    const tipTaper = Math.sin(u * Math.PI);
    const rOut = innerR + (outerR - innerR) * (0.55 + 0.45 * tipTaper);
    positions.push(s * innerR, 0, c * innerR);
    uvs.push(u, 0);
    positions.push(s * rOut, 0, c * rOut);
    uvs.push(u, 1);
    if (i < segs) {
      const base = i * 2;
      indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Per-scene WeakMap prevents duplicate mesh mounts & duplicate draw calls when BOTH
// VFXManager.registerAttackRegistry AND P2Registry.createVisualControllers mount visuals!
const _sceneVisualsMap = new WeakMap();

/**
 * Browser-only Visual Factory — called ONLY in browser with injected `THREE`!
 * Supports BOTH:
 *  - VFXManager.registerPluginVisuals(id, plugin) -> createVisuals / updateVisuals / disposeVisuals
 *  - P2Registry.createVisualControllers(THREE, renderCtx) -> returns { root, handleEvent, update, dispose }
 */
export function createVisuals(THREE, ctx = {}) {
  const sceneKey = ctx?.scene || ctx?.rootGroup || null;
  if (sceneKey && _sceneVisualsMap.has(sceneKey)) {
    const existing = _sceneVisualsMap.get(sceneKey);
    // Merge late-supplied references (e.g., bossModel / vfx / eventBus from createVisualControllers)
    existing.mergeContext?.(ctx);
    if (ctx && typeof ctx === 'object') {
      ctx._waferJudgmentCtrl = existing;
    }
    return existing;
  }

  const mountParent = ctx.rootGroup || ctx.scene || null;
  let vfxLib = ctx.vfx || null;
  let boundBossModel = ctx.bossModel || null;

  const root = new THREE.Group();
  root.name = 'p2_wafer_judgment_vfx';
  root.visible = true;
  if (mountParent) mountParent.add(root);

  const MAX_SPIRES = 18;
  const MAX_SHARDS = 36;

  // --- Pre-allocated Scratch Math Objects (ZERO per-frame GC allocations!) ---
  const _mat4 = new THREE.Matrix4();
  const _pos = new THREE.Vector3();
  const _quat = new THREE.Quaternion();
  const _euler = new THREE.Euler();
  const _scale = new THREE.Vector3();

  // 1. Twin Photolithography Laser X-Sightlines (2 meshes)
  const trenchLen = WAFER_JUDGMENT_TUNING.armBackLen + WAFER_JUDGMENT_TUNING.armFrontLen;
  const sightlineGeo = new THREE.PlaneGeometry(1.9, trenchLen);
  sightlineGeo.rotateX(-Math.PI / 2);
  const sightlineMatA = createSightlineMaterial(THREE);
  const sightlineMatB = createSightlineMaterial(THREE);
  const sightlineA = new THREE.Mesh(sightlineGeo, sightlineMatA);
  const sightlineB = new THREE.Mesh(sightlineGeo, sightlineMatB);
  sightlineA.position.y = 0.055;
  sightlineB.position.y = 0.06;
  sightlineA.visible = false;
  sightlineB.visible = false;
  root.add(sightlineA, sightlineB);

  // 2. Molten Silicon Lithography Floor X-Fissure Trenches (2 meshes)
  const trenchGeo = new THREE.PlaneGeometry(2.65, trenchLen);
  trenchGeo.rotateX(-Math.PI / 2);
  const trenchMatA = createFissureTrenchMaterial(THREE);
  const trenchMatB = createFissureTrenchMaterial(THREE);
  const trenchA = new THREE.Mesh(trenchGeo, trenchMatA);
  const trenchB = new THREE.Mesh(trenchGeo, trenchMatB);
  trenchA.position.y = 0.032;
  trenchB.position.y = 0.038;
  trenchA.visible = false;
  trenchB.visible = false;
  root.add(trenchA, trenchB);

  // 3. Swept Twin Diagonal Crescent Slash Ribbons (2 meshes)
  const crescentGeo = buildCrescentArcGeometry(THREE, 1.3, 6.9, 2.55, 36);
  const slash1Mat = createSlashCrescentMaterial(THREE);
  const slash2Mat = createSlashCrescentMaterial(THREE);
  slash2Mat.uniforms.uTint.value.setHex(0xffc845);
  const slash1Mesh = new THREE.Mesh(crescentGeo, slash1Mat);
  const slash2Mesh = new THREE.Mesh(crescentGeo, slash2Mat);
  slash1Mesh.visible = false;
  slash2Mesh.visible = false;
  root.add(slash1Mesh, slash2Mesh);

  // 4. Photolithography Crux X-Star & Caldera Warning Floor Seal + Split Wafer Halo (2 meshes)
  const sealGeo = new THREE.PlaneGeometry(2, 2);
  sealGeo.rotateX(-Math.PI / 2);
  const cruxSealMat = createCruxSealMaterial(THREE);
  const cruxSeal = new THREE.Mesh(sealGeo, cruxSealMat);
  cruxSeal.position.y = 0.075;
  cruxSeal.visible = false;
  root.add(cruxSeal);

  const waferDiscGeo = new THREE.CircleGeometry(0.84, 32);
  const splitHaloMat = createWaferIridescentMaterial(THREE);
  const splitHalo = new THREE.Mesh(waferDiscGeo, splitHaloMat);
  splitHalo.visible = false;
  root.add(splitHalo);

  // 5. Volcanic Silicon Crystal Spires — SINGLE InstancedMesh (1 draw call for all spires!)
  const spireGeo = buildJaggedSpireGeometry(THREE);
  const spireMat = createVolcanicSpireMaterial(THREE);
  const spireInst = new THREE.InstancedMesh(spireGeo, spireMat, MAX_SPIRES);
  spireInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  spireInst.frustumCulled = false;
  spireInst.visible = false;
  root.add(spireInst);

  // 6. Central Caldera Helical Geyser Column (sculpted hourglass vortex funnel — sleek & matches hitbox!)
  const calderaGeo = new THREE.CylinderGeometry(1.42, 0.72, 9.4, 24, 6, true);
  calderaGeo.translate(0, 4.7, 0);
  {
    const cp = calderaGeo.attributes.position;
    for (let i = 0; i < cp.count; i++) {
      const x = cp.getX(i);
      const y = cp.getY(i);
      const z = cp.getZ(i);
      const ny = y / 9.4;
      // Sleek pinched high-pressure throat at y=0.22 flaring into a dramatic crown at top
      const pinch = 0.74 + 0.26 * Math.cos((ny - 0.18) * Math.PI * 1.15) + ny * ny * 0.42;
      cp.setXYZ(i, x * pinch, y, z * pinch);
    }
    calderaGeo.computeVertexNormals();
  }
  const calderaMat = createCalderaColumnMaterial(THREE);
  const calderaMesh = new THREE.Mesh(calderaGeo, calderaMat);
  calderaMesh.visible = false;
  root.add(calderaMesh);

  // 7. Spinning Golden Silicon Wafer Shards Fountain — SINGLE InstancedMesh (1 draw call!)
  const shardGeo = new THREE.OctahedronGeometry(0.28, 0);
  shardGeo.scale(1.6, 0.14, 1.1);
  const shardMat = new THREE.MeshBasicMaterial({
    color: 0xffd86b,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const shardInst = new THREE.InstancedMesh(shardGeo, shardMat, MAX_SHARDS);
  shardInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  shardInst.frustumCulled = false;
  shardInst.visible = false;
  root.add(shardInst);

  // 8. Twin EUV Photolithography Conduit Lasers (anchor to @22 halberdTip/halberdLTip -> Floor Crux!)
  const beamGeo = new THREE.CylinderGeometry(0.055, 0.14, 1.0, 8, 1, true);
  beamGeo.translate(0, 0.5, 0);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffdf6b,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const conduitR = new THREE.Mesh(beamGeo, beamMat);
  const conduitL = new THREE.Mesh(beamGeo, beamMat);
  conduitR.visible = false;
  conduitL.visible = false;
  root.add(conduitR, conduitL);

  const _tipR = new THREE.Vector3();
  const _tipL = new THREE.Vector3();
  const _cruxVec = new THREE.Vector3();
  const _dirVec = new THREE.Vector3();
  const _upAxis = new THREE.Vector3(0, 1, 0);
  const _warm = new THREE.Color(0xfff0a8);
  const _gold = new THREE.Color(0xffd058);

  // 9. Dynamic Molten Crux Rim-Light (illuminates Mercer's 6 wings from below!)
  const cruxLight = new THREE.PointLight(0xffb838, 0, 24, 1.5);
  cruxLight.position.set(0, 1.6, 0);
  root.add(cruxLight);

  // --- Internal VFX State Machine (persists fissures cleanly even after boss recovery!) ---
  const fx = {
    time: 0,
    phase: 'idle',
    geom: null,
    overclock: 0,
    windupProg: 0,
    releaseFlash: 0,
    slash1Age: -1,
    slash2Age: -1,
    fissureAge: -1,
    cruxBurst: 0,
    calderaAge: -1,
    calderaDone: false,
    calderaRadius: WAFER_JUDGMENT_TUNING.calderaRadius,
    wingBlend: 0,
    twinBlend: 0,
    emberTimer: 0,
    lastSeenAttackObj: null,
    lastSyncedStage: null,
    lastSyncedSlash2: false,
    spires: [],
    shards: Array.from({ length: MAX_SHARDS }, (_, i) => ({
      active: false,
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      rx: 0,
      ry: 0,
      rz: 0,
      vrx: 4 + (i % 5) * 2.2,
      vry: 6 + (i % 7) * 1.8,
      scale: 0.7 + (i % 4) * 0.25,
      age: 0,
      life: 1.35,
    })),
    lastBossModel: null,
  };

  function emitGpuParticles(cx, cz, count, color, speed = 7.5, y = 0.35) {
    if (!vfxLib?.particles?.spawnGlow) return;
    for (let i = 0; i < count; i++) {
      const ang = (i / Math.max(1, count)) * Math.PI * 2 + (fx.time * 3.1 + i * 0.37);
      const rSpd = speed * (0.45 + ((i * 19) % 10) * 0.08);
      vfxLib.particles.spawnGlow({
        x: cx + Math.cos(ang) * 0.35,
        y,
        z: cz + Math.sin(ang) * 0.35,
        vx: Math.cos(ang) * rSpd,
        vy: 3.0 + ((i * 13) % 10) * 0.75,
        vz: Math.sin(ang) * rSpd,
        color,
        colorEnd: 0xff5a1f,
        size: 0.24,
        sizeEnd: 0.03,
        life: 0.42 + ((i * 7) % 10) * 0.04,
        style: i % 3 === 0 ? 2 : 1, // HEX / SPARK
        stretch: i % 3 === 0 ? 0.0 : 0.85,
        intensity: 2.8,
        gravity: -11.5,
      });
    }
  }

  function triggerShardFountain(cx, cz, power = 1.0) {
    for (let i = 0; i < MAX_SHARDS; i++) {
      const sh = fx.shards[i];
      const ang = (i / MAX_SHARDS) * Math.PI * 2 + (i % 3) * 0.23;
      const spd = (3.5 + (i % 7) * 1.45) * power;
      sh.active = true;
      sh.x = cx + Math.cos(ang) * 0.4;
      sh.y = 0.4 + (i % 4) * 0.25;
      sh.z = cz + Math.sin(ang) * 0.4;
      sh.vx = Math.cos(ang) * spd;
      sh.vy = (7.2 + (i % 6) * 2.1) * power;
      sh.vz = Math.sin(ang) * spd;
      sh.rx = ang;
      sh.ry = i * 0.5;
      sh.rz = 0;
      sh.age = 0;
      sh.life = 1.15 + (i % 5) * 0.14;
    }
    shardInst.visible = true;
  }

  function applyModelHooks(bossModel, wingBlend, twinBlend, overclock, isRecovering) {
    if (!bossModel) return;
    fx.lastBossModel = bossModel;
    if (typeof bossModel.setWingFormation === 'function') {
      bossModel.setWingFormation(wingBlend > 0.02 ? 'x_flare' : 'normal', wingBlend);
    }
    if (typeof bossModel.setTwinHalberd === 'function') {
      bossModel.setTwinHalberd(twinBlend > 0.05, twinBlend);
    }
    if (typeof bossModel.setHalberdGlow === 'function') {
      const hex = overclock > 0.45 ? 0xffd24c : 0x4cff1a;
      bossModel.setHalberdGlow(0.4 + twinBlend * (1.8 + overclock * 1.3), hex);
    }
    if (typeof bossModel.setFanSpeed === 'function') {
      bossModel.setFanSpeed(1.5 + wingBlend * (3.8 + overclock * 2.5));
    }
    if (typeof bossModel.setCoreCharge === 'function') {
      bossModel.setCoreCharge(wingBlend * (0.85 + overclock * 0.6));
    }
    if (typeof bossModel.setOverheat === 'function') {
      bossModel.setOverheat(isRecovering ? 1.1 : overclock * 0.75);
    }
    if (typeof bossModel.setTelegraph === 'function') {
      bossModel.setTelegraph((fx.flashShown || 0) * 1.0, 0xffd24c);
    }
  }

  function handleVfxEvent(kind, payload = {}) {
    if (kind === 'p2_wafer_judgment:windup') {
      fx.phase = 'windup';
      fx.geom = payload.geom || null;
      fx.overclock = 0;
      fx.windupProg = 0;
      fx.releaseFlash = 0;
      fx.slash1Age = -1;
      fx.slash2Age = -1;
      fx.fissureAge = -1;
      fx.calderaAge = -1;
      calderaMesh.visible = false;
      fx.cruxBurst = 0;
      fx.spires = [];
      fx.sightAOn = true;
      fx.sightBOn = true;
      fx.haloOn = true;
      fx.sealOn = true;
      fx.sealShown = 0;
      trenchA.visible = false;
      trenchB.visible = false;
      spireInst.visible = false;
      fx.trenchOut = false;
      fx.trenchShown = 1;
      cruxSeal.visible = true;
    } else if (kind === 'p2_wafer_judgment:windup_tick') {
      if (payload.geom) fx.geom = payload.geom;
      fx.windupProg = payload.progress ?? fx.windupProg;
      fx.overclock = payload.overclockRatio ?? fx.overclock;
    } else if (kind === 'p2_wafer_judgment:release_glint' || kind === 'p2_wafer_judgment:slash2_glint') {
      fx.releaseFlash = 1.0;
      if (payload.geom) fx.geom = payload.geom;
    } else if (kind === 'p2_wafer_judgment:slash1') {
      if (fx.phase === 'slash1' || fx.phase === 'slash2_fissures') return; // this cut is already drawn
      fx.phase = 'slash1';
      fx.geom = payload.geom || fx.geom;
      fx.overclock = payload.overclockRatio ?? fx.overclock;
      fx.slash1Age = 0;
      slash1Mesh.visible = true;
      trenchA.visible = true;
      fx.trenchOut = false;
      fx.trenchShown = 1;
      fx.sightAOn = false;
      if (fx.geom) {
        emitGpuParticles(fx.geom.cruxX, fx.geom.cruxZ, 18, 0x4cff1a, 7.2, 0.6);
      }
    } else if (kind === 'p2_wafer_judgment:slash2_crux') {
      if (fx.phase === 'slash2_fissures') return; // this cut is already drawn
      fx.phase = 'slash2_fissures';
      fx.geom = payload.geom || fx.geom;
      fx.overclock = payload.overclockRatio ?? fx.overclock;
      fx.slash2Age = 0;
      fx.fissureAge = 0;
      fx.cruxBurst = 1.0;
      fx.calderaAge = -1;
      fx.calderaDone = false;
      fx.spires = Array.isArray(payload.spires) ? payload.spires : [];
      fx.calderaRadius = payload.calderaRadius || WAFER_JUDGMENT_TUNING.calderaRadius;
      slash2Mesh.visible = true;
      trenchB.visible = true;
      fx.sightAOn = false;
      fx.sightBOn = false;
      fx.sealOn = true;
      cruxSeal.visible = true;
      spireInst.visible = fx.spires.length > 0;
      if (fx.geom) {
        triggerShardFountain(fx.geom.cruxX, fx.geom.cruxZ, 0.78);
        emitGpuParticles(fx.geom.cruxX, fx.geom.cruxZ, 30, 0xffd24c, 9.5, 0.8);
        if (typeof vfxLib?.spawnShockwave === 'function') {
          vfxLib.spawnShockwave({
            pos: { x: fx.geom.cruxX, y: 0.12, z: fx.geom.cruxZ },
            endRadius: 6.2,
            duration: 0.42,
            color: 0xffc845,
          });
        }
        if (typeof vfxLib?.spawnDecal === 'function') {
          vfxLib.spawnDecal({
            pos: { x: fx.geom.cruxX, y: 0.02, z: fx.geom.cruxZ },
            type: 'scorch',
            radius: 3.4,
            color: 0xff6b1a,
          });
        }
      }
    } else if (kind === 'p2_wafer_judgment:recovery') {
      fx.haloOn = false;
    } else if (kind === 'p2_wafer_judgment:cancel') {
      fx.phase = 'idle';
      fx.sightAOn = false;
      fx.sightBOn = false;
      fx.haloOn = false;
      if (fx.fissureAge < 0) fx.sealOn = false;
      fx.wingBlend = 0;
      fx.twinBlend = 0;
      applyModelHooks(fx.lastBossModel, 0, 0, 0, false);
    }
  }

  let unsubVfx = null;
  function attachEventBus(bus) {
    if (!unsubVfx && bus && typeof bus.on === 'function') {
      unsubVfx = bus.on('fx:vfx:burst', (ev) => {
        if (ev && typeof ev.kind === 'string' && ev.kind.startsWith('p2_wafer_judgment:')) {
          handleVfxEvent(ev.kind, ev.meta || ev);
        }
      });
    }
  }
  attachEventBus(ctx.eventBus);

  function mergeContext(nextCtx = {}) {
    if (nextCtx.vfx && !vfxLib) vfxLib = nextCtx.vfx;
    if (nextCtx.bossModel && !boundBossModel) boundBossModel = nextCtx.bossModel;
    if (nextCtx.eventBus) attachEventBus(nextCtx.eventBus);
  }

  /**
   * Direct simState auto-sync: guarantees ALL bespoke GLSL visuals trigger cleanly
   * inside VFXManager.update(dt, camera, simState) even when EventBus wasn't passed to ctx!
   */
  function syncFromSimState(simState) {
    if (!simState) return;

    // Suppress generic VFXManager orb fallback on our custom volcanic spires & caldera!
    if (Array.isArray(simState.hazards) && typeof ctx.markEntityHandled === 'function') {
      for (let i = 0; i < simState.hazards.length; i++) {
        const hz = simState.hazards[i];
        if (hz?.id && (hz.kind === 'wafer_fissure_spire' || hz.kind === 'wafer_caldera_geyser')) {
          ctx.markEntityHandled(hz.id);
        }
      }
    }

    const atk = simState.boss?.activeAttack;
    if (!atk || atk.attackId !== 'p2_wafer_judgment') {
      if (fx.lastSeenAttackObj) {
        fx.lastSeenAttackObj = null;
        fx.lastSyncedStage = null;
        fx.lastSyncedSlash2 = false;
        fx.haloOn = false;
        fx.sightAOn = false;
        fx.sightBOn = false;
        if (fx.fissureAge < 0) {
          // Broken off before the second cut: that is what starts the floor cooling, so nothing would ever clear it.
          fx.trenchOut = true;
          fx.sealOn = false;
          fx.phase = 'idle';
        }
      }
      return;
    }

    // The live state of the cast sits in the boss-controller. It is also what tells two casts apart:
    // `atk` is a new object in every frame, comparing it restarted slash and sparks sixty times a second.
    const live = atk.custom || simState.simState?.bossController?.attackContext?.custom || null;
    const custom = live || {};
    const stage = atk.stage || 'WINDUP';

    if (fx.lastSeenAttackObj !== (live || atk.attackId)) {
      fx.lastSeenAttackObj = live || atk.attackId;
      fx.lastSyncedStage = null;
      fx.lastSyncedSlash2 = false;
    }

    if (custom.geom) fx.geom = custom.geom;
    if (typeof custom.overclockRatio === 'number') fx.overclock = custom.overclockRatio;

    if ((stage === 'WINDUP' || stage === 'WINDUP_HOLD') && fx.lastSyncedStage !== 'WINDUP') {
      fx.lastSyncedStage = 'WINDUP';
      handleVfxEvent('p2_wafer_judgment:windup', { geom: custom.geom || computeCrossGeometry(simState.boss.x, simState.boss.z, simState.boss.yaw) });
    }
    if (stage === 'WINDUP' || stage === 'WINDUP_HOLD') {
      fx.windupProg = clamp((atk.stageElapsed ?? custom.windupElapsed ?? 0) / WAFER_JUDGMENT_TUNING.windupSec, 0, 1);
      if (custom.releaseFlashEmitted && fx.releaseFlash < 0.05) {
        fx.releaseFlash = 0.85;
      }
    }
    if (stage === 'ACTIVE' && fx.lastSyncedStage !== 'ACTIVE') {
      fx.lastSyncedStage = 'ACTIVE';
      handleVfxEvent('p2_wafer_judgment:slash1', {
        geom: custom.geom || fx.geom,
        overclockRatio: custom.overclockRatio ?? fx.overclock,
      });
    }
    if (stage === 'ACTIVE' && custom.slash2Done && !fx.lastSyncedSlash2) {
      fx.lastSyncedSlash2 = true;
      handleVfxEvent('p2_wafer_judgment:slash2_crux', {
        geom: custom.geom || fx.geom,
        overclockRatio: custom.overclockRatio ?? fx.overclock,
        spires: custom.fissureInfo?.spires || [],
        calderaRadius: custom.fissureInfo?.calderaRadius || WAFER_JUDGMENT_TUNING.calderaRadius,
      });
    }
    if (stage === 'RECOVERY' && fx.lastSyncedStage !== 'RECOVERY') {
      fx.lastSyncedStage = 'RECOVERY';
      handleVfxEvent('p2_wafer_judgment:recovery', { geom: custom.geom || fx.geom });
    }
  }

  let _lastUpdateTick = -1;

  function update(dt, state = {}) {
    // Support both (dt, state) and (state, dt) caller conventions safely
    if (dt && typeof dt === 'object') {
      const tmp = dt;
      dt = typeof state === 'number' ? state : 0.016;
      state = tmp;
    }
    // Deduplicate double-updates on the exact same sim tick when both VFXManager & P2Registry tick us
    const tickId = state?.tickCount ?? state?.tick ?? state?.simTick;
    if (typeof tickId === 'number' && tickId > 0) {
      if (tickId === _lastUpdateTick) return;
      _lastUpdateTick = tickId;
    }

    const step = clamp(dt || 0.016, 0, 0.05);
    fx.time += step;
    fx.releaseFlash = Math.max(0, fx.releaseFlash - step * 6.5);
    fx.cruxBurst = Math.max(0, fx.cruxBurst - step * 3.4);
    // What is drawn climbs over about five pictures and falls with the value above it
    const up = 1 - Math.exp(-step * 18);
    fx.flashShown = fx.releaseFlash > (fx.flashShown || 0) ? (fx.flashShown || 0) + (fx.releaseFlash - (fx.flashShown || 0)) * up : fx.releaseFlash;
    fx.burstShown = fx.cruxBurst > (fx.burstShown || 0) ? (fx.burstShown || 0) + (fx.cruxBurst - (fx.burstShown || 0)) * up : fx.cruxBurst;

    syncFromSimState(state);

    const boss = state?.boss || ctx.boss || null;
    const bossModel = state?.bossModel || boundBossModel || ctx.bossModel || fx.lastBossModel || null;
    const isThisAttack = boss?.activeAttack?.attackId === 'p2_wafer_judgment';
    const isRecovering = isThisAttack && boss.activeAttack.stage === 'RECOVERY';

    // Drive @22 Silicon Seraph wing X-flare, twin halberd & radiator glow smoothly
    const targetWing =
      isThisAttack && (boss.activeAttack.stage === 'WINDUP' || boss.activeAttack.stage === 'WINDUP_HOLD' || boss.activeAttack.stage === 'ACTIVE') ? 1.0 : 0.0;
    const targetTwin = isThisAttack && !isRecovering ? 1.0 : 0.0;
    const blendRate = targetWing > fx.wingBlend ? 8.5 : 4.5;
    fx.wingBlend = lerp(fx.wingBlend, targetWing, clamp(step * blendRate, 0, 1));
    fx.twinBlend = lerp(fx.twinBlend, targetTwin, clamp(step * 9.0, 0, 1));
    if (bossModel && (isThisAttack || fx.wingBlend > 0.01 || fx.twinBlend > 0.01)) {
      applyModelHooks(bossModel, fx.wingBlend, fx.twinBlend, fx.overclock, isRecovering);
    }

    const g = fx.geom;

    // --- 1. Windup Sightlines & Photolithography Split Halo ---
    const rampSight = (now, on) => clamp((now || 0) + (on ? step * 7 : -step * 6), 0, 1);
    fx.sightAShown = rampSight(fx.sightAShown, fx.sightAOn);
    fx.sightBShown = rampSight(fx.sightBShown, fx.sightBOn);
    fx.haloShown = rampSight(fx.haloShown, fx.haloOn);
    sightlineA.visible = fx.sightAShown > 0.004;
    sightlineB.visible = fx.sightBShown > 0.004;
    splitHalo.visible = fx.haloShown > 0.004;
    if (g && (sightlineA.visible || sightlineB.visible)) {
      sightlineA.position.set(g.armACenterX, 0.055, g.armACenterZ);
      sightlineA.rotation.y = g.yawA;
      sightlineMatA.uniforms.uTime.value = fx.time;
      sightlineMatA.uniforms.uFocus.value = clamp(fx.windupProg + fx.overclock * 0.35, 0, 1);
      sightlineMatA.uniforms.uFlash.value = fx.flashShown;
      sightlineMatA.uniforms.uOverclock.value = fx.overclock;
      sightlineMatA.uniforms.uOpacity.value = 0.88 * fx.sightAShown;

      sightlineB.position.set(g.armBCenterX, 0.06, g.armBCenterZ);
      sightlineB.rotation.y = g.yawB;
      sightlineMatB.uniforms.uTime.value = fx.time;
      sightlineMatB.uniforms.uFocus.value = clamp(fx.windupProg * 0.85 + fx.overclock * 0.35, 0, 1);
      sightlineMatB.uniforms.uFlash.value = fx.flashShown;
      sightlineMatB.uniforms.uOverclock.value = fx.overclock;
      sightlineMatB.uniforms.uOpacity.value = 0.80 * fx.sightBShown;
    }

    if (splitHalo.visible && boss) {
      const bFx = Math.sin(boss.yaw || 0);
      const bFz = Math.cos(boss.yaw || 0);
      const bRx = Math.cos(boss.yaw || 0);
      const bRz = -Math.sin(boss.yaw || 0);
      // Frame Mercer's silver hair & 6 wings from just behind his dorsal core (never obscuring torso!)
      splitHalo.position.set(boss.x - bFx * 0.48, (boss.y || 0.6) + 2.45, boss.z - bFz * 0.48);
      splitHalo.rotation.set(0.18, boss.yaw, fx.time * (5.5 + fx.overclock * 9.0));
      const sScale = 0.85;
      splitHalo.scale.setScalar(sScale);
      splitHaloMat.uniforms.uTime.value = fx.time;
      splitHaloMat.uniforms.uOverclock.value = 0; // brighter than this and the disc turns into a white ball behind his head
      splitHaloMat.uniforms.uOpacity.value = 0.55 * fx.haloShown;

      // Project twin EUV Photolithography Conduit Beams from @22 halberd tips down to the Floor Crux!
      if (g) {
        const anchors = bossModel?.anchors || bossModel?.sockets || null;
        let usedR = false;
        if (anchors?.halberdTip?.getWorldPosition) {
          anchors.halberdTip.updateWorldMatrix?.(true, false);
          anchors.halberdTip.getWorldPosition(_tipR);
          const dR = Math.hypot(_tipR.x - boss.x, _tipR.z - boss.z);
          if (Number.isFinite(dR) && dR < 4.5 && _tipR.y > 0.5) usedR = true;
        }
        if (!usedR) {
          _tipR.set(boss.x + bRx * 1.15 + bFx * 0.45, (boss.y || 0.6) + 2.95, boss.z + bRz * 1.15 + bFz * 0.45);
        }

        let usedL = false;
        if (anchors?.halberdLTip?.getWorldPosition) {
          anchors.halberdLTip.updateWorldMatrix?.(true, false);
          anchors.halberdLTip.getWorldPosition(_tipL);
          const dL = Math.hypot(_tipL.x - boss.x, _tipL.z - boss.z);
          if (Number.isFinite(dL) && dL < 4.5 && _tipL.y > 0.5) usedL = true;
        }
        if (!usedL) {
          _tipL.set(boss.x - bRx * 1.15 + bFx * 0.45, (boss.y || 0.6) + 2.95, boss.z - bRz * 1.15 + bFz * 0.45);
        }

        _cruxVec.set(g.cruxX, 0.08, g.cruxZ);

        // Orient R conduit
        _dirVec.subVectors(_cruxVec, _tipR);
        const lenR = Math.max(0.1, _dirVec.length());
        conduitR.position.copy(_tipR);
        conduitR.quaternion.setFromUnitVectors(_upAxis, _dirVec.normalize());
        conduitR.scale.set(0.70 + fx.overclock * 0.65 + (fx.flashShown || 0) * 0.5, lenR, 0.70 + fx.overclock * 0.65 + (fx.flashShown || 0) * 0.5);
        conduitR.visible = true;

        // Orient L conduit
        _dirVec.subVectors(_cruxVec, _tipL);
        const lenL = Math.max(0.1, _dirVec.length());
        conduitL.position.copy(_tipL);
        conduitL.quaternion.setFromUnitVectors(_upAxis, _dirVec.normalize());
        conduitL.scale.set(0.70 + fx.overclock * 0.65 + (fx.flashShown || 0) * 0.5, lenL, 0.70 + fx.overclock * 0.65 + (fx.flashShown || 0) * 0.5);
        conduitL.visible = true;

        beamMat.opacity = clamp(0.28 + fx.windupProg * 0.35 + fx.flashShown * 0.2, 0, 0.8) * fx.haloShown;
        beamMat.color.setHex(0x4cff5a).lerp(_warm, clamp(Math.max((fx.overclock - 0.35) * 5, fx.flashShown), 0, 1));
      }
    } else if (conduitR.visible || conduitL.visible) {
      conduitR.visible = false;
      conduitL.visible = false;
    }

    // --- 2. Swept Diagonal Crescent Slash Ribbons ---
    if (fx.slash1Age >= 0 && g) {
      fx.slash1Age += step;
      const p = fx.slash1Age / 0.28;
      if (p >= 1) {
        fx.slash1Age = -1;
        slash1Mesh.visible = false;
      } else {
        slash1Mesh.position.set(g.bossX, (boss?.y ?? 0.6) + 1.55, g.bossZ);
        slash1Mesh.rotation.set(0.28, g.yaw + 0.25, -0.44);
        slash1Mat.uniforms.uTime.value = fx.time;
        slash1Mat.uniforms.uProgress.value = clamp(p * 1.15, 0, 1);
        slash1Mat.uniforms.uOverclock.value = fx.overclock;
        slash1Mat.uniforms.uOpacity.value = (1.0 - smoothstep(0.55, 1.0, p)) * 0.98;
      }
    }

    if (fx.slash2Age >= 0 && g) {
      fx.slash2Age += step;
      const p = fx.slash2Age / 0.30;
      if (p >= 1) {
        fx.slash2Age = -1;
        slash2Mesh.visible = false;
      } else {
        slash2Mesh.position.set(g.bossX, (boss?.y ?? 0.6) + 1.55, g.bossZ);
        slash2Mesh.rotation.set(0.28, g.yaw - 0.25, 0.44);
        slash2Mat.uniforms.uTime.value = fx.time;
        slash2Mat.uniforms.uProgress.value = clamp(p * 1.15, 0, 1);
        slash2Mat.uniforms.uOverclock.value = fx.overclock;
        slash2Mat.uniforms.uOpacity.value = (1.0 - smoothstep(0.55, 1.0, p)) * 1.0;
      }
    }

    // --- 3. Molten Lithography Floor X-Trenches + Crux Seal + Volcanic Spires + Caldera ---
    const T = WAFER_JUDGMENT_TUNING;
    if (fx.trenchOut) {
      fx.trenchShown = Math.max(0, (fx.trenchShown ?? 1) - step * 4);
      if (fx.trenchShown <= 0) {
        fx.trenchOut = false;
        trenchA.visible = false;
        trenchB.visible = false;
      }
    }
    if (g && (trenchA.visible || trenchB.visible || cruxSeal.visible)) {
      const fAge = fx.fissureAge >= 0 ? (fx.fissureAge += step) : -1;
      const carveA = fx.slash1Age >= 0 ? clamp(fx.slash1Age / 0.14, 0, 1) : 1.0;
      const carveB = fAge >= 0 ? clamp(fAge / 0.14, 0, 1) : 0.0;

      const pressure = fAge >= 0 ? clamp(fAge / T.fissurePressurizeSec, 0, 1) : 0.28;
      const waveSpan = T.fissureWaveStepSec * 4.2;
      const waveNorm =
        fAge >= T.fissurePressurizeSec ? (fAge - T.fissurePressurizeSec) / waveSpan : -1;
      const coolStart = T.calderaEruptSec + 0.35;
      const cool = fAge > coolStart ? clamp((fAge - coolStart) / T.scarFadeDurationSec, 0, 1) : 0;

      // Update Crux Photolithography Seal & Caldera Warning Ring
      if (cruxSeal.visible) {
        const calderaCharge = fAge >= 0 ? clamp(fAge / T.calderaEruptSec, 0, 1) : fx.windupProg * 0.4;
        const sealR = fAge >= 0 ? lerp(2.3, fx.calderaRadius, smoothstep(0, 0.16, fAge)) : 2.3;
        cruxSeal.position.set(g.cruxX, 0.075, g.cruxZ);
        cruxSeal.rotation.y = g.yaw;
        cruxSeal.scale.set(sealR, 1, sealR);
        cruxSealMat.uniforms.uTime.value = fx.time;
        cruxSealMat.uniforms.uCharge.value = calderaCharge;
        cruxSealMat.uniforms.uBurst.value = Math.max(fx.burstShown, fx.flashShown * 0.7);
        cruxSealMat.uniforms.uOverclock.value = fx.overclock;
        fx.sealShown = clamp((fx.sealShown || 0) + (fx.sealOn ? step * 6 : -step * 5), 0, 1);
        cruxSealMat.uniforms.uOpacity.value = (fAge >= 0 ? lerp(0.72, 1, clamp(fAge / 0.12, 0, 1)) * (1.0 - smoothstep(0.05, 0.45, cool)) : 0.72) * fx.sealShown;
        if (!fx.sealOn && fx.sealShown <= 0.004) cruxSeal.visible = false;
      }

      if (trenchA.visible || trenchB.visible) {
        trenchA.position.set(g.armACenterX, 0.032, g.armACenterZ);
        trenchA.rotation.y = g.yawA;
        trenchB.position.set(g.armBCenterX, 0.038, g.armBCenterZ);
        trenchB.rotation.y = g.yawB;

        trenchMatA.uniforms.uTime.value = fx.time;
        trenchMatA.uniforms.uCarve.value = carveA;
        trenchMatA.uniforms.uPressure.value = pressure;
        trenchMatA.uniforms.uWaveDist.value = waveNorm;
        trenchMatA.uniforms.uCool.value = cool;
        trenchMatA.uniforms.uOverclock.value = fx.overclock;
        trenchMatA.uniforms.uOpacity.value = (1.0 - cool) * (fx.trenchShown ?? 1);

        trenchMatB.uniforms.uTime.value = fx.time;
        trenchMatB.uniforms.uCarve.value = carveB;
        trenchMatB.uniforms.uPressure.value = pressure;
        trenchMatB.uniforms.uWaveDist.value = waveNorm;
        trenchMatB.uniforms.uCool.value = cool;
        trenchMatB.uniforms.uOverclock.value = fx.overclock;
        trenchMatB.uniforms.uOpacity.value = fAge >= 0 ? (1.0 - cool) * (fx.trenchShown ?? 1) : 0;
      }

      // Rising molten pressurization embers along the glowing X-trenches!
      if (fAge >= 0 && fAge < T.calderaEruptSec + 0.2 && vfxLib?.particles?.spawnGlow) {
        fx.emberTimer += step;
        if (fx.emberTimer >= 0.045) {
          fx.emberTimer = 0;
          const idx = Math.floor(fx.time * 60) % Math.max(1, fx.spires.length || 4);
          const pt = fx.spires[idx] || { x: g.cruxX, z: g.cruxZ };
          vfxLib.particles.spawnGlow({
            x: pt.x + Math.sin(fx.time * 27) * 0.5,
            y: 0.15,
            z: pt.z + Math.cos(fx.time * 31) * 0.5,
            vx: Math.sin(fx.time * 13) * 0.8,
            vy: 3.4 + pressure * 3.8,
            vz: Math.cos(fx.time * 17) * 0.8,
            color: pressure > 0.7 ? 0xfff3c4 : 0xffa832,
            colorEnd: 0x4cff1a,
            size: 0.22,
            sizeEnd: 0.03,
            life: 0.55,
            style: 1,
            stretch: 0.7,
            intensity: 2.6,
            gravity: -2.0,
          });
        }
      }

      // Update Instanced Volcanic Silicon Spires along all 4 X-arms!
      if (fAge >= 0 && fx.spires.length > 0) {
        spireMat.uniforms.uTime.value = fx.time;
        spireMat.uniforms.uOverclock.value = fx.overclock;

        let anyVisible = false;
        const count = Math.min(fx.spires.length, MAX_SPIRES);
        for (let i = 0; i < MAX_SPIRES; i++) {
          if (i >= count) {
            _scale.set(0, 0, 0);
            _pos.set(0, -10, 0);
            _quat.identity();
            _mat4.compose(_pos, _quat, _scale);
            spireInst.setMatrixAt(i, _mat4);
            continue;
          }
          const sp = fx.spires[i];
          const dtSp = fAge - sp.delaySec;
          if (dtSp < -0.18 || dtSp > 1.25) {
            _scale.set(0, 0, 0);
            _pos.set(sp.x, -5, sp.z);
          } else {
            anyVisible = true;
            let hScale = 0;
            let rScale = sp.radius * 0.58;
            if (dtSp < 0) {
              const pre = (dtSp + 0.18) / 0.18;
              hScale = pre * 0.48;
              rScale *= 0.65 + pre * 0.35;
            } else if (dtSp < 0.11) {
              const up = smoothstep(0, 0.11, dtSp);
              hScale = lerp(0.48, sp.height, up);
              rScale *= 1.0 + Math.sin(up * Math.PI) * 0.28;
            } else {
              const down = clamp((dtSp - 0.11) / 1.14, 0, 1);
              hScale = sp.height * (1.0 - down * down);
              rScale *= 1.0 - down * 0.45;
            }
            const jitter = 0; // the 12-per-second shake read as flicker
            _pos.set(sp.x + jitter, -0.05, sp.z - jitter);
            _euler.set(0.06 * Math.sin(i * 2.1), i * 1.15, 0.06 * Math.cos(i * 1.7));
            _quat.setFromEuler(_euler);
            _scale.set(rScale, Math.max(0.001, hScale), rScale);
          }
          _mat4.compose(_pos, _quat, _scale);
          spireInst.setMatrixAt(i, _mat4);
        }
        spireInst.instanceMatrix.needsUpdate = true;
        spireInst.visible = anyVisible;
      }

      // Unexpected Finale: Delayed Central Caldera Helical Geyser!
      // Once per cast, as it hits once: without the mark it shot up again every 0.85 s until the floor was cold.
      if (fAge >= T.calderaEruptSec && !fx.calderaDone) {
        fx.calderaDone = true;
        fx.calderaAge = 0;
        fx.cruxBurst = 1.0;
        calderaMesh.visible = true;
        triggerShardFountain(g.cruxX, g.cruxZ, 1.28 + fx.overclock * 0.35);
        emitGpuParticles(g.cruxX, g.cruxZ, 42, 0xfff3c4, 11.5, 0.8);
        if (typeof vfxLib?.spawnShockwave === 'function') {
          vfxLib.spawnShockwave({
            pos: { x: g.cruxX, y: 0.14, z: g.cruxZ },
            endRadius: fx.calderaRadius * 2.3,
            duration: 0.55,
            color: 0xffd24c,
            dome: true,
          });
        }
      }

      if (fx.calderaAge >= 0) {
        fx.calderaAge += step;
        const cp = fx.calderaAge / 0.85;
        if (cp >= 1) {
          fx.calderaAge = -1;
          calderaMesh.visible = false;
        } else {
          const rise = smoothstep(0, 0.14, cp);
          const fade = 1.0 - smoothstep(0.32, 1.0, cp);
          const radScale = (fx.calderaRadius * 0.46) * (0.72 + rise * 0.38);
          calderaMesh.position.set(g.cruxX, 0.02, g.cruxZ);
          calderaMesh.scale.set(radScale, 0.2 + rise * (1.0 + fx.overclock * 0.22), radScale);
          calderaMat.uniforms.uTime.value = fx.time;
          calderaMat.uniforms.uIntensity.value = fade * rise;
          calderaMat.uniforms.uOverclock.value = fx.overclock;
        }
      }

      // Dynamic Crux PointLight illuminating Mercer's 6 wings & obsidian marble floor!
      let lightInt = 0;
      if (fx.slash1Age >= 0) lightInt = Math.max(lightInt, 4.8 * (1 - fx.slash1Age / 0.28));
      if (fx.slash2Age >= 0) lightInt = Math.max(lightInt, 8.2 * (1 - fx.slash2Age / 0.30));
      if (fAge >= 0 && fAge < T.calderaEruptSec + 0.85) {
        lightInt = Math.max(lightInt, (2.4 + pressure * 3.5) * (1 - cool));
      }
      if (fx.calderaAge >= 0) {
        lightInt = Math.max(lightInt, 10.5 * (1 - fx.calderaAge / 0.85));
      }
      // The light swells over about five pictures and fades over many; height and color glide with it
      const lit = cruxLight.intensity;
      const lightTo = Math.min(lightInt, 7.5);
      fx.calderaGlow = clamp((fx.calderaGlow || 0) + (fx.calderaAge >= 0 ? step * 5 : -step * 2), 0, 1);
      cruxLight.position.set(g.cruxX, 1.6 + 1.8 * fx.calderaGlow, g.cruxZ);
      cruxLight.intensity = lit + (lightTo - lit) * (1 - Math.exp(-step * (lightTo > lit ? 15 : 7)));
      cruxLight.color.setHex(0x4cff5a).lerp(_gold, Math.max(fx.calderaGlow, clamp((fx.overclock - 0.4) * 5, 0, 1)));

      // Hide cooled trenches cleanly once faded out
      if (cool >= 0.999) {
        trenchA.visible = false;
        trenchB.visible = false;
        cruxSeal.visible = false;
        spireInst.visible = false;
        fx.fissureAge = -1;
        fx.phase = 'idle';
      }
    } else if (cruxLight.intensity > 0.01) {
      cruxLight.intensity = Math.max(0, cruxLight.intensity - step * 12);
    }

    // --- 4. Spinning Golden Silicon Wafer Shards Fountain (1 InstancedMesh draw call!) ---
    if (shardInst.visible) {
      let alive = false;
      for (let i = 0; i < MAX_SHARDS; i++) {
        const sh = fx.shards[i];
        if (!sh.active) {
          _scale.set(0, 0, 0);
          _pos.set(0, -10, 0);
          _quat.identity();
          _mat4.compose(_pos, _quat, _scale);
          shardInst.setMatrixAt(i, _mat4);
          continue;
        }
        sh.age += step;
        if (sh.age >= sh.life) {
          sh.active = false;
          _scale.set(0, 0, 0);
          _pos.set(0, -10, 0);
          _quat.identity();
          _mat4.compose(_pos, _quat, _scale);
          shardInst.setMatrixAt(i, _mat4);
          continue;
        }
        alive = true;
        sh.vy -= 18.5 * step;
        sh.x += sh.vx * step;
        sh.y += sh.vy * step;
        sh.z += sh.vz * step;
        if (sh.y < 0.08) {
          sh.y = 0.08;
          sh.vy *= -0.38;
          sh.vx *= 0.72;
          sh.vz *= 0.72;
        }
        sh.rx += sh.vrx * step;
        sh.ry += sh.vry * step;
        const shrink = sh.scale * (1.0 - smoothstep(0.65, 1.0, sh.age / sh.life));
        _pos.set(sh.x, sh.y, sh.z);
        _euler.set(sh.rx, sh.ry, sh.rz);
        _quat.setFromEuler(_euler);
        _scale.setScalar(Math.max(0.001, shrink));
        _mat4.compose(_pos, _quat, _scale);
        shardInst.setMatrixAt(i, _mat4);
      }
      shardInst.instanceMatrix.needsUpdate = true;
      shardInst.visible = alive;
    }
  }

  let _disposed = false;
  function dispose() {
    if (_disposed) return;
    _disposed = true;
    if (sceneKey && _sceneVisualsMap.get(sceneKey) === ctrl) {
      _sceneVisualsMap.delete(sceneKey);
    }
    if (typeof unsubVfx === 'function') {
      unsubVfx();
      unsubVfx = null;
    }
    applyModelHooks(fx.lastBossModel, 0, 0, 0, false);
    if (root.parent) root.parent.remove(root);
    sightlineGeo.dispose();
    sightlineMatA.dispose();
    sightlineMatB.dispose();
    trenchGeo.dispose();
    trenchMatA.dispose();
    trenchMatB.dispose();
    crescentGeo.dispose();
    slash1Mat.dispose();
    slash2Mat.dispose();
    sealGeo.dispose();
    cruxSealMat.dispose();
    waferDiscGeo.dispose();
    splitHaloMat.dispose();
    spireGeo.dispose();
    spireMat.dispose();
    calderaGeo.dispose();
    calderaMat.dispose();
    shardGeo.dispose();
    shardMat.dispose();
    beamGeo.dispose();
    beamMat.dispose();
  }

  const ctrl = {
    root,
    handleEvent: handleVfxEvent,
    mergeContext,
    update,
    dispose,
  };
  if (sceneKey) {
    _sceneVisualsMap.set(sceneKey, ctrl);
  }
  if (ctx && typeof ctx === 'object') {
    ctx._waferJudgmentCtrl = ctrl;
  }
  return ctrl;
}

export function updateVisuals(THREE, ctx, simState, dt) {
  if (!ctx) return;
  if (!ctx._waferJudgmentCtrl && THREE) {
    createVisuals(THREE, ctx);
  }
  ctx._waferJudgmentCtrl?.update(dt, simState);
}

export function disposeVisuals(THREE, ctx) {
  if (ctx?._waferJudgmentCtrl) {
    ctx._waferJudgmentCtrl.dispose();
    ctx._waferJudgmentCtrl = null;
  }
}

export default attack;
