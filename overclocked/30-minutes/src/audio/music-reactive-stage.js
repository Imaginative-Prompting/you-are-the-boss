/**
 * src/audio/music-reactive-stage.js
 * Audio-Reactive Stage Pulse, WorkLink Soundtrack Toast & Pause Hold-Music Jukebox.
 * Owner: Session 89 (Music Composer & Dynamic Score, @audio)
 *
 * Unexpected AAA Polish Features:
 * 1. Sleek WorkLink-styled "Now Playing" Soundtrack Pill with live 5-bar FFT equalizer
 *    that glides in briefly on major score shifts (Keynote Predator, Mercer Overclocked
 *    Singularity, Box-Head Speedrun, You're the Only One Here) and fades cleanly out of
 *    the way (pointer-events: none during gameplay — ZERO combat obstruction!).
 * 2. Pause-Screen WorkLink Hold-Music Deck: when paused mid-fight, displays
 *    "ON HOLD — WORKLINK ELEVATOR LOUNGE" with Hold-Music toggle & Prev/Next soundtrack
 *    audition buttons so players can enjoy the full 17-track original score!
 * 3. Drives global CSS variables (--music-beat, --music-bass, --music-mid, --music-high,
 *    --music-intensity) and exposes getVisualPulse() so arena neon trim, Seraph wings,
 *    and WorkLink borders subtly breathe with the live score.
 *
 * Pure Native ES Module (.js); 100% headless-safe (no-ops cleanly without DOM).
 */

import { MUSIC_TRACKS, SOUNDTRACK_PLAYLIST } from './music-manifest.js';

const STYLE_ID = 'overclocked-music-stage-styles';

const SCOPED_CSS = `
.wl-music-pill {
  position: fixed;
  top: calc(var(--wl-top-inset, 36px) + 12px);
  right: calc(var(--wl-right-inset, 164px) + 16px);
  z-index: 44;
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 8px 13px;
  min-width: 244px;
  max-width: 344px;
  background: rgba(14, 17, 22, 0.86);
  border: 1px solid rgba(0, 240, 128, 0.24);
  border-left: 3px solid #00f080;
  border-radius: 6px;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.48), 0 0 18px rgba(0, 240, 128, 0.08);
  backdrop-filter: blur(10px);
  color: #e8eef2;
  font-family: 'Inter', system-ui, -apple-system, sans-serif;
  pointer-events: none;
  opacity: 0;
  transform: translateY(-8px);
  transition: opacity 280ms ease, transform 280ms ease, border-color 240ms ease;
  user-select: none;
}
.wl-music-pill.is-visible {
  opacity: 1;
  transform: translateY(0);
}
.wl-music-pill.is-paused {
  z-index: 55;
  top: calc(var(--wl-top-inset, 36px) + 16px);
  right: 22px;
  pointer-events: auto;
  border-color: rgba(124, 146, 255, 0.48);
  border-left-color: #7c92ff;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.65), 0 0 22px rgba(124, 146, 255, 0.18);
}
.wl-music-pill.is-p2 {
  border-color: rgba(0, 255, 168, 0.45);
  border-left-color: #00ffa8;
}
.wl-music-eq {
  display: flex;
  align-items: flex-end;
  gap: 2.5px;
  height: 22px;
  width: 22px;
  flex-shrink: 0;
}
.wl-music-eq span {
  display: block;
  width: 3px;
  height: 4px;
  border-radius: 2px;
  background: linear-gradient(180deg, #00ffa8 0%, #42b983 100%);
  transform-origin: bottom;
  transition: height 65ms linear;
}
.wl-music-pill.is-paused .wl-music-eq span {
  background: linear-gradient(180deg, #9fb2ff 0%, #6264a7 100%);
}
.wl-music-meta {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
  flex: 1;
}
.wl-music-kicker {
  font-family: 'JetBrains Mono', monospace;
  font-size: 9.5px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: #00f080;
  opacity: 0.9;
}
.wl-music-pill.is-paused .wl-music-kicker {
  color: #9fb2ff;
}
.wl-music-title {
  font-size: 13px;
  font-weight: 600;
  color: #f4f7fa;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.wl-music-sub {
  font-size: 11px;
  color: rgba(216, 226, 236, 0.72);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.wl-music-controls {
  display: none;
  align-items: center;
  gap: 4px;
  margin-left: 4px;
  flex-shrink: 0;
}
.wl-music-pill.is-paused .wl-music-controls {
  display: flex;
}
.wl-music-btn {
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.14);
  color: #e8eef2;
  border-radius: 4px;
  padding: 4px 7px;
  font-family: 'JetBrains Mono', monospace;
  font-size: 10.5px;
  cursor: pointer;
  transition: background 140ms ease, border-color 140ms ease;
}
.wl-music-btn:hover {
  background: rgba(124, 146, 255, 0.26);
  border-color: rgba(159, 178, 255, 0.55);
}
.wl-music-btn.is-active {
  background: rgba(0, 240, 128, 0.18);
  border-color: rgba(0, 240, 128, 0.5);
  color: #8fffc8;
}
`;

export class MusicReactiveStage {
  constructor() {
    this.musicEngine = null;
    this.audioManager = null;
    this._mounted = false;
    this._rootEl = null;
    this._eqBars = [];
    this._kickerEl = null;
    this._titleEl = null;
    this._subEl = null;
    this._holdBtn = null;
    this._hideTimer = null;
    this._rafId = null;
    this._playlistIdx = 2; // Start audition index at p1_base
    this._unsubs = [];
    this._lastTrackShown = '';
    this._pulse = {
      beatPulse: 0,
      bass: 0,
      mid: 0,
      high: 0,
      neonBoost: 1.0,
      wingPulse: 0.0,
      rimPulse: 0.0,
    };
  }

  attach(musicEngine, audioManager = null) {
    if (!musicEngine) return this;
    this.musicEngine = musicEngine;
    this.audioManager = audioManager;

    for (const u of this._unsubs) {
      try { u(); } catch (_) {}
    }
    this._unsubs = [];

    if (typeof musicEngine.onStateChange === 'function') {
      this._unsubs.push(
        musicEngine.onStateChange((ev) => this._handleStateChange(ev))
      );
    }
    if (typeof musicEngine.onPauseChange === 'function') {
      this._unsubs.push(
        musicEngine.onPauseChange((ev) => this._handlePauseChange(ev))
      );
    }

    if (typeof window !== 'undefined' && typeof document !== 'undefined') {
      window.__MUSIC_REACTIVE__ = this;
      this._mountDom();
      this._startLoop();
    }
    return this;
  }

  _mountDom() {
    if (this._mounted || typeof document === 'undefined' || !document.body) return;
    this._mounted = true;

    if (!document.getElementById(STYLE_ID)) {
      const style = document.createElement('style');
      style.id = STYLE_ID;
      style.textContent = SCOPED_CSS;
      document.head.appendChild(style);
    }

    const host = document.getElementById('overlays-root') || document.body;
    const pill = document.createElement('div');
    pill.className = 'wl-music-pill';
    pill.setAttribute('role', 'status');
    pill.setAttribute('aria-live', 'polite');

    const eq = document.createElement('div');
    eq.className = 'wl-music-eq';
    this._eqBars = [];
    for (let i = 0; i < 5; i++) {
      const bar = document.createElement('span');
      eq.appendChild(bar);
      this._eqBars.push(bar);
    }

    const meta = document.createElement('div');
    meta.className = 'wl-music-meta';
    const kicker = document.createElement('div');
    kicker.className = 'wl-music-kicker';
    kicker.textContent = 'WORKLINK AUDIO';
    const title = document.createElement('div');
    title.className = 'wl-music-title';
    const sub = document.createElement('div');
    sub.className = 'wl-music-sub';
    meta.append(kicker, title, sub);

    const ctrls = document.createElement('div');
    ctrls.className = 'wl-music-controls';

    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'wl-music-btn';
    prevBtn.title = 'Previous Soundtrack Track';
    prevBtn.textContent = '◀';
    prevBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this._stepAudition(-1);
    });

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'wl-music-btn';
    nextBtn.title = 'Next Soundtrack Track';
    nextBtn.textContent = '▶';
    nextBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this._stepAudition(1);
    });

    const holdBtn = document.createElement('button');
    holdBtn.type = 'button';
    holdBtn.className = 'wl-music-btn is-active';
    holdBtn.title = 'Toggle WorkLink Pause Hold Music';
    holdBtn.textContent = 'HOLD';
    holdBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!this.musicEngine) return;
      const next = !this.musicEngine.pauseHoldEnabled;
      this.musicEngine.setPauseHoldEnabled(next);
      holdBtn.classList.toggle('is-active', next);
      holdBtn.textContent = next ? 'HOLD' : 'MUTE';
    });

    ctrls.append(prevBtn, nextBtn, holdBtn);
    pill.append(eq, meta, ctrls);
    host.appendChild(pill);

    this._rootEl = pill;
    this._kickerEl = kicker;
    this._titleEl = title;
    this._subEl = sub;
    this._holdBtn = holdBtn;
  }

  _stepAudition(delta) {
    if (!this.musicEngine) return;
    this._playlistIdx = (this._playlistIdx + delta + SOUNDTRACK_PLAYLIST.length) % SOUNDTRACK_PLAYLIST.length;
    const id = SOUNDTRACK_PLAYLIST[this._playlistIdx];
    this.musicEngine.auditionTrack(id);
    const meta = MUSIC_TRACKS[id];
    if (meta) {
      this._renderPill(meta, false, true);
    }
  }

  _handleStateChange({ state, meta, isHold, paused }) {
    if (!meta || !this._rootEl) return;
    if (paused && !isHold && !this.musicEngine?._auditionState) return;
    if (!isHold && !paused && !meta.showToast) return;
    if (!isHold && !paused && state === this._lastTrackShown) return;

    if (!isHold) this._lastTrackShown = state;
    this._renderPill(meta, isHold, paused);
  }

  _handlePauseChange({ paused, holdActive }) {
    if (!this._rootEl) return;
    this._rootEl.classList.toggle('is-paused', Boolean(paused));
    if (paused) {
      const meta = holdActive ? MUSIC_TRACKS.hold_muzak : this.musicEngine?.getTrackMeta();
      if (meta) this._renderPill(meta, holdActive, true);
    } else {
      if (this._hideTimer) clearTimeout(this._hideTimer);
      this._rootEl.classList.remove('is-visible');
    }
  }

  _renderPill(meta, isHold, keepPinned) {
    if (!this._rootEl || !meta) return;
    const isP2 = meta.id.startsWith('p2_') || meta.id === 'kyle_speedrun' || meta.id === 'maren_p2_requiem';
    this._rootEl.classList.toggle('is-p2', isP2);
    this._rootEl.classList.toggle('is-paused', Boolean(keepPinned));

    this._kickerEl.textContent = isHold
      ? 'WORKLINK ON HOLD · 96 BPM'
      : `NOW PLAYING · ${meta.bpm} BPM · ${meta.key}`;
    this._titleEl.textContent = meta.title || meta.id;
    this._subEl.textContent = meta.subtitle || meta.role || '';

    this._rootEl.classList.add('is-visible');
    if (this._hideTimer) {
      clearTimeout(this._hideTimer);
      this._hideTimer = null;
    }
    if (!keepPinned) {
      this._hideTimer = setTimeout(() => {
        if (this._rootEl && !this.musicEngine?.paused) {
          this._rootEl.classList.remove('is-visible');
        }
      }, 3900);
    }
  }

  _startLoop() {
    if (this._rafId || typeof requestAnimationFrame !== 'function') return;
    let last = performance.now();
    const tick = (now) => {
      this._rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.1, Math.max(0.001, (now - last) / 1000));
      last = now;
      this.update(dt);
    };
    this._rafId = requestAnimationFrame(tick);
  }

  update(dt) {
    if (!this.musicEngine) return;
    const e = this.musicEngine.getAudioEnergy();
    const intensity = this.musicEngine.intensity || 0;

    // Smooth visual pulse values for arena lighting, Seraph wings & WorkLink rings
    const beat = e.beatPulse || 0;
    const bass = e.bass || 0;
    const mid = e.mid || 0;
    const high = e.high || 0;

    this._pulse.beatPulse = beat;
    this._pulse.bass = bass;
    this._pulse.mid = mid;
    this._pulse.high = high;
    this._pulse.neonBoost = 1.0 + beat * 0.14 + bass * 0.22;
    this._pulse.wingPulse = beat * 0.35 + high * 0.45 + intensity * 0.2;
    this._pulse.rimPulse = bass * 0.5 + beat * 0.25;

    // Update global CSS variables gently (zero DOM thrash)
    if (typeof document !== 'undefined' && document.documentElement) {
      const s = document.documentElement.style;
      s.setProperty('--music-beat', beat.toFixed(3));
      s.setProperty('--music-bass', bass.toFixed(3));
      s.setProperty('--music-mid', mid.toFixed(3));
      s.setProperty('--music-high', high.toFixed(3));
      s.setProperty('--music-intensity', intensity.toFixed(3));
    }

    // Animate 5-bar WorkLink equalizer when pill is visible
    if (this._rootEl && this._rootEl.classList.contains('is-visible') && this._eqBars.length === 5) {
      const t = performance.now() * 0.008;
      const weights = [
        Math.max(bass, beat * 0.72),
        Math.max(mid * 1.1, beat * 0.58 + 0.18 * Math.sin(t * 1.4)),
        Math.max((bass + mid) * 0.65, beat * 0.84),
        Math.max(high * 1.25, 0.28 + 0.22 * Math.cos(t * 1.9)),
        Math.max(mid * 0.9, beat * 0.45 + 0.15 * Math.sin(t * 2.3)),
      ];
      for (let i = 0; i < 5; i++) {
        const h = Math.round(4 + Math.max(0, Math.min(1, weights[i])) * 18);
        this._eqBars[i].style.height = `${h}px`;
      }
    }
  }

  getVisualPulse() {
    return this._pulse;
  }

  dispose() {
    if (this._rafId && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    if (this._hideTimer) clearTimeout(this._hideTimer);
    for (const u of this._unsubs) {
      try { u(); } catch (_) {}
    }
    this._unsubs = [];
    if (this._rootEl && this._rootEl.parentNode) {
      this._rootEl.parentNode.removeChild(this._rootEl);
    }
    this._mounted = false;
  }
}

export const musicReactiveStage = new MusicReactiveStage();
export default musicReactiveStage;
