/**
 * src/audio/music-engine.js
 * Dynamic AAA Adaptive Music Engine for OVERCLOCKED: THE LAST ALL-HANDS.
 * Owner: Session 89 (Music Composer & Dynamic Score, @audio)
 *
 * Features:
 * - Seamless equal-power crossfading across all 17 original mastered tracks:
 *   Menu, Practice, Opening, P1 Base <-> P1 Intense dual-stem morph,
 *   P2 Ascension -> P2 Seraph <-> P2 Climax, Secret Boss Duel, Kyle Speedrun,
 *   Victory Elegy, Defeat Collapse -> Seamless Takeover Loop,
 *   VoIP-Filtered WorkLink Pause Hold Music, and 4 Cinematic Stingers.
 * - Sample-calibrated gapless MP3 looping ([loopStart, loopEnd] outside LAME padding).
 * - Unexpected AAA Pause Twist: pausing mid-battle smoothly ducks the apocalyptic
 *   boss score into warm conference-call VoIP WorkLink Elevator Hold Music, snapping
 *   straight back into full-bandwidth combat when you unpause!
 * - Real-time reactive combat layering (Web Audio):
 *     * Automatic P1/P2 intensity scaling from Employee Tier (1..10) & Boss HP
 *     * Imminent Phase 2 Overclock Heartbeat pulse (Boss HP 50%..63% in P1)
 *     * Thermal-Throttle crystal harmonic warning pulse (Boss Heat > 76%)
 *     * Cinematic slow-mo playbackRate & filter shading (finisher & phase-shift beats)
 *     * Key-matched musical accents (parry shudder, guard-break chord, heal-interrupt,
 *       grab tension swell, WorkLink call-learning shimmer, Mute-All VoIP sweep,
 *       Synergy combo & Last-Blow Finisher brass drop!)
 *     * Live FFT energy & beat-clock API (getAudioEnergy / getBeatPulse / onBeat)
 * - Immediate rich procedural Web Audio underscore fallback while MP3 buffers decode.
 * - Pure Native ES Module (.js); zero external deps; safe in headless Node/shot.
 */

import { MUSIC_TRACKS, resolveMusicKey } from './music-manifest.js';

const SCALES = {
  Dm: [146.83, 164.81, 174.61, 220.0, 233.08, 293.66, 329.63, 349.23],
  Fm: [174.61, 196.0, 207.65, 261.63, 277.18, 349.23, 392.0, 415.3],
  Cm: [130.81, 146.83, 155.56, 196.0, 207.65, 261.63, 293.66, 311.13],
  Em: [164.81, 185.0, 196.0, 246.94, 261.63, 329.63, 369.99, 392.0],
  Bb: [116.54, 130.81, 146.83, 155.56, 174.61, 196.0, 220.0, 233.08],
};

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function normalizeOpts(opts) {
  if (typeof opts === 'number') return { fadeSec: opts };
  if (opts && typeof opts === 'object') return opts;
  return {};
}

export class MusicEngine {
  constructor() {
    this.ctx = null;
    this.dest = null;
    this.audioManager = null;

    // Internal engine sub-bus (connected into audioManager.buses.music)
    this.engineGain = null;
    this.reactiveFilter = null;
    this.reactiveBus = null;
    this.analyser = null;
    this.holdAnalyser = null;
    this._fftBuf = null;

    // Dedicated VoIP Conference-Call Hold Music sub-chain (bypasses 780Hz pause muffle!)
    this.holdBus = null;
    this._holdSlot = null;
    this.pauseHoldEnabled = true;
    this._auditionState = null;
    this._lastStingerMs = new Map();
    this._prewarmedP2 = false;

    // State machine
    this.state = 'silent';
    this.pendingState = null;
    this.pendingOpts = null;
    this.intensity = 0.0;
    this.targetIntensity = 0.0;
    this.paused = false;
    this.timeScale = 1.0;

    // Active playback slot
    this.active = null;
    this._transitionSeq = 0;

    // Local buffer cache (shares with audioManager.loadBuffer when attached)
    this._localBuffers = new Map();
    this._localLoading = new Map();

    // Procedural fallback, reactive combat synth & beat-clock
    this._procActive = false;
    this._procTimer = 0;
    this._procStep = 0;
    this._heartbeatTimer = 0;
    this._heatTimer = 0;
    this._beatAccum = 0;
    this._beatCount = 0;
    this._beatListeners = new Set();
    this._stateListeners = new Set();
    this._pauseListeners = new Set();

    // Live combat telemetry snapshot
    this._bossHpRatio = 1.0;
    this._bossHeat = 0.0;
    this._phase = 1;
    this._empIndex = 1;
    this._empId = '';
    this._practiceMode = false;

    // Cached visual energy readout (zero GC churn per frame)
    this._energy = {
      bass: 0,
      mid: 0,
      high: 0,
      overall: 0,
      beatPhase: 0,
      beatPulse: 0,
      barPhase: 0,
      bpm: 118,
      key: 'Dm',
      state: 'silent',
    };

    // EventBus subscriptions
    this._busUnsubs = [];
    this._stageLoaded = false;

    // Telemetry
    this.stats = {
      transitions: 0,
      stingersPlayed: 0,
      combatAccents: 0,
      holdMuzakTriggers: 0,
      proceduralFallbackSteps: 0,
      buffersLoaded: 0,
    };
  }

  // =========================================================================
  // LIFECYCLE & BUS ATTACHMENT (@88 AudioManager hook)
  // =========================================================================

  attach(audioManager) {
    if (!audioManager) return;
    this.audioManager = audioManager;
    const buses = typeof audioManager.getBuses === 'function' ? audioManager.getBuses() : audioManager.buses;
    if (buses && buses.ctx && buses.music) {
      this._connectGraph(buses.ctx, buses.music);
    }
    if (audioManager._eventBus) {
      this.connectEventBus(audioManager._eventBus);
    }
    if (typeof window !== 'undefined') {
      window.__MUSIC__ = this;
      this.preloadPriority();
      this._mountReactiveStageIfBrowser();
    }
    if (this.pendingState) {
      const st = this.pendingState;
      const op = this.pendingOpts || {};
      this.pendingState = null;
      this.pendingOpts = null;
      this.setState(st, { ...op, force: true });
    }
  }

  init(ctx, destNode, audioManager = null) {
    if (audioManager) this.audioManager = audioManager;
    if (ctx && destNode) {
      this._connectGraph(ctx, destNode);
    }
  }

  onUnlock(ctx, destNode) {
    if (ctx && destNode && !this.engineGain) {
      this._connectGraph(ctx, destNode);
    }
    if (this.pendingState) {
      const st = this.pendingState;
      const op = this.pendingOpts || {};
      this.pendingState = null;
      this.pendingOpts = null;
      this.setState(st, { ...op, force: true });
    } else if (this.state !== 'silent' && !this.active && !this._procActive) {
      this.setState(this.state, { force: true, fadeSec: 0.6 });
    }
  }

  _mountReactiveStageIfBrowser() {
    if (this._stageLoaded || typeof document === 'undefined') return;
    this._stageLoaded = true;
    import('./music-reactive-stage.js')
      .then((mod) => {
        const stage = mod?.musicReactiveStage || mod?.default;
        if (stage && typeof stage.attach === 'function') {
          stage.attach(this, this.audioManager);
        }
      })
      .catch(() => {});
  }

  _connectGraph(ctx, destNode) {
    if (this.ctx === ctx && this.engineGain) return;
    this.ctx = ctx;
    this.dest = destNode;

    this.reactiveFilter = ctx.createBiquadFilter();
    this.reactiveFilter.type = 'lowpass';
    this.reactiveFilter.frequency.value = 20000;
    this.reactiveFilter.Q.value = 0.7;

    this.engineGain = ctx.createGain();
    this.engineGain.gain.value = 1.0;

    this.reactiveBus = ctx.createGain();
    this.reactiveBus.gain.value = 0.42;

    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 128;
    this.analyser.smoothingTimeConstant = 0.78;
    this._fftBuf = new Uint8Array(this.analyser.frequencyBinCount);

    // Dedicated WorkLink VoIP Hold-Music Bandpass Chain (310Hz .. 3450Hz warm speakerphone!)
    // Connects into musicVol (when AudioManager present) so it respects Music/Master volume & mute
    // while bypassing AudioManager's 780Hz pause muffle!
    this.holdBus = ctx.createGain();
    this.holdBus.gain.value = 1.0;
    const holdHP = ctx.createBiquadFilter();
    holdHP.type = 'highpass';
    holdHP.frequency.value = 310;
    const holdLP = ctx.createBiquadFilter();
    holdLP.type = 'lowpass';
    holdLP.frequency.value = 3450;
    const holdMid = ctx.createBiquadFilter();
    holdMid.type = 'peaking';
    holdMid.frequency.value = 1350;
    holdMid.Q.value = 1.1;
    holdMid.gain.value = 2.6;

    this.holdAnalyser = ctx.createAnalyser();
    this.holdAnalyser.fftSize = 128;
    this.holdAnalyser.smoothingTimeConstant = 0.78;

    const holdOut = this.audioManager?.buses?.musicVol || destNode;
    this.holdBus.connect(holdHP);
    holdHP.connect(holdLP);
    holdLP.connect(holdMid);
    holdMid.connect(this.holdAnalyser);
    this.holdAnalyser.connect(holdOut);

    this.reactiveFilter.connect(this.engineGain);
    this.reactiveBus.connect(this.engineGain);
    this.engineGain.connect(this.analyser);
    this.analyser.connect(destNode);
  }

  // =========================================================================
  // CANONICAL EVENT BUS INTEGRATION (src/contracts/events.js + Bonus Systems)
  // =========================================================================

  connectEventBus(bus) {
    this.disconnectEventBus();
    if (!bus || typeof bus.on !== 'function') return;

    const sub = (ev, fn) => {
      const off = bus.on(ev, (payload) => {
        try { fn(payload || {}); } catch (_) {}
      });
      if (typeof off === 'function') this._busUnsubs.push(off);
    };

    sub('run:started', (p) => {
      this._practiceMode = Boolean(p.practice);
      if (this._practiceMode) {
        this.setState('practice', { fadeSec: 0.9 });
      }
    });

    sub('state:changed', (p) => {
      const next = String(p.next || p.state || '').toUpperCase();
      if (next === 'MENU' || next === 'TITLE') this._practiceMode = false;
      else if (next === 'PRACTICE') this._practiceMode = true;
    });

    sub('wave:started', (p) => {
      const emp = p.employee || {};
      this._empId = String(emp.id || p.employeeId || '').toLowerCase();
      this._empIndex = Number(emp.index ?? (typeof p.waveIndex === 'number' ? p.waveIndex + 1 : 1));
      this._phase = 1;
      this._bossHpRatio = 1.0;
    });

    sub('boss:phase2:start', () => { this._phase = 2; });
    sub('boss:phase2:done', () => { this._phase = 2; });

    // Key-locked musical combat accents!
    sub('emp:parry', () => this.onCombatEvent('parry'));
    sub('emp:block', (p) => { if (p.guardBroken) this.onCombatEvent('guard_break'); });
    sub('emp:heal:interrupted', () => this.onCombatEvent('heal_interrupt'));
    sub('boss:grab:connect', () => this.onCombatEvent('grab_connect'));
    sub('boss:grab:slam', () => this.onCombatEvent('grab_slam'));
    sub('boss:staggered', () => this.onCombatEvent('boss_stagger'));
    sub('worklink:learning', () => this.onCombatEvent('worklink_learn'));
    sub('fx:hitstop', (p) => {
      const ms = p.duration ? (p.duration < 2 ? p.duration * 1000 : p.duration) : (p.durationMs || 85);
      this.triggerHitstop(ms, p.intensity ?? 1.0);
    });

    // Cross-system musical reactivity (@6 synergies, @7 organizer privileges, @85 finishers!)
    sub('synergy:triggered', () => {
      this.onCombatEvent('synergy');
      this.playStinger('finisher_drop', { gain: 0.52 });
    });
    sub('organizer:mute:start', () => this.onCombatEvent('mute_sweep'));
    sub('organizer:mute_start', () => this.onCombatEvent('mute_sweep'));
    sub('emp:dead', (p) => {
      // On veteran / final / secret defeats, layer the colossal finisher brass drop!
      if (this._empIndex >= 6 || p.isBossFinisher) {
        this.playStinger('finisher_drop', { gain: 0.68 });
      }
    });
  }

  disconnectEventBus() {
    for (const off of this._busUnsubs) {
      try { off(); } catch (_) {}
    }
    this._busUnsubs = [];
  }

  // =========================================================================
  // LISTENERS & TRACK METADATA
  // =========================================================================

  onStateChange(cb) {
    if (typeof cb !== 'function') return () => {};
    this._stateListeners.add(cb);
    return () => this._stateListeners.delete(cb);
  }

  onPauseChange(cb) {
    if (typeof cb !== 'function') return () => {};
    this._pauseListeners.add(cb);
    return () => this._pauseListeners.delete(cb);
  }

  _emitStateChange(trackId, isHold = false) {
    const meta = MUSIC_TRACKS[trackId] || null;
    for (const cb of this._stateListeners) {
      try { cb({ state: trackId, meta, isHold, paused: this.paused }); } catch (_) {}
    }
  }

  getTrackMeta(stateName = null) {
    const id = stateName ? resolveMusicKey(stateName) : (this.paused && this._holdSlot ? 'hold_muzak' : this.state);
    return MUSIC_TRACKS[id] || null;
  }

  // =========================================================================
  // BUFFER LOADING & SMART PRELOAD
  // =========================================================================

  async _loadTrackBuffer(trackId) {
    const entry = MUSIC_TRACKS[trackId];
    if (!entry || !entry.src || entry.ready === false) return null;

    if (this.audioManager && typeof this.audioManager.loadBuffer === 'function') {
      const buf = await this.audioManager.loadBuffer(entry.src);
      if (buf) this.stats.buffersLoaded++;
      return buf;
    }

    if (this._localBuffers.has(entry.src)) return this._localBuffers.get(entry.src);
    if (this._localLoading.has(entry.src)) return this._localLoading.get(entry.src);
    if (!this.ctx || typeof fetch !== 'function') return null;

    const p = (async () => {
      try {
        const res = await fetch(entry.src);
        if (!res.ok) return null;
        const arr = await res.arrayBuffer();
        const decoded = await this.ctx.decodeAudioData(arr);
        this._localBuffers.set(entry.src, decoded);
        this.stats.buffersLoaded++;
        return decoded;
      } catch (_) {
        return null;
      } finally {
        this._localLoading.delete(entry.src);
      }
    })();
    this._localLoading.set(entry.src, p);
    return p;
  }

  async preloadPriority() {
    // True lean boot payload (~0.95 MB): ONLY pre-warm Menu & Emp Down on boot!
    // All combat, P2, secret & ending tracks stream lazily right before they're needed.
    const immediate = ['menu_call', 'emp_down'];
    await Promise.all(immediate.map((id) => this._loadTrackBuffer(id).catch(() => null)));
  }

  _prewarmNextLikely(currentState) {
    if (typeof window === 'undefined') return;
    const nextMap = {
      menu_call: ['opening_layoff', 'p1_base'],
      opening_layoff: ['p1_base', 'p1_intense'],
      p1_base: ['p1_intense', 'hold_muzak'],
      p1_intense: ['p2_ascension', 'p2_seraph', 'hold_muzak'],
      p2_ascension: [this._empIndex === 10 || this._empId.includes('maren') ? 'maren_p2_requiem' : 'p2_seraph', 'p2_climax', 'finisher_drop'],
      p2_seraph: ['p2_climax', 'finisher_drop'],
      maren_p2_requiem: ['victory_elegy', 'defeat_takeover', 'finisher_drop'],
      secret_duel: ['finisher_drop', 'defeat_takeover'],
      kyle_speedrun: ['finisher_drop', 'victory_elegy', 'defeat_takeover'],
    };
    const list = nextMap[currentState];
    if (!list) return;
    for (const id of list) {
      if (!this._isCached(MUSIC_TRACKS[id]?.src)) {
        this._loadTrackBuffer(id).catch(() => null);
      }
    }
  }

  // =========================================================================
  // STATE MACHINE & SEAMLESS CROSSFADING
  // =========================================================================

  play(stateName, opts = {}) {
    return this.setState(stateName, opts);
  }

  async setState(stateName, rawOpts = {}) {
    const opts = normalizeOpts(rawOpts);
    let canonical = resolveMusicKey(stateName);

    // Smart context upgrades: Kyle keeps his bespoke 160 BPM theme in Phase 2,
    // and Co-Founder #001 Maren ascends into her unforgettable bespoke Founders' Requiem!
    if ((canonical === 'p2_seraph' || canonical === 'p2_climax') && !opts.exact) {
      if (this._empIndex === 13 || this._empId.includes('kyle')) {
        canonical = 'kyle_speedrun';
      } else if (this._empIndex === 10 || this._empId.includes('maren')) {
        canonical = 'maren_p2_requiem';
      }
    }

    // Deduplicate Hold Muzak if already playing via setPaused(true)
    if (canonical === 'hold_muzak' && this._holdSlot && !opts.force) {
      return;
    }

    // Stinger auto-delegation: ctx.music('emp_down', 0.2) never kills active background music!
    const directEntry = MUSIC_TRACKS[canonical];
    if (directEntry && directEntry.isStinger) {
      return this.playStinger(canonical, opts);
    }

    // If transitioning out of hold_muzak into another track, stop dedicated hold slot cleanly
    if (canonical !== 'hold_muzak' && this._holdSlot) {
      this._stopHoldMuzak(0.12);
    }

    if (canonical === this.state && !opts.force && (this.active || this._procActive)) {
      if (typeof opts.intensity === 'number') this.setIntensity(opts.intensity);
      return;
    }

    this.state = canonical;
    this.stats.transitions++;
    this._emitStateChange(canonical, false);

    if (typeof opts.intensity === 'number') {
      this.setIntensity(opts.intensity);
    }

    if (canonical === 'silent') {
      this._stopActive(opts.fadeSec ?? 0.65);
      this._procActive = false;
      this.pendingState = null;
      return;
    }

    if (!this.ctx || !this.reactiveFilter || this.ctx.state === 'suspended') {
      this.pendingState = canonical;
      this.pendingOpts = opts;
      this._loadTrackBuffer(canonical).catch(() => null);
      if (directEntry?.pairedLayer) this._loadTrackBuffer(directEntry.pairedLayer).catch(() => null);
      return;
    }

    if (!directEntry) return;

    const seq = ++this._transitionSeq;
    const fadeSec = opts.fadeSec ?? this._defaultFadeFor(canonical);

    let baseId = canonical;
    let layerId = directEntry.pairedLayer || null;
    if (canonical === 'p1_intense') {
      baseId = 'p1_base';
      layerId = 'p1_intense';
      this.targetIntensity = Math.max(this.targetIntensity, 0.88);
      this.intensity = this.targetIntensity;
    } else if (canonical === 'p2_climax') {
      baseId = 'p2_seraph';
      layerId = 'p2_climax';
      this.targetIntensity = Math.max(this.targetIntensity, 0.92);
      this.intensity = this.targetIntensity;
    }

    if (this.active && this.active.id === baseId && this.active.layerSrc && !opts.force) {
      this._applyIntensityGains(0.65);
      return;
    }

    const baseEntry = MUSIC_TRACKS[baseId];
    const alreadyCached = this._isCached(baseEntry.src);
    if (!alreadyCached) {
      this._procActive = true;
    }

    const [baseBuf, layerBuf] = await Promise.all([
      this._loadTrackBuffer(baseId),
      layerId ? this._loadTrackBuffer(layerId) : Promise.resolve(null),
    ]);

    if (seq !== this._transitionSeq || this.state !== canonical) return;

    if (!baseBuf) {
      this._procActive = true;
      return;
    }

    this._procActive = false;
    this._stopActive(fadeSec);

    const t = this.ctx.currentTime + 0.015;
    this.active = this._startBufferSlot(baseId, baseEntry, baseBuf, layerId, layerBuf, t, fadeSec, opts);
    this._beatAccum = 0;
    this._prewarmNextLikely(canonical);
  }

  _isCached(src) {
    if (!src) return false;
    if (this.audioManager && this.audioManager._bufferCache && this.audioManager._bufferCache.has(src)) return true;
    return this._localBuffers.has(src);
  }

  _defaultFadeFor(state) {
    if (state === 'p2_ascension') return 0.25;
    if (state === 'defeat_takeover') return 0.20;
    if (state === 'opening_layoff') return 0.45;
    if (state === 'kyle_speedrun' || state === 'secret_duel') return 0.45;
    if (state === 'victory_elegy') return 1.5;
    if (state === 'p2_seraph' || state === 'p2_climax') return 0.85;
    return 1.05;
  }

  _startBufferSlot(baseId, baseEntry, baseBuf, layerId, layerBuf, startTime, fadeSec, opts) {
    const ctx = this.ctx;
    const masterScale = opts.gain ?? 1.0;

    const baseSrc = ctx.createBufferSource();
    baseSrc.buffer = baseBuf;
    baseSrc.loop = baseEntry.loop !== false;
    if (baseSrc.loop) {
      const ls = clamp(baseEntry.loopStart ?? 0, 0, Math.max(0, baseBuf.duration - 0.1));
      const le = baseEntry.loopEnd && baseEntry.loopEnd <= baseBuf.duration ? baseEntry.loopEnd : baseBuf.duration;
      baseSrc.loopStart = ls;
      baseSrc.loopEnd = Math.max(ls + 0.5, le);
    }

    const baseGain = ctx.createGain();
    const baseNominal = (baseEntry.gain ?? 0.72) * masterScale;
    baseGain.gain.setValueAtTime(0.0001, startTime);

    baseSrc.connect(baseGain);
    // Route hold_muzak through the crisp WorkLink VoIP bandpass chain even when triggered via setState!
    const targetNode = baseId === 'hold_muzak' && this.holdBus ? this.holdBus : this.reactiveFilter;
    baseGain.connect(targetNode);

    let layerSrc = null;
    let layerGain = null;
    let layerNominal = 0;

    if (layerId && layerBuf) {
      const layerEntry = MUSIC_TRACKS[layerId];
      layerSrc = ctx.createBufferSource();
      layerSrc.buffer = layerBuf;
      layerSrc.loop = true;
      const ls = clamp(layerEntry.loopStart ?? 0, 0, Math.max(0, layerBuf.duration - 0.1));
      const le = layerEntry.loopEnd && layerEntry.loopEnd <= layerBuf.duration ? layerEntry.loopEnd : layerBuf.duration;
      layerSrc.loopStart = ls;
      layerSrc.loopEnd = Math.max(ls + 0.5, le);

      layerGain = ctx.createGain();
      layerNominal = (layerEntry.gain ?? 0.74) * masterScale;
      layerGain.gain.setValueAtTime(0.0001, startTime);

      layerSrc.connect(layerGain);
      layerGain.connect(this.reactiveFilter);
    }

    const x = layerSrc ? clamp(this.intensity, 0, 1) : 0;
    const baseTarget = baseNominal * (layerSrc ? Math.cos(x * Math.PI * 0.5) * 0.65 + 0.35 : 1.0);
    const layerTarget = layerSrc ? layerNominal * Math.sin(x * Math.PI * 0.5) : 0;

    const rampEnd = startTime + Math.max(0.04, fadeSec);
    baseGain.gain.linearRampToValueAtTime(Math.max(0.0001, baseTarget), rampEnd);
    if (layerGain) {
      layerGain.gain.linearRampToValueAtTime(Math.max(0.0001, layerTarget), rampEnd);
    }

    const offset = opts.offset ?? (baseEntry.startFromZero ? 0 : (baseSrc.loop ? (baseEntry.loopStart ?? 0) : 0));
    baseSrc.start(startTime, offset);
    if (layerSrc) {
      const layerOffset = MUSIC_TRACKS[layerId]?.loopStart ?? 0;
      layerSrc.start(startTime, layerOffset);
    }

    const slot = {
      id: baseId,
      entry: baseEntry,
      baseSrc,
      baseGain,
      baseNominal,
      layerId,
      layerSrc,
      layerGain,
      layerNominal,
      startedAt: startTime,
      nextTimer: null,
    };

    if (!baseSrc.loop && baseEntry.nextState && opts.autoChain !== false) {
      const chainMs = Math.max(500, (baseBuf.duration - offset - 1.4) * 1000);
      slot.nextTimer = setTimeout(() => {
        if (this.active === slot && this.state === baseId) {
          this.setState(baseEntry.nextState, { fadeSec: 1.3 });
        }
      }, chainMs);
      if (typeof slot.nextTimer.unref === 'function') slot.nextTimer.unref();
    }

    return slot;
  }

  _stopActive(fadeSec = 0.7) {
    if (!this.active) return;
    const old = this.active;
    this.active = null;
    if (old.nextTimer) {
      clearTimeout(old.nextTimer);
      old.nextTimer = null;
    }
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const dur = Math.max(0.04, fadeSec);
    try {
      old.baseGain.gain.cancelScheduledValues(t);
      old.baseGain.gain.setValueAtTime(Math.max(0.0001, old.baseGain.gain.value), t);
      old.baseGain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      old.baseSrc.stop(t + dur + 0.06);
      if (old.layerGain && old.layerSrc) {
        old.layerGain.gain.cancelScheduledValues(t);
        old.layerGain.gain.setValueAtTime(Math.max(0.0001, old.layerGain.gain.value), t);
        old.layerGain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        old.layerSrc.stop(t + dur + 0.06);
      }
    } catch (_) {}
  }

  // =========================================================================
  // WORKLINK PAUSE HOLD-MUSIC TWIST & PAUSE AUDIO DECK AUDITION
  // =========================================================================

  setPauseHoldEnabled(enabled) {
    this.pauseHoldEnabled = Boolean(enabled);
    if (this.paused) {
      if (this.pauseHoldEnabled && !this._auditionState) {
        this._startHoldMuzak();
      } else {
        this._stopHoldMuzak(0.18);
      }
    }
  }

  /**
   * Audition any track in the Pause Audio Deck; resumes normal state cleanly on unpause.
   */
  auditionTrack(trackId) {
    const key = resolveMusicKey(trackId);
    if (!MUSIC_TRACKS[key]) return;
    this._stopHoldMuzak(0.12);
    this._auditionState = this._auditionState || this.state;
    // Open filter while auditioning inside Pause Deck
    if (this.ctx && this.reactiveFilter && this.engineGain) {
      const t = this.ctx.currentTime;
      this.reactiveFilter.frequency.setTargetAtTime(20000, t, 0.05);
      this.engineGain.gain.setTargetAtTime(1.0, t, 0.05);
    }
    this.setState(key, { fadeSec: 0.4, exact: true, force: true });
  }

  async _startHoldMuzak() {
    if (!this.ctx || !this.holdBus || this.ctx.state !== 'running') return;
    if (this._holdSlot || this.state === 'hold_muzak') return;
    const entry = MUSIC_TRACKS.hold_muzak;
    if (!entry) return;
    const buf = await this._loadTrackBuffer('hold_muzak');
    if (!buf || !this.paused || !this.pauseHoldEnabled || this._auditionState) return;

    const t = this.ctx.currentTime + 0.02;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.loopStart = entry.loopStart ?? 0.08;
    src.loopEnd = Math.min(buf.duration, entry.loopEnd ?? buf.duration);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(entry.gain ?? 0.56, t + 0.42);

    src.connect(g);
    g.connect(this.holdBus);
    src.start(t, src.loopStart);

    this._holdSlot = { src, gain: g };
    this.stats.holdMuzakTriggers++;
    this._emitStateChange('hold_muzak', true);
  }

  _stopHoldMuzak(fadeSec = 0.09) {
    if (!this._holdSlot) return;
    const slot = this._holdSlot;
    this._holdSlot = null;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const dur = Math.max(0.03, fadeSec);
    try {
      slot.gain.gain.cancelScheduledValues(t);
      slot.gain.gain.setValueAtTime(Math.max(0.0001, slot.gain.gain.value), t);
      slot.gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      slot.src.stop(t + dur + 0.04);
    } catch (_) {}
  }

  setPaused(paused) {
    const next = Boolean(paused);
    if (next === this.paused) return;
    this.paused = next;

    const canPlayHold =
      this.pauseHoldEnabled &&
      this.state !== 'silent' &&
      this.state !== 'menu_call' &&
      this.state !== 'victory_elegy';

    if (this.ctx && this.reactiveFilter && this.engineGain) {
      const t = this.ctx.currentTime;
      this.reactiveFilter.frequency.cancelScheduledValues(t);
      this.engineGain.gain.cancelScheduledValues(t);

      if (this.paused) {
        if (canPlayHold) {
          // Drop apocalyptic combat music way down & swap smoothly into VoIP WorkLink Hold Music!
          this.reactiveFilter.frequency.setTargetAtTime(520, t, 0.07);
          this.engineGain.gain.setTargetAtTime(0.08, t, 0.09);
          this._startHoldMuzak();
        } else {
          this.reactiveFilter.frequency.setTargetAtTime(680, t, 0.07);
        }
      } else {
        this._stopHoldMuzak(0.09);
        this.reactiveFilter.frequency.setTargetAtTime(20000, t, 0.06);
        this.engineGain.gain.setTargetAtTime(1.0, t, 0.08);
        if (this._auditionState) {
          const restore = this._auditionState;
          this._auditionState = null;
          this.setState(restore, { fadeSec: 0.45, force: true });
        } else {
          this._emitStateChange(this.state, false);
        }
      }
    }

    for (const cb of this._pauseListeners) {
      try { cb({ paused: this.paused, holdActive: this.paused && canPlayHold }); } catch (_) {}
    }
  }

  // =========================================================================
  // REAL-TIME ADAPTIVE INTENSITY, SLOW-MO, HITSTOP & COMBAT ACCENTS
  // =========================================================================

  setIntensity(val) {
    this.targetIntensity = clamp(Number(val) || 0, 0, 1);
    this.intensity = this.targetIntensity;
    this._applyIntensityGains(0.35);
  }

  _applyIntensityGains(tau = 0.35) {
    if (!this.active || !this.active.layerGain || !this.ctx) return;
    const t = this.ctx.currentTime;
    const x = clamp(this.intensity, 0, 1);
    const baseTarget = this.active.baseNominal * (Math.cos(x * Math.PI * 0.5) * 0.65 + 0.35);
    const layerTarget = this.active.layerNominal * Math.sin(x * Math.PI * 0.5);
    this.active.baseGain.gain.setTargetAtTime(Math.max(0.0001, baseTarget), t, tau);
    this.active.layerGain.gain.setTargetAtTime(Math.max(0.0001, layerTarget), t, tau);
  }

  setTimeScale(scale) {
    const s = clamp(Number(scale) || 1.0, 0.1, 2.0);
    if (Math.abs(s - this.timeScale) < 0.01) return;
    this.timeScale = s;
    if (!this.ctx || !this.active) return;

    const t = this.ctx.currentTime;
    const rate = s < 0.95 ? clamp(0.84 + s * 0.16, 0.84, 1.0) : 1.0;
    try {
      this.active.baseSrc.playbackRate.setTargetAtTime(rate, t, 0.06);
      if (this.active.layerSrc) {
        this.active.layerSrc.playbackRate.setTargetAtTime(rate, t, 0.06);
      }
      if (!this.paused && this.reactiveFilter) {
        const cutoff = s < 0.85 ? clamp(1600 + s * 6000, 1400, 18000) : 20000;
        this.reactiveFilter.frequency.setTargetAtTime(cutoff, t, 0.08);
      }
    } catch (_) {}
  }

  triggerHitstop(durationMs = 85, intensity = 1.0) {
    if (!this.ctx || !this.reactiveFilter || this.paused) return;
    const t = this.ctx.currentTime;
    const dur = clamp(Number(durationMs) || 85, 30, 420) / 1000;
    const amt = clamp(Number(intensity) || 1.0, 0.25, 1.5);

    const crushHz = clamp(1800 - amt * 1100, 420, 2200);
    this.reactiveFilter.frequency.cancelScheduledValues(t);
    this.reactiveFilter.frequency.setValueAtTime(crushHz, t);
    this.reactiveFilter.frequency.exponentialRampToValueAtTime(20000, t + dur + 0.09);

    if (amt >= 0.75 && this.reactiveBus) {
      const rootHz = MUSIC_TRACKS[this.state]?.rootHz || 73.42;
      this._triggerSubPunch(t, rootHz, 0.24 * Math.min(1.2, amt));
    }
  }

  onCombatEvent(eventType, opts = {}) {
    if (!this.ctx || !this.reactiveBus || this.ctx.state !== 'running' || this.paused) return;
    this.stats.combatAccents++;
    const t = this.ctx.currentTime;
    const entry = MUSIC_TRACKS[this.state] || MUSIC_TRACKS.p1_base;
    const root = (entry.rootHz || 73.42) * 2;

    try {
      if (eventType === 'parry') {
        if (this.reactiveFilter) {
          this.reactiveFilter.frequency.cancelScheduledValues(t);
          this.reactiveFilter.frequency.setValueAtTime(520, t);
          this.reactiveFilter.frequency.exponentialRampToValueAtTime(20000, t + 0.28);
        }
        this._playChord(t, [root, root * 1.059, root * 1.414], 0.55, 'sawtooth', 0.26, 1800);
        this._triggerSubPunch(t, root * 0.45, 0.36);
      } else if (eventType === 'guard_break' || eventType === 'heal_interrupt') {
        this._playChord(t, [root, root * 1.498, root * 2.0, root * 2.378], 0.72, 'triangle', 0.24, 3400);
        this._triggerSubPunch(t, root * 0.5, 0.3);
      } else if (eventType === 'synergy') {
        // Soaring emerald prism octave-fifth surge!
        this._playChord(t, [root, root * 1.498, root * 2.0, root * 2.996], 0.95, 'triangle', 0.28, 4600);
        this._triggerSubPunch(t, root * 0.5, 0.38);
      } else if (eventType === 'mute_sweep') {
        // Tactile conference-call Mute-All filter sweep!
        if (this.reactiveFilter) {
          this.reactiveFilter.frequency.cancelScheduledValues(t);
          this.reactiveFilter.frequency.setValueAtTime(1100, t);
          this.reactiveFilter.frequency.exponentialRampToValueAtTime(20000, t + 0.36);
        }
      } else if (eventType === 'grab_connect') {
        const osc = this.ctx.createOscillator();
        const lp = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(root * 0.75, t);
        osc.frequency.exponentialRampToValueAtTime(root * 1.189, t + 0.65);
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(420, t);
        lp.frequency.exponentialRampToValueAtTime(2200, t + 0.65);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.24, t + 0.48);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.78);
        osc.connect(lp);
        lp.connect(g);
        g.connect(this.reactiveBus);
        osc.start(t);
        osc.stop(t + 0.8);
      } else if (eventType === 'grab_slam') {
        this._triggerSubPunch(t, root * 0.5, 0.45);
        this._playChord(t, [root, root * 1.189, root * 1.498], 0.65, 'sawtooth', 0.25, 1600);
      } else if (eventType === 'boss_stagger') {
        this._playChord(t, [root * 0.89, root * 0.75], 0.7, 'sawtooth', 0.24, 900);
      } else if (eventType === 'worklink_learn') {
        this._playChord(t, [root * 4.0, root * 4.238], 0.38, 'sine', 0.14, 5200);
      }
    } catch (_) {}
  }

  _playChord(t0, freqs, dur, type, amp, lpHz) {
    if (!this.ctx || !this.reactiveBus) return;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(lpHz, t0);
    lp.frequency.exponentialRampToValueAtTime(Math.max(260, lpHz * 0.22), t0 + dur);
    lp.connect(this.reactiveBus);

    const perOsc = clamp(amp / Math.max(1, freqs.length), 0.02, 0.25);
    for (const f of freqs) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(perOsc, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(lp);
      osc.start(t0);
      osc.stop(t0 + dur + 0.04);
    }
  }

  async playStinger(name, rawOpts = {}) {
    const opts = normalizeOpts(rawOpts);
    if (!this.ctx || !this.dest || this.ctx.state === 'suspended') return;
    const key = resolveMusicKey(name);

    // 250ms per-stinger dedupe guard prevents double-triggering across reactive-commentary + EventBus!
    const now = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
    const prev = this._lastStingerMs.get(key) ?? -Infinity;
    if (now - prev < 250) return;
    this._lastStingerMs.set(key, now);

    this.stats.stingersPlayed++;
    const entry = MUSIC_TRACKS[key];

    if (entry && entry.isStinger && entry.src) {
      const buf = await this._loadTrackBuffer(key);
      if (buf && this.ctx && this.dest) {
        const t = this.ctx.currentTime;
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const g = this.ctx.createGain();
        g.gain.value = (entry.gain ?? 0.85) * (opts.gain ?? 1.0);
        src.connect(g);
        g.connect(this.dest);
        src.start(t);

        if (this.engineGain && key !== 'p2_short' && !this.paused) {
          this.engineGain.gain.cancelScheduledValues(t);
          this.engineGain.gain.setTargetAtTime(0.62, t, 0.03);
          this.engineGain.gain.setTargetAtTime(1.0, t + Math.min(1.5, buf.duration * 0.55), 0.35);
        }
        return;
      }
    }

    this._playMusicalSynthStinger(String(name || '').toLowerCase(), opts);
  }

  // =========================================================================
  // BEAT-CLOCK & LIVE AUDIO VISUALIZER API
  // =========================================================================

  onBeat(cb) {
    if (typeof cb !== 'function') return () => {};
    this._beatListeners.add(cb);
    return () => this._beatListeners.delete(cb);
  }

  getBeatPulse() {
    return this._energy.beatPulse;
  }

  getAudioEnergy() {
    return this._energy;
  }

  _updateAudioEnergy(dt) {
    const activeTrackId = this.paused && this._holdSlot ? 'hold_muzak' : this.state;
    const entry = MUSIC_TRACKS[activeTrackId];
    const bpm = entry?.bpm || 118;
    const beatDur = 60 / bpm;

    this._beatAccum += dt * (this.timeScale < 0.95 ? 0.88 : 1.0);
    if (this._beatAccum >= beatDur) {
      this._beatAccum %= beatDur;
      this._beatCount++;
      for (const cb of this._beatListeners) {
        try { cb({ beat: this._beatCount, barBeat: this._beatCount % 4, bpm, state: activeTrackId }); } catch (_) {}
      }
    }

    const beatPhase = clamp(this._beatAccum / beatDur, 0, 1);
    const beatPulse = Math.pow(1 - beatPhase, 2.4);
    const barPhase = ((this._beatCount % 4) + beatPhase) / 4;

    let bass = 0;
    let mid = 0;
    let high = 0;

    const activeAnalyser = (this._holdSlot || this.state === 'hold_muzak') && this.holdAnalyser
      ? this.holdAnalyser
      : this.analyser;

    if (activeAnalyser && this._fftBuf && (this.state !== 'silent' || this._holdSlot)) {
      activeAnalyser.getByteFrequencyData(this._fftBuf);
      const n = this._fftBuf.length;
      let bSum = 0, mSum = 0, hSum = 0;
      for (let i = 0; i < 3; i++) bSum += this._fftBuf[i];
      for (let i = 3; i < 16; i++) mSum += this._fftBuf[i];
      for (let i = 16; i < Math.min(44, n); i++) hSum += this._fftBuf[i];
      bass = bSum / (3 * 255);
      mid = mSum / (13 * 255);
      high = hSum / (28 * 255);
    }

    this._energy.bass = bass;
    this._energy.mid = mid;
    this._energy.high = high;
    this._energy.overall = bass * 0.45 + mid * 0.35 + high * 0.2;
    this._energy.beatPhase = beatPhase;
    this._energy.beatPulse = beatPulse;
    this._energy.barPhase = barPhase;
    this._energy.bpm = bpm;
    this._energy.key = entry?.key || 'Dm';
    this._energy.state = activeTrackId;
  }

  // =========================================================================
  // PER-FRAME ADAPTIVE SCORE INTELLIGENCE (called by AudioManager.update)
  // =========================================================================

  update(dt, frameState = null) {
    const safeDt = clamp(Number(dt) || 0.016, 0.001, 0.12);
    this._updateAudioEnergy(safeDt);

    if (!this.ctx || this.ctx.state !== 'running' || this.paused) return;

    if (frameState && typeof frameState === 'object') {
      if (typeof frameState.timeScale === 'number') {
        this.setTimeScale(frameState.timeScale);
      } else if (typeof frameState.slowMoScale === 'number' && frameState.slowMoScale > 0) {
        this.setTimeScale(frameState.slowMoScale);
      }

      const bossHp = frameState.bossHpRatio ?? (
        frameState.boss && frameState.boss.maxHp > 0 ? frameState.boss.hp / frameState.boss.maxHp : null
      );
      if (typeof bossHp === 'number' && Number.isFinite(bossHp)) {
        this._bossHpRatio = clamp(bossHp, 0, 1);
      }

      const heat = frameState.bossHeat ?? frameState.boss?.heat ?? null;
      if (typeof heat === 'number' && Number.isFinite(heat)) {
        this._bossHeat = clamp(heat / 100, 0, 1);
      }

      const phase = frameState.phase ?? frameState.boss?.phase;
      if (phase === 1 || phase === 2) this._phase = phase;

      const empIdx = frameState.empIndex ?? frameState.employeeIndex ?? frameState.employee?.index;
      if (typeof empIdx === 'number' && empIdx > 0) this._empIndex = empIdx;

      const empId = String(frameState.empId || frameState.employee?.id || '').toLowerCase();
      if (empId) this._empId = empId;

      if (
        (this.state === 'secret_duel' || this.state === 'p1_base' || this.state === 'p1_intense') &&
        (this._empId.includes('kyle') || this._empIndex === 13) &&
        this.state !== 'kyle_speedrun'
      ) {
        this.setState('kyle_speedrun', { fadeSec: 0.45 });
      }

      if (this.state === 'p1_base' || this.state === 'p1_intense') {
        const tierDrive = clamp((this._empIndex - 1) / 8, 0, 0.85);
        const hpDrive = this._bossHpRatio < 0.78 ? clamp((0.78 - this._bossHpRatio) / 0.28, 0, 1) * 0.65 : 0;
        this.targetIntensity = clamp(Math.max(tierDrive, tierDrive * 0.55 + hpDrive), 0, 1);
      } else if (this.state === 'p2_seraph' || this.state === 'p2_climax') {
        const isFinal = this._empIndex >= 10 || this._empId.includes('maren');
        const lowHpDrive = this._bossHpRatio < 0.36 ? clamp((0.36 - this._bossHpRatio) / 0.24, 0, 1) : 0;
        this.targetIntensity = isFinal ? clamp(0.62 + lowHpDrive * 0.38, 0, 1) : clamp(lowHpDrive * 0.9, 0, 1);
      }

      const diff = this.targetIntensity - this.intensity;
      if (Math.abs(diff) > 0.005) {
        this.intensity += diff * Math.min(1, safeDt * 1.4);
        this._applyIntensityGains(0.28);
      }
    }

    if ((this.state === 'p1_base' || this.state === 'p1_intense') && this._phase === 1 && this._bossHpRatio > 0.50 && this._bossHpRatio < 0.68) {
      // Predictive just-in-time Phase 2 pre-warm when Boss approaches 50%!
      if (!this._prewarmedP2) {
        this._prewarmedP2 = true;
        this._loadTrackBuffer('p2_ascension').catch(() => null);
        this._loadTrackBuffer('p2_short').catch(() => null);
        const p2Target = this._empIndex === 10 || this._empId.includes('maren')
          ? 'maren_p2_requiem'
          : (this._empIndex === 13 || this._empId.includes('kyle') ? 'kyle_speedrun' : 'p2_seraph');
        this._loadTrackBuffer(p2Target).catch(() => null);
      }
      if (this._bossHpRatio < 0.63) {
        const urgency = clamp((0.63 - this._bossHpRatio) / 0.13, 0, 1);
        const period = 0.88 - urgency * 0.32;
        this._heartbeatTimer += safeDt;
        if (this._heartbeatTimer >= period) {
          this._heartbeatTimer = 0;
          this._triggerOverclockHeartbeat(urgency);
        }
      }
    } else {
      this._heartbeatTimer = 0;
    }

    if (this._bossHeat > 0.76 && (this.state.startsWith('p1') || this.state.startsWith('p2') || this.state === 'secret_duel' || this.state === 'kyle_speedrun')) {
      this._heatTimer += safeDt;
      if (this._heatTimer >= 0.32) {
        this._heatTimer = 0;
        this._triggerHeatCrystalPulse((this._bossHeat - 0.76) / 0.24);
      }
    } else {
      this._heatTimer = 0;
    }

    if (this._procActive && this.state !== 'silent') {
      this._tickProceduralScore(safeDt);
    }
  }

  // =========================================================================
  // REACTIVE WEB AUDIO MUSICAL LAYERS & STINGERS
  // =========================================================================

  _triggerSubPunch(t0, freqHz, amp) {
    if (!this.ctx || !this.reactiveBus) return;
    try {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freqHz * 1.35, t0);
      osc.frequency.exponentialRampToValueAtTime(Math.max(32, freqHz * 0.5), t0 + 0.26);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(clamp(amp, 0.02, 0.55), t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.32);
      osc.connect(g);
      g.connect(this.reactiveBus);
      osc.start(t0);
      osc.stop(t0 + 0.35);
    } catch (_) {}
  }

  _triggerOverclockHeartbeat(urgency) {
    if (!this.ctx || !this.reactiveBus) return;
    const t = this.ctx.currentTime;
    const amp = 0.08 + urgency * 0.16;
    this._triggerSubPunch(t, 44, amp);
    this._triggerSubPunch(t + 0.16, 36.71, amp * 0.72);
  }

  _triggerHeatCrystalPulse(amt) {
    if (!this.ctx || !this.reactiveBus) return;
    const t = this.ctx.currentTime;
    const entry = MUSIC_TRACKS[this.state] || MUSIC_TRACKS.p1_base;
    const scale = SCALES[entry.key] || SCALES.Dm;
    const note = scale[(this._procStep++) % scale.length] * 4;
    try {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(note, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.03 + clamp(amt, 0, 1) * 0.055, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      osc.connect(g);
      g.connect(this.reactiveBus);
      osc.start(t);
      osc.stop(t + 0.2);
    } catch (_) {}
  }

  _playMusicalSynthStinger(name, opts = {}) {
    if (!this.ctx || !this.dest) return;
    const t = this.ctx.currentTime;
    const entry = MUSIC_TRACKS[this.state] || MUSIC_TRACKS.p1_base;
    const root = (entry.rootHz || 73.42) * 2;
    const gainScale = clamp(opts.gain ?? 0.32, 0.05, 0.8);

    try {
      const bus = this.ctx.createGain();
      bus.gain.value = gainScale;
      bus.connect(this.dest);

      const ratios =
        name.includes('guard_break') || name.includes('stagger') ? [1, 1.189, 1.498, 2.0]
        : name.includes('heal') ? [1, 1.5, 1.888]
        : name.includes('warning') || name.includes('phase') ? [1, 1.059, 1.414, 2.0]
        : [1, 1.189, 1.498];

      const dur = name.includes('p2') || name.includes('secret') ? 1.8 : 0.95;
      for (let i = 0; i < ratios.length; i++) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = i === 0 ? 'sawtooth' : 'triangle';
        const f = root * ratios[i];
        osc.frequency.setValueAtTime(f, t);
        if (name.includes('down')) {
          osc.frequency.exponentialRampToValueAtTime(f * 0.94, t + dur);
        }
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(2400, t);
        lp.frequency.exponentialRampToValueAtTime(320, t + dur);

        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.28 / ratios.length, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

        osc.connect(lp);
        lp.connect(g);
        g.connect(bus);
        osc.start(t);
        osc.stop(t + dur + 0.05);
      }
      this._triggerSubPunch(t, root * 0.5, 0.35);
    } catch (_) {}
  }

  // =========================================================================
  // PROCEDURAL ADAPTIVE UNDERSCORE (INSTANT ZERO-LATENCY FALLBACK)
  // =========================================================================

  _tickProceduralScore(dt) {
    const entry = MUSIC_TRACKS[this.state] || MUSIC_TRACKS.p1_base;
    const bpm = entry.bpm || 118;
    const stepDur = 60 / bpm / 2;
    this._procTimer += dt;
    if (this._procTimer < stepDur) return;
    this._procTimer -= stepDur;
    this.stats.proceduralFallbackSteps++;

    const step = this._procStep++ % 16;
    const t = this.ctx.currentTime;
    const scale = SCALES[entry.key] || SCALES.Dm;
    const root = entry.rootHz || 73.42;
    const isCalm = this.state === 'menu_call' || this.state === 'victory_elegy' || this.state === 'practice' || this.state === 'hold_muzak';
    const isP2 = this.state.startsWith('p2') || this.state === 'kyle_speedrun' || this.state === 'secret_duel';

    try {
      if (step % 4 === 0 || (!isCalm && step % 2 === 0 && (isP2 || this.intensity > 0.45))) {
        const osc = this.ctx.createOscillator();
        const lp = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();
        osc.type = isCalm ? 'sine' : 'sawtooth';
        const bassMult = step === 12 ? 1.189 : step === 8 ? 1.335 : 1.0;
        osc.frequency.setValueAtTime(root * bassMult, t);
        lp.type = 'lowpass';
        lp.frequency.value = isCalm ? 260 : isP2 ? 560 : 420;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(isCalm ? 0.14 : 0.22, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + stepDur * 1.4);
        osc.connect(lp);
        lp.connect(g);
        g.connect(this.reactiveFilter);
        osc.start(t);
        osc.stop(t + stepDur * 1.5);
      }

      const pattern = isP2 ? [0, 3, 5, 4, 7, 5, 3, 2] : [0, 2, 3, 5, 3, 2, 1, 0];
      if (!isCalm || step % 2 === 0) {
        const noteHz = scale[pattern[step % pattern.length]] * (isP2 ? 2 : 1);
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = isP2 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(noteHz, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(isCalm ? 0.065 : 0.095, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + stepDur * (isCalm ? 2.4 : 1.1));
        osc.connect(g);
        g.connect(this.reactiveFilter);
        osc.start(t);
        osc.stop(t + stepDur * 2.5);
      }

      if (!isCalm && (step % 4 === 0 || (isP2 && step % 4 === 2))) {
        this._triggerSubPunch(t, step % 4 === 0 ? 58 : 74, isP2 ? 0.26 : 0.2);
      }
    } catch (_) {}
  }

  getDebugState() {
    return {
      state: this.state,
      intensity: Number(this.intensity.toFixed(3)),
      paused: this.paused,
      holdActive: Boolean(this._holdSlot),
      pauseHoldEnabled: this.pauseHoldEnabled,
      timeScale: this.timeScale,
      activeTrack: this.active ? this.active.id : null,
      activeLayer: this.active ? this.active.layerId : null,
      proceduralFallback: this._procActive,
      energy: { ...this._energy },
      stats: { ...this.stats },
    };
  }

  dispose() {
    this.disconnectEventBus();
    this._stopHoldMuzak(0.05);
    this._stopActive(0.05);
    this._procActive = false;
  }
}

export const musicEngine = new MusicEngine();
export default musicEngine;
