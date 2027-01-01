/**
 * WorkLink 1:1 Enterprise Video-Call Shell & 3D Jumbotron Compositor
 * Owner: Session 75 (Lead @meeting)
 *
 * Strictly Native ES Module (.js). Zero third-party brand names or logos.
 * Coordinates:
 *   - @76 MeetingTilesController (mounted into shell.tilesContainer)
 *   - @77 MeetingChatController  (mounted into shell.chatPanelContainer & shell.chatToastContainer)
 *   - @14/@12 Broadcast Camera   (shell.connectRenderer(renderer) / getStageCanvas() / getStageRect())
 *   - @2/@67 3D North Jumbotron  (shell.drawChromeToCanvas() / shell.getJumbotronCanvas())
 *   - @24/@80 Zero-overlap HUD   (updates :root --wl-top-inset / --wl-right-inset live)
 *   - @82-@87 Cinematics         (setMode, triggerOpeningWave, triggerPhase2Panic, setTakeover, setSoloVictory)
 */

import { EVENTS } from '../contracts/events.js';

const WORKLINK_CSS_HREF = new URL('./worklink.css', import.meta.url).href;

// Canonical 13-employee roster synced 1:1 with live src/employees/roster/emp-*.js, meeting-tiles.js & dialogue.js
export const CANONICAL_ROSTER = Object.freeze([
  { id: 'emp-01-devon', name: 'Devon Park', role: 'Summer Intern', secret: false },
  { id: 'emp-02-chloe', name: 'Chloe Bennett', role: 'UX Designer', secret: false },
  { id: 'emp-03-marcus', name: 'Marcus Vance', role: 'Growth Hacker', secret: false },
  { id: 'emp-04-priya', name: 'Priya Nair', role: 'DevOps Engineer', secret: false },
  { id: 'emp-05-toby', name: 'Toby Brooks', role: 'Product Manager', secret: false },
  { id: 'emp-06-elena', name: 'Elena Novak', role: 'Sr. Graphics Eng', secret: false },
  { id: 'emp-07-darius', name: 'Darius Grant', role: 'Staff Security Engineer', secret: false },
  { id: 'emp-08-sora', name: 'Sora Takahashi', role: 'Principal ML', secret: false },
  { id: 'emp-09-gideon', name: 'Gideon Shaw', role: 'Distinguished Architect', secret: false },
  { id: 'emp-10-maren', name: 'Maren Lindqvist', role: 'Co-Founder & Fellow', secret: false },
  { id: 'emp-11-auditor', name: 'Quinn Hale', role: 'Chief Compliance Auditor', secret: true },
  { id: 'emp-12-hank', name: 'Hank Kowalski', role: 'Building Ops Lead', secret: true },
  { id: 'emp-13-kyle', name: 'Kyle Briggs', role: 'Night-Shift QA', secret: true }
]);

const ROSTER_BY_ID = new Map(CANONICAL_ROSTER.map((e) => [e.id, e]));

export function normalizeWorkLinkId(raw) {
  if (!raw) return '';
  if (typeof raw === 'object') return normalizeWorkLinkId(raw.id || raw.employeeId || raw.name);
  const s = String(raw).trim().toLowerCase().replace(/_/g, '-');
  if (ROSTER_BY_ID.has(s)) return s;
  for (const entry of CANONICAL_ROSTER) {
    const first = entry.name.split(' ')[0].toLowerCase();
    const num = entry.id.slice(4, 6);
    if (s === first || s === `emp-${num}` || s === num || s === String(Number(num)) || s.includes(first)) {
      return entry.id;
    }
  }
  if (s.includes('auditor') || s.includes('quinn')) return 'emp-11-auditor';
  if (s.includes('hank')) return 'emp-12-hank';
  if (s.includes('kyle')) return 'emp-13-kyle';
  return s;
}

const SVG_ICONS = {
  brand: `<svg viewBox="0 0 20 20" width="14" height="14" fill="none" aria-hidden="true">
    <path d="M5.2 6.2L10 3.5L14.8 6.2V11.8L10 14.5L5.2 11.8V6.2Z" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/>
    <circle cx="10" cy="9" r="2.1" fill="#fff"/>
    <path d="M7.2 15.8H12.8" stroke="#c8cbff" stroke-width="1.5" stroke-linecap="round"/>
  </svg>`,
  shield: `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true">
    <path d="M8 1.6L13.2 3.7V7.8C13.2 11.1 10.9 13.7 8 14.6C5.1 13.7 2.8 11.1 2.8 7.8V3.7L8 1.6Z" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/>
    <path d="M5.8 8.1L7.3 9.6L10.4 6.5" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`,
  chat: `<svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true">
    <path d="M10 3C6.13 3 3 5.91 3 9.5C3 11.09 3.62 12.55 4.65 13.68L3.7 16.8L7.02 15.62C7.94 15.87 8.95 16 10 16C13.87 16 17 13.09 17 9.5C17 5.91 13.87 3 10 3Z" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"/>
    <path d="M7 8.2H13M7 11H11" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
  </svg>`,
  people: `<svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true">
    <circle cx="9.2" cy="6.6" r="2.9" stroke="currentColor" stroke-width="1.45"/>
    <path d="M4.2 15.8C4.2 13.2 6.4 11.5 9.2 11.5C12 11.5 14.2 13.2 14.2 15.8" stroke="currentColor" stroke-width="1.45" stroke-linecap="round"/>
  </svg>`,
  raise: `<svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true">
    <path d="M7.5 10.5V5.2C7.5 4.54 8.04 4 8.7 4C9.36 4 9.9 4.54 9.9 5.2V9.4M9.9 9.4V4.5C9.9 3.84 10.44 3.3 11.1 3.3C11.76 3.3 12.3 3.84 12.3 4.5V9.6M12.3 9.6V5.6C12.3 4.94 12.84 4.4 13.5 4.4C14.16 4.4 14.7 4.94 14.7 5.6V11.8C14.7 14.7 12.55 16.8 9.85 16.8C7.6 16.8 6.1 15.55 5.15 13.5L3.9 10.8C3.6 10.18 3.9 9.44 4.52 9.18C5.1 8.94 5.77 9.2 6.08 9.75L7.5 12" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`,
  react: `<svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true">
    <circle cx="10" cy="10" r="6.8" stroke="currentColor" stroke-width="1.45"/>
    <circle cx="7.6" cy="8.4" r="0.9" fill="currentColor"/>
    <circle cx="12.4" cy="8.4" r="0.9" fill="currentColor"/>
    <path d="M7.1 11.8C7.8 13.1 8.85 13.7 10 13.7C11.15 13.7 12.2 13.1 12.9 11.8" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
  </svg>`,
  view: `<svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true">
    <rect x="3.5" y="4" width="13" height="12" rx="1.8" stroke="currentColor" stroke-width="1.45"/>
    <path d="M10 4V16M3.5 10H16.5" stroke="currentColor" stroke-width="1.35"/>
  </svg>`,
  controls: `<svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true">
    <path d="M10 3L15.4 5.2V9.6C15.4 13.1 13.1 15.9 10 16.9C6.9 15.9 4.6 13.1 4.6 9.6V5.2L10 3Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>
    <circle cx="12.8" cy="13.2" r="2" fill="#1f1f1f" stroke="currentColor" stroke-width="1.3"/>
  </svg>`,
  notes: `<svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true">
    <rect x="4.5" y="3.5" width="11" height="13" rx="1.6" stroke="currentColor" stroke-width="1.4"/>
    <path d="M7.2 7.2H12.8M7.2 10H12.8M7.2 12.8H10.5" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/>
  </svg>`,
  rooms: `<svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true">
    <rect x="4" y="4" width="10" height="10" rx="2" stroke="currentColor" stroke-width="1.4"/>
    <rect x="8.5" y="8.5" width="7.5" height="7.5" rx="1.8" fill="#1f1f1f" stroke="currentColor" stroke-width="1.4"/>
  </svg>`,
  apps: `<svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true">
    <rect x="4" y="4" width="12" height="12" rx="2.2" stroke="currentColor" stroke-width="1.45"/>
    <path d="M10 7V13M7 10H13" stroke="currentColor" stroke-width="1.45" stroke-linecap="round"/>
  </svg>`,
  more: `<svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true">
    <circle cx="5.2" cy="10" r="1.25" fill="currentColor"/>
    <circle cx="10" cy="10" r="1.25" fill="currentColor"/>
    <circle cx="14.8" cy="10" r="1.25" fill="currentColor"/>
  </svg>`,
  camera: `<svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true">
    <rect x="2.8" y="5.5" width="10.2" height="9" rx="1.8" fill="currentColor"/>
    <path d="M13.6 8.3L17.2 6.2V13.8L13.6 11.7V8.3Z" fill="currentColor"/>
  </svg>`,
  cameraOff: `<svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true">
    <rect x="2.8" y="5.5" width="10.2" height="9" rx="1.8" fill="currentColor" opacity="0.72"/>
    <path d="M13.6 8.3L17.2 6.2V13.8L13.6 11.7V8.3Z" fill="currentColor" opacity="0.72"/>
    <path d="M3.2 3.2L16.8 16.8" stroke="#ff7b8a" stroke-width="1.8" stroke-linecap="round"/>
  </svg>`,
  mic: `<svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true">
    <rect x="7.4" y="3.2" width="5.2" height="8.4" rx="2.6" fill="currentColor"/>
    <path d="M5.2 9.8C5.2 12.45 7.35 14.5 10 14.5C12.65 14.5 14.8 12.45 14.8 9.8M10 14.5V17M7.4 17H12.6" stroke="currentColor" stroke-width="1.45" stroke-linecap="round"/>
  </svg>`,
  micOff: `<svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true">
    <rect x="7.4" y="3.2" width="5.2" height="8.4" rx="2.6" fill="currentColor" opacity="0.68"/>
    <path d="M5.2 9.8C5.2 12.45 7.35 14.5 10 14.5C12.65 14.5 14.8 12.45 14.8 9.8M10 14.5V17M3.4 3.4L16.6 16.6" stroke="#ff7b8a" stroke-width="1.6" stroke-linecap="round"/>
  </svg>`,
  share: `<svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true">
    <rect x="3" y="4.2" width="14" height="11.6" rx="2" fill="currentColor"/>
    <path d="M10 13V7.3M7.4 9.7L10 7.1L12.6 9.7" stroke="#1f1f1f" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`,
  hangup: `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" aria-hidden="true">
    <path d="M3.2 11.4C4.9 9.5 7.3 8.5 10 8.5C12.7 8.5 15.1 9.5 16.8 11.4C17.2 11.85 17.2 12.5 16.75 12.95L15.45 14.15C15.05 14.5 14.42 14.5 14 14.15L12.45 12.85C12.22 12.65 12.15 12.32 12.26 12.04L12.6 11.15C11.78 10.85 10.9 10.7 10 10.7C9.1 10.7 8.22 10.85 7.4 11.15L7.74 12.04C7.85 12.32 7.78 12.65 7.55 12.85L6 14.15C5.58 14.5 4.95 14.5 4.55 14.15L3.25 12.95C2.8 12.5 2.8 11.85 3.2 11.4Z" fill="#ffffff"/>
  </svg>`,
  chevron: `<svg viewBox="0 0 12 12" width="10" height="10" class="wl-tb-chevron" fill="none" aria-hidden="true">
    <path d="M3 4.5L6 7.5L9 4.5" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`,
  transcript: `<svg viewBox="0 0 18 18" width="15" height="15" fill="none" aria-hidden="true">
    <rect x="2.5" y="3" width="13" height="12" rx="1.6" stroke="currentColor" stroke-width="1.35"/>
    <path d="M5.2 6.8H12.8M5.2 9.4H12.8M5.2 12H9.5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
  </svg>`,
  soloUser: `<svg viewBox="0 0 28 28" width="26" height="26" fill="none" aria-hidden="true">
    <circle cx="14" cy="10" r="4.6" stroke="currentColor" stroke-width="1.7"/>
    <path d="M6.2 22.8C6.2 18.9 9.7 16.4 14 16.4C18.3 16.4 21.8 18.9 21.8 22.8" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
  </svg>`
};

function ensureWorkLinkStylesheet() {
  if (typeof document === 'undefined') return;
  const existing = document.querySelector('link[data-wl-css="true"]');
  if (existing) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = WORKLINK_CSS_HREF;
  link.dataset.wlCss = 'true';
  document.head.appendChild(link);
}

function formatElapsed(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  return hrs > 0 ? `${hrs}:${mm}:${ss}` : `${mm}:${ss}`;
}

function initialsOf(name) {
  const parts = String(name || '?').trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export class WorkLinkShell {
  constructor(rootEl = null, opts = {}) {
    this.opts = opts;
    this.mode = 'hidden';
    this.elapsedSec = Number.isFinite(opts.initialElapsedSec) ? opts.initialElapsedSec : 14;
    this.meetingTitle = opts.meetingTitle || 'All-Hands: Strategic Restructuring';
    this.presenterName = opts.presenterName || 'Jett Mercer';
    this.presenterRole = opts.presenterRole || 'Organizer';

    this._roster = CANONICAL_ROSTER.filter((e) => !e.secret).map((e) => ({ ...e, state: 'waiting' }));
    this.totalCount = this._roster.length;
    this.aliveCount = this.totalCount;

    this.chatDrawerOpen = false;
    this.pipVisible = opts.pipVisible !== false;
    this.reactTrayOpen = false;
    this.micMuted = false;
    this.cameraOn = true;
    this.handRaised = false;
    this.bossSpeaking = false;
    this.phase = 1;
    this.unreadCount = 0;
    this.soloSubtitle = 'Waiting for others to join...';
    this.activeFighterId = null;

    this.callbacks = {
      onLeaveClick: opts.onLeaveClick || null,
      onChatToggle: opts.onChatToggle || null,
      onViewToggle: opts.onViewToggle || null,
      onControlsClick: opts.onControlsClick || null,
      onReactClick: opts.onReactClick || null
    };

    // Attached sub-controllers (@76, @77, @80, @79, @12)
    this.tilesController = null;
    this.chatController = null;
    this.overlaysController = null;
    this.menusController = null;
    this._renderer = null;
    this._eventBus = null;
    this._busUnsubs = [];
    this._keydownHandler = null;

    // Internal fallback message buffer (yields to @77 when attached)
    this._fallbackMessages = [
      { senderName: 'WorkLink', text: 'Recording and live transcript started.', kind: 'system', time: '9:00 AM' }
    ];
    this._jumbotronCanvas = null;
    this._jumbotronCtx = null;
    this._jumbotronDirty = true;
    this._surgeTimeout = null;
    this._bossSpeakTimeout = null;
    this._lobbyToastTimeout = null;
    this._lastTakeoverAt = 0;

    if (typeof document !== 'undefined') {
      ensureWorkLinkStylesheet();
      this._buildDOM(rootEl);
      this._bindKeyboardShortcuts();
      this.setMode(opts.initialMode || 'hidden');
    }
  }

  _buildDOM(rootEl) {
    let el = rootEl || document.getElementById('worklink-root') || document.getElementById('meeting-layer');
    if (!el) {
      el = document.createElement('div');
      el.id = 'worklink-root';
      document.body.appendChild(el);
    }
    this.root = el;
    this.root.className = 'wl-shell wl-mode-hidden';
    this.root.dataset.testid = 'worklink-root';
    this.root.dataset.chatOpen = 'false';

    this.root.innerHTML = `
      <header class="wl-topbar" role="toolbar" aria-label="WorkLink meeting controls">
        <div class="wl-tb-left">
          <span class="wl-brand-mark" title="WorkLink">${SVG_ICONS.brand}</span>
          <span class="wl-meeting-title" data-wl-title></span>
          <span class="wl-tb-sep-dot" aria-hidden="true"></span>
          <span class="wl-status-cluster">
            <span class="wl-shield-icon" title="Encrypted WorkLink Session">${SVG_ICONS.shield}</span>
            <span class="wl-rec-indicator"><span class="wl-rec-dot"></span>REC</span>
            <span class="wl-timer" data-wl-timer>00:14</span>
          </span>
        </div>

        <div class="wl-tb-right">
          <button type="button" class="wl-tb-btn" data-wl-btn="chat" data-active="false" title="Meeting chat (C)">
            <span class="wl-tb-icon">${SVG_ICONS.chat}<span class="wl-unread-badge" data-wl-unread data-count="0">0</span></span>
            <span class="wl-tb-label">Chat</span>
          </button>

          <button type="button" class="wl-tb-btn" data-wl-btn="people" title="Remaining participants">
            <span class="wl-tb-icon">${SVG_ICONS.people}<span class="wl-count-sup" data-wl-people data-testid="worklink-people-count">11</span></span>
            <span class="wl-tb-label">People</span>
          </button>

          <button type="button" class="wl-tb-btn" data-wl-btn="raise" data-hand-active="false" title="Raise hand">
            <span class="wl-tb-icon">${SVG_ICONS.raise}</span>
            <span class="wl-tb-label">Raise</span>
          </button>

          <div class="wl-react-anchor">
            <button type="button" class="wl-tb-btn" data-wl-btn="react" title="Send reaction">
              <span class="wl-tb-icon">${SVG_ICONS.react}</span>
              <span class="wl-tb-label">React</span>
            </button>
            <div class="wl-react-popover" data-wl-react-popover data-open="false" role="menu" aria-label="Reactions">
              <button type="button" class="wl-react-pick" data-emoji="👍" title="Like">👍</button>
              <button type="button" class="wl-react-pick" data-emoji="👏" title="Applause">👏</button>
              <button type="button" class="wl-react-pick" data-emoji="😱" title="Surprised">😱</button>
              <button type="button" class="wl-react-pick" data-emoji="🔥" title="Fire">🔥</button>
              <button type="button" class="wl-react-pick" data-emoji="💀" title="Speechless">💀</button>
            </div>
          </div>

          <button type="button" class="wl-tb-btn" data-wl-btn="view" data-active="true" title="Toggle live broadcast cam (V)">
            <span class="wl-tb-icon">${SVG_ICONS.view}</span>
            <span class="wl-tb-label">View</span>
          </button>

          <button type="button" class="wl-tb-btn wl-tb-full-only" data-wl-btn="controls" title="Controls">
            <span class="wl-tb-icon">${SVG_ICONS.controls}</span>
            <span class="wl-tb-label">Controls</span>
          </button>

          <button type="button" class="wl-tb-btn wl-tb-full-only" data-wl-btn="notes" title="Meeting notes">
            <span class="wl-tb-icon">${SVG_ICONS.notes}</span>
            <span class="wl-tb-label">Notes</span>
          </button>

          <button type="button" class="wl-tb-btn wl-tb-full-only" data-wl-btn="rooms" title="Breakout rooms">
            <span class="wl-tb-icon">${SVG_ICONS.rooms}</span>
            <span class="wl-tb-label">Rooms</span>
          </button>

          <button type="button" class="wl-tb-btn wl-tb-full-only" data-wl-btn="apps" title="Apps">
            <span class="wl-tb-icon">${SVG_ICONS.apps}</span>
            <span class="wl-tb-label">Apps</span>
          </button>

          <button type="button" class="wl-tb-btn wl-tb-full-only" data-wl-btn="more" title="More actions">
            <span class="wl-tb-icon">${SVG_ICONS.more}</span>
            <span class="wl-tb-label">More</span>
          </button>

          <span class="wl-tb-divider" aria-hidden="true"></span>

          <button type="button" class="wl-tb-btn" data-wl-btn="camera" data-active="false" title="Camera">
            <span class="wl-tb-icon" data-wl-cam-icon>${SVG_ICONS.camera}${SVG_ICONS.chevron}</span>
            <span class="wl-tb-label">Camera</span>
          </button>

          <button type="button" class="wl-tb-btn" data-wl-btn="mic" data-active="false" data-speaking="false" title="Microphone">
            <span class="wl-tb-icon" data-wl-mic-icon>${SVG_ICONS.mic}${SVG_ICONS.chevron}</span>
            <span class="wl-tb-label">Mic</span>
          </button>

          <button type="button" class="wl-tb-btn wl-tb-btn-share" data-wl-btn="share" data-sharing="true" title="Presenting Prism Penthouse Live Feed">
            <span class="wl-tb-icon">${SVG_ICONS.share}</span>
            <span class="wl-tb-label">Share</span>
          </button>

          <span class="wl-tb-divider" aria-hidden="true"></span>

          <div class="wl-leave-wrap">
            <button type="button" class="wl-leave-btn" data-wl-btn="leave" data-testid="worklink-leave" title="Pause / Leave meeting (Esc)">
              <span class="wl-leave-main">${SVG_ICONS.hangup}<span class="wl-leave-inline-text">Leave</span></span>
              <span class="wl-leave-split">${SVG_ICONS.chevron}</span>
            </button>
            <span class="wl-leave-sublabel">Leave</span>
          </div>
        </div>
      </header>

      <div class="wl-workspace">
        <div class="wl-stage-column">
          <div class="wl-top-gallery" data-wl-top-gallery></div>

          <div class="wl-stage-viewport" data-wl-stage-viewport>
            <div class="wl-stage-inner-border" aria-hidden="true"></div>

            <div class="wl-transcription-toast" data-wl-transcription data-visible="false">
              <span class="wl-transcription-toast-icon">${SVG_ICONS.transcript}</span>
              <div>
                <div class="wl-transcription-toast-title" data-wl-trans-title>Transcription has started</div>
                <div class="wl-transcription-toast-body" data-wl-trans-body>
                  Let everyone know they're being transcribed and archived under the Verdant Silicon Restructuring Policy.
                </div>
              </div>
              <button type="button" class="wl-transcription-close" data-wl-trans-close aria-label="Dismiss">&times;</button>
            </div>

            <div class="wl-lobby-toast" data-wl-lobby-toast data-visible="false">
              <span class="wl-lobby-dot"></span>
              <span data-wl-lobby-text></span>
            </div>

            <div class="wl-presenter-pill" data-wl-presenter-pill>
              <span class="wl-presenter-speaking-dot" data-wl-presenter-dot></span>
              <span data-wl-presenter-name></span>
              <span class="wl-presenter-role" data-wl-presenter-role></span>
            </div>

            <div class="wl-solo-stage" data-wl-solo-stage data-testid="worklink-solo-notice">
              <div class="wl-solo-card worklink-solo-banner">
                <div class="wl-solo-avatar-ring">${SVG_ICONS.soloUser}</div>
                <div class="wl-solo-headline" data-testid="worklink-solo-message">You're the only one here.</div>
                <div class="wl-solo-sub" data-wl-solo-sub>Waiting for others to join...</div>
                <div class="wl-solo-deadpan-actions">
                  <span class="wl-solo-ghost-pill">0 direct reports online</span>
                  <span class="wl-solo-ghost-pill">Copy severance link</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <aside class="wl-combat-rail" aria-label="Meeting participants">
          <div class="wl-pip-box" data-wl-pip-box data-visible="true">
            <canvas id="worklink-stage-canvas" class="wl-stage-canvas" width="640" height="360" data-testid="worklink-stage-canvas"></canvas>
            <span class="wl-pip-live-badge"><span class="wl-pip-live-dot"></span>LIVE</span>
            <span class="wl-pip-name" data-wl-pip-name>Prism Penthouse Cam</span>
          </div>
          <div class="wl-tiles-mount" data-wl-rail-tiles></div>
          <div class="wl-rail-footer">
            <span class="wl-rail-alive-pill" data-wl-rail-count>10 / 10 left</span>
            <span class="wl-rail-hint" data-wl-rail-hint>[V] Cam</span>
          </div>
        </aside>

        <aside class="wl-chat-drawer" aria-label="Meeting chat">
          <div class="wl-chat-panel-mount" data-wl-chat-panel></div>
        </aside>
      </div>

      <div class="wl-toast-mount" data-wl-toast-mount></div>
      <div class="wl-reactions-layer" data-wl-reactions></div>
    `;

    // Element handles
    this._titleEl = this.root.querySelector('[data-wl-title]');
    this._timerEl = this.root.querySelector('[data-wl-timer]');
    this._peopleEl = this.root.querySelector('[data-wl-people]');
    this._unreadEl = this.root.querySelector('[data-wl-unread]');
    this._railCountEl = this.root.querySelector('[data-wl-rail-count]');
    this._topGalleryEl = this.root.querySelector('[data-wl-top-gallery]');
    this._railTilesEl = this.root.querySelector('[data-wl-rail-tiles]');
    this._stageViewportEl = this.root.querySelector('[data-wl-stage-viewport]');
    this._pipBoxEl = this.root.querySelector('[data-wl-pip-box]');
    this._pipNameEl = this.root.querySelector('[data-wl-pip-name]');
    this.stageCanvas = this.root.querySelector('#worklink-stage-canvas');
    this.chatPanelContainer = this.root.querySelector('[data-wl-chat-panel]');
    this.chatToastContainer = this.root.querySelector('[data-wl-toast-mount]');
    this.soloStageContainer = this.root.querySelector('[data-wl-solo-stage]');
    this._soloSubEl = this.root.querySelector('[data-wl-solo-sub]');
    this._presenterNameEl = this.root.querySelector('[data-wl-presenter-name]');
    this._presenterRoleEl = this.root.querySelector('[data-wl-presenter-role]');
    this._presenterDotEl = this.root.querySelector('[data-wl-presenter-dot]');
    this._transcriptionEl = this.root.querySelector('[data-wl-transcription]');
    this._transTitleEl = this.root.querySelector('[data-wl-trans-title]');
    this._transBodyEl = this.root.querySelector('[data-wl-trans-body]');
    this._lobbyToastEl = this.root.querySelector('[data-wl-lobby-toast]');
    this._lobbyTextEl = this.root.querySelector('[data-wl-lobby-text]');
    this._reactPopoverEl = this.root.querySelector('[data-wl-react-popover]');
    this._reactionsEl = this.root.querySelector('[data-wl-reactions]');

    // Unified tiles mount container that moves cleanly between top gallery and right rail
    this.tilesContainer = document.createElement('div');
    this.tilesContainer.className = 'wl-tiles-mount';
    this.tilesContainer.dataset.testid = 'worklink-tiles-container';
    this._railTilesEl.appendChild(this.tilesContainer);

    this._renderFallbackTiles();
    this._renderFallbackChat();
    this._syncHeaderTexts();
    this._bindButtons();
  }

  _bindButtons() {
    const btn = (name) => this.root.querySelector(`[data-wl-btn="${name}"]`);
    this._chatBtn = btn('chat');
    this._raiseBtn = btn('raise');
    this._viewBtn = btn('view');
    this._camBtn = btn('camera');
    this._micBtn = btn('mic');

    this._chatBtn?.addEventListener('click', () => this.toggleChatDrawer());
    this._viewBtn?.addEventListener('click', () => this.togglePip());
    this._raiseBtn?.addEventListener('click', () => {
      this.handRaised = !this.handRaised;
      this._raiseBtn.dataset.handActive = String(this.handRaised);
      if (this.handRaised) this.spawnReaction('✋', 1);
    });
    btn('react')?.addEventListener('click', (ev) => {
      ev.stopPropagation();
      this.reactTrayOpen = !this.reactTrayOpen;
      if (this._reactPopoverEl) this._reactPopoverEl.dataset.open = String(this.reactTrayOpen);
    });
    this._reactPopoverEl?.querySelectorAll('.wl-react-pick').forEach((pick) => {
      pick.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const emoji = pick.dataset.emoji || '👍';
        this.reactTrayOpen = false;
        this._reactPopoverEl.dataset.open = 'false';
        this.spawnReaction(emoji, 3);
        this.callbacks.onReactClick?.(emoji);
        this._eventBus?.emit?.('worklink:react', { emoji, count: 3, fromBoss: true });
      });
    });
    btn('controls')?.addEventListener('click', () => this.callbacks.onControlsClick?.());
    this._camBtn?.addEventListener('click', () => {
      this.cameraOn = !this.cameraOn;
      const iconHost = this.root.querySelector('[data-wl-cam-icon]');
      if (iconHost) iconHost.innerHTML = `${this.cameraOn ? SVG_ICONS.camera : SVG_ICONS.cameraOff}${SVG_ICONS.chevron}`;
    });
    this._micBtn?.addEventListener('click', () => {
      this.micMuted = !this.micMuted;
      const iconHost = this.root.querySelector('[data-wl-mic-icon]');
      if (iconHost) iconHost.innerHTML = `${this.micMuted ? SVG_ICONS.micOff : SVG_ICONS.mic}${SVG_ICONS.chevron}`;
    });
    btn('leave')?.addEventListener('click', () => {
      this.callbacks.onLeaveClick?.();
    });
    this.root.querySelector('[data-wl-trans-close]')?.addEventListener('click', () => {
      this.setTranscriptionBanner(false);
    });
  }

  _bindKeyboardShortcuts() {
    if (typeof window === 'undefined') return;
    this._keydownHandler = (e) => {
      if (this.mode !== 'combat') return;
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      // C cancels a blow in the fight, so it doesn't open the chat as well
      if (e.code === 'KeyV') this.togglePip();
    };
    window.addEventListener('keydown', this._keydownHandler);
  }

  _syncHeaderTexts() {
    if (!this.root) return;
    if (this._titleEl) this._titleEl.textContent = this.meetingTitle;
    if (this._timerEl) this._timerEl.textContent = formatElapsed(this.elapsedSec);
    // Participant count includes Boss (+1) matching authentic meeting roster counts
    const displayPeople = this.mode === 'victory-alone' ? 1 : Math.max(1, this.aliveCount + 1);
    if (this._peopleEl) this._peopleEl.textContent = String(displayPeople);
    if (this._railCountEl) {
      this._railCountEl.textContent = `${this.aliveCount} / ${this.totalCount} left`;
    }
    if (this._presenterNameEl) this._presenterNameEl.textContent = this.presenterName;
    if (this._presenterRoleEl) {
      this._presenterRoleEl.textContent = this.presenterRole ? `(${this.presenterRole})` : '';
    }
    if (this._pipNameEl) {
      this._pipNameEl.textContent = `${this.presenterName} · Live Cam`;
    }
    if (this._unreadEl) {
      this._unreadEl.dataset.count = String(this.unreadCount);
      this._unreadEl.textContent = this.unreadCount > 9 ? '9+' : String(this.unreadCount);
    }
    const isFullLike =
      this.mode === 'full' ||
      this.mode === 'opening' ||
      this.mode === 'takeover' ||
      this.mode === 'victory-alone';
    if (this._chatBtn) {
      this._chatBtn.dataset.active = String(isFullLike || this.chatDrawerOpen);
    }
    if (this._viewBtn) {
      this._viewBtn.dataset.active = String(this.mode === 'combat' && this.pipVisible);
    }
  }

  _updateCssInsets() {
    if (typeof document === 'undefined') return;
    const style = document.documentElement.style;
    if (this.mode === 'hidden') {
      style.setProperty('--wl-top-inset', '0px');
      style.setProperty('--wl-stage-top', '0px');
      style.setProperty('--wl-right-inset', '0px');
      style.setProperty('--wl-bottom-inset', '0px');
      style.setProperty('--wl-left-inset', '0px');
    } else if (this.mode === 'combat') {
      style.setProperty('--wl-top-inset', '36px');
      style.setProperty('--wl-stage-top', '36px');
      style.setProperty('--wl-right-inset', this.chatDrawerOpen ? '480px' : '164px');
      style.setProperty('--wl-bottom-inset', '0px');
      style.setProperty('--wl-left-inset', '0px');
    } else {
      const hasTopGallery = this.mode === 'full' || this.mode === 'opening' || this.mode === 'takeover';
      style.setProperty('--wl-top-inset', '48px');
      style.setProperty('--wl-stage-top', hasTopGallery ? '198px' : '48px');
      style.setProperty('--wl-right-inset', '340px');
      style.setProperty('--wl-bottom-inset', '0px');
      style.setProperty('--wl-left-inset', '0px');
    }
  }

  _placeTilesContainer() {
    if (!this.tilesContainer) return;
    const isFullGallery = this.mode === 'full' || this.mode === 'opening' || this.mode === 'takeover';
    const targetParent = isFullGallery ? this._topGalleryEl : this._railTilesEl;
    if (targetParent && this.tilesContainer.parentNode !== targetParent) {
      targetParent.appendChild(this.tilesContainer);
    }
    if (this.tilesController?.setLayout) {
      if (this.mode === 'victory-alone') {
        this.tilesController.setLayout('solo');
      } else if (isFullGallery) {
        this.tilesController.setLayout('top');
      } else {
        this.tilesController.setLayout('rail');
      }
    }
  }

  // Convenient getters for cinematics & external callers (`ctx.worklink.tiles`, `ctx.worklink.chat`)
  get tiles() { return this.tilesController; }
  get chat() { return this.chatController; }
  get overlays() { return this.overlaysController; }
  get menus() { return this.menusController; }

  // --------------------------------------------------------------------------
  // PUBLIC CONTROLLER ATTACHMENT, RENDERER HOOK & CALLBACKS
  // --------------------------------------------------------------------------

  setCallbacks(callbacks = {}) {
    Object.assign(this.callbacks, callbacks);
  }

  /**
   * Connects @12 renderer so the WorkLink PIP <canvas> receives zero-stall
   * 30Hz GPU-accelerated blits of @14's live cinematic broadcast camera!
   */
  connectRenderer(renderer) {
    this._renderer = renderer || null;
    if (renderer && this.stageCanvas) {
      if (typeof renderer.setBroadcastCanvas === 'function') {
        renderer.setBroadcastCanvas(this.pipVisible ? this.stageCanvas : null);
      }
    }
  }

  attachControllers({ tiles = null, chat = null, overlays = null, menus = null } = {}) {
    if (tiles) {
      this.tilesController = tiles;
      if (this.tilesContainer) {
        this.tilesContainer.innerHTML = '';
        if (typeof tiles.mount === 'function') {
          tiles.mount(this.tilesContainer, { layout: this.mode === 'combat' ? 'rail' : 'top' });
        }
      }
      this._placeTilesContainer();
    }
    if (chat) {
      this.chatController = chat;
      // Compatibility alias so scene-defeat.js (`chat.pushMessage(...)`) works 1:1 with `chat.postMessage(...)`
      if (typeof chat.pushMessage !== 'function' && typeof chat.postMessage === 'function') {
        chat.pushMessage = (msg) => chat.postMessage(msg);
      }
      if (this.chatPanelContainer) {
        this.chatPanelContainer.innerHTML = '';
      }
      if (typeof chat.mount === 'function') {
        chat.mount(this.chatPanelContainer, this.chatToastContainer);
      }
      // Wire @76 avatar dataURLs straight into @77 chat avatars automatically!
      if (this.tilesController && typeof chat.setAvatarProvider === 'function') {
        const provider =
          this.tilesController.getAvatarDataURL ||
          this.tilesController.getEmployeeAvatarDataURL;
        if (typeof provider === 'function') {
          chat.setAvatarProvider((id, size) => provider.call(this.tilesController, id, size));
        }
      }
      this._syncChatMode();
    } else if (tiles && this.chatController && typeof this.chatController.setAvatarProvider === 'function') {
      const provider = tiles.getAvatarDataURL || tiles.getEmployeeAvatarDataURL;
      if (typeof provider === 'function') {
        this.chatController.setAvatarProvider((id, size) => provider.call(tiles, id, size));
      }
    }
    if (overlays) this.overlaysController = overlays;
    if (menus) this.menusController = menus;
    this._jumbotronDirty = true;
  }

  // --------------------------------------------------------------------------
  // MODE & STATE API (for @5, @11, @82-@87)
  // --------------------------------------------------------------------------

  setMode(mode) {
    const valid = new Set(['hidden', 'combat', 'full', 'opening', 'takeover', 'victory-alone']);
    const next = valid.has(mode) ? mode : 'combat';
    const prev = this.mode;
    this.mode = next;
    // Entering combat from opening/menu/full ALWAYS collapses the side chat drawer so 88.4% stays clear!
    if (next === 'combat' && prev !== 'combat') {
      this.chatDrawerOpen = false;
      if (this.root) this.root.dataset.chatOpen = 'false';
      if (this._chatBtn) this._chatBtn.dataset.active = 'false';
    }
    if (this.root) {
      this.root.className = `wl-shell wl-mode-${next}${this.phase === 2 ? ' wl-phase2-active' : ''}`;
    }
    if (this._reactPopoverEl) {
      this.reactTrayOpen = false;
      this._reactPopoverEl.dataset.open = 'false';
    }
    this._placeTilesContainer();
    this._syncChatMode();
    this._updateCssInsets();
    this._syncHeaderTexts();

    if (next === 'opening') {
      this.clearLobbyNotice();
      this.setTranscriptionBanner(
        true,
        "Let everyone know they're being transcribed and archived under the Verdant Silicon Restructuring Policy."
      );
    } else if (next === 'combat') {
      this.setTranscriptionBanner(false);
    } else if (next === 'victory-alone' || next === 'hidden') {
      this.setTranscriptionBanner(false);
      this.clearLobbyNotice();
      if (next === 'victory-alone') {
        this.aliveCount = 0;
        this._syncHeaderTexts();
      }
    }
    this._jumbotronDirty = true;
  }

  setMeetingTitle(title) {
    this.meetingTitle = String(title || 'All-Hands: Strategic Restructuring');
    this._syncHeaderTexts();
    this._jumbotronDirty = true;
  }

  setPresenter(name, roleTag = 'Organizer') {
    this.presenterName = String(name || 'Jett Mercer');
    this.presenterRole = roleTag == null ? '' : String(roleTag);
    this._syncHeaderTexts();
    this._jumbotronDirty = true;
  }

  setBossSpeaking(speaking, autoClearMs = 0) {
    this.bossSpeaking = Boolean(speaking);
    if (this._micBtn) this._micBtn.dataset.speaking = String(this.bossSpeaking);
    if (this._presenterDotEl) this._presenterDotEl.dataset.speaking = String(this.bossSpeaking);
    clearTimeout(this._bossSpeakTimeout);
    if (this.bossSpeaking && autoClearMs > 0) {
      this._bossSpeakTimeout = setTimeout(() => this.setBossSpeaking(false), autoClearMs);
    }
  }

  setRoster(roster = []) {
    if (Array.isArray(roster) && roster.length > 0) {
      this._roster = roster.map((item, idx) => {
        const id = normalizeWorkLinkId(typeof item === 'string' ? item : item.id || `emp-${idx + 1}`);
        const canonical = ROSTER_BY_ID.get(id);
        return {
          id,
          name: (typeof item === 'object' && (item.fullName || item.name)) || canonical?.name || id,
          role: (typeof item === 'object' && (item.role || item.title)) || canonical?.role || `Employee #${idx + 1}`,
          state: (typeof item === 'object' && item.state) || 'waiting'
        };
      });
      this.totalCount = this._roster.length;
      this.aliveCount = this._roster.filter((e) => e.state !== 'defeated' && e.state !== 'dark' && e.state !== 'left').length;
    }
    const ids = this._roster.map((e) => e.id);
    this.tilesController?.setRoster?.(ids);
    this.chatController?.setRoster?.(ids);
    if (!this.tilesController) this._renderFallbackTiles();
    this._syncHeaderTexts();
    this._jumbotronDirty = true;
  }

  addParticipant(empOrId, opts = {}) {
    const id = normalizeWorkLinkId(empOrId);
    if (!id) return;
    const canonical = ROSTER_BY_ID.get(id);
    const name =
      (typeof empOrId === 'object' && (empOrId.fullName || empOrId.name)) ||
      canonical?.name ||
      id;
    const role =
      (typeof empOrId === 'object' && (empOrId.role || empOrId.title)) ||
      canonical?.role ||
      'Special Guest';

    if (!this._roster.some((e) => e.id === id)) {
      this._roster.push({ id, name, role, state: 'waiting' });
      this.totalCount = this._roster.length;
      this.aliveCount = this._roster.filter((e) => e.state !== 'defeated').length;
    }
    this.tilesController?.addParticipant?.(id, { animateJoin: opts.animateJoin !== false });
    this.chatController?.triggerEmployeeJoined?.({ id, fullName: name, name, role });
    if (!this.tilesController) this._renderFallbackTiles();
    this.showLobbyNotice(`${name} joined the meeting`);
    this._syncHeaderTexts();
    this._jumbotronDirty = true;
  }

  showLobbyNotice(text, durationMs = 3400) {
    if (!this._lobbyToastEl || !this._lobbyTextEl || this.mode === 'hidden') return;
    this._lobbyTextEl.textContent = String(text || '');
    this._lobbyToastEl.dataset.visible = 'true';
    clearTimeout(this._lobbyToastTimeout);
    this._lobbyToastTimeout = setTimeout(() => {
      if (this._lobbyToastEl) this._lobbyToastEl.dataset.visible = 'false';
    }, durationMs);
  }

  clearLobbyNotice() {
    clearTimeout(this._lobbyToastTimeout);
    if (this._lobbyToastEl) this._lobbyToastEl.dataset.visible = 'false';
  }

  setParticipantCount(alive, total = this.totalCount) {
    this.totalCount = Math.max(1, Number(total) || this.totalCount);
    this.aliveCount = Math.max(0, Math.min(this.totalCount, Number(alive) || 0));
    this._syncHeaderTexts();
    this._jumbotronDirty = true;
  }

  setActiveFighter(empId, nextUpId = null) {
    const id = normalizeWorkLinkId(empId);
    const nextId = nextUpId ? normalizeWorkLinkId(nextUpId) : null;
    this.activeFighterId = id;

    for (const item of this._roster) {
      if (item.id === id) item.state = 'fighting';
      else if (item.state === 'fighting') item.state = 'waiting';
    }
    if (this.tilesController?.setEmployeeState) {
      this.tilesController.setEmployeeState(id, 'fighting');
      if (nextId && this.tilesController.setHandRaised) {
        this.tilesController.setHandRaised(nextId, true, 1);
      }
    } else {
      this._renderFallbackTiles();
    }
    this._jumbotronDirty = true;
  }

  markEmployeeDefeated(empId) {
    const id = normalizeWorkLinkId(empId);
    const found = this._roster.find((e) => e.id === id);
    if (found && found.state !== 'defeated') {
      found.state = 'defeated';
    }
    if (this.tilesController?.markDefeated) {
      this.tilesController.markDefeated(id);
      if (typeof this.tilesController.getAliveCount === 'function') {
        this.aliveCount = this.tilesController.getAliveCount();
      } else {
        this.aliveCount = Math.max(0, this.aliveCount - 1);
      }
    } else {
      this.aliveCount = this._roster.filter((e) => e.state !== 'defeated').length;
      this._renderFallbackTiles();
    }
    this.chatController?.triggerEmployeeDefeated?.(id);
    this._syncHeaderTexts();
    this._jumbotronDirty = true;
  }

  setBossPhase(phase) {
    this.phase = phase === 2 ? 2 : 1;
    if (this.root) {
      this.root.classList.toggle('wl-phase2-active', this.phase === 2);
    }
    if (this.phase === 2) {
      this.setMeetingTitle('All-Hands: OVERCLOCKED SINGULARITY [SIGNAL UNSTABLE]');
    } else {
      this.setMeetingTitle('All-Hands: Strategic Restructuring');
    }
    this.tilesController?.setBossPhase?.(this.phase);
    this._jumbotronDirty = true;
  }

  triggerOpeningWave(beat) {
    this.tilesController?.triggerOpeningWave?.(beat);
    if (beat === 'shock') {
      this.spawnReaction('😱', 5);
      this.chatController?.triggerOpeningRevolt?.('revolt_burst');
    } else if (beat === 'hands') {
      this.spawnReaction('✋', 4);
    } else if (beat === 'walkout') {
      this.spawnReaction('💀', 3);
    }
    this._jumbotronDirty = true;
  }

  triggerPhase2Panic(isFirstTime = true) {
    this.setBossPhase(2);
    if (this.root) {
      this.root.classList.remove('wl-phase2-surge');
      void this.root.offsetWidth;
      this.root.classList.add('wl-phase2-surge');
      clearTimeout(this._surgeTimeout);
      this._surgeTimeout = setTimeout(() => {
        this.root?.classList.remove('wl-phase2-surge');
      }, 1200);
    }
    this.tilesController?.triggerPhase2Shock?.();
    this.chatController?.triggerPhase2Panic?.(isFirstTime);
    this.spawnReaction('😱', 5);
    this.spawnReaction('🔥', 3);
    this._jumbotronDirty = true;
  }

  setTakeover(empOrId, empName = null, empRole = 'Acting CEO', takeoverLine = '') {
    const isObj = empOrId && typeof empOrId === 'object';
    const id = normalizeWorkLinkId(isObj ? (empOrId.id || empOrId.employeeId || empOrId.name) : empOrId);
    const canonical = ROSTER_BY_ID.get(id);
    const displayName =
      empName ||
      (isObj && (empOrId.fullName || empOrId.name)) ||
      canonical?.name ||
      'Interim CEO';
    const displayRole =
      (empRole && empRole !== 'Acting CEO' ? empRole : null) ||
      (isObj && (empOrId.newTitle || empOrId.role || empOrId.title)) ||
      empRole ||
      'Acting CEO';
    this.setMode('takeover');
    this.setMeetingTitle(`All-Hands: New Leadership — ${displayName}`);
    this.setPresenter(displayName, displayRole);
    this.tilesController?.setTakeoverOrganizer?.(id);
    const now = Date.now();
    if (now - this._lastTakeoverAt > 800) {
      this._lastTakeoverAt = now;
      this.chatController?.triggerBossDefeated?.(id, takeoverLine);
      this.spawnReaction('👏', 5);
      this.spawnReaction('✋', 2);
    }
    this.showLobbyNotice(`Organizer permissions transferred to ${displayName}`, 4800);
    this._jumbotronDirty = true;
  }

  // Cinematic compatibility aliases (used by scene-fight-beats, scene-phase2, scene-victory, scene-defeat)
  setLayout(mode) {
    this.setMode(mode);
  }

  setTileState(empId, status, _opts = {}) {
    const id = normalizeWorkLinkId(empId);
    if (!id) return;
    if (status === 'dark' || status === 'defeated' || status === 'left') {
      this.markEmployeeDefeated(id);
    } else if (status === 'fighting') {
      this.setActiveFighter(id);
    } else if (status === 'speaking') {
      this.tilesController?.setSpeaking?.(id, true);
    } else if (status === 'shocked' || status === 'shock') {
      this.tilesController?.setReaction?.(id, 'shock', 2200);
    } else {
      this.tilesController?.setEmployeeState?.(id, status);
    }
    this._jumbotronDirty = true;
  }

  setAllTilesState(status = 'dark') {
    for (const item of this._roster) {
      item.state = status === 'dark' ? 'defeated' : status;
      this.tilesController?.setEmployeeState?.(item.id, status);
    }
    if (status === 'dark' || status === 'defeated') {
      this.aliveCount = 0;
    }
    if (!this.tilesController) this._renderFallbackTiles();
    this._syncHeaderTexts();
    this._jumbotronDirty = true;
  }

  setStatusBanner(headline, kind = 'info') {
    if (kind === 'alone') {
      const hEl = this.root?.querySelector('.wl-solo-headline');
      if (hEl && headline) hEl.textContent = String(headline);
      this.setSoloVictory({ spawnSoloReact: false });
    } else if (headline) {
      this.showLobbyNotice(headline, 4000);
    }
  }

  postChat(senderOrObj, text = '', kind = 'chat') {
    if (senderOrObj && typeof senderOrObj === 'object') {
      this.pushChatMessage(senderOrObj);
    } else {
      this.pushChatMessage({
        senderName: String(senderOrObj || 'Attendee'),
        text: String(text || ''),
        kind: kind || 'chat'
      });
    }
  }

  setSoloVictory(opts = {}) {
    this.aliveCount = 0;
    this.soloSubtitle = opts.subtitle || 'Waiting for others to join...';
    if (this._soloSubEl) this._soloSubEl.textContent = this.soloSubtitle;
    this.setMode('victory-alone');
    this.setMeetingTitle('All-Hands: Strategic Restructuring');
    this.setPresenter('Jett Mercer', 'Organizer');
    this.tilesController?.setSoloState?.(true, opts);
    this.chatController?.triggerVictoryAlone?.();
    if (opts.spawnSoloReact !== false) {
      this.spawnReaction(opts.soloEmoji || '👍', 1);
    }
    this._jumbotronDirty = true;
  }

  setTranscriptionBanner(visible, bodyText = null, titleText = null) {
    if (!this._transcriptionEl) return;
    this._transcriptionEl.dataset.visible = visible ? 'true' : 'false';
    if (this._stageViewportEl) {
      this._stageViewportEl.dataset.transOpen = visible ? 'true' : 'false';
    }
    if (titleText && this._transTitleEl) this._transTitleEl.textContent = titleText;
    if (bodyText && this._transBodyEl) this._transBodyEl.textContent = bodyText;
  }

  setChatDrawerOpen(open) {
    this.chatDrawerOpen = Boolean(open);
    if (this.root) {
      this.root.dataset.chatOpen = String(this.chatDrawerOpen);
    }
    if (this._chatBtn) {
      this._chatBtn.dataset.active = String(this.chatDrawerOpen);
    }
    if (this.chatDrawerOpen) {
      this.setUnreadCount(0);
      this.chatController?.open?.();
    } else if (this.mode === 'combat') {
      this.chatController?.close?.();
    }
    this._updateCssInsets();
    this.callbacks.onChatToggle?.(this.chatDrawerOpen);
  }

  toggleChatDrawer() {
    this.setChatDrawerOpen(!this.chatDrawerOpen);
  }

  setPipVisible(visible) {
    this.pipVisible = Boolean(visible);
    if (this._pipBoxEl) {
      this._pipBoxEl.dataset.visible = String(this.pipVisible);
    }
    if (this._viewBtn) {
      this._viewBtn.dataset.active = String(this.pipVisible);
    }
    if (this._renderer && typeof this._renderer.setBroadcastCanvas === 'function') {
      this._renderer.setBroadcastCanvas(this.pipVisible ? this.stageCanvas : null);
    }
    this.callbacks.onViewToggle?.(this.pipVisible);
  }

  togglePip() {
    this.setPipVisible(!this.pipVisible);
  }

  setUnreadCount(count) {
    this.unreadCount = Math.max(0, Number(count) || 0);
    this._syncHeaderTexts();
  }

  pushChatMessage(msg) {
    if (!msg) return;
    if (typeof this.chatController?.postMessage === 'function') {
      this.chatController.postMessage({
        senderId: msg.senderId || msg.speakerId,
        senderName: msg.senderName || msg.speakerName || msg.sender,
        text: msg.text,
        kind: msg.kind || msg.tag || 'chat',
        badge: msg.badge || null
      });
    } else if (typeof this.chatController?.pushMessage === 'function') {
      this.chatController.pushMessage(msg);
    } else {
      const time = msg.timestamp || formatElapsed(this.elapsedSec);
      this._fallbackMessages.push({
        senderName: msg.senderName || msg.speakerName || msg.sender || 'Attendee',
        text: msg.text || '',
        kind: msg.kind || msg.tag || 'chat',
        time
      });
      if (this._fallbackMessages.length > 24) this._fallbackMessages.shift();
      this._renderFallbackChat();
      if (this.mode === 'combat' && !this.chatDrawerOpen) {
        this.setUnreadCount(this.unreadCount + 1);
      }
    }
    this._jumbotronDirty = true;
  }

  spawnReaction(emoji = '😱', count = 2) {
    if (!this._reactionsEl || this.mode === 'hidden') return;
    const safeCount = Math.max(1, Math.min(8, Number(count) || 1));
    for (let i = 0; i < safeCount; i++) {
      const node = document.createElement('span');
      node.className = 'wl-reaction-float';
      node.textContent = emoji;
      const startX = 12 + Math.random() * 92;
      const driftX = (Math.random() - 0.5) * 44;
      node.style.left = `${startX}px`;
      node.style.setProperty('--wl-dx', `${driftX.toFixed(1)}px`);
      node.style.animationDelay = `${(i * 0.11).toFixed(2)}s`;
      this._reactionsEl.appendChild(node);
      setTimeout(() => node.remove(), 2400 + i * 110);
    }
  }

  _syncChatMode() {
    if (!this.chatController) return;
    if (typeof this.chatController.setLayoutMode === 'function') {
      if (this.mode === 'hidden') {
        this.chatController.setLayoutMode('hidden');
      } else if (this.mode === 'combat') {
        if (this.chatDrawerOpen) {
          this.chatController.open?.();
          this.chatController.setToastsEnabled?.(false);
        } else {
          this.chatController.setLayoutMode('combat');
        }
      } else {
        this.chatController.setLayoutMode('full');
      }
    }
  }

  // --------------------------------------------------------------------------
  // FALLBACK RENDERERS (graceful standalone visuals before @76/@77 mount)
  // --------------------------------------------------------------------------

  _renderFallbackTiles() {
    if (this.tilesController || !this.tilesContainer) return;
    const html = this._roster
      .slice(0, 10)
      .map(
        (emp) => `
        <div class="wl-fallback-tile" data-state="${emp.state}" data-emp-id="${emp.id}">
          <div class="wl-fallback-tile-initials">${initialsOf(emp.name)}</div>
          <div class="wl-fallback-tile-pill">${emp.name.split(' ')[0]}${emp.state === 'defeated' ? ' (Left)' : ''}</div>
        </div>`
      )
      .join('');
    this.tilesContainer.innerHTML = `<div class="wl-fallback-tiles">${html}</div>`;
  }

  _renderFallbackChat() {
    if (this.chatController || !this.chatPanelContainer) return;
    const rows = this._fallbackMessages
      .slice(-10)
      .map(
        (m) => `
        <div class="wl-fallback-msg">
          <div class="wl-fallback-avatar">${initialsOf(m.senderName)}</div>
          <div>
            <div class="wl-fallback-meta">
              <span class="wl-fallback-name">${m.senderName}</span>
              <span class="wl-fallback-time">${m.time}</span>
            </div>
            <div class="wl-fallback-body" data-kind="${m.kind}">${m.text}</div>
          </div>
        </div>`
      )
      .join('');

    this.chatPanelContainer.innerHTML = `
      <div class="wl-fallback-chat-hdr">
        <span>Meeting chat</span>
        <span style="font-size:11px;color:#9e9e9e;font-weight:400;">Live</span>
      </div>
      <div class="wl-fallback-chat-log">${rows}</div>
      <div class="wl-fallback-composer">
        <div class="wl-fallback-input-box">
          <span>Type a message</span>
          <span style="opacity:0.65;">➤</span>
        </div>
      </div>
    `;
  }

  // --------------------------------------------------------------------------
  // BROADCAST CAMERA & 3D NORTH JUMBOTRON BRIDGE (@12, @14, @2, @67)
  // --------------------------------------------------------------------------

  getStageCanvas() {
    return this.stageCanvas || null;
  }

  getPipElement() {
    return this._pipBoxEl || null;
  }

  getStageRect() {
    if (typeof window === 'undefined' || this.mode === 'hidden') {
      return { x: 0, y: 0, width: 0, height: 0, visible: false, mode: this.mode, dpr: 1 };
    }
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const targetEl = this.mode === 'combat' ? this._pipBoxEl : this._stageViewportEl;
    if (!targetEl) {
      return { x: 0, y: 0, width: 0, height: 0, visible: false, mode: this.mode, dpr };
    }
    const visible = this.mode === 'combat' ? this.pipVisible : true;
    const r = targetEl.getBoundingClientRect();
    return {
      x: Math.round(r.left),
      y: Math.round(r.top),
      width: Math.round(r.width),
      height: Math.round(r.height),
      visible: visible && r.width > 0 && r.height > 0,
      mode: this.mode,
      dpr
    };
  }

  /**
   * Draws exact 1:1 WorkLink chrome + live participant sidebar + chat ticker onto
   * any 2D canvas (compatible with @2's src/render/jumbotron-wall.js 14m x 6.2m LED wall).
   */
  drawChromeToCanvas(ctx, w = 1024, h = 448, opts = {}) {
    if (!ctx) return;
    const topH = Math.round(h * 0.095);
    const sidebarW = Math.round(w * 0.28);
    const stageX = 10;
    const stageY = topH + 8;
    const stageW = w - sidebarW - 18;
    const stageH = h - topH - 16;

    if (opts.leaveStageTransparent) {
      ctx.clearRect(0, 0, w, h);
    } else {
      ctx.fillStyle = '#141414';
      ctx.fillRect(0, 0, w, h);
    }

    // 1. Top WorkLink Dark Bar
    ctx.fillStyle = '#1f1f1f';
    ctx.fillRect(0, 0, w, topH);
    ctx.fillStyle = this.phase === 2 ? 'rgba(76,255,26,0.55)' : '#333333';
    ctx.fillRect(0, topH - 1, w, 1);

    ctx.fillStyle = '#6264a7';
    if (ctx.roundRect) {
      ctx.beginPath();
      ctx.roundRect(12, Math.round((topH - 20) / 2), 20, 20, 4);
      ctx.fill();
    } else {
      ctx.fillRect(12, Math.round((topH - 20) / 2), 20, 20);
    }
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(17, Math.round((topH - 10) / 2), 10, 10);

    ctx.fillStyle = '#ffffff';
    ctx.font = '600 13px Inter, -apple-system, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.meetingTitle, 40, topH / 2);

    const recX = Math.min(w - 290, 355);
    ctx.fillStyle = '#e03e52';
    ctx.beginPath();
    ctx.arc(recX, topH / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d6d6d6';
    ctx.font = '500 12px Inter, monospace';
    ctx.fillText(`REC  ${formatElapsed(this.elapsedSec)}`, recX + 10, topH / 2);

    const displayPeople = this.mode === 'victory-alone' ? 1 : Math.max(1, this.aliveCount + 1);
    ctx.fillStyle = '#d6d6d6';
    ctx.font = '600 12px Inter, sans-serif';
    ctx.fillText(`People ${displayPeople}`, w - 165, topH / 2);

    ctx.fillStyle = '#c4314b';
    if (ctx.roundRect) {
      ctx.beginPath();
      ctx.roundRect(w - 86, Math.round((topH - 24) / 2), 74, 24, 4);
      ctx.fill();
    } else {
      ctx.fillRect(w - 86, Math.round((topH - 24) / 2), 74, 24);
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 11px Inter, sans-serif';
    ctx.fillText('Leave', w - 64, topH / 2);

    // 2. Main Broadcast Stage (Left 72%)
    if (opts.broadcastSource) {
      ctx.save();
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(stageX, stageY, stageW, stageH, 6);
      else ctx.rect(stageX, stageY, stageW, stageH);
      ctx.clip();
      ctx.drawImage(opts.broadcastSource, stageX, stageY, stageW, stageH);
      ctx.restore();
    } else if (!opts.leaveStageTransparent) {
      ctx.fillStyle = '#0d1014';
      ctx.fillRect(stageX, stageY, stageW, stageH);
    }

    ctx.strokeStyle = this.phase === 2 ? 'rgba(76,255,26,0.45)' : 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(stageX, stageY, stageW, stageH);

    // Bottom-left presenter pill on stage
    const pillLabel = `${this.presenterName}${this.presenterRole ? ` (${this.presenterRole})` : ''}`;
    ctx.font = '500 12px Inter, sans-serif';
    const pillW = Math.min(stageW - 24, ctx.measureText(pillLabel).width + 26);
    ctx.fillStyle = 'rgba(30, 30, 30, 0.80)';
    ctx.fillRect(stageX + 12, stageY + stageH - 34, pillW, 24);
    ctx.fillStyle = '#7b83eb';
    ctx.beginPath();
    ctx.arc(stageX + 22, stageY + stageH - 22, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(pillLabel, stageX + 31, stageY + stageH - 22);

    if (this.mode === 'victory-alone') {
      ctx.fillStyle = 'rgba(18, 18, 18, 0.72)';
      ctx.fillRect(stageX + stageW * 0.2, stageY + stageH * 0.35, stageW * 0.6, stageH * 0.3);
      ctx.fillStyle = '#ffffff';
      ctx.font = '600 24px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText("You're the only one here.", stageX + stageW / 2, stageY + stageH * 0.47);
      ctx.fillStyle = '#9e9e9e';
      ctx.font = '400 13px Inter, sans-serif';
      ctx.fillText(this.soloSubtitle, stageX + stageW / 2, stageY + stageH * 0.56);
      ctx.textAlign = 'left';
    }

    // 3. Right Sidebar (28%): Live Participant Tiles + Chat Feed
    const sideX = w - sidebarW;
    ctx.fillStyle = '#1f1f1f';
    ctx.fillRect(sideX, topH, sidebarW, h - topH);
    ctx.fillStyle = '#333333';
    ctx.fillRect(sideX, topH, 1, h - topH);

    const tilesH = Math.round((h - topH) * 0.64);
    if (typeof this.tilesController?.drawTilesToCanvas === 'function') {
      this.tilesController.drawTilesToCanvas(ctx, sideX + 6, topH + 6, sidebarW - 12, tilesH - 10, {
        columns: 2
      });
    } else {
      const cols = 2;
      const rows = 5;
      const pad = 4;
      const tw = (sidebarW - 12 - pad) / cols;
      const th = (tilesH - 10 - pad * (rows - 1)) / rows;
      for (let i = 0; i < Math.min(10, this._roster.length); i++) {
        const emp = this._roster[i];
        const col = i % cols;
        const row = Math.floor(i / cols);
        const tx = sideX + 6 + col * (tw + pad);
        const ty = topH + 6 + row * (th + pad);
        ctx.fillStyle = emp.state === 'defeated' ? '#181818' : '#292929';
        ctx.fillRect(tx, ty, tw, th);
        ctx.strokeStyle = emp.state === 'fighting' ? '#4cff1a' : '#3b3b3b';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(tx, ty, tw, th);
        ctx.fillStyle = emp.state === 'defeated' ? '#767676' : '#ffffff';
        ctx.font = '500 10px Inter, sans-serif';
        ctx.fillText(emp.name.split(' ')[0], tx + 6, ty + th - 10);
      }
    }

    // Bottom Chat Strip inside Jumbotron Right Sidebar
    const chatY = topH + tilesH;
    const chatH = h - chatY - 6;
    if (typeof this.chatController?.drawChatToCanvas === 'function') {
      this.chatController.drawChatToCanvas(ctx, sideX + 6, chatY, sidebarW - 12, chatH);
    } else {
      ctx.fillStyle = '#2e2e2e';
      ctx.fillRect(sideX + 6, chatY, sidebarW - 12, 1);
      ctx.fillStyle = '#9e9e9e';
      ctx.font = '600 10px Inter, sans-serif';
      ctx.fillText('LIVE MEETING CHAT', sideX + 10, chatY + 14);

      const recent = this._fallbackMessages.slice(-3);
      let lineY = chatY + 32;
      for (const msg of recent) {
        ctx.fillStyle = msg.kind === 'learning' ? '#f2c811' : '#7b83eb';
        ctx.font = '600 10.5px Inter, sans-serif';
        ctx.fillText(msg.senderName || 'Call', sideX + 10, lineY);
        ctx.fillStyle = '#e5e5e5';
        ctx.font = '400 10.5px Inter, sans-serif';
        ctx.fillText(String(msg.text || '').slice(0, 42), sideX + 10, lineY + 13);
        lineY += 32;
      }
    }

    this._jumbotronDirty = false;
  }

  getJumbotronCanvas(width = 1024, height = 448) {
    if (typeof document === 'undefined') return null;
    if (!this._jumbotronCanvas) {
      this._jumbotronCanvas = document.createElement('canvas');
      this._jumbotronCanvas.width = width;
      this._jumbotronCanvas.height = height;
      this._jumbotronCtx = this._jumbotronCanvas.getContext('2d');
      this._jumbotronDirty = true;
    }
    return this._jumbotronCanvas;
  }

  renderJumbotronOverlay(broadcastSource = null, opts = {}) {
    const canvas = this.getJumbotronCanvas();
    if (!canvas || !this._jumbotronCtx) return null;
    this.drawChromeToCanvas(this._jumbotronCtx, canvas.width, canvas.height, {
      ...opts,
      broadcastSource
    });
    return canvas;
  }

  // --------------------------------------------------------------------------
  // EVENT BUS BINDING (Canonical src/contracts/events.js + aliases)
  // --------------------------------------------------------------------------

  bindEventBus(bus) {
    if (!bus || typeof bus.on !== 'function') return;
    this._eventBus = bus;
    const sub = (evt, fn) => {
      const unsub = bus.on(evt, fn);
      if (typeof unsub === 'function') this._busUnsubs.push(unsub);
    };

    const handleSceneState = (s) => {
      const state = String(s || '').toUpperCase();
      if (state === 'MENU' || state === 'TITLE' || state === 'PRACTICE_MENU') {
        this.setMode('hidden');
      } else if (state === 'OPENING' || state === 'CINEMATIC_OPENING') {
        this.setMode('opening');
      } else if (
        state === 'FIGHT' ||
        state === 'FIGHTING' ||
        state === 'ENTRANCE' ||
        state === 'EMPLOYEE_ENTRANCE' ||
        state === 'FINISHER' ||
        state === 'EMPLOYEE_FINISHER' ||
        state === 'PHASE2_CINEMA' ||
        state === 'CINEMATIC_PHASE2' ||
        state === 'PAUSED'
      ) {
        this.setMode('combat');
      } else if (state === 'VICTORY' || state === 'CINEMATIC_VICTORY') {
        this.setSoloVictory();
      } else if (state === 'DEFEAT' || state === 'CINEMATIC_DEFEAT') {
        this.setMode('takeover');
      }
    };

    // Canonical EVENTS from src/contracts/events.js
    sub(EVENTS.STATE_CHANGED, ({ next, state, sceneState } = {}) => {
      handleSceneState(next || sceneState || state);
    });

    sub(EVENTS.RUN_STARTED, ({ rosterIds, runNumber } = {}) => {
      this.elapsedSec = 14;
      this.setBossPhase(1);
      this.setPresenter('Jett Mercer', 'Organizer');
      if (Array.isArray(rosterIds) && rosterIds.length > 0) {
        this.setRoster(rosterIds);
      } else {
        this.setRoster(CANONICAL_ROSTER.filter((e) => !e.secret));
      }
      this.chatController?.resetForNewRun?.(runNumber || 1, this._roster.map((e) => e.id));
    });

    sub(EVENTS.WAVE_STARTED, ({ waveIndex = 0, employee } = {}) => {
      this.setBossPhase(1);
      const empId = normalizeWorkLinkId(employee?.id || employee);
      const nextEntry = this._roster[waveIndex + 1];
      if (empId) {
        this.setActiveFighter(empId, nextEntry?.id || null);
      }
    });

    sub(EVENTS.WAVE_CLEARED, ({ employee } = {}) => {
      const empId = normalizeWorkLinkId(employee?.id || employee);
      if (empId) this.markEmployeeDefeated(empId);
      this.spawnReaction('💀', 2);
    });

    sub(EVENTS.EMP_DEAD, ({ employeeId } = {}) => {
      const empId = normalizeWorkLinkId(employeeId);
      if (empId) this.markEmployeeDefeated(empId);
    });

    // The scene asks the chat for its burst when it cuts to the call; here only the meeting's own look changes.
    sub(EVENTS.BOSS_PHASE_SHIFT_TRIGGERED, () => {
      this.setBossPhase(2);
    });

    sub(EVENTS.EMP_HIT, ({ isRollCatch, isCounter, damage = 0 } = {}) => {
      if (isRollCatch || isCounter || damage >= 95) {
        this.spawnReaction(isRollCatch ? '🔥' : '😱', 2);
      }
    });

    sub(EVENTS.BOSS_GRAB_CONNECT, () => {
      this.spawnReaction('😱', 3);
    });

    sub(EVENTS.EMP_HEAL_INTERRUPTED, () => {
      this.spawnReaction('💀', 2);
    });

    sub(EVENTS.BOSS_STAGGERED, () => {
      this.spawnReaction('👏', 3);
    });

    sub(EVENTS.WORKLINK_LEARNING_UPDATE, (payload = {}) => {
      if (payload.speakerId) {
        this.tilesController?.setSpeaking?.(normalizeWorkLinkId(payload.speakerId), true);
        setTimeout(() => {
          this.tilesController?.setSpeaking?.(normalizeWorkLinkId(payload.speakerId), false);
        }, 2200);
      }
      if (!this.chatController && payload.calloutText) {
        this.pushChatMessage({
          senderName: ROSTER_BY_ID.get(normalizeWorkLinkId(payload.speakerId))?.name || 'Meeting notes',
          text: payload.calloutText,
          kind: 'learning'
        });
      }
      this._jumbotronDirty = true;
    });

    sub(EVENTS.WORKLINK_CHAT_MSG, (msg = {}) => {
      if (!this.chatController) {
        this.pushChatMessage({
          senderId: msg.speakerId,
          senderName: msg.speakerName,
          text: msg.text,
          kind: msg.tag || 'chat'
        });
      }
      this._jumbotronDirty = true;
    });

    sub(EVENTS.WORKLINK_TILE_STATE, ({ employeeId, status } = {}) => {
      const id = normalizeWorkLinkId(employeeId);
      if (!id) return;
      if (status === 'defeated') this.markEmployeeDefeated(id);
      else if (status === 'speaking') this.tilesController?.setSpeaking?.(id, true);
      else if (status === 'shocked') this.tilesController?.setReaction?.(id, 'shock', 2200);
      else this.tilesController?.setEmployeeState?.(id, status);
    });

    sub(EVENTS.DIALOGUE_LINE, ({ speakerId } = {}) => {
      const s = String(speakerId || '').toLowerCase();
      if (s === 'boss' || s === 'jett' || s === 'mercer') {
        this.setBossSpeaking(true, 2600);
      } else if (speakerId) {
        const id = normalizeWorkLinkId(speakerId);
        this.tilesController?.setSpeaking?.(id, true);
        setTimeout(() => this.tilesController?.setSpeaking?.(id, false), 2200);
      }
    });

    sub(EVENTS.PROP_DESTROYED, () => {
      this.tilesController?.notifyFurnitureBroken?.();
    });

    sub(EVENTS.SECRET_TRIGGERED, ({ employeeId } = {}) => {
      const id = normalizeWorkLinkId(employeeId);
      if (id && !this._roster.some((e) => e.id === id)) {
        this.addParticipant(employeeId, { animateJoin: true });
      }
    });

    sub(EVENTS.RUN_ENDED, ({ victory, defeatedBy } = {}) => {
      if (victory) {
        this.setSoloVictory();
      } else if (defeatedBy) {
        const id = normalizeWorkLinkId(defeatedBy);
        const emp = ROSTER_BY_ID.get(id);
        this.setTakeover(id, emp?.name || defeatedBy?.fullName || defeatedBy?.name || 'Interim CEO');
      }
    });

    // Convenience aliases for cinematics / prototype glue
    sub('game:state', ({ state, sceneState } = {}) => handleSceneState(sceneState || state));
    sub('worklink:react', ({ emoji, count } = {}) => this.spawnReaction(emoji || '😱', count || 2));
    sub('worklink:mode', ({ mode } = {}) => { if (mode) this.setMode(mode); });
    sub('worklink:openingWave', ({ beat } = {}) => { if (beat) this.triggerOpeningWave(beat); });
    sub('boss:defeated', ({ winnerId, winnerName, newTitle, takeoverLine } = {}) => {
      if (winnerId || winnerName) this.setTakeover(winnerId, winnerName, newTitle || 'Acting CEO', takeoverLine || '');
    });

    this.tilesController?.bindEventBus?.(bus);
    this.chatController?.bindEventBus?.(bus);
  }

  update(dt = 1 / 60) {
    if (this.mode !== 'hidden') {
      this.elapsedSec += Math.max(0, Math.min(dt, 0.25));
      if (this._timerEl) {
        const formatted = formatElapsed(this.elapsedSec);
        if (this._timerEl.textContent !== formatted) {
          this._timerEl.textContent = formatted;
          this._jumbotronDirty = true;
        }
      }
    }
    this.tilesController?.update?.(dt);
    this.chatController?.update?.(dt);
    if (this.chatController && typeof this.chatController.getUnreadCount === 'function') {
      const nextUnread = this.chatController.getUnreadCount();
      if (nextUnread !== this.unreadCount) {
        this.setUnreadCount(nextUnread);
      }
    }
  }

  getTelemetry() {
    return {
      mode: this.mode,
      aliveCount: this.aliveCount,
      totalCount: this.totalCount,
      chatDrawerOpen: this.chatDrawerOpen,
      pipVisible: this.pipVisible,
      unreadCount: this.unreadCount,
      elapsedSec: Math.floor(this.elapsedSec),
      lastChat: this.chatController?.getLastChatSummary?.() || this._fallbackMessages[this._fallbackMessages.length - 1]?.text || ''
    };
  }

  destroy() {
    clearTimeout(this._surgeTimeout);
    clearTimeout(this._bossSpeakTimeout);
    clearTimeout(this._lobbyToastTimeout);
    if (this._keydownHandler && typeof window !== 'undefined') {
      window.removeEventListener('keydown', this._keydownHandler);
      this._keydownHandler = null;
    }
    for (const unsub of this._busUnsubs) {
      try { unsub(); } catch (_) {}
    }
    this._busUnsubs = [];
    this.tilesController?.destroy?.();
    this.chatController?.destroy?.();
    if (this.root && this.root.parentNode) {
      this.root.innerHTML = '';
    }
  }
}

export function createWorkLinkShell(rootEl = null, opts = {}) {
  return new WorkLinkShell(rootEl, opts);
}

export default WorkLinkShell;
