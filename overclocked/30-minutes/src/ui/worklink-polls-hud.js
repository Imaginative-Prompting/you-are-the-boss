/**
 * src/ui/worklink-polls-hud.js
 * 1:1 WorkLink Dark-Mode Collapsible Poll Card & "T5T Offboarding Dossier" UI
 * ---------------------------------------------------------------------------
 * Owner: Session 56 (@employees)
 *
 * Design Rules:
 * - Authentic dark-mode WorkLink enterprise meeting poll card (100% original branding!).
 * - Compact 284px card tucked cleanly at bottom-right margin; auto-collapses to a tiny
 *   unobtrusive pill after 6.5s so center combat is NEVER blocked at 1920x1080!
 * - Displays live swinging percentage bars, voter counts, golden "ODDS BUSTED!" upset
 *   badge, T5T Offboarding Stunt completion toast, and a toggleable 13-Employee T5T Dossier!
 * - Zero external network calls/images/fonts; clean destroy().
 */

const STYLE_ID = 'wl-polls-hud-style';
const ROOT_ID = 'wl-polls-hud-root';

const CSS_TEXT = `
#${ROOT_ID} {
  position: fixed;
  right: 18px;
  bottom: 84px;
  z-index: 42;
  width: 288px;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #e6eaf0;
  pointer-events: none;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
}
#${ROOT_ID} .wl-poll-card {
  width: 100%;
  background: rgba(31, 31, 36, 0.94);
  border: 1px solid rgba(255, 255, 255, 0.11);
  border-left: 3px solid #10b981;
  border-radius: 8px;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.52);
  padding: 10px 12px;
  backdrop-filter: blur(8px);
  transition: opacity 260ms ease, transform 260ms ease;
  pointer-events: auto;
}
#${ROOT_ID} .wl-poll-card.is-collapsed {
  opacity: 0;
  transform: translateX(18px);
  pointer-events: none;
  display: none;
}
#${ROOT_ID} .wl-poll-card.is-upset {
  border-left-color: #f59e0b;
  box-shadow: 0 0 22px rgba(245, 158, 11, 0.34), 0 10px 28px rgba(0, 0, 0, 0.56);
}
#${ROOT_ID} .wl-poll-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 10px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #9ca3af;
  margin-bottom: 5px;
}
#${ROOT_ID} .wl-poll-live {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-weight: 700;
  color: #34d399;
}
#${ROOT_ID} .wl-poll-live::before {
  content: '';
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #10b981;
  box-shadow: 0 0 8px #10b981;
}
#${ROOT_ID} .wl-poll-card.is-upset .wl-poll-live {
  color: #fbbf24;
}
#${ROOT_ID} .wl-poll-card.is-upset .wl-poll-live::before {
  background: #f59e0b;
  box-shadow: 0 0 8px #f59e0b;
}
#${ROOT_ID} .wl-poll-q {
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.32;
  color: #f3f4f6;
  margin-bottom: 8px;
}
#${ROOT_ID} .wl-poll-opt {
  position: relative;
  overflow: hidden;
  border-radius: 5px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.07);
  padding: 5px 8px;
  margin-bottom: 5px;
  font-size: 11.5px;
}
#${ROOT_ID} .wl-poll-opt.is-winner {
  border-color: rgba(16, 185, 129, 0.72);
  background: rgba(16, 185, 129, 0.14);
}
#${ROOT_ID} .wl-poll-card.is-upset .wl-poll-opt.is-winner {
  border-color: rgba(245, 158, 11, 0.85);
  background: rgba(245, 158, 11, 0.16);
}
#${ROOT_ID} .wl-poll-bar {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  background: linear-gradient(90deg, rgba(16, 185, 129, 0.30), rgba(16, 185, 129, 0.14));
  transition: width 240ms ease;
}
#${ROOT_ID} .wl-poll-card.is-upset .wl-poll-opt.is-winner .wl-poll-bar {
  background: linear-gradient(90deg, rgba(245, 158, 11, 0.36), rgba(245, 158, 11, 0.16));
}
#${ROOT_ID} .wl-poll-opt-row {
  position: relative;
  z-index: 1;
  display: flex;
  justify-content: space-between;
  gap: 8px;
}
#${ROOT_ID} .wl-poll-pct {
  font-family: 'JetBrains Mono', monospace;
  font-weight: 700;
  color: #a7f3d0;
}
#${ROOT_ID} .wl-poll-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 10.5px;
  color: #94a3b8;
  margin-top: 4px;
}
#${ROOT_ID} .wl-t5t-toast {
  width: 100%;
  background: linear-gradient(135deg, rgba(16, 26, 24, 0.96), rgba(19, 44, 34, 0.96));
  border: 1px solid #10b981;
  border-radius: 8px;
  padding: 9px 12px;
  box-shadow: 0 0 22px rgba(16, 185, 129, 0.32);
}
#${ROOT_ID} .wl-t5t-toast-title {
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.06em;
  color: #34d399;
  text-transform: uppercase;
}
#${ROOT_ID} .wl-t5t-toast-sub {
  font-size: 11.5px;
  color: #e2e8f0;
  margin-top: 2px;
}
#${ROOT_ID} .wl-pill-row {
  display: flex;
  gap: 6px;
  pointer-events: auto;
}
#${ROOT_ID} .wl-mini-pill {
  background: rgba(31, 31, 36, 0.88);
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 999px;
  color: #cbd5e1;
  font-size: 11px;
  font-weight: 600;
  padding: 4px 10px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
#${ROOT_ID} .wl-mini-pill:hover {
  border-color: #10b981;
  color: #ffffff;
}
#${ROOT_ID} .wl-dossier-modal {
  position: fixed;
  inset: 0;
  z-index: 95;
  background: rgba(9, 12, 16, 0.82);
  backdrop-filter: blur(8px);
  display: none;
  align-items: center;
  justify-content: center;
  pointer-events: auto;
}
#${ROOT_ID} .wl-dossier-modal.is-open {
  display: flex;
}
#${ROOT_ID} .wl-dossier-box {
  width: 780px;
  max-width: 92vw;
  max-height: 82vh;
  overflow-y: auto;
  background: #1a1d24;
  border: 1px solid rgba(16, 185, 129, 0.45);
  border-radius: 12px;
  padding: 20px 24px;
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.72);
}
#${ROOT_ID} .wl-dossier-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin-top: 14px;
}
#${ROOT_ID} .wl-dossier-item {
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 8px;
  padding: 10px 12px;
}
#${ROOT_ID} .wl-dossier-item.is-done {
  border-color: rgba(16, 185, 129, 0.65);
  background: rgba(16, 185, 129, 0.10);
}
`;

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export class WorkLinkPollsHud {
  /**
   * @param {import('../systems/worklink-polls.js').WorkLinkPollsEngine} engine
   * @param {object} [opts]
   */
  constructor(engine, opts = {}) {
    this.engine = engine;
    this.visible = true;
    this.dossierOpen = false;
    this.manualExpanded = false;
    this._lastPollId = null;
    this._lastRenderKey = '';

    if (typeof document === 'undefined') {
      this._root = null;
      return;
    }

    this._injectStyle();
    this._root = document.createElement('div');
    this._root.id = ROOT_ID;
    this._root.innerHTML = `
      <div class="wl-t5t-toast-slot"></div>
      <div class="wl-poll-card is-collapsed"></div>
      <div class="wl-pill-row">
        <button type="button" class="wl-mini-pill" data-action="toggle-poll">Poll</button>
        <button type="button" class="wl-mini-pill" data-action="toggle-dossier">T5T: 0/13</button>
      </div>
      <div class="wl-dossier-modal">
        <div class="wl-dossier-box"></div>
      </div>
    `;
    (opts.parent || document.body).appendChild(this._root);

    this._toastSlot = this._root.querySelector('.wl-t5t-toast-slot');
    this._cardEl = this._root.querySelector('.wl-poll-card');
    this._pollBtn = this._root.querySelector('[data-action="toggle-poll"]');
    this._dossierBtn = this._root.querySelector('[data-action="toggle-dossier"]');
    this._modalEl = this._root.querySelector('.wl-dossier-modal');
    this._modalBox = this._root.querySelector('.wl-dossier-box');

    this._onClick = (ev) => {
      const btn = ev.target?.closest?.('[data-action]');
      const act = btn?.getAttribute?.('data-action');
      if (act === 'toggle-poll') {
        this.manualExpanded = !this.manualExpanded;
        this._lastRenderKey = '';
      } else if (act === 'toggle-dossier') {
        this.setDossierOpen(!this.dossierOpen);
      } else if (act === 'close-dossier' || ev.target === this._modalEl) {
        this.setDossierOpen(false);
      }
    };
    this._root.addEventListener('click', this._onClick);
  }

  _injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = CSS_TEXT;
    document.head.appendChild(style);
  }

  setVisible(show) {
    this.visible = Boolean(show);
    if (this._root) {
      this._root.style.display = this.visible ? 'flex' : 'none';
    }
  }

  setDossierOpen(open) {
    this.dossierOpen = Boolean(open);
    if (!this._modalEl) return;
    this._modalEl.classList.toggle('is-open', this.dossierOpen);
    if (this.dossierOpen) this._renderDossier();
  }

  update() {
    if (!this._root || !this.engine || !this.visible) return;
    const snap = this.engine.getSnapshot();
    const poll = snap.activePoll;

    if (poll && poll.id !== this._lastPollId) {
      this._lastPollId = poll.id;
      this.manualExpanded = false;
    }

    // Auto-show fresh polls for 6.5s and settled polls for 4.2s; collapse otherwise to protect viewport!
    const autoShow = Boolean(
      poll &&
        ((!poll.settled && poll.elapsed <= 6.5) ||
          (poll.settled && poll.settledElapsed <= 4.2))
    );
    const shouldExpand = Boolean(poll && (autoShow || this.manualExpanded));

    const key = JSON.stringify({
      id: poll?.id,
      settled: poll?.settled,
      winner: poll?.winnerId,
      upset: poll?.isUpset,
      pcts: poll?.options?.map((o) => o.pct),
      shouldExpand,
      unlocked: snap.unlockedBounties.length,
      toasts: snap.recentToasts.map((t) => t.id),
    });
    if (key === this._lastRenderKey) return;
    this._lastRenderKey = key;

    // Update T5T & Poll pills
    this._dossierBtn.textContent = `T5T: ${snap.unlockedBounties.length}/${snap.totalBounties}`;
    this._pollBtn.textContent = poll ? (poll.settled ? 'Poll · Closed' : 'Live Poll') : 'No Poll';

    // Render active T5T Stunt toasts
    if (snap.recentToasts.length > 0) {
      this._toastSlot.innerHTML = snap.recentToasts
        .slice(-2)
        .map(
          (t) => `
          <div class="wl-t5t-toast">
            <div class="wl-t5t-toast-title">${esc(t.title)}</div>
            <div class="wl-t5t-toast-sub">${esc(t.subtitle)}</div>
          </div>`
        )
        .join('');
    } else {
      this._toastSlot.innerHTML = '';
    }

    // Render Poll card
    if (!poll || !shouldExpand) {
      this._cardEl.classList.add('is-collapsed');
      return;
    }
    this._cardEl.classList.remove('is-collapsed');
    this._cardEl.classList.toggle('is-upset', Boolean(poll.isUpset));

    const badge = poll.settled
      ? poll.isUpset
        ? 'ODDS BUSTED (+20% OC)'
        : 'POLL SETTLED'
      : 'WORKLINK LIVE POLL';

    const optsHtml = poll.options
      .map((o) => {
        const isWin = poll.settled && poll.winnerId === o.id;
        return `
          <div class="wl-poll-opt ${isWin ? 'is-winner' : ''}">
            <div class="wl-poll-bar" style="width:${o.pct}%"></div>
            <div class="wl-poll-opt-row">
              <span>${isWin ? '✓ ' : ''}${esc(o.label)}</span>
              <span class="wl-poll-pct">${o.pct}%</span>
            </div>
          </div>`;
      })
      .join('');

    this._cardEl.innerHTML = `
      <div class="wl-poll-header">
        <span class="wl-poll-live">${esc(badge)}</span>
        <span>${esc(poll.author)}</span>
      </div>
      <div class="wl-poll-q">${esc(poll.question)}</div>
      ${optsHtml}
      <div class="wl-poll-footer">
        <span>${poll.settled ? esc(poll.summaryText) : `${poll.voters} participants voted`}</span>
        <span>${snap.currentBounty ? (snap.currentBountyDone ? 'T5T ✓' : 'T5T Active') : ''}</span>
      </div>
    `;

    if (this.dossierOpen) this._renderDossier();
  }

  _renderDossier() {
    if (!this._modalBox || !this.engine) return;
    const snap = this.engine.getSnapshot();
    const cards = snap.bounties
      .map(
        (b) => `
        <div class="wl-dossier-item ${b.unlocked ? 'is-done' : ''}">
          <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;color:${b.unlocked ? '#34d399' : '#f1f5f9'}">
            <span>${b.unlocked ? '✓ ' : '○ '}${esc(b.empName)} — ${esc(b.title)}</span>
            <span style="font-size:10px;opacity:0.75">${esc(b.empKey.toUpperCase())}</span>
          </div>
          <div style="font-size:11px;color:#94a3b8;margin-top:4px">${esc(b.hint)}</div>
        </div>`
      )
      .join('');

    this._modalBox.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center">
        <div>
          <div style="font-size:11px;letter-spacing:0.08em;color:#34d399;font-weight:700">VERDANT SILICON · FLAT-ORG PERFORMANCE REVIEW</div>
          <div style="font-size:20px;font-weight:800;margin-top:2px">T5T Offboarding Stunt Dossier (${snap.unlockedBounties.length}/${snap.totalBounties})</div>
        </div>
        <button type="button" class="wl-mini-pill" data-action="close-dossier">Close</button>
      </div>
      <div style="font-size:12px;color:#cbd5e1;margin-top:6px">
        Polls Settled: <b>${snap.pollsSettled}</b> · Odds Busted: <b>${snap.pollsUpsets}</b> · Each stunt awards +15% Overclock live in combat!
      </div>
      <div class="wl-dossier-grid">${cards}</div>
    `;
  }

  destroy() {
    if (this._root) {
      this._root.removeEventListener('click', this._onClick);
      this._root.remove();
      this._root = null;
    }
  }
}

export function createWorkLinkPollsHud(engine, opts = {}) {
  return new WorkLinkPollsHud(engine, opts);
}

export default WorkLinkPollsHud;
