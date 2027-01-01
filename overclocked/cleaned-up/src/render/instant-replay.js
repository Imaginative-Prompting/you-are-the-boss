/**
 * OVERCLOCKED: THE LAST ALL-HANDS
 * WorkLink AI Clip & 0.5x Instant Action Replay Engine (`src/render/instant-replay.js`)
 * Owner: Session 14 (@engine — Dual-Camera & Broadcast Systems)
 *
 * Unexpected AAA Broadcast Feature:
 *  - Continuously records a zero-stall 12Hz ring buffer (32 frames = ~2.7s) from the
 *    live WorkLink Broadcast 2D canvas (or fallback main canvas) with ZERO extra WebGL
 *    render passes and ZERO readPixels GPU stalls.
 *  - Automatically captures highlight clips on signature boss moments (KO Finishers,
 *    Phase 2 Singularity Ascension, Roll-Catches, Heal Intercepts, Grab Slams,
 *    Guard Breaks, Kitchen Oven Thermal Detonations, and Parries).
 *  - Plays a non-blocking 0.5x slow-motion Instant Action Replay PIP styled 1:1 in
 *    WorkLink dark-mode chrome with a dry corporate "WorkLink AI Recap" caption!
 *  - Press F8 (or click "Meeting Clips" on Victory/Defeat/Pause) to open the full
 *    "WorkLink Meeting Recording — Key Takeaways" Highlight Gallery and save any
 *    peak-impact highlight frame as a branded poster PNG!
 *
 * Pure Native ESM (.js). Node-safe (all DOM/Canvas access guarded). Zero trademarks.
 */

import { EVENTS } from '../contracts/events.js';
import { panelMayOpen } from '../ui/panel-keys.js';

const FRAME_W = 320;
const FRAME_H = 180;
const RING_SIZE = 32;            // ~2.67s @ 12fps
const CAPTURE_INTERVAL = 1 / 12; // 12 Hz capture -> ~0.08ms/capture, zero GC
const POST_EVENT_FRAMES = 7;     // ~0.58s aftermath tail after the impact beat
const MAX_STORED_CLIPS = 6;
const PIP_COOLDOWN_SEC = 6.5;

const CLIP_PROFILES = Object.freeze({
  KO_FINISHER: {
    badge: 'HEADCOUNT OPTIMIZED',
    accent: '#00ff88',
    score: 100,
    autoPip: true,
    recaps: [
      '{emp} transitioned to alumni status ahead of Q4 schedule.',
      'Action item for {emp}: Return badge, lanyard, and dignity to Security.',
      'WorkLink AI Recap: {emp} left the call involuntarily. Stock +4.2%.',
      'Synergy achieved: {emp} downsized via kinetic executive alignment.',
    ],
  },
  PHASE2_ASCENSION: {
    badge: 'OVERCLOCKED SINGULARITY',
    accent: '#00f0d4',
    score: 96,
    autoPip: false, // Phase 2 cinematic owns full screen; saved directly to Highlights Gallery!
    recaps: [
      'AI Recap: Executive chair decommissioned. CEO now pulling 135 kW.',
      'AI Summary: Roof retracted. Six radiator wings deployed. Morale unclear.',
      'Key Takeaway: Management has entered liquid-cooled final form.',
    ],
  },
  HEAL_INTERCEPT: {
    badge: 'HEAL INTERCEPT',
    accent: '#ffd452',
    score: 90,
    autoPip: true,
    recaps: [
      'AI Recap: {emp} attempted unauthorized espresso break during active review.',
      'Action item: Hydration denied in line-of-sight of executive hardware.',
      'WorkLink Note: {emp} spilled artisan roast under severe deadline pressure.',
    ],
  },
  GRAB_SLAM: {
    badge: 'SEVERANCE SLAM',
    accent: '#ff4d6d',
    score: 88,
    autoPip: true,
    recaps: [
      'AI Recap: {emp} was pulled aside to "take this offline." It went poorly.',
      'Key Takeaway: Unblockable exit interview delivered at terminal velocity.',
      'HR Summary: {emp} received immediate physical offboarding.',
    ],
  },
  ROLL_CATCH: {
    badge: 'DELAYED ROLL-CATCH · 1.25×',
    accent: '#ffe052',
    score: 82,
    autoPip: true,
    recaps: [
      'AI Recap: {emp} panic-rolled 0.22s early. Next meeting: timing workshop.',
      'Key Takeaway: Delayed keynote pause baited {emp} into premature evasion.',
      'WorkLink Note: {emp} dodged the pitch deck, ate the product launch.',
    ],
  },
  GUARD_BREAK: {
    badge: 'ROADMAP SHATTERED',
    accent: '#ff9248',
    score: 80,
    autoPip: true,
    recaps: [
      'AI Recap: {emp}\'s defensive posture failed stress-testing.',
      'Action item: Shield posture deprecated effective immediately.',
      'Key Takeaway: Blocking a 50-lb GPU slab proved non-viable.',
    ],
  },
  OVEN_BURST: {
    badge: 'KITCHEN OVEN DETONATION',
    accent: '#ffaa33',
    score: 78,
    autoPip: true,
    recaps: [
      'AI Recap: Penthouse culinary appliance exceeded thermal design envelope.',
      'WorkLink Note: Fresh out of the oven — 50 lbs of pure compute.',
    ],
  },
  EMP_PARRY: {
    badge: 'DIRECT REPORT PARRY!',
    accent: '#b48eff',
    score: 74,
    autoPip: false,
    recaps: [
      'AI Recap: {emp} pushed back in the Q&A. Unusual audacity logged.',
      'WorkLink Note: {emp} parried executive initiative. Flagged for follow-up.',
    ],
  },
});

const STYLES_ID = 'worklink-instant-replay-styles';

function injectStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLES_ID)) return;
  const style = document.createElement('style');
  style.id = STYLES_ID;
  style.textContent = `
    .wl-replay-pip {
      position: fixed;
      left: 20px;
      bottom: 128px;
      width: 296px;
      background: rgba(24, 25, 29, 0.973);
      border: 1px solid rgba(255, 255, 255, 0.14);
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 12px 34px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(0, 255, 136, 0.18);
      font-family: var(--font-ui, 'Inter', system-ui, sans-serif);
      color: #f3f4f6;
      pointer-events: none;
      z-index: 42;
      opacity: 0;
      transform: translateX(-24px) scale(0.96);
      transition: opacity 0.24s ease, transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .wl-replay-pip.is-visible {
      opacity: 1;
      transform: translateX(0) scale(1);
    }
    .wl-replay-pip-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 6px 10px;
      background: #1f1f24;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.07em;
      text-transform: uppercase;
    }
    .wl-replay-dot {
      display: inline-block;
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #00ff88;
      margin-right: 6px;
      box-shadow: 0 0 8px #00ff88;
      animation: wlReplayPulse 1.3s infinite alternate;
    }
    @keyframes wlReplayPulse {
      from { opacity: 0.7; }
      to { opacity: 1; }
    }
    .wl-replay-stage {
      position: relative;
      width: 296px;
      height: 166px;
      background: #0d0f13;
      overflow: hidden;
    }
    .wl-replay-stage canvas {
      width: 100%;
      height: 100%;
      display: block;
    }
    .wl-replay-badge {
      position: absolute;
      top: 8px;
      left: 8px;
      padding: 2px 7px;
      border-radius: 4px;
      font-family: var(--font-mono, monospace);
      font-size: 10px;
      font-weight: 700;
      background: rgba(12, 14, 18, 0.82);
      border: 1px solid rgba(0, 255, 136, 0.45);
      color: #00ff88;
      letter-spacing: 0.05em;
    }
    .wl-replay-speed {
      position: absolute;
      top: 8px;
      right: 8px;
      padding: 2px 6px;
      border-radius: 4px;
      font-family: var(--font-mono, monospace);
      font-size: 10px;
      font-weight: 700;
      background: rgba(12, 14, 18, 0.8);
      color: #e5e7eb;
    }
    .wl-replay-progress {
      position: absolute;
      left: 0;
      bottom: 0;
      height: 3px;
      background: #00ff88;
      width: 0%;
    }
    .wl-replay-caption {
      padding: 7px 10px;
      font-size: 11px;
      line-height: 1.32;
      color: #d1d5db;
      background: #1a1b20;
    }
    .wl-replay-caption strong {
      color: #00ff88;
      font-weight: 600;
    }

    /* Broadcast Director Tally Toast (F10) */
    .wl-cam-toast {
      position: fixed;
      top: 66px;
      left: 50%;
      transform: translateX(-50%) translateY(-10px);
      padding: 6px 14px;
      border-radius: 6px;
      background: rgba(20, 22, 27, 0.92);
      border: 1px solid rgba(0, 255, 136, 0.45);
      color: #f3f4f6;
      font-family: var(--font-mono, monospace);
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.06em;
      pointer-events: none;
      z-index: 44;
      opacity: 0;
      transition: opacity 0.18s ease, transform 0.22s ease;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.55);
    }
    .wl-cam-toast.is-visible {
      opacity: 1;
      transform: translateX(-50%) translateY(0);
    }
    .wl-cam-toast span {
      color: #00ff88;
    }

    /* Full Highlight Reel Modal (F8 / Victory / Defeat) */
    .wl-reel-modal {
      position: fixed;
      inset: 0;
      display: none;
      align-items: center;
      justify-content: center;
      background: rgba(8, 10, 14, 0.919);
      z-index: 95;
      font-family: var(--font-ui, 'Inter', system-ui, sans-serif);
      color: #f3f4f6;
    }
    .wl-reel-modal.is-open {
      display: flex;
    }
    .wl-reel-card {
      width: min(940px, 92vw);
      background: #1b1c20;
      border: 1px solid rgba(255, 255, 255, 0.14);
      border-radius: 10px;
      box-shadow: 0 28px 80px rgba(0, 0, 0, 0.78);
      overflow: hidden;
    }
    .wl-reel-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 14px 18px;
      background: #24252a;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    }
    .wl-reel-title {
      font-size: 14px;
      font-weight: 700;
      letter-spacing: 0.04em;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .wl-reel-body {
      display: grid;
      grid-template-columns: 1.55fr 1fr;
      gap: 16px;
      padding: 16px 18px;
    }
    .wl-reel-player-wrap {
      background: #0d0f13;
      border-radius: 8px;
      overflow: hidden;
      border: 1px solid rgba(255, 255, 255, 0.1);
    }
    .wl-reel-player-wrap canvas {
      width: 100%;
      aspect-ratio: 16 / 9;
      display: block;
    }
    .wl-reel-meta {
      padding: 12px;
      background: #15161a;
      border-top: 1px solid rgba(255, 255, 255, 0.08);
    }
    .wl-reel-meta-badge {
      font-family: var(--font-mono, monospace);
      font-size: 11px;
      font-weight: 700;
      color: #00ff88;
      margin-bottom: 4px;
    }
    .wl-reel-meta-text {
      font-size: 13px;
      color: #e5e7eb;
      line-height: 1.4;
    }
    .wl-reel-actions {
      display: flex;
      gap: 8px;
      margin-top: 10px;
    }
    .wl-reel-btn {
      white-space: nowrap;
      padding: 6px 12px;
      border-radius: 6px;
      border: 1px solid rgba(255, 255, 255, 0.16);
      background: #2b2d34;
      color: #f3f4f6;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
    .wl-reel-btn:hover {
      background: #363943;
      border-color: rgba(0, 255, 136, 0.5);
    }
    .wl-reel-btn.primary {
      background: #00d97e;
      color: #08120d;
      border-color: #00ff88;
    }
    .wl-reel-btn.primary:hover {
      background: #1ef095;
    }
    .wl-reel-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
      max-height: 410px;
      overflow-y: auto;
    }
    .wl-reel-item {
      padding: 10px 12px;
      border-radius: 7px;
      background: #24262c;
      border: 1px solid rgba(255, 255, 255, 0.08);
      cursor: pointer;
      text-align: left;
      color: inherit;
    }
    .wl-reel-item.is-selected {
      border-color: #00ff88;
      background: rgba(0, 255, 136, 0.1);
    }
    .wl-reel-item-top {
      display: flex;
      justify-content: space-between;
      font-family: var(--font-mono, monospace);
      font-size: 10px;
      font-weight: 700;
      margin-bottom: 4px;
    }
    .wl-reel-item-desc {
      font-size: 12px;
      color: #cbd5e1;
      line-height: 1.32;
    }
  `;
  document.head.appendChild(style);
}

function formatTimeStamp(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export class InstantReplayEngine {
  constructor(options = {}) {
    this.bus = options.bus || null;
    this.camera = options.camera || null;
    this.renderer = options.renderer || null;
    this._sourceCanvas = options.sourceCanvas || null;
    this._mountRoot = options.mountRoot || null;

    this._enabled = typeof document !== 'undefined';
    this._ring = [];
    this._ringHead = 0;
    this._ringCount = 0;
    this._captureAccum = 0;
    this._elapsed = 0;
    this._pipCooldown = 0;

    // Pending highlight capture (waits POST_EVENT_FRAMES after impact to capture aftermath!)
    this._pendingCapture = null;
    this._clips = [];
    this._clipCounter = 0;

    // Active non-blocking PIP slow-mo playback
    this._pipClip = null;
    this._pipFrameFloat = 0;
    this._pipHoldEnd = 0;

    // Modal Highlight Reel state
    this._galleryOpen = false;
    this._galleryIndex = 0;
    this._galleryFrameFloat = 0;
    this._gallerySlowMo = true;

    // Last known fight context (for AI Recap personalization)
    this._lastEmpName = 'Direct Report';
    this._lastCamLabel = 'CAM 02 · ARENA WIDE';
    this._lastSceneState = 'MENU';
    this._unsubs = [];

    // DOM elements
    this._pipEl = null;
    this._pipCanvas = null;
    this._pipCtx = null;
    this._pipBadgeEl = null;
    this._pipProgressEl = null;
    this._pipCaptionEl = null;
    this._pipCamEl = null;

    this._modalEl = null;
    this._modalCanvas = null;
    this._modalCtx = null;
    this._modalBadgeEl = null;
    this._modalTextEl = null;
    this._modalListEl = null;
    this._camToastEl = null;
    this._camToastTimer = 0;
    this._boundKeyDown = null;

    if (this._enabled) {
      this._initRingBuffer();
      this._initDom();
      this._bindHotkey();
    }
    if (this.bus) {
      this.attachEventBus(this.bus);
    }
  }

  _initRingBuffer() {
    this._ring.length = 0;
    for (let i = 0; i < RING_SIZE; i++) {
      const c = document.createElement('canvas');
      c.width = FRAME_W;
      c.height = FRAME_H;
      const ctx = c.getContext('2d', { alpha: false });
      this._ring.push({ canvas: c, ctx, time: 0 });
    }
  }

  _initDom() {
    injectStyles();
    const host = this._mountRoot || document.getElementById('overlay-layer') || document.body;
    if (!host) return;

    // 1. Live Broadcast Slow-Mo PIP card (built via createElement so real browsers & mock DOM both mount cleanly!)
    const pip = document.createElement('div');
    pip.className = 'wl-replay-pip';
    pip.setAttribute('aria-hidden', 'true');

    const pipBar = document.createElement('div');
    pipBar.className = 'wl-replay-pip-bar';
    const pipTitle = document.createElement('span');
    const pipDot = document.createElement('span');
    pipDot.className = 'wl-replay-dot';
    pipTitle.appendChild(pipDot);
    pipTitle.appendChild(document.createTextNode ? document.createTextNode('WORKLINK AI CLIP') : document.createElement('span'));
    const pipCam = document.createElement('span');
    pipCam.className = 'wl-replay-cam';
    pipCam.textContent = 'CAM 05 · REPLAY';
    pipBar.appendChild(pipTitle);
    pipBar.appendChild(pipCam);

    const pipStage = document.createElement('div');
    pipStage.className = 'wl-replay-stage';
    const pipCanvas = document.createElement('canvas');
    pipCanvas.width = FRAME_W;
    pipCanvas.height = FRAME_H;
    const pipBadge = document.createElement('div');
    pipBadge.className = 'wl-replay-badge';
    pipBadge.textContent = 'HIGHLIGHT';
    const pipSpeed = document.createElement('div');
    pipSpeed.className = 'wl-replay-speed';
    pipSpeed.textContent = '0.5× SLOW-MO';
    const pipProgress = document.createElement('div');
    pipProgress.className = 'wl-replay-progress';
    pipStage.appendChild(pipCanvas);
    pipStage.appendChild(pipBadge);
    pipStage.appendChild(pipSpeed);
    pipStage.appendChild(pipProgress);

    const pipCaption = document.createElement('div');
    pipCaption.className = 'wl-replay-caption';
    pipCaption.textContent = 'AI Recap: Reviewing key moment…';

    pip.appendChild(pipBar);
    pip.appendChild(pipStage);
    pip.appendChild(pipCaption);
    host.appendChild(pip);

    this._pipEl = pip;
    this._pipCanvas = pipCanvas;
    this._pipCtx = pipCanvas.getContext ? pipCanvas.getContext('2d', { alpha: false }) : null;
    this._pipBadgeEl = pipBadge;
    this._pipProgressEl = pipProgress;
    this._pipCaptionEl = pipCaption;
    this._pipCamEl = pipCam;

    // 2. Full Highlight Reel Modal (F8 or Victory/Defeat button)
    const modal = document.createElement('div');
    modal.className = 'wl-reel-modal';

    const card = document.createElement('div');
    card.className = 'wl-reel-card';

    const head = document.createElement('div');
    head.className = 'wl-reel-head';
    const titleEl = document.createElement('div');
    titleEl.className = 'wl-reel-title';
    titleEl.textContent = '● WORKLINK MEETING RECORDING — KEY TAKEAWAYS (F8)';
    const closeBtn = document.createElement('button');
    closeBtn.className = 'wl-reel-btn';
    closeBtn.textContent = 'Back (Esc / Backspace)';
    closeBtn.addEventListener('click', () => this.closeGallery());
    head.appendChild(titleEl);
    head.appendChild(closeBtn);

    const body = document.createElement('div');
    body.className = 'wl-reel-body';

    const playerWrap = document.createElement('div');
    playerWrap.className = 'wl-reel-player-wrap';
    const modalCanvas = document.createElement('canvas');
    modalCanvas.width = FRAME_W;
    modalCanvas.height = FRAME_H;
    const meta = document.createElement('div');
    meta.className = 'wl-reel-meta';
    const metaBadge = document.createElement('div');
    metaBadge.className = 'wl-reel-meta-badge';
    metaBadge.textContent = 'NO CLIPS CAPTURED YET';
    const metaText = document.createElement('div');
    metaText.className = 'wl-reel-meta-text';
    metaText.textContent = 'Land a Roll-Catch, Heal Intercept, Grab Slam, Guard Break, or KO Finisher to auto-record WorkLink highlights.';
    const actions = document.createElement('div');
    actions.className = 'wl-reel-actions';
    const speedBtn = document.createElement('button');
    speedBtn.className = 'wl-reel-btn';
    speedBtn.textContent = 'Speed: 0.5× Slow-Mo';
    speedBtn.addEventListener('click', () => {
      this._gallerySlowMo = !this._gallerySlowMo;
      speedBtn.textContent = this._gallerySlowMo ? 'Speed: 0.5× Slow-Mo' : 'Speed: 1.0× Live';
    });
    const posterBtn = document.createElement('button');
    posterBtn.className = 'wl-reel-btn primary';
    posterBtn.textContent = 'Save Highlight Poster PNG';
    posterBtn.addEventListener('click', () => this.downloadHighlightPoster(this._galleryIndex));
    actions.appendChild(speedBtn);
    actions.appendChild(posterBtn);
    meta.appendChild(metaBadge);
    meta.appendChild(metaText);
    meta.appendChild(actions);
    playerWrap.appendChild(modalCanvas);
    playerWrap.appendChild(meta);

    const listEl = document.createElement('div');
    listEl.className = 'wl-reel-list';

    body.appendChild(playerWrap);
    body.appendChild(listEl);
    card.appendChild(head);
    card.appendChild(body);
    modal.appendChild(card);
    modal.addEventListener('click', (ev) => {
      if (ev.target === modal) this.closeGallery();
    });
    host.appendChild(modal);

    this._modalEl = modal;
    this._modalCanvas = modalCanvas;
    this._modalCtx = modalCanvas.getContext ? modalCanvas.getContext('2d', { alpha: false }) : null;
    this._modalBadgeEl = metaBadge;
    this._modalTextEl = metaText;
    this._modalListEl = listEl;

    // 3. Subtle Broadcast Director Tally Toast (F10 multi-cam switcher)
    const toast = document.createElement('div');
    toast.className = 'wl-cam-toast';
    toast.setAttribute('aria-hidden', 'true');
    toast.textContent = '● WORKLINK DIRECTOR · AUTO';
    host.appendChild(toast);
    this._camToastEl = toast;
  }

  _bindHotkey() {
    if (typeof window === 'undefined') return;
    this._boundKeyDown = (e) => {
      if (e.code === 'F8') {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (this._galleryOpen || panelMayOpen()) this.toggleGallery();
      } else if (e.code === 'F10') {
        e.preventDefault();
        e.stopImmediatePropagation();
        this.cycleBroadcastCamera(e.shiftKey ? -1 : 1);
      } else if (e.code === 'Escape' && this._galleryOpen) {
        e.preventDefault();
        e.stopImmediatePropagation();
        this.closeGallery();
      }
    };
    // Capture phase ensures Esc closes the Replay Gallery before Pause Menu fires (@99 audit)
    window.addEventListener('keydown', this._boundKeyDown, true);
  }

  _resolveCamera() {
    if (this.camera) return this.camera;
    if (typeof window !== 'undefined' && window.__GAME__?.cameraSystem) {
      return window.__GAME__.cameraSystem;
    }
    return null;
  }

  cycleBroadcastCamera(step = 1) {
    const cam = this._resolveCamera();
    if (!cam || typeof cam.cycleBroadcastShot !== 'function') return null;
    const meta = cam.cycleBroadcastShot(step);
    if (this._camToastEl && meta) {
      const modeTag = meta.broadcastMode === 'AUTO' ? 'AUTO DIRECTOR' : `${meta.camId} · ${meta.label}`;
      this._camToastEl.textContent = `● WORKLINK JUMBOTRON: ${modeTag}  [F10]`;
      this._camToastEl.classList.add('is-visible');
      this._camToastTimer = 2.0;
    }
    return meta;
  }

  setSourceCanvas(canvas) {
    this._sourceCanvas = canvas || null;
  }

  attachEventBus(bus) {
    this.detachEventBus();
    if (!bus || typeof bus.on !== 'function') return;
    this.bus = bus;

    const bind = (evt, fn) => {
      const off = bus.on(evt, fn);
      if (typeof off === 'function') this._unsubs.push(off);
      else if (typeof bus.off === 'function') this._unsubs.push(() => bus.off(evt, fn));
    };

    bind(EVENTS.EMP_DEAD, (p) => this.triggerHighlight('KO_FINISHER', p));
    bind(EVENTS.BOSS_PHASE_SHIFT_TRIGGERED, (p) => this.triggerHighlight('PHASE2_ASCENSION', p));
    bind(EVENTS.EMP_HEAL_INTERRUPTED, (p) => this.triggerHighlight('HEAL_INTERCEPT', p));
    bind(EVENTS.BOSS_GRAB_SLAM, (p) => this.triggerHighlight('GRAB_SLAM', p));
    bind(EVENTS.EMP_HIT, (p) => {
      if (p && (p.isRollCatch || p.reason === 'ROLL_CATCH')) {
        this.triggerHighlight('ROLL_CATCH', p);
      }
    });
    bind(EVENTS.EMP_BLOCK, (p) => {
      if (p && p.guardBroken) this.triggerHighlight('GUARD_BREAK', p);
    });
    bind(EVENTS.ARENA_INTERACTIVE, (p) => this.triggerHighlight('OVEN_BURST', p));
    bind(EVENTS.EMP_PARRY, (p) => this.triggerHighlight('EMP_PARRY', p));
    bind(EVENTS.RUN_STARTED, () => this.resetRun());
    bind('extras:replay_open', () => this.openGallery(0));
  }

  detachEventBus() {
    for (const fn of this._unsubs) {
      try { fn(); } catch (_) { /* ignore */ }
    }
    this._unsubs.length = 0;
  }

  /**
   * Queues a highlight clip capture (waits POST_EVENT_FRAMES so impact + reaction are both in clip).
   */
  triggerHighlight(kind, payload = {}) {
    if (!this._enabled || this._ringCount < 4) return;
    const profile = CLIP_PROFILES[kind];
    if (!profile) return;

    // If a lower-priority capture is already pending, upgrade to higher-priority one
    if (this._pendingCapture && this._pendingCapture.profile.score >= profile.score) {
      return;
    }
    const empName = payload.employeeName || this._lastEmpName || 'Direct Report';
    const recapPool = profile.recaps;
    const recapTpl = recapPool[(this._clipCounter + Math.floor(this._elapsed * 3)) % recapPool.length];
    const recap = recapTpl.replace(/\{emp\}/g, empName);

    this._pendingCapture = {
      kind,
      profile,
      empName,
      recap,
      timestamp: this._elapsed,
      camLabel: this._lastCamLabel,
      framesRemaining: POST_EVENT_FRAMES,
    };
  }

  _finalizePendingCapture() {
    const req = this._pendingCapture;
    this._pendingCapture = null;
    if (!req || this._ringCount < 4) return;

    // Snapshot last ~24 ring frames into an independent lightweight clip array
    const count = Math.min(this._ringCount, 24);
    const frames = [];
    const startIdx = (this._ringHead - count + RING_SIZE) % RING_SIZE;
    for (let i = 0; i < count; i++) {
      const slot = this._ring[(startIdx + i) % RING_SIZE];
      const fc = document.createElement('canvas');
      fc.width = FRAME_W;
      fc.height = FRAME_H;
      const fctx = fc.getContext('2d', { alpha: false });
      fctx.drawImage(slot.canvas, 0, 0);
      frames.push(fc);
    }

    this._clipCounter++;
    const clip = {
      id: `clip-${this._clipCounter}`,
      kind: req.kind,
      badge: req.profile.badge,
      accent: req.profile.accent,
      score: req.profile.score,
      recap: req.recap,
      empName: req.empName,
      camLabel: req.camLabel,
      timestamp: req.timestamp,
      timeLabel: formatTimeStamp(req.timestamp),
      peakFrameIndex: Math.max(0, frames.length - POST_EVENT_FRAMES - 1),
      frames,
    };

    this._clips.unshift(clip);
    this._clips.sort((a, b) => b.score - a.score || b.timestamp - a.timestamp);
    if (this._clips.length > MAX_STORED_CLIPS) {
      this._clips.length = MAX_STORED_CLIPS;
    }

    if (this._galleryOpen) {
      this._renderGalleryList();
    }

    // Trigger non-obstructive live slow-mo PIP if eligible and off cooldown
    if (
      req.profile.autoPip &&
      this._pipCooldown <= 0 &&
      !this._galleryOpen &&
      (this._lastSceneState === 'FIGHTING' || this._lastSceneState === 'FIGHT' || this._lastSceneState === 'EMPLOYEE_FINISHER')
    ) {
      this._startPipPlayback(clip);
    }
  }

  _startPipPlayback(clip) {
    this._pipClip = clip;
    this._pipFrameFloat = 0;
    this._pipHoldEnd = 0.55;
    this._pipCooldown = PIP_COOLDOWN_SEC;

    if (this._pipEl) {
      this._pipBadgeEl.textContent = clip.badge;
      this._pipBadgeEl.style.color = clip.accent;
      this._pipBadgeEl.style.borderColor = `${clip.accent}88`;
      this._pipProgressEl.style.background = clip.accent;
      this._pipCaptionEl.innerHTML = `<strong>AI Recap:</strong> ${clip.recap}`;
      this._pipCamEl.textContent = `${clip.camLabel} · CLIP #${this._clipCounter}`;
      this._pipEl.classList.add('is-visible');
    }
  }

  _hidePip() {
    this._pipClip = null;
    if (this._pipEl) {
      this._pipEl.classList.remove('is-visible');
    }
  }

  _resolveSourceCanvas() {
    // Prefer the live WorkLink 2D Broadcast canvas (alternate cinematic camera angle + always preserved!)
    const liveRenderer = this.renderer || (typeof window !== 'undefined' ? window.__GAME__?.gameRenderer : null);
    if (liveRenderer && liveRenderer._broadcastCanvas && liveRenderer._broadcastCanvas.width > 0) {
      return liveRenderer._broadcastCanvas;
    }
    if (this._sourceCanvas && this._sourceCanvas.width > 0 && this._sourceCanvas.height > 0) {
      return this._sourceCanvas;
    }
    if (typeof document !== 'undefined') {
      const c = document.getElementById('game-canvas');
      if (c && c.width > 0 && c.height > 0) return c;
    }
    return null;
  }

  /**
   * Call once per rendered frame from `src/main.js` or `src/systems/extras-hub.js`.
   */
  update(rawDt, state = {}) {
    if (!this._enabled) return;
    const dt = Math.min(Math.max(Number(rawDt) || 1 / 60, 0), 0.1);
    this._elapsed += dt;
    if (this._pipCooldown > 0) this._pipCooldown = Math.max(0, this._pipCooldown - dt);
    if (this._camToastTimer > 0) {
      this._camToastTimer = Math.max(0, this._camToastTimer - dt);
      if (this._camToastTimer <= 0 && this._camToastEl) {
        this._camToastEl.classList.remove('is-visible');
      }
    }

    const emp = state.employee || null;
    if (emp && emp.name) this._lastEmpName = emp.name;
    const cam = this._resolveCamera();
    if (cam && typeof cam.getBroadcastMeta === 'function') {
      const meta = cam.getBroadcastMeta();
      this._lastCamLabel = `${meta.camId} · ${meta.label}`;
    }
    const sceneState = String(state.sceneState || state.gameState || 'FIGHTING').toUpperCase();
    this._lastSceneState = sceneState;

    // Hide live PIP cleanly during menus or full-screen cinematics
    const inCombat = sceneState === 'FIGHTING' || sceneState === 'FIGHT' || sceneState === 'EMPLOYEE_FINISHER';
    if (!inCombat && this._pipClip) {
      this._hidePip();
    }

    // 1. Capture ring-buffer frame at 12Hz during active combat
    if (inCombat && !this._galleryOpen) {
      this._captureAccum += dt;
      if (this._captureAccum >= CAPTURE_INTERVAL) {
        this._captureAccum -= CAPTURE_INTERVAL;
        const src = this._resolveSourceCanvas();
        if (src) {
          const slot = this._ring[this._ringHead];
          try {
            slot.ctx.drawImage(src, 0, 0, src.width, src.height, 0, 0, FRAME_W, FRAME_H);
            slot.time = this._elapsed;
            this._ringHead = (this._ringHead + 1) % RING_SIZE;
            if (this._ringCount < RING_SIZE) this._ringCount++;

            if (this._pendingCapture) {
              this._pendingCapture.framesRemaining--;
              if (this._pendingCapture.framesRemaining <= 0) {
                this._finalizePendingCapture();
              }
            }
          } catch (_) {
            // Safe ignore on WebGL canvas resize or context loss
          }
        }
      }
    }

    // 2. Advance live slow-mo PIP playback (0.5x = 6fps over 12fps source!)
    if (this._pipClip && this._pipCtx) {
      const frames = this._pipClip.frames;
      if (frames.length > 0) {
        const idx = Math.min(frames.length - 1, Math.floor(this._pipFrameFloat));
        this._pipCtx.drawImage(frames[idx], 0, 0);
        const pct = Math.min(100, (idx / Math.max(1, frames.length - 1)) * 100);
        if (this._pipProgressEl) this._pipProgressEl.style.width = `${pct.toFixed(1)}%`;

        this._pipFrameFloat += dt * 6.5; // Crisp 0.54x slow-motion!
        if (this._pipFrameFloat >= frames.length) {
          this._pipHoldEnd -= dt;
          if (this._pipHoldEnd <= 0) {
            this._hidePip();
          }
        }
      }
    }

    // 3. Advance Highlight Gallery player if open
    if (this._galleryOpen && this._clips.length > 0 && this._modalCtx) {
      const clip = this._clips[this._galleryIndex] || this._clips[0];
      if (clip && clip.frames.length > 0) {
        const fps = this._gallerySlowMo ? 6.0 : 12.0;
        this._galleryFrameFloat = (this._galleryFrameFloat + dt * fps) % clip.frames.length;
        const idx = Math.floor(this._galleryFrameFloat);
        this._modalCtx.drawImage(clip.frames[idx], 0, 0);
      }
    }
  }

  // -------------------------------------------------------------------------
  // Highlight Reel Gallery & Poster Export API
  // -------------------------------------------------------------------------

  getHighlights() {
    return this._clips.map((c) => ({
      id: c.id,
      kind: c.kind,
      badge: c.badge,
      accent: c.accent,
      score: c.score,
      recap: c.recap,
      empName: c.empName,
      timeLabel: c.timeLabel,
      frameCount: c.frames.length,
    }));
  }

  isPlayingPIP() {
    return Boolean(this._pipClip);
  }

  isGalleryOpen() {
    return this._galleryOpen;
  }

  getReplayCanvas() {
    return this._pipCanvas;
  }

  openGallery(selectIndex = 0) {
    if (!this._enabled || !this._modalEl) return;
    this._hidePip();
    this._galleryOpen = true;
    this._galleryIndex = Math.max(0, Math.min(selectIndex, Math.max(0, this._clips.length - 1)));
    this._galleryFrameFloat = 0;
    this._renderGalleryList();
    this._modalEl.classList.add('is-open');
    if (typeof document !== 'undefined' && document.pointerLockElement) {
      try { document.exitPointerLock(); } catch (_) { /* ignore */ }
    }
  }

  closeGallery() {
    this._galleryOpen = false;
    if (this._modalEl) this._modalEl.classList.remove('is-open');
  }

  toggleGallery() {
    if (this._galleryOpen) this.closeGallery();
    else this.openGallery(0);
  }

  _renderGalleryList() {
    if (!this._modalListEl) return;
    this._modalListEl.innerHTML = '';
    if (this._clips.length === 0) {
      this._modalBadgeEl.textContent = 'NO CLIPS RECORDED YET';
      this._modalTextEl.textContent = 'Land Roll-Catches, Heal Intercepts, Grab Slams, Guard Breaks, or KO Finishers during combat to record WorkLink AI Highlights.';
      return;
    }

    const active = this._clips[this._galleryIndex] || this._clips[0];
    this._modalBadgeEl.textContent = `${active.badge} · ${active.timeLabel} · ${active.camLabel}`;
    this._modalBadgeEl.style.color = active.accent;
    this._modalTextEl.textContent = active.recap;

    this._clips.forEach((clip, i) => {
      const btn = document.createElement('button');
      btn.className = `wl-reel-item${i === this._galleryIndex ? ' is-selected' : ''}`;
      btn.innerHTML = `
        <div class="wl-reel-item-top">
          <span style="color:${clip.accent}">${clip.badge}</span>
          <span style="color:#9ca3af">${clip.timeLabel}</span>
        </div>
        <div class="wl-reel-item-desc">${clip.recap}</div>
      `;
      btn.addEventListener('click', () => {
        this._galleryIndex = i;
        this._galleryFrameFloat = 0;
        this._renderGalleryList();
      });
      this._modalListEl.appendChild(btn);
    });
  }

  /**
   * Composes and downloads a crisp branded poster card of the selected highlight's peak frame.
   */
  downloadHighlightPoster(index = this._galleryIndex) {
    if (!this._enabled || this._clips.length === 0) return false;
    const clip = this._clips[index] || this._clips[0];
    const peakFrame = clip.frames[clip.peakFrameIndex] || clip.frames[clip.frames.length - 1];
    if (!peakFrame) return false;

    const out = document.createElement('canvas');
    out.width = 1280;
    out.height = 720;
    const ctx = out.getContext('2d');
    ctx.fillStyle = '#0a0c10';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.drawImage(peakFrame, 0, 0, 1280, 720);

    // Cinema bars & dark lower third
    const grad = ctx.createLinearGradient(0, 500, 0, 720);
    grad.addColorStop(0, 'rgba(8,10,14,0)');
    grad.addColorStop(1, 'rgba(8,10,14,0.92)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 500, 1280, 220);

    ctx.fillStyle = clip.accent;
    ctx.font = '700 22px monospace';
    ctx.fillText(`● WORKLINK MEETING HIGHLIGHT · ${clip.badge}`, 42, 622);

    ctx.fillStyle = '#f3f4f6';
    ctx.font = '600 26px sans-serif';
    ctx.fillText(clip.recap, 42, 662);

    ctx.fillStyle = '#9ca3af';
    ctx.font = '600 16px monospace';
    ctx.fillText(`OVERCLOCKED: THE LAST ALL-HANDS  |  VERDANT SILICON ($VRDT)  |  ${clip.timeLabel}`, 42, 694);

    try {
      const a = document.createElement('a');
      a.download = `overclocked-${clip.kind.toLowerCase()}-${clip.timeLabel.replace(':', '')}.png`;
      a.href = out.toDataURL('image/png');
      a.click();
      return true;
    } catch (_) {
      return false;
    }
  }

  resetRun() {
    this._clips.length = 0;
    this._pendingCapture = null;
    this._ringCount = 0;
    this._ringHead = 0;
    this._hidePip();
    this.closeGallery();
  }

  destroy() {
    this.dispose();
  }

  dispose() {
    this.detachEventBus();
    if (this._boundKeyDown && typeof window !== 'undefined') {
      window.removeEventListener('keydown', this._boundKeyDown, true);
      this._boundKeyDown = null;
    }
    this._pipEl?.remove();
    this._modalEl?.remove();
    this._camToastEl?.remove();
    this._ring.length = 0;
    this._clips.length = 0;
  }
}

export function createInstantReplay(options = {}) {
  return new InstantReplayEngine(options);
}

export default InstantReplayEngine;
