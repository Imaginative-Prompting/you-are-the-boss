/**
 * OVERCLOCKED: THE LAST ALL-HANDS — Real-Time Audio Reactor & Live Mix Safety Monitor
 * Owner: Session 94 (@audio)
 *
 * Passive side-tap FFT & envelope engine attached to AudioManager's buses:
 *  - Computes zero-allocation bass / mid / high / energy / voice / 5-bar WorkLink mic levels
 *  - Detects live sub-bass beats (with BPM-synced fallback when muted/headless!)
 *  - Drives CSS reactive custom properties (--audio-bass, --audio-voice, --audio-beat, --audio-energy)
 *  - Monitors live mixed master output for true-peak clipping (exposes runtimeClipCount for QA!)
 */

const STATE_BPM = {
  menu_call: 92,
  menu: 92,
  opening_layoff: 98,
  practice: 112,
  p1_base: 118,
  p1_intense: 118,
  p2_ascension: 128,
  p2_seraph: 138,
  p2_base: 138,
  p2_climax: 138,
  secret_duel: 144,
  kyle_speedrun: 148,
  victory_elegy: 72,
  defeat_takeover: 86,
};

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export class AudioReactor {
  constructor() {
    this.audioManager = null;
    this.ctx = null;
    this.attached = false;

    this._masterAnalyser = null;
    this._musicAnalyser = null;
    this._voiceAnalyser = null;

    this._freqBuf = null;
    this._timeBuf = null;
    this._musicFreqBuf = null;
    this._voiceTimeBuf = null;

    // Zero-allocation live telemetry state
    this.levels = {
      bass: 0,
      mid: 0,
      high: 0,
      energy: 0,
      musicEnergy: 0,
      voice: 0,
      peakDb: -96,
      rmsDb: -96,
      beatPhase: 0,
      beatPulse: 0,
      bpm: 118,
      activeSpeakerId: null,
    };

    this.bars5 = new Float32Array(5);
    this._prevBass = 0;
    this._beatCooldown = 0;
    this._clockSec = 0;
    this._cssTick = 0;

    // Live runtime mix safety QA metrics
    this.telemetry = {
      framesSampled: 0,
      maxPeakLinear: 0,
      maxPeakDb: -96,
      runtimeClipCount: 0,
      lastClipAtSec: null,
      liveFftActive: false,
    };
  }

  attach(amOrOpts) {
    const am = amOrOpts?.audioManager || amOrOpts;
    if (!am) return this;
    this.audioManager = am;
    if (typeof am.registerModule === 'function' && am.modules?.audioReactor !== this) {
      try { am.registerModule('audioReactor', this); } catch (_) {}
    }
    this._tryTapBuses();
    if (typeof window !== 'undefined') {
      window.__AUDIO_REACTOR__ = this;
    }
    return this;
  }

  onUnlock() {
    this._tryTapBuses();
  }

  _tryTapBuses() {
    if (this.attached || !this.audioManager || typeof this.audioManager.getBuses !== 'function') return false;
    const buses = this.audioManager.getBuses();
    if (!buses || !buses.ctx || buses.ctx.state === 'closed') return false;

    const ctx = buses.ctx;
    if (typeof ctx.createAnalyser !== 'function') return false;

    try {
      this.ctx = ctx;

      // Passive side-taps (never break or insert latency into the main audio chain!)
      if (buses.master) {
        const ma = ctx.createAnalyser();
        ma.fftSize = 256;
        ma.smoothingTimeConstant = 0.72;
        buses.master.connect(ma);
        this._masterAnalyser = ma;
        this._freqBuf = new Uint8Array(ma.frequencyBinCount);
        this._timeBuf = new Uint8Array(ma.fftSize);
      }

      if (buses.musicVol || buses.music) {
        const mua = ctx.createAnalyser();
        mua.fftSize = 256;
        mua.smoothingTimeConstant = 0.76;
        (buses.musicVol || buses.music).connect(mua);
        this._musicAnalyser = mua;
        this._musicFreqBuf = new Uint8Array(mua.frequencyBinCount);
      }

      if (buses.voiceOut || buses.voice) {
        const va = ctx.createAnalyser();
        va.fftSize = 256;
        va.smoothingTimeConstant = 0.65;
        (buses.voiceOut || buses.voice).connect(va);
        this._voiceAnalyser = va;
        this._voiceTimeBuf = new Uint8Array(va.fftSize);
      }

      this.attached = true;
      return true;
    } catch (_) {
      return false;
    }
  }

  _bandAvg(buf, startBin, endBin) {
    if (!buf || endBin <= startBin) return 0;
    let sum = 0;
    const hi = Math.min(buf.length, endBin);
    for (let i = startBin; i < hi; i++) sum += buf[i];
    return sum / ((hi - startBin) * 255);
  }

  update(dt = 0.016, frameState = null) {
    const safeDt = dt > 0 && dt < 0.25 ? dt : 0.016;
    this._clockSec += safeDt;
    if (!this.attached) this._tryTapBuses();

    const am = this.audioManager;
    const musicState = am?.currentMusicState || 'p1_base';
    const musicEngineClock = am?.modules?.musicEngine?.getBeatClock?.();
    const bpm = Number(musicEngineClock?.bpm) || STATE_BPM[musicState] || 118;
    this.levels.bpm = bpm;

    const speaker = am?.getActiveSpeaker?.() || null;
    this.levels.activeSpeakerId = speaker?.speakerId || null;

    const fftReady = Boolean(
      this.attached &&
      this._masterAnalyser &&
      this.ctx &&
      this.ctx.state === 'running' &&
      !am?.muted &&
      typeof this._masterAnalyser.getByteFrequencyData === 'function'
    );
    this.telemetry.liveFftActive = fftReady;

    if (fftReady) {
      this._masterAnalyser.getByteFrequencyData(this._freqBuf);
      this._masterAnalyser.getByteTimeDomainData(this._timeBuf);

      // 48kHz / 256 FFT => ~187.5 Hz per bin
      const bass = this._bandAvg(this._freqBuf, 0, 2);
      const mid = this._bandAvg(this._freqBuf, 2, 12);
      const high = this._bandAvg(this._freqBuf, 12, 48);
      const energy = clamp(bass * 0.45 + mid * 0.35 + high * 0.2, 0, 1);

      // Time-domain RMS & Peak clip guard on final mixed output
      let peak = 0;
      let sumSq = 0;
      for (let i = 0; i < this._timeBuf.length; i++) {
        const s = (this._timeBuf[i] - 128) / 128;
        const a = Math.abs(s);
        if (a > peak) peak = a;
        sumSq += s * s;
      }
      const rms = Math.sqrt(sumSq / this._timeBuf.length);
      const peakDb = peak > 1e-5 ? 20 * Math.log10(peak) : -96;
      const rmsDb = rms > 1e-5 ? 20 * Math.log10(rms) : -96;

      this.telemetry.framesSampled++;
      if (peak > this.telemetry.maxPeakLinear) {
        this.telemetry.maxPeakLinear = Number(peak.toFixed(4));
        this.telemetry.maxPeakDb = Number(peakDb.toFixed(2));
      }
      if (peak >= 0.992) {
        this.telemetry.runtimeClipCount++;
        this.telemetry.lastClipAtSec = Number(this._clockSec.toFixed(2));
      }

      // Smooth reactive levels
      const sm = Math.min(1, safeDt * 18);
      this.levels.bass += (bass - this.levels.bass) * sm;
      this.levels.mid += (mid - this.levels.mid) * sm;
      this.levels.high += (high - this.levels.high) * sm;
      this.levels.energy += (energy - this.levels.energy) * sm;
      this.levels.peakDb = Number(peakDb.toFixed(1));
      this.levels.rmsDb = Number(rmsDb.toFixed(1));

      // Sub-bass beat transient detection
      this._beatCooldown = Math.max(0, this._beatCooldown - safeDt);
      if (bass > 0.42 && bass - this._prevBass > 0.11 && this._beatCooldown <= 0) {
        this.levels.beatPulse = 1.0;
        this._beatCooldown = (60 / bpm) * 0.48;
      } else {
        this.levels.beatPulse *= Math.exp(-safeDt * 7.5);
      }
      this._prevBass = bass;

      // Music-only energy
      if (this._musicAnalyser && this._musicFreqBuf && typeof this._musicAnalyser.getByteFrequencyData === 'function') {
        this._musicAnalyser.getByteFrequencyData(this._musicFreqBuf);
        this.levels.musicEnergy = this._bandAvg(this._musicFreqBuf, 0, 24);
      } else {
        this.levels.musicEnergy = this.levels.energy;
      }
    } else {
      // Muted / headless smooth musical cadence fallback so visuals & WorkLink meters stay alive!
      const beatPeriod = 60 / bpm;
      const phase = (this._clockSec % beatPeriod) / beatPeriod;
      const pulse = Math.pow(1 - phase, 3.2);
      const intensity = frameState?.boss?.phase === 2 ? 0.72 : (musicState === 'menu_call' ? 0.25 : 0.52);
      this.levels.beatPhase = phase;
      this.levels.beatPulse = pulse * intensity;
      this.levels.bass = (0.18 + 0.42 * pulse) * intensity;
      this.levels.mid = (0.16 + 0.24 * Math.abs(Math.sin(this._clockSec * 3.1))) * intensity;
      this.levels.high = (0.12 + 0.2 * Math.abs(Math.cos(this._clockSec * 5.7))) * intensity;
      this.levels.energy = clamp(this.levels.bass * 0.5 + this.levels.mid * 0.35 + this.levels.high * 0.15, 0, 1);
      this.levels.musicEnergy = this.levels.energy;
    }

    // Beat phase clock (0..1)
    if (musicEngineClock && Number.isFinite(musicEngineClock.beatPhase)) {
      this.levels.beatPhase = musicEngineClock.beatPhase;
    } else {
      const beatPeriod = 60 / bpm;
      this.levels.beatPhase = (this._clockSec % beatPeriod) / beatPeriod;
    }

    // Voice amplitude (uses AudioManager's real Analyser OR word-timing envelope!)
    const voiceAmp = am && typeof am.getVoiceAmplitude === 'function' ? am.getVoiceAmplitude() : 0;
    this.levels.voice += (clamp(voiceAmp, 0, 1) - this.levels.voice) * Math.min(1, safeDt * 24);

    // 5-band WorkLink live microphone equalizer bars (organic speech formant distribution!)
    const v = this.levels.voice;
    const t = this._clockSec;
    if (v > 0.02) {
      this.bars5[0] = clamp(v * (0.68 + 0.32 * Math.abs(Math.sin(t * 11.3))), 0.06, 1);
      this.bars5[1] = clamp(v * (0.85 + 0.25 * Math.abs(Math.sin(t * 15.7 + 0.7))), 0.08, 1);
      this.bars5[2] = clamp(v * (0.98 + 0.18 * Math.abs(Math.cos(t * 13.1 + 1.4))), 0.1, 1);
      this.bars5[3] = clamp(v * (0.8 + 0.28 * Math.abs(Math.sin(t * 19.3 + 2.1))), 0.08, 1);
      this.bars5[4] = clamp(v * (0.58 + 0.35 * Math.abs(Math.cos(t * 23.5 + 2.8))), 0.05, 1);
    } else {
      for (let i = 0; i < 5; i++) this.bars5[i] *= Math.exp(-safeDt * 14);
    }

    // Throttled CSS custom property bridge (~30Hz, zero layout thrash)
    if (typeof document !== 'undefined' && document.documentElement?.style) {
      this._cssTick += safeDt;
      if (this._cssTick >= 0.033) {
        this._cssTick = 0;
        const st = document.documentElement.style;
        st.setProperty('--audio-bass', this.levels.bass.toFixed(3));
        st.setProperty('--audio-energy', this.levels.energy.toFixed(3));
        st.setProperty('--audio-voice', this.levels.voice.toFixed(3));
        st.setProperty('--audio-beat', this.levels.beatPulse.toFixed(3));
      }
    }
  }

  getLevels() {
    return this.levels;
  }

  /**
   * Canonical reactive snapshot consumed by AudioManager.getAudioReactiveState()
   * for 3D visuals (@23 jaw/visor, @66 floor pulse, @76 WorkLink speaker ring).
   */
  getState() {
    const am = this.audioManager;
    return {
      voiceAmp: this.levels.voice,
      isSpeaking: this.levels.voice > 0.04 || Boolean(am?._currentVoice),
      bass: this.levels.bass,
      mid: this.levels.mid,
      high: this.levels.high,
      energy: this.levels.energy,
      musicEnergy: this.levels.musicEnergy,
      musicIntensity: am?.musicIntensity ?? 0,
      beatPhase: this.levels.beatPhase,
      beatPulse: this.levels.beatPulse,
      bpm: this.levels.bpm,
      bars5: [this.bars5[0], this.bars5[1], this.bars5[2], this.bars5[3], this.bars5[4]],
      peakDb: this.levels.peakDb,
      rmsDb: this.levels.rmsDb,
      runtimeClipCount: this.telemetry.runtimeClipCount,
      liveFftActive: this.telemetry.liveFftActive,
      paused: Boolean(am?.paused),
    };
  }

  getBars5() {
    return this.bars5;
  }

  getSpeakerBars(speakerId) {
    if (!speakerId || speakerId !== this.levels.activeSpeakerId) return [0, 0, 0, 0, 0];
    return [this.bars5[0], this.bars5[1], this.bars5[2], this.bars5[3], this.bars5[4]];
  }

  getTelemetry() {
    return {
      ...this.telemetry,
      levels: { ...this.levels },
    };
  }

  dispose() {
    for (const node of [this._masterAnalyser, this._musicAnalyser, this._voiceAnalyser]) {
      if (node) {
        try { node.disconnect(); } catch (_) {}
      }
    }
    this._masterAnalyser = null;
    this._musicAnalyser = null;
    this._voiceAnalyser = null;
    this.attached = false;
  }
}

export const audioReactor = new AudioReactor();

export function attach(amOrOpts) {
  return audioReactor.attach(amOrOpts);
}

export default audioReactor;
