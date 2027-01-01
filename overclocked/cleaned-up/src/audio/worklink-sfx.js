/**
 * OVERCLOCKED: THE LAST ALL-HANDS — 100% Original WorkLink Meeting & UI SFX Engine
 * Owned by Session 93 (@audio). Native ES Module (.js), zero build step, zero external deps.
 *
 * STRICT ORIGINALITY: ZERO third-party meeting app audio assets, melodies, or intervals!
 * Built around Verdant Silicon's original "Emerald Prism" crystalline marimba/glass-bell sonic
 * identity (D Lydian / Maj9 voicings), hybridizing our original generated MP3s with ultra-crisp
 * Web Audio harmonic layers.
 *
 * Listens automatically to WorkLink, cinematic, meta-progression, and UI events:
 *  - Call join / layoff broadcast start
 *  - Participant tile going dark (with poignant extra-sparse silence cue on the final employee:
 *    "You're the only one here.")
 *  - Subtle combat-safe WorkLink chat pings & unmistakable AI Call-Learning alert chimes
 *  - Phase 2 WorkLink tile panic flurry & Phase title reveal boom
 *  - Defeat Chair-Takeover pneumatic hiss + mic-tap
 *  - Secret Boss ("URGENT: 1:1 SYNC") warped calendar chime & Achievement arpeggio
 */

import { WORLD_SFX_MANIFEST, resolveWorldSfxId, playWorldSynthLayer } from './sfx-world-manifest.js';

export class WorkLinkSfxEngine {
  constructor() {
    this._audioManager = null;
    this._unsubs = [];
    this._timers = new Set();
    this._remainingParticipants = 10;
    this._lastChatMs = -10000;
    this._domClickHandler = null;
  }

  /**
   * Attach to AudioManager and optional EventBus.
   * Also attaches a zero-overhead delegated browser click listener for WorkLink toolbar buttons
   * ([data-wl-btn]) so every WorkLink button (Raise Hand, Mic, Cam, Chat, Leave) has tactile audio!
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
    this._bindWorkLinkToolbarDom();
    return this;
  }

  _bindWorkLinkToolbarDom() {
    if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') return;
    this._domClickHandler = (ev) => {
      try {
        const target = ev?.target;
        const btn = target && typeof target.closest === 'function' ? target.closest('[data-wl-btn]') : null;
        if (!btn) return;
        const kind = String(btn.getAttribute('data-wl-btn') || '').toLowerCase();
        if (kind === 'raise') this.playHandRaise();
        else if (kind === 'mic' || kind === 'cam') this.playMuteToggle(btn.dataset?.active !== 'true');
        else if (kind === 'chat') this.playChatPing();
        else if (kind === 'leave') this.playTileLeave(false);
        else this.playClick();
      } catch { /* noop */ }
    };
    document.addEventListener('click', this._domClickHandler, { passive: true });
  }

  /**
   * Unified dispatcher called by AudioManager.playWorkLinkSfx(type, opts).
   * @param {string} type
   * @param {any} [opts]
   */
  play(type, opts = {}) {
    const key = String(type || '').trim().toLowerCase().replace(/-/g, '_').replace(/^ui_/, '').replace(/^worklink_/, '');
    switch (key) {
      case 'call_join':
      case 'join':
        this.playCallJoin();
        return true;
      case 'tile_leave':
      case 'leave':
      case 'tile_dark':
        this.playTileLeave(Boolean(opts.isLastEmployee));
        return true;
      case 'chat_ping':
      case 'chat':
        this.playChatPing();
        return true;
      case 'learning_alert':
      case 'learning':
      case 'learn':
        this.playLearningAlert();
        return true;
      case 'hand_raise':
      case 'hand':
        this.playHandRaise();
        return true;
      case 'mute_toggle':
      case 'mute':
        this.playMuteToggle(opts.muted !== false);
        return true;
      case 'hover':
      case 'menu_hover':
        this.playHover();
        return true;
      case 'click':
      case 'select':
      case 'menu_click':
        // menus.js passes { gain: 0.35 } with 'ui_click' for hover — route delicately to ui_hover!
        if (typeof opts.gain === 'number' && opts.gain <= 0.45) {
          this.playHover();
        } else {
          this.playClick();
        }
        return true;
      case 'back':
      case 'menu_back':
        this.playBack();
        return true;
      case 'phase_banner':
        this.playPhaseBanner();
        return true;
      case 'achievement':
        this.playAchievement();
        return true;
      case 'secret_calendar':
      case 'secret_trigger':
      case 'secret':
        this.playSecretTrigger();
        return true;
      case 'call_glitch_panic':
      case 'panic':
        this.playCallPanic();
        return true;
      case 'chair_takeover':
        this.playChairTakeover();
        return true;
      case 'broadcast_start':
      case 'broadcast':
        this.playBroadcastStart();
        return true;
      case 'mute_all':
        this.playMuteAll();
        return true;
      case 'slide_flash':
        this.playSlideFlash();
        return true;
      case 'rec_on':
        this.playRecToggle(true);
        return true;
      case 'rec_off':
        this.playRecToggle(false);
        return true;
      case 'you_are_alone':
      case 'alone':
        this.playYouAreAlone();
        return true;
      default: {
        const resolved = resolveWorldSfxId(type) || resolveWorldSfxId(`ui_${key}`);
        if (resolved) {
          this._trigger(resolved, opts);
          return true;
        }
        return false;
      }
    }
  }

  detach() {
    for (const off of this._unsubs) {
      try { off(); } catch { /* noop */ }
    }
    this._unsubs = [];
    for (const t of this._timers) clearTimeout(t);
    this._timers.clear();
    if (this._domClickHandler && typeof document !== 'undefined' && typeof document.removeEventListener === 'function') {
      try { document.removeEventListener('click', this._domClickHandler); } catch { /* noop */ }
      this._domClickHandler = null;
    }
  }

  _schedule(ms, fn) {
    const id = setTimeout(() => {
      this._timers.delete(id);
      try { fn(); } catch { /* noop */ }
    }, ms);
    this._timers.add(id);
    return id;
  }

  _bindBus(bus) {
    const on = (ev, fn) => {
      const off = bus.on(ev, fn);
      if (typeof off === 'function') this._unsubs.push(off);
    };

    on('run:started', (ev) => {
      const count = Array.isArray(ev?.rosterIds) ? ev.rosterIds.length : 10;
      this._remainingParticipants = count;
      this.playBroadcastStart();
    });

    on('worklink:tile', (ev) => {
      const st = String(ev?.status || '').toLowerCase();
      if (st === 'defeated' || st === 'offline' || st === 'dark') {
        this._remainingParticipants = Math.max(0, this._remainingParticipants - 1);
        this.playTileLeave(this._remainingParticipants <= 0);
      } else if (st === 'shocked' || st === 'panic') {
        this.playCallPanic();
      } else if (st === 'hand_raised') {
        this.playHandRaise();
      } else if (st === 'joined') {
        this.playCallJoin();
      }
    });

    on('worklink:chat', (ev) => {
      if (ev?.tag === 'learning' || ev?.isLearning) {
        this.playLearningAlert();
      } else {
        this.playChatPing();
      }
    });

    on('worklink:learning', () => {
      this.playLearningAlert();
    });

    on('boss:phase2:start', () => {
      this.playPhaseBanner();
      this._schedule(480, () => this.playCallPanic());
    });

    on('meta:achievement', () => {
      this.playAchievement();
    });

    on('meta:secret', () => {
      this.playSecretTrigger();
    });

    on('cinematic:start', (ev) => {
      const id = String(ev?.sceneId || '').toLowerCase();
      if (id.includes('opening')) {
        this.playBroadcastStart();
      } else if (id.includes('defeat') || id.includes('takeover')) {
        this.playChairTakeover();
      } else if (id.includes('victory')) {
        this._schedule(900, () => this.playYouAreAlone());
      }
    });

    on('run:ended', (ev) => {
      if (ev?.victory) {
        this._schedule(1100, () => this.playYouAreAlone());
      } else {
        this._schedule(320, () => this.playChairTakeover());
      }
    });
  }

  _trigger(id, opts = {}) {
    const am = this._audioManager;
    const entry = WORLD_SFX_MANIFEST[id];
    const baseGain = entry?.gain ?? 0.78;
    const gainScale = opts.gain != null ? Math.max(0.15, Math.min(1.6, opts.gain / Math.max(0.1, baseGain))) : 1.0;
    let routedToManager = false;
    let hasSample = false;

    if (am && typeof am.playSfx === 'function') {
      try {
        hasSample = Boolean(entry?.src && am._bufferCache?.has(entry.src));
        const res = am.playSfx(id, {
          gain: gainScale,
          pitch: opts.pitch ?? 1.0,
          bus: 'ui',
        });
        if (res === 'skipped') return true; // just played: no second one, and no stand-in for it
        routedToManager = Boolean(res);
      } catch {
        routedToManager = false;
      }
    }

    const buses = am && typeof am.getBuses === 'function' ? am.getBuses() : null;
    if (buses?.ctx && (buses.ui || buses.sfx)) {
      const dest = buses.ui || buses.sfx;
      if (!routedToManager) {
        playWorldSynthLayer(buses.ctx, dest, id, {
          gain: opts.gain ?? baseGain,
          pitch: opts.pitch ?? 1.0,
          fallbackOnly: true,
          intensity: opts.intensity ?? 1.0,
        });
      } else if ((hasSample && entry?.synthLayer) || opts.forceSynth) {
        playWorldSynthLayer(buses.ctx, dest, id, {
          gain: (opts.gain ?? baseGain) * 0.75,
          pitch: opts.pitch ?? 1.0,
          fallbackOnly: false,
          intensity: opts.intensity ?? 1.0,
        });
      }
    }
    return true;
  }

  // =========================================================================
  // PUBLIC WORKLINK & MENU UI AUDIO API
  // =========================================================================

  playBroadcastStart() {
    this._trigger('ui_broadcast_start', { gain: 0.84, forceSynth: true });
  }

  playCallJoin() {
    this._trigger('ui_call_join', { gain: 0.78, forceSynth: true });
  }

  /**
   * @param {boolean} [isLastEmployee=false] If true, follows with the eerie "You're the only one here." bell
   */
  playTileLeave(isLastEmployee = false) {
    this._trigger('ui_tile_leave', {
      gain: isLastEmployee ? 0.9 : 0.8,
      pitch: isLastEmployee ? 0.94 : 1.0,
      forceSynth: true,
    });
    if (isLastEmployee) {
      this._schedule(1150, () => this.playYouAreAlone());
    }
  }

  playChatPing() {
    const now = performance?.now ? performance.now() : Date.now();
    if (now - this._lastChatMs < 240) return;
    this._lastChatMs = now;
    this._trigger('ui_chat_ping', { gain: 0.56 });
  }

  playLearningAlert() {
    this._trigger('ui_learning_alert', { gain: 0.78, forceSynth: true });
  }

  playHandRaise() {
    this._trigger('ui_hand_raise', { gain: 0.68 });
  }

  /** @param {boolean} [muted=true] */
  playMuteToggle(muted = true) {
    this._trigger('ui_mute_toggle', { gain: 0.68, pitch: muted ? 0.92 : 1.08 });
  }

  playHover() {
    this._trigger('ui_hover', { gain: 0.34 });
  }

  playClick() {
    this._trigger('ui_click', { gain: 0.68 });
  }

  playBack() {
    this._trigger('ui_mute_toggle', { gain: 0.58, pitch: 0.88 });
  }

  playPhaseBanner() {
    this._trigger('ui_phase_banner', { gain: 0.98, forceSynth: true, intensity: 1.15 });
  }

  playAchievement() {
    this._trigger('ui_achievement', { gain: 0.86, forceSynth: true });
  }

  playSecretTrigger() {
    this._trigger('ui_secret_calendar', { gain: 0.94, forceSynth: true });
  }

  playCallPanic() {
    this._trigger('ui_call_glitch_panic', { gain: 0.82, forceSynth: true });
  }

  playChairTakeover() {
    this._trigger('ui_chair_takeover', { gain: 0.9 });
  }

  playYouAreAlone() {
    this._trigger('ui_you_are_alone', { gain: 0.88, forceSynth: true });
  }

  playMuteAll() {
    this._trigger('worklink_mute_all', { gain: 0.92, forceSynth: true });
  }

  playSlideFlash() {
    this._trigger('ui_broadcast_start', { gain: 0.8, pitch: 1.12, forceSynth: true });
  }

  playRecToggle(recording = true) {
    this._trigger(recording ? 'ui_call_join' : 'ui_mute_toggle', {
      gain: 0.72,
      pitch: recording ? 1.1 : 0.88,
    });
  }
}

export const worklinkSfx = new WorkLinkSfxEngine();
export default worklinkSfx;
