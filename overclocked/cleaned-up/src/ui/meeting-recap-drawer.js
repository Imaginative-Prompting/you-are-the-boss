/**
 * WorkLink Dark-Mode "Transcript & Recap" Side Panel
 * --------------------------------------------------
 * Owner: Session 59 (@employees / bonus AAA UI)
 *
 * 1:1 visual aesthetic match to dark-mode WorkLink side panel (#1f1f1f surface,
 * #292929 cards, #5b5fc7 indigo-violet accent, crisp emerald $VRDT badges) with
 * ZERO external brand marks or logos.
 *
 * ZERO-OBSTRUCTION GUARANTEE:
 * - Always collapsed during active FIGHTING unless explicitly toggled by the player.
 * - Shows a compact, non-intrusive "Recap (M)" pill on Pause / Victory / Defeat / Menu
 *   so players can review their satirical Meeting Transcript, diegetic Secret Action Items,
 *   and WorkLink Call Intel breakdown without blocking a single frame of combat!
 * - Safe to import in headless Node.js (guards all window/document usage).
 */

import { GAME_STATE } from '../contracts/constants.js';
import { panelMayOpen } from './panel-keys.js';

const STYLE_ID = 'wl-recap-drawer-styles';

const CSS_TEXT = `
.wl-recap-toggle {
  position: fixed;
  bottom: 18px;
  left: 18px;
  z-index: 460;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 7px 13px;
  border-radius: 6px;
  border: 1px solid #3a3a3a;
  background: rgba(31, 31, 31, 0.973);
  color: #f0f0f0;
  font: 600 12px/1 'Inter', system-ui, -apple-system, sans-serif;
  letter-spacing: 0.02em;
  cursor: pointer;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.45);
  transition: background 140ms ease, border-color 140ms ease, opacity 180ms ease, transform 160ms ease;
}
.wl-recap-toggle:hover {
  background: #2b2b2b;
  border-color: #5b5fc7;
}
.wl-recap-toggle[hidden] {
  display: none !important;
}
.wl-recap-toggle-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #10b981;
  box-shadow: 0 0 8px rgba(16, 185, 129, 0.8);
}
.wl-recap-kbd {
  padding: 2px 5px;
  border-radius: 4px;
  background: #2d2d34;
  border: 1px solid #444450;
  color: #b8b8c8;
  font: 600 10px/1 monospace;
}

.wl-recap-drawer {
  position: fixed;
  top: 48px;
  right: 0;
  bottom: 0;
  width: 360px;
  max-width: 92vw;
  z-index: 470;
  display: flex;
  flex-direction: column;
  background: #1f1f1f;
  color: #ebebeb;
  border-left: 1px solid #333333;
  box-shadow: -12px 0 36px rgba(0, 0, 0, 0.65);
  font-family: 'Inter', system-ui, -apple-system, sans-serif;
  transform: translateX(100%);
  opacity: 0;
  pointer-events: none;
  transition: transform 200ms cubic-bezier(0.2, 0.8, 0.2, 1), opacity 180ms ease;
}
.wl-recap-drawer.is-open {
  transform: translateX(0);
  opacity: 1;
  pointer-events: auto;
}

.wl-recap-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px 10px;
  border-bottom: 1px solid #2e2e2e;
  background: #1f1f1f;
}
.wl-recap-title-wrap {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.wl-recap-title {
  font-size: 15px;
  font-weight: 700;
  color: #f5f5f5;
  margin: 0;
}
.wl-recap-sub {
  font-size: 11px;
  color: #9e9e9e;
}
.wl-recap-header-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}
.wl-recap-icon-btn {
  white-space: nowrap;
  background: #292929;
  color: #d6d6d6;
  border: 1px solid #3a3a3a;
  border-radius: 5px;
  padding: 5px 8px;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
}
.wl-recap-icon-btn:hover {
  background: #35353d;
  border-color: #5b5fc7;
  color: #ffffff;
}

.wl-recap-banner {
  margin: 10px 14px 4px;
  padding: 9px 11px;
  border-radius: 6px;
  background: #292929;
  border: 1px solid #383838;
  font-size: 11px;
  line-height: 1.45;
  color: #cfcfcf;
}
.wl-recap-banner strong {
  display: block;
  color: #f5f5f5;
  font-size: 11.5px;
  margin-bottom: 2px;
}

.wl-recap-tabs {
  display: flex;
  gap: 4px;
  padding: 8px 14px 0;
  border-bottom: 1px solid #2e2e2e;
}
.wl-recap-tab {
  flex: 1;
  background: transparent;
  border: none;
  border-bottom: 2px solid transparent;
  color: #a4a4a4;
  font-size: 12px;
  font-weight: 600;
  padding: 8px 4px;
  cursor: pointer;
  transition: color 120ms ease, border-color 120ms ease;
}
.wl-recap-tab:hover {
  color: #f0f0f0;
}
.wl-recap-tab.is-active {
  color: #ffffff;
  border-bottom-color: #5b5fc7;
}

.wl-recap-body {
  flex: 1;
  overflow-y: auto;
  padding: 12px 14px 18px;
  scrollbar-width: thin;
  scrollbar-color: #3f3f46 #1f1f1f;
}

/* Transcript Entries (1:1 WorkLink dark-panel look) */
.wl-recap-entry {
  display: flex;
  gap: 10px;
  padding: 8px 6px;
  border-radius: 6px;
  border-left: 2px solid transparent;
  margin-bottom: 6px;
}
.wl-recap-entry.hl-emerald { border-left-color: #10b981; background: rgba(16, 185, 129, 0.06); }
.wl-recap-entry.hl-violet  { border-left-color: #a855f7; background: rgba(168, 85, 247, 0.07); }
.wl-recap-entry.hl-crimson { border-left-color: #f43f5e; background: rgba(244, 63, 94, 0.08); }
.wl-recap-entry.hl-amber   { border-left-color: #f59e0b; background: rgba(245, 158, 11, 0.07); }

.wl-recap-avatar {
  flex: 0 0 28px;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 10.5px;
  font-weight: 700;
  color: #0d0f12;
  margin-top: 2px;
}
.wl-recap-entry-main {
  flex: 1;
  min-width: 0;
}
.wl-recap-entry-meta {
  display: flex;
  align-items: baseline;
  gap: 6px;
  margin-bottom: 3px;
}
.wl-recap-speaker {
  font-size: 12px;
  font-weight: 600;
  color: #d6d6d6;
}
.wl-recap-clock {
  font-size: 10.5px;
  color: #8a8a8a;
  font-variant-numeric: tabular-nums;
}
.wl-recap-entry-text {
  font-size: 12.5px;
  line-height: 1.42;
  color: #ebebeb;
  word-wrap: break-word;
}

/* Action Items */
.wl-action-card {
  background: #262626;
  border: 1px solid #343434;
  border-radius: 6px;
  padding: 10px 11px;
  margin-bottom: 8px;
}
.wl-action-card.is-done {
  border-color: rgba(16, 185, 129, 0.45);
  background: rgba(16, 185, 129, 0.07);
}
.wl-action-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 4px;
}
.wl-action-id {
  font: 700 10.5px/1 monospace;
  color: #9ba0ff;
}
.wl-action-badge {
  font: 700 9.5px/1 monospace;
  padding: 3px 6px;
  border-radius: 4px;
  background: #33333b;
  color: #d4d4d8;
}
.wl-action-card.is-done .wl-action-badge {
  background: rgba(16, 185, 129, 0.22);
  color: #34d399;
}
.wl-action-title {
  font-size: 12.5px;
  font-weight: 600;
  color: #f4f4f5;
  margin-bottom: 3px;
}
.wl-action-detail {
  font-size: 11.5px;
  line-height: 1.4;
  color: #b4b4bd;
}

/* Call Intel Exposure Bars */
.wl-intel-tip {
  background: rgba(91, 95, 199, 0.14);
  border: 1px solid rgba(91, 95, 199, 0.45);
  border-radius: 6px;
  padding: 10px 11px;
  margin-bottom: 12px;
  font-size: 12px;
  line-height: 1.45;
  color: #e4e4f7;
}
.wl-intel-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
  margin-bottom: 12px;
}
.wl-intel-stat {
  background: #262626;
  border: 1px solid #343434;
  border-radius: 5px;
  padding: 7px 6px;
  text-align: center;
}
.wl-intel-stat-val {
  font-size: 16px;
  font-weight: 700;
  color: #10b981;
  font-variant-numeric: tabular-nums;
}
.wl-intel-stat-lbl {
  font-size: 10px;
  color: #9e9e9e;
  margin-top: 2px;
}
.wl-intel-move {
  background: #262626;
  border: 1px solid #343434;
  border-radius: 6px;
  padding: 8px 10px;
  margin-bottom: 7px;
}
.wl-intel-move-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
  margin-bottom: 5px;
}
.wl-intel-move-name {
  font-weight: 600;
  color: #f4f4f5;
}
.wl-intel-move-tag {
  font: 700 10px/1 monospace;
  padding: 2px 6px;
  border-radius: 4px;
  background: #33333b;
  color: #c4b5fd;
}
.wl-intel-move-tag.st-SOLVED { background: rgba(168, 85, 247, 0.25); color: #e879f9; }
.wl-intel-move-tag.st-BAITED { background: rgba(244, 63, 94, 0.25); color: #fda4af; }
.wl-intel-move-tag.st-FRESH  { background: rgba(16, 185, 129, 0.2); color: #6ee7b7; }
.wl-intel-bar-bg {
  height: 5px;
  border-radius: 3px;
  background: #141416;
  overflow: hidden;
}
.wl-intel-bar-fill {
  height: 100%;
  border-radius: 3px;
  transition: width 160ms ease;
}
`;

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export class MeetingRecapDrawer {
  /**
   * @param {Object} opts
   * @param {import('../systems/meeting-recap.js').MeetingRecapEngine} opts.engine
   * @param {HTMLElement | null} [opts.container]
   */
  constructor(opts = {}) {
    this.engine = opts.engine || null;
    this.isBrowser = typeof window !== 'undefined' && typeof document !== 'undefined';
    this.isOpen = false;
    this.activeTab = 'transcript'; // 'transcript' | 'actions' | 'intel'
    this.sceneState = GAME_STATE.MENU;
    this._unsubEngine = null;
    this._onKeyDown = null;
    this._copyResetTimer = null;

    this.toggleBtn = null;
    this.drawerEl = null;
    this.bodyEl = null;
    this.subEl = null;
    this.copyBtn = null;
    this.tabEls = {};

    if (this.isBrowser && this.engine) {
      this._mount(opts.container || document.body);
      this._unsubEngine = this.engine.onChange(() => {
        if (this.isOpen) this.render();
      });
    }
  }

  _mount(parent) {
    if (!parent || typeof document === 'undefined') return;
    if (document.head && !document.getElementById?.(STYLE_ID)) {
      const style = document.createElement('style');
      style.id = STYLE_ID;
      style.textContent = CSS_TEXT;
      document.head.appendChild(style);
    }

    const mk = (tag, className, text = null) => {
      const el = document.createElement(tag);
      if (className) el.className = className;
      if (text !== null) el.textContent = text;
      return el;
    };

    const toggle = mk('button', 'wl-recap-toggle');
    toggle.type = 'button';
    toggle.setAttribute?.('aria-label', 'Toggle WorkLink Meeting Recap');
    toggle.appendChild(mk('span', 'wl-recap-toggle-dot'));
    toggle.appendChild(mk('span', '', 'Recap'));
    toggle.appendChild(mk('span', 'wl-recap-kbd', 'M'));
    toggle.addEventListener?.('click', () => this.toggle());
    parent.appendChild(toggle);
    this.toggleBtn = toggle;

    const drawer = mk('aside', 'wl-recap-drawer');
    drawer.setAttribute?.('aria-label', 'WorkLink Meeting Recap');

    // Header
    const header = mk('div', 'wl-recap-header');
    const titleWrap = mk('div', 'wl-recap-title-wrap');
    titleWrap.appendChild(mk('h3', 'wl-recap-title', 'WorkLink Recap'));
    const subEl = mk('div', 'wl-recap-sub', 'All-Hands #1 · 00:00');
    titleWrap.appendChild(subEl);
    header.appendChild(titleWrap);

    const headerActions = mk('div', 'wl-recap-header-actions');
    const copyBtn = mk('button', 'wl-recap-icon-btn', 'Copy');
    copyBtn.type = 'button';
    copyBtn.addEventListener?.('click', () => this._copyMinutes());
    const closeBtn = mk('button', 'wl-recap-icon-btn', 'Back [Esc / Backspace]');
    closeBtn.type = 'button';
    closeBtn.setAttribute?.('aria-label', 'Close');
    closeBtn.addEventListener?.('click', () => this.close());
    headerActions.appendChild(copyBtn);
    headerActions.appendChild(closeBtn);
    header.appendChild(headerActions);
    drawer.appendChild(header);

    // Banner (1:1 WorkLink parody of dark-panel transcription notice)
    const banner = mk('div', 'wl-recap-banner');
    banner.appendChild(mk('strong', '', 'Transcription has started'));
    banner.appendChild(
      mk('span', '', 'All combat choices, hold-delays, and layoffs are logged for headcount optimization and live WorkLink training.')
    );
    drawer.appendChild(banner);

    // Tabs
    const tabs = mk('div', 'wl-recap-tabs');
    tabs.setAttribute?.('role', 'tablist');
    const tabDefs = [
      ['transcript', 'Transcript'],
      ['actions', 'Action Items'],
      ['intel', 'Learned'],
    ];
    for (const [tabKey, label] of tabDefs) {
      const btn = mk('button', tabKey === 'transcript' ? 'wl-recap-tab is-active' : 'wl-recap-tab', label);
      btn.type = 'button';
      btn.setAttribute?.('data-tab', tabKey);
      btn.addEventListener?.('click', () => this.setTab(tabKey));
      tabs.appendChild(btn);
      this.tabEls[tabKey] = btn;
    }
    drawer.appendChild(tabs);

    // Scrollable body
    const bodyEl = mk('div', 'wl-recap-body');
    drawer.appendChild(bodyEl);

    parent.appendChild(drawer);
    this.drawerEl = drawer;
    this.bodyEl = bodyEl;
    this.subEl = subEl;
    this.copyBtn = copyBtn;

    this._onKeyDown = (e) => {
      if (!e || e.repeat) return;
      const tag = e.target && e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'm' || e.key === 'M') {
        // Never steal focus or interrupt during live combat unless paused/ended/menu!
        if (this.isOpen || panelMayOpen()) {
          this.toggle();
        }
      } else if (e.key === 'Escape' && this.isOpen) {
        this.close();
      }
    };
    window.addEventListener?.('keydown', this._onKeyDown);

    this.setSceneState(this.sceneState);
    this.render();
  }

  _copyMinutes() {
    if (!this.engine || !this.copyBtn) return;
    const md = this.engine.exportMarkdown();
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(md).catch(() => {});
      }
    } catch (_) {
      /* headless or non-HTTPS clipboard fallback */
    }
    this.copyBtn.textContent = 'Copied';
    if (this._copyResetTimer) clearTimeout(this._copyResetTimer);
    this._copyResetTimer = setTimeout(() => {
      if (this.copyBtn) this.copyBtn.textContent = 'Copy';
    }, 1500);
  }

  setSceneState(sceneState) {
    const prev = this.sceneState;
    this.sceneState = sceneState || GAME_STATE.MENU;
    // Enforce zero-obstruction: auto-close whenever active fighting begins!
    if (this.sceneState === GAME_STATE.FIGHTING && prev !== GAME_STATE.FIGHTING && this.isOpen) {
      this.close();
    }
    if (this.toggleBtn) {
      const showPill =
        this.sceneState === GAME_STATE.PAUSED ||
        this.sceneState === GAME_STATE.CINEMATIC_VICTORY ||
        this.sceneState === GAME_STATE.CINEMATIC_DEFEAT ||
        this.sceneState === GAME_STATE.MENU;
      this.toggleBtn.hidden = !showPill;
    }
  }

  setTab(tab) {
    if (!['transcript', 'actions', 'intel'].includes(tab)) return;
    this.activeTab = tab;
    for (const [k, btn] of Object.entries(this.tabEls)) {
      btn.classList.toggle('is-active', k === tab);
    }
    this.render();
  }

  open(tab = null) {
    if (tab) this.setTab(tab);
    this.isOpen = true;
    if (this.drawerEl) this.drawerEl.classList.add('is-open');
    this.render();
  }

  close() {
    this.isOpen = false;
    if (this.drawerEl) this.drawerEl.classList.remove('is-open');
  }

  toggle() {
    if (this.isOpen) this.close();
    else this.open();
  }

  render() {
    if (!this.isBrowser || !this.bodyEl || !this.engine) return;
    const snap = this.engine.getRecapSnapshot();
    if (this.subEl) {
      const tag = snap.practice ? 'Practice' : `All-Hands #${snap.runNumber}`;
      this.subEl.textContent = `${tag} · ${snap.clock} · ${snap.summary.employeesDefeated} offboarded`;
    }

    if (this.activeTab === 'transcript') {
      const items = snap.transcript.slice(-50);
      this.bodyEl.innerHTML = items
        .map((e) => {
          const hl = e.highlight ? ` hl-${escapeHtml(e.highlight)}` : '';
          return `
            <div class="wl-recap-entry${hl}">
              <div class="wl-recap-avatar" style="background:${escapeHtml(e.color)}">${escapeHtml(e.initials)}</div>
              <div class="wl-recap-entry-main">
                <div class="wl-recap-entry-meta">
                  <span class="wl-recap-speaker">${escapeHtml(e.speakerName)}</span>
                  <span class="wl-recap-clock">${escapeHtml(e.clock)}</span>
                </div>
                <div class="wl-recap-entry-text">${escapeHtml(e.text)}</div>
              </div>
            </div>
          `;
        })
        .join('');
      this.bodyEl.scrollTop = this.bodyEl.scrollHeight;
      return;
    }

    if (this.activeTab === 'actions') {
      this.bodyEl.innerHTML = snap.actionItems
        .map(
          (a) => `
          <div class="wl-action-card${a.done ? ' is-done' : ''}">
            <div class="wl-action-top">
              <span class="wl-action-id">${escapeHtml(a.id)} · ${escapeHtml(a.owner)}</span>
              <span class="wl-action-badge">${escapeHtml(a.status)}</span>
            </div>
            <div class="wl-action-title">${a.done ? '✓ ' : '☐ '}${escapeHtml(a.title)}</div>
            <div class="wl-action-detail">${escapeHtml(a.detail)}</div>
          </div>
        `
        )
        .join('');
      return;
    }

    // Call Intel tab
    const intel = snap.callIntel;
    const movesHtml =
      intel.trackedMoves.length === 0
        ? `<div class="wl-action-detail">No attacks logged yet. Enter combat to inspect live WorkLink adaptation.</div>`
        : intel.trackedMoves
            .map((m) => {
              const barColor =
                m.status === 'BAITED'
                  ? '#f43f5e'
                  : m.exposurePct >= 75
                    ? '#a855f7'
                    : m.exposurePct >= 40
                      ? '#f59e0b'
                      : '#10b981';
              return `
                <div class="wl-intel-move">
                  <div class="wl-intel-move-row">
                    <span class="wl-intel-move-name">${escapeHtml(m.name)} (${m.uses}×)</span>
                    <span class="wl-intel-move-tag st-${escapeHtml(m.status)}">${escapeHtml(m.status)} · ${m.exposurePct}%</span>
                  </div>
                  <div class="wl-intel-bar-bg">
                    <div class="wl-intel-bar-fill" style="width:${Math.max(4, m.exposurePct)}%;background:${barColor}"></div>
                  </div>
                </div>
              `;
            })
            .join('');

    this.bodyEl.innerHTML = `
      <div class="wl-intel-tip"><strong>WorkLink Coaching:</strong> ${escapeHtml(intel.coachingTip)}</div>
      <div class="wl-intel-stats">
        <div class="wl-intel-stat">
          <div class="wl-intel-stat-val">${intel.rollCatches}</div>
          <div class="wl-intel-stat-lbl">Rolls Caught</div>
        </div>
        <div class="wl-intel-stat">
          <div class="wl-intel-stat-val">${intel.feintsLanded + intel.oodHits}</div>
          <div class="wl-intel-stat-lbl">Feints Worked</div>
        </div>
        <div class="wl-intel-stat">
          <div class="wl-intel-stat-val">${intel.healIntercepts}</div>
          <div class="wl-intel-stat-lbl">Heal Snipes</div>
        </div>
      </div>
      ${movesHtml}
    `;
  }

  destroy() {
    if (this._unsubEngine) this._unsubEngine();
    if (this._copyResetTimer) clearTimeout(this._copyResetTimer);
    if (this.isBrowser && this._onKeyDown) {
      window.removeEventListener('keydown', this._onKeyDown);
    }
    if (this.toggleBtn && this.toggleBtn.parentNode) this.toggleBtn.parentNode.removeChild(this.toggleBtn);
    if (this.drawerEl && this.drawerEl.parentNode) this.drawerEl.parentNode.removeChild(this.drawerEl);
  }
}

export function createMeetingRecapDrawer(opts = {}) {
  return new MeetingRecapDrawer(opts);
}

export default MeetingRecapDrawer;
