/**
 * Pure-Simulation Boss Controller — OVERCLOCKED: THE LAST ALL-HANDS
 * Owner: Session 19 (Lead: Boss Character @boss)
 *
 * STRICT HEADLESS CONTRACT:
 * - Zero top-level imports of Three.js, DOM, window, or document.
 * - Fixed-timestep deterministic simulation (dt in seconds, canonical 1/60s).
 * - Right-handed Y-up, 1 unit = 1 meter, Yaw 0 faces +Z:
 *     forward = (sin(yaw), 0, cos(yaw))
 *     right   = (cos(yaw), 0, -sin(yaw))
 *
 * LOCKED ALIGNMENT:
 * - notes/soulslike-combat-spec.md (@6 / @1 / @3 / @4) — exact HP/Poise/Heat/Speed/Damage law
 * - notes/combat-controls-charter.md (@3) — Unified 6x2 Tap/Hold + Feint (slot1_tap..slot6_hold)
 * - src/contracts/{constants,combat,attack,events}.js (@11)
 * - src/core/input.js (@13), src/attacks/p1+p2/registry.js (@25/@38)
 * - src/employees/ai-brain.js (@51), emp-10-maren.js (@61), emp-13-kyle.js (@64)
 * - src/boss/{model-p1,chair-model,model-p2,boss-anim,boss-hud}.js (@20-@24)
 */

import {
  ATTACK_SLOTS,
  BOSS_ACTION_STATE,
  BOSS_PHASE,
  HIT_OUTCOME,
  WORLD,
  normalizeSlotId,
} from '../contracts/constants.js';
import { EVENTS } from '../contracts/events.js';

export const BOSS_STATES = Object.freeze({
  IDLE: 'IDLE',
  MOVE: 'MOVE',
  PRE_COMMIT: 'PRE_COMMIT',
  WINDUP: 'WINDUP',
  WINDUP_HOLD: 'WINDUP_HOLD',
  ACTIVE: 'ACTIVE',
  GRAB_HOLD: 'GRAB_HOLD',
  RECOVERY: 'RECOVERY',
  FEINT_RECOVERY: 'FEINT_RECOVERY',
  TAUNT: 'TAUNT',
  STAGGERED: 'STAGGERED',
  THERMAL_THROTTLE: 'THERMAL_THROTTLE',
  PHASE_SHIFT: 'PHASE_SHIFT',
  CINEMATIC: 'CINEMATIC',
  DEFEATED: 'DEFEATED',
  VICTORY: 'VICTORY',
});

export const HIT_REASONS = HIT_OUTCOME;

const SLOT_TO_UPPER_NAME = Object.freeze({
  [ATTACK_SLOTS.SLOT1_TAP]: 'STRIKE_TAP',
  [ATTACK_SLOTS.SLOT1_HOLD]: 'STRIKE_HOLD',
  [ATTACK_SLOTS.SLOT2_TAP]: 'SLAM_TAP',
  [ATTACK_SLOTS.SLOT2_HOLD]: 'SLAM_HOLD',
  [ATTACK_SLOTS.SLOT3_TAP]: 'KEYNOTE_TAP',
  [ATTACK_SLOTS.SLOT3_HOLD]: 'KEYNOTE_HOLD',
  [ATTACK_SLOTS.SLOT4_TAP]: 'DEPLOY_TAP',
  [ATTACK_SLOTS.SLOT4_HOLD]: 'DEPLOY_HOLD',
  [ATTACK_SLOTS.SLOT5_TAP]: 'EXEC_TAP',
  [ATTACK_SLOTS.SLOT5_HOLD]: 'EXEC_HOLD',
  [ATTACK_SLOTS.SLOT6_TAP]: 'OVERCLOCK_TAP',
  [ATTACK_SLOTS.SLOT6_HOLD]: 'OVERCLOCK_HOLD',
});

const SLOT_TO_LEGACY_5BTN = Object.freeze({
  [ATTACK_SLOTS.SLOT1_TAP]: 'light_tap',
  [ATTACK_SLOTS.SLOT1_HOLD]: 'light_hold',
  [ATTACK_SLOTS.SLOT2_TAP]: 'heavy_tap',
  [ATTACK_SLOTS.SLOT2_HOLD]: 'heavy_fwd',
  [ATTACK_SLOTS.SLOT3_TAP]: 'special_tap',
  [ATTACK_SLOTS.SLOT3_HOLD]: 'special_fwd',
  [ATTACK_SLOTS.SLOT4_TAP]: 'special_back',
  [ATTACK_SLOTS.SLOT4_HOLD]: 'heavy_back',
  [ATTACK_SLOTS.SLOT5_TAP]: 'grab',
  [ATTACK_SLOTS.SLOT5_HOLD]: 'light_fwd',
  [ATTACK_SLOTS.SLOT6_TAP]: 'special_hold',
  [ATTACK_SLOTS.SLOT6_HOLD]: 'ult',
});

export const CANONICAL_SLOTS = Object.freeze([
  ATTACK_SLOTS.SLOT1_TAP,
  ATTACK_SLOTS.SLOT1_HOLD,
  ATTACK_SLOTS.SLOT2_TAP,
  ATTACK_SLOTS.SLOT2_HOLD,
  ATTACK_SLOTS.SLOT3_TAP,
  ATTACK_SLOTS.SLOT3_HOLD,
  ATTACK_SLOTS.SLOT4_TAP,
  ATTACK_SLOTS.SLOT4_HOLD,
  ATTACK_SLOTS.SLOT5_TAP,
  ATTACK_SLOTS.SLOT5_HOLD,
  ATTACK_SLOTS.SLOT6_TAP,
  ATTACK_SLOTS.SLOT6_HOLD,
]);

/**
 * Canonical tunables locked 1:1 to notes/soulslike-combat-spec.md (@6) & notes/ARCHITECTURE.md (@5).
 */
export const DEFAULT_BOSS_CONFIG = Object.freeze({
  // Arena & Spawn (@5 / @66)
  arenaRadius: WORLD.ARENA_RADIUS,            // 18.0 m
  arenaWallRadius: WORLD.ARENA_WALL_RADIUS,   // 17.6 m
  bossRadiusP1: WORLD.BOSS_P1_RADIUS,         // 0.95 m
  bossRadiusP2: WORLD.BOSS_P2_RADIUS,         // 1.15 m
  spawnPos: { x: WORLD.BOSS_SPAWN.x, y: 0, z: WORLD.BOSS_SPAWN.z }, // (0, 0, -6.0)
  spawnYaw: WORLD.BOSS_SPAWN.yaw,             // 0 (+Z)

  // Vitals & Phase 2 (@6 Spec Sec 2)
  maxHp: 1000,
  phase2Threshold: 0.5,                       // <= 500 HP triggers P2
  phase2TransitionFirstSec: 6.5,              // @84 cinematic can override/complete directly
  phase2TransitionFastSec: 2.2,
  phase2DamageCapAtThreshold: true,

  // Poise & Hyper-Armor (@6 Spec Sec 2)
  poiseP1: 100,
  poiseP2: 140,
  poiseRegenDelayP1: 4.5,
  poiseRegenDelayP2: 4.0,
  poiseRegenRateP1: 20,
  poiseRegenRateP2: 24,
  staggerDurationP1: 2.0,
  staggerDurationP2: 1.8,
  staggerDamageTakenMult: 1.30,
  parryRecoilDurationSec: 1.15,

  // Thermal Heat 0..100 (@6 Spec Sec 2 & 3)
  maxHeat: 100,
  overclockThreshold: 75,                     // 75-99% => +12% cadence!
  overclockCadenceMult: 1.12,
  heatCoolIdleP1: 14,                         // /s idle cooling P1
  heatCoolIdleP2: 16,                         // /s idle cooling P2
  heatCoolMoveMult: 0.80,
  heatCoolAttackPerSec: 4,
  heatCoolDelaySec: 0.35,
  thermalThrottleDurationSec: 1.20,           // 100% heat => 1.2s steam-vent punish window
  thermalThrottleCoolTo: 42,
  repeatAttackHeatTaxPerStack: 0.28,          // anti-single-move cheese

  // Overclock Ultimate Gauge (optional bonus charge; slot6_hold uses heat + 12s CD per spec)
  maxUltCharge: 100,
  ultStartCharge: 25,
  ultGainOnHit: 10,
  ultGainOnRollCatch: 18,
  ultGainOnHealIntercept: 20,
  ultGainOnGuardBreak: 16,
  ultGainOnGrab: 18,
  ultGainOnDamageTakenRatio: 0.08,
  requireUltGaugeForSlot6Hold: false,         // spec gates Ult on 12s CD + 32 Heat; gauge adds glow/bonus!

  // Phase 1 Executive Rolly Chair Physics (@6 Spec Sec 2 — NO DASH / NO DODGE / NO I-FRAMES!)
  p1MaxSpeedFwd: 5.4,                         // m/s rolling forward
  p1MaxSpeedStrafe: 4.4,                      // m/s lateral rolling
  p1MaxSpeedBack: 3.2,                        // m/s backpedal (anti-keep-away vs 8.5 m/s emp sprint!)
  p1Accel: 14.0,                              // m/s^2
  p1CoastDrag: 5.2,                           // /s
  p1LateralGrip: 6.8,
  p1PushKickImpulse: 1.05,                    // tactile foot push-off burst from standstill
  p1TurnRateNeutral: 4.5,                     // rad/s
  p1TurnRateWindup: 1.6,                      // rad/s
  p1TurnRateHold: 1.45,                       // rad/s slow Margit tracking while holding
  p1TurnRateActiveRec: 0.35,                  // rad/s flankable lock during active + recovery!
  p1ChairBaseAlignRate: 6.8,
  p1MaxSwivelLagRad: 0.32,                    // ~18 deg torso vs 5-caster swivel lag
  p1MaxTiltRad: 0.175,                        // ~10 deg dynamic seat lean
  p1SparkSlipThreshold: 2.2,                  // m/s lateral slip emits caster sparks

  // Phase 2 Silicon Seraph Hover Physics (@6 Spec Sec 2 — NO DODGE, omnidirectional glide!)
  p2MaxSpeed: 7.2,                            // m/s all directions
  p2Accel: 20.0,                              // m/s^2
  p2Drag: 4.6,                                // /s
  p2HoverBaseY: WORLD.BOSS_P2_HOVER_Y,        // 0.45 m
  p2HoverBobAmp: 0.12,
  p2HoverBobFreq: 2.1,
  p2TurnRateNeutral: 6.0,                     // rad/s
  p2TurnRateWindup: 2.6,                      // rad/s
  p2TurnRateHold: 2.1,                        // rad/s
  p2TurnRateActiveRec: 0.80,                  // rad/s
  p2MaxBankRad: 0.24,

  // Controls, Feints & Hitstop (@6 Spec Sec 3)
  holdCommitSec: 0.24,
  inputBufferSec: 0.20,
  rollCatchBonusMult: 1.25,
  feintMaxWindupRatio: 0.60,                  // Space/LT|A cancels <60% windup
  feintHeatCost: 8,
  feintCooldownP1: 1.4,
  feintCooldownP2: 1.0,
  feintRecoverySec: 0.24,
  tauntDurationSec: 0.55,
  tauntCancelAfterSec: 0.30,
  tauntCooldownSec: 2.4,
  tauntHeatCool: 18,
  tauntUltGain: 10,

  // Anti-1-shot per-cast hit deduplication & damage cap (@4 / @6 / @96 Balance Law)
  perCastMinRehitSec: 0.36,
  perCastMaxDamageP1: 165,
  perCastMaxDamageP2: 185,

  hitstopLight: 0.045,
  hitstopMultiBeat: 0.065,
  hitstopSniper: 0.075,
  hitstopHeavy: 0.085,
  hitstopGrab: 0.115,
  hitstopUlt: 0.150,
  hitstopKill: 0.200,
});

/**
 * Fallback 6x2 P1 + P2 attack definitions tuned 1:1 to notes/soulslike-combat-spec.md (@6)
 * & src/core/plugin-loader.js (@5) so BossController is immediately playable & balanced
 * even before all 24 individual attack plugins finish loading.
 */
export const FALLBACK_ATTACKS = Object.freeze({
  1: {
    [ATTACK_SLOTS.SLOT1_TAP]: {
      id: 'p1_flat_org_combo',
      slot: ATTACK_SLOTS.SLOT1_TAP,
      name: 'Flat-Org Swivel Combo',
      phase: 1,
      category: 'combo',
      family: 'melee_combo',
      tags: ['melee', 'combo', 'fast_check', 'cools_heat', 'delayable'],
      windupSec: 0.36,
      activeSec: 0.12,
      recoverySec: 0.42,
      holdMaxSec: 0.45,
      damage: 62,
      poiseDamage: 22,
      staminaDamage: 20,
      heatCost: -8, // Spec: Fast Check COOLS Heat!
      cooldownSec: 0.30,
      minRange: 0,
      maxRange: 3.6,
      radius: 3.0,
      arcRad: 2.1,
      hyperArmorMult: 0.70,
      lungeSpeed: 4.0,
      spinVel: 4.5,
      hitstopTier: 'light',
      animId: 'p1_flat_org_combo',
      comboSteps: [
        { windupSec: 0.34, activeSec: 0.12, recoverySec: 0.38, damage: 58, maxRange: 3.4, arcRad: 2.1, spinVel: 4.5, heatCost: -8, animId: 'p1_combo_1' },
        { windupSec: 0.40, activeSec: 0.13, recoverySec: 0.42, damage: 68, maxRange: 3.7, arcRad: 2.3, spinVel: -5.2, heatCost: -4, holdMaxSec: 0.48, animId: 'p1_combo_2' },
        { windupSec: 0.54, activeSec: 0.16, recoverySec: 0.66, damage: 98, maxRange: 4.4, arcRad: 2.6, spinVel: 7.2, heatCost: 10, holdMaxSec: 0.58, animId: 'p1_combo_3', hitstopTier: 'heavy' },
      ],
      comboBranches: {
        [ATTACK_SLOTS.SLOT1_TAP]: 'next_step',
        [ATTACK_SLOTS.SLOT2_TAP]: ATTACK_SLOTS.SLOT2_TAP,
        [ATTACK_SLOTS.SLOT4_HOLD]: ATTACK_SLOTS.SLOT4_HOLD,
        [ATTACK_SLOTS.SLOT5_TAP]: ATTACK_SLOTS.SLOT5_TAP,
      },
      comboWindowStart: 0.28,
      comboWindowEnd: 0.88,
    },
    [ATTACK_SLOTS.SLOT1_HOLD]: {
      id: 'p1_chair_cleave',
      slot: ATTACK_SLOTS.SLOT1_HOLD,
      name: 'Spinning Chair Cleave',
      phase: 1,
      category: 'delayed',
      family: 'aoe_spin',
      tags: ['melee', '360', 'delayed', 'roll_catch'],
      windupSec: 0.56,
      holdMaxSec: 0.65,
      activeSec: 0.18,
      recoverySec: 0.74,
      damage: 112,
      poiseDamage: 46,
      staminaDamage: 52,
      heatCost: 14,
      cooldownSec: 2.8,
      minRange: 0,
      maxRange: 4.5,
      radius: 4.5,
      arcRad: Math.PI * 2,
      hyperArmorMult: 0.45,
      spinVel: 14.5,
      isDelayedRollCatch: true,
      hitstopTier: 'heavy',
      animId: 'p1_chair_cleave',
    },
    [ATTACK_SLOTS.SLOT2_TAP]: {
      id: 'p1_oven_pull',
      slot: ATTACK_SLOTS.SLOT2_TAP,
      name: 'The Oven Pull',
      phase: 1,
      category: 'delayed',
      family: 'slam_ring',
      tags: ['heavy', 'slam', 'aoe', 'delayed', 'guard_break', 'room_wreck'],
      windupSec: 0.62,
      holdMaxSec: 0.60,
      activeSec: 0.18,
      recoverySec: 0.80,
      damage: 118,
      poiseDamage: 56,
      staminaDamage: 55,
      guardBreak: true,
      unparryable: true,
      heatCost: 16,
      cooldownSec: 3.6,
      minRange: 0,
      maxRange: 5.5,
      radius: 5.0,
      arcRad: Math.PI * 2,
      hyperArmorMult: 0.40,
      roomDestruction: 0.80,
      isDelayedRollCatch: true,
      hitstopTier: 'heavy',
      animId: 'p1_oven_pull',
    },
    [ATTACK_SLOTS.SLOT2_HOLD]: {
      id: 'p1_hockey_stick',
      slot: ATTACK_SLOTS.SLOT2_HOLD,
      name: 'Hockey-Stick Keynote Slam',
      phase: 1,
      category: 'delayed',
      family: 'line_wave',
      tags: ['heavy', 'line', 'wave', 'delayed', 'roll_catch', 'anti_heal', 'room_wreck'],
      windupSec: 0.58,
      holdMaxSec: 0.62,
      activeSec: 0.24,
      recoverySec: 0.84,
      damage: 112,
      poiseDamage: 52,
      staminaDamage: 55,
      guardBreak: true,
      unparryable: true,
      isAntiHeal: true,
      heatCost: 16,
      cooldownSec: 4.4,
      minRange: 2.0,
      maxRange: 14.5,
      radius: 2.6,
      arcRad: 0.9,
      hyperArmorMult: 0.42,
      roomDestruction: 0.70,
      isDelayedRollCatch: true,
      hitstopTier: 'heavy',
      animId: 'p1_hockey_stick',
    },
    [ATTACK_SLOTS.SLOT3_TAP]: {
      id: 'p1_wafer_discus',
      slot: ATTACK_SLOTS.SLOT3_TAP,
      name: 'Silicon Wafer Discus',
      phase: 1,
      category: 'ranged',
      family: 'projectile',
      tags: ['ranged', 'boomerang', 'anti_heal'],
      windupSec: 0.48,
      holdMaxSec: 0,
      activeSec: 0.22,
      recoverySec: 0.60,
      damage: 82,
      poiseDamage: 26,
      staminaDamage: 30,
      isAntiHeal: true,
      heatCost: 14,
      cooldownSec: 2.6,
      minRange: 3.0,
      maxRange: 18.0,
      radius: 1.5,
      arcRad: 0.7,
      hyperArmorMult: 0.75,
      hitstopTier: 'sniper',
      animId: 'p1_wafer_discus',
    },
    [ATTACK_SLOTS.SLOT3_HOLD]: {
      id: 'p1_laser_sweep',
      slot: ATTACK_SLOTS.SLOT3_HOLD,
      name: 'Keynote Laser Sweep',
      phase: 1,
      category: 'ranged',
      family: 'beam',
      tags: ['ranged', 'beam', 'anti_heal', 'delayed'],
      windupSec: 0.56,
      holdMaxSec: 0.40,
      activeSec: 0.46,
      recoverySec: 0.74,
      damage: 98,
      poiseDamage: 34,
      staminaDamage: 34,
      isAntiHeal: true,
      heatCost: 18,
      cooldownSec: 4.5,
      minRange: 3.0,
      maxRange: 22.0,
      radius: 1.8,
      arcRad: 1.6,
      hyperArmorMult: 0.55,
      hitstopTier: 'sniper',
      animId: 'p1_laser_sweep',
    },
    [ATTACK_SLOTS.SLOT4_TAP]: {
      id: 'p1_coolant_spill',
      slot: ATTACK_SLOTS.SLOT4_TAP,
      name: 'Liquid-Coolant Arc & Ignite',
      phase: 1,
      category: 'area',
      family: 'zone_trap',
      tags: ['zone', 'multi_beat', 'stamina_shred', 'delayed_detonate'],
      windupSec: 0.46,
      holdMaxSec: 0,
      activeSec: 0.28,
      recoverySec: 0.64,
      damage: 52,
      poiseDamage: 24,
      staminaDamage: 24,
      heatCost: 18,
      cooldownSec: 4.2,
      minRange: 1.5,
      maxRange: 11.0,
      radius: 4.6,
      arcRad: 1.9,
      hyperArmorMult: 0.65,
      hitstopTier: 'multi_beat',
      animId: 'p1_coolant_spill',
    },
    [ATTACK_SLOTS.SLOT4_HOLD]: {
      id: 'p1_rack_drop',
      slot: ATTACK_SLOTS.SLOT4_HOLD,
      name: 'Server Rack Drop ("Ship It Today")',
      phase: 1,
      category: 'area',
      family: 'zone_drop',
      tags: ['heavy', 'multi_beat', 'stamina_shred', 'anti_dodge', 'room_wreck'],
      windupSec: 0.54,
      holdMaxSec: 0.35,
      activeSec: 0.55,
      recoverySec: 0.84,
      damage: 55,
      poiseDamage: 38,
      staminaDamage: 28,
      guardBreak: true,
      unparryable: true,
      heatCost: 20,
      cooldownSec: 5.0,
      minRange: 2.0,
      maxRange: 15.0,
      radius: 4.0,
      arcRad: Math.PI * 2,
      hyperArmorMult: 0.45,
      roomDestruction: 0.80,
      hitstopTier: 'multi_beat',
      animId: 'p1_rack_drop',
    },
    [ATTACK_SLOTS.SLOT5_TAP]: {
      id: 'p1_pink_slip_grab',
      slot: ATTACK_SLOTS.SLOT5_TAP,
      name: 'Pink-Slip Grab ("Take This Offline")',
      phase: 1,
      category: 'grab',
      family: 'command_grab',
      tags: ['grab', 'unblockable', 'unparryable', 'delayed'],
      windupSec: 0.62,
      holdMaxSec: 0.35,
      activeSec: 0.30,
      recoverySec: 1.22, // Spec: 1.15-1.35s huge whiff punish!
      grabDuration: 1.05,
      damage: 132,
      poiseDamage: 65,
      staminaDamage: 60,
      isGrab: true,
      isUnblockable: true,
      unparryable: true,
      heatCost: 18,
      cooldownSec: 4.5,
      minRange: 0,
      maxRange: 4.2,
      radius: 2.2,
      arcRad: 1.3,
      lungeSpeed: 7.5,
      hyperArmorMult: 0.45,
      hitstopTier: 'grab',
      animId: 'p1_pink_slip_grab',
    },
    [ATTACK_SLOTS.SLOT5_HOLD]: {
      id: 'p1_caster_drift',
      slot: ATTACK_SLOTS.SLOT5_HOLD,
      name: 'Caster Drift Bulldoze',
      phase: 1,
      category: 'melee',
      family: 'charge',
      tags: ['melee', 'charge', 'gap_closer', 'room_wreck'],
      windupSec: 0.52,
      holdMaxSec: 0.45,
      activeSec: 0.56,
      recoverySec: 0.78,
      damage: 104,
      poiseDamage: 44,
      staminaDamage: 48,
      guardBreak: true,
      heatCost: 16,
      cooldownSec: 3.6,
      minRange: 3.0,
      maxRange: 12.0,
      radius: 2.4,
      arcRad: 1.6,
      lungeSpeed: 13.5,
      hyperArmorMult: 0.40,
      roomDestruction: 0.90,
      hitstopTier: 'heavy',
      animId: 'p1_caster_drift',
    },
    [ATTACK_SLOTS.SLOT6_TAP]: {
      id: 'p1_buy_more_barrage',
      slot: ATTACK_SLOTS.SLOT6_TAP,
      name: '"More You Buy" Missile Barrage',
      phase: 1,
      category: 'barrage',
      family: 'missile_salvo',
      tags: ['ranged', 'multi_beat', 'stamina_shred', 'field_saturation'],
      windupSec: 0.54,
      holdMaxSec: 0,
      activeSec: 0.78,
      recoverySec: 0.88,
      damage: 44,
      poiseDamage: 18,
      staminaDamage: 24,
      heatCost: 22,
      cooldownSec: 6.2,
      minRange: 2.5,
      maxRange: 18.0,
      radius: 7.5,
      arcRad: Math.PI * 2,
      hyperArmorMult: 0.50,
      hitstopTier: 'multi_beat',
      animId: 'p1_buy_more_barrage',
    },
    [ATTACK_SLOTS.SLOT6_HOLD]: {
      id: 'p1_table_quake',
      slot: ATTACK_SLOTS.SLOT6_HOLD,
      name: 'Pneumatic Floor Quake',
      phase: 1,
      category: 'ultimate',
      family: 'ultimate_quake',
      tags: ['ultimate', 'aoe', 'multi_ring', 'room_wreck', 'unparryable'],
      windupSec: 0.92,
      holdMaxSec: 0,
      activeSec: 0.95,
      recoverySec: 1.22,
      damage: 152,
      poiseDamage: 72,
      staminaDamage: 65,
      guardBreak: true,
      unparryable: true,
      heatCost: 32,
      cooldownSec: 12.0,
      minRange: 0,
      maxRange: 16.0,
      radius: 14.5,
      arcRad: Math.PI * 2,
      hyperArmorMult: 0.25,
      roomDestruction: 1.0,
      hitstopTier: 'ult',
      animId: 'p1_table_quake',
    },
  },
  2: {
    [ATTACK_SLOTS.SLOT1_TAP]: {
      id: 'p2_frame_gen_combo',
      slot: ATTACK_SLOTS.SLOT1_TAP,
      name: '4x Phantom-Frame Combo',
      phase: 2,
      category: 'combo',
      family: 'melee_combo',
      tags: ['melee', 'combo', 'afterimage', 'cools_heat', 'delayable'],
      windupSec: 0.32,
      activeSec: 0.13,
      recoverySec: 0.38,
      holdMaxSec: 0.50,
      damage: 68,
      poiseDamage: 26,
      staminaDamage: 22,
      heatCost: -8, // Spec: Fast Check COOLS Heat!
      cooldownSec: 0.26,
      minRange: 0,
      maxRange: 4.8,
      radius: 3.8,
      arcRad: 2.4,
      hyperArmorMult: 0.60,
      lungeSpeed: 6.0,
      hitstopTier: 'light',
      animId: 'p2_frame_gen_combo',
      comboSteps: [
        { windupSec: 0.32, activeSec: 0.13, recoverySec: 0.34, damage: 64, maxRange: 4.5, arcRad: 2.3, heatCost: -8, animId: 'p2_combo_1' },
        { windupSec: 0.38, activeSec: 0.14, recoverySec: 0.38, damage: 74, maxRange: 5.0, arcRad: 2.5, heatCost: -4, holdMaxSec: 0.50, animId: 'p2_combo_2' },
        { windupSec: 0.50, activeSec: 0.18, recoverySec: 0.62, damage: 112, maxRange: 5.8, arcRad: 2.9, heatCost: 10, holdMaxSec: 0.60, animId: 'p2_combo_3', hitstopTier: 'heavy' },
      ],
      comboBranches: {
        [ATTACK_SLOTS.SLOT1_TAP]: 'next_step',
        [ATTACK_SLOTS.SLOT2_TAP]: ATTACK_SLOTS.SLOT2_TAP,
        [ATTACK_SLOTS.SLOT4_TAP]: ATTACK_SLOTS.SLOT4_TAP,
        [ATTACK_SLOTS.SLOT5_TAP]: ATTACK_SLOTS.SLOT5_TAP,
      },
      comboWindowStart: 0.26,
      comboWindowEnd: 0.90,
    },
    [ATTACK_SLOTS.SLOT1_HOLD]: {
      id: 'p2_fan_maelstrom',
      slot: ATTACK_SLOTS.SLOT1_HOLD,
      name: 'Six-Wing Cooling Maelstrom',
      phase: 2,
      category: 'delayed',
      family: 'suction_blast',
      tags: ['aoe', '360', 'pull', 'delayed', 'roll_catch'],
      windupSec: 0.52,
      holdMaxSec: 0.65,
      activeSec: 0.22,
      recoverySec: 0.72,
      damage: 122,
      poiseDamage: 50,
      staminaDamage: 56,
      suctionForce: 9.5,
      suctionRadius: 11.5,
      heatCost: 16,
      cooldownSec: 3.4,
      minRange: 0,
      maxRange: 6.8,
      radius: 6.8,
      arcRad: Math.PI * 2,
      hyperArmorMult: 0.35,
      isDelayedRollCatch: true,
      hitstopTier: 'heavy',
      animId: 'p2_fan_maelstrom',
    },
    [ATTACK_SLOTS.SLOT2_TAP]: {
      id: 'p2_wafer_judgment',
      slot: ATTACK_SLOTS.SLOT2_TAP,
      name: 'Wafer-Halberd Cross-Judgment',
      phase: 2,
      category: 'delayed',
      family: 'x_cleave',
      tags: ['heavy', 'delayed', 'fissure', 'guard_break', 'roll_catch'],
      windupSec: 0.54,
      holdMaxSec: 0.65,
      activeSec: 0.20,
      recoverySec: 0.74,
      damage: 128,
      poiseDamage: 58,
      staminaDamage: 58,
      guardBreak: true,
      unparryable: true,
      heatCost: 16,
      cooldownSec: 3.6,
      minRange: 0,
      maxRange: 7.8,
      radius: 6.2,
      arcRad: 2.5,
      hyperArmorMult: 0.35,
      isDelayedRollCatch: true,
      hitstopTier: 'heavy',
      animId: 'p2_wafer_judgment',
    },
    [ATTACK_SLOTS.SLOT2_HOLD]: {
      id: 'p2_thermal_floor',
      slot: ATTACK_SLOTS.SLOT2_HOLD,
      name: 'Thermal Throttling Floor',
      phase: 2,
      category: 'area',
      family: 'floor_grid',
      tags: ['zone', 'multi_beat', 'stamina_shred', 'arena_grid'],
      windupSec: 0.50,
      holdMaxSec: 0.45,
      activeSec: 0.85,
      recoverySec: 0.78,
      damage: 54,
      poiseDamage: 26,
      staminaDamage: 26,
      heatCost: 20,
      cooldownSec: 5.8,
      minRange: 0,
      maxRange: 17.0,
      radius: 13.0,
      arcRad: Math.PI * 2,
      hyperArmorMult: 0.45,
      hitstopTier: 'multi_beat',
      animId: 'p2_thermal_floor',
    },
    [ATTACK_SLOTS.SLOT3_TAP]: {
      id: 'p2_prism_halos',
      slot: ATTACK_SLOTS.SLOT3_TAP,
      name: 'Prism-Core Orbital Sawblades',
      phase: 2,
      category: 'ranged',
      family: 'orbital',
      tags: ['ranged', 'persistent', 'multi_beat', 'pressure'],
      windupSec: 0.42,
      holdMaxSec: 0,
      activeSec: 0.24,
      recoverySec: 0.52,
      damage: 46,
      poiseDamage: 18,
      staminaDamage: 24,
      heatCost: 16,
      cooldownSec: 5.2,
      minRange: 2.0,
      maxRange: 14.0,
      radius: 6.0,
      arcRad: Math.PI * 2,
      hyperArmorMult: 0.55,
      hitstopTier: 'multi_beat',
      animId: 'p2_prism_halos',
    },
    [ATTACK_SLOTS.SLOT3_HOLD]: {
      id: 'p2_prism_cataclysm',
      slot: ATTACK_SLOTS.SLOT3_HOLD,
      name: 'Ray-Traced Prism Cataclysm',
      phase: 2,
      category: 'ranged',
      family: 'laser_web',
      tags: ['ranged', 'beam', 'arena_web', 'anti_heal'],
      windupSec: 0.52,
      holdMaxSec: 0.40,
      activeSec: 0.78,
      recoverySec: 0.76,
      damage: 98,
      poiseDamage: 34,
      staminaDamage: 34,
      isAntiHeal: true,
      heatCost: 20,
      cooldownSec: 5.6,
      minRange: 3.0,
      maxRange: 22.0,
      radius: 11.0,
      arcRad: Math.PI * 2,
      hyperArmorMult: 0.40,
      hitstopTier: 'sniper',
      animId: 'p2_prism_cataclysm',
    },
    [ATTACK_SLOTS.SLOT4_TAP]: {
      id: 'p2_monolith_prison',
      slot: ATTACK_SLOTS.SLOT4_TAP,
      name: 'Rack-Scale Monolith Prison',
      phase: 2,
      category: 'area',
      family: 'cage_collapse',
      tags: ['heavy', 'zone', 'trap', 'anti_dodge'],
      windupSec: 0.50,
      holdMaxSec: 0,
      activeSec: 0.75,
      recoverySec: 0.76,
      damage: 114,
      poiseDamage: 48,
      staminaDamage: 52,
      guardBreak: true,
      unparryable: true,
      heatCost: 20,
      cooldownSec: 5.4,
      minRange: 2.0,
      maxRange: 15.0,
      radius: 4.8,
      arcRad: Math.PI * 2,
      hyperArmorMult: 0.35,
      hitstopTier: 'heavy',
      animId: 'p2_monolith_prison',
    },
    [ATTACK_SLOTS.SLOT4_HOLD]: {
      id: 'p2_stock_skybeam',
      slot: ATTACK_SLOTS.SLOT4_HOLD,
      name: 'Stock-Split Sky-Beam ("$10T")',
      phase: 2,
      category: 'ranged',
      family: 'orbital_beam',
      tags: ['heavy', 'ranged', 'beam', 'anti_heal', 'delayed'],
      windupSec: 0.54,
      holdMaxSec: 0.48,
      activeSec: 0.74,
      recoverySec: 0.78,
      damage: 105,
      poiseDamage: 42,
      staminaDamage: 38,
      isAntiHeal: true,
      heatCost: 20,
      cooldownSec: 5.2,
      minRange: 3.0,
      maxRange: 24.0,
      radius: 3.4,
      arcRad: Math.PI * 2,
      hyperArmorMult: 0.35,
      hitstopTier: 'sniper',
      animId: 'p2_stock_skybeam',
    },
    [ATTACK_SLOTS.SLOT5_TAP]: {
      id: 'p2_reorg_grab',
      slot: ATTACK_SLOTS.SLOT5_TAP,
      name: 'Overclock Singularity Grab',
      phase: 2,
      category: 'grab',
      family: 'command_grab',
      tags: ['grab', 'blink', 'unblockable', 'unparryable', 'anti_heal', 'delayed'],
      windupSec: 0.58,
      holdMaxSec: 0.35,
      activeSec: 0.30,
      recoverySec: 1.15, // Spec: 1.15-1.35s whiff risk
      grabDuration: 1.15,
      damage: 144,
      poiseDamage: 72,
      staminaDamage: 70,
      isGrab: true,
      isUnblockable: true,
      unparryable: true,
      isAntiHeal: true,
      shattersFlask: true,
      heatCost: 18,
      cooldownSec: 4.8,
      minRange: 0,
      maxRange: 8.0,
      radius: 2.4,
      arcRad: 1.5,
      lungeSpeed: 12.5,
      hyperArmorMult: 0.35,
      hitstopTier: 'grab',
      animId: 'p2_reorg_grab',
    },
    [ATTACK_SLOTS.SLOT5_HOLD]: {
      id: 'p2_bandwidth_blink',
      slot: ATTACK_SLOTS.SLOT5_HOLD,
      name: 'Bandwidth Blink Triple-Pierce',
      phase: 2,
      category: 'melee',
      family: 'blink_chain',
      tags: ['melee', 'blink', 'multi_beat', 'gap_closer', 'anti_heal'],
      windupSec: 0.44,
      holdMaxSec: 0.35,
      activeSec: 0.56,
      recoverySec: 0.72,
      damage: 54,
      poiseDamage: 24,
      staminaDamage: 26,
      isAntiHeal: true,
      heatCost: 18,
      cooldownSec: 4.2,
      minRange: 2.5,
      maxRange: 15.0,
      radius: 2.8,
      arcRad: 1.6,
      lungeSpeed: 18.0,
      hyperArmorMult: 0.40,
      hitstopTier: 'multi_beat',
      animId: 'p2_bandwidth_blink',
    },
    [ATTACK_SLOTS.SLOT6_TAP]: {
      id: 'p2_matrix_meteor',
      slot: ATTACK_SLOTS.SLOT6_TAP,
      name: 'Matrix-Core Meteor Rain',
      phase: 2,
      category: 'barrage',
      family: 'meteor_rain',
      tags: ['ranged', 'multi_beat', 'stamina_shred', 'field_saturation'],
      windupSec: 0.50,
      holdMaxSec: 0,
      activeSec: 0.90,
      recoverySec: 0.84,
      damage: 48,
      poiseDamage: 20,
      staminaDamage: 26,
      heatCost: 22,
      cooldownSec: 6.4,
      minRange: 2.0,
      maxRange: 18.0,
      radius: 9.0,
      arcRad: Math.PI * 2,
      hyperArmorMult: 0.40,
      hitstopTier: 'multi_beat',
      animId: 'p2_matrix_meteor',
    },
    [ATTACK_SLOTS.SLOT6_HOLD]: {
      id: 'p2_sovereign_supernova',
      slot: ATTACK_SLOTS.SLOT6_HOLD,
      name: 'Sovereign Supernova',
      phase: 2,
      category: 'ultimate',
      family: 'ultimate_supernova',
      tags: ['ultimate', 'aoe', 'multi_ring', 'beam', 'room_wreck', 'unparryable'],
      windupSec: 1.02,
      holdMaxSec: 0,
      activeSec: 1.25,
      recoverySec: 1.30,
      damage: 172,
      poiseDamage: 85,
      staminaDamage: 72,
      guardBreak: true,
      unparryable: true,
      heatCost: 32,
      cooldownSec: 12.0,
      minRange: 0,
      maxRange: 18.0,
      radius: 17.0,
      arcRad: Math.PI * 2,
      hoverAltitudeBonus: 2.2,
      hyperArmorMult: 0.20,
      roomDestruction: 1.0,
      hitstopTier: 'ult',
      animId: 'p2_sovereign_supernova',
    },
  },
});

const RAW_SLOT_BUTTONS = [
  { key: 'slot1', alias: 'strike', tap: ATTACK_SLOTS.SLOT1_TAP, hold: ATTACK_SLOTS.SLOT1_HOLD },
  { key: 'slot2', alias: 'slam', tap: ATTACK_SLOTS.SLOT2_TAP, hold: ATTACK_SLOTS.SLOT2_HOLD },
  { key: 'slot3', alias: 'keynote', tap: ATTACK_SLOTS.SLOT3_TAP, hold: ATTACK_SLOTS.SLOT3_HOLD },
  { key: 'slot4', alias: 'deploy', tap: ATTACK_SLOTS.SLOT4_TAP, hold: ATTACK_SLOTS.SLOT4_HOLD },
  { key: 'slot5', alias: 'exec', tap: ATTACK_SLOTS.SLOT5_TAP, hold: ATTACK_SLOTS.SLOT5_HOLD },
  { key: 'slot6', alias: 'overclock', tap: ATTACK_SLOTS.SLOT6_TAP, hold: ATTACK_SLOTS.SLOT6_HOLD },
];

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function wrapAngle(a) {
  a = Number.isFinite(a) ? a - Math.PI * 2 * Math.round(a / (Math.PI * 2)) : 0;
  return a;
}

function moveAngleToward(current, target, maxStep) {
  const diff = wrapAngle(target - current);
  if (Math.abs(diff) <= maxStep) return wrapAngle(target);
  return wrapAngle(current + Math.sign(diff) * maxStep);
}

function yawToForward(yaw) {
  return { x: Math.sin(yaw), z: Math.cos(yaw) };
}

function vecToYaw(dx, dz, fallback = 0) {
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 1e-8) return fallback;
  return Math.atan2(dx, dz);
}

function mapToContractActionState(state) {
  switch (state) {
    case BOSS_STATES.IDLE:
      return BOSS_ACTION_STATE.IDLE;
    case BOSS_STATES.MOVE:
      return BOSS_ACTION_STATE.ROLLING;
    case BOSS_STATES.PRE_COMMIT:
    case BOSS_STATES.WINDUP:
    case BOSS_STATES.WINDUP_HOLD:
      return BOSS_ACTION_STATE.WINDUP;
    case BOSS_STATES.ACTIVE:
      return BOSS_ACTION_STATE.ACTIVE;
    case BOSS_STATES.GRAB_HOLD:
      return BOSS_ACTION_STATE.GRAB_HOLD;
    case BOSS_STATES.FEINT_RECOVERY:
    case BOSS_STATES.TAUNT:
      return BOSS_ACTION_STATE.FEINT_SWIVEL;
    case BOSS_STATES.RECOVERY:
    case BOSS_STATES.THERMAL_THROTTLE:
      return BOSS_ACTION_STATE.RECOVERY;
    case BOSS_STATES.STAGGERED:
      return BOSS_ACTION_STATE.STAGGERED;
    case BOSS_STATES.PHASE_SHIFT:
      return BOSS_ACTION_STATE.TRANSFORMING;
    case BOSS_STATES.DEFEATED:
      return BOSS_ACTION_STATE.DEAD;
    default:
      return BOSS_ACTION_STATE.IDLE;
  }
}

export class BossController {
  /**
   * @param {Object} [options]
   * @param {Object} [options.config] Partial overrides for DEFAULT_BOSS_CONFIG
   * @param {Object} [options.eventBus] Optional pub/sub bus with emit(type, payload)
   * @param {Object} [options.p1Registry] Optional P1 attack registry (@25)
   * @param {Object} [options.p2Registry] Optional P2 attack registry (@38)
   * @param {Function} [options.rng] Deterministic PRNG () => [0,1)
   */
  constructor(options = {}) {
    this.config = { ...DEFAULT_BOSS_CONFIG, ...(options.config || {}) };
    this.eventBus = options.eventBus || null;
    this.rng = typeof options.rng === 'function' ? options.rng : Math.random;

    this.registries = {
      1: options.p1Registry || null,
      2: options.p2Registry || null,
    };

    // Run-level flag (first Phase 2 transform is full scene; subsequent ones are fast!)
    this.seenPhase2Cinema = Boolean(options.seenPhase2Cinema);

    // Core transform (both structured pos/vel AND flat x/y/z/vx/vy/vz/yaw kept in sync!)
    this.pos = { x: 0, y: 0, z: -6.0 };
    this.vel = { x: 0, y: 0, z: 0 };
    this.x = 0;
    this.y = 0;
    this.z = -6.0;
    this.vx = 0;
    this.vy = 0;
    this.vz = 0;
    this.yaw = 0;
    this.angularVel = 0;
    this.chairWheelSpin = 0;
    this.tiltX = 0;
    this.tiltZ = 0;

    this.moveInputWorld = { x: 0, z: 0 };
    this.moveInputLocal = { x: 0, z: 0 };
    this.lastMoveDir = { x: 0, z: 1 };

    this.facingYaw = 0;
    this.chairYaw = 0;
    this.chairSpinVel = 0;
    this.swivelLag = 0;

    // Chair & Seraph physical springs
    this.tiltPitch = 0;
    this.tiltRoll = 0;
    this.pistonCompression = 0;
    this.pistonVel = 0;
    this.casterSlip = 0;
    this.kickPulse = 0;
    this.hoverY = 0;
    this.hoverBonusY = 0;
    this.bankRoll = 0;
    this.bankPitch = 0;
    this.simTime = 0;

    // Combat vitals
    this.phase = BOSS_PHASE.PHASE_1;
    this.hp = this.config.maxHp;
    this.maxHp = this.config.maxHp;
    this.poise = this.config.poiseP1;
    this.maxPoise = this.config.poiseP1;
    this.poiseRegenCooldown = 0;
    this.heat = 0;
    this.maxHeat = this.config.maxHeat;
    this.heatCoolCooldown = 0;
    this.overclock = 0;
    this.ultCharge = this.config.ultStartCharge;
    this.invincible = false;
    this.invulnerable = false;
    this.phase2Triggered = false;
    this.chairShattered = false;
    this.phaseShiftReason = null;

    // Action state machine
    this.state = BOSS_STATES.IDLE;
    this.actionState = BOSS_ACTION_STATE.IDLE;
    this.poseHint = 'idle';
    this.stateTime = 0;
    this.stateDuration = 0;
    this.feintCooldown = 0;
    this.tauntCooldown = 0;
    this.actionSerial = 0;
    this.cinematicPose = null;
    this.activeAttack = null;
    this.recoveryAttack = null;
    this.isRecovering = false;
    this.recoveryRemaining = 0;
    this.varietyChain = 0;
    this.castHitLedger = new Map();

    // Active attack execution
    this.currentAttack = null;
    this.currentStepDef = null;
    this.currentSlot = null;
    this.comboStep = 0;
    this.holdDelayElapsed = 0;
    this.holdDelayBonusMult = 1.0;
    this.holdReleaseRequested = false;
    this.activeRawButton = null;
    this.attackHasHit = false;
    this.attackContext = null;
    this.attackElapsed = 0;
    this.lastAttackId = null;
    this.lastComboStep = 0;
    this.comboWindowTimer = 0;

    // Raw button pre-commit & buffering
    this.preCommit = null;
    this.prevRawButtons = Object.create(null);
    this.inputBuffer = null;

    // Command grab state
    this.grabTargetId = null;
    this.grabSlamApplied = false;

    // Hitstop & feedback timers
    this.hitstopTimer = 0;
    this.hitstopIntensity = 0;
    this.damageFlash = 0;
    this.flinchTimer = 0;
    this.flinchDir = { x: 0, z: 0 };
    this.lastHitReason = null;
    this.lastHitTime = -99;
    this.lastTelegraphId = null;

    // Cooldowns, persistent hazards, and WorkLink history
    this.cooldowns = Object.create(null);
    this.attackCooldowns = this.cooldowns;
    this.recentAttackIds = [];
    this.persistentInstances = [];
    this.frameGenTrails = [];

    // Telemetry counters (for Secrets A/B/C, Achievements, QA)
    this.stats = {
      attacksUsed: 0,
      attackCounts: Object.create(null),
      hitsLanded: 0,
      rollCatches: 0,
      guardBreaks: 0,
      grabsLanded: 0,
      healIntercepts: 0,
      feintsUsed: 0,
      poiseBreaksSuffered: 0,
      thermalThrottles: 0,
      roomDestructionEvents: 0,
      damageDealt: 0,
      damageTaken: 0,
    };

    this._tickEvents = [];
    this.resetForNewEmployee({ startPhase: 1, practiceInvincible: false });
  }

  /** Inject or hot-swap P1 / P2 attack registries (@25, @38). */
  setAttackRegistries(p1Registry, p2Registry) {
    if (p1Registry) this.registries[1] = p1Registry.registry || p1Registry;
    if (p2Registry) this.registries[2] = p2Registry.registry || p2Registry;
  }

  /** Apply tuning patches dynamically (e.g. from @6 spec or @4 balance experiments). */
  applyCombatSpec(spec = {}) {
    if (!spec || typeof spec !== 'object') return;
    const patch = spec.boss || spec;
    Object.assign(this.config, patch);
    this.maxHp = this.config.maxHp;
    this.maxHeat = this.config.maxHeat;
    this.maxPoise = this.phase === 2 ? this.config.poiseP2 : this.config.poiseP1;
    this.hp = Math.min(this.hp, this.maxHp);
    this.poise = Math.min(this.poise, this.maxPoise);
  }

  /**
   * Reset Boss to full HP and Phase 1 (or Phase 2 for Practice Mode) for each new employee.
   */
  resetForNewEmployee(options = {}) {
    const startPhase = options.startPhase === 2 ? 2 : 1;
    const spawn = options.spawnPos || this.config.spawnPos;

    this.pos.x = spawn.x;
    this.pos.y = startPhase === 2 ? this.config.p2HoverBaseY : 0;
    this.pos.z = spawn.z;
    this.vel.x = 0;
    this.vel.y = 0;
    this.vel.z = 0;

    this.facingYaw = options.spawnYaw ?? this.config.spawnYaw;
    this.chairYaw = this.facingYaw;
    this.chairSpinVel = 0;
    this.swivelLag = 0;
    this.chairWheelSpin = 0;
    this.tiltPitch = 0;
    this.tiltRoll = 0;
    this.pistonCompression = 0;
    this.pistonVel = 0;
    this.casterSlip = 0;
    this.kickPulse = 0;
    this.hoverY = startPhase === 2 ? this.config.p2HoverBaseY : 0;
    this.hoverBonusY = 0;
    this.bankRoll = 0;
    this.bankPitch = 0;

    this.phase = startPhase;
    this.maxHp = this.config.maxHp;
    this.hp = startPhase === 2 ? Math.round(this.maxHp * this.config.phase2Threshold) : this.maxHp;
    this.maxPoise = startPhase === 2 ? this.config.poiseP2 : this.config.poiseP1;
    this.poise = this.maxPoise;
    this.poiseRegenCooldown = 0;
    this.heat = startPhase === 2 ? 20 : 0;
    this.heatCoolCooldown = 0;
    this.overclock = this.heat;
    this.ultCharge = startPhase === 2 ? 50 : this.config.ultStartCharge;
    this.invincible = Boolean(options.practiceInvincible ?? this.invincible);
    this.invulnerable = false;
    this.phase2Triggered = startPhase === 2;
    this.chairShattered = startPhase === 2;
    this.phaseShiftReason = startPhase === 2 ? 'practice_phase2' : null;

    this.state = BOSS_STATES.IDLE;
    this.poseHint = 'idle';
    this.stateTime = 0;
    this.stateDuration = 0;
    this.feintCooldown = 0;
    this.tauntCooldown = 0;
    this.currentAttack = null;
    this.currentStepDef = null;
    this.currentSlot = null;
    this.activeAttack = null;
    this.recoveryAttack = null;
    this.isRecovering = false;
    this.recoveryRemaining = 0;
    this.varietyChain = 0;
    this.castHitLedger.clear();
    this.comboStep = 0;
    this.holdDelayElapsed = 0;
    this.holdDelayBonusMult = 1.0;
    this.holdReleaseRequested = false;
    this.activeRawButton = null;
    this.attackHasHit = false;
    this.attackContext = null;
    this.attackElapsed = 0;
    this.preCommit = null;
    this.inputBuffer = null;
    this.grabTargetId = null;
    this.grabSlamApplied = false;
    this.hitstopTimer = 0;
    this.hitstopIntensity = 0;
    this.damageFlash = 0;
    this.flinchTimer = 0;
    this.cooldowns = Object.create(null);
    this.attackCooldowns = this.cooldowns;
    this.persistentInstances.length = 0;
    this.frameGenTrails.length = 0;

    this._syncFlatFields();
    this._emit('boss:reset', {
      phase: this.phase,
      hp: this.hp,
      maxHp: this.maxHp,
      invincible: this.invincible,
      pos: { ...this.pos },
    });
  }

  /**
   * Resolve an attack definition from the active phase's registry (@25/@38) or canonical fallback.
   * Normalizes ANY slot key ('slot1_tap', 'STRIKE_TAP', 'light_tap', etc.) via normalizeSlotId()!
   */
  resolveAttack(slotOrId, phase = this.phase) {
    if (!slotOrId) return null;
    const canonicalSlot = normalizeSlotId(slotOrId);
    const reg = this.registries[phase];

    if (reg) {
      const candidateSlots = [];
      if (canonicalSlot) {
        candidateSlots.push(canonicalSlot);
        if (SLOT_TO_UPPER_NAME[canonicalSlot]) candidateSlots.push(SLOT_TO_UPPER_NAME[canonicalSlot]);
        if (SLOT_TO_LEGACY_5BTN[canonicalSlot]) candidateSlots.push(SLOT_TO_LEGACY_5BTN[canonicalSlot]);
      }
      if (!candidateSlots.includes(slotOrId)) candidateSlots.push(slotOrId);

      try {
        for (const key of candidateSlots) {
          if (typeof reg.getBySlot === 'function') {
            const found = reg.getBySlot.length >= 2
              ? (reg.getBySlot(phase, key) || reg.getBySlot(key))
              : reg.getBySlot(key);
            if (found) return found;
          }
          if (reg.bySlot) {
            const byS = reg.bySlot instanceof Map
              ? (reg.bySlot.get(`${phase}:${key}`) || reg.bySlot.get(key))
              : reg.bySlot[key];
            if (byS) return byS;
          }
        }
        // 2. Try ID lookup
        if (typeof reg.getById === 'function') {
          const byId = reg.getById(slotOrId);
          if (byId) return byId;
        }
        if (typeof reg.getAttack === 'function') {
          for (const key of candidateSlots) {
            const found = reg.getAttack(key);
            if (found) return found;
          }
        }
        if (reg.byId) {
          const byI = reg.byId instanceof Map ? reg.byId.get(slotOrId) : reg.byId[slotOrId];
          if (byI) return byI;
        }
      } catch (_err) {
        // Fault-tolerant fallback
      }
    }

    const table = FALLBACK_ATTACKS[phase === 2 ? 2 : 1];
    if (canonicalSlot && table[canonicalSlot]) return table[canonicalSlot];
    if (table[slotOrId]) return table[slotOrId];
    for (const key of Object.keys(table)) {
      if (table[key].id === slotOrId) return table[key];
    }
    return null;
  }

  /** Returns all 12 resolved attacks for the requested phase (for HUD / AI / QA). */
  getActiveMoveset(phase = this.phase) {
    const map = {};
    for (const slot of CANONICAL_SLOTS) {
      map[slot] = this.resolveAttack(slot, phase);
    }
    return map;
  }

  /** Enter/exit externally choreographed cinematic mode (@82-@87). */
  setCinematicMode(enabled, poseName = null) {
    if (enabled) {
      this.state = BOSS_STATES.CINEMATIC;
      this.stateTime = 0;
      this.stateDuration = 0;
      this.vel.x = 0;
      this.vel.z = 0;
      this.invulnerable = true;
      this.preCommit = null;
      this.inputBuffer = null;
      this.cinematicPose = poseName;
      this.poseHint = poseName || 'cinematic';
    } else if (this.state === BOSS_STATES.CINEMATIC) {
      this.state = BOSS_STATES.IDLE;
      this.stateTime = 0;
      this.invulnerable = false;
      this.cinematicPose = null;
      this.poseHint = 'idle';
    }
    this._syncFlatFields();
  }

  /**
   * Force Phase 2 transformation:
   * - 50% HP threshold (organic)
   * - Maren (#10) Co-Founder Override at <=35% HP (`reason: 'maren_override'`)
   * - Kyle (#13) Speedrunner Trigger at <=40% HP (`reason: 'kyle_override'`)
   * - Practice Mode direct Phase 2 start
   */
  forcePhase2(options = {}) {
    if (this.phase === 2 && !options.allowReenter) return false;
    if (this.state === BOSS_STATES.PHASE_SHIFT) return false;

    const reason = options.reason || 'hp_threshold';
    const isFast = options.fast !== undefined ? Boolean(options.fast) : this.seenPhase2Cinema;
    const duration = options.durationSec ?? (
      isFast ? this.config.phase2TransitionFastSec : this.config.phase2TransitionFirstSec
    );

    this.phase2Triggered = true;
    this.phaseShiftReason = reason;
    this.state = BOSS_STATES.PHASE_SHIFT;
    this.poseHint = 'phase2_transform';
    this.stateTime = 0;
    this.stateDuration = duration;
    this.invulnerable = true;

    this._endCurrentAttack('phase_shift');
    this.preCommit = null;
    this.inputBuffer = null;
    this.grabTargetId = null;
    this.vel.x = 0;
    this.vel.z = 0;
    this.chairSpinVel = 0;
    this.heat = 0;
    this.cooldowns = Object.create(null);
    this.attackCooldowns = this.cooldowns;
    this.chairShattered = true;

    const payload = {
      reason,
      fast: isFast,
      duration,
      firstTime: !this.seenPhase2Cinema,
      forcedByEmployeeId: options.employeeId || null,
      pos: { ...this.pos },
      yaw: this.facingYaw,
    };
    if (!this.config.phaseShiftAnnouncedByEngine) {
      this._emit(EVENTS.BOSS_PHASE_SHIFT_TRIGGERED, payload);
      this._emit('boss:phase2_start', payload);
    }

    if (options.instant) {
      this.completePhase2Transition();
    }
    this._syncFlatFields();
    return true;
  }

  /** Called automatically when PHASE_SHIFT finishes or directly by @84 cinematic. */
  completePhase2Transition() {
    if (this.phase === 2 && this.state !== BOSS_STATES.PHASE_SHIFT) return;
    this.phase = BOSS_PHASE.PHASE_2;
    this.phase2Triggered = true;
    this.chairShattered = true;
    this.seenPhase2Cinema = true;
    this.maxPoise = this.config.poiseP2;
    this.poise = this.maxPoise;
    this.heat = 0;
    this.overclock = 0;
    this.ultCharge = Math.max(this.ultCharge, 50);
    this.hoverY = this.config.p2HoverBaseY;
    this.pos.y = this.hoverY;
    this.invulnerable = false;
    this.state = BOSS_STATES.IDLE;
    this.poseHint = 'idle';
    this.stateTime = 0;
    this.stateDuration = 0;
    this._syncFlatFields();

    const payload = {
      phase: 2,
      hp: this.hp,
      maxHp: this.maxHp,
      pos: { ...this.pos },
      reason: this.phaseShiftReason,
    };
    if (!this.config.phaseShiftAnnouncedByEngine) {
      this._emit(EVENTS.BOSS_PHASE_SHIFT_COMPLETE, payload);
      this._emit('boss:phase2_ready', payload);
    }
  }

  /** Trigger hitstop freeze frame (combat pauses while animation shakes). */
  triggerHitstop(durationSec, intensity = 0.8) {
    if (durationSec <= this.hitstopTimer) return;
    this.hitstopTimer = durationSec;
    this.hitstopIntensity = clamp(intensity, 0, 1.5);
    this._emit(EVENTS.HITSTOP, { duration: durationSec, intensity: this.hitstopIntensity });
  }

  /**
   * Apply incoming damage & poise damage from an Employee attack or hazard.
   */
  takeDamage(hit = {}) {
    if (this.state === BOSS_STATES.DEFEATED || this.state === BOSS_STATES.VICTORY) {
      return { applied: false, reason: 'ended', damage: 0 };
    }
    if (this.invulnerable || this.state === BOSS_STATES.PHASE_SHIFT) {
      return { applied: false, reason: 'invulnerable', damage: 0 };
    }

    const rawDamage = Math.max(0, Number(hit.damage) || 0);
    const rawPoise = Math.max(0, Number(hit.poiseDamage) || 0);
    const staggerMult = this.state === BOSS_STATES.STAGGERED ? this.config.staggerDamageTakenMult : 1.0;
    let finalDamage = rawDamage * staggerMult;

    const hyperArmor = this.getHyperArmorMult();
    const finalPoise = rawPoise * hyperArmor;

    const phase2HpFloor = Math.round(this.maxHp * this.config.phase2Threshold);
    let triggeredPhase2 = false;

    if (this.phase === 1 && !this.phase2Triggered && this.config.phase2DamageCapAtThreshold) {
      const nextHp = this.hp - finalDamage;
      if (nextHp <= phase2HpFloor) {
        finalDamage = Math.max(0, this.hp - phase2HpFloor);
        this.hp = phase2HpFloor;
        triggeredPhase2 = true;
      } else {
        this.hp = nextHp;
      }
    } else if (this.invincible) {
      // Practice Mode: invincible (clamps at 1 HP, still allows natural 50% P2 trigger!)
      this.hp = Math.max(1, this.hp - finalDamage);
    } else {
      this.hp = Math.max(0, this.hp - finalDamage);
    }

    this.stats.damageTaken += finalDamage;
    this.damageFlash = 1.0;
    this.pistonVel -= 3.8;

    if (hit.sourcePos) {
      const dx = this.pos.x - hit.sourcePos.x;
      const dz = this.pos.z - hit.sourcePos.z;
      const len = Math.hypot(dx, dz) || 1;
      this.flinchDir.x = dx / len;
      this.flinchDir.z = dz / len;
    }
    this.flinchTimer = 0.18;
    this.addUltCharge(finalDamage * this.config.ultGainOnDamageTakenRatio);

    this._emit(EVENTS.BOSS_HIT, {
      damage: finalDamage,
      poiseDamage: finalPoise,
      hp: this.hp,
      maxHp: this.maxHp,
      hpRatio: this.hp / this.maxHp,
      attackerId: hit.attackerId || null,
      attackId: hit.attackId || null,
      pos: { x: this.pos.x, y: (this.pos.y || 0) + 1.2, z: this.pos.z },
      blocked: false,
      isPhase2Threshold: triggeredPhase2,
      wasOpen: this.isOpen(),
    });

    if (triggeredPhase2) {
      this.forcePhase2({ reason: 'hp_threshold', employeeId: hit.attackerId || null });
      return { applied: true, damage: finalDamage, triggeredPhase2: true, poiseBroken: false, defeated: false };
    }

    if (this.hp <= 0 && !this.invincible) {
      this._endCurrentAttack('defeated');
      this.state = BOSS_STATES.DEFEATED;
      this.poseHint = 'defeated';
      this.stateTime = 0;
      this.stateDuration = 0;
      this.vel.x = 0;
      this.vel.z = 0;
      this._syncFlatFields();
      this._emit(EVENTS.BOSS_DEAD, {
        pos: { ...this.pos },
        yaw: this.facingYaw,
        killerId: hit.attackerId || null,
        phase: this.phase,
      });
      return { applied: true, damage: finalDamage, defeated: true, poiseBroken: false };
    }

    let poiseBroken = false;
    if (finalPoise > 0 && this.state !== BOSS_STATES.STAGGERED) {
      this.poise = Math.max(0, this.poise - finalPoise);
      this.poiseRegenCooldown = this.phase === 2 ? this.config.poiseRegenDelayP2 : this.config.poiseRegenDelayP1;
      if (this.poise <= 0) {
        poiseBroken = true;
        this._enterStagger('poise_break');
      }
    }

    this._syncFlatFields();
    return { applied: true, damage: finalDamage, poiseDamage: finalPoise, poiseBroken, triggeredPhase2: false, defeated: false };
  }

  /**
   * Called by Combat/Physics engine when a Boss attack resolves against the employee.
   */
  notifyAttackResolution(result = {}) {
    const reason = result.reason || HIT_OUTCOME.HIT;
    this.lastHitReason = reason;
    this.lastHitTime = this.simTime;

    const hitDamage = Number(result.damage) || 0;
    if (hitDamage > 0) this.stats.damageDealt += hitDamage;
    const attackId = result.attackId || this.currentAttack?.id || null;

    if (reason === HIT_OUTCOME.PARRIED) {
      this.triggerHitstop(this.config.hitstopGrab, 1.15);
      this._endCurrentAttack('parried');
      this.state = BOSS_STATES.STAGGERED;
      this.poseHint = 'parried_recoil';
      this.stateTime = 0;
      this.stateDuration = this.config.parryRecoilDurationSec;
      this._syncFlatFields();
      this._emit('boss:parried', { attackId, pos: { ...this.pos } });
      return;
    }

    if (reason === HIT_OUTCOME.GRABBED) {
      this.stats.hitsLanded++;
      this.stats.grabsLanded++;
      this.attackHasHit = true;
      this.addUltCharge(this.config.ultGainOnGrab);
      this.triggerHitstop(this.config.hitstopGrab, 1.0);
      this.grabTargetId = result.targetId || 'employee';
      this.grabSlamApplied = false;
      this.state = BOSS_STATES.GRAB_HOLD;
      this.poseHint = 'grab_hold';
      this.stateTime = 0;
      this.stateDuration = this.currentAttack?.grabDuration || 1.05;
      this._syncFlatFields();
      // The engine reports the connect on the bus (with both fighters in it); here it only goes into this step's list.
      this._tickEvents.push({
        type: EVENTS.BOSS_GRAB_CONNECT,
        time: this.simTime,
        attackId,
        targetId: this.grabTargetId,
        duration: this.stateDuration,
        shattersFlask: Boolean(this.currentAttack?.shattersFlask),
      });
      return;
    }

    if (
      reason === HIT_OUTCOME.HIT ||
      reason === HIT_OUTCOME.ROLL_CATCH ||
      reason === HIT_OUTCOME.GUARD_BREAK ||
      reason === HIT_OUTCOME.HEAL_INTERCEPT ||
      reason === HIT_OUTCOME.EXHAUSTED_PUNISH
    ) {
      this.stats.hitsLanded++;
      this.attackHasHit = true;
      if (this.currentAttack && typeof this.currentAttack.onHit === 'function' && this.attackContext) {
        this._invokePluginHook(this.currentAttack, 'onHit', this.attackContext, result);
      }

      if (reason === HIT_OUTCOME.ROLL_CATCH) {
        this.stats.rollCatches++;
        this.addUltCharge(this.config.ultGainOnRollCatch);
        this.triggerHitstop(result.killingBlow ? this.config.hitstopKill : this.config.hitstopHeavy + 0.04, 1.1);
      } else if (reason === HIT_OUTCOME.HEAL_INTERCEPT) {
        this.stats.healIntercepts++;
        this.addUltCharge(this.config.ultGainOnHealIntercept);
        this.triggerHitstop(result.killingBlow ? this.config.hitstopKill : this.config.hitstopGrab, 1.05);
      } else if (reason === HIT_OUTCOME.GUARD_BREAK) {
        this.stats.guardBreaks++;
        this.addUltCharge(this.config.ultGainOnGuardBreak);
        this.triggerHitstop(result.killingBlow ? this.config.hitstopKill : this.config.hitstopGrab, 1.05);
      } else {
        this.addUltCharge(this.config.ultGainOnHit);
        const tier = this.currentStepDef?.hitstopTier || this.currentAttack?.hitstopTier || 'light';
        const dur = result.killingBlow
          ? this.config.hitstopKill
          : tier === 'ult'
            ? this.config.hitstopUlt
            : tier === 'grab'
              ? this.config.hitstopGrab
              : tier === 'heavy'
                ? this.config.hitstopHeavy
                : tier === 'sniper'
                  ? this.config.hitstopSniper
                  : tier === 'multi_beat'
                    ? this.config.hitstopMultiBeat
                    : this.config.hitstopLight;
        this.triggerHitstop(dur, tier === 'light' ? 0.65 : 1.0);
      }
    }

    this._emit('boss:attack_resolved', {
      attackId,
      reason,
      damage: hitDamage,
      killingBlow: Boolean(result.killingBlow),
      holdDelayElapsed: this.holdDelayElapsed,
    });
  }

  /** Programmatic attack trigger (accepts canonical slot1_tap..slot6_hold, legacy slot, or attackId). */
  triggerAttackBySlotOrId(slotOrId, worldContext = {}, options = {}) {
    const def = this.resolveAttack(slotOrId);
    if (!def) return false;
    const canonicalSlot = normalizeSlotId(def.slot) || normalizeSlotId(slotOrId) || ATTACK_SLOTS.SLOT1_TAP;
    return this._startAttack(def, canonicalSlot, options.rawButton || null, worldContext, options.bankedSec || 0, options.comboStep || 0, options.isHeld ?? false);
  }

  /** Blink/teleport Boss cleanly inside arena wall (used by P2 Bandwidth Blink & Singularity Grab). */
  teleportTo(x, z, newYaw = null, hoverY = null) {
    const clamped = this._clampToArena(x, z);
    const from = { x: this.pos.x, y: this.pos.y, z: this.pos.z };
    this.pos.x = clamped.x;
    this.pos.z = clamped.z;
    if (typeof hoverY === 'number' && Number.isFinite(hoverY)) {
      this.hoverBonusY = Math.max(0, hoverY - this.config.p2HoverBaseY);
      this.pos.y = hoverY;
    }
    if (typeof newYaw === 'number' && Number.isFinite(newYaw)) {
      this.facingYaw = wrapAngle(newYaw);
      this.chairYaw = this.facingYaw;
    }
    this._recordAfterimage(from, this.facingYaw);
    this._syncFlatFields();
    this._emit('boss:blink', { from, to: { ...this.pos }, yaw: this.facingYaw });
  }

  setHoverAltitudeBonus(meters) {
    this.hoverBonusY = Math.max(0, Number(meters) || 0);
  }

  addUltCharge(amount) {
    this.ultCharge = clamp(this.ultCharge + amount, 0, this.config.maxUltCharge);
  }

  isOverclocked() {
    return this.heat >= this.config.overclockThreshold && this.state !== BOSS_STATES.THERMAL_THROTTLE;
  }

  isOpen() {
    return (
      this.state === BOSS_STATES.RECOVERY ||
      this.state === BOSS_STATES.FEINT_RECOVERY ||
      this.state === BOSS_STATES.STAGGERED ||
      this.state === BOSS_STATES.THERMAL_THROTTLE
    );
  }

  getHyperArmorMult() {
    const base = this.currentStepDef?.hyperArmorMult ?? this.currentAttack?.hyperArmorMult ?? 0.55;
    if (this.state === BOSS_STATES.ACTIVE || this.state === BOSS_STATES.WINDUP_HOLD) {
      return base;
    }
    if (this.state === BOSS_STATES.WINDUP && this.stateDuration > 0 && this.stateTime / this.stateDuration > 0.45) {
      return Math.min(0.80, base + 0.20);
    }
    return 1.0;
  }

  getCadenceMult() {
    let mult = 1.0;
    if (this.isOverclocked()) mult *= this.config.overclockCadenceMult;
    return mult;
  }

  /**
   * Main 60Hz fixed-timestep update.
   * Accepts BOTH @13's full InputFrame (`attackSlot`, `slotKey`, `isHeld`, `justReleased`,
   * `worldMoveX`, `worldMoveZ`, `feintPressed`) AND raw button/bot inputs!
   */
  update(dt, input = {}, worldContext = {}) {
    this._tickEvents.length = 0;
    if (!Number.isFinite(dt) || dt <= 0) return this.getSnapshot();

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      this._captureInputsDuringFreeze(input);
      return this.getSnapshot();
    }

    this.simTime += dt;
    this.damageFlash = Math.max(0, this.damageFlash - dt * 4.5);
    this.flinchTimer = Math.max(0, this.flinchTimer - dt);
    this.kickPulse = Math.max(0, this.kickPulse - dt * 4.2);
    this.feintCooldown = Math.max(0, this.feintCooldown - dt);
    this.tauntCooldown = Math.max(0, this.tauntCooldown - dt);
    this.comboWindowTimer = Math.max(0, this.comboWindowTimer - dt);

    for (const key of Object.keys(this.cooldowns)) {
      this.cooldowns[key] -= dt;
      if (this.cooldowns[key] <= 0) delete this.cooldowns[key];
    }

    this._updatePersistentInstances(dt, worldContext);

    for (let i = this.frameGenTrails.length - 1; i >= 0; i--) {
      this.frameGenTrails[i].age += dt;
      if (this.frameGenTrails[i].age >= this.frameGenTrails[i].lifetime) {
        this.frameGenTrails.splice(i, 1);
      }
    }

    if (this.state === BOSS_STATES.CINEMATIC || this.state === BOSS_STATES.DEFEATED || this.state === BOSS_STATES.VICTORY) {
      this.stateTime += dt;
      this._updateVisualSprings(dt);
      this._savePrevRawButtons(input);
      this._syncFlatFields();
      return this.getSnapshot();
    }

    if (this.state === BOSS_STATES.PHASE_SHIFT) {
      this.stateTime += dt;
      const prog = this.stateDuration > 0 ? clamp(this.stateTime / this.stateDuration, 0, 1) : 1;
      this.hoverY = prog * this.config.p2HoverBaseY * 1.45;
      this.pos.y = this.hoverY;
      this._updateVisualSprings(dt);
      if (this.stateTime >= this.stateDuration) {
        this.completePhase2Transition();
      }
      this._savePrevRawButtons(input);
      this._syncFlatFields();
      return this.getSnapshot();
    }

    const moveWorld = this._resolveMoveVector(input);
    this.moveInputWorld.x = moveWorld.x;
    this.moveInputWorld.z = moveWorld.z;

    const targetPos = worldContext.targetPos || (worldContext.target ? { x: worldContext.target.x, y: worldContext.target.y || 0, z: worldContext.target.z } : null);
    const toTarget = this._computeToTarget(targetPos);

    const fwd = yawToForward(this.facingYaw);
    const right = { x: Math.cos(this.facingYaw), z: -Math.sin(this.facingYaw) };
    this.moveInputLocal.x = moveWorld.x * right.x + moveWorld.z * right.z;
    this.moveInputLocal.z = moveWorld.x * fwd.x + moveWorld.z * fwd.z;

    this._updateResources(dt, moveWorld);
    this._processCombatInputs(dt, input, moveWorld, toTarget, worldContext);
    this._updateStateMachine(dt, input, moveWorld, toTarget, worldContext);
    this._enforceArenaBounds();
    this._updateVisualSprings(dt);
    this._savePrevRawButtons(input);
    this._syncFlatFields();

    return this.getSnapshot();
  }

  // ---------------------------------------------------------------------------
  // UNIFIED 6x2 TAP/HOLD + FEINT INPUT PROCESSING (@3 Charter + @13 InputFrame)
  // ---------------------------------------------------------------------------

  _resolveMoveVector(input) {
    // 1. Prefer pre-rotated worldMoveX/worldMoveZ from @13 InputManager whenever present
    const hasWorldMove = Number.isFinite(input.worldMoveX) && Number.isFinite(input.worldMoveZ);
    if (hasWorldMove) {
      let wx = input.worldMoveX;
      let wz = input.worldMoveZ;
      const wLen = Math.hypot(wx, wz);
      if (wLen > 1e-5) {
        if (wLen > 1) { wx /= wLen; wz /= wLen; }
        return { x: wx, z: wz, mag: Math.min(1, wLen) };
      }
      // If InputManager explicitly reports worldMove=(0,0) with moveMag===0, honor stationary
      if (input.moveMag === 0) {
        return { x: 0, z: 0, mag: 0 };
      }
    }

    // 2. Otherwise read camera-relative (moveX, moveY) or direct world (moveX, moveZ)
    // Never mix camera-relative moveX with InputManager's world-space moveZ!
    let mx = Number(input.moveX) || 0;
    const hasMoveY = typeof input.moveY === 'number' && Number.isFinite(input.moveY);
    let my = hasMoveY ? input.moveY : (Number(input.moveZ) || 0);
    const len = Math.hypot(mx, my);
    if (len > 1) { mx /= len; my /= len; }

    if (typeof input.cameraYaw === 'number' && Number.isFinite(input.cameraYaw)) {
      // Standard behind-boss camera: forward = (sin(yaw), cos(yaw)), right = (-cos(yaw), sin(yaw))
      // Wait: in Y-up right-handed coords, forward × up = (sin,0,cos) × (0,1,0) = (-cos, 0, sin)!
      const camFwdX = Math.sin(input.cameraYaw);
      const camFwdZ = Math.cos(input.cameraYaw);
      const camRightX = -camFwdZ;
      const camRightZ = camFwdX;
      return {
        x: camFwdX * my + camRightX * mx,
        z: camFwdZ * my + camRightZ * mx,
        mag: Math.min(1, len),
      };
    }

    return { x: mx, z: my, mag: Math.min(1, len) };
  }

  _computeToTarget(targetPos) {
    if (!targetPos) {
      const f = yawToForward(this.facingYaw);
      return { x: f.x, z: f.z, dist: 8.0, yaw: this.facingYaw, hasTarget: false };
    }
    const dx = targetPos.x - this.pos.x;
    const dz = targetPos.z - this.pos.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 1e-4) {
      const f = yawToForward(this.facingYaw);
      return { x: f.x, z: f.z, dist: 0, yaw: this.facingYaw, hasTarget: true };
    }
    return { x: dx / dist, z: dz / dist, dist, yaw: Math.atan2(dx, dz), hasTarget: true };
  }

  _extractRequestedSlot(input) {
    const directId = input.attackIdOverride || input.directAttackId || null;
    const rawSlot = input.slotKey || input.attackSlot || input.canonicalSlot || input.directSlot || null;
    const slot = normalizeSlotId(rawSlot);
    if (directId || slot) {
      return { slot, attackId: directId, isHeld: Boolean(input.isHeld || input.attackHeld) };
    }
    return null;
  }

  _getRawButtonDown(input, spec) {
    return Boolean(input[spec.key] || input[spec.alias]);
  }

  _getRawButtonJustPressed(input, spec) {
    if (input[`${spec.key}Pressed`] || input[`${spec.alias}Pressed`]) return true;
    return this._getRawButtonDown(input, spec) && !this.prevRawButtons[spec.key];
  }

  _savePrevRawButtons(input) {
    for (const spec of RAW_SLOT_BUTTONS) {
      this.prevRawButtons[spec.key] = this._getRawButtonDown(input, spec);
    }
    this.prevRawButtons.feint = Boolean(input.feint || input.feintPressed);
  }

  _captureInputsDuringFreeze(input) {
    const req = this._extractRequestedSlot(input);
    if (req) {
      this.inputBuffer = { ...req, expiresAt: this.simTime + this.config.inputBufferSec };
    } else {
      for (const spec of RAW_SLOT_BUTTONS) {
        if (this._getRawButtonJustPressed(input, spec)) {
          this.inputBuffer = { slot: spec.tap, rawSpec: spec, attackId: null, isHeld: true, expiresAt: this.simTime + this.config.inputBufferSec };
          break;
        }
      }
    }
    this._savePrevRawButtons(input);
  }

  _processCombatInputs(dt, input, _moveWorld, _toTarget, worldContext) {
    // 1. FEINT / CANCEL (Space / LT or A): cancels early windup (<60%) for 8 Heat!
    const feintPressed = Boolean(input.feintPressed) || (Boolean(input.feint) && !this.prevRawButtons.feint);
    if (feintPressed && this.feintCooldown <= 0) {
      const canFeintDef = this.currentAttack?.canFeint !== false;
      const windupRatio = this.stateDuration > 0 ? this.stateTime / this.stateDuration : 1;
      if (
        canFeintDef &&
        (this.state === BOSS_STATES.WINDUP_HOLD ||
          (this.state === BOSS_STATES.WINDUP && windupRatio < this.config.feintMaxWindupRatio))
      ) {
        this._executeFeint();
        return;
      }
    }

    // 1b. KEYNOTE TAUNT (T / D-Pad Down): stylish glasses-adjust / collar-pop taunt!
    // Vents Heat (-18), earns Ult (+10), provokes passive employees, cancelable after 0.30s!
    const tauntPressed = Boolean(input.tauntPressed);
    if (tauntPressed && this.tauntCooldown <= 0 && this._canStartActionNow()) {
      this._executeTaunt();
      return;
    }

    // 2. Raw button PRE_COMMIT promotion (only used when caller sends raw slot1..slot6 instead of @13 InputManager)
    if (this.state === BOSS_STATES.PRE_COMMIT && this.preCommit) {
      this.preCommit.elapsed += dt;
      const stillHeld = this._getRawButtonDown(input, this.preCommit.spec);
      if (!stillHeld) {
        const def = this.resolveAttack(this.preCommit.spec.tap);
        const banked = this.preCommit.elapsed;
        const slot = this.preCommit.spec.tap;
        this.preCommit = null;
        if (def) this._startAttack(def, slot, null, worldContext, banked, 0, false);
        else this.state = BOSS_STATES.IDLE;
        return;
      }
      if (this.preCommit.elapsed >= this.config.holdCommitSec) {
        const def = this.resolveAttack(this.preCommit.spec.hold);
        const banked = Math.min(this.preCommit.elapsed * 0.65, 0.20);
        const spec = this.preCommit.spec;
        this.preCommit = null;
        if (def) this._startAttack(def, spec.hold, spec, worldContext, banked, 0, true);
        else this.state = BOSS_STATES.IDLE;
        return;
      }
      return;
    }

    // 3. Margit HOLD-TO-DELAY release tracking (works with @13 InputFrame AND raw buttons!)
    if (this.state === BOSS_STATES.WINDUP || this.state === BOSS_STATES.WINDUP_HOLD) {
      const heldFromInputManager = Boolean(input.isHeld || input.attackHeld);
      const heldFromRaw = this.activeRawButton ? this._getRawButtonDown(input, this.activeRawButton) : false;
      const releasedExplicit = Boolean(input.justReleased);
      const stillHeld = !releasedExplicit && (heldFromInputManager || heldFromRaw);

      if (!stillHeld) {
        this.holdReleaseRequested = true;
        if (this.state === BOSS_STATES.WINDUP_HOLD) {
          this._releaseHoldIntoActive(worldContext);
          return;
        }
      }
    }

    // 4. Pre-resolved slot / ID request from @13 InputManager (or headless bot / QA script)
    const req = this._extractRequestedSlot(input);
    if (req) {
      if (this._tryComboBranch(req.slot, req.attackId, req.isHeld, worldContext)) {
        return;
      }
      if (this._canStartActionNow()) {
        this.triggerAttackBySlotOrId(req.attackId || req.slot, worldContext, { isHeld: req.isHeld });
        return;
      }
      this.inputBuffer = { ...req, expiresAt: this.simTime + this.config.inputBufferSec };
    } else {
      // 5. Optional raw 6-button fallback (slot1..slot6 / strike..overclock)
      for (const spec of RAW_SLOT_BUTTONS) {
        if (this._getRawButtonJustPressed(input, spec)) {
          if (this._tryComboBranch(spec.tap, null, true, worldContext)) {
            return;
          }
          if (this._canStartActionNow()) {
            this._enterPreCommit(spec);
            return;
          }
          this.inputBuffer = { slot: spec.tap, rawSpec: spec, attackId: null, isHeld: true, expiresAt: this.simTime + this.config.inputBufferSec };
          break;
        }
      }
    }

    // 6. Drain 200ms input buffer on first legal frame
    if (this.inputBuffer) {
      if (this.simTime > this.inputBuffer.expiresAt) {
        this.inputBuffer = null;
      } else if (this._tryComboBranch(this.inputBuffer.slot, this.inputBuffer.attackId, this.inputBuffer.isHeld, worldContext)) {
        this.inputBuffer = null;
      } else if (this._canStartActionNow()) {
        const buf = this.inputBuffer;
        this.inputBuffer = null;
        if (buf.rawSpec && this._getRawButtonDown(input, buf.rawSpec)) {
          this._enterPreCommit(buf.rawSpec);
        } else {
          this.triggerAttackBySlotOrId(buf.attackId || buf.slot, worldContext, { isHeld: buf.isHeld });
        }
      }
    }
  }

  _canStartActionNow() {
    if (this.state === BOSS_STATES.IDLE || this.state === BOSS_STATES.MOVE) return true;
    if (this.state === BOSS_STATES.TAUNT && this.stateTime >= this.config.tauntCancelAfterSec) return true;
    return false;
  }

  /**
   * Anti-1-shot per-cast / per-beat hit deduplication & spec damage cap (@4 / @6 / @96).
   * GameEngine, main.js, and balance-sim can call this before applying damage from any
   * Boss hitbox or persistent hazard so multi-tick sweeps never 1-shot employees!
   */
  evaluateCastHitGate(serial, rawDamage, targetId = 'employee', options = {}) {
    const key = `${serial}:${targetId}`;
    const now = this.simTime;
    const minGap = options.minRehitSec ?? this.config.perCastMinRehitSec;
    const maxCap = options.maxSerialDamage ?? (this.phase === 2 ? this.config.perCastMaxDamageP2 : this.config.perCastMaxDamageP1);
    const entry = this.castHitLedger.get(key) || { lastHitTime: -99, totalDamage: 0, hitCount: 0 };

    if (now - entry.lastHitTime < minGap) {
      return { allowed: false, damage: 0, reason: 'rehit_cooldown', totalDamage: entry.totalDamage };
    }
    const remainingBudget = Math.max(0, maxCap - entry.totalDamage);
    if (remainingBudget <= 0) {
      return { allowed: false, damage: 0, reason: 'serial_cap_reached', totalDamage: entry.totalDamage };
    }
    const appliedDamage = Math.min(Math.max(0, Number(rawDamage) || 0), remainingBudget);
    entry.lastHitTime = now;
    entry.totalDamage += appliedDamage;
    entry.hitCount += 1;
    this.castHitLedger.set(key, entry);
    if (this.castHitLedger.size > 64) {
      const oldest = this.castHitLedger.keys().next().value;
      this.castHitLedger.delete(oldest);
    }
    return { allowed: appliedDamage > 0, damage: appliedDamage, hitCount: entry.hitCount, totalDamage: entry.totalDamage };
  }

  getKeynoteHypeTier() {
    if (this.varietyChain >= 5) return 'SINGULARITY';
    if (this.varietyChain >= 3) return 'HYPERGROWTH';
    if (this.varietyChain >= 2) return 'GUIDANCE';
    return 'FLAT';
  }

  _enterPreCommit(spec) {
    this.state = BOSS_STATES.PRE_COMMIT;
    this.poseHint = 'coil';
    this.stateTime = 0;
    this.stateDuration = this.config.holdCommitSec;
    this.preCommit = { spec, elapsed: 0 };
  }

  _tryComboBranch(slot, attackId, isHeld, worldContext) {
    if (this.state !== BOSS_STATES.RECOVERY || !this.currentAttack) return false;
    const progress = this.stateDuration > 0 ? this.stateTime / this.stateDuration : 1;
    const winStart = this.currentAttack.comboWindowStart ?? 0.28;
    const winEnd = this.currentAttack.comboWindowEnd ?? 0.88;
    if (progress < winStart || progress > winEnd) return false;

    const canonical = normalizeSlotId(slot);
    const branches = this.currentAttack.comboBranches;
    if (branches && canonical && branches[canonical]) {
      const target = branches[canonical];
      if (target === 'next_step' && Array.isArray(this.currentAttack.comboSteps)) {
        const nextStep = this.comboStep + 1;
        if (nextStep < this.currentAttack.comboSteps.length) {
          return this._startAttack(this.currentAttack, this.currentSlot, null, worldContext, 0, nextStep, isHeld);
        }
        return false;
      }
      const nextDef = this.resolveAttack(target);
      if (nextDef) {
        return this._startAttack(nextDef, normalizeSlotId(nextDef.slot) || target, null, worldContext, 0, 0, isHeld);
      }
    }

    // Also support maxComboSteps on plugin defs without explicit comboSteps array
    if (
      canonical === this.currentSlot &&
      (this.currentAttack.maxComboSteps || 1) > this.comboStep + 1
    ) {
      return this._startAttack(this.currentAttack, this.currentSlot, null, worldContext, 0, this.comboStep + 1, isHeld);
    }

    if (attackId && attackId === this.currentAttack.id && (this.currentAttack.maxComboSteps || 1) > this.comboStep + 1) {
      return this._startAttack(this.currentAttack, this.currentSlot, null, worldContext, 0, this.comboStep + 1, isHeld);
    }

    return false;
  }

  _startAttack(def, slot, rawButton, worldContext, bankedWindupSec = 0, comboStep = 0, isHeld = false) {
    const cdKey = def.id || slot;
    const cdRemaining = this.cooldowns[cdKey] || 0;
    if (cdRemaining > 0 && comboStep === 0) {
      this._emit('boss:attack_blocked', { reason: 'cooldown', attackId: cdKey, remaining: cdRemaining });
      return false;
    }

    const ultCost = this.config.requireUltGaugeForSlot6Hold ? (def.ultCost ?? (slot === ATTACK_SLOTS.SLOT6_HOLD ? 100 : 0)) : 0;
    if (ultCost > 0 && this.ultCharge < ultCost && !this.invincible) {
      this._emit('boss:attack_blocked', { reason: 'ult_charge', attackId: cdKey, charge: this.ultCharge, needed: ultCost });
      return false;
    }

    // Resolve step-specific timing/heat if combo
    const stepDef = Array.isArray(def.comboSteps) && def.comboSteps[comboStep]
      ? { ...def, ...def.comboSteps[comboStep] }
      : def;

    // Anti-spam repeat heat tax (note: negative heatCost like -8 on Fast Check COOLS Heat!)
    let repeatStack = 0;
    for (let i = this.recentAttackIds.length - 1; i >= 0; i--) {
      if (this.recentAttackIds[i] === cdKey) repeatStack++;
      else break;
    }
    const baseHeat = stepDef.heatCost ?? def.heatCost ?? 14;
    let heatDelta = baseHeat;
    if (baseHeat > 0) {
      heatDelta = comboStep === 0
        ? baseHeat * (1 + repeatStack * this.config.repeatAttackHeatTaxPerStack)
        : baseHeat * 0.70;
    }

    if (ultCost > 0 && !this.invincible) {
      this.ultCharge = Math.max(0, this.ultCharge - ultCost);
    }

    this.heat = clamp(this.heat + heatDelta, 0, this.config.maxHeat);
    this.overclock = this.heat;
    if (heatDelta > 0) {
      this.heatCoolCooldown = this.config.heatCoolDelaySec;
    }

    const cadence = this.getCadenceMult();
    const rawWindup = (stepDef.windupSec ?? stepDef.windup ?? def.windupSec ?? def.windup ?? 0.50) / cadence;
    const effectiveWindup = Math.max(0.08, rawWindup - bankedWindupSec);

    this.actionSerial++;
    this.currentAttack = def;
    this.currentStepDef = stepDef;
    this.currentSlot = slot;
    this.comboStep = comboStep;
    this.lastAttackId = cdKey;
    this.lastComboStep = comboStep;
    this.activeRawButton = rawButton;
    this.holdDelayElapsed = 0;
    this.holdDelayBonusMult = 1.0;
    this.holdReleaseRequested = !isHeld;
    this.attackHasHit = false;
    this.attackElapsed = 0;

    this.state = BOSS_STATES.WINDUP;
    this.poseHint = stepDef.animId || def.animId || def.poseHint || def.id;
    this.stateTime = 0;
    this.stateDuration = effectiveWindup;

    const cooldownSec = def.cooldownSec ?? def.cooldown ?? 0;
    if (comboStep === 0 && cooldownSec > 0) {
      this.cooldowns[cdKey] = cooldownSec;
    }

    if (comboStep === 0) {
      const prevId = this.recentAttackIds[this.recentAttackIds.length - 1];
      this.varietyChain = prevId && prevId === cdKey ? 0 : Math.min(8, this.varietyChain + 1);
      this.recentAttackIds.push(cdKey);
      if (this.recentAttackIds.length > 8) this.recentAttackIds.shift();
      this.stats.attacksUsed++;
      this.stats.attackCounts[cdKey] = (this.stats.attackCounts[cdKey] || 0) + 1;
    }

    if (stepDef.hoverAltitudeBonus && this.phase === 2) {
      this.hoverBonusY = stepDef.hoverAltitudeBonus;
    }

    // Build full 6-hook AttackContext matching src/contracts/attack.js 1:1
    this.attackContext = this._createAttackContext(def, stepDef, comboStep, worldContext);
    const isGrab = Boolean(stepDef.isGrab || def.isGrab);
    const isUnblockable = Boolean(stepDef.isUnblockable || stepDef.unblockable || def.isUnblockable || isGrab);
    const isAoE = Boolean(
      def.family === 'aoe_spin' || def.family === 'slam_ring' || def.family === 'suction_blast' ||
      def.family === 'ultimate_quake' || def.family === 'ultimate_supernova' ||
      (stepDef.arcRad && stepDef.arcRad >= Math.PI * 1.6) ||
      (Array.isArray(def.tags) && (def.tags.includes('aoe') || def.tags.includes('360')))
    );
    this.recoveryAttack = null;
    this.activeAttack = {
      serial: this.actionSerial,
      attackId: cdKey,
      name: def.name,
      attackName: def.name,
      slot,
      phase: this.phase,
      category: def.category || (isGrab ? 'grab' : 'melee'),
      stage: 'WINDUP',
      elapsed: 0,
      stageElapsed: 0,
      windupSec: effectiveWindup,
      activeSec: stepDef.activeSec ?? stepDef.active ?? 0.20,
      recoverySec: stepDef.recoverySec ?? stepDef.recovery ?? 0.62,
      delayHeldSec: 0,
      comboStep,
      isDelayed: this._getHoldMaxSec() > 0 || Boolean(def.isDelayedRollCatch),
      isGrab,
      isUnblockable,
      isParryable: !Boolean(stepDef.unparryable || def.unparryable || isUnblockable || isAoE),
      isAoE,
      threatShape: isAoE ? 'circle' : (def.family === 'line_wave' || def.family === 'beam' ? 'line' : 'arc'),
      dangerRadius: stepDef.radius ?? stepDef.maxRange ?? def.maxRange ?? 4.5,
      dangerLength: stepDef.maxRange ?? stepDef.range ?? def.maxRange ?? 6.0,
      wasFeinted: false,
      queuedNextCombo: false,
      hitConnected: false,
      custom: this.attackContext.custom,
    };

    this._invokeFirstPluginHook(def, ['onWindup', 'onWindupStart'], this.attackContext);

    const payload = {
      serial: this.actionSerial,
      attackId: cdKey,
      name: def.name,
      slot,
      phase: this.phase,
      comboStep,
      windupSec: effectiveWindup,
      repeatStack,
      telegraph: this.getActiveTelegraph(),
    };
    this._emit(EVENTS.BOSS_ATTACK_WINDUP, payload);

    return true;
  }

  _createAttackContext(def, stepDef, comboStep, worldContext) {
    const custom = Object.create(null);
    const ctx = {
      serial: this.actionSerial,
      boss: this,
      target: worldContext.target || null,
      aim: worldContext.targetPos || null,
      attack: def,
      step: stepDef,
      comboStep,
      elapsed: 0,
      stageElapsed: 0,
      dt: 1 / 60,
      delayHeldSec: 0,
      input: { isHeld: !this.holdReleaseRequested, holdDuration: 0, justReleased: false, moveX: 0, moveZ: 0, steerX: 0, steerY: 0, aimYaw: this.facingYaw },
      rand: () => this.rng(),
      rng: this.rng,
      custom,
      scratch: custom, // alias for plugins reading ctx.scratch (e.g. p1_rack_drop)
      spawnHitbox: (spec) => {
        const enriched = {
          castSerial: this.actionSerial,
          attackId: def.id,
          beatCooldownSec: this.config.perCastMinRehitSec,
          maxSerialDamage: this.phase === 2 ? this.config.perCastMaxDamageP2 : this.config.perCastMaxDamageP1,
          ...spec,
        };
        if (typeof worldContext.spawnHitbox === 'function') return worldContext.spawnHitbox(enriched);
        this._emit('boss:hitbox_spawn', { serial: this.actionSerial, attackId: def.id, spec: enriched });
      },
      spawnProjectile: (spec) => {
        if (typeof worldContext.spawnProjectile === 'function') return worldContext.spawnProjectile(spec);
        const id = `proj_${this.actionSerial}_${this.simTime.toFixed(3)}`;
        this._emit(EVENTS.PROJECTILE_SPAWN, { id, owner: 'boss', attackId: def.id, ...spec });
        return id;
      },
      spawnHazard: (spec) => {
        if (typeof worldContext.spawnHazard === 'function') return worldContext.spawnHazard(spec);
        return this._registerHazard({ owner: 'boss', attackId: def.id, ...spec });
      },
      spawnTelegraph: (spec) => {
        if (typeof worldContext.spawnTelegraph === 'function') return worldContext.spawnTelegraph(spec);
        const id = `tel_${this.actionSerial}_${this.simTime.toFixed(3)}`;
        this.lastTelegraphId = id;
        this._emit(EVENTS.TELEGRAPH_SPAWN, { id, owner: 'boss', attackId: def.id, ...spec });
        return id;
      },
      moveBoss: (dx, dz, hoverY) => {
        const clamped = this._clampToArena(this.pos.x + dx, this.pos.z + dz);
        this.pos.x = clamped.x;
        this.pos.z = clamped.z;
        if (typeof hoverY === 'number' && Number.isFinite(hoverY)) {
          this.hoverBonusY = Math.max(0, hoverY - this.config.p2HoverBaseY);
        }
        this._syncFlatFields();
      },
      blinkBoss: (x, z, yaw, hoverY) => this.teleportTo(x, z, yaw, hoverY),
      setBossHoverY: (y) => this.setHoverAltitudeBonus(Math.max(0, y - this.config.p2HoverBaseY)),
      applyBossImpulse: (vx, vz, spin = 0) => {
        this.vel.x += vx;
        this.vel.z += vz;
        this.chairSpinVel += spin;
      },
      dragTarget: worldContext.dragTarget || null, // (dx, dz) in meters: wind that pulls the opponent along
      applyTargetForce: (fx, fz, staminaDrainPerSec = 0) => {
        if (typeof worldContext.applyTargetForce === 'function') {
          worldContext.applyTargetForce(fx, fz, staminaDrainPerSec);
        } else {
          this._emit('boss:target_force', { fx, fz, staminaDrainPerSec, origin: { ...this.pos } });
        }
      },
      tryGrabTarget: (spec = {}) => {
        if (typeof worldContext.tryGrabTarget === 'function') {
          return Boolean(worldContext.tryGrabTarget(spec));
        }
        const grabSpec = {
          castSerial: this.actionSerial,
          attackId: def.id,
          shape: 'CONE',
          isGrab: true,
          unblockable: true,
          unparryable: true,
          range: spec.range ?? stepDef.maxRange ?? 4.2,
          radius: spec.range ?? stepDef.maxRange ?? 4.2,
          angle: spec.angle ?? 1.35,
          damage: spec.slamDamage ?? stepDef.damage ?? 132,
          poiseDamage: stepDef.poiseDamage ?? 65,
          staminaDamage: stepDef.staminaDamage ?? 60,
          holdSec: spec.holdSec ?? stepDef.grabDuration ?? 1.05,
          x: this.pos.x,
          y: this.pos.y,
          z: this.pos.z,
          yaw: this.facingYaw,
        };
        this._emit('boss:grab_attempt', { serial: this.actionSerial, attackId: def.id, origin: { ...this.pos }, yaw: this.facingYaw, spec: grabSpec });
        this._emit('boss:hitbox_spawn', { serial: this.actionSerial, attackId: def.id, spec: grabSpec });
        return false;
      },
      shatterTargetFlask: (antiHealSec = 4.0) => {
        if (typeof worldContext.shatterTargetFlask === 'function') {
          return Boolean(worldContext.shatterTargetFlask(antiHealSec));
        }
        this._emit('boss:shatter_flask', { antiHealSec, attackId: def.id });
        return true;
      },
      applyTargetDebuff: (type, duration, mult = 1) => {
        if (typeof worldContext.applyTargetDebuff === 'function') {
          worldContext.applyTargetDebuff(type, duration, mult);
        } else {
          this._emit('boss:target_debuff', { type, duration, mult, attackId: def.id });
        }
      },
      impulseProps: (x, z, radius, force = 12) => {
        this.stats.roomDestructionEvents++;
        if (typeof worldContext.impulseProps === 'function') worldContext.impulseProps(x, z, radius, force);
        else this._emit(EVENTS.PROP_DAMAGED, { pos: { x, y: 0, z }, radius, impulse: force, attackId: def.id });
      },
      wreckPropsInRadius: (x, z, radius, force = 14) => {
        this.stats.roomDestructionEvents++;
        if (typeof worldContext.wreckPropsInRadius === 'function') worldContext.wreckPropsInRadius(x, z, radius, force);
        else this._emit(EVENTS.PROP_DESTROYED, { pos: { x, y: 0, z }, radius, impulse: force, attackId: def.id });
      },
      emitVfx: (kind, payload = {}) => this._emit(EVENTS.VFX_BURST, { kind, pos: { ...this.pos }, ...payload }),
      emitSfx: (id, opts = {}) => this._emit(EVENTS.SFX_TRIGGER, { id, pos: { ...this.pos }, ...opts }),
      setPoseHint: (pose) => { this.poseHint = String(pose || 'idle'); },
      requestBroadcastShot: (shotType, duration = 2.0) => this._emit('camera:broadcast_shot', { shotType, duration }),
      addCameraTrauma: (amount, fovKick = 0) => this._emit(EVENTS.CAMERA_TRAUMA, { amount, fovKick }),
      emit: (type, payload) => this._emit(type, payload),
    };
    return ctx;
  }

  _executeTaunt() {
    this.tauntCooldown = this.config.tauntCooldownSec;
    this.heat = Math.max(0, this.heat - this.config.tauntHeatCool);
    this.overclock = this.heat;
    this.addUltCharge(this.config.tauntUltGain);
    this.state = BOSS_STATES.TAUNT;
    this.poseHint = 'keynote_taunt';
    this.stateTime = 0;
    this.stateDuration = this.config.tauntDurationSec;
    this.vel.x *= 0.5;
    this.vel.z *= 0.5;
    this._emit('boss:taunt', {
      phase: this.phase,
      pos: { ...this.pos },
      yaw: this.facingYaw,
      heatCooled: this.config.tauntHeatCool,
      varietyChain: this.varietyChain,
    });
  }

  _executeFeint() {
    const prevId = this.currentAttack?.id || null;
    this.heat = clamp(this.heat + this.config.feintHeatCost, 0, this.config.maxHeat);
    this.overclock = this.heat;
    this.feintCooldown = this.phase === 2 ? this.config.feintCooldownP2 : this.config.feintCooldownP1;
    this.stats.feintsUsed++;
    this._endCurrentAttack('feint');
    this.state = BOSS_STATES.FEINT_RECOVERY;
    this.poseHint = 'feint_swivel';
    this.stateTime = 0;
    this.stateDuration = this.config.feintRecoverySec;
    this.vel.x *= 0.45;
    this.vel.z *= 0.45;
    this._emit(EVENTS.BOSS_ATTACK_FEINT, {
      attackId: prevId,
      pos: { ...this.pos },
      yaw: this.facingYaw,
    });
  }

  // ---------------------------------------------------------------------------
  // STATE MACHINE & CHAIR / SERAPH LOCOMOTION
  // ---------------------------------------------------------------------------

  _updateStateMachine(dt, input, moveWorld, toTarget, worldContext) {
    this.stateTime += dt;

    // Update live AttackContext every tick during any attack stage
    if (this.attackContext && this.currentAttack) {
      this.attackElapsed += dt;
      this.attackContext.dt = dt;
      this.attackContext.elapsed = this.attackElapsed;
      this.attackContext.stageElapsed = this.stateTime;
      this.attackContext.delayHeldSec = this.holdDelayElapsed;
      this.attackContext.target = worldContext.target || null;
      this.attackContext.aim = worldContext.targetPos || null; // where the opponent stands (read-only, to aim with)
      this.attackContext.input.isHeld = !this.holdReleaseRequested;
      this.attackContext.input.holdDuration = this.holdDelayElapsed;
      this.attackContext.input.justReleased = Boolean(input.justReleased);
      // moveX/moveZ are MAP directions (world x/z). steerX/steerY are what the player means with A/D and W/S,
      // seen from the camera behind the boss: right = +1, forward = +1. Turning right makes a yaw SMALLER.
      this.attackContext.input.moveX = moveWorld.x;
      this.attackContext.input.moveZ = moveWorld.z;
      const steerFwdX = toTarget.hasTarget ? toTarget.x : Math.sin(this.facingYaw);
      const steerFwdZ = toTarget.hasTarget ? toTarget.z : Math.cos(this.facingYaw);
      this.attackContext.input.steerX = moveWorld.z * steerFwdX - moveWorld.x * steerFwdZ;
      this.attackContext.input.steerY = moveWorld.x * steerFwdX + moveWorld.z * steerFwdZ;
      this.attackContext.input.aimYaw = this.facingYaw;
      if (this.activeAttack) {
        this.activeAttack.elapsed = this.attackElapsed;
        this.activeAttack.stageElapsed = this.stateTime;
        this.activeAttack.delayHeldSec = this.holdDelayElapsed;
        this.activeAttack.hitConnected = this.attackHasHit;
        this.activeAttack.stage =
          this.state === BOSS_STATES.ACTIVE || this.state === BOSS_STATES.GRAB_HOLD
            ? 'ACTIVE'
            : this.state === BOSS_STATES.RECOVERY
              ? 'RECOVERY'
              : 'WINDUP';
      }
    }

    switch (this.state) {
      case BOSS_STATES.IDLE:
      case BOSS_STATES.MOVE: {
        this._updateFreeLocomotion(dt, moveWorld, toTarget);
        const speed = Math.hypot(this.vel.x, this.vel.z);
        this.state = (moveWorld.mag > 0.1 || speed > 0.35) ? BOSS_STATES.MOVE : BOSS_STATES.IDLE;
        this.poseHint = this.state === BOSS_STATES.MOVE ? 'move' : 'idle';
        break;
      }

      case BOSS_STATES.PRE_COMMIT: {
        this._dampVelocity(dt, 6.5);
        this._trackTargetYaw(dt, toTarget, this.phase === 2 ? this.config.p2TurnRateWindup : this.config.p1TurnRateWindup);
        break;
      }

      case BOSS_STATES.WINDUP: {
        const progress = this.stateDuration > 0 ? this.stateTime / this.stateDuration : 1;
        const lockFrac = this.currentStepDef?.trackingLockFraction ?? 0.78;
        if (progress < lockFrac) {
          const baseRate = this.phase === 2 ? this.config.p2TurnRateWindup : this.config.p1TurnRateWindup;
          const mult = this.currentAttack?.trackingSpeedMult ?? 1.0;
          const rate = this.currentStepDef?.windupTrackRate ?? (baseRate * clamp(mult > 1 ? 1 : Math.max(0.5, mult * 2), 0.4, 1.4));
          this._trackTargetYaw(dt, toTarget, rate * (1 - progress * 0.4));
        }

        this._dampVelocity(dt, 5.5);
        this._invokeFirstPluginHook(this.currentAttack, ['onTick', 'onWindupTick'], this.attackContext, dt, progress);

        if (this.stateTime >= this.stateDuration) {
          const maxHold = this._getHoldMaxSec();
          if (maxHold > 0 && !this.holdReleaseRequested) {
            this.state = BOSS_STATES.WINDUP_HOLD;
            this.stateTime = 0;
            this.stateDuration = maxHold;
            this.holdDelayElapsed = 0;
            this._emit('boss:attack_hold_start', {
              serial: this.actionSerial,
              attackId: this.currentAttack.id,
              maxDelay: maxHold,
              telegraph: this.getActiveTelegraph(),
            });
          } else {
            this._enterActivePhase(worldContext);
          }
        }
        break;
      }

      case BOSS_STATES.WINDUP_HOLD: {
        const maxHold = Math.max(0.05, this._getHoldMaxSec());
        this.holdDelayElapsed += dt;
        const holdFrac = clamp(this.holdDelayElapsed / maxHold, 0, 1);
        const bonusMax = this.currentStepDef?.holdWindow?.bonusDamageMult ?? 1.25;
        this.holdDelayBonusMult = 1 + (Math.max(1, bonusMax) - 1) * holdFrac;

        const trackRate = this.currentStepDef?.holdWindow?.trackRateRad ?? (
          this.phase === 2 ? this.config.p2TurnRateHold : this.config.p1TurnRateHold
        );
        this._trackTargetYaw(dt, toTarget, trackRate);
        this._dampVelocity(dt, 7.5);

        if (this.currentStepDef?.suctionForce) {
          this.attackContext?.applyTargetForce?.(0, 0, 0);
          this._emit('boss:suction_tick', {
            origin: { ...this.pos },
            force: this.currentStepDef.suctionForce,
            radius: this.currentStepDef.suctionRadius || 11.0,
            dt,
          });
        }

        this._invokeFirstPluginHook(this.currentAttack, ['onTick', 'onHoldTick'], this.attackContext, dt, holdFrac);

        if (this.holdReleaseRequested || this.holdDelayElapsed >= maxHold) {
          this._releaseHoldIntoActive(worldContext);
        }
        break;
      }

      case BOSS_STATES.ACTIVE: {
        const progress = this.stateDuration > 0 ? clamp(this.stateTime / this.stateDuration, 0, 1) : 1;

        // Spec Sec 2: strict flankable turn-rate lock during active (0.35 rad/s P1 / 0.80 rad/s P2!)
        const activeTurnRate = this.phase === 2 ? this.config.p2TurnRateActiveRec : this.config.p1TurnRateActiveRec;
        if (this.currentAttack?.family === 'charge' && moveWorld.mag > 0.25) {
          const desiredYaw = vecToYaw(moveWorld.x, moveWorld.z, this.facingYaw);
          this.facingYaw = moveAngleToward(this.facingYaw, desiredYaw, 1.9 * dt);
        } else {
          this._trackTargetYaw(dt, toTarget, activeTurnRate);
        }

        const lunge = this.currentStepDef?.lungeSpeed || 0;
        if (lunge > 0) {
          const fwd = yawToForward(this.facingYaw);
          const speedScale = progress < 0.78 ? 1.0 : 0.35;
          this.vel.x = fwd.x * lunge * speedScale;
          this.vel.z = fwd.z * lunge * speedScale;
        } else {
          this._dampVelocity(dt, 5.2);
        }

        const spin = this.currentStepDef?.spinVel || 0;
        if (spin !== 0) {
          this.chairSpinVel = spin * (1 - progress * 0.45);
          this.chairYaw = wrapAngle(this.chairYaw + this.chairSpinVel * dt);
        } else {
          this.chairSpinVel *= Math.exp(-8 * dt);
        }

        this.pos.x += this.vel.x * dt;
        this.pos.z += this.vel.z * dt;

        this._invokeFirstPluginHook(this.currentAttack, ['onTick', 'onActiveTick'], this.attackContext, dt, progress);

        if (this.stateTime >= this.stateDuration) {
          this._enterRecoveryPhase();
        }
        break;
      }

      case BOSS_STATES.GRAB_HOLD: {
        this._dampVelocity(dt, 10.0);
        const progress = this.stateDuration > 0 ? clamp(this.stateTime / this.stateDuration, 0, 1) : 1;
        // The moment he hits the floor. The slam itself (damage, sound, shake) is reported once, by the engine, at the release.
        if (!this.grabSlamApplied && progress >= 0.985) {
          this.grabSlamApplied = true;
          this.pistonVel -= 6.5;
          this.triggerHitstop(this.config.hitstopGrab, 1.15);
        }
        if (this.stateTime >= this.stateDuration) {
          this.grabTargetId = null;
          this._enterRecoveryPhase(0.45);
        }
        break;
      }

      case BOSS_STATES.RECOVERY:
      case BOSS_STATES.FEINT_RECOVERY:
      case BOSS_STATES.TAUNT: {
        // Spec Sec 2: slow flankable turn rate in recovery (0.35 rad/s P1 / 0.80 rad/s P2)
        const recTurn = this.phase === 2 ? this.config.p2TurnRateActiveRec : this.config.p1TurnRateActiveRec;
        this._trackTargetYaw(dt, toTarget, recTurn);
        this._dampVelocity(dt, 6.2);
        this.pos.x += this.vel.x * dt;
        this.pos.z += this.vel.z * dt;
        this.chairSpinVel *= Math.exp(-9 * dt);
        this.hoverBonusY = Math.max(0, this.hoverBonusY - dt * 4.5);

        if (this.state === BOSS_STATES.RECOVERY && this.currentAttack) {
          this._invokePluginHook(this.currentAttack, 'onTick', this.attackContext);
        }

        if (this.stateTime >= this.stateDuration) {
          this._endCurrentAttack('completed');
          if (this.heat >= this.config.maxHeat) {
            this._enterThermalThrottle();
          } else {
            this.state = BOSS_STATES.IDLE;
            this.poseHint = 'idle';
            this.stateTime = 0;
            this.stateDuration = 0;
          }
        }
        break;
      }

      case BOSS_STATES.STAGGERED:
      case BOSS_STATES.THERMAL_THROTTLE: {
        this._dampVelocity(dt, 7.5);
        this.pos.x += this.vel.x * dt;
        this.pos.z += this.vel.z * dt;
        this.hoverBonusY = Math.max(0, this.hoverBonusY - dt * 5.0);

        if (this.state === BOSS_STATES.THERMAL_THROTTLE) {
          const targetHeat = this.config.thermalThrottleCoolTo;
          this.heat = Math.max(
            targetHeat,
            this.heat - ((this.config.maxHeat - targetHeat) / Math.max(0.2, this.stateDuration)) * dt
          );
          this.overclock = this.heat;
        }

        if (this.stateTime >= this.stateDuration) {
          const prev = this.state;
          if (prev === BOSS_STATES.STAGGERED) {
            this.poise = this.maxPoise;
          }
          this.state = BOSS_STATES.IDLE;
          this.poseHint = 'idle';
          this.stateTime = 0;
          this.stateDuration = 0;
          this._emit('boss:recovered', { prevState: prev });
        }
        break;
      }
    }
  }

  _updateFreeLocomotion(dt, moveWorld, toTarget) {
    if (this.phase === 1) {
      // PHASE 1: Heavy Executive Rolly Chair physics with directional speed asymmetry!
      // Fwd = 5.4 m/s, Strafe = 4.4 m/s, Backpedal = 3.2 m/s (anti-keep-away law!)
      const prevSpeed = Math.hypot(this.vel.x, this.vel.z);

      if (moveWorld.mag > 0.08) {
        const dotVel = prevSpeed > 0.1 ? (this.vel.x * moveWorld.x + this.vel.z * moveWorld.z) / prevSpeed : 0;
        if (prevSpeed < 0.7 || dotVel < -0.5) {
          this.vel.x += moveWorld.x * this.config.p1PushKickImpulse;
          this.vel.z += moveWorld.z * this.config.p1PushKickImpulse;
          this.kickPulse = 1.0;
        }
        this.vel.x += moveWorld.x * this.config.p1Accel * dt;
        this.vel.z += moveWorld.z * this.config.p1Accel * dt;
        this.lastMoveDir.x = moveWorld.x;
        this.lastMoveDir.z = moveWorld.z;
      }

      const speed = Math.hypot(this.vel.x, this.vel.z);
      if (speed > 1e-4) {
        const drag = moveWorld.mag > 0.08 ? this.config.p1CoastDrag * 0.45 : this.config.p1CoastDrag;
        const decay = Math.exp(-drag * dt);
        this.vel.x *= decay;
        this.vel.z *= decay;

        const chairRight = { x: Math.cos(this.chairYaw), z: -Math.sin(this.chairYaw) };
        const latSpeed = this.vel.x * chairRight.x + this.vel.z * chairRight.z;
        this.casterSlip = Math.abs(latSpeed);
        if (this.casterSlip > 0.2) {
          const scrub = 1 - Math.exp(-this.config.p1LateralGrip * dt);
          this.vel.x -= chairRight.x * latSpeed * scrub * 0.45;
          this.vel.z -= chairRight.z * latSpeed * scrub * 0.45;
        }

        const travelYaw = vecToYaw(this.vel.x, this.vel.z, this.chairYaw);
        this.chairYaw = moveAngleToward(this.chairYaw, travelYaw, this.config.p1ChairBaseAlignRate * dt);
      } else {
        this.casterSlip = 0;
      }

      // Compute directional max speed relative to boss facing / locked-on employee
      const newSpeed = Math.hypot(this.vel.x, this.vel.z);
      if (newSpeed > 1e-4) {
        const refDir = toTarget.hasTarget ? toTarget : yawToForward(this.facingYaw);
        const dotFwd = (this.vel.x * refDir.x + this.vel.z * refDir.z) / newSpeed;
        const maxSpd = dotFwd >= 0
          ? this.config.p1MaxSpeedStrafe + (this.config.p1MaxSpeedFwd - this.config.p1MaxSpeedStrafe) * dotFwd
          : this.config.p1MaxSpeedStrafe + (this.config.p1MaxSpeedBack - this.config.p1MaxSpeedStrafe) * (-dotFwd);
        if (newSpeed > maxSpd) {
          const s = maxSpd / newSpeed;
          this.vel.x *= s;
          this.vel.z *= s;
        }
        this.chairWheelSpin += Math.min(newSpeed, maxSpd) * dt / 0.038;
      }

      this.pos.x += this.vel.x * dt;
      this.pos.z += this.vel.z * dt;
      this.pos.y = 0;

      const prevYaw = this.facingYaw;
      if (toTarget.hasTarget) {
        this._trackTargetYaw(dt, toTarget, this.config.p1TurnRateNeutral);
      } else if (moveWorld.mag > 0.1) {
        this.facingYaw = moveAngleToward(this.facingYaw, vecToYaw(moveWorld.x, moveWorld.z, this.facingYaw), this.config.p1TurnRateNeutral * dt);
      }
      this.angularVel = wrapAngle(this.facingYaw - prevYaw) / dt;

      if (this.casterSlip >= this.config.p1SparkSlipThreshold) {
        this._emit('boss:caster_sparks', {
          pos: { ...this.pos },
          intensity: clamp((this.casterSlip - this.config.p1SparkSlipThreshold) / 3.0, 0.2, 1.0),
        });
      }
    } else {
      // PHASE 2: "Mercer, Overclocked Singularity" — 7.2 m/s Omnidirectional Seraph Hover Glide!
      if (moveWorld.mag > 0.08) {
        this.vel.x += moveWorld.x * this.config.p2Accel * dt;
        this.vel.z += moveWorld.z * this.config.p2Accel * dt;
      }
      const drag = moveWorld.mag > 0.08 ? this.config.p2Drag * 0.42 : this.config.p2Drag;
      const decay = Math.exp(-drag * dt);
      this.vel.x *= decay;
      this.vel.z *= decay;

      const speed = Math.hypot(this.vel.x, this.vel.z);
      if (speed > this.config.p2MaxSpeed) {
        const s = this.config.p2MaxSpeed / speed;
        this.vel.x *= s;
        this.vel.z *= s;
      }

      this.pos.x += this.vel.x * dt;
      this.pos.z += this.vel.z * dt;
      this.casterSlip = 0;

      const prevYaw = this.facingYaw;
      if (toTarget.hasTarget) {
        this._trackTargetYaw(dt, toTarget, this.config.p2TurnRateNeutral);
      } else if (moveWorld.mag > 0.1) {
        this.facingYaw = moveAngleToward(this.facingYaw, vecToYaw(moveWorld.x, moveWorld.z, this.facingYaw), this.config.p2TurnRateNeutral * dt);
      }
      this.angularVel = wrapAngle(this.facingYaw - prevYaw) / dt;
      this.chairYaw = this.facingYaw;
    }
  }

  _getHoldMaxSec() {
    if (!this.currentAttack) return 0;
    const step = this.currentStepDef || this.currentAttack;
    if (step.holdWindow && typeof step.holdWindow.maxSec === 'number') return step.holdWindow.maxSec;
    if (typeof step.holdMaxSec === 'number') return step.holdMaxSec;
    if (this.currentAttack.holdWindow && typeof this.currentAttack.holdWindow.maxSec === 'number') return this.currentAttack.holdWindow.maxSec;
    if (typeof this.currentAttack.holdMaxSec === 'number') return this.currentAttack.holdMaxSec;
    return 0;
  }

  _trackTargetYaw(dt, toTarget, turnRateRad) {
    if (!toTarget || !toTarget.hasTarget) return;
    this.facingYaw = moveAngleToward(this.facingYaw, toTarget.yaw, turnRateRad * dt);
  }

  _dampVelocity(dt, rate) {
    const decay = Math.exp(-rate * dt);
    this.vel.x *= decay;
    this.vel.z *= decay;
  }

  _releaseHoldIntoActive(worldContext) {
    this._emit('boss:attack_hold_release', {
      serial: this.actionSerial,
      attackId: this.currentAttack?.id,
      holdDelayElapsed: this.holdDelayElapsed,
      bonusMult: this.holdDelayBonusMult,
    });
    this._enterActivePhase(worldContext);
  }

  _enterActivePhase(worldContext) {
    const step = this.currentStepDef || this.currentAttack;
    const cadence = this.getCadenceMult();
    this.state = BOSS_STATES.ACTIVE;
    this.stateTime = 0;
    this.stateDuration = Math.max(0.08, (step?.activeSec ?? step?.active ?? 0.20) / cadence);
    this.pistonVel -= 2.4;

    if (this.phase === 2) {
      this._recordAfterimage({ ...this.pos }, this.facingYaw);
    }

    const baseDmg = step?.damage ?? this.currentAttack?.hitboxes?.[0]?.damage ?? 85;
    const damage = Math.round(baseDmg * this.holdDelayBonusMult);
    const activePayload = {
      serial: this.actionSerial,
      attackId: this.currentAttack?.id,
      name: this.currentAttack?.name,
      slot: this.currentSlot,
      phase: this.phase,
      family: this.currentAttack?.family || this.currentAttack?.category,
      comboStep: this.comboStep,
      damage,
      poiseDamage: Math.round((step?.poiseDamage ?? 32) * this.holdDelayBonusMult),
      staminaDamage: Math.round((step?.staminaDamage ?? 30) * this.holdDelayBonusMult),
      range: step?.maxRange ?? step?.range ?? this.currentAttack?.maxRange ?? 4.5,
      radius: step?.radius ?? 3.5,
      arcRad: step?.arcRad ?? Math.PI,
      unblockable: Boolean(step?.isUnblockable || step?.unblockable || this.currentAttack?.isUnblockable || this.currentAttack?.isGrab),
      unparryable: Boolean(step?.unparryable || this.currentAttack?.unparryable || this.currentAttack?.isGrab),
      guardBreak: Boolean(step?.guardBreak || this.currentAttack?.guardBreak),
      shattersFlask: Boolean(step?.shattersFlask || this.currentAttack?.shattersFlask),
      roomDestruction: step?.roomDestruction ?? this.currentAttack?.roomDestruction ?? 0,
      holdDelayElapsed: this.holdDelayElapsed,
      origin: { ...this.pos },
      yaw: this.facingYaw,
      dir: yawToForward(this.facingYaw),
      duration: this.stateDuration,
      tags: this.currentAttack?.tags || [],
    };

    if (activePayload.roomDestruction >= 0.4) {
      this.stats.roomDestructionEvents++;
    }

    this._invokeFirstPluginHook(this.currentAttack, ['onActive', 'onActiveStart'], this.attackContext, activePayload, worldContext);
    this._emit(EVENTS.BOSS_ATTACK_ACTIVE, activePayload);
  }

  _enterRecoveryPhase(overrideDuration = null) {
    const step = this.currentStepDef || this.currentAttack;
    const cadence = this.getCadenceMult();
    this.state = BOSS_STATES.RECOVERY;
    this.stateTime = 0;
    this.stateDuration = overrideDuration ?? Math.max(0.18, (step?.recoverySec ?? step?.recovery ?? 0.62) / cadence);
    this.comboWindowTimer = this.stateDuration;
    // Clear activeAttack on recovery entry so fair @51 Employee AI sees boss is open to heal/punish!
    this.recoveryAttack = this.activeAttack;
    if (this.recoveryAttack) this.recoveryAttack.stage = 'RECOVERY';
    this.activeAttack = null;
    this._invokeFirstPluginHook(this.currentAttack, ['onRecovery', 'onRecoveryStart'], this.attackContext);
    this._emit(EVENTS.BOSS_ATTACK_RECOVERY, {
      serial: this.actionSerial,
      attackId: this.currentAttack?.id,
      slot: this.currentSlot,
      phase: this.phase,
      recoverySec: this.stateDuration,
      hadHit: this.attackHasHit,
    });
  }

  /** The run is over: no attack goes on, he stands easy. */
  standDown(reason = 'victory') {
    this._endCurrentAttack(reason);
    this.preCommit = null;
    this.inputBuffer = null;
    this.state = BOSS_STATES.IDLE;
    this.poseHint = 'idle';
    this.stateTime = 0;
    this.stateDuration = 0;
    this.chairSpinVel = 0;
    this.tiltPitch = 0;
    this.tiltRoll = 0;
    this.pistonCompression = 0;
    this.pistonVel = 0;
    this.hoverBonusY = 0;
    this._syncFlatFields();
  }

  _endCurrentAttack(reason) {
    if (this.currentAttack) {
      this._invokePluginHook(this.currentAttack, 'onEnd', this.attackContext, reason);
    }
    this.currentAttack = null;
    this.currentStepDef = null;
    this.currentSlot = null;
    this.activeAttack = null;
    this.recoveryAttack = null;
    this.comboStep = 0;
    this.activeRawButton = null;
    this.holdDelayElapsed = 0;
    this.holdDelayBonusMult = 1.0;
    this.attackContext = null;
  }

  _enterStagger(reason) {
    this._endCurrentAttack(reason);
    this.preCommit = null;
    this.inputBuffer = null;
    this.grabTargetId = null;
    this.state = BOSS_STATES.STAGGERED;
    this.poseHint = 'staggered';
    this.stateTime = 0;
    this.stateDuration = this.phase === 2 ? this.config.staggerDurationP2 : this.config.staggerDurationP1;
    this.stats.poiseBreaksSuffered++;
    this.pistonVel -= 5.0;
    this.triggerHitstop(this.config.hitstopHeavy, 1.05);
    this._emit(EVENTS.BOSS_STAGGERED, {
      reason,
      duration: this.stateDuration,
      pos: { ...this.pos },
    });
  }

  _enterThermalThrottle() {
    this.state = BOSS_STATES.THERMAL_THROTTLE;
    this.poseHint = 'thermal_throttle';
    this.stateTime = 0;
    this.stateDuration = this.config.thermalThrottleDurationSec;
    this.stats.thermalThrottles++;
    this._emit('boss:thermal_throttle', {
      duration: this.stateDuration,
      pos: { ...this.pos },
    });
  }

  _updateResources(dt, moveWorld) {
    // Poise regeneration
    if (this.poiseRegenCooldown > 0) {
      this.poiseRegenCooldown = Math.max(0, this.poiseRegenCooldown - dt);
    } else if (this.poise < this.maxPoise && this.state !== BOSS_STATES.STAGGERED) {
      const rate = this.phase === 2 ? this.config.poiseRegenRateP2 : this.config.poiseRegenRateP1;
      this.poise = Math.min(this.maxPoise, this.poise + rate * dt);
    }

    // Thermal heat passive cooling
    if (this.heatCoolCooldown > 0) {
      this.heatCoolCooldown = Math.max(0, this.heatCoolCooldown - dt);
    } else if (this.heat > 0 && this.state !== BOSS_STATES.THERMAL_THROTTLE) {
      const attacking =
        this.state === BOSS_STATES.WINDUP ||
        this.state === BOSS_STATES.WINDUP_HOLD ||
        this.state === BOSS_STATES.ACTIVE;
      const idleRate = this.phase === 2 ? this.config.heatCoolIdleP2 : this.config.heatCoolIdleP1;
      const rate = attacking
        ? this.config.heatCoolAttackPerSec
        : moveWorld.mag > 0.1
          ? idleRate * this.config.heatCoolMoveMult
          : idleRate;
      this.heat = Math.max(0, this.heat - rate * dt);
      this.overclock = this.heat;
    }
  }

  _updateVisualSprings(dt) {
    const fwd = yawToForward(this.facingYaw);
    const right = { x: Math.cos(this.facingYaw), z: -Math.sin(this.facingYaw) };
    const localVelFwd = this.vel.x * fwd.x + this.vel.z * fwd.z;
    const localVelRight = this.vel.x * right.x + this.vel.z * right.z;

    if (this.phase === 1) {
      const maxSpeed = this.config.p1MaxSpeedFwd || 5.4;
      const targetPitch = clamp((localVelFwd / maxSpeed) * this.config.p1MaxTiltRad * 0.75, -this.config.p1MaxTiltRad, this.config.p1MaxTiltRad);
      const targetRoll = clamp((-localVelRight / maxSpeed) * this.config.p1MaxTiltRad, -this.config.p1MaxTiltRad, this.config.p1MaxTiltRad);
      const blend = 1 - Math.exp(-10 * dt);
      this.tiltPitch += (targetPitch - this.tiltPitch) * blend;
      this.tiltRoll += (targetRoll - this.tiltRoll) * blend;

      const rawLag = wrapAngle(this.facingYaw - this.chairYaw);
      this.swivelLag = clamp(rawLag, -this.config.p1MaxSwivelLagRad, this.config.p1MaxSwivelLagRad);

      const accel = -120 * this.pistonCompression - 14 * this.pistonVel;
      this.pistonVel += accel * dt;
      this.pistonCompression = clamp(this.pistonCompression + this.pistonVel * dt, -0.15, 0.25);
      this.hoverY = 0;
      this.bankRoll = 0;
      this.bankPitch = 0;
    } else {
      const maxSpeed = this.config.p2MaxSpeed || 7.2;
      const targetBankRoll = clamp((-localVelRight / maxSpeed) * this.config.p2MaxBankRad, -this.config.p2MaxBankRad, this.config.p2MaxBankRad);
      const targetBankPitch = clamp((localVelFwd / maxSpeed) * this.config.p2MaxBankRad * 0.6, -this.config.p2MaxBankRad, this.config.p2MaxBankRad);
      const blend = 1 - Math.exp(-8 * dt);
      this.bankRoll += (targetBankRoll - this.bankRoll) * blend;
      this.bankPitch += (targetBankPitch - this.bankPitch) * blend;
      this.tiltPitch = this.bankPitch;
      this.tiltRoll = this.bankRoll;
      this.swivelLag = 0;

      const bob = Math.sin(this.simTime * this.config.p2HoverBobFreq) * this.config.p2HoverBobAmp;
      const targetHover = this.config.p2HoverBaseY + this.hoverBonusY + bob;
      this.hoverY += (targetHover - this.hoverY) * (1 - Math.exp(-9 * dt));
      this.pos.y = this.hoverY;
    }
  }

  _clampToArena(x, z) {
    const rLimit = this.config.arenaWallRadius - (this.phase === 2 ? this.config.bossRadiusP2 : this.config.bossRadiusP1);
    const distSq = x * x + z * z;
    if (distSq > rLimit * rLimit) {
      const dist = Math.sqrt(distSq);
      return { x: (x / dist) * rLimit, z: (z / dist) * rLimit, hitWall: true };
    }
    return { x, z, hitWall: false };
  }

  _enforceArenaBounds() {
    const res = this._clampToArena(this.pos.x, this.pos.z);
    if (res.hitWall) {
      this.pos.x = res.x;
      this.pos.z = res.z;
      const dist = Math.hypot(this.pos.x, this.pos.z) || 1;
      const nx = this.pos.x / dist;
      const nz = this.pos.z / dist;
      const outward = this.vel.x * nx + this.vel.z * nz;
      if (outward > 0) {
        this.vel.x -= nx * outward;
        this.vel.z -= nz * outward;
      }
    }
  }

  _registerHazard(hazard) {
    if (!hazard) return null;
    const id = hazard.id || `haz_${this.actionSerial}_${this.persistentInstances.length}`;
    const inst = { id, age: 0, duration: hazard.duration ?? 3.0, ...hazard };
    this.persistentInstances.push(inst);
    this._emit(EVENTS.HAZARD_SPAWN, inst);
    return id;
  }

  _updatePersistentInstances(dt, worldContext) {
    for (let i = this.persistentInstances.length - 1; i >= 0; i--) {
      const inst = this.persistentInstances[i];
      inst.age += dt;
      if (typeof inst.onTick === 'function') {
        try { inst.onTick(inst, dt, this, worldContext); } catch (_err) {}
      }
      if (inst.age >= inst.duration || inst.expired) {
        if (typeof inst.onExpire === 'function') {
          try { inst.onExpire(inst, this, worldContext); } catch (_err) {}
        }
        this._emit(EVENTS.HAZARD_EXPIRE, { id: inst.id });
        this.persistentInstances.splice(i, 1);
      }
    }
  }

  _recordAfterimage(pos, yaw) {
    this.frameGenTrails.push({
      pos: { x: pos.x, y: pos.y, z: pos.z },
      yaw,
      age: 0,
      lifetime: 0.42,
      attackId: this.currentAttack?.id || null,
    });
    if (this.frameGenTrails.length > 6) this.frameGenTrails.shift();
  }

  _invokeFirstPluginHook(def, hookNames, ...args) {
    if (!def) return false;
    for (const hookName of hookNames) {
      const owner = typeof def[hookName] === 'function'
        ? def
        : (def.sim && typeof def.sim[hookName] === 'function' ? def.sim : null);
      if (owner) {
        try {
          owner[hookName].apply(owner, args);
        } catch (err) {
          this._emit('boss:plugin_error', { attackId: def.id, hookName, message: String(err?.message || err) });
        }
        return true;
      }
    }
    return false;
  }

  _invokePluginHook(def, hookName, ...args) {
    if (!def) return;
    const owner = typeof def[hookName] === 'function' ? def : (def.sim && typeof def.sim[hookName] === 'function' ? def.sim : null);
    if (!owner) return;
    try {
      owner[hookName].apply(owner, args);
    } catch (err) {
      this._emit('boss:plugin_error', { attackId: def.id, hookName, message: String(err?.message || err) });
    }
  }

  _emit(type, payload) {
    const evt = { type, time: this.simTime, ...payload };
    this._tickEvents.push(evt);
    if (this.eventBus && typeof this.eventBus.emit === 'function') {
      try { this.eventBus.emit(type, evt); } catch (_err) {}
    }
  }

  _syncFlatFields() {
    this.x = this.pos.x;
    this.y = this.pos.y;
    this.z = this.pos.z;
    this.vx = this.vel.x;
    this.vy = this.vel.y;
    this.vz = this.vel.z;
    this.yaw = this.facingYaw;
    this.tiltX = this.tiltPitch;
    this.tiltZ = this.tiltRoll;
    this.overclock = this.heat;
    this.isRecovering = this.isOpen();
    this.recoveryRemaining = this.isRecovering ? Math.max(0, this.stateDuration - this.stateTime) : 0;
    this.actionState = mapToContractActionState(this.state);
  }

  // ---------------------------------------------------------------------------
  // FAIR AI TELEGRAPH, SNAPSHOT & QA TELEMETRY
  // ---------------------------------------------------------------------------

  /**
   * Fair human-visible telegraph object read by @51 Employee AI (ZERO input reading!).
   * Also flags `isReleaseGlint` during the final 0.10s specular flash per @6 spec!
   */
  getActiveTelegraph() {
    if (
      !this.currentAttack ||
      (this.state !== BOSS_STATES.WINDUP &&
        this.state !== BOSS_STATES.WINDUP_HOLD &&
        this.state !== BOSS_STATES.ACTIVE)
    ) {
      return null;
    }

    const step = this.currentStepDef || this.currentAttack;
    const remainingWindup = this.state === BOSS_STATES.WINDUP
      ? Math.max(0, this.stateDuration - this.stateTime)
      : 0;
    const isUnblockable = Boolean(step?.isUnblockable || step?.unblockable || this.currentAttack.isUnblockable || this.currentAttack.isGrab);
    const isDelayable = this._getHoldMaxSec() > 0;

    return {
      serial: this.actionSerial,
      attackId: this.currentAttack.id,
      name: this.currentAttack.name,
      slot: this.currentSlot,
      family: this.currentAttack.family || this.currentAttack.category || 'melee',
      tags: this.currentAttack.tags || [],
      phase: this.state,
      comboStep: this.comboStep,
      elapsed: this.stateTime,
      duration: this.stateDuration,
      expectedImpactIn: remainingWindup,
      isReleaseGlint: this.state === BOSS_STATES.WINDUP && remainingWindup <= 0.10 && remainingWindup > 0,
      isHoldingDelay: this.state === BOSS_STATES.WINDUP_HOLD,
      holdDelayElapsed: this.holdDelayElapsed,
      isDelayable,
      isUnblockable,
      isUnparryable: Boolean(step?.unparryable || this.currentAttack.unparryable || isUnblockable),
      isGuardBreak: Boolean(step?.guardBreak || this.currentAttack.guardBreak),
      telegraphColor: isUnblockable ? '#ff2a4b' : isDelayable ? '#ffbb33' : '#4cff1a',
      range: step?.maxRange ?? step?.range ?? this.currentAttack.maxRange ?? 4.5,
      radius: step?.radius ?? 3.2,
      arcRad: step?.arcRad ?? Math.PI,
      origin: { x: this.pos.x, y: this.pos.y, z: this.pos.z },
      yaw: this.facingYaw,
      dir: yawToForward(this.facingYaw),
    };
  }

  /** Full read-only snapshot for Renderer (@20-@23), HUD (@24), Camera (@14), AI (@51). */
  getSnapshot() {
    const speed = Math.hypot(this.vel.x, this.vel.z);
    const stateProgress = this.stateDuration > 0 ? clamp(this.stateTime / this.stateDuration, 0, 1) : 0;

    return {
      // Flat BossState fields (@11 contract parity)
      x: this.pos.x,
      y: this.pos.y,
      z: this.pos.z,
      vx: this.vel.x,
      vy: this.vel.y,
      vz: this.vel.z,
      yaw: this.facingYaw,
      angularVel: this.angularVel,
      chairWheelSpin: this.chairWheelSpin,
      tiltX: this.tiltPitch,
      tiltZ: this.tiltRoll,

      // Structured Kinematics (@20-@23 rigs)
      pos: { x: this.pos.x, y: this.pos.y, z: this.pos.z },
      vel: { x: this.vel.x, y: this.vel.y, z: this.vel.z },
      speed,
      facingYaw: this.facingYaw,
      chairYaw: this.chairYaw,
      chairSpinVel: this.chairSpinVel,
      swivelLag: this.swivelLag,
      moveInputLocal: { x: this.moveInputLocal.x, z: this.moveInputLocal.z },
      tiltPitch: this.tiltPitch,
      tiltRoll: this.tiltRoll,
      pistonCompression: this.pistonCompression,
      casterSlip: this.casterSlip,
      kickPulse: this.kickPulse,
      hoverY: this.hoverY,
      bankRoll: this.bankRoll,
      bankPitch: this.bankPitch,
      radius: this.phase === 2 ? this.config.bossRadiusP2 : this.config.bossRadiusP1,

      // Vitals & Phase
      phase: this.phase,
      hp: this.hp,
      maxHp: this.maxHp,
      hpRatio: this.maxHp > 0 ? this.hp / this.maxHp : 0,
      phase2Threshold: this.config.phase2Threshold,
      phase2Triggered: this.phase2Triggered,
      chairShattered: this.chairShattered,
      poise: this.poise,
      maxPoise: this.maxPoise,
      poiseRatio: this.maxPoise > 0 ? this.poise / this.maxPoise : 0,
      heat: this.heat,
      maxHeat: this.config.maxHeat,
      heatRatio: this.heat / this.config.maxHeat,
      overclock: this.heat,
      overclockThreshold: this.config.overclockThreshold,
      isOverclocked: this.isOverclocked(),
      isThermalThrottled: this.state === BOSS_STATES.THERMAL_THROTTLE,
      thermalThrottled: this.state === BOSS_STATES.THERMAL_THROTTLE,
      ultCharge: this.ultCharge,
      maxUltCharge: this.config.maxUltCharge,
      ultReady: !this.cooldowns[this.resolveAttack(ATTACK_SLOTS.SLOT6_HOLD)?.id || 'ult'],
      invincible: this.invincible,
      invulnerable: this.invulnerable,

      // Action & Animation State
      state: this.state,
      actionState: this.actionState,
      poseHint: this.poseHint,
      activeAttack: this.activeAttack,
      varietyChain: this.varietyChain,
      keynoteHypeTier: this.getKeynoteHypeTier(),
      tauntCooldown: this.tauntCooldown,
      stateTime: this.stateTime,
      stateDuration: this.stateDuration,
      stateProgress,
      isOpen: this.isOpen(),
      isRecovering: this.isOpen(),
      recoveryRemaining: this.isOpen() ? Math.max(0, this.stateDuration - this.stateTime) : 0,
      isAttacking:
        this.state === BOSS_STATES.WINDUP ||
        this.state === BOSS_STATES.WINDUP_HOLD ||
        this.state === BOSS_STATES.ACTIVE ||
        this.state === BOSS_STATES.GRAB_HOLD,
      attackId: this.currentAttack?.id || null,
      attackName: this.currentAttack?.name || null,
      attackSlot: this.currentSlot,
      attackAnim: this.currentStepDef?.animId || this.currentAttack?.animId || this.poseHint,
      comboStep: this.comboStep,
      holdDelayElapsed: this.holdDelayElapsed,
      holdDelayBonusMult: this.holdDelayBonusMult,
      isHoldingDelay: this.state === BOSS_STATES.WINDUP_HOLD,
      feintCooldown: this.feintCooldown,
      canFeintNow:
        this.feintCooldown <= 0 &&
        this.currentAttack?.canFeint !== false &&
        (this.state === BOSS_STATES.WINDUP_HOLD ||
          (this.state === BOSS_STATES.WINDUP && this.stateDuration > 0 && this.stateTime / this.stateDuration < this.config.feintMaxWindupRatio)),
      phaseShiftProgress: this.state === BOSS_STATES.PHASE_SHIFT ? stateProgress : (this.phase === 2 ? 1 : 0),
      cinematicPose: this.cinematicPose,

      // Feedback & Visual Hooks
      hitstopTimer: this.hitstopTimer,
      hitstopIntensity: this.hitstopIntensity,
      damageFlash: this.damageFlash,
      flinchTimer: this.flinchTimer,
      flinchDir: { x: this.flinchDir.x, z: this.flinchDir.z },
      overheatGlow: clamp((this.heat - 45) / 55, 0, 1),
      poiseBreak: this.state === BOSS_STATES.STAGGERED,
      grabTargetId: this.grabTargetId,
      lastHitReason: this.lastHitReason,
      lastHitTime: this.lastHitTime,

      // Fair AI Telegraph, Cooldowns, Trails, Persistent Hazards & Tick Events
      activeTelegraph: this.getActiveTelegraph(),
      cooldowns: { ...this.cooldowns },
      attackCooldowns: { ...this.cooldowns },
      recentAttackIds: this.recentAttackIds.slice(),
      frameGenTrails: this.frameGenTrails.slice(),
      activeHazardCount: this.persistentInstances.length,
      stats: { ...this.stats },
      tickEvents: this._tickEvents.slice(),
    };
  }

  /** Compact telemetry shape matching notes/ARCHITECTURE.md Section 7 window.__QA__.boss */
  getQATelemetry() {
    return {
      hp: Math.round(this.hp),
      maxHp: this.maxHp,
      poise: Math.round(this.poise),
      maxPoise: this.maxPoise,
      heat: Math.round(this.heat),
      ultCharge: Math.round(this.ultCharge),
      x: Number(this.pos.x.toFixed(2)),
      y: Number(this.pos.y.toFixed(2)),
      z: Number(this.pos.z.toFixed(2)),
      yaw: Number(this.facingYaw.toFixed(3)),
      phase: this.phase,
      state: this.state,
      currentAttack: this.currentAttack?.id || null,
      invincible: this.invincible,
    };
  }
}

export function createBossController(options) {
  return new BossController(options);
}

export default BossController;
