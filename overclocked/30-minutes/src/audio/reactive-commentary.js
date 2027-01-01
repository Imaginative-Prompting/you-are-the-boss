/**
 * src/audio/reactive-commentary.js
 * Reactive Soulslike Audio & Combat Drama Director for OVERCLOCKED: THE LAST ALL-HANDS.
 * Owned by Session 88 (Audio Lead). Pure Native ESM (.js), zero dependencies, zero trademarks.
 *
 * Makes the soundscape feel truly alive in response to player skill and choices:
 *  - Parry / Boss Stagger dazed tinnitus shimmer + sub-heartbeat acoustic shock
 *  - Last-Blow Finisher cinematic sub-drop + @89 finisher_drop stinger bridge
 *  - Feint-Bait & Roll-Catch dopamine harmonic sweetener
 *  - Espresso Flask ceramic-shatter + steam-hiss burst on heal interrupt
 *  - Mid-apocalypse Pause -> VoIP Corporate Hold Muzak (`hold_muzak`) bridge & snap resume
 *  - Dynamic climax music intensity scaling (low HP duels, Maren #001, Secret Bosses)
 */

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function nowMs() {
  return typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
}

export class ReactiveAudioDirector {
  constructor() {
    this.audioManager = null;
    this.eventBus = null;
    this._unsubs = [];

    this._lastFeintMs = -Infinity;
    this._feintBaitsCount = 0;
    this._rollCatchesCount = 0;
    this._healInterruptsCount = 0;
    this._prePauseMusicState = null;
    this._inHoldMuzak = false;
    this._phase = 1;
    this._empIndex = 1;
    this._bossHpRatio = 1;
    this._empHpRatio = 1;
    this._lastSweetenerMs = -Infinity;
  }

  attach(audioManager, bus = null) {
    this.detach();
    this.audioManager = audioManager || null;
    const targetBus = bus || audioManager?._eventBus || null;
    if (targetBus && typeof targetBus.on === 'function') {
      this._bindBus(targetBus);
    }
    return this;
  }

  detach() {
    for (const off of this._unsubs) {
      try { off(); } catch (_) {}
    }
    this._unsubs = [];
    this.eventBus = null;
  }

  _bindBus(bus) {
    this.eventBus = bus;
    const on = (ev, fn) => {
      const off = bus.on(ev, (p) => {
        try { fn(p || {}); } catch (_) {}
      });
      if (typeof off === 'function') this._unsubs.push(off);
    };

    on('run:started', () => {
      this._feintBaitsCount = 0;
      this._rollCatchesCount = 0;
      this._healInterruptsCount = 0;
      this._phase = 1;
      this._bossHpRatio = 1;
      this._empHpRatio = 1;
      this._inHoldMuzak = false;
      this._prePauseMusicState = null;
    });

    on('wave:started', (p) => {
      const emp = p.employee || p;
      this._empIndex = emp.index ?? ((p.waveIndex ?? 0) + 1);
      this._empHpRatio = 1;
    });

    on('boss:phase2:start', () => {
      this._phase = 2;
      this._playSubDrop(78, 22, 0.75, 0.34);
    });

    // Track feint timing so punishing a baited panic-roll rewards the player sonically!
    on('boss:attack:feint', () => {
      this._lastFeintMs = nowMs();
      this._playFeintSnap();
    });

    on('emp:dodge', (p) => {
      if (p.isPanicRoll && nowMs() - this._lastFeintMs <= 1450) {
        this._feintBaitsCount++;
        this._lastFeintMs = -Infinity;
        this._playDopamineChime(1.0);
      }
    });

    on('emp:hit', (p) => {
      if (p.isRollCatch || p.isCounter) {
        this._rollCatchesCount++;
        this._playDopamineChime(p.isCounter ? 1.15 : 1.0);
      }
    });

    // Espresso flask ceramic-shatter + steam hiss on heal interrupt!
    on('emp:heal:interrupted', (p) => {
      this._healInterruptsCount++;
      this._playFlaskShatter(p.pos);
    });

    // Visceral Soulslike Parry / Stagger dazed tinnitus & acoustic punch
    on('emp:parry', () => {
      this._playStaggerShock(0.75, 0.85);
    });

    on('boss:staggered', (p) => {
      const dur = clamp(Number(p.duration) || 1.1, 0.5, 2.2);
      this._playStaggerShock(Math.min(1.1, dur * 0.75), 1.0);
    });

    // Colossal Last-Blow Finisher bass drop + @89 finisher_drop stinger
    on('emp:dead', () => {
      this._playSubDrop(64, 24, 0.65, 0.38);
      if (this.audioManager && this.audioManager._lookupMusic?.('finisher_drop')) {
        this.audioManager.playStinger('finisher_drop', { gain: 0.78 });
      }
    });

    // Pause -> WorkLink Corporate Hold Muzak bridge!
    on('state:changed', (p) => {
      const next = String(p.next || p.state || '').toUpperCase();
      const prev = String(p.prev || '').toUpperCase();
      if (next === 'PAUSED' && (prev === 'FIGHTING' || prev === 'FIGHT' || prev === 'COMBAT' || this._isCombatMusic())) {
        if (this.audioManager?._lookupMusic?.('hold_muzak')) {
          this._prePauseMusicState = this.audioManager.currentMusicState;
          this._inHoldMuzak = true;
          this.audioManager.setMusicState('hold_muzak', { fadeSec: 0.45 });
        }
      } else if (this._inHoldMuzak && next !== 'PAUSED') {
        this._inHoldMuzak = false;
        const restore = this._prePauseMusicState;
        this._prePauseMusicState = null;
        if (restore && restore !== 'hold_muzak' && (next === 'FIGHTING' || next === 'FIGHT' || next === 'COMBAT')) {
          this.audioManager.setMusicState(restore, { fadeSec: 0.35, force: true });
        }
      }
      if (next === 'EMPLOYEE_FINISHER') {
        this._playSubDrop(58, 22, 0.7, 0.4);
      }
    });
  }

  _isCombatMusic() {
    const s = this.audioManager?.currentMusicState || '';
    return s.startsWith('p1_') || s.startsWith('p2_') || s === 'secret_duel' || s === 'kyle_speedrun';
  }

  update(dt, frameState) {
    if (!frameState || !this.audioManager || this._inHoldMuzak) return;

    const b = frameState.boss;
    const e = frameState.employee;
    if (b && b.maxHp > 0) this._bossHpRatio = clamp((b.hp ?? b.maxHp) / b.maxHp, 0, 1);
    if (e && e.maxHp > 0) this._empHpRatio = clamp((e.hp ?? e.maxHp) / e.maxHp, 0, 1);
    if (frameState.phase) this._phase = frameState.phase;

    if (!frameState.inCombat) return;

    // Dynamically escalate music intensity during tense duels (late roster, P2 low HP, or finish-line pressure)
    const rosterFactor = clamp((this._empIndex - 1) / 9, 0, 1);
    const lowBossTension = this._phase === 1
      ? clamp((0.68 - this._bossHpRatio) / 0.2, 0, 1) // swells as Boss approaches 50% Phase 2 threshold!
      : clamp((0.45 - this._bossHpRatio) / 0.4, 0, 1);
    const lowEmpTension = clamp((0.35 - this._empHpRatio) / 0.35, 0, 1);
    const heatTension = clamp((frameState.overclock ?? 0) * 0.5, 0, 0.5);

    const targetIntensity = clamp(
      rosterFactor * 0.45 + lowBossTension * 0.35 + lowEmpTension * 0.25 + heatTension * 0.15,
      0,
      1
    );

    if (Math.abs(targetIntensity - (this.audioManager.musicIntensity || 0)) > 0.03) {
      this.audioManager.setMusicIntensity(targetIntensity);
    }
  }

  // ---- Pure Procedural Web Audio Sweeteners (zero extra budget, zero leaks!) ----

  _getGraph(busKey = 'sfx') {
    const buses = this.audioManager?.getBuses?.();
    if (!buses?.ctx || !buses[busKey] || this.audioManager.muted) return null;
    return { ctx: buses.ctx, dest: buses[busKey] };
  }

  _playSubDrop(f0 = 68, f1 = 24, dur = 0.65, peakGain = 0.34) {
    const g = this._getGraph('sfx');
    if (!g) return;
    const { ctx, dest } = g;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(Math.max(20, f0), t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(18, f1), t0 + dur * 0.85);
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(peakGain, t0 + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(env);
    env.connect(dest);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
    osc.onended = () => { try { osc.disconnect(); env.disconnect(); } catch (_) {} };
  }

  _playFeintSnap() {
    const g = this._getGraph('sfx');
    if (!g) return;
    const { ctx, dest } = g;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, t0);
    osc.frequency.exponentialRampToValueAtTime(160, t0 + 0.09);
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(0.18, t0 + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.11);
    osc.connect(env);
    env.connect(dest);
    osc.start(t0);
    osc.stop(t0 + 0.13);
    osc.onended = () => { try { osc.disconnect(); env.disconnect(); } catch (_) {} };
  }

  _playDopamineChime(pitchScale = 1.0) {
    const now = nowMs();
    if (now - this._lastSweetenerMs < 240) return;
    this._lastSweetenerMs = now;
    const g = this._getGraph('ui');
    if (!g) return;
    const { ctx, dest } = g;
    const t0 = ctx.currentTime;
    const freqs = [587.33 * pitchScale, 880.0 * pitchScale];
    for (let i = 0; i < freqs.length; i++) {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      const st = t0 + i * 0.045;
      osc.frequency.setValueAtTime(freqs[i], st);
      env.gain.setValueAtTime(0.0001, st);
      env.gain.linearRampToValueAtTime(0.14 - i * 0.03, st + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, st + 0.24);
      osc.connect(env);
      env.connect(dest);
      osc.start(st);
      osc.stop(st + 0.26);
      osc.onended = () => { try { osc.disconnect(); env.disconnect(); } catch (_) {} };
    }
  }

  _playFlaskShatter(pos) {
    const g = this._getGraph('sfx');
    if (!g) return;
    const { ctx, dest } = g;
    const t0 = ctx.currentTime;
    const spatial = pos && this.audioManager?._computeSpatial ? this.audioManager._computeSpatial(pos) : { pan: 0, atten: 1 };
    let out = dest;
    if (Math.abs(spatial.pan) > 0.02 && typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.value = clamp(spatial.pan, -1, 1);
      panner.connect(dest);
      out = panner;
    }
    // 5 crisp ceramic shard pings + pressurized espresso steam burst
    const shards = [2150, 2940, 3680, 4420, 5120];
    for (let i = 0; i < shards.length; i++) {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      const st = t0 + i * 0.018;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(shards[i], st);
      osc.frequency.exponentialRampToValueAtTime(shards[i] * 0.72, st + 0.14);
      env.gain.setValueAtTime(0.0001, st);
      env.gain.linearRampToValueAtTime(0.11 * spatial.atten, st + 0.004);
      env.gain.exponentialRampToValueAtTime(0.0001, st + 0.16);
      osc.connect(env);
      env.connect(out);
      osc.start(st);
      osc.stop(st + 0.18);
      osc.onended = () => { try { osc.disconnect(); env.disconnect(); } catch (_) {} };
    }
  }

  _playStaggerShock(durSec = 0.85, intensity = 1.0) {
    const g = this._getGraph('sfx');
    if (!g) return;
    const { ctx, dest } = g;
    const t0 = ctx.currentTime;

    // 1. Subtle high-frequency dazed ringing fade (tasteful, never harsh!)
    const ring = ctx.createOscillator();
    const ringEnv = ctx.createGain();
    ring.type = 'sine';
    ring.frequency.setValueAtTime(3480, t0);
    ring.frequency.exponentialRampToValueAtTime(3260, t0 + durSec);
    ringEnv.gain.setValueAtTime(0.0001, t0);
    ringEnv.gain.linearRampToValueAtTime(0.055 * intensity, t0 + 0.03);
    ringEnv.gain.exponentialRampToValueAtTime(0.0001, t0 + durSec);
    ring.connect(ringEnv);
    ringEnv.connect(dest);
    ring.start(t0);
    ring.stop(t0 + durSec + 0.04);
    ring.onended = () => { try { ring.disconnect(); ringEnv.disconnect(); } catch (_) {} };

    // 2. Deep stunned heartbeat thump
    this._playSubDrop(74, 28, 0.42, 0.28 * intensity);

    // 3. Momentary music duck
    this.audioManager?.duckMusic?.(0.38, Math.round(durSec * 1000));
  }

  getStats() {
    return {
      feintBaitsCount: this._feintBaitsCount,
      rollCatchesCount: this._rollCatchesCount,
      healInterruptsCount: this._healInterruptsCount,
      inHoldMuzak: this._inHoldMuzak,
    };
  }
}

export const reactiveCommentary = new ReactiveAudioDirector();
export default reactiveCommentary;
