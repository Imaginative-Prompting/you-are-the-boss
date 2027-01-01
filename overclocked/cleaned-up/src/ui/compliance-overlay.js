/**
 * src/ui/compliance-overlay.js
 * 1:1 WorkLink Dark-Mode Compliance Recording Banner, Red-Tape Tether Snap Cue,
 * Exhibit A/B/C Ledger Pill, Subpoena/Unchained Stamp Flashes & Q4 Audit Report Card.
 *
 * Owner: Session 62 (@62)
 * Visual reference: dark-mode call transcription toast ($MEETING/3-dark-with-side-panel.png),
 * rebuilt 100% in code with ZERO external branding and ZERO center-combat obstruction.
 *
 * Safe layout zones (1920x1080):
 *  - Recording Banner: top-center brief auto-dismiss pill (below WorkLink top bar, pointer-events: none)
 *  - Exhibit & Audit Risk Pill: upper-right safe lane (just left of WorkLink participant rail)
 *  - Red-Tape Tether Alert: compact lower-center bar ABOVE Boss HUD (only while tethered!)
 *  - Stamp Flash: crisp 1.4s non-blocking tilted legal stamp in upper-center-left safe zone
 */

import { COMPLIANCE_EVENTS } from '../systems/compliance-audit-director.js';

const STYLE_ID = 'overclocked-compliance-overlay-style';

function injectStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    #wl-compliance-root {
      position: fixed;
      inset: 0;
      pointer-events: none;
      z-index: 44;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      color: #f3f4f6;
    }

    /* 1:1 WorkLink Dark-Mode "Compliance recording has started" Toast */
    .wlc-rec-banner {
      position: fixed;
      top: 46px;
      left: 50%;
      transform: translate(-50%, -18px);
      width: min(560px, 52vw);
      background: rgba(31, 31, 35, 0.973);
      border: 1px solid rgba(255, 255, 255, 0.14);
      border-left: 3px solid #e11d48;
      border-radius: 6px;
      padding: 10px 14px;
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.62);
      opacity: 0;
      transition: transform 0.28s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.28s ease;
    }
    .wlc-rec-banner.wlc-visible {
      opacity: 1;
      transform: translate(-50%, 0);
    }
    .wlc-rec-head {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
      font-weight: 600;
      color: #ffffff;
      margin-bottom: 3px;
    }
    .wlc-rec-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #ef4444;
      box-shadow: 0 0 8px #ef4444;
      animation: wlcPulse 2.4s infinite ease-in-out;
    }
    .wlc-rec-sub {
      font-size: 11.5px;
      line-height: 1.38;
      color: #c7ccd4;
    }

    /* Compact Exhibit A/B/C & Audit Risk Pill (right of combat, left of WorkLink tile rail) */
    .wlc-ledger {
      position: fixed;
      top: 52px;
      right: 292px;
      width: 224px;
      background: rgba(20, 20, 25, 0.946);
      border: 1px solid rgba(200, 30, 58, 0.45);
      border-radius: 6px;
      padding: 8px 10px;
      box-shadow: 0 8px 22px rgba(0, 0, 0, 0.5);
      opacity: 0;
      transform: translateY(-8px);
      transition: opacity 0.25s ease, transform 0.25s ease;
    }
    .wlc-ledger.wlc-visible {
      opacity: 1;
      transform: translateY(0);
    }
    .wlc-ledger-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #fca5a5;
      margin-bottom: 5px;
    }
    .wlc-risk-bar {
      height: 4px;
      border-radius: 99px;
      background: rgba(255, 255, 255, 0.1);
      overflow: hidden;
      margin-bottom: 6px;
    }
    .wlc-risk-fill {
      height: 100%;
      width: 0%;
      background: linear-gradient(90deg, #f59e0b, #e11d48);
      transition: width 0.22s ease;
    }
    .wlc-exhibits-row {
      display: flex;
      gap: 6px;
      align-items: center;
    }
    .wlc-exhibit-dot {
      flex: 1;
      text-align: center;
      font-size: 9.5px;
      font-weight: 700;
      padding: 2px 4px;
      border-radius: 3px;
      border: 1px solid rgba(255, 255, 255, 0.14);
      color: rgba(255, 255, 255, 0.35);
      background: rgba(255, 255, 255, 0.03);
    }
    .wlc-exhibit-dot.wlc-armed {
      border-color: #fbbf24;
      color: #fef3c7;
      background: rgba(200, 30, 58, 0.65);
      box-shadow: 0 0 10px rgba(225, 29, 72, 0.45);
    }
    .wlc-exhibit-warn {
      margin-top: 5px;
      font-size: 10px;
      font-weight: 700;
      color: #fde047;
      letter-spacing: 0.04em;
      display: none;
    }
    .wlc-exhibit-warn.wlc-active {
      display: block;
      animation: wlcPulse 2s infinite ease-in-out;
    }

    /* Crisp Red-Tape Tether Snap Prompt (appears ONLY while tethered!) */
    .wlc-tether-bar {
      position: fixed;
      left: 50%;
      bottom: 146px;
      transform: translate(-50%, 10px);
      background: linear-gradient(90deg, rgba(136, 19, 55, 0.94), rgba(200, 30, 58, 0.94));
      border: 1px solid rgba(253, 224, 71, 0.72);
      border-radius: 6px;
      padding: 7px 16px;
      text-align: center;
      box-shadow: 0 0 24px rgba(225, 29, 72, 0.55);
      opacity: 0;
      transition: opacity 0.16s ease, transform 0.16s ease;
    }
    .wlc-tether-bar.wlc-visible {
      opacity: 1;
      transform: translate(-50%, 0);
    }
    .wlc-tether-title {
      font-size: 12px;
      font-weight: 800;
      letter-spacing: 0.08em;
      color: #fef9c3;
      text-transform: uppercase;
    }
    .wlc-tether-progress {
      margin-top: 4px;
      height: 3px;
      background: rgba(0, 0, 0, 0.4);
      border-radius: 99px;
      overflow: hidden;
    }
    .wlc-tether-fill {
      height: 100%;
      width: 100%;
      background: #fde047;
    }

    /* Tilted Legal Stamp Flash (SUBPOENAED / UNCHAINED / OBJECTION SUSTAINED) */
    .wlc-stamp {
      position: fixed;
      top: 132px;
      left: 50%;
      transform: translate(-50%, 0) rotate(-3deg) scale(1.22);
      border: 2.5px solid #e11d48;
      background: rgba(18, 12, 16, 0.88);
      padding: 6px 16px;
      border-radius: 4px;
      text-align: center;
      opacity: 0;
      transition: opacity 0.2s ease, transform 0.2s cubic-bezier(0.16, 1, 0.3, 1);
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.65);
    }
    .wlc-stamp.wlc-visible {
      opacity: 1;
      transform: translate(-50%, 0) rotate(-3deg) scale(1);
    }
    .wlc-stamp[data-tone="emerald"] { border-color: #10f58c; }
    .wlc-stamp[data-tone="gold"] { border-color: #fbbf24; }
    .wlc-stamp[data-tone="amber"] { border-color: #fb923c; }
    .wlc-stamp-main {
      font-size: 15px;
      font-weight: 900;
      letter-spacing: 0.12em;
      color: #ffffff;
      text-transform: uppercase;
    }
    .wlc-stamp-sub {
      font-size: 11px;
      color: #e5e7eb;
      margin-top: 2px;
    }

    /* Docked End-of-Run Q4 Compliance Audit Report Card (non-obstructive bottom-right corner) */
    .wlc-report-dock {
      position: fixed;
      right: 26px;
      bottom: 26px;
      z-index: 62;
      opacity: 0;
      transform: translateY(18px);
      transition: opacity 0.35s ease, transform 0.35s cubic-bezier(0.16, 1, 0.3, 1);
      pointer-events: none;
    }
    .wlc-report-dock.wlc-visible {
      opacity: 1;
      transform: translateY(0);
    }
    /* Losing and winning: each thing has its own place, and they come one after the other.
       Top left who took over, top right the two buttons and under them the notice, at the bottom the buttons, the captions above them, the audit card in the free corner over the chat's input. */
    html[data-hud="end"] .wlc-report-dock { right: 14px; bottom: 14px; width: calc(var(--wl-right-inset, 340px) - 28px); transition-delay: 1.2s; }
    html[data-hud="end"] .wlc-report-card { max-width: none !important; box-sizing: border-box; background: rgb(16, 18, 24) !important; }
    .wl-mode-takeover .wl-transcription-toast { top: 112px; left: auto; right: 18px; transform: translateY(-8px); max-width: min(470px, 46%); }
    .wl-mode-takeover .wl-transcription-toast[data-visible="true"] { transform: translateY(0); }
    html[data-hud="end"] .ov-takeover-ribbon { max-width: calc((100% - var(--wl-right-inset, 340px)) * 0.5 - 60px); box-sizing: border-box; }
    html:has(.om-postmatch-dock) .wl-presenter-pill { display: none; }
    html[data-hud="end"] .ov-root .ov-subtitle-dock { left: calc((100% - var(--wl-right-inset, 340px)) / 2); width: min(820px, calc(100% - var(--wl-right-inset, 340px) - 80px)); }
    html:has(.om-postmatch-dock) .ov-root .ov-subtitle-dock { bottom: 224px; }

    @keyframes wlcPulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.74; }
    }
  `;
  document.head.appendChild(style);
}

export class ComplianceOverlay {
  constructor(options = {}) {
    this._root = null;
    this._bannerEl = null;
    this._ledgerEl = null;
    this._riskFillEl = null;
    this._riskTextEl = null;
    this._exhibitDots = [];
    this._exhibitWarnEl = null;
    this._tetherEl = null;
    this._tetherTitleEl = null;
    this._tetherFillEl = null;
    this._stampEl = null;
    this._stampMainEl = null;
    this._stampSubEl = null;
    this._reportDockEl = null;
    this._unsubs = [];
    this._bannerTimer = null;
    this._stampTimer = null;
    this._mounted = false;

    if (options.autoMount !== false && typeof document !== 'undefined') {
      this.mount(options.parent || document.body);
    }
    if (options.eventBus) {
      this.attach(options.eventBus);
    }
  }

  mount(parent) {
    if (this._mounted || typeof document === 'undefined' || !parent) return this;
    injectStyles();

    const root = document.createElement('div');
    root.id = 'wl-compliance-root';

    // 1. WorkLink Dark-Mode Compliance Recording Toast
    const banner = document.createElement('div');
    banner.className = 'wlc-rec-banner';
    banner.innerHTML = `
      <div class="wlc-rec-head">
        <span class="wlc-rec-dot"></span>
        <span class="wlc-rec-title">Compliance recording has started</span>
      </div>
      <div class="wlc-rec-sub">Let everyone know they are being audited under Policy #409-B.</div>
    `;

    // 2. Compact Exhibit A/B/C & Audit Risk Pill
    const ledger = document.createElement('div');
    ledger.className = 'wlc-ledger';
    ledger.innerHTML = `
      <div class="wlc-ledger-top">
        <span>AUDIT LEDGER</span>
        <span class="wlc-risk-pct">0%</span>
      </div>
      <div class="wlc-risk-bar"><div class="wlc-risk-fill"></div></div>
      <div class="wlc-exhibits-row">
        <div class="wlc-exhibit-dot">EX-A</div>
        <div class="wlc-exhibit-dot">EX-B</div>
        <div class="wlc-exhibit-dot">EX-C</div>
      </div>
      <div class="wlc-exhibit-warn">RESTING MY CASE — INTERRUPT GAVEL!</div>
    `;

    // 3. Red-Tape Tether Snap Cue
    const tether = document.createElement('div');
    tether.className = 'wlc-tether-bar';
    tether.innerHTML = `
      <div class="wlc-tether-title">RED-TAPE TETHERED — HEAVY / SPIN / DRIFT TO SNAP!</div>
      <div class="wlc-tether-progress"><div class="wlc-tether-fill"></div></div>
    `;

    // 4. Legal Stamp Flash
    const stamp = document.createElement('div');
    stamp.className = 'wlc-stamp';
    stamp.innerHTML = `
      <div class="wlc-stamp-main"></div>
      <div class="wlc-stamp-sub"></div>
    `;

    // 5. End-of-Run Q4 Compliance Audit Report Dock
    const reportDock = document.createElement('div');
    reportDock.className = 'wlc-report-dock';

    root.appendChild(banner);
    root.appendChild(ledger);
    root.appendChild(tether);
    root.appendChild(stamp);
    root.appendChild(reportDock);
    parent.appendChild(root);

    this._root = root;
    this._bannerEl = banner;
    this._ledgerEl = ledger;
    this._riskFillEl = ledger.querySelector('.wlc-risk-fill');
    this._riskTextEl = ledger.querySelector('.wlc-risk-pct');
    this._exhibitDots = Array.from(ledger.querySelectorAll('.wlc-exhibit-dot'));
    this._exhibitWarnEl = ledger.querySelector('.wlc-exhibit-warn');
    this._tetherEl = tether;
    this._tetherTitleEl = tether.querySelector('.wlc-tether-title');
    this._tetherFillEl = tether.querySelector('.wlc-tether-fill');
    this._stampEl = stamp;
    this._stampMainEl = stamp.querySelector('.wlc-stamp-main');
    this._stampSubEl = stamp.querySelector('.wlc-stamp-sub');
    this._reportDockEl = reportDock;
    this._mounted = true;
    return this;
  }

  attach(eventBus) {
    this.detach();
    if (!eventBus || typeof eventBus.on !== 'function') return () => {};
    const sub = (ev, fn) => {
      const off = eventBus.on(ev, fn);
      if (typeof off === 'function') this._unsubs.push(off);
    };

    sub(COMPLIANCE_EVENTS.RECORDING_STARTED, (p) => this.showRecordingBanner(p));
    sub(COMPLIANCE_EVENTS.RISK_CHANGED, (p) => this.updateRisk(p));
    sub(COMPLIANCE_EVENTS.EXHIBIT_UPDATE, (p) => this.updateExhibits(p));
    sub(COMPLIANCE_EVENTS.TETHER_STATE, (p) => this.updateTether(p));
    sub(COMPLIANCE_EVENTS.STAMP_FLASH, (p) => this.flashStamp(p));
    sub(COMPLIANCE_EVENTS.REPORT_READY, (report) => this.showAuditReport(report));
    sub(COMPLIANCE_EVENTS.REPORT_DISMISS, () => this.hideAuditReport());

    return () => this.detach();
  }

  detach() {
    for (const off of this._unsubs) {
      try { off(); } catch { /* ignore */ }
    }
    this._unsubs.length = 0;
  }

  showRecordingBanner(payload = {}) {
    if (!this._bannerEl) return;
    const titleEl = this._bannerEl.querySelector('.wlc-rec-title');
    const subEl = this._bannerEl.querySelector('.wlc-rec-sub');
    if (titleEl) titleEl.textContent = payload.title || 'Compliance recording has started';
    if (subEl) subEl.textContent = payload.subtitle || 'Policy #409-B regulatory transcription is active.';
    this._bannerEl.classList.add('wlc-visible');

    if (this._bannerTimer) clearTimeout(this._bannerTimer);
    this._bannerTimer = setTimeout(() => {
      if (this._bannerEl) this._bannerEl.classList.remove('wlc-visible');
    }, 4600);
  }

  updateRisk(payload = {}) {
    if (!this._ledgerEl) return;
    const risk = Math.max(0, Math.min(100, Math.round(Number(payload.auditRisk || 0))));
    if (this._riskFillEl) this._riskFillEl.style.width = `${risk}%`;
    if (this._riskTextEl) {
      const fine = Number(payload.totalFineMillions || 0);
      this._riskTextEl.textContent = fine > 0 ? `${risk}% · $${fine.toFixed(1)}M` : `${risk}%`;
    }
    if (risk >= 50) {
      this._ledgerEl.classList.add('wlc-visible');
    } else if (risk === 0) {
      this._ledgerEl.classList.remove('wlc-visible');
    }
  }

  showAuditReport(report) {
    if (!this._reportDockEl || !report) return;
    const card = this.buildAuditReportCard(report);
    if (!card) return;
    this._reportDockEl.innerHTML = '';
    this._reportDockEl.appendChild(card);
    this._reportDockEl.classList.add('wlc-visible');
    if (this._ledgerEl) this._ledgerEl.classList.remove('wlc-visible');
    if (this._tetherEl) this._tetherEl.classList.remove('wlc-visible');
  }

  hideAuditReport() {
    if (!this._reportDockEl) return;
    this._reportDockEl.classList.remove('wlc-visible');
  }

  updateExhibits(payload = {}) {
    if (!this._ledgerEl) return;
    const count = Number(payload.count || 0);
    if (payload.isAuditorFight || count > 0) {
      this._ledgerEl.classList.add('wlc-visible');
    }
    this._exhibitDots.forEach((el, idx) => {
      el.classList.toggle('wlc-armed', idx < count);
    });
    if (this._exhibitWarnEl) {
      this._exhibitWarnEl.classList.toggle('wlc-active', Boolean(payload.detonationImminent));
    }
  }

  updateTether(payload = {}) {
    if (!this._tetherEl) return;
    const active = Boolean(payload.active);
    this._tetherEl.classList.toggle('wlc-visible', active);
    if (active) {
      if (this._tetherTitleEl && payload.hint) {
        this._tetherTitleEl.textContent = `RED-TAPE TETHERED — ${payload.hint}`;
      }
      if (this._tetherFillEl) {
        const ratio = Math.max(0, Math.min(1, Number(payload.remaining || 0) / Math.max(0.1, Number(payload.duration || 2.6))));
        this._tetherFillEl.style.width = `${(ratio * 100).toFixed(1)}%`;
      }
    }
  }

  flashStamp(payload = {}) {
    if (!this._stampEl) return;
    this._stampEl.dataset.tone = payload.tone || 'crimson';
    if (this._stampMainEl) this._stampMainEl.textContent = payload.stamp || 'CITATION ISSUED';
    if (this._stampSubEl) this._stampSubEl.textContent = payload.subtext || '';
    this._stampEl.classList.add('wlc-visible');

    if (this._stampTimer) clearTimeout(this._stampTimer);
    this._stampTimer = setTimeout(() => {
      if (this._stampEl) this._stampEl.classList.remove('wlc-visible');
    }, 1550);
  }

  /**
   * Builds a standalone DOM card for the End-of-Run Q4 Compliance Audit Report
   * (mountable cleanly inside Victory/Defeat overlays by @80/@79/@5).
   */
  buildAuditReportCard(report) {
    if (typeof document === 'undefined' || !report) return null;
    const card = document.createElement('div');
    card.className = 'wlc-report-card';
    card.style.cssText = [
      'background:rgba(16,18,24,0.92)',
      `border:1px solid ${report.color || '#e11d48'}`,
      'border-radius:8px',
      'padding:12px 16px',
      'color:#f3f4f6',
      'max-width:460px',
      'font-family:Inter,-apple-system,BlinkMacSystemFont,sans-serif',
      'box-shadow:0 10px 28px rgba(0,0,0,0.55)',
    ].join(';');

    const rows = (report.topCitations || [])
      .map(
        (c) =>
          `<div style="display:flex;justify-content:space-between;font-size:11.5px;margin-top:4px;color:#d1d5db;">
            <span><strong>${c.code}</strong> · ${c.title}${c.count > 1 ? ` (×${c.count})` : ''}</span>
            <span style="color:#fca5a5;">$${c.totalFine.toFixed(1)}M</span>
          </div>`
      )
      .join('');

    card.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(255,255,255,0.12);padding-bottom:6px;">
        <div>
          <div style="font-size:10px;letter-spacing:0.1em;color:#9ca3af;text-transform:uppercase;">Q4 Compliance Audit · Run #${report.runNumber}</div>
          <div style="font-size:13px;font-weight:800;color:${report.color || '#f43f5e'};">${report.label}</div>
        </div>
        <div style="font-size:26px;font-weight:900;color:${report.color || '#f43f5e'};">${report.grade}</div>
      </div>
      <div style="font-size:11.5px;color:#cbd5e1;margin-top:6px;">${report.note}</div>
      ${rows || '<div style="font-size:11.5px;color:#86efac;margin-top:6px;">Zero reportable compliance violations logged.</div>'}
      <div style="display:flex;justify-content:space-between;margin-top:8px;padding-top:6px;border-top:1px solid rgba(255,255,255,0.1);font-size:11px;color:#94a3b8;">
        <span>Violations: ${report.violationCount} · Chains Snapped: ${report.chainSnaps}</span>
        <span>Est. Liability: <strong style="color:#f8fafc;">$${Number(report.totalFineMillions || 0).toFixed(1)}M</strong></span>
      </div>
    `;
    return card;
  }

  destroy() {
    this.detach();
    if (this._bannerTimer) clearTimeout(this._bannerTimer);
    if (this._stampTimer) clearTimeout(this._stampTimer);
    if (this._root && this._root.parentNode) {
      this._root.parentNode.removeChild(this._root);
    }
    this._root = null;
    this._mounted = false;
  }
}

export function createComplianceOverlay(options = {}) {
  return new ComplianceOverlay(options);
}

export default ComplianceOverlay;
