/**
 * OVERCLOCKED: THE LAST ALL-HANDS — Dynamic Penthouse Acoustics & Audio Storytelling Director
 * Owned by Session 93 (@audio). Native ES Module (.js), zero build step, zero external deps.
 *
 * Pure Web Audio procedural DSP & adaptive sonic storytelling layer (ZERO extra asset weight!):
 *  1. Dynamic Architectural Reverb Send: morphs subtly from tight obsidian executive suite
 *     (Wave 1) -> hollow echoing empty glass skyscraper (Waves 4-10 as employees fall) ->
 *     vast open-air night skyline (Phase 2 skylight open) -> haunting cathedral silence (Victory).
 *  2. Shrinking WorkLink Typing Chorus: routed through the WorkLink VoIP call bus — when
 *     coworkers react or analyze your patterns on WorkLink, you hear a stereo chorus of
 *     keyboards typing proportional to how many employees are STILL ALIVE on the call!
 *     9 watchers = frantic polyphonic chat typing; 1 watcher = eerie lone keystrokes; 0 = silence.
 *  3. GPU Coil-Whine Heat Telemetry: above 78% Boss Heat, fades in an unmistakable subtle
 *     high-frequency capacitor coil-whine that climbs smoothly until 100% thermal-throttle trip!
 *  4. Soulslike Boss-Side Dopamine Sweeteners: crisp golden bell-crunch on Roll-Catch hits,
 *     cheeky "gotcha!" crystal ping when an employee bites a Boss Feint, critical glass sting
 *     on Heal-Snipes, and tension shimmer after getting parried!
 *  5. Live $VRDT Market & Keynote Sonification: escalating 6-tier Corporate Rating-Up chords
 *     (PIP -> $10T SINGULARITY), ticker surge/dip pings, and Shiny Jacket gloss chord!
 */

import { getSharedNoiseBuffer, playPrismBellNote } from './sfx-world-manifest.js';

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function nowMs() {
  return typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
}

/**
 * Synthesize a clean procedural stereo Impulse Response matching a specific architectural state.
 * @param {AudioContext} ctx
 * @param {'office_tight'|'office_empty'|'open_storm'|'victory_void'} profile
 */
function buildArchitecturalIR(ctx, profile) {
  const sr = ctx.sampleRate || 48000;
  const spec = {
    office_tight: { dur: 0.42, decay: 4.2, bright: 0.55, earlyGap: 0.014, gain: 0.36 },
    office_empty: { dur: 1.45, decay: 2.3, bright: 0.72, earlyGap: 0.028, gain: 0.48 },
    open_storm:   { dur: 1.85, decay: 1.9, bright: 0.45, earlyGap: 0.044, gain: 0.52 },
    victory_void: { dur: 2.40, decay: 1.7, bright: 0.62, earlyGap: 0.036, gain: 0.54 },
  }[profile] || { dur: 0.5, decay: 3.5, bright: 0.5, earlyGap: 0.018, gain: 0.38 };

  const len = Math.max(64, Math.floor(sr * spec.dur));
  const buf = ctx.createBuffer(2, len, sr);
  let seed = profile.length * 2654435761 >>> 0;

  for (let ch = 0; ch < 2; ch++) {
    const out = buf.getChannelData(ch);
    let lp = 0;
    const earlyA = Math.floor(sr * (spec.earlyGap + ch * 0.004));
    const earlyB = Math.floor(sr * (spec.earlyGap * 2.15 + (1 - ch) * 0.006));
    for (let i = 0; i < len; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const white = (seed / 0xffffffff) * 2 - 1;
      const t = i / len;
      const env = Math.pow(1 - t, spec.decay);
      lp = lp * (1 - spec.bright * 0.5) + white * (spec.bright * 0.5);
      let s = (lp * 0.78 + white * 0.22) * env * spec.gain;
      if (i === earlyA || i === earlyB) s += (ch === 0 ? 0.35 : -0.35) * spec.gain;
      out[i] = s;
    }
  }
  return buf;
}

export class PenthouseAcousticsDirector {
  constructor() {
    this._audioManager = null;
    this._unsubs = [];
    this._timers = new Set();

    // State tracked from EventBus & update(dt, frameState)
    this._totalEmployees = 10;
    this._clearedCount = 0;
    this._phase = 1;
    this._inVictory = false;
    this._lastFeintMs = -10000;
    this._lastTypingMs = -10000;
    this._lastMarketTickMs = -10000;
    this._lastHeatThrottleMs = -10000;
    this._wasThrottled = false;

    // Web Audio persistent nodes (lazy-built once AudioContext exists)
    this._ctx = null;
    this._reverbBuilt = false;
    this._reverbSend = null;
    this._reverbConvolver = null;
    this._reverbOut = null;
    this._reverbProfile = null;
    this._irCache = new Map();

    // GPU Coil Whine persistent oscillator pair (muted until heat >= 78%)
    this._coilBuilt = false;
    this._coilOscA = null;
    this._coilOscB = null;
    this._coilGain = null;
    this._coilFilter = null;
  }

  /**
   * Attach to AudioManager and EventBus. Safe in headless Node & browser!
   * @param {any} audioManager
   * @param {any} [bus]
   */
  attach(audioManager, bus) {
    this.detach();
    this._audioManager = audioManager || null;
    const targetBus = bus || audioManager?._eventBus || null;
    if (targetBus && typeof targetBus.on === 'function') {
      this._bindBus(targetBus);
    }
    this._trySetupAudioNodes();
    return this;
  }

  detach() {
    for (const off of this._unsubs) {
      try { off(); } catch { /* noop */ }
    }
    this._unsubs = [];
    for (const t of this._timers) clearTimeout(t);
    this._timers.clear();
    this._teardownCoilWhine();
  }

  _schedule(ms, fn) {
    const id = setTimeout(() => {
      this._timers.delete(id);
      try { fn(); } catch { /* noop */ }
    }, ms);
    this._timers.add(id);
    return id;
  }

  _getBuses() {
    const am = this._audioManager;
    if (!am || typeof am.getBuses !== 'function') return null;
    const buses = am.getBuses();
    if (!buses || !buses.ctx) return null;
    if (this._ctx !== buses.ctx) {
      this._ctx = buses.ctx;
      this._reverbBuilt = false;
      this._coilBuilt = false;
      this._irCache.clear();
    }
    return buses;
  }

  _trySetupAudioNodes() {
    const buses = this._getBuses();
    if (!buses || !buses.ctx || !buses.sfx || !buses.compressor) return false;
    const ctx = buses.ctx;

    // 1. Dynamic Architectural Reverb Send (parallel wet tail off sfxFilter -> compressor)
    if (!this._reverbBuilt && typeof ctx.createConvolver === 'function') {
      try {
        const tap = buses.sfxFilter || buses.sfx;
        const send = ctx.createGain();
        send.gain.value = 0.07;

        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 180; // Keep sub-bass clean & tight!

        const convolver = ctx.createConvolver();
        const ir = buildArchitecturalIR(ctx, 'office_tight');
        this._irCache.set('office_tight', ir);
        convolver.buffer = ir;

        const out = ctx.createGain();
        out.gain.value = 0.85;

        tap.connect(send);
        send.connect(hp);
        hp.connect(convolver);
        convolver.connect(out);
        out.connect(buses.compressor);

        this._reverbSend = send;
        this._reverbConvolver = convolver;
        this._reverbOut = out;
        this._reverbProfile = 'office_tight';
        this._reverbBuilt = true;
      } catch {
        this._reverbBuilt = false;
      }
    }

    // 2. Subtle GPU Coil-Whine Heat Telemetry Nodes (starts completely silent at 0.0001)
    if (!this._coilBuilt && typeof ctx.createOscillator === 'function' && (buses.foley || buses.sfx)) {
      try {
        const oscA = ctx.createOscillator();
        const oscB = ctx.createOscillator();
        oscA.type = 'sine';
        oscB.type = 'triangle';
        oscA.frequency.value = 4200;
        oscB.frequency.value = 4320; // 120Hz power-phase beating signature of real GPU VRM coil whine!

        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 4400;
        bp.Q.value = 5.5;

        const g = ctx.createGain();
        g.gain.value = 0.00001;

        oscA.connect(bp);
        oscB.connect(bp);
        bp.connect(g);
        g.connect(buses.foley || buses.sfx);

        oscA.start();
        oscB.start();

        this._coilOscA = oscA;
        this._coilOscB = oscB;
        this._coilFilter = bp;
        this._coilGain = g;
        this._coilBuilt = true;
      } catch {
        this._coilBuilt = false;
      }
    }
    return true;
  }

  _teardownCoilWhine() {
    if (!this._coilBuilt) return;
    try { this._coilOscA?.stop(); } catch { /* noop */ }
    try { this._coilOscB?.stop(); } catch { /* noop */ }
    try { this._coilGain?.disconnect(); } catch { /* noop */ }
    this._coilBuilt = false;
    this._coilOscA = null;
    this._coilOscB = null;
    this._coilGain = null;
    this._coilFilter = null;
  }

  // =========================================================================
  // EVENT BUS STORYTELLING & COMBAT READABILITY HOOKS
  // =========================================================================

  _bindBus(bus) {
    const on = (ev, fn) => {
      const off = bus.on(ev, fn);
      if (typeof off === 'function') this._unsubs.push(off);
    };

    on('run:started', (ev) => {
      this._totalEmployees = Array.isArray(ev?.rosterIds) ? Math.max(1, ev.rosterIds.length) : 10;
      this._clearedCount = 0;
      this._phase = 1;
      this._inVictory = false;
      this._wasThrottled = false;
      this.setAcousticSpace('office_tight', 0.07);
    });

    on('wave:started', (ev) => {
      if (typeof ev?.totalWaves === 'number' && ev.totalWaves > 0) {
        this._totalEmployees = ev.totalWaves;
      }
      this._clearedCount = Math.max(0, Number(ev?.waveIndex ?? this._clearedCount));
      this._phase = 1;
      this._inVictory = false;
      this._refreshRoomAcoustics();
    });

    on('wave:cleared', (ev) => {
      this._clearedCount = Math.min(this._totalEmployees, Number(ev?.waveIndex ?? this._clearedCount) + 1);
      this._refreshRoomAcoustics();
      // Coworkers on the call react with brief typing shock when a colleague's tile goes dark!
      this._schedule(320, () => this.playWorkLinkTypingChorus('shock'));
    });

    on('boss:phase2:start', () => {
      this._phase = 2;
      this.setAcousticSpace('open_storm', 0.28);
      // Huge frantic WorkLink typing frenzy when Mercer ascends into Silicon Seraph!
      this._schedule(420, () => this.playWorkLinkTypingChorus('panic'));
    });

    on('run:ended', (ev) => {
      this.updateHeatTelemetry(0, false);
      if (ev?.victory) {
        this._inVictory = true;
        this._clearedCount = this._totalEmployees;
        this.setAcousticSpace('victory_void', 0.36);
      }
    });

    // Combat Readability & Dopamine Sweeteners (auto-defers to @88 reactive-commentary.js when loaded so cues never double!)
    on('boss:attack:feint', () => {
      this._lastFeintMs = nowMs();
      if (!this._hasReactiveDirector()) this.playFeintSnap();
    });

    on('emp:dodge', () => {
      const dt = nowMs() - this._lastFeintMs;
      if (dt >= 40 && dt <= 620) {
        // Player successfully baited an employee dodge with a feint!
        this._lastFeintMs = -10000;
        if (!this._hasReactiveDirector()) this.playFeintBaitConfirm();
      }
    });

    on('emp:hit', (ev) => {
      if (!this._hasReactiveDirector()) {
        if (ev?.isRollCatch) {
          this.playRollCatchSweetener();
        } else if (ev?.isCounter) {
          this.playCounterSweetener();
        }
      }
      if ((ev?.damage ?? 0) >= 115) {
        this.playWorkLinkTypingChorus('react');
      }
    });

    on('emp:heal:interrupted', () => {
      if (!this._hasReactiveDirector()) this.playHealSnipeSweetener();
      this.playWorkLinkTypingChorus('shock');
    });

    on('emp:parry', () => {
      if (!this._hasReactiveDirector()) this.playParryTensionShimmer();
    });

    // WorkLink Call Learning & Counter-Bait -> Shrinking Typing Chorus!
    on('worklink:learning', () => {
      this.playWorkLinkTypingChorus('analyze');
    });

    on('combat:counter_bait', () => {
      this.playWorkLinkTypingChorus('shock');
    });

    on('worklink_feinted', () => {
      this.playWorkLinkTypingChorus('shock');
    });

    on('worklink:chat', (ev) => {
      if (ev?.tag === 'learning' || ev?.isLearning) {
        this.playWorkLinkTypingChorus('analyze');
      } else {
        this.playWorkLinkTypingChorus('subtle');
      }
    });

    // Live $VRDT Market & Corporate Showmanship Sonification (@9 market-engine.js & @8 keynote-director.js)
    on('market:rating_up', (ev) => {
      this.playMarketRatingUp(Number(ev?.tierIndex ?? 1));
    });

    on('market:shiny_jacket', () => {
      this.playShinyJacketChord();
    });

    on('market:secret', () => {
      this.playMarketSecretSparkle();
    });

    on('keynote:market_shock', (ev) => {
      const delta = Number(ev?.deltaT ?? 0);
      if (Math.abs(delta) >= 0.08) {
        this.playMarketTickerShock(delta > 0);
      }
    });
  }

  _hasReactiveDirector() {
    return Boolean(this._audioManager?.modules?.reactiveCommentary);
  }

  /**
   * Remaining employees watching live on WorkLink (excluding the one currently fighting you!).
   */
  getAliveWatcherCount() {
    if (this._inVictory) return 0;
    return Math.max(0, this._totalEmployees - this._clearedCount - 1);
  }

  _refreshRoomAcoustics() {
    if (this._phase === 2) {
      this.setAcousticSpace('open_storm', 0.28);
      return;
    }
    const emptiness = clamp(this._clearedCount / Math.max(1, this._totalEmployees), 0, 1);
    if (emptiness >= 0.45) {
      this.setAcousticSpace('office_empty', 0.12 + emptiness * 0.16);
    } else {
      this.setAcousticSpace('office_tight', 0.07 + emptiness * 0.08);
    }
  }

  /**
   * Switch architectural impulse response & smooth wet level.
   * @param {'office_tight'|'office_empty'|'open_storm'|'victory_void'} profile
   * @param {number} wetGain
   */
  setAcousticSpace(profile, wetGain = 0.12) {
    this._trySetupAudioNodes();
    if (!this._reverbBuilt || !this._ctx || !this._reverbSend || !this._reverbConvolver) return;
    try {
      const t = this._ctx.currentTime;
      if (profile !== this._reverbProfile) {
        let ir = this._irCache.get(profile);
        if (!ir) {
          ir = buildArchitecturalIR(this._ctx, profile);
          this._irCache.set(profile, ir);
        }
        this._reverbConvolver.buffer = ir;
        this._reverbProfile = profile;
      }
      this._reverbSend.gain.cancelScheduledValues(t);
      this._reverbSend.gain.setTargetAtTime(clamp(wetGain, 0.02, 0.42), t, 0.35);
    } catch { /* noop */ }
  }

  /**
   * Per-frame hook: updates GPU coil-whine heat telemetry cleanly from live sim state.
   * @param {number} dt
   * @param {any} [frameState]
   */
  update(dt, frameState = null) {
    if (!frameState) return;
    const boss = frameState.boss || frameState;
    const heat = Number(frameState.bossHeat ?? boss?.heat ?? frameState.heat ?? 0);
    const maxHeat = Number(boss?.maxHeat ?? 100) || 100;
    const ratio = clamp(heat / maxHeat, 0, 1);
    const throttled = Boolean(boss?.throttled || boss?.overheated || ratio >= 0.995);
    const paused = Boolean(frameState.paused || this._audioManager?.paused || this._audioManager?.muted);
    this.updateHeatTelemetry(paused ? 0 : ratio, paused ? false : throttled);
  }

  /**
   * Drive subtle real-time GPU VRM coil whine above 78% Boss Heat + thermal trip relay click at 100%!
   * @param {number} heatRatio 0..1
   * @param {boolean} throttled
   */
  updateHeatTelemetry(heatRatio, throttled = false) {
    if (throttled && !this._wasThrottled) {
      const now = nowMs();
      if (now - this._lastHeatThrottleMs > 1200) {
        this._lastHeatThrottleMs = now;
        this.playThermalThrottleTrip();
      }
    }
    this._wasThrottled = Boolean(throttled);

    if (!this._coilBuilt && heatRatio >= 0.78) {
      this._trySetupAudioNodes();
    }
    if (!this._coilBuilt || !this._ctx || !this._coilGain) return;

    const t = this._ctx.currentTime;
    const active = heatRatio >= 0.78 ? clamp((heatRatio - 0.78) / 0.22, 0, 1) : 0;
    const targetGain = active > 0 ? 0.006 + active * active * 0.024 : 0.00001;
    const baseFreq = 3950 + active * 1650;

    try {
      this._coilOscA.frequency.setTargetAtTime(baseFreq, t, 0.06);
      this._coilOscB.frequency.setTargetAtTime(baseFreq + 120, t, 0.06);
      this._coilFilter.frequency.setTargetAtTime(baseFreq + 80, t, 0.06);
      this._coilGain.gain.setTargetAtTime(targetGain, t, 0.08);
    } catch { /* noop */ }
  }

  // =========================================================================
  // PROCEDURAL AUDIO STORYTELLING CUES
  // =========================================================================

  /**
   * Play the Shrinking WorkLink Typing Chorus!
   * Density, polyphony, and stereo width shrink naturally as you fire each employee,
   * dropping to TOTAL SILENCE once nobody is left on the call.
   * @param {'subtle'|'react'|'analyze'|'shock'|'panic'} intensity
   */
  playWorkLinkTypingChorus(intensity = 'subtle') {
    const watchers = this.getAliveWatcherCount();
    if (watchers <= 0) return; // Nobody left on the call — haunting silence!

    const now = nowMs();
    const minCooldown = intensity === 'panic' ? 200 : intensity === 'analyze' ? 500 : 1200;
    if (now - this._lastTypingMs < minCooldown) return;
    this._lastTypingMs = now;

    const buses = this._getBuses();
    if (!buses?.ctx) return;
    const ctx = buses.ctx;
    const dest = buses.voiceCall || buses.ui || buses.sfx;
    if (!dest) return;

    const mult = intensity === 'panic' ? 2.1 : intensity === 'analyze' ? 1.5 : intensity === 'shock' ? 1.25 : 0.75;
    // Keystroke count scales directly with alive watchers (1 watcher = 2-3 calm deliberate clicks; 9 = frantic storm!)
    const keystrokes = Math.max(2, Math.min(20, Math.round((1 + watchers * 1.15) * mult)));
    const spanSec = watchers === 1 ? 0.55 : clamp(0.45 + watchers * 0.04, 0.45, 0.95);
    const baseVol = clamp(0.055 + watchers * 0.011, 0.05, 0.16) * (intensity === 'panic' ? 1.3 : 1.0);
    const t0 = ctx.currentTime;
    const noiseBuf = getSharedNoiseBuffer(ctx);

    try {
      for (let i = 0; i < keystrokes; i++) {
        // Lone survivor (Maren) types with eerie composed cadence; crowd types chaotically
        const dt = watchers === 1
          ? (i * 0.16 + 0.03)
          : (Math.random() * spanSec);
        const start = t0 + dt;
        const src = ctx.createBufferSource();
        src.buffer = noiseBuf;

        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1700 + ((i * 397) % 1600);
        bp.Q.value = 4.2;

        const g = ctx.createGain();
        const amp = baseVol * (0.65 + Math.random() * 0.5);
        g.gain.setValueAtTime(0.0001, start);
        g.gain.linearRampToValueAtTime(amp, start + 0.002);
        g.gain.exponentialRampToValueAtTime(0.0001, start + 0.022);

        src.connect(bp);
        bp.connect(g);
        if (typeof ctx.createStereoPanner === 'function' && watchers > 1) {
          const pan = ctx.createStereoPanner();
          pan.pan.value = (Math.random() * 2 - 1) * clamp(watchers / 9, 0.15, 0.85);
          g.connect(pan);
          pan.connect(dest);
        } else {
          g.connect(dest);
        }
        src.start(start, Math.random() * 0.5, 0.03);
      }
    } catch { /* noop */ }
  }

  /** Crisp golden crystalline bell-crunch rewarding a timed delayed Roll-Catch hit! */
  playRollCatchSweetener() {
    const buses = this._getBuses();
    if (!buses?.ctx || !buses.sfx) return;
    const t = buses.ctx.currentTime;
    playPrismBellNote(buses.ctx, buses.sfx, 1174.66, t, 0.24, 0.16);
    playPrismBellNote(buses.ctx, buses.sfx, 1760.0, t + 0.025, 0.34, 0.14);
  }

  /** Tight harmonic accent for counter-hits */
  playCounterSweetener() {
    const buses = this._getBuses();
    if (!buses?.ctx || !buses.sfx) return;
    playPrismBellNote(buses.ctx, buses.sfx, 1318.51, buses.ctx.currentTime, 0.22, 0.14);
  }

  /** Sharp rubber-snap confirm on Boss windup feint */
  playFeintSnap() {
    const buses = this._getBuses();
    if (!buses?.ctx || !buses.sfx) return;
    const ctx = buses.ctx;
    const t = ctx.currentTime;
    try {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(340, t);
      osc.frequency.exponentialRampToValueAtTime(140, t + 0.075);
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.085);
      osc.connect(g);
      g.connect(buses.sfx);
      osc.start(t);
      osc.stop(t + 0.1);
    } catch { /* noop */ }
  }

  /** Cheeky upward crystal confirm when an employee bites your feint! */
  playFeintBaitConfirm() {
    const buses = this._getBuses();
    if (!buses?.ctx) return;
    const dest = buses.ui || buses.sfx;
    const t = buses.ctx.currentTime;
    playPrismBellNote(buses.ctx, dest, 987.77, t, 0.16, 0.18);
    playPrismBellNote(buses.ctx, dest, 1479.98, t + 0.06, 0.28, 0.22);
  }

  /** Bright high-clarity punish sting when sniping an employee's espresso flask! */
  playHealSnipeSweetener() {
    const buses = this._getBuses();
    if (!buses?.ctx || !buses.sfx) return;
    const t = buses.ctx.currentTime;
    playPrismBellNote(buses.ctx, buses.sfx, 1567.98, t, 0.18, 0.2);
    playPrismBellNote(buses.ctx, buses.sfx, 2349.32, t + 0.04, 0.36, 0.18);
  }

  /** Brief airy steel ring after Darius parries the Boss */
  playParryTensionShimmer() {
    const buses = this._getBuses();
    if (!buses?.ctx || !buses.sfx) return;
    const t = buses.ctx.currentTime;
    playPrismBellNote(buses.ctx, buses.sfx, 2093.0, t + 0.04, 0.55, 0.12);
  }

  /** Unmistakable thermal trip-relay click + cooling fan spool gasp at 100% Boss Heat */
  playThermalThrottleTrip() {
    const buses = this._getBuses();
    if (!buses?.ctx || !buses.sfx) return;
    const ctx = buses.ctx;
    const t = ctx.currentTime;
    try {
      // Mechanical thermal circuit breaker click
      playPrismBellNote(ctx, buses.sfx, 2600, t, 0.03, 0.22);
      // Cooling fan rapid downward spool sigh
      const src = ctx.createBufferSource();
      src.buffer = getSharedNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 2.4;
      bp.frequency.setValueAtTime(1950, t + 0.02);
      bp.frequency.exponentialRampToValueAtTime(340, t + 0.58);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.24, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.62);
      src.connect(bp);
      bp.connect(g);
      g.connect(buses.sfx);
      src.start(t);
      src.stop(t + 0.65);
    } catch { /* noop */ }
  }

  /**
   * Escalating 6-tier Corporate Showmanship Rating-Up chime (PIP -> $10T SINGULARITY)!
   * @param {number} tierIndex 1..5
   */
  playMarketRatingUp(tierIndex = 1) {
    const buses = this._getBuses();
    if (!buses?.ctx) return;
    const dest = buses.ui || buses.sfx;
    const t = buses.ctx.currentTime;
    // D Lydian ascending intervals — climbs brighter and fuller with each Wall Street rating tier!
    const chords = [
      [587.33, 739.99],                           // 1: MEETS EXPECTATIONS
      [587.33, 739.99, 880.0],                    // 2: EXCEEDS GUIDANCE
      [659.25, 880.0, 1108.73],                   // 3: DISRUPTIVE SYNERGY
      [739.99, 987.77, 1174.66, 1479.98],         // 4: SPEED OF LIGHT
      [587.33, 880.0, 1174.66, 1479.98, 1760.0],  // 5: $10T SINGULARITY!
    ];
    const notes = chords[clamp(Math.round(tierIndex) - 1, 0, chords.length - 1)];
    notes.forEach((f, i) => {
      playPrismBellNote(buses.ctx, dest, f, t + i * 0.055, 0.42 + tierIndex * 0.08, 0.14);
    });
  }

  /** Subtle Wall-Street $VRDT stock valuation surge/dip ticker cue */
  playMarketTickerShock(positive = true) {
    const now = nowMs();
    if (now - this._lastMarketTickMs < 450) return;
    this._lastMarketTickMs = now;
    const buses = this._getBuses();
    if (!buses?.ctx) return;
    const dest = buses.ui || buses.sfx;
    const t = buses.ctx.currentTime;
    if (positive) {
      playPrismBellNote(buses.ctx, dest, 1046.5, t, 0.11, 0.09);
      playPrismBellNote(buses.ctx, dest, 1318.5, t + 0.05, 0.16, 0.11);
    } else {
      playPrismBellNote(buses.ctx, dest, 523.25, t, 0.12, 0.09);
      playPrismBellNote(buses.ctx, dest, 392.0, t + 0.06, 0.18, 0.1);
    }
  }

  /** Glossy chrome-velvet shimmer when shattering the Leather Jacket Vault unlocks KeyPulse '25 finish! */
  playShinyJacketChord() {
    const buses = this._getBuses();
    if (!buses?.ctx) return;
    const dest = buses.ui || buses.sfx;
    const t = buses.ctx.currentTime;
    [587.33, 880.0, 1108.73, 1479.98].forEach((f, i) => {
      playPrismBellNote(buses.ctx, dest, f, t + i * 0.07, 0.7, 0.16);
    });
  }

  /** Sparkle chime when uncovering one of the 5 Hidden Keynote Parody Secrets */
  playMarketSecretSparkle() {
    const buses = this._getBuses();
    if (!buses?.ctx) return;
    const dest = buses.ui || buses.sfx;
    const t = buses.ctx.currentTime;
    [739.99, 1174.66, 1479.98, 2217.46].forEach((f, i) => {
      playPrismBellNote(buses.ctx, dest, f, t + i * 0.06, 0.55, 0.15);
    });
  }
}

export const penthouseAcoustics = new PenthouseAcousticsDirector();
export default penthouseAcoustics;
