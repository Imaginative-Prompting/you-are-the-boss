/**
 * Canonical game constants, world conventions, state enums, and mutable combat defaults.
 * PURE JS — ZERO Three.js, ZERO DOM imports (must run headlessly in Node.js).
 *
 * WORLD CONVENTIONS (Studio-wide lock):
 * - Units: 1 unit = 1 meter
 * - Up axis: +Y (floor at y = 0, P1 ceiling at y = 14)
 * - Character/Entity local forward: +Z (yaw = 0 faces +Z; forward vector = [sin(yaw), 0, cos(yaw)])
 * - Right-handed coordinate system (standard Three.js)
 * - Fixed simulation timestep: 60 Hz (FIXED_DT = 1/60)
 */

export const SIM_HZ = 60;
export const FIXED_DT = 1 / SIM_HZ;
export const MAX_FRAME_DT = 0.05; // clamp tab-switch spikes

export const WORLD = Object.freeze({
  ARENA_RADIUS: 18.0,          // Playable circular marble combat floor radius (meters)
  ARENA_WALL_RADIUS: 17.6,     // Hard physics clamp for characters (meters)
  PERIMETER_OUTER_RADIUS: 24.0,// Destructible corners & skyline glass ring
  COMBAT_CLEAR_RADIUS: 12.0,   // Center open combat ring free of static obstacles
  CEILING_HEIGHT: 14.0,        // Retractable skylight height in Phase 1
  FLOOR_Y: 0.0,
  // Spawn & landmark anchors (meters — locked to notes/ARCHITECTURE.md)
  BOSS_SPAWN: Object.freeze({ x: 0, y: 0, z: -6.0, yaw: 0 }),             // North Exec Desk facing South (+Z)
  EMPLOYEE_SPAWN: Object.freeze({ x: -17.5, y: 0, z: 0, yaw: Math.PI / 2 }), // Glass Elevator (West) entering East
  EMPLOYEE_DUEL_START: Object.freeze({ x: 0, y: 0, z: 8.0, yaw: Math.PI }),  // Facing Boss after entrance
  // Zone centers for arena corners/landmarks
  ZONES: Object.freeze({
    EXEC_DESK: Object.freeze({ x: 0, y: 0, z: -19.0 }),      // North (-Z)
    KITCHEN_OVEN: Object.freeze({ x: 19.0, y: 0, z: 0 }),    // East (+X)
    ELEVATOR: Object.freeze({ x: -17.5, y: 0, z: 0 }),       // West (-X)
    BOARDROOM: Object.freeze({ x: 0, y: 0, z: 19.0 }),       // South (+Z)
    CEILING_GANTRY: Object.freeze({ x: 0, y: 14.0, z: 0 }),  // Overhead
  }),
  // Entity dimensions (meters)
  BOSS_P1_HEIGHT: 1.85,
  BOSS_P1_RADIUS: 0.95,
  BOSS_P2_HEIGHT: 2.8,
  BOSS_P2_HOVER_Y: 0.45,
  BOSS_P2_RADIUS: 1.15,
  EMPLOYEE_HEIGHT: 1.75,
  EMPLOYEE_RADIUS: 0.48,
});

/** Top-level game state machine */
export const GAME_STATE = Object.freeze({
  BOOT: 'BOOT',
  MENU: 'MENU',
  CINEMATIC_OPENING: 'CINEMATIC_OPENING',
  EMPLOYEE_ENTRANCE: 'EMPLOYEE_ENTRANCE',
  FIGHTING: 'FIGHTING',
  CINEMATIC_PHASE2: 'CINEMATIC_PHASE2',
  EMPLOYEE_FINISHER: 'EMPLOYEE_FINISHER',
  CINEMATIC_VICTORY: 'CINEMATIC_VICTORY',
  CINEMATIC_DEFEAT: 'CINEMATIC_DEFEAT',
  PAUSED: 'PAUSED',
});

export const BOSS_PHASE = Object.freeze({
  PHASE_1: 1, // Jett Mercer on Executive Rolly Chair
  PHASE_2: 2, // Mercer, Overclocked Singularity (6-winged Silicon Seraph)
});

/** Boss action/locomotion sub-states */
export const BOSS_ACTION_STATE = Object.freeze({
  IDLE: 'IDLE',
  ROLLING: 'ROLLING',
  WINDUP: 'WINDUP',
  ACTIVE: 'ACTIVE',
  RECOVERY: 'RECOVERY',
  GRAB_HOLD: 'GRAB_HOLD',
  FEINT_SWIVEL: 'FEINT_SWIVEL',
  STAGGERED: 'STAGGERED',
  TRANSFORMING: 'TRANSFORMING',
  DEAD: 'DEAD',
});

/** Employee soulslike player states */
export const EMP_ACTION_STATE = Object.freeze({
  ENTERING: 'ENTERING',
  IDLE: 'IDLE',
  STRAFE: 'STRAFE',
  SPRINT: 'SPRINT',
  DODGE_ROLL: 'DODGE_ROLL',
  BLOCKING: 'BLOCKING',
  PARRY_WINDOW: 'PARRY_WINDOW',
  ATTACK_WINDUP: 'ATTACK_WINDUP',
  ATTACK_ACTIVE: 'ATTACK_ACTIVE',
  ATTACK_RECOVERY: 'ATTACK_RECOVERY',
  HEAL_RETREAT: 'HEAL_RETREAT',
  HEALING: 'HEALING',
  EXHAUSTED: 'EXHAUSTED',
  GRABBED: 'GRABBED',
  HITSTUN: 'HITSTUN',
  GUARD_BROKEN: 'GUARD_BROKEN',
  DEAD: 'DEAD',
});

/**
 * Canonical 6x2 Tap/Hold Attack Slots per phase — LOCKED to notes/combat-controls-charter.md (@1/@3/@13/@25/@38).
 * Canonical enum values are UPPER_CASE: STRIKE_TAP .. OVERCLOCK_HOLD.
 * All legacy/charter aliases normalize cleanly via normalizeSlotId()!
 */
export const ATTACK_SLOTS = Object.freeze({
  STRIKE_TAP: 'STRIKE_TAP',         // LMB / RB (alt 1) Tap: P1-09 Flat-Org Combo | P2-01 Frame-Gen Combo
  STRIKE_HOLD: 'STRIKE_HOLD',       // LMB / RB (alt 1) Hold: P1-02 Chair Cleave | P2-03 Six-Wing Maelstrom
  SLAM_TAP: 'SLAM_TAP',             // RMB / RT (alt 2) Tap: P1-01 Oven Pull | P2-04 Wafer Cross-Judgment
  SLAM_HOLD: 'SLAM_HOLD',           // RMB / RT (alt 2) Hold: P1-04 Hockey-Stick | P2-09 Thermal Floor
  KEYNOTE_TAP: 'KEYNOTE_TAP',       // Q / X (alt 3) Tap: P1-03 Wafer Discus | P2-08 Prism-Core Halos
  KEYNOTE_HOLD: 'KEYNOTE_HOLD',     // Q / X (alt 3) Hold: P1-10 Laser Sweep | P2-02 Prism Cataclysm
  DEPLOY_TAP: 'DEPLOY_TAP',         // E / Y (alt 4) Tap: P1-08 Coolant Spill | P2-07 Monolith Prison
  DEPLOY_HOLD: 'DEPLOY_HOLD',       // E / Y (alt 4) Hold: P1-11 Server Rack Drop | P2-11 Stock Sky-Beam
  EXEC_TAP: 'EXEC_TAP',             // F|Shift / B (alt 5) Tap: P1-06 Pink-Slip Grab | P2-06 Singularity Grab
  EXEC_HOLD: 'EXEC_HOLD',           // F|Shift / B (alt 5) Hold: P1-07 Caster Drift | P2-10 Bandwidth Blink
  OVERCLOCK_TAP: 'OVERCLOCK_TAP',   // R / LB (alt 6) Tap: P1-05 Buy-More Barrage | P2-05 Matrix Meteor
  OVERCLOCK_HOLD: 'OVERCLOCK_HOLD', // R / LB (alt 6) Hold: P1-12 Floor Quake | P2-12 Sovereign Supernova

  // Alias properties (resolve directly to canonical UPPER_CASE strings)
  SLOT1_TAP: 'STRIKE_TAP',
  SLOT1_HOLD: 'STRIKE_HOLD',
  SLOT2_TAP: 'SLAM_TAP',
  SLOT2_HOLD: 'SLAM_HOLD',
  SLOT3_TAP: 'KEYNOTE_TAP',
  SLOT3_HOLD: 'KEYNOTE_HOLD',
  SLOT4_TAP: 'DEPLOY_TAP',
  SLOT4_HOLD: 'DEPLOY_HOLD',
  SLOT5_TAP: 'EXEC_TAP',
  SLOT5_HOLD: 'EXEC_HOLD',
  SLOT6_TAP: 'OVERCLOCK_TAP',
  SLOT6_HOLD: 'OVERCLOCK_HOLD',
  LIGHT_TAP: 'STRIKE_TAP',
  LIGHT_HOLD: 'STRIKE_HOLD',
  HEAVY_TAP: 'SLAM_TAP',
  HEAVY_FORWARD: 'SLAM_HOLD',
  RANGED_TAP: 'KEYNOTE_TAP',
  RANGED_HOLD: 'KEYNOTE_HOLD',
  AREA_HOLD: 'DEPLOY_TAP',
  HEAVY_HOLD: 'DEPLOY_HOLD',
  GRAB: 'EXEC_TAP',
  LIGHT_FORWARD: 'EXEC_HOLD',
  AREA_TAP: 'OVERCLOCK_TAP',
  ULTIMATE: 'OVERCLOCK_HOLD',
});

export const CANONICAL_ATTACK_SLOTS = Object.freeze([
  ATTACK_SLOTS.STRIKE_TAP,
  ATTACK_SLOTS.STRIKE_HOLD,
  ATTACK_SLOTS.SLAM_TAP,
  ATTACK_SLOTS.SLAM_HOLD,
  ATTACK_SLOTS.KEYNOTE_TAP,
  ATTACK_SLOTS.KEYNOTE_HOLD,
  ATTACK_SLOTS.DEPLOY_TAP,
  ATTACK_SLOTS.DEPLOY_HOLD,
  ATTACK_SLOTS.EXEC_TAP,
  ATTACK_SLOTS.EXEC_HOLD,
  ATTACK_SLOTS.OVERCLOCK_TAP,
  ATTACK_SLOTS.OVERCLOCK_HOLD,
]);

/** Map ANY slot spelling (6x2 canonical, slot1..slot6, legacy charter/plugin names) -> canonical UPPER_CASE ATTACK_SLOTS value. */
export const SLOT_ALIASES = Object.freeze({
  // Canonical UPPER_CASE
  STRIKE_TAP: 'STRIKE_TAP', STRIKE_HOLD: 'STRIKE_HOLD',
  SLAM_TAP: 'SLAM_TAP', SLAM_HOLD: 'SLAM_HOLD',
  KEYNOTE_TAP: 'KEYNOTE_TAP', KEYNOTE_HOLD: 'KEYNOTE_HOLD',
  DEPLOY_TAP: 'DEPLOY_TAP', DEPLOY_HOLD: 'DEPLOY_HOLD',
  EXEC_TAP: 'EXEC_TAP', EXEC_HOLD: 'EXEC_HOLD',
  OVERCLOCK_TAP: 'OVERCLOCK_TAP', OVERCLOCK_HOLD: 'OVERCLOCK_HOLD',
  // Lowercase canonical & slot1..slot6
  strike_tap: 'STRIKE_TAP', slot1_tap: 'STRIKE_TAP', light_tap: 'STRIKE_TAP',
  strike_hold: 'STRIKE_HOLD', slot1_hold: 'STRIKE_HOLD', light_hold: 'STRIKE_HOLD',
  slam_tap: 'SLAM_TAP', slot2_tap: 'SLAM_TAP', heavy_tap: 'SLAM_TAP',
  slam_hold: 'SLAM_HOLD', slot2_hold: 'SLAM_HOLD', heavy_fwd: 'SLAM_HOLD', heavy_forward: 'SLAM_HOLD',
  keynote_tap: 'KEYNOTE_TAP', slot3_tap: 'KEYNOTE_TAP', special_tap: 'KEYNOTE_TAP', ranged_tap: 'KEYNOTE_TAP',
  keynote_hold: 'KEYNOTE_HOLD', slot3_hold: 'KEYNOTE_HOLD', special_fwd: 'KEYNOTE_HOLD', ranged_hold: 'KEYNOTE_HOLD',
  deploy_tap: 'DEPLOY_TAP', slot4_tap: 'DEPLOY_TAP', special_back: 'DEPLOY_TAP', area_hold: 'DEPLOY_TAP',
  deploy_hold: 'DEPLOY_HOLD', slot4_hold: 'DEPLOY_HOLD', heavy_back: 'DEPLOY_HOLD', heavy_hold: 'DEPLOY_HOLD',
  exec_tap: 'EXEC_TAP', slot5_tap: 'EXEC_TAP', grab: 'EXEC_TAP',
  exec_hold: 'EXEC_HOLD', slot5_hold: 'EXEC_HOLD', light_fwd: 'EXEC_HOLD', light_forward: 'EXEC_HOLD',
  overclock_tap: 'OVERCLOCK_TAP', slot6_tap: 'OVERCLOCK_TAP', special_hold: 'OVERCLOCK_TAP', area_tap: 'OVERCLOCK_TAP',
  overclock_hold: 'OVERCLOCK_HOLD', slot6_hold: 'OVERCLOCK_HOLD', ult: 'OVERCLOCK_HOLD', ultimate: 'OVERCLOCK_HOLD',
});

/** @param {string | null | undefined} slot */
export function normalizeSlotId(slot) {
  if (!slot) return null;
  const s = String(slot).trim();
  return SLOT_ALIASES[s] || SLOT_ALIASES[s.toLowerCase()] || null;
}

/** Crystal-clear combat resolution tags emitted on every hit/miss (@3 Charter Sec 5). */
export const HIT_OUTCOME = Object.freeze({
  HIT: 'HIT',
  ROLL_CATCH: 'ROLL_CATCH',
  GUARD_BREAK: 'GUARD_BREAK',
  GRABBED: 'GRABBED',
  HEAL_INTERCEPT: 'HEAL_INTERCEPT',
  EXHAUSTED_PUNISH: 'EXHAUSTED_PUNISH',
  DODGED_IFRAMES: 'DODGED_IFRAMES',
  BLOCKED: 'BLOCKED',
  PARRIED: 'PARRIED',
  WHIFFED: 'WHIFFED',
});

export const DAMAGE_TYPE = Object.freeze({
  PHYSICAL: 'PHYSICAL',
  THERMAL: 'THERMAL',
  SILICON_ENERGY: 'SILICON_ENERGY',
  GRAB: 'GRAB',
  SHOCKWAVE: 'SHOCKWAVE',
  ENVIRONMENTAL: 'ENVIRONMENTAL',
});

export const TELEGRAPH_SHAPE = Object.freeze({
  CIRCLE: 'CIRCLE',
  RING: 'RING',
  CONE: 'CONE',
  LINE: 'LINE',
  BOX: 'BOX',
  TRIANGLE: 'TRIANGLE',
  ARC: 'ARC',
});

export const HITBOX_SHAPE = Object.freeze({
  SPHERE: 'SPHERE',
  CYLINDER: 'CYLINDER',
  CONE: 'CONE',
  BOX: 'BOX',
  RING: 'RING',
  BEAM: 'BEAM',
});

/**
 * Mutable combat tuning table — synced to notes/soulslike-combat-spec.md (@6/@4/@3/@1 Studio Law).
 */
export const COMBAT_TUNING = {
  // Boss core stats (resets to full HP & P1 for every new employee, like a real soulslike boss!)
  bossMaxHp: 1000,
  bossPhase2HpRatio: 0.5,
  bossP1Poise: 100,
  bossP2Poise: 140,
  bossP1PoiseRegenPerSec: 20,
  bossP2PoiseRegenPerSec: 24,
  bossPoiseRegenPerSec: 20,
  bossPoiseRegenDelay: 4.5,
  bossP2PoiseRegenDelay: 4.0,
  bossP1StaggerDuration: 2.0,
  bossP2StaggerDuration: 1.8,
  bossStaggerDuration: 2.0,

  // Thermal Heat / Overclock (0..100)
  bossHeatMax: 100,
  bossOverclockMax: 100,
  bossOverclockThreshold: 75,     // 75-99% = OVERCLOCKED (+12% cadence)
  bossOverclockCadenceMult: 1.12,
  bossThermalThrottleSec: 1.2,    // 100% = 1.2s forced steam-vent punish window
  bossP1HeatCoolPerSec: 14,
  bossP2HeatCoolPerSec: 16,
  bossFeintHeatCost: 8,
  bossUltimateCost: 32,

  // Boss Phase 1 chair physics (slow, heavy, rolling inertia, crisp swivel — NO dash/dodge!)
  bossP1MaxSpeed: 5.4,
  bossP1BackSpeed: 3.2,
  bossP1Accel: 14.0,
  bossP1Friction: 5.2,
  bossP1TurnSpeed: 4.5,           // rad/s neutral chair swivel
  bossP1WindupTurnSpeed: 1.6,     // rad/s tracking during windup
  bossP1ActiveTurnSpeed: 0.35,    // rad/s locked during active/recovery (flankable!)
  bossP1WindupTurnMult: 0.36,
  bossP1FeintWindowRatio: 0.60,   // <60% windup can be feint-canceled
  bossP1FeintCooldown: 1.2,

  // Boss Phase 2 Silicon Seraph physics (hover glide, faster banking, deadlier)
  bossP2MaxSpeed: 7.2,
  bossP2Accel: 20.0,
  bossP2Friction: 4.6,
  bossP2TurnSpeed: 6.0,
  bossP2WindupTurnSpeed: 2.6,
  bossP2ActiveTurnSpeed: 0.80,
  bossP2WindupTurnMult: 0.44,
  bossP2FeintWindowRatio: 0.60,
  bossP2FeintCooldown: 0.9,

  // Global combat feel
  hitstopLightSec: 0.045,
  hitstopHeavySec: 0.085,
  hitstopGrabSec: 0.115,
  hitstopUltSec: 0.150,
  hitstopKillSec: 0.180,
  killSlowMoSec: 0.35,
  killSlowMoScale: 0.28,
  inputBufferSec: 0.22,
  holdThresholdSec: 0.26,
  comboWindowSec: 0.55,
  delayBonusWindowMin: 0.18,
  delayBonusWindowMax: 0.65,
  rollCatchDamageMult: 1.25,
  guardBreakDamageMult: 1.50,
  guardBreakDuration: 1.50,

  // Employee baseline soulslike mechanics (notes/soulslike-combat-spec.md)
  empBaseMaxStamina: 100,
  empStaminaRegenPerSec: 34,
  empStaminaRegenDelay: 0.55,
  empExhaustedDuration: 1.35,
  empDodgeCost: 22,
  empDodgeDuration: 0.64,
  empDodgeIFramesStart: 0.02,
  empDodgeIFramesEnd: 0.37,       // medium roll default (0.35s i-frames)
  empDodgeSpeed: 10.6,
  empRollClasses: {
    light:  { iStart: 0.02, iEnd: 0.42, duration: 0.62, speed: 12.0 },
    medium: { iStart: 0.02, iEnd: 0.37, duration: 0.64, speed: 10.6 },
    heavy:  { iStart: 0.03, iEnd: 0.33, duration: 0.73, speed: 9.0 },
  },
  empBlockStaminaMult: 0.65,
  empHealDuration: 1.70,
  empHealTickAt: 0.85,            // +45% HP ticks at 0.85s; hit before 0.85s CANCELS heal!
  empHealRatio: 0.45,
  empHealMinDistance: 8.5,

  // WorkLink live call-learning
  learningObservationDecay: 0.94,
  learningAdaptThreshold: 3,      // seeing same attack 3+ times triggers call adaptation
  learningConditionShiftSec: 0.28,// shifting delay >= 0.28s breaks call-learned read!
  learningFeintPunishBonus: 1.25,
};

/**
 * Helper to apply updated spec numbers from notes/soulslike-combat-spec.md at runtime.
 * @param {Partial<typeof COMBAT_TUNING>} overrides
 */
export function applyCombatTuning(overrides) {
  if (!overrides || typeof overrides !== 'object') return;
  for (const [key, value] of Object.entries(overrides)) {
    if (key in COMBAT_TUNING && typeof value === 'number' && Number.isFinite(value)) {
      COMBAT_TUNING[key] = value;
    }
  }
}
