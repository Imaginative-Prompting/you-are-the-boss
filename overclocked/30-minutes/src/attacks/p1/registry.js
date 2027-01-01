/**
 * src/attacks/p1/registry.js
 * Phase 1 Boss Attack Registry, Unified 6x2 Tap/Hold + Feint Input Resolver,
 * Soulslike Combat Spec Auditor & Fault-Tolerant Plugin Loader for Jett Mercer.
 *
 * Owner: Session 25 (@attacks1 Lead)
 * 100% Pure Native ES Module — ZERO top-level Three.js or DOM imports (Node 24 + Browser safe).
 *
 * Locked to:
 *   - src/contracts/constants.js & src/contracts/attack.js (@11)
 *   - notes/combat-controls-charter.md (@3): Unified 6x2 Tap/Hold + Feint
 *   - notes/soulslike-combat-spec.md (@6): Canonical HP/Dmg/Timing/Heat envelopes
 *   - notes/ceo-parody-bible.md (@6): Zero-trademark satire compliance
 *   - notes/audio-budget.md (@88): Canonical P1 SFX IDs
 */

import {
  ATTACK_SLOTS,
  DAMAGE_TYPE,
  HITBOX_SHAPE,
  TELEGRAPH_SHAPE,
  normalizeSlotId,
} from '../../contracts/constants.js';
import {
  P1_CADENCE_EVENTS,
  P1_FLOW_CHAINS,
  VARIETY_TIERS,
  SPAM_FATIGUE_CONFIG,
  P1ComboMatrix,
  p1ComboMatrix,
  getP1FlowFollowups,
  findP1FlowChain,
  createCadenceVisuals,
} from './combo-matrix.js';

export {
  P1_CADENCE_EVENTS,
  P1_FLOW_CHAINS,
  VARIETY_TIERS,
  SPAM_FATIGUE_CONFIG,
  P1ComboMatrix,
  p1ComboMatrix,
  getP1FlowFollowups,
  findP1FlowChain,
  createCadenceVisuals,
};

/**
 * Canonical 6x2 Tap/Hold + Feint binding metadata for P1 HUD (@24), Menus (@79), & QA (@99).
 */
export const P1_CONTROL_MATRIX = Object.freeze([
  { group: 'STRIKE', kbm: 'LMB', pad: 'RB', tapSlot: ATTACK_SLOTS.SLOT1_TAP, holdSlot: ATTACK_SLOTS.SLOT1_HOLD },
  { group: 'SLAM', kbm: 'RMB', pad: 'RT', tapSlot: ATTACK_SLOTS.SLOT2_TAP, holdSlot: ATTACK_SLOTS.SLOT2_HOLD },
  { group: 'KEYNOTE', kbm: 'Q', pad: 'X', tapSlot: ATTACK_SLOTS.SLOT3_TAP, holdSlot: ATTACK_SLOTS.SLOT3_HOLD },
  { group: 'DEPLOY', kbm: 'E', pad: 'Y', tapSlot: ATTACK_SLOTS.SLOT4_TAP, holdSlot: ATTACK_SLOTS.SLOT4_HOLD },
  { group: 'EXEC', kbm: 'F / Shift', pad: 'B', tapSlot: ATTACK_SLOTS.SLOT5_TAP, holdSlot: ATTACK_SLOTS.SLOT5_HOLD },
  { group: 'OVERCLOCK', kbm: 'R', pad: 'LB', tapSlot: ATTACK_SLOTS.SLOT6_TAP, holdSlot: ATTACK_SLOTS.SLOT6_HOLD },
]);

export const P1_FEINT_CONTROL = Object.freeze({
  action: 'FEINT',
  kbm: 'Space',
  pad: 'LT / A',
  windowRatio: 0.60,
  heatCost: 8,
  desc: 'Cancel early windup (<60%) to bait panic-rolls & outplay WorkLink learning',
});

/**
 * Additional uppercase & directional aliases layered on top of src/contracts/constants.js normalizeSlotId.
 */
const EXTRA_SLOT_ALIASES = Object.freeze({
  STRIKE_TAP: ATTACK_SLOTS.SLOT1_TAP,
  STRIKE_HOLD: ATTACK_SLOTS.SLOT1_HOLD,
  SLAM_TAP: ATTACK_SLOTS.SLOT2_TAP,
  SLAM_HOLD: ATTACK_SLOTS.SLOT2_HOLD,
  KEYNOTE_TAP: ATTACK_SLOTS.SLOT3_TAP,
  KEYNOTE_HOLD: ATTACK_SLOTS.SLOT3_HOLD,
  DEPLOY_TAP: ATTACK_SLOTS.SLOT4_TAP,
  DEPLOY_HOLD: ATTACK_SLOTS.SLOT4_HOLD,
  EXEC_TAP: ATTACK_SLOTS.SLOT5_TAP,
  EXEC_HOLD: ATTACK_SLOTS.SLOT5_HOLD,
  OVERCLOCK_TAP: ATTACK_SLOTS.SLOT6_TAP,
  OVERCLOCK_HOLD: ATTACK_SLOTS.SLOT6_HOLD,
  combo_finisher: ATTACK_SLOTS.SLOT4_HOLD,
  COMBO_FINISHER: ATTACK_SLOTS.SLOT4_HOLD,
});

export function resolveCanonicalP1Slot(slot) {
  if (!slot) return null;
  if (EXTRA_SLOT_ALIASES[slot]) return EXTRA_SLOT_ALIASES[slot];
  const fromContracts = normalizeSlotId(slot);
  if (fromContracts) return fromContracts;
  const upper = String(slot).toUpperCase();
  if (EXTRA_SLOT_ALIASES[upper]) return EXTRA_SLOT_ALIASES[upper];
  return null;
}

/**
 * Soulslike Combat Spec (@6) archetype envelopes for automated spec auditing.
 */
export const P1_SPEC_ENVELOPES = Object.freeze({
  fast_combo: { windup: [0.28, 0.48], recovery: [0.34, 0.62], damage: [50, 80] },
  delayed_heavy: { windup: [0.46, 0.76], recovery: [0.60, 1.00], damage: [85, 138] },
  multi_beat: { windup: [0.38, 0.68], recovery: [0.62, 1.08], damage: [32, 155] },
  grab: { windup: [0.54, 0.76], recovery: [0.95, 1.45], damage: [110, 155] },
  anti_heal: { windup: [0.42, 0.72], recovery: [0.52, 0.90], damage: [68, 115] },
  ultimate: { windup: [0.80, 1.20], recovery: [1.00, 1.45], damage: [125, 185] },
});

/**
 * Canonical Phase 1 Attack Manifest — locked 1:1 to @3 6x2 Tap/Hold Charter & @6 Soulslike Combat Spec!
 * Damage values tuned strictly to Employee HP = 280..440 (Kyle 240) so 3-5 clean hits KO.
 */
export const P1_MANIFEST = Object.freeze([
  {
    index: 1,
    id: 'p1_oven_pull',
    slot: ATTACK_SLOTS.SLOT2_TAP,
    altSlots: [],
    archetype: 'delayed_heavy',
    file: './attack-01-oven-pull.js',
    name: 'The Oven Pull',
    shortName: 'Oven Pull',
    subtitle: 'Fresh Out of KeyPulse',
    gestureKbm: 'RMB (Tap)',
    gesturePad: 'RT (Tap)',
    tacticalRole: 'Summoned kitchen oven → sizzling GPU slab slam + delayed thermal shock-ring',
    category: 'delayed',
    tags: ['slam', 'aoe', 'delayed', 'thermal', 'roll_catch', 'guard_break', 'room_wreck'],
    sfxWindup: 'p1_01_oven_telegraph',
    sfxActive: 'p1_01_oven_slam',
    sfxSecondary: 'boss_hit_heavy',
    voiceKey: 'p1_oven_pull',
    animId: 'p1_oven_pull',
    spec: {
      windupSec: 0.60, holdMaxSec: 0.45, activeSec: 0.18, recoverySec: 0.78,
      cooldownSec: 4.0, heatCost: 14, overclockGain: 12, overclockCost: 0,
      minRange: 0.0, maxRange: 6.8, trackingSpeedMult: 0.40, hyperArmorMult: 0.25,
      damage: 112, secondaryDamage: 52, poiseDamage: 55, staminaDamage: 55, knockback: 9.0, hitstop: 0.085,
      guardBreak: true, unblockable: false, unparryable: true, antiHeal: false, roomDestruction: 0.85,
      shape: { kind: 'slam_ring', forwardOffset: 2.6, radius: 3.6, ringDelay: 0.50, ringInner: 3.1, ringOuter: 6.8 },
    },
  },
  {
    index: 2,
    id: 'p1_chair_cleave',
    slot: ATTACK_SLOTS.SLOT1_HOLD,
    altSlots: [],
    archetype: 'delayed_heavy',
    file: './attack-02-chair-cleave.js',
    name: 'Spinning Chair Cleave',
    shortName: 'Chair Cleave',
    subtitle: 'The 360° Pivot',
    gestureKbm: 'Hold LMB',
    gesturePad: 'Hold RB',
    tacticalRole: 'Margit hold-to-delay 360° centrifugal spin catching panic-rollers & flankers',
    category: 'delayed',
    tags: ['spin', 'delayed', 'roll_catch', '360', 'melee', 'anti_flank'],
    sfxWindup: 'boss_telegraph_heavy',
    sfxActive: 'p1_02_cleave_spin',
    sfxSecondary: 'boss_chair_spin',
    voiceKey: 'p1_chair_cleave',
    animId: 'p1_chair_cleave',
    spec: {
      windupSec: 0.64, holdMaxSec: 0.65, activeSec: 0.20, recoverySec: 0.82,
      cooldownSec: 3.2, heatCost: 14, overclockGain: 12, overclockCost: 0,
      minRange: 0.0, maxRange: 7.0, trackingSpeedMult: 0.45, hyperArmorMult: 0.22,
      damage: 105, secondaryDamage: 48, poiseDamage: 55, staminaDamage: 52, knockback: 8.5, hitstop: 0.085,
      guardBreak: true, unblockable: false, unparryable: false, antiHeal: false, roomDestruction: 0.60,
      shape: { kind: 'slam_ring', forwardOffset: 0.4, radius: 4.5, ringDelay: 0.50, ringInner: 4.4, ringOuter: 7.0 },
    },
  },
  {
    index: 3,
    id: 'p1_wafer_discus',
    slot: ATTACK_SLOTS.SLOT3_TAP,
    altSlots: [],
    archetype: 'anti_heal',
    file: './attack-03-wafer-discus.js',
    name: 'Silicon Wafer Discus',
    shortName: 'Wafer Discus',
    subtitle: '300mm Pure Yield',
    gestureKbm: 'Q (Tap)',
    gesturePad: 'X (Tap)',
    tacticalRole: 'Long-range golden wafer boomerang + splitting diffraction shards punishing heals',
    category: 'ranged',
    tags: ['ranged', 'projectile', 'boomerang', 'anti_heal', 'multi_hit'],
    sfxWindup: 'boss_telegraph_light',
    sfxActive: 'p1_03_wafer_throw',
    sfxSecondary: 'p1_03_wafer_split',
    voiceKey: 'p1_wafer_discus',
    animId: 'p1_wafer_discus',
    spec: {
      windupSec: 0.52, holdMaxSec: 0.0, activeSec: 0.22, recoverySec: 0.64,
      cooldownSec: 2.8, heatCost: 16, overclockGain: 9, overclockCost: 0,
      minRange: 3.5, maxRange: 17.5, trackingSpeedMult: 0.60, hyperArmorMult: 0.55,
      damage: 82, secondaryDamage: 38, poiseDamage: 30, staminaDamage: 30, knockback: 6.0, hitstop: 0.075,
      guardBreak: false, unblockable: false, unparryable: false, antiHeal: true, roomDestruction: 0.35,
      shape: { kind: 'boomerang', speed: 24.0, radius: 1.15, range: 16.5, stallSec: 0.30, shards: 6 },
    },
  },
  {
    index: 4,
    id: 'p1_hockey_stick',
    slot: ATTACK_SLOTS.SLOT2_HOLD,
    altSlots: [],
    archetype: 'delayed_heavy',
    file: './attack-04-hockey-stick.js',
    name: 'Hockey-Stick Keynote Slam',
    shortName: 'Hockey-Stick',
    subtitle: 'Exponential Guidance',
    gestureKbm: 'Hold RMB',
    gesturePad: 'Hold RT',
    tacticalRole: 'Hold-delay curving 3D bar-chart pillars surging across the floor (anti-backroll)',
    category: 'delayed',
    tags: ['line', 'wave', 'delayed', 'pillars', 'roll_catch', 'anti_heal', 'guard_break', 'room_wreck'],
    sfxWindup: 'boss_telegraph_heavy',
    sfxActive: 'p1_04_hockey_erupt',
    sfxSecondary: 'env_marble_crack',
    voiceKey: 'p1_hockey_stick',
    animId: 'p1_hockey_stick',
    spec: {
      windupSec: 0.62, holdMaxSec: 0.55, activeSec: 0.20, recoverySec: 0.85,
      cooldownSec: 4.8, heatCost: 16, overclockGain: 12, overclockCost: 0,
      minRange: 2.0, maxRange: 15.5, trackingSpeedMult: 0.38, hyperArmorMult: 0.25,
      damage: 118, secondaryDamage: 48, poiseDamage: 55, staminaDamage: 55, knockback: 8.5, hitstop: 0.085,
      guardBreak: true, unblockable: false, unparryable: true, antiHeal: true, roomDestruction: 0.78,
      shape: { kind: 'wave_line', steps: 6, stepDist: 2.3, stepDelay: 0.12, pauseAfterStep: 3, pauseExtra: 0.30, baseRadius: 1.35, maxRadius: 2.5 },
    },
  },
  {
    index: 5,
    id: 'p1_buy_more_barrage',
    slot: ATTACK_SLOTS.SLOT6_TAP,
    altSlots: [],
    archetype: 'multi_beat',
    file: './attack-05-buy-more-barrage.js',
    name: '"More You Buy" Missile Barrage',
    shortName: 'Buy-More Salvo',
    subtitle: 'Enterprise Allocation',
    gestureKbm: 'R (Tap)',
    gesturePad: 'LB (Tap)',
    tacticalRole: 'Staggered homing VTX-9090 GPU crate salvo draining employee stamina across the floor',
    category: 'barrage',
    tags: ['barrage', 'homing', 'multi_hit', 'stamina_drain', 'zoning', 'anti_heal'],
    sfxWindup: 'p1_05_missile_launch',
    sfxActive: 'p1_05_missile_launch',
    sfxSecondary: 'p1_05_missile_hit',
    voiceKey: 'p1_buy_more_barrage',
    animId: 'p1_buy_more_barrage',
    spec: {
      windupSec: 0.55, holdMaxSec: 0.35, activeSec: 0.35, recoverySec: 0.82,
      cooldownSec: 6.4, heatCost: 20, overclockGain: 14, overclockCost: 0,
      minRange: 4.0, maxRange: 18.0, trackingSpeedMult: 0.45, hyperArmorMult: 0.40,
      damage: 46, secondaryDamage: 42, poiseDamage: 24, staminaDamage: 24, knockback: 5.0, hitstop: 0.065,
      guardBreak: false, unblockable: false, unparryable: true, antiHeal: true, roomDestruction: 0.72,
      shape: { kind: 'salvo', waves: 3, perWave: 4, waveDelay: 0.52, impactDelay: 0.62, radius: 2.0 },
    },
  },
  {
    index: 6,
    id: 'p1_pink_slip_grab',
    slot: ATTACK_SLOTS.SLOT5_TAP,
    altSlots: [],
    archetype: 'grab',
    file: './attack-06-pink-slip-grab.js',
    name: 'Pink-Slip Grab',
    shortName: 'Pink-Slip Grab',
    subtitle: '"Take This Offline"',
    gestureKbm: 'F / Shift (Tap)',
    gesturePad: 'B (Tap)',
    tacticalRole: 'Unblockable command grab lunge → TERMINATED slam (shatters Toby shield, huge whiff risk)',
    category: 'grab',
    tags: ['grab', 'unblockable', 'anti_guard', 'anti_heal', 'delayed', 'auditor_trigger'],
    sfxWindup: 'boss_telegraph_grab',
    sfxActive: 'p1_06_grab_lunge',
    sfxSecondary: 'p1_06_grab_slam',
    voiceKey: 'p1_pink_slip_grab',
    animId: 'p1_pink_slip_grab',
    spec: {
      windupSec: 0.62, holdMaxSec: 0.35, activeSec: 0.30, recoverySec: 1.20,
      cooldownSec: 5.5, heatCost: 18, overclockGain: 16, overclockCost: 0,
      minRange: 0.0, maxRange: 7.4, trackingSpeedMult: 0.50, hyperArmorMult: 0.20,
      damage: 135, secondaryDamage: 0, poiseDamage: 90, staminaDamage: 90, knockback: 10.0, hitstop: 0.115,
      guardBreak: true, unblockable: true, unparryable: true, antiHeal: true, roomDestruction: 0.65,
      shape: { kind: 'grab_lunge', lungeSpeed: 20.0, grabRadius: 1.85 },
    },
  },
  {
    index: 7,
    id: 'p1_caster_drift',
    slot: ATTACK_SLOTS.SLOT5_HOLD,
    altSlots: [],
    archetype: 'delayed_heavy',
    file: './attack-07-caster-drift.js',
    name: 'Caster Drift Bulldoze',
    shortName: 'Caster Drift',
    subtitle: 'Full Throughput',
    gestureKbm: 'Hold F / Shift',
    gesturePad: 'Hold B',
    tacticalRole: 'High-momentum sparking chair bulldoze plowing furniture + delayed Akira broadside whip',
    category: 'delayed',
    tags: ['charge', 'mobility', 'gap_closer', 'delayed', 'roll_catch', 'room_wreck', 'hank_trigger'],
    sfxWindup: 'boss_chair_spin',
    sfxActive: 'p1_07_drift_charge',
    sfxSecondary: 'env_desk_smash',
    voiceKey: 'p1_caster_drift',
    animId: 'p1_caster_drift',
    spec: {
      windupSec: 0.54, holdMaxSec: 0.50, activeSec: 0.58, recoverySec: 0.78,
      cooldownSec: 4.4, heatCost: 15, overclockGain: 11, overclockCost: 0,
      minRange: 2.5, maxRange: 14.0, trackingSpeedMult: 0.45, hyperArmorMult: 0.20,
      damage: 102, secondaryDamage: 68, poiseDamage: 55, staminaDamage: 52, knockback: 9.5, hitstop: 0.085,
      guardBreak: true, unblockable: false, unparryable: false, antiHeal: true, roomDestruction: 0.95,
      shape: { kind: 'charge', speed: 17.5, radius: 1.95, whipRadius: 3.8 },
    },
  },
  {
    index: 8,
    id: 'p1_coolant_spill',
    slot: ATTACK_SLOTS.SLOT4_TAP,
    altSlots: [],
    archetype: 'multi_beat',
    file: './attack-08-coolant-spill.js',
    name: 'Liquid-Coolant Arc & Ignite',
    shortName: 'Coolant Ignite',
    subtitle: '1000W Thermal Overload',
    gestureKbm: 'E (Tap)',
    gesturePad: 'Y (Tap)',
    tacticalRole: 'Conductive liquid-coolant puddles → delayed domino voltage ignition trapping escape lanes',
    category: 'area',
    tags: ['zone', 'trap', 'delayed', 'multi_hit', 'electric', 'stamina_drain', 'roll_catch'],
    sfxWindup: 'p1_08_coolant_splash',
    sfxActive: 'p1_08_coolant_splash',
    sfxSecondary: 'p1_08_coolant_ignite',
    voiceKey: 'p1_coolant_spill',
    animId: 'p1_coolant_spill',
    spec: {
      windupSec: 0.48, holdMaxSec: 0.25, activeSec: 0.35, recoverySec: 0.80,
      cooldownSec: 5.6, heatCost: 20, overclockGain: 11, overclockCost: 0,
      minRange: 2.0, maxRange: 12.5, trackingSpeedMult: 0.50, hyperArmorMult: 0.45,
      damage: 48, secondaryDamage: 54, poiseDamage: 28, staminaDamage: 26, knockback: 6.0, hitstop: 0.065,
      guardBreak: false, unblockable: false, unparryable: true, antiHeal: false, roomDestruction: 0.45,
      shape: { kind: 'puddle_arc', count: 6, radius: 2.1, dist: 6.5, arcSpan: 2.2, igniteDelay: 0.58 },
    },
  },
  {
    index: 9,
    id: 'p1_flat_org_combo',
    slot: ATTACK_SLOTS.SLOT1_TAP,
    altSlots: [],
    archetype: 'fast_combo',
    file: './attack-09-flat-org-combo.js',
    name: 'Flat-Org Swivel Combo',
    shortName: 'Flat-Org Combo',
    subtitle: '60 Direct Reports',
    gestureKbm: 'LMB ×3 (Hold 2nd)',
    gesturePad: 'RB ×3 (Hold 2nd)',
    tacticalRole: '3-hit variable-delay melee chain (cools Heat -8!): Jacket Whip → Monitor Smash → Org Wave',
    category: 'combo',
    tags: ['combo', 'melee', 'fast', 'delayed', 'roll_catch', 'anti_greed', 'cools_heat', 'branchable'],
    sfxWindup: 'boss_telegraph_light',
    sfxActive: 'p1_09_combo_whip',
    sfxSecondary: 'p1_09_combo_smash',
    voiceKey: 'p1_flat_org_combo',
    animId: 'p1_flat_org_combo',
    spec: {
      windupSec: 0.36, holdMaxSec: 0.50, activeSec: 0.14, recoverySec: 0.44,
      cooldownSec: 0.35, heatCost: -8, overclockGain: 8, overclockCost: 0, maxComboSteps: 3,
      minRange: 0.0, maxRange: 4.8, trackingSpeedMult: 0.65, hyperArmorMult: 0.50,
      damage: 64, secondaryDamage: 88, poiseDamage: 24, staminaDamage: 20, knockback: 6.0, hitstop: 0.045,
      guardBreak: false, unblockable: false, unparryable: false, antiHeal: false, roomDestruction: 0.45,
      shape: { kind: 'cone', radius: 4.6, angle: 2.4 },
    },
  },
  {
    index: 10,
    id: 'p1_laser_sweep',
    slot: ATTACK_SLOTS.SLOT3_HOLD,
    altSlots: [],
    archetype: 'anti_heal',
    file: './attack-10-laser-sweep.js',
    name: 'Keynote Laser Sweep',
    shortName: 'Laser Sweep',
    subtitle: 'PrismTrace Global Illumination',
    gestureKbm: 'Hold Q',
    gesturePad: 'Hold X',
    tacticalRole: 'Long-range steerable emerald beam + bounce + delayed photonic floor-scar detonation',
    category: 'ranged',
    tags: ['beam', 'ranged', 'anti_heal', 'delayed', 'sweeping'],
    sfxWindup: 'boss_telegraph_heavy',
    sfxActive: 'p1_10_laser_sweep',
    sfxSecondary: 'p1_10_laser_detonate',
    voiceKey: 'p1_laser_sweep',
    animId: 'p1_laser_sweep',
    spec: {
      windupSec: 0.62, holdMaxSec: 0.30, activeSec: 0.48, recoverySec: 0.78,
      cooldownSec: 5.2, heatCost: 16, overclockGain: 11, overclockCost: 0,
      minRange: 3.0, maxRange: 18.0, trackingSpeedMult: 0.40, hyperArmorMult: 0.45,
      damage: 94, secondaryDamage: 48, poiseDamage: 32, staminaDamage: 30, knockback: 6.5, hitstop: 0.075,
      guardBreak: false, unblockable: false, unparryable: true, antiHeal: true, roomDestruction: 0.55,
      shape: { kind: 'beam_sweep', length: 18.0, width: 1.15, sweepArc: 1.55, detonateDelay: 0.55 },
    },
  },
  {
    index: 11,
    id: 'p1_rack_drop',
    slot: ATTACK_SLOTS.SLOT4_HOLD,
    altSlots: ['combo_finisher'],
    archetype: 'multi_beat',
    file: './attack-11-rack-drop.js',
    name: 'Server Rack Drop',
    shortName: 'Rack Drop',
    subtitle: '"Ship It Today"',
    gestureKbm: 'Hold E (or LMB→RMB)',
    gesturePad: 'Hold Y (or RB→RT)',
    tacticalRole: '3 staggered overhead VGX-7200 monoliths corral dodgers + PrismLink cage chain-detonation',
    category: 'area',
    tags: ['overhead', 'cage', 'delayed', 'staggered', 'multi_hit', 'roll_catch', 'room_wreck', 'combo_finisher'],
    sfxWindup: 'p1_11_rack_warning',
    sfxActive: 'p1_11_rack_crash',
    sfxSecondary: 'env_rack_topple',
    voiceKey: 'p1_rack_drop',
    animId: 'p1_rack_drop',
    spec: {
      windupSec: 0.56, holdMaxSec: 0.35, activeSec: 0.30, recoverySec: 0.88,
      cooldownSec: 6.2, heatCost: 20, overclockGain: 13, overclockCost: 0,
      minRange: 2.0, maxRange: 16.5, trackingSpeedMult: 0.42, hyperArmorMult: 0.35,
      damage: 54, secondaryDamage: 52, poiseDamage: 36, staminaDamage: 28, knockback: 7.5, hitstop: 0.065,
      guardBreak: true, unblockable: false, unparryable: true, antiHeal: true, roomDestruction: 0.90,
      shape: { kind: 'drop_triad', delays: [0.55, 1.08, 1.62], radius: 2.3 },
    },
  },
  {
    index: 12,
    id: 'p1_table_quake',
    slot: ATTACK_SLOTS.SLOT6_HOLD,
    altSlots: [],
    archetype: 'ultimate',
    file: './attack-12-table-quake.js',
    name: 'Pneumatic Floor Quake',
    shortName: 'Floor Quake',
    subtitle: 'Market Correction [ULT]',
    gestureKbm: 'Hold R',
    gesturePad: 'Hold LB',
    tacticalRole: 'P1 Ultimate: over-pressurized throne drop → 3 expanding marble shock-rings & flying props',
    category: 'ultimate',
    tags: ['ultimate', 'aoe', 'shockwave', 'delayed', 'room_wreck', 'hank_trigger', 'guard_break'],
    sfxWindup: 'p1_12_quake_charge',
    sfxActive: 'p1_12_quake_boom',
    sfxSecondary: 'env_marble_crack',
    voiceKey: 'p1_table_quake',
    animId: 'p1_table_quake',
    spec: {
      windupSec: 0.92, holdMaxSec: 0.50, activeSec: 0.32, recoverySec: 1.18,
      cooldownSec: 12.0, heatCost: 32, overclockGain: 0, overclockCost: 45,
      minRange: 0.0, maxRange: 18.0, trackingSpeedMult: 0.25, hyperArmorMult: 0.0,
      damage: 155, secondaryDamage: 92, poiseDamage: 65, staminaDamage: 65, knockback: 12.0, hitstop: 0.15,
      guardBreak: true, unblockable: false, unparryable: true, antiHeal: true, roomDestruction: 1.0,
      shape: { kind: 'multi_ring', craterRadius: 4.4, rings: [{ delay: 0.10, maxR: 11.5 }, { delay: 0.65, maxR: 15.5 }, { delay: 1.20, maxR: 18.0 }] },
    },
  },
]);

const ARENA_WALL_R = 17.6;

function clampArena(x, z, r = ARENA_WALL_R) {
  const d2 = x * x + z * z;
  if (d2 <= r * r) return { x, z };
  const s = r / Math.sqrt(d2);
  return { x: x * s, z: z * s };
}

function yawToward(ax, az, bx, bz) {
  return Math.atan2(bx - ax, bz - az);
}

/**
 * Build declarative TelegraphSpec & HitboxSpec[] matching src/contracts/attack.js (@11)
 * for fallback attacks (or plugins that don't declare static hitboxes).
 */
function buildDefaultTelegraph(meta) {
  const s = meta.spec;
  const isGrab = meta.archetype === 'grab';
  const isHold = meta.slot.endsWith('_hold');
  const color = isGrab ? '#FF2A4B' : isHold ? '#FFB547' : '#4CFF1A';
  switch (s.shape.kind) {
    case 'cone':
      return { shape: TELEGRAPH_SHAPE.CONE, radius: s.shape.radius, angle: s.shape.angle, color, followBoss: true, lockBeforeActiveSec: 0.14 };
    case 'slam_ring':
      return { shape: TELEGRAPH_SHAPE.CIRCLE, radius: s.shape.radius, offsetForward: s.shape.forwardOffset, color, followBoss: true, lockBeforeActiveSec: 0.16 };
    case 'grab_lunge':
    case 'charge':
    case 'wave_line':
    case 'beam_sweep':
    case 'boomerang':
      return { shape: TELEGRAPH_SHAPE.LINE, length: s.maxRange, width: isGrab ? 2.1 : 2.4, color, followBoss: true, lockBeforeActiveSec: 0.16 };
    case 'multi_ring':
      return { shape: TELEGRAPH_SHAPE.RING, innerRadius: 0, radius: s.shape.craterRadius, color: '#FFB547', followBoss: true, lockBeforeActiveSec: 0.18 };
    default:
      return { shape: TELEGRAPH_SHAPE.CIRCLE, radius: Math.min(5.5, s.maxRange * 0.45), color, trackTarget: true, lockBeforeActiveSec: 0.18 };
  }
}

function buildDefaultHitboxes(meta) {
  const s = meta.spec;
  const dmgType = meta.archetype === 'grab'
    ? DAMAGE_TYPE.GRAB
    : meta.tags.includes('thermal')
      ? DAMAGE_TYPE.THERMAL
      : meta.tags.includes('shockwave')
        ? DAMAGE_TYPE.SHOCKWAVE
        : meta.tags.includes('beam') || meta.tags.includes('electric')
          ? DAMAGE_TYPE.SILICON_ENERGY
          : DAMAGE_TYPE.PHYSICAL;

  const base = {
    damage: s.damage,
    staminaDamage: s.staminaDamage,
    poiseDamage: s.poiseDamage,
    knockback: s.knockback,
    damageType: dmgType,
    unblockable: Boolean(s.unblockable),
    unparryable: Boolean(s.unparryable),
    isGrab: meta.archetype === 'grab',
    destroysProps: s.roomDestruction >= 0.5,
    hitDelaySec: 0,
    durationSec: s.activeSec,
  };

  switch (s.shape.kind) {
    case 'cone':
      return [{ ...base, shape: HITBOX_SHAPE.CONE, radius: s.shape.radius, angle: s.shape.angle, offsetForward: 0.5 }];
    case 'slam_ring':
      return [
        { ...base, shape: HITBOX_SHAPE.CYLINDER, radius: s.shape.radius, offsetForward: s.shape.forwardOffset },
        {
          ...base,
          shape: HITBOX_SHAPE.RING,
          innerRadius: s.shape.ringInner,
          radius: s.shape.ringOuter,
          offsetForward: s.shape.forwardOffset,
          damage: s.secondaryDamage,
          poiseDamage: Math.round(s.poiseDamage * 0.65),
          unparryable: true,
          hitDelaySec: s.shape.ringDelay,
          durationSec: 0.16,
        },
      ];
    case 'grab_lunge':
      return [{ ...base, shape: HITBOX_SHAPE.CYLINDER, radius: s.shape.grabRadius, offsetForward: 1.8 }];
    case 'charge':
      return [{ ...base, shape: HITBOX_SHAPE.CYLINDER, radius: s.shape.radius, offsetForward: 1.2 }];
    case 'beam_sweep':
      return [{ ...base, shape: HITBOX_SHAPE.BEAM, length: s.shape.length, width: s.shape.width, offsetForward: 1.0 }];
    case 'multi_ring':
      return [
        { ...base, shape: HITBOX_SHAPE.CYLINDER, radius: s.shape.craterRadius, offsetForward: 0 },
        ...s.shape.rings.map((r, i) => ({
          ...base,
          shape: HITBOX_SHAPE.RING,
          innerRadius: Math.max(0, r.maxR - 3.4),
          radius: r.maxR,
          offsetForward: 0,
          damage: i === 0 ? s.secondaryDamage : Math.round(s.secondaryDamage * 0.85),
          hitDelaySec: r.delay,
          durationSec: 0.18,
        })),
      ];
    default:
      return [];
  }
}

/**
 * Build a complete, playable, spec-compliant fallback AttackDefinition (100% pure ESM).
 * Implements BOTH @11 src/contracts/attack.js hooks (onWindup/onTick/onActive/onRecovery)
 * AND @19 boss-controller.js properties so the game is immediately playable even for WIP files.
 */
function buildFallbackAttack(meta) {
  const s = meta.spec;
  const hitboxes = buildDefaultHitboxes(meta);
  const telegraph = buildDefaultTelegraph(meta);
  const holdWindow = s.holdMaxSec > 0
    ? { minSec: 0, maxSec: s.holdMaxSec, trackRateRad: 1.5, bonusDamageMult: 1.25 }
    : null;

  const def = {
    id: meta.id,
    name: meta.name,
    shortName: meta.shortName,
    subtitle: meta.subtitle,
    phase: 1,
    slot: meta.slot,
    altSlots: [...meta.altSlots],
    archetype: meta.archetype,
    category: meta.category,
    tags: [...meta.tags],
    shortDesc: meta.tacticalRole,
    tacticalRole: meta.tacticalRole,
    gestureKbm: meta.gestureKbm,
    gesturePad: meta.gesturePad,
    isFallback: true,

    // Canonical src/contracts/attack.js (@11) timing & resource keys
    windupSec: s.windupSec,
    holdMaxSec: s.holdMaxSec,
    activeSec: s.activeSec,
    recoverySec: s.recoverySec,
    cooldownSec: s.cooldownSec,
    heatCost: s.heatCost,
    overclockGain: s.overclockGain,
    overclockCost: s.overclockCost,
    minRange: s.minRange,
    maxRange: s.maxRange,
    trackingSpeedMult: s.trackingSpeedMult,
    hyperArmorMult: s.hyperArmorMult,
    canFeint: true,
    isDelayedRollCatch: meta.slot.endsWith('_hold') || s.holdMaxSec > 0,
    isAntiHeal: Boolean(s.antiHeal),
    isGrab: meta.archetype === 'grab',
    isUnblockable: Boolean(s.unblockable),
    unparryable: Boolean(s.unparryable),
    hasHyperArmor: s.hyperArmorMult <= 0.5,
    maxComboSteps: s.maxComboSteps || 1,
    telegraph,
    hitboxes,
    animId: meta.animId,
    voiceKey: meta.voiceKey,
    sfxWindup: meta.sfxWindup,
    sfxActive: meta.sfxActive,
    sfxSecondary: meta.sfxSecondary,

    // Back-compat / BossController (@19) & Balance Sim (@96) convenience fields
    windup: s.windupSec,
    active: s.activeSec,
    recovery: s.recoverySec,
    holdWindow,
    cooldown: s.cooldownSec,
    damage: s.damage,
    poiseDamage: s.poiseDamage,
    staminaDamage: s.staminaDamage,
    hitstop: s.hitstop,
    guardBreak: Boolean(s.guardBreak),
    roomDestruction: s.roomDestruction,
    timing: { windup: s.windupSec, active: s.activeSec, recovery: s.recoverySec, total: s.windupSec + s.activeSec + s.recoverySec, holdWindow },
    resources: { cooldown: s.cooldownSec, heatCost: s.heatCost, ultCost: s.overclockCost, ultGain: s.overclockGain },
    combat: {
      damage: s.damage,
      poiseDamage: s.poiseDamage,
      staminaPressure: s.staminaDamage,
      minRange: s.minRange,
      maxRange: s.maxRange,
      hyperArmor: 1 - s.hyperArmorMult,
      hitstop: s.hitstop,
      unblockable: Boolean(s.unblockable),
      unparryable: Boolean(s.unparryable),
      guardBreak: Boolean(s.guardBreak),
      antiHeal: Boolean(s.antiHeal),
      roomDestruction: s.roomDestruction,
    },

    onWindup(ctx) {
      if (ctx?.emitSfx && meta.sfxWindup) ctx.emitSfx(meta.sfxWindup, { x: ctx.boss?.x || 0, z: ctx.boss?.z || 0 });
      if (ctx?.setPoseHint) ctx.setPoseHint(meta.animId);
      if (ctx?.custom) {
        ctx.custom.targetSnapX = ctx.target ? ctx.target.x : (ctx.boss?.x || 0);
        ctx.custom.targetSnapZ = ctx.target ? ctx.target.z : (ctx.boss?.z || 0) + 6;
      }
    },

    onActive(ctx) {
      if (!ctx) return;
      const boss = ctx.boss || { x: 0, z: 0, yaw: 0 };
      const yaw = boss.yaw ?? boss.facingYaw ?? 0;
      const fx = Math.sin(yaw);
      const fz = Math.cos(yaw);
      ctx.emitSfx?.(meta.sfxActive, { x: boss.x, z: boss.z });
      ctx.emitVfx?.(meta.id, { x: boss.x, z: boss.z, yaw, radius: s.maxRange });
      if (s.roomDestruction >= 0.65) {
        ctx.wreckPropsInRadius?.(boss.x + fx * 2.5, boss.z + fz * 2.5, Math.min(9.0, s.maxRange), s.roomDestruction * 12);
      }
      if (s.shape.kind === 'grab_lunge') {
        ctx.applyBossImpulse?.(fx * s.shape.lungeSpeed, fz * s.shape.lungeSpeed, 0);
        ctx.tryGrabTarget?.({ range: s.maxRange, angle: 1.1, holdSec: 1.25, slamDamage: s.damage });
      } else if (s.shape.kind === 'charge') {
        ctx.applyBossImpulse?.(fx * s.shape.speed, fz * s.shape.speed, 3.0);
      } else if (s.shape.kind === 'boomerang' && ctx.spawnProjectile) {
        ctx.spawnProjectile({
          id: `${meta.id}_disc`,
          x: boss.x + fx * 1.2,
          z: boss.z + fz * 1.2,
          vx: fx * s.shape.speed,
          vz: fz * s.shape.speed,
          radius: s.shape.radius,
          damage: s.damage,
          poiseDamage: s.poiseDamage,
          staminaDamage: s.staminaDamage,
          boomerang: true,
          maxRange: s.shape.range,
          antiHeal: true,
          tag: meta.id,
        });
      } else if (
        (s.shape.kind === 'wave_line' || s.shape.kind === 'salvo' || s.shape.kind === 'drop_triad' || s.shape.kind === 'puddle_arc') &&
        ctx.spawnHazard
      ) {
        spawnFallbackPatternHazards(meta, s, ctx, boss, yaw);
      }
    },

    onTick(ctx) {
      if (!ctx || !ctx.boss) return;
      if (s.shape.kind === 'charge' && ctx.stage === 'ACTIVE') {
        const yaw = ctx.boss.yaw ?? ctx.boss.facingYaw ?? 0;
        ctx.moveBoss?.(Math.sin(yaw) * s.shape.speed * ctx.dt, Math.cos(yaw) * s.shape.speed * ctx.dt);
      }
    },

    onRecovery(ctx) {
      ctx?.setPoseHint?.('idle');
    },
  };

  return attachBossControllerBridges(def);
}

function spawnFallbackPatternHazards(meta, s, ctx, boss, yaw) {
  const fx = Math.sin(yaw);
  const fz = Math.cos(yaw);
  const tx = ctx.target ? ctx.target.x : (ctx.custom?.targetSnapX ?? boss.x + fx * 7);
  const tz = ctx.target ? ctx.target.z : (ctx.custom?.targetSnapZ ?? boss.z + fz * 7);

  if (s.shape.kind === 'wave_line') {
    for (let i = 0; i < s.shape.steps; i++) {
      const p = clampArena(boss.x + fx * (2.2 + i * s.shape.stepDist), boss.z + fz * (2.2 + i * s.shape.stepDist));
      const delay = i * s.shape.stepDelay + (i >= s.shape.pauseAfterStep ? s.shape.pauseExtra : 0);
      const r = s.shape.baseRadius + (s.shape.maxRadius - s.shape.baseRadius) * (i / Math.max(1, s.shape.steps - 1));
      ctx.spawnTelegraph?.({ shape: TELEGRAPH_SHAPE.CIRCLE, x: p.x, z: p.z, radius: r, duration: delay, impactIn: delay, color: '#4CFF1A' });
      ctx.spawnHazard({
        id: `${meta.id}_pillar_${i}`,
        x: p.x,
        z: p.z,
        radius: r,
        delaySec: delay,
        durationSec: delay + 0.25,
        damage: i >= s.shape.pauseAfterStep ? s.damage : s.secondaryDamage,
        poiseDamage: s.poiseDamage,
        staminaDamage: s.staminaDamage,
        unparryable: true,
        tag: meta.id,
      });
    }
  } else if (s.shape.kind === 'drop_triad') {
    s.shape.delays.forEach((delay, i) => {
      const ox = i === 0 ? 0 : i === 1 ? fx * 3.2 : -fz * 3.0;
      const oz = i === 0 ? 0 : i === 1 ? fz * 3.2 : fx * 3.0;
      const p = clampArena(tx + ox, tz + oz);
      ctx.spawnTelegraph?.({ shape: TELEGRAPH_SHAPE.CIRCLE, x: p.x, z: p.z, radius: s.shape.radius, duration: delay, impactIn: delay, color: '#FFB547' });
      ctx.spawnHazard({
        id: `${meta.id}_rack_${i}`,
        x: p.x,
        z: p.z,
        radius: s.shape.radius,
        delaySec: delay,
        durationSec: delay + 0.35,
        damage: s.damage,
        poiseDamage: s.poiseDamage,
        staminaDamage: s.staminaDamage,
        unparryable: true,
        tag: meta.id,
      });
    });
  } else {
    const count = s.shape.kind === 'puddle_arc' ? s.shape.count : 8;
    for (let i = 0; i < count; i++) {
      const frac = count > 1 ? (i / (count - 1) - 0.5) : 0;
      const a = yaw + frac * (s.shape.arcSpan || 1.6);
      const dist = s.shape.kind === 'puddle_arc' ? s.shape.dist : 5.0 + (i % 3) * 3.6;
      const p = clampArena(boss.x + Math.sin(a) * dist, boss.z + Math.cos(a) * dist);
      const delay = (s.shape.igniteDelay || s.shape.impactDelay || 0.55) + i * 0.08;
      const r = s.shape.radius || 2.0;
      ctx.spawnTelegraph?.({ shape: TELEGRAPH_SHAPE.CIRCLE, x: p.x, z: p.z, radius: r, duration: delay, impactIn: delay, color: '#4CFF1A' });
      ctx.spawnHazard({
        id: `${meta.id}_zone_${i}`,
        x: p.x,
        z: p.z,
        radius: r,
        delaySec: delay,
        durationSec: delay + 0.28,
        damage: s.damage,
        poiseDamage: s.poiseDamage,
        staminaDamage: s.staminaDamage,
        unparryable: true,
        tag: meta.id,
      });
    }
  }
}

/**
 * Map custom per-attack SFX cue names cleanly onto canonical notes/audio-budget.md SFX IDs
 * so audio-manager.js (@88/@92) always plays a real generated MP3 with zero silent misses.
 */
export const P1_SFX_ALIAS_MAP = Object.freeze({
  p1_chair_cleave_coil: 'boss_telegraph_heavy',
  p1_chair_cleave_hitch: 'boss_chair_spin',
  p1_chair_cleave_snap: 'p1_02_cleave_spin',
  p1_chair_cleave_blade: 'p1_02_cleave_spin',
  p1_wafer_windup: 'boss_telegraph_light',
  p1_wafer_throw: 'p1_03_wafer_throw',
  p1_wafer_hit: 'boss_hit_light',
  p1_wafer_split: 'p1_03_wafer_split',
  p1_wafer_catch: 'boss_telegraph_light',
  drift_spool: 'boss_chair_spin',
  drift_charge: 'p1_07_drift_charge',
  drift_whip: 'boss_chair_brake',
  drift_ricochet: 'env_desk_smash',
  p1_coolant_windup: 'boss_telegraph_light',
  p1_coolant_spray: 'p1_08_coolant_splash',
  p1_coolant_busbar_charge: 'boss_telegraph_heavy',
  p1_coolant_busbar_snap: 'p1_08_coolant_ignite',
  p1_coolant_arc_pop: 'p1_08_coolant_ignite',
  p1_coolant_overload_geyser: 'p1_08_coolant_ignite',
  p1_flat_org_whip_windup: 'boss_telegraph_light',
  p1_flat_org_whip_snap: 'p1_09_combo_whip',
  p1_flat_org_monitor_raise: 'boss_telegraph_heavy',
  p1_flat_org_monitor_smash: 'p1_09_combo_smash',
  p1_flat_org_ground_wave: 'p1_09_combo_smash',
  'sfx:rack-gantry-lock': 'p1_11_rack_warning',
  'sfx:rack-unclamp': 'p1_11_rack_warning',
  'sfx:rack-slam': 'p1_11_rack_crash',
  'sfx:rack-coolant-hiss': 'p1_08_coolant_splash',
  'sfx:rack-detonate': 'env_rack_topple',
});

export function resolveP1SfxId(sfxId) {
  if (!sfxId) return null;
  return P1_SFX_ALIAS_MAP[sfxId] || sfxId;
}

/**
 * Wrap any attack's optional browser-only Three.js createVisuals/updateVisuals/disposeVisuals
 * so ALL 12 P1 plugins mount, animate, and dispose seamlessly inside src/render/vfx.js
 * (registerPluginVisuals -> createVisuals(THREE, ctx) + updateVisuals(THREE, ctx, simState, dt))!
 */
function wrapPluginVisuals(def) {
  const rawCreate = typeof def.createVisuals === 'function' ? def.createVisuals : null;
  const rawUpdate = typeof def.updateVisuals === 'function' ? def.updateVisuals : null;
  const rawDispose = typeof def.disposeVisuals === 'function' ? def.disposeVisuals : null;
  if (!rawCreate && !rawUpdate) return def;

  // Detect plugins whose updateVisuals(THREE, visuals, state, dt) expects the returned handle as arg2
  const updateWantsHandleDirectly = Boolean(
    rawUpdate && /^\s*(?:function\s*\w*\s*)?\(\s*\w+\s*,\s*visuals\b/.test(rawUpdate.toString())
  );

  def.createVisuals = function wrappedCreateVisuals(THREE, ctx = {}) {
    if (!rawCreate || !THREE) return null;
    const hostCtx = ctx && typeof ctx === 'object' ? ctx : {};
    const handle = rawCreate.call(def, THREE, hostCtx);
    if (handle && typeof handle === 'object') {
      hostCtx.visuals = handle;
      hostCtx.visualHandle = handle;
      hostCtx._visHandle = handle;
      const node = handle.root || handle.group || handle.mesh;
      const parent = hostCtx.rootGroup || hostCtx.effectsGroup || hostCtx.scene;
      if (node && parent && !node.parent && node !== parent) {
        parent.add(node);
      }
    }
    return handle;
  };

  def.updateVisuals = function wrappedUpdateVisuals(THREE, ctx, simState, dt = 1 / 60) {
    if (!THREE) return;
    const handle = ctx?.visuals || ctx?.visualHandle || ctx?._visHandle || null;
    if (rawUpdate) {
      if (updateWantsHandleDirectly && handle && !ctx?.root) {
        rawUpdate.call(def, THREE, handle, simState, dt);
      } else {
        rawUpdate.call(def, THREE, ctx, simState, dt);
      }
    } else if (handle && typeof handle.update === 'function') {
      // Plugins exporting createVisuals() -> { update(simState, dt) } without top-level updateVisuals
      handle.update(simState, dt);
    }
  };

  def.disposeVisuals = function wrappedDisposeVisuals(THREE, ctx) {
    const handle = ctx?.visuals || ctx?.visualHandle || ctx?._visHandle || null;
    if (rawDispose) {
      try {
        if (rawDispose.length <= 1 && handle) rawDispose.call(def, handle);
        else rawDispose.call(def, THREE, ctx);
      } catch {
        handle?.dispose?.();
      }
    } else if (handle && typeof handle.dispose === 'function') {
      handle.dispose();
    }
  };

  return def;
}

/**
 * Bridge legacy stateful plugins (`createState` + `step` OR `onStart` + `onUpdate`)
 * ONLY when a plugin does not already implement canonical @11 `onWindup`/`onTick`.
 * NOTE: Never synthesize reverse onWindupStart/onActiveTick wrappers when onWindup/onTick
 * already exist — BossController (@19) invokes both sets and would double-fire!
 */
function attachBossControllerBridges(def) {
  // 1) Bridge createState/step -> onWindup/onTick ONLY if plugin lacks canonical onTick
  if (typeof def.createState === 'function' && typeof def.step === 'function' && typeof def.onTick !== 'function') {
    def.onWindup = def.onWindup || ((ctx) => {
      if (!ctx) return;
      ctx.custom = ctx.custom || {};
      ctx.custom._stepState = def.createState(ctx.boss, ctx.target, ctx);
    });
    def.onTick = (ctx) => {
      if (!ctx?.custom?._stepState) return;
      const res = def.step(ctx.custom._stepState, ctx.dt ?? (1 / 60), {
        boss: ctx.boss,
        target: ctx.target,
        input: ctx.input,
        rng: ctx.rand,
        emitVfx: ctx.emitVfx,
        emitSfx: (id, opts) => ctx.emitSfx?.(resolveP1SfxId(id), opts),
        spawnHitbox: ctx.spawnHitbox,
        spawnHazard: ctx.spawnHazard,
        spawnTelegraph: ctx.spawnTelegraph,
        wreckPropsInRadius: ctx.wreckPropsInRadius,
        applyBossImpulse: ctx.applyBossImpulse,
      });
      if (res && Array.isArray(res.hitboxes)) {
        for (const hb of res.hitboxes) ctx.spawnHitbox?.(hb);
      }
      if (res && Array.isArray(res.telegraphs)) {
        for (const tel of res.telegraphs) ctx.spawnTelegraph?.(tel);
      }
      if (res && Array.isArray(res.sfx)) {
        for (const sfx of res.sfx) {
          const id = resolveP1SfxId(typeof sfx === 'string' ? sfx : sfx.id);
          ctx.emitSfx?.(id, sfx);
        }
      }
    };
  }

  // 2) Bridge onStart/onUpdate -> onWindup/onTick ONLY if plugin lacks canonical onTick
  if (typeof def.onStart === 'function' && typeof def.onUpdate === 'function' && typeof def.onTick !== 'function') {
    def.onWindup = def.onWindup || ((ctx) => {
      if (!ctx) return;
      ctx.custom = ctx.custom || {};
      ctx.custom._inst = def.onStart(ctx);
    });
    def.onTick = (ctx) => {
      if (!ctx?.custom?._inst) return;
      def.onUpdate(ctx.custom._inst, ctx, ctx.dt ?? (1 / 60));
    };
  }

  return wrapPluginVisuals(def);
}

/**
 * Normalize a plugin attack module onto the canonical Phase 1 AttackDefinition shape
 * while PRESERVING every custom property (createVisuals, updateVisuals, disposeVisuals,
 * holdWindow, heatCost, tags, barks, sfxCues, renderHint, onFeint, onPersistentTick, config, etc.)!
 */
export function normalizeP1Attack(raw, manifestEntry) {
  const fallback = buildFallbackAttack(manifestEntry);
  if (!raw || typeof raw !== 'object') return fallback;

  const timingRaw = raw.timing || {};
  const resRaw = raw.resources || {};
  const cbtRaw = raw.combat || {};

  const windupSec = Math.max(0.15, Number(raw.windupSec ?? raw.telegraphSec ?? timingRaw.windup ?? raw.windup ?? fallback.windupSec));
  const activeSec = Math.max(0.08, Number(raw.activeSec ?? timingRaw.active ?? raw.active ?? fallback.activeSec));
  const recoverySec = Math.max(0.20, Number(raw.recoverySec ?? timingRaw.recovery ?? raw.recovery ?? fallback.recoverySec));
  const holdWindow = raw.holdWindow !== undefined
    ? raw.holdWindow
    : (timingRaw.holdWindow !== undefined ? timingRaw.holdWindow : fallback.holdWindow);
  const holdMaxSec = Math.max(0, Number(raw.holdMaxSec ?? holdWindow?.maxSec ?? fallback.holdMaxSec));
  const cooldownSec = Math.max(0, Number(raw.cooldownSec ?? resRaw.cooldown ?? raw.cooldown ?? fallback.cooldownSec));
  const heatCost = Number(raw.heatCost ?? resRaw.heatCost ?? fallback.heatCost);
  const damage = Number(raw.damage ?? cbtRaw.damage ?? (Array.isArray(raw.hitboxes) && raw.hitboxes[0]?.damage) ?? raw.config?.damage?.crateDirect ?? fallback.damage);
  const poiseDamage = Number(raw.poiseDamage ?? cbtRaw.poiseDamage ?? (Array.isArray(raw.hitboxes) && raw.hitboxes[0]?.poiseDamage) ?? fallback.poiseDamage);
  const staminaDamage = Number(raw.staminaDamage ?? cbtRaw.staminaPressure ?? (Array.isArray(raw.hitboxes) && raw.hitboxes[0]?.staminaDamage) ?? fallback.staminaDamage);
  const minRange = Number(raw.minRange ?? raw.rangeMin ?? cbtRaw.minRange ?? fallback.minRange);
  const maxRange = Number(raw.maxRange ?? raw.rangeMax ?? cbtRaw.maxRange ?? fallback.maxRange);

  // IMPORTANT: Spread `...raw` so custom properties (createVisuals, updateVisuals, disposeVisuals,
  // renderHint, config, barks, sfxCues, createState, step, onFeint, onPersistentTick) are NEVER stripped!
  const normalized = {
    ...fallback,
    ...raw,
    id: String(raw.id || manifestEntry.id),
    phase: 1,
    // Enforce locked 6x2 canonical slot so no two P1 attacks ever collide or drift!
    slot: manifestEntry.slot,
    altSlots: Array.isArray(raw.altSlots)
      ? Array.from(new Set([...manifestEntry.altSlots, ...raw.altSlots]))
      : [...manifestEntry.altSlots],
    archetype: raw.archetype || manifestEntry.archetype,
    name: String(raw.name || manifestEntry.name),
    shortName: String(raw.shortName || manifestEntry.shortName),
    subtitle: String(raw.subtitle || manifestEntry.subtitle),
    shortDesc: String(raw.shortDesc || raw.tacticalRole || manifestEntry.tacticalRole),
    tacticalRole: String(raw.tacticalRole || raw.shortDesc || manifestEntry.tacticalRole),
    gestureKbm: manifestEntry.gestureKbm,
    gesturePad: manifestEntry.gesturePad,
    category: raw.category || manifestEntry.category,
    tags: Array.isArray(raw.tags) && raw.tags.length > 0 ? [...raw.tags] : [...manifestEntry.tags],
    isFallback: false,

    // Canonical @11 src/contracts/attack.js keys
    windupSec,
    holdMaxSec,
    activeSec,
    recoverySec,
    cooldownSec,
    heatCost,
    overclockGain: Number(raw.overclockGain ?? resRaw.ultGain ?? fallback.overclockGain),
    overclockCost: Math.max(0, Number(raw.overclockCost ?? resRaw.ultCost ?? fallback.overclockCost)),
    minRange,
    maxRange,
    trackingSpeedMult: Number(raw.trackingSpeedMult ?? fallback.trackingSpeedMult),
    hyperArmorMult: Number(raw.hyperArmorMult ?? fallback.hyperArmorMult),
    canFeint: raw.canFeint !== false,
    isDelayedRollCatch: Boolean(raw.isDelayedRollCatch ?? raw.hasDelayedHit ?? fallback.isDelayedRollCatch),
    isAntiHeal: Boolean(raw.isAntiHeal ?? cbtRaw.antiHeal ?? fallback.isAntiHeal),
    isGrab: Boolean(raw.isGrab ?? fallback.isGrab),
    isUnblockable: Boolean(raw.isUnblockable ?? raw.unblockable ?? cbtRaw.unblockable ?? fallback.isUnblockable),
    unparryable: Boolean(raw.unparryable ?? cbtRaw.unparryable ?? fallback.unparryable),
    hasHyperArmor: Boolean(raw.hasHyperArmor ?? fallback.hasHyperArmor),
    maxComboSteps: Math.max(1, Number(raw.maxComboSteps ?? timingRaw.comboSteps ?? fallback.maxComboSteps)),
    telegraph: raw.telegraph || fallback.telegraph,
    // Respect explicit empty hitboxes: [] for custom multi-wave attacks using spawnHitbox/spawnHazard!
    hitboxes: Array.isArray(raw.hitboxes) ? raw.hitboxes : fallback.hitboxes,
    animId: raw.animId || raw.animPose || manifestEntry.animId,
    voiceKey: raw.voiceKey || manifestEntry.voiceKey,
    sfxWindup: raw.sfxWindup || raw.sfx?.telegraph || manifestEntry.sfxWindup,
    sfxActive: raw.sfxActive || raw.sfx?.active || manifestEntry.sfxActive,
    sfxSecondary: raw.sfxSecondary || raw.sfx?.secondary || manifestEntry.sfxSecondary,

    // Back-compat @19 / @24 / @96 mirrors
    windup: windupSec,
    active: activeSec,
    recovery: recoverySec,
    holdWindow,
    cooldown: cooldownSec,
    damage,
    poiseDamage,
    staminaDamage,
    timing: { windup: windupSec, active: activeSec, recovery: recoverySec, total: windupSec + activeSec + recoverySec, holdWindow },
    resources: { cooldown: cooldownSec, heatCost, ultCost: Number(raw.overclockCost ?? fallback.overclockCost), ultGain: Number(raw.overclockGain ?? fallback.overclockGain) },
    combat: {
      damage,
      poiseDamage,
      staminaPressure: staminaDamage,
      minRange,
      maxRange,
      hyperArmor: 1 - Number(raw.hyperArmorMult ?? fallback.hyperArmorMult),
      hitstop: Number(raw.hitstop ?? cbtRaw.hitstop ?? fallback.hitstop),
      unblockable: Boolean(raw.isUnblockable ?? raw.unblockable ?? fallback.isUnblockable),
      unparryable: Boolean(raw.unparryable ?? fallback.unparryable),
      guardBreak: Boolean(raw.guardBreak ?? cbtRaw.guardBreak ?? fallback.guardBreak),
      antiHeal: Boolean(raw.isAntiHeal ?? cbtRaw.antiHeal ?? fallback.isAntiHeal),
      roomDestruction: Number(raw.roomDestruction ?? cbtRaw.roomDestruction ?? fallback.roomDestruction),
    },
  };

  return attachBossControllerBridges(normalized);
}

/**
 * Audit a Phase 1 attack against @6 notes/soulslike-combat-spec.md & @6 ceo-parody-bible.md.
 */
export function auditP1Attack(def) {
  const warnings = [];
  const errors = [];
  if (!def || !def.id) return { valid: false, warnings, errors: ['Missing attack id'] };
  if (def.phase !== 1) errors.push(`${def.id}: phase must be 1`);
  if (!resolveCanonicalP1Slot(def.slot)) errors.push(`${def.id}: unrecognized slot "${def.slot}"`);

  // Envelope checks against notes/soulslike-combat-spec.md
  const env = P1_SPEC_ENVELOPES[def.archetype];
  if (env) {
    if (def.windupSec < env.windup[0] || def.windupSec > env.windup[1]) {
      warnings.push(`${def.id}: windupSec=${def.windupSec}s outside ${def.archetype} spec [${env.windup[0]}..${env.windup[1]}s]`);
    }
    if (def.recoverySec < env.recovery[0] || def.recoverySec > env.recovery[1]) {
      warnings.push(`${def.id}: recoverySec=${def.recoverySec}s outside ${def.archetype} spec [${env.recovery[0]}..${env.recovery[1]}s]`);
    }
    if (def.damage < env.damage[0] || def.damage > env.damage[1]) {
      warnings.push(`${def.id}: damage=${def.damage} outside ${def.archetype} spec [${env.damage[0]}..${env.damage[1]}] (Emp HP=280-440)`);
    }
  }

  return { valid: errors.length === 0, warnings, errors };
}

/**
 * Fault-tolerant Phase 1 Attack Registry.
 * Compatible with src/contracts/attack.js createAttackRegistry API + src/boss/boss-controller.js + HUD/Menus/Sim!
 */
export class P1AttackRegistry {
  constructor() {
    this.phase = 1;
    this.attacks = [];
    this.byId = new Map();
    this.bySlot = new Map();
    this.loadedIds = [];
    this.fallbackIds = [];
    this.loaded = this.loadedIds;
    this.fallbacks = this.fallbackIds;
    this.registry = this;
    this.loadErrors = [];
    this.errors = this.loadErrors;
    this.warnings = [];
    this.cadence = new P1ComboMatrix();

    for (const entry of P1_MANIFEST) {
      this._registerInternal(buildFallbackAttack(entry));
    }
  }

  /**
   * Bind an EventBus so Executive Cadence flow chains, variety streaks & anti-spam fatigue
   * broadcast straight to BossHUD (@24), WorkLink Chat (@77), VFX (@16) & Achievements (@17).
   */
  setEventBus(eventBus) {
    this.cadence.eventBus = eventBus || null;
  }

  resetCadence() {
    this.cadence.reset();
  }

  markAttackWindowOpen(attackId, simTime = 0, hitConnected = false) {
    return this.cadence.markAttackWindowOpen(attackId, simTime, hitConnected);
  }

  evaluateCast(attackId, simTime = 0) {
    return this.cadence.onAttackCast(attackId, simTime);
  }

  getFlowFollowups(attackId) {
    return getP1FlowFollowups(attackId);
  }

  getCadenceSnapshot(simTime = 0) {
    return this.cadence.getSnapshot(simTime);
  }

  _registerInternal(def) {
    const idx = this.attacks.findIndex((a) => a.id === def.id);
    if (idx >= 0) this.attacks[idx] = def;
    else this.attacks.push(def);

    this.byId.set(def.id, def);
    this.bySlot.set(def.slot, def);
    this.bySlot.set(`1:${def.slot}`, def);
    if (Array.isArray(def.altSlots)) {
      for (const alt of def.altSlots) {
        this.bySlot.set(alt, def);
        const canonAlt = resolveCanonicalP1Slot(alt);
        if (canonAlt) this.bySlot.set(canonAlt, def);
      }
    }
    this.loadedIds = this.attacks.filter((a) => !a.isFallback).map((a) => a.id);
    this.fallbackIds = this.attacks.filter((a) => a.isFallback).map((a) => a.id);
    this.loaded = this.loadedIds;
    this.fallbacks = this.fallbackIds;
  }

  register(raw, idHint) {
    const idKey = raw?.id || idHint;
    const canonSlot = resolveCanonicalP1Slot(raw?.slot);
    // Match exact canonical ID FIRST so a drifted plugin slot never steals another attack's manifest entry!
    const entry =
      P1_MANIFEST.find((m) => m.id === idKey) ||
      P1_MANIFEST.find((m) => canonSlot && m.slot === canonSlot);
    if (!entry) {
      this.loadErrors.push(`[p1_registry] Unknown attack registration: ${idKey}`);
      return null;
    }
    const normalized = normalizeP1Attack(raw, entry);
    const audit = auditP1Attack(normalized);
    this.warnings.push(...audit.warnings);
    if (!audit.valid) {
      this.loadErrors.push(...audit.errors);
      return this.byId.get(entry.id);
    }
    this._registerInternal(normalized);
    return normalized;
  }

  async loadAll() {
    this.loadErrors.length = 0;
    this.warnings.length = 0;

    const results = await Promise.all(
      P1_MANIFEST.map(async (entry) => {
        try {
          const mod = await import(entry.file);
          const raw = mod.default || mod.attack || mod.attackDef || mod.ATTACK || mod.definition;
          if (!raw || typeof raw !== 'object') {
            return { entry, ok: false, missing: false, error: `[${entry.id}] No exported attack object` };
          }
          return { entry, ok: true, raw };
        } catch (err) {
          const msg = err?.message || String(err);
          const missing =
            msg.includes('Failed to fetch') ||
            msg.includes('ERR_MODULE_NOT_FOUND') ||
            msg.includes('Cannot find module') ||
            msg.includes('404');
          return { entry, ok: false, missing, error: `[${entry.id}] ${msg}` };
        }
      })
    );

    for (const r of results) {
      if (r.ok) {
        this.register(r.raw, r.entry.id);
      } else if (!r.missing) {
        this.loadErrors.push(r.error);
      }
    }

    this.loaded = [...this.loadedIds];
    this.fallbacks = [...this.fallbackIds];
    this.registry = this;
    // Return `this` so BOTH callers expecting the registry instance (src/main.js)
    // AND callers expecting { loaded, fallbacks, errors, warnings, registry } work 1:1!
    return this;
  }

  // Unified lookup helpers supporting BOTH (slot) and (phase, slot) signatures!
  getById(id) {
    return this.byId.get(id) || null;
  }

  getBySlot(slotOrPhase, maybeSlot) {
    const rawSlot = maybeSlot !== undefined ? maybeSlot : slotOrPhase;
    if (!rawSlot) return null;
    if (this.bySlot.has(rawSlot)) return this.bySlot.get(rawSlot);
    const canon = resolveCanonicalP1Slot(rawSlot);
    if (canon && this.bySlot.has(canon)) return this.bySlot.get(canon);
    return null;
  }

  getAttack(idOrSlot) {
    return this.getById(idOrSlot) || this.getBySlot(idOrSlot);
  }

  getAll() {
    return this.attacks;
  }

  /**
   * Mount all 12 Phase 1 custom Three.js visual plugins + the 2-draw-call GLSL
   * Executive Cadence Chair Aura into VFXManager (@16).
   * Safe to call in browser only; no-ops if vfx.registerPluginVisuals is absent.
   */
  mountAllVisuals(vfxManager, extraCtx = {}) {
    if (!vfxManager || typeof vfxManager.registerPluginVisuals !== 'function') return 0;
    let count = 0;
    for (const atk of this.attacks) {
      if (typeof atk.createVisuals === 'function' || typeof atk.updateVisuals === 'function') {
        vfxManager.registerPluginVisuals(atk.id, atk, extraCtx);
        count++;
      }
    }
    // Also mount the 2-DC GLSL Executive Cadence caster aura (0 DC when idle!)
    const self = this;
    vfxManager.registerPluginVisuals('p1_executive_cadence_aura', {
      id: 'p1_executive_cadence_aura',
      createVisuals(THREE, ctx) {
        const handle = createCadenceVisuals(THREE, ctx);
        if (ctx && handle) {
          ctx.visuals = handle;
          ctx.visualHandle = handle;
        }
        return handle;
      },
      onVfxEvent(_kind, payload) {
        if (payload?.flowChainColor) {
          this._pendingPulseColor = payload.flowChainColor;
        }
      },
      updateVisuals(_THREE, ctx, simState, dt) {
        const handle = ctx?.visuals;
        if (!handle) return;
        const boss = simState?.boss;
        const t = simState?.time ?? simState?.simTime ?? 0;
        if (this._pendingPulseColor) {
          handle.triggerFlowPulse(this._pendingPulseColor);
          this._pendingPulseColor = null;
        }
        handle.update(boss, self.getCadenceSnapshot(t), dt);
      },
      disposeVisuals(_THREE, ctx) {
        ctx?.visuals?.dispose?.();
      },
    }, extraCtx);
    return count;
  }

  /**
   * Attach Executive Cadence (Flow Chains + Variety Streak + Anti-Spam) directly to an EventBus.
   * Returns an unsubscribe function.
   */
  attachCadenceToEventBus(bus) {
    if (!bus || typeof bus.on !== 'function') return () => {};
    this.setEventBus(bus);
    let simClock = 0;
    const u1 = bus.on('boss:attack_windup', (ev) => {
      if (!ev?.attackId || !String(ev.attackId).startsWith('p1_')) return;
      simClock = ev.time ?? (simClock + 0.5);
      this.evaluateCast(ev.attackId, simClock);
    });
    const u2 = bus.on('boss:attack_recovery', (ev) => {
      if (!ev?.attackId || !String(ev.attackId).startsWith('p1_')) return;
      simClock = ev.time ?? (simClock + 0.5);
      this.markAttackWindowOpen(ev.attackId, simClock, Boolean(ev.hitConnected));
    });
    const u3 = bus.on('employee:entered', () => {
      this.resetCadence();
    });
    return () => { u1?.(); u2?.(); u3?.(); };
  }

  list() {
    return [...this.attacks];
  }

  size() {
    return this.attacks.length;
  }

  /**
   * Resolve a 6x2 Tap/Hold input (or legacy slot/action/combo-branch) into the exact Phase 1 attack.
   */
  resolveInput(intent, bossState = {}) {
    if (!intent) return null;
    if (typeof intent === 'string') return this.getAttack(intent);
    if (intent.attackId && this.byId.has(intent.attackId)) return this.byId.get(intent.attackId);

    // Soulslike combo-branch: STRIKE combo cancel -> SLAM branches cleanly into Server Rack Drop!
    if (
      bossState.currentAttackId === 'p1_flat_org_combo' &&
      bossState.inComboCancelWindow &&
      (intent.action === 'slam' || intent.action === 'heavy' || resolveCanonicalP1Slot(intent.slot) === ATTACK_SLOTS.SLOT2_TAP)
    ) {
      return this.byId.get('p1_rack_drop') || this.getBySlot(ATTACK_SLOTS.SLOT4_HOLD);
    }

    if (intent.slot) {
      const hit = this.getBySlot(intent.slot);
      if (hit) return hit;
    }

    // Raw 6-button action + isHold resolution
    const action = String(intent.action || '').toLowerCase();
    const isHold = Boolean(intent.isHold);
    const map = {
      strike: isHold ? ATTACK_SLOTS.SLOT1_HOLD : ATTACK_SLOTS.SLOT1_TAP,
      light: isHold ? ATTACK_SLOTS.SLOT1_HOLD : ATTACK_SLOTS.SLOT1_TAP,
      slam: isHold ? ATTACK_SLOTS.SLOT2_HOLD : ATTACK_SLOTS.SLOT2_TAP,
      heavy: isHold ? ATTACK_SLOTS.SLOT2_HOLD : ATTACK_SLOTS.SLOT2_TAP,
      keynote: isHold ? ATTACK_SLOTS.SLOT3_HOLD : ATTACK_SLOTS.SLOT3_TAP,
      ranged: isHold ? ATTACK_SLOTS.SLOT3_HOLD : ATTACK_SLOTS.SLOT3_TAP,
      deploy: isHold ? ATTACK_SLOTS.SLOT4_HOLD : ATTACK_SLOTS.SLOT4_TAP,
      area: isHold ? ATTACK_SLOTS.SLOT4_HOLD : ATTACK_SLOTS.SLOT4_TAP,
      exec: isHold ? ATTACK_SLOTS.SLOT5_HOLD : ATTACK_SLOTS.SLOT5_TAP,
      grab: isHold ? ATTACK_SLOTS.SLOT5_HOLD : ATTACK_SLOTS.SLOT5_TAP,
      overclock: isHold ? ATTACK_SLOTS.SLOT6_HOLD : ATTACK_SLOTS.SLOT6_TAP,
      ult: ATTACK_SLOTS.SLOT6_HOLD,
    };
    return map[action] ? this.getBySlot(map[action]) : null;
  }

  canUse(attackOrId, bossState = {}, cooldowns = {}) {
    const atk = typeof attackOrId === 'string' ? this.getAttack(attackOrId) : attackOrId;
    if (!atk) return { ok: false, reason: 'UNKNOWN_ATTACK' };
    if (bossState.thermalThrottled) return { ok: false, reason: 'THERMAL_THROTTLE' };
    const cd = cooldowns[atk.id] || 0;
    if (cd > 0.001) return { ok: false, reason: 'ON_COOLDOWN', remaining: cd };
    const cost = atk.overclockCost || 0;
    const meter = bossState.overclock ?? bossState.ultCharge ?? 0;
    if (cost > 0 && meter < cost && !bossState.practiceMode && !bossState.invincible) {
      return { ok: false, reason: 'OVERCLOCK_LOW', needed: cost, current: meter };
    }
    return { ok: true, reason: 'READY' };
  }

  /**
   * Run @6 soulslike-combat-spec + trademark audit across all 12 registered P1 attacks.
   */
  auditAll() {
    const report = { loadedCount: this.loadedIds.length, fallbackCount: this.fallbackIds.length, valid: true, attacks: [] };
    for (const atk of this.attacks) {
      const res = auditP1Attack(atk);
      if (!res.valid) report.valid = false;
      report.attacks.push({ id: atk.id, slot: atk.slot, isFallback: atk.isFallback, ...res });
    }
    return report;
  }

  getHudMoveList(device = 'kbm') {
    return this.attacks.map((a) => ({
      id: a.id,
      slot: a.slot,
      name: a.name,
      shortName: a.shortName,
      subtitle: a.subtitle,
      gesture: device === 'gamepad' ? a.gesturePad : a.gestureKbm,
      gestureKbm: a.gestureKbm,
      gesturePad: a.gesturePad,
      category: a.category,
      tacticalRole: a.tacticalRole,
      cooldownSec: a.cooldownSec,
      heatCost: a.heatCost,
      overclockCost: a.overclockCost,
      holdable: a.holdMaxSec > 0,
      unblockable: a.isUnblockable,
      antiHeal: a.isAntiHeal,
      isFallback: Boolean(a.isFallback),
    }));
  }

  getBalanceTable() {
    return this.attacks.map((a) => ({
      id: a.id,
      slot: a.slot,
      archetype: a.archetype,
      isFallback: Boolean(a.isFallback),
      windupSec: a.windupSec,
      holdMaxSec: a.holdMaxSec,
      activeSec: a.activeSec,
      recoverySec: a.recoverySec,
      damage: a.damage,
      poiseDamage: a.poiseDamage,
      staminaDamage: a.staminaDamage,
      cooldownSec: a.cooldownSec,
      heatCost: a.heatCost,
      minRange: a.minRange,
      maxRange: a.maxRange,
      isUnblockable: a.isUnblockable,
      isAntiHeal: a.isAntiHeal,
      tags: a.tags,
    }));
  }
}

export const p1Registry = new P1AttackRegistry();

export async function loadP1Attacks() {
  return p1Registry.loadAll();
}

export function getP1Attack(idOrSlot) {
  return p1Registry.getAttack(idOrSlot);
}

export function registerP1AttacksInto(targetRegistry) {
  if (!targetRegistry || typeof targetRegistry.register !== 'function') return [];
  return p1Registry.getAll().map((atk) => targetRegistry.register(atk, `p1:${atk.id}`));
}

export default p1Registry;
