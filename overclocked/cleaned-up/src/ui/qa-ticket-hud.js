/**
 * Kyle's V-TRACK QA Ticket Toast & [F4] Live Frame-Data Inspector HUD
 * Owner: Session 64 (@employees)
 *
 * Browser-only DOM overlay (zero external assets, zero real trademarks,
 * strictly zero obstruction of center combat silhouette!).
 *
 * Features:
 *  - Subtle top-left V-TRACK Ticket Filing Toast whenever a reactive QA ticket
 *    is logged against the Boss's choices (auto-shows during Kyle duels or on
 *    brand-new lifetime ticket discoveries!).
 *  - Toggleable [F4] "V-TRACK QA CONSOLE" docked neatly at bottom-left:
 *    * Live 60Hz Frame-Data telemetry (Boss Windup / Hold-Delay / Active / Recovery ms
 *      + Employee I-Frames / Roll-Catch Tail / Exhaustion / Heal Window + Distance)
 *    * Interactive checklist of all 12 reactive QA Bug Tickets (X / 12 discovered!)
 */

const STYLE_ID = 'vtrack-qa-hud-styles';
const ROOT_ID = 'vtrack-qa-hud-root';

const CSS = `
#${ROOT_ID} {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 44;
  font-family: "JetBrains Mono", "Inter", ui-monospace, SFMono-Regular, monospace;
  color: #e8f5ee;
}

#${ROOT_ID} .vt-toast {
  position: fixed;
  top: 74px;
  left: 18px;
  width: 340px;
  background: rgba(11, 15, 20, 0.955);
  border: 1px solid rgba(56, 255, 122, 0.45);
  border-left: 4px solid #38ff7a;
  border-radius: 6px;
  padding: 10px 12px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.55);
  opacity: 0;
  transform: translateX(-16px);
  transition: opacity 0.18s ease, transform 0.22s ease;
}
#${ROOT_ID} .vt-toast.visible {
  opacity: 1;
  transform: translateX(0);
}
#${ROOT_ID} .vt-toast-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 10px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  margin-bottom: 4px;
}
#${ROOT_ID} .vt-badge {
  padding: 1px 6px;
  border-radius: 3px;
  font-weight: 700;
  background: rgba(255, 59, 92, 0.22);
  color: #ff6b85;
}
#${ROOT_ID} .vt-toast-title {
  font-size: 13px;
  font-weight: 700;
  color: #f4fff8;
  margin-bottom: 3px;
}
#${ROOT_ID} .vt-toast-body {
  font-size: 11px;
  line-height: 1.35;
  color: #b7cbc1;
}

#${ROOT_ID} .vt-drawer {
  position: fixed;
  bottom: 18px;
  left: 18px;
  width: 372px;
  max-height: 410px;
  display: none;
  flex-direction: column;
  gap: 8px;
  background: rgba(9, 13, 18, 0.964);
  border: 1px solid rgba(56, 255, 122, 0.42);
  border-radius: 8px;
  padding: 11px 13px;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.65);
  pointer-events: auto;
}
#${ROOT_ID} .vt-drawer.open {
  display: flex;
}
#${ROOT_ID} .vt-drawer-hdr {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid rgba(255, 255, 255, 0.10);
  padding-bottom: 6px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: #38ff7a;
}
#${ROOT_ID} .vt-fd-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}
#${ROOT_ID} .vt-fd-card {
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 5px;
  padding: 7px 8px;
}
#${ROOT_ID} .vt-fd-label {
  font-size: 9px;
  color: #8ba39a;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
#${ROOT_ID} .vt-fd-val {
  font-size: 12px;
  font-weight: 700;
  margin-top: 2px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
#${ROOT_ID} .vt-fd-sub {
  font-size: 10px;
  color: #b7cbc1;
  margin-top: 2px;
}
#${ROOT_ID} .vt-list {
  overflow-y: auto;
  max-height: 210px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding-right: 2px;
}
#${ROOT_ID} .vt-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 10.5px;
  padding: 4px 6px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.03);
  border-left: 3px solid #334155;
  color: #64748b;
}
#${ROOT_ID} .vt-row.unlocked {
  color: #e8f5ee;
  background: rgba(56, 255, 122, 0.07);
}
#${ROOT_ID} .vt-row-id {
  font-weight: 700;
  margin-right: 6px;
}
#${ROOT_ID} .vt-hint {
  font-size: 9.5px;
  color: #7c968b;
  text-align: right;
}
`;

export class QATicketHUD {
  constructor(options = {}) {
    this.open = Boolean(options.startOpen);
    this.destroyed = false;
    this._root = null;
    this._toastEl = null;
    this._drawerEl = null;
    this._fdBossPhase = null;
    this._fdBossSub = null;
    this._fdEmpStatus = null;
    this._fdEmpSub = null;
    this._countEl = null;
    this._listEl = null;
    this._lastToastId = null;
    this._lastListKey = '';
    this._onKeyDown = this._handleKeyDown.bind(this);

    this._mount();
  }

  _mount() {
    if (typeof document === 'undefined' || !document.body) return;

    if (!document.getElementById(STYLE_ID)) {
      const style = document.createElement('style');
      style.id = STYLE_ID;
      style.textContent = CSS;
      (document.head || document.body).appendChild(style);
    }

    const existing = document.getElementById(ROOT_ID);
    if (existing) existing.remove();

    const root = document.createElement('div');
    root.id = ROOT_ID;
    root.innerHTML = `
      <div class="vt-toast" data-role="toast">
        <div class="vt-toast-head">
          <span data-role="toast-id">V-TRACK // TICKET-0001</span>
          <span class="vt-badge" data-role="toast-sev">P0</span>
        </div>
        <div class="vt-toast-title" data-role="toast-title"></div>
        <div class="vt-toast-body" data-role="toast-body"></div>
      </div>
      <div class="vt-drawer${this.open ? ' open' : ''}" data-role="drawer">
        <div class="vt-drawer-hdr">
          <span>KYLE'S V-TRACK // QA CONSOLE</span>
          <span data-role="ticket-count">0 / 12</span>
        </div>
        <div class="vt-fd-grid">
          <div class="vt-fd-card">
            <div class="vt-fd-label">BOSS FRAME DATA</div>
            <div class="vt-fd-val" data-role="fd-boss-phase">NEUTRAL</div>
            <div class="vt-fd-sub" data-role="fd-boss-sub">W:0ms A:0ms R:0ms</div>
          </div>
          <div class="vt-fd-card">
            <div class="vt-fd-label">EMPLOYEE STATE</div>
            <div class="vt-fd-val" data-role="fd-emp-status">IDLE</div>
            <div class="vt-fd-sub" data-role="fd-emp-sub">STAM 100% · DIST 0.0m</div>
          </div>
        </div>
        <div class="vt-list" data-role="ticket-list"></div>
        <div class="vt-hint">[Shift+F4] Toggle QA Frame-Data &amp; Bug Tracker</div>
      </div>
    `;
    document.body.appendChild(root);

    this._root = root;
    this._toastEl = root.querySelector('[data-role="toast"]');
    this._toastIdEl = root.querySelector('[data-role="toast-id"]');
    this._toastSevEl = root.querySelector('[data-role="toast-sev"]');
    this._toastTitleEl = root.querySelector('[data-role="toast-title"]');
    this._toastBodyEl = root.querySelector('[data-role="toast-body"]');
    this._drawerEl = root.querySelector('[data-role="drawer"]');
    this._fdBossPhase = root.querySelector('[data-role="fd-boss-phase"]');
    this._fdBossSub = root.querySelector('[data-role="fd-boss-sub"]');
    this._fdEmpStatus = root.querySelector('[data-role="fd-emp-status"]');
    this._fdEmpSub = root.querySelector('[data-role="fd-emp-sub"]');
    this._countEl = root.querySelector('[data-role="ticket-count"]');
    this._listEl = root.querySelector('[data-role="ticket-list"]');

    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('keydown', this._onKeyDown);
    }
  }

  _handleKeyDown(e) {
    // F4 alone is the timing trainer's key
    if (e && e.key === 'F4' && e.shiftKey) {
      e.preventDefault?.();
      this.toggle();
    }
  }

  toggle(forceState = null) {
    this.open = forceState !== null ? Boolean(forceState) : !this.open;
    if (this._drawerEl) {
      this._drawerEl.classList.toggle('open', this.open);
    }
    return this.open;
  }

  /**
   * Update HUD from QABugTrackerEngine.getSnapshot().
   */
  update(snapshot, inCombat = true) {
    if (this.destroyed || !this._root || !snapshot) return;

    // 1. Toast display (shows during Kyle duels or on new lifetime discoveries!)
    const toast = snapshot.activeToast;
    const showToast = Boolean(
      toast && inCombat && (snapshot.isKyleFight || toast.isNewLifetime || this.open)
    );
    if (this._toastEl) {
      this._toastEl.classList.toggle('visible', showToast);
      if (showToast && toast.id !== this._lastToastId) {
        this._lastToastId = toast.id;
        this._toastEl.style.borderLeftColor = toast.accent || '#38ff7a';
        if (this._toastIdEl) this._toastIdEl.textContent = `V-TRACK // ${toast.id} (${toast.status})`;
        if (this._toastSevEl) {
          this._toastSevEl.textContent = toast.severity;
          this._toastSevEl.style.color = toast.accent || '#ff6b85';
        }
        if (this._toastTitleEl) this._toastTitleEl.textContent = toast.title;
        if (this._toastBodyEl) this._toastBodyEl.textContent = toast.summary;
      } else if (!showToast) {
        this._lastToastId = null;
      }
    }

    // 2. Live Frame-Data & Ticket Checklist (only updates DOM when drawer is open!)
    if (!this.open) return;

    const fd = snapshot.frameData || {};
    if (this._fdBossPhase) {
      this._fdBossPhase.textContent = `${fd.bossPhaseLabel || 'NEUTRAL'} · ${fd.bossAttackName || '—'}`;
      this._fdBossPhase.style.color = fd.bossPhaseColor || '#e8f5ee';
    }
    if (this._fdBossSub) {
      const holdStr = fd.bossHoldAddMs > 0 ? ` +${fd.bossHoldAddMs}ms` : '';
      this._fdBossSub.textContent = `W:${fd.bossWindupMs || 0}ms${holdStr} · A:${fd.bossActiveMs || 0}ms · R:${fd.bossRecoveryMs || 0}ms · H:${fd.bossHeat || 0}%`;
    }
    if (this._fdEmpStatus) {
      this._fdEmpStatus.textContent = `${fd.empName || '—'} · ${fd.empStatusTag || 'IDLE'}`;
      this._fdEmpStatus.style.color = fd.empStatusColor || '#e8f5ee';
    }
    if (this._fdEmpSub) {
      this._fdEmpSub.textContent = `HP ${fd.empHpPct ?? 100}% · STAM ${fd.empStaminaPct ?? 100}% · FL ${fd.empFlasks ?? 0} · ${fd.distanceM ?? 0}m`;
    }
    if (this._countEl) {
      this._countEl.textContent = `${snapshot.discoveredCount || 0} / ${snapshot.totalCatalog || 12} FILED`;
    }

    const listKey = `${snapshot.discoveredCount}:${snapshot.runFiledCount}`;
    if (listKey !== this._lastListKey && this._listEl && Array.isArray(snapshot.catalog)) {
      this._lastListKey = listKey;
      this._listEl.innerHTML = snapshot.catalog
        .map((t) => {
          const border = t.discovered ? t.accent : '#334155';
          const title = t.discovered ? t.title : '??? (Undiscovered QA Ticket)';
          const status = t.filedThisRun ? 'NEW' : t.discovered ? t.status : 'LOCKED';
          return `<div class="vt-row${t.discovered ? ' unlocked' : ''}" style="border-left-color:${border}">
            <span><span class="vt-row-id">${t.id}</span>${title}</span>
            <span>${status}</span>
          </div>`;
        })
        .join('');
    }
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    if (typeof window !== 'undefined' && window.removeEventListener) {
      window.removeEventListener('keydown', this._onKeyDown);
    }
    if (this._root && this._root.parentNode) {
      this._root.parentNode.removeChild(this._root);
    }
    this._root = null;
  }
}

export default QATicketHUD;
