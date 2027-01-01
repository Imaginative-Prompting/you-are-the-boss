/**
 * OVERCLOCKED: THE LAST ALL-HANDS — Prism Sound Lab & Executive Keynote Jukebox
 * Owner: Session 94 (@audio) — "Go Further" Bonus Feature
 *
 * Toggleable AAA Soundtrack Player, Word-Timed Voice Soundboard (with live P2 Seraph
 * Cathedral & WorkLink VoIP DSP toggles!), and Real-Time Mix Console / Foley Lab.
 *
 * - Zero DOM overhead until opened (Shift+J, F8, or window.__JUKEBOX__.open())
 * - Never obstructs active combat (only opens cleanly on Menu/Pause/Victory/Defeat or via API)
 * - 100% offline, zero external assets, Node/headless safe
 */

import { panelMayOpen } from '../ui/panel-keys.js';

const STYLE_ID = 'prism-sound-lab-styles';

const CURATED_SFX_PADS = [
  { id: 'p1_01_oven_slam', label: 'The Oven Pull', cat: 'P1' },
  { id: 'p1_02_cleave_spin', label: 'Chair Cleave 360', cat: 'P1' },
  { id: 'p1_03_wafer_throw', label: 'Wafer Discus', cat: 'P1' },
  { id: 'p1_04_hockey_erupt', label: 'Hockey-Stick Slam', cat: 'P1' },
  { id: 'p1_06_grab_slam', label: 'Pink-Slip Grab', cat: 'P1' },
  { id: 'p1_12_quake_boom', label: 'Floor Quake', cat: 'P1' },
  { id: 'p2_chair_shatter', label: 'Chair Shatter!', cat: 'P2' },
  { id: 'p2_wings_unfurl', label: '6 Wings Unfurl', cat: 'P2' },
  { id: 'p2_01_framegen_echo', label: '4x Phantom Echo', cat: 'P2' },
  { id: 'p2_02_prism_beam', label: 'Prism Cataclysm', cat: 'P2' },
  { id: 'p2_11_skybeam_strike', label: '$10T Sky-Beam', cat: 'P2' },
  { id: 'p2_12_supernova_blast', label: 'Supernova Ult', cat: 'P2' },
  { id: 'boss_guard_break', label: 'Guard Break', cat: 'COMBAT' },
  { id: 'emp_parry', label: 'Parry Clang', cat: 'COMBAT' },
  { id: 'emp_flask_sip', label: 'Espresso Flask', cat: 'COMBAT' },
  { id: 'env_elevator_ding', label: 'Elevator Ding', cat: 'WORLD' },
  { id: 'env_glass_shatter', label: 'Glass Shatter', cat: 'WORLD' },
  { id: 'ui_call_join', label: 'WorkLink Join', cat: 'UI' },
  { id: 'ui_tile_leave', label: 'Tile Goes Dark', cat: 'UI' },
  { id: 'ui_learning_alert', label: 'AI Learn Ping', cat: 'UI' },
];

const CURATED_VOICE_HIGHLIGHTS = [
  'boss_intro_01',
  'boss_p1_01_oven',
  'boss_p1_04_hockey',
  'boss_p1_06_grab_hit',
  'boss_p2_full_01',
  'boss_p2_full_02',
  'boss_victory_01',
  'boss_victory_02',
  'emp-01-intro',
  'emp-01-takeover',
  'emp-06-intro',
  'emp-06-p2-shock',
  'emp-10-intro',
  'emp-10-takeover',
  'emp-11-intro',
  'emp-12-intro',
  'emp-13-intro',
  'emp-13-takeover',
];

function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtDur(sec) {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export class KeynoteJukebox {
  constructor() {
    this.audioManager = null;
    this.isOpen = false;
    this.activeTab = 'ost'; // 'ost' | 'voices' | 'mixer'
    this.voiceDspMode = 'auto'; // 'auto' | 'normal' | 'worklink' | 'p2'
    this.voiceFilter = 'highlights'; // 'highlights' | 'boss' | 'employees'
    this._rootEl = null;
    this._rafId = null;
    this._prevMusicState = null;
    this._activeVoiceInfo = null;
    this._unsubVoice = null;
    this._keyHandler = null;
    this._mounted = false;
  }

  attach(amOrOpts, eventBusArg = null) {
    const am = amOrOpts?.audioManager || amOrOpts;
    const bus = eventBusArg || amOrOpts?.eventBus || am?._eventBus || null;
    if (!am) return this;
    this.audioManager = am;
    if (bus && typeof bus.on === 'function' && !this._unsubBusOpen) {
      this._unsubBusOpen = bus.on('audio:jukebox_open', () => this.open());
    }

    if (typeof window !== 'undefined') {
      window.__JUKEBOX__ = this;
      if (!this._keyHandler) {
        this._keyHandler = (e) => {
          if (e.shiftKey && (e.key === 'J' || e.key === 'j')) {
            // Only open freely when not mid-live-combat swing, OR close anytime
            if (this.isOpen) {
              e.preventDefault();
              this.close();
              return;
            }
            if (panelMayOpen()) {
              e.preventDefault();
              this.open();
            }
          } else if (e.key === 'Escape' && this.isOpen) {
            e.preventDefault();
            e.stopPropagation();
            this.close();
          }
        };
        window.addEventListener('keydown', this._keyHandler, true);
      }
    }
    return this;
  }

  open(tab = null) {
    if (typeof document === 'undefined') return false;
    if (tab) this.activeTab = tab;
    if (this.isOpen) {
      this._renderContent();
      return true;
    }

    this._injectStyles();
    this._prevMusicState = this.audioManager?.currentMusicState || 'menu_call';
    this.audioManager?.unlock?.();
    this.isOpen = true;
    // Pause muffles the music; whoever opens the Sound Lab from there wants to hear it
    this._wasPaused = Boolean(this.audioManager?.paused);
    if (this._wasPaused) this.audioManager.setPaused?.(false);

    if (!this._rootEl) {
      this._rootEl = document.createElement('div');
      this._rootEl.id = 'prism-sound-lab-overlay';
      this._rootEl.setAttribute('role', 'dialog');
      this._rootEl.setAttribute('aria-label', 'Verdant Silicon Prism Sound Lab');
      document.body.appendChild(this._rootEl);
    }
    this._rootEl.style.display = 'flex';
    this._mounted = true;

    if (!this._unsubVoice && this.audioManager?.onVoiceEvent) {
      this._unsubVoice = this.audioManager.onVoiceEvent((type, payload) => {
        if (!this.isOpen) return;
        if (type === 'start') {
          this._activeVoiceInfo = { ...payload, activeWordIdx: -1 };
          this._renderKaraoke();
        } else if (type === 'word' && this._activeVoiceInfo) {
          this._activeVoiceInfo.activeWordIdx = payload.index;
          this._highlightKaraokeWord(payload.index);
        } else if (type === 'end') {
          this._highlightKaraokeWord(-1);
        }
      });
    }

    this._renderShell();
    this._renderContent();
    this._startVisualizerLoop();
    this.audioManager?.playWorkLinkSfx?.('ui_click');
    return true;
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    if (this._rootEl) {
      this._rootEl.style.display = 'none';
    }
    if (this._wasPaused && window.__GAME__?.sim?.state === 'PAUSED') this.audioManager?.setPaused?.(true);
    if (this._prevMusicState && this.audioManager && this.audioManager.currentMusicState !== this._prevMusicState) {
      this.audioManager.setMusicState(this._prevMusicState, { fadeSec: 0.6 });
    }
    this.audioManager?.playWorkLinkSfx?.('ui_click');
  }

  toggle() {
    return this.isOpen ? (this.close(), false) : this.open();
  }

  _injectStyles() {
    if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      #prism-sound-lab-overlay {
        position: fixed; inset: 0; z-index: 9500;
        background: rgba(5, 8, 10, 0.937);
        display: flex; align-items: center; justify-content: center;
        font-family: 'Inter', system-ui, sans-serif; color: #e8f5ee;
      }
      .psl-modal {
        width: min(1080px, 92vw); height: min(740px, 88vh);
        background: linear-gradient(160deg, rgba(11, 18, 15, 0.97), rgba(7, 10, 12, 0.98));
        border: 1px solid rgba(0, 240, 128, 0.34);
        border-radius: 14px; box-shadow: 0 28px 80px rgba(0,0,0,0.75), 0 0 36px rgba(0, 240, 128, 0.12);
        display: flex; flex-direction: column; overflow: hidden;
      }
      .psl-header {
        display: flex; align-items: center; justify-content: space-between;
        padding: 16px 22px; border-bottom: 1px solid rgba(0, 240, 128, 0.18);
        background: rgba(0, 240, 128, 0.04);
      }
      .psl-title-wrap { display: flex; flex-direction: column; gap: 2px; }
      .psl-kicker { font-family: 'JetBrains Mono', monospace; font-size: 11px; letter-spacing: 0.16em; color: #00f080; text-transform: uppercase; }
      .psl-title { font-family: 'Cinzel', serif; font-size: 22px; font-weight: 700; letter-spacing: 0.06em; color: #f3fff8; }
      .psl-tabs { display: flex; gap: 8px; flex-shrink: 0; }
      .psl-tabs button { white-space: nowrap; }
      .psl-tab, .psl-btn {
        background: rgba(255,255,255,0.04); border: 1px solid rgba(0, 240, 128, 0.25);
        color: #cbe7d7; padding: 8px 14px; border-radius: 8px; cursor: pointer;
        font-size: 12px; font-weight: 600; letter-spacing: 0.05em; transition: background-color 140ms ease, border-color 140ms ease, box-shadow 140ms ease, color 140ms ease;
      }
      .psl-tab:hover, .psl-btn:hover { background: rgba(0, 240, 128, 0.14); color: #fff; border-color: #00f080; }
      .psl-tab.active { background: rgba(0, 240, 128, 0.22); border-color: #00f080; color: #fff; }
      .psl-viz-strip {
        display: flex; align-items: center; gap: 18px; padding: 12px 22px;
        border-bottom: 1px solid rgba(255,255,255,0.06); background: rgba(0,0,0,0.28);
      }
      .psl-viz-canvas { width: 280px; height: 42px; border-radius: 6px; background: rgba(0, 20, 12, 0.7); border: 1px solid rgba(0, 240, 128, 0.2); }
      .psl-now-playing { flex: 1; min-width: 0; }
      .psl-now-label { font-family: 'JetBrains Mono', monospace; font-size: 10px; color: #7ca892; text-transform: uppercase; letter-spacing: 0.12em; }
      .psl-now-title { font-size: 14px; font-weight: 600; color: #ecfff5; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .psl-meter-pill {
        font-family: 'JetBrains Mono', monospace; font-size: 11px; color: #00f080;
        padding: 6px 10px; border-radius: 6px; background: rgba(0, 240, 128, 0.08); border: 1px solid rgba(0, 240, 128, 0.2);
      }
      .psl-body { flex: 1; overflow-y: auto; padding: 18px 22px; }
      .psl-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 10px; }
      .psl-card {
        display: flex; flex-direction: column; gap: 6px; padding: 12px 14px;
        background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08);
        border-radius: 10px; cursor: pointer; transition: background-color 140ms ease, border-color 140ms ease, box-shadow 140ms ease, color 140ms ease; text-align: left;
      }
      .psl-card:hover { border-color: rgba(0, 240, 128, 0.55); background: rgba(0, 240, 128, 0.08); transform: translateY(-1px); }
      .psl-card.playing { border-color: #00f080; background: rgba(0, 240, 128, 0.14); }
      .psl-card-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
      .psl-card-name { font-size: 13px; font-weight: 600; color: #f0fff7; }
      .psl-badge { font-family: 'JetBrains Mono', monospace; font-size: 10px; padding: 2px 6px; border-radius: 4px; background: rgba(0, 240, 128, 0.14); color: #6ef7b2; }
      .psl-card-desc { font-size: 12px; color: #9ab8a8; line-height: 1.35; }
      .psl-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 14px; }
      .psl-karaoke {
        margin-bottom: 14px; padding: 14px 16px; border-radius: 10px;
        background: rgba(0, 240, 128, 0.06); border: 1px solid rgba(0, 240, 128, 0.28);
        min-height: 54px; display: flex; flex-direction: column; gap: 6px;
      }
      .psl-karaoke-words { font-size: 15px; line-height: 1.5; color: #9db8aa; }
      .psl-karaoke-words .w { transition: color 70ms ease, text-shadow 70ms ease; margin-right: 4px; display: inline-block; }
      .psl-karaoke-words .w.active { color: #00ff90; font-weight: 700; text-shadow: 0 0 12px rgba(0, 255, 144, 0.65); }
      .psl-karaoke-words .w.spoken { color: #e8fff3; }
      .psl-mixer-row {
        display: grid; grid-template-columns: 110px 1fr 56px; align-items: center; gap: 14px;
        padding: 10px 14px; background: rgba(255,255,255,0.03); border-radius: 8px; margin-bottom: 8px;
      }
      .psl-mixer-row input[type=range] { accent-color: #00f080; cursor: pointer; }
      .psl-sfx-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(175px, 1fr)); gap: 8px; margin-top: 14px; }
      .psl-footer {
        padding: 10px 22px; border-top: 1px solid rgba(255,255,255,0.07);
        display: flex; justify-content: space-between; font-size: 11px; color: #7a9888;
        font-family: 'JetBrains Mono', monospace;
      }
    `;
    document.head.appendChild(style);
  }

  _renderShell() {
    this._rootEl.innerHTML = `
      <div class="psl-modal">
        <div class="psl-header">
          <div class="psl-title-wrap">
            <span class="psl-kicker">VERDANT SILICON // PRISM-OS ACOUSTICS</span>
            <span class="psl-title">PRISM SOUND LAB &amp; KEYNOTE JUKEBOX</span>
          </div>
          <div class="psl-tabs">
            <button class="psl-tab" data-tab="ost">Original OST</button>
            <button class="psl-tab" data-tab="voices">Keynote Soundboard</button>
            <button class="psl-tab" data-tab="mixer">Mix Console &amp; SFX</button>
            <button class="psl-btn" data-action="close">Back [Esc / Backspace]</button>
          </div>
        </div>
        <div class="psl-viz-strip">
          <canvas class="psl-viz-canvas" width="280" height="42"></canvas>
          <div class="psl-now-playing">
            <div class="psl-now-label">ACTIVE STREAM</div>
            <div class="psl-now-title" id="psl-now-title">—</div>
          </div>
          <div class="psl-meter-pill" id="psl-meter-pill">PEAK -96 dB · CLIPS 0</div>
        </div>
        <div class="psl-body" id="psl-body"></div>
        <div class="psl-footer">
          <span>Shift+J to toggle · 100% original offline audio</span>
          <span id="psl-stats-footer">Manifests loading...</span>
        </div>
      </div>
    `;

    this._rootEl.addEventListener('click', (e) => {
      if (e.target === this._rootEl) { this.close(); return; }
      const tabBtn = e.target.closest('[data-tab]');
      if (tabBtn) {
        this.activeTab = tabBtn.dataset.tab;
        this._renderContent();
        return;
      }
      if (e.target.closest('[data-action="close"]')) {
        this.close();
        return;
      }
      const trackBtn = e.target.closest('[data-track]');
      if (trackBtn) {
        const id = trackBtn.dataset.track;
        this.audioManager?.unlock?.();
        const isStinger = trackBtn.dataset.stinger === '1';
        if (isStinger) this.audioManager?.playStinger?.(id);
        else this.audioManager?.setMusicState?.(id, { force: true, fadeSec: 0.45 });
        this._renderContent();
        return;
      }
      const voiceBtn = e.target.closest('[data-voice]');
      if (voiceBtn) {
        const id = voiceBtn.dataset.voice;
        this.audioManager?.unlock?.();
        const opts = { interrupt: true, priority: 100 };
        if (this.voiceDspMode !== 'auto') opts.mode = this.voiceDspMode;
        this.audioManager?.playVoice?.(id, opts);
        return;
      }
      const dspBtn = e.target.closest('[data-dsp]');
      if (dspBtn) {
        this.voiceDspMode = dspBtn.dataset.dsp;
        this._renderContent();
        return;
      }
      const vfltBtn = e.target.closest('[data-vfilter]');
      if (vfltBtn) {
        this.voiceFilter = vfltBtn.dataset.vfilter;
        this._renderContent();
        return;
      }
      const sfxBtn = e.target.closest('[data-sfx]');
      if (sfxBtn) {
        this.audioManager?.unlock?.();
        this.audioManager?.playSfx?.(sfxBtn.dataset.sfx, { cooldownMs: 0 });
        return;
      }
    });
  }

  _renderContent() {
    if (!this._rootEl) return;
    this._rootEl.querySelectorAll('.psl-tab').forEach((el) => {
      el.classList.toggle('active', el.dataset.tab === this.activeTab);
    });

    const body = this._rootEl.querySelector('#psl-body');
    const am = this.audioManager;
    const footer = this._rootEl.querySelector('#psl-stats-footer');
    if (footer && am) {
      const d = am.getDebugState?.();
      if (d) {
        footer.textContent = `OST: ${d.manifestCounts.music} · SFX: ${d.manifestCounts.sfx} · Boss Voices: ${d.manifestCounts.voiceBoss} · Emp Voices: ${d.manifestCounts.voiceEmp}`;
      }
    }

    if (this.activeTab === 'ost') {
      const seen = new Set();
      const tracks = [];
      for (const [k, v] of (am?.manifests?.music?.entries?.() || [])) {
        if (!v || !v.src || seen.has(v.src)) continue;
        seen.add(v.src);
        tracks.push({ key: v.id || k, ...v });
      }
      const current = am?.currentMusicState;
      body.innerHTML = `<div class="psl-grid">${tracks.map((t) => `
        <button class="psl-card ${current === t.key ? 'playing' : ''}" data-track="${escapeHtml(t.key)}" data-stinger="${t.isStinger ? '1' : '0'}">
          <div class="psl-card-top">
            <span class="psl-card-name">${escapeHtml(t.key.replace(/_/g, ' ').toUpperCase())}</span>
            <span class="psl-badge">${t.bpm ? `${t.bpm} BPM · ` : ''}${fmtDur(t.duration)}</span>
          </div>
          <div class="psl-card-desc">${escapeHtml(t.role || t.src)}</div>
        </button>`).join('')}</div>`;
      return;
    }

    if (this.activeTab === 'voices') {
      const allBoss = [];
      const allEmp = [];
      const seenSrc = new Set();
      for (const [k, v] of (am?.manifests?.voiceBoss?.entries?.() || [])) {
        if (!v?.src || seenSrc.has(v.src)) continue;
        seenSrc.add(v.src);
        allBoss.push({ key: v.id || k, ...v });
      }
      for (const [k, v] of (am?.manifests?.voiceEmp?.entries?.() || [])) {
        if (!v?.src || seenSrc.has(v.src)) continue;
        seenSrc.add(v.src);
        allEmp.push({ key: v.id || k, ...v });
      }

      let list = [];
      if (this.voiceFilter === 'highlights') {
        const byKey = new Map([...allBoss, ...allEmp].map((x) => [x.key, x]));
        list = CURATED_VOICE_HIGHLIGHTS.map((id) => byKey.get(id)).filter(Boolean);
        if (list.length < 8) list = [...allBoss.slice(0, 12), ...allEmp.slice(0, 12)];
      } else if (this.voiceFilter === 'boss') {
        list = allBoss.slice(0, 48);
      } else {
        list = allEmp.slice(0, 48);
      }

      body.innerHTML = `
        <div class="psl-toolbar">
          <span class="psl-kicker">FILTER:</span>
          <button class="psl-tab ${this.voiceFilter === 'highlights' ? 'active' : ''}" data-vfilter="highlights">Keynote Highlights</button>
          <button class="psl-tab ${this.voiceFilter === 'boss' ? 'active' : ''}" data-vfilter="boss">Jett Mercer (${allBoss.length})</button>
          <button class="psl-tab ${this.voiceFilter === 'employees' ? 'active' : ''}" data-vfilter="employees">13 Employees (${allEmp.length})</button>
          <span class="psl-kicker" style="margin-left:auto;">VOICE DSP:</span>
          <button class="psl-tab ${this.voiceDspMode === 'auto' ? 'active' : ''}" data-dsp="auto">Auto</button>
          <button class="psl-tab ${this.voiceDspMode === 'normal' ? 'active' : ''}" data-dsp="normal">Keynote Mic</button>
          <button class="psl-tab ${this.voiceDspMode === 'worklink' ? 'active' : ''}" data-dsp="worklink">WorkLink VoIP</button>
          <button class="psl-tab ${this.voiceDspMode === 'p2' ? 'active' : ''}" data-dsp="p2">P2 Seraph Cathedral</button>
        </div>
        <div class="psl-karaoke" id="psl-karaoke">
          <div class="psl-now-label">WORD-TIMED LIVE TRANSCRIPT (.json synced)</div>
          <div class="psl-karaoke-words">Click any voice card below to audition with live DSP + word-timed highlighting.</div>
        </div>
        <div class="psl-grid">${list.map((v) => `
          <button class="psl-card" data-voice="${escapeHtml(v.key)}">
            <div class="psl-card-top">
              <span class="psl-card-name">${escapeHtml(v.speakerName || v.speaker || 'Speaker')}</span>
              <span class="psl-badge">${escapeHtml(v.key)}</span>
            </div>
            <div class="psl-card-desc">"${escapeHtml((v.text || '').slice(0, 110))}"</div>
          </button>`).join('')}</div>
      `;
      this._renderKaraoke();
      return;
    }

    if (this.activeTab === 'mixer') {
      const settings = am?.getSettings?.() || { master: 0.88, music: 0.62, sfx: 0.9, voice: 1.0, ui: 0.78, foley: 0.68, ambient: 0.48 };
      const buses = ['master', 'music', 'sfx', 'voice', 'ui', 'foley', 'ambient'];
      body.innerHTML = `
        <div class="psl-kicker" style="margin-bottom:10px;">REAL-TIME WEB AUDIO BUS MIXER</div>
        ${buses.map((b) => `
          <div class="psl-mixer-row">
            <span style="text-transform:uppercase;font-size:12px;font-weight:600;">${b}</span>
            <input type="range" min="0" max="100" value="${Math.round((settings[b] ?? 0.8) * 100)}" data-bus-slider="${b}" />
            <span class="psl-badge" data-bus-val="${b}">${Math.round((settings[b] ?? 0.8) * 100)}%</span>
          </div>`).join('')}
        <div class="psl-kicker" style="margin-top:18px;">SIGNATURE SFX &amp; PROCEDURAL SYNTH AUDITION PAD</div>
        <div class="psl-sfx-grid">${CURATED_SFX_PADS.map((p) => `
          <button class="psl-card" data-sfx="${escapeHtml(p.id)}">
            <div class="psl-card-top">
              <span class="psl-card-name">${escapeHtml(p.label)}</span>
              <span class="psl-badge">${p.cat}</span>
            </div>
          </button>`).join('')}</div>
      `;

      body.querySelectorAll('[data-bus-slider]').forEach((inp) => {
        inp.addEventListener('input', () => {
          const bus = inp.dataset.busSlider;
          const pct = Number(inp.value);
          this.audioManager?.setBusVolume?.(bus, pct / 100);
          const lbl = body.querySelector(`[data-bus-val="${bus}"]`);
          if (lbl) lbl.textContent = `${pct}%`;
        });
      });
    }
  }

  _renderKaraoke() {
    const box = this._rootEl?.querySelector('#psl-karaoke');
    if (!box || !this._activeVoiceInfo) return;
    const info = this._activeVoiceInfo;
    const words = info.words?.length
      ? info.words.map((w, i) => `<span class="w" data-wi="${i}">${escapeHtml(w.word)}</span>`).join(' ')
      : escapeHtml(info.text || '');
    box.innerHTML = `
      <div class="psl-now-label">${escapeHtml(info.speakerName || info.speakerId || 'VOICE')} · DSP: ${escapeHtml((info.mode || 'normal').toUpperCase())}</div>
      <div class="psl-karaoke-words">${words}</div>
    `;
  }

  _highlightKaraokeWord(idx) {
    const box = this._rootEl?.querySelector('#psl-karaoke');
    if (!box) return;
    box.querySelectorAll('.w').forEach((el) => {
      const wi = Number(el.dataset.wi);
      el.classList.toggle('active', wi === idx);
      el.classList.toggle('spoken', idx >= 0 && wi < idx);
    });
  }

  _startVisualizerLoop() {
    if (this._rafId) cancelAnimationFrame(this._rafId);
    const draw = () => {
      if (!this.isOpen) return;
      const canvas = this._rootEl?.querySelector('.psl-viz-canvas');
      const nowEl = this._rootEl?.querySelector('#psl-now-title');
      const meterEl = this._rootEl?.querySelector('#psl-meter-pill');
      const reactor = this.audioManager?.modules?.audioReactor || (typeof window !== 'undefined' ? window.__AUDIO_REACTOR__ : null);
      const st = reactor?.getState?.() || this.audioManager?.getAudioReactiveState?.() || {};

      if (nowEl) {
        const spk = this.audioManager?.getActiveSpeaker?.();
        const mus = (this.audioManager?.currentMusicState || 'silent').replace(/_/g, ' ').toUpperCase();
        nowEl.textContent = spk ? `${mus}  ·  SPEAKING: ${spk.speakerName}` : `MUSIC: ${mus}`;
      }
      if (meterEl) {
        const pk = Number.isFinite(st.peakDb) ? st.peakDb.toFixed(1) : '-∞';
        const clips = st.runtimeClipCount ?? 0;
        meterEl.textContent = `PEAK ${pk} dB · BPM ${st.bpm || 118} · CLIPS ${clips}`;
      }

      if (canvas) {
        const g = canvas.getContext('2d');
        const w = canvas.width;
        const h = canvas.height;
        g.clearRect(0, 0, w, h);
        const bars = 16;
        const bw = (w - 16) / bars;
        const t = performance.now() * 0.004;
        const bass = st.bass || 0.15;
        const mid = st.mid || 0.12;
        const high = st.high || 0.1;
        const voice = st.voiceAmp || 0;
        for (let i = 0; i < bars; i++) {
          const u = i / (bars - 1);
          const band = u < 0.33 ? bass : (u < 0.7 ? mid + voice * 0.5 : high);
          const mag = Math.max(0.08, Math.min(1, band * (0.65 + 0.55 * Math.abs(Math.sin(t + i * 0.75))) + (st.beatPulse || 0) * (1 - u) * 0.25));
          const bh = Math.max(3, mag * (h - 8));
          g.fillStyle = u < 0.5 ? '#00f080' : '#76e830';
          g.fillRect(8 + i * bw + 2, h - 4 - bh, bw - 4, bh);
        }
      }
      this._rafId = requestAnimationFrame(draw);
    };
    this._rafId = requestAnimationFrame(draw);
  }

  dispose() {
    this.close();
    if (this._unsubVoice) { this._unsubVoice(); this._unsubVoice = null; }
    if (this._unsubBusOpen) { this._unsubBusOpen(); this._unsubBusOpen = null; }
    if (this._keyHandler && typeof window !== 'undefined') {
      window.removeEventListener('keydown', this._keyHandler, true);
      this._keyHandler = null;
    }
    if (this._rootEl && this._rootEl.parentNode) {
      this._rootEl.parentNode.removeChild(this._rootEl);
      this._rootEl = null;
    }
  }
}

export const keynoteJukebox = new KeynoteJukebox();

export function attach(amOrOpts) {
  return keynoteJukebox.attach(amOrOpts);
}

export default keynoteJukebox;
