/**
 * PHASE 2 ATTACK 01 — 4x FRAME-GEN PHANTOM COMBO
 * Owner: Session 39 (@attacks2)
 * Canonical ID: `p2_frame_gen_combo`
 * Canonical Slot: `STRIKE_TAP` (`slot1_tap` / `LIGHT_TAP` — 3-hit chain + Margit hold-delay)
 *
 * PURE NATIVE ES MODULE (.js) — ZERO top-level Three.js, ZERO window/document/DOM references!
 * Runs identically in Node 24 headless 60Hz balance sims (@4, @96) and 1920x1080 WebGL2 browsers.
 *
 * Performance Architecture:
 *   - 9 total Meshes (all InstancedMesh!), 6 shared ShaderMaterials + 1 MeshBasicMaterial!
 *   - Zero per-frame allocations, dynamic instance count (0 draw calls when idle, <=9 peak even
 *     with all 9 overlapping 3x3 cross-hatched phantoms + 160 shards + 8 fissures + 10 HUD tags!).
 *
 * Safe Keynote Satire (100% trademark-clean per notes/ceo-parody-bible.md):
 *   Verdant Silicon's "4x Phantom-Frame Gen" — for every 1 real molten-gold Silicon Wafer-Halberd
 *   slash Mercer executes, 3 translucent AI-interpolated emerald Seraph phantoms detach along
 *   optical-flow motion vectors and replay the strike at +0.35s, +0.70s, and +1.05s.
 */

import {
  DAMAGE_TYPE,
  HITBOX_SHAPE,
  TELEGRAPH_SHAPE,
  WORLD,
} from '../../contracts/constants.js';

const TWO_PI = Math.PI * 2;
const DEG2RAD = Math.PI / 180;
const ARENA_WALL_R = WORLD?.ARENA_WALL_RADIUS ?? 17.6;
const DEFAULT_HOVER_Y = WORLD?.BOSS_P2_HOVER_Y ?? 0.45;

// ============================================================================
// 1. CANONICAL TUNING & FRAME DATA (Synced to notes/soulslike-combat-spec.md)
// ============================================================================

export const FRAME_GEN_SPEC = Object.freeze({
  id: 'p2_frame_gen_combo',
  code: 'P2-01',
  phase: 2,
  slot: 'STRIKE_TAP',
  charterSlot: 'slot1_tap',
  legacySlot: 'LIGHT_TAP',
  name: '4x Frame-Gen Phantom Combo',
  shortName: '4x Phantom Combo',
  tagline: 'Only one of these slashes is real. The other three are AI-generated.',
  category: 'combo',

  // Core timing & anti-spam discipline (notes/soulslike-combat-spec.md)
  windupSec: 0.36,
  holdMaxSec: 0.48,
  activeSec: 0.14,
  recoverySec: 0.44,
  cooldownSec: 0.35,
  stage3CooldownSec: 1.05,
  heatCost: -8,        // Fast check light opener cools Thermal Heat (-8 per @6 spec!)
  stage3HeatAdd: 14,   // Heavy Stage 3 guillotine adds +14 heat
  overclockGain: 10,

  // 4x Multi-Frame Generation rhythm (+0.35s, +0.70s, +1.05s)
  maxComboStages: 3,
  phantomCountPerHit: 3,
  phantomCadenceSec: 0.35,        // Exact +0.35s, +0.70s, +1.05s afterimage replay!
  phantomTelegraphLeadSec: 0.22,  // Fair 220ms visible ghost+floor telegraph before each phantom hits
  phantomActiveSec: 0.11,
  phantomDissolveSec: 0.34,
  phantomMaxActivePool: 9,

  // Fair Optical-Flow predictive extrapolation (locked ONCE at telegraph start — ZERO input reading!)
  opticalFlowLookaheadSec: 0.17,
  opticalFlowMaxYawShiftRad: 15 * DEG2RAD,
  opticalFlowMaxLateralShiftM: 1.30,

  // Signature unexpected twist: "Frame Pacing Desync" debuff when eating 2+ phantom slashes
  desyncWindowSec: 2.2,
  desyncTriggerHits: 2,
  desyncDurationSec: 2.6,
  desyncPoiseVulnMult: 1.22,

  // Soulslike combat bonus windows
  rollCatchWindowSec: 0.18,
  rollCatchDamageMult: 1.25,
  healInterceptDamageMult: 1.20,

  // 3-Stage Chainable Silicon Seraph Halberd Choreography
  stages: Object.freeze([
    // STAGE 0 — INTERPOLATED CRESCENT (Fast Check 55-72 real + 32-36 phantom echoes)
    Object.freeze({
      stageIndex: 0,
      key: 'interpolated_crescent',
      name: 'Interpolated Crescent',
      anim: 'p2_combo_1',
      shape: 'arc',
      swingDir: 1,       // R -> L diagonal crescent
      tiltRad: 0.30,
      windupSec: 0.36,
      holdWindow: Object.freeze({ minSec: 0.0, maxSec: 0.22, trackRateRad: 2.0, bonusDamageMult: 1.12 }),
      activeSec: 0.14,
      recoverySec: 0.44,
      chainOpenSec: 0.14,
      chainCloseSec: 0.50,
      heatDelta: -8,
      trackRateWindupRad: 2.5,
      trackRateActiveRad: 0.55,
      hyperArmor: 0.55,
      hoverOffsetY: 0.12,
      lungeDistM: 1.95,
      lungeSpeed: 5.8,
      minRadiusM: 0.80,
      maxRadiusM: 5.4,
      arcRad: 175 * DEG2RAD,
      damage: 62,
      poiseDamage: 26,
      staminaDamage: 22,
      hitstopSec: 0.048,
      knockbackMps: 5.2,
      phantomForwardStepM: 0.95,
      phantomRadiusGrowthM: 0.42,
      phantomArcGrowthRad: 12 * DEG2RAD,
      phantomDamage: Object.freeze([32, 32, 36]),
      phantomPoise: Object.freeze([12, 12, 15]),
      phantomStamina: Object.freeze([16, 16, 18]),
      phantomHitstopSec: 0.032,
      destructRadiusM: 5.6,
      destructForce: 14,
    }),

    // STAGE 1 — OPTICAL-FLOW REVERSE REND (Cross-Hatched L->R Slash + 3 Lattice Phantoms)
    Object.freeze({
      stageIndex: 1,
      key: 'optical_flow_rend',
      name: 'Optical-Flow Reverse Rend',
      anim: 'p2_combo_2',
      shape: 'arc',
      swingDir: -1,      // L -> R ascending cross-hatch
      tiltRad: -0.38,
      windupSec: 0.44,
      holdWindow: Object.freeze({ minSec: 0.0, maxSec: 0.34, trackRateRad: 1.85, bonusDamageMult: 1.16 }),
      activeSec: 0.15,
      recoverySec: 0.48,
      chainOpenSec: 0.16,
      chainCloseSec: 0.54,
      heatDelta: 2,
      trackRateWindupRad: 2.2,
      trackRateActiveRad: 0.45,
      hyperArmor: 0.65,
      hoverOffsetY: 0.28,
      lungeDistM: 2.15,
      lungeSpeed: 6.4,
      minRadiusM: 0.80,
      maxRadiusM: 5.8,
      arcRad: 186 * DEG2RAD,
      damage: 70,
      poiseDamage: 30,
      staminaDamage: 26,
      hitstopSec: 0.056,
      knockbackMps: 6.0,
      phantomForwardStepM: 1.05,
      phantomRadiusGrowthM: 0.44,
      phantomArcGrowthRad: 11 * DEG2RAD,
      phantomDamage: Object.freeze([34, 34, 38]),
      phantomPoise: Object.freeze([14, 14, 17]),
      phantomStamina: Object.freeze([18, 18, 20]),
      phantomHitstopSec: 0.036,
      destructRadiusM: 6.0,
      destructForce: 18,
    }),

    // STAGE 2 — 4X OVERCLOCK GUILLOTINE (Margit Hold-Delay Overhead Slam + 3 Advancing Fissure Phantoms!)
    Object.freeze({
      stageIndex: 2,
      key: 'overclock_guillotine',
      name: '4X Overclock Guillotine',
      anim: 'p2_combo_3',
      shape: 'fissure_slam',
      swingDir: 0,       // Vertical overhead cleave
      tiltRad: 0.0,
      windupSec: 0.54,
      holdWindow: Object.freeze({ minSec: 0.0, maxSec: 0.48, trackRateRad: 1.5, bonusDamageMult: 1.24 }),
      activeSec: 0.16,
      recoverySec: 0.86, // Fair Thermal-Throttle steam-vent punish opening!
      chainOpenSec: 99,
      chainCloseSec: 99,
      heatDelta: 14,
      trackRateWindupRad: 1.9,
      trackRateActiveRad: 0.20,
      hyperArmor: 0.85,
      recoveryHyperArmor: 0.0,
      hoverOffsetY: 1.20,
      lungeDistM: 2.40,
      lungeSpeed: 7.0,
      corridorLengthM: 7.0,
      corridorHalfWidthM: 1.65,
      tipShockRadiusM: 2.65,
      damage: 102,       // Scales to 126 at max Margit hold (Delayed Heavy 95-130!)
      poiseDamage: 48,
      staminaDamage: 56, // Guard-breaks Toby's Roadmap Greatshield!
      hitstopSec: 0.088,
      knockbackMps: 9.2,
      phantomForwardStepM: 2.50,
      phantomCorridorLengthM: 5.3,
      phantomHalfWidthM: 1.50,
      phantomTipShockRadiusM: 2.35,
      phantomDamage: Object.freeze([38, 38, 44]),
      phantomPoise: Object.freeze([18, 18, 22]),
      phantomStamina: Object.freeze([24, 24, 28]),
      phantomHitstopSec: 0.048,
      destructRadiusM: 7.5,
      destructForce: 26,
      isHeavy: true,
    }),
  ]),

  // WorkLink AI learning & comedy hooks (@51, @77, @78 — 100% safe keynote satire)
  aiTags: Object.freeze([
    'melee',
    'combo',
    'multi_hit',
    'delayed_afterimage',
    'cadence_350ms',
    'variable_delay_stage3',
    'punishes_backroll',
    'punishes_panic_roll',
    'anti_heal_stage3',
    'weak_to_flank_roll_in',
    'thermal_recovery_window',
    'phantom_frame',
  ]),
  counterHint: 'roll_in_flank_after_real_slash',
  worklinkLines: Object.freeze({
    cast: [
      'Only one of these slashes is real! The other three are AI-generated!',
      'Four-X Phantom Frames — you literally cannot tell the difference!',
      'Interpolated at the speed of light!',
    ],
    chatReaction: [
      'Wait, 3 of those slashes are fake frames!',
      'Turn off Phantom-Frame Gen, the latency is insane!',
      'Count 0.35s after the golden arc — roll INTO his wings, not backward!',
      'He held the third guillotine to bait my roll — wait for the white flash!',
    ],
    desyncCallout: [
      'My frame pacing is completely desynced — those hits were hallucinated!',
      'Who shipped 4x multi-frame melee straight to production?!',
    ],
    feintCallout: [
      'Wait—that whole windup was a hallucinated frame?!',
    ],
  }),
  sfx: Object.freeze({
    telegraphLight: 'boss_telegraph_light',
    telegraphHeavy: 'boss_telegraph_heavy',
    realSlash: 'p2_01_phantom_slash',
    phantomEcho: 'p2_01_phantom_echo',
    thermalVent: 'p2_09_thermal_vent',
    overclock5th: 'synergy_frame_glitch',
    hitLight: 'boss_hit_light',
    hitHeavy: 'boss_hit_heavy',
    hitstopCrunch: 'boss_hitstop_crunch',
    guardBreak: 'boss_guard_break',
    marbleCrack: 'env_marble_crack',
  }),
});

// ============================================================================
// 2. PURE GEOMETRY & DETERMINISTIC MATH HELPERS
// ============================================================================

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function wrapAngle(a) {
  let r = (a + Math.PI) % TWO_PI;
  if (r < 0) r += TWO_PI;
  return r - Math.PI;
}

function approachAngle(current, target, maxStep) {
  const diff = wrapAngle(target - current);
  if (Math.abs(diff) <= maxStep) return wrapAngle(target);
  return wrapAngle(current + Math.sign(diff) * maxStep);
}

function yawFromDelta(dx, dz) {
  return Math.atan2(dx, dz);
}

function forwardX(yaw) {
  return Math.sin(yaw);
}

function forwardZ(yaw) {
  return Math.cos(yaw);
}

function clampToArena(x, z, wallRadius = ARENA_WALL_R) {
  const r2 = x * x + z * z;
  if (r2 <= wallRadius * wallRadius) return { x, z };
  const inv = wallRadius / Math.sqrt(r2);
  return { x: x * inv, z: z * inv };
}

function smoothstepVal(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function testArcHit(ox, oz, yaw, minR, maxR, arcRad, tx, tz, tr = 0.48) {
  const dx = tx - ox;
  const dz = tz - oz;
  const distSq = dx * dx + dz * dz;
  const outer = maxR + tr;
  if (distSq > outer * outer) return false;
  const dist = Math.sqrt(distSq);
  if (dist < Math.max(0, minR - tr)) return false;
  if (dist < 0.001) return minR <= tr;

  const angleToTarget = Math.atan2(dx, dz);
  const delta = Math.abs(wrapAngle(angleToTarget - yaw));
  const halfArc = arcRad * 0.5;
  const radiusAnglePad = Math.asin(clamp(tr / Math.max(dist, tr), 0, 1));
  return delta <= halfArc + radiusAnglePad;
}

export function testFissureSlamHit(ox, oz, yaw, length, halfWidth, tipRadius, tx, tz, tr = 0.48) {
  const fx = Math.sin(yaw);
  const fz = Math.cos(yaw);
  const rx = Math.cos(yaw);
  const rz = -Math.sin(yaw);
  const dx = tx - ox;
  const dz = tz - oz;

  const localF = dx * fx + dz * fz;
  const localR = dx * rx + dz * rz;

  const clampedF = clamp(localF, -0.35, length);
  const clampedR = clamp(localR, -halfWidth, halfWidth);
  const ex = localF - clampedF;
  const er = localR - clampedR;
  if (ex * ex + er * er <= tr * tr) return true;

  const tipCenterF = length * 0.82;
  const tdf = localF - tipCenterF;
  const rSum = tipRadius + tr;
  return tdf * tdf + localR * localR <= rSum * rSum;
}

/**
 * Fair Optical-Flow predictive extrapolation locked ONCE at phantom telegraph start (0.22s pre-hit).
 * Uses ONLY observable velocity at lock-in time — ZERO input reading!
 */
function computeOpticalFlowTarget(p, target, arenaWallRadius = ARENA_WALL_R) {
  if (!target) return;
  const tx = target.x ?? target.pos?.x ?? 0;
  const tz = target.z ?? target.pos?.z ?? 0;
  const vx = target.vx ?? target.vel?.x ?? 0;
  const vz = target.vz ?? target.vel?.z ?? 0;

  const predX = tx + vx * FRAME_GEN_SPEC.opticalFlowLookaheadSec;
  const predZ = tz + vz * FRAME_GEN_SPEC.opticalFlowLookaheadSec;

  const desiredYaw = yawFromDelta(predX - p.x, predZ - p.z);
  const yawDiff = clamp(
    wrapAngle(desiredYaw - p.baseYaw),
    -FRAME_GEN_SPEC.opticalFlowMaxYawShiftRad,
    FRAME_GEN_SPEC.opticalFlowMaxYawShiftRad
  );
  p.opticalFlowShiftYaw = yawDiff;
  p.yaw = wrapAngle(p.baseYaw + yawDiff);

  if (p.shape === 'fissure_slam') {
    const rx = Math.cos(p.baseYaw);
    const rz = -Math.sin(p.baseYaw);
    const latOffset = clamp(
      (predX - p.x) * rx + (predZ - p.z) * rz,
      -FRAME_GEN_SPEC.opticalFlowMaxLateralShiftM,
      FRAME_GEN_SPEC.opticalFlowMaxLateralShiftM
    );
    p.opticalFlowShiftLat = latOffset * 0.60;
    const shifted = clampToArena(
      p.x + rx * p.opticalFlowShiftLat,
      p.z + rz * p.opticalFlowShiftLat,
      arenaWallRadius - 0.6
    );
    p.x = shifted.x;
    p.z = shifted.z;
  }
}

// ============================================================================
// 3. SHARED PERSISTENT RUNTIME MIRROR (Bridges Engine Sim Hooks -> Browser VFX)
// ============================================================================

const runtimeVisualMirror = {
  active: false,
  stageIndex: 0,
  subState: 'IDLE',
  stageElapsed: 0,
  holdChargeRatio: 0,
  swingProgress: 0,
  stageYaw: 0,
  bossX: 0,
  bossY: DEFAULT_HOVER_Y,
  bossZ: 0,
  simClock: 0,
  feintDecoy: null,
  phantoms: [],
  floorScars: [],
  desyncMap: new Map(),
  nextId: 1,
};

function getBossCoords(boss) {
  if (!boss) return { x: 0, y: DEFAULT_HOVER_Y, z: 0, yaw: 0 };
  return {
    x: Number(boss.x ?? boss.pos?.x ?? 0),
    y: Number(boss.y ?? boss.pos?.y ?? DEFAULT_HOVER_Y),
    z: Number(boss.z ?? boss.pos?.z ?? 0),
    yaw: Number(boss.yaw ?? boss.facingYaw ?? 0),
  };
}

function getStageSpec(comboStep) {
  return FRAME_GEN_SPEC.stages[clamp(Number(comboStep ?? 0), 0, FRAME_GEN_SPEC.stages.length - 1)];
}

function spawnPersistentPhantomWave(ctx, stage, originX, originZ, yaw, holdBonusMult) {
  const fx = forwardX(yaw);
  const fz = forwardZ(yaw);
  const bossHeat = Number(ctx?.boss?.heat ?? ctx?.boss?.overclock ?? 0);
  // 5x HALLUCINATED FRAME Overclock Synergy (Heat >= 75% spawns a 4th AI-Gen phantom = 5th frame total!)
  const isOverclocked5x = bossHeat >= 75;
  const totalPhantoms = isOverclocked5x ? FRAME_GEN_SPEC.phantomCountPerHit + 1 : FRAME_GEN_SPEC.phantomCountPerHit;

  for (let i = 1; i <= totalPhantoms; i++) {
    const isFifthFrame = i === 4;
    const fireDelay = FRAME_GEN_SPEC.phantomCadenceSec * i; // +0.35s, +0.70s, +1.05s (+1.40s 5x Overclock!)
    const stepDist = stage.phantomForwardStepM * i;
    const basePos = clampToArena(originX + fx * stepDist, originZ + fz * stepDist, ARENA_WALL_R - 0.6);
    const prevPos = i === 1
      ? { x: originX, z: originZ }
      : clampToArena(originX + fx * stage.phantomForwardStepM * (i - 1), originZ + fz * stage.phantomForwardStepM * (i - 1), ARENA_WALL_R - 0.6);

    const baseDmg = isFifthFrame ? 42 : stage.phantomDamage[i - 1];
    const phantomDamage = Math.round(baseDmg * (1 + (holdBonusMult - 1) * 0.45));
    const phantomPoise = isFifthFrame ? 22 : stage.phantomPoise[i - 1];
    const phantomStamina = isFifthFrame ? 24 : stage.phantomStamina[i - 1];
    const maxR = stage.shape === 'arc'
      ? stage.maxRadiusM + stage.phantomRadiusGrowthM * i
      : stage.phantomCorridorLengthM + (isFifthFrame ? 0.6 : 0);
    const arcRad = stage.shape === 'arc'
      ? Math.min(232 * DEG2RAD, stage.arcRad + stage.phantomArcGrowthRad * i)
      : 0;

    const phantomId = `p2_fg_ph_${runtimeVisualMirror.nextId++}`;
    const tickFn = function phantomHazardTick(haz, arg1, arg2, arg3) {
      // The engine ticks its own copy of the hazard. The echo that is drawn is phantomState: step that one,
      // let it hit with its own slash at its own moment, and keep the engine's round stand-in out of it.
      const inst = phantomState;
      if (haz && haz !== inst) { haz.hitDone = true; haz.detonated = true; }
      // Handle BOTH GameEngine signature `(h, engine, dt)` AND BossController/Registry `(h, dt, boss, worldCtx)`!
      let stepDt = 1 / 60;
      let target = ctx?.target || null;
      if (typeof arg1 === 'number') {
        stepDt = Math.max(0, arg1);
        target = arg3?.target || arg3?.employee || arg2?.target || arg2?.employee || target;
      } else if (arg1 && typeof arg1 === 'object') {
        stepDt = Math.max(0, Number(arg2 || 1 / 60));
        target = arg1.employee || arg1.target || target;
      }

      inst.age = (inst.age || 0) + stepDt;
      if (inst.age >= inst.expireAt) {
        inst.expired = true;
        inst.state = 'EXPIRED';
        if (haz && haz !== inst) haz.expiresAt = -1;
        return;
      }
      if (inst.age < inst.telegraphAt) {
        inst.state = 'PENDING';
        inst.telegraphProgress = 0;
        return;
      }
      if (inst.age < inst.fireAt) {
        if (!inst.opticalFlowApplied) {
          inst.opticalFlowApplied = true;
          inst.state = 'TELEGRAPH';
          computeOpticalFlowTarget(inst, target, ARENA_WALL_R);

          const teleSpec = inst.shape === 'arc'
            ? {
                shape: TELEGRAPH_SHAPE.ARC,
                x: inst.x,
                z: inst.z,
                yaw: inst.yaw,
                radius: inst.maxRadiusM,
                innerRadius: inst.minRadiusM,
                angle: inst.arcRad,
                duration: FRAME_GEN_SPEC.phantomTelegraphLeadSec,
                impactIn: FRAME_GEN_SPEC.phantomTelegraphLeadSec,
                color: inst.ghostIndex >= 4 ? '#a8ff60' : '#32ff96',
                isDelayed: true,
              }
            : {
                shape: TELEGRAPH_SHAPE.BOX,
                x: inst.x,
                z: inst.z,
                yaw: inst.yaw,
                length: inst.corridorLengthM,
                width: inst.corridorHalfWidthM * 2,
                radius: inst.corridorLengthM,
                duration: FRAME_GEN_SPEC.phantomTelegraphLeadSec,
                impactIn: FRAME_GEN_SPEC.phantomTelegraphLeadSec,
                color: inst.ghostIndex >= 4 ? '#a8ff60' : '#32ff96',
                isDelayed: true,
              };
          // (its floor mark is drawn by this attack itself, a second one from the engine would only lie on top)
          if (typeof ctx?.publishAiTelegraph === 'function') ctx.publishAiTelegraph(teleSpec);
        }
        inst.telegraphProgress = clamp(
          (inst.age - inst.telegraphAt) / FRAME_GEN_SPEC.phantomTelegraphLeadSec,
          0,
          1
        );
        return;
      }

      if (inst.age < inst.activeEndAt) {
        inst.state = 'ACTIVE';
        inst.telegraphProgress = 1;
        inst.swingProgress = clamp(
          (inst.age - inst.fireAt) / FRAME_GEN_SPEC.phantomActiveSec,
          0,
          1
        );

        if (!inst.firedActive) {
          inst.firedActive = true;

          if (typeof ctx?.emitSfx === 'function') {
            ctx.emitSfx(inst.ghostIndex >= 4 ? FRAME_GEN_SPEC.sfx.overclock5th : FRAME_GEN_SPEC.sfx.phantomEcho, {
              x: inst.x,
              y: 1.5,
              z: inst.z,
              pitch: 0.96 + inst.ghostIndex * 0.11 + inst.stageIndex * 0.04,
              gain: inst.ghostIndex >= 4 ? 0.95 : 0.85 - (inst.ghostIndex - 1) * 0.08,
              ghostIndex: inst.ghostIndex,
            });
          }

          if (typeof ctx?.spawnHitbox === 'function') {
            if (inst.shape === 'arc') {
              ctx.spawnHitbox({
                shape: HITBOX_SHAPE.CONE,
                x: inst.x,
                y: 1.2,
                z: inst.z,
                yaw: inst.yaw,
                radius: inst.maxRadiusM,
                innerRadius: inst.minRadiusM,
                angle: inst.arcRad,
                offsetForward: 0,
                damage: inst.damage,
                staminaDamage: inst.staminaDamage,
                poiseDamage: inst.poiseDamage,
                knockback: inst.knockback,
                damageType: DAMAGE_TYPE.SILICON_ENERGY,
                isPhantom: true,
                ghostIndex: inst.ghostIndex,
                stageIndex: inst.stageIndex,
                destroysProps: true,
                durationSec: FRAME_GEN_SPEC.phantomActiveSec,
              });
            } else {
              ctx.spawnHitbox({
                shape: HITBOX_SHAPE.BOX,
                x: inst.x + forwardX(inst.yaw) * (inst.corridorLengthM * 0.5),
                y: 1.0,
                z: inst.z + forwardZ(inst.yaw) * (inst.corridorLengthM * 0.5),
                yaw: inst.yaw,
                length: inst.corridorLengthM,
                width: inst.corridorHalfWidthM * 2,
                height: 2.8,
                damage: inst.damage,
                staminaDamage: inst.staminaDamage,
                poiseDamage: inst.poiseDamage,
                knockback: inst.knockback,
                damageType: DAMAGE_TYPE.SILICON_ENERGY,
                isPhantom: true,
                ghostIndex: inst.ghostIndex,
                stageIndex: inst.stageIndex,
                destroysProps: true,
                durationSec: FRAME_GEN_SPEC.phantomActiveSec,
              });
              ctx.spawnHitbox({
                shape: HITBOX_SHAPE.CYLINDER,
                x: inst.x + forwardX(inst.yaw) * (inst.corridorLengthM * 0.82),
                y: 0.8,
                z: inst.z + forwardZ(inst.yaw) * (inst.corridorLengthM * 0.82),
                radius: inst.tipShockRadiusM,
                height: 2.4,
                damage: Math.round(inst.damage * 0.9),
                staminaDamage: inst.staminaDamage,
                poiseDamage: inst.poiseDamage,
                knockback: inst.knockback * 1.15,
                damageType: DAMAGE_TYPE.SHOCKWAVE,
                isPhantom: true,
                ghostIndex: inst.ghostIndex,
                stageIndex: inst.stageIndex,
                destroysProps: true,
                durationSec: FRAME_GEN_SPEC.phantomActiveSec,
              });

              if (runtimeVisualMirror.floorScars.length >= 8) {
                runtimeVisualMirror.floorScars.shift();
              }
              runtimeVisualMirror.floorScars.push({
                id: runtimeVisualMirror.nextId++,
                x: inst.x,
                z: inst.z,
                yaw: inst.yaw,
                length: inst.corridorLengthM,
                halfWidth: inst.corridorHalfWidthM * 0.58,
                isPhantom: true,
                ghostIndex: inst.ghostIndex,
                age: 0,
                maxAge: 2.8,
              });
            }
          }

          if (typeof ctx?.wreckPropsInRadius === 'function') {
            ctx.wreckPropsInRadius(
              inst.x + forwardX(inst.yaw) * 2.2,
              inst.z + forwardZ(inst.yaw) * 2.2,
              inst.shape === 'fissure_slam' ? 4.2 : inst.maxRadiusM * 0.8,
              10 + inst.stageIndex * 3
            );
          }
          if (typeof ctx?.emitVfx === 'function') {
            ctx.emitVfx(inst.ghostIndex >= 4 ? 'synergy_phantom_5th' : 'p2_frame_gen_phantom_slash', {
              phantomId: inst.id,
              ghostIndex: inst.ghostIndex,
              stageIndex: inst.stageIndex,
              shape: inst.shape,
              swingDir: inst.swingDir,
              x: inst.x,
              y: inst.y,
              z: inst.z,
              yaw: inst.yaw,
              radius: inst.maxRadiusM,
            });
          }
        }
        return;
      }

      inst.state = 'DISSOLVE';
      inst.swingProgress = 1;
      inst.dissolveProgress = clamp(
        (inst.age - inst.activeEndAt) / FRAME_GEN_SPEC.phantomDissolveSec,
        0,
        1
      );
    };

    const phantomState = {
      id: phantomId,
      kind: 'p2_framegen_phantom',
      visualTag: 'framegen_phantom',
      attackId: FRAME_GEN_SPEC.id,
      stageIndex: stage.stageIndex,
      ghostIndex: i, // 1..3 = GEN 2/4..4/4; 4 = Overclock 5x GEN 5/4 ERR!
      shape: stage.shape,
      swingDir: stage.swingDir,
      tiltRad: stage.tiltRad * (1 + i * 0.08),
      sourceX: prevPos.x,
      sourceZ: prevPos.z,
      x: basePos.x,
      y: stage.hoverOffsetY * (stage.shape === 'fissure_slam' ? 0.85 : 1.0),
      z: basePos.z,
      yaw,
      baseYaw: yaw,
      opticalFlowApplied: false,
      opticalFlowShiftYaw: 0,
      opticalFlowShiftLat: 0,
      minRadiusM: stage.minRadiusM ?? 0,
      maxRadiusM: maxR,
      arcRad,
      corridorLengthM: stage.phantomCorridorLengthM ?? 0,
      corridorHalfWidthM: stage.phantomHalfWidthM ?? 0,
      tipShockRadiusM: stage.phantomTipShockRadiusM ?? 0,
      damage: phantomDamage,
      poiseDamage: phantomPoise,
      staminaDamage: phantomStamina,
      knockback: stage.knockbackMps * 0.62,
      age: 0,
      fireAt: fireDelay,
      telegraphAt: Math.max(0.02, fireDelay - FRAME_GEN_SPEC.phantomTelegraphLeadSec),
      activeEndAt: fireDelay + FRAME_GEN_SPEC.phantomActiveSec,
      expireAt: fireDelay + FRAME_GEN_SPEC.phantomActiveSec + FRAME_GEN_SPEC.phantomDissolveSec,
      duration: fireDelay + FRAME_GEN_SPEC.phantomActiveSec + FRAME_GEN_SPEC.phantomDissolveSec,
      radius: maxR,
      state: 'PENDING',
      telegraphProgress: 0,
      swingProgress: 0,
      dissolveProgress: 0,
      firedActive: false,
      expired: false,
      onTick: tickFn,
      tick: tickFn,
      onExpire(inst) {
        if (!inst) return;
        inst.expired = true;
        inst.state = 'EXPIRED';
      },
    };

    if (runtimeVisualMirror.phantoms.length >= FRAME_GEN_SPEC.phantomMaxActivePool) {
      runtimeVisualMirror.phantoms.shift();
    }
    runtimeVisualMirror.phantoms.push(phantomState);

    if (typeof ctx?.spawnHazard === 'function') {
      const spawnedId = ctx.spawnHazard({
        kind: phantomState.kind,
        visualTag: phantomState.visualTag,
        x: phantomState.x,
        z: phantomState.z,
        radius: maxR,
        damage: phantomDamage,
        poiseDamage: phantomPoise,
        detonateDelaySec: fireDelay, // when it hits: this is what an employee can see coming
        duration: FRAME_GEN_SPEC.phantomActiveSec + FRAME_GEN_SPEC.phantomDissolveSec + 0.1,
        tick: tickFn,
      });
      if (typeof spawnedId === 'string' && spawnedId) {
        phantomState.engineHazardId = spawnedId;
      }
    }
  }
}

// ============================================================================
// 4. STANDALONE DETERMINISTIC 60HZ SIM (For Unit Tests, AI Sim & Direct Callers)
// ============================================================================

export function createFrameGenComboSim(overrides = null) {
  const spec = overrides ? { ...FRAME_GEN_SPEC, ...overrides } : FRAME_GEN_SPEC;

  let nextEventId = 1;
  let nextPhantomId = 1;
  const phantoms = [];
  const floorScars = [];

  const exec = {
    active: false,
    stageIndex: 0,
    subState: 'IDLE',
    elapsed: 0,
    stageElapsed: 0,
    holdElapsed: 0,
    holdChargeRatio: 0,
    chainQueued: false,
    chainTargetSlot: null,
    realHitTargets: new Set(),
    phantomsSpawnedForStage: false,
    stageStartX: 0,
    stageStartZ: 0,
    stageYaw: 0,
    lungeAppliedDist: 0,
    swingProgress: 0,
    phantomHitHistory: new Map(),
    simClock: 0,
    lastComboEndClock: -99,
    lastCooldownSec: spec.cooldownSec,
    feintDecoy: null,
    bossPose: {
      animId: 'p2_framegen_idle',
      stageIndex: 0,
      subState: 'IDLE',
      phaseProgress: 0,
      swingDir: 1,
      tiltRad: 0,
      hoverOffsetY: 0,
      wingFlare: 0,
      wingVentSteam: 0,
      fanRpmMult: 1.0,
      bladeGlow: 0.4,
      holdCharge: 0,
      hyperArmor: 0,
    },
  };

  function getStage(idx = exec.stageIndex) {
    return spec.stages[clamp(idx, 0, spec.stages.length - 1)];
  }

  function emitCue(arr, cue) {
    cue.seq = nextEventId++;
    cue.time = exec.simClock;
    arr.push(cue);
  }

  function canStart(simTime = exec.simClock) {
    if (exec.active) return false;
    return simTime - exec.lastComboEndClock >= exec.lastCooldownSec;
  }

  function enterStage(stageIdx, boss, yaw, out) {
    const stage = getStage(stageIdx);
    exec.stageIndex = stageIdx;
    exec.subState = 'WINDUP';
    exec.stageElapsed = 0;
    exec.holdElapsed = 0;
    exec.holdChargeRatio = 0;
    exec.chainQueued = false;
    exec.chainTargetSlot = null;
    exec.realHitTargets.clear();
    exec.phantomsSpawnedForStage = false;
    exec.stageStartX = boss.x ?? 0;
    exec.stageStartZ = boss.z ?? 0;
    exec.stageYaw = yaw;
    exec.lungeAppliedDist = 0;
    exec.swingProgress = 0;

    emitCue(out.sfxCues, {
      id: stageIdx === 2 ? spec.sfx.telegraphHeavy : spec.sfx.telegraphLight,
      x: boss.x ?? 0,
      y: (boss.y ?? 0) + 1.5,
      z: boss.z ?? 0,
      pitch: 1.0 + stageIdx * 0.08,
      stageIndex: stageIdx,
    });
  }

  function start(ctx) {
    const out = { sfxCues: [], vfxCues: [], combatEvents: [], cameraCues: [], chatCues: [] };
    const boss = ctx?.boss || { x: 0, y: 0, z: 0, yaw: 0 };
    const target = ctx?.target || ctx?.employee || null;

    exec.active = true;
    exec.elapsed = 0;
    let startYaw = boss.yaw ?? 0;
    if (target) {
      const toTargetYaw = yawFromDelta((target.x ?? 0) - (boss.x ?? 0), (target.z ?? 0) - (boss.z ?? 0));
      startYaw = approachAngle(startYaw, toTargetYaw, 0.85);
    }
    enterStage(0, boss, startYaw, out);
    return out;
  }

  function queueChain(slot = 'STRIKE_TAP') {
    if (!exec.active) return false;
    const stage = getStage();
    if (exec.stageIndex >= spec.maxComboStages - 1 && (slot === 'STRIKE_TAP' || slot === 'light_tap')) {
      return false;
    }
    if (exec.subState === 'ACTIVE' || exec.subState === 'RECOVERY' || (exec.subState === 'WINDUP' && exec.stageElapsed > stage.windupSec * 0.55)) {
      exec.chainQueued = true;
      exec.chainTargetSlot = slot;
      return true;
    }
    return false;
  }

  function feint(boss) {
    if (!exec.active || (exec.subState !== 'WINDUP' && exec.subState !== 'WINDUP_HOLD')) return false;
    exec.feintDecoy = {
      x: boss?.x ?? exec.stageStartX,
      y: boss?.y ?? DEFAULT_HOVER_Y,
      z: boss?.z ?? exec.stageStartZ,
      yaw: exec.stageYaw,
      age: 0,
      maxAge: 0.35,
    };
    finishCombo(false);
    return true;
  }

  function spawnLocalPhantoms(stage, originX, originZ, yaw, holdBonusMult, arenaWallRadius) {
    const fx = forwardX(yaw);
    const fz = forwardZ(yaw);

    for (let i = 1; i <= spec.phantomCountPerHit; i++) {
      if (phantoms.length >= spec.phantomMaxActivePool) phantoms.shift();
      const fireDelay = spec.phantomCadenceSec * i;
      const stepDist = stage.phantomForwardStepM * i;
      const basePos = clampToArena(originX + fx * stepDist, originZ + fz * stepDist, arenaWallRadius - 0.6);
      const prevPos = i === 1
        ? { x: originX, z: originZ }
        : clampToArena(originX + fx * stage.phantomForwardStepM * (i - 1), originZ + fz * stage.phantomForwardStepM * (i - 1), arenaWallRadius - 0.6);

      phantoms.push({
        id: nextPhantomId++,
        stageIndex: stage.stageIndex,
        ghostIndex: i,
        shape: stage.shape,
        swingDir: stage.swingDir,
        tiltRad: stage.tiltRad * (1 + i * 0.08),
        sourceX: prevPos.x,
        sourceZ: prevPos.z,
        x: basePos.x,
        y: stage.hoverOffsetY * (stage.shape === 'fissure_slam' ? 0.85 : 1.0),
        z: basePos.z,
        yaw,
        baseYaw: yaw,
        opticalFlowApplied: false,
        opticalFlowShiftYaw: 0,
        opticalFlowShiftLat: 0,
        minRadiusM: stage.minRadiusM ?? 0,
        maxRadiusM: stage.shape === 'arc' ? stage.maxRadiusM + stage.phantomRadiusGrowthM * i : stage.phantomCorridorLengthM,
        arcRad: stage.shape === 'arc' ? Math.min(220 * DEG2RAD, stage.arcRad + stage.phantomArcGrowthRad * i) : 0,
        corridorLengthM: stage.phantomCorridorLengthM ?? 0,
        corridorHalfWidthM: stage.phantomHalfWidthM ?? 0,
        tipShockRadiusM: stage.phantomTipShockRadiusM ?? 0,
        damage: Math.round(stage.phantomDamage[i - 1] * (1 + (holdBonusMult - 1) * 0.45)),
        poiseDamage: stage.phantomPoise[i - 1],
        staminaDamage: stage.phantomStamina[i - 1],
        hitstopSec: stage.phantomHitstopSec,
        knockbackMps: stage.knockbackMps * 0.62,
        age: 0,
        fireAt: fireDelay,
        telegraphAt: Math.max(0.02, fireDelay - spec.phantomTelegraphLeadSec),
        activeEndAt: fireDelay + spec.phantomActiveSec,
        expireAt: fireDelay + spec.phantomActiveSec + spec.phantomDissolveSec,
        state: 'PENDING',
        telegraphProgress: 0,
        swingProgress: 0,
        dissolveProgress: 0,
        hitTargets: new Set(),
        firedSfx: false,
      });
    }
  }

  function resolveHitAgainstTarget(strike, target, out) {
    if (!target || target.hp <= 0 || target.dead) return null;
    const tid = target.id ?? 'employee';
    if (strike.hitTargets.has(tid)) return null;

    const tx = target.x ?? 0;
    const tz = target.z ?? 0;
    const tr = target.radius ?? 0.48;

    const overlaps = strike.shape === 'arc'
      ? testArcHit(strike.x, strike.z, strike.yaw, strike.minRadiusM, strike.maxRadiusM, strike.arcRad, tx, tz, tr)
      : testFissureSlamHit(strike.x, strike.z, strike.yaw, strike.corridorLengthM, strike.corridorHalfWidthM, strike.tipShockRadiusM, tx, tz, tr);

    if (!overlaps) return null;
    strike.hitTargets.add(tid);

    const isInvulnerable = Boolean(target.invulnerable || target.isInvulnerable || (target.iFramesRemaining ?? 0) > 0);
    if (isInvulnerable) {
      const evt = { type: 'attack_outcome', reason: 'DODGED_IFRAMES', attackId: spec.id, stageIndex: strike.stageIndex, isPhantom: strike.isPhantom, ghostIndex: strike.ghostIndex, targetId: tid, damage: 0, x: tx, z: tz };
      emitCue(out.combatEvents, evt);
      return evt;
    }

    const isParrying = Boolean(target.parrying || target.isParrying || target.actionState === 'PARRY_WINDOW');
    if (isParrying) {
      const evt = { type: 'attack_outcome', reason: 'PARRIED', attackId: spec.id, stageIndex: strike.stageIndex, isPhantom: strike.isPhantom, ghostIndex: strike.ghostIndex, targetId: tid, damage: 0, bossPoiseRecoil: strike.isPhantom ? 8 : 28, x: tx, z: tz };
      emitCue(out.combatEvents, evt);
      return evt;
    }

    const isBlocking = Boolean(target.blocking || target.isBlocking || target.actionState === 'BLOCKING');
    if (isBlocking) {
      const stam = target.stamina ?? 50;
      if (stam > strike.staminaDamage) {
        const evt = { type: 'attack_outcome', reason: 'BLOCKED', attackId: spec.id, stageIndex: strike.stageIndex, isPhantom: strike.isPhantom, ghostIndex: strike.ghostIndex, targetId: tid, damage: Math.max(1, Math.round(strike.damage * 0.16)), staminaDrain: strike.staminaDamage, poiseDamage: Math.round(strike.poiseDamage * 0.35), x: tx, z: tz };
        emitCue(out.combatEvents, evt);
        return evt;
      }
      const evt = { type: 'attack_outcome', reason: 'GUARD_BREAK', attackId: spec.id, stageIndex: strike.stageIndex, isPhantom: strike.isPhantom, ghostIndex: strike.ghostIndex, targetId: tid, damage: Math.round(strike.damage * 1.25), staminaDrain: stam, poiseDamage: Math.round(strike.poiseDamage * 1.5), hitstopSec: 0.115, x: tx, z: tz };
      emitCue(out.sfxCues, { id: spec.sfx.guardBreak, x: tx, y: 1.2, z: tz });
      emitCue(out.combatEvents, evt);
      return evt;
    }

    let reason = 'HIT';
    let dmgMult = 1.0;
    let hitstopSec = strike.hitstopSec;
    const timeSinceDodgeEnd = target.timeSinceDodgeEnd ?? target.postDodgeSec ?? 99;
    const isHealing = Boolean(target.healing || target.isHealing || target.actionState === 'HEALING');
    const isExhausted = Boolean(target.exhausted || target.isExhausted || (target.stamina ?? 10) <= 0);

    if (isHealing) {
      reason = 'HEAL_INTERCEPT';
      dmgMult *= spec.healInterceptDamageMult;
      hitstopSec = Math.max(hitstopSec, 0.105);
    } else if (timeSinceDodgeEnd >= 0 && timeSinceDodgeEnd <= spec.rollCatchWindowSec) {
      reason = 'ROLL_CATCH';
      dmgMult *= spec.rollCatchDamageMult;
      hitstopSec = Math.max(hitstopSec, 0.085);
    } else if (isExhausted) {
      reason = 'EXHAUSTED_PUNISH';
      dmgMult *= 1.12;
    }

    let desyncTriggered = false;
    let poiseMult = 1.0;
    let hist = exec.phantomHitHistory.get(tid);
    if (!hist) {
      hist = { timestamps: [], desyncUntil: -99 };
      exec.phantomHitHistory.set(tid, hist);
    }
    if (exec.simClock <= hist.desyncUntil) poiseMult *= spec.desyncPoiseVulnMult;
    if (strike.isPhantom) {
      hist.timestamps = hist.timestamps.filter((t) => exec.simClock - t <= spec.desyncWindowSec);
      hist.timestamps.push(exec.simClock);
      if (hist.timestamps.length >= spec.desyncTriggerHits) {
        desyncTriggered = true;
        hist.desyncUntil = exec.simClock + spec.desyncDurationSec;
        hist.timestamps.length = 0;
        poiseMult *= spec.desyncPoiseVulnMult;
      }
    }

    const evt = {
      type: 'attack_outcome',
      reason,
      attackId: spec.id,
      stageIndex: strike.stageIndex,
      isPhantom: strike.isPhantom,
      ghostIndex: strike.ghostIndex,
      targetId: tid,
      damage: Math.max(1, Math.round(strike.damage * dmgMult)),
      poiseDamage: Math.round(strike.poiseDamage * poiseMult),
      hitstopSec,
      interruptHeal: isHealing,
      desyncTriggered,
      desyncDurationSec: desyncTriggered ? spec.desyncDurationSec : 0,
      knockbackX: forwardX(strike.yaw) * strike.knockbackMps,
      knockbackZ: forwardZ(strike.yaw) * strike.knockbackMps,
      x: tx,
      z: tz,
    };
    emitCue(out.combatEvents, evt);
    return evt;
  }

  function finishCombo(wasStage3) {
    exec.active = false;
    exec.subState = 'IDLE';
    exec.lastComboEndClock = exec.simClock;
    exec.lastCooldownSec = wasStage3 ? spec.stage3CooldownSec : spec.cooldownSec;
    exec.bossPose.animId = 'p2_framegen_idle';
    exec.bossPose.subState = 'IDLE';
    exec.bossPose.wingFlare = 0;
    exec.bossPose.wingVentSteam = 0;
    exec.bossPose.holdCharge = 0;
    exec.bossPose.hyperArmor = 0;
  }

  function tick(ctx, dt) {
    const out = {
      finished: false,
      chainHandoffSlot: null,
      heatDelta: 0,
      bossMoveDeltaX: 0,
      bossMoveDeltaZ: 0,
      bossNewYaw: ctx?.boss ? ctx.boss.yaw : 0,
      sfxCues: [],
      vfxCues: [],
      combatEvents: [],
      cameraCues: [],
      destructCues: [],
      chatCues: [],
      bossPose: exec.bossPose,
    };
    if (!dt || dt <= 0) return out;
    exec.simClock += dt;

    const boss = ctx?.boss || { x: 0, y: 0, z: 0, yaw: 0 };
    const target = ctx?.target || ctx?.employee || null;
    const input = ctx?.input || {};
    const arenaWallRadius = ctx?.arenaWallRadius ?? ARENA_WALL_R;

    if (exec.feintDecoy) {
      exec.feintDecoy.age += dt;
      if (exec.feintDecoy.age >= exec.feintDecoy.maxAge) exec.feintDecoy = null;
    }

    if (exec.active) {
      const stage = getStage();
      exec.elapsed += dt;
      exec.stageElapsed += dt;

      if (input.lightPressed) queueChain('STRIKE_TAP');
      else if (input.heavyPressed && exec.stageIndex < 2) queueChain('DEPLOY_TAP');

      const toTargetYaw = target
        ? yawFromDelta((target.x ?? 0) - (boss.x ?? 0), (target.z ?? 0) - (boss.z ?? 0))
        : exec.stageYaw;

      if (exec.subState === 'WINDUP') {
        exec.stageYaw = approachAngle(exec.stageYaw, toTargetYaw, stage.trackRateWindupRad * dt);
        out.bossNewYaw = exec.stageYaw;
        const wProg = clamp(exec.stageElapsed / stage.windupSec, 0, 1);
        exec.bossPose.subState = 'WINDUP';
        exec.bossPose.stageIndex = exec.stageIndex;
        exec.bossPose.phaseProgress = wProg;
        exec.bossPose.hoverOffsetY = stage.hoverOffsetY * Math.sin(wProg * Math.PI * 0.5);
        exec.bossPose.wingFlare = (exec.stageIndex === 2 ? 1.35 : 0.78) * wProg;
        exec.bossPose.bladeGlow = 0.8 + wProg * 1.1;

        if (exec.stageElapsed >= stage.windupSec) {
          if (input.lightHeld && stage.holdWindow.maxSec > 0.01) {
            exec.subState = 'WINDUP_HOLD';
            exec.holdElapsed = 0;
          } else {
            exec.subState = 'ACTIVE';
            exec.stageElapsed = 0;
            out.heatDelta += stage.heatDelta;
            emitCue(out.sfxCues, { id: spec.sfx.realSlash, x: boss.x ?? 0, y: 1.6, z: boss.z ?? 0 });
          }
        }
      } else if (exec.subState === 'WINDUP_HOLD') {
        exec.holdElapsed += dt;
        exec.holdChargeRatio = clamp(exec.holdElapsed / Math.max(0.01, stage.holdWindow.maxSec), 0, 1);
        exec.stageYaw = approachAngle(exec.stageYaw, toTargetYaw, stage.holdWindow.trackRateRad * dt);
        out.bossNewYaw = exec.stageYaw;
        exec.bossPose.subState = 'WINDUP_HOLD';
        exec.bossPose.holdCharge = exec.holdChargeRatio;
        exec.bossPose.hoverOffsetY = stage.hoverOffsetY + exec.holdChargeRatio * 0.25;
        exec.bossPose.wingFlare = exec.stageIndex === 2 ? 1.50 : 0.98;
        exec.bossPose.bladeGlow = 1.9 + exec.holdChargeRatio * 1.1;

        if (!input.lightHeld || exec.holdElapsed >= stage.holdWindow.maxSec) {
          exec.subState = 'ACTIVE';
          exec.stageElapsed = 0;
          out.heatDelta += stage.heatDelta;
          emitCue(out.sfxCues, { id: spec.sfx.realSlash, x: boss.x ?? 0, y: 1.6, z: boss.z ?? 0 });
        }
      } else if (exec.subState === 'ACTIVE') {
        exec.swingProgress = clamp(exec.stageElapsed / stage.activeSec, 0, 1);
        exec.stageYaw = approachAngle(exec.stageYaw, toTargetYaw, stage.trackRateActiveRad * dt);
        out.bossNewYaw = exec.stageYaw;

        const targetLunge = stage.lungeDistM * (1 - Math.pow(1 - exec.swingProgress, 2));
        const deltaLunge = targetLunge - exec.lungeAppliedDist;
        exec.lungeAppliedDist = targetLunge;

        const nextPos = clampToArena(
          (boss.x ?? 0) + forwardX(exec.stageYaw) * deltaLunge,
          (boss.z ?? 0) + forwardZ(exec.stageYaw) * deltaLunge,
          arenaWallRadius
        );
        out.bossMoveDeltaX = nextPos.x - (boss.x ?? 0);
        out.bossMoveDeltaZ = nextPos.z - (boss.z ?? 0);

        const holdBonusMult = 1 + (stage.holdWindow.bonusDamageMult - 1) * exec.holdChargeRatio;
        resolveHitAgainstTarget(
          {
            stageIndex: stage.stageIndex,
            isPhantom: false,
            ghostIndex: 0,
            shape: stage.shape,
            x: nextPos.x,
            z: nextPos.z,
            yaw: exec.stageYaw,
            minRadiusM: stage.minRadiusM ?? 0,
            maxRadiusM: stage.maxRadiusM ?? stage.corridorLengthM,
            arcRad: stage.arcRad ?? 0,
            corridorLengthM: stage.corridorLengthM ?? 0,
            corridorHalfWidthM: stage.corridorHalfWidthM ?? 0,
            tipShockRadiusM: stage.tipShockRadiusM ?? 0,
            damage: Math.round(stage.damage * holdBonusMult),
            poiseDamage: Math.round(stage.poiseDamage * (1 + (holdBonusMult - 1) * 0.5)),
            staminaDamage: Math.round(stage.staminaDamage * holdBonusMult),
            hitstopSec: stage.hitstopSec,
            knockbackMps: stage.knockbackMps,
            hitTargets: exec.realHitTargets,
          },
          target,
          out
        );

        if (!exec.phantomsSpawnedForStage && exec.swingProgress >= 0.35) {
          exec.phantomsSpawnedForStage = true;
          spawnLocalPhantoms(stage, nextPos.x, nextPos.z, exec.stageYaw, holdBonusMult, arenaWallRadius);
          if (stage.shape === 'fissure_slam') {
            floorScars.push({
              id: nextEventId++,
              x: nextPos.x,
              z: nextPos.z,
              yaw: exec.stageYaw,
              length: stage.corridorLengthM,
              halfWidth: stage.corridorHalfWidthM * 0.65,
              isPhantom: false,
              age: 0,
              maxAge: 3.8,
            });
          }
        }

        if (exec.stageElapsed >= stage.activeSec) {
          exec.subState = 'RECOVERY';
          exec.stageElapsed = 0;
        }
      } else if (exec.subState === 'RECOVERY') {
        const recProg = clamp(exec.stageElapsed / stage.recoverySec, 0, 1);
        out.bossNewYaw = exec.stageYaw;
        exec.bossPose.subState = 'RECOVERY';
        exec.bossPose.phaseProgress = recProg;
        exec.bossPose.wingVentSteam = exec.stageIndex === 2 ? Math.sin(recProg * Math.PI) : 0;

        const sinceActiveStart = stage.activeSec + exec.stageElapsed;
        if (exec.chainQueued && sinceActiveStart >= stage.chainOpenSec && sinceActiveStart <= stage.chainCloseSec) {
          if (exec.chainTargetSlot === 'DEPLOY_TAP' || exec.chainTargetSlot === 'combo_finisher') {
            finishCombo(false);
            out.finished = true;
            out.chainHandoffSlot = 'DEPLOY_TAP';
          } else if (exec.stageIndex < spec.maxComboStages - 1) {
            const nextYaw = target ? approachAngle(exec.stageYaw, toTargetYaw, 1.15) : exec.stageYaw;
            enterStage(exec.stageIndex + 1, boss, nextYaw, out);
          }
        } else if (exec.stageElapsed >= stage.recoverySec) {
          finishCombo(exec.stageIndex === 2);
          out.finished = true;
        }
      }
    }

    for (let i = phantoms.length - 1; i >= 0; i--) {
      const p = phantoms[i];
      p.age += dt;
      if (p.age >= p.expireAt) {
        phantoms.splice(i, 1);
        continue;
      }
      if (p.age < p.telegraphAt) {
        p.state = 'PENDING';
      } else if (p.age < p.fireAt) {
        if (!p.opticalFlowApplied) {
          p.opticalFlowApplied = true;
          p.state = 'TELEGRAPH';
          computeOpticalFlowTarget(p, target, arenaWallRadius);
        }
        p.telegraphProgress = clamp((p.age - p.telegraphAt) / spec.phantomTelegraphLeadSec, 0, 1);
      } else if (p.age < p.activeEndAt) {
        p.state = 'ACTIVE';
        p.telegraphProgress = 1;
        p.swingProgress = clamp((p.age - p.fireAt) / spec.phantomActiveSec, 0, 1);
        if (!p.firedSfx) {
          p.firedSfx = true;
          emitCue(out.sfxCues, { id: spec.sfx.phantomEcho, x: p.x, y: 1.5, z: p.z, ghostIndex: p.ghostIndex });
          if (p.shape === 'fissure_slam') {
            floorScars.push({
              id: nextEventId++,
              x: p.x,
              z: p.z,
              yaw: p.yaw,
              length: p.corridorLengthM,
              halfWidth: p.corridorHalfWidthM * 0.58,
              isPhantom: true,
              ghostIndex: p.ghostIndex,
              age: 0,
              maxAge: 2.8,
            });
          }
        }
        resolveHitAgainstTarget(
          {
            stageIndex: p.stageIndex,
            isPhantom: true,
            ghostIndex: p.ghostIndex,
            shape: p.shape,
            x: p.x,
            z: p.z,
            yaw: p.yaw,
            minRadiusM: p.minRadiusM,
            maxRadiusM: p.maxRadiusM,
            arcRad: p.arcRad,
            corridorLengthM: p.corridorLengthM,
            corridorHalfWidthM: p.corridorHalfWidthM,
            tipShockRadiusM: p.tipShockRadiusM,
            damage: p.damage,
            poiseDamage: p.poiseDamage,
            staminaDamage: p.staminaDamage,
            hitstopSec: p.hitstopSec,
            knockbackMps: p.knockbackMps,
            hitTargets: p.hitTargets,
          },
          target,
          out
        );
      } else {
        p.state = 'DISSOLVE';
        p.swingProgress = 1;
        p.dissolveProgress = clamp((p.age - p.activeEndAt) / spec.phantomDissolveSec, 0, 1);
      }
    }

    for (let i = floorScars.length - 1; i >= 0; i--) {
      floorScars[i].age += dt;
      if (floorScars[i].age >= floorScars[i].maxAge) floorScars.splice(i, 1);
    }

    return out;
  }

  function interrupt(purgePhantoms = false) {
    finishCombo(false);
    if (purgePhantoms) {
      phantoms.length = 0;
      floorScars.length = 0;
      exec.phantomHitHistory.clear();
      exec.feintDecoy = null;
    }
  }

  function getVisibleHazards(boss) {
    const hazards = [];
    if (exec.active && (exec.subState === 'WINDUP' || exec.subState === 'WINDUP_HOLD' || exec.subState === 'ACTIVE')) {
      const stage = getStage();
      hazards.push({
        id: `real_s${exec.stageIndex}`,
        attackId: spec.id,
        isPhantom: false,
        ghostIndex: 0,
        stageIndex: exec.stageIndex,
        shape: stage.shape,
        x: boss ? boss.x : exec.stageStartX,
        z: boss ? boss.z : exec.stageStartZ,
        yaw: exec.stageYaw,
        radius: stage.shape === 'arc' ? stage.maxRadiusM : stage.corridorLengthM,
        minRadius: stage.minRadiusM ?? 0,
        arcRad: stage.arcRad ?? 0,
        halfWidth: stage.corridorHalfWidthM ?? 0,
        impactIn: exec.subState === 'ACTIVE' ? 0 : exec.subState === 'WINDUP_HOLD' ? 0.08 : Math.max(0, stage.windupSec - exec.stageElapsed),
        isDelayedHold: exec.subState === 'WINDUP_HOLD',
        safeFlankYaw: wrapAngle(exec.stageYaw + Math.PI),
        damage: stage.damage,
      });
    }
    for (let i = 0; i < phantoms.length; i++) {
      const p = phantoms[i];
      if (p.state !== 'TELEGRAPH' && p.state !== 'ACTIVE') continue;
      hazards.push({
        id: `phantom_${p.id}`,
        attackId: spec.id,
        isPhantom: true,
        ghostIndex: p.ghostIndex,
        stageIndex: p.stageIndex,
        shape: p.shape,
        x: p.x,
        z: p.z,
        yaw: p.yaw,
        radius: p.shape === 'arc' ? p.maxRadiusM : p.corridorLengthM,
        minRadius: p.minRadiusM,
        arcRad: p.arcRad,
        halfWidth: p.corridorHalfWidthM,
        impactIn: p.state === 'ACTIVE' ? 0 : Math.max(0, p.fireAt - p.age),
        isDelayedHold: false,
        safeFlankYaw: wrapAngle(p.yaw + Math.PI),
        damage: p.damage,
      });
    }
    return hazards;
  }

  function getRenderSnapshot() {
    return {
      active: exec.active,
      stageIndex: exec.stageIndex,
      subState: exec.subState,
      stageElapsed: exec.stageElapsed,
      holdChargeRatio: exec.holdChargeRatio,
      swingProgress: exec.swingProgress,
      stageYaw: exec.stageYaw,
      bossPose: exec.bossPose,
      phantoms,
      floorScars,
      feintDecoy: exec.feintDecoy,
      simClock: exec.simClock,
    };
  }

  return {
    spec,
    canStart,
    start,
    queueChain,
    feint,
    tick,
    interrupt,
    getVisibleHazards,
    getRenderSnapshot,
    get isActive() { return exec.active; },
    get hasActivePhantoms() { return phantoms.length > 0; },
    get activePhantomCount() { return phantoms.length; },
  };
}

// ============================================================================
// 5. ULTRA-LEAN INSTANCED WEBGL2 GLSL VFX SYSTEM (9 MESHES, 6 SHADERS TOTAL!)
//    ZERO top-level Three.js imports, ZERO DOM/Canvas references!
// ============================================================================

const PHANTOM_SERAPH_INST_VERT = /* glsl */ `
  attribute vec4 aInstMeta;   // (ghostIndex, dissolve, flash, opacity)
  attribute vec2 aInstMotion; // (swingAngle, glitchAmp)

  uniform float uTime;

  varying vec3 vNormalW;
  varying vec3 vViewDirW;
  varying vec3 vWorldPos;
  varying vec4 vMeta;

  float hash11(float p) {
    p = fract(p * 0.1031);
    p *= p + 33.33;
    p *= p + p;
    return fract(p);
  }

  void main() {
    vMeta = aInstMeta;
    float ghostIdx = aInstMeta.x;
    float dissolve = aInstMeta.y;
    float swingAngle = aInstMotion.x;
    float glitchAmp = aInstMotion.y;

    vec3 pos = position;

    // Quantized horizontal scanline glitch-shear for authentic AI-interpolated artifacting
    float band = floor(pos.y * 12.0 + uTime * 4.0 + ghostIdx * 7.13);
    float bandRand = hash11(band);
    float shearMask = step(0.84 - glitchAmp * 0.35, bandRand);
    float shearOffset = (hash11(band + 19.7) * 2.0 - 1.0) * (0.02 + 0.08 * glitchAmp) * (0.7 + 0.35 * ghostIdx);
    pos.x += shearMask * shearOffset;

    // Pixel-shatter outward expansion during dissolve
    pos += normal * (dissolve * dissolve * 0.28);

    // Subtle upper-torso twist following slash arc
    float torsoMask = smoothstep(0.55, 1.55, pos.y);
    float twist = swingAngle * 0.35 * torsoMask;
    float cs = cos(twist);
    float sn = sin(twist);
    pos.xz = mat2(cs, -sn, sn, cs) * pos.xz;

    #ifdef USE_INSTANCING
      vec4 worldPos = modelMatrix * instanceMatrix * vec4(pos, 1.0);
      vNormalW = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
    #else
      vec4 worldPos = modelMatrix * vec4(pos, 1.0);
      vNormalW = normalize(mat3(modelMatrix) * normal);
    #endif

    vWorldPos = worldPos.xyz;
    vViewDirW = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const PHANTOM_SERAPH_INST_FRAG = /* glsl */ `
  uniform float uTime;
  uniform vec3 uPrimaryColor;
  uniform vec3 uEdgeColor;

  varying vec3 vNormalW;
  varying vec3 vViewDirW;
  varying vec3 vWorldPos;
  varying vec4 vMeta; // (ghostIndex, dissolve, flash, opacity)

  float bayer4(vec2 p) {
    vec2 c = mod(floor(p), 4.0);
    int idx = int(c.x) + int(c.y) * 4;
    if (idx == 0)  return 0.0 / 16.0;
    if (idx == 1)  return 8.0 / 16.0;
    if (idx == 2)  return 2.0 / 16.0;
    if (idx == 3)  return 10.0 / 16.0;
    if (idx == 4)  return 12.0 / 16.0;
    if (idx == 5)  return 4.0 / 16.0;
    if (idx == 6)  return 14.0 / 16.0;
    if (idx == 7)  return 6.0 / 16.0;
    if (idx == 8)  return 3.0 / 16.0;
    if (idx == 9)  return 11.0 / 16.0;
    if (idx == 10) return 1.0 / 16.0;
    if (idx == 11) return 9.0 / 16.0;
    if (idx == 12) return 15.0 / 16.0;
    if (idx == 13) return 7.0 / 16.0;
    if (idx == 14) return 13.0 / 16.0;
    return 5.0 / 16.0;
  }

  void main() {
    float ghostIdx = vMeta.x;
    float dissolve = vMeta.y;
    float flash = vMeta.z;
    float opacity = vMeta.w;

    float threshold = bayer4(gl_FragCoord.xy * 0.5);
    float vis = (1.0 - dissolve) * opacity;
    if (vis < threshold * 0.55 + 0.02) discard;

    vec3 N = normalize(vNormalW);
    vec3 V = normalize(vViewDirW);
    float ndotv = abs(dot(N, V));
    float fresnel = pow(1.0 - ndotv, 2.1);

    float scan = 0.88 + 0.12 * sin(vWorldPos.y * 30.0 - uTime * 6.0);
    float gridX = abs(fract(vWorldPos.x * 7.5 + vWorldPos.y * 4.0) - 0.5);
    float gridY = abs(fract(vWorldPos.y * 7.5 - uTime * 0.8) - 0.5);
    float wire = smoothstep(0.42, 0.49, max(gridX, gridY));

    // Progressive chromatic RGB edge aberration on Ghost 2 & 3; blazing acid-lime/gold on 5x Overclock Ghost 4!
    float isFifth = step(3.5, ghostIdx);
    float chromaSplit = max(0.0, ghostIdx - 1.0) * 0.26 * fresnel;
    vec3 baseCol = mix(uPrimaryColor, uEdgeColor, fresnel * 0.85 + wire * 0.35);
    baseCol = mix(baseCol, vec3(0.68, 1.55, 0.28) + vec3(0.75, 0.58, 0.08) * fresnel, isFifth);
    baseCol.r += chromaSplit * 0.45;
    baseCol.g += fresnel * 0.65;
    baseCol.b += chromaSplit * 0.85;

    // HDR bloom push for poster glow
    vec3 finalCol = baseCol * scan * (0.95 + fresnel * 1.3 + wire * 0.45 + flash * 1.15);
    float alpha = clamp((0.26 + fresnel * 0.72 + wire * 0.22 + flash * 0.2) * vis, 0.0, 0.96);
    gl_FragColor = vec4(finalCol, alpha);
  }
`;

const SLASH_RIBBON_INST_VERT = /* glsl */ `
  attribute vec4 aSlashA; // (progress, fade, isPhantom, ghostIndex)
  attribute vec2 aSlashB; // (swingDir, unused)

  varying vec2 vUv;
  varying vec4 vSlashA;
  varying float vSwingDir;

  void main() {
    vUv = uv;
    vSlashA = aSlashA;
    vSwingDir = aSlashB.x;
    #ifdef USE_INSTANCING
      gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    #else
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    #endif
  }
`;

const SLASH_RIBBON_INST_FRAG = /* glsl */ `
  uniform float uTime;

  varying vec2 vUv;
  varying vec4 vSlashA; // (progress, fade, isPhantom, ghostIndex)
  varying float vSwingDir;

  void main() {
    float progress = vSlashA.x;
    float fade = vSlashA.y;
    float isPhantom = vSlashA.z;
    float ghostIdx = vSlashA.w;

    float along = vSwingDir >= 0.0 ? vUv.x : (1.0 - vUv.x);
    float head = smoothstep(progress + 0.06, progress - 0.04, along);
    float tailLen = mix(0.68, 0.84, isPhantom);
    float tail = smoothstep(progress - tailLen, progress - 0.08, along);
    float arcMask = head * tail;
    if (arcMask * fade < 0.01) discard;

    float outerEdge = pow(vUv.y, 2.2);
    float hotRim = smoothstep(0.82, 0.99, vUv.y);
    float innerFade = smoothstep(0.0, 0.25, vUv.y);

    float chevCoord = fract(along * 12.0 - uTime * 7.5 + abs(vUv.y - 0.6) * 2.2);
    float chevrons = smoothstep(0.45, 0.72, chevCoord) * smoothstep(0.95, 0.72, chevCoord);

    // REAL 1/4: Molten golden 300mm silicon wafer refraction
    vec3 realCore = mix(vec3(1.48, 0.92, 0.26), vec3(1.90, 1.55, 0.75), hotRim);
    vec3 realIrid = vec3(0.32, 1.42, 0.45) * (0.35 * sin(along * 22.0 + vUv.y * 8.0) + 0.35);
    vec3 realCol = realCore + realIrid * (1.0 - hotRim);

    // PHANTOM 2/4..4/4 (+ 5x Overclock GEN 5/4 acid-lime gold surge!)
    float isFifth = step(3.5, ghostIdx);
    float quantBand = floor(vUv.y * 6.0) / 6.0;
    vec3 phBase = mix(vec3(0.06, 0.88, 0.38), vec3(0.30, 2.0, 0.90), quantBand * 0.55 + outerEdge * 0.45);
    phBase = mix(phBase, vec3(0.78, 1.85, 0.28) + vec3(0.9, 0.65, 0.1) * outerEdge, isFifth);
    phBase += vec3(0.18, 1.2, 1.4) * chevrons * 0.68;
    phBase.r += smoothstep(0.88, 1.0, vUv.y) * ghostIdx * 0.24;
    phBase.b += smoothstep(0.75, 0.92, vUv.y) * ghostIdx * 0.34;
    phBase += vec3(0.35, 1.05, 0.55) * hotRim;

    vec3 col = mix(realCol, phBase, isPhantom);
    float scan = mix(1.0, 0.92 + 0.08 * sin(along * 60.0 - uTime * 9.0), isPhantom);
    float alpha = arcMask * innerFade * (0.28 + outerEdge * 0.72 + chevrons * 0.18 * isPhantom) * fade;
    gl_FragColor = vec4(col * scan, clamp(alpha, 0.0, 0.98));
  }
`;

const TELEGRAPH_INST_VERT = /* glsl */ `
  attribute vec4 aTeleParams; // (fill, opacity, isPhantom, isCorridor)

  varying vec2 vUv;
  varying vec4 vTele;

  void main() {
    vUv = uv;
    vTele = aTeleParams;
    #ifdef USE_INSTANCING
      gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    #else
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    #endif
  }
`;

const TELEGRAPH_INST_FRAG = /* glsl */ `
  uniform float uTime;

  varying vec2 vUv;
  varying vec4 vTele; // (fill, opacity, isPhantom, isCorridor)

  void main() {
    float fill = vTele.x;
    float opacity = vTele.y;
    float isPhantom = vTele.z;
    float isCorridor = vTele.w;
    if (opacity < 0.01) discard;

    float borderX = smoothstep(0.46, 0.50, abs(vUv.x - 0.5));
    float borderY = smoothstep(0.92, 1.0, vUv.y) + smoothstep(0.08, 0.0, vUv.y);
    float border = clamp(borderX + borderY, 0.0, 1.0);

    float fillMask = smoothstep(fill + 0.03, fill - 0.04, vUv.y);
    float leadingEdge = smoothstep(0.045, 0.0, abs(vUv.y - fill));

    float chev = fract(vUv.y * 8.0 - uTime * 4.8 + abs(vUv.x - 0.5) * 1.4);
    float chevLine = smoothstep(0.65, 0.80, chev) * smoothstep(0.95, 0.80, chev);
    float flashPeak = smoothstep(0.84, 1.0, fill);

    vec3 realCol = vec3(1.18, 0.78, 0.22);
    vec3 phCol = vec3(0.14, 1.38, 0.58);
    vec3 baseCol = mix(realCol, phCol, isPhantom);
    vec3 accentCol = mix(vec3(1.65, 1.42, 0.80), vec3(0.35, 1.72, 1.48), isPhantom);

    vec3 col = baseCol * (0.45 + fillMask * 0.55) + accentCol * (border * (0.9 + flashPeak * 0.8) + leadingEdge * 0.9 + chevLine * 0.4 + flashPeak * 0.15); // in the last moment the rim glows, the area keeps its color
    float alpha = (0.11 + fillMask * 0.22 + border * (0.58 + flashPeak * 0.2) + leadingEdge * 0.5 + chevLine * 0.16 + flashPeak * 0.05) * opacity;

    if (isCorridor > 0.5) {
      float centerLine = smoothstep(0.04, 0.0, abs(vUv.x - 0.5)) * 0.38;
      col += accentCol * centerLine;
      alpha += centerLine * opacity * 0.4;
    }

    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
  }
`;

const FLOW_BRIDGE_INST_VERT = /* glsl */ `
  attribute float aBridgeOpacity;
  varying vec2 vUv;
  varying float vOpacity;

  void main() {
    vUv = uv;
    vOpacity = aBridgeOpacity;
    #ifdef USE_INSTANCING
      gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    #else
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    #endif
  }
`;

const FLOW_BRIDGE_INST_FRAG = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  varying float vOpacity;

  void main() {
    float flow = fract(vUv.x * 7.0 - uTime * 5.4);
    float centerDist = abs(vUv.y - 0.5) * 2.0;
    float chevron = smoothstep(0.08, 0.22, flow - centerDist * 0.28) * smoothstep(0.68, 0.45, flow - centerDist * 0.28);
    float coreBeam = smoothstep(0.7, 0.0, centerDist) * 0.34;
    float endFade = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.85, vUv.x);

    vec3 col = mix(vec3(0.16, 1.28, 0.52), vec3(0.45, 2.0, 1.48), chevron);
    float alpha = (chevron * 0.9 + coreBeam) * endFade * vOpacity;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

const FLOOR_SCAR_INST_VERT = /* glsl */ `
  attribute vec2 aScarParams; // (heat, isPhantom)
  varying vec2 vUv;
  varying vec2 vScar;

  void main() {
    vUv = uv;
    vScar = aScarParams;
    #ifdef USE_INSTANCING
      gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    #else
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    #endif
  }
`;

const FLOOR_SCAR_INST_FRAG = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  varying vec2 vScar; // (heat, isPhantom)

  void main() {
    float heat = vScar.x;
    float isPhantom = vScar.y;
    if (heat < 0.01) discard;

    float cx = abs(vUv.x - 0.5) * 2.0;
    float jag = sin(vUv.y * 28.0) * 0.08 + sin(vUv.y * 63.0 + 1.4) * 0.04;
    float crackDist = abs((vUv.x - 0.5) * 2.0 + jag);
    float mainCrack = smoothstep(0.28, 0.02, crackDist);
    float sideBranches = smoothstep(0.65, 0.25, cx) * smoothstep(0.75, 0.95, sin(vUv.y * 34.0 + cx * 12.0));
    float endTaper = smoothstep(0.0, 0.10, vUv.y) * smoothstep(1.0, 0.84, vUv.y);

    vec3 realCol = mix(vec3(0.95, 0.38, 0.08), vec3(1.92, 1.56, 0.55), mainCrack * heat);
    vec3 phCol = mix(vec3(0.05, 0.72, 0.32), vec3(0.45, 2.0, 1.18), mainCrack * heat);
    vec3 col = mix(realCol, phCol, isPhantom) * (0.85 + 0.15 * sin(uTime * 5.0 + vUv.y * 12.0));

    float alpha = (mainCrack * 0.95 + sideBranches * 0.45) * endTaper * heat;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.95));
  }
`;

const TAG_BILLBOARD_INST_VERT = /* glsl */ `
  attribute vec4 aTagData; // (rowIndex 0..3, opacity, widthM, heightM)

  varying vec2 vUv;
  varying float vOpacity;

  void main() {
    float row = aTagData.x;
    vOpacity = aTagData.y;
    float w = aTagData.z;
    float h = aTagData.w;

    // Select 1 of 4 rows from the 128x128 4-row DataTexture atlas
    vUv = vec2(uv.x, (uv.y + row) * 0.25);

    // True GPU camera-facing billboard around instance world center!
    #ifdef USE_INSTANCING
      vec3 centerW = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
    #else
      vec3 centerW = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
    #endif

    vec3 camRight = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
    vec3 camUp    = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    vec3 worldPos = centerW + camRight * (position.x * w) + camUp * (position.y * h);

    gl_Position = projectionMatrix * viewMatrix * vec4(worldPos, 1.0);
  }
`;

const TAG_BILLBOARD_INST_FRAG = /* glsl */ `
  uniform sampler2D uAtlas;
  varying vec2 vUv;
  varying float vOpacity;

  void main() {
    if (vOpacity < 0.01) discard;
    vec4 tex = texture2D(uAtlas, vUv);
    float a = tex.a * vOpacity;
    if (a < 0.02) discard;
    // Slight emissive boost so tags stay crisp in dark luxury penthouse lighting
    gl_FragColor = vec4(tex.rgb * 1.25, a);
  }
`;

/**
 * Pure-JS 5x7 pixel font rendered into a SINGLE 128x128 4-Row DataTexture Atlas
 * (Rows: 0='REAL 1/4', 1='GEN 2/4 +350', 2='GEN 3/4 +700', 3='GEN 4/4 1050').
 * ZERO DOM / ZERO Canvas2D!
 */
const PIXEL_FONT_5X7 = Object.freeze({
  ' ': [0, 0, 0, 0, 0, 0, 0],
  '0': [14, 17, 19, 21, 25, 17, 14],
  '1': [4, 12, 4, 4, 4, 4, 14],
  '2': [14, 17, 1, 6, 8, 16, 31],
  '3': [14, 17, 1, 6, 1, 17, 14],
  '4': [2, 6, 10, 18, 31, 2, 2],
  '5': [31, 16, 30, 1, 1, 17, 14],
  '7': [31, 1, 2, 4, 8, 8, 8],
  '/': [1, 2, 2, 4, 8, 8, 16],
  '+': [0, 4, 4, 31, 4, 4, 0],
  'A': [14, 17, 17, 31, 17, 17, 17],
  'E': [31, 16, 16, 30, 16, 16, 31],
  'G': [14, 17, 16, 23, 17, 17, 14],
  'L': [16, 16, 16, 16, 16, 16, 31],
  'N': [17, 25, 21, 19, 17, 17, 17],
  'R': [30, 17, 17, 30, 20, 18, 17],
});

function createFrameTagAtlasTexture(THREE) {
  const W = 128;
  const ROW_H = 32;
  const H = ROW_H * 4;
  const data = new Uint8Array(W * H * 4);
  const rows = [
    { label: 'REAL 1/4', isReal: true },
    { label: 'GEN 2/4 +350', isReal: false },
    { label: 'GEN 3/4 +700', isReal: false },
    { label: 'GEN 4/4 1050', isReal: false },
  ];

  function setPx(x, rowIdx, ly, r, g, b, a) {
    if (x < 0 || x >= W || ly < 0 || ly >= ROW_H) return;
    // Flip local Y inside each row so row 0 occupies v in [0, 0.25] right-side up
    const py = rowIdx * ROW_H + (ROW_H - 1 - ly);
    const idx = (py * W + x) * 4;
    data[idx] = r;
    data[idx + 1] = g;
    data[idx + 2] = b;
    data[idx + 3] = a;
  }

  for (let rowIdx = 0; rowIdx < rows.length; rowIdx++) {
    const { label, isReal } = rows[rowIdx];
    const bgR = isReal ? 28 : 6;
    const bgG = isReal ? 20 : 26;
    const bgB = isReal ? 8 : 16;
    const brR = isReal ? 245 : 54;
    const brG = isReal ? 196 : 255;
    const brB = isReal ? 80 : 158;
    const fgR = isReal ? 255 : 118;
    const fgG = isReal ? 238 : 255;
    const fgB = isReal ? 168 : 200;

    for (let y = 3; y < ROW_H - 3; y++) {
      for (let x = 3; x < W - 3; x++) {
        if ((x + y < 10) || ((W - 1 - x) + (ROW_H - 1 - y) < 10)) continue;
        const border = x <= 4 || x >= W - 5 || y <= 4 || y >= ROW_H - 5 ||
          (x + y <= 11) || ((W - 1 - x) + (ROW_H - 1 - y) <= 11);
        setPx(x, rowIdx, y, border ? brR : bgR, border ? brG : bgG, border ? brB : bgB, border ? 245 : 210);
      }
    }

    const str = label.toUpperCase();
    const scale = 2;
    const charAdv = 6 * scale;
    const totalW = str.length * charAdv - scale;
    let cx = Math.floor((W - totalW) * 0.5);
    const sy0 = Math.floor((ROW_H - 7 * scale) * 0.5);

    for (let ci = 0; ci < str.length; ci++) {
      const glyph = PIXEL_FONT_5X7[str[ci]] || PIXEL_FONT_5X7[' '];
      for (let ry = 0; ry < 7; ry++) {
        const bits = glyph[ry];
        for (let rx = 0; rx < 5; rx++) {
          if ((bits >> (4 - rx)) & 1) {
            for (let sy = 0; sy < scale; sy++) {
              for (let sx = 0; sx < scale; sx++) {
                setPx(cx + rx * scale + sx, rowIdx, sy0 + ry * scale + sy, fgR, fgG, fgB, 255);
              }
            }
          }
        }
      }
      cx += charAdv;
    }
  }

  const tex = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Pure-JS geometry merger (ZERO addon dependencies!) — bakes multiple transformed
 * primitives into ONE indexed BufferGeometry so an entire 6-winged Seraph renders in 1 draw call!
 */
function mergePartGeometries(THREE, parts) {
  let totalVerts = 0;
  let totalIdx = 0;

  for (const p of parts) {
    const pos = p.geo.attributes.position;
    totalVerts += pos.count;
    totalIdx += p.geo.index ? p.geo.index.count : pos.count;
  }

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const indices = new Uint32Array(totalIdx);

  const mat = new THREE.Matrix4();
  const nMat = new THREE.Matrix3();
  const quat = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const posV = new THREE.Vector3();
  const scaleV = new THREE.Vector3();
  const tmpV = new THREE.Vector3();
  const tmpN = new THREE.Vector3();

  let vOffset = 0;
  let iOffset = 0;

  for (const p of parts) {
    const g = p.geo;
    posV.set(p.pos?.[0] ?? 0, p.pos?.[1] ?? 0, p.pos?.[2] ?? 0);
    euler.set(p.rot?.[0] ?? 0, p.rot?.[1] ?? 0, p.rot?.[2] ?? 0);
    quat.setFromEuler(euler);
    scaleV.set(p.scale?.[0] ?? 1, p.scale?.[1] ?? 1, p.scale?.[2] ?? 1);
    mat.compose(posV, quat, scaleV);
    nMat.getNormalMatrix(mat);

    const gPos = g.attributes.position;
    const gNorm = g.attributes.normal;
    const gUv = g.attributes.uv;
    const count = gPos.count;

    for (let i = 0; i < count; i++) {
      tmpV.set(gPos.getX(i), gPos.getY(i), gPos.getZ(i)).applyMatrix4(mat);
      positions[(vOffset + i) * 3 + 0] = tmpV.x;
      positions[(vOffset + i) * 3 + 1] = tmpV.y;
      positions[(vOffset + i) * 3 + 2] = tmpV.z;

      if (gNorm) {
        tmpN.set(gNorm.getX(i), gNorm.getY(i), gNorm.getZ(i)).applyMatrix3(nMat).normalize();
      } else {
        tmpN.set(0, 1, 0);
      }
      normals[(vOffset + i) * 3 + 0] = tmpN.x;
      normals[(vOffset + i) * 3 + 1] = tmpN.y;
      normals[(vOffset + i) * 3 + 2] = tmpN.z;

      if (gUv) {
        uvs[(vOffset + i) * 2 + 0] = gUv.getX(i);
        uvs[(vOffset + i) * 2 + 1] = gUv.getY(i);
      }
    }

    if (g.index) {
      const idxArr = g.index.array;
      for (let k = 0; k < idxArr.length; k++) {
        indices[iOffset++] = idxArr[k] + vOffset;
      }
    } else {
      for (let k = 0; k < count; k++) {
        indices[iOffset++] = k + vOffset;
      }
    }

    vOffset += count;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  merged.setIndex(new THREE.BufferAttribute(indices, 1));
  return merged;
}

function buildMergedSeraphBodyGeometry(THREE) {
  const parts = [
    // Collared executive moto-armor torso
    { geo: new THREE.CylinderGeometry(0.32, 0.24, 0.92, 10), pos: [0, 1.38, 0] },
    // Structured broad leather shoulders
    { geo: new THREE.BoxGeometry(0.86, 0.22, 0.34), pos: [0, 1.76, 0] },
    // Head + swept silver-hair silhouette
    { geo: new THREE.OctahedronGeometry(0.20, 1), pos: [0, 2.08, 0.03] },
    // Floating 300mm Silicon Wafer Halo behind head
    { geo: new THREE.TorusGeometry(0.46, 0.035, 6, 20), pos: [0, 2.15, -0.22] },
    // Flowing levitating coat taper
    { geo: new THREE.ConeGeometry(0.34, 0.95, 8), pos: [0, 0.56, -0.05], rot: [Math.PI, 0, 0] },
    // 6 Articulated GPU-Fin Radiator Wings (3 symmetric swept pairs)
    { geo: new THREE.BoxGeometry(1.95, 0.34, 0.07), pos: [-1.32, 1.88, -0.34], rot: [0, -0.30, 0.42] },
    { geo: new THREE.BoxGeometry(1.95, 0.34, 0.07), pos: [ 1.32, 1.88, -0.34], rot: [0,  0.30, -0.42] },
    { geo: new THREE.BoxGeometry(1.72, 0.28, 0.07), pos: [-1.21, 1.56, -0.34], rot: [0, -0.40, 0.14] },
    { geo: new THREE.BoxGeometry(1.72, 0.28, 0.07), pos: [ 1.21, 1.56, -0.34], rot: [0,  0.40, -0.14] },
    { geo: new THREE.BoxGeometry(1.38, 0.24, 0.07), pos: [-1.05, 1.24, -0.34], rot: [0, -0.48, -0.22] },
    { geo: new THREE.BoxGeometry(1.38, 0.24, 0.07), pos: [ 1.05, 1.24, -0.34], rot: [0,  0.48, 0.22] },
  ];
  return mergePartGeometries(THREE, parts);
}

function buildMergedWaferHalberdGeometry(THREE) {
  const parts = [
    // Obsidian conduit shaft extending along +Z from grip pivot
    { geo: new THREE.CylinderGeometry(0.032, 0.038, 3.6, 6), pos: [0, 0, 1.75], rot: [Math.PI * 0.5, 0, 0] },
    // Chamfered heatsink emitter collar
    { geo: new THREE.BoxGeometry(0.24, 0.14, 0.36), pos: [0, 0, 2.75] },
    // Colossal 300mm Crescent Silicon Wafer Blade at tip
    { geo: new THREE.RingGeometry(0.55, 1.08, 16, 1, -1.1, 2.2), pos: [0, 0, 3.25], rot: [-Math.PI * 0.5, 0, 0] },
  ];
  return mergePartGeometries(THREE, parts);
}

function buildArcSectorGeometry(THREE, innerR, outerR, arcRad, segments = 32) {
  const positions = new Float32Array((segments + 1) * 2 * 3);
  const normals = new Float32Array((segments + 1) * 2 * 3);
  const uvs = new Float32Array((segments + 1) * 2 * 2);
  const indices = new Uint16Array(segments * 6);

  const half = arcRad * 0.5;
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const angle = -half + t * arcRad;
    const sn = Math.sin(angle);
    const cs = Math.cos(angle);

    const vIdx = i * 2;
    positions[vIdx * 3 + 0] = sn * innerR;
    positions[vIdx * 3 + 1] = 0;
    positions[vIdx * 3 + 2] = cs * innerR;
    normals[vIdx * 3 + 1] = 1;
    uvs[vIdx * 2 + 0] = t;
    uvs[vIdx * 2 + 1] = 0;

    positions[(vIdx + 1) * 3 + 0] = sn * outerR;
    positions[(vIdx + 1) * 3 + 1] = 0;
    positions[(vIdx + 1) * 3 + 2] = cs * outerR;
    normals[(vIdx + 1) * 3 + 1] = 1;
    uvs[(vIdx + 1) * 2 + 0] = t;
    uvs[(vIdx + 1) * 2 + 1] = 1;

    if (i < segments) {
      const iBase = i * 6;
      indices[iBase + 0] = vIdx;
      indices[iBase + 1] = vIdx + 1;
      indices[iBase + 2] = vIdx + 2;
      indices[iBase + 3] = vIdx + 2;
      indices[iBase + 4] = vIdx + 1;
      indices[iBase + 5] = vIdx + 3;
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(new THREE.BufferAttribute(indices, 1));
  return geo;
}

// Per-scene idempotency cache (prevents duplicate draw calls when main.js registers via BOTH VFXManager & P2Registry!)
const _visualsByScene = new WeakMap();

/**
 * Browser-only AAA WebGL2 Visual Factory for 4x Frame-Gen Phantom Combo.
 *
 * TOTAL SCENE FOOTPRINT:
 *   - 9 InstancedMeshes (0 draw calls when idle; <= 9 draw calls at peak 3x3 cross-hatch!)
 *   - 6 ShaderMaterials + 1 MeshBasicMaterial (ZERO mid-fight shader compile stutter!)
 *   - ZERO per-frame allocations + per-scene WeakMap idempotency guard!
 */
export function createFrameGenComboVisuals(THREE, ctx) {
  const scene = ctx?.scene;
  if (scene && _visualsByScene.has(scene)) {
    return _visualsByScene.get(scene);
  }
  const root = new THREE.Group();
  root.name = 'VFX_P2_01_FrameGenCombo';
  if (scene) scene.add(root);

  const MAX_PHANTOMS = 12; // Up to 11 overlapping 4x/5x phantoms + 1 Feint Glitch Decoy!
  const MAX_SLASHES = 12;  // 1 Real + 11 Phantoms
  const MAX_TELES = 12;
  const MAX_SCARS = 8;
  const MAX_SHARDS = 160;

  // --- Shared Geometries ---
  const seraphBodyGeo = buildMergedSeraphBodyGeometry(THREE);
  const halberdGeo = buildMergedWaferHalberdGeometry(THREE);
  const slashArcGeo = buildArcSectorGeometry(THREE, 0.30, 1.0, Math.PI, 32);
  const teleArcGeo = buildArcSectorGeometry(THREE, 0.16, 1.0, Math.PI, 28);
  const teleCorridorGeo = new THREE.PlaneGeometry(1, 1, 1, 1);
  teleCorridorGeo.rotateX(-Math.PI * 0.5);
  teleCorridorGeo.translate(0, 0, 0.5);

  const flowBridgeGeo = new THREE.PlaneGeometry(1, 0.55, 6, 1);
  flowBridgeGeo.rotateX(-Math.PI * 0.5);
  flowBridgeGeo.translate(0.5, 0, 0);

  const scarGeo = new THREE.PlaneGeometry(1, 1, 1, 1);
  scarGeo.rotateX(-Math.PI * 0.5);
  scarGeo.translate(0, 0, 0.5);

  const tagQuadGeo = new THREE.PlaneGeometry(1, 1, 1, 1);
  const shardGeo = new THREE.OctahedronGeometry(0.085, 0);

  // --- Per-Instance Typed Buffers ---
  const seraphMetaArr = new Float32Array(MAX_PHANTOMS * 4);
  const seraphMotionArr = new Float32Array(MAX_PHANTOMS * 2);
  const seraphMetaAttr = new THREE.InstancedBufferAttribute(seraphMetaArr, 4);
  const seraphMotionAttr = new THREE.InstancedBufferAttribute(seraphMotionArr, 2);
  seraphBodyGeo.setAttribute('aInstMeta', seraphMetaAttr);
  seraphBodyGeo.setAttribute('aInstMotion', seraphMotionAttr);

  const halberdMetaArr = new Float32Array(MAX_PHANTOMS * 4);
  const halberdMotionArr = new Float32Array(MAX_PHANTOMS * 2);
  const halberdMetaAttr = new THREE.InstancedBufferAttribute(halberdMetaArr, 4);
  const halberdMotionAttr = new THREE.InstancedBufferAttribute(halberdMotionArr, 2);
  halberdGeo.setAttribute('aInstMeta', halberdMetaAttr);
  halberdGeo.setAttribute('aInstMotion', halberdMotionAttr);

  const slashAArr = new Float32Array(MAX_SLASHES * 4);
  const slashBArr = new Float32Array(MAX_SLASHES * 2);
  const slashAAttr = new THREE.InstancedBufferAttribute(slashAArr, 4);
  const slashBAttr = new THREE.InstancedBufferAttribute(slashBArr, 2);
  slashArcGeo.setAttribute('aSlashA', slashAAttr);
  slashArcGeo.setAttribute('aSlashB', slashBAttr);

  const teleArcArr = new Float32Array(MAX_TELES * 4);
  const teleArcAttr = new THREE.InstancedBufferAttribute(teleArcArr, 4);
  teleArcGeo.setAttribute('aTeleParams', teleArcAttr);

  const teleCorrArr = new Float32Array(MAX_TELES * 4);
  const teleCorrAttr = new THREE.InstancedBufferAttribute(teleCorrArr, 4);
  teleCorridorGeo.setAttribute('aTeleParams', teleCorrAttr);

  const bridgeOpArr = new Float32Array(MAX_PHANTOMS);
  const bridgeOpAttr = new THREE.InstancedBufferAttribute(bridgeOpArr, 1);
  flowBridgeGeo.setAttribute('aBridgeOpacity', bridgeOpAttr);

  const scarParamArr = new Float32Array(MAX_SCARS * 2);
  const scarParamAttr = new THREE.InstancedBufferAttribute(scarParamArr, 2);
  scarGeo.setAttribute('aScarParams', scarParamAttr);

  const tagDataArr = new Float32Array(MAX_SLASHES * 4);
  const tagDataAttr = new THREE.InstancedBufferAttribute(tagDataArr, 4);
  tagQuadGeo.setAttribute('aTagData', tagDataAttr);

  // --- 6 Shared ShaderMaterials + 1 MeshBasicMaterial ---
  const phantomSeraphMat = new THREE.ShaderMaterial({
    vertexShader: PHANTOM_SERAPH_INST_VERT,
    fragmentShader: PHANTOM_SERAPH_INST_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPrimaryColor: { value: new THREE.Color('#18E874') },
      uEdgeColor: { value: new THREE.Color('#38F6FF') },
    },
  });

  const slashRibbonMat = new THREE.ShaderMaterial({
    vertexShader: SLASH_RIBBON_INST_VERT,
    fragmentShader: SLASH_RIBBON_INST_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 } },
  });

  const telegraphMat = new THREE.ShaderMaterial({
    vertexShader: TELEGRAPH_INST_VERT,
    fragmentShader: TELEGRAPH_INST_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 } },
  });

  const flowBridgeMat = new THREE.ShaderMaterial({
    vertexShader: FLOW_BRIDGE_INST_VERT,
    fragmentShader: FLOW_BRIDGE_INST_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 } },
  });

  const floorScarMat = new THREE.ShaderMaterial({
    vertexShader: FLOOR_SCAR_INST_VERT,
    fragmentShader: FLOOR_SCAR_INST_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 } },
  });

  const tagAtlasTex = createFrameTagAtlasTexture(THREE);
  const frameTagMat = new THREE.ShaderMaterial({
    vertexShader: TAG_BILLBOARD_INST_VERT,
    fragmentShader: TAG_BILLBOARD_INST_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uAtlas: { value: tagAtlasTex } },
  });

  const shardMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  // --- 9 InstancedMeshes (ALL count = 0 when idle -> ZERO wasted GPU draw calls!) ---
  function makeInst(geo, mat, maxCount, name) {
    const m = new THREE.InstancedMesh(geo, mat, maxCount);
    m.name = name;
    m.count = 0;
    m.frustumCulled = false;
    if (m.instanceMatrix?.setUsage && THREE.DynamicDrawUsage) {
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    }
    root.add(m);
    return m;
  }

  const seraphBodyInst = makeInst(seraphBodyGeo, phantomSeraphMat, MAX_PHANTOMS, 'FrameGen_SeraphBodies');
  const halberdInst    = makeInst(halberdGeo, phantomSeraphMat, MAX_PHANTOMS, 'FrameGen_PhantomHalberds');
  const slashInst      = makeInst(slashArcGeo, slashRibbonMat, MAX_SLASHES, 'FrameGen_SlashRibbons');
  const teleArcInst    = makeInst(teleArcGeo, telegraphMat, MAX_TELES, 'FrameGen_TelegraphArcs');
  const teleCorrInst   = makeInst(teleCorridorGeo, telegraphMat, MAX_TELES, 'FrameGen_TelegraphCorridors');
  const bridgeInst     = makeInst(flowBridgeGeo, flowBridgeMat, MAX_PHANTOMS, 'FrameGen_OpticalFlowBridges');
  const scarInst       = makeInst(scarGeo, floorScarMat, MAX_SCARS, 'FrameGen_MarbleFissures');
  const tagInst        = makeInst(tagQuadGeo, frameTagMat, MAX_SLASHES, 'FrameGen_FrameTags');
  const shardInst      = makeInst(shardGeo, shardMat, MAX_SHARDS, 'FrameGen_PixelShards');

  // Pre-allocated scratch objects (ZERO per-frame GC!)
  const dummy = new THREE.Object3D();
  const childDummy = new THREE.Object3D();
  const parentMat = new THREE.Matrix4();
  const childMat = new THREE.Matrix4();
  const combinedMat = new THREE.Matrix4();
  const anchorPos = new THREE.Vector3();
  const goldColor = new THREE.Color('#FFD25A');
  const emeraldColor = new THREE.Color('#32FF96');
  const cyanColor = new THREE.Color('#36F2FF');

  const shards = [];
  let shardCursor = 0;
  for (let i = 0; i < MAX_SHARDS; i++) {
    shards.push({
      life: 0, maxLife: 0.5,
      x: 0, y: -50, z: 0,
      vx: 0, vy: 0, vz: 0,
      rx: 0, ry: 0, vrx: 0, vry: 0, scale: 0,
    });
    if (typeof shardInst.setColorAt === 'function') shardInst.setColorAt(i, emeraldColor);
  }
  if (shardInst.instanceColor) shardInst.instanceColor.needsUpdate = true;

  const firedBurstIds = new Set();
  let realFadeTimer = 0;
  let lastRealSlashPose = { x: 0, y: 1.4, z: 0, yaw: 0, stageIndex: 0, swingDir: 1, tiltRad: 0.3, scaleX: 5.4, scaleZ: 5.4, isVertical: false };
  let lastRealStageKey = '';
  let teleShown = 0;
  let realShown = 0;
  const lastTele = { matrix: new THREE.Matrix4(), fill: 1, arc: true };
  let clock = 0;

  function spawnShardBurst(x, y, z, yaw, count, isPhantom) {
    const fx = Math.sin(yaw);
    const fz = Math.cos(yaw);
    for (let k = 0; k < count; k++) {
      const idx = shardCursor;
      const s = shards[idx];
      shardCursor = (shardCursor + 1) % MAX_SHARDS;
      const spreadA = (Math.random() - 0.5) * Math.PI * 1.4;
      const speed = 3.5 + Math.random() * 7.5;
      const dirX = fx * Math.cos(spreadA) - fz * Math.sin(spreadA);
      const dirZ = fx * Math.sin(spreadA) + fz * Math.cos(spreadA);

      s.life = 0.28 + Math.random() * 0.36;
      s.maxLife = s.life;
      s.x = x + (Math.random() - 0.5) * 1.2;
      s.y = y + Math.random() * 1.1;
      s.z = z + (Math.random() - 0.5) * 1.2;
      s.vx = dirX * speed;
      s.vy = 1.6 + Math.random() * 4.4;
      s.vz = dirZ * speed;
      s.rx = Math.random() * TWO_PI;
      s.ry = Math.random() * TWO_PI;
      s.vrx = (Math.random() - 0.5) * 14;
      s.vry = (Math.random() - 0.5) * 14;
      s.scale = 0.65 + Math.random() * 1.15;

      if (typeof shardInst.setColorAt === 'function') {
        s.color = !isPhantom ? goldColor : (Math.random() > 0.35 ? emeraldColor : cyanColor);
      }
    }
    if (shardInst.instanceColor) shardInst.instanceColor.needsUpdate = true;
  }

  /**
   * Primary parameter order `(dt, state, bossOrCtx)` matches VFXManager's `dt_state` auto-detector!
   * Also defensively accepts legacy `(state, bossOrCtx, dt)` seamlessly — ZERO NaN clock freeze!
   */
  function update(dt, state, bossOrCtx) {
    let stepDt = 1 / 60;
    let simSnapshot = state;
    let extraCtx = bossOrCtx;

    if (typeof dt === 'number') {
      stepDt = Math.max(0, Number.isFinite(dt) ? dt : 1 / 60);
    } else if (dt && typeof dt === 'object') {
      simSnapshot = dt;
      extraCtx = state;
      stepDt = Math.max(0, typeof bossOrCtx === 'number' && Number.isFinite(bossOrCtx) ? bossOrCtx : 1 / 60);
    }
    clock += stepDt;

    phantomSeraphMat.uniforms.uTime.value = clock;
    slashRibbonMat.uniforms.uTime.value = clock;
    telegraphMat.uniforms.uTime.value = clock;
    flowBridgeMat.uniforms.uTime.value = clock;
    floorScarMat.uniforms.uTime.value = clock;

    const snap = (simSnapshot && typeof simSnapshot === 'object') ? simSnapshot : runtimeVisualMirror;
    const boss = snap.boss || extraCtx?.boss || extraCtx || null;
    const bossModel = (extraCtx && extraCtx.anchors ? extraCtx : null) || extraCtx?.bossModel || extraCtx?.modelP2 || ctx?.bossModel || ctx?.modelP2 || null;

    const bx = Number(boss?.x ?? boss?.pos?.x ?? snap.bossX ?? runtimeVisualMirror.bossX ?? 0);
    const by = Number(boss?.y ?? boss?.pos?.y ?? snap.bossY ?? runtimeVisualMirror.bossY ?? DEFAULT_HOVER_Y);
    const bz = Number(boss?.z ?? boss?.pos?.z ?? snap.bossZ ?? runtimeVisualMirror.bossZ ?? 0);
    const bYaw = Number(boss?.yaw ?? boss?.facingYaw ?? snap.stageYaw ?? runtimeVisualMirror.stageYaw ?? 0);

    // Pull live GameEngine activeAttack when VFXManager passes rs (with rs.isActive / rs.activeAttack)!
    const liveAtk = (snap.isActive && snap.activeAttack) ? snap.activeAttack : null;
    const subState = liveAtk
      ? (liveAtk.delayHeldSec > 0.01 && liveAtk.stage === 'WINDUP' ? 'WINDUP_HOLD' : liveAtk.stage)
      : (snap.subState || (snap.isActive === false ? 'IDLE' : snap.stage) || (runtimeVisualMirror.active ? runtimeVisualMirror.subState : 'IDLE'));
    const stageIndex = Number(liveAtk?.comboStep ?? snap.stageIndex ?? snap.comboStep ?? runtimeVisualMirror.stageIndex ?? 0);
    const stage = getStageSpec(stageIndex);
    const stageElapsed = Number(liveAtk?.stageElapsed ?? snap.stageElapsed ?? runtimeVisualMirror.stageElapsed ?? 0);
    const isRealWindup = subState === 'WINDUP' || subState === 'WINDUP_HOLD';
    const isRealActive = subState === 'ACTIVE';
    const isRealRecovery = subState === 'RECOVERY';

    // Drive @22 Silicon Seraph reactive hooks if mounted!
    if (bossModel) {
      if (isRealWindup) {
        const isHold = subState === 'WINDUP_HOLD';
        if (typeof bossModel.setWingFormation === 'function') {
          bossModel.setWingFormation(stage.stageIndex === 2 ? 'hex_halo' : 'x_flare', isHold ? 1.0 : 0.82);
        }
        if (typeof bossModel.setWingSpread === 'function') {
          bossModel.setWingSpread(stage.stageIndex === 2 ? 1.52 : 1.08);
        }
        if (typeof bossModel.setFanSpeed === 'function') {
          bossModel.setFanSpeed(stage.stageIndex === 2 ? 7.2 : 4.8);
        }
        if (typeof bossModel.setHalberdGlow === 'function') {
          bossModel.setHalberdGlow(1.0 + 1.3 * teleShown, stage.stageIndex === 2 ? 0x4cff1a : 0xffd25a);
        }
        if (stage.stageIndex === 2 && typeof bossModel.setCoreCharge === 'function') {
          bossModel.setCoreCharge(1.25 + (snap.holdChargeRatio || 0) * 0.25);
        }
      } else if (isRealActive) {
        if (typeof bossModel.setEmissiveBoost === 'function') bossModel.setEmissiveBoost(2.1 * realShown);
        if (typeof bossModel.setHalberdGlow === 'function') bossModel.setHalberdGlow(2.3 + 0.4 * realShown, 0xffd25a);
      } else if (isRealRecovery && stage.stageIndex === 2) {
        if (typeof bossModel.setOverheat === 'function') bossModel.setOverheat(1.3);
        if (typeof bossModel.setWingSpread === 'function') bossModel.setWingSpread(0.45);
        if (typeof bossModel.setFanSpeed === 'function') bossModel.setFanSpeed(1.4);
      }
    }

    let nSeraph = 0;
    let nHalberd = 0;
    let nSlash = 0;
    let nTeleArc = 0;
    let nTeleCorr = 0;
    let nBridge = 0;
    let nTag = 0;

    // ------------------------------------------------------------------
    // 1. REAL BOSS FLOOR TELEGRAPH + GOLDEN WAFER SLASH RIBBON + REAL TAG
    // ------------------------------------------------------------------
    teleShown = clamp(teleShown + (isRealWindup ? stepDt * 9 : -stepDt * 7), 0, 1);
    if (isRealWindup) {
      const fill = subState === 'WINDUP_HOLD'
        ? 0.95 + 0.04 * Math.sin(clock * 6.0)
        : clamp(snap.windupProgress ?? (stageElapsed / stage.windupSec), 0, 1);

      if (stage.shape === 'arc') {
        dummy.position.set(bx, 0.035, bz);
        dummy.rotation.set(0, bYaw, 0);
        dummy.scale.set(stage.maxRadiusM, 1, stage.maxRadiusM);
        dummy.updateMatrix();
        teleArcInst.setMatrixAt(nTeleArc, dummy.matrix);
        teleArcArr[nTeleArc * 4 + 0] = fill;
        teleArcArr[nTeleArc * 4 + 1] = 0.88 * teleShown;
        lastTele.arc = true;
        teleArcArr[nTeleArc * 4 + 2] = 0.0;
        teleArcArr[nTeleArc * 4 + 3] = 0.0;
        nTeleArc++;
      } else {
        dummy.position.set(bx, 0.04, bz);
        dummy.rotation.set(0, bYaw, 0);
        dummy.scale.set(stage.corridorHalfWidthM * 2.0, 1, stage.corridorLengthM);
        dummy.updateMatrix();
        teleCorrInst.setMatrixAt(nTeleCorr, dummy.matrix);
        teleCorrArr[nTeleCorr * 4 + 0] = fill;
        teleCorrArr[nTeleCorr * 4 + 1] = 0.88 * teleShown;
        lastTele.arc = false;
        teleCorrArr[nTeleCorr * 4 + 2] = 0.0;
        teleCorrArr[nTeleCorr * 4 + 3] = 1.0;
        nTeleCorr++;
      }
      lastTele.matrix.copy(dummy.matrix);
      lastTele.fill = fill;
    } else if (teleShown > 0.004) {
      const inst = lastTele.arc ? teleArcInst : teleCorrInst;
      const arr = lastTele.arc ? teleArcArr : teleCorrArr;
      inst.setMatrixAt(0, lastTele.matrix);
      arr[0] = lastTele.fill;
      arr[1] = 0.88 * teleShown;
      arr[2] = 0.0;
      arr[3] = lastTele.arc ? 0.0 : 1.0;
      if (lastTele.arc) nTeleArc++;
      else nTeleCorr++;
    }

    realShown = isRealActive ? Math.min(1, realShown + stepDt * 12) : realFadeTimer > 0 ? realShown : 0;
    if (isRealActive) {
      realFadeTimer = 0.24;
      const stageKey = `${stage.stageIndex}_${Math.floor((snap.simClock || clock) * 2)}`;
      if (stageKey !== lastRealStageKey) {
        lastRealStageKey = stageKey;
        spawnShardBurst(bx + forwardX(bYaw) * 2.4, by + 1.4, bz + forwardZ(bYaw) * 2.4, bYaw, 18, false);
      }

      let slashY = by + 1.42 + (snap.bossPose?.hoverOffsetY ?? 0) * 0.4;
      const halberdAnchor = bossModel?.anchors?.halberdCenter || bossModel?.sockets?.halberdCenter;
      if (halberdAnchor && typeof halberdAnchor.getWorldPosition === 'function') {
        halberdAnchor.getWorldPosition(anchorPos);
        if (Number.isFinite(anchorPos.y) && anchorPos.y > 0.2) slashY = anchorPos.y;
      }

      const isVert = stage.shape !== 'arc';
      lastRealSlashPose = {
        x: bx, y: slashY, z: bz, yaw: bYaw,
        stageIndex: stage.stageIndex,
        swingDir: stage.swingDir >= 0 ? 1.0 : -1.0,
        tiltRad: isVert ? Math.PI * 0.5 : stage.tiltRad,
        scaleX: isVert ? stage.corridorLengthM * 0.72 : stage.maxRadiusM,
        scaleZ: isVert ? stage.corridorLengthM * 0.85 : stage.maxRadiusM,
        isVertical: isVert,
      };

      const swingP = clamp((snap.swingProgress ?? snap.activeProgress ?? (liveAtk ? runtimeVisualMirror.swingProgress : 0.55)) * 1.15, 0, 1);
      dummy.position.set(bx, slashY, bz);
      dummy.rotation.set(0, bYaw, lastRealSlashPose.tiltRad);
      dummy.scale.set(lastRealSlashPose.scaleX, 1, lastRealSlashPose.scaleZ);
      dummy.updateMatrix();
      slashInst.setMatrixAt(nSlash, dummy.matrix);
      slashAArr[nSlash * 4 + 0] = swingP;
      slashAArr[nSlash * 4 + 1] = realShown;
      slashAArr[nSlash * 4 + 2] = 0.0; // Real golden wafer!
      slashAArr[nSlash * 4 + 3] = 0.0;
      slashBArr[nSlash * 2 + 0] = lastRealSlashPose.swingDir;
      nSlash++;

      dummy.position.set(bx + forwardX(bYaw) * 2.6, by + 2.85, bz + forwardZ(bYaw) * 2.6);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      tagInst.setMatrixAt(nTag, dummy.matrix);
      tagDataArr[nTag * 4 + 0] = 0.0; // Row 0 = REAL 1/4
      tagDataArr[nTag * 4 + 1] = 0.95 * realShown;
      tagDataArr[nTag * 4 + 2] = 1.65;
      tagDataArr[nTag * 4 + 3] = 0.42;
      nTag++;
    } else if (realFadeTimer > 0) {
      realFadeTimer = Math.max(0, realFadeTimer - stepDt);
      const f = realFadeTimer / 0.24;
      if (f > 0.02) {
        dummy.position.set(lastRealSlashPose.x, lastRealSlashPose.y, lastRealSlashPose.z);
        dummy.rotation.set(0, lastRealSlashPose.yaw, lastRealSlashPose.tiltRad);
        dummy.scale.set(lastRealSlashPose.scaleX, 1, lastRealSlashPose.scaleZ);
        dummy.updateMatrix();
        slashInst.setMatrixAt(nSlash, dummy.matrix);
        slashAArr[nSlash * 4 + 0] = 1.0;
        slashAArr[nSlash * 4 + 1] = f * realShown;
        slashAArr[nSlash * 4 + 2] = 0.0;
        slashAArr[nSlash * 4 + 3] = 0.0;
        slashBArr[nSlash * 2 + 0] = lastRealSlashPose.swingDir;
        nSlash++;

        dummy.position.set(
          lastRealSlashPose.x + forwardX(lastRealSlashPose.yaw) * 2.6,
          lastRealSlashPose.y + 1.4,
          lastRealSlashPose.z + forwardZ(lastRealSlashPose.yaw) * 2.6
        );
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        tagInst.setMatrixAt(nTag, dummy.matrix);
        tagDataArr[nTag * 4 + 0] = 0.0;
        tagDataArr[nTag * 4 + 1] = f * 0.95 * realShown;
        tagDataArr[nTag * 4 + 2] = 1.65;
        tagDataArr[nTag * 4 + 3] = 0.42;
        nTag++;
      }
    }

    // ------------------------------------------------------------------
    // 2. POOLED INSTANCED AI-GENERATED PHANTOMS (+ 5x OVERCLOCK + FEINT GLITCH DECOY!)
    // ------------------------------------------------------------------
    let rawPhantoms = Array.isArray(snap.phantoms) ? snap.phantoms : null;
    if (!rawPhantoms) {
      rawPhantoms = runtimeVisualMirror.phantoms;
      if (Array.isArray(snap.hazards)) {
        for (let i = rawPhantoms.length - 1; i >= 0; i--) {
          const id = rawPhantoms[i].engineHazardId;
          if (rawPhantoms[i].expired || (id && !snap.hazards.some((h) => h.id === id))) rawPhantoms.splice(i, 1);
        }
      }
    }
    for (let i = 0; i < rawPhantoms.length && nSeraph < MAX_PHANTOMS - 1; i++) {
      const p = rawPhantoms[i];
      if (!p || p.expired || p.state === 'EXPIRED') continue;

      if (typeof ctx?.markEntityHandled === 'function') {
        if (p.id) ctx.markEntityHandled(p.id);
        if (p.engineHazardId) ctx.markEntityHandled(p.engineHazardId);
      }
      if (p.state === 'PENDING') continue;

      if (p.state === 'ACTIVE' && !firedBurstIds.has(p.id)) {
        firedBurstIds.add(p.id);
        if (firedBurstIds.size > 32) firedBurstIds.clear();
        spawnShardBurst(p.x + forwardX(p.yaw) * 2.2, 1.35, p.z + forwardZ(p.yaw) * 2.2, p.yaw, 14, true);
      }

      const slamDropY = p.shape === 'fissure_slam'
        ? (p.state === 'TELEGRAPH' ? 1.15 * (1 - p.telegraphProgress * 0.2) : 1.15 * (1 - p.swingProgress))
        : 0.45 + (p.y || 0) * 0.5;

      const dissolve = p.state === 'TELEGRAPH' ? (1.0 - p.telegraphProgress) * 0.48 : p.state === 'DISSOLVE' ? p.dissolveProgress : 0.0;
      const flash = p.state === 'ACTIVE'
        ? 0.7 - 0.3 * p.swingProgress
        : p.state === 'DISSOLVE'
          ? 0.4 * (1.0 - clamp(p.dissolveProgress, 0, 1))
          : smoothstepVal(0.55, 1.0, p.telegraphProgress) * 0.7;
      const appear = p.state === 'TELEGRAPH' ? smoothstepVal(0.0, 0.3, p.telegraphProgress) : 1.0;
      const opacity = (0.92 - (p.ghostIndex - 1) * 0.10) * appear;
      const swingAngle = p.state === 'ACTIVE' ? (p.swingProgress * 2.0 - 1.0) * (p.swingDir || 1) : -0.6;
      const glitchAmp = p.state === 'TELEGRAPH' ? (1.0 - p.telegraphProgress) * 0.9 : p.state === 'DISSOLVE' ? 0.25 + 0.85 * clamp(p.dissolveProgress, 0, 1) : 0.25;

      // A) Merged 6-Wing Seraph Body instance
      dummy.position.set(p.x, slamDropY, p.z);
      dummy.rotation.set(0, p.yaw, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      parentMat.copy(dummy.matrix);
      seraphBodyInst.setMatrixAt(nSeraph, parentMat);
      seraphMetaArr[nSeraph * 4 + 0] = p.ghostIndex;
      seraphMetaArr[nSeraph * 4 + 1] = dissolve;
      seraphMetaArr[nSeraph * 4 + 2] = flash;
      seraphMetaArr[nSeraph * 4 + 3] = opacity;
      seraphMotionArr[nSeraph * 2 + 0] = swingAngle;
      seraphMotionArr[nSeraph * 2 + 1] = glitchAmp;
      nSeraph++;

      // B) Swinging Colossal Silicon Wafer-Halberd instance
      childDummy.position.set(0, 1.52, 0.15);
      if (p.shape === 'arc') {
        const dir = p.swingDir >= 0 ? 1 : -1;
        const swingT = p.state === 'TELEGRAPH' ? p.telegraphProgress * 0.12 : p.swingProgress;
        childDummy.rotation.set(0, (-1.35 + 2.80 * swingT) * dir, p.tiltRad);
      } else {
        const chopT = p.state === 'TELEGRAPH' ? 0 : p.swingProgress;
        childDummy.rotation.set(-1.35 + chopT * 1.95, 0, 0);
      }
      childDummy.scale.set(1, 1, 1);
      childDummy.updateMatrix();
      childMat.copy(childDummy.matrix);
      combinedMat.multiplyMatrices(parentMat, childMat);
      halberdInst.setMatrixAt(nHalberd, combinedMat);
      halberdMetaArr[nHalberd * 4 + 0] = p.ghostIndex;
      halberdMetaArr[nHalberd * 4 + 1] = dissolve;
      halberdMetaArr[nHalberd * 4 + 2] = flash;
      halberdMetaArr[nHalberd * 4 + 3] = opacity;
      halberdMotionArr[nHalberd * 2 + 0] = 0;
      halberdMotionArr[nHalberd * 2 + 1] = glitchAmp * 0.7;
      nHalberd++;

      // C) Floor Telegraph instance
      const teleOut = p.state === 'ACTIVE' ? 1.0 - smoothstepVal(0.0, 0.6, p.swingProgress) : 1.0;
      if (p.state === 'TELEGRAPH' || (p.state === 'ACTIVE' && teleOut > 0.01)) {
        const teleFill = p.state === 'ACTIVE' ? 1.0 : p.telegraphProgress;
        const teleAlpha = 0.85 * smoothstepVal(0.0, 0.2, teleFill) * teleOut;
        if (p.shape === 'arc' && nTeleArc < MAX_TELES) {
          dummy.position.set(p.x, 0.03 + p.ghostIndex * 0.004, p.z);
          dummy.rotation.set(0, p.yaw, 0);
          dummy.scale.set(p.maxRadiusM, 1, p.maxRadiusM);
          dummy.updateMatrix();
          teleArcInst.setMatrixAt(nTeleArc, dummy.matrix);
          teleArcArr[nTeleArc * 4 + 0] = teleFill;
          teleArcArr[nTeleArc * 4 + 1] = teleAlpha;
          teleArcArr[nTeleArc * 4 + 2] = 1.0;
          teleArcArr[nTeleArc * 4 + 3] = 0.0;
          nTeleArc++;
        } else if (p.shape !== 'arc' && nTeleCorr < MAX_TELES) {
          dummy.position.set(p.x, 0.035 + p.ghostIndex * 0.004, p.z);
          dummy.rotation.set(0, p.yaw, 0);
          dummy.scale.set(p.corridorHalfWidthM * 2.0, 1, p.corridorLengthM);
          dummy.updateMatrix();
          teleCorrInst.setMatrixAt(nTeleCorr, dummy.matrix);
          teleCorrArr[nTeleCorr * 4 + 0] = teleFill;
          teleCorrArr[nTeleCorr * 4 + 1] = teleAlpha;
          teleCorrArr[nTeleCorr * 4 + 2] = 1.0;
          teleCorrArr[nTeleCorr * 4 + 3] = 1.0;
          nTeleCorr++;
        }
      }

      // D) Digital Emerald Phantom Slash Ribbon instance
      if ((p.state === 'ACTIVE' || (p.state === 'DISSOLVE' && p.dissolveProgress < 0.75)) && nSlash < MAX_SLASHES) {
        dummy.position.set(p.x, 1.38 + slamDropY * 0.35, p.z);
        if (p.shape === 'arc') {
          dummy.rotation.set(0, p.yaw, p.tiltRad);
          dummy.scale.set(p.maxRadiusM, 1, p.maxRadiusM);
        } else {
          dummy.rotation.set(0, p.yaw, Math.PI * 0.5);
          dummy.scale.set(p.corridorLengthM * 0.75, 1, p.corridorLengthM * 0.85);
        }
        dummy.updateMatrix();
        slashInst.setMatrixAt(nSlash, dummy.matrix);
        slashAArr[nSlash * 4 + 0] = p.state === 'ACTIVE' ? clamp(p.swingProgress * 1.15, 0, 1) : 1.0;
        slashAArr[nSlash * 4 + 1] = p.state === 'ACTIVE' ? 0.95 : (1.0 - p.dissolveProgress / 0.75) * 0.85;
        slashAArr[nSlash * 4 + 2] = 1.0;
        slashAArr[nSlash * 4 + 3] = p.ghostIndex;
        slashBArr[nSlash * 2 + 0] = p.swingDir >= 0 ? 1.0 : -1.0;
        nSlash++;
      }

      // E) Optical-Flow Motion Vector Bridge instance
      const bdx = p.x - p.sourceX;
      const bdz = p.z - p.sourceZ;
      const bLen = Math.hypot(bdx, bdz);
      if (bLen > 0.25 && (p.state === 'TELEGRAPH' || p.state === 'ACTIVE' || (p.state === 'DISSOLVE' && p.dissolveProgress < 0.6)) && nBridge < MAX_PHANTOMS) {
        dummy.position.set(p.sourceX, 0.22 + p.ghostIndex * 0.08, p.sourceZ);
        dummy.rotation.set(0, -Math.atan2(bdz, bdx), 0);
        dummy.scale.set(bLen, 1, 1);
        dummy.updateMatrix();
        bridgeInst.setMatrixAt(nBridge, dummy.matrix);
        bridgeOpArr[nBridge] = p.state === 'ACTIVE'
          ? 0.65 + 0.2 * smoothstepVal(0.0, 0.5, p.swingProgress)
          : p.state === 'DISSOLVE'
            ? 0.85 * (1.0 - p.dissolveProgress / 0.6)
            : 0.65 * p.telegraphProgress;
        nBridge++;
      }

      // F) Camera-Facing Diegetic Frame Tag Billboard instance
      if (nTag < MAX_SLASHES) {
        dummy.position.set(p.x, slamDropY + 2.75, p.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        tagInst.setMatrixAt(nTag, dummy.matrix);
        tagDataArr[nTag * 4 + 0] = clamp(p.ghostIndex, 1, 3);
        tagDataArr[nTag * 4 + 1] = p.state === 'DISSOLVE' ? (1.0 - p.dissolveProgress) * 0.85 : p.state === 'ACTIVE' ? 0.80 + 0.05 * p.swingProgress : p.telegraphProgress * 0.80;
        tagDataArr[nTag * 4 + 2] = 1.9;
        tagDataArr[nTag * 4 + 3] = 0.46;
        nTag++;
      }
    }

    // Optional Feint Glitch Decoy silhouette ("HALLUCINATED WINDUP!")
    const decoy = snap.feintDecoy || runtimeVisualMirror.feintDecoy;
    if (decoy && nSeraph < MAX_PHANTOMS) {
      const t = clamp(decoy.age / Math.max(0.01, decoy.maxAge), 0, 1);
      dummy.position.set(decoy.x, decoy.y || 0.45, decoy.z);
      dummy.rotation.set(0, decoy.yaw, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      seraphBodyInst.setMatrixAt(nSeraph, dummy.matrix);
      seraphMetaArr[nSeraph * 4 + 0] = 3.0;
      seraphMetaArr[nSeraph * 4 + 1] = t;
      seraphMetaArr[nSeraph * 4 + 2] = 0.4 * (1 - t);
      seraphMetaArr[nSeraph * 4 + 3] = 0.78 * (1 - t);
      seraphMotionArr[nSeraph * 2 + 0] = -0.8;
      seraphMotionArr[nSeraph * 2 + 1] = 1.3;
      nSeraph++;
    }

    // ------------------------------------------------------------------
    // 3. COOLING STAGE-3 MARBLE FISSURE SCARS
    // ------------------------------------------------------------------
    const rawScars = Array.isArray(snap.floorScars) ? snap.floorScars : runtimeVisualMirror.floorScars;
    let nScar = 0;
    for (let i = 0; i < rawScars.length && nScar < MAX_SCARS; i++) {
      const sc = rawScars[i];
      if (!sc) continue;
      // The combo's own clock stops with the combo; after that the scars cool down by the picture's.
      if (!liveAtk && rawScars === runtimeVisualMirror.floorScars) sc.age += stepDt;
      const heat = clamp(1.0 - sc.age / Math.max(0.01, sc.maxAge), 0, 1);
      if (heat <= 0.01) continue;
      dummy.position.set(sc.x, 0.025 + nScar * 0.002, sc.z);
      dummy.rotation.set(0, sc.yaw, 0);
      dummy.scale.set(sc.halfWidth * 2.2, 1, sc.length);
      dummy.updateMatrix();
      scarInst.setMatrixAt(nScar, dummy.matrix);
      scarParamArr[nScar * 2 + 0] = heat;
      scarParamArr[nScar * 2 + 1] = sc.isPhantom ? 1.0 : 0.0;
      nScar++;
    }

    // ------------------------------------------------------------------
    // 4. INSTANCED PIXEL-SHARD SPARKS
    // ------------------------------------------------------------------
    let nShardsAlive = 0;
    for (let i = 0; i < MAX_SHARDS; i++) {
      const s = shards[i];
      if (s.life <= 0) continue;
      s.life -= stepDt;
      if (s.life <= 0) continue;
      s.vy -= 11.5 * stepDt;
      s.x += s.vx * stepDt;
      s.y = Math.max(0.05, s.y + s.vy * stepDt);
      s.z += s.vz * stepDt;
      s.rx += s.vrx * stepDt;
      s.ry += s.vry * stepDt;
      const t = clamp(s.life / s.maxLife, 0, 1);
      const sc = s.scale * t;
      dummy.position.set(s.x, s.y, s.z);
      dummy.rotation.set(s.rx, s.ry, 0);
      dummy.scale.set(sc, sc * 1.4, sc * 0.5);
      dummy.updateMatrix();
      shardInst.setMatrixAt(nShardsAlive, dummy.matrix);
      if (s.color) shardInst.setColorAt(nShardsAlive, s.color);
      nShardsAlive++;
    }

    // Commit dynamic instance counts & dirty flags cleanly
    seraphBodyInst.count = nSeraph;
    if (nSeraph > 0) {
      seraphBodyInst.instanceMatrix.needsUpdate = true;
      seraphMetaAttr.needsUpdate = true;
      seraphMotionAttr.needsUpdate = true;
    }

    halberdInst.count = nHalberd;
    if (nHalberd > 0) {
      halberdInst.instanceMatrix.needsUpdate = true;
      halberdMetaAttr.needsUpdate = true;
      halberdMotionAttr.needsUpdate = true;
    }

    slashInst.count = nSlash;
    if (nSlash > 0) {
      slashInst.instanceMatrix.needsUpdate = true;
      slashAAttr.needsUpdate = true;
      slashBAttr.needsUpdate = true;
    }

    teleArcInst.count = nTeleArc;
    if (nTeleArc > 0) {
      teleArcInst.instanceMatrix.needsUpdate = true;
      teleArcAttr.needsUpdate = true;
    }

    teleCorrInst.count = nTeleCorr;
    if (nTeleCorr > 0) {
      teleCorrInst.instanceMatrix.needsUpdate = true;
      teleCorrAttr.needsUpdate = true;
    }

    bridgeInst.count = nBridge;
    if (nBridge > 0) {
      bridgeInst.instanceMatrix.needsUpdate = true;
      bridgeOpAttr.needsUpdate = true;
    }

    scarInst.count = nScar;
    if (nScar > 0) {
      scarInst.instanceMatrix.needsUpdate = true;
      scarParamAttr.needsUpdate = true;
    }

    tagInst.count = nTag;
    if (nTag > 0) {
      tagInst.instanceMatrix.needsUpdate = true;
      tagDataAttr.needsUpdate = true;
    }

    shardInst.count = nShardsAlive;
    if (nShardsAlive > 0) {
      shardInst.instanceMatrix.needsUpdate = true;
      if (shardInst.instanceColor) shardInst.instanceColor.needsUpdate = true;
    }
  }

  function dispose() {
    if (scene && _visualsByScene.get(scene) === handle) _visualsByScene.delete(scene);
    if (scene && root.parent === scene) scene.remove(root);
    seraphBodyGeo.dispose();
    halberdGeo.dispose();
    slashArcGeo.dispose();
    teleArcGeo.dispose();
    teleCorridorGeo.dispose();
    flowBridgeGeo.dispose();
    scarGeo.dispose();
    tagQuadGeo.dispose();
    shardGeo.dispose();
    phantomSeraphMat.dispose();
    slashRibbonMat.dispose();
    telegraphMat.dispose();
    flowBridgeMat.dispose();
    floorScarMat.dispose();
    frameTagMat.dispose();
    shardMat.dispose();
    tagAtlasTex.dispose();
  }

  const handle = { root, group: root, update, spawnShardBurst, dispose };
  if (scene) _visualsByScene.set(scene, handle);
  return handle;
}

// ============================================================================
// 6. CANONICAL ATTACK PLUGIN DEFINITION (100% Contract + Registry + Controller)
// ============================================================================

function handleWindup(ctx) {
  if (!ctx) return;
  const stage = getStageSpec(ctx.comboStep);
  const b = getBossCoords(ctx.boss);

  runtimeVisualMirror.active = true;
  runtimeVisualMirror.stageIndex = stage.stageIndex;
  runtimeVisualMirror.subState = 'WINDUP';
  runtimeVisualMirror.stageElapsed = 0;
  runtimeVisualMirror.holdChargeRatio = 0;
  runtimeVisualMirror.swingProgress = 0;
  runtimeVisualMirror.stageYaw = b.yaw;
  runtimeVisualMirror.bossX = b.x;
  runtimeVisualMirror.bossY = b.y;
  runtimeVisualMirror.bossZ = b.z;

  if (typeof ctx.setPoseHint === 'function') {
    ctx.setPoseHint(`p2_framegen_s${stage.stageIndex + 1}_windup`, 0.85);
  }
  if (stage.stageIndex === 2 && typeof ctx.setBossHoverY === 'function') {
    ctx.setBossHoverY(DEFAULT_HOVER_Y + stage.hoverOffsetY);
  }
  if (typeof ctx.emitSfx === 'function') {
    ctx.emitSfx(stage.stageIndex === 2 ? FRAME_GEN_SPEC.sfx.telegraphHeavy : FRAME_GEN_SPEC.sfx.telegraphLight, {
      x: b.x, y: b.y + 1.5, z: b.z, pitch: 1.0 + stage.stageIndex * 0.08,
    });
  }

  const tele = stage.shape === 'arc'
    ? {
        shape: TELEGRAPH_SHAPE.ARC,
        x: b.x, z: b.z, yaw: b.yaw,
        radius: stage.maxRadiusM, innerRadius: stage.minRadiusM, angle: stage.arcRad,
        duration: stage.windupSec, impactIn: stage.windupSec,
        color: '#e6b84c', followBoss: true, lockBeforeActiveSec: 0.12,
      }
    : {
        shape: TELEGRAPH_SHAPE.BOX,
        x: b.x, z: b.z, yaw: b.yaw,
        length: stage.corridorLengthM, width: stage.corridorHalfWidthM * 2, radius: stage.corridorLengthM,
        duration: stage.windupSec, impactIn: stage.windupSec,
        color: '#e6b84c', isDelayed: true, followBoss: true, lockBeforeActiveSec: 0.14,
      };
  if (typeof ctx.publishAiTelegraph === 'function') ctx.publishAiTelegraph(tele);
  else if (typeof ctx.spawnTelegraph === 'function') ctx.spawnTelegraph(tele);
}

function handleTick(ctx) {
  if (!ctx || typeof ctx.wasEmitted === 'function') return; // the engine's second call: the controller has stepped it already
  const dt = Math.max(0, Number(ctx.dt || 1 / 60));
  const stage = getStageSpec(ctx.comboStep);
  const b = getBossCoords(ctx.boss);

  runtimeVisualMirror.simClock += dt;
  runtimeVisualMirror.stageElapsed = Number(ctx.stageElapsed ?? (runtimeVisualMirror.stageElapsed + dt));
  runtimeVisualMirror.stageYaw = b.yaw;
  runtimeVisualMirror.bossX = b.x;
  runtimeVisualMirror.bossY = b.y;
  runtimeVisualMirror.bossZ = b.z;

  const holdDur = Number(ctx.input?.holdDuration ?? ctx.delayHeldSec ?? 0);
  if (holdDur > 0.01 && runtimeVisualMirror.subState !== 'ACTIVE' && runtimeVisualMirror.subState !== 'RECOVERY') {
    runtimeVisualMirror.subState = 'WINDUP_HOLD';
    runtimeVisualMirror.holdChargeRatio = clamp(holdDur / Math.max(0.05, stage.holdWindow.maxSec), 0, 1);
  }
  if (runtimeVisualMirror.subState === 'ACTIVE') {
    runtimeVisualMirror.swingProgress = clamp(runtimeVisualMirror.stageElapsed / stage.activeSec, 0, 1);
  }
  if (runtimeVisualMirror.subState === 'RECOVERY' && runtimeVisualMirror.stageElapsed >= stage.recoverySec) {
    runtimeVisualMirror.active = false;
    runtimeVisualMirror.subState = 'IDLE';
  }

  for (let i = runtimeVisualMirror.floorScars.length - 1; i >= 0; i--) {
    runtimeVisualMirror.floorScars[i].age += dt;
    if (runtimeVisualMirror.floorScars[i].age >= runtimeVisualMirror.floorScars[i].maxAge) {
      runtimeVisualMirror.floorScars.splice(i, 1);
    }
  }
  for (let i = runtimeVisualMirror.phantoms.length - 1; i >= 0; i--) {
    if (runtimeVisualMirror.phantoms[i].expired) {
      runtimeVisualMirror.phantoms.splice(i, 1);
    }
  }
}

function handleActive(ctx) {
  if (!ctx) return;
  const stage = getStageSpec(ctx.comboStep);
  const b = getBossCoords(ctx.boss);
  const holdDur = Number(ctx.input?.holdDuration ?? ctx.delayHeldSec ?? 0);
  const holdRatio = clamp(holdDur / Math.max(0.05, stage.holdWindow.maxSec), 0, 1);
  const holdBonusMult = 1 + (stage.holdWindow.bonusDamageMult - 1) * holdRatio;

  if (typeof ctx.applyBossImpulse === 'function') {
    ctx.applyBossImpulse(forwardX(b.yaw) * stage.lungeSpeed, forwardZ(b.yaw) * stage.lungeSpeed, 0);
  }
  // onActive is called twice in the same step: first by the boss-controller, then by the engine (it brings wasEmitted).
  // Only the engine's call can hit; everything one sees and hears happens in the other one.
  if (typeof ctx.wasEmitted === 'function') {
    strikeReal(ctx, stage, b, holdBonusMult);
    spawnPersistentPhantomWave(ctx, stage, b.x, b.z, b.yaw, holdBonusMult);
    return;
  }

  runtimeVisualMirror.active = true;
  runtimeVisualMirror.stageIndex = stage.stageIndex;
  runtimeVisualMirror.subState = 'ACTIVE';
  runtimeVisualMirror.stageElapsed = 0;
  runtimeVisualMirror.swingProgress = 0.05;
  runtimeVisualMirror.stageYaw = b.yaw;
  runtimeVisualMirror.bossX = b.x;
  runtimeVisualMirror.bossY = b.y;
  runtimeVisualMirror.bossZ = b.z;

  if (typeof ctx.setPoseHint === 'function') {
    ctx.setPoseHint(`p2_framegen_s${stage.stageIndex + 1}_active`, 1.0);
  }
  if (typeof ctx.emitSfx === 'function') {
    ctx.emitSfx(FRAME_GEN_SPEC.sfx.realSlash, {
      x: b.x, y: b.y + 1.5, z: b.z,
      pitch: stage.stageIndex === 2 ? 0.84 : 1.0 + stage.stageIndex * 0.06,
    });
  }
  if (typeof ctx.addCameraTrauma === 'function') {
    ctx.addCameraTrauma(stage.stageIndex === 2 ? 0.44 : 0.20 + stage.stageIndex * 0.05, stage.stageIndex === 2 ? 4.5 : 1.8);
  }
  if (stage.stageIndex === 2 && typeof ctx.requestBroadcastShot === 'function') {
    ctx.requestBroadcastShot('hero_low_angle', { duration: 0.9 });
  }

  if (stage.shape === 'fissure_slam') {
    // Prevent GameEngine from ALSO spawning Stage 0's declarative hitboxes[0] cone on Stage 3 Guillotine!
    ctx.boss?.activeAttack?.spawnedHitboxIdx?.add?.(0);
    if (typeof ctx.setBossHoverY === 'function') ctx.setBossHoverY(DEFAULT_HOVER_Y);
    if (typeof ctx.emitSfx === 'function') {
      ctx.emitSfx(FRAME_GEN_SPEC.sfx.marbleCrack, { x: b.x, y: 0.1, z: b.z });
    }
    if (runtimeVisualMirror.floorScars.length >= 8) runtimeVisualMirror.floorScars.shift();
    runtimeVisualMirror.floorScars.push({
      id: runtimeVisualMirror.nextId++,
      x: b.x, z: b.z, yaw: b.yaw,
      length: stage.corridorLengthM,
      halfWidth: stage.corridorHalfWidthM * 0.65,
      isPhantom: false,
      age: 0,
      maxAge: 3.8,
    });
  }

  if (typeof ctx.wreckPropsInRadius === 'function') {
    ctx.wreckPropsInRadius(
      b.x + forwardX(b.yaw) * 2.8,
      b.z + forwardZ(b.yaw) * 2.8,
      stage.destructRadiusM,
      stage.destructForce
    );
  }
  if (typeof ctx.emitVfx === 'function') {
    ctx.emitVfx('p2_frame_gen_echoes', {
      x: b.x, y: b.y, z: b.z, yaw: b.yaw,
      comboStep: stage.stageIndex,
      count: FRAME_GEN_SPEC.phantomCountPerHit,
      cadenceSec: FRAME_GEN_SPEC.phantomCadenceSec,
    });
  }
}

/** The golden slash itself: hits where and when its blade is drawn. */
function strikeReal(ctx, stage, b, holdBonusMult) {
  const damage = Math.round(stage.damage * holdBonusMult);
  const staminaDamage = Math.round(stage.staminaDamage * holdBonusMult);
  const poiseDamage = Math.round(stage.poiseDamage * (1 + (holdBonusMult - 1) * 0.5));
  if (stage.shape === 'arc') {
    ctx.spawnHitbox({
      shape: HITBOX_SHAPE.CONE, x: b.x, y: 1.2, z: b.z, yaw: b.yaw,
      radius: stage.maxRadiusM, innerRadius: stage.minRadiusM, angle: stage.arcRad,
      damage, staminaDamage, poiseDamage, knockback: stage.knockbackMps,
      damageType: DAMAGE_TYPE.SILICON_ENERGY, destroysProps: true, durationSec: stage.activeSec,
    });
    return;
  }
  ctx.spawnHitbox({
    shape: HITBOX_SHAPE.BOX,
    x: b.x + forwardX(b.yaw) * (stage.corridorLengthM * 0.5),
    y: 1.0,
    z: b.z + forwardZ(b.yaw) * (stage.corridorLengthM * 0.5),
    yaw: b.yaw, length: stage.corridorLengthM, width: stage.corridorHalfWidthM * 2, height: 2.8,
    damage, staminaDamage, poiseDamage, knockback: stage.knockbackMps,
    damageType: DAMAGE_TYPE.SILICON_ENERGY, destroysProps: true, durationSec: stage.activeSec,
  });
}

function handleRecovery(ctx) {
  if (!ctx) return;
  const stage = getStageSpec(ctx.comboStep);
  runtimeVisualMirror.subState = 'RECOVERY';
  runtimeVisualMirror.stageElapsed = 0;

  if (typeof ctx.setBossHoverY === 'function') ctx.setBossHoverY(DEFAULT_HOVER_Y);
  if (typeof ctx.setPoseHint === 'function') {
    ctx.setPoseHint(stage.stageIndex === 2 ? 'p2_thermal_vent_recovery' : 'p2_framegen_recovery', 0.7);
  }
  if (stage.stageIndex === 2) {
    const b = getBossCoords(ctx.boss);
    if (typeof ctx.emitSfx === 'function') {
      ctx.emitSfx(FRAME_GEN_SPEC.sfx.thermalVent, { x: b.x, y: b.y + 1.4, z: b.z, gain: 0.8 });
    }
    if (typeof ctx.emitVfx === 'function') {
      ctx.emitVfx('p2_wing_steam_vent', { x: b.x, y: b.y + 1.4, z: b.z, duration: stage.recoverySec });
    }
  }
}

function handleHit(ctx, hitResult) {
  if (!ctx) return;
  const target = ctx.target;
  const tid = target?.id || 'employee';
  const isPhantomHit = Boolean(hitResult?.isPhantom || hitResult?.hitbox?.isPhantom);
  const stageIndex = Number(hitResult?.stageIndex ?? ctx.comboStep ?? 0);

  if ((stageIndex === 2 || isPhantomHit) && (target?.isHealing || target?.actionState === 'HEALING')) {
    if (typeof ctx.shatterTargetFlask === 'function') ctx.shatterTargetFlask(3.0);
  }

  if (isPhantomHit) {
    let hist = runtimeVisualMirror.desyncMap.get(tid);
    if (!hist) {
      hist = { timestamps: [], desyncUntil: -99 };
      runtimeVisualMirror.desyncMap.set(tid, hist);
    }
    const now = runtimeVisualMirror.simClock;
    hist.timestamps = hist.timestamps.filter((t) => now - t <= FRAME_GEN_SPEC.desyncWindowSec);
    hist.timestamps.push(now);
    if (hist.timestamps.length >= FRAME_GEN_SPEC.desyncTriggerHits) {
      hist.desyncUntil = now + FRAME_GEN_SPEC.desyncDurationSec;
      hist.timestamps.length = 0;
      if (typeof ctx.applyTargetDebuff === 'function') {
        ctx.applyTargetDebuff('frame_pacing_desync', FRAME_GEN_SPEC.desyncDurationSec, FRAME_GEN_SPEC.desyncPoiseVulnMult);
      }
      if (typeof ctx.emitVfx === 'function' && target) {
        ctx.emitVfx('frame_pacing_desync_burst', { x: target.x, y: 1.2, z: target.z });
      }
    }
  }
}

function handleFeint(ctx) {
  const b = getBossCoords(ctx?.boss);
  runtimeVisualMirror.active = false;
  runtimeVisualMirror.subState = 'IDLE';
  runtimeVisualMirror.feintDecoy = { x: b.x, y: b.y, z: b.z, yaw: b.yaw, age: 0, maxAge: 0.35 };
  if (typeof ctx?.emitVfx === 'function') {
    ctx.emitVfx('p2_frame_gen_feint_decoy', { x: b.x, y: b.y, z: b.z, yaw: b.yaw });
  }
}

function handlePersistentTick(ctx) {
  const dt = Math.max(0, Number(ctx?.dt || 1 / 60));
  runtimeVisualMirror.simClock += dt;
  for (let i = runtimeVisualMirror.floorScars.length - 1; i >= 0; i--) {
    runtimeVisualMirror.floorScars[i].age += dt;
    if (runtimeVisualMirror.floorScars[i].age >= runtimeVisualMirror.floorScars[i].maxAge) {
      runtimeVisualMirror.floorScars.splice(i, 1);
    }
  }
  if (runtimeVisualMirror.feintDecoy) {
    runtimeVisualMirror.feintDecoy.age += dt;
    if (runtimeVisualMirror.feintDecoy.age >= runtimeVisualMirror.feintDecoy.maxAge) {
      runtimeVisualMirror.feintDecoy = null;
    }
  }
}

const attackDefinition = {
  // Canonical Identity & Locked 6x2 Slot
  id: FRAME_GEN_SPEC.id,
  code: FRAME_GEN_SPEC.code,
  name: FRAME_GEN_SPEC.name,
  shortName: FRAME_GEN_SPEC.shortName,
  tagline: FRAME_GEN_SPEC.tagline,
  shortDesc: '3-hit golden wafer-halberd combo; 3 AI-generated emerald phantoms replay every slash +0.35s delayed.',
  phase: 2,
  slot: FRAME_GEN_SPEC.slot,
  charterSlot: FRAME_GEN_SPEC.charterSlot,
  legacySlot: FRAME_GEN_SPEC.legacySlot,
  buttonGroup: 'STRIKE',
  gesture: 'TAP',
  category: 'combo',
  family: 'melee_combo',

  // Canonical Soulslike Timing & Resource Fields (audited by spec-auditor.mjs)
  windupSec: FRAME_GEN_SPEC.windupSec,
  windup: FRAME_GEN_SPEC.windupSec,
  holdMaxSec: FRAME_GEN_SPEC.holdMaxSec,
  activeSec: FRAME_GEN_SPEC.activeSec,
  active: FRAME_GEN_SPEC.activeSec,
  recoverySec: FRAME_GEN_SPEC.recoverySec,
  recovery: FRAME_GEN_SPEC.recoverySec,
  cooldownSec: FRAME_GEN_SPEC.cooldownSec,
  cooldown: FRAME_GEN_SPEC.cooldownSec,
  heatCost: FRAME_GEN_SPEC.heatCost,
  overclockGain: FRAME_GEN_SPEC.overclockGain,
  overclockCost: 0,
  minRange: 0,
  maxRange: 6.8,
  range: 5.4,
  radius: 5.4,
  arcRad: 175 * DEG2RAD,

  // Soulslike Combat Flags
  trackingSpeedMult: 0.65,
  hasHyperArmor: true,
  hyperArmor: 0.55,
  hyperArmorMult: 0.45,
  canFeint: true,
  isDelayedRollCatch: true,
  isAntiHeal: true,
  isGrab: false,
  isUnblockable: false,
  unparryable: false,
  maxComboSteps: 3,
  damage: 62,
  poiseDamage: 26,
  staminaDamage: 22,
  lungeSpeed: 5.8,
  hitstopTier: 'light',
  holdWindow: { minSec: 0.0, maxSec: 0.48, trackRateRad: 1.8, bonusDamageMult: 1.24 },

  // Native 3-step combo definitions for BossController (@19)
  comboSteps: [
    {
      windup: 0.36, active: 0.14, recovery: 0.44,
      damage: 62, poiseDamage: 26, staminaDamage: 22,
      range: 5.4, radius: 5.4, arcRad: 175 * DEG2RAD,
      lungeSpeed: 5.8, anim: 'p2_combo_1',
      holdWindow: { minSec: 0.0, maxSec: 0.22, trackRateRad: 2.0, bonusDamageMult: 1.12 },
    },
    {
      windup: 0.44, active: 0.15, recovery: 0.48,
      damage: 70, poiseDamage: 30, staminaDamage: 26,
      range: 5.8, radius: 5.8, arcRad: 186 * DEG2RAD,
      lungeSpeed: 6.4, anim: 'p2_combo_2',
      holdWindow: { minSec: 0.0, maxSec: 0.34, trackRateRad: 1.85, bonusDamageMult: 1.16 },
    },
    {
      windup: 0.54, active: 0.16, recovery: 0.86,
      damage: 102, poiseDamage: 48, staminaDamage: 56,
      range: 7.0, radius: 4.0, arcRad: 0.85,
      lungeSpeed: 7.0, hoverAltitudeBonus: 1.2,
      isHeavy: true, guardBreak: true, hitstopTier: 'heavy', anim: 'p2_combo_3',
      holdWindow: { minSec: 0.0, maxSec: 0.48, trackRateRad: 1.5, bonusDamageMult: 1.24 },
    },
  ],
  comboBranches: { light: 'next_step', heavy: 'DEPLOY_TAP', grab: 'EXEC_TAP' },
  comboWindowStart: 0.25,
  comboWindowEnd: 0.88,

  // Declarative Telegraph & Real-Slash Hitbox (3 Phantoms spawn as persistent hazards in onActive!)
  telegraph: {
    shape: TELEGRAPH_SHAPE.ARC,
    radius: 5.4,
    innerRadius: 0.8,
    angle: 175 * DEG2RAD,
    color: '#4cff1a',
    followBoss: true,
    lockBeforeActiveSec: 0.12,
  },
  hitboxes: [
    {
      shape: HITBOX_SHAPE.CONE,
      radius: 5.4,
      innerRadius: 0.8,
      angle: 175 * DEG2RAD,
      offsetForward: 0.4,
      damage: 62,
      staminaDamage: 22,
      poiseDamage: 26,
      knockback: 5.2,
      damageType: DAMAGE_TYPE.SILICON_ENERGY,
      destroysProps: true,
      hitDelaySec: 0,
      durationSec: 0.14,
    },
  ],

  // Metadata, AI WorkLink Learning & Audio Cues
  tags: [...FRAME_GEN_SPEC.aiTags],
  worklinkTags: [...FRAME_GEN_SPEC.aiTags],
  aiTags: FRAME_GEN_SPEC.aiTags,
  counterHint: FRAME_GEN_SPEC.counterHint,
  worklinkLines: FRAME_GEN_SPEC.worklinkLines,
  animId: 'p2_combo_1',
  anim: 'p2_combo_1',
  poseHint: 'p2_framegen_s1_windup',
  voiceKey: 'boss_p2_01_framegen',
  sfxWindup: FRAME_GEN_SPEC.sfx.telegraphLight,
  sfxActive: FRAME_GEN_SPEC.sfx.realSlash,
  sfxImpact: FRAME_GEN_SPEC.sfx.phantomEcho,
  sfx: FRAME_GEN_SPEC.sfx,
  spec: FRAME_GEN_SPEC,

  // Pure-Sim Lifecycle Hooks (compatible with src/contracts/attack.js, registry.js & boss-controller.js)
  onWindup: handleWindup,
  onWindupStart: handleWindup,
  onTick: handleTick,
  onWindupTick: handleTick,
  onActive: handleActive,
  onActiveStart: handleActive,
  onActiveTick: handleTick,
  onRecovery: handleRecovery,
  onRecoveryStart: handleRecovery,
  onHit: handleHit,
  onFeint: handleFeint,
  onPersistentTick: handlePersistentTick,

  // Browser-Only Procedural Three.js Custom GLSL Visual Hooks (9 Meshes, 6 Shaders!)
  createVisuals(THREE, ctx) {
    return createFrameGenComboVisuals(THREE, ctx);
  },
  updateVisuals(a0, a1, a2, a3, a4) {
    // Null-safe support for ALL calling conventions:
    //  1) (visuals, state, boss, dt)
    //  2) (THREE, ctx, state, dt, visuals)
    //  3) (THREE, ctx, state, dt) with ctx.visuals / ctx.visualHandle
    if (a0 && typeof a0.update === 'function') {
      a0.update(a3 ?? 1 / 60, a1 || runtimeVisualMirror, a2);
      return;
    }
    const vis = (a4 && typeof a4.update === 'function')
      ? a4
      : (a1?.visualHandle && typeof a1.visualHandle.update === 'function')
        ? a1.visualHandle
        : (a1?.visuals && typeof a1.visuals.update === 'function')
          ? a1.visuals
          : (a2?.visuals && typeof a2.visuals.update === 'function')
            ? a2.visuals
            : null;
    if (vis) {
      vis.update(a3 ?? 1 / 60, a2 || runtimeVisualMirror, a1);
    }
  },
  disposeVisuals(visuals) {
    if (visuals && typeof visuals.dispose === 'function') visuals.dispose();
  },

  // Standalone Sim & Geometry Exports
  createSim: createFrameGenComboSim,
  getVisualMirror: () => runtimeVisualMirror,
  testArcHit,
  testFissureSlamHit,
};

export const attack = attackDefinition;
export default attackDefinition;
