/**
 * OVERCLOCKED: THE LAST ALL-HANDS — World, Employee, Arena Destruction & WorkLink UI SFX Manifest
 * Owned by Session 93 (@audio). Native ES Module (.js), zero build step, zero external deps.
 *
 * Exports:
 *  - WORLD_SFX_MANIFEST: canonical ID -> AudioManager SFX descriptor
 *  - WORLD_SFX_ALIASES: alias ID -> canonical ID (covers alternate names from arena/employees/ui/cinematics)
 *  - resolveWorldSfxId(id): resolves canonical ID or alias
 *  - playWorldSynthLayer(ctx, dest, id, opts): procedural Web Audio punch/shimmer enhancer & zero-latency fallback
 */

/** @type {Record<string, {src: string, gain: number, pitchJitter: number, cooldownMs: number, maxVoices: number, bus: 'sfx'|'ui'|'ambient', loop: boolean, spatial: boolean, fallbackType: string, synthLayer?: string}>} */
export const WORLD_SFX_MANIFEST = Object.freeze({
  // =========================================================================
  // 1. EMPLOYEE CORE LOCOMOTION, COMBAT & SOULSLIKE TELLS
  // =========================================================================
  emp_dash: {
    src: 'assets/audio/sfx/world/emp_dash.mp3',
    gain: 0.72,
    pitchJitter: 0.08,
    cooldownMs: 70,
    maxVoices: 3,
    bus: 'sfx',
    loop: false,
    spatial: true,
    fallbackType: 'whoosh_light',
    synthLayer: 'air_zip',
  },
  emp_roll: {
    src: 'assets/audio/sfx/world/emp_roll.mp3',
    gain: 0.78,
    pitchJitter: 0.07,
    cooldownMs: 85,
    maxVoices: 3,
    bus: 'sfx',
    loop: false,
    spatial: true,
    fallbackType: 'cloth_roll',
    synthLayer: 'roll_thump',
  },
  emp_step: {
    src: 'assets/audio/sfx/world/emp_step.mp3',
    gain: 0.34,
    pitchJitter: 0.12,
    cooldownMs: 110,
    maxVoices: 2,
    bus: 'sfx',
    loop: false,
    spatial: true,
    fallbackType: 'footstep',
  },
  emp_iframe_whoosh: {
    src: 'assets/audio/sfx/world/emp_iframe_whoosh.mp3',
    gain: 0.75,
    pitchJitter: 0.06,
    cooldownMs: 90,
    maxVoices: 2,
    bus: 'sfx',
    loop: false,
    spatial: true,
    fallbackType: 'whoosh_sharp',
    synthLayer: 'iframe_slice',
  },
  emp_swing_light: {
    src: 'assets/audio/sfx/world/emp_swing_light.mp3',
    gain: 0.76,
    pitchJitter: 0.09,
    cooldownMs: 55,
    maxVoices: 4,
    bus: 'sfx',
    loop: false,
    spatial: true,
    fallbackType: 'blade_light',
  },
  emp_swing_heavy: {
    src: 'assets/audio/sfx/world/emp_swing_heavy.mp3',
    gain: 0.88,
    pitchJitter: 0.06,
    cooldownMs: 90,
    maxVoices: 3,
    bus: 'sfx',
    loop: false,
    spatial: true,
    fallbackType: 'blade_heavy',
  },
  emp_hit_boss: {
    src: 'assets/audio/sfx/world/emp_hit_boss.mp3',
    gain: 0.86,
    pitchJitter: 0.07,
    cooldownMs: 45,
    maxVoices: 4,
    bus: 'sfx',
    loop: false,
    spatial: true,
    fallbackType: 'leather_hit',
    synthLayer: 'impact_snap',
  },
  emp_hit_taken_light: {
    src: 'assets/audio/sfx/world/emp_hit_taken_light.mp3',
    gain: 0.88,
    pitchJitter: 0.07,
    cooldownMs: 45,
    maxVoices: 3,
    bus: 'sfx',
    loop: false,
    spatial: true,
    fallbackType: 'body_hit_light',
    synthLayer: 'impact_thud',
  },
  emp_hit_taken_heavy: {
    src: 'assets/audio/sfx/world/emp_hit_taken_heavy.mp3',
    gain: 0.96,
    pitchJitter: 0.05,
    cooldownMs: 55,
    maxVoices: 3,
    bus: 'sfx',
    loop: false,
    spatial: true,
    fallbackType: 'body_hit_heavy',
    synthLayer: 'impact_heavy',
  },
  emp_block: {
    src: 'assets/audio/sfx/world/emp_block.mp3',
    gain: 0.9,
    pitchJitter: 0.06,
    cooldownMs: 60,
    maxVoices: 3,
    bus: 'sfx',
    loop: false,
    spatial: true,
    fallbackType: 'shield_clang',
    synthLayer: 'metal_ring',
  },
  emp_guard_break: {
    src: 'assets/audio/sfx/world/emp_guard_break.mp3',
    gain: 1.0,
    pitchJitter: 0.03,
    cooldownMs: 140,
    maxVoices: 2,
    bus: 'sfx',
    loop: false,
    spatial: true,
    fallbackType: 'guard_break',
    synthLayer: 'guard_shatter',
  },
  emp_parry: {
    src: 'assets/audio/sfx/world/emp_parry.mp3',
    gain: 1.0,
    pitchJitter: 0.025,
    cooldownMs: 100,
    maxVoices: 2,
    bus: 'sfx',
    loop: false,
    spatial: true,
    fallbackType: 'parry_ring',
    synthLayer: 'parry_shing',
  },
  emp_flask_sip: {
    src: 'assets/audio/sfx/world/emp_flask_sip.mp3',
    gain: 0.92,
    pitchJitter: 0.04,
    cooldownMs: 180,
    maxVoices: 2,
    bus: 'sfx',
    loop: false,
    spatial: true,
    fallbackType: 'flask_sip',
    synthLayer: 'thermos_pop',
  },
  emp_heal_complete: {
    src: 'assets/audio/sfx/world/emp_heal_complete.mp3',
    gain: 0.82,
    pitchJitter: 0.03,
    cooldownMs: 150,
    maxVoices: 2,
    bus: 'sfx',
    loop: false,
    spatial: true,
    fallbackType: 'heal_chime',
    synthLayer: 'heal_shimmer',
  },
  emp_heal_interrupt: {
    src: 'assets/audio/sfx/world/emp_heal_interrupt.mp3',
    gain: 0.96,
    pitchJitter: 0.05,
    cooldownMs: 120,
    maxVoices: 2,
    bus: 'sfx',
    loop: false,
    spatial: true,
    fallbackType: 'metal_clatter',
    synthLayer: 'metal_ring',
  },
  emp_exhausted: {
    src: 'assets/audio/sfx/world/emp_exhausted.mp3',
    gain: 0.9,
    pitchJitter: 0.04,
    cooldownMs: 350,
    maxVoices: 1,
    bus: 'sfx',
    loop: false,
    spatial: true,
    fallbackType: 'stamina_gasp',
    synthLayer: 'exhaust_heartbeat',
  },
  emp_defeated: {
    src: 'assets/audio/sfx/world/emp_defeated.mp3',
    gain: 0.95,
    pitchJitter: 0.03,
    cooldownMs: 250,
    maxVoices: 2,
    bus: 'sfx',
    loop: false,
    spatial: true,
    fallbackType: 'body_collapse',
    synthLayer: 'defeat_sub',
  },

  // =========================================================================
  // 2. BESPOKE ALL-13 EMPLOYEE WEAPON SIGNATURES
  // =========================================================================
  emp_lanyard_whip: {
    src: 'assets/audio/sfx/world/emp_lanyard_whip.mp3',
    gain: 0.84,
    pitchJitter: 0.08,
    cooldownMs: 65,
    maxVoices: 3,
    bus: 'sfx',
    loop: false,
    spatial: true,
    fallbackType: 'whip_crack',
  },
  emp_stylus_zip: {
    src: 'assets/audio/sfx/world/emp_stylus_zip.mp3',
    gain: 0.8,
    pitchJitter: 0.09,
    cooldownMs: 55,
    maxVoices: 4,
    bus: 'sfx',
    loop: false,
    spatial: true,
    fallbackType: 'blade_light',
  },
  emp_dual_dash_slash: {
    src: 'assets/audio/sfx/world/emp_dual_dash_slash.mp3',
    gain: 0.86,
    pitchJitter: 0.07,
    cooldownMs: 70,
    maxVoices: 3,
    bus: 'sfx',
    loop: false,
    spatial: true,
    fallbackType: 'blade_light',
  },
  emp_mine_arm: {
    src: 'assets/audio/sfx/world/emp_mine_arm.mp3',
    gain: 0.82,
    pitchJitter: 0.03,
    cooldownMs: 90,
    maxVoices: 3,
    bus: 'sfx',
    loop: false,
    spatial: true,
    fallbackType: 'tech_beep',
    synthLayer: 'mine_ping',
  },
  emp_mine_blast: {
    src: 'assets/audio/sfx/world/emp_mine_blast.mp3',
    gain: 0.94,
    pitchJitter: 0.05,
    cooldownMs: 80,
    maxVoices: 3,
    bus: 'sfx',
    loop: false,
    spatial: true,
    fallbackType: 'electric_blast',
    synthLayer: 'electric_snap',
  },
  emp_greatshield_bash: {
    src: 'assets/audio/sfx/world/emp_greatshield_bash.mp3',
    gain: 0.92,
    pitchJitter: 0.05,
    cooldownMs: 90,
    maxVoices: 2,
    bus: 'sfx',
    loop: false,
    spatial: true,
    fallbackType: 'shield_clang',
  },
  emp_prism_blades: {
    src: 'assets/audio/sfx/world/emp_prism_blades.mp3',
    gain: 0.86,
    pitchJitter: 0.07,
    cooldownMs: 60,
    maxVoices: 3,
    bus: 'sfx',
    loop: false,
    spatial: true,
    fallbackType: 'crystal_slash',
    synthLayer: 'prism_shimmer',
  },
  emp_katana_draw: {
    src: 'assets/audio/sfx/world/emp_katana_draw.mp3',
    gain: 0.88,
    pitchJitter: 0.04,
    cooldownMs: 80,
    maxVoices: 2,
    bus: 'sfx',
    loop: false,
    spatial: true,
    fallbackType: 'parry_ring',
    synthLayer: 'katana_shing',
  },
  emp_scythe_arc: {
    src: 'assets/audio/sfx/world/emp_scythe_arc.mp3',
    gain: 0.9,
    pitchJitter: 0.05,
    cooldownMs: 85,
    maxVoices: 3,
    bus: 'sfx',
    loop: false,
    spatial: true,
    fallbackType: 'blade_heavy',
  },
  emp_blink_warp: {
    src: 'assets/audio/sfx/world/emp_blink_warp.mp3',
    gain: 0.86,
    pitchJitter: 0.06,
    cooldownMs: 80,
    maxVoices: 3,
    bus: 'sfx',
    loop: false,
    spatial: true,
    fallbackType: 'blink_warp',
    synthLayer: 'phase_snap',
  },
  emp_wafer_greatsword: {
    src: 'assets/audio/sfx/world/emp_wafer_greatsword.mp3',
    gain: 0.94,
    pitchJitter: 0.04,
    cooldownMs: 100,
    maxVoices: 2,
    bus: 'sfx',
    loop: false,
    spatial: true,
    fallbackType: 'blade_heavy',
    synthLayer: 'prism_shimmer',
  },
  emp_twin_spear: {
    src: 'assets/audio/sfx/world/emp_twin_spear.mp3',
    gain: 0.92,
    pitchJitter: 0.05,
    cooldownMs: 70,
    maxVoices: 3,
    bus: 'sfx',
    loop: false,
    spatial: true,
    fallbackType: 'blade_heavy',
    synthLayer: 'electric_snap',
  },
  emp_auditor_chains: {
    src: 'assets/audio/sfx/world/emp_auditor_chains.mp3',
    gain: 0.92,
    pitchJitter: 0.05,
    cooldownMs: 90,
    maxVoices: 3,
    bus: 'sfx',
    loop: false,
    spatial: true,
    fallbackType: 'chain_gavel',
  },
  emp_hank_buffer: {
    src: 'assets/audio/sfx/world/emp_hank_buffer.mp3',
    gain: 0.92,
    pitchJitter: 0.04,
    cooldownMs: 110,
    maxVoices: 2,
    bus: 'sfx',
    loop: false,
    spatial: true,
    fallbackType: 'motor_slam',
  },
  emp_kyle_keyboards: {
    src: 'assets/audio/sfx/world/emp_kyle_keyboards.mp3',
    gain: 0.9,
    pitchJitter: 0.07,
    cooldownMs: 65,
    maxVoices: 3,
    bus: 'sfx',
    loop: false,
    spatial: true,
    fallbackType: 'mech_keys',
    synthLayer: 'key_clack',
  },
  emp_kyle_box_bonk: {
    src: 'assets/audio/sfx/world/emp_kyle_box_bonk.mp3',
    gain: 0.88,
    pitchJitter: 0.08,
    cooldownMs: 80,
    maxVoices: 2,
    bus: 'sfx',
    loop: false,
    spatial: true,
    fallbackType: 'box_bonk',
  },

  // =========================================================================
  // 3. PRISM PENTHOUSE ARENA DESTRUCTION, ELEVATOR & AMBIENCE
  // =========================================================================
  env_desk_smash: {
    src: 'assets/audio/sfx/world/env_desk_smash.mp3',
    gain: 0.96,
    pitchJitter: 0.05,
    cooldownMs: 90,
    maxVoices: 3,
    bus: 'sfx',
    loop: false,
    spatial: true,
    fallbackType: 'heavy_crash',
    synthLayer: 'impact_heavy',
  },
  env_glass_shatter: {
    src: 'assets/audio/sfx/world/env_glass_shatter.mp3',
    gain: 0.92,
    pitchJitter: 0.07,
    cooldownMs: 75,
    maxVoices: 4,
    bus: 'sfx',
    loop: false,
    spatial: true,
    fallbackType: 'glass_shatter',
    synthLayer: 'glass_sparkle',
  },
  env_monitor_pop: {
    src: 'assets/audio/sfx/world/env_monitor_pop.mp3',
    gain: 0.9,
    pitchJitter: 0.07,
    cooldownMs: 70,
    maxVoices: 4,
    bus: 'sfx',
    loop: false,
    spatial: true,
    fallbackType: 'electric_pop',
    synthLayer: 'electric_snap',
  },
  env_oven_burst: {
    src: 'assets/audio/sfx/world/env_oven_burst.mp3',
    gain: 1.0,
    pitchJitter: 0.03,
    cooldownMs: 160,
    maxVoices: 2,
    bus: 'sfx',
    loop: false,
    spatial: true,
    fallbackType: 'steam_burst',
    synthLayer: 'thermal_roar',
  },
  oven_ding_synergy: {
    src: 'assets/audio/sfx/world/oven_ding_synergy.mp3',
    gain: 0.95,
    pitchJitter: 0.015,
    cooldownMs: 140,
    maxVoices: 2,
    bus: 'sfx',
    loop: false,
    spatial: true,
    fallbackType: 'elevator_ding',
    synthLayer: 'oven_ding',
  },
  env_rack_topple: {
    src: 'assets/audio/sfx/world/env_rack_topple.mp3',
    gain: 0.98,
    pitchJitter: 0.05,
    cooldownMs: 110,
    maxVoices: 3,
    bus: 'sfx',
    loop: false,
    spatial: true,
    fallbackType: 'metal_crash',
    synthLayer: 'impact_heavy',
  },
  env_marble_crack: {
    src: 'assets/audio/sfx/world/env_marble_crack.mp3',
    gain: 0.94,
    pitchJitter: 0.06,
    cooldownMs: 80,
    maxVoices: 4,
    bus: 'sfx',
    loop: false,
    spatial: true,
    fallbackType: 'stone_crack',
    synthLayer: 'impact_thud',
  },
  env_skylight_open: {
    src: 'assets/audio/sfx/world/env_skylight_open.mp3',
    gain: 0.96,
    pitchJitter: 0.0,
    cooldownMs: 400,
    maxVoices: 1,
    bus: 'sfx',
    loop: false,
    spatial: false,
    fallbackType: 'hydraulic_open',
  },
  env_chandelier_rain: {
    src: 'assets/audio/sfx/world/env_chandelier_rain.mp3',
    gain: 0.94,
    pitchJitter: 0.04,
    cooldownMs: 160,
    maxVoices: 2,
    bus: 'sfx',
    loop: false,
    spatial: true,
    fallbackType: 'glass_shatter',
    synthLayer: 'glass_sparkle',
  },
  env_table_snap: {
    src: 'assets/audio/sfx/world/env_table_snap.mp3',
    gain: 0.95,
    pitchJitter: 0.05,
    cooldownMs: 120,
    maxVoices: 2,
    bus: 'sfx',
    loop: false,
    spatial: true,
    fallbackType: 'wood_crack',
    synthLayer: 'impact_heavy',
  },
  env_breaker_off: {
    src: 'assets/audio/sfx/world/env_breaker_off.mp3',
    gain: 0.72,
    pitchJitter: 0.04,
    cooldownMs: 250,
    maxVoices: 2,
    bus: 'sfx',
    loop: false,
    spatial: false,
    fallbackType: 'power_down',
    synthLayer: 'breaker_drop',
  },
  env_jacket_vault: {
    src: 'assets/audio/sfx/world/env_jacket_vault.mp3',
    gain: 0.94,
    pitchJitter: 0.04,
    cooldownMs: 140,
    maxVoices: 2,
    bus: 'sfx',
    loop: false,
    spatial: true,
    fallbackType: 'glass_shatter',
    synthLayer: 'glass_sparkle',
  },
  env_elevator_ding: {
    src: 'assets/audio/sfx/world/env_elevator_ding.mp3',
    gain: 0.84,
    pitchJitter: 0.0,
    cooldownMs: 300,
    maxVoices: 1,
    bus: 'sfx',
    loop: false,
    spatial: true,
    fallbackType: 'elevator_ding',
    synthLayer: 'elevator_bell',
  },
  env_elevator_doors: {
    src: 'assets/audio/sfx/world/env_elevator_doors.mp3',
    gain: 0.72,
    pitchJitter: 0.02,
    cooldownMs: 250,
    maxVoices: 1,
    bus: 'sfx',
    loop: false,
    spatial: true,
    fallbackType: 'door_slide',
  },
  env_debris_glass: {
    src: 'assets/audio/sfx/world/env_debris_glass.mp3',
    gain: 0.56,
    pitchJitter: 0.14,
    cooldownMs: 65,
    maxVoices: 4,
    bus: 'sfx',
    loop: false,
    spatial: true,
    fallbackType: 'glass_tinkle',
  },
  env_debris_metal: {
    src: 'assets/audio/sfx/world/env_debris_metal.mp3',
    gain: 0.6,
    pitchJitter: 0.12,
    cooldownMs: 65,
    maxVoices: 4,
    bus: 'sfx',
    loop: false,
    spatial: true,
    fallbackType: 'metal_clatter',
  },
  env_debris_marble: {
    src: 'assets/audio/sfx/world/env_debris_marble.mp3',
    gain: 0.64,
    pitchJitter: 0.12,
    cooldownMs: 70,
    maxVoices: 4,
    bus: 'sfx',
    loop: false,
    spatial: true,
    fallbackType: 'stone_rubble',
  },
  env_thunder_distant: {
    src: 'assets/audio/sfx/world/env_thunder_distant.mp3',
    gain: 0.68,
    pitchJitter: 0.08,
    cooldownMs: 800,
    maxVoices: 2,
    bus: 'ambient',
    loop: false,
    spatial: false,
    fallbackType: 'thunder_rumble',
  },
  amb_penthouse_p1: {
    src: 'assets/audio/sfx/world/amb_penthouse_p1.mp3',
    gain: 0.36,
    pitchJitter: 0.0,
    cooldownMs: 0,
    maxVoices: 1,
    bus: 'ambient',
    loop: true,
    spatial: false,
    fallbackType: 'amb_p1',
  },
  amb_penthouse_p2: {
    src: 'assets/audio/sfx/world/amb_penthouse_p2.mp3',
    gain: 0.46,
    pitchJitter: 0.0,
    cooldownMs: 0,
    maxVoices: 1,
    bus: 'ambient',
    loop: true,
    spatial: false,
    fallbackType: 'amb_p2',
  },
  amb_penthouse_empty: {
    src: 'assets/audio/sfx/world/amb_penthouse_empty.mp3',
    gain: 0.42,
    pitchJitter: 0.0,
    cooldownMs: 0,
    maxVoices: 1,
    bus: 'ambient',
    loop: true,
    spatial: false,
    fallbackType: 'amb_empty',
  },

  // =========================================================================
  // 4. WORKLINK 100% ORIGINAL UI & MEETING SFX (ZERO THIRD-PARTY SOUNDS!)
  // =========================================================================
  ui_call_join: {
    src: 'assets/audio/sfx/world/ui_call_join.mp3',
    gain: 0.78,
    pitchJitter: 0.0,
    cooldownMs: 120,
    maxVoices: 2,
    bus: 'ui',
    loop: false,
    spatial: false,
    fallbackType: 'ui_chime_up',
    synthLayer: 'prism_join',
  },
  ui_tile_leave: {
    src: 'assets/audio/sfx/world/ui_tile_leave.mp3',
    gain: 0.82,
    pitchJitter: 0.01,
    cooldownMs: 120,
    maxVoices: 2,
    bus: 'ui',
    loop: false,
    spatial: false,
    fallbackType: 'ui_chime_down',
    synthLayer: 'prism_leave',
  },
  ui_chat_ping: {
    src: 'assets/audio/sfx/world/ui_chat_ping.mp3',
    gain: 0.56,
    pitchJitter: 0.03,
    cooldownMs: 140,
    maxVoices: 2,
    bus: 'ui',
    loop: false,
    spatial: false,
    fallbackType: 'ui_ping',
    synthLayer: 'prism_chat',
  },
  ui_hand_raise: {
    src: 'assets/audio/sfx/world/ui_hand_raise.mp3',
    gain: 0.66,
    pitchJitter: 0.02,
    cooldownMs: 140,
    maxVoices: 2,
    bus: 'ui',
    loop: false,
    spatial: false,
    fallbackType: 'ui_pluck',
    synthLayer: 'prism_hand',
  },
  ui_mute_toggle: {
    src: 'assets/audio/sfx/world/ui_mute_toggle.mp3',
    gain: 0.68,
    pitchJitter: 0.02,
    cooldownMs: 60,
    maxVoices: 2,
    bus: 'ui',
    loop: false,
    spatial: false,
    fallbackType: 'ui_switch',
  },
  ui_hover: {
    src: 'assets/audio/sfx/world/ui_hover.mp3',
    gain: 0.36,
    pitchJitter: 0.04,
    cooldownMs: 35,
    maxVoices: 2,
    bus: 'ui',
    loop: false,
    spatial: false,
    fallbackType: 'ui_tick',
  },
  ui_click: {
    src: 'assets/audio/sfx/world/ui_click.mp3',
    gain: 0.68,
    pitchJitter: 0.02,
    cooldownMs: 45,
    maxVoices: 3,
    bus: 'ui',
    loop: false,
    spatial: false,
    fallbackType: 'ui_click',
  },
  ui_phase_banner: {
    src: 'assets/audio/sfx/world/ui_phase_banner.mp3',
    gain: 0.96,
    pitchJitter: 0.0,
    cooldownMs: 500,
    maxVoices: 1,
    bus: 'ui',
    loop: false,
    spatial: false,
    fallbackType: 'banner_boom',
    synthLayer: 'seraph_chord',
  },
  ui_achievement: {
    src: 'assets/audio/sfx/world/ui_achievement.mp3',
    gain: 0.84,
    pitchJitter: 0.0,
    cooldownMs: 250,
    maxVoices: 2,
    bus: 'ui',
    loop: false,
    spatial: false,
    fallbackType: 'achievement',
    synthLayer: 'prism_achieve',
  },
  ui_learning_alert: {
    src: 'assets/audio/sfx/world/ui_learning_alert.mp3',
    gain: 0.76,
    pitchJitter: 0.02,
    cooldownMs: 220,
    maxVoices: 2,
    bus: 'ui',
    loop: false,
    spatial: false,
    fallbackType: 'learning_ping',
    synthLayer: 'prism_learn',
  },
  ui_chair_takeover: {
    src: 'assets/audio/sfx/world/ui_chair_takeover.mp3',
    gain: 0.88,
    pitchJitter: 0.0,
    cooldownMs: 400,
    maxVoices: 1,
    bus: 'ui',
    loop: false,
    spatial: false,
    fallbackType: 'chair_takeover',
  },
  ui_call_glitch_panic: {
    src: 'assets/audio/sfx/world/ui_call_glitch_panic.mp3',
    gain: 0.82,
    pitchJitter: 0.02,
    cooldownMs: 350,
    maxVoices: 1,
    bus: 'ui',
    loop: false,
    spatial: false,
    fallbackType: 'ui_panic',
    synthLayer: 'panic_pings',
  },
  ui_secret_calendar: {
    src: 'assets/audio/sfx/world/ui_secret_calendar.mp3',
    gain: 0.92,
    pitchJitter: 0.0,
    cooldownMs: 400,
    maxVoices: 1,
    bus: 'ui',
    loop: false,
    spatial: false,
    fallbackType: 'secret_chime',
    synthLayer: 'secret_warp',
  },
  ui_broadcast_start: {
    src: 'assets/audio/sfx/world/ui_broadcast_start.mp3',
    gain: 0.82,
    pitchJitter: 0.0,
    cooldownMs: 300,
    maxVoices: 1,
    bus: 'ui',
    loop: false,
    spatial: false,
    fallbackType: 'ui_chime_up',
    synthLayer: 'prism_join',
  },
  ui_you_are_alone: {
    src: 'assets/audio/sfx/world/ui_you_are_alone.mp3',
    gain: 0.86,
    pitchJitter: 0.0,
    cooldownMs: 500,
    maxVoices: 1,
    bus: 'ui',
    loop: false,
    spatial: false,
    fallbackType: 'alone_chime',
    synthLayer: 'alone_bell',
  },
  worklink_mute_all: {
    src: 'assets/audio/sfx/world/worklink_mute_all.mp3',
    gain: 0.9,
    pitchJitter: 0.0,
    cooldownMs: 220,
    maxVoices: 1,
    bus: 'ui',
    loop: false,
    spatial: false,
    fallbackType: 'ui_switch',
    synthLayer: 'mute_all_sweep',
  },
});

/** Aliases so alternate naming from arena, employees, UI, or cinematics resolves cleanly */
export const WORLD_SFX_ALIASES = Object.freeze({
  // Employee aliases
  employee_dash: 'emp_dash',
  employee_roll: 'emp_roll',
  employee_dodge: 'emp_roll',
  employee_step: 'emp_step',
  employee_footstep: 'emp_step',
  employee_swing: 'emp_swing_light',
  employee_swing_light: 'emp_swing_light',
  employee_swing_heavy: 'emp_swing_heavy',
  employee_hit_boss: 'emp_hit_boss',
  employee_block: 'emp_block',
  employee_parry: 'emp_parry',
  employee_guard_break: 'emp_guard_break',
  emp_shield_break: 'emp_guard_break',
  employee_heal: 'emp_flask_sip',
  emp_heal_start: 'emp_flask_sip',
  emp_heal: 'emp_flask_sip',
  emp_heal_interrupted: 'emp_heal_interrupt',
  employee_exhausted: 'emp_exhausted',
  emp_stamina_empty: 'emp_exhausted',
  employee_defeated: 'emp_defeated',
  emp_death: 'emp_defeated',
  emp_hit: 'emp_hit_taken_light',
  emp_hit_heavy: 'emp_hit_taken_heavy',
  emp_blink: 'emp_blink_warp',
  emp_mine_spawn: 'emp_mine_arm',
  emp_mine_detonate: 'emp_mine_blast',

  // Arena & destruction aliases
  prop_desk: 'env_desk_smash',
  prop_glass: 'env_glass_shatter',
  prop_monitor: 'env_monitor_pop',
  prop_oven: 'env_oven_burst',
  gpu_oven_thermal_burst: 'env_oven_burst',
  prop_rack: 'env_rack_topple',
  prop_server_rack: 'env_rack_topple',
  prop_marble: 'env_marble_crack',
  prop_pillar: 'env_marble_crack',
  prop_table: 'env_table_snap',
  prop_glass_case: 'env_jacket_vault',
  jacket_scatter: 'env_jacket_vault',
  glass_shatter: 'env_glass_shatter',
  elevator_ding: 'env_elevator_ding',
  elevator_open: 'env_elevator_doors',
  skylight_open: 'env_skylight_open',
  office_power_down: 'env_breaker_off',
  lights_off: 'env_breaker_off',
  chandelier_crash: 'env_chandelier_rain',
  thunder: 'env_thunder_distant',

  // WorkLink & UI aliases
  worklink_join: 'ui_call_join',
  worklink_leave: 'ui_tile_leave',
  worklink_tile_dark: 'ui_tile_leave',
  worklink_chat: 'ui_chat_ping',
  worklink_hand: 'ui_hand_raise',
  worklink_mute: 'ui_mute_toggle',
  worklink_learning: 'ui_learning_alert',
  worklink_panic: 'ui_call_glitch_panic',
  worklink_alone: 'ui_you_are_alone',
  worklink_broadcast: 'ui_broadcast_start',
  worklink_slide_flash: 'ui_broadcast_start',
  worklink_rec_on: 'ui_call_join',
  worklink_rec_off: 'ui_mute_toggle',
  oven_thermal_burst: 'env_oven_burst',
  menu_hover: 'ui_hover',
  menu_click: 'ui_click',
  menu_select: 'ui_click',
  menu_back: 'ui_mute_toggle',
  secret_trigger: 'ui_secret_calendar',
  chair_takeover: 'ui_chair_takeover',

  // Bespoke Secret A Quinn Hale (emp-11-auditor.js) & Chloe (emp-02-chloe.js) cue aliases
  emp_02_chloe: 'emp_stylus_zip',
  auditor_chain_lash: 'emp_auditor_chains',
  auditor_chain_snap: 'emp_guard_break',
  auditor_gavel_slam: 'emp_auditor_chains',
  auditor_gavel_verdict: 'emp_auditor_chains',
  auditor_stamp_snap: 'emp_block',
  auditor_tether_latch: 'emp_auditor_chains',

  // Cross-Attack Synergy SFX aliases (src/systems/attack-synergies.js)
  synergy_flash_boil: 'env_oven_burst',
  synergy_railgun_shatter: 'emp_mine_blast',
  synergy_prism_refract: 'emp_prism_blades',
  synergy_vent_purge: 'env_skylight_open',
  synergy_frame_glitch: 'emp_blink_warp',
  synergy_frame_slash: 'emp_prism_blades',
  synergy_oki_stamp: 'emp_auditor_chains',
  synergy_frame_trap: 'emp_guard_break',
  synergy_hostile_acq: 'env_desk_smash',
  synergy_coverage_denied: 'emp_heal_interrupt',
  synergy_flow_chord: 'ui_achievement',
});

/**
 * Resolve canonical ID or alias to a WORLD_SFX_MANIFEST key.
 * @param {string} id
 * @returns {string|null}
 */
export function resolveWorldSfxId(id) {
  if (!id || typeof id !== 'string') return null;
  if (WORLD_SFX_MANIFEST[id]) return id;
  const normalized = id.trim().toLowerCase().replace(/-/g, '_');
  if (WORLD_SFX_MANIFEST[normalized]) return normalized;
  return WORLD_SFX_ALIASES[normalized] || WORLD_SFX_ALIASES[id] || null;
}

// =========================================================================
// SHARED PROCEDURAL WEB AUDIO SYNTH LAYERS (HYBRID ENHANCER + ZERO-LATENCY FALLBACK)
// =========================================================================

/** @type {WeakMap<AudioContext, AudioBuffer>} */
const _noiseCache = new WeakMap();

/**
 * Get a cached 1.5s white-noise AudioBuffer for a given AudioContext.
 * @param {AudioContext} ctx
 */
export function getSharedNoiseBuffer(ctx) {
  let buf = _noiseCache.get(ctx);
  if (buf) return buf;
  const sr = ctx.sampleRate || 48000;
  const len = Math.floor(sr * 1.5);
  buf = ctx.createBuffer(1, len, sr);
  const data = buf.getChannelData(0);
  // Deterministic fast LCG so results are crisp and allocation-free after first call
  let seed = 0x51a7f3c9;
  for (let i = 0; i < len; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    data[i] = (seed / 0xffffffff) * 2 - 1;
  }
  _noiseCache.set(ctx, buf);
  return buf;
}

/**
 * Helper to play a glassy Lydian/Maj9 prism bell note (100% original WorkLink timbre).
 * @param {AudioContext} ctx
 * @param {AudioNode} dest
 * @param {number} freq
 * @param {number} startTime
 * @param {number} dur
 * @param {number} amp
 */
export function playPrismBellNote(ctx, dest, freq, startTime, dur, amp) {
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const gain = ctx.createGain();
  osc1.type = 'sine';
  osc2.type = 'triangle';
  osc1.frequency.setValueAtTime(freq, startTime);
  osc2.frequency.setValueAtTime(freq * 2.756, startTime); // glassy marimba/crystal partial

  const g2 = ctx.createGain();
  g2.gain.setValueAtTime(amp * 0.24, startTime);
  g2.gain.exponentialRampToValueAtTime(0.0001, startTime + Math.min(0.18, dur * 0.45));

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(amp, startTime + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

  osc1.connect(gain);
  osc2.connect(g2);
  g2.connect(gain);
  gain.connect(dest);

  osc1.start(startTime);
  osc2.start(startTime);
  osc1.stop(startTime + dur + 0.02);
  osc2.stop(startTime + dur + 0.02);
}

/**
 * Plays a subtle procedural Web Audio punch/shimmer layer (when sample is present, mix=0.28)
 * OR a full expressive standalone procedural sound (when opts.fallbackOnly = true, mix=1.0).
 *
 * @param {AudioContext} ctx
 * @param {AudioNode} dest
 * @param {string} id
 * @param {{gain?: number, pitch?: number, fallbackOnly?: boolean, intensity?: number}} [opts]
 * @returns {boolean} true if a synth layer was played
 */
export function playWorldSynthLayer(ctx, dest, id, opts = {}) {
  if (!ctx || !dest) return false;
  const canonical = resolveWorldSfxId(id) || id;
  const entry = WORLD_SFX_MANIFEST[canonical];
  const layer = entry?.synthLayer || entry?.fallbackType || canonical;
  const fallbackOnly = Boolean(opts.fallbackOnly);
  const baseMix = fallbackOnly ? 0.85 : 0.24;
  const vol = Math.max(0.02, Math.min(1.2, (opts.gain ?? 1.0) * baseMix * (opts.intensity ?? 1.0)));
  const pitch = opts.pitch ?? 1.0;
  const now = ctx.currentTime;

  try {
    switch (layer) {
      case 'parry_shing':
      case 'parry_ring': {
        // Sekiro-inspired singing high-carbon steel shimmer chord (pure procedural harmonics)
        const freqs = [1568, 2349, 3520, 4978];
        freqs.forEach((f, idx) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
          osc.frequency.setValueAtTime(f * pitch, now);
          osc.frequency.exponentialRampToValueAtTime(f * pitch * 0.992, now + 0.85);
          const a = vol * (0.34 / (idx + 1));
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(a, now + 0.004);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.65 + idx * 0.12);
          osc.connect(g);
          g.connect(dest);
          osc.start(now);
          osc.stop(now + 0.95);
        });
        return true;
      }

      case 'katana_shing': {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(1950 * pitch, now);
        osc.frequency.exponentialRampToValueAtTime(3420 * pitch, now + 0.22);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(vol * 0.28, now + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
        osc.connect(g);
        g.connect(dest);
        osc.start(now);
        osc.stop(now + 0.38);
        return true;
      }

      case 'guard_shatter':
      case 'guard_break': {
        // Sub-drop + metallic dissonance ring
        const sub = ctx.createOscillator();
        const subG = ctx.createGain();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(135, now);
        sub.frequency.exponentialRampToValueAtTime(34, now + 0.48);
        subG.gain.setValueAtTime(vol * 0.72, now);
        subG.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
        sub.connect(subG);
        subG.connect(dest);
        sub.start(now);
        sub.stop(now + 0.58);

        [890, 1275, 2110].forEach((f, i) => {
          playPrismBellNote(ctx, dest, f * pitch, now + i * 0.015, 0.42, vol * 0.22);
        });
        return true;
      }

      case 'thermos_pop':
      case 'flask_sip': {
        // Unmistakable high-clarity thermos pop + rising espresso shimmer cue
        const pop = ctx.createOscillator();
        const pg = ctx.createGain();
        pop.type = 'sine';
        pop.frequency.setValueAtTime(520 * pitch, now);
        pop.frequency.exponentialRampToValueAtTime(1480 * pitch, now + 0.045);
        pg.gain.setValueAtTime(vol * 0.45, now);
        pg.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
        pop.connect(pg);
        pg.connect(dest);
        pop.start(now);
        pop.stop(now + 0.09);
        return true;
      }

      case 'heal_shimmer':
      case 'heal_chime': {
        [587.33, 739.99, 880, 1174.66].forEach((f, i) => {
          playPrismBellNote(ctx, dest, f * pitch, now + i * 0.055, 0.45, vol * 0.24);
        });
        return true;
      }

      case 'exhaust_heartbeat':
      case 'stamina_gasp': {
        // Double muffled low-pass heartbeat thump signaling empty stamina!
        [0.0, 0.26].forEach((offset, i) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(i === 0 ? 74 : 62, now + offset);
          osc.frequency.exponentialRampToValueAtTime(34, now + offset + 0.16);
          g.gain.setValueAtTime(0.0001, now + offset);
          g.gain.linearRampToValueAtTime(vol * (i === 0 ? 0.58 : 0.42), now + offset + 0.018);
          g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.2);
          osc.connect(g);
          g.connect(dest);
          osc.start(now + offset);
          osc.stop(now + offset + 0.22);
        });
        return true;
      }

      case 'impact_heavy':
      case 'defeat_sub': {
        const sub = ctx.createOscillator();
        const g = ctx.createGain();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(110 * pitch, now);
        sub.frequency.exponentialRampToValueAtTime(32, now + 0.38);
        g.gain.setValueAtTime(vol * 0.65, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
        sub.connect(g);
        g.connect(dest);
        sub.start(now);
        sub.stop(now + 0.45);
        return true;
      }

      case 'impact_thud':
      case 'impact_snap':
      case 'roll_thump': {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(145 * pitch, now);
        osc.frequency.exponentialRampToValueAtTime(48, now + 0.11);
        g.gain.setValueAtTime(vol * 0.48, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
        osc.connect(g);
        g.connect(dest);
        osc.start(now);
        osc.stop(now + 0.15);
        return true;
      }

      case 'air_zip':
      case 'iframe_slice':
      case 'whoosh_light':
      case 'whoosh_sharp': {
        const src = ctx.createBufferSource();
        src.buffer = getSharedNoiseBuffer(ctx);
        const filt = ctx.createBiquadFilter();
        filt.type = 'bandpass';
        filt.Q.value = 3.2;
        filt.frequency.setValueAtTime(1600 * pitch, now);
        filt.frequency.exponentialRampToValueAtTime(420 * pitch, now + 0.16);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(vol * 0.42, now + 0.025);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
        src.connect(filt);
        filt.connect(g);
        g.connect(dest);
        src.start(now);
        src.stop(now + 0.2);
        return true;
      }

      case 'glass_sparkle':
      case 'glass_shatter': {
        // High crystalline shard scatter micro-sparkle
        const count = fallbackOnly ? 8 : 4;
        for (let i = 0; i < count; i++) {
          const dt = i * 0.038 + Math.random() * 0.025;
          const freq = (2400 + Math.random() * 3200) * pitch;
          playPrismBellNote(ctx, dest, freq, now + dt, 0.11 + Math.random() * 0.09, vol * 0.18);
        }
        return true;
      }

      case 'electric_snap':
      case 'electric_pop':
      case 'electric_blast': {
        const src = ctx.createBufferSource();
        src.buffer = getSharedNoiseBuffer(ctx);
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 2200;
        const g = ctx.createGain();
        g.gain.setValueAtTime(vol * 0.45, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
        src.connect(hp);
        hp.connect(g);
        g.connect(dest);
        src.start(now);
        src.stop(now + 0.26);
        return true;
      }

      case 'thermal_roar':
      case 'steam_burst': {
        const src = ctx.createBufferSource();
        src.buffer = getSharedNoiseBuffer(ctx);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.Q.value = 0.8;
        bp.frequency.setValueAtTime(900, now);
        bp.frequency.exponentialRampToValueAtTime(2400, now + 0.55);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(vol * 0.45, now + 0.05);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);
        src.connect(bp);
        bp.connect(g);
        g.connect(dest);
        src.start(now);
        src.stop(now + 0.76);
        return true;
      }

      case 'breaker_drop':
      case 'power_down': {
        // Descending 120Hz -> 38Hz fluorescent hum dying into silence
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 320;
        osc.frequency.setValueAtTime(120, now + 0.05);
        osc.frequency.exponentialRampToValueAtTime(34, now + 0.9);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(vol * 0.34, now + 0.06);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);
        osc.connect(lp);
        lp.connect(g);
        g.connect(dest);
        osc.start(now);
        osc.stop(now + 1.0);
        return true;
      }

      case 'elevator_bell':
      case 'elevator_ding': {
        // Luxury penthouse brass G5 -> C6 bell
        playPrismBellNote(ctx, dest, 783.99, now, 0.85, vol * 0.32);
        playPrismBellNote(ctx, dest, 1046.5, now + 0.22, 1.1, vol * 0.38);
        return true;
      }

      case 'prism_shimmer':
      case 'mine_ping':
      case 'tech_beep': {
        const freqs = layer === 'mine_ping' || layer === 'tech_beep' ? [1320, 1568, 1975] : [1174.66, 1760];
        freqs.forEach((f, i) => {
          playPrismBellNote(ctx, dest, f * pitch, now + i * 0.085, 0.16, vol * 0.24);
        });
        return true;
      }

      case 'phase_snap':
      case 'blink_warp': {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(320 * pitch, now);
        osc.frequency.exponentialRampToValueAtTime(1920 * pitch, now + 0.09);
        g.gain.setValueAtTime(vol * 0.38, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
        osc.connect(g);
        g.connect(dest);
        osc.start(now);
        osc.stop(now + 0.16);
        return true;
      }

      case 'key_clack':
      case 'mech_keys': {
        // Tactile mechanical switch rapid-fire micro-clacks
        for (let i = 0; i < 4; i++) {
          const t = now + i * 0.048;
          playPrismBellNote(ctx, dest, (1850 + (i % 3) * 240) * pitch, t, 0.025, vol * 0.28);
        }
        return true;
      }

      // 100% ORIGINAL WORKLINK "EMERALD PRISM" CHIMES (D Lydian / Maj9 — bespoke intervals)
      case 'prism_join':
      case 'ui_chime_up': {
        playPrismBellNote(ctx, dest, 587.33, now, 0.42, vol * 0.3);        // D5
        playPrismBellNote(ctx, dest, 739.99, now + 0.085, 0.46, vol * 0.32); // F#5
        playPrismBellNote(ctx, dest, 880.0, now + 0.17, 0.65, vol * 0.36);   // A5
        return true;
      }

      case 'prism_leave':
      case 'ui_chime_down': {
        playPrismBellNote(ctx, dest, 659.25, now, 0.34, vol * 0.28);        // E5
        playPrismBellNote(ctx, dest, 440.0, now + 0.11, 0.52, vol * 0.3);    // A4
        return true;
      }

      case 'prism_chat':
      case 'ui_ping': {
        playPrismBellNote(ctx, dest, 1174.66 * pitch, now, 0.19, vol * 0.28); // D6
        return true;
      }

      case 'prism_hand':
      case 'ui_pluck': {
        playPrismBellNote(ctx, dest, 880.0, now, 0.16, vol * 0.26);
        playPrismBellNote(ctx, dest, 1318.5, now + 0.05, 0.28, vol * 0.28);
        return true;
      }

      case 'prism_learn':
      case 'learning_ping': {
        playPrismBellNote(ctx, dest, 1046.5, now, 0.1, vol * 0.26);
        playPrismBellNote(ctx, dest, 1479.98, now + 0.08, 0.26, vol * 0.32); // C6 -> F#6 analytical tritone sparkle
        return true;
      }

      case 'prism_achieve':
      case 'achievement': {
        [587.33, 739.99, 987.77, 1318.51].forEach((f, i) => {
          playPrismBellNote(ctx, dest, f, now + i * 0.075, 0.72, vol * 0.3);
        });
        return true;
      }

      case 'seraph_chord':
      case 'banner_boom': {
        const sub = ctx.createOscillator();
        const sg = ctx.createGain();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(92, now);
        sub.frequency.exponentialRampToValueAtTime(36, now + 0.9);
        sg.gain.setValueAtTime(vol * 0.65, now);
        sg.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);
        sub.connect(sg);
        sg.connect(dest);
        sub.start(now);
        sub.stop(now + 1.15);
        [293.66, 440, 554.37, 880].forEach((f, i) => {
          playPrismBellNote(ctx, dest, f, now + 0.03 * i, 1.3, vol * 0.2);
        });
        return true;
      }

      case 'panic_pings':
      case 'ui_panic': {
        [1046, 1318, 987, 1480, 1174].forEach((f, i) => {
          playPrismBellNote(ctx, dest, f, now + i * 0.095, 0.15, vol * 0.22);
        });
        return true;
      }

      case 'secret_warp':
      case 'secret_chime': {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, now);
        osc.frequency.exponentialRampToValueAtTime(622.25, now + 0.95); // detuned downward warp
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(vol * 0.34, now + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);
        osc.connect(g);
        g.connect(dest);
        osc.start(now);
        osc.stop(now + 1.15);
        return true;
      }

      case 'alone_bell':
      case 'alone_chime': {
        playPrismBellNote(ctx, dest, 587.33, now + 0.06, 2.2, vol * 0.28);
        return true;
      }

      case 'oven_ding': {
        // Comedic luxury oven bell DING! + emerald harmonic sparkle
        playPrismBellNote(ctx, dest, 2093.0, now, 0.95, vol * 0.42);
        playPrismBellNote(ctx, dest, 4186.0, now + 0.01, 0.55, vol * 0.22);
        return true;
      }

      case 'mute_all_sweep': {
        // Authoritative executive vacuum-silence power-down sweep
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(760, now);
        osc.frequency.exponentialRampToValueAtTime(110, now + 0.32);
        g.gain.setValueAtTime(vol * 0.42, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
        osc.connect(g);
        g.connect(dest);
        osc.start(now);
        osc.stop(now + 0.38);
        return true;
      }

      default: {
        if (!fallbackOnly) return false;
        // Generic clean tactile tick/impact fallback
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(420 * pitch, now);
        osc.frequency.exponentialRampToValueAtTime(160 * pitch, now + 0.08);
        g.gain.setValueAtTime(vol * 0.35, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
        osc.connect(g);
        g.connect(dest);
        osc.start(now);
        osc.stop(now + 0.12);
        return true;
      }
    }
  } catch {
    return false;
  }
}

export default WORLD_SFX_MANIFEST;
