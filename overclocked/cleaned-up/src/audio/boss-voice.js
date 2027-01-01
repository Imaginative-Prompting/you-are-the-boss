/**
 * Boss Voice Director & Reactivity Engine — Jett Mercer (P1 & P2 Silicon Seraph)
 * Owned by Session 90 (@audio). Native ES Module (.js), zero external dependencies.
 *
 * Integrates seamlessly with:
 *   - @88 src/audio/audio-manager.js (auto-imported & attached via attach(audioManager))
 *   - @80 src/ui/overlays.js (word-timed subtitles via audioManager voice:play / voice:word)
 *   - @20/@22/@23 Boss 3D models & animation (real-time speech amplitude & word-pulse for jaw/visor glow)
 *   - @82-@87 Cinematics (Opening, Phase 2 Full/Fast, Finisher, Victory, Defeat)
 *   - @17/@51/@73 Replayability, WorkLink Counter-Baits, Secrets (Quinn/Hank/Kyle) & Easter Eggs
 */

import {
  BOSS_SPEAKER_META,
  BOSS_VOICE_MANIFEST,
  BOSS_VOICE_BY_ATTACK,
  BOSS_VOICE_BY_EMP,
  BOSS_VOICE_POOLS,
  getBossVoiceEntry,
  pickBossVoiceFromPool,
  getBossAttackVoiceId,
  getBossVsEmployeeVoiceId,
  loadBossWordTimings,
} from './voice-boss-manifest.js';

const CATEGORY_COOLDOWN_MS = Object.freeze({
  attack: 4400,
  hurt: 3800,
  exert: 3400,
  react: 3200,
  roll_catch: 4500,
  feint: 5500,
  parried: 4500,
  overheat: 5000,
  room: 5500,
  special: 2000,
  momentum: 8000,
  milestone: 15000,
  pause: 18000,
  idle: 16000,
  kill: 1200,
  vs_emp: 2000,
  meta: 3000,
  cinematic: 0,
});

function nowMs() {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

export class BossVoiceEngine {
  constructor({ audioManager = null, eventBus = null } = {}) {
    this.audioManager = audioManager;
    this.eventBus = eventBus;
    this._unsubs = [];
    this._pendingTimers = new Set();
    this._lastCategoryMs = new Map();
    this._lastAttackBarkId = null;
    this._phase = 1;
    this._currentEmpId = null;
    this._runNumber = 1;
    this._preloadedCore = false;
    this._roomTriggered = new Set();
    // Live fight momentum telemetry for Gabe-Newell reactivity!
    this._waveBossDamaged = false;
    this._waveBossHpRatio = 1.0;
    this._waveLowP1Played = false;
    this._waveLowP2Played = false;
    this._runKillCount = 0;
    this._stock10TPlayed = false;
    this._inFight = false;
    this._lastActionMs = nowMs();
    this._seenAttacksThisWave = new Set();
    this._smoothedLipSync = 0;
    this._lastExpression = 'keynote';
    this._waveIsUsurper = false;
    this._waveMidBanterStep = 0;
    this._recentHitTimes = [];

    if (audioManager) this.attach(audioManager);
    if (eventBus) this.bindEvents(eventBus);
  }

  /**
   * Called automatically by @88 AudioManager._wireSingleModule('bossVoice', mod).
   * Accepts either `attach(audioManager)` or `attach({ audioManager, eventBus })`.
   */
  attach(target) {
    if (!target) return this;
    if (target.audioManager || target.eventBus) {
      if (target.audioManager) this.audioManager = target.audioManager;
      if (target.eventBus) this.bindEvents(target.eventBus);
    } else {
      this.audioManager = target;
      if (target._eventBus && target._eventBus !== this.eventBus) {
        this.bindEvents(target._eventBus);
      }
    }

    // Ensure every manifest entry & alias is registered in AudioManager
    if (this.audioManager && typeof this.audioManager.registerManifest === 'function') {
      this.audioManager.registerManifest('voiceBoss', BOSS_VOICE_MANIFEST);
    }

    this.preloadCore();
    return this;
  }

  /** Preload only the 4 immediate opening clips (~180KB) so boot stays lean; rest streams lazily! */
  preloadCore() {
    if (this._preloadedCore || !this.audioManager) return;
    if (typeof fetch !== 'function') return;
    this._preloadedCore = true;

    const coreIds = [
      'boss_open_01',
      'boss_open_02',
      'boss_open_short',
      'boss_p1_01_oven',
    ];
    for (const id of coreIds) {
      const entry = getBossVoiceEntry(id);
      if (!entry || entry.ready === false) continue;
      if (typeof this.audioManager.loadBuffer === 'function') {
        this.audioManager.loadBuffer(entry.src).catch(() => {});
      }
      if (typeof this.audioManager.loadWordTimings === 'function' && entry.timingSrc) {
        this.audioManager.loadWordTimings(entry.timingSrc).catch(() => {});
      }
    }
  }

  /** Preload Phase 2 Silicon Seraph lines ahead of transformation. */
  preloadPhase2() {
    if (!this.audioManager || typeof fetch !== 'function') return;
    // Only what the change itself says; fetching all of the second form's lines at once stutters right before it.
    for (const [id, entry] of Object.entries(BOSS_VOICE_MANIFEST)) {
      if (/^boss_(p2_full|p2_fast|maren_p2$|kyle_p2_skip)/.test(id) && entry.ready !== false && !entry.aliasOf) {
        if (typeof this.audioManager.loadBuffer === 'function') {
          this.audioManager.loadBuffer(entry.src).catch(() => {});
        }
      }
    }
  }

  _canPlayCategory(cat, overrideCooldownMs = null) {
    const cd = overrideCooldownMs ?? CATEGORY_COOLDOWN_MS[cat] ?? 2500;
    if (cd <= 0) return true;
    const last = this._lastCategoryMs.get(cat) || 0;
    return nowMs() - last >= cd;
  }

  _markCategory(cat) {
    this._lastCategoryMs.set(cat, nowMs());
  }

  _schedule(delayMs, fn) {
    const id = setTimeout(() => {
      this._pendingTimers.delete(id);
      try { fn(); } catch (_) {}
    }, delayMs);
    this._pendingTimers.add(id);
    return id;
  }

  clearScheduled() {
    for (const id of this._pendingTimers) {
      clearTimeout(id);
    }
    this._pendingTimers.clear();
  }

  /**
   * Core Boss Voice playback wrapper — routes via AudioManager with automatic P2 Seraph DSP,
   * subtitle sync, speaker metadata, and priority handling.
   */
  async play(lineId, opts = {}) {
    const entry = getBossVoiceEntry(lineId);
    const resolvedId = entry?.aliasOf || lineId;
    const phase = opts.phase ?? entry?.phase ?? this._phase ?? 1;
    const mode = opts.mode || entry?.mode || (phase === 2 ? 'p2' : 'normal');
    const priority = opts.priority ?? entry?.priority ?? 45;

    const playOpts = {
      speakerId: 'jett',
      speakerName: phase === 2 ? BOSS_SPEAKER_META.p2Name : BOSS_SPEAKER_META.name,
      speakerRole: BOSS_SPEAKER_META.title,
      speakerColor: phase === 2 ? BOSS_SPEAKER_META.p2AccentColor : BOSS_SPEAKER_META.accentColor,
      phase,
      mode,
      priority,
      text: opts.text || entry?.text || '',
      ...opts,
    };

    if (this.audioManager && typeof this.audioManager.playVoice === 'function') {
      return this.audioManager.playVoice(resolvedId, playOpts);
    }

    // Fallback if AudioManager is absent (e.g. standalone unit test)
    const words = await loadBossWordTimings(resolvedId);
    const duration = entry?.duration || Math.max(1.5, playOpts.text.length / 16);
    if (this.eventBus && typeof this.eventBus.emit === 'function') {
      this.eventBus.emit('voice:play', {
        id: resolvedId,
        ...playOpts,
        words: words || [],
        duration,
        getTime: () => 0,
      });
    }
    return { skipped: false, id: resolvedId, duration, words: words || [], stop: () => {} };
  }

  /** Play a non-repeating bark from a named BOSS_VOICE_POOLS category. */
  playPool(poolName, opts = {}) {
    const cat = opts.cooldownCategory || poolName;
    if (!opts.ignoreCooldown && !this._canPlayCategory(cat, opts.cooldownMs)) {
      return Promise.resolve({ skipped: true, duration: 0, stop: () => {} });
    }
    const id = pickBossVoiceFromPool(poolName);
    if (!id) return Promise.resolve({ skipped: true, duration: 0, stop: () => {} });
    this._markCategory(cat);
    return this.play(id, opts);
  }

  /** Play signature attack bark for any P1/P2 attack with anti-spam cooldown & variant rotation. */
  playAttackBark(attackId, phase = this._phase, opts = {}) {
    if (!opts.ignoreCooldown && !this._canPlayCategory('attack', opts.cooldownMs)) {
      return Promise.resolve({ skipped: true, duration: 0, stop: () => {} });
    }
    const id = getBossAttackVoiceId(attackId, phase);
    if (!id) return Promise.resolve({ skipped: true, duration: 0, stop: () => {} });

    // Avoid repeating identical bark twice in a row if variants exist
    let chosen = id;
    const entry = getBossVoiceEntry(id);
    if (entry?.attackId && BOSS_VOICE_BY_ATTACK[entry.attackId]?.length > 1) {
      const variants = BOSS_VOICE_BY_ATTACK[entry.attackId].filter((v) => v !== this._lastAttackBarkId);
      if (variants.length > 0) {
        chosen = variants[Math.floor(Math.random() * variants.length)];
      }
    }
    this._lastAttackBarkId = chosen;
    this._markCategory('attack');
    return this.play(chosen, { phase, ...opts });
  }

  // ---- Directed Cinematic & High-Level Helpers ----

  playOpening(part = 1, opts = {}) {
    const id = part === 'short' ? 'boss_open_short' : part === 2 ? 'boss_open_02' : 'boss_open_01';
    return this.play(id, { priority: 100, interrupt: true, ...opts });
  }

  playPhase2(firstTime = true, opts = {}) {
    this._phase = 2;
    this.preloadPhase2();
    const empId = opts.empId || this._currentEmpId;
    if (empId === 'emp_13') {
      return this.play('boss_kyle_p2_skip', { phase: 2, priority: 100, interrupt: true, ...opts });
    }
    if (empId === 'emp_10') {
      return this.play('boss_maren_p2', { phase: 2, priority: 100, interrupt: true, ...opts });
    }
    if (firstTime) {
      const part = opts.part === 2 ? 'boss_p2_full_02' : 'boss_p2_full_01';
      return this.play(part, { phase: opts.part === 2 ? 2 : 1, priority: 100, interrupt: true, ...opts });
    }
    return this.playPool('p2_fast', { phase: 2, priority: 95, ignoreCooldown: true, interrupt: true, ...opts });
  }

  playVsEmployee(empIdOrIndex, opts = {}) {
    if (opts.isUsurper) {
      return this.play('boss_run_usurper', { priority: 75, ...opts });
    }
    const id = getBossVsEmployeeVoiceId(empIdOrIndex);
    if (id === 'boss_vs_emp_10' && (opts.isRev1 || this._runNumber === 8)) {
      this._markCategory('vs_emp');
      return this.play('boss_maren_rev1_intro', { priority: 76, ...opts });
    }
    if (id === 'boss_vs_emp_13' && opts.kyleMode === 'smoke_test') {
      this._markCategory('vs_emp');
      return this.play('boss_kyle_smoke_test', { priority: 76, ...opts });
    }
    if (!id) return Promise.resolve({ skipped: true, duration: 0, stop: () => {} });
    this._markCategory('vs_emp');
    return this.play(id, { priority: 58, ...opts });
  }

  playKill(phase = this._phase, opts = {}) {
    const pool = phase === 2 && Math.random() < 0.55 ? 'kill_p2' : 'kill';
    return this.playPool(pool, { phase, priority: 66, cooldownCategory: 'kill', ...opts });
  }

  playHurt(phase = this._phase, opts = {}) {
    const pool = phase === 2 ? 'hurt_p2' : 'hurt';
    return this.playPool(pool, { phase, priority: 36, cooldownCategory: 'hurt', ...opts });
  }

  playVictory(opts = {}) {
    const id = opts.run10 || opts.kyle ? 'boss_victory_run10' : opts.part === 2 ? 'boss_victory_02' : 'boss_victory_01';
    return this.play(id, { priority: 100, interrupt: true, ...opts });
  }

  playDefeat(phase = this._phase, opts = {}) {
    const empId = opts.empId || this._currentEmpId;
    if (empId === 'emp_10') {
      return this.play('boss_maren_defeat', { phase, priority: 96, interrupt: true, ...opts });
    }
    if (empId === 'emp_13') {
      return this.play('boss_kyle_defeat', { phase, priority: 96, interrupt: true, ...opts });
    }
    if (phase === 2) {
      return this.play('boss_defeat_p2', { phase: 2, priority: 96, interrupt: true, ...opts });
    }
    return this.playPool('defeat', { priority: 96, ignoreCooldown: true, interrupt: true, ...opts });
  }

  /** Helper returning the best Run 1-10 opening voice line ID for @83 scene-opening.js. */
  getRunOpeningVoiceId(runNumber = this._runNumber) {
    const map = {
      2: 'boss_run_02',
      3: 'boss_rant_run3',
      4: 'boss_run_04',
      5: 'boss_run_05',
      6: 'boss_rant_run6',
      7: 'boss_run_07',
      8: 'boss_rant_run8',
      9: 'boss_run_09',
      10: 'boss_rant_run10',
    };
    return map[Number(runNumber)] || 'boss_open_01';
  }

  /**
   * Stop any active Boss voice line and clear all queued reaction/comeback timers.
   * Called by AudioManager when skipping cinematics or resetting combat.
   */
  stop(reason = 'stopped') {
    this.clearScheduled();
    const cur = this.audioManager?._currentVoice;
    if (cur && cur.speakerId === 'jett' && typeof this.audioManager.stopVoice === 'function') {
      this.audioManager.stopVoice(reason);
    }
  }

  /**
   * Per-frame update: smooths syllable-accurate lip-sync energy, updates facial expression hint,
   * and fires dry idle-runway taunts if the player sits idle in combat/practice.
   */
  update(dt = 0.016, frameState = null) {
    if (frameState?.boss?.phase) {
      this._phase = frameState.boss.phase;
    }
    const state = this.getSpeechState();
    const targetLip = state.speaking ? state.lipSync : 0;
    const rate = targetLip > this._smoothedLipSync ? 26 : 16;
    const alpha = Math.min(1, Math.max(0, dt * rate));
    this._smoothedLipSync += (targetLip - this._smoothedLipSync) * alpha;

    // Idle runway taunt if player stands still in live combat/practice >14s without acting
    if (this._inFight && !this.audioManager?.paused && !this.audioManager?._currentVoice) {
      if (nowMs() - this._lastActionMs > 14500 && this._canPlayCategory('idle')) {
        this._lastActionMs = nowMs();
        this.playPool('idle', { phase: this._phase, priority: 32, cooldownCategory: 'idle' });
      }
    }
  }

  /**
   * Real-time vocal state for @20/@22/@23 jaw animation, glasses glint & P2 halo/visor pulse.
   * Blends live AnalyserNode RMS with syllable-accurate .json word-timing phoneme curves so
   * Jett's 3D jaw lip-syncs crisply in both live audio AND muted/headless preview captures!
   */
  getSpeechState() {
    const am = this.audioManager;
    const cur = am?._currentVoice || null;
    const isBossSpeaking = Boolean(cur && cur.speakerId === 'jett');
    const rawAmp = isBossSpeaking && typeof am.getVoiceAmplitude === 'function'
      ? am.getVoiceAmplitude()
      : 0;

    let currentWord = '';
    let wordIndex = -1;
    let wordPulse = 0;
    const currentTime = isBossSpeaking && typeof cur.getTime === 'function' ? cur.getTime() : 0;
    if (isBossSpeaking && Array.isArray(cur.words) && cur.words.length > 0) {
      for (let i = 0; i < cur.words.length; i++) {
        const w = cur.words[i];
        if (currentTime >= w.start && currentTime <= w.end) {
          currentWord = w.word || '';
          wordIndex = i;
          const span = Math.max(0.04, w.end - w.start);
          const u = (currentTime - w.start) / span;
          // Natural multi-syllable vowel mouth opening curve
          const syllables = Math.max(1, Math.min(4, Math.round(currentWord.replace(/[^a-z]/gi, '').length / 3.2)));
          const env = Math.sin(u * Math.PI);
          const syllMod = 0.62 + 0.38 * Math.abs(Math.sin(u * Math.PI * syllables));
          const emphasis = /[!?]/.test(currentWord) ? 1.18 : 1.0;
          wordPulse = Math.min(1, env * syllMod * emphasis * 0.92);
          break;
        }
      }
    }

    const lipSync = isBossSpeaking
      ? Math.min(1, rawAmp > 0.04 ? rawAmp * 0.65 + wordPulse * 0.55 : wordPulse)
      : 0;

    const entry = isBossSpeaking ? getBossVoiceEntry(cur.id) : null;
    const expression = this._resolveExpression(entry, isBossSpeaking);
    if (isBossSpeaking) this._lastExpression = expression;

    return {
      speaking: isBossSpeaking,
      lineId: isBossSpeaking ? cur.id : null,
      phase: isBossSpeaking ? (cur.mode === 'p2' ? 2 : 1) : this._phase,
      amplitude: rawAmp,
      lipSync,
      smoothedLipSync: this._smoothedLipSync,
      expression,
      currentWord,
      wordIndex,
      currentTime,
      duration: isBossSpeaking ? cur.duration : 0,
    };
  }

  _resolveExpression(entry, isSpeaking) {
    if (!isSpeaking || !entry) return this._phase === 2 ? 'overclock' : 'focused';
    if (entry.phase === 2) return 'overclock';
    switch (entry.category) {
      case 'opening':
      case 'practice':
      case 'pause':
        return 'keynote';
      case 'kill':
      case 'victory':
      case 'react':
      case 'special':
      case 'milestone':
      case 'vs_emp':
      case 'meta':
        return 'smug';
      case 'hurt':
      case 'defeat':
      case 'room':
        return 'shock';
      case 'attack':
      case 'attack_p1':
      case 'grab':
      case 'ultimate':
      case 'exert':
        return 'angry';
      default:
        return 'keynote';
    }
  }

  getTalkingAmplitude() {
    const s = this.getSpeechState();
    return Math.max(s.amplitude, s.lipSync);
  }

  // ---- Deep Gameplay & Replayability EventBus Wiring ----

  bindEvents(bus) {
    this.detachEvents();
    if (!bus || typeof bus.on !== 'function') return;
    this.eventBus = bus;

    const sub = (ev, fn) => {
      const unsub = bus.on(ev, (payload) => {
        try { fn(payload || {}); } catch (_) {}
      });
      if (typeof unsub === 'function') this._unsubs.push(unsub);
    };

    // Track current employee & phase; deliver Jett's comeback after employee's elevator intro
    sub('wave:started', (p) => {
      this.clearScheduled();
      const emp = p.employee || p;
      const empId = emp.id || (emp.index ? `emp_${String(emp.index).padStart(2, '0')}` : null);
      this._currentEmpId = empId;
      this._phase = 1;
      this._waveBossDamaged = false;
      this._waveBossHpRatio = 1.0;
      this._waveLowP1Played = false;
      this._waveLowP2Played = false;
      this._waveMidBanterStep = 0;
      this._recentHitTimes = [];
      this._seenAttacksThisWave.clear();
      this._inFight = true;
      this._lastActionMs = nowMs();
      const isUsurper = Boolean(emp.isUsurper || p.isUsurper);
      this._waveIsUsurper = isUsurper;
      // Let employee finish their entrance line (~3.4s) before Jett fires his dry comeback
      this._schedule(3400, () => {
        if (this._currentEmpId === empId) {
          this.playVsEmployee(empId || emp.index, {
            isUsurper,
            isRev1: Boolean(emp.isRev1),
            kyleMode: emp.kyleMode,
            priority: 54,
          });
        }
      });
    });

    // Kill confirmation right after employee defeat gasp (~1.75s) — recognizes Maren, Kyle, Quinn, Hank, Usurper, flawless & close calls!
    sub('emp:dead', () => {
      const pPhase = this._phase;
      const empId = this._currentEmpId;
      const wasUsurper = this._waveIsUsurper;
      const wasFlawless = !this._waveBossDamaged;
      const wasCloseCall = this._waveBossHpRatio > 0 && this._waveBossHpRatio <= 0.18;
      this._runKillCount += 1;
      const killNum = this._runKillCount;
      this._inFight = false;
      this._schedule(1750, () => {
        if (empId === 'emp_10') {
          this.play('boss_maren_kill', { phase: pPhase, priority: 88 });
        } else if (empId === 'emp_13') {
          this.play('boss_kyle_kill', { phase: pPhase, priority: 88 });
        } else if (empId === 'emp_11') {
          this.play('boss_quinn_kill', { phase: pPhase, priority: 82 });
        } else if (empId === 'emp_12') {
          this.play('boss_hank_kill', { phase: pPhase, priority: 82 });
        } else if (wasUsurper) {
          this.play('boss_usurper_kill', { phase: pPhase, priority: 84 });
        } else if (wasFlawless && Math.random() < 0.75) {
          this.play('boss_flawless_kill', { phase: pPhase, priority: 72 });
        } else if (wasCloseCall) {
          this.play('boss_close_call', { phase: pPhase, priority: 72 });
        } else if (killNum === 5) {
          this.play('boss_streak_01', { phase: pPhase, priority: 70 });
        } else {
          this.playKill(pPhase, { priority: 64 });
        }
      });
    });

    // Core Boss Combat Barks (delegated here by AudioManager when bossVoice is attached!)
    sub('boss:attack:windup', (p) => {
      this._lastActionMs = nowMs();
      const key = p.voiceKey || p.attackId || p.id;
      if (!key) return;
      const phase = p.phase || this._phase || 1;
      const firstThisWave = !this._seenAttacksThisWave.has(key);
      // Always showcase a newly used attack once per wave; otherwise ~50% chance within cooldown!
      if (firstThisWave || Math.random() < 0.50) {
        this._seenAttacksThisWave.add(key);
        this.playAttackBark(key, phase, { priority: firstThisWave ? 50 : 45 });
      }
    });
    sub('boss:grab:slam', () => {
      this._lastActionMs = nowMs();
      if (this._phase === 2) {
        this.play('boss_p2_06_reorg_alt', { phase: 2, priority: 68, interrupt: true });
      } else {
        this.playPool('grab_hit', { phase: 1, priority: 68, ignoreCooldown: true, interrupt: true });
      }
    });
    sub('boss:staggered', () => {
      this._lastActionMs = nowMs();
      if (this._phase === 2) {
        this.play('boss_hurt_p2_01', { phase: 2, priority: 50 });
      } else {
        this.play('boss_react_stagger_01', { phase: 1, priority: 48 });
      }
    });
    sub('emp:block', (p) => {
      if (p.guardBroken) {
        this.playPool('react_guard', { phase: this._phase, priority: 52, cooldownCategory: 'react' });
      }
    });
    sub('emp:exhausted', () => {
      if (Math.random() < 0.62) {
        this._schedule(650, () => {
          this.playPool('react_exhaust', { phase: this._phase, priority: 46, cooldownCategory: 'react' });
        });
      }
    });
    sub('emp:heal:start', () => {
      if (Math.random() < 0.65) {
        this.playPool('react_heal', { phase: this._phase, priority: 50, cooldownCategory: 'react' });
      }
    });

    // Track Boss damage, Phase 2 preloading, P1 55% foreshadow & P2 22% panic!
    sub('boss:hit', (p) => {
      if ((p.damage || 0) > 0) this._waveBossDamaged = true;
      this._lastActionMs = nowMs();
      const dmg = p.damage || 0;
      if (this._phase === 2 && this._currentEmpId === 'emp_10' && dmg >= 50 && this._canPlayCategory('special')) {
        this._markCategory('special');
        this.play('boss_maren_p2_hurt', { phase: 2, priority: 66 });
      } else if (this._phase === 2 && dmg >= 45 && Math.random() < 0.45) {
        this.playHurt(2, { priority: 38 });
      } else if (this._phase === 1 && dmg >= 42 && Math.random() < 0.50) {
        this.playHurt(1, { priority: 36 });
      }
    });
    sub('boss:hp:changed', (p) => {
      if (p.hp != null && p.maxHp) {
        const ratio = p.hp / p.maxHp;
        this._waveBossHpRatio = ratio;
        if (ratio <= 0.65) this.preloadPhase2();
        if (this._phase === 1 && ratio <= 0.58 && ratio > 0.50 && !this._waveLowP1Played) {
          this._waveLowP1Played = true;
          if (this._canPlayCategory('momentum')) {
            this._markCategory('momentum');
            this.play('boss_low_hp_p1', { phase: 1, priority: 62 });
          }
        } else if (this._phase === 2 && ratio <= 0.22 && ratio > 0.01 && !this._waveLowP2Played) {
          this._waveLowP2Played = true;
          this.playPool('low_hp_p2', { phase: 2, priority: 64, cooldownCategory: 'momentum' });
        }
      }
    });
    sub('boss:phase2:start', () => {
      this._phase = 2;
      this.preloadPhase2(); // the scene speaks its own line
    });

    // Combat feel: Feint teases, Roll-Catch dopamine, Multi-Hit streaks, Maren/Kyle/Quinn/Hank mid-fight banter, Parried shock & Heat Overheat stagger!
    sub('boss:attack:feint', () => {
      this._lastActionMs = nowMs();
      if (Math.random() < 0.65) {
        this.playPool('feint', { phase: this._phase, priority: 48, cooldownCategory: 'feint' });
      }
    });
    sub('emp:hit', (p) => {
      const t = nowMs();
      this._lastActionMs = t;
      this._recentHitTimes = this._recentHitTimes.filter((ts) => t - ts < 3800);
      this._recentHitTimes.push(t);

      // Maren / Kyle / Quinn / Hank signature mid-fight dialogue moments!
      const empId = this._currentEmpId;
      if (empId === 'emp_10' && this._waveMidBanterStep < 3 && this._canPlayCategory('special', 7500)) {
        this._waveMidBanterStep++;
        this._markCategory('special');
        if (this._phase === 2) {
          const line = this._waveMidBanterStep >= 3 ? 'boss_maren_p2_clash_03' : null;
          if (line) this.play(line, { phase: 2, priority: 74 });
          else this.playPool('maren_p2_clash', { phase: 2, priority: 72, ignoreCooldown: true });
          return;
        }
        this.playPool('maren_mid', { phase: 1, priority: 68, ignoreCooldown: true });
        return;
      }
      if (empId === 'emp_13' && this._waveMidBanterStep < 3 && this._canPlayCategory('special', 7500)) {
        this._waveMidBanterStep++;
        this._markCategory('special');
        if (this._phase === 2) {
          this.play('boss_kyle_p2_roast', { phase: 2, priority: 72 });
        } else {
          this.playPool('kyle_mid', { phase: 1, priority: 68, ignoreCooldown: true });
        }
        return;
      }
      if (empId === 'emp_11' && this._waveMidBanterStep === 0 && this._canPlayCategory('special', 7000)) {
        this._waveMidBanterStep = 1;
        this._markCategory('special');
        this.play('boss_quinn_mid_01', { phase: this._phase, priority: 66 });
        return;
      }
      if (empId === 'emp_12' && this._waveMidBanterStep === 0 && this._canPlayCategory('special', 7000)) {
        this._waveMidBanterStep = 1;
        this._markCategory('special');
        this.play('boss_hank_mid_01', { phase: this._phase, priority: 66 });
        return;
      }

      if (p.isRollCatch && Math.random() < 0.72) {
        this.playPool('roll_catch', { phase: this._phase, priority: 58, cooldownCategory: 'roll_catch' });
      } else if (this._recentHitTimes.length >= 3 && this._canPlayCategory('momentum')) {
        this._recentHitTimes = [];
        this.playPool('multi_hit', { phase: this._phase, priority: 58, cooldownCategory: 'momentum' });
      }
    });
    const onSynergy = () => {
      if (this._canPlayCategory('special', 4500)) {
        this._markCategory('special');
        this.playPool('synergy', { phase: this._phase, priority: 64, ignoreCooldown: true });
      }
    };
    sub('combat:synergy', onSynergy);
    sub('synergy:trigger', onSynergy);
    sub('worklink:mute_all', () => this.play('boss_worklink_mute_all', { priority: 64 }));
    sub('boss:mute_all', () => this.play('boss_worklink_mute_all', { priority: 64 }));
    sub('run:usurper_defeated', () => this.play('boss_usurper_kill', { priority: 84 }));
    sub('emp:parry', () => {
      this.playPool('parried', { phase: this._phase, priority: 56, cooldownCategory: 'parried' });
    });
    const onOverheat = () => {
      this.playPool('overheat', { phase: this._phase, priority: 54, cooldownCategory: 'overheat' });
    };
    sub('boss:overheat', onOverheat);
    sub('boss:thermal_throttle', onOverheat);
    sub('boss:heat', (p) => {
      if (p.throttled || (p.heat != null && p.heat >= 100)) onOverheat();
    });

    // Boss defeated gasp before employee Chair-Takeover speech
    sub('boss:dead', () => {
      this._inFight = false;
      this.clearScheduled();
      // The losing scene brings his last words itself; only without a scene are they said here.
      const phase = this._phase;
      this._schedule(1200, () => {
        if (!this.audioManager?._voiceClaim) this.playDefeat(phase, { priority: 92 });
      });
    });

    // Gabe Newell Reactivity: WorkLink Counter-Baits, OOD Shifts & Fake-Heal Bluffs!
    sub('combat:counter_bait', () => {
      if (this._canPlayCategory('special')) {
        this._markCategory('special');
        this.play('boss_counter_bait', { priority: 68 });
      }
    });
    sub('worklink_feinted', () => {
      if (this._canPlayCategory('special')) {
        this._markCategory('special');
        this.play('boss_counter_bait', { priority: 68 });
      }
    });
    sub('combat:ood_hit', () => {
      if (this._canPlayCategory('special')) {
        this._markCategory('special');
        this.play('boss_ood_hit', { priority: 68 });
      }
    });
    sub('combat:fake_heal_punished', () => {
      if (this._canPlayCategory('special')) {
        this._markCategory('special');
        if (this._currentEmpId === 'emp_10') {
          this.play('boss_maren_fake_heal', { priority: 70 });
        } else {
          this.play('boss_fake_heal_punish', { priority: 68 });
        }
      }
    });
    sub('worklink:learn_callout', () => {
      if (Math.random() < 0.45) {
        this.playPool('react_learn', { priority: 48, cooldownCategory: 'react' });
      }
    });

    // Secret Boss Signature Moments (Quinn Tether Apply/Snap, Hank Floor Polish, Kyle Bow & Helmet Pop)
    sub('emp:tether_apply', () => {
      if (this._canPlayCategory('special')) {
        this._markCategory('special');
        this.play('boss_quinn_tethered', { priority: 70 });
      }
    });
    sub('emp:tether_break', () => {
      this.play('boss_quinn_unchained', { priority: 74 });
    });
    sub('hazard:clear', (p) => {
      if (String(p.source || '').includes('hank') && this._canPlayCategory('special')) {
        this._markCategory('special');
        this.play('boss_hank_polish', { priority: 68 });
      }
    });
    sub('kyle:bow:honored', () => {
      this.play('boss_kyle_bow_honor', { priority: 72 });
    });
    sub('kyle:bow:interrupted', () => {
      this.play('boss_kyle_bow_rude', { priority: 72 });
    });
    sub('emp:helmet_pop', () => {
      this.play('boss_kyle_box_pop', { priority: 74 });
    });

    // Stock Valuation $10T Milestone, Achievements & Corporate Hold-Music Pause Easter Egg!
    sub('stock:milestone', (p) => {
      if (!this._stock10TPlayed && ((p.valuation || 0) >= 10 || String(p.id || '').includes('10'))) {
        this._stock10TPlayed = true;
        this.play('boss_stock_10t', { priority: 74 });
      }
    });
    sub('meta:achievement', () => {
      if (this._canPlayCategory('milestone')) {
        this._markCategory('milestone');
        this._schedule(900, () => {
          if (!this.audioManager?._currentVoice) {
            this.play('boss_achievement_01', { priority: 42 });
          }
        });
      }
    });
    sub('state:changed', (p) => {
      const next = String(p.next || p.state || '').toUpperCase();
      if (next === 'PAUSED' && this._inFight && this._canPlayCategory('pause')) {
        // Partner with @89's VoIP WorkLink Corporate Hold Music Easter Egg!
        this._markCategory('pause');
        this._schedule(1200, () => {
          if (this.audioManager?.paused) {
            this.playPool('pause_hold', { mode: 'worklink', priority: 55, cooldownCategory: 'pause', ignoreCooldown: true });
          }
        });
      }
    });

    // Arena Destruction & Interactive Easter Eggs (Kitchen Digital Twin, Jacket Vault Swap, Chandelier, Exec Desk)
    sub('arena:easter_egg_triggered', (p) => {
      const id = String(p.id || '').toLowerCase();
      if (id === 'jacket_vault_swap') {
        this.play('boss_jacket_swap', { priority: 72 });
      } else if (id === 'chandelier_drop') {
        this.play('boss_chandelier_drop', { priority: 68 });
      } else if (id === 'kitchen_oven_detonate' && !this._roomTriggered.has('oven')) {
        this._roomTriggered.add('oven');
        this.playPool('room_oven', { priority: 64, cooldownCategory: 'room' });
      }
    });
    sub('arena:prop:destroyed', (p) => {
      const tag = `${p.propId || ''} ${p.zoneId || ''} ${p.interactiveTrigger || ''}`.toLowerCase();
      if (tag.includes('oven') || tag.includes('kitchen')) {
        if (!this._roomTriggered.has('oven')) {
          this._roomTriggered.add('oven');
          this.playPool('room_oven', { priority: 62, cooldownCategory: 'room' });
        }
      } else if (tag.includes('jacket') || tag.includes('vault')) {
        if (!this._roomTriggered.has('jackets')) {
          this._roomTriggered.add('jackets');
          this.playPool('room_jackets', { priority: 64, cooldownCategory: 'room' });
        }
      } else if (tag.includes('desk') || tag.includes('exec')) {
        if (!this._roomTriggered.has('desk')) {
          this._roomTriggered.add('desk');
          this.playPool('room_desk', { priority: 58, cooldownCategory: 'room' });
        }
      }
    });

    // Full Run 2-10 Escalation & Practice Mode hooks!
    sub('run:started', (p) => {
      this._roomTriggered.clear();
      this._phase = 1;
      this._runKillCount = 0;
      this._stock10TPlayed = false;
      const runNum = Number(p.runNumber ?? p.runCount ?? 1);
      this._runNumber = runNum;
      if (p.practice || p.mode === 'PRACTICE') {
        const line = p.startPhase === 2 ? 'boss_practice_p2' : 'boss_practice_01';
        this._schedule(900, () => this.play(line, { phase: p.startPhase === 2 ? 2 : 1, priority: 60 }));
        return;
      }
      const runMap = {
        2: 'boss_run_02',
        3: 'boss_rant_run3',
        4: 'boss_run_04',
        5: 'boss_run_05',
        6: 'boss_rant_run6',
        7: 'boss_run_07',
        8: 'boss_rant_run8',
        9: 'boss_run_09',
        10: 'boss_rant_run10',
      };
      const runLine = runMap[runNum];
      if (runLine) {
        this._schedule(1400, () => this.play(runLine, { priority: 62 }));
      }
    });
  }

  detachEvents() {
    this.clearScheduled();
    for (const unsub of this._unsubs) {
      try { unsub(); } catch (_) {}
    }
    this._unsubs = [];
    this.eventBus = null;
  }

  dispose() {
    this.detachEvents();
    this.audioManager = null;
  }
}

export const bossVoice = new BossVoiceEngine();

export {
  BOSS_SPEAKER_META,
  BOSS_VOICE_MANIFEST,
  BOSS_VOICE_BY_ATTACK,
  BOSS_VOICE_BY_EMP,
  BOSS_VOICE_POOLS,
  getBossVoiceEntry,
  pickBossVoiceFromPool,
  getBossAttackVoiceId,
  getBossVsEmployeeVoiceId,
  loadBossWordTimings,
};

export default bossVoice;
