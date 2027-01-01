/**
 * src/audio/audio-manager.js
 * Master Web Audio spatial mixer, dynamic music crossfader, voice/subtitle sync,
 * P2 Silicon Seraph DSP, hitstop audio crunch, continuous foley bridge, and
 * fault-tolerant submodule orchestrator for OVERCLOCKED: THE LAST ALL-HANDS.
 *
 * Owner: Session 88 (Audio Lead & Budget Gatekeeper)
 * Pure Native ES Module (.js) — safe in Browser & Headless Node/shot environments.
 */

const DEFAULT_VOLUMES = {
  master: 0.88,
  music: 0.62,
  sfx: 0.90,
  voice: 1.00,
  ui: 0.78,
  ambient: 0.48,
  foley: 0.68,
};

const MUSIC_ALIASES = {
  menu: 'menu_call',
  menu_call: 'menu_call',
  call_tension: 'menu_call',
  opening: 'opening_layoff',
  opening_layoff: 'opening_layoff',
  p1: 'p1_base',
  p1_boss: 'p1_base',
  p1_low: 'p1_base',
  p1_base: 'p1_base',
  p1_high: 'p1_intense',
  p1_intense: 'p1_intense',
  p2_transform: 'p2_ascension',
  p2_ascension: 'p2_ascension',
  p2: 'p2_seraph',
  p2_main: 'p2_seraph',
  p2_base: 'p2_seraph',
  p2_seraph: 'p2_seraph',
  p2_climax: 'p2_climax',
  maren_requiem: 'maren_p2_requiem',
  maren_p2_requiem: 'maren_p2_requiem',
  secret: 'secret_duel',
  secret_boss: 'secret_duel',
  secret_duel: 'secret_duel',
  victory: 'victory_elegy',
  victory_elegy: 'victory_elegy',
  defeat: 'defeat_takeover',
  defeat_sting: 'defeat_takeover',
  defeat_takeover: 'defeat_takeover',
  practice: 'practice',
  kyle: 'kyle_speedrun',
  kyle_speedrun: 'kyle_speedrun',
  p2_short: 'p2_transform_short',
  p2_transform_short: 'p2_transform_short',
  secret_reveal: 'secret_reveal',
  emp_down: 'emp_down',
  finisher_drop: 'finisher_drop',
  hold_muzak: 'hold_muzak',
  pause_muzak: 'hold_muzak',
  silent: 'silent',
  none: 'silent',
};

const STINGER_IDS = new Set(['emp_down', 'p2_short', 'p2_transform_short', 'secret_reveal', 'finisher_drop']);

const SFX_ALIASES = {
  auditor_chain_lash: 'emp_auditor_chains',
  auditor_chain_snap: 'emp_auditor_chains',
  auditor_tether_latch: 'emp_auditor_chains',
  auditor_gavel_slam: 'emp_auditor_gavel',
  auditor_gavel_verdict: 'emp_auditor_gavel',
  auditor_stamp_snap: 'emp_auditor_gavel',
};

const VOICE_ALIASES = {
  boss_opening_layoff: 'boss_open_01',
  p1_oven_pull: 'boss_p1_01_oven',
  p1_chair_cleave: 'boss_p1_02_cleave',
  p1_wafer_discus: 'boss_p1_03_wafer',
  p1_hockey_stick: 'boss_p1_04_hockey',
  p1_buy_more_barrage: 'boss_p1_05_missiles',
  p1_pink_slip_grab: 'boss_p1_06_grab',
  p1_caster_drift: 'boss_p1_07_drift',
  p1_coolant_spill: 'boss_p1_08_coolant',
  boss_p1_coolant_spill: 'boss_p1_08_coolant',
  p1_flat_org_combo: 'boss_p1_09_combo',
  boss_flat_org_combo: 'boss_p1_09_combo',
  p1_laser_sweep: 'boss_p1_10_laser',
  jett_laser_sweep: 'boss_p1_10_laser',
  p1_rack_drop: 'boss_p1_11_rack',
  jett_rack_drop: 'boss_p1_11_rack',
  p1_table_quake: 'boss_p1_12_quake',
  jett_quake_ult: 'boss_p1_12_quake',
  jett_p2_framegen: 'boss_p2_01_framegen',
  jett_p2_prism_cataclysm: 'boss_p2_02_prism',
  jett_p2_cross_judgment: 'boss_p2_04_halberd',
  jett_p2_matrix_meteor: 'boss_p2_05_matrix',
  jett_p2_reorg_grab: 'boss_p2_06_reorg',
  boss_p2_monolith_prison: 'boss_p2_07_monolith',
  jett_p2_prism_halos: 'boss_p2_08_prismcore',
  jett_p2_thermal_floor: 'boss_p2_09_thermal',
  jett_p2_speed_of_light: 'boss_p2_10_blink',
  mercer_p2_stock_split: 'boss_p2_11_skybeam',
};

const ATTACK_STAGE_SFX_MAP = {
  p1_oven_pull: { telegraph: 'p1_01_oven_telegraph', active: 'p1_01_oven_slam', impact: 'p1_01_oven_slam' },
  p1_chair_cleave: { telegraph: 'boss_telegraph_heavy', active: 'p1_02_cleave_spin', impact: 'boss_hit_heavy' },
  p1_wafer_discus: { telegraph: 'boss_telegraph_light', active: 'p1_03_wafer_throw', detonate: 'p1_03_wafer_split', impact: 'p1_03_wafer_split' },
  p1_hockey_stick: { telegraph: 'boss_telegraph_heavy', active: 'p1_04_hockey_erupt', impact: 'p1_04_hockey_erupt' },
  p1_buy_more_barrage: { telegraph: 'boss_telegraph_heavy', active: 'p1_05_missile_launch', impact: 'p1_05_missile_hit', detonate: 'p1_05_missile_hit' },
  p1_pink_slip_grab: { telegraph: 'boss_telegraph_grab', active: 'p1_06_grab_lunge', impact: 'p1_06_grab_slam' },
  p1_caster_drift: { telegraph: 'boss_chair_spin', active: 'p1_07_drift_charge', impact: 'boss_hit_heavy' },
  p1_coolant_spill: { telegraph: 'boss_telegraph_light', active: 'p1_08_coolant_splash', detonate: 'p1_08_coolant_ignite', impact: 'p1_08_coolant_ignite' },
  p1_flat_org_combo: { telegraph: 'boss_telegraph_light', active: 'p1_09_combo_whip', impact: 'p1_09_combo_smash' },
  p1_laser_sweep: { telegraph: 'boss_telegraph_light', active: 'p1_10_laser_sweep', detonate: 'p1_10_laser_detonate', impact: 'p1_10_laser_detonate' },
  p1_rack_drop: { telegraph: 'p1_11_rack_warning', active: 'p1_11_rack_warning', impact: 'p1_11_rack_crash' },
  p1_table_quake: { telegraph: 'p1_12_quake_charge', active: 'p1_12_quake_boom', impact: 'p1_12_quake_boom' },
  p2_frame_gen_combo: { telegraph: 'boss_telegraph_light', active: 'p2_01_framegen_slash', echo: 'p2_01_framegen_echo', impact: 'p2_01_framegen_echo' },
  p2_prism_cataclysm: { telegraph: 'boss_telegraph_heavy', active: 'p2_02_prism_beam', detonate: 'p2_02_prism_bounce', impact: 'p2_02_prism_bounce' },
  p2_fan_maelstrom: { telegraph: 'p2_03_maelstrom_suck', active: 'p2_03_maelstrom_suck', detonate: 'p2_03_maelstrom_blast', impact: 'p2_03_maelstrom_blast' },
  p2_wafer_judgment: { telegraph: 'boss_telegraph_heavy', active: 'p2_04_halberd_cross', detonate: 'p2_04_halberd_fissure', impact: 'p2_04_halberd_fissure' },
  p2_matrix_meteor: { telegraph: 'p2_05_matrix_fall', active: 'p2_05_matrix_fall', impact: 'p2_05_matrix_impact' },
  p2_reorg_grab: { telegraph: 'boss_telegraph_grab', active: 'p2_06_reorg_blink', impact: 'p2_06_reorg_cage' },
  p2_monolith_prison: { telegraph: 'p2_07_monolith_rise', active: 'p2_07_monolith_rise', detonate: 'p2_07_monolith_crush', impact: 'p2_07_monolith_crush' },
  p2_prism_halos: { telegraph: 'p2_08_prism_halo', active: 'p2_08_prism_halo', detonate: 'p2_08_prism_halo_burst', impact: 'p2_08_prism_halo_burst' },
  p2_thermal_floor: { telegraph: 'p2_09_thermal_floor', active: 'p2_09_thermal_floor', impact: 'p2_09_thermal_floor' },
  p2_bandwidth_blink: { telegraph: 'p2_10_bandwidth_blink', active: 'p2_10_bandwidth_blink', impact: 'boss_hit_heavy' },
  p2_stock_skybeam: { telegraph: 'p2_11_skybeam_lock', active: 'p2_11_skybeam_strike', impact: 'p2_11_skybeam_strike' },
  p2_sovereign_supernova: { telegraph: 'p2_12_supernova_charge', active: 'p2_12_supernova_blast', impact: 'p2_12_supernova_blast' },
};

const STORAGE_KEY = 'clean.overclocked_audio_settings_v1';

// Lines that carry the story: they may repeat from run to run, and they wait for their turn instead of being dropped.
const STORY_LINE = /(^boss_(open|run|rant|practice|vs_emp|maren|kyle|usurper|p2_full|p2_fast|victory|defeat|kill))|intro|defeat|takeover|acting_ceo|nemesis|p2_react|override_p2|force_p2|practice_mode|hijack|unmute|hold|pause|_run\d/;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function nowMs() {
  return typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
}

function normalizeId(id) {
  if (!id || typeof id !== 'string') return '';
  return id.trim();
}

function idVariants(id) {
  const clean = normalizeId(id);
  if (!clean) return [];
  const underscored = clean.replace(/-/g, '_');
  const hyphenated = clean.replace(/_/g, '-');
  const lower = clean.toLowerCase();
  return [...new Set([clean, underscored, hyphenated, lower, underscored.toLowerCase(), hyphenated.toLowerCase()])];
}

function isBrowserEnv() {
  return typeof window !== 'undefined' && typeof document !== 'undefined';
}

function getAudioContextCtor() {
  if (typeof window === 'undefined') return null;
  return window.AudioContext || window.webkitAudioContext || null;
}

/**
 * Generate a rich dark-cathedral stereo Impulse Response for Phase 2 Silicon Seraph voice & boss impacts.
 */
function createCathedralImpulse(ctx, durationSec = 2.1, decay = 2.6) {
  const rate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(rate * durationSec));
  const impulse = ctx.createBuffer(2, length, rate);
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < length; i++) {
      const t = i / length;
      const env = Math.pow(1 - t, decay);
      // Early reflections + diffused shimmering tail
      const white = (Math.random() * 2 - 1) * env;
      lp = lp * 0.68 + white * 0.32;
      const shimmer = Math.sin(i * 0.011 + ch * 1.3) * 0.08 * env * (1 - t);
      data[i] = (lp * 0.88 + white * 0.12 + shimmer) * 0.55;
    }
  }
  return impulse;
}

/**
 * Parse any word-timing JSON format:
 * - Tuple format from `voice` CLI: { voice, text, seconds, words: [["Fresh", 0.24, 0.56], ...] }
 * - Object format: { words: [{ word, start, end }] } or [{ word, start, end }]
 */
function normalizeWordTimings(raw) {
  if (!raw) return [];
  const arr = Array.isArray(raw) ? raw : (raw.words || raw.alignment || raw.segments || []);
  if (!Array.isArray(arr)) return [];
  const out = [];
  for (const item of arr) {
    if (Array.isArray(item) && item.length >= 3) {
      const word = String(item[0] ?? '');
      const start = Number(item[1]);
      const end = Number(item[2]);
      if (word !== '' && Number.isFinite(start) && Number.isFinite(end)) {
        out.push({ word, start: Math.max(0, start), end: Math.max(start, end) });
      }
      continue;
    }
    if (!item || typeof item !== 'object') continue;
    const word = item.word ?? item.text ?? item.token ?? '';
    const start = Number(item.start ?? item.startTime ?? item.t0 ?? 0);
    const end = Number(item.end ?? item.endTime ?? item.t1 ?? (start + 0.25));
    if (word !== '' && Number.isFinite(start) && Number.isFinite(end)) {
      out.push({ word: String(word), start: Math.max(0, start), end: Math.max(start, end) });
    }
  }
  return out;
}

/**
 * Lightweight built-in emergency synth fallback (used only if @94 procedural-fallbacks.js isn't loaded yet).
 */
function builtinEmergencySynth(ctx, dest, id, opts = {}) {
  const t0 = ctx.currentTime;
  const lowId = String(id || '').toLowerCase();
  const gainNode = ctx.createGain();
  const vol = clamp(opts.gain ?? 0.35, 0.02, 0.9);
  gainNode.gain.setValueAtTime(0.0001, t0);
  gainNode.connect(dest);

  if (lowId.startsWith('ui_')) {
    // Crisp glassy prism tone (100% original)
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    const baseFreq = lowId.includes('leave') ? 440 : lowId.includes('join') ? 660 : lowId.includes('alert') || lowId.includes('learn') ? 880 : lowId.includes('hover') ? 520 : 620;
    osc.frequency.setValueAtTime(baseFreq, t0);
    osc.frequency.exponentialRampToValueAtTime(lowId.includes('leave') ? 280 : baseFreq * 1.25, t0 + 0.14);
    gainNode.gain.linearRampToValueAtTime(vol * 0.45, t0 + 0.008);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.2);
    osc.connect(gainNode);
    osc.start(t0);
    osc.stop(t0 + 0.22);
    return;
  }

  const isHeavy = lowId.includes('slam') || lowId.includes('boom') || lowId.includes('crash') || lowId.includes('quake') || lowId.includes('shatter') || lowId.includes('supernova') || lowId.includes('heavy') || lowId.includes('smash');
  const isTelegraph = lowId.includes('telegraph') || lowId.includes('charge') || lowId.includes('warning') || lowId.includes('whine') || lowId.includes('lock');
  const isBeam = lowId.includes('laser') || lowId.includes('beam') || lowId.includes('prism') || lowId.includes('halo') || lowId.includes('spark');

  const osc = ctx.createOscillator();
  if (isTelegraph) {
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(180, t0);
    osc.frequency.exponentialRampToValueAtTime(lowId.includes('grab') ? 740 : 520, t0 + 0.28);
    gainNode.gain.linearRampToValueAtTime(vol * 0.5, t0 + 0.06);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.32);
    osc.connect(gainNode);
    osc.start(t0);
    osc.stop(t0 + 0.34);
  } else if (isBeam) {
    osc.type = 'sawtooth';
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(920, t0);
    filter.Q.value = 3.2;
    osc.frequency.setValueAtTime(240, t0);
    osc.frequency.exponentialRampToValueAtTime(640, t0 + 0.24);
    gainNode.gain.linearRampToValueAtTime(vol * 0.4, t0 + 0.02);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.34);
    osc.connect(filter);
    filter.connect(gainNode);
    osc.start(t0);
    osc.stop(t0 + 0.36);
  } else {
    osc.type = isHeavy ? 'sine' : 'triangle';
    const fStart = isHeavy ? 140 : 260;
    const fEnd = isHeavy ? 34 : 78;
    const dur = isHeavy ? 0.36 : 0.18;
    osc.frequency.setValueAtTime(fStart * (opts.pitch || 1), t0);
    osc.frequency.exponentialRampToValueAtTime(fEnd, t0 + dur);
    gainNode.gain.linearRampToValueAtTime(vol * 0.85, t0 + 0.008);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gainNode);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }
}

export class AudioManager {
  constructor() {
    this.ctx = null;
    this.initialized = false;
    this.unlocked = false;
    this.muted = false;
    this.paused = false;
    this.headlessMuted = false;

    this.volumes = { ...DEFAULT_VOLUMES };
    this._loadSettings();

    // Master Web Audio graph nodes
    this.buses = {};
    this._duckState = { music: 1.0, ambient: 1.0, activeVoices: 0 };
    this._hitstopTimer = null;

    // 3D listener state (synced to gameplay camera)
    this.listener = {
      x: 0, y: 3.5, z: -12,
      fx: 0, fy: 0, fz: 1,
      rx: 1, ry: 0, rz: 0,
    };

    // Asset decode caches (zero duplicate fetches, zero repeated 404s)
    this._bufferCache = new Map();
    this._bufferPromises = new Map();
    this._failedUrls = new Set();
    this._timingCache = new Map();

    // Aggregated manifests from @89-@93
    this.manifests = {
      music: new Map(),
      sfx: new Map(),
      voiceBoss: new Map(),
      voiceEmp: new Map(),
    };

    // Registered specialist submodules (@89-@94)
    this.modules = {
      musicEngine: null,
      bossVoice: null,
      empVoice: null,
      bossSfx: null,
      bossSfxLayers: null,
      employeeSfx: null,
      destructionSfx: null,
      worklinkSfx: null,
      fallbacks: null,
      foley: null,
    };
    this._submodulesLoaded = false;
    this._wiringInProgress = new WeakSet();
    this._wiredState = new WeakMap();

    // SFX polyphony & anti-spam tracking
    this._lastPlayTime = new Map();
    this._lastFileMs = new Map();
    this._activeSfxCounts = new Map();
    this._activeLoopNodes = new Map();

    // Music fallback player state (when @89 musicEngine delegates or loads)
    this.currentMusicState = 'silent';
    this.musicIntensity = 0.0;
    this._musicActive = null; // { key, source, gain, layerSource, layerGain }
    this._ambienceMode = 'off';
    this._ambienceActive = null;

    // Active Voice & Word-Timed Subtitle tracking
    this._currentVoice = null; // { id, speakerId, priority, stop, startedAtMs, startedAtCtx, duration, words, mode, text }
    this._voiceClaim = null; // who holds the microphone: set when a line is accepted, not when its file has arrived
    this._voiceNext = null; // at most one line that waits for the running one to end
    this._saidAtMs = new Map();
    this._voiceEndedMs = -Infinity;
    this._voiceListeners = new Set();
    this._subtitleHandler = null;
    this._voiceAnalyser = null;
    this._voiceAnalyserBuf = null;

    // Connected EventBus
    this._eventBus = null;
    this._busUnsubs = [];

    // Telemetry for window.__QA__.audio
    this.stats = {
      sfxPlayed: 0,
      voicePlayed: 0,
      fallbackHits: 0,
      buffersDecoded: 0,
      musicSwitches: 0,
      errors: [],
    };

    this._unlockBound = () => this.unlock();
  }

  // =========================================================================
  // LIFECYCLE & MASTER WEB AUDIO GRAPH
  // =========================================================================

  async init(opts = {}) {
    if (opts.muted || (isBrowserEnv() && new URLSearchParams(window.location.search).get('muted') === '1')) {
      this.muted = true;
      this.headlessMuted = true;
    }
    const eventBus = opts.eventBus || opts.bus;
    if (eventBus) {
      this.connectEventBus(eventBus);
    }
    if (opts.subtitleHandler) {
      this.setSubtitleHandler(opts.subtitleHandler);
    }

    if (isBrowserEnv()) {
      this._attachUnlockListeners();
      // Attempt immediate context creation (may start suspended until gesture)
      this._ensureContext();
    }

    this.initialized = true;

    if (opts.autoLoadSubmodules !== false) {
      await this.loadSubmodules();
    }

    return this;
  }

  _attachUnlockListeners() {
    if (!isBrowserEnv() || this._unlockAttached) return;
    this._unlockAttached = true;
    const events = ['pointerdown', 'mousedown', 'keydown', 'touchstart'];
    for (const ev of events) {
      window.addEventListener(ev, this._unlockBound, { passive: true });
    }
  }

  _ensureContext() {
    if (this.ctx) return this.ctx;
    const Ctor = getAudioContextCtor();
    if (!Ctor) return null;
    try {
      const ctx = new Ctor({ latencyHint: 'interactive' });
      this.ctx = ctx;
      this._buildMasterGraph(ctx);
      if (ctx.state === 'running') {
        this.unlocked = true;
      }
      return ctx;
    } catch (err) {
      this._recordError('AudioContext init failed', err);
      return null;
    }
  }

  _buildMasterGraph(ctx) {
    // Master output: Compressor -> MasterGain -> Destination
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.knee.value = 12;
    compressor.ratio.value = 4.0;
    compressor.attack.value = 0.004;
    compressor.release.value = 0.16;

    const masterGain = ctx.createGain();
    masterGain.gain.value = this.muted ? 0 : this.volumes.master;

    compressor.connect(masterGain);
    masterGain.connect(ctx.destination);

    // Music bus: musicInput -> musicDuck -> musicFilter -> musicVol -> compressor
    const musicInput = ctx.createGain();
    const musicDuck = ctx.createGain();
    const musicFilter = ctx.createBiquadFilter();
    musicFilter.type = 'lowpass';
    musicFilter.frequency.value = 20000;
    musicFilter.Q.value = 0.7;
    const musicVol = ctx.createGain();
    musicVol.gain.value = this.volumes.music;
    musicInput.connect(musicDuck);
    musicDuck.connect(musicFilter);
    musicFilter.connect(musicVol);
    musicVol.connect(compressor);

    // Ambient bus: ambientInput -> ambientDuck -> ambientVol -> compressor
    const ambientInput = ctx.createGain();
    const ambientDuck = ctx.createGain();
    const ambientVol = ctx.createGain();
    ambientVol.gain.value = this.volumes.ambient;
    ambientInput.connect(ambientDuck);
    ambientDuck.connect(ambientVol);
    ambientVol.connect(compressor);

    // SFX bus: sfxInput -> sfxHitstopFilter -> sfxVol -> compressor
    const sfxInput = ctx.createGain();
    const sfxFilter = ctx.createBiquadFilter();
    sfxFilter.type = 'lowpass';
    sfxFilter.frequency.value = 20000;
    sfxFilter.Q.value = 0.8;
    const sfxVol = ctx.createGain();
    sfxVol.gain.value = this.volumes.sfx;
    sfxInput.connect(sfxFilter);
    sfxFilter.connect(sfxVol);
    sfxVol.connect(compressor);

    // Continuous Foley bus -> sfxFilter (inherits hitstop & pause warmth!)
    const foleyInput = ctx.createGain();
    const foleyVol = ctx.createGain();
    foleyVol.gain.value = this.volumes.foley;
    foleyInput.connect(foleyVol);
    foleyVol.connect(sfxFilter);

    // UI bus (WorkLink & Menus — bypasses hitstop muffle!)
    const uiInput = ctx.createGain();
    const uiVol = ctx.createGain();
    uiVol.gain.value = this.volumes.ui;
    uiInput.connect(uiVol);
    uiVol.connect(compressor);

    // Voice master bus + Analyser for real-time lip/visor/WorkLink ring sync
    const voiceOut = ctx.createGain();
    voiceOut.gain.value = this.volumes.voice;
    const voiceAnalyser = ctx.createAnalyser();
    voiceAnalyser.fftSize = 256;
    voiceAnalyser.smoothingTimeConstant = 0.65;
    voiceOut.connect(voiceAnalyser);
    voiceAnalyser.connect(compressor);
    this._voiceAnalyser = voiceAnalyser;
    this._voiceAnalyserBuf = new Uint8Array(voiceAnalyser.frequencyBinCount);

    // Voice P1 Clean Keynote Lavalier Bus
    const voiceInput = ctx.createGain();
    const voiceHP = ctx.createBiquadFilter();
    voiceHP.type = 'highpass';
    voiceHP.frequency.value = 85;
    const voicePresence = ctx.createBiquadFilter();
    voicePresence.type = 'peaking';
    voicePresence.frequency.value = 2850;
    voicePresence.Q.value = 1.1;
    voicePresence.gain.value = 2.0;
    voiceInput.connect(voiceHP);
    voiceHP.connect(voicePresence);
    voicePresence.connect(voiceOut);

    // Voice WorkLink Call VoIP Bus (subtle conference-call clarity)
    const voiceCall = ctx.createGain();
    const callHP = ctx.createBiquadFilter();
    callHP.type = 'highpass';
    callHP.frequency.value = 290;
    const callLP = ctx.createBiquadFilter();
    callLP.type = 'lowpass';
    callLP.frequency.value = 3650;
    const callPeak = ctx.createBiquadFilter();
    callPeak.type = 'peaking';
    callPeak.frequency.value = 1700;
    callPeak.Q.value = 1.4;
    callPeak.gain.value = 2.5;
    voiceCall.connect(callHP);
    callHP.connect(callLP);
    callLP.connect(callPeak);
    callPeak.connect(voiceOut);

    // Voice P2 Silicon Seraph Cathedral DSP Bus (dry + cathedral convolver + subtle stereo chorus + sub body)
    const voiceP2 = ctx.createGain();
    const p2Dry = ctx.createGain();
    p2Dry.gain.value = 0.92;
    const p2Body = ctx.createBiquadFilter();
    p2Body.type = 'lowshelf';
    p2Body.frequency.value = 140;
    p2Body.gain.value = 3.5;
    const p2Sheen = ctx.createBiquadFilter();
    p2Sheen.type = 'highshelf';
    p2Sheen.frequency.value = 4200;
    p2Sheen.gain.value = 2.8;

    const p2Wet = ctx.createGain();
    p2Wet.gain.value = 0.36;
    const p2Convolver = ctx.createConvolver();
    p2Convolver.buffer = createCathedralImpulse(ctx, 2.0, 2.5);

    const p2Delay = ctx.createDelay(0.1);
    p2Delay.delayTime.value = 0.022;
    const p2DelayGain = ctx.createGain();
    p2DelayGain.gain.value = 0.22;

    voiceP2.connect(p2Body);
    p2Body.connect(p2Sheen);
    p2Sheen.connect(p2Dry);
    p2Dry.connect(voiceOut);
    p2Sheen.connect(p2Convolver);
    p2Convolver.connect(p2Wet);
    p2Wet.connect(voiceOut);
    p2Sheen.connect(p2Delay);
    p2Delay.connect(p2DelayGain);
    p2DelayGain.connect(voiceOut);

    this.buses = {
      ctx,
      compressor,
      master: masterGain,
      music: musicInput,
      musicDuck,
      musicFilter,
      musicVol,
      sfx: sfxInput,
      sfxFilter,
      sfxVol,
      foley: foleyInput,
      foleyVol,
      ui: uiInput,
      uiVol,
      ambient: ambientInput,
      ambientDuck,
      ambientVol,
      voice: voiceInput,
      voiceOut,
      voiceCall,
      voiceP2,
    };

    // Re-attach any already registered modules to live buses
    this._wireModulesToBuses();
  }

  getBuses() {
    this._ensureContext();
    return this.buses;
  }

  async unlock() {
    const ctx = this._ensureContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch (_) {
        return false;
      }
    }
    this.unlocked = ctx.state === 'running';
    if (this.unlocked) {
      // Kick off pending music/ambience if queued before gesture
      if (this.currentMusicState && this.currentMusicState !== 'silent' && !this._musicActive && !this.modules.musicEngine) {
        this._startBuiltInMusic(this.currentMusicState);
      }
      if (this.modules.musicEngine && typeof this.modules.musicEngine.onUnlock === 'function') {
        try { this.modules.musicEngine.onUnlock(ctx, this.buses.music); } catch (_) {}
      }
      if (this.modules.foley && typeof this.modules.foley.onUnlock === 'function') {
        try { this.modules.foley.onUnlock(ctx, this.buses.foley); } catch (_) {}
      }
    }
    return this.unlocked;
  }

  // =========================================================================
  // SUBMODULE AUTO-DISCOVERY & REGISTRATION (@89 - @94)
  // =========================================================================

  /**
   * Manually register a specialist audio submodule or manifest at runtime.
   */
  registerModule(name, mod) {
    if (!name || !mod) return;
    this.modules[name] = mod;
    this._ingestManifestsFromModule(name, mod);
    this._wireSingleModule(name, mod);
  }

  /**
   * Register manifest entries directly (music | sfx | voiceBoss | voiceEmp).
   */
  registerManifest(bucket, entries) {
    const target = this.manifests[bucket];
    if (!target || !entries) return;
    if (entries instanceof Map) {
      for (const [k, v] of entries.entries()) target.set(k, v);
    } else if (Array.isArray(entries)) {
      for (const item of entries) {
        if (item && item.id) target.set(item.id, item);
      }
    } else if (typeof entries === 'object') {
      for (const [k, v] of Object.entries(entries)) {
        if (v && typeof v === 'object') target.set(k, { id: k, ...v });
      }
    }
  }

  async loadSubmodules() {
    if (this._submodulesLoaded) return;
    this._submodulesLoaded = true;

    const specs = [
      { key: 'fallbacks', path: './procedural-fallbacks.js' },
      { key: 'foley', path: './continuous-foley.js' },
      { key: 'musicManifest', path: './music-manifest.js' },
      { key: 'musicEngine', path: './music-engine.js' },
      { key: 'voiceBossManifest', path: './voice-boss-manifest.js' },
      { key: 'bossVoice', path: './boss-voice.js' },
      { key: 'voiceEmpManifest', path: './voice-emp-manifest.js' },
      { key: 'empVoice', path: './employee-voice.js' },
      { key: 'sfxBossManifest', path: './sfx-boss-manifest.js' },
      { key: 'bossSfxLayers', path: './boss-sfx-layers.js' },
      { key: 'bossSfx', path: './boss-sfx.js' },
      { key: 'sfxWorldManifest', path: './sfx-world-manifest.js' },
      { key: 'employeeSfx', path: './employee-sfx.js' },
      { key: 'destructionSfx', path: './destruction-sfx.js' },
      { key: 'worklinkSfx', path: './worklink-sfx.js' },
      { key: 'penthouseAcoustics', path: './penthouse-acoustics.js' },
      { key: 'reactiveCommentary', path: './reactive-commentary.js' },
      { key: 'audioReactor', path: './audio-reactor.js' },
      { key: 'keynoteJukebox', path: './keynote-jukebox.js' },
    ];

    this._helpers = this._helpers || {};

    await Promise.all(
      specs.map(async ({ key, path }) => {
        try {
          const mod = await import(path);
          if (!mod) return;
          this._ingestManifestsFromModule(key, mod);
          if (key === 'voiceBossManifest') this._helpers.bossVoice = mod;
          if (key === 'voiceEmpManifest') this._helpers.empVoice = mod;
          // Instantiate or capture singleton engines
          if (key === 'musicEngine') {
            this.modules.musicEngine = mod.musicEngine || mod.default || (mod.MusicEngine ? new mod.MusicEngine() : mod);
          } else if (key === 'foley') {
            this.modules.foley = mod.continuousFoley || mod.foleyEngine || (mod.ContinuousFoleyEngine ? new mod.ContinuousFoleyEngine() : mod.default || mod);
          } else if (key === 'bossVoice') {
            this.modules.bossVoice = mod.bossVoice || mod.default || (mod.BossVoiceEngine ? new mod.BossVoiceEngine() : mod);
          } else if (key === 'empVoice') {
            this.modules.empVoice = mod.employeeVoiceDirector || mod.default || (mod.EmployeeVoiceDirector ? new mod.EmployeeVoiceDirector() : mod);
          } else if (key === 'bossSfx') {
            this.modules.bossSfx = mod.bossSfx || mod.default || mod;
          } else if (key === 'fallbacks') {
            this.modules.fallbacks = mod;
          } else if (key === 'bossSfxLayers') {
            this.modules.bossSfxLayers = mod;
          } else if (key === 'employeeSfx' || key === 'destructionSfx' || key === 'worklinkSfx' || key === 'penthouseAcoustics' || key === 'reactiveCommentary' || key === 'audioReactor' || key === 'keynoteJukebox') {
            this.modules[key] = mod.keynoteJukebox || mod.audioReactor || mod.reactiveCommentary || mod.penthouseAcoustics || mod.default || mod;
          }
          if (this.modules[key]) {
            this._wireSingleModule(key, this.modules[key]);
          }
        } catch (_) {
          // Submodule not yet created by its owner — silently continue using fallbacks!
        }
      })
    );
    // Everything the first fight sounds like is fetched while the title is up, so the first swing has its own sound.
    this.warmStage('p1');
  }

  _ingestManifestsFromModule(key, mod) {
    if (!mod || typeof mod !== 'object') return;
    if (mod.MUSIC_MANIFEST) this.registerManifest('music', mod.MUSIC_MANIFEST);
    if (mod.BOSS_VOICE_MANIFEST) this.registerManifest('voiceBoss', mod.BOSS_VOICE_MANIFEST);
    if (mod.EMP_VOICE_MANIFEST) this.registerManifest('voiceEmp', mod.EMP_VOICE_MANIFEST);
    if (mod.EMPLOYEE_VOICES) this.registerManifest('voiceEmp', mod.EMPLOYEE_VOICES);
    if (mod.BOSS_SFX_MANIFEST) this.registerManifest('sfx', mod.BOSS_SFX_MANIFEST);
    if (mod.WORLD_SFX_MANIFEST) this.registerManifest('sfx', mod.WORLD_SFX_MANIFEST);
    if (mod.SFX_MANIFEST) this.registerManifest('sfx', mod.SFX_MANIFEST);
    if (key === 'musicManifest' && mod.default) this.registerManifest('music', mod.default);
    if (key === 'voiceBossManifest' && mod.default) this.registerManifest('voiceBoss', mod.default);
    if (key === 'voiceEmpManifest' && mod.default) this.registerManifest('voiceEmp', mod.default);
    if (key === 'sfxBossManifest' && mod.default) this.registerManifest('sfx', mod.default);
    if (key === 'sfxWorldManifest' && mod.default) this.registerManifest('sfx', mod.default);
  }

  _wireModulesToBuses() {
    for (const [name, mod] of Object.entries(this.modules)) {
      if (mod) this._wireSingleModule(name, mod);
    }
  }

  _wireSingleModule(name, mod) {
    if (!mod || (typeof mod !== 'object' && typeof mod !== 'function')) return;
    if (this._wiringInProgress.has(mod)) return;
    const prev = this._wiredState.get(mod);
    if (prev && prev.ctx === this.ctx && prev.bus === this._eventBus) return;

    this._wiringInProgress.add(mod);
    try {
      if (name === 'empVoice' && typeof mod.attach === 'function') {
        mod.attach({ audioManager: this, eventBus: this._eventBus });
        this._wiredState.set(mod, { ctx: this.ctx, bus: this._eventBus });
        return;
      }
      if ((name === 'employeeSfx' || name === 'destructionSfx' || name === 'worklinkSfx' || name === 'bossSfx' || name === 'bossVoice' || name === 'penthouseAcoustics' || name === 'reactiveCommentary' || name === 'audioReactor' || name === 'keynoteJukebox') && typeof mod.attach === 'function') {
        mod.attach(this, this._eventBus);
        this._wiredState.set(mod, { ctx: this.ctx, bus: this._eventBus });
        return;
      }
      if (!this.ctx || !this.buses.master) return;
      if (typeof mod.attach === 'function') {
        mod.attach(this);
        this._wiredState.set(mod, { ctx: this.ctx, bus: this._eventBus });
      } else if (typeof mod.init === 'function' && name !== 'fallbacks') {
        const bus =
          name === 'musicEngine' ? this.buses.music
          : name === 'foley' ? this.buses.foley
          : name === 'worklinkSfx' ? this.buses.ui
          : this.buses.sfx;
        mod.init(this.ctx, bus, this);
        this._wiredState.set(mod, { ctx: this.ctx, bus: this._eventBus });
      }
    } catch (err) {
      this._recordError(`Wire module ${name}`, err);
    } finally {
      this._wiringInProgress.delete(mod);
    }
  }

  // =========================================================================
  // VOLUME, MUTE, PAUSE & HITSTOP DSP
  // =========================================================================

  _loadSettings() {
    if (!isBrowserEnv()) return;
    try {
      const raw = window.localStorage?.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        if (typeof parsed.muted === 'boolean') this.muted = parsed.muted;
        for (const k of Object.keys(DEFAULT_VOLUMES)) {
          if (typeof parsed[k] === 'number' && Number.isFinite(parsed[k])) {
            this.volumes[k] = clamp(parsed[k], 0, 1);
          }
        }
      }
    } catch (_) {}
  }

  _saveSettings() {
    if (!isBrowserEnv()) return;
    try {
      window.localStorage?.setItem(STORAGE_KEY, JSON.stringify({ ...this.volumes, muted: this.muted }));
    } catch (_) {}
  }

  setMasterVolume(v) {
    this.volumes.master = clamp(Number(v) || 0, 0, 1);
    this._applyBusGain(this.buses.master, this.muted ? 0 : this.volumes.master, 0.04);
    this._saveSettings();
  }

  setBusVolume(busName, v) {
    if (!(busName in DEFAULT_VOLUMES)) return;
    this.volumes[busName] = clamp(Number(v) || 0, 0, 1);
    if (busName === 'master') {
      this.setMasterVolume(this.volumes.master);
      return;
    }
    const map = {
      music: this.buses.musicVol,
      sfx: this.buses.sfxVol,
      voice: this.buses.voiceOut,
      ui: this.buses.uiVol,
      ambient: this.buses.ambientVol,
      foley: this.buses.foleyVol,
    };
    this._applyBusGain(map[busName], this.volumes[busName], 0.04);
    this._saveSettings();
  }

  /**
   * Batch volume setter used by src/ui/menus.js ({ master, music, sfx, voice, ui, ambient, foley }).
   */
  setVolumes(map = {}) {
    if (!map || typeof map !== 'object') return;
    const aliases = {
      master: map.master ?? map.masterVolume,
      music: map.music ?? map.musicVolume,
      sfx: map.sfx ?? map.sfxVolume,
      voice: map.voice ?? map.voiceVolume,
      ui: map.ui ?? map.uiVolume,
      ambient: map.ambient ?? map.ambientVolume,
      foley: map.foley ?? map.foleyVolume,
    };
    for (const [bus, val] of Object.entries(aliases)) {
      if (typeof val === 'number' && Number.isFinite(val)) {
        this.setBusVolume(bus, val);
      }
    }
  }

  setVolume(busName, v) {
    this.setBusVolume(busName, v);
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    this._applyBusGain(this.buses.master, this.muted ? 0 : this.volumes.master, 0.03);
    this._saveSettings();
  }

  getSettings() {
    return { ...this.volumes, muted: this.muted };
  }

  setPaused(paused) {
    this.paused = Boolean(paused);
    if (!this.ctx || !this.buses.musicFilter) return;
    const t = this.ctx.currentTime;
    const targetFreq = this.paused ? 780 : 20000;
    this.buses.musicFilter.frequency.cancelScheduledValues(t);
    this.buses.musicFilter.frequency.setTargetAtTime(targetFreq, t, 0.06);
    this._applyBusGain(this.buses.foleyVol, this.paused ? 0 : this.volumes.foley, 0.06);
    this._applyBusGain(this.buses.ambientVol, this.paused ? this.volumes.ambient * 0.25 : this.volumes.ambient, 0.08);
    if (this.modules.musicEngine && typeof this.modules.musicEngine.setPaused === 'function') {
      try { this.modules.musicEngine.setPaused(this.paused); } catch (_) {}
    }
  }

  /**
   * Visceral AAA hitstop audio effect: momentary lowpass crush + slight duck, then crisp snap open.
   */
  triggerHitstop(durationMs = 85, intensity = 1.0) {
    if (!this.ctx || !this.buses.sfxFilter) return;
    const dur = clamp(Number(durationMs) || 80, 25, 450);
    const amt = clamp(Number(intensity) || 1.0, 0.2, 1.5);
    const t = this.ctx.currentTime;
    const crushFreq = clamp(2200 - amt * 1350, 420, 2600);

    this.buses.sfxFilter.frequency.cancelScheduledValues(t);
    this.buses.sfxFilter.frequency.setValueAtTime(crushFreq, t);
    this.buses.sfxFilter.frequency.exponentialRampToValueAtTime(20000, t + dur / 1000 + 0.055);

    if (!this.paused && this.buses.musicFilter) {
      this.buses.musicFilter.frequency.cancelScheduledValues(t);
      this.buses.musicFilter.frequency.setValueAtTime(Math.max(900, crushFreq), t);
      this.buses.musicFilter.frequency.exponentialRampToValueAtTime(20000, t + dur / 1000 + 0.08);
    }

    if (this.modules.musicEngine && typeof this.modules.musicEngine.triggerHitstop === 'function') {
      try { this.modules.musicEngine.triggerHitstop(dur, amt); } catch (_) {}
    }
  }

  duckMusic(level = 0.5, durationMs = 400) {
    if (!this.ctx || !this.buses.musicDuck) return;
    const t = this.ctx.currentTime;
    const target = clamp(level, 0.15, 1.0);
    this.buses.musicDuck.gain.cancelScheduledValues(t);
    this.buses.musicDuck.gain.setTargetAtTime(target, t, 0.04);
    if (durationMs > 0) {
      setTimeout(() => {
        if (this._duckState.activeVoices === 0) {
          this._restoreDuck();
        }
      }, durationMs);
    }
  }

  _beginVoiceDuck() {
    this._duckState.activeVoices++;
    if (!this.ctx || !this.buses.musicDuck) return;
    const t = this.ctx.currentTime;
    this.buses.musicDuck.gain.cancelScheduledValues(t);
    this.buses.musicDuck.gain.setTargetAtTime(0.48, t, 0.05);
    this.buses.ambientDuck.gain.cancelScheduledValues(t);
    this.buses.ambientDuck.gain.setTargetAtTime(0.55, t, 0.06);
  }

  _endVoiceDuck() {
    this._duckState.activeVoices = Math.max(0, this._duckState.activeVoices - 1);
    if (this._duckState.activeVoices === 0) {
      this._restoreDuck();
    }
  }

  _restoreDuck() {
    if (!this.ctx || !this.buses.musicDuck) return;
    const t = this.ctx.currentTime;
    this.buses.musicDuck.gain.cancelScheduledValues(t);
    this.buses.musicDuck.gain.setTargetAtTime(1.0, t, 0.22);
    this.buses.ambientDuck.gain.cancelScheduledValues(t);
    this.buses.ambientDuck.gain.setTargetAtTime(1.0, t, 0.25);
  }

  _applyBusGain(node, value, rampSec = 0.03) {
    if (!node || !this.ctx) return;
    const t = this.ctx.currentTime;
    node.gain.cancelScheduledValues(t);
    node.gain.setTargetAtTime(clamp(value, 0, 2), t, Math.max(0.005, rampSec));
  }

  // =========================================================================
  // 3D SPATIAL LISTENER & PANNING
  // =========================================================================

  /**
   * Call once per frame with camera/boss world position & facing basis.
   */
  setListener(pos, forward, right) {
    if (pos) {
      this.listener.x = Number(pos.x) || 0;
      this.listener.y = Number(pos.y) || 0;
      this.listener.z = Number(pos.z) || 0;
    }
    if (forward) {
      const len = Math.hypot(forward.x || 0, forward.y || 0, forward.z || 0) || 1;
      this.listener.fx = (forward.x || 0) / len;
      this.listener.fy = (forward.y || 0) / len;
      this.listener.fz = (forward.z || 1) / len;
      if (!right) {
        // Right = forward x up (Y-up right-handed) -> (-fz, 0, fx) normalized
        const rLen = Math.hypot(-this.listener.fz, this.listener.fx) || 1;
        this.listener.rx = -this.listener.fz / rLen;
        this.listener.ry = 0;
        this.listener.rz = this.listener.fx / rLen;
      }
    }
    if (right) {
      const len = Math.hypot(right.x || 0, right.y || 0, right.z || 0) || 1;
      this.listener.rx = (right.x || 1) / len;
      this.listener.ry = (right.y || 0) / len;
      this.listener.rz = (right.z || 0) / len;
    }
  }

  _computeSpatial(pos) {
    if (!pos || typeof pos.x !== 'number') {
      return { pan: 0, atten: 1.0, dist: 0 };
    }
    const dx = pos.x - this.listener.x;
    const dy = (pos.y || 0) - this.listener.y;
    const dz = (pos.z || 0) - this.listener.z;
    const dist = Math.hypot(dx, dy, dz);
    if (dist < 0.01) return { pan: 0, atten: 1.0, dist: 0 };
    const dotRight = (dx * this.listener.rx + dy * this.listener.ry + dz * this.listener.rz) / dist;
    const pan = clamp(dotRight * 0.85, -0.92, 0.92);
    // Smooth penthouse rolloff (ref distance 6m, gentle floor at 0.22 so arena-wide cues stay readable)
    const refDist = 6.5;
    const atten = dist <= refDist ? 1.0 : clamp(refDist / (refDist + (dist - refDist) * 0.45), 0.22, 1.0);
    return { pan, atten, dist };
  }

  // =========================================================================
  // ASSET LOADING & DECODING (ZERO-404 GUARDED)
  // =========================================================================

  async loadBuffer(url) {
    if (!url || this._failedUrls.has(url)) return null;
    if (this._bufferCache.has(url)) {
      const hit = this._bufferCache.get(url);
      this._bufferCache.delete(url); // back to the end of the line: used just now
      this._bufferCache.set(url, hit);
      return hit;
    }
    const ctx = this._ensureContext();
    if (!ctx) return null;
    if (this._bufferPromises.has(url)) return this._bufferPromises.get(url);

    const promise = (async () => {
      try {
        const res = await fetch(url);
        if (!res.ok) {
          this._failedUrls.add(url);
          return null;
        }
        const arr = await res.arrayBuffer();
        const decoded = await ctx.decodeAudioData(arr);
        this._bufferCache.set(url, decoded);
        this.stats.buffersDecoded++;
        this._trimBuffers();
        return decoded;
      } catch (_) {
        this._failedUrls.add(url);
        return null;
      } finally {
        this._bufferPromises.delete(url);
      }
    })();

    this._bufferPromises.set(url, promise);
    return promise;
  }

  /**
   * Decoded sound takes about ten times the memory of its file; all of it together would be 740 MB. Effects stay
   * ready, voice lines and music that haven't been heard for the longest time are let go and loaded again on demand.
   */
  _trimBuffers(maxBytes = 170e6) {
    let bytes = 0;
    for (const b of this._bufferCache.values()) bytes += (b?.length || 0) * (b?.numberOfChannels || 1) * 4;
    if (bytes <= maxBytes) return;
    const keep = new Set([...this._bufferCache.keys()].slice(-6)); // just loaded or just heard
    for (const [url, b] of [...this._bufferCache]) {
      if (bytes <= maxBytes) break;
      if (keep.has(url) || !/\/(voice|music)\//.test(url)) continue;
      this._bufferCache.delete(url);
      bytes -= (b?.length || 0) * (b?.numberOfChannels || 1) * 4;
    }
  }

  async loadWordTimings(timingUrl) {
    if (!timingUrl || this._failedUrls.has(timingUrl)) return null;
    if (this._timingCache.has(timingUrl)) return this._timingCache.get(timingUrl);
    try {
      const res = await fetch(timingUrl);
      if (!res.ok) {
        this._failedUrls.add(timingUrl);
        return null;
      }
      const json = await res.json();
      const words = normalizeWordTimings(json);
      this._timingCache.set(timingUrl, words);
      return words;
    } catch (_) {
      this._failedUrls.add(timingUrl);
      return null;
    }
  }

  /**
   * Warm up ONLY lightweight boot/P1 buffers on menu/start (keeps initial load < 2.5 MB;
   * late-game music/P2/employee voices stream lazily on demand!).
   */
  async preloadCore() {
    const urls = [];
    for (const mId of ['menu_call', 'p1_base']) {
      const entry = this._lookupMusic(mId);
      if (entry && entry.src && entry.ready !== false) urls.push(entry.src);
    }
    const prioritySfx = [
      'boss_telegraph_light', 'boss_telegraph_heavy', 'boss_hit_light', 'boss_hit_heavy',
      'emp_dash', 'emp_roll', 'emp_parry', 'emp_flask_sip', 'env_elevator_ding',
      'ui_call_join', 'ui_tile_leave', 'ui_chat_ping', 'ui_click',
    ];
    for (const id of prioritySfx) {
      const entry = this._lookupSfx(id);
      if (entry && entry.src && entry.ready !== false) urls.push(entry.src);
    }
    await Promise.all(urls.slice(0, 16).map((u) => this.loadBuffer(u)));
  }

  /**
   * Non-blocking staggered background warmer for 'p1' or 'p2' SFX sets so the very first swing
   * of every attack plays its mastered MP3 without blocking initial page load.
   */
  warmStage(stage = 'p1') {
    this._warmedStages = this._warmedStages || new Set();
    if (this._warmedStages.has(stage)) return;
    this._warmedStages.add(stage);

    const urls = [];
    const seen = new Set();
    for (const [id, entry] of this.manifests.sfx.entries()) {
      if (!entry || entry.ready === false || !entry.src || seen.has(entry.src)) continue;
      if (stage === 'p1' && (id.startsWith('p1_') || id.startsWith('boss_') || id.startsWith('emp_') || id.startsWith('ui_') || id.startsWith('env_'))) {
        seen.add(entry.src);
        urls.push(entry.src);
      } else if (stage === 'p2' && (id.startsWith('p2_') || id.startsWith('boss_'))) {
        seen.add(entry.src);
        urls.push(entry.src);
      }
    }
    if (!urls.length) return;
    const first = (u) => (/\/(ui_|env_elevator)/.test(u) ? 0 : /\/boss_/.test(u) ? 1 : /\/p\d_/.test(u) ? 2 : 3);
    urls.sort((a, b) => first(a) - first(b));
    let idx = 0;
    const step = () => {
      if (!this.ctx || this.ctx.state === 'closed') return;
      const chunk = urls.slice(idx, idx + 4);
      idx += 4;
      for (const u of chunk) {
        if (!this._bufferCache.has(u)) this.loadBuffer(u).catch(() => {});
      }
      if (idx < urls.length) {
        this._warmTimer = setTimeout(step, 140);
      }
    };
    this._warmTimer = setTimeout(step, stage === 'p1' ? 20 : 250);
  }

  // =========================================================================
  // DYNAMIC MUSIC & STINGERS (@89 BRIDGE + BUILT-IN CROSSFADER)
  // =========================================================================

  setMusicState(state, opts = {}) {
    const o = typeof opts === 'number' ? { fadeSec: opts } : (opts || {});
    const canonical = MUSIC_ALIASES[state] || state || 'silent';
    const musicEntry = this._lookupMusic(canonical);
    // Auto-delegate stingers (e.g. scene-fight-beats calling music('emp_down', 0.2)) so background music continues!
    if (STINGER_IDS.has(state) || STINGER_IDS.has(canonical) || musicEntry?.isStinger) {
      this.playStinger(canonical, o);
      return;
    }
    if (canonical === this.currentMusicState && !o.force) return;
    this.currentMusicState = canonical;
    this.stats.musicSwitches++;

    if (this.modules.musicEngine) {
      const eng = this.modules.musicEngine;
      if (typeof eng.setState === 'function') {
        try { eng.setState(canonical, o); return; } catch (err) { this._recordError('musicEngine.setState', err); }
      }
      if (typeof eng.play === 'function') {
        try { eng.play(canonical, o); return; } catch (err) { this._recordError('musicEngine.play', err); }
      }
    }

    if (canonical === 'silent') {
      this._stopBuiltInMusic(o.fadeSec ?? 0.6);
      return;
    }
    this._startBuiltInMusic(canonical, o);
  }

  crossfadeMusic(state, fadeSec = 0.8) {
    return this.setMusicState(state, typeof fadeSec === 'number' ? { fadeSec } : fadeSec);
  }

  setMusicIntensity(intensity) {
    this.musicIntensity = clamp(Number(intensity) || 0, 0, 1);
    if (this.modules.musicEngine && typeof this.modules.musicEngine.setIntensity === 'function') {
      try { this.modules.musicEngine.setIntensity(this.musicIntensity); } catch (_) {}
    }
    if (this._musicActive && this._musicActive.layerGain && this.ctx) {
      const t = this.ctx.currentTime;
      this._musicActive.layerGain.gain.setTargetAtTime(this.musicIntensity * (this._musicActive.layerBaseGain || 0.7), t, 0.25);
    }
  }

  async playStinger(id, opts = {}) {
    const canonical = MUSIC_ALIASES[id] || id;
    const now = nowMs();
    this._lastStingerTime = this._lastStingerTime || new Map();
    const prev = this._lastStingerTime.get(canonical) ?? -Infinity;
    if (now - prev < 350) return; // dedupe simultaneous canonical + legacy event aliases
    this._lastStingerTime.set(canonical, now);

    const o = typeof opts === 'number' ? { gain: opts } : (opts || {});
    if (this.modules.musicEngine && typeof this.modules.musicEngine.playStinger === 'function') {
      try {
        this.modules.musicEngine.playStinger(canonical, o);
        return;
      } catch (_) {}
    }
    const entry = this._lookupMusic(canonical);
    if (!entry || entry.ready === false || !entry.src) {
      this._playFallback(canonical, { bus: 'music', gain: 0.55 });
      return;
    }
    const ctx = this._ensureContext();
    if (!ctx || !this.buses.music) return;
    const buf = await this.loadBuffer(entry.src);
    if (!buf) {
      this._playFallback(canonical, { bus: 'music', gain: 0.55 });
      return;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const g = ctx.createGain();
    g.gain.value = (entry.gain ?? 0.8) * (o.gain ?? 1.0);
    src.connect(g);
    g.connect(this.buses.music);
    src.start();
  }

  _lookupMusic(key) {
    for (const v of idVariants(key)) {
      if (this.manifests.music.has(v)) return this.manifests.music.get(v);
    }
    return null;
  }

  async _startBuiltInMusic(key, opts = {}) {
    const ctx = this._ensureContext();
    if (!ctx || !this.buses.music) return;
    const entry = this._lookupMusic(key);
    const fadeSec = opts.fadeSec ?? 1.1;

    if (!entry || entry.ready === false || !entry.src) {
      this._stopBuiltInMusic(fadeSec);
      return;
    }

    const buf = await this.loadBuffer(entry.src);
    if (!buf || this.currentMusicState !== key) return;

    this._stopBuiltInMusic(fadeSec);

    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = entry.loop !== false;
    if (src.loop) {
      src.loopStart = entry.loopStart ?? 0;
      src.loopEnd = entry.loopEnd && entry.loopEnd <= buf.duration ? entry.loopEnd : buf.duration;
    }

    const gain = ctx.createGain();
    const targetGain = (entry.gain ?? 0.72) * (opts.gain ?? 1.0);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(targetGain, t + fadeSec);
    src.connect(gain);
    gain.connect(this.buses.music);
    src.start(t);

    this._musicActive = { key, source: src, gain, layerSource: null, layerGain: null };
  }

  _stopBuiltInMusic(fadeSec = 0.7) {
    if (!this._musicActive || !this.ctx) return;
    const active = this._musicActive;
    this._musicActive = null;
    const t = this.ctx.currentTime;
    try {
      active.gain.gain.cancelScheduledValues(t);
      active.gain.gain.setValueAtTime(Math.max(0.0001, active.gain.gain.value), t);
      active.gain.gain.linearRampToValueAtTime(0.0001, t + fadeSec);
      active.source.stop(t + fadeSec + 0.05);
      if (active.layerSource) active.layerSource.stop(t + fadeSec + 0.05);
    } catch (_) {}
  }

  // =========================================================================
  // AMBIENCE BED (PENTHOUSE P1 / P2 STORM / EMPTY VICTORY)
  // =========================================================================

  async setAmbience(mode) {
    const clean = mode || 'off';
    if (clean === this._ambienceMode) return;
    this._ambienceMode = clean;

    this._stopAmbience(0.8);
    if (clean === 'off') return;

    const sfxId =
      clean === 'penthouse_p2' ? 'amb_penthouse_p2'
      : clean === 'empty_penthouse' ? (this._lookupSfx('amb_penthouse_empty') ? 'amb_penthouse_empty' : 'amb_penthouse_p1')
      : 'amb_penthouse_p1';

    const entry = this._lookupSfx(sfxId);
    const ctx = this._ensureContext();
    if (!ctx || !this.buses.ambient || !entry || entry.ready === false || !entry.src) return;

    const buf = await this.loadBuffer(entry.src);
    if (!buf || this._ambienceMode !== clean) return;

    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const gain = ctx.createGain();
    const target = (entry.gain ?? 0.45) * (clean === 'empty_penthouse' ? 0.65 : 1.0);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(target, t + 1.2);
    src.connect(gain);
    gain.connect(this.buses.ambient);
    src.start(t);
    this._ambienceActive = { mode: clean, source: src, gain };
  }

  _stopAmbience(fadeSec = 0.6) {
    if (!this._ambienceActive || !this.ctx) return;
    const active = this._ambienceActive;
    this._ambienceActive = null;
    const t = this.ctx.currentTime;
    try {
      active.gain.gain.cancelScheduledValues(t);
      active.gain.gain.setValueAtTime(Math.max(0.0001, active.gain.gain.value), t);
      active.gain.gain.linearRampToValueAtTime(0.0001, t + fadeSec);
      active.source.stop(t + fadeSec + 0.05);
    } catch (_) {}
  }

  // =========================================================================
  // VOICE PLAYBACK, P2 DSP & WORD-TIMED SUBTITLE SYNC (@80, @76, @23, @82)
  // =========================================================================

  setSubtitleHandler(fn) {
    this._subtitleHandler = typeof fn === 'function' ? fn : null;
  }

  onVoiceEvent(fn) {
    if (typeof fn !== 'function') return () => {};
    this._voiceListeners.add(fn);
    return () => this._voiceListeners.delete(fn);
  }

  _lookupVoice(lineId) {
    const aliased = VOICE_ALIASES[lineId] || VOICE_ALIASES[String(lineId || '').toLowerCase()] || lineId;
    for (const v of [...idVariants(lineId), ...idVariants(aliased)]) {
      if (this.manifests.voiceBoss.has(v)) return { entry: this.manifests.voiceBoss.get(v), isBoss: true };
      if (this.manifests.voiceEmp.has(v)) return { entry: this.manifests.voiceEmp.get(v), isBoss: false };
    }
    return null;
  }

  /**
   * Play any voiced line (Boss or Employee) with automatic priority preemption,
   * P2 Silicon Seraph / WorkLink DSP routing, music ducking, and word-timed subtitle sync.
   * Safe in muted/headless mode (drives word-timing & end callbacks via wall clock!).
   */
  playVoice(lineId, opts = {}) {
    const found = this._lookupVoice(lineId);
    const entry = found?.entry || {};
    const priority = opts.priority ?? entry.priority ?? 40;
    const key = entry.src || String(lineId || '');
    const now = nowMs();
    const no = () => Promise.resolve({ skipped: true, duration: 0, stop: () => {} });

    // Whoever is talking, or about to (its file may still be loading), holds the microphone.
    const busy = this._voiceClaim;
    if (busy && busy.key === key) {
      // Scenes ask for a line directly and announce it on the bus as well: that's one line, said once.
      if (typeof opts.onWord === 'function') busy.onWord.push(opts.onWord);
      if (typeof opts.onEnd === 'function') busy.onEnd.push(opts.onEnd);
      return busy.promise;
    }
    // Combat barks don't repeat themselves word for word within a minute.
    const isScene = priority >= 90 || STORY_LINE.test(String(lineId || ''));
    if (!isScene && now - (this._saidAtMs.get(key) ?? -Infinity) < 60000) return no();
    // And they leave the fight some quiet in between, so that its own sounds can be heard.
    const pause = priority >= 76 ? 0 : priority >= 58 ? 1500 : 4000;
    if (!isScene && !busy && now - this._voiceEndedMs < pause) return no();

    if (busy) {
      const outranks = busy.record
        ? priority >= busy.priority + 15 || (opts.interrupt && priority >= busy.priority)
        : priority > busy.priority; // nobody has heard a word of it yet
      if (!outranks || (priority >= 90 && busy.priority >= 90 && busy.record)) {
        // What the story needs waits for its turn; a bark that comes too late isn't funny any more.
        const left = busy.record ? busy.record.duration - busy.record.getTime() : 3;
        const waits = priority >= 80 || /hijack|unmute|_run\d|^boss_(run|rant)/.test(String(lineId)) ? 4 : isScene || priority >= 64 ? 1.6 : 0.25;
        if (left > waits || (this._voiceNext && this._voiceNext.priority > priority)) return no();
        return new Promise((resolve) => {
          this._voiceNext?.resolve({ skipped: true, duration: 0, stop: () => {} });
          this._voiceNext = { lineId, opts, priority, until: now + waits * 1000 + 400, resolve };
        });
      }
      this.stopVoice('preempted');
    }

    const claim = {
      key,
      priority,
      askedAtMs: now,
      record: null,
      dropped: false,
      onWord: typeof opts.onWord === 'function' ? [opts.onWord] : [],
      onEnd: typeof opts.onEnd === 'function' ? [opts.onEnd] : [],
      promise: null,
    };
    this._voiceClaim = claim;
    claim.promise = this._speak(claim, lineId, found, entry, isScene, opts).catch((err) => {
      this._recordError('playVoice', err);
      if (this._voiceClaim === claim) this._voiceClaim = null;
      return { skipped: true, duration: 0, stop: () => {} };
    });
    return claim.promise;
  }

  async _speak(claim, lineId, found, entry, isScene, opts) {
    const priority = claim.priority;
    const isBoss = found ? found.isBoss : String(lineId || '').startsWith('boss');

    const mode = opts.mode || entry.busMode || entry.mode || (isBoss && (opts.phase === 2 || entry.phase === 2) ? 'p2' : 'normal');
    const text = opts.text || entry.text || '';
    const speakerId = opts.speakerId || entry.speaker || entry.speakerId || (isBoss ? 'jett' : 'employee');
    const speakerName = opts.speakerName || entry.speakerName || (isBoss ? 'Jett Mercer' : speakerId);
    const speakerRole = opts.speakerRole || entry.speakerRole || (isBoss ? 'Founder & CEO' : '');
    const speakerColor = opts.speakerColor || entry.speakerColor || (isBoss ? '#34d399' : '#8ab4f8');

    const hasFile = Boolean(entry.src && entry.ready !== false);
    const [buffer, words] = await Promise.all([
      hasFile ? this.loadBuffer(entry.src) : Promise.resolve(null),
      entry.timingSrc && entry.ready !== false ? this.loadWordTimings(entry.timingSrc) : Promise.resolve(entry.words || null),
    ]);

    // Somebody more important took the microphone meanwhile, or the moment for this bark has passed.
    if (claim.dropped || this._voiceClaim !== claim || (!isScene && nowMs() - claim.askedAtMs > 1500)) {
      if (this._voiceClaim === claim) this._voiceClaim = null;
      return { skipped: true, duration: 0, stop: () => {} };
    }
    this._saidAtMs.set(claim.key, nowMs());

    const wordList = Array.isArray(words) ? words : [];
    const wordDuration = wordList.length ? wordList[wordList.length - 1].end : 0;
    const estDuration = Math.max(1.2, (text.length / 16.5));
    const duration = buffer?.duration || wordDuration || opts.duration || estDuration;

    const ctx = this._ensureContext();
    const canPlayAudio = Boolean(ctx && buffer && ctx.state === 'running' && !this.muted);

    let sourceNode = null;
    let startedAtCtx = ctx ? ctx.currentTime : 0;
    const startedAtMs = nowMs();

    if (ctx && buffer && this.buses.voice) {
      try {
        sourceNode = ctx.createBufferSource();
        sourceNode.buffer = buffer;
        const g = ctx.createGain();
        g.gain.value = (entry.gain ?? 1.0) * (opts.gain ?? 1.0);
        const destBus =
          mode === 'p2' ? this.buses.voiceP2
          : mode === 'worklink' || mode === 'call' ? this.buses.voiceCall
          : this.buses.voice;
        sourceNode.connect(g);
        g.connect(destBus);
        startedAtCtx = ctx.currentTime;
        sourceNode.start(startedAtCtx);
      } catch (err) {
        this._recordError('playVoice source start', err);
        sourceNode = null;
      }
    }

    this._beginVoiceDuck();
    this.stats.voicePlayed++;

    let stopped = false;
    let endTimer = null;

    const getTime = () => {
      if (stopped) return duration;
      if (canPlayAudio && ctx && ctx.state === 'running') {
        return Math.max(0, ctx.currentTime - startedAtCtx);
      }
      return Math.max(0, (nowMs() - startedAtMs) / 1000);
    };

    const cleanup = (reason = 'ended') => {
      if (stopped) return;
      stopped = true;
      if (endTimer) { clearTimeout(endTimer); endTimer = null; }
      if (sourceNode) {
        try { sourceNode.onended = null; sourceNode.stop(); } catch (_) {}
        sourceNode = null;
      }
      if (this._currentVoice === voiceRecord) this._currentVoice = null;
      if (this._voiceClaim === claim) this._voiceClaim = null;
      this._voiceEndedMs = nowMs();
      this._endVoiceDuck();
      const endPayload = { id: lineId, lineId, speakerId, speaker: speakerId, reason, duration };
      this._emitVoice('end', endPayload);
      this._emitBus('voice:end', endPayload);
      for (const fn of claim.onEnd) {
        try { fn(endPayload); } catch (_) {}
      }
      const next = this._voiceNext;
      if (next && reason === 'ended') {
        this._voiceNext = null;
        if (nowMs() <= next.until) next.resolve(this.playVoice(next.lineId, next.opts));
        else next.resolve({ skipped: true, duration: 0, stop: () => {} });
      }
    };

    const voiceRecord = {
      id: lineId,
      speakerId,
      speakerName,
      speakerRole,
      speakerColor,
      text,
      words: wordList,
      jsonUrl: entry.timingSrc || null,
      mode,
      priority,
      duration,
      startedAtMs,
      startedAtCtx,
      getTime,
      lastWordIdx: -1,
      onWord: (w) => { for (const fn of claim.onWord) fn(w); },
      stop: (r = 'stopped') => cleanup(r),
    };
    claim.record = voiceRecord;
    this._currentVoice = voiceRecord;

    if (sourceNode) {
      sourceNode.onended = () => cleanup('ended');
    }
    // Always set a wall-clock safety end timer so headless/muted browsers complete cleanly!
    endTimer = setTimeout(() => cleanup('ended'), Math.ceil((duration + 0.12) * 1000));

    const startPayload = {
      id: lineId,
      lineId,
      speakerId,
      speaker: speakerId,
      speakerName,
      speakerRole,
      speakerColor,
      text,
      words: wordList,
      jsonUrl: entry.timingSrc || null,
      duration,
      getTime,
      mode,
      priority,
    };

    this._emitVoice('start', startPayload);
    this._emitBus('voice:start', startPayload);
    this._emitBus('voice:play', startPayload);
    this._emitBus('subtitle:show', startPayload);
    if (this._subtitleHandler) {
      try { this._subtitleHandler(startPayload); } catch (_) {}
    }

    return {
      skipped: false,
      id: lineId,
      duration,
      words: wordList,
      getTime,
      stop: voiceRecord.stop,
    };
  }

  playBossVoice(lineId, opts = {}) {
    return this.playVoice(lineId, { speakerId: 'jett', speakerName: 'Jett Mercer', ...opts });
  }

  playBossAttackBark(attackId, phase = 1, opts = {}) {
    if (this.modules.bossVoice && typeof this.modules.bossVoice.playAttackBark === 'function') {
      return this.modules.bossVoice.playAttackBark(attackId, phase, opts);
    }
    const now = nowMs();
    if (!opts.force && now - (this._lastBossBarkMs ?? -Infinity) < 5200) return Promise.resolve({ skipped: true, duration: 0, stop: () => {} });
    const helper = this._helpers?.bossVoice;
    const id = helper?.getBossAttackVoiceId ? helper.getBossAttackVoiceId(attackId, phase) : null;
    if (!id) return Promise.resolve({ skipped: true, duration: 0, stop: () => {} });
    this._lastBossBarkMs = now;
    return this.playBossVoice(id, { phase, priority: 42, ...opts });
  }

  playBossPool(poolName, opts = {}) {
    if (this.modules.bossVoice && typeof this.modules.bossVoice.playPool === 'function') {
      return this.modules.bossVoice.playPool(poolName, opts);
    }
    const helper = this._helpers?.bossVoice;
    const id = helper?.pickBossVoiceFromPool ? helper.pickBossVoiceFromPool(poolName) : null;
    if (!id) return Promise.resolve({ skipped: true, duration: 0, stop: () => {} });
    return this.playBossVoice(id, opts);
  }

  playBossVsEmployee(empIdOrIndex, opts = {}) {
    if (this.modules.bossVoice && typeof this.modules.bossVoice.playVsEmployee === 'function') {
      return this.modules.bossVoice.playVsEmployee(empIdOrIndex, opts);
    }
    const helper = this._helpers?.bossVoice;
    const id = helper?.getBossVsEmployeeVoiceId ? helper.getBossVsEmployeeVoiceId(empIdOrIndex) : null;
    if (!id) return Promise.resolve({ skipped: true, duration: 0, stop: () => {} });
    return this.playBossVoice(id, { priority: 58, ...opts });
  }

  playEmployeeVoice(empIdOrIndex, slotOrLineId, opts = {}) {
    const empHelper = this._helpers?.empVoice;
    if (empHelper?.getEmployeeVoiceCue && slotOrLineId && !String(slotOrLineId).startsWith('emp')) {
      const cue = empHelper.getEmployeeVoiceCue(empIdOrIndex, slotOrLineId);
      if (cue?.id) return this.playVoice(cue.id, opts);
    }
    let lineId = slotOrLineId;
    if (slotOrLineId && !String(slotOrLineId).includes('emp')) {
      const num = typeof empIdOrIndex === 'number'
        ? String(empIdOrIndex).padStart(2, '0')
        : (String(empIdOrIndex).match(/\d+/)?.[0]?.padStart(2, '0') || '01');
      lineId = `emp_${num}_${String(slotOrLineId).replace(/-/g, '_')}`;
    }
    return this.playVoice(lineId, opts);
  }

  stopVoice(reason = 'stopped') {
    const claim = this._voiceClaim;
    if (claim && !claim.record) {
      claim.dropped = true;
      this._voiceClaim = null;
    }
    if (reason !== 'preempted' && this._voiceNext) {
      const next = this._voiceNext;
      this._voiceNext = null;
      next.resolve({ skipped: true, duration: 0, stop: () => {} });
    }
    if (this._currentVoice) {
      this._currentVoice.stop(reason);
    }
  }

  /**
   * Used by src/cinematics/sequencer.js when skipping a directed scene.
   */
  stopCinematicVoices() {
    this.stopVoice('cinematic_skip');
    if (this.modules.empVoice && typeof this.modules.empVoice.stop === 'function') {
      try { this.modules.empVoice.stop('cinematic_skip'); } catch (_) {}
    }
    if (this.modules.bossVoice && typeof this.modules.bossVoice.stop === 'function') {
      try { this.modules.bossVoice.stop('cinematic_skip'); } catch (_) {}
    }
  }

  /**
   * Real-time vocal envelope (0..1) for Jett's mouth/visor glow (@23) and WorkLink tile speaker ring (@76).
   * Synthesizes crisp syllable energy from word timings even when muted/headless!
   */
  getVoiceAmplitude() {
    if (!this._currentVoice) return 0;
    if (this._voiceAnalyser && this._voiceAnalyserBuf && this.ctx && this.ctx.state === 'running' && !this.muted) {
      this._voiceAnalyser.getByteTimeDomainData(this._voiceAnalyserBuf);
      let sumSq = 0;
      for (let i = 0; i < this._voiceAnalyserBuf.length; i++) {
        const v = (this._voiceAnalyserBuf[i] - 128) / 128;
        sumSq += v * v;
      }
      const rms = Math.sqrt(sumSq / this._voiceAnalyserBuf.length);
      return clamp(rms * 3.8, 0, 1);
    }
    // Headless / muted envelope driven by word timings so WorkLink speaking ring still pulses!
    const t = this._currentVoice.getTime();
    const words = this._currentVoice.words;
    if (words && words.length) {
      for (let i = 0; i < words.length; i++) {
        const w = words[i];
        if (t >= w.start && t <= w.end) {
          const u = (t - w.start) / Math.max(0.05, w.end - w.start);
          return 0.35 + 0.55 * Math.sin(u * Math.PI);
        }
      }
      return 0.05;
    }
    return 0.4 + 0.35 * Math.abs(Math.sin(t * 14));
  }

  getActiveSpeaker() {
    if (!this._currentVoice) return null;
    return {
      id: this._currentVoice.id,
      speakerId: this._currentVoice.speakerId,
      speakerName: this._currentVoice.speakerName,
      amplitude: this.getVoiceAmplitude(),
    };
  }

  _emitVoice(type, payload) {
    for (const fn of this._voiceListeners) {
      try { fn(type, payload); } catch (_) {}
    }
  }

  // =========================================================================
  // SFX PLAYBACK (3D SPATIAL + ANTI-SPAM + HYBRID LAYERS + FALLBACKS)
  // =========================================================================

  _lookupSfx(id) {
    const aliased = SFX_ALIASES[id] || SFX_ALIASES[String(id || '').toLowerCase()] || id;
    for (const v of [...idVariants(id), ...idVariants(aliased)]) {
      if (this.manifests.sfx.has(v)) return this.manifests.sfx.get(v);
    }
    return null;
  }

  /**
   * Play any one-shot SFX by canonical ID with spatialization, pitch jitter,
   * anti-spam dedupe, polyphony cap, optional @92 procedural punch layer, and @94 fallback.
   */
  playSfx(id, opts = {}) {
    const key = normalizeId(id);
    if (!key) return null;

    const entry = this._lookupSfx(key);
    const now = nowMs();
    const cooldownMs = opts.cooldownMs ?? entry?.cooldownMs ?? 35;
    const prev = this._lastPlayTime.get(key) ?? -Infinity;
    if (cooldownMs > 0 && now - prev < cooldownMs) return 'skipped'; // on purpose silent: no stand-in either

    // The same recording twice in the same instant (an attack plays it itself and its stage plays it under another name,
    // or one blow cracks four slabs at once) isn't two sounds, only one that is twice as loud.
    if (entry?.src) {
      const together = /env_(marble_crack|debris)/.test(entry.src) ? 350 : 50;
      if (now - (this._lastFileMs.get(entry.src) ?? -Infinity) < together) return 'skipped';
    }

    const maxVoices = opts.maxVoices ?? entry?.maxVoices ?? 4;
    const activeCount = this._activeSfxCounts.get(key) || 0;
    if (activeCount >= maxVoices) return 'skipped';
    if (entry?.src) this._lastFileMs.set(entry.src, now);

    this._lastPlayTime.set(key, now);
    this.stats.sfxPlayed++;

    const ctx = this._ensureContext();
    if (!ctx || !this.buses.sfx) return null;

    const busName = opts.bus || entry?.bus || (key.startsWith('ui_') ? 'ui' : 'sfx');
    const targetBus = this.buses[busName] || this.buses.sfx;
    const spatial = entry?.spatial !== false && opts.pos ? this._computeSpatial(opts.pos) : { pan: 0, atten: 1.0 };
    const reqGain = opts.gain ?? opts.volume ?? 1.0;
    const baseGain = (entry?.gain ?? 0.85) * reqGain * spatial.atten;

    // Optional @92 hybrid Boss SFX punch/telegraph synth layer
    if (this.modules.bossSfxLayers && typeof this.modules.bossSfxLayers.playBossSynthLayer === 'function') {
      if (key.startsWith('p1_') || key.startsWith('p2_') || key.startsWith('boss_')) {
        try {
          this.modules.bossSfxLayers.playBossSynthLayer(ctx, targetBus, key, { ...opts, gain: baseGain, pan: spatial.pan });
        } catch (_) {}
      }
    }

    if (entry && entry.src && entry.ready !== false && !this._failedUrls.has(entry.src)) {
      const cached = this._bufferCache.get(entry.src);
      if (cached) {
        this._triggerSfxBuffer(key, cached, entry, targetBus, baseGain, spatial.pan, opts);
        return key;
      }
      // Async load on first hit; fire procedural fallback immediately if urgent so first attack has zero silence!
      this.loadBuffer(entry.src).then((buf) => {
        if (buf && !opts.noLatePlay) {
          // Avoid double-triggering if fallback already covered it cleanly
        }
      });
    }

    // Immediate procedural fallback (@94 or built-in)
    this._playFallback(key, {
      ...opts,
      bus: busName,
      gain: baseGain,
      pan: spatial.pan,
      fallbackType: entry?.fallbackType,
    });
    return key;
  }

  _triggerSfxBuffer(key, buffer, entry, targetBus, gainVal, panVal, opts) {
    const ctx = this.ctx;
    if (!ctx) return;
    try {
      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const jitter = opts.pitchJitter ?? entry?.pitchJitter ?? 0.04;
      const basePitch = opts.pitch ?? 1.0;
      const rate = clamp(basePitch * (1 + (Math.random() * 2 - 1) * jitter), 0.5, 2.0);
      src.playbackRate.value = rate;

      const gain = ctx.createGain();
      gain.gain.value = clamp(gainVal, 0.001, 1.8);

      let tail = gain;
      if (Math.abs(panVal) > 0.02 && typeof ctx.createStereoPanner === 'function') {
        const panner = ctx.createStereoPanner();
        panner.pan.value = clamp(panVal, -1, 1);
        gain.connect(panner);
        tail = panner;
      }

      src.connect(gain);
      tail.connect(targetBus);

      this._activeSfxCounts.set(key, (this._activeSfxCounts.get(key) || 0) + 1);
      src.onended = () => {
        const next = Math.max(0, (this._activeSfxCounts.get(key) || 1) - 1);
        this._activeSfxCounts.set(key, next);
      };
      src.start();
    } catch (err) {
      this._recordError(`triggerSfxBuffer ${key}`, err);
    }
  }

  _playFallback(id, opts = {}) {
    const ctx = this._ensureContext();
    if (!ctx || !this.buses.sfx) return;
    this.stats.fallbackHits++;

    const busName = opts.bus || 'sfx';
    const destBus = this.buses[busName] || this.buses.sfx;

    let dest = destBus;
    if (opts.pan && Math.abs(opts.pan) > 0.02 && typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.value = clamp(opts.pan, -1, 1);
      panner.connect(destBus);
      dest = panner;
    }

    const fb = this.modules.fallbacks;
    if (fb) {
      const fn = fb.playProceduralFallback || fb.playFallback || fb.default;
      if (typeof fn === 'function') {
        try {
          const handled = fn(ctx, dest, id, opts);
          if (handled !== false) return;
        } catch (_) {}
      }
    }

    try {
      builtinEmergencySynth(ctx, dest, id, opts);
    } catch (_) {}
  }

  // Domain-specific convenience helpers (also bridge to @93 modules if present)
  playSFX(id, opts = {}) {
    return this.playSfx(id, opts);
  }

  playUI(type, opts = {}) {
    return this.playWorkLinkSfx(type, opts);
  }

  playAttackSfx(attackId, stage = 'active', opts = {}) {
    const mapped = ATTACK_STAGE_SFX_MAP[attackId];
    const sfxId = (mapped && (mapped[stage] || mapped.active)) || attackId;
    return this.playSfx(sfxId, opts);
  }

  playEmployeeSfx(type, pos, opts = {}) {
    if (this.modules.employeeSfx && typeof this.modules.employeeSfx.play === 'function') {
      try {
        const handled = this.modules.employeeSfx.play(type, { pos, ...opts });
        if (handled !== false) return;
      } catch (_) {}
    }
    const id = String(type || '').startsWith('emp_') ? type : `emp_${type}`;
    return this.playSfx(id, { pos, ...opts });
  }

  playDestruction(type, pos, intensity = 1.0) {
    if (this.modules.destructionSfx && typeof this.modules.destructionSfx.play === 'function') {
      try {
        const handled = this.modules.destructionSfx.play(type, { pos, intensity });
        if (handled !== false) return;
      } catch (_) {}
    }
    const id = String(type || '').startsWith('env_') ? type : `env_${type}`;
    return this.playSfx(id, { pos, gain: clamp(0.65 + intensity * 0.45, 0.4, 1.3) });
  }

  playWorkLinkSfx(type, opts = {}) {
    if (this.modules.worklinkSfx && typeof this.modules.worklinkSfx.play === 'function') {
      try {
        const handled = this.modules.worklinkSfx.play(type, opts);
        if (handled !== false) return;
      } catch (_) {}
    }
    const id = String(type || '').startsWith('ui_') ? type : `ui_${type}`;
    return this.playSfx(id, { bus: 'ui', cooldownMs: 25, ...opts });
  }

  // =========================================================================
  // PER-FRAME UPDATE (CONTINUOUS FOLEY + WORD-TIMED SUBTITLE TICK)
  // =========================================================================

  /**
   * Call every render frame: updates continuous chair/P2-wing foley, music reactivity,
   * and advances word-timing callbacks for active voice lines.
   */
  update(dt, frameState = null) {
    // 1. Advance active voice word-timing events
    if (this._currentVoice && this._currentVoice.words.length > 0) {
      const v = this._currentVoice;
      const t = v.getTime();
      while (v.lastWordIdx + 1 < v.words.length && t >= v.words[v.lastWordIdx + 1].start) {
        v.lastWordIdx++;
        const w = v.words[v.lastWordIdx];
        const wordPayload = { id: v.id, lineId: v.id, speakerId: v.speakerId, index: v.lastWordIdx, wordIndex: v.lastWordIdx, word: w.word, start: w.start, end: w.end };
        if (v.onWord) {
          try { v.onWord(wordPayload); } catch (_) {}
        }
        this._emitVoice('word', wordPayload);
        this._emitBus('voice:word', wordPayload);
      }
    }

    // 2. Sync listener & enrich frameState so ALL submodules (@89 music, @93 acoustics, @94 foley/reactor, @88 reactive)
    // always receive complete speed/angularSpeed/heat/overclock/inCombat/employeesRemaining telemetry!
    let fs = frameState;
    const g = isBrowserEnv() ? window.__GAME__ : null;
    const sim = g?.sim || null;
    if (!fs && sim) {
      const b = sim.boss;
      const e = sim.employee;
      const yaw = b?.yaw || 0;
      const fx = Math.sin(yaw);
      const fz = Math.cos(yaw);
      const camPos = g.cameraSystem?.gameplayCamera?.position;
      fs = {
        listener: {
          pos: camPos ? { x: camPos.x, y: camPos.y, z: camPos.z } : { x: (b?.x || 0) - fx * 6, y: 3.4, z: (b?.z || 0) - fz * 6 },
          forward: { x: fx, y: 0, z: fz },
        },
        boss: b,
        employee: e,
        phase: b?.phase || 1,
        empId: e?.def?.id || e?.id || null,
        empIndex: e?.def?.index || ((sim.waveIndex || 0) + 1),
      };
    }
    if (fs) {
      const b = fs.boss || sim?.boss || null;
      const heat = fs.heat ?? fs.bossHeat ?? b?.heat ?? 0;
      const phase = fs.phase ?? b?.phase ?? 1;
      const simState = fs.gameState ?? sim?.state ?? '';
      const enriched = {
        ...fs,
        phase,
        speed: fs.speed ?? (b ? Math.hypot(b.vx || 0, b.vz || 0) : 0),
        angularSpeed: fs.angularSpeed ?? Math.abs(b?.angularVel || b?.yawVel || b?.turnRate || 0),
        drifting: fs.drifting ?? Boolean(b?.isDrifting || (b?.currentAttack && String(b.currentAttack).includes('drift'))),
        heat,
        bossHeat: heat,
        throttled: fs.throttled ?? Boolean(b?.throttled || heat >= 100),
        overclock: fs.overclock ?? clamp(heat / 100, 0, 1),
        bossHpRatio: fs.bossHpRatio ?? (b?.maxHp ? clamp((b.hp || 0) / b.maxHp, 0, 1) : 1),
        employeesRemaining: fs.employeesRemaining ?? (typeof sim?.aliveCount === 'number'
          ? sim.aliveCount
          : Array.isArray(sim?.roster) ? Math.max(0, sim.roster.length - (sim.waveIndex || 0)) : 10),
        totalEmployees: fs.totalEmployees ?? (Array.isArray(sim?.roster) ? sim.roster.length : 10),
        skylightOpen: fs.skylightOpen ?? (phase === 2),
        inCombat: fs.inCombat ?? (simState === 'FIGHTING' || simState === 'FIGHT' || simState === 'COMBAT'),
        gameState: simState,
        hitstop: fs.hitstop ?? fs.hitstopTimer ?? sim?.hitstopTimer ?? 0,
        hitstopTimer: fs.hitstopTimer ?? fs.hitstop ?? sim?.hitstopTimer ?? 0,
        paused: this.paused,
        muted: this.muted,
      };

      if (enriched.listener) {
        this.setListener(enriched.listener.pos, enriched.listener.forward, enriched.listener.right);
      }
      if (this.modules.foley && typeof this.modules.foley.update === 'function') {
        try { this.modules.foley.update(dt, enriched); } catch (_) {}
      }
      if (this.modules.musicEngine && typeof this.modules.musicEngine.update === 'function') {
        try { this.modules.musicEngine.update(dt, enriched); } catch (_) {}
      }
      if (this.modules.destructionSfx && typeof this.modules.destructionSfx.update === 'function') {
        try { this.modules.destructionSfx.update(dt, enriched); } catch (_) {}
      }
      if (this.modules.penthouseAcoustics && typeof this.modules.penthouseAcoustics.update === 'function') {
        try { this.modules.penthouseAcoustics.update(dt, enriched); } catch (_) {}
      }
      if (this.modules.reactiveCommentary && typeof this.modules.reactiveCommentary.update === 'function') {
        try { this.modules.reactiveCommentary.update(dt, enriched); } catch (_) {}
      }
      if (this.modules.audioReactor && typeof this.modules.audioReactor.update === 'function') {
        try { this.modules.audioReactor.update(dt, enriched); } catch (_) {}
      }
    }
  }

  /**
   * Live audio-reactive telemetry for 3D visuals (@23 jaw/visor glow, @66 floor pulse, @76 WorkLink speaker ring).
   */
  getAudioReactiveState() {
    if (this.modules.audioReactor && typeof this.modules.audioReactor.getState === 'function') {
      try {
        const s = this.modules.audioReactor.getState();
        if (s) return { ...s, activeSpeakerId: this._currentVoice?.speakerId || null, activeSpeakerName: this._currentVoice?.speakerName || null, musicState: this.currentMusicState };
      } catch (_) {}
    }
    const voiceAmp = this.getVoiceAmplitude();
    const musicBeat = typeof this.modules.musicEngine?.getBeatPulse === 'function'
      ? this.modules.musicEngine.getBeatPulse()
      : (this.currentMusicState === 'silent' ? 0 : 0.5 + 0.5 * Math.sin(nowMs() * 0.008));
    return {
      voiceAmp,
      isSpeaking: Boolean(this._currentVoice),
      activeSpeakerId: this._currentVoice?.speakerId || null,
      activeSpeakerName: this._currentVoice?.speakerName || null,
      musicState: this.currentMusicState,
      musicIntensity: this.musicIntensity,
      beatPulse: clamp(Number(musicBeat) || 0, 0, 1),
      paused: this.paused,
    };
  }

  updateFoley(dt, foleyState) {
    if (this.modules.foley && typeof this.modules.foley.update === 'function') {
      try {
        this.modules.foley.update(dt, { ...foleyState, paused: this.paused, muted: this.muted });
      } catch (_) {}
    }
  }

  // =========================================================================
  // GAME EVENT BUS AUTO-BRIDGE (@11, @19, @25, @38, @51, @66, @75, @82)
  // =========================================================================

  connectEventBus(bus) {
    this.disconnectEventBus();
    if (!bus || typeof bus.on !== 'function') return;
    this._eventBus = bus;

    const sub = (ev, handler) => {
      const unsub = bus.on(ev, (payload) => {
        try { handler(payload || {}); } catch (err) { this._recordError(`event ${ev}`, err); }
      });
      if (typeof unsub === 'function') this._busUnsubs.push(unsub);
    };

    // Direct audio commands (canonical EVENTS.SFX_TRIGGER = 'audio:sfx' + convenience aliases)
    sub('audio:sfx', (p) => this.playSfx(p.id || p.sfx, { pos: p.pos, gain: p.volume ?? p.gain, pitch: p.pitch }));
    sub('audio:play', (p) => this.playSfx(p.id || p.sfx, p));
    sub('audio:music', (p) => this.setMusicState(p.state || p.track, p));
    sub('audio:intensity', (p) => this.setMusicIntensity(p.value ?? p.intensity ?? 0));
    sub('audio:stinger', (p) => this.playStinger(p.id || p.stinger, p));
    sub('audio:voice', (p) => this.playVoice(p.id || p.lineId, p));
    sub('audio:ambience', (p) => this.setAmbience(p.mode || p.state));
    sub('dialogue:line', (p) => {
      const id = p.voiceKey || p.lineId;
      if (id) this.playVoice(id, { speakerId: p.speakerId, text: p.text, priority: p.priority ?? 55 });
    });

    // Canonical src/contracts/events.js Boss Combat & Lifecycle
    // (When @92 bossSfx and @90 bossVoice are attached, they own bespoke attack SFX & reactive Jett barks!)
    sub('boss:attack:windup', (p) => {
      if (!this.modules.bossSfx) this.playAttackSfx(p.attackId || p.id, 'telegraph', { pos: p.boss?.pos || p.pos });
      if (!this.modules.bossVoice && Math.random() < 0.45) this.playBossAttackBark(p.attackId || p.id, p.phase || 1);
    });
    sub('boss:attack:active', (p) => {
      if (!this.modules.bossSfx) this.playAttackSfx(p.attackId || p.id, 'active', { pos: p.boss?.pos || p.pos });
    });
    sub('boss:attack:feint', (p) => {
      if (!this.modules.bossSfx) this.playSfx('boss_chair_brake', { pos: p.boss?.pos || p.pos, gain: 0.7 });
    });
    sub('boss:grab:connect', (p) => {
      if (!this.modules.bossSfx) this.playSfx('boss_guard_break', { pos: p.boss?.pos || p.pos });
    });
    sub('boss:grab:slam', (p) => {
      if (!this.modules.bossSfx) this.playAttackSfx(p.attackId || 'p1_pink_slip_grab', 'impact', { pos: p.boss?.pos || p.pos });
      if (!this.modules.bossVoice) this.playBossVoice('boss_p1_06_grab_hit', { priority: 52 });
      this.triggerHitstop(110, 1.15);
    });
    sub('boss:hit', (p) => {
      if (!this.modules.employeeSfx) this.playEmployeeSfx('hit_boss', p.pos || p.boss?.pos);
      if (!this.modules.bossVoice && (p.damage || 0) >= 50) this.playBossPool('hurt', { priority: 34 });
    });
    sub('boss:staggered', (p) => {
      if (!this.modules.bossSfx) this.playSfx('boss_stagger', { pos: p.boss?.pos || p.pos });
      if (!this.modules.bossVoice) this.playBossVoice('boss_react_stagger_01', { priority: 48 });
      this.triggerHitstop(120, 1.1);
    });
    let lastPhase2Ms = -Infinity;
    let lastEmpDeadMs = -Infinity;
    const onPhase2Start = (p) => {
      const now = nowMs();
      if (now - lastPhase2Ms < 400) return; // GameEngine emits both boss:phase2:start & boss:phase2!
      lastPhase2Ms = now;
      if (!this.modules.bossSfx) this.playSfx('p2_chair_shatter', { pos: p.boss?.pos || p.pos });
      this.setAmbience('penthouse_p2');
      this.warmStage('p2');
      const isMaren = String(p.forcedByEmployeeId || this._activeEmpId || '').includes('10') || String(p.forcedByEmployeeId || '').includes('maren');
      if (p.firstTime === false) {
        const target = isMaren && this._lookupMusic('maren_p2_requiem') ? 'maren_p2_requiem' : (isMaren ? 'p2_climax' : 'p2_seraph');
        this.setMusicState(target);
        this.playStinger('p2_transform_short');
      } else {
        this.setMusicState('p2_ascension');
      }
    };
    sub('boss:phase2:start', onPhase2Start);
    sub('boss:phase2:done', (p) => {
      const isMaren = String(p.employeeId || this._activeEmpId || '').includes('10') || String(this._activeEmpId || '').includes('maren');
      const target = isMaren && this._lookupMusic('maren_p2_requiem') ? 'maren_p2_requiem' : (isMaren ? 'p2_climax' : 'p2_seraph');
      this.setMusicState(target);
    });
    sub('boss:dead', () => {
      this.setMusicState('defeat_takeover');
    });

    // Canonical src/contracts/events.js Employee Combat & Tells
    // (When @93 specialist engines are attached to EventBus, they drive bespoke per-employee/prop/UI SFX so we skip duplicate generic SFX!)
    sub('wave:started', (p) => {
      const emp = p.employee || p;
      const empIdx = emp.index ?? ((p.waveIndex ?? 0) + 1);
      this._activeEmpId = emp.id || `emp_${String(empIdx).padStart(2, '0')}`;
      this.warmStage('p1');
      setTimeout(() => this.warmStage('p2'), 6000);
      if (!this.modules.destructionSfx) {
        this.playDestruction('env_elevator_ding', { x: -17.5, y: 2, z: 0 }, 1.0);
      }
      if (emp.secret || empIdx >= 11) {
        this.playStinger('secret_reveal');
        this.setMusicState(empIdx === 13 ? 'kyle_speedrun' : 'secret_duel');
      } else {
        this.setMusicState(empIdx >= 6 ? 'p1_intense' : 'p1_base');
      }
      if ((emp.id || empIdx) && !this.modules.empVoice) {
        this.playEmployeeVoice(emp.id || empIdx, 'intro', { priority: 56 });
      }
    });
    sub('wave:cleared', () => {
      this.playStinger('emp_down');
    });
    sub('emp:attack:start', (p) => {
      if (!this.modules.employeeSfx) this.playEmployeeSfx('swing_light', p.pos);
    });
    sub('emp:dodge', (p) => {
      if (!this.modules.employeeSfx) this.playEmployeeSfx(p.isPanicRoll ? 'roll' : 'dash', p.pos);
    });
    sub('emp:block', (p) => {
      if (p.guardBroken) {
        if (!this.modules.employeeSfx) this.playSfx('boss_guard_break', { pos: p.pos });
        if (!this.modules.bossVoice) this.playBossVoice('boss_react_guard_01', { priority: 42 });
        this.triggerHitstop(115, 1.1);
      } else if (!this.modules.employeeSfx) {
        this.playEmployeeSfx('block', p.pos);
      }
    });
    sub('emp:parry', (p) => {
      if (!this.modules.employeeSfx) this.playEmployeeSfx('parry', p.pos);
      this.triggerHitstop(110, 1.05);
    });
    sub('emp:exhausted', (p) => {
      if (!this.modules.employeeSfx) this.playEmployeeSfx('exhausted', p.pos);
      if (p.employeeId && !this.modules.empVoice) this.playEmployeeVoice(p.employeeId, 'exhausted', { priority: 38 });
      if (!this.modules.bossVoice && Math.random() < 0.5) this.playBossPool('react_exhaust', { priority: 36 });
    });
    sub('emp:heal:start', (p) => {
      if (!this.modules.employeeSfx) this.playEmployeeSfx('flask_sip', p.pos);
      if (p.employeeId && !this.modules.empVoice) this.playEmployeeVoice(p.employeeId, 'heal', { priority: 36 });
      if (!this.modules.bossVoice && Math.random() < 0.55) this.playBossPool('react_heal', { priority: 38 });
    });
    sub('emp:heal:interrupted', (p) => {
      this.playSfx('boss_hit_heavy', { pos: p.pos });
      this.triggerHitstop(90, 0.9);
    });
    sub('emp:hit', (p) => {
      if (this.modules.bossSfx) return;
      const heavy = (p.damage || 0) >= 85 || p.isRollCatch || p.isCounter;
      this.playSfx(heavy ? 'boss_hit_heavy' : 'boss_hit_light', { pos: p.pos });
    });
    const onEmpDead = (p) => {
      const now = nowMs();
      if (now - lastEmpDeadMs < 400) return; // GameEngine emits both emp:dead & employee:defeated!
      lastEmpDeadMs = now;
      if (!this.modules.employeeSfx) this.playEmployeeSfx('defeated', p.pos);
      this.playStinger('emp_down');
      if ((p.employeeId || p.empId || p.index) && !this.modules.empVoice) {
        this.playEmployeeVoice(p.employeeId || p.empId || p.index, 'defeat', { priority: 62 });
      }
    };
    sub('emp:dead', onEmpDead);

    // World entities, hazards & destructible penthouse props
    sub('world:hazard:detonate', (p) => {
      if (!this.modules.bossSfx) this.playAttackSfx(p.kind || p.attackId, 'detonate', { pos: p.pos });
    });
    sub('world:projectile:hit', (p) => {
      if (!this.modules.bossSfx) this.playAttackSfx(p.kind || p.attackId, 'impact', { pos: p.pos });
    });
    sub('arena:prop:damaged', (p) => {
      if (!this.modules.destructionSfx) this.playDestruction(p.propId || 'env_marble_crack', p.pos, 0.5);
    });
    sub('arena:prop:destroyed', (p) => {
      if (!this.modules.destructionSfx) {
        this.playDestruction(p.interactiveTrigger || p.propId || p.zoneId || 'env_desk_smash', p.pos, 1.0);
      }
    });
    sub('arena:interactive', (p) => {
      if (!this.modules.destructionSfx) {
        this.playDestruction(p.kind === 'oven_burst' ? 'env_oven_burst' : (p.kind || 'env_oven_burst'), p.pos, 1.15);
      }
    });

    // WorkLink UI, AI Learning & Feedback
    sub('worklink:learning', (p) => {
      if (!this.modules.worklinkSfx) this.playWorkLinkSfx('ui_learning_alert');
      if (p.speakerId && !this.modules.empVoice) {
        this.playEmployeeVoice(p.speakerId, 'call_learn', { mode: 'worklink', priority: 48 });
      }
    });
    sub('worklink:chat', () => {
      if (!this.modules.worklinkSfx) this.playWorkLinkSfx('ui_chat_ping', { gain: 0.6 });
    });
    sub('worklink:tile', (p) => {
      if (this.modules.worklinkSfx) return;
      if (p.status === 'defeated') this.playWorkLinkSfx('ui_tile_leave');
      else if (p.status === 'shocked') this.playWorkLinkSfx('ui_call_glitch_panic');
    });
    sub('fx:hitstop', (p) => {
      const ms = p.durationMs ?? (p.duration ? p.duration * 1000 : 85);
      this.triggerHitstop(ms, p.intensity ?? 1.0);
      if (ms >= 85) this.playSfx('boss_hitstop_crunch', { gain: 0.72 });
    });
    sub('meta:achievement', () => {
      if (!this.modules.worklinkSfx) this.playWorkLinkSfx('ui_achievement');
    });
    sub('meta:secret', () => this.playStinger('secret_reveal'));

    // Canonical state transitions (matches src/contracts/constants.js GAME_STATE 1:1 + aliases)
    const handleStateChange = (p) => {
      const s = String(p.next || p.state || p.to || '').toUpperCase();
      const meta = p.meta || p;
      if (s === 'MENU' || s === 'TITLE' || s === 'BOOT') {
        this.setMusicState('menu_call');
        this.setAmbience('off');
      } else if (s === 'CINEMATIC_OPENING' || s === 'OPENING' || s === 'INTRO') {
        this.setMusicState('opening_layoff');
        this.setAmbience('penthouse_p1');
      } else if (s === 'PRACTICE') {
        this.setMusicState('practice');
        this.setAmbience('penthouse_p1');
      } else if (s === 'FIGHTING' || s === 'FIGHT' || s === 'COMBAT' || s === 'EMPLOYEE_ENTRANCE') {
        const isSecret = Boolean(meta.secret || (meta.empIndex || 0) >= 11);
        const phase = meta.phase || 1;
        this.setAmbience(phase === 2 ? 'penthouse_p2' : 'penthouse_p1');
        if (meta.practice) this.setMusicState('practice');
        else if (isSecret) this.setMusicState(meta.empIndex === 13 ? 'kyle_speedrun' : 'secret_duel');
        else if (phase === 2) this.setMusicState(meta.climax ? 'p2_climax' : 'p2_seraph');
        else this.setMusicState((meta.empIndex || 1) >= 6 ? 'p1_intense' : 'p1_base');
      } else if (s === 'CINEMATIC_PHASE2' || s === 'PHASE2_CINEMA' || s === 'PHASE2') {
        this.setMusicState('p2_ascension');
        this.setAmbience('penthouse_p2');
      } else if (s === 'EMPLOYEE_FINISHER') {
        this.triggerHitstop(110, 1.1);
      } else if (s === 'CINEMATIC_VICTORY' || s === 'VICTORY') {
        this.setMusicState('victory_elegy');
        this.setAmbience('empty_penthouse');
      } else if (s === 'CINEMATIC_DEFEAT' || s === 'DEFEAT') {
        this.setMusicState('defeat_takeover');
      } else if (s === 'PAUSED') {
        this.setPaused(true);
      }
      if (s !== 'PAUSED' && this.paused) this.setPaused(false);
    };
    sub('state:changed', handleStateChange);
    sub('game:state', handleStateChange);

    // Backwards-compatible aliases
    sub('combat:attack', (p) => this.playAttackSfx(p.attackId || p.id, p.stage || 'active', { pos: p.pos, gain: p.gain }));
    sub('combat:telegraph', (p) => this.playAttackSfx(p.attackId || p.id, 'telegraph', { pos: p.pos }));
    sub('combat:hit', (p) => {
      if (p.target === 'boss') this.playEmployeeSfx('hit_boss', p.pos);
      else this.playSfx(p.heavy ? 'boss_hit_heavy' : 'boss_hit_light', { pos: p.pos });
      if (p.hitstopMs) this.triggerHitstop(p.hitstopMs, p.heavy ? 1.1 : 0.7);
    });
    sub('combat:hitstop', (p) => this.triggerHitstop(p.durationMs ?? p.ms ?? 85, p.intensity ?? 1.0));
    sub('combat:parry', (p) => { this.playEmployeeSfx('parry', p.pos); this.triggerHitstop(110, 1.0); });
    sub('combat:guard_break', (p) => { this.playSfx('boss_guard_break', { pos: p.pos }); this.triggerHitstop(120, 1.15); });
    sub('boss:stagger', (p) => this.playSfx('boss_stagger', { pos: p.pos }));
    sub('boss:phase2', onPhase2Start);
    sub('employee:enter', (p) => {
      if (!this.modules.destructionSfx) this.playDestruction('env_elevator_ding', { x: -17.5, y: 2, z: 0 }, 1.0);
      if ((p.empId || p.index) && !this.modules.empVoice) this.playEmployeeVoice(p.empId || p.index, 'intro', { priority: 55 });
    });
    sub('employee:dodge', (p) => { if (!this.modules.employeeSfx) this.playEmployeeSfx(p.roll ? 'roll' : 'dash', p.pos); });
    sub('employee:heal', (p) => {
      if (!this.modules.employeeSfx) this.playEmployeeSfx('flask_sip', p.pos);
      if ((p.empId || p.index) && !this.modules.empVoice) this.playEmployeeVoice(p.empId || p.index, 'heal', { priority: 35 });
    });
    sub('employee:exhausted', (p) => {
      if (!this.modules.employeeSfx) this.playEmployeeSfx('exhausted', p.pos);
      if ((p.empId || p.index) && !this.modules.empVoice) this.playEmployeeVoice(p.empId || p.index, 'exhausted', { priority: 38 });
    });
    sub('employee:defeated', onEmpDead);
    sub('arena:destruct', (p) => this.playDestruction(p.type || 'env_desk_smash', p.pos, p.intensity ?? 1.0));
    sub('worklink:tile_dark', () => this.playWorkLinkSfx('ui_tile_leave'));
    sub('worklink:learn', (p) => this.playWorkLinkSfx('ui_learning_alert'));
    sub('ui:achievement', () => this.playWorkLinkSfx('ui_achievement'));
    sub('ui:phase_banner', () => this.playWorkLinkSfx('ui_phase_banner'));

    // Re-attach specialist engines so they also receive the live EventBus
    for (const key of ['empVoice', 'bossVoice', 'bossSfx', 'employeeSfx', 'destructionSfx', 'worklinkSfx', 'penthouseAcoustics', 'reactiveCommentary']) {
      const m = this.modules[key];
      if (m) this._wireSingleModule(key, m);
    }
  }

  disconnectEventBus() {
    for (const unsub of this._busUnsubs) {
      try { unsub(); } catch (_) {}
    }
    this._busUnsubs = [];
    this._eventBus = null;
  }

  _emitBus(event, payload) {
    if (this._eventBus && typeof this._eventBus.emit === 'function') {
      try { this._eventBus.emit(event, payload); } catch (_) {}
    }
  }

  // =========================================================================
  // TELEMETRY & CLEANUP
  // =========================================================================

  _recordError(context, err) {
    const msg = `[Audio:${context}] ${err?.message || String(err)}`;
    if (this.stats.errors.length < 30) this.stats.errors.push(msg);
  }

  getDebugState() {
    return {
      initialized: this.initialized,
      unlocked: this.unlocked,
      ctxState: this.ctx?.state || 'none',
      muted: this.muted,
      paused: this.paused,
      musicState: this.currentMusicState,
      musicIntensity: this.musicIntensity,
      ambienceMode: this._ambienceMode,
      activeVoice: this._currentVoice ? this._currentVoice.id : null,
      manifestCounts: {
        music: this.manifests.music.size,
        sfx: this.manifests.sfx.size,
        voiceBoss: this.manifests.voiceBoss.size,
        voiceEmp: this.manifests.voiceEmp.size,
      },
      loadedModules: Object.entries(this.modules).filter(([, v]) => Boolean(v)).map(([k]) => k),
      stats: { ...this.stats, errorCount: this.stats.errors.length },
    };
  }

  dispose() {
    if (this._warmTimer) { clearTimeout(this._warmTimer); this._warmTimer = null; }
    this.stopVoice('disposed');
    this._stopBuiltInMusic(0.05);
    this._stopAmbience(0.05);
    this.disconnectEventBus();
    if (isBrowserEnv() && this._unlockAttached) {
      for (const ev of ['pointerdown', 'mousedown', 'keydown', 'touchstart']) {
        window.removeEventListener(ev, this._unlockBound);
      }
      this._unlockAttached = false;
    }
    if (this.ctx) {
      try { this.ctx.close(); } catch (_) {}
      this.ctx = null;
    }
  }
}

export const audioManager = new AudioManager();
export default audioManager;
