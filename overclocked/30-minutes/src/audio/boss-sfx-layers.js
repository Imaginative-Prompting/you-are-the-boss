/**
 * OVERCLOCKED: THE LAST ALL-HANDS — Boss P1 & P2 Hybrid Web Audio Synth Layers
 * Owned by Session 92 (@audio). Native ESM (.js), zero dependencies, zero trademarks.
 *
 * Adds real-time parametric AAA punch on top of studio-rendered MP3 samples:
 *  - Physical sub-bass weight (48Hz -> 22Hz pitch-enveloped sine + soft saturation)
 *  - Iconic delayed-swing & unblockable-grab metallic glint chimes
 *  - Exponential pitch escalation for Hockey-Stick bar pillars, 4x Phantom echoes,
 *    Bandwidth Blink triple-pierce, and stacked server rack drops
 *  - Seraphic P2 silicon-harmonic crystal resonators & liquid-coolant cryo sweeps
 *  - Graceful full-body fallback if a sample has not finished loading yet
 */

/** Cached 2-second white noise buffer per AudioContext (WeakMap prevents leaks). */
const _noiseCache = new WeakMap();
/** Cached soft-clip waveshaper curve. */
let _softClipCurve = null;

function getNoiseBuffer(ctx) {
  let buf = _noiseCache.get(ctx);
  if (buf) return buf;
  const len = Math.max(1, Math.floor(ctx.sampleRate * 2.0));
  buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  // Deterministic fast LCG noise so tests are reproducible and ultra-fast
  let s = 0x51a7c3d9;
  for (let i = 0; i < len; i++) {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    data[i] = (s / 2147483648) - 1.0;
  }
  _noiseCache.set(ctx, buf);
  return buf;
}

function getSoftClipCurve() {
  if (_softClipCurve) return _softClipCurve;
  const n = 1024;
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = Math.tanh(x * 2.2);
  }
  _softClipCurve = curve;
  return curve;
}

function safeNow(ctx, offset = 0) {
  return Math.max(0, (ctx?.currentTime || 0) + Math.max(0, offset));
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, Number.isFinite(v) ? v : lo));
}

/**
 * Physical sub-bass impact drop (gives every boss blow colossal weight).
 */
function triggerSubDrop(ctx, dest, startTime, {
  startFreq = 86,
  endFreq = 26,
  duration = 0.38,
  gain = 0.42,
  drive = true,
} = {}) {
  const t0 = startTime;
  const t1 = t0 + duration;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(Math.max(20, startFreq), t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(18, endFreq), t0 + duration * 0.72);

  env.gain.setValueAtTime(0.0001, t0);
  env.gain.linearRampToValueAtTime(gain, t0 + 0.008);
  env.gain.exponentialRampToValueAtTime(0.0001, t1);

  if (drive) {
    const shaper = ctx.createWaveShaper();
    shaper.curve = getSoftClipCurve();
    osc.connect(shaper);
    shaper.connect(env);
  } else {
    osc.connect(env);
  }
  env.connect(dest);
  osc.start(t0);
  osc.stop(t1 + 0.02);
  osc.onended = () => {
    try { osc.disconnect(); env.disconnect(); } catch (_) {}
  };
}

/**
 * Filtered noise burst (whoosh, steam vent, plasma crackle, shatter air).
 */
function triggerNoiseSweep(ctx, dest, startTime, {
  duration = 0.35,
  filterType = 'bandpass',
  startFreq = 900,
  endFreq = 2400,
  q = 2.0,
  gain = 0.22,
  attack = 0.015,
} = {}) {
  const t0 = startTime;
  const t1 = t0 + duration;
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);
  src.loop = true;

  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.Q.setValueAtTime(q, t0);
  filter.frequency.setValueAtTime(Math.max(40, startFreq), t0);
  filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t1);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, t0);
  env.gain.linearRampToValueAtTime(gain, t0 + Math.min(attack, duration * 0.45));
  env.gain.exponentialRampToValueAtTime(0.0001, t1);

  src.connect(filter);
  filter.connect(env);
  env.connect(dest);

  const offset = (Math.random() * 1.1) % 1.2;
  src.start(t0, offset, duration + 0.02);
  src.onended = () => {
    try { src.disconnect(); filter.disconnect(); env.disconnect(); } catch (_) {}
  };
}

/**
 * Metallic / crystalline harmonic chord ping (Soulslike glint, wafer ring, prism chime, oven ding).
 */
function triggerHarmonicPing(ctx, dest, startTime, {
  freqs = [1760, 2637, 3520],
  duration = 0.5,
  gain = 0.16,
  type = 'triangle',
  pitchMult = 1.0,
  detuneSpread = 4,
  sweepRatio = 1.0,
} = {}) {
  const t0 = startTime;
  const t1 = t0 + duration;
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, t0);
  master.gain.linearRampToValueAtTime(gain, t0 + 0.006);
  master.gain.exponentialRampToValueAtTime(0.0001, t1);
  master.connect(dest);

  const oscs = [];
  for (let i = 0; i < freqs.length; i++) {
    const osc = ctx.createOscillator();
    osc.type = i === 0 ? type : 'sine';
    const f0 = Math.max(40, freqs[i] * pitchMult);
    osc.frequency.setValueAtTime(f0, t0);
    if (sweepRatio !== 1.0) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, f0 * sweepRatio), t1);
    }
    if (detuneSpread) {
      osc.detune.setValueAtTime((i - (freqs.length - 1) / 2) * detuneSpread, t0);
    }
    const g = ctx.createGain();
    g.gain.setValueAtTime(1 / (1 + i * 0.55), t0);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t1 + 0.02);
    oscs.push(osc);
  }
  if (oscs[0]) {
    oscs[0].onended = () => {
      try { master.disconnect(); } catch (_) {}
    };
  }
}

/**
 * Rising pitch charge / turbine / capacitor swell.
 */
function triggerRiser(ctx, dest, startTime, {
  duration = 0.75,
  startFreq = 110,
  endFreq = 660,
  gain = 0.16,
  type = 'sawtooth',
  cutoffStart = 300,
  cutoffEnd = 4200,
} = {}) {
  const t0 = startTime;
  const t1 = t0 + duration;
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(30, startFreq), t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), t1);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.Q.setValueAtTime(3.2, t0);
  filter.frequency.setValueAtTime(cutoffStart, t0);
  filter.frequency.exponentialRampToValueAtTime(cutoffEnd, t1);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, t0);
  env.gain.exponentialRampToValueAtTime(gain, t0 + duration * 0.88);
  env.gain.linearRampToValueAtTime(0.0001, t1);

  osc.connect(filter);
  filter.connect(env);
  env.connect(dest);
  osc.start(t0);
  osc.stop(t1 + 0.02);
  osc.onended = () => {
    try { osc.disconnect(); filter.disconnect(); env.disconnect(); } catch (_) {}
  };
}

/** Rolling multi-beat streak tracker so rapid successive hits auto-escalate musically! */
const _streakState = new Map();
function getAutoStepIndex(family, explicitStep, windowMs = 1750, maxStep = 6) {
  if (explicitStep !== undefined && explicitStep !== null && Number.isFinite(Number(explicitStep))) {
    return Math.max(0, Math.min(maxStep, Number(explicitStep)));
  }
  const now = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
  const prev = _streakState.get(family);
  const next = prev && (now - prev.t) < windowMs ? Math.min(maxStep, prev.n + 1) : 0;
  _streakState.set(family, { t: now, n: next });
  return next;
}

/**
 * Resolve any custom / legacy / attack-authored boss SFX cue string to one of our
 * 68 canonical Boss SFX IDs so BOTH studio samples and parametric synth layers fire!
 */
export function resolveBossSfxId(rawId) {
  if (!rawId || typeof rawId !== 'string') return '';
  const s = rawId.trim().toLowerCase().replace(/^sfx:/, '').replace(/-/g, '_');

  // Direct fast-path for already-canonical IDs + bespoke synergy/reactive synth profiles
  if (
    s.startsWith('p1_0') || s.startsWith('p1_1') ||
    s.startsWith('p2_0') || s.startsWith('p2_1') ||
    s.startsWith('synergy_') || s.startsWith('relic_') || s.startsWith('feel_') ||
    s === 'compliance_stamp' || s === 'facilities_brownout' ||
    s === 'boss_hold_coil' || s === 'boss_hold_snap' ||
    s === 'boss_caster_spark' || s === 'boss_blocked_cd' || s === 'boss_blocked_ult' ||
    s === 'boss_thermal_throttle' ||
    s === 'p2_chair_shatter' || s === 'p2_wings_unfurl' ||
    s === 'p2_ascend_roar' || s === 'p2_overclock_whine' ||
    s.startsWith('boss_')
  ) {
    if (s === 'boss_thermal_vent') return 'p2_09_thermal_vent';
    if (s === 'p2_09_thermal_floor') return 'p2_09_thermal_erupt';
    if (s === 'p2_02_prism_bounce') return 'p2_02_prism_beam';
    return s;
  }

  // Exact & keyword mapping for every P1 & P2 attack author's custom cues
  if (s.includes('iframe_phase')) return 'p2_06_reorg_blink';
  if (s.includes('prismlink_zap')) return 'p2_02_prism_beam';
  if (s.includes('coolant_flashboil')) return 'p1_08_coolant_ignite';
  if (s.includes('skybeam_release_glint') || s.includes('monolith_snap_glint')) return 'boss_telegraph_heavy';
  if (s.includes('supernova')) {
    if (s.includes('charge') || s.includes('ascend') || s.includes('windup')) return 'p2_12_supernova_charge';
    if (s.includes('beam') || s.includes('glass')) return 'p2_12_supernova_beams';
    if (s.includes('vent')) return 'p2_09_thermal_vent';
    if (s.includes('ring') || s.includes('detonat') || s.includes('blast') || s.includes('impact')) return 'p2_12_supernova_blast';
    if (s.includes('glint') || s.includes('spark')) return 'boss_telegraph_heavy';
    return 'p2_12_supernova_blast';
  }
  if (s.includes('skybeam')) {
    if (s.includes('vent')) return 'p2_09_thermal_vent';
    if (s.includes('lock') || s.includes('windup') || s.includes('tell') || s.includes('charge') || s.includes('plant')) return 'p2_11_skybeam_lock';
    if (s.includes('breakout') || s.includes('shockring') || s.includes('erupt') || s.includes('ignite') || s.includes('fire') || s.includes('strike')) return 'p2_11_skybeam_strike';
    if (s.includes('tier') || s.includes('intercept') || s.includes('breaker')) return 'boss_hit_heavy';
    return 'p2_11_skybeam_strike';
  }
  if (s.includes('bandwidth')) {
    if (s.includes('detonat') || s.includes('flush') || s.includes('saturation')) return 'p2_10_bandwidth_detonate';
    if (s.includes('lock')) return 'boss_telegraph_light';
    if (s.includes('impact')) return 'boss_hit_heavy';
    return 'p2_10_bandwidth_blink';
  }
  if (s.includes('thermal')) {
    if (s.includes('plunge')) return 'p2_09_thermal_plunge';
    if (s.includes('preheat') || s.includes('windup') || s.includes('telegraph') || s.includes('lock')) return 'p2_09_thermal_preheat';
    if (s.includes('vent') || s.includes('recovery')) return 'p2_09_thermal_vent';
    return 'p2_09_thermal_erupt';
  }
  if (s.includes('prism_halo') || s.includes('sawblade') || s.includes('orbital_halo') || s.includes('astrolabe')) {
    if (s.includes('burst') || s.includes('slash') || s.includes('shatter') || s.includes('lance') || s.includes('collapse') || s.includes('hit')) return 'p2_08_prism_halo_burst';
    return 'p2_08_prism_halo';
  }
  if (s.includes('monolith')) {
    if (s.includes('crush') || s.includes('slam') || s.includes('collapse') || s.includes('impact') || s.includes('detonat')) return 'p2_07_monolith_crush';
    return 'p2_07_monolith_rise';
  }
  if (s.includes('reorg')) {
    if (s.includes('blink') || s.includes('warp')) return 'p2_06_reorg_blink';
    if (s.includes('cage') || s.includes('clasp') || s.includes('lock') || s.includes('compress') || s.includes('lift')) return 'p2_06_reorg_cage';
    if (s.includes('slam') || s.includes('crater') || s.includes('impact')) return 'p2_06_reorg_slam';
    if (s.includes('guard')) return 'boss_guard_break';
    if (s.includes('glint') || s.includes('claw') || s.includes('aperture')) return 'boss_telegraph_grab';
    if (s.includes('vent') || s.includes('whiff')) return 'p2_09_thermal_vent';
    return 'p2_06_reorg_cage';
  }
  if (s.includes('matrix') || s.includes('meteor')) {
    if (s.includes('impact') || s.includes('slam') || s.includes('boom') || s.includes('detonat')) return 'p2_05_matrix_impact';
    return 'p2_05_matrix_fall';
  }
  if (s.includes('wafer') && (s.includes('judgment') || s.includes('halberd') || s.includes('cleave') || s.includes('crux') || s.includes('fissure') || s.includes('caldera') || s.includes('split_charge'))) {
    if (s.includes('charge') || s.includes('windup') || s.includes('glint') || s.includes('forge')) return 'p2_04_halberd_charge';
    if (s.includes('fissure') || s.includes('caldera') || s.includes('erupt')) return 'p2_04_halberd_fissure';
    return 'p2_04_halberd_cross';
  }
  if (s.includes('halberd')) {
    if (s.includes('charge') || s.includes('windup') || s.includes('forge')) return 'p2_04_halberd_charge';
    if (s.includes('fissure') || s.includes('erupt') || s.includes('detonat')) return 'p2_04_halberd_fissure';
    return 'p2_04_halberd_cross';
  }
  if (s.includes('fissure')) {
    if (s.includes('sizzle') || s.includes('charge')) return 'p2_09_thermal_preheat';
    return 'p2_04_halberd_fissure';
  }
  if (s.includes('maelstrom') || s.includes('fan_')) {
    if (s.includes('blast') || s.includes('boom') || s.includes('detonat') || s.includes('impact')) return 'p2_03_maelstrom_blast';
    return 'p2_03_maelstrom_suck';
  }
  if (s.includes('prism')) {
    if (s.includes('shatter') || s.includes('collapse') || s.includes('detonat') || s.includes('impact')) return 'p2_02_prism_shatter';
    if (s.includes('chime') || s.includes('lock') || s.includes('deploy') || s.includes('forge') || s.includes('crown') || s.includes('windup')) return 'p2_02_prism_chime';
    return 'p2_02_prism_beam';
  }
  if (s.includes('frame_gen') || s.includes('framegen') || s.includes('phantom')) {
    if (s.includes('echo') || s.includes('afterimage') || s.includes('phantom')) return 'p2_01_phantom_echo';
    return 'p2_01_phantom_slash';
  }
  // Phase 2 cinematic & transform aliases
  if (s.includes('chair_shatter')) return 'p2_chair_shatter';
  if (s.includes('wings') || s.includes('hex_halo')) return 'p2_wings_unfurl';
  if (s.includes('ascend') || s.includes('levitate') || s.includes('seraph_form')) return 'p2_ascend_roar';
  if (s.includes('overclock') || s.includes('init_tension')) return 'p2_overclock_whine';
  if (s.includes('cooldown_vent') || s.includes('powerdown')) return 'p2_09_thermal_vent';

  // Phase 1 attack aliases
  if (s.includes('oven')) {
    if (s.includes('telegraph') || s.includes('windup') || s.includes('ding') || s.includes('open')) return 'p1_01_oven_telegraph';
    return 'p1_01_oven_slam';
  }
  if (s.includes('cleave') || s.includes('chair_spin')) return 'p1_02_cleave_spin';
  if (s.includes('wafer')) {
    if (s.includes('split') || s.includes('fracture') || s.includes('shard') || s.includes('ricochet')) return 'p1_03_wafer_split';
    if (s.includes('windup') || s.includes('hoist') || s.includes('glint')) return 'boss_telegraph_light';
    if (s.includes('catch') || s.includes('return_snap')) return 'boss_hit_light';
    return 'p1_03_wafer_throw';
  }
  if (s.includes('hockey')) return 'p1_04_hockey_erupt';
  if (s.includes('missile') || s.includes('barrage') || s.includes('buy_more') || s.includes('crate')) {
    if (s.includes('hit') || s.includes('impact') || s.includes('boom') || s.includes('detonat')) return 'p1_05_missile_hit';
    return 'p1_05_missile_launch';
  }
  if (s.includes('grab') || s.includes('pink_slip')) {
    if (s.includes('slam') || s.includes('stamp') || s.includes('terminat') || s.includes('impact')) return 'p1_06_grab_slam';
    if (s.includes('telegraph') || s.includes('windup') || s.includes('glint')) return 'boss_telegraph_grab';
    return 'p1_06_grab_lunge';
  }
  if (s.includes('drift')) {
    if (s.includes('spool') || s.includes('windup')) return 'p1_07_drift_spool';
    if (s.includes('whip') || s.includes('brake')) return 'boss_chair_brake';
    if (s.includes('ricochet') || s.includes('shrapnel')) return 'boss_hit_heavy';
    if (s.includes('vent')) return 'p2_09_thermal_vent';
    return 'p1_07_drift_charge';
  }
  if (s.includes('coolant')) {
    if (s.includes('ignite') || s.includes('geyser') || s.includes('arc_pop') || s.includes('detonat') || s.includes('snap') || s.includes('boom')) return 'p1_08_coolant_ignite';
    if (s.includes('vent') || s.includes('steam') || s.includes('hiss')) return 'p2_09_thermal_vent';
    if (s.includes('windup') || s.includes('charge')) return 'boss_telegraph_light';
    return 'p1_08_coolant_splash';
  }
  if (s.includes('flat_org') || s.includes('combo_')) {
    if (s.includes('smash') || s.includes('monitor') || s.includes('2') || s.includes('3')) return 'p1_09_combo_smash';
    return 'p1_09_combo_whip';
  }
  if (s.includes('laser')) {
    if (s.includes('detonat') || s.includes('boom') || s.includes('impact')) return 'p1_10_laser_detonate';
    return 'p1_10_laser_sweep';
  }
  if (s.includes('rack')) {
    if (s.includes('warning') || s.includes('gantry') || s.includes('unclamp') || s.includes('windup')) return 'p1_11_rack_warning';
    if (s.includes('detonat') || s.includes('thermal')) return 'p1_11_rack_detonate';
    if (s.includes('hiss') || s.includes('coolant')) return 'p1_08_coolant_splash';
    return 'p1_11_rack_crash';
  }
  if (s.includes('quake') || s.includes('table_quake')) {
    if (s.includes('charge') || s.includes('windup')) return 'p1_12_quake_charge';
    return 'p1_12_quake_boom';
  }
  if (s.includes('flask_shatter') || s.includes('guard_break')) return 'boss_guard_break';
  if (s.includes('finisher') || s.includes('title_drop')) return 'boss_finisher_drop';

  return s;
}

/**
 * Map every canonical Boss SFX ID to a specialized real-time Web Audio synth recipe.
 * Supports BOTH `opts.gain` (AudioManager convention) and `opts.volume`, plus `opts.pan`!
 * When a studio MP3 sample is also playing, `scale` keeps the synth subtly fused (0.40).
 * When `opts.fallbackOnly === true` (MP3 missing/loading), `scale` boosts to 1.12 for full impact!
 */
export function playBossSynthLayer(ctx, dest, rawId, opts = {}) {
  if (!ctx || !dest || !rawId) return false;
  const canonicalId = resolveBossSfxId(rawId);
  const fallbackOnly = Boolean(opts.fallbackOnly);
  const vol = clamp(opts.gain ?? opts.volume ?? 1.0, 0, 2.0);
  const scale = (fallbackOnly ? 1.12 : 0.42) * vol;
  const pitch = clamp(opts.pitch ?? 1.0, 0.4, 2.5);
  const explicitStep = opts.stepIndex ?? opts.comboStep ?? opts.echoIndex ?? opts.waveIndex;
  const stepIndex = explicitStep !== undefined && explicitStep !== null
    ? Math.max(0, Number(explicitStep))
    : (
      canonicalId === 'p1_04_hockey_erupt' ? getAutoStepIndex('hockey', undefined, 1800, 6)
      : canonicalId === 'p1_05_missile_launch' ? getAutoStepIndex('missile', undefined, 1600, 8)
      : canonicalId === 'p1_11_rack_crash' ? getAutoStepIndex('rack', undefined, 2400, 3)
      : (canonicalId === 'p2_01_phantom_echo' || canonicalId === 'p2_01_framegen_echo') ? getAutoStepIndex('phantom_echo', undefined, 1400, 4)
      : (canonicalId === 'p2_02_prism_beam' || canonicalId === 'p2_02_prism_bounce') ? getAutoStepIndex('prism_bounce', undefined, 1500, 6)
      : canonicalId === 'p2_05_matrix_fall' ? getAutoStepIndex('matrix_fall', undefined, 1800, 6)
      : (canonicalId === 'p2_09_thermal_erupt' || canonicalId === 'p2_09_thermal_floor') ? getAutoStepIndex('thermal_wave', undefined, 2200, 4)
      : canonicalId === 'p2_10_bandwidth_blink' ? getAutoStepIndex('bandwidth', undefined, 1500, 3)
      : 0
    );
  const t0 = safeNow(ctx, opts.delaySec ?? 0);

  // Optional 3D stereo panning matching AudioManager's spatial pan!
  let targetDest = dest;
  const panVal = Number(opts.pan);
  if (Number.isFinite(panVal) && Math.abs(panVal) > 0.02 && typeof ctx.createStereoPanner === 'function') {
    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(clamp(panVal, -1, 1), t0);
    panner.connect(dest);
    targetDest = panner;
  }
  dest = targetDest;

  switch (canonicalId) {
    // -------------------------------------------------------------------------
    // BOSS CORE: TELEGRAPHS, GLINTS, IMPACTS, GUARD BREAK, CHAIR, FINISHER
    // -------------------------------------------------------------------------
    case 'boss_telegraph_light': {
      triggerHarmonicPing(ctx, dest, t0 + 0.06, {
        freqs: [1480, 2220], duration: 0.24, gain: 0.14 * scale, pitchMult: pitch,
      });
      triggerNoiseSweep(ctx, dest, t0, {
        duration: 0.18, startFreq: 600, endFreq: 1800, gain: 0.14 * scale,
      });
      return true;
    }
    case 'boss_telegraph_heavy': {
      // Heavy windup rumble + crisp delayed-swing glint flash
      triggerRiser(ctx, dest, t0, {
        duration: 0.52, startFreq: 72 * pitch, endFreq: 210 * pitch, gain: 0.16 * scale,
      });
      triggerHarmonicPing(ctx, dest, t0 + 0.34, {
        freqs: [1975, 2960, 3951], duration: 0.42, gain: 0.20 * scale, pitchMult: pitch,
      });
      return true;
    }
    case 'boss_telegraph_grab': {
      // Unblockable tritone warning sting + vacuum inhale (unmistakable command-grab read!)
      triggerNoiseSweep(ctx, dest, t0, {
        duration: 0.42, filterType: 'bandpass', startFreq: 3200, endFreq: 280, q: 3.5, gain: 0.20 * scale,
      });
      triggerHarmonicPing(ctx, dest, t0 + 0.18, {
        freqs: [932, 1318, 1864, 2637], duration: 0.48, gain: 0.22 * scale, type: 'sawtooth', sweepRatio: 1.04,
      });
      triggerSubDrop(ctx, dest, t0 + 0.18, {
        startFreq: 68, endFreq: 32, duration: 0.32, gain: 0.26 * scale,
      });
      return true;
    }
    case 'boss_hit_light': {
      triggerSubDrop(ctx, dest, t0, { startFreq: 110 * pitch, endFreq: 42, duration: 0.16, gain: 0.36 * scale });
      triggerNoiseSweep(ctx, dest, t0, { duration: 0.09, startFreq: 1600, endFreq: 420, gain: 0.24 * scale, attack: 0.004 });
      return true;
    }
    case 'boss_hit_heavy': {
      triggerSubDrop(ctx, dest, t0, { startFreq: 95 * pitch, endFreq: 26, duration: 0.36, gain: 0.56 * scale });
      triggerNoiseSweep(ctx, dest, t0, { duration: 0.16, filterType: 'lowpass', startFreq: 2800, endFreq: 260, gain: 0.30 * scale, attack: 0.003 });
      triggerHarmonicPing(ctx, dest, t0, { freqs: [220, 330, 587], duration: 0.22, gain: 0.14 * scale, type: 'triangle', sweepRatio: 0.72 });
      return true;
    }
    case 'boss_hitstop_crunch': {
      triggerSubDrop(ctx, dest, t0, { startFreq: 120, endFreq: 22, duration: 0.42, gain: 0.62 * scale });
      triggerHarmonicPing(ctx, dest, t0, { freqs: [140, 293, 622], duration: 0.18, gain: 0.20 * scale, type: 'sawtooth', sweepRatio: 0.55 });
      return true;
    }
    case 'boss_guard_break': {
      triggerSubDrop(ctx, dest, t0, { startFreq: 130, endFreq: 28, duration: 0.46, gain: 0.52 * scale });
      triggerHarmonicPing(ctx, dest, t0, {
        freqs: [587, 830, 1244, 2489, 3733], duration: 0.75, gain: 0.24 * scale, type: 'triangle', sweepRatio: 0.94,
      });
      triggerNoiseSweep(ctx, dest, t0, { duration: 0.28, filterType: 'highpass', startFreq: 2400, endFreq: 900, gain: 0.24 * scale, attack: 0.003 });
      return true;
    }
    case 'boss_stagger': {
      triggerSubDrop(ctx, dest, t0, { startFreq: 76, endFreq: 24, duration: 0.48, gain: 0.42 * scale });
      triggerRiser(ctx, dest, t0, { duration: 0.42, startFreq: 340, endFreq: 95, gain: 0.18 * scale });
      return true;
    }
    case 'boss_chair_spin': {
      triggerNoiseSweep(ctx, dest, t0, { duration: 0.42, startFreq: 220, endFreq: 1600, q: 2.8, gain: 0.26 * scale, attack: 0.06 });
      triggerSubDrop(ctx, dest, t0 + 0.06, { startFreq: 75, endFreq: 38, duration: 0.28, gain: 0.24 * scale });
      return true;
    }
    case 'boss_chair_brake': {
      triggerNoiseSweep(ctx, dest, t0, { duration: 0.28, filterType: 'bandpass', startFreq: 3400, endFreq: 1100, q: 5.5, gain: 0.22 * scale, attack: 0.008 });
      triggerSubDrop(ctx, dest, t0 + 0.05, { startFreq: 90, endFreq: 40, duration: 0.16, gain: 0.22 * scale });
      return true;
    }
    case 'boss_finisher_drop': {
      // Monumental slow-mo last-blow bass plunge + crystalline time-freeze halo
      triggerSubDrop(ctx, dest, t0, { startFreq: 115, endFreq: 20, duration: 1.35, gain: 0.72 * scale });
      triggerHarmonicPing(ctx, dest, t0 + 0.02, {
        freqs: [523.25, 783.99, 1046.5, 1567.98, 2093.0], duration: 1.65, gain: 0.20 * scale, type: 'sine', sweepRatio: 0.96, detuneSpread: 9,
      });
      triggerNoiseSweep(ctx, dest, t0, { duration: 0.55, filterType: 'lowpass', startFreq: 3200, endFreq: 140, gain: 0.26 * scale, attack: 0.005 });
      return true;
    }

    // -------------------------------------------------------------------------
    // PHASE 1 ATTACKS (P1-01 through P1-12)
    // -------------------------------------------------------------------------
    case 'p1_01_oven_telegraph': {
      // Classic bright mechanical kitchen oven DING! + hot thermal sizzle
      triggerNoiseSweep(ctx, dest, t0, { duration: 0.55, filterType: 'highpass', startFreq: 2600, endFreq: 4800, gain: 0.16 * scale });
      triggerHarmonicPing(ctx, dest, t0 + 0.22, {
        freqs: [2349, 4698, 7047], duration: 0.95, gain: 0.26 * scale, type: 'sine', detuneSpread: 3,
      });
      return true;
    }
    case 'p1_01_oven_slam': {
      triggerSubDrop(ctx, dest, t0, { startFreq: 98, endFreq: 24, duration: 0.55, gain: 0.60 * scale });
      triggerNoiseSweep(ctx, dest, t0 + 0.02, { duration: 0.65, filterType: 'bandpass', startFreq: 1400, endFreq: 3600, q: 1.2, gain: 0.24 * scale });
      return true;
    }
    case 'p1_02_cleave_spin': {
      triggerNoiseSweep(ctx, dest, t0, { duration: 0.52, filterType: 'bandpass', startFreq: 280, endFreq: 2200, q: 2.2, gain: 0.30 * scale, attack: 0.07 });
      triggerSubDrop(ctx, dest, t0 + 0.10, { startFreq: 105, endFreq: 30, duration: 0.36, gain: 0.45 * scale });
      return true;
    }
    case 'p1_03_wafer_throw': {
      triggerHarmonicPing(ctx, dest, t0, {
        freqs: [1318, 1975, 3136], duration: 0.42, gain: 0.18 * scale, sweepRatio: 1.22, pitchMult: pitch,
      });
      triggerNoiseSweep(ctx, dest, t0, { duration: 0.26, filterType: 'bandpass', startFreq: 1800, endFreq: 4200, q: 3.5, gain: 0.20 * scale });
      return true;
    }
    case 'p1_03_wafer_split': {
      // Shimmering prism refraction burst
      for (let k = 0; k < 3; k++) {
        triggerHarmonicPing(ctx, dest, t0 + k * 0.035, {
          freqs: [2093 + k * 420, 3136 + k * 530], duration: 0.38, gain: 0.14 * scale, sweepRatio: 0.92,
        });
      }
      return true;
    }
    case 'p1_04_hockey_erupt': {
      // Exponentially escalating stock-chart pitch per pillar! (stepIndex 0..5)
      const expMult = Math.pow(1.17, Math.min(stepIndex, 6)) * pitch;
      triggerSubDrop(ctx, dest, t0, {
        startFreq: 80 + stepIndex * 9, endFreq: 24, duration: 0.34 + stepIndex * 0.04, gain: (0.44 + stepIndex * 0.05) * scale,
      });
      triggerHarmonicPing(ctx, dest, t0, {
        freqs: [440, 659.25, 880], duration: 0.45, gain: 0.18 * scale, pitchMult: expMult, sweepRatio: 1.05,
      });
      return true;
    }
    case 'p1_05_missile_launch': {
      const mMult = Math.pow(1.06, Math.min(stepIndex, 8)) * pitch;
      triggerSubDrop(ctx, dest, t0, { startFreq: 160 * mMult, endFreq: 55, duration: 0.12, gain: 0.28 * scale });
      triggerRiser(ctx, dest, t0 + 0.02, { duration: 0.22, startFreq: 520 * mMult, endFreq: 1480 * mMult, gain: 0.12 * scale, type: 'triangle' });
      return true;
    }
    case 'p1_05_missile_hit': {
      triggerSubDrop(ctx, dest, t0, { startFreq: 105 * pitch, endFreq: 28, duration: 0.32, gain: 0.48 * scale });
      triggerNoiseSweep(ctx, dest, t0, { duration: 0.28, filterType: 'lowpass', startFreq: 2400, endFreq: 240, gain: 0.28 * scale, attack: 0.004 });
      return true;
    }
    case 'p1_06_grab_lunge': {
      triggerNoiseSweep(ctx, dest, t0, { duration: 0.34, filterType: 'bandpass', startFreq: 350, endFreq: 1900, q: 1.8, gain: 0.26 * scale });
      triggerSubDrop(ctx, dest, t0 + 0.04, { startFreq: 95, endFreq: 36, duration: 0.24, gain: 0.34 * scale });
      return true;
    }
    case 'p1_06_grab_slam': {
      // TERMINATED industrial stamp + colossal bass slam
      triggerSubDrop(ctx, dest, t0, { startFreq: 125, endFreq: 20, duration: 0.72, gain: 0.68 * scale });
      triggerHarmonicPing(ctx, dest, t0, { freqs: [146.8, 220, 440, 880], duration: 0.52, gain: 0.22 * scale, type: 'sawtooth', sweepRatio: 0.68 });
      triggerNoiseSweep(ctx, dest, t0, { duration: 0.36, filterType: 'lowpass', startFreq: 3000, endFreq: 180, gain: 0.30 * scale, attack: 0.003 });
      return true;
    }
    case 'p1_07_drift_spool': {
      triggerRiser(ctx, dest, t0, { duration: 0.60, startFreq: 140, endFreq: 860, gain: 0.20 * scale, type: 'sawtooth' });
      triggerNoiseSweep(ctx, dest, t0, { duration: 0.55, filterType: 'bandpass', startFreq: 1200, endFreq: 3800, q: 4.0, gain: 0.18 * scale });
      return true;
    }
    case 'p1_07_drift_charge': {
      triggerSubDrop(ctx, dest, t0, { startFreq: 88, endFreq: 34, duration: 0.45, gain: 0.42 * scale });
      triggerNoiseSweep(ctx, dest, t0, { duration: 0.65, filterType: 'bandpass', startFreq: 700, endFreq: 2600, q: 2.5, gain: 0.26 * scale });
      return true;
    }
    case 'p1_08_coolant_splash': {
      triggerNoiseSweep(ctx, dest, t0, { duration: 0.45, filterType: 'bandpass', startFreq: 2800, endFreq: 680, q: 2.2, gain: 0.24 * scale });
      return true;
    }
    case 'p1_08_coolant_ignite': {
      triggerSubDrop(ctx, dest, t0, { startFreq: 112, endFreq: 24, duration: 0.54, gain: 0.58 * scale });
      triggerHarmonicPing(ctx, dest, t0, { freqs: [880, 1760, 3520], duration: 0.32, gain: 0.18 * scale, type: 'sawtooth', sweepRatio: 0.45 });
      triggerNoiseSweep(ctx, dest, t0, { duration: 0.42, filterType: 'bandpass', startFreq: 3600, endFreq: 320, gain: 0.28 * scale, attack: 0.005 });
      return true;
    }
    case 'p1_09_combo_whip': {
      triggerNoiseSweep(ctx, dest, t0, { duration: 0.22, filterType: 'bandpass', startFreq: 900, endFreq: 4200, q: 2.0, gain: 0.26 * scale, attack: 0.02 });
      triggerSubDrop(ctx, dest, t0 + 0.05, { startFreq: 145, endFreq: 44, duration: 0.14, gain: 0.34 * scale });
      return true;
    }
    case 'p1_09_combo_smash': {
      triggerSubDrop(ctx, dest, t0, { startFreq: 110, endFreq: 26, duration: 0.44, gain: 0.54 * scale });
      triggerHarmonicPing(ctx, dest, t0, { freqs: [1950, 2890, 4120], duration: 0.38, gain: 0.20 * scale, sweepRatio: 0.85 });
      triggerNoiseSweep(ctx, dest, t0, { duration: 0.30, filterType: 'highpass', startFreq: 2000, endFreq: 700, gain: 0.24 * scale, attack: 0.003 });
      return true;
    }
    case 'p1_10_laser_sweep': {
      triggerRiser(ctx, dest, t0, { duration: 0.65, startFreq: 660, endFreq: 1180, gain: 0.18 * scale, type: 'sawtooth', cutoffStart: 900, cutoffEnd: 5200 });
      triggerNoiseSweep(ctx, dest, t0 + 0.05, { duration: 0.60, filterType: 'highpass', startFreq: 3200, endFreq: 4800, gain: 0.14 * scale });
      return true;
    }
    case 'p1_10_laser_detonate': {
      for (let k = 0; k < 3; k++) {
        triggerSubDrop(ctx, dest, t0 + k * 0.08, { startFreq: 108, endFreq: 28, duration: 0.26, gain: 0.40 * scale });
      }
      return true;
    }
    case 'p1_11_rack_warning': {
      // Dual gantry warning chirp + steel unclamp snap
      triggerHarmonicPing(ctx, dest, t0, { freqs: [1320, 1980], duration: 0.14, gain: 0.20 * scale });
      triggerHarmonicPing(ctx, dest, t0 + 0.20, { freqs: [1568, 2352], duration: 0.16, gain: 0.22 * scale });
      return true;
    }
    case 'p1_11_rack_crash': {
      const rackMult = Math.pow(0.92, Math.min(stepIndex, 3)) * pitch;
      triggerSubDrop(ctx, dest, t0, { startFreq: 105 * rackMult, endFreq: 20, duration: 0.62, gain: 0.64 * scale });
      triggerHarmonicPing(ctx, dest, t0, { freqs: [185, 311, 554], duration: 0.42, gain: 0.18 * scale, type: 'sawtooth', sweepRatio: 0.72 });
      return true;
    }
    case 'p1_11_rack_detonate': {
      triggerSubDrop(ctx, dest, t0, { startFreq: 118, endFreq: 22, duration: 0.56, gain: 0.60 * scale });
      triggerNoiseSweep(ctx, dest, t0, { duration: 0.45, filterType: 'bandpass', startFreq: 2600, endFreq: 380, gain: 0.28 * scale, attack: 0.004 });
      return true;
    }
    case 'p1_12_quake_charge': {
      triggerRiser(ctx, dest, t0, { duration: 0.70, startFreq: 52, endFreq: 185, gain: 0.24 * scale, type: 'sawtooth', cutoffStart: 140, cutoffEnd: 950 });
      return true;
    }
    case 'p1_12_quake_boom': {
      // 3 staggered expanding marble shockwaves!
      for (let r = 0; r < 3; r++) {
        triggerSubDrop(ctx, dest, t0 + r * 0.22, {
          startFreq: 98 - r * 14, endFreq: 20, duration: 0.56, gain: (0.66 - r * 0.12) * scale,
        });
      }
      return true;
    }

    // -------------------------------------------------------------------------
    // PHASE 2 TRANSFORMATION SPECTACLE
    // -------------------------------------------------------------------------
    case 'p2_overclock_whine': {
      triggerRiser(ctx, dest, t0, { duration: 1.6, startFreq: 110, endFreq: 1760, gain: 0.22 * scale, type: 'sawtooth', cutoffStart: 400, cutoffEnd: 6500 });
      triggerHarmonicPing(ctx, dest, t0 + 0.6, { freqs: [523.25, 1046.5, 1567.98], duration: 1.1, gain: 0.16 * scale, sweepRatio: 1.35 });
      return true;
    }
    case 'p2_chair_shatter': {
      triggerSubDrop(ctx, dest, t0, { startFreq: 130, endFreq: 22, duration: 0.65, gain: 0.64 * scale });
      triggerHarmonicPing(ctx, dest, t0, { freqs: [880, 1480, 2637, 4186], duration: 0.72, gain: 0.22 * scale, sweepRatio: 0.82 });
      triggerNoiseSweep(ctx, dest, t0, { duration: 0.50, filterType: 'highpass', startFreq: 1800, endFreq: 600, gain: 0.30 * scale, attack: 0.004 });
      return true;
    }
    case 'p2_wings_unfurl': {
      // Majestic F-minor Silicon Seraph harmonic chord + turbine ignition!
      triggerSubDrop(ctx, dest, t0, { startFreq: 95, endFreq: 24, duration: 0.90, gain: 0.56 * scale });
      triggerHarmonicPing(ctx, dest, t0 + 0.06, {
        freqs: [349.23, 523.25, 698.46, 1046.5, 1661.22], duration: 1.5, gain: 0.22 * scale, type: 'triangle', detuneSpread: 8, sweepRatio: 1.03,
      });
      triggerNoiseSweep(ctx, dest, t0 + 0.08, { duration: 0.95, filterType: 'bandpass', startFreq: 420, endFreq: 3200, q: 1.5, gain: 0.24 * scale });
      return true;
    }
    case 'p2_ascend_roar': {
      triggerSubDrop(ctx, dest, t0, { startFreq: 120, endFreq: 19, duration: 1.25, gain: 0.72 * scale });
      triggerHarmonicPing(ctx, dest, t0 + 0.04, {
        freqs: [174.61, 349.23, 523.25, 1046.5, 2093.0], duration: 1.8, gain: 0.22 * scale, type: 'sine', detuneSpread: 10,
      });
      return true;
    }

    // -------------------------------------------------------------------------
    // PHASE 2 SILICON SERAPH ATTACKS (P2-01 through P2-12, ZERO TRADEMARKS!)
    // -------------------------------------------------------------------------
    case 'p2_01_phantom_slash':
    case 'p2_01_framegen_slash': {
      triggerSubDrop(ctx, dest, t0, { startFreq: 112 * pitch, endFreq: 28, duration: 0.34, gain: 0.48 * scale });
      triggerHarmonicPing(ctx, dest, t0, { freqs: [698.46, 1396.9, 2793.8], duration: 0.38, gain: 0.18 * scale, sweepRatio: 0.78, pitchMult: pitch });
      triggerNoiseSweep(ctx, dest, t0, { duration: 0.26, filterType: 'bandpass', startFreq: 600, endFreq: 3600, gain: 0.24 * scale });
      return true;
    }
    case 'p2_01_phantom_echo':
    case 'p2_01_framegen_echo': {
      // 4x Phantom-Frame Gen signature: pitch-escalating crystalline digital stutter!
      const echoMult = Math.pow(1.14, Math.min(stepIndex, 4)) * pitch;
      triggerHarmonicPing(ctx, dest, t0, {
        freqs: [1046.5, 1567.98, 2637.0], duration: 0.28, gain: 0.20 * scale, pitchMult: echoMult, sweepRatio: 1.12,
      });
      triggerNoiseSweep(ctx, dest, t0, { duration: 0.18, filterType: 'highpass', startFreq: 2600, endFreq: 5200, gain: 0.16 * scale });
      return true;
    }
    case 'p2_02_prism_chime': {
      const cMult = Math.pow(1.12, Math.min(stepIndex, 5)) * pitch;
      triggerHarmonicPing(ctx, dest, t0, {
        freqs: [1046.5, 1318.5, 1568.0, 2093.0], duration: 0.72, gain: 0.20 * scale, pitchMult: cMult, detuneSpread: 6,
      });
      return true;
    }
    case 'p2_02_prism_beam':
    case 'p2_02_prism_bounce': {
      const bMult = Math.pow(1.09, Math.min(stepIndex, 6)) * pitch;
      triggerHarmonicPing(ctx, dest, t0, {
        freqs: [1568, 2349, 3136], duration: 0.32, gain: 0.22 * scale, type: 'sawtooth', pitchMult: bMult, sweepRatio: 0.88,
      });
      triggerSubDrop(ctx, dest, t0, { startFreq: 130, endFreq: 48, duration: 0.14, gain: 0.24 * scale });
      return true;
    }
    case 'p2_02_prism_shatter': {
      triggerSubDrop(ctx, dest, t0, { startFreq: 110, endFreq: 22, duration: 0.58, gain: 0.60 * scale });
      for (let i = 0; i < 4; i++) {
        triggerHarmonicPing(ctx, dest, t0 + i * 0.045, {
          freqs: [1760 + i * 380, 2637 + i * 440], duration: 0.45, gain: 0.14 * scale, sweepRatio: 0.90,
        });
      }
      return true;
    }
    case 'p2_03_maelstrom_suck': {
      // Reverse vacuum vortex suction!
      triggerNoiseSweep(ctx, dest, t0, { duration: 0.95, filterType: 'bandpass', startFreq: 260, endFreq: 2400, q: 2.4, gain: 0.26 * scale, attack: 0.25 });
      triggerRiser(ctx, dest, t0, { duration: 0.90, startFreq: 90, endFreq: 540, gain: 0.18 * scale });
      return true;
    }
    case 'p2_03_maelstrom_blast': {
      triggerSubDrop(ctx, dest, t0, { startFreq: 118, endFreq: 20, duration: 0.72, gain: 0.68 * scale });
      triggerNoiseSweep(ctx, dest, t0, { duration: 0.60, filterType: 'lowpass', startFreq: 3800, endFreq: 220, gain: 0.32 * scale, attack: 0.005 });
      return true;
    }
    case 'p2_04_halberd_charge': {
      triggerHarmonicPing(ctx, dest, t0, {
        freqs: [523.25, 783.99, 1567.98, 2349.3], duration: 0.85, gain: 0.22 * scale, detuneSpread: 7, sweepRatio: 1.06,
      });
      triggerRiser(ctx, dest, t0, { duration: 0.65, startFreq: 140, endFreq: 520, gain: 0.14 * scale, type: 'triangle' });
      return true;
    }
    case 'p2_04_halberd_cross': {
      // Dual intersecting X-cleave hits
      triggerSubDrop(ctx, dest, t0, { startFreq: 115, endFreq: 28, duration: 0.30, gain: 0.48 * scale });
      triggerSubDrop(ctx, dest, t0 + 0.16, { startFreq: 122, endFreq: 24, duration: 0.36, gain: 0.54 * scale });
      triggerHarmonicPing(ctx, dest, t0 + 0.16, { freqs: [880, 1318, 2637], duration: 0.44, gain: 0.22 * scale, sweepRatio: 0.86 });
      return true;
    }
    case 'p2_04_halberd_fissure': {
      triggerSubDrop(ctx, dest, t0, { startFreq: 96, endFreq: 21, duration: 0.66, gain: 0.64 * scale });
      triggerNoiseSweep(ctx, dest, t0, { duration: 0.55, filterType: 'bandpass', startFreq: 900, endFreq: 2800, q: 1.4, gain: 0.26 * scale });
      return true;
    }
    case 'p2_05_matrix_fall': {
      const mMult = Math.pow(1.07, Math.min(stepIndex, 6)) * pitch;
      triggerHarmonicPing(ctx, dest, t0, {
        freqs: [1244, 1864], duration: 0.48, gain: 0.16 * scale, pitchMult: mMult, sweepRatio: 0.58,
      });
      return true;
    }
    case 'p2_05_matrix_impact': {
      triggerSubDrop(ctx, dest, t0, { startFreq: 108 * pitch, endFreq: 22, duration: 0.52, gain: 0.58 * scale });
      triggerHarmonicPing(ctx, dest, t0, { freqs: [466.16, 698.46, 1396.9], duration: 0.48, gain: 0.20 * scale, pitchMult: pitch, sweepRatio: 0.90 });
      return true;
    }
    case 'p2_06_reorg_blink': {
      triggerNoiseSweep(ctx, dest, t0, { duration: 0.16, filterType: 'bandpass', startFreq: 4400, endFreq: 420, q: 3.0, gain: 0.26 * scale, attack: 0.004 });
      triggerSubDrop(ctx, dest, t0 + 0.03, { startFreq: 135, endFreq: 32, duration: 0.22, gain: 0.42 * scale });
      return true;
    }
    case 'p2_06_reorg_cage': {
      triggerHarmonicPing(ctx, dest, t0, {
        freqs: [622.25, 932.33, 1864.66], duration: 0.56, gain: 0.22 * scale, type: 'sawtooth', detuneSpread: 5,
      });
      triggerSubDrop(ctx, dest, t0, { startFreq: 92, endFreq: 38, duration: 0.24, gain: 0.32 * scale });
      return true;
    }
    case 'p2_06_reorg_slam': {
      triggerSubDrop(ctx, dest, t0, { startFreq: 130, endFreq: 19, duration: 0.78, gain: 0.70 * scale });
      triggerNoiseSweep(ctx, dest, t0, { duration: 0.42, filterType: 'lowpass', startFreq: 2800, endFreq: 160, gain: 0.30 * scale, attack: 0.003 });
      return true;
    }
    case 'p2_07_monolith_rise': {
      triggerSubDrop(ctx, dest, t0, { startFreq: 70, endFreq: 24, duration: 0.65, gain: 0.50 * scale });
      triggerRiser(ctx, dest, t0, { duration: 0.55, startFreq: 85, endFreq: 260, gain: 0.18 * scale });
      return true;
    }
    case 'p2_07_monolith_crush': {
      triggerSubDrop(ctx, dest, t0, { startFreq: 120, endFreq: 20, duration: 0.72, gain: 0.68 * scale });
      triggerHarmonicPing(ctx, dest, t0, { freqs: [174.6, 261.6, 523.2], duration: 0.52, gain: 0.22 * scale, type: 'sawtooth', sweepRatio: 0.75 });
      return true;
    }
    case 'p2_08_prism_halo': {
      triggerHarmonicPing(ctx, dest, t0, {
        freqs: [880, 1318.5, 1760, 2637], duration: 0.62, gain: 0.20 * scale, sweepRatio: 1.15, detuneSpread: 7,
      });
      return true;
    }
    case 'p2_08_prism_halo_burst': {
      triggerHarmonicPing(ctx, dest, t0, { freqs: [1568, 2349, 3520], duration: 0.32, gain: 0.22 * scale, type: 'sawtooth', sweepRatio: 0.78 });
      triggerSubDrop(ctx, dest, t0, { startFreq: 118, endFreq: 36, duration: 0.22, gain: 0.38 * scale });
      return true;
    }
    case 'p2_09_thermal_plunge': {
      triggerSubDrop(ctx, dest, t0, { startFreq: 112, endFreq: 26, duration: 0.42, gain: 0.54 * scale });
      triggerNoiseSweep(ctx, dest, t0 + 0.04, { duration: 0.45, filterType: 'highpass', startFreq: 2400, endFreq: 4400, gain: 0.20 * scale });
      return true;
    }
    case 'p2_09_thermal_preheat': {
      triggerRiser(ctx, dest, t0, { duration: 0.70, startFreq: 180, endFreq: 960, gain: 0.16 * scale, type: 'triangle' });
      return true;
    }
    case 'p2_09_thermal_floor':
    case 'p2_09_thermal_erupt': {
      const wMult = Math.pow(1.08, Math.min(stepIndex, 4)) * pitch;
      triggerSubDrop(ctx, dest, t0, { startFreq: 102 * wMult, endFreq: 22, duration: 0.52, gain: 0.58 * scale });
      triggerNoiseSweep(ctx, dest, t0, { duration: 0.50, filterType: 'bandpass', startFreq: 1100, endFreq: 3400, q: 1.2, gain: 0.26 * scale });
      return true;
    }
    case 'p2_09_thermal_vent': {
      triggerNoiseSweep(ctx, dest, t0, { duration: 0.65, filterType: 'highpass', startFreq: 3000, endFreq: 1600, gain: 0.20 * scale, attack: 0.02 });
      return true;
    }
    case 'p2_10_bandwidth_blink': {
      const bMult = Math.pow(1.15, Math.min(stepIndex, 3)) * pitch;
      triggerNoiseSweep(ctx, dest, t0, { duration: 0.20, filterType: 'bandpass', startFreq: 1200 * bMult, endFreq: 4800, q: 2.5, gain: 0.26 * scale, attack: 0.004 });
      triggerHarmonicPing(ctx, dest, t0, { freqs: [1046.5, 2093.0], duration: 0.28, gain: 0.22 * scale, type: 'sawtooth', pitchMult: bMult, sweepRatio: 1.18 });
      triggerSubDrop(ctx, dest, t0, { startFreq: 125, endFreq: 34, duration: 0.20, gain: 0.38 * scale });
      return true;
    }
    case 'p2_10_bandwidth_detonate': {
      triggerSubDrop(ctx, dest, t0, { startFreq: 120, endFreq: 22, duration: 0.56, gain: 0.60 * scale });
      triggerHarmonicPing(ctx, dest, t0, { freqs: [1318, 1975, 3136, 4186], duration: 0.52, gain: 0.22 * scale, type: 'sawtooth', sweepRatio: 0.80 });
      return true;
    }
    case 'p2_11_skybeam_lock': {
      triggerHarmonicPing(ctx, dest, t0, { freqs: [1046.5, 1567.98, 2093.0], duration: 0.55, gain: 0.20 * scale, sweepRatio: 1.10 });
      triggerSubDrop(ctx, dest, t0 + 0.12, { startFreq: 64, endFreq: 26, duration: 0.50, gain: 0.34 * scale });
      return true;
    }
    case 'p2_11_skybeam_strike': {
      triggerSubDrop(ctx, dest, t0, { startFreq: 118, endFreq: 20, duration: 0.95, gain: 0.68 * scale });
      triggerHarmonicPing(ctx, dest, t0, { freqs: [349.23, 698.46, 1396.9, 2793.8], duration: 0.90, gain: 0.20 * scale, type: 'sawtooth', detuneSpread: 9 });
      return true;
    }
    case 'p2_12_supernova_charge': {
      // Escalating celestial silicon turbine + dramatic vacuum cut!
      triggerRiser(ctx, dest, t0, { duration: 1.05, startFreq: 95, endFreq: 1480, gain: 0.24 * scale, type: 'sawtooth', cutoffStart: 300, cutoffEnd: 6400 });
      triggerHarmonicPing(ctx, dest, t0 + 0.1, {
        freqs: [349.23, 523.25, 830.61, 1396.91], duration: 0.95, gain: 0.20 * scale, sweepRatio: 1.25, detuneSpread: 10,
      });
      return true;
    }
    case 'p2_12_supernova_blast': {
      // Reality-splitting Sovereign Supernova bass drop + prism hurricane!
      triggerSubDrop(ctx, dest, t0, { startFreq: 135, endFreq: 18, duration: 1.45, gain: 0.78 * scale });
      triggerHarmonicPing(ctx, dest, t0, {
        freqs: [261.63, 523.25, 1046.5, 2093.0, 3135.96], duration: 1.35, gain: 0.24 * scale, type: 'triangle', detuneSpread: 12, sweepRatio: 0.94,
      });
      triggerNoiseSweep(ctx, dest, t0, { duration: 0.95, filterType: 'lowpass', startFreq: 4600, endFreq: 180, gain: 0.34 * scale, attack: 0.005 });
      return true;
    }
    case 'p2_12_supernova_beams': {
      triggerHarmonicPing(ctx, dest, t0, {
        freqs: [1396.9, 2093.0, 2793.8], duration: 0.60, gain: 0.18 * scale, type: 'sawtooth', sweepRatio: 1.08,
      });
      return true;
    }

    // -------------------------------------------------------------------------
    // ALL 10 CROSS-ATTACK SYNERGIES (BESPOKE EUPHORIC COMBO CLIMAX LAYERS!)
    // -------------------------------------------------------------------------
    case 'synergy_flash_boil': {
      // Thermal Flash-Boil: steam-kettle scream + boiling sub hydro-detonation + emerald chord
      triggerSubDrop(ctx, dest, t0, { startFreq: 122, endFreq: 22, duration: 0.68, gain: 0.64 * scale });
      triggerNoiseSweep(ctx, dest, t0, { duration: 0.72, filterType: 'bandpass', startFreq: 1600, endFreq: 5200, q: 2.2, gain: 0.30 * scale, attack: 0.01 });
      triggerHarmonicPing(ctx, dest, t0 + 0.04, { freqs: [880, 1318.5, 1760, 2637], duration: 0.62, gain: 0.22 * scale, sweepRatio: 1.14 });
      return true;
    }
    case 'synergy_railgun_shatter': {
      // Busbar Railgun: electromagnetic capacitor crack + shattering busbar shard cascade!
      triggerSubDrop(ctx, dest, t0, { startFreq: 145, endFreq: 20, duration: 0.58, gain: 0.68 * scale });
      triggerRiser(ctx, dest, t0, { duration: 0.22, startFreq: 2800, endFreq: 240, gain: 0.26 * scale, type: 'sawtooth', cutoffStart: 5600, cutoffEnd: 400 });
      for (let i = 0; i < 3; i++) {
        triggerHarmonicPing(ctx, dest, t0 + 0.03 + i * 0.045, {
          freqs: [1174.6 + i * 320, 2349.3 + i * 410], duration: 0.42, gain: 0.18 * scale, type: 'sawtooth', sweepRatio: 0.84,
        });
      }
      return true;
    }
    case 'synergy_prism_refract': {
      // Prism Refraction Tri-Beam: triple staggered ascending crystalline harmonic split!
      const triad = [[1046.5, 1568], [1318.5, 1975.5], [1568, 2349.3], [2093, 3136]];
      for (let i = 0; i < triad.length; i++) {
        triggerHarmonicPing(ctx, dest, t0 + i * 0.042, {
          freqs: triad[i], duration: 0.52, gain: 0.20 * scale, sweepRatio: 1.06, detuneSpread: 6,
        });
      }
      triggerSubDrop(ctx, dest, t0, { startFreq: 110, endFreq: 34, duration: 0.30, gain: 0.38 * scale });
      return true;
    }
    case 'synergy_vent_purge': {
      // Centrifugal Cryo Heat Vent: high-pressure cold decompression swoosh + crisp relief chime
      triggerNoiseSweep(ctx, dest, t0, { duration: 0.62, filterType: 'bandpass', startFreq: 4800, endFreq: 520, q: 2.0, gain: 0.30 * scale, attack: 0.01 });
      triggerHarmonicPing(ctx, dest, t0 + 0.05, { freqs: [783.99, 1174.66, 1567.98], duration: 0.46, gain: 0.18 * scale, sweepRatio: 0.94 });
      return true;
    }
    case 'synergy_frame_glitch': {
      // 5x Hallucinated Frame: 5 rapid micro-stutter harmonic slashes climbing in pitch!
      for (let i = 0; i < 5; i++) {
        const mult = Math.pow(1.13, i);
        triggerHarmonicPing(ctx, dest, t0 + i * 0.048, {
          freqs: [932.3, 1396.9, 2093], duration: 0.18, gain: 0.18 * scale, type: 'sawtooth', pitchMult: mult, sweepRatio: 1.08,
        });
      }
      triggerSubDrop(ctx, dest, t0 + 0.18, { startFreq: 130, endFreq: 26, duration: 0.38, gain: 0.52 * scale });
      return true;
    }
    case 'synergy_oki_stamp': {
      // Exit Interview Oki: colossal double bureaucratic TERMINATED stamp + low brass sub-drop
      triggerSubDrop(ctx, dest, t0, { startFreq: 115, endFreq: 24, duration: 0.32, gain: 0.54 * scale });
      triggerSubDrop(ctx, dest, t0 + 0.12, { startFreq: 135, endFreq: 19, duration: 0.68, gain: 0.70 * scale });
      triggerHarmonicPing(ctx, dest, t0 + 0.12, { freqs: [146.8, 220, 440, 880], duration: 0.55, gain: 0.24 * scale, type: 'sawtooth', sweepRatio: 0.72 });
      return true;
    }
    case 'synergy_frame_trap': {
      // Quarterly Frame Trap: devious checkmate double-glint + crushing roll-catch bass slam
      triggerHarmonicPing(ctx, dest, t0, { freqs: [1480, 2217], duration: 0.26, gain: 0.22 * scale });
      triggerHarmonicPing(ctx, dest, t0 + 0.09, { freqs: [1975.5, 2960], duration: 0.42, gain: 0.24 * scale });
      triggerSubDrop(ctx, dest, t0 + 0.06, { startFreq: 120, endFreq: 22, duration: 0.48, gain: 0.60 * scale });
      return true;
    }
    case 'synergy_hostile_acq': {
      // Hostile Acquisition: predatory sub-drop + corporate closing-bell steel gong!
      triggerSubDrop(ctx, dest, t0, { startFreq: 128, endFreq: 20, duration: 0.72, gain: 0.68 * scale });
      triggerHarmonicPing(ctx, dest, t0 + 0.02, {
        freqs: [587.33, 880, 1480, 2349.3, 3520], duration: 0.95, gain: 0.24 * scale, detuneSpread: 8, sweepRatio: 0.98,
      });
      return true;
    }
    case 'synergy_coverage_denied': {
      // Coverage Denied: shattering porcelain espresso cup crystal chime + crisp denial sub-drop
      triggerHarmonicPing(ctx, dest, t0, { freqs: [3136, 4435, 5880], duration: 0.36, gain: 0.24 * scale, sweepRatio: 0.86 });
      triggerSubDrop(ctx, dest, t0 + 0.03, { startFreq: 112, endFreq: 28, duration: 0.36, gain: 0.48 * scale });
      return true;
    }
    case 'synergy_flow_chord': {
      // Keynote Flow State (4 distinct attacks in 11s): lush Verdant Silicon D-major9 arpeggio!
      const notes = [587.33, 739.99, 880.0, 1174.66, 1479.98];
      for (let i = 0; i < notes.length; i++) {
        triggerHarmonicPing(ctx, dest, t0 + i * 0.055, {
          freqs: [notes[i], notes[i] * 2], duration: 0.85, gain: 0.16 * scale, type: 'sine', detuneSpread: 5,
        });
      }
      triggerSubDrop(ctx, dest, t0, { startFreq: 73.4, endFreq: 36.7, duration: 0.65, gain: 0.36 * scale, drive: false });
      return true;
    }

    // -------------------------------------------------------------------------
    // REACTIVE SYSTEMS: SEVERANCE RELICS, COMPLIANCE STAMP, BROWNOUT, COMBAT FEEL
    // -------------------------------------------------------------------------
    case 'relic_revoked': {
      // Plastic employee ID badge snapping under rolly chair + emerald overclock surge chime!
      triggerNoiseSweep(ctx, dest, t0, { duration: 0.12, filterType: 'highpass', startFreq: 2600, endFreq: 1200, gain: 0.28 * scale, attack: 0.003 });
      triggerHarmonicPing(ctx, dest, t0 + 0.04, { freqs: [880, 1318.5, 1760], duration: 0.42, gain: 0.20 * scale, sweepRatio: 1.14 });
      return true;
    }
    case 'relic_ghost_echo': {
      // Haunting holographic bloodstain shimmer
      triggerHarmonicPing(ctx, dest, t0, { freqs: [523.25, 659.25, 1046.5], duration: 0.85, gain: 0.14 * scale, type: 'sine', detuneSpread: 14, sweepRatio: 0.96 });
      return true;
    }
    case 'compliance_stamp': {
      // Heavy legal audit rubber-stamp thump + crisp paper snap
      triggerSubDrop(ctx, dest, t0, { startFreq: 130, endFreq: 38, duration: 0.22, gain: 0.44 * scale });
      triggerNoiseSweep(ctx, dest, t0, { duration: 0.09, filterType: 'bandpass', startFreq: 1800, endFreq: 3600, gain: 0.24 * scale, attack: 0.003 });
      return true;
    }
    case 'facilities_brownout': {
      // Penthouse breaker trip + deep electrical transformer pitch plunge!
      triggerSubDrop(ctx, dest, t0, { startFreq: 120, endFreq: 22, duration: 0.95, gain: 0.62 * scale });
      triggerRiser(ctx, dest, t0, { duration: 0.85, startFreq: 360, endFreq: 48, gain: 0.24 * scale, type: 'sawtooth', cutoffStart: 1800, cutoffEnd: 160 });
      return true;
    }
    case 'feel_slowmo': {
      // Cinematic time-dilation bass dive
      triggerSubDrop(ctx, dest, t0, { startFreq: 105, endFreq: 21, duration: 0.85, gain: 0.56 * scale });
      return true;
    }
    case 'feel_variety': {
      // Crisp ascending mix-up momentum chime (rewards avoiding spam!)
      const vMult = Math.pow(1.08, Math.min(stepIndex, 5)) * pitch;
      triggerHarmonicPing(ctx, dest, t0, { freqs: [880, 1318.5], duration: 0.30, gain: 0.16 * scale, pitchMult: vMult, sweepRatio: 1.06 });
      return true;
    }

    // -------------------------------------------------------------------------
    // TACTILE BOSS CONTROLLER FEEDBACK (DELAY HOLD COIL, SNAP, SPARKS, THROTTLE)
    // -------------------------------------------------------------------------
    case 'boss_hold_coil': {
      // Rising hydraulic/crystalline tension while player holds a delayed roll-catch swing!
      const holdDur = clamp(opts.maxDelay ?? 0.65, 0.2, 1.2);
      triggerRiser(ctx, dest, t0, {
        duration: holdDur, startFreq: 165 * pitch, endFreq: 740 * pitch, gain: 0.18 * scale, type: 'triangle', cutoffStart: 420, cutoffEnd: 3400,
      });
      return true;
    }
    case 'boss_hold_snap': {
      // Crisp delayed-release roll-catch glint scaled by bonusMult (1.0 -> 1.25x)!
      const mult = clamp(opts.bonusMult ?? 1.15, 1.0, 1.4);
      const pm = pitch * (0.95 + (mult - 1.0) * 1.1);
      triggerHarmonicPing(ctx, dest, t0, {
        freqs: [1760, 2637, 3951], duration: 0.34, gain: 0.24 * scale, pitchMult: pm, sweepRatio: 1.08,
      });
      triggerSubDrop(ctx, dest, t0, { startFreq: 120, endFreq: 42, duration: 0.14, gain: 0.30 * scale });
      return true;
    }
    case 'boss_caster_spark': {
      // Short sharp metallic caster-spark crackle when executive chair slides hard on marble
      triggerNoiseSweep(ctx, dest, t0, {
        duration: 0.14, filterType: 'bandpass', startFreq: 4200, endFreq: 1900, q: 4.5, gain: 0.22 * scale, attack: 0.004,
      });
      triggerHarmonicPing(ctx, dest, t0 + 0.01, { freqs: [3600, 5200], duration: 0.09, gain: 0.10 * scale, sweepRatio: 0.85 });
      return true;
    }
    case 'boss_thermal_throttle': {
      // Supercomputer fans throttling down + loud pressurized cryo-steam exhaust!
      triggerRiser(ctx, dest, t0, { duration: 0.85, startFreq: 680, endFreq: 95, gain: 0.22 * scale, type: 'sawtooth', cutoffStart: 2800, cutoffEnd: 260 });
      triggerNoiseSweep(ctx, dest, t0 + 0.04, { duration: 0.92, filterType: 'highpass', startFreq: 2600, endFreq: 1100, gain: 0.28 * scale, attack: 0.02 });
      triggerSubDrop(ctx, dest, t0, { startFreq: 88, endFreq: 28, duration: 0.42, gain: 0.36 * scale });
      return true;
    }
    case 'boss_blocked_cd': {
      // Crisp, subtle pneumatic lock click when pressing a cooling-down attack
      triggerHarmonicPing(ctx, dest, t0, { freqs: [320, 480], duration: 0.075, gain: 0.14 * scale, type: 'triangle', sweepRatio: 0.72 });
      return true;
    }
    case 'boss_blocked_ult': {
      // Low double-thud hydraulic refusal when attempting Ultimate before Overclock ready
      triggerHarmonicPing(ctx, dest, t0, { freqs: [220, 293], duration: 0.09, gain: 0.16 * scale, type: 'sawtooth', sweepRatio: 0.8 });
      triggerHarmonicPing(ctx, dest, t0 + 0.08, { freqs: [185, 246], duration: 0.11, gain: 0.15 * scale, type: 'sawtooth', sweepRatio: 0.75 });
      return true;
    }

    default: {
      // Universal punchy fallback for any unknown boss cue
      if (canonicalId.includes('telegraph') || canonicalId.includes('windup') || canonicalId.includes('charge')) {
        triggerRiser(ctx, dest, t0, { duration: 0.42, startFreq: 120 * pitch, endFreq: 480 * pitch, gain: 0.16 * scale });
        return true;
      }
      if (canonicalId.includes('slam') || canonicalId.includes('boom') || canonicalId.includes('impact') || canonicalId.includes('crash') || canonicalId.includes('blast') || canonicalId.includes('detonate')) {
        triggerSubDrop(ctx, dest, t0, { startFreq: 100 * pitch, endFreq: 24, duration: 0.42, gain: 0.52 * scale });
        return true;
      }
      triggerSubDrop(ctx, dest, t0, { startFreq: 110 * pitch, endFreq: 38, duration: 0.22, gain: 0.32 * scale });
      return true;
    }
  }
}
