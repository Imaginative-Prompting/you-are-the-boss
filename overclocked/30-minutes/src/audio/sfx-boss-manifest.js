/**
 * OVERCLOCKED: THE LAST ALL-HANDS — Boss P1 & P2 Attack SFX Asset Manifest
 * Owned by Session 92 (@audio). Native ESM (.js), zero dependencies, zero trademarks.
 *
 * 68 studio-rendered & QA-mastered MP3 assets (68/68 PASS, 0 WARN, 0 FAIL, 2.85 MB)
 * covering Boss core combat, Executive Chair physics, all 12 Phase 1 attacks,
 * Phase 2 Silicon Seraph transformation spectacle, and all 12 Phase 2 attacks,
 * PLUS complete alias mappings for every attack/cinematic custom cue string.
 */

const BASE = 'assets/audio/sfx/boss';

function sfx(file, {
  gain = 0.90,
  pitchJitter = 0.05,
  cooldownMs = 45,
  maxVoices = 3,
  bus = 'sfx',
  loop = false,
  spatial = true,
  fallbackType = 'heavy_slam',
  pitch = 1.0,
} = {}) {
  return {
    src: `${BASE}/${file}.mp3`,
    ready: true,
    gain,
    pitch,
    pitchJitter,
    cooldownMs,
    maxVoices,
    bus,
    loop,
    spatial,
    fallbackType,
  };
}

/**
 * 68 Canonical Mastered Boss SFX Entries (1:1 with assets/audio/sfx/boss/*.mp3).
 */
export const CANONICAL_BOSS_SFX = {
  // === BOSS CORE COMBAT & CHAIR ===
  boss_telegraph_light:  sfx('boss_telegraph_light',  { gain: 0.84, pitchJitter: 0.06, cooldownMs: 40, maxVoices: 3, fallbackType: 'telegraph_light' }),
  boss_telegraph_heavy:  sfx('boss_telegraph_heavy',  { gain: 0.92, pitchJitter: 0.04, cooldownMs: 60, maxVoices: 2, fallbackType: 'telegraph_heavy' }),
  boss_telegraph_grab:   sfx('boss_telegraph_grab',   { gain: 0.96, pitchJitter: 0.02, cooldownMs: 80, maxVoices: 2, fallbackType: 'telegraph_grab' }),
  boss_hit_light:        sfx('boss_hit_light',        { gain: 0.88, pitchJitter: 0.08, cooldownMs: 35, maxVoices: 4, fallbackType: 'hit_light' }),
  boss_hit_heavy:        sfx('boss_hit_heavy',        { gain: 0.96, pitchJitter: 0.06, cooldownMs: 40, maxVoices: 4, fallbackType: 'hit_heavy' }),
  boss_hitstop_crunch:   sfx('boss_hitstop_crunch',   { gain: 0.94, pitchJitter: 0.04, cooldownMs: 60, maxVoices: 2, fallbackType: 'hit_heavy' }),
  boss_guard_break:      sfx('boss_guard_break',      { gain: 1.00, pitchJitter: 0.03, cooldownMs: 90, maxVoices: 2, fallbackType: 'guard_break' }),
  boss_stagger:          sfx('boss_stagger',          { gain: 0.94, pitchJitter: 0.03, cooldownMs: 120, maxVoices: 2, fallbackType: 'stagger' }),
  boss_chair_spin:       sfx('boss_chair_spin',       { gain: 0.88, pitchJitter: 0.06, cooldownMs: 65, maxVoices: 2, fallbackType: 'chair_spin' }),
  boss_chair_brake:      sfx('boss_chair_brake',      { gain: 0.86, pitchJitter: 0.07, cooldownMs: 60, maxVoices: 2, fallbackType: 'chair_brake' }),
  boss_thermal_throttle: sfx('boss_thermal_throttle', { gain: 0.96, pitchJitter: 0.03, cooldownMs: 250, maxVoices: 1, fallbackType: 'coolant' }),
  boss_finisher_drop:    sfx('boss_finisher_drop',    { gain: 1.02, pitchJitter: 0.01, cooldownMs: 300, maxVoices: 1, spatial: false, fallbackType: 'supernova' }),

  // === SIGNATURE CROSS-ATTACK SYNERGY CLIMAXES (STUDIO RECORDED!) ===
  synergy_flash_boil:      sfx('synergy_flash_boil',      { gain: 1.02, pitchJitter: 0.03, cooldownMs: 120, maxVoices: 2, fallbackType: 'explosion' }),
  synergy_railgun_shatter: sfx('synergy_railgun_shatter', { gain: 1.04, pitchJitter: 0.03, cooldownMs: 120, maxVoices: 2, fallbackType: 'guard_break' }),
  synergy_flow_chord:      sfx('synergy_flow_chord',      { gain: 0.96, pitchJitter: 0.02, cooldownMs: 150, maxVoices: 2, spatial: false, fallbackType: 'telegraph_light' }),

  // === PHASE 1 ATTACKS (12 SIGNATURE KITS) ===
  p1_01_oven_telegraph:  sfx('p1_01_oven_telegraph',  { gain: 0.92, pitchJitter: 0.02, cooldownMs: 80, maxVoices: 2, fallbackType: 'telegraph_heavy' }),
  p1_01_oven_slam:       sfx('p1_01_oven_slam',       { gain: 0.98, pitchJitter: 0.04, cooldownMs: 70, maxVoices: 2, fallbackType: 'heavy_slam' }),
  p1_02_cleave_spin:     sfx('p1_02_cleave_spin',     { gain: 0.96, pitchJitter: 0.04, cooldownMs: 70, maxVoices: 2, fallbackType: 'chair_spin' }),
  p1_03_wafer_throw:     sfx('p1_03_wafer_throw',     { gain: 0.90, pitchJitter: 0.06, cooldownMs: 50, maxVoices: 3, fallbackType: 'blade_whoosh' }),
  p1_03_wafer_split:     sfx('p1_03_wafer_split',     { gain: 0.92, pitchJitter: 0.07, cooldownMs: 45, maxVoices: 4, fallbackType: 'glass_shatter' }),
  p1_04_hockey_erupt:    sfx('p1_04_hockey_erupt',    { gain: 0.92, pitchJitter: 0.03, cooldownMs: 35, maxVoices: 6, fallbackType: 'heavy_slam' }),
  p1_05_missile_launch:  sfx('p1_05_missile_launch',  { gain: 0.84, pitchJitter: 0.08, cooldownMs: 30, maxVoices: 6, fallbackType: 'projectile' }),
  p1_05_missile_hit:     sfx('p1_05_missile_hit',     { gain: 0.88, pitchJitter: 0.09, cooldownMs: 28, maxVoices: 6, fallbackType: 'explosion' }),
  p1_06_grab_lunge:      sfx('p1_06_grab_lunge',      { gain: 0.94, pitchJitter: 0.03, cooldownMs: 80, maxVoices: 2, fallbackType: 'chair_spin' }),
  p1_06_grab_slam:       sfx('p1_06_grab_slam',       { gain: 1.02, pitchJitter: 0.02, cooldownMs: 120, maxVoices: 2, fallbackType: 'heavy_slam' }),
  p1_07_drift_spool:     sfx('p1_07_drift_spool',     { gain: 0.90, pitchJitter: 0.04, cooldownMs: 80, maxVoices: 2, fallbackType: 'chair_spin' }),
  p1_07_drift_charge:    sfx('p1_07_drift_charge',    { gain: 0.94, pitchJitter: 0.04, cooldownMs: 80, maxVoices: 2, fallbackType: 'chair_spin' }),
  p1_08_coolant_splash:  sfx('p1_08_coolant_splash',  { gain: 0.88, pitchJitter: 0.06, cooldownMs: 55, maxVoices: 3, fallbackType: 'coolant' }),
  p1_08_coolant_ignite:  sfx('p1_08_coolant_ignite',  { gain: 0.96, pitchJitter: 0.05, cooldownMs: 50, maxVoices: 4, fallbackType: 'explosion' }),
  p1_09_combo_whip:      sfx('p1_09_combo_whip',      { gain: 0.90, pitchJitter: 0.07, cooldownMs: 45, maxVoices: 3, fallbackType: 'blade_whoosh' }),
  p1_09_combo_smash:     sfx('p1_09_combo_smash',     { gain: 0.96, pitchJitter: 0.05, cooldownMs: 60, maxVoices: 3, fallbackType: 'glass_shatter' }),
  p1_10_laser_sweep:     sfx('p1_10_laser_sweep',     { gain: 0.92, pitchJitter: 0.03, cooldownMs: 90, maxVoices: 2, fallbackType: 'laser' }),
  p1_10_laser_detonate:  sfx('p1_10_laser_detonate',  { gain: 0.94, pitchJitter: 0.06, cooldownMs: 45, maxVoices: 4, fallbackType: 'explosion' }),
  p1_11_rack_warning:    sfx('p1_11_rack_warning',    { gain: 0.88, pitchJitter: 0.04, cooldownMs: 55, maxVoices: 3, fallbackType: 'telegraph_heavy' }),
  p1_11_rack_crash:      sfx('p1_11_rack_crash',      { gain: 0.98, pitchJitter: 0.05, cooldownMs: 50, maxVoices: 4, fallbackType: 'heavy_slam' }),
  p1_11_rack_detonate:   sfx('p1_11_rack_detonate',   { gain: 0.96, pitchJitter: 0.04, cooldownMs: 65, maxVoices: 3, fallbackType: 'explosion' }),
  p1_12_quake_charge:    sfx('p1_12_quake_charge',    { gain: 0.92, pitchJitter: 0.02, cooldownMs: 120, maxVoices: 2, fallbackType: 'telegraph_heavy' }),
  p1_12_quake_boom:      sfx('p1_12_quake_boom',      { gain: 1.02, pitchJitter: 0.03, cooldownMs: 100, maxVoices: 2, fallbackType: 'heavy_slam' }),

  // === PHASE 2 TRANSFORMATION SPECTACLE ===
  p2_overclock_whine:    sfx('p2_overclock_whine',    { gain: 0.94, pitchJitter: 0.01, cooldownMs: 250, maxVoices: 1, spatial: false, fallbackType: 'telegraph_heavy' }),
  p2_chair_shatter:      sfx('p2_chair_shatter',      { gain: 1.02, pitchJitter: 0.01, cooldownMs: 250, maxVoices: 1, spatial: false, fallbackType: 'glass_shatter' }),
  p2_wings_unfurl:       sfx('p2_wings_unfurl',       { gain: 1.00, pitchJitter: 0.02, cooldownMs: 80, maxVoices: 3, spatial: false, fallbackType: 'supernova' }),
  p2_ascend_roar:        sfx('p2_ascend_roar',        { gain: 1.02, pitchJitter: 0.01, cooldownMs: 250, maxVoices: 1, spatial: false, fallbackType: 'supernova' }),

  // === PHASE 2 SILICON SERAPH ATTACKS (12 SIGNATURE KITS, ZERO TRADEMARKS) ===
  p2_01_phantom_slash:   sfx('p2_01_phantom_slash',   { gain: 0.94, pitchJitter: 0.05, cooldownMs: 45, maxVoices: 3, fallbackType: 'blade_whoosh' }),
  p2_01_phantom_echo:    sfx('p2_01_phantom_echo',    { gain: 0.86, pitchJitter: 0.06, cooldownMs: 30, maxVoices: 5, fallbackType: 'blade_whoosh' }),
  p2_02_prism_chime:     sfx('p2_02_prism_chime',     { gain: 0.88, pitchJitter: 0.05, cooldownMs: 45, maxVoices: 4, fallbackType: 'telegraph_light' }),
  p2_02_prism_beam:      sfx('p2_02_prism_beam',      { gain: 0.92, pitchJitter: 0.05, cooldownMs: 55, maxVoices: 4, fallbackType: 'laser' }),
  p2_02_prism_shatter:   sfx('p2_02_prism_shatter',   { gain: 0.96, pitchJitter: 0.04, cooldownMs: 65, maxVoices: 3, fallbackType: 'glass_shatter' }),
  p2_03_maelstrom_suck:  sfx('p2_03_maelstrom_suck',  { gain: 0.94, pitchJitter: 0.02, cooldownMs: 120, maxVoices: 2, fallbackType: 'telegraph_heavy' }),
  p2_03_maelstrom_blast: sfx('p2_03_maelstrom_blast', { gain: 1.00, pitchJitter: 0.03, cooldownMs: 100, maxVoices: 2, fallbackType: 'explosion' }),
  p2_04_halberd_charge:  sfx('p2_04_halberd_charge',  { gain: 0.92, pitchJitter: 0.03, cooldownMs: 80, maxVoices: 2, fallbackType: 'telegraph_heavy' }),
  p2_04_halberd_cross:   sfx('p2_04_halberd_cross',   { gain: 0.98, pitchJitter: 0.04, cooldownMs: 65, maxVoices: 3, fallbackType: 'blade_whoosh' }),
  p2_04_halberd_fissure: sfx('p2_04_halberd_fissure', { gain: 0.96, pitchJitter: 0.05, cooldownMs: 50, maxVoices: 4, fallbackType: 'explosion' }),
  p2_05_matrix_fall:     sfx('p2_05_matrix_fall',     { gain: 0.84, pitchJitter: 0.07, cooldownMs: 35, maxVoices: 6, fallbackType: 'projectile' }),
  p2_05_matrix_impact:   sfx('p2_05_matrix_impact',   { gain: 0.94, pitchJitter: 0.07, cooldownMs: 32, maxVoices: 6, fallbackType: 'heavy_slam' }),
  p2_06_reorg_blink:     sfx('p2_06_reorg_blink',     { gain: 0.94, pitchJitter: 0.04, cooldownMs: 60, maxVoices: 2, fallbackType: 'blink' }),
  p2_06_reorg_cage:      sfx('p2_06_reorg_cage',      { gain: 0.94, pitchJitter: 0.03, cooldownMs: 80, maxVoices: 2, fallbackType: 'telegraph_grab' }),
  p2_06_reorg_slam:      sfx('p2_06_reorg_slam',      { gain: 1.02, pitchJitter: 0.02, cooldownMs: 100, maxVoices: 2, fallbackType: 'heavy_slam' }),
  p2_07_monolith_rise:   sfx('p2_07_monolith_rise',   { gain: 0.94, pitchJitter: 0.04, cooldownMs: 60, maxVoices: 4, fallbackType: 'heavy_slam' }),
  p2_07_monolith_crush:  sfx('p2_07_monolith_crush',  { gain: 1.00, pitchJitter: 0.03, cooldownMs: 90, maxVoices: 2, fallbackType: 'heavy_slam' }),
  p2_08_prism_halo:      sfx('p2_08_prism_halo',      { gain: 0.90, pitchJitter: 0.05, cooldownMs: 60, maxVoices: 4, fallbackType: 'laser' }),
  p2_08_prism_halo_burst:sfx('p2_08_prism_halo_burst',{ gain: 0.94, pitchJitter: 0.06, cooldownMs: 45, maxVoices: 4, fallbackType: 'blade_whoosh' }),
  p2_09_thermal_plunge:  sfx('p2_09_thermal_plunge',  { gain: 0.96, pitchJitter: 0.03, cooldownMs: 80, maxVoices: 2, fallbackType: 'heavy_slam' }),
  p2_09_thermal_preheat: sfx('p2_09_thermal_preheat', { gain: 0.86, pitchJitter: 0.04, cooldownMs: 60, maxVoices: 3, fallbackType: 'telegraph_light' }),
  p2_09_thermal_erupt:   sfx('p2_09_thermal_erupt',   { gain: 0.96, pitchJitter: 0.05, cooldownMs: 45, maxVoices: 4, fallbackType: 'explosion' }),
  p2_09_thermal_vent:    sfx('p2_09_thermal_vent',    { gain: 0.86, pitchJitter: 0.05, cooldownMs: 80, maxVoices: 2, fallbackType: 'coolant' }),
  p2_10_bandwidth_blink: sfx('p2_10_bandwidth_blink', { gain: 0.94, pitchJitter: 0.06, cooldownMs: 40, maxVoices: 4, fallbackType: 'blink' }),
  p2_10_bandwidth_detonate: sfx('p2_10_bandwidth_detonate', { gain: 0.96, pitchJitter: 0.04, cooldownMs: 60, maxVoices: 3, fallbackType: 'explosion' }),
  p2_11_skybeam_lock:    sfx('p2_11_skybeam_lock',    { gain: 0.90, pitchJitter: 0.04, cooldownMs: 55, maxVoices: 3, fallbackType: 'telegraph_heavy' }),
  p2_11_skybeam_strike:  sfx('p2_11_skybeam_strike',  { gain: 1.00, pitchJitter: 0.03, cooldownMs: 80, maxVoices: 2, fallbackType: 'laser' }),
  p2_12_supernova_charge:sfx('p2_12_supernova_charge',{ gain: 0.98, pitchJitter: 0.01, cooldownMs: 250, maxVoices: 1, spatial: false, fallbackType: 'telegraph_heavy' }),
  p2_12_supernova_blast: sfx('p2_12_supernova_blast', { gain: 1.04, pitchJitter: 0.01, cooldownMs: 250, maxVoices: 1, spatial: false, fallbackType: 'supernova' }),
  p2_12_supernova_beams: sfx('p2_12_supernova_beams', { gain: 0.94, pitchJitter: 0.04, cooldownMs: 70, maxVoices: 3, fallbackType: 'laser' }),
};

/**
 * Alias table mapping every attack-authored, registry-authored, and cinematic cue string
 * across the studio to its exact canonical Boss SFX asset (plus optional tuning override).
 */
export const BOSS_SFX_ALIASES = {
  // Audio-budget canonical aliases + singularity-flow.js cues
  p2_01_framegen_slash: 'p2_01_phantom_slash',
  p2_01_framegen_echo: 'p2_01_phantom_echo',
  p2_02_prism_bounce: 'p2_02_prism_beam',
  p2_02_prism_charge: 'p2_02_prism_chime',
  p2_03_maelstrom_spool: 'p2_03_maelstrom_suck',
  p2_04_wafer_split_charge: 'p2_04_halberd_charge',
  p2_06_grab_glint: 'boss_telegraph_grab',
  p2_08_prism_halo_hum: { target: 'p2_08_prism_halo', gain: 0.72, cooldownMs: 90 },
  p2_09_thermal_floor: 'p2_09_thermal_erupt',
  p2_10_blink_charge: { target: 'boss_telegraph_light', gain: 0.88, pitch: 1.30 },
  p2_flask_shatter: 'boss_guard_break',

  // P1-03 Wafer Discus (@28)
  p1_wafer_windup: 'boss_telegraph_light',
  p1_wafer_throw: 'p1_03_wafer_throw',
  p1_wafer_stall: { target: 'p1_03_wafer_throw', gain: 0.78, pitch: 1.15 },
  p1_wafer_return: { target: 'p1_03_wafer_throw', gain: 0.86, pitch: 1.08 },
  p1_wafer_catch: 'boss_hit_light',
  p1_wafer_early_cleave: 'p1_02_cleave_spin',
  p1_wafer_fracture: 'p1_03_wafer_split',
  p1_wafer_ricochet: 'p1_03_wafer_split',
  p1_wafer_hit: 'boss_hit_heavy',
  p1_wafer_shard_hit: 'boss_hit_light',

  // P1-04 Hockey Stick (@29)
  hockey_charge_grid: 'boss_telegraph_heavy',
  hockey_bar_erupt: 'p1_04_hockey_erupt',

  // P1-07 Caster Drift (@32)
  drift_spool: 'p1_07_drift_spool',
  drift_charge: 'p1_07_drift_charge',
  drift_shrapnel: 'boss_hit_heavy',
  drift_whip: 'boss_chair_brake',
  drift_ricochet: 'boss_guard_break',
  drift_vent: 'p2_09_thermal_vent',

  // P1-08 Coolant Spill (@33)
  p1_coolant_windup: 'boss_telegraph_light',
  p1_coolant_spray: 'p1_08_coolant_splash',
  p1_coolant_busbar_charge: 'p2_09_thermal_preheat',
  p1_coolant_busbar_snap: 'p1_08_coolant_ignite',
  p1_coolant_overload_geyser: 'p1_08_coolant_ignite',
  p1_coolant_arc_pop: { target: 'p1_08_coolant_ignite', gain: 0.84, pitch: 1.12 },
  p1_coolant_steam_vent: 'p2_09_thermal_vent',

  // P1-09 Flat-Org Swivel Combo (@34)
  p1_flat_org_whip_windup: 'boss_telegraph_light',
  p1_flat_org_whip_snap: 'p1_09_combo_whip',
  p1_flat_org_monitor_hoist: 'boss_telegraph_heavy',
  p1_flat_org_monitor_charge: 'boss_telegraph_heavy',
  p1_flat_org_monitor_slam: 'p1_09_combo_smash',
  p1_flat_org_wave_charge: 'p1_12_quake_charge',
  p1_flat_org_wave_burst: 'p1_12_quake_boom',
  p1_flat_org_glasses_adjust: { target: 'boss_telegraph_light', gain: 0.70, pitch: 1.25 },

  // P1-11 Server Rack Drop (@36)
  'sfx:rack-gantry-lock': 'p1_11_rack_warning',
  'sfx:rack-unclamp': { target: 'p1_11_rack_warning', pitch: 1.12 },
  'sfx:rack-slam': 'p1_11_rack_crash',
  'sfx:rack-coolant-hiss': 'p1_08_coolant_splash',
  'sfx:rack-detonate': 'p1_11_rack_detonate',
  rack_gantry_lock: 'p1_11_rack_warning',
  rack_unclamp: 'p1_11_rack_warning',
  rack_slam: 'p1_11_rack_crash',
  rack_coolant_hiss: 'p1_08_coolant_splash',
  rack_detonate: 'p1_11_rack_detonate',

  // P2-04 Wafer-Halberd Cross-Judgment (@42)
  wafer_split_charge: 'p2_04_halberd_charge',
  wafer_x_cleave: 'p2_04_halberd_cross',
  wafer_crux_clash: { target: 'p2_04_halberd_cross', pitch: 1.15 },
  fissure_sizzle: 'p2_09_thermal_preheat',
  fissure_erupt: 'p2_04_halberd_fissure',

  // P2-06 Reorg Grab (@44)
  p2_reorg_blink_warp: 'p2_06_reorg_blink',
  p2_reorg_cage_lock: 'p2_06_reorg_cage',
  p2_reorg_cage_slam: 'p2_06_reorg_slam',
  p2_reorg_clasp_snap: 'p2_06_reorg_cage',
  p2_reorg_slam_down: 'p2_06_reorg_slam',
  p2_reorg_guard_shatter: 'boss_guard_break',
  p2_reorg_flask_shatter: 'boss_guard_break',
  p2_reorg_release_glint: 'boss_telegraph_grab',
  p2_reorg_whiff_vent: 'p2_09_thermal_vent',

  // P2-07 Monolith Prison (@45)
  sfx_p2_monolith_windup: 'p2_07_monolith_rise',
  sfx_p2_monolith_erupt: 'p2_07_monolith_rise',
  sfx_p2_monolith_lock: { target: 'p2_07_monolith_rise', gain: 0.86, pitch: 1.18 },
  sfx_p2_monolith_snap_glint: { target: 'boss_telegraph_heavy', gain: 0.94, pitch: 1.28 },
  sfx_p2_monolith_crush: 'p2_07_monolith_crush',
  sfx_p2_monolith_collapse: 'p2_07_monolith_crush',
  sfx_p2_coolant_flashboil: 'p1_08_coolant_ignite',
  sfx_p2_prismlink_zap: { target: 'p2_02_prism_beam', gain: 0.88, pitch: 1.22 },
  sfx_p2_monolith_vent: 'p2_09_thermal_vent',
  sfx_iframe_phase: { target: 'p2_06_reorg_blink', gain: 0.72, pitch: 1.25 },
  boss_thermal_vent: 'p2_09_thermal_vent',
  p2_powerdown: { target: 'p2_09_thermal_vent', gain: 0.90, pitch: 0.78 },
  chair_drift_launch_sfx: 'p1_07_drift_charge',

  // P2-09 Thermal Throttling Floor (@47)
  p2_thermal_plunge: 'p2_09_thermal_plunge',
  p2_thermal_preheat: 'p2_09_thermal_preheat',
  p2_thermal_erupt: 'p2_09_thermal_erupt',
  p2_thermal_vent: 'p2_09_thermal_vent',

  // P2-11 Stock-Split Skybeam (@49)
  skybeam_lockon: 'p2_11_skybeam_lock',
  skybeam_lock_snap: { target: 'p2_11_skybeam_lock', pitch: 1.18 },
  skybeam_release_glint: { target: 'boss_telegraph_heavy', gain: 0.92, pitch: 1.32 },
  skybeam_ignite: 'p2_11_skybeam_strike',
  skybeam_candle_plant: { target: 'p2_11_skybeam_lock', gain: 0.78, pitch: 1.08 },
  skybeam_candle_charge: 'p2_09_thermal_preheat',
  skybeam_candle_erupt: 'p1_04_hockey_erupt',
  skybeam_10t_breakout: 'p2_11_skybeam_strike',
  skybeam_10t_shockring: 'p1_12_quake_boom',
  skybeam_circuit_breaker: 'boss_guard_break',
  skybeam_tier_up: { target: 'p2_02_prism_chime', pitch: 1.16 },
  skybeam_split_tell: 'p2_02_prism_chime',
  skybeam_split_fire: 'p2_02_prism_beam',
  skybeam_heal_intercept: 'boss_hitstop_crunch',
  skybeam_thermal_vent: 'p2_09_thermal_vent',

  // P2-12 Sovereign Supernova (@50)
  p2_supernova_charge: 'p2_12_supernova_charge',
  p2_supernova_detonate: 'p2_12_supernova_blast',
  p2_supernova_ring: { target: 'p2_12_supernova_blast', gain: 0.88, pitch: 1.12 },
  p2_supernova_beams: 'p2_12_supernova_beams',
  p2_supernova_vent: 'p2_09_thermal_vent',

  // P2 Registry generic stage aliases (@38)
  p2_frame_gen_combo_windup: 'boss_telegraph_light',
  p2_frame_gen_combo_active: 'p2_01_phantom_slash',
  p2_frame_gen_combo_impact: 'p2_01_phantom_echo',
  p2_frame_gen_combo_detonate: 'p2_01_phantom_echo',
  p2_prism_cataclysm_windup: 'p2_02_prism_chime',
  p2_prism_cataclysm_active: 'p2_02_prism_beam',
  p2_prism_cataclysm_impact: 'p2_02_prism_shatter',
  p2_prism_cataclysm_detonate: 'p2_02_prism_shatter',
  p2_fan_maelstrom_windup: 'p2_03_maelstrom_suck',
  p2_fan_maelstrom_active: 'p2_03_maelstrom_suck',
  p2_fan_maelstrom_impact: 'p2_03_maelstrom_blast',
  p2_fan_maelstrom_detonate: 'p2_03_maelstrom_blast',
  p2_wafer_judgment_windup: 'p2_04_halberd_charge',
  p2_wafer_judgment_active: 'p2_04_halberd_cross',
  p2_wafer_judgment_impact: 'p2_04_halberd_fissure',
  p2_wafer_judgment_detonate: 'p2_04_halberd_fissure',
  p2_matrix_meteor_windup: 'p2_05_matrix_fall',
  p2_matrix_meteor_active: 'p2_05_matrix_fall',
  p2_matrix_meteor_impact: 'p2_05_matrix_impact',
  p2_matrix_meteor_detonate: 'p2_05_matrix_impact',
  p2_reorg_grab_windup: 'boss_telegraph_grab',
  p2_reorg_grab_active: 'p2_06_reorg_blink',
  p2_reorg_grab_impact: 'p2_06_reorg_cage',
  p2_reorg_grab_detonate: 'p2_06_reorg_slam',
  p2_monolith_prison_windup: 'p2_07_monolith_rise',
  p2_monolith_prison_active: 'p2_07_monolith_rise',
  p2_monolith_prison_impact: 'p2_07_monolith_crush',
  p2_monolith_prison_detonate: 'p2_07_monolith_crush',
  p2_prism_halos_windup: 'p2_08_prism_halo',
  p2_prism_halos_active: 'p2_08_prism_halo',
  p2_prism_halos_impact: 'p2_08_prism_halo_burst',
  p2_prism_halos_detonate: 'p2_08_prism_halo_burst',
  p2_thermal_floor_windup: 'p2_09_thermal_preheat',
  p2_thermal_floor_active: 'p2_09_thermal_plunge',
  p2_thermal_floor_impact: 'p2_09_thermal_erupt',
  p2_thermal_floor_detonate: 'p2_09_thermal_erupt',
  p2_bandwidth_blink_windup: 'boss_telegraph_light',
  p2_bandwidth_blink_active: 'p2_10_bandwidth_blink',
  p2_bandwidth_blink_impact: 'boss_hit_heavy',
  p2_bandwidth_blink_detonate: 'p2_10_bandwidth_detonate',
  p2_stock_skybeam_windup: 'p2_11_skybeam_lock',
  p2_stock_skybeam_active: 'p2_11_skybeam_strike',
  p2_stock_skybeam_impact: 'p2_11_skybeam_strike',
  p2_stock_skybeam_detonate: 'p1_12_quake_boom',
  p2_sovereign_supernova_windup: 'p2_12_supernova_charge',
  p2_sovereign_supernova_active: 'p2_12_supernova_blast',
  p2_sovereign_supernova_impact: 'p2_12_supernova_beams',
  p2_sovereign_supernova_detonate: 'p2_12_supernova_blast',

  // Phase 2 Cinematic aliases (@84)
  p2_chair_shatter_detonation: 'p2_chair_shatter',
  p2_wings_pair1_snap: { target: 'p2_wings_unfurl', gain: 0.85, pitch: 1.08 },
  p2_wings_pair2_snap: { target: 'p2_wings_unfurl', gain: 0.92, pitch: 0.96 },
  p2_wings_hex_halo_roar: 'p2_ascend_roar',
  p2_poster_title_drop: 'boss_finisher_drop',
  p2_levitate_burst: 'p2_ascend_roar',
  p2_cooldown_vent: 'p2_09_thermal_vent',

  // Interactive Kitchen Oven Island (@68)
  oven_thermal_burst: { target: 'p1_01_oven_slam', gain: 1.02, pitch: 0.96 },

  // Remaining 7 Cross-Attack Synergies (@6 src/systems/attack-synergies.js; top 3 have bespoke canonical MP3s above!)
  synergy_prism_refract:   { target: 'p2_02_prism_shatter',  gain: 1.00, pitch: 1.12, cooldownMs: 120 },
  synergy_vent_purge:      { target: 'p2_09_thermal_vent',   gain: 0.98, pitch: 1.14, cooldownMs: 120 },
  synergy_frame_glitch:    { target: 'p2_01_phantom_echo',   gain: 1.00, pitch: 1.18, cooldownMs: 100 },
  synergy_oki_stamp:       { target: 'p1_06_grab_slam',      gain: 1.04, pitch: 0.94, cooldownMs: 120 },
  synergy_frame_trap:      { target: 'boss_hitstop_crunch',  gain: 1.02, pitch: 1.06, cooldownMs: 120 },
  synergy_hostile_acq:     { target: 'boss_guard_break',     gain: 1.04, pitch: 0.92, cooldownMs: 120 },
  synergy_coverage_denied: { target: 'boss_guard_break',     gain: 0.98, pitch: 1.16, cooldownMs: 120 },

  // Surprise Reactive Systems (Severance Relics @58, Compliance Audit @62, Facilities Grid @73)
  relic_revoked:           { target: 'p1_03_wafer_split',    gain: 0.88, pitch: 1.24, cooldownMs: 80 },
  relic_ghost_echo:        { target: 'p2_02_prism_chime',    gain: 0.66, pitch: 0.88, cooldownMs: 220 },
  compliance_stamp:        { target: 'p1_06_grab_slam',      gain: 0.82, pitch: 1.28, cooldownMs: 120 },
  facilities_brownout:     { target: 'boss_stagger',         gain: 0.94, pitch: 0.72, cooldownMs: 300 },
};

/**
 * Unified BOSS_SFX_MANIFEST consumed by AudioManager (src/audio/audio-manager.js).
 * Contains all 68 canonical IDs + all studio aliases pointing to the exact same MP3 URLs
 * (zero duplicate buffer fetches — AudioManager caches decoded AudioBuffers by URL!).
 */
export const BOSS_SFX_MANIFEST = (() => {
  const out = { ...CANONICAL_BOSS_SFX };
  for (const [alias, spec] of Object.entries(BOSS_SFX_ALIASES)) {
    if (typeof spec === 'string') {
      const base = CANONICAL_BOSS_SFX[spec];
      if (base) out[alias] = { ...base, canonicalId: spec };
    } else if (spec && typeof spec === 'object' && CANONICAL_BOSS_SFX[spec.target]) {
      const { target, ...overrides } = spec;
      out[alias] = { ...CANONICAL_BOSS_SFX[target], ...overrides, canonicalId: target };
    }
  }
  return out;
})();

export default BOSS_SFX_MANIFEST;
