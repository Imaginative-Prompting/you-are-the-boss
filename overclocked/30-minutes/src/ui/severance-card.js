/**
 * Diegetic Composure Pill + Non-Intrusive HR Severance Exit-Interview Receipt UI
 * Owner: Session 52 (@employees)
 *
 * Self-contained browser ES Module (zero external assets, zero build step,
 * guarded for headless/Node import safety). Matches WorkLink dark-mode &
 * Verdant Silicon emerald-obsidian design language (ZERO real trademarks).
 *
 * Features:
 *   1. Live Employee Composure Pill (compact, non-blocking pill below Employee HUD:
 *      hidden when neutral; illuminates cleanly for RATTLED / TILTED / IN THE ZONE /
 *      CLUTCH so players immediately read emotional tells & Flow-Break chances!).
 *   2. Instant Flow-Broken micro-banner ("FLOW SHATTERED! BACK TO THE QUEUE").
 *   3. Slide-in HR Severance Receipt Toast on Employee Defeat (3.8s auto-fade,
 *      bottom-right corner — NEVER blocks arena combat or input!), displaying
 *      Executive Grade Stamp (S+..C), Corporate Termination Code, tactical chips,
 *      $VRDT stock pump, and Next-in-Queue Call Morale preview!
 *   4. Executive Transition Order card on Boss Defeat signed by the Acting CEO!
 */

const STYLE_ID = 'vrdt-severance-composure-styles';

const STYLES_CSS = `
.vrdt-composure-pill {
  position: fixed;
  top: calc(var(--wl-top-inset, 36px) + 86px);
  left: 50%;
  transform: translateX(-50%) translateY(-6px);
  z-index: 38;
  pointer-events: none;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 4px 12px;
  border-radius: 999px;
  font-family: 'Space Grotesk', 'Inter', system-ui, sans-serif;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  background: rgba(18, 20, 26, 0.88);
  border: 1px solid rgba(255, 255, 255, 0.14);
  color: #e5e7eb;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.45);
  opacity: 0;
  transition: opacity 220ms ease, transform 220ms ease, border-color 220ms ease;
}
.vrdt-composure-pill.visible {
  opacity: 1;
  transform: translateX(-50%) translateY(0);
}
.vrdt-composure-pill[data-state="flow"] {
  border-color: rgba(0, 240, 152, 0.72);
  color: #7affcc;
  box-shadow: 0 0 18px rgba(0, 240, 152, 0.25), 0 6px 20px rgba(0, 0, 0, 0.45);
}
.vrdt-composure-pill[data-state="rattled"] {
  border-color: rgba(245, 158, 11, 0.72);
  color: #fcd34d;
}
.vrdt-composure-pill[data-state="tilted"] {
  border-color: rgba(239, 68, 68, 0.8);
  color: #fca5a5;
  box-shadow: 0 0 16px rgba(239, 68, 68, 0.25), 0 6px 20px rgba(0, 0, 0, 0.45);
}
.vrdt-composure-pill[data-state="clutch"] {
  border-color: rgba(250, 204, 21, 0.85);
  color: #fef08a;
}
.vrdt-composure-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: currentColor;
  box-shadow: 0 0 8px currentColor;
}
.vrdt-composure-hint {
  font-family: 'JetBrains Mono', monospace;
  font-size: 10px;
  font-weight: 500;
  opacity: 0.82;
  letter-spacing: 0.04em;
  text-transform: none;
}

.vrdt-flow-break-banner {
  position: fixed;
  top: calc(var(--wl-top-inset, 36px) + 122px);
  left: 50%;
  transform: translateX(-50%) scale(0.92);
  z-index: 42;
  pointer-events: none;
  padding: 5px 16px;
  border-radius: 6px;
  background: linear-gradient(90deg, rgba(16, 185, 129, 0.92), rgba(250, 204, 21, 0.92));
  color: #0b0e14;
  font-family: 'Space Grotesk', 'Inter', sans-serif;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.55);
  opacity: 0;
  transition: opacity 180ms ease, transform 200ms cubic-bezier(0.2, 0.9, 0.2, 1);
}
.vrdt-flow-break-banner.visible {
  opacity: 1;
  transform: translateX(-50%) scale(1);
}

.vrdt-severance-card {
  position: fixed;
  right: calc(var(--wl-right-inset, 164px) + 18px);
  bottom: 156px;
  width: 344px;
  z-index: 42;
  pointer-events: none;
  background: linear-gradient(160deg, rgba(22, 24, 31, 0.96), rgba(13, 15, 20, 0.97));
  border: 1px solid rgba(16, 185, 129, 0.45);
  border-left: 4px solid #10b981;
  border-radius: 8px;
  padding: 13px 15px 12px;
  color: #f3f4f6;
  font-family: 'Inter', system-ui, sans-serif;
  box-shadow: 0 18px 44px rgba(0, 0, 0, 0.62), inset 0 1px 0 rgba(255, 255, 255, 0.06);
  opacity: 0;
  transform: translateX(28px);
  transition: opacity 260ms ease, transform 280ms cubic-bezier(0.2, 0.8, 0.2, 1);
}
.vrdt-severance-card.visible {
  opacity: 1;
  transform: translateX(0);
}
.vrdt-severance-card.takeover {
  border-color: rgba(250, 204, 21, 0.65);
  border-left-color: #facc15;
}
.vrdt-sev-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-family: 'JetBrains Mono', monospace;
  font-size: 10px;
  letter-spacing: 0.1em;
  color: #6ee7b7;
  text-transform: uppercase;
  margin-bottom: 6px;
}
.vrdt-severance-card.takeover .vrdt-sev-header {
  color: #fde047;
}
.vrdt-sev-main {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 8px;
}
.vrdt-sev-name {
  font-family: 'Space Grotesk', sans-serif;
  font-size: 16px;
  font-weight: 700;
  color: #ffffff;
  line-height: 1.15;
}
.vrdt-sev-role {
  font-size: 11px;
  color: #9ca3af;
  margin-top: 2px;
}
.vrdt-sev-grade {
  flex-shrink: 0;
  min-width: 46px;
  height: 40px;
  padding: 0 8px;
  border-radius: 6px;
  border: 2px solid #10b981;
  background: rgba(16, 185, 129, 0.14);
  color: #6ee7b7;
  font-family: 'Space Grotesk', sans-serif;
  font-size: 20px;
  font-weight: 800;
  display: flex;
  align-items: center;
  justify-content: center;
  letter-spacing: 0.04em;
}
.vrdt-severance-card.takeover .vrdt-sev-grade {
  border-color: #facc15;
  background: rgba(250, 204, 21, 0.15);
  color: #fef08a;
  font-size: 14px;
}
.vrdt-sev-code {
  font-family: 'JetBrains Mono', monospace;
  font-size: 11px;
  font-weight: 700;
  color: #e5e7eb;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 5px;
  padding: 5px 8px;
  margin-bottom: 8px;
}
.vrdt-sev-sub {
  font-family: 'Inter', sans-serif;
  font-weight: 400;
  font-size: 11px;
  color: #9ca3af;
  margin-top: 2px;
}
.vrdt-sev-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-bottom: 8px;
}
.vrdt-sev-chip {
  font-family: 'JetBrains Mono', monospace;
  font-size: 10px;
  padding: 2px 7px;
  border-radius: 4px;
  background: rgba(16, 185, 129, 0.13);
  border: 1px solid rgba(16, 185, 129, 0.30);
  color: #a7f3d0;
}
.vrdt-sev-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-family: 'JetBrains Mono', monospace;
  font-size: 10px;
  color: #9ca3af;
  border-top: 1px dashed rgba(255, 255, 255, 0.12);
  padding-top: 7px;
}
.vrdt-sev-stock-up {
  color: #34d399;
  font-weight: 700;
}
.vrdt-sev-stock-down {
  color: #f87171;
  font-weight: 700;
}
`;

const STATE_LABELS = Object.freeze({
  flow: { label: 'IN THE ZONE', hint: 'Break Flow w/ Delay or Grab' },
  rattled: { label: 'RATTLED', hint: 'Sloppier dodges' },
  tilted: { label: 'TILTED', hint: 'Panic-rolling!' },
  clutch: { label: 'CLUTCH', hint: '0 Flasks Left' },
});

function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export class SeveranceCardUI {
  constructor(options = {}) {
    this.mountEl =
      options.mountEl ||
      options.root ||
      options.container ||
      (typeof document !== 'undefined' ? document.body : null);
    this.eventBus = options.eventBus || options.bus || null;
    this.hideTimer = null;
    this.flowTimer = null;
    this.pillEl = null;
    this.flowEl = null;
    this.cardEl = null;
    this._unsubs = [];

    if (typeof document !== 'undefined' && this.mountEl) {
      this._ensureStyles();
      this._createDom();
    }
    if (this.eventBus) {
      this.attachEventBus(this.eventBus);
    }
  }

  _ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = STYLES_CSS;
    (document.head || document.documentElement).appendChild(style);
  }

  _createDom() {
    this.pillEl = document.createElement('div');
    this.pillEl.className = 'vrdt-composure-pill';
    this.pillEl.setAttribute('aria-live', 'polite');

    this.flowEl = document.createElement('div');
    this.flowEl.className = 'vrdt-flow-break-banner';
    this.flowEl.setAttribute('aria-live', 'polite');

    this.cardEl = document.createElement('div');
    this.cardEl.className = 'vrdt-severance-card';
    this.cardEl.setAttribute('aria-live', 'polite');

    this.mountEl.appendChild(this.pillEl);
    this.mountEl.appendChild(this.flowEl);
    this.mountEl.appendChild(this.cardEl);
  }

  showFlowBrokenBanner(payload = {}, durationMs = 1700) {
    if (!this.flowEl) return;
    if (this.flowTimer) {
      clearTimeout(this.flowTimer);
      this.flowTimer = null;
    }
    const name = payload?.employeeName ? `${payload.employeeName.toUpperCase()} ` : '';
    const oc = Number(payload?.overclockGain ?? 12);
    this.flowEl.textContent = `FLOW SHATTERED! ${name}RATTLED · +${oc}% OVERCLOCK`;
    this.flowEl.classList.add('visible');
    if (durationMs > 0 && typeof setTimeout === 'function') {
      this.flowTimer = setTimeout(() => {
        this.flowEl?.classList.remove('visible');
      }, durationMs);
    }
  }

  updateComposure(snapshot) {
    if (!this.pillEl) return;
    const state = snapshot?.state || 'composed';
    const meta = STATE_LABELS[state];
    if (!meta) {
      this.pillEl.classList.remove('visible');
      this.pillEl.removeAttribute('data-state');
      return;
    }
    this.pillEl.setAttribute('data-state', state);
    this.pillEl.innerHTML =
      `<span class="vrdt-composure-dot"></span>` +
      `<span>${escapeHtml(meta.label)}</span>` +
      `<span class="vrdt-composure-hint">· ${escapeHtml(meta.hint)}</span>`;
    this.pillEl.classList.add('visible');
  }

  showDossier(dossier, durationMs = 4200) {
    if (!this.cardEl || !dossier) return;
    if (this.hideTimer) {
      clearTimeout(this.hideTimer);
      this.hideTimer = null;
    }

    const isTakeover = Boolean(dossier.bossDefeated);
    this.cardEl.classList.toggle('takeover', isTakeover);

    const headerLeft = isTakeover
      ? 'VERDANT SILICON // EXECUTIVE TRANSITION'
      : 'VERDANT SILICON // HR OFFBOARDING';
    const headerRight = `${dossier.durationSec}s · ${dossier.badgeNumber}`;
    const stockSign = dossier.stockDeltaPct >= 0 ? '+' : '';
    const stockClass = dossier.stockDeltaPct >= 0 ? 'vrdt-sev-stock-up' : 'vrdt-sev-stock-down';
    const capSign = dossier.marketCapDeltaB >= 0 ? '+' : '-';
    const chipsHtml = (dossier.highlights || [])
      .map((h) => `<span class="vrdt-sev-chip">${escapeHtml(h)}</span>`)
      .join('');
    const nextHtml = dossier.nextMoraleTag
      ? `NEXT: ${escapeHtml(dossier.nextMoraleTag)}`
      : escapeHtml(dossier.verdict);

    this.cardEl.innerHTML = `
      <div class="vrdt-sev-header">
        <span>${escapeHtml(headerLeft)}</span>
        <span>${escapeHtml(headerRight)}</span>
      </div>
      <div class="vrdt-sev-main">
        <div>
          <div class="vrdt-sev-name">${escapeHtml(dossier.employeeFullName)}</div>
          <div class="vrdt-sev-role">${escapeHtml(dossier.employeeRole)}</div>
        </div>
        <div class="vrdt-sev-grade">${escapeHtml(dossier.grade)}</div>
      </div>
      <div class="vrdt-sev-code">
        <div>${escapeHtml(dossier.code)}: ${escapeHtml(dossier.codeLabel)}</div>
        <div class="vrdt-sev-sub">${escapeHtml(dossier.codeSubtitle)}</div>
      </div>
      <div class="vrdt-sev-chips">${chipsHtml}</div>
      <div class="vrdt-sev-footer">
        <span class="${stockClass}">$VRDT ${stockSign}${dossier.stockDeltaPct}% (${capSign}$${Math.abs(dossier.marketCapDeltaB)}B)</span>
        <span>${nextHtml}</span>
      </div>
    `;

    this.cardEl.classList.add('visible');
    if (durationMs > 0 && typeof setTimeout === 'function') {
      this.hideTimer = setTimeout(() => {
        this.cardEl?.classList.remove('visible');
      }, durationMs);
    }
  }

  hideAll() {
    if (this.hideTimer) {
      clearTimeout(this.hideTimer);
      this.hideTimer = null;
    }
    if (this.flowTimer) {
      clearTimeout(this.flowTimer);
      this.flowTimer = null;
    }
    this.pillEl?.classList.remove('visible');
    this.flowEl?.classList.remove('visible');
    this.cardEl?.classList.remove('visible');
  }

  attachEventBus(bus) {
    this.detachEventBus();
    this.eventBus = bus;
    if (!bus || typeof bus.on !== 'function') return;
    const sub = (ev, fn) => {
      const off = bus.on(ev, fn);
      if (typeof off === 'function') this._unsubs.push(off);
    };
    sub('composure:update', (snap) => this.updateComposure(snap));
    sub('composure:flow_broken', (payload) => this.showFlowBrokenBanner(payload));
    sub('hr:severance_dossier', (dossier) => this.showDossier(dossier));
    sub('run:started', () => this.hideAll());
  }

  attach(bus) {
    return this.attachEventBus(bus);
  }

  detach() {
    return this.detachEventBus();
  }

  detachEventBus() {
    while (this._unsubs.length > 0) {
      const off = this._unsubs.pop();
      try { off(); } catch (_) { /* ignore */ }
    }
  }

  dispose() {
    this.detachEventBus();
    this.hideAll();
    this.pillEl?.remove();
    this.flowEl?.remove();
    this.cardEl?.remove();
    this.pillEl = null;
    this.flowEl = null;
    this.cardEl = null;
  }
}

/**
 * Pure helper returning sleek dark-mode Q4 Offboarding Audit Ledger HTML
 * embeddable on Victory / Defeat summary overlays.
 */
export function renderRunLedgerHTML(ledger = []) {
  if (!Array.isArray(ledger) || ledger.length === 0) return '';
  const rows = ledger
    .map(
      (d) =>
        `<tr><td>${escapeHtml(d.employeeName)}</td><td>${escapeHtml(d.code)}</td><td>${escapeHtml(d.grade)}</td><td>${escapeHtml(d.durationSec)}s</td></tr>`
    )
    .join('');
  return `<table class="vrdt-hr-ledger"><thead><tr><th>Employee</th><th>Code</th><th>Grade</th><th>Time</th></tr></thead><tbody>${rows}</tbody></table>`;
}

export function createSeveranceCardUI(options = {}) {
  return new SeveranceCardUI(options);
}

export default SeveranceCardUI;
