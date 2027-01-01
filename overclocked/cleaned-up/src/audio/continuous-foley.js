/**
 * OVERCLOCKED: THE LAST ALL-HANDS — Continuous Velocity-Reactive Foley Engine
 * Owner: Session 94 (@audio)
 *
 * Drives continuous, frame-accurate Web Audio synthesis that static MP3s cannot:
 *  - Phase 1: Executive Rolly Chair caster rumble, bearing wobble, swivel hydraulics,
 *             high-G drift skid & caster spark crackle.
 *  - Phase 2: Six-winged liquid-cooled Silicon Seraph turbo-fan RPM spooling,
 *             coolant circulation shimmer & harmonic levitation halo.
 *  - World:   Penthouse atmosphere that progressively hollows out as employees fall
 *             (server hum dies -> lonely glass-tower wind on Victory), plus skylight
 *             storm opening in Phase 2.
 */

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function makeNoiseBuffer(ctx, seconds = 3, pink = true) {
  const sr = ctx.sampleRate || 48000;
  const len = Math.floor(sr * seconds);
  const buf = ctx.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const out = buf.getChannelData(ch);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (!pink) {
        out[i] = w;
      } else {
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.96900 * b2 + w * 0.1538520;
        b3 = 0.86650 * b3 + w * 0.3104856;
        b4 = 0.55000 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.0168980;
        out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
        b6 = w * 0.115926;
      }
    }
  }
  return buf;
}

export class ContinuousFoleyEngine {
  constructor(ctx = null, dest = null) {
    this.ctx = ctx;
    this.dest = dest;
    this.initialized = false;
    this.running = false;
    this.muted = false;
    this.masterLevel = 0.72;
    this.sparkTimer = 0;
    this.heatTickTimer = 0;
    this.thunderTimer = 11.0;
    this._wasThrottled = false;
    this._wasSweetSpot = false;
    this._wasPhase2 = false;
    this.lastState = {
      phase: 1,
      speed: 0,
      angularSpeed: 0,
      drifting: false,
      charging: 0,
      overclock: 0,
      throttled: false,
      poiseRatio: 1,
      surface: 'marble',
      employeesRemaining: 10,
      totalEmployees: 10,
      skylightOpen: false,
      inCombat: false,
      hitstop: 0,
      bossHpRatio: 1,
    };
    this.nodes = null;
  }

  /**
   * Bind to AudioManager (`audioManager.getBuses()`) or explicit (ctx, dest).
   */
  attach(amOrOpts) {
    const audioManager = amOrOpts?.audioManager || amOrOpts;
    if (!audioManager) return this;
    const buses = typeof audioManager.getBuses === 'function' ? audioManager.getBuses() : null;
    if (buses && buses.ctx) {
      this.ctx = buses.ctx;
      this.dest = buses.foley || buses.sfx || buses.master || buses.ctx.destination;
    }
    if (typeof audioManager.registerModule === 'function' && audioManager.modules?.foley !== this && audioManager.modules?.continuousFoley !== this) {
      audioManager.registerModule('continuousFoley', this);
    }
    return this;
  }

  init(ctx = this.ctx, dest = this.dest) {
    if (this.initialized) return true;
    this.ctx = ctx || this.ctx;
    this.dest = dest || this.dest;
    if (!this.ctx || !this.dest || this.ctx.state === 'closed') return false;

    const c = this.ctx;
    const now = c.currentTime;
    const pinkBuf = makeNoiseBuffer(c, 3.0, true);
    const whiteBuf = makeNoiseBuffer(c, 2.0, false);

    // Master output bus for all continuous foley (with gentle hitstop lowpass)
    const masterFilter = c.createBiquadFilter();
    masterFilter.type = 'lowpass';
    masterFilter.frequency.setValueAtTime(16000, now);
    masterFilter.Q.setValueAtTime(0.7, now);

    const masterGain = c.createGain();
    masterGain.gain.setValueAtTime(0.0001, now);

    masterFilter.connect(masterGain);
    masterGain.connect(this.dest);

    // ------------------------------------------------------------------
    // 1. PHASE 1: EXECUTIVE ROLLY CHAIR CASTERS + SWIVEL + DRIFT SKID
    // ------------------------------------------------------------------
    const chairNoise = c.createBufferSource();
    chairNoise.buffer = pinkBuf;
    chairNoise.loop = true;

    const chairFilter = c.createBiquadFilter();
    chairFilter.type = 'bandpass';
    chairFilter.frequency.setValueAtTime(140, now);
    chairFilter.Q.setValueAtTime(1.6, now);

    // Caster wheel rhythmic bearing wobble (amplitude modulation)
    const wobbleLfo = c.createOscillator();
    wobbleLfo.type = 'sine';
    wobbleLfo.frequency.setValueAtTime(6, now);
    const wobbleDepth = c.createGain();
    wobbleDepth.gain.setValueAtTime(0.08, now);

    const chairGain = c.createGain();
    chairGain.gain.setValueAtTime(0.0001, now);
    wobbleLfo.connect(wobbleDepth);
    wobbleDepth.connect(chairGain.gain);

    chairNoise.connect(chairFilter);
    chairFilter.connect(chairGain);
    chairGain.connect(masterFilter);

    // Chair swivel aerodynamic swoosh + hydraulic hiss
    const swivelNoise = c.createBufferSource();
    swivelNoise.buffer = whiteBuf;
    swivelNoise.loop = true;

    const swivelFilter = c.createBiquadFilter();
    swivelFilter.type = 'bandpass';
    swivelFilter.frequency.setValueAtTime(650, now);
    swivelFilter.Q.setValueAtTime(2.6, now);

    const swivelGain = c.createGain();
    swivelGain.gain.setValueAtTime(0.0001, now);

    swivelNoise.connect(swivelFilter);
    swivelFilter.connect(swivelGain);
    swivelGain.connect(masterFilter);

    // High-G caster drift metallic skid
    const skidNoise = c.createBufferSource();
    skidNoise.buffer = whiteBuf;
    skidNoise.loop = true;

    const skidFilter = c.createBiquadFilter();
    skidFilter.type = 'bandpass';
    skidFilter.frequency.setValueAtTime(2400, now);
    skidFilter.Q.setValueAtTime(5.5, now);

    const skidGain = c.createGain();
    skidGain.gain.setValueAtTime(0.0001, now);

    skidNoise.connect(skidFilter);
    skidFilter.connect(skidGain);
    skidGain.connect(masterFilter);

    // ------------------------------------------------------------------
    // 2. PHASE 2: SIX-WINGED LIQUID-COOLED SILICON SERAPH TURBO-FANS
    // ------------------------------------------------------------------
    const fanOscA = c.createOscillator();
    fanOscA.type = 'sawtooth';
    fanOscA.frequency.setValueAtTime(87.31, now); // F2

    const fanOscB = c.createOscillator();
    fanOscB.type = 'triangle';
    fanOscB.frequency.setValueAtTime(130.81, now); // C3 (perfect fifth)

    const fanOscC = c.createOscillator();
    fanOscC.type = 'sine';
    fanOscC.frequency.setValueAtTime(174.61, now); // F3 harmonic halo

    const fanFilter = c.createBiquadFilter();
    fanFilter.type = 'lowpass';
    fanFilter.frequency.setValueAtTime(420, now);
    fanFilter.Q.setValueAtTime(2.2, now);

    const fanGain = c.createGain();
    fanGain.gain.setValueAtTime(0.0001, now);

    fanOscA.connect(fanFilter);
    fanOscB.connect(fanFilter);
    fanOscC.connect(fanFilter);
    fanFilter.connect(fanGain);
    fanGain.connect(masterFilter);

    // Liquid-coolant & six-wing air shear layer
    const coolantNoise = c.createBufferSource();
    coolantNoise.buffer = pinkBuf;
    coolantNoise.loop = true;

    const coolantFilter = c.createBiquadFilter();
    coolantFilter.type = 'bandpass';
    coolantFilter.frequency.setValueAtTime(1150, now);
    coolantFilter.Q.setValueAtTime(3.2, now);

    const coolantGain = c.createGain();
    coolantGain.gain.setValueAtTime(0.0001, now);

    coolantNoise.connect(coolantFilter);
    coolantFilter.connect(coolantGain);
    coolantGain.connect(masterFilter);

    // ------------------------------------------------------------------
    // 3. PENTHOUSE ATMOSPHERE (SERVER HUM DIES AS EMPLOYEES FALL -> WIND)
    // ------------------------------------------------------------------
    const windNoise = c.createBufferSource();
    windNoise.buffer = pinkBuf;
    windNoise.loop = true;

    const windFilter = c.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.setValueAtTime(260, now);
    windFilter.Q.setValueAtTime(1.1, now);

    const windGain = c.createGain();
    windGain.gain.setValueAtTime(0.0001, now);

    windNoise.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(masterFilter);

    // Server rack / executive penthouse electrical hum (fades out as office empties!)
    const serverOsc = c.createOscillator();
    serverOsc.type = 'sine';
    serverOsc.frequency.setValueAtTime(120, now);

    const serverOsc2 = c.createOscillator();
    serverOsc2.type = 'triangle';
    serverOsc2.frequency.setValueAtTime(240, now);

    const serverFilter = c.createBiquadFilter();
    serverFilter.type = 'lowpass';
    serverFilter.frequency.setValueAtTime(320, now);

    const serverGain = c.createGain();
    serverGain.gain.setValueAtTime(0.0001, now);

    serverOsc.connect(serverFilter);
    serverOsc2.connect(serverFilter);
    serverFilter.connect(serverGain);
    serverGain.connect(masterFilter);

    // ------------------------------------------------------------------
    // 4. TACTICAL DIEGETIC FEEDBACK (THERMAL HEAT PUMP + HOLD-CHARGE SHIMMER)
    // ------------------------------------------------------------------
    const heatOsc = c.createOscillator();
    heatOsc.type = 'sawtooth';
    heatOsc.frequency.setValueAtTime(180, now);
    const heatFilter = c.createBiquadFilter();
    heatFilter.type = 'bandpass';
    heatFilter.frequency.setValueAtTime(520, now);
    heatFilter.Q.setValueAtTime(4.0, now);
    const heatGain = c.createGain();
    heatGain.gain.setValueAtTime(0.0001, now);
    heatOsc.connect(heatFilter);
    heatFilter.connect(heatGain);
    heatGain.connect(masterFilter);

    const chargeOsc = c.createOscillator();
    chargeOsc.type = 'triangle';
    chargeOsc.frequency.setValueAtTime(293.66, now); // D4
    const chargeOsc2 = c.createOscillator();
    chargeOsc2.type = 'sine';
    chargeOsc2.frequency.setValueAtTime(587.33, now); // D5
    const chargeGain = c.createGain();
    chargeGain.gain.setValueAtTime(0.0001, now);
    chargeOsc.connect(chargeGain);
    chargeOsc2.connect(chargeGain);
    chargeGain.connect(masterFilter);

    // Start all continuous sources
    chairNoise.start(now);
    wobbleLfo.start(now);
    swivelNoise.start(now);
    skidNoise.start(now);
    fanOscA.start(now);
    fanOscB.start(now);
    fanOscC.start(now);
    coolantNoise.start(now);
    windNoise.start(now);
    serverOsc.start(now);
    serverOsc2.start(now);
    heatOsc.start(now);
    chargeOsc.start(now);
    chargeOsc2.start(now);

    this.nodes = {
      masterFilter, masterGain,
      chairNoise, chairFilter, wobbleLfo, wobbleDepth, chairGain,
      swivelNoise, swivelFilter, swivelGain,
      skidNoise, skidFilter, skidGain,
      fanOscA, fanOscB, fanOscC, fanFilter, fanGain,
      coolantNoise, coolantFilter, coolantGain,
      windNoise, windFilter, windGain,
      serverOsc, serverOsc2, serverFilter, serverGain,
      heatOsc, heatFilter, heatGain,
      chargeOsc, chargeOsc2, chargeGain,
      whiteBuf,
      pinkBuf,
    };

    this.initialized = true;
    this.running = true;
    masterGain.gain.setTargetAtTime(this.muted ? 0.0001 : this.masterLevel, now, 0.12);
    return true;
  }

  /**
   * One-shot metallic caster spark pop when drifting hard across obsidian marble.
   */
  _triggerCasterSpark(intensity = 0.6) {
    if (!this.ctx || !this.nodes || this.ctx.state !== 'running') return;
    const c = this.ctx;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'triangle';
    const f0 = 3200 + Math.random() * 4200;
    osc.frequency.setValueAtTime(f0, now);
    osc.frequency.exponentialRampToValueAtTime(f0 * 0.45, now + 0.038);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.09 * intensity, now + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
    osc.connect(g);
    g.connect(this.nodes.masterFilter);
    osc.start(now);
    osc.stop(now + 0.045);
    osc.onended = () => {
      try { osc.disconnect(); g.disconnect(); } catch (_) {}
    };
  }

  /**
   * Pressurized liquid-cooler steam vent when Boss hits 100% Heat thermal throttle.
   */
  _triggerSteamVent() {
    if (!this.ctx || !this.nodes || this.ctx.state !== 'running') return;
    const c = this.ctx;
    const now = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = this.nodes.whiteBuf;
    src.loop = true;
    const flt = c.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.setValueAtTime(3400, now);
    flt.frequency.exponentialRampToValueAtTime(720, now + 0.65);
    flt.Q.value = 1.4;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.2, now + 0.025);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);
    src.connect(flt);
    flt.connect(g);
    g.connect(this.nodes.masterFilter);
    src.start(now);
    src.stop(now + 0.75);
    src.onended = () => { try { src.disconnect(); flt.disconnect(); g.disconnect(); } catch (_) {} };
  }

  /**
   * Crisp crystalline emerald lock-chime when Delayed Heavy hold crosses the 1.25x roll-catch sweet spot!
   */
  _triggerSweetSpotPing() {
    if (!this.ctx || !this.nodes || this.ctx.state !== 'running') return;
    const c = this.ctx;
    const now = c.currentTime;
    [880, 1318.5].forEach((freq, i) => {
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.02);
      g.gain.setValueAtTime(0.0001, now + i * 0.02);
      g.gain.linearRampToValueAtTime(0.085, now + i * 0.02 + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.02 + 0.22);
      osc.connect(g);
      g.connect(this.nodes.masterFilter);
      osc.start(now + i * 0.02);
      osc.stop(now + i * 0.02 + 0.24);
      osc.onended = () => { try { osc.disconnect(); g.disconnect(); } catch (_) {} };
    });
  }

  /**
   * Subtle relay warning tick when Boss Heat is near thermal throttle (>= 86%).
   */
  _triggerHeatTick(urgency = 0.5) {
    if (!this.ctx || !this.nodes || this.ctx.state !== 'running') return;
    const c = this.ctx;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1180 + urgency * 420, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.055 * (0.5 + urgency * 0.6), now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
    osc.connect(g);
    g.connect(this.nodes.masterFilter);
    osc.start(now);
    osc.stop(now + 0.05);
    osc.onended = () => { try { osc.disconnect(); g.disconnect(); } catch (_) {} };
  }

  /**
   * Distant nocturnal Silicon Valley storm thunder roll when Phase 2 skylight is open.
   */
  _triggerDistantThunder() {
    if (!this.ctx || !this.nodes || this.ctx.state !== 'running') return;
    const c = this.ctx;
    const now = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = this.nodes.pinkBuf;
    src.loop = true;
    const flt = c.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(185, now);
    flt.frequency.exponentialRampToValueAtTime(58, now + 2.4);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 2.6);
    src.connect(flt);
    flt.connect(g);
    g.connect(this.nodes.masterFilter);
    src.start(now, Math.random());
    src.stop(now + 2.7);
    src.onended = () => { try { src.disconnect(); flt.disconnect(); g.disconnect(); } catch (_) {} };
  }

  /**
   * Called by AudioManager on first user gesture unlock (AudioContext running).
   */
  onUnlock(ctx, dest) {
    if (ctx) this.ctx = ctx;
    if (dest) this.dest = dest;
    if (!this.initialized && this.ctx && this.dest) {
      this.init(this.ctx, this.dest);
    }
  }

  /**
   * Call once per animation frame (30-60Hz). Accepts BOTH AudioManager's `(dt, frameState)`
   * AND standalone `(frameState, dt)` call signatures, plus nested `frameState.boss` fields!
   */
  update(arg1 = 0.016, arg2 = {}) {
    let dt = 0.016;
    let raw = {};
    if (typeof arg1 === 'number') {
      dt = arg1 > 0 && arg1 < 0.5 ? arg1 : 0.016;
      raw = arg2 && typeof arg2 === 'object' ? arg2 : {};
    } else if (arg1 && typeof arg1 === 'object') {
      raw = arg1;
      dt = typeof arg2 === 'number' && arg2 > 0 && arg2 < 0.5 ? arg2 : 0.016;
    }

    // Normalize both flat fields and nested sim/render frameState shapes (incl. src/main.js exact shape!)
    const boss = raw.boss || raw;
    const simFallback = typeof window !== 'undefined' ? window.__GAME__?.sim : null;
    const vx = Number(boss.vx ?? boss.vel?.x ?? 0);
    const vz = Number(boss.vz ?? boss.vel?.z ?? 0);
    const computedSpeed = Number.isFinite(boss.speed) ? boss.speed : Math.hypot(vx, vz);
    const heatVal = boss.heat ?? raw.bossHeat;
    const derivedState = raw.gameState ?? simFallback?.state ?? null;
    const derivedInCombat =
      raw.inCombat !== undefined
        ? Boolean(raw.inCombat)
        : derivedState
          ? (derivedState === 'FIGHTING' || derivedState === 'FIGHT' || derivedState === 'COMBAT')
          : Boolean(raw.boss && raw.employee);
    const derivedTotalEmp = raw.totalEmployees ?? raw.match?.totalEmployees ?? simFallback?.roster?.length ?? this.lastState.totalEmployees;
    const derivedEmpRemaining =
      raw.employeesRemaining ??
      raw.match?.employeesRemaining ??
      (simFallback?.roster
        ? Math.max(0, simFallback.roster.length - (simFallback.waveIndex || 0))
        : (Number.isFinite(raw.empIndex) ? Math.max(0, derivedTotalEmp + 1 - raw.empIndex) : this.lastState.employeesRemaining));
    const holdRatio = boss.charging ?? boss.chargeRatio ?? boss.holdProgress ?? (boss.holdSec ? Math.min(1, boss.holdSec / 0.65) : raw.charging) ?? 0;
    const normalized = {
      phase: boss.phase ?? raw.phase ?? this.lastState.phase,
      speed: computedSpeed,
      angularSpeed: boss.angularSpeed ?? boss.angVel ?? boss.spinVel ?? raw.angularSpeed ?? 0,
      drifting: Boolean(boss.drifting ?? raw.drifting ?? (boss.attackId && String(boss.attackId).includes('drift'))),
      charging: Number(holdRatio),
      overclock: Number(boss.overclock ?? (heatVal !== undefined ? heatVal / 100 : raw.overclock) ?? 0),
      throttled: Boolean(boss.throttled ?? boss.isThrottled ?? boss.heatThrottled ?? (heatVal >= 100) ?? raw.throttled ?? false),
      poiseRatio: boss.poise !== undefined && boss.maxPoise ? boss.poise / boss.maxPoise : (raw.poiseRatio ?? 1),
      surface: raw.surface ?? boss.surface ?? this.lastState.surface,
      employeesRemaining: derivedEmpRemaining,
      totalEmployees: derivedTotalEmp,
      skylightOpen: Boolean(raw.skylightOpen ?? raw.arena?.skylightOpen ?? ((boss.phase ?? raw.phase ?? 1) >= 2)),
      inCombat: derivedInCombat,
      hitstop: Number(raw.hitstop ?? (raw.hitstopTimer > 0 || (raw.timeScale !== undefined && raw.timeScale < 0.35) ? 1 : 0)),
      bossHpRatio: boss.hp !== undefined && boss.maxHp ? boss.hp / boss.maxHp : (raw.bossHpRatio ?? this.lastState.bossHpRatio),
    };
    Object.assign(this.lastState, normalized);
    const pausedOrMuted = Boolean(this.muted || raw.muted || raw.paused);

    // Lazy init once AudioContext is running
    if (!this.initialized) {
      if (this.ctx && this.ctx.state === 'running' && this.dest) {
        this.init();
      } else {
        return;
      }
    }
    if (!this.running || !this.nodes || !this.ctx || this.ctx.state !== 'running') return;

    const c = this.ctx;
    const now = c.currentTime;
    const n = this.nodes;
    const s = this.lastState;

    const isP2 = (s.phase || 1) >= 2;
    const speedNorm = clamp((s.speed || 0) / 14.0, 0, 1.4);
    const angNorm = clamp(Math.abs(s.angularSpeed || 0) / 8.0, 0, 1.3);
    const charge = clamp(s.charging || 0, 0, 1);
    const overclock = clamp(s.overclock || 0, 0, 1);
    const hitstop = clamp(s.hitstop || 0, 0, 1);

    // Master mute/pause & hitstop time-dilation filter sweep
    const targetMaster = pausedOrMuted ? 0.0001 : this.masterLevel;
    n.masterGain.gain.setTargetAtTime(targetMaster, now, 0.06);
    n.masterFilter.frequency.setTargetAtTime(hitstop > 0.05 ? 650 : 16000, now, 0.025);

    // --- PHASE 1: ROLLY CHAIR ---
    if (!isP2 && s.inCombat !== false) {
      const surfaceBoost = s.surface === 'debris' ? 1.45 : (s.surface === 'rug' ? 0.65 : 1.0);
      const rollVol = speedNorm > 0.03 ? clamp(speedNorm * 0.24 * surfaceBoost, 0, 0.34) : 0.0001;
      const rollFreq = (115 + speedNorm * 340) * (s.surface === 'rug' ? 0.72 : 1.0);
      n.chairGain.gain.setTargetAtTime(rollVol, now, 0.045);
      n.chairFilter.frequency.setTargetAtTime(rollFreq, now, 0.05);
      n.wobbleLfo.frequency.setTargetAtTime(4 + speedNorm * 22, now, 0.06);
      n.wobbleDepth.gain.setTargetAtTime(rollVol * 0.28, now, 0.05);

      const swivelVol = angNorm > 0.06 ? clamp(angNorm * 0.16, 0, 0.24) : 0.0001;
      n.swivelGain.gain.setTargetAtTime(swivelVol, now, 0.04);
      n.swivelFilter.frequency.setTargetAtTime(420 + angNorm * 1350, now, 0.045);

      const driftAmt = s.drifting ? clamp(0.45 + speedNorm * 0.65, 0, 1.1) : (speedNorm > 0.85 && angNorm > 0.45 ? 0.5 : 0);
      n.skidGain.gain.setTargetAtTime(driftAmt > 0 ? driftAmt * 0.14 : 0.0001, now, 0.035);
      n.skidFilter.frequency.setTargetAtTime(1900 + speedNorm * 1600, now, 0.04);

      if (driftAmt > 0.25) {
        this.sparkTimer -= dt;
        if (this.sparkTimer <= 0) {
          this._triggerCasterSpark(driftAmt);
          this.sparkTimer = 0.045 + Math.random() * 0.09;
        }
      }
    } else {
      n.chairGain.gain.setTargetAtTime(0.0001, now, 0.08);
      n.wobbleDepth.gain.setTargetAtTime(0.0001, now, 0.08);
      n.swivelGain.gain.setTargetAtTime(0.0001, now, 0.08);
      n.skidGain.gain.setTargetAtTime(0.0001, now, 0.08);
    }

    // --- PHASE 2: SIX-WINGED SILICON SERAPH ---
    if (isP2) {
      const rpm = 1.0 + speedNorm * 0.35 + charge * 0.55 + overclock * 0.25;
      const baseF = 87.31 * rpm; // F2 scaling upward under load
      n.fanOscA.frequency.setTargetAtTime(baseF, now, 0.08);
      n.fanOscB.frequency.setTargetAtTime(baseF * 1.498, now, 0.08);
      n.fanOscC.frequency.setTargetAtTime(baseF * 2.005, now, 0.08);
      n.fanFilter.frequency.setTargetAtTime(340 + speedNorm * 650 + charge * 1200, now, 0.07);
      n.fanGain.gain.setTargetAtTime(0.085 + speedNorm * 0.07 + charge * 0.09, now, 0.09);

      n.coolantFilter.frequency.setTargetAtTime(900 + speedNorm * 1400 + charge * 1800, now, 0.07);
      n.coolantGain.gain.setTargetAtTime(0.045 + speedNorm * 0.065 + charge * 0.06, now, 0.09);
    } else {
      n.fanGain.gain.setTargetAtTime(0.0001, now, 0.12);
      n.coolantGain.gain.setTargetAtTime(0.0001, now, 0.12);
    }

    // --- PENTHOUSE AMBIENCE & PROGRESSIVE EMPTYING ---
    const totalEmp = Math.max(1, s.totalEmployees || 10);
    const aliveFrac = clamp((s.employeesRemaining ?? totalEmp) / totalEmp, 0, 1);
    const openRoof = Boolean(s.skylightOpen || isP2);

    // Server/office buzz fades smoothly toward silence as employees are eliminated
    const serverVol = aliveFrac > 0.01 ? 0.028 * aliveFrac : 0.0001;
    n.serverGain.gain.setTargetAtTime(serverVol, now, 0.35);

    // High-altitude penthouse glass wind grows eerily clearer when alone or roof opens
    const loneliness = 1 - aliveFrac;
    const windVol = openRoof ? 0.095 : (0.025 + loneliness * 0.045);
    const windFreq = openRoof ? 520 : (210 + loneliness * 140);
    n.windGain.gain.setTargetAtTime(windVol, now, 0.25);
    n.windFilter.frequency.setTargetAtTime(windFreq, now, 0.25);

    // --- TACTICAL DIEGETIC CUES: THERMAL HEAT, DELAYED HOLD SWEET SPOT & P2 STORM ---
    const inFight = s.inCombat !== false && !pausedOrMuted;
    // 1. Heat pump warning whine (overclock > 0.68) + thermal throttle steam-vent release
    if (inFight && overclock > 0.68 && !s.throttled) {
      const heatUrgency = clamp((overclock - 0.68) / 0.32, 0, 1);
      n.heatOsc.frequency.setTargetAtTime(190 + heatUrgency * 310, now, 0.07);
      n.heatFilter.frequency.setTargetAtTime(520 + heatUrgency * 1450, now, 0.07);
      n.heatGain.gain.setTargetAtTime(0.015 + heatUrgency * 0.065, now, 0.08);
      if (overclock >= 0.86) {
        this.heatTickTimer -= dt;
        if (this.heatTickTimer <= 0) {
          this._triggerHeatTick(heatUrgency);
          this.heatTickTimer = 0.28 - heatUrgency * 0.14;
        }
      }
    } else {
      n.heatGain.gain.setTargetAtTime(0.0001, now, 0.09);
    }
    if (inFight && s.throttled && !this._wasThrottled) {
      this._triggerSteamVent();
    }
    this._wasThrottled = Boolean(s.throttled);

    // 2. Delayed Heavy charge shimmer + sweet-spot lock chime
    if (inFight && charge > 0.06) {
      const pitchMult = 1 + charge * 0.72;
      n.chargeOsc.frequency.setTargetAtTime(293.66 * pitchMult, now, 0.04);
      n.chargeOsc2.frequency.setTargetAtTime(587.33 * pitchMult, now, 0.04);
      n.chargeGain.gain.setTargetAtTime(0.025 + charge * 0.075, now, 0.05);
      const isSweet = charge >= 0.84;
      if (isSweet && !this._wasSweetSpot) {
        this._triggerSweetSpotPing();
      }
      this._wasSweetSpot = isSweet;
    } else {
      n.chargeGain.gain.setTargetAtTime(0.0001, now, 0.05);
      this._wasSweetSpot = false;
    }

    // 3. Distant Silicon Valley nocturnal storm thunder when Phase 2 skylight is open
    if (openRoof && !pausedOrMuted) {
      this.thunderTimer -= dt;
      if (this.thunderTimer <= 0) {
        this._triggerDistantThunder();
        this.thunderTimer = 14 + Math.random() * 14;
      }
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.nodes && this.ctx && this.ctx.state === 'running') {
      this.nodes.masterGain.gain.setTargetAtTime(
        this.muted ? 0.0001 : this.masterLevel,
        this.ctx.currentTime,
        0.04
      );
    }
  }

  setMasterGain(level) {
    this.masterLevel = clamp(level, 0, 1.2);
  }

  stop() {
    this.running = false;
    if (this.nodes && this.ctx && this.ctx.state === 'running') {
      this.nodes.masterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.05);
    }
  }

  resume() {
    this.running = true;
    if (!this.initialized && this.ctx && this.ctx.state === 'running' && this.dest) {
      this.init();
    }
  }

  destroy() {
    this.running = false;
    if (!this.nodes) return;
    const n = this.nodes;
    const stoppable = [
      n.chairNoise, n.wobbleLfo, n.swivelNoise, n.skidNoise,
      n.fanOscA, n.fanOscB, n.fanOscC, n.coolantNoise,
      n.windNoise, n.serverOsc, n.serverOsc2,
      n.heatOsc, n.chargeOsc, n.chargeOsc2,
    ];
    for (const src of stoppable) {
      try { src.stop(); src.disconnect(); } catch (_) {}
    }
    try { n.masterFilter.disconnect(); n.masterGain.disconnect(); } catch (_) {}
    this.nodes = null;
    this.initialized = false;
  }
}

export const continuousFoley = new ContinuousFoleyEngine();

export function attach(audioManager) {
  return continuousFoley.attach(audioManager);
}

export default continuousFoley;
