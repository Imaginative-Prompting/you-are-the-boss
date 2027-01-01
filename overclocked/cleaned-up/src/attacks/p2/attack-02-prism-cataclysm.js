/**
 * Phase 2 Attack #02 — RAY-TRACED PRISM CATACLYSM
 * Owner: Session 40 (@attacks2)
 * Canonical ID:   p2_prism_cataclysm
 * Canonical Slot: KEYNOTE_HOLD (slot3_hold — Hold Q / Hold X)
 *
 * PURE NATIVE ES MODULE (.js) — ZERO top-level Three.js or DOM imports!
 * Executes identically in headless Node.js 24 balance sims (notes/sim/balance-sim.mjs)
 * and 1920x1080 WebGL2 browsers via optional createVisuals(THREE, ctx) / updateVisuals(THREE, ctx, simState, dt).
 *
 * Visual Performance Budget:
 *   ONLY 9 Draw Calls & 6 ShaderMaterials TOTAL (fully InstancedMesh + InstancedBufferAttribute!)
 *   for 5 floating iridescent Verdant Prisms, 10 copper-busbar gyro-rings, 5 floor anchor hex-runes,
 *   11 multi-mode RGB-fringed volumetric beams, 11 persistent molten scorch trails, 6 anamorphic
 *   starburst flares, 1 overhead skylight Prism Aurora shaft, 140 crystal shatter shards & 28 steam plumes!
 *
 * Binding Specs Aligned:
 *  - notes/soulslike-combat-spec.md (@6: Multi-Beat / Anti-Heal envelope, 38-55/hit <=150 cap, 0.48-0.62s gaps)
 *  - notes/combat-controls-charter.md (@3: 6x2 Tap/Hold + Feint, Margit hold-delay, 6 canonical sim hooks)
 *  - notes/ceo-parody-bible.md (@9/@6: 100% trademark-clean Verdant Silicon / Prism Penthouse satire)
 *  - notes/art-direction-bible.md (@2: Dark Luxury Silicon Gothic, HDR selective bloom, copper busbars)
 *  - notes/audio-budget.md (@88/@92: p2_02_prism_beam, p2_02_prism_bounce, boss_telegraph_heavy, env_glass_shatter)
 *  - src/boss/model-p2.js (@22: hex_halo / x_flare / cocoon wing formations, chestCore anchor)
 */

import {
  DAMAGE_TYPE,
  HITBOX_SHAPE,
  TELEGRAPH_SHAPE,
  WORLD,
} from '../../contracts/constants.js';

// ---------------------------------------------------------------------------
// 1. TUNING & CONSTANTS (Synced 1:1 with notes/soulslike-combat-spec.md!)
// ---------------------------------------------------------------------------

export const ARENA_CONSTANTS = Object.freeze({
  ARENA_RADIUS: WORLD?.ARENA_RADIUS ?? 18.0,
  ARENA_WALL_RADIUS: WORLD?.ARENA_WALL_RADIUS ?? 17.6,
  PRISM_MAX_RADIUS: 15.6,
  PRISM_MIN_OUTER_RADIUS: 7.4,
  PRISM_HEIGHT: 2.15,
  EMITTER_HEIGHT: 2.25,
  BASE_HOVER_Y: WORLD?.BOSS_P2_HOVER_Y ?? 0.45,
  SKYLIGHT_HEIGHT: WORLD?.CEILING_HEIGHT ?? 14.0,
});

export const TUNING = Object.freeze({
  // Resources & anti-spam discipline (@6 Multi-Beat spec: Heat +20, meaningful CD)
  heatCost: 20,
  cooldownSec: 7.5,
  overclockGain: 14,
  ultGainOnHit: 10,
  ultGainOnRollCatch: 16,
  ultGainOnHealIntercept: 18,

  // Timing envelope (seconds @ 60Hz — strictly within @6 spec & spec-auditor.mjs bounds!)
  windupSec: 0.62,            // 0.00 -> 0.62s (within 0.48-0.65s Multi-Beat / Anti-Heal envelope)
  previewStartSec: 0.08,      // Hairline preview guides visible immediately for fair visual reading
  lockSnapAtSec: 0.44,        // Audible + visual copper gyro-ring snap-click
  glintLeadSec: 0.10,         // Mandatory 0.10s final specular glint cue before ignition
  lockBeforeActiveSec: 0.16,  // Tracking locks 0.16s pre-fire for fair dodging
  holdMinSec: 0.0,
  holdMaxSec: 0.46,           // Optional Margit hold-delay on Ray-Lock up to +0.46s

  // Active sub-timeline (relative to activeStart = windupEnd; activeSec = 1.56 <= 1.60 spec cap!)
  activeSec: 1.56,
  wave1EndActiveSec: 0.58,    // Wave 1 sequential cascade + steerable sweep (0.00 -> 0.58s)
  bounceStepSec: 0.05,        // +0.05s speed-of-light dramatized hop between consecutive prisms
  shiftEndActiveSec: 1.10,    // 0.52s Refract Shift gap (> 0.40s light-roll i-frames! Golden roll-catch!)
  wave2EndActiveSec: 1.38,    // Global Illumination Convergence active flash (1.10 -> 1.38s)
  shatterStartActiveSec: 1.34,// Staggered 5-prism overheat shatters (+0.04s apart -> 1.56s)
  shatterStepSec: 0.04,
  shatterDurationSec: 0.12,

  // Recovery & aftermath
  recoverySec: 0.86,          // Thermal Throttle steam-vent punish window (spec: 0.78-1.00s)
  cancelableRecoveryAt: 0.70,
  scorchAftermathSec: 3.5,    // Molten marble scorch lines cool cleanly post-attack

  // Kinematics & Boss steering
  windupTrackRateRad: 0.95,
  lockTrackRateRad: 0.35,
  baseSweepDegPerSec: 26.0,
  maxSweepDegPerSec: 38.0,
  sweepAccelDegPerSec2: 155.0,
  bossMoveSpeedMult: 0.18,
  recoveryMoveSpeedMult: 0.26,
  hoverHeightBonus: 1.25,

  // Hitbox geometry (meters)
  wave1BeamRadius: 0.46,
  wave2BeamRadius: 0.58,
  beamMaxHeight: 3.2,
  shatterRadius: 2.45,
  apexForwardDist: 3.7,

  // Damage, Poise & Guard-Stamina. Most beams used to pass overhead or stay behind while the picture swept on;
  // now every drawn beam hits, so each one weighs about half: a cast is worth what it was before.
  wave1Damage: 27,
  wave1PoiseDamage: 16,
  wave1GuardStaminaDmg: 28,
  wave2Damage: 27,
  wave2PoiseDamage: 18,
  wave2GuardStaminaDmg: 30,
  shatterDamage: 20,
  shatterPoiseDamage: 12,
  shatterGuardStaminaDmg: 22,
  maxTotalDamagePerCast: 146,

  // Counter-hit bonuses (@6 & @3)
  rollCatchWindowSec: 0.18,
  rollCatchMult: 1.25,
  healInterceptMult: 1.25,
  exhaustedPunishMult: 1.20,
  holdDelayMaxBonusMult: 1.6,

  // Boss Poise / Hyper-Armor
  hyperArmorChannel: 0.65,
  hyperArmorRecovery: 0.0,
  recoveryPoiseMult: 0.72,

  // Hitstop tiers (seconds)
  hitstopWave1: 0.065,
  hitstopWave2: 0.085,
  hitstopSpecial: 0.115,
});

const DEG2RAD = Math.PI / 180;
const TAU = Math.PI * 2;

// Track most recent active prismState so browser VFX can animate aftermath scorch & shards seamlessly
let _latestPrismState = null;

// ---------------------------------------------------------------------------
// 2. PURE MATH HELPERS (Zero allocations in hot paths)
// ---------------------------------------------------------------------------

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(edge0, edge1, x) {
  const denom = edge1 - edge0;
  if (Math.abs(denom) < 1e-6) return x >= edge1 ? 1 : 0;
  const t = clamp((x - edge0) / denom, 0, 1);
  return t * t * (3 - 2 * t);
}

function normalizeAngle(rad) {
  let a = rad % TAU;
  if (a > Math.PI) a -= TAU;
  if (a < -Math.PI) a += TAU;
  return a;
}

function clampToArenaXZ(x, z, maxR, out) {
  const distSq = x * x + z * z;
  const maxRSq = maxR * maxR;
  if (distSq > maxRSq && distSq > 1e-8) {
    const scale = maxR / Math.sqrt(distSq);
    out.x = x * scale;
    out.z = z * scale;
  } else {
    out.x = x;
    out.z = z;
  }
  return out;
}

export function pointToSegmentXZ(px, pz, ax, az, bx, bz, out = null) {
  const abx = bx - ax;
  const abz = bz - az;
  const lenSq = abx * abx + abz * abz;
  let t = 0;
  if (lenSq > 1e-8) {
    t = clamp(((px - ax) * abx + (pz - az) * abz) / lenSq, 0, 1);
  }
  const cx = ax + abx * t;
  const cz = az + abz * t;
  const dx = px - cx;
  const dz = pz - cz;
  const distSq = dx * dx + dz * dz;
  const dist = Math.sqrt(distSq);
  const nx = dist > 1e-6 ? dx / dist : -abz / (Math.sqrt(lenSq) || 1);
  const nz = dist > 1e-6 ? dz / dist : abx / (Math.sqrt(lenSq) || 1);
  if (out) {
    out.dist = dist;
    out.distSq = distSq;
    out.t = t;
    out.closestX = cx;
    out.closestZ = cz;
    out.normalX = nx;
    out.normalZ = nz;
    return out;
  }
  return { dist, distSq, t, closestX: cx, closestZ: cz, normalX: nx, normalZ: nz };
}

function rotateAroundXZ(x, z, cx, cz, cosA, sinA, out) {
  const rx = x - cx;
  const rz = z - cz;
  out.x = cx + rx * cosA - rz * sinA;
  out.z = cz + rx * sinA + rz * cosA;
  return out;
}

function isValidPrismState(obj) {
  return Boolean(
    obj &&
    typeof obj === 'object' &&
    Array.isArray(obj.prisms) &&
    obj.prisms.length >= 5 &&
    Array.isArray(obj.wave1Segments) &&
    Array.isArray(obj.wave2Segments) &&
    obj.bossPose
  );
}

// ---------------------------------------------------------------------------
// 3. CONSTELLATION & RAY-TRACE GEOMETRY BUILDER (Pure deterministic sim)
// ---------------------------------------------------------------------------

const WAVE1_CHAIN = Object.freeze([
  [-1, 0], // Master emitter beam: Mercer -> Apex Prism P0
  [0, 1],  // Bounce 1: P0 -> P1 (healer / front-right lane)
  [1, 2],  // Bounce 2: P1 -> P2 (long diagonal chord)
  [2, 3],  // Bounce 3: P2 -> P3 (wide cross-arena chord)
  [3, 4],  // Bounce 4: P3 -> P4 (flank cutoff chord)
  [4, 0],  // Bounce 5: P4 -> P0 (closes pentagram star loop!)
]);

const WAVE2_CONVERGENCE = Object.freeze([
  [1, 3], // Deep interior cross-beam A
  [2, 4], // Deep interior cross-beam B
  [0, 2], // Apex bisector left
  [0, 3], // Apex bisector right
  [1, 4], // Outer rim convergence chord
]);

function computeInitialConstellation(boss, target, arenaRadius) {
  const maxR = Math.min(ARENA_CONSTANTS.PRISM_MAX_RADIUS, (arenaRadius || ARENA_CONSTANTS.ARENA_RADIUS) - 2.0);
  const bx = boss?.x || 0;
  const bz = boss?.z || 0;
  const tx = target ? (target.x || 0) : bx + Math.sin(boss?.yaw || 0) * 8;
  const tz = target ? (target.z || 0) : bz + Math.cos(boss?.yaw || 0) * 8;

  const dxT = tx - bx;
  const dzT = tz - bz;
  const distToTarget = Math.hypot(dxT, dzT);
  const aimYaw = distToTarget > 0.25 ? Math.atan2(dxT, dzT) : (boss?.yaw || 0);
  const fwdX = Math.sin(aimYaw);
  const fwdZ = Math.cos(aimYaw);

  const pivotX = clamp(lerp(0, tx * 0.45, 0.4), -4.5, 4.5);
  const pivotZ = clamp(lerp(0, tz * 0.45, 0.4), -4.5, 4.5);

  const isTargetHealing = Boolean(target && (target.isHealing || target.actionState === 'HEALING' || target.state === 'heal'));

  const p0Pos = clampToArenaXZ(
    bx + fwdX * TUNING.apexForwardDist,
    bz + fwdZ * TUNING.apexForwardDist,
    maxR - 1.0,
    { x: 0, z: 0 }
  );

  let p1AngleOffset = 0.22;
  if (isTargetHealing && distToTarget > 2.5) {
    const angToHeal = Math.atan2(tx - pivotX, tz - pivotZ);
    p1AngleOffset = normalizeAngle(angToHeal - aimYaw);
  }

  const ringRadii = [12.2, 12.8, 12.4, 11.2];
  const angleOffsets = [
    p1AngleOffset,
    p1AngleOffset + 2.24,
    p1AngleOffset - 1.52,
    p1AngleOffset + 1.08,
  ];

  const prisms = [
    {
      index: 0,
      role: 'apex',
      baseX: p0Pos.x,
      baseZ: p0Pos.z,
      x: p0Pos.x,
      y: ARENA_CONSTANTS.EMITTER_HEIGHT,
      z: p0Pos.z,
      radius: 0.72,
      charge: 0,
      overheat: 0,
      shattered: false,
      shatterAt: 0,
      spinAngle: 0,
      snapFlash: 0,
    },
  ];

  for (let i = 0; i < 4; i++) {
    const ang = aimYaw + angleOffsets[i];
    const r = Math.min(ringRadii[i], maxR);
    let px = pivotX + Math.sin(ang) * r;
    let pz = pivotZ + Math.cos(ang) * r;

    const toBossX = px - bx;
    const toBossZ = pz - bz;
    const dBoss = Math.hypot(toBossX, toBossZ);
    if (dBoss < 6.4) {
      const push = 6.4 / (dBoss || 1);
      px = bx + toBossX * push;
      pz = bz + toBossZ * push;
    }

    const clamped = clampToArenaXZ(px, pz, maxR, { x: 0, z: 0 });
    prisms.push({
      index: i + 1,
      role: 'relay',
      baseX: clamped.x,
      baseZ: clamped.z,
      x: clamped.x,
      y: ARENA_CONSTANTS.PRISM_HEIGHT + (i % 2 === 0 ? 0.24 : -0.14),
      z: clamped.z,
      radius: 0.62,
      charge: 0,
      overheat: 0,
      shattered: false,
      shatterAt: 0,
      spinAngle: i * 1.15,
      snapFlash: 0,
    });
  }

  let defaultSweepDir = 1;
  if (target) {
    const rightX = Math.cos(aimYaw);
    const rightZ = -Math.sin(aimYaw);
    const lateralVel = (target.vx || 0) * rightX + (target.vz || 0) * rightZ;
    if (Math.abs(lateralVel) > 0.35) {
      defaultSweepDir = lateralVel >= 0 ? -1 : 1;
    } else {
      defaultSweepDir = (bx + tz) >= 0 ? 1 : -1;
    }
  }

  return {
    aimYaw,
    pivotX,
    pivotZ,
    maxR,
    isAntiHealAligned: isTargetHealing,
    defaultSweepDir,
    prisms,
  };
}

function syncTimelineBounds(state) {
  state.windupEnd = TUNING.windupSec + state.holdBonusSec;
  state.wave1End = state.windupEnd + TUNING.wave1EndActiveSec;
  state.shiftEnd = state.windupEnd + TUNING.shiftEndActiveSec;
  state.wave2End = state.windupEnd + TUNING.activeSec;
  state.totalDuration = state.wave2End + TUNING.recoverySec;
}

function updateBeamSegments(state, boss) {
  const { prisms, elapsed, windupEnd, wave1End, shiftEnd } = state;
  const bx = boss?.x || 0;
  const by = (boss?.y || ARENA_CONSTANTS.BASE_HOVER_Y) + 1.55;
  const bz = boss?.z || 0;

  for (let i = 0; i < WAVE1_CHAIN.length; i++) {
    const [aIdx, bIdx] = WAVE1_CHAIN[i];
    const seg = state.wave1Segments[i];
    const ax = aIdx === -1 ? bx : prisms[aIdx].x;
    const ay = aIdx === -1 ? by : prisms[aIdx].y;
    const az = aIdx === -1 ? bz : prisms[aIdx].z;
    const pB = prisms[bIdx];

    seg.ax = ax; seg.ay = ay; seg.az = az;
    seg.bx = pB.x; seg.by = pB.y; seg.bz = pB.z;
    seg.length = Math.hypot(seg.bx - seg.ax, seg.bz - seg.az);
    seg.yaw = Math.atan2(seg.bx - seg.ax, seg.bz - seg.az);

    const igniteAt = windupEnd + i * TUNING.bounceStepSec;
    const previewAt = TUNING.previewStartSec + i * 0.035;
    seg.igniteAt = igniteAt;
    seg.activeEnd = wave1End;
    seg.radius = TUNING.wave1BeamRadius;
    seg.isPreview = elapsed >= previewAt && elapsed < igniteAt;
    seg.isActive = elapsed >= igniteAt && elapsed < wave1End;

    if (seg.isActive) {
      seg.drawProgress = clamp((elapsed - igniteAt) / 0.048, 0, 1);
      seg.intensity = clamp((wave1End - elapsed) / 0.08, 0, 1);
    } else if (seg.isPreview) {
      seg.drawProgress = clamp((elapsed - previewAt) / 0.12, 0, 1);
      seg.intensity = 0.38 + 0.58 * smoothstep(previewAt, windupEnd, elapsed);
    } else {
      seg.drawProgress = 0;
      seg.intensity = 0;
    }
  }

  const w2FireEnd = windupEnd + TUNING.wave2EndActiveSec;
  for (let i = 0; i < WAVE2_CONVERGENCE.length; i++) {
    const [aIdx, bIdx] = WAVE2_CONVERGENCE[i];
    const seg = state.wave2Segments[i];
    const pA = prisms[aIdx];
    const pB = prisms[bIdx];

    seg.ax = pA.x; seg.ay = pA.y; seg.az = pA.z;
    seg.bx = pB.x; seg.by = pB.y; seg.bz = pB.z;
    seg.length = Math.hypot(seg.bx - seg.ax, seg.bz - seg.az);
    seg.yaw = Math.atan2(seg.bx - seg.ax, seg.bz - seg.az);

    const previewAt = wave1End + 0.02;
    const igniteAt = shiftEnd;
    seg.igniteAt = igniteAt;
    seg.activeEnd = w2FireEnd;
    seg.radius = TUNING.wave2BeamRadius;
    seg.isPreview = elapsed >= previewAt && elapsed < igniteAt;
    seg.isActive = elapsed >= igniteAt && elapsed < w2FireEnd;

    if (seg.isActive) {
      seg.drawProgress = clamp((elapsed - igniteAt) / 0.036, 0, 1);
      seg.intensity = clamp((w2FireEnd - elapsed) / 0.075, 0, 1);
    } else if (seg.isPreview) {
      seg.drawProgress = clamp((elapsed - previewAt) / 0.11, 0, 1);
      seg.intensity = 0.42 + 0.58 * smoothstep(previewAt, igniteAt, elapsed);
    } else {
      seg.drawProgress = 0;
      seg.intensity = 0;
    }
  }

  for (let i = 0; i < prisms.length; i++) {
    const p = prisms[i];
    const shatterAt = windupEnd + TUNING.shatterStartActiveSec + i * TUNING.shatterStepSec;
    p.shatterAt = shatterAt;
    const sh = state.shatterZones[i];
    sh.x = p.x;
    sh.y = p.y;
    sh.z = p.z;
    sh.radius = TUNING.shatterRadius;
    sh.igniteAt = shatterAt;
    sh.activeEnd = shatterAt + TUNING.shatterDurationSec;
    sh.isPreview = elapsed >= wave1End + 0.22 && elapsed < shatterAt;
    sh.isActive = elapsed >= shatterAt && elapsed < sh.activeEnd;
    sh.progress = sh.isActive ? clamp((elapsed - shatterAt) / TUNING.shatterDurationSec, 0, 1) : 0;
  }
}

function updateSafePockets(state, boss) {
  const bx = boss?.x || 0;
  const bz = boss?.z || 0;
  const yaw = state.aimYaw;
  const rightX = Math.cos(yaw);
  const rightZ = -Math.sin(yaw);
  const fwdX = Math.sin(yaw);
  const fwdZ = Math.cos(yaw);

  clampToArenaXZ(
    bx + rightX * 3.4 - fwdX * 1.4,
    bz + rightZ * 3.4 - fwdZ * 1.4,
    ARENA_CONSTANTS.ARENA_WALL_RADIUS - 1.5,
    state.safePockets[0]
  );
  state.safePockets[0].radius = 2.6;
  state.safePockets[0].kind = 'flank_punish_pocket';

  clampToArenaXZ(
    bx - rightX * 3.6 - fwdX * 1.2,
    bz - rightZ * 3.6 - fwdZ * 1.2,
    ARENA_CONSTANTS.ARENA_WALL_RADIUS - 1.5,
    state.safePockets[1]
  );
  state.safePockets[1].radius = 2.6;
  state.safePockets[1].kind = 'flank_punish_pocket';

  const p1 = state.prisms[1];
  const p4 = state.prisms[4];
  clampToArenaXZ(
    (state.pivotX + p1.x + p4.x) / 3,
    (state.pivotZ + p1.z + p4.z) / 3,
    ARENA_CONSTANTS.ARENA_WALL_RADIUS - 2.0,
    state.safePockets[2]
  );
  state.safePockets[2].radius = state.stage === 'bounce_wave_2' ? 0.0 : 2.3;
  state.safePockets[2].kind = 'wave1_triangle_pocket';
}

// ---------------------------------------------------------------------------
// 4. PURE-SIM ATTACK STATE MACHINE & LIFECYCLE
// ---------------------------------------------------------------------------

export function createAttackState(boss, target, options = {}) {
  const arenaRadius = options.arenaRadius || ARENA_CONSTANTS.ARENA_RADIUS;
  const init = computeInitialConstellation(boss, target, arenaRadius);

  const wave1Segments = WAVE1_CHAIN.map(([fromIdx, toIdx], idx) => ({
    id: `prism_w1_${idx}`,
    wave: 1,
    bounceIndex: idx,
    fromIdx,
    toIdx,
    ax: 0, ay: 0, az: 0,
    bx: 0, by: 0, bz: 0,
    length: 0,
    yaw: 0,
    radius: TUNING.wave1BeamRadius,
    igniteAt: 0,
    activeEnd: 0,
    isPreview: false,
    isActive: false,
    drawProgress: 0,
    intensity: 0,
    firedEvent: false,
    telegraphed: false,
  }));

  const wave2Segments = WAVE2_CONVERGENCE.map(([fromIdx, toIdx], idx) => ({
    id: `prism_w2_${idx}`,
    wave: 2,
    bounceIndex: idx,
    fromIdx,
    toIdx,
    ax: 0, ay: 0, az: 0,
    bx: 0, by: 0, bz: 0,
    length: 0,
    yaw: 0,
    radius: TUNING.wave2BeamRadius,
    igniteAt: 0,
    activeEnd: 0,
    isPreview: false,
    isActive: false,
    drawProgress: 0,
    intensity: 0,
    firedEvent: false,
    telegraphed: false,
  }));

  const shatterZones = init.prisms.map((p, idx) => ({
    id: `prism_shatter_${idx}`,
    wave: 3,
    prismIndex: idx,
    x: p.x, y: p.y, z: p.z,
    radius: TUNING.shatterRadius,
    igniteAt: 0,
    activeEnd: 0,
    isPreview: false,
    isActive: false,
    progress: 0,
    firedEvent: false,
  }));

  const isGlobalIllumOverclock = Boolean(
    (boss && ((boss.heat ?? 0) >= 75 || (boss.overclock ?? 0) >= 75 || boss.lastAttackId === 'p2_prism_halos')) ||
    options.overclocked
  );

  const state = {
    attackId: 'p2_prism_cataclysm',
    elapsed: 0,
    stage: 'prism_deploy',
    finished: false,
    cancelled: false,
    feinted: false,
    staggeredOut: false,
    isGlobalIllumOverclock,
    zenithColumn: {
      enabled: isGlobalIllumOverclock,
      x: init.pivotX,
      y: 5.4,
      z: init.pivotZ,
      radius: 2.55,
      isPreview: false,
      isActive: false,
      firedEvent: false,
      intensity: 0,
    },
    landmarkRefracted: {
      oven: false,
      vault: false,
    },

    holdBonusSec: 0,
    isHoldingLock: false,
    lockReleased: false,
    windupEnd: TUNING.windupSec,
    wave1End: TUNING.windupSec + TUNING.wave1EndActiveSec,
    shiftEnd: TUNING.windupSec + TUNING.shiftEndActiveSec,
    wave2End: TUNING.windupSec + TUNING.activeSec,
    totalDuration: TUNING.windupSec + TUNING.activeSec + TUNING.recoverySec,

    aimYaw: init.aimYaw,
    pivotX: init.pivotX,
    pivotZ: init.pivotZ,
    maxR: init.maxR,
    isAntiHealAligned: init.isAntiHealAligned,
    prisms: init.prisms,

    sweepAngleRad: 0,
    sweepVelDegPerSec: init.defaultSweepDir * TUNING.baseSweepDegPerSec,
    initialSweepSign: init.defaultSweepDir,
    sweepReversed: false,
    sweepFeintEmitted: false,
    manualSteerActive: false,

    wave1Segments,
    wave2Segments,
    shatterZones,
    safePockets: [
      { x: 0, z: 0, radius: 2.6, kind: 'flank_punish_pocket' },
      { x: 0, z: 0, radius: 2.6, kind: 'flank_punish_pocket' },
      { x: 0, z: 0, radius: 2.3, kind: 'wave1_triangle_pocket' },
    ],

    hitLocks: new Map(),
    damageByTarget: new Map(),

    flags: {
      deploySfx: false,
      lockSnap: false,
      glintCue: false,
      wave1Start: false,
      shiftStart: false,
      wave2Start: false,
      recoveryStart: false,
    },

    bossPose: {
      animState: 'p2_prism_deploy',
      wingFormation: 'hex_halo',
      hoverHeightOffset: 0,
      wingSpread: 0.45,
      wingTilt: 0.0,
      fanRpm: 1.5,
      heatGlow: 0.35,
      coreIntensity: 0.6,
      ventSteam: 0.0,
      hyperArmor: TUNING.hyperArmorChannel,
      poiseMult: 1.0,
      canCancel: false,
      moveSpeedMult: TUNING.bossMoveSpeedMult,
    },

    scorchTrails: [],
    frameEvents: [],
    _segTmp: { dist: 0, distSq: 0, t: 0, closestX: 0, closestZ: 0, normalX: 0, normalZ: 0 },
    _rotTmp: { x: 0, z: 0 },
  };

  syncTimelineBounds(state);
  updateBeamSegments(state, boss);
  updateSafePockets(state, boss);
  _latestPrismState = state;
  return state;
}

function pushEvent(state, ctx, type, payload) {
  const ev = { type, attackId: state.attackId, time: state.elapsed, ...payload };
  state.frameEvents.push(ev);
  if (ctx && typeof ctx.emit === 'function') {
    ctx.emit(type, ev);
  }
}

function emitEngineBeamHitbox(ctx, seg, damage, staminaDamage, poiseDamage, knockback, durationSec, isWave2) {
  if (!ctx || typeof ctx.spawnHitbox !== 'function') return null;
  const midX = (seg.ax + seg.bx) * 0.5;
  const midZ = (seg.az + seg.bz) * 0.5;
  // Returned, because the web sweeps: the hitbox has to go along with the beam one sees.
  // y: the beams hang above head height, but their glowing line runs over the floor: who stands on it is hit.
  return ctx.spawnHitbox({
    id: seg.id,
    shape: HITBOX_SHAPE.BEAM,
    x: seg.ax,
    y: 1.2,
    z: seg.az,
    x1: seg.ax, y1: seg.ay || 1.35, z1: seg.az,
    x2: seg.bx, y2: seg.by || 1.35, z2: seg.bz,
    midX,
    midZ,
    yaw: seg.yaw,
    dx: Math.sin(seg.yaw),
    dy: 0,
    dz: Math.cos(seg.yaw),
    length: seg.length,
    width: seg.radius * 2.0,
    radius: seg.radius,
    height: TUNING.beamMaxHeight,
    damage,
    staminaDamage,
    poiseDamage,
    knockback,
    damageType: DAMAGE_TYPE.SILICON_ENERGY,
    unblockable: false,
    unparryable: true,
    destroysProps: true,
    durationSec,
    hitGroupId: isWave2 ? 'p2_prism_wave2' : 'p2_prism_wave1',
  });
}

function emitEngineLineTelegraph(ctx, seg, duration, color, safeZones = null, isDelayed = false) {
  if (!ctx) return;
  const payload = {
    shape: TELEGRAPH_SHAPE.LINE,
    x: seg.ax,
    z: seg.az,
    x2: seg.bx,
    z2: seg.bz,
    yaw: seg.yaw,
    length: seg.length,
    width: seg.radius * 2.1,
    duration: Math.max(0.12, duration),
    impactIn: Math.max(0.08, duration),
    color,
    isDelayed,
    followBoss: false,
    lockBeforeActiveSec: TUNING.lockBeforeActiveSec,
    safeZones,
  };
  if (typeof ctx.spawnTelegraph === 'function') {
    ctx.spawnTelegraph(payload);
  } else if (typeof ctx.publishAiTelegraph === 'function') {
    ctx.publishAiTelegraph(payload);
  }
}

function holdDamageMult(state) {
  return 1.0 + (state.holdBonusSec / TUNING.holdMaxSec) * (TUNING.holdDelayMaxBonusMult - 1.0);
}

export function stepAttackState(state, dt, boss, target, input = null, ctx = null) {
  state.frameEvents.length = 0;
  if (state.finished) return state.frameEvents;

  const stepDt = dt > 0 ? dt : 1 / 60;

  // --- 1. Interactive Hold-to-Delay ("Margit Ray-Lock") ---
  const externalDelay = typeof ctx?.delayHeldSec === 'number' ? ctx.delayHeldSec : 0;
  const wantsHold = Boolean(input && (input.isHeld || input.holdSpecial || input.isHolding || input.holding));
  const justReleased = Boolean(input && input.justReleased);

  if (externalDelay > state.holdBonusSec && state.elapsed < state.windupEnd) {
    state.holdBonusSec = clamp(externalDelay, 0, TUNING.holdMaxSec);
    state.isHoldingLock = true;
    syncTimelineBounds(state);
  } else if (
    state.elapsed >= TUNING.lockSnapAtSec - 0.06 &&
    state.elapsed < state.windupEnd &&
    !state.lockReleased
  ) {
    if (wantsHold && !justReleased && state.holdBonusSec < TUNING.holdMaxSec) {
      const add = Math.min(stepDt, TUNING.holdMaxSec - state.holdBonusSec);
      state.holdBonusSec += add;
      state.isHoldingLock = true;
      syncTimelineBounds(state);
    } else if ((!wantsHold || justReleased) && state.isHoldingLock) {
      state.lockReleased = true;
      state.isHoldingLock = false;
      const snapWindup = Math.max(state.elapsed + TUNING.glintLeadSec, TUNING.windupSec);
      if (snapWindup < state.windupEnd) {
        state.holdBonusSec = Math.max(0, snapWindup - TUNING.windupSec);
        syncTimelineBounds(state);
      }
    }
  }

  state.elapsed += stepDt;
  const t = state.elapsed;

  // --- 2. Stage Classification ---
  if (t < TUNING.lockSnapAtSec) {
    state.stage = 'prism_deploy';
  } else if (t < state.windupEnd) {
    state.stage = 'ray_lock';
  } else if (t < state.wave1End) {
    state.stage = 'bounce_wave_1';
  } else if (t < state.shiftEnd) {
    state.stage = 'refract_shift';
  } else if (t < state.wave2End) {
    state.stage = 'bounce_wave_2';
  } else if (t < state.totalDuration) {
    state.stage = 'thermal_recovery';
  } else {
    state.stage = 'finished';
    state.finished = true;
  }

  // --- 3. Smooth Aim Tracking (Windup) & Steerable Constellation Sweep (Wave 1) ---
  if (target && (state.stage === 'prism_deploy' || state.stage === 'ray_lock')) {
    const desiredYaw = Math.atan2((target.x || 0) - (boss?.x || 0), (target.z || 0) - (boss?.z || 0));
    const delta = normalizeAngle(desiredYaw - state.aimYaw);
    const remaining = state.windupEnd - t;
    if (remaining > TUNING.lockBeforeActiveSec) {
      const maxRate = state.stage === 'prism_deploy' ? TUNING.windupTrackRateRad : TUNING.lockTrackRateRad;
      const stepYaw = clamp(delta, -maxRate * stepDt, maxRate * stepDt);
      state.aimYaw = normalizeAngle(state.aimYaw + stepYaw);

      const fwdX = Math.sin(state.aimYaw);
      const fwdZ = Math.cos(state.aimYaw);
      const p0 = state.prisms[0];
      const desiredP0 = clampToArenaXZ(
        (boss?.x || 0) + fwdX * TUNING.apexForwardDist,
        (boss?.z || 0) + fwdZ * TUNING.apexForwardDist,
        state.maxR - 1.0,
        state._rotTmp
      );
      p0.baseX = lerp(p0.baseX, desiredP0.x, clamp(stepDt * 7, 0, 1));
      p0.baseZ = lerp(p0.baseZ, desiredP0.z, clamp(stepDt * 7, 0, 1));
      p0.x = p0.baseX;
      p0.z = p0.baseZ;
    }
  }

  if (state.stage === 'bounce_wave_1' && t >= state.windupEnd + 0.10) {
    let steerInput = 0;
    if (input) {
      if (typeof input.steerX === 'number' && Math.abs(input.steerX) > 0.12) {
        steerInput = clamp(input.steerX, -1, 1);
      } else if (typeof input.moveX === 'number' && Math.abs(input.moveX) > 0.12) {
        steerInput = clamp(input.moveX, -1, 1);
      }
    }

    let targetVelDeg;
    if (Math.abs(steerInput) > 0.12) {
      state.manualSteerActive = true;
      targetVelDeg = steerInput * TUNING.maxSweepDegPerSec;
    } else {
      targetVelDeg = state.initialSweepSign * TUNING.baseSweepDegPerSec;
    }

    const maxDeltaV = TUNING.sweepAccelDegPerSec2 * stepDt;
    state.sweepVelDegPerSec += clamp(targetVelDeg - state.sweepVelDegPerSec, -maxDeltaV, maxDeltaV);
    state.sweepAngleRad += state.sweepVelDegPerSec * DEG2RAD * stepDt;

    if (
      state.manualSteerActive &&
      Math.sign(state.sweepVelDegPerSec) !== 0 &&
      Math.sign(state.sweepVelDegPerSec) !== state.initialSweepSign &&
      Math.abs(state.sweepVelDegPerSec) >= 14.0
    ) {
      state.sweepReversed = true;
      if (!state.sweepFeintEmitted) {
        state.sweepFeintEmitted = true;
        pushEvent(state, ctx, 'worklink:feint', {
          feintKind: 'prism_reverse_sweep',
          sweepDir: state.sweepVelDegPerSec > 0 ? 'cw' : 'ccw',
          calloutHint: 'Wait—he reversed the prism sweep mid-beam?!',
        });
        if (ctx && typeof ctx.emitVfx === 'function') {
          ctx.emitVfx('prism_reverse_feint', {
            x: state.pivotX,
            y: 2.2,
            z: state.pivotZ,
            worklinkChat: 'Wait—he reversed the prism sweep mid-beam?!',
          });
        }
      }
    }

    const cosA = Math.cos(state.sweepAngleRad);
    const sinA = Math.sin(state.sweepAngleRad);
    for (let i = 1; i < state.prisms.length; i++) {
      const p = state.prisms[i];
      rotateAroundXZ(p.baseX, p.baseZ, state.pivotX, state.pivotZ, cosA, sinA, state._rotTmp);
      clampToArenaXZ(state._rotTmp.x, state._rotTmp.z, state.maxR, state._rotTmp);
      p.x = state._rotTmp.x;
      p.z = state._rotTmp.z;
    }
    const p0 = state.prisms[0];
    const cosHalf = Math.cos(state.sweepAngleRad * 0.45);
    const sinHalf = Math.sin(state.sweepAngleRad * 0.45);
    rotateAroundXZ(p0.baseX, p0.baseZ, boss?.x || 0, boss?.z || 0, cosHalf, sinHalf, state._rotTmp);
    clampToArenaXZ(state._rotTmp.x, state._rotTmp.z, state.maxR - 0.8, state._rotTmp);
    p0.x = state._rotTmp.x;
    p0.z = state._rotTmp.z;
  }

  // --- 4. Update Prism Charge, Spin, Overheat & Shatter ---
  for (let i = 0; i < state.prisms.length; i++) {
    const p = state.prisms[i];
    if (state.stage === 'prism_deploy' || state.stage === 'ray_lock') {
      p.charge = smoothstep(0.0, state.windupEnd, t);
      p.overheat = state.isHoldingLock ? clamp(state.holdBonusSec / TUNING.holdMaxSec, 0, 1) * 0.55 : 0;
      p.spinAngle += stepDt * (2.8 + p.charge * 5.2);
    } else if (state.stage === 'bounce_wave_1') {
      p.charge = 1.0;
      p.overheat = smoothstep(state.windupEnd, state.wave1End, t) * 0.42;
      p.spinAngle += stepDt * 9.0;
    } else if (state.stage === 'refract_shift') {
      const k = smoothstep(state.wave1End, state.shiftEnd, t);
      p.charge = 1.0;
      p.overheat = 0.42 + k * 0.50;
      p.spinAngle += stepDt * (19.0 * (1.0 - k * 0.55));
    } else if (state.stage === 'bounce_wave_2') {
      p.charge = 1.0;
      p.overheat = 1.0;
      p.spinAngle += stepDt * 15.0;
      if (!p.shattered && t >= p.shatterAt) {
        p.shattered = true;
      }
    } else {
      p.charge = 0;
      p.overheat = 0;
      p.shattered = true;
    }
    p.snapFlash = Math.max(0, p.snapFlash - stepDt * 5.5);
  }

  // --- 5. Update Beam Segments & Safe Pockets ---
  updateBeamSegments(state, boss);
  updateSafePockets(state, boss);

  // --- 6. Emit Engine Cues (SFX, VFX, Hitboxes, Telegraphs, Arena Destruction, Camera) ---
  if (!state.flags.deploySfx) {
    state.flags.deploySfx = true;
    pushEvent(state, ctx, 'sfx:play', {
      id: 'p2_02_prism_chime',
      x: boss?.x || 0, y: 2.2, z: boss?.z || 0,
      pitch: state.isGlobalIllumOverclock ? 1.18 : 1.0,
    });
    if (ctx) {
      if (typeof ctx.emitSfx === 'function') {
        ctx.emitSfx('p2_02_prism_chime', { x: boss?.x || 0, z: boss?.z || 0, pitch: state.isGlobalIllumOverclock ? 1.18 : 1.0 });
      }
      if (typeof ctx.requestBroadcastShot === 'function') {
        ctx.requestBroadcastShot('high_wide_lattice', { duration: 2.6, focus: { x: state.pivotX, z: state.pivotZ } });
      }
      if (typeof ctx.setPoseHint === 'function') {
        ctx.setPoseHint('p2_prism_deploy');
      }
      for (let i = 1; i < state.wave1Segments.length; i++) {
        const seg = state.wave1Segments[i];
        seg.telegraphed = true;
        emitEngineLineTelegraph(
          ctx,
          seg,
          Math.max(0.25, seg.igniteAt - t),
          '#4cff1a',
          state.safePockets,
          false
        );
      }
    }
  }

  if (!state.flags.lockSnap && t >= TUNING.lockSnapAtSec) {
    state.flags.lockSnap = true;
    for (let i = 0; i < state.prisms.length; i++) state.prisms[i].snapFlash = 0.85;
    pushEvent(state, ctx, 'sfx:play', {
      id: 'p2_02_prism_chime',
      x: state.prisms[0].x, y: 2.2, z: state.prisms[0].z,
      gain: 0.65, pitch: 1.32,
    });
    if (ctx && typeof ctx.emitSfx === 'function') {
      ctx.emitSfx('p2_02_prism_chime', { x: state.prisms[0].x, z: state.prisms[0].z, volume: 0.65, pitch: 1.32 });
    }
  }

  if (!state.flags.glintCue && t >= state.windupEnd - TUNING.glintLeadSec) {
    state.flags.glintCue = true;
    for (let i = 0; i < state.prisms.length; i++) state.prisms[i].snapFlash = 1.0;
    pushEvent(state, ctx, 'vfx:telegraphFlash', {
      kind: 'optical_glint',
      color: '#4cff1a',
      x: state.prisms[0].x, y: state.prisms[0].y, z: state.prisms[0].z,
    });
    if (ctx && typeof ctx.emitVfx === 'function') {
      ctx.emitVfx('prism_release_glint', {
        x: state.prisms[0].x, y: state.prisms[0].y, z: state.prisms[0].z, color: '#4cff1a',
      });
    }
  }

  if (!state.flags.wave1Start && t >= state.windupEnd) {
    state.flags.wave1Start = true;
    pushEvent(state, ctx, 'sfx:play', {
      id: 'p2_02_prism_beam',
      x: boss?.x || 0, y: 2.3, z: boss?.z || 0,
      gain: 0.95,
    });
    pushEvent(state, ctx, 'camera:shake', { intensity: 0.24, duration: 0.18 });
    if (ctx) {
      if (typeof ctx.emitSfx === 'function') ctx.emitSfx('p2_02_prism_beam', { x: boss?.x || 0, z: boss?.z || 0, volume: 0.95 });
      if (typeof ctx.addCameraTrauma === 'function') ctx.addCameraTrauma(0.24, 3);
      if (typeof ctx.setPoseHint === 'function') ctx.setPoseHint('p2_prism_channel');
    }
  }

  const holdDmgMult = holdDamageMult(state);
  const hit = state.hitCtx || ctx; // only the engine's ctx can hit (see onActive)
  for (let i = 0; i < state.wave1Segments.length; i++) {
    const seg = state.wave1Segments[i];
    if (seg.hitbox) {
      if (seg.isActive) {
        seg.hitbox.x = seg.ax;
        seg.hitbox.z = seg.az;
        seg.hitbox.yaw = seg.yaw;
        seg.hitbox.length = seg.length;
      } else {
        seg.hitbox = null;
      }
    }
    if (seg.isActive && !seg.firedEvent) {
      seg.firedEvent = true;
      const node = state.prisms[seg.toIdx];
      if (node) node.snapFlash = 1.0;

      pushEvent(state, ctx, 'sfx:play', {
        id: 'p2_02_prism_bounce',
        x: seg.bx, y: seg.by, z: seg.bz,
        gain: 0.72,
        pitch: 0.95 + i * 0.08,
      });
      pushEvent(state, ctx, 'camera:shake', { intensity: 0.07, duration: 0.08 });
      pushEvent(state, ctx, 'arena:damageSegment', {
        ax: seg.ax, az: seg.az, bx: seg.bx, bz: seg.bz,
        radius: seg.radius + 0.35,
        damage: 45,
        impulse: 9.0,
        kind: 'laser_slice',
      });

      if (ctx) {
        if (typeof ctx.emitSfx === 'function') {
          ctx.emitSfx('p2_02_prism_bounce', { x: seg.bx, z: seg.bz, volume: 0.72, pitch: 0.95 + i * 0.08 });
        }
        if (typeof ctx.addCameraTrauma === 'function') {
          ctx.addCameraTrauma(0.07, 0);
        }
        if (typeof ctx.impulseProps === 'function') {
          ctx.impulseProps((seg.ax + seg.bx) * 0.5, (seg.az + seg.bz) * 0.5, Math.min(5.5, seg.length * 0.45), 9.0);
        }
        if (i > 0) { // (beam 0, chest to apex, is fired by the engine's own call in onActive)
          seg.hitbox = emitEngineBeamHitbox(
            hit,
            seg,
            Math.round(TUNING.wave1Damage * holdDmgMult),
            TUNING.wave1GuardStaminaDmg,
            TUNING.wave1PoiseDamage,
            5.5,
            Math.max(0.12, seg.activeEnd - t),
            false
          );
        }
      }

      state.scorchTrails.push({
        ax: seg.ax, az: seg.az, bx: seg.bx, bz: seg.bz,
        createdAt: t, width: 0.72, mode: 1,
      });

      // Arena Landmark Glass Refraction Synergy (Keynote GPU Oven East + Glass Jacket Vault North!)
      const ovenDist = pointToSegmentXZ(19.0, 0.0, seg.ax, seg.az, seg.bx, seg.bz, state._segTmp).dist;
      if (!state.landmarkRefracted.oven && ovenDist <= 5.4) {
        state.landmarkRefracted.oven = true;
        pushEvent(state, ctx, 'arena:interactive', {
          kind: 'prism_oven_refraction',
          zoneId: 'zone_02_kitchen_oven',
          pos: { x: 18.2, y: 1.6, z: 0 },
        });
        if (ctx) {
          if (typeof ctx.impulseProps === 'function') ctx.impulseProps(18.0, 0, 5.5, 16.0);
          if (typeof ctx.emitVfx === 'function') {
            ctx.emitVfx('prism_landmark_refract', {
              x: 18.0, y: 1.8, z: 0, landmark: 'kitchen_oven',
              worklinkChat: 'He just path-traced straight through the Keynote Oven glass!',
            });
          }
        }
      }
      const vaultDist = pointToSegmentXZ(0.0, -19.0, seg.ax, seg.az, seg.bx, seg.bz, state._segTmp).dist;
      if (!state.landmarkRefracted.vault && vaultDist <= 5.4) {
        state.landmarkRefracted.vault = true;
        pushEvent(state, ctx, 'arena:interactive', {
          kind: 'prism_vault_refraction',
          zoneId: 'zone_01_exec_desk',
          pos: { x: 0, y: 1.8, z: -18.0 },
        });
        if (ctx) {
          if (typeof ctx.impulseProps === 'function') ctx.impulseProps(0, -18.0, 5.5, 15.0);
          if (typeof ctx.emitVfx === 'function') {
            ctx.emitVfx('prism_landmark_refract', {
              x: 0, y: 1.8, z: -18.0, landmark: 'jacket_vault',
              worklinkChat: 'Watch out—the beam just refracted off the Leather Jacket Vault!',
            });
          }
        }
      }
    }
  }

  // Update Overclocked / Global Illumination Zenith Crown state
  if (state.zenithColumn.enabled) {
    const zc = state.zenithColumn;
    zc.x = state.pivotX;
    zc.z = state.pivotZ;
    zc.isPreview = t >= state.wave1End + 0.04 && t < state.shiftEnd;
    zc.isActive = t >= state.shiftEnd && t < state.windupEnd + TUNING.wave2EndActiveSec;
    zc.intensity = zc.isActive
      ? clamp((state.windupEnd + TUNING.wave2EndActiveSec - t) / 0.08, 0, 1)
      : (zc.isPreview ? smoothstep(state.wave1End, state.shiftEnd, t) : 0);
  }

  if (!state.flags.shiftStart && t >= state.wave1End) {
    state.flags.shiftStart = true;
    for (let i = 0; i < state.prisms.length; i++) state.prisms[i].snapFlash = 1.0;
    pushEvent(state, ctx, 'sfx:play', {
      id: 'p2_02_prism_chime',
      x: state.pivotX, y: 2.2, z: state.pivotZ,
      gain: 0.85, pitch: 1.48,
    });
    pushEvent(state, ctx, 'vfx:telegraphFlash', {
      kind: 'prism_invert',
      color: '#e6b84c',
      x: state.pivotX, y: 2.2, z: state.pivotZ,
    });

    if (ctx) {
      if (typeof ctx.emitSfx === 'function') {
        ctx.emitSfx('p2_02_prism_chime', { x: state.pivotX, z: state.pivotZ, volume: 0.85, pitch: 1.48 });
      }
      if (typeof ctx.setPoseHint === 'function') {
        ctx.setPoseHint('p2_prism_invert');
      }
      const w2Delay = Math.max(0.20, state.shiftEnd - t);
      for (let i = 0; i < state.wave2Segments.length; i++) {
        const seg = state.wave2Segments[i];
        seg.telegraphed = true;
        emitEngineLineTelegraph(ctx, seg, w2Delay, '#e6b84c', state.safePockets, true);
      }
      if (state.zenithColumn.enabled && typeof ctx.spawnTelegraph === 'function') {
        ctx.spawnTelegraph({
          shape: TELEGRAPH_SHAPE.CIRCLE,
          x: state.zenithColumn.x,
          z: state.zenithColumn.z,
          radius: state.zenithColumn.radius,
          duration: w2Delay,
          impactIn: w2Delay,
          color: '#e6b84c',
          isDelayed: true,
        });
      }
    }
  }

  if (!state.flags.wave2Start && t >= state.shiftEnd) {
    state.flags.wave2Start = true;
    pushEvent(state, ctx, 'sfx:play', {
      id: 'p2_02_prism_beam',
      x: state.pivotX, y: 2.2, z: state.pivotZ,
      gain: 1.0, pitch: 1.18,
    });
    pushEvent(state, ctx, 'camera:shake', { intensity: 0.36, duration: 0.24 });
    pushEvent(state, ctx, 'camera:fovPunch', { deltaFov: 5.0, duration: 0.30 });

    if (ctx) {
      if (typeof ctx.emitSfx === 'function') {
        ctx.emitSfx('p2_02_prism_beam', { x: state.pivotX, z: state.pivotZ, volume: 1.0, pitch: 1.18 });
      }
      if (typeof ctx.addCameraTrauma === 'function') {
        ctx.addCameraTrauma(0.36, 5);
      }
      if (typeof ctx.setPoseHint === 'function') {
        ctx.setPoseHint('p2_prism_converge');
      }
    }

    for (let i = 0; i < state.wave2Segments.length; i++) {
      const seg = state.wave2Segments[i];
      seg.firedEvent = true;
      pushEvent(state, ctx, 'arena:damageSegment', {
        ax: seg.ax, az: seg.az, bx: seg.bx, bz: seg.bz,
        radius: seg.radius + 0.4,
        damage: 65,
        impulse: 13.0,
        kind: 'convergence_burn',
      });
      if (ctx) {
        emitEngineBeamHitbox(
          hit,
          seg,
          Math.round(TUNING.wave2Damage * holdDmgMult),
          TUNING.wave2GuardStaminaDmg,
          TUNING.wave2PoiseDamage,
          7.5,
          0.26,
          true
        );
        if (typeof ctx.impulseProps === 'function') {
          ctx.impulseProps((seg.ax + seg.bx) * 0.5, (seg.az + seg.bz) * 0.5, 4.5, 13.0);
        }
      }
      state.scorchTrails.push({
        ax: seg.ax, az: seg.az, bx: seg.bx, bz: seg.bz,
        createdAt: t, width: 0.96, mode: 2,
      });
    }

    // Overclocked / GLOBAL ILLUMINATION Zenith Crown vertical column!
    if (state.zenithColumn.enabled && !state.zenithColumn.firedEvent) {
      state.zenithColumn.firedEvent = true;
      if (hit && typeof hit.spawnHitbox === 'function') {
        hit.spawnHitbox({
          id: 'prism_zenith_column',
          shape: HITBOX_SHAPE.CYLINDER,
          x: state.zenithColumn.x,
          y: 0,
          z: state.zenithColumn.z,
          radius: state.zenithColumn.radius,
          height: 12.0,
          damage: TUNING.wave2Damage,
          staminaDamage: TUNING.wave2GuardStaminaDmg,
          poiseDamage: TUNING.wave2PoiseDamage,
          knockback: 8.5,
          damageType: DAMAGE_TYPE.SILICON_ENERGY,
          unparryable: true,
          destroysProps: true,
          durationSec: 0.24,
          hitGroupId: 'p2_prism_wave2',
        });
      }
    }
  }

  for (let i = 0; i < state.shatterZones.length; i++) {
    const sh = state.shatterZones[i];
    if (sh.isActive && !sh.firedEvent) {
      sh.firedEvent = true;
      pushEvent(state, ctx, 'sfx:play', {
        id: 'p2_02_prism_shatter',
        x: sh.x, y: sh.y, z: sh.z,
        gain: 0.82, pitch: 0.92 + i * 0.06,
      });
      pushEvent(state, ctx, 'camera:shake', { intensity: 0.12, duration: 0.09 });
      pushEvent(state, ctx, 'arena:damageSphere', {
        x: sh.x, y: 0.8, z: sh.z,
        radius: sh.radius + 0.8,
        damage: 50,
        impulse: 14.0,
        kind: 'prism_shatter',
      });
      if (ctx) {
        if (typeof ctx.emitSfx === 'function') {
          ctx.emitSfx('p2_02_prism_shatter', { x: sh.x, z: sh.z, volume: 0.82, pitch: 0.92 + i * 0.06 });
        }
        if (typeof hit?.spawnHitbox === 'function') {
          hit.spawnHitbox({
            id: sh.id,
            shape: HITBOX_SHAPE.SPHERE,
            x: sh.x,
            y: 1.2,
            z: sh.z,
            radius: sh.radius,
            damage: TUNING.shatterDamage,
            staminaDamage: TUNING.shatterGuardStaminaDmg,
            poiseDamage: TUNING.shatterPoiseDamage,
            knockback: 6.5,
            damageType: DAMAGE_TYPE.SILICON_ENERGY,
            unparryable: true,
            destroysProps: true,
            durationSec: TUNING.shatterDurationSec,
            hitGroupId: 'p2_prism_shatter',
          });
        }
        if (typeof ctx.impulseProps === 'function') {
          ctx.impulseProps(sh.x, sh.z, sh.radius + 1.0, 14.0);
        }
      }
    }
  }

  if (!state.flags.recoveryStart && t >= state.wave2End) {
    state.flags.recoveryStart = true;
    pushEvent(state, ctx, 'sfx:play', {
      id: 'p2_09_thermal_vent',
      x: boss?.x || 0, y: (boss?.y || ARENA_CONSTANTS.BASE_HOVER_Y) + 1.6, z: boss?.z || 0,
      gain: 0.72,
    });
    pushEvent(state, ctx, 'vfx:steamVent', {
      x: boss?.x || 0, y: (boss?.y || ARENA_CONSTANTS.BASE_HOVER_Y) + 1.6, z: boss?.z || 0,
      duration: TUNING.recoverySec,
    });
    if (ctx) {
      if (typeof ctx.emitSfx === 'function') {
        ctx.emitSfx('p2_09_thermal_vent', { x: boss?.x || 0, z: boss?.z || 0, volume: 0.72 });
      }
      if (typeof ctx.setPoseHint === 'function') {
        ctx.setPoseHint('p2_thermal_vent');
      }
    }
  }

  updateBossPose(state);
  if (ctx && typeof ctx.setBossHoverY === 'function') {
    ctx.setBossHoverY(ARENA_CONSTANTS.BASE_HOVER_Y + state.bossPose.hoverHeightOffset);
  } else if (boss && typeof boss.y === 'number') {
    boss.y = ARENA_CONSTANTS.BASE_HOVER_Y + state.bossPose.hoverHeightOffset;
  }

  return state.frameEvents;
}

function updateBossPose(state) {
  const pose = state.bossPose;
  const t = state.elapsed;
  switch (state.stage) {
    case 'prism_deploy': {
      const k = smoothstep(0, TUNING.lockSnapAtSec, t);
      pose.animState = 'p2_prism_deploy';
      pose.wingFormation = 'hex_halo';
      pose.hoverHeightOffset = lerp(0.0, TUNING.hoverHeightBonus, k);
      pose.wingSpread = lerp(0.45, 1.15, k);
      pose.wingTilt = lerp(0.0, 0.25, k);
      pose.fanRpm = lerp(1.5, 3.8, k);
      pose.heatGlow = lerp(0.35, 0.78, k);
      pose.coreIntensity = lerp(0.5, 1.15, k);
      pose.ventSteam = 0;
      pose.hyperArmor = TUNING.hyperArmorChannel;
      pose.poiseMult = 1.0;
      pose.canCancel = false;
      pose.moveSpeedMult = TUNING.bossMoveSpeedMult;
      break;
    }
    case 'ray_lock': {
      pose.animState = 'p2_prism_lock';
      pose.wingFormation = 'hex_halo';
      pose.hoverHeightOffset = TUNING.hoverHeightBonus;
      pose.wingSpread = 1.2;
      pose.wingTilt = 0.28 + (state.isHoldingLock ? 0.14 : 0);
      pose.fanRpm = 4.4 + (state.isHoldingLock ? 1.4 : 0);
      pose.heatGlow = 0.9 + (state.isHoldingLock ? 0.25 : 0);
      pose.coreIntensity = 1.4;
      pose.ventSteam = 0;
      pose.hyperArmor = TUNING.hyperArmorChannel;
      pose.poiseMult = 1.0;
      pose.canCancel = false;
      pose.moveSpeedMult = TUNING.bossMoveSpeedMult * 0.7;
      break;
    }
    case 'bounce_wave_1': {
      pose.animState = 'p2_prism_channel';
      pose.wingFormation = 'hex_halo';
      pose.hoverHeightOffset = TUNING.hoverHeightBonus + Math.sin(t * 14) * 0.05;
      pose.wingSpread = 1.32;
      pose.wingTilt = clamp(state.sweepVelDegPerSec / TUNING.maxSweepDegPerSec, -1, 1) * 0.28;
      pose.fanRpm = 5.6;
      pose.heatGlow = 1.05;
      pose.coreIntensity = 1.5;
      pose.ventSteam = 0;
      pose.hyperArmor = TUNING.hyperArmorChannel;
      pose.poiseMult = 1.0;
      pose.canCancel = false;
      pose.moveSpeedMult = TUNING.bossMoveSpeedMult * 0.5;
      break;
    }
    case 'refract_shift': {
      const k = smoothstep(state.wave1End, state.shiftEnd, t);
      pose.animState = 'p2_prism_invert';
      pose.wingFormation = 'cocoon';
      pose.hoverHeightOffset = TUNING.hoverHeightBonus + 0.28 * k;
      pose.wingSpread = lerp(1.32, 0.55, k);
      pose.wingTilt = -0.22 * k;
      pose.fanRpm = 6.2;
      pose.heatGlow = 1.25;
      pose.coreIntensity = 1.35 + k * 0.15;
      pose.ventSteam = 0;
      pose.hyperArmor = TUNING.hyperArmorChannel;
      pose.poiseMult = 1.0;
      pose.canCancel = false;
      pose.moveSpeedMult = 0.06;
      break;
    }
    case 'bounce_wave_2': {
      pose.animState = 'p2_prism_converge';
      pose.wingFormation = 'x_flare';
      pose.hoverHeightOffset = TUNING.hoverHeightBonus + 0.32;
      pose.wingSpread = 1.55;
      pose.wingTilt = 0.0;
      pose.fanRpm = 7.2;
      pose.heatGlow = 1.45;
      pose.coreIntensity = 1.5;
      pose.ventSteam = 0.2;
      pose.hyperArmor = TUNING.hyperArmorChannel * 0.85;
      pose.poiseMult = 1.0;
      pose.canCancel = false;
      pose.moveSpeedMult = 0.06;
      break;
    }
    case 'thermal_recovery': {
      const recElapsed = t - state.wave2End;
      const k = smoothstep(0, TUNING.recoverySec, recElapsed);
      pose.animState = 'p2_thermal_vent';
      pose.wingFormation = 'normal';
      pose.hoverHeightOffset = lerp(TUNING.hoverHeightBonus, 0.0, smoothstep(0, 0.35, recElapsed));
      pose.wingSpread = lerp(0.95, 0.45, k);
      pose.wingTilt = -0.35 * (1.0 - k);
      pose.fanRpm = lerp(2.8, 0.8, k);
      pose.heatGlow = lerp(0.95, 0.25, k);
      pose.coreIntensity = lerp(0.7, 0.3, k);
      pose.ventSteam = clamp(1.0 - k * 1.15, 0, 1);
      pose.hyperArmor = TUNING.hyperArmorRecovery;
      pose.poiseMult = TUNING.recoveryPoiseMult;
      pose.canCancel = recElapsed >= TUNING.cancelableRecoveryAt;
      pose.moveSpeedMult = TUNING.recoveryMoveSpeedMult;
      break;
    }
    default: {
      pose.animState = 'p2_idle';
      pose.wingFormation = 'normal';
      pose.hoverHeightOffset = 0;
      pose.wingSpread = 0.45;
      pose.wingTilt = 0;
      pose.fanRpm = 1.0;
      pose.heatGlow = 0.25;
      pose.coreIntensity = 0.4;
      pose.ventSteam = 0;
      pose.hyperArmor = 0;
      pose.poiseMult = 1.0;
      pose.canCancel = true;
      pose.moveSpeedMult = 1.0;
    }
  }
}

// ---------------------------------------------------------------------------
// 5. STANDALONE DETERMINISTIC HITBOX EVALUATION & TELEMETRY
// ---------------------------------------------------------------------------

export function evaluateTargetHit(state, target, ctx = null) {
  if (!state || !target || target.hp <= 0 || target.state === 'dead' || target.actionState === 'DEAD') return null;

  const targetId = target.id || 'employee';
  const tx = target.x || 0;
  const ty = target.y || 0;
  const tz = target.z || 0;
  const tRadius = (target.stats && target.stats.radius) || target.radius || 0.48;

  let lockedWaves = state.hitLocks.get(targetId);
  if (!lockedWaves) {
    lockedWaves = new Set();
    state.hitLocks.set(targetId, lockedWaves);
  }

  let matched = null;

  if (!lockedWaves.has(1) && ty <= TUNING.beamMaxHeight) {
    for (let i = 0; i < state.wave1Segments.length; i++) {
      const seg = state.wave1Segments[i];
      if (!seg.isActive || seg.drawProgress < 0.25) continue;
      const ex = lerp(seg.ax, seg.bx, seg.drawProgress);
      const ez = lerp(seg.az, seg.bz, seg.drawProgress);
      const res = pointToSegmentXZ(tx, tz, seg.ax, seg.az, ex, ez, state._segTmp);
      if (res.dist <= seg.radius + tRadius) {
        matched = {
          wave: 1,
          sourceId: seg.id,
          damage: TUNING.wave1Damage,
          poiseDamage: TUNING.wave1PoiseDamage,
          guardStaminaDmg: TUNING.wave1GuardStaminaDmg,
          hitstop: TUNING.hitstopWave1,
          knockback: 5.5,
          normalX: res.normalX,
          normalZ: res.normalZ,
          impactX: res.closestX,
          impactY: Math.max(1.1, ty + 1.0),
          impactZ: res.closestZ,
        };
        break;
      }
    }
  }

  if (!matched && !lockedWaves.has(2) && ty <= TUNING.beamMaxHeight) {
    for (let i = 0; i < state.wave2Segments.length; i++) {
      const seg = state.wave2Segments[i];
      if (!seg.isActive || seg.drawProgress < 0.2) continue;
      const ex = lerp(seg.ax, seg.bx, seg.drawProgress);
      const ez = lerp(seg.az, seg.bz, seg.drawProgress);
      const res = pointToSegmentXZ(tx, tz, seg.ax, seg.az, ex, ez, state._segTmp);
      if (res.dist <= seg.radius + tRadius) {
        matched = {
          wave: 2,
          sourceId: seg.id,
          damage: TUNING.wave2Damage,
          poiseDamage: TUNING.wave2PoiseDamage,
          guardStaminaDmg: TUNING.wave2GuardStaminaDmg,
          hitstop: TUNING.hitstopWave2,
          knockback: 7.5,
          normalX: res.normalX,
          normalZ: res.normalZ,
          impactX: res.closestX,
          impactY: Math.max(1.1, ty + 1.0),
          impactZ: res.closestZ,
        };
        break;
      }
    }
  }

  if (!matched && !lockedWaves.has(3)) {
    for (let i = 0; i < state.shatterZones.length; i++) {
      const sh = state.shatterZones[i];
      if (!sh.isActive) continue;
      const dx = tx - sh.x;
      const dz = tz - sh.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= sh.radius + tRadius) {
        const nx = dist > 1e-5 ? dx / dist : 0;
        const nz = dist > 1e-5 ? dz / dist : 1;
        matched = {
          wave: 3,
          sourceId: sh.id,
          damage: TUNING.shatterDamage,
          poiseDamage: TUNING.shatterPoiseDamage,
          guardStaminaDmg: TUNING.shatterGuardStaminaDmg,
          hitstop: TUNING.hitstopWave1,
          knockback: 6.5,
          normalX: nx,
          normalZ: nz,
          impactX: sh.x + nx * Math.min(dist, sh.radius),
          impactY: 1.4,
          impactZ: sh.z + nz * Math.min(dist, sh.radius),
        };
        break;
      }
    }
  }

  if (!matched) return null;

  if (target.isInvulnerable) {
    lockedWaves.add(matched.wave);
    const dodgeResult = {
      hit: false,
      reason: 'DODGED_IFRAMES',
      wave: matched.wave,
      sourceId: matched.sourceId,
      damage: 0,
      poiseDamage: 0,
      hitstop: 0,
      impactX: matched.impactX,
      impactY: matched.impactY,
      impactZ: matched.impactZ,
    };
    pushEvent(state, ctx, 'combat:resolve', dodgeResult);
    return dodgeResult;
  }

  lockedWaves.add(matched.wave);

  const holdMult = 1.0 + (state.holdBonusSec / TUNING.holdMaxSec) * (TUNING.holdDelayMaxBonusMult - 1.0);
  let damage = matched.damage * holdMult;
  let poiseDamage = matched.poiseDamage;
  let hitstop = matched.hitstop;
  let ultGain = TUNING.ultGainOnHit;
  let reason = 'HIT';

  if (target.isBlocking) {
    const stam = typeof target.stamina === 'number' ? target.stamina : 50;
    const blockMult = (target.defense && target.defense.blockDamageMult) || 0.25;
    if (stam <= matched.guardStaminaDmg) {
      reason = 'GUARD_BREAK';
      damage = damage * 0.85;
      poiseDamage = matched.poiseDamage * 1.5;
      hitstop = TUNING.hitstopSpecial;
      ultGain = TUNING.ultGainOnRollCatch;
    } else {
      reason = 'BLOCKED';
      damage = damage * blockMult;
      poiseDamage = matched.poiseDamage * 0.35;
      hitstop = 0.045;
    }
  } else {
    const isHealing = Boolean(target.isHealing || target.actionState === 'HEALING' || target.state === 'heal');
    const isExhausted = Boolean(target.isExhausted || target.actionState === 'EXHAUSTED' || target.state === 'exhausted');
    const timeSinceIFrames = typeof target.timeSinceIFramesEnd === 'number'
      ? target.timeSinceIFramesEnd
      : (target.state === 'roll' ? 0.05 : 999);
    const isRollCatch = timeSinceIFrames >= 0 && timeSinceIFrames <= TUNING.rollCatchWindowSec;

    if (isHealing) {
      reason = 'HEAL_INTERCEPT';
      damage *= TUNING.healInterceptMult;
      poiseDamage *= 1.35;
      hitstop = TUNING.hitstopSpecial;
      ultGain = TUNING.ultGainOnHealIntercept;
    } else if (isRollCatch) {
      reason = 'ROLL_CATCH';
      damage *= TUNING.rollCatchMult;
      poiseDamage *= 1.30;
      hitstop = TUNING.hitstopSpecial;
      ultGain = TUNING.ultGainOnRollCatch;
    } else if (isExhausted) {
      reason = 'EXHAUSTED_PUNISH';
      damage *= TUNING.exhaustedPunishMult;
      poiseDamage *= 1.25;
      hitstop = Math.max(hitstop, 0.09);
      ultGain = TUNING.ultGainOnRollCatch;
    }
  }

  const dealtSoFar = state.damageByTarget.get(targetId) || 0;
  const remainingCap = Math.max(0, TUNING.maxTotalDamagePerCast - dealtSoFar);
  const finalDamage = Math.min(Math.round(damage), remainingCap);
  state.damageByTarget.set(targetId, dealtSoFar + finalDamage);

  const result = {
    hit: true,
    reason,
    wave: matched.wave,
    sourceId: matched.sourceId,
    damage: finalDamage,
    poiseDamage: Math.round(poiseDamage),
    guardStaminaDmg: matched.guardStaminaDmg,
    interruptHeal: reason === 'HEAL_INTERCEPT',
    guardBreak: reason === 'GUARD_BREAK',
    hitstop,
    ultGain,
    knockbackX: matched.normalX * matched.knockback,
    knockbackZ: matched.normalZ * matched.knockback,
    impactX: matched.impactX,
    impactY: matched.impactY,
    impactZ: matched.impactZ,
  };

  pushEvent(state, ctx, 'combat:resolve', result);
  pushEvent(state, ctx, 'sfx:play', {
    id: (reason === 'ROLL_CATCH' || reason === 'HEAL_INTERCEPT' || reason === 'GUARD_BREAK')
      ? 'boss_hitstop_crunch'
      : 'boss_hit_heavy',
    x: result.impactX, y: result.impactY, z: result.impactZ,
    gain: 0.92,
  });

  return result;
}

export function getActiveHitboxes(state) {
  if (!isValidPrismState(state)) return [];
  const out = [];
  for (let i = 0; i < state.wave1Segments.length; i++) {
    const s = state.wave1Segments[i];
    if (!s.isActive || s.drawProgress < 0.25) continue;
    out.push({
      id: s.id,
      shape: HITBOX_SHAPE.BEAM,
      wave: 1,
      ax: s.ax, ay: s.ay, az: s.az,
      bx: lerp(s.ax, s.bx, s.drawProgress),
      by: lerp(s.ay, s.by, s.drawProgress),
      bz: lerp(s.az, s.bz, s.drawProgress),
      yaw: s.yaw,
      length: s.length * s.drawProgress,
      radius: s.radius,
      damage: TUNING.wave1Damage,
      poiseDamage: TUNING.wave1PoiseDamage,
      staminaDamage: TUNING.wave1GuardStaminaDmg,
      unparryable: true,
      unblockable: false,
    });
  }
  for (let i = 0; i < state.wave2Segments.length; i++) {
    const s = state.wave2Segments[i];
    if (!s.isActive || s.drawProgress < 0.2) continue;
    out.push({
      id: s.id,
      shape: HITBOX_SHAPE.BEAM,
      wave: 2,
      ax: s.ax, ay: s.ay, az: s.az,
      bx: lerp(s.ax, s.bx, s.drawProgress),
      by: lerp(s.ay, s.by, s.drawProgress),
      bz: lerp(s.az, s.bz, s.drawProgress),
      yaw: s.yaw,
      length: s.length * s.drawProgress,
      radius: s.radius,
      damage: TUNING.wave2Damage,
      poiseDamage: TUNING.wave2PoiseDamage,
      staminaDamage: TUNING.wave2GuardStaminaDmg,
      unparryable: true,
      unblockable: false,
    });
  }
  for (let i = 0; i < state.shatterZones.length; i++) {
    const sh = state.shatterZones[i];
    if (!sh.isActive) continue;
    out.push({
      id: sh.id,
      shape: HITBOX_SHAPE.SPHERE,
      wave: 3,
      x: sh.x, y: sh.y, z: sh.z,
      radius: sh.radius,
      damage: TUNING.shatterDamage,
      poiseDamage: TUNING.shatterPoiseDamage,
      staminaDamage: TUNING.shatterGuardStaminaDmg,
      unparryable: true,
      unblockable: false,
    });
  }
  return out;
}

export function getHazardTelemetry(state) {
  if (!isValidPrismState(state)) {
    return {
      attackId: 'p2_prism_cataclysm',
      stage: 'idle',
      elapsed: 0,
      isRecovering: false,
      recoveryRemaining: 0,
      actualWindup: TUNING.windupSec,
      sweepDir: 'cw',
      sweepAngularVelDeg: 0,
      sweepReversed: false,
      isAntiHealAligned: false,
      segments: [],
      zones: [],
      safePockets: [],
    };
  }
  const segments = [];
  for (let i = 0; i < state.wave1Segments.length; i++) {
    const s = state.wave1Segments[i];
    if (!s.isPreview && !s.isActive) continue;
    segments.push({
      id: s.id,
      wave: 1,
      ax: s.ax, az: s.az, bx: s.bx, bz: s.bz,
      radius: s.radius,
      active: s.isActive,
      timeToIgnite: Math.max(0, s.igniteAt - state.elapsed),
      timeRemaining: Math.max(0, s.activeEnd - state.elapsed),
    });
  }
  for (let i = 0; i < state.wave2Segments.length; i++) {
    const s = state.wave2Segments[i];
    if (!s.isPreview && !s.isActive) continue;
    segments.push({
      id: s.id,
      wave: 2,
      ax: s.ax, az: s.az, bx: s.bx, bz: s.bz,
      radius: s.radius,
      active: s.isActive,
      timeToIgnite: Math.max(0, s.igniteAt - state.elapsed),
      timeRemaining: Math.max(0, s.activeEnd - state.elapsed),
    });
  }
  const zones = [];
  for (let i = 0; i < state.shatterZones.length; i++) {
    const sh = state.shatterZones[i];
    if (!sh.isPreview && !sh.isActive) continue;
    zones.push({
      id: sh.id,
      kind: 'prism_shatter',
      x: sh.x, z: sh.z,
      radius: sh.radius,
      active: sh.isActive,
      timeToIgnite: Math.max(0, sh.igniteAt - state.elapsed),
    });
  }
  return {
    attackId: state.attackId,
    stage: state.stage,
    elapsed: state.elapsed,
    isRecovering: state.stage === 'thermal_recovery',
    recoveryRemaining: state.stage === 'thermal_recovery'
      ? Math.max(0, state.totalDuration - state.elapsed)
      : 0,
    actualWindup: state.windupEnd,
    sweepDir: state.sweepVelDegPerSec >= 0 ? 'cw' : 'ccw',
    sweepAngularVelDeg: state.sweepVelDegPerSec,
    sweepReversed: state.sweepReversed,
    isAntiHealAligned: state.isAntiHealAligned,
    segments,
    zones,
    safePockets: state.safePockets,
  };
}

// ---------------------------------------------------------------------------
// 6. INSTANCED TRIPLE-A CUSTOM GLSL SHADERS (6 Shaders, 9 Total Draw Calls!)
// ---------------------------------------------------------------------------

// Shader 1: Instanced Iridescent Verdant Prism Crystals (5 prisms = 1 draw call!)
const PRISM_VERT_SHADER = /* glsl */ `
  attribute vec4 aPrismData; // x=charge, y=overheat, z=flash, w=alpha

  varying vec3 vNormalW;
  varying vec3 vViewDirW;
  varying vec3 vLocalPos;
  varying vec4 vData;

  void main() {
    vData = aPrismData;
    vLocalPos = position;
    if (aPrismData.w <= 0.001) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      vNormalW = vec3(0.0, 1.0, 0.0);
      vViewDirW = vec3(0.0, 0.0, 1.0);
      return;
    }
    vec4 worldPos = modelMatrix * instanceMatrix * vec4(position, 1.0);
    vNormalW = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
    vViewDirW = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const PRISM_FRAG_SHADER = /* glsl */ `
  uniform float uTime;

  varying vec3 vNormalW;
  varying vec3 vViewDirW;
  varying vec3 vLocalPos;
  varying vec4 vData;

  float triGrid(vec2 p) {
    p *= 7.5;
    float a = abs(fract(p.x) - 0.5);
    float b = abs(fract(p.x * 0.5 + p.y * 0.866025) - 0.5);
    float c = abs(fract(p.x * 0.5 - p.y * 0.866025) - 0.5);
    float d = min(min(a, b), c);
    return 1.0 - smoothstep(0.025, 0.065, d);
  }

  void main() {
    float uCharge   = vData.x;
    float uOverheat = vData.y;
    float uFlash    = vData.z;
    float uAlpha    = vData.w;
    if (uAlpha <= 0.001) discard;

    vec3 N = normalize(vNormalW);
    vec3 V = normalize(vViewDirW);
    float ndotv = clamp(abs(dot(N, V)), 0.0, 1.0);
    float fresnel = pow(1.0 - ndotv, 2.3);

    float phase = ndotv * 4.2 + vLocalPos.y * 1.4 - uTime * 1.6;
    vec3 colObsidian = vec3(0.04, 0.11, 0.08);
    vec3 colEmerald  = vec3(0.24, 1.08, 0.14);
    vec3 colCyan     = vec3(0.05, 0.96, 0.72);
    vec3 colGold     = vec3(1.18, 0.84, 0.28);
    vec3 colMolten   = vec3(1.58, 0.42, 0.12);

    vec3 irid = mix(colEmerald, colCyan, 0.5 + 0.5 * sin(phase));
    irid = mix(irid, colGold, clamp(fresnel * 0.65 + uOverheat * 0.55, 0.0, 1.0));

    float grid = triGrid(vLocalPos.xz + vec2(vLocalPos.y * 0.55));
    float scan = smoothstep(0.88, 1.0, sin(vLocalPos.y * 18.0 - uTime * 11.0));

    float crackWave = sin(vLocalPos.x * 16.0 + vLocalPos.y * 12.0 + uTime * 9.0)
                    * cos(vLocalPos.z * 14.0 - vLocalPos.y * 15.0);
    float cracks = smoothstep(0.55, 0.82, abs(crackWave)) * uOverheat;

    vec3 color = mix(colObsidian, irid, 0.35 + fresnel * 0.85);
    color += irid * grid * (0.45 + uCharge * 1.15);
    color += colEmerald * scan * (0.35 * (1.0 - uCharge * 0.5));
    color += colMolten * cracks * 1.85;

    color *= (0.75 + uCharge * 1.25);
    color += vec3(1.0, 1.35, 0.80) * uFlash;

    float alpha = clamp((0.68 + fresnel * 0.32 + uFlash * 0.25) * uAlpha, 0.0, 1.0);
    gl_FragColor = vec4(color, alpha);
  }
`;

// Shader 2: Instanced Volumetric Multi-Mode Ray-Traced Beams (11 beams = 1 draw call!)
const BEAM_VERT_SHADER = /* glsl */ `
  attribute vec4 aBeamData; // x=mode(0/1/2), y=intensity, z=length, w=progress

  varying vec2 vUv;
  varying vec3 vNormalV;
  varying vec3 vViewPos;
  varying vec4 vData;

  void main() {
    vUv = uv;
    vData = aBeamData;
    if (aBeamData.y <= 0.001 || aBeamData.w <= 0.001) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      vNormalV = vec3(0.0, 0.0, 1.0);
      vViewPos = vec3(0.0, 0.0, 1.0);
      return;
    }
    vec4 mvPos = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    vNormalV = normalize(normalMatrix * mat3(instanceMatrix) * normal);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const BEAM_FRAG_SHADER = /* glsl */ `
  uniform float uTime;

  varying vec2 vUv;
  varying vec3 vNormalV;
  varying vec3 vViewPos;
  varying vec4 vData;

  void main() {
    float uMode      = vData.x;
    float uIntensity = vData.y;
    float uLength    = vData.z;
    float uProgress  = vData.w;

    if (uIntensity <= 0.001 || vUv.y > uProgress) discard;

    vec3 N = normalize(vNormalV);
    vec3 V = normalize(vViewPos);
    float core = clamp(abs(dot(N, V)), 0.0, 1.0);
    float softCore = pow(core, 1.6);
    float hotCore  = pow(core, 4.5);
    float edgeRim  = pow(1.0 - core, 1.5);

    float tipFade = smoothstep(0.0, 0.03, vUv.y) * smoothstep(uProgress, max(0.0, uProgress - 0.04), vUv.y);

    if (uMode < 0.5) {
      float dashCoord = vUv.y * max(2.0, uLength * 2.2) - uTime * 9.5;
      float dash = smoothstep(0.18, 0.30, fract(dashCoord)) * (1.0 - smoothstep(0.72, 0.84, fract(dashCoord)));
      float pulse = 0.86 + 0.10 * sin(uTime * 5.0 + vUv.y * 8.0);
      vec3 previewCol = mix(vec3(0.05, 0.95, 0.72), vec3(0.45, 1.35, 0.35), softCore);
      float alpha = (0.28 + 0.72 * dash) * softCore * uIntensity * pulse * tipFade;
      gl_FragColor = vec4(previewCol * (1.1 + uIntensity * 0.6), alpha);
      return;
    }

    float packetWave = 0.5 + 0.5 * sin(vUv.y * max(4.0, uLength * 1.8) * 3.14159 - uTime * 12.0);
    float microRipple = 0.5 + 0.5 * sin(vUv.y * max(8.0, uLength * 5.5) - uTime * 9.0 + vUv.x * 12.566);
    float surge = 0.90 + 0.16 * packetWave + 0.06 * microRipple;

    float chromaShift = sin(vUv.x * 6.28318 + uTime * 6.0);
    vec3 prismFringe = mix(vec3(0.02, 0.95, 0.85), vec3(0.95, 0.68, 0.22), 0.5 + 0.5 * chromaShift);

    vec3 baseOuter = (uMode > 1.5)
      ? vec3(1.18, 0.84, 0.18)
      : vec3(0.18, 1.28, 0.15);

    vec3 innerCore = (uMode > 1.5)
      ? vec3(2.05, 1.70, 0.80)
      : vec3(1.15, 2.15, 0.95);

    vec3 col = mix(baseOuter, prismFringe, edgeRim * 0.65);
    col = mix(col, innerCore, hotCore);
    col *= surge * (0.62 + uIntensity * 0.58); // the wide beam keeps its green or gold instead of burning out to cream

    float alpha = clamp((softCore * 0.92 + edgeRim * 0.35) * uIntensity * tipFade, 0.0, 1.0);
    gl_FragColor = vec4(col, alpha);
  }
`;

// Shader 3: Instanced Floor Projection & Persistent Molten Scorch Ribbons (11 ribbons = 1 draw call!)
const SCORCH_VERT_SHADER = /* glsl */ `
  attribute vec4 aScorchData; // x=mode(0/1/2/3), y=heat, z=length, w=unused

  varying vec2 vUv;
  varying vec4 vData;

  void main() {
    vUv = uv;
    vData = aScorchData;
    if (aScorchData.y <= 0.001) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  }
`;

const SCORCH_FRAG_SHADER = /* glsl */ `
  uniform float uTime;

  varying vec2 vUv;
  varying vec4 vData;

  void main() {
    float uMode   = vData.x;
    float uHeat   = vData.y;
    float uLength = vData.z;
    if (uHeat <= 0.001) discard;

    float across = abs(vUv.x - 0.5) * 2.0;
    float edgeMask = 1.0 - smoothstep(0.15, 1.0, across);
    float coreLine = 1.0 - smoothstep(0.0, 0.28, across);
    float endFade = smoothstep(0.0, 0.04, vUv.y) * smoothstep(1.0, 0.96, vUv.y);

    // vData.w: 0 = aiming line, 1 = the beam is burning here. It glides from one to the other.
    float ticks = smoothstep(0.2, 0.65, fract(vUv.y * max(2.0, uLength * 2.0) - uTime * 4.0));
    vec3 aimCol = vec3(0.22, 1.0, 0.58) * (0.7 + 0.4 * ticks);
    float aimA = (coreLine * 0.85 + edgeMask * 0.25) * uHeat * endFade;

    float caustic = 0.5 + 0.5 * sin(vUv.y * uLength * 5.2 + sin(vUv.x * 14.0 + uTime * 4.0) * 1.4 - uTime * 5.5);
    vec3 emeraldHot = vec3(0.32, 1.45, 0.22);
    vec3 goldHot    = vec3(1.55, 0.92, 0.24);
    vec3 emberCool  = vec3(0.92, 0.28, 0.06);

    vec3 hotCol = uMode > 1.5 ? goldHot : emeraldHot;
    vec3 col = mix(emberCool, hotCol, clamp(uHeat * 1.15, 0.0, 1.0));
    col += (uMode > 1.5 ? vec3(0.85, 0.62, 0.18) : vec3(0.42, 0.85, 0.30)) * coreLine * uHeat * uHeat;
    col *= (0.82 + 0.28 * caustic);

    float alpha = clamp((edgeMask * 0.75 + coreLine * 0.45) * uHeat * endFade, 0.0, 1.0);
    gl_FragColor = vec4(mix(aimCol, col, vData.w), mix(aimA, alpha, vData.w));
  }
`;

// Shader 4: Instanced Billboard Anamorphic Starburst Flares (6 flares = 1 draw call!)
const FLARE_VERT_SHADER = /* glsl */ `
  attribute vec4 aFlareData; // x=intensity, y=isGold(0..1), z=worldSize, w=phase

  varying vec2 vUv;
  varying vec4 vData;

  void main() {
    vUv = uv;
    vData = aFlareData;
    if (aFlareData.x <= 0.01) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    vec4 mvCenter = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    mvCenter.xy += position.xy * aFlareData.z;
    gl_Position = projectionMatrix * mvCenter;
  }
`;

const FLARE_FRAG_SHADER = /* glsl */ `
  uniform float uTime;

  varying vec2 vUv;
  varying vec4 vData;

  void main() {
    float uIntensity = vData.x;
    float isGold     = vData.y;
    if (uIntensity <= 0.01) discard;

    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    if (r > 1.0) discard;

    float core = exp(-r * r * 11.0);
    float streakH = exp(-abs(p.y) * 18.0) * exp(-abs(p.x) * 2.1);
    float ang = atan(p.y, p.x) + uTime * 0.7 + vData.w;
    float hexRays = pow(max(0.0, cos(ang * 3.0)), 14.0) * exp(-r * 3.2);

    vec3 baseCol = mix(vec3(0.30, 1.0, 0.10), vec3(0.90, 0.72, 0.30), isGold);
    float lum = (core * 1.65 + streakH * 1.1 + hexRays * 0.75) * uIntensity * (1.0 - r);
    vec3 col = mix(baseCol, baseCol * 0.7 + vec3(0.75, 0.75, 0.45), clamp(core * 0.9, 0.0, 1.0));
    gl_FragColor = vec4(col * lum, clamp(lum, 0.0, 1.0));
  }
`;

// Shader 5: Overhead Skylight "Prism Aurora" Volumetric Light Shaft (1 draw call!)
const AURORA_VERT_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalV;
  varying vec3 vViewPos;
  void main() {
    vUv = uv;
    vNormalV = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const AURORA_FRAG_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  varying vec2 vUv;
  varying vec3 vNormalV;
  varying vec3 vViewPos;

  void main() {
    vec3 N = normalize(vNormalV);
    vec3 V = normalize(vViewPos);
    float edge = pow(clamp(abs(dot(N, V)), 0.0, 1.0), 1.4);
    float verticalFade = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.25, vUv.y);
    float ribbons = 0.55 + 0.45 * sin(vUv.x * 18.8495 + uTime * 2.4 + sin(vUv.y * 6.0 - uTime * 3.0));
    vec3 col = mix(vec3(0.08, 0.95, 0.65), vec3(0.32, 1.35, 0.24), vUv.y);
    float alpha = edge * verticalFade * ribbons * uIntensity * 0.34 * smoothstep(1.5, 5.0, length(vViewPos));
    gl_FragColor = vec4(col * (1.1 + uIntensity * 0.5), alpha);
  }
`;

// Shader 6: Instanced Diegetic Floor Prism Anchor Hex-Runes (5 runes = 1 draw call!)
const ANCHOR_RUNE_VERT_SHADER = /* glsl */ `
  attribute vec4 aRuneData; // x=charge, y=overheat, z=alpha, w=phase

  varying vec2 vUv;
  varying vec4 vData;

  void main() {
    vUv = uv;
    vData = aRuneData;
    if (aRuneData.z <= 0.001) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  }
`;

const ANCHOR_RUNE_FRAG_SHADER = /* glsl */ `
  uniform float uTime;

  varying vec2 vUv;
  varying vec4 vData;

  void main() {
    float uCharge   = vData.x;
    float uOverheat = vData.y;
    float uAlpha    = vData.z;
    if (uAlpha <= 0.001) discard;

    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    if (r > 1.0) discard;

    float ang = atan(p.y, p.x);
    float triDist = cos(mod(ang + uTime * 1.4 + vData.w, 2.094395) - 1.047197) * r;
    float triLine = 1.0 - smoothstep(0.015, 0.042, abs(triDist - 0.38));
    float outerRing = 1.0 - smoothstep(0.018, 0.048, abs(r - 0.92));
    float innerPulse = 1.0 - smoothstep(0.0, 0.06, abs(r - fract(uTime * 0.9 + vData.w) * 0.92));

    vec3 colEmerald = vec3(0.28, 1.25, 0.22);
    vec3 colGold    = vec3(1.55, 0.88, 0.22);
    vec3 colDanger  = vec3(1.65, 0.28, 0.18);
    vec3 col = mix(colEmerald, colGold, clamp(uOverheat * 1.1, 0.0, 1.0));
    col = mix(col, colDanger, smoothstep(0.75, 1.0, uOverheat));

    float fill = (1.0 - r) * 0.18 * uOverheat;
    float lum = (outerRing * 0.95 + triLine * 0.85 + innerPulse * 0.45 * uOverheat + fill);
    float alpha = clamp(lum * uAlpha * (0.45 + 0.55 * uCharge), 0.0, 0.92);
    gl_FragColor = vec4(col * (1.0 + uOverheat * 0.6), alpha);
  }
`;

// ---------------------------------------------------------------------------
// 7. ULTRA-LEAN 9-DRAW-CALL THREE.JS VFX RENDERER (Zero Top-Level THREE, Zero GC!)
// ---------------------------------------------------------------------------

const _visualsByScene = new WeakMap();

export function createVisuals(THREE, ctx = {}) {
  const sceneKey = ctx.scene || (ctx.renderer && ctx.renderer.scene) || ctx.rootGroup || null;
  if (sceneKey && _visualsByScene.has(sceneKey)) {
    const existing = _visualsByScene.get(sceneKey);
    if (existing && !existing._disposed) {
      if (ctx && typeof ctx === 'object') ctx._prismVisuals = existing;
      return existing;
    }
  }

  const root = new THREE.Group();
  root.name = 'vfx_p2_02_prism_cataclysm';
  root.visible = false;

  const parent = ctx.rootGroup || ctx.scene || (ctx.renderer && ctx.renderer.scene) || null;
  if (parent) parent.add(root);

  // Reusable scratch objects (ZERO per-frame allocations!)
  const _vA = new THREE.Vector3();
  const _vB = new THREE.Vector3();
  const _vPos = new THREE.Vector3();
  const _vDir = new THREE.Vector3();
  const _vUp = new THREE.Vector3(0, 1, 0);
  const _quat = new THREE.Quaternion();
  const _mat4 = new THREE.Matrix4();
  const _zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
  const _euler = new THREE.Euler();
  const _scale = new THREE.Vector3();
  const _col = new THREE.Color();

  // --- Draw Call 1: 5 Floating Verdant Prisms (1 InstancedMesh + 1 ShaderMaterial) ---
  const PRISM_COUNT = 5;
  const prismGeo = new THREE.OctahedronGeometry(0.66, 0);
  prismGeo.scale(0.82, 1.48, 0.82);
  const prismDataArr = new Float32Array(PRISM_COUNT * 4);
  const prismDataAttr = new THREE.InstancedBufferAttribute(prismDataArr, 4);
  prismGeo.setAttribute('aPrismData', prismDataAttr);
  const prismMat = new THREE.ShaderMaterial({
    vertexShader: PRISM_VERT_SHADER,
    fragmentShader: PRISM_FRAG_SHADER,
    uniforms: { uTime: { value: 0 } },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const prismMesh = new THREE.InstancedMesh(prismGeo, prismMat, PRISM_COUNT);
  prismMesh.frustumCulled = false;
  prismMesh.visible = false;
  root.add(prismMesh);
  const prismBurstSpawned = [false, false, false, false, false];

  // --- Draw Call 2: 10 Copper-Busbar Gyro-Rings (1 InstancedMesh + 1 StandardMaterial) ---
  const ringGeo = new THREE.TorusGeometry(0.92, 0.045, 6, 24);
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xd87a3c,
    metalness: 0.92,
    roughness: 0.22,
    emissive: new THREE.Color(0x28d800),
    emissiveIntensity: 0.38,
  });
  const gyroRings = new THREE.InstancedMesh(ringGeo, ringMat, 10);
  gyroRings.frustumCulled = false;
  gyroRings.visible = false;
  root.add(gyroRings);

  // --- Draw Call 3: 5 Diegetic Floor Anchor Hex-Runes (1 InstancedMesh + 1 ShaderMaterial) ---
  const runeGeo = new THREE.PlaneGeometry(1, 1);
  runeGeo.rotateX(-Math.PI * 0.5);
  const runeDataArr = new Float32Array(PRISM_COUNT * 4);
  const runeDataAttr = new THREE.InstancedBufferAttribute(runeDataArr, 4);
  runeGeo.setAttribute('aRuneData', runeDataAttr);
  const runeMat = new THREE.ShaderMaterial({
    vertexShader: ANCHOR_RUNE_VERT_SHADER,
    fragmentShader: ANCHOR_RUNE_FRAG_SHADER,
    uniforms: { uTime: { value: 0 } },
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const runeMesh = new THREE.InstancedMesh(runeGeo, runeMat, PRISM_COUNT);
  runeMesh.frustumCulled = false;
  runeMesh.visible = false;
  root.add(runeMesh);

  // --- Draw Call 4: 11 Multi-Mode Volumetric Laser Beams (1 InstancedMesh + 1 ShaderMaterial) ---
  const BEAM_COUNT = 11;
  const beamGeo = new THREE.CylinderGeometry(1.0, 1.0, 1.0, 8, 1, true);
  beamGeo.translate(0, 0.5, 0);
  const beamDataArr = new Float32Array(BEAM_COUNT * 4);
  const beamDataAttr = new THREE.InstancedBufferAttribute(beamDataArr, 4);
  beamGeo.setAttribute('aBeamData', beamDataAttr);
  const beamMat = new THREE.ShaderMaterial({
    vertexShader: BEAM_VERT_SHADER,
    fragmentShader: BEAM_FRAG_SHADER,
    uniforms: { uTime: { value: 0 } },
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beamMesh = new THREE.InstancedMesh(beamGeo, beamMat, BEAM_COUNT);
  beamMesh.frustumCulled = false;
  beamMesh.visible = false;
  root.add(beamMesh);

  // --- Draw Call 5: 11 Floor Projection & Molten Scorch Ribbons (1 InstancedMesh + 1 ShaderMaterial) ---
  const ribbonGeo = new THREE.PlaneGeometry(1.0, 1.0, 1, 1);
  ribbonGeo.rotateX(-Math.PI * 0.5);
  ribbonGeo.translate(0, 0, 0.5);
  const scorchDataArr = new Float32Array(BEAM_COUNT * 4);
  const scorchDataAttr = new THREE.InstancedBufferAttribute(scorchDataArr, 4);
  ribbonGeo.setAttribute('aScorchData', scorchDataAttr);
  const scorchMat = new THREE.ShaderMaterial({
    vertexShader: SCORCH_VERT_SHADER,
    fragmentShader: SCORCH_FRAG_SHADER,
    uniforms: { uTime: { value: 0 } },
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const scorchMesh = new THREE.InstancedMesh(ribbonGeo, scorchMat, BEAM_COUNT);
  scorchMesh.frustumCulled = false;
  scorchMesh.visible = false;
  root.add(scorchMesh);

  const scorchPool = Array.from({ length: BEAM_COUNT }, () => ({
    lockedAftermath: false,
    ax: 0, az: 0, bx: 0, bz: 0,
    width: 0.72,
    heat: 0,
    mode: 1,
    length: 10,
  }));

  // --- Draw Call 6: 6 Anamorphic Bounce Starburst Flares (1 InstancedMesh + 1 ShaderMaterial) ---
  const FLARE_COUNT = 6;
  const flareGeo = new THREE.PlaneGeometry(1, 1);
  const flareDataArr = new Float32Array(FLARE_COUNT * 4);
  const flareDataAttr = new THREE.InstancedBufferAttribute(flareDataArr, 4);
  flareGeo.setAttribute('aFlareData', flareDataAttr);
  const flareMat = new THREE.ShaderMaterial({
    vertexShader: FLARE_VERT_SHADER,
    fragmentShader: FLARE_FRAG_SHADER,
    uniforms: { uTime: { value: 0 } },
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const flareMesh = new THREE.InstancedMesh(flareGeo, flareMat, FLARE_COUNT);
  flareMesh.frustumCulled = false;
  flareMesh.visible = false;
  root.add(flareMesh);
  const flareFlash = new Float32Array(FLARE_COUNT);

  // --- Draw Call 7: Overhead Skylight "Prism Aurora" Volumetric Light Shaft (1 Mesh + 1 ShaderMaterial) ---
  const auroraGeo = new THREE.CylinderGeometry(3.2, 0.85, ARENA_CONSTANTS.SKYLIGHT_HEIGHT, 6, 1, true);
  auroraGeo.translate(0, ARENA_CONSTANTS.SKYLIGHT_HEIGHT * 0.5, 0);
  const auroraMat = new THREE.ShaderMaterial({
    vertexShader: AURORA_VERT_SHADER,
    fragmentShader: AURORA_FRAG_SHADER,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0 },
    },
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const auroraMesh = new THREE.Mesh(auroraGeo, auroraMat);
  auroraMesh.frustumCulled = false;
  auroraMesh.visible = false;
  root.add(auroraMesh);

  // --- Draw Call 8: 140 Tumbling Crystal Shatter Shards (1 InstancedMesh) ---
  const SHARD_COUNT = 140;
  const shardGeo = new THREE.TetrahedronGeometry(0.18, 0);
  shardGeo.scale(0.65, 1.85, 0.55);
  const shardMat = new THREE.MeshStandardMaterial({
    color: 0x38ff5a,
    emissive: new THREE.Color(0x4cff1a),
    emissiveIntensity: 1.45,
    metalness: 0.4,
    roughness: 0.12,
  });
  const shardMesh = new THREE.InstancedMesh(shardGeo, shardMat, SHARD_COUNT);
  shardMesh.frustumCulled = false;
  shardMesh.visible = false;
  root.add(shardMesh);

  const shards = Array.from({ length: SHARD_COUNT }, () => ({
    alive: false, age: 0, maxAge: 1.4,
    x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0,
    rx: 0, ry: 0, rz: 0, vrx: 0, vry: 0, vrz: 0, scale: 1,
  }));
  let nextShardIdx = 0;

  let vfxSeed = 401337;
  function nextRand() {
    vfxSeed = (vfxSeed * 1664525 + 1013904223) >>> 0;
    return vfxSeed / 4294967296;
  }

  function spawnPrismShatterBurst(px, py, pz, count = 26) {
    shardMesh.visible = true;
    for (let i = 0; i < count; i++) {
      const idx = nextShardIdx;
      const s = shards[idx];
      nextShardIdx = (nextShardIdx + 1) % SHARD_COUNT;
      const theta = nextRand() * TAU;
      const elev = (nextRand() - 0.15) * 1.15;
      const spd = 4.2 + nextRand() * 9.5;
      s.alive = true;
      s.age = 0;
      s.maxAge = 1.1 + nextRand() * 1.1;
      s.x = px + (nextRand() - 0.5) * 0.4;
      s.y = py + (nextRand() - 0.5) * 0.6;
      s.z = pz + (nextRand() - 0.5) * 0.4;
      s.vx = Math.cos(theta) * Math.cos(elev) * spd;
      s.vy = Math.sin(elev) * spd + 3.2;
      s.vz = Math.sin(theta) * Math.cos(elev) * spd;
      s.rx = nextRand() * TAU;
      s.ry = nextRand() * TAU;
      s.rz = nextRand() * TAU;
      s.vrx = (nextRand() - 0.5) * 16;
      s.vry = (nextRand() - 0.5) * 16;
      s.vrz = (nextRand() - 0.5) * 16;
      s.scale = 0.65 + nextRand() * 1.25;

      const pick = i % 3;
      if (pick === 0) _col.setHex(0x4cff1a);
      else if (pick === 1) _col.setHex(0x00f0a8);
      else _col.setHex(0xe6b84c);
      shardMesh.setColorAt(idx, _col);
    }
    if (shardMesh.instanceColor) shardMesh.instanceColor.needsUpdate = true;
  }

  // --- Draw Call 9: 28 Thermal Throttle Steam Plumes (1 InstancedMesh) ---
  const STEAM_COUNT = 28;
  const steamGeo = new THREE.IcosahedronGeometry(0.28, 1);
  const steamMat = new THREE.MeshBasicMaterial({
    color: 0xc8fff0,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  const steamMesh = new THREE.InstancedMesh(steamGeo, steamMat, STEAM_COUNT);
  steamMesh.frustumCulled = false;
  steamMesh.visible = false;
  root.add(steamMesh);

  const steams = Array.from({ length: STEAM_COUNT }, () => ({
    alive: false, age: 0, maxAge: 0.75,
    x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, scale: 1,
  }));
  let nextSteamIdx = 0;
  let steamTimer = 0;

  // Dynamic Emerald/Gold Bounce PointLight (Zero shadow map cost!)
  const bounceLight = new THREE.PointLight(0x4cff1a, 0, 22, 1.6);
  const _warmLight = new THREE.Color(0xe6b84c);
  bounceLight.castShadow = false;
  root.add(bounceLight);

  // Drawn values glide after the simulated ones: up within about five pictures, down over many
  const shown = {
    rad: new Float32Array(BEAM_COUNT), int: new Float32Array(BEAM_COUNT), draw: new Float32Array(BEAM_COUNT), mode: new Float32Array(BEAM_COUNT),
    pose: Array.from({ length: BEAM_COUNT }, () => [0, 0, 0, 0, 0, 0, 1]),
    hot: new Float32Array(BEAM_COUNT), flare: new Float32Array(FLARE_COUNT), snap: new Float32Array(PRISM_COUNT), gold: 0, shaft: 1, warm: 0,
  };
  let easeStep = 1 / 60;
  const ease = (now, to, up = 15, down = 8) => now + (to - now) * (1 - Math.exp(-easeStep * (to > now ? up : down)));

  function setBeamInstance(idx, ax, ay, az, bx, by, bz, rad, mode, intensity, length, progress) {
    _vA.set(ax, ay, az);
    _vB.set(bx, by, bz);
    _vDir.subVectors(_vB, _vA);
    const len = _vDir.length();
    if (len < 1e-4 || intensity <= 0.001) {
      beamMesh.setMatrixAt(idx, _zeroMat);
      beamDataArr[idx * 4 + 1] = 0;
      return false;
    }
    _vDir.divideScalar(len);
    _quat.setFromUnitVectors(_vUp, _vDir);
    _scale.set(rad, len, rad);
    _mat4.compose(_vA, _quat, _scale);
    beamMesh.setMatrixAt(idx, _mat4);
    const o = idx * 4;
    beamDataArr[o] = mode;
    beamDataArr[o + 1] = intensity;
    beamDataArr[o + 2] = Math.max(1, length);
    beamDataArr[o + 3] = progress;
    return true;
  }

  function setScorchInstance(idx, ax, az, bx, bz, width, mode, heat, length) {
    const dx = bx - ax;
    const dz = bz - az;
    const len = Math.hypot(dx, dz);
    if (len < 1e-4 || heat <= 0.01) {
      scorchMesh.setMatrixAt(idx, _zeroMat);
      scorchDataArr[idx * 4 + 1] = 0;
      return false;
    }
    _vPos.set(ax, 0.032, az);
    _euler.set(0, Math.atan2(dx, dz), 0);
    _quat.setFromEuler(_euler);
    _scale.set(width, 1, len);
    _mat4.compose(_vPos, _quat, _scale);
    scorchMesh.setMatrixAt(idx, _mat4);
    const o = idx * 4;
    scorchDataArr[o] = mode;
    scorchDataArr[o + 1] = heat;
    scorchDataArr[o + 2] = Math.max(1, length);
    scorchDataArr[o + 3] = shown.hot[idx];
    return true;
  }

  /**
   * Extract valid prismState & boss from ALL studio caller signatures:
   *  - update(dt, simStateOrBossOrPrismState, bossOrModel)
   *  - update(simState, dt, vfxOrModel)
   *  - update(prismState, boss, dt, bossModel)
   */
  function resolveUpdateArgs(a1, a2, a3, a4) {
    let dt = 1 / 60;
    let rawState = null;
    let boss = null;
    let bossModel = null;

    if (typeof a1 === 'number') {
      dt = a1;
      rawState = a2 || null;
      boss = rawState?.boss || (a3 && typeof a3.x === 'number' ? a3 : null) || (rawState && typeof rawState.x === 'number' ? rawState : null);
      bossModel = (a3 && a3.anchors ? a3 : null) || a3?.bossModel || a4 || rawState?.bossModel || ctx.bossModel || null;
    } else if (typeof a2 === 'number') {
      // VFXManager default path: rig.update(simState, dt, vfx)
      rawState = a1 || null;
      dt = a2;
      boss = rawState?.boss || null;
      bossModel = a3?.bossModel || rawState?.bossModel || ctx.bossModel || null;
    } else {
      rawState = a1 || null;
      boss = a2 || rawState?.boss || null;
      dt = typeof a3 === 'number' ? a3 : 1 / 60;
      bossModel = (a4 && a4.anchors ? a4 : null) || a4?.bossModel || rawState?.bossModel || ctx.bossModel || null;
    }

    let prismState = null;
    if (isValidPrismState(rawState)) {
      prismState = rawState;
    } else if (isValidPrismState(rawState?.custom?.prismState)) {
      prismState = rawState.custom.prismState;
    } else if (isValidPrismState(rawState?.activeAttack?.custom?.prismState)) {
      prismState = rawState.activeAttack.custom.prismState;
    } else if (isValidPrismState(rawState?.boss?.activeAttack?.custom?.prismState)) {
      prismState = rawState.boss.activeAttack.custom.prismState;
      if (!boss) boss = rawState.boss;
    } else if (
      _latestPrismState &&
      !_latestPrismState.finished &&
      (rawState?.boss?.activeAttack?.attackId === 'p2_prism_cataclysm' ||
        rawState?.activeAttack?.attackId === 'p2_prism_cataclysm')
    ) {
      prismState = _latestPrismState;
    }

    return { dt: clamp(Number.isFinite(dt) ? dt : 1 / 60, 0, 0.05), prismState, boss, bossModel };
  }

  const visuals = {
    root,
    time: 0,
    aftermathActive: false,
    lastStateRef: null,

    update(a1, a2, a3, a4) {
      const { dt: step, prismState: state, boss, bossModel } = resolveUpdateArgs(a1, a2, a3, a4);
      this.time += step;
      const tNow = this.time;

      if (state && state !== this.lastStateRef) {
        this.lastStateRef = state;
        for (let i = 0; i < PRISM_COUNT; i++) prismBurstSpawned[i] = false;
        for (let i = 0; i < BEAM_COUNT; i++) {
          scorchPool[i].lockedAftermath = false;
          scorchPool[i].heat = 0;
        }
      }

      easeStep = step;
      const activeCast = Boolean(isValidPrismState(state) && !state.finished);
      let anyVisible = activeCast;

      // Sync optional @22 Silicon Seraph wing formations & core glow
      if (activeCast && bossModel) {
        const pose = state.bossPose;
        if (typeof bossModel.setWingFormation === 'function') bossModel.setWingFormation(pose.wingFormation, 0.25);
        if (typeof bossModel.setWingSpread === 'function') bossModel.setWingSpread(pose.wingSpread);
        if (typeof bossModel.setFanSpeed === 'function') bossModel.setFanSpeed(pose.fanRpm);
        if (typeof bossModel.setCoreCharge === 'function') bossModel.setCoreCharge(pose.coreIntensity);
        if (typeof bossModel.setOverheat === 'function') bossModel.setOverheat(pose.heatGlow);
      }

      if (activeCast) {
        root.visible = true;
        const deployScale = smoothstep(0.0, 0.30, state.elapsed);
        let ringIdx = 0;
        let visiblePrisms = 0;

        // 1. Update Prisms, Copper Gyro-Rings & Diegetic Floor Anchor Hex-Runes
        prismMat.uniforms.uTime.value = tNow;
        runeMat.uniforms.uTime.value = tNow;

        for (let i = 0; i < PRISM_COUNT; i++) {
          const p = state.prisms[i];
          const po = i * 4;

          if (!p || p.shattered) {
            prismMesh.setMatrixAt(i, _zeroMat);
            prismDataArr[po + 3] = 0;
            runeMesh.setMatrixAt(i, _zeroMat);
            runeDataArr[po + 2] = 0;

            if (p && !prismBurstSpawned[i]) {
              prismBurstSpawned[i] = true;
              spawnPrismShatterBurst(p.x, p.y, p.z, i === 0 ? 36 : 26);
              flareFlash[i] = 1.15;
            }
            gyroRings.setMatrixAt(ringIdx++, _zeroMat);
            gyroRings.setMatrixAt(ringIdx++, _zeroMat);
          } else {
            visiblePrisms++;
            const bob = Math.sin(tNow * 3.8 + i * 1.4) * 0.14;
            const s = (i === 0 ? 1.18 : 0.96) * deployScale;

            _vPos.set(p.x, p.y + bob, p.z);
            _euler.set(Math.sin(tNow * 1.9 + i) * 0.16, p.spinAngle, Math.cos(tNow * 2.1 + i) * 0.12);
            _quat.setFromEuler(_euler);
            _scale.setScalar(s);
            _mat4.compose(_vPos, _quat, _scale);
            prismMesh.setMatrixAt(i, _mat4);
            prismDataArr[po] = p.charge;
            prismDataArr[po + 1] = p.overheat;
            shown.snap[i] = ease(shown.snap[i], p.snapFlash);
            prismDataArr[po + 2] = shown.snap[i];
            prismDataArr[po + 3] = deployScale;

            // Floor anchor hex-rune expanding to exact Shatter Radius during overheat!
            const runeDiam = lerp(2.2, TUNING.shatterRadius * 2.0, smoothstep(0.35, 1.0, p.overheat)) * deployScale;
            _vPos.set(p.x, 0.036, p.z);
            _quat.identity();
            _scale.set(runeDiam, 1, runeDiam);
            _mat4.compose(_vPos, _quat, _scale);
            runeMesh.setMatrixAt(i, _mat4);
            runeDataArr[po] = p.charge;
            runeDataArr[po + 1] = p.overheat;
            runeDataArr[po + 2] = deployScale;
            runeDataArr[po + 3] = i * 1.25;

            for (let r = 0; r < 2; r++) {
              const rScale = s * (r === 0 ? 1.05 : 0.84);
              _euler.set(
                r === 0 ? (tNow * 2.4 + i) : (Math.PI * 0.5 + Math.sin(tNow * 3.1 + i) * 0.5),
                r === 0 ? p.spinAngle * 0.7 : -p.spinAngle * 1.2,
                r === 1 ? (tNow * 3.2 - i) : 0.4
              );
              _quat.setFromEuler(_euler);
              _scale.set(rScale, rScale, rScale);
              _vPos.set(p.x, p.y + bob, p.z);
              _mat4.compose(_vPos, _quat, _scale);
              gyroRings.setMatrixAt(ringIdx++, _mat4);
            }
          }
        }
        prismMesh.visible = visiblePrisms > 0;
        runeMesh.visible = visiblePrisms > 0;
        gyroRings.visible = visiblePrisms > 0;
        if (visiblePrisms > 0) {
          prismMesh.instanceMatrix.needsUpdate = true;
          prismDataAttr.needsUpdate = true;
          runeMesh.instanceMatrix.needsUpdate = true;
          runeDataAttr.needsUpdate = true;
          gyroRings.instanceMatrix.needsUpdate = true;
        }

        // 2. Update Wave 1 (0..5) & Wave 2 (6..10) Instanced Beams + Scorch Ribbons
        let maxBeamIntensity = 0;
        let lightX = state.prisms[0].x;
        let lightZ = state.prisms[0].z;

        let chestX = boss?.x || 0;
        let chestY = (boss?.y || ARENA_CONSTANTS.BASE_HOVER_Y) + 1.55;
        let chestZ = boss?.z || 0;
        const chestAnchor = bossModel?.anchors?.chestCore;
        if (chestAnchor && typeof chestAnchor.getWorldPosition === 'function') {
          chestAnchor.getWorldPosition(_vA);
          chestX = _vA.x;
          chestY = _vA.y;
          chestZ = _vA.z;
        }

        beamMat.uniforms.uTime.value = tNow;
        scorchMat.uniforms.uTime.value = tNow;
        let anyBeam = false;
        let anyScorch = false;

        const w1Len = state.wave1Segments.length;
        const totalSegs = Math.min(BEAM_COUNT, w1Len + state.wave2Segments.length);
        for (let i = 0; i < BEAM_COUNT; i++) {
          const sc = scorchPool[i];
          if (i >= totalSegs) {
            beamMesh.setMatrixAt(i, _zeroMat);
            beamDataArr[i * 4 + 1] = 0;
            scorchMesh.setMatrixAt(i, _zeroMat);
            scorchDataArr[i * 4 + 1] = 0;
            continue;
          }
          const isW2 = i >= w1Len;
          const seg = isW2 ? state.wave2Segments[i - w1Len] : state.wave1Segments[i];
          const ax = (!isW2 && i === 0) ? chestX : seg.ax;
          const ay = (!isW2 && i === 0) ? chestY : seg.ay;
          const az = (!isW2 && i === 0) ? chestZ : seg.az;

          if (seg.isPreview || seg.isActive) {
            const mode = seg.isActive ? (isW2 ? 2.0 : 1.0) : 0.0;
            const radTo = seg.isActive ? (isW2 ? 0.34 : 0.24) * (1.0 + 0.04 * Math.sin(tNow * 6 + i)) : 0.045;
            if (shown.int[i] < 0.01) shown.rad[i] = 0.045;
            shown.rad[i] = ease(shown.rad[i], radTo);
            shown.int[i] = ease(shown.int[i], seg.intensity);
            // The burning beam swells out of the aiming line instead of being drawn anew from its start
            shown.draw[i] = seg.isActive && shown.draw[i] > 0.9 ? 1 : seg.drawProgress;
            shown.mode[i] = mode;
            const pose = shown.pose[i];
            pose[0] = ax; pose[1] = ay; pose[2] = az; pose[3] = seg.bx; pose[4] = seg.by; pose[5] = seg.bz; pose[6] = seg.length;

            if (setBeamInstance(i, ax, ay, az, seg.bx, seg.by, seg.bz, shown.rad[i], mode, shown.int[i], seg.length, shown.draw[i])) {
              anyBeam = true;
            }
            if (seg.isActive && seg.intensity > maxBeamIntensity) {
              maxBeamIntensity = seg.intensity;
              lightX = (ax + seg.bx) * 0.5;
              lightZ = (az + seg.bz) * 0.5;
            }

            sc.ax = ax; sc.az = az;
            sc.bx = seg.bx; sc.bz = seg.bz;
            sc.length = seg.length;
            sc.width = ease(sc.heat > 0.01 ? sc.width : 0.28, seg.isActive ? (isW2 ? 1.15 : 0.78) : 0.28);
            shown.hot[i] = ease(sc.heat > 0.01 ? shown.hot[i] : 0, seg.isActive ? 1 : 0);
            sc.mode = mode;
            sc.heat = ease(sc.heat, seg.isActive ? 1.0 : seg.intensity * 0.75);
            if (seg.isActive) sc.lockedAftermath = true;

            if (setScorchInstance(i, sc.ax, sc.az, sc.bx, sc.bz, sc.width, mode, sc.heat, sc.length)) {
              anyScorch = true;
            }
          } else {
            shown.int[i] = ease(shown.int[i], 0);
            const pose = shown.pose[i];
            if (shown.int[i] > 0.01 && setBeamInstance(i, pose[0], pose[1], pose[2], pose[3], pose[4], pose[5], shown.rad[i], shown.mode[i], shown.int[i], pose[6], shown.draw[i])) {
              anyBeam = true;
            } else {
              shown.draw[i] = 0;
              beamMesh.setMatrixAt(i, _zeroMat);
              beamDataArr[i * 4 + 1] = 0;
            }
            if (sc.lockedAftermath && sc.heat > 0.01) {
              sc.heat = Math.max(0, sc.heat - step / TUNING.scorchAftermathSec);
              if (setScorchInstance(i, sc.ax, sc.az, sc.bx, sc.bz, sc.width, Math.max(1, sc.mode), sc.heat, sc.length)) {
                anyScorch = true;
                anyVisible = true;
              }
            } else {
              scorchMesh.setMatrixAt(i, _zeroMat);
              scorchDataArr[i * 4 + 1] = 0;
            }
          }
        }
        beamMesh.visible = anyBeam;
        if (anyBeam) {
          beamMesh.instanceMatrix.needsUpdate = true;
          beamDataAttr.needsUpdate = true;
        }
        scorchMesh.visible = anyScorch;
        if (anyScorch) {
          scorchMesh.instanceMatrix.needsUpdate = true;
          scorchDataAttr.needsUpdate = true;
        }

        // 3. Update 6 Instanced Starburst Flares (5 prisms + chest core)
        flareMat.uniforms.uTime.value = tNow;
        const isGoldStage = shown.gold = ease(shown.gold, (state.stage === 'refract_shift' || state.stage === 'bounce_wave_2') ? 1.0 : 0.0, 10, 10);
        let anyFlare = false;
        for (let i = 0; i < PRISM_COUNT; i++) {
          const p = state.prisms[i];
          flareFlash[i] = Math.max(flareFlash[i] - step * 4.5, p ? p.snapFlash : 0);
          const baseGlow = (p && !p.shattered && (state.stage === 'bounce_wave_1' || state.stage === 'bounce_wave_2'))
            ? 0.95
            : (p && !p.shattered ? p.charge * 0.35 : 0);
          const intensity = (shown.flare[i] = ease(shown.flare[i], Math.max(flareFlash[i], baseGlow * 0.85), 14, 7));
          const fo = i * 4;
          if (p && intensity > 0.03) {
            anyFlare = true;
            _vPos.set(p.x, p.y, p.z);
            _quat.identity();
            _scale.setScalar(1);
            _mat4.compose(_vPos, _quat, _scale);
            flareMesh.setMatrixAt(i, _mat4);
            flareDataArr[fo] = intensity;
            flareDataArr[fo + 1] = isGoldStage;
            flareDataArr[fo + 2] = (i === 0 ? 4.2 : 3.2) * (0.65 + intensity * 0.65);
            flareDataArr[fo + 3] = i * 0.9;
          } else {
            flareMesh.setMatrixAt(i, _zeroMat);
            flareDataArr[fo] = 0;
          }
        }

        const chestInt = (shown.flare[5] = ease(shown.flare[5], (state.stage === 'bounce_wave_1')
          ? 1.0
          : (state.stage === 'ray_lock' ? 0.6 : (state.stage === 'bounce_wave_2' ? 1.1 : 0)), 12, 7));
        const cfo = 5 * 4;
        if (chestInt > 0.03) {
          anyFlare = true;
          _vPos.set(chestX, chestY, chestZ);
          _quat.identity();
          _scale.setScalar(1);
          _mat4.compose(_vPos, _quat, _scale);
          flareMesh.setMatrixAt(5, _mat4);
          flareDataArr[cfo] = chestInt;
          flareDataArr[cfo + 1] = shown.gold;
          flareDataArr[cfo + 2] = 3.8;
          flareDataArr[cfo + 3] = 0.0;
        } else {
          flareMesh.setMatrixAt(5, _zeroMat);
          flareDataArr[cfo] = 0;
        }
        flareMesh.visible = anyFlare;
        if (anyFlare) {
          flareMesh.instanceMatrix.needsUpdate = true;
          flareDataAttr.needsUpdate = true;
        }

        // 4. Overhead Skylight Prism Aurora Shaft (shifts onto Convergence X-Vertex during Overclocked Wave 2!)
        const zcActive = Boolean(state.zenithColumn?.enabled && (state.zenithColumn.isPreview || state.zenithColumn.isActive));
        const auroraTarget = zcActive
          ? (state.zenithColumn.isActive ? 1.45 : 0.72)
          : (state.stage === 'bounce_wave_1' || state.stage === 'bounce_wave_2')
            ? 1.0
            : (state.stage === 'ray_lock' || state.stage === 'refract_shift') ? 0.55 : 0.0;
        const shaftX = zcActive ? state.zenithColumn.x : state.prisms[0].x;
        const shaftZ = zcActive ? state.zenithColumn.z : state.prisms[0].z;
        // The shaft of light fades at its old place before it stands at the new one
        const moving = auroraMat.uniforms.uIntensity.value > 0.03 && Math.hypot(shaftX - auroraMesh.position.x, shaftZ - auroraMesh.position.z) > 0.6;
        const auroraCur = ease(auroraMat.uniforms.uIntensity.value, moving ? 0 : Math.min(auroraTarget, 1.1), 7, moving ? 22 : 8);
        auroraMat.uniforms.uIntensity.value = auroraCur;
        auroraMat.uniforms.uTime.value = tNow;
        if (auroraCur > 0.02) {
          auroraMesh.visible = true;
          if (!moving) auroraMesh.position.set(shaftX, 0.2, shaftZ);
          const shaftScaleXZ = (shown.shaft = ease(shown.shaft, zcActive && state.zenithColumn.isActive ? 1.45 : 1.0, 10, 6));
          auroraMesh.scale.set(shaftScaleXZ, 1, shaftScaleXZ);
        } else {
          auroraMesh.visible = false;
        }

        // 5. Dynamic Bounce PointLight
        if (bounceLight.intensity < 0.05) bounceLight.position.set(lightX, 2.8, lightZ);
        bounceLight.position.x = ease(bounceLight.position.x, lightX, 8, 8);
        bounceLight.position.z = ease(bounceLight.position.z, lightZ, 8, 8);
        shown.warm = ease(shown.warm, state.stage === 'bounce_wave_2' ? 1 : 0, 8, 8);
        bounceLight.color.setHex(0x4cff1a).lerp(_warmLight, shown.warm);
        bounceLight.intensity = ease(bounceLight.intensity, maxBeamIntensity * 10.5, 14, 7);

        // 6. Thermal Throttle Steam Plumes (anchored directly to @22 exhaustVents[0..5] when present!)
        if (state.stage === 'thermal_recovery' && state.bossPose.ventSteam > 0.05 && boss) {
          steamTimer += step;
          if (steamTimer >= 0.032) {
            steamTimer = 0;
            const st = steams[nextSteamIdx];
            const ventIdx = nextSteamIdx % 6;
            nextSteamIdx = (nextSteamIdx + 1) % STEAM_COUNT;
            const vents = bossModel?.anchors?.exhaustVents;
            const ventAnchor = Array.isArray(vents) ? vents[ventIdx] : null;
            st.alive = true;
            st.age = 0;
            st.maxAge = 0.55 + nextRand() * 0.35;
            if (ventAnchor && typeof ventAnchor.getWorldPosition === 'function') {
              ventAnchor.getWorldPosition(_vA);
              st.x = _vA.x;
              st.y = _vA.y;
              st.z = _vA.z;
              const dx = _vA.x - (boss.x || 0);
              const dz = _vA.z - (boss.z || 0);
              st.vx = dx * 1.1 + (nextRand() - 0.5) * 0.6;
              st.vy = 1.8 + nextRand() * 1.3;
              st.vz = dz * 1.1 + (nextRand() - 0.5) * 0.6;
            } else {
              const side = (nextSteamIdx % 2 === 0 ? 1 : -1);
              const rX = Math.cos(boss.yaw || 0) * side * (0.9 + nextRand() * 1.1);
              const rZ = -Math.sin(boss.yaw || 0) * side * (0.9 + nextRand() * 1.1);
              st.x = (boss.x || 0) + rX;
              st.y = (boss.y || ARENA_CONSTANTS.BASE_HOVER_Y) + 1.5 + nextRand() * 0.6;
              st.z = (boss.z || 0) + rZ;
              st.vx = rX * 1.4;
              st.vy = 1.6 + nextRand() * 1.4;
              st.vz = rZ * 1.4;
            }
            st.scale = 0.5 + nextRand() * 0.6;
          }
        }
      } else {
        // Inactive or null/generic state: cleanly hide transient visuals & cool aftermath scorch lines!
        prismMesh.visible = false;
        runeMesh.visible = false;
        gyroRings.visible = false;
        beamMesh.visible = false;
        flareMesh.visible = false;
        auroraMesh.visible = false;
        bounceLight.intensity = Math.max(0, bounceLight.intensity - step * 24);
        for (let i = 0; i < FLARE_COUNT; i++) flareFlash[i] = Math.max(0, flareFlash[i] - step * 4.5);
        shown.int.fill(0);
        shown.draw.fill(0);
        shown.flare.fill(0);
        shown.snap.fill(0);

        let anyScorch = false;
        scorchMat.uniforms.uTime.value = tNow;
        for (let i = 0; i < BEAM_COUNT; i++) {
          const sc = scorchPool[i];
          if (sc.lockedAftermath && sc.heat > 0.01) {
            sc.heat = Math.max(0, sc.heat - step / TUNING.scorchAftermathSec);
            if (setScorchInstance(i, sc.ax, sc.az, sc.bx, sc.bz, sc.width, Math.max(1, sc.mode), sc.heat, sc.length)) {
              anyScorch = true;
              anyVisible = true;
            }
          } else {
            scorchMesh.setMatrixAt(i, _zeroMat);
            scorchDataArr[i * 4 + 1] = 0;
          }
        }
        scorchMesh.visible = anyScorch;
        if (anyScorch) {
          scorchMesh.instanceMatrix.needsUpdate = true;
          scorchDataAttr.needsUpdate = true;
        }
      }

      // 7. Step Tumbling Crystal Shatter Shards (1 InstancedMesh)
      let aliveShards = 0;
      for (let i = 0; i < SHARD_COUNT; i++) {
        const s = shards[i];
        if (!s.alive) {
          shardMesh.setMatrixAt(i, _zeroMat);
          continue;
        }
        s.age += step;
        if (s.age >= s.maxAge) {
          s.alive = false;
          shardMesh.setMatrixAt(i, _zeroMat);
          continue;
        }
        aliveShards++;
        s.vy -= 18.5 * step;
        s.x += s.vx * step;
        s.y += s.vy * step;
        s.z += s.vz * step;
        if (s.y < 0.09) {
          s.y = 0.09;
          s.vy = Math.abs(s.vy) * 0.36;
          s.vx *= 0.72;
          s.vz *= 0.72;
        }
        s.rx += s.vrx * step;
        s.ry += s.vry * step;
        s.rz += s.vrz * step;
        const shrink = 1.0 - smoothstep(0.68, 1.0, s.age / s.maxAge);
        _euler.set(s.rx, s.ry, s.rz);
        _quat.setFromEuler(_euler);
        _vPos.set(s.x, s.y, s.z);
        _scale.setScalar(s.scale * shrink);
        _mat4.compose(_vPos, _quat, _scale);
        shardMesh.setMatrixAt(i, _mat4);
      }
      shardMesh.visible = aliveShards > 0;
      if (aliveShards > 0) {
        shardMesh.instanceMatrix.needsUpdate = true;
        anyVisible = true;
      }

      // 8. Step Thermal Throttle Steam Plumes (1 InstancedMesh)
      let aliveSteams = 0;
      for (let i = 0; i < STEAM_COUNT; i++) {
        const st = steams[i];
        if (!st.alive) {
          steamMesh.setMatrixAt(i, _zeroMat);
          continue;
        }
        st.age += step;
        if (st.age >= st.maxAge) {
          st.alive = false;
          steamMesh.setMatrixAt(i, _zeroMat);
          continue;
        }
        aliveSteams++;
        st.x += st.vx * step;
        st.y += st.vy * step;
        st.z += st.vz * step;
        st.vx *= 0.94;
        st.vz *= 0.94;
        const p = st.age / st.maxAge;
        const scVal = st.scale * (0.7 + p * 1.9) * (1.0 - smoothstep(0.55, 1.0, p));
        _vPos.set(st.x, st.y, st.z);
        _quat.identity();
        _scale.setScalar(Math.max(0.001, scVal));
        _mat4.compose(_vPos, _quat, _scale);
        steamMesh.setMatrixAt(i, _mat4);
      }
      steamMesh.visible = aliveSteams > 0;
      if (aliveSteams > 0) {
        steamMesh.instanceMatrix.needsUpdate = true;
        anyVisible = true;
      }

      this.aftermathActive = anyVisible;
      root.visible = anyVisible;
    },

    dispose() {
      this._disposed = true;
      if (sceneKey && _visualsByScene.get(sceneKey) === this) {
        _visualsByScene.delete(sceneKey);
      }
      if (root.parent) root.parent.remove(root);
      prismGeo.dispose(); prismMat.dispose();
      ringGeo.dispose(); ringMat.dispose();
      runeGeo.dispose(); runeMat.dispose();
      beamGeo.dispose(); beamMat.dispose();
      ribbonGeo.dispose(); scorchMat.dispose();
      flareGeo.dispose(); flareMat.dispose();
      auroraGeo.dispose(); auroraMat.dispose();
      shardGeo.dispose(); shardMat.dispose();
      steamGeo.dispose(); steamMat.dispose();
    },
  };

  if (sceneKey) {
    _visualsByScene.set(sceneKey, visuals);
  }
  if (ctx && typeof ctx === 'object') {
    ctx._prismVisuals = visuals;
  }
  return visuals;
}

// ---------------------------------------------------------------------------
// 8. ENGINE HOOK BRIDGE (Unified across GameEngine, P2Registry & BossController)
// ---------------------------------------------------------------------------

function ensurePrismState(ctx) {
  if (!ctx) return null;
  const bag = ctx.custom || ctx.scratch || (ctx.boss?.activeAttack?.custom) || null;
  if (!bag) return null;
  if (!bag.prismState) {
    bag.prismState = createAttackState(ctx.boss, ctx.target || null, {
      arenaRadius: ARENA_CONSTANTS.ARENA_RADIUS,
    });
  }
  _latestPrismState = bag.prismState;
  return bag.prismState;
}

// ---------------------------------------------------------------------------
// 9. CANONICAL ATTACK DEFINITION EXPORT (100% Spec & QA Compliant)
// ---------------------------------------------------------------------------

export const attackDef = {
  id: 'p2_prism_cataclysm',
  index: 2,
  phase: 2,
  slot: 'KEYNOTE_HOLD',
  charterSlot: 'slot3_hold',
  name: 'Ray-Traced Prism Cataclysm',
  shortName: 'Prism Cataclysm',
  subtitle: 'Path-Traced Global Illumination Lattice',
  category: 'area',
  shortDesc: 'Master emerald beam ricochets across 5 floating prisms into a steerable web, then inverts through safe pockets before shattering.',

  windupSec: TUNING.windupSec,
  holdMaxSec: TUNING.holdMaxSec,
  activeSec: TUNING.activeSec,
  recoverySec: TUNING.recoverySec,
  cooldownSec: TUNING.cooldownSec,
  heatCost: TUNING.heatCost,
  overclockGain: TUNING.overclockGain,
  overclockCost: 0,
  minRange: 4.0,
  maxRange: 17.5,
  trackingSpeedMult: 0.38,
  hyperArmor: TUNING.hyperArmorChannel,
  hyperArmorMult: 0.35,
  hasHyperArmor: true,
  canFeint: true,
  isDelayedRollCatch: true,
  isAntiHeal: true,
  isGrab: false,
  isUnblockable: false,
  unparryable: true,
  maxComboSteps: 1,

  holdWindow: {
    minSec: TUNING.holdMinSec,
    maxSec: TUNING.holdMaxSec,
    trackRateRad: TUNING.lockTrackRateRad,
    bonusDamageMult: TUNING.holdDelayMaxBonusMult,
  },

  tags: [
    'beam',
    'area',
    'multi_beat',
    'delayed_roll_catch',
    'anti_heal',
    'steerable',
    'room_wreck',
  ],
  worklinkTags: [
    'beam',
    'area',
    'multi_beat',
    'delayed_roll_catch',
    'anti_heal',
    'steerable',
    'room_wreck',
  ],

  telegraph: {
    shape: TELEGRAPH_SHAPE.LINE,
    length: 16.5,
    width: 1.15,
    color: '#4cff1a',
    followBoss: true,
    lockBeforeActiveSec: TUNING.lockBeforeActiveSec,
  },

  hitboxes: [
    {
      shape: HITBOX_SHAPE.BEAM,
      length: 4.2,
      width: 1.0,
      radius: TUNING.wave1BeamRadius,
      offsetForward: 2.0,
      offsetRight: 0,
      damage: TUNING.wave1Damage,
      staminaDamage: TUNING.wave1GuardStaminaDmg,
      poiseDamage: TUNING.wave1PoiseDamage,
      knockback: 5.5,
      damageType: DAMAGE_TYPE.SILICON_ENERGY,
      unblockable: false,
      unparryable: true,
      destroysProps: true,
      hitDelaySec: 0,
      durationSec: 0.34,
    },
  ],

  animId: 'p2_prism_cataclysm',
  poseHint: 'p2_prism_deploy',
  voiceKey: 'jett_p2_prism_cataclysm',
  sfxWindup: 'p2_02_prism_chime',
  sfxActive: 'p2_02_prism_beam',
  sfxImpact: 'p2_02_prism_shatter',
  audio: {
    telegraph: 'p2_02_prism_chime',
    beam: 'p2_02_prism_beam',
    bounce: 'p2_02_prism_bounce',
    shatter: 'p2_02_prism_shatter',
    vent: 'p2_09_thermal_vent',
    hit: 'boss_hit_heavy',
    hitSpecial: 'boss_hitstop_crunch',
  },

  worklink: {
    learnKey: 'p2_prism_cataclysm',
    counterHint: 'sprint_inner_flank_and_iframe_convergence',
    hasDelayedFollowup: true,
    isSteerable: true,
    isAntiHeal: true,
    chatCallouts: {
      firstSeen: 'Are those floating crystals?! Watch the laser bounce!',
      learned: 'Wave 2 cuts straight through the Wave 1 safe pockets — rush his flank!',
      spam: 'Prism Cataclysm again! Sprint inside his wings and punish the steam vent!',
      feinted: 'Wait—he reversed the prism sweep mid-beam?!',
      antiHeal: 'Do NOT sip espresso when the Apex Prism locks onto you!',
    },
  },

  tuning: TUNING,

  onWindup(ctx) {
    const bag = ctx.custom || ctx.scratch;
    const st = createAttackState(ctx.boss, ctx.target || null, {
      arenaRadius: ARENA_CONSTANTS.ARENA_RADIUS,
    });
    if (bag) bag.prismState = st;
    stepAttackState(st, 0, ctx.boss, ctx.target || null, ctx.input || null, ctx);
  },

  onTick(ctx) {
    if (typeof ctx?.wasEmitted === 'function') return; // the engine's second call: the controller has stepped it already
    const st = ensurePrismState(ctx);
    if (!st) return;
    stepAttackState(st, ctx.dt || 1 / 60, ctx.boss, ctx.target || null, ctx.input || null, ctx);
  },

  onActive(ctx) {
    const st = ensurePrismState(ctx);
    if (!st) return;
    // Called twice in the same step: first by the boss-controller (picture, sound, clock), then by the engine (it brings
    // wasEmitted), and only the engine's ctx can hit. It is kept: every later beam and shatter hits through it.
    if (typeof ctx.wasEmitted === 'function') {
      st.hitCtx = ctx;
      const seg = st.wave1Segments[0];
      seg.hitbox = emitEngineBeamHitbox(
        ctx, seg, Math.round(TUNING.wave1Damage * holdDamageMult(st)),
        TUNING.wave1GuardStaminaDmg, TUNING.wave1PoiseDamage, 5.5, Math.max(0.12, seg.activeEnd - st.elapsed), false
      );
      return;
    }
    if (st.elapsed < st.windupEnd) {
      const jumpDt = Math.max(0, st.windupEnd - st.elapsed + 0.001);
      stepAttackState(st, jumpDt, ctx.boss, ctx.target || null, ctx.input || null, ctx);
    }
  },

  onRecovery(ctx) {
    const st = ensurePrismState(ctx);
    if (!st) return;
    if (st.elapsed < st.wave2End) {
      st.elapsed = st.wave2End;
      st.stage = 'thermal_recovery';
    }
    if (typeof ctx.setPoseHint === 'function') ctx.setPoseHint('p2_thermal_vent');
    if (typeof ctx.setBossHoverY === 'function') ctx.setBossHoverY(ARENA_CONSTANTS.BASE_HOVER_Y);
  },

  onHit(ctx, hitResult) {
    const target = ctx?.target;
    const wasHealing = Boolean(
      hitResult?.reason === 'HEAL_INTERCEPT' ||
      target?.isHealing ||
      target?.actionState === 'HEALING'
    );
    if (wasHealing && typeof ctx?.shatterTargetFlask === 'function') {
      ctx.shatterTargetFlask(3.5);
    }
    if (typeof ctx?.emitSfx === 'function') {
      const special = wasHealing || hitResult?.reason === 'ROLL_CATCH' || hitResult?.reason === 'GUARD_BREAK';
      ctx.emitSfx(special ? 'boss_hitstop_crunch' : 'boss_hit_heavy', {
        x: target?.x ?? 0,
        z: target?.z ?? 0,
      });
    }
  },

  onFeint(ctx) {
    const st = ensurePrismState(ctx);
    if (!st) return;
    st.feinted = true;
    st.cancelled = true;
    st.finished = true;
    st.stage = 'finished';
    for (let i = 0; i < st.prisms.length; i++) st.prisms[i].shattered = true;
    if (typeof ctx?.emitSfx === 'function') {
      ctx.emitSfx('p2_02_prism_shatter', { x: ctx.boss?.x || 0, z: ctx.boss?.z || 0, volume: 0.45, pitch: 1.45 });
    }
    if (typeof ctx?.setBossHoverY === 'function') {
      ctx.setBossHoverY(ARENA_CONSTANTS.BASE_HOVER_Y);
    }
  },

  onStaggerCancel(ctx) {
    const st = ensurePrismState(ctx);
    if (!st) return;
    st.staggeredOut = true;
    st.cancelled = true;
    st.finished = true;
    st.stage = 'finished';
    for (let i = 0; i < st.prisms.length; i++) st.prisms[i].shattered = true;
    if (typeof ctx?.emitSfx === 'function') {
      ctx.emitSfx('p2_02_prism_shatter', { x: ctx.boss?.x || 0, z: ctx.boss?.z || 0, volume: 0.72, pitch: 0.85 });
    }
    if (typeof ctx?.setBossHoverY === 'function') {
      ctx.setBossHoverY(ARENA_CONSTANTS.BASE_HOVER_Y);
    }
  },

  onPersistentTick(ctx, dt) {
    // Gracefully expire stale aftermath reference and keep boss grounded if attack ended mid-hover
    if (!_latestPrismState || !_latestPrismState.finished) return;
    const step = typeof dt === 'number' && Number.isFinite(dt) ? dt : 1 / 60;
    _latestPrismState._aftermathAge = (_latestPrismState._aftermathAge || 0) + step;
    if (_latestPrismState._aftermathAge > TUNING.scorchAftermathSec + 1.5) {
      _latestPrismState = null;
    }
  },

  // BossController (@19) lifecycle hook aliases (unbound-safe — never relies on `this`!)
  onWindupStart(attackCtx) {
    attackDef.onWindup(attackCtx);
  },
  onWindupTick(attackCtx, dt) {
    attackDef.onTick({ ...attackCtx, dt: dt || 1 / 60 });
  },
  onActiveStart(attackCtx) {
    attackDef.onActive(attackCtx);
  },
  onActiveTick(attackCtx, dt) {
    attackDef.onTick({ ...attackCtx, dt: dt || 1 / 60 });
  },

  // Standalone Pure-Sim API
  createState: createAttackState,
  step: stepAttackState,
  evaluateHit: evaluateTargetHit,
  getActiveHitboxes,
  getHazardTelemetry,
  getBossPose(state) {
    return state ? state.bossPose : null;
  },
  isFinished(state) {
    return !state || state.finished;
  },

  // Browser-Only Procedural Three.js Visual Hooks (9 Draw Calls, 6 ShaderMaterials, Zero GC!)
  createVisuals(THREE, ctx) {
    return createVisuals(THREE, ctx);
  },

  updateVisuals(arg1, arg2, arg3, arg4) {
    // Path 1: VFXManager / P2Registry with ctrl directly: (THREE, ctrl, simState, dt)
    if (arg2 && typeof arg2 === 'object' && typeof arg2.update === 'function') {
      const dt = typeof arg4 === 'number' ? arg4 : 1 / 60;
      arg2.update(dt, arg3, arg3?.boss || null, arg2.bossModel || arg3?.bossModel || null);
      return;
    }
    // Path 2: VFXManager with ctx holding _prismVisuals: (THREE, ctx, simState, dt)
    if (arg2 && typeof arg2 === 'object' && arg2._prismVisuals) {
      const visuals = arg2._prismVisuals;
      const simState = arg3;
      const dt = typeof arg4 === 'number' ? arg4 : 1 / 60;
      const bossModel = arg2.bossModel || simState?.bossModel || null;
      visuals.update(dt, simState, simState?.boss || null, bossModel);
      return;
    }
    // Path 3: Direct controller call: (visuals, dtOrState, ...)
    if (arg1 && typeof arg1.update === 'function') {
      arg1.update(arg2, arg3, arg4);
    }
  },

  disposeVisuals(arg1, arg2) {
    if (arg2 && typeof arg2.dispose === 'function') {
      arg2.dispose();
      return;
    }
    if (arg2 && arg2._prismVisuals && typeof arg2._prismVisuals.dispose === 'function') {
      arg2._prismVisuals.dispose();
      arg2._prismVisuals = null;
      return;
    }
    if (arg1 && typeof arg1.dispose === 'function') {
      arg1.dispose();
    }
  },
};

export const attack = attackDef;
export default attackDef;
