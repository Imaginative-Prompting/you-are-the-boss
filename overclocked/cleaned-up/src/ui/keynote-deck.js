/**
 * Dynamic Q4 KeyPulse Investor Slide Deck ("Go Further" Surprise Feature!)
 *
 * Generates a hilarious, razor-sharp 3-slide Verdant Silicon ($VRDT) Investor Presentation
 * from the player's REAL run telemetry (via MarketShowmanshipEngine.getEarningsSummary()):
 *   Slide 1: AXIS-LESS HOCKEY-STICK BENCHMARK (emerald bar physically smashing out of frame!)
 *   Slide 2: OFFBOARDING LEDGER — Per-Employee Severance Receipts & Parody Secrets Uncovered
 *   Slide 3: THE FLAT ORG CHART (60 Direct Reports -> 0, live spiderweb canvas!)
 *
 * Triggerable cleanly on Victory / Defeat via floating pill button or hotkey [K],
 * navigable with KB+M (ArrowLeft/ArrowRight, A/D, Escape) and Gamepad (LB/RB, D-Pad, B).
 * Strictly zero combat obstruction (only surfaces on Victory/Defeat or explicit open()).
 *
 * Owner: Session 9 (@research)
 */

import { EVENTS, GAME_STATE } from '../contracts/index.js';
import { PARODY_SECRETS_CATALOG } from '../systems/market-engine.js';
import { panelMayOpen } from './panel-keys.js';

const STYLE_ID = 'keynote-deck-style';

const DECK_CSS = `
#keynote-deck-trigger {
  position: fixed;
  bottom: 24px;
  right: 26px;
  z-index: 46;
  display: none;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  border-radius: 7px;
  border: 1px solid rgba(76, 255, 26, 0.55);
  background: linear-gradient(135deg, rgba(13, 18, 15, 0.94), rgba(20, 32, 22, 0.92));
  color: #E8FFE0;
  font-family: 'Space Grotesk', 'Inter', sans-serif;
  font-size: 12.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  cursor: pointer;
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.55), 0 0 18px rgba(76, 255, 26, 0.22);
  transition: box-shadow 150ms ease;
}

#keynote-deck-trigger.is-visible { display: inline-flex; }
#keynote-deck-trigger:hover {
  transform: translateY(-2px);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.6), 0 0 26px rgba(76, 255, 26, 0.4);
}

#keynote-deck-trigger kbd {
  font-family: 'JetBrains Mono', monospace;
  font-size: 10.5px;
  padding: 2px 6px;
  border-radius: 4px;
  background: rgba(76, 255, 26, 0.18);
  color: #7EFF5A;
}

#keynote-deck-modal {
  position: fixed;
  inset: 0;
  z-index: 56;
  display: none;
  align-items: center;
  justify-content: center;
  background: rgba(7, 9, 12, 0.937);
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
  color: #EAECEF;
}

#keynote-deck-modal.is-open { display: flex; }

.kd-stage {
  width: min(1160px, 92vw);
  height: min(680px, 88vh);
  background: radial-gradient(circle at 80% 10%, rgba(76, 255, 26, 0.10), transparent 45%), #0D1014;
  border: 1px solid rgba(76, 255, 26, 0.34);
  border-radius: 12px;
  box-shadow: 0 28px 90px rgba(0, 0, 0, 0.78), 0 0 40px rgba(76, 255, 26, 0.12);
  display: flex;
  flex-direction: column;
  overflow: visible;
  position: relative;
}

.kd-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 22px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(18, 22, 28, 0.9);
  border-radius: 12px 12px 0 0;
}

.kd-brand {
  display: flex;
  align-items: center;
  gap: 10px;
}

.kd-prism-badge {
  width: 0;
  height: 0;
  border-left: 9px solid transparent;
  border-right: 9px solid transparent;
  border-bottom: 16px solid #4CFF1A;
  filter: drop-shadow(0 0 8px rgba(76, 255, 26, 0.7));
}

.kd-brand-title {
  font-family: 'Space Grotesk', sans-serif;
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.10em;
  color: #FFFFFF;
}

.kd-brand-sub {
  font-family: 'JetBrains Mono', monospace;
  font-size: 11px;
  color: #88929E;
}

.kd-controls {
  display: flex;
  align-items: center;
  gap: 8px;
}

.kd-btn {
  white-space: nowrap;
  padding: 6px 12px;
  border-radius: 6px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.05);
  color: #E6ECEF;
  font-family: 'JetBrains Mono', monospace;
  font-size: 11px;
  cursor: pointer;
}

.kd-btn:hover { background: rgba(76, 255, 26, 0.16); border-color: rgba(76, 255, 26, 0.5); }
.kd-btn.primary { border-color: rgba(76, 255, 26, 0.55); color: #7CFF59; }

.kd-body {
  flex: 1;
  padding: 24px 30px 16px;
  position: relative;
  overflow: visible;
  display: flex;
  flex-direction: column;
}

.kd-slide-kicker {
  font-family: 'JetBrains Mono', monospace;
  font-size: 11px;
  letter-spacing: 0.14em;
  color: #4CFF1A;
  margin-bottom: 4px;
}

.kd-slide-title {
  font-family: 'Space Grotesk', sans-serif;
  font-size: 28px;
  font-weight: 700;
  letter-spacing: -0.01em;
  margin: 0 0 14px;
  color: #FFFFFF;
}

/* Slide 1: Axis-less Hockey-Stick Chart */
.kd-slide1-grid {
  flex: 1;
  display: grid;
  grid-template-columns: 1.25fr 1fr;
  gap: 26px;
  align-items: stretch;
}

.kd-chart-box {
  position: relative;
  background: linear-gradient(180deg, rgba(22, 27, 34, 0.92), rgba(11, 14, 18, 0.96));
  border: 1px solid rgba(255, 255, 255, 0.09);
  border-radius: 10px;
  padding: 22px 28px 18px;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  overflow: visible;
}

.kd-yaxis-label {
  position: absolute;
  left: 12px;
  top: 50%;
  transform: translateY(-50%) rotate(-90deg);
  font-family: 'JetBrains Mono', monospace;
  font-size: 10px;
  letter-spacing: 0.16em;
  color: #6B7480;
  white-space: nowrap;
}

.kd-bars {
  display: flex;
  align-items: flex-end;
  justify-content: space-around;
  height: 310px;
  border-bottom: 2px solid rgba(255, 255, 255, 0.16);
  padding: 0 24px 0 38px;
  position: relative;
  overflow: visible;
}

.kd-bar-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 120px;
  position: relative;
}

.kd-bar-legacy {
  width: 78px;
  height: 24px;
  background: linear-gradient(180deg, #4B535E, #2E343C);
  border-radius: 4px 4px 0 0;
}

.kd-bar-verdant {
  width: 96px;
  height: 382px; /* Intentionally smashes right past top of chart box! */
  background: linear-gradient(180deg, #9BFF7A 0%, #4CFF1A 28%, #1CA800 100%);
  border-radius: 5px 5px 0 0;
  box-shadow: 0 0 38px rgba(76, 255, 26, 0.55), 0 -10px 26px rgba(155, 255, 122, 0.45);
  position: relative;
  animation: kdBarRise 650ms cubic-bezier(0.16, 1, 0.3, 1);
}

@keyframes kdBarRise {
  from { transform: scaleY(0.08); transform-origin: bottom; }
  to { transform: scaleY(1); transform-origin: bottom; }
}

.kd-bar-burst {
  position: absolute;
  top: -32px;
  left: 50%;
  transform: translateX(-50%);
  white-space: nowrap;
  background: #FFCE3A;
  color: #0B0E12;
  font-family: 'JetBrains Mono', monospace;
  font-size: 11px;
  font-weight: 800;
  padding: 3px 9px;
  border-radius: 4px;
  box-shadow: 0 4px 16px rgba(255, 206, 58, 0.5);
}

.kd-bar-caption {
  margin-top: 10px;
  font-family: 'JetBrains Mono', monospace;
  font-size: 11px;
  text-align: center;
  color: #C7D0DA;
}

.kd-footnote {
  margin-top: 10px;
  font-family: 'JetBrains Mono', monospace;
  font-size: 9px;
  color: #6B7480;
}

.kd-kpi-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  align-content: start;
}

.kd-kpi {
  background: rgba(22, 27, 34, 0.85);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 8px;
  padding: 13px 14px;
}

.kd-kpi-label {
  font-family: 'JetBrains Mono', monospace;
  font-size: 10px;
  color: #88929E;
  letter-spacing: 0.08em;
}

.kd-kpi-val {
  font-family: 'Space Grotesk', sans-serif;
  font-size: 24px;
  font-weight: 700;
  margin-top: 4px;
  color: #FFFFFF;
}

.kd-kpi-val.green { color: #4CFF1A; }
.kd-kpi-val.gold { color: #FFCE3A; }

/* Slide 2: Receipts & Secrets */
.kd-receipts-wrap {
  flex: 1;
  display: grid;
  grid-template-columns: 1.5fr 1fr;
  gap: 20px;
  min-height: 0;
}

.kd-receipt-list {
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding-right: 4px;
}

.kd-receipt-row {
  background: rgba(22, 27, 34, 0.85);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-left: 3px solid #4CFF1A;
  border-radius: 6px;
  padding: 9px 12px;
  font-family: 'JetBrains Mono', monospace;
  font-size: 11px;
}

.kd-secrets-box {
  background: rgba(22, 27, 34, 0.82);
  border: 1px solid rgba(230, 184, 76, 0.30);
  border-radius: 8px;
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.kd-secret-item {
  padding: 8px 10px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.06);
  font-size: 11.5px;
}

.kd-secret-item.unlocked {
  border-color: rgba(76, 255, 26, 0.45);
  background: rgba(76, 255, 26, 0.08);
}

/* Slide 3: 60-Direct-Report Flat Org Canvas */
.kd-org-canvas {
  width: 100%;
  height: 410px;
  border-radius: 10px;
  background: #0B0E12;
  border: 1px solid rgba(255, 255, 255, 0.08);
}

.kd-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 11px 22px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  font-family: 'JetBrains Mono', monospace;
  font-size: 11px;
  color: #88929E;
  background: rgba(16, 20, 25, 0.9);
  border-radius: 0 0 12px 12px;
}

.kd-dots { display: flex; gap: 8px; }
.kd-dot {
  width: 28px;
  height: 5px;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.16);
  cursor: pointer;
}
.kd-dot.active { background: #4CFF1A; box-shadow: 0 0 10px #4CFF1A; }
`;

export class KeynoteDeckController {
  /**
   * @param {import('../systems/market-engine.js').MarketShowmanshipEngine} marketEngine
   * @param {import('../contracts/events.js').EventBus | null} [bus]
   */
  constructor(marketEngine, bus = null) {
    this.engine = marketEngine;
    this.bus = bus || marketEngine?.bus || null;
    this._unsubs = [];
    this._isOpen = false;
    this._canTrigger = false;
    this._slideIndex = 0;
    this._destroyed = false;
    this._padPrev = { left: false, right: false, close: false, open: false };
    this._padRafId = 0;

    if (typeof document === 'undefined') return;

    this._injectStyles();
    this._buildDom();
    this._bindEvents();
  }

  _injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent = DECK_CSS;
    document.head.appendChild(s);
  }

  _buildDom() {
    const oldTrig = document.getElementById('keynote-deck-trigger');
    if (oldTrig && typeof oldTrig.remove === 'function') oldTrig.remove();
    const oldModal = document.getElementById('keynote-deck-modal');
    if (oldModal && typeof oldModal.remove === 'function') oldModal.remove();

    const el = (tag, cls, text) => {
      const node = document.createElement(tag);
      if (cls) node.className = cls;
      if (text !== undefined) node.textContent = text;
      return node;
    };

    const trigger = el('button', '');
    trigger.id = 'keynote-deck-trigger';
    trigger.type = 'button';
    trigger.appendChild(el('span', '', 'Q4 KEYNOTE DECK'));
    trigger.appendChild(el('kbd', '', 'K'));
    trigger.addEventListener('click', () => this.open());
    document.body.appendChild(trigger);
    this.triggerEl = trigger;

    const modal = el('div', '');
    modal.id = 'keynote-deck-modal';

    const stage = el('div', 'kd-stage');
    const header = el('div', 'kd-header');
    const brand = el('div', 'kd-brand');
    brand.appendChild(el('span', 'kd-prism-badge'));
    const brandText = el('div', '');
    brandText.appendChild(el('div', 'kd-brand-title', 'VERDANT SILICON ($VRDT) — Q4 KEYPULSE DECK'));
    brandText.appendChild(el('div', 'kd-brand-sub', 'CONFIDENTIAL · NO ONE-ON-ONES · SPEED OF LIGHT'));
    brand.appendChild(brandText);

    const controls = el('div', 'kd-controls');
    const btnPrev = el('button', 'kd-btn', '◀ PREV');
    btnPrev.type = 'button';
    const btnNext = el('button', 'kd-btn', 'NEXT ▶');
    btnNext.type = 'button';
    const btnExport = el('button', 'kd-btn', 'SAVE 1080P POSTER');
    btnExport.type = 'button';
    const btnClose = el('button', 'kd-btn primary', 'BACK [ESC / BACKSPACE]');
    btnClose.type = 'button';
    btnClose.dataset.closeDeck = '';
    controls.appendChild(btnPrev);
    controls.appendChild(btnNext);
    controls.appendChild(btnExport);
    controls.appendChild(btnClose);

    header.appendChild(brand);
    header.appendChild(controls);

    const body = el('div', 'kd-body');

    const footer = el('div', 'kd-footer');
    const slideNum = el('span', '', 'SLIDE 1 / 3');
    const dots = el('div', 'kd-dots');
    this.dotEls = [];
    for (let i = 0; i < 3; i++) {
      const dot = el('span', i === 0 ? 'kd-dot active' : 'kd-dot');
      dot.addEventListener('click', () => this.setSlide(i));
      dots.appendChild(dot);
      this.dotEls.push(dot);
    }
    const hint = el('span', '', '← / → OR LB / RB SWITCH SLIDE · BACKSPACE / B TO CLOSE');
    footer.appendChild(slideNum);
    footer.appendChild(dots);
    footer.appendChild(hint);

    stage.appendChild(header);
    stage.appendChild(body);
    stage.appendChild(footer);
    modal.appendChild(stage);
    document.body.appendChild(modal);

    this.modalEl = modal;
    this.bodyEl = body;
    this.slideNumEl = slideNum;
    this.dotsEl = dots;

    btnPrev.addEventListener('click', () => this.setSlide(this._slideIndex - 1));
    btnNext.addEventListener('click', () => this.setSlide(this._slideIndex + 1));
    btnExport.addEventListener('click', () => this.exportPosterPng());
    btnClose.addEventListener('click', () => this.close());
    modal.addEventListener('click', (e) => {
      if (e.target === modal) this.close();
    });

    // Capture-phase listener so Esc closes the Keynote Deck BEFORE menus.js Pause handler (@99 audit)
    this._onKeyDown = (e) => {
      if (this._destroyed || e.repeat) return;
      const tag = e.target && e.target.tagName ? e.target.tagName.toUpperCase() : '';
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (this._isOpen) {
        if (e.key === 'Escape' || e.code === 'Escape' || e.code === 'KeyK') {
          e.preventDefault();
          e.stopImmediatePropagation();
          this.close();
        } else if (e.key === 'ArrowRight' || e.code === 'KeyD') {
          e.preventDefault();
          e.stopImmediatePropagation();
          this.setSlide(this._slideIndex + 1);
        } else if (e.key === 'ArrowLeft' || e.code === 'KeyA') {
          e.preventDefault();
          e.stopImmediatePropagation();
          this.setSlide(this._slideIndex - 1);
        }
      } else if (this._canTrigger && e.code === 'KeyK' && panelMayOpen()) {
        // Strictly gated to Victory/Defeat screens — never collides with combat trackpad KeyK!
        e.preventDefault();
        e.stopImmediatePropagation();
        this.open();
      }
    };
    window.addEventListener('keydown', this._onKeyDown, true);
    this._startGamepadPoll();
  }

  _bindEvents() {
    if (!this.bus) return;
    const on = (ev, fn) => this._unsubs.push(this.bus.on(ev, fn));

    on(EVENTS.STATE_CHANGED, (p) => {
      const next = p?.next;
      const isEndScreen = next === GAME_STATE.CINEMATIC_VICTORY || next === GAME_STATE.CINEMATIC_DEFEAT;
      this._canTrigger = isEndScreen;
      if (this.triggerEl) {
        this.triggerEl.classList.toggle('is-visible', isEndScreen);
      }
      if (!isEndScreen && this._isOpen) {
        this.close();
      }
    });
  }

  open(slideIdx = 0) {
    if (!this.modalEl) return;
    this._isOpen = true;
    this.modalEl.classList.add('is-open');
    this.setSlide(slideIdx);
  }

  close() {
    this._isOpen = false;
    if (this.modalEl) this.modalEl.classList.remove('is-open');
  }

  isOpen() {
    return this._isOpen;
  }

  setSlide(idx) {
    this._slideIndex = ((idx % 3) + 3) % 3;
    const summary = this.engine ? this.engine.getEarningsSummary() : null;
    if (this.slideNumEl) this.slideNumEl.textContent = `SLIDE ${this._slideIndex + 1} / 3`;
    if (Array.isArray(this.dotEls)) {
      this.dotEls.forEach((d, i) => d.classList.toggle('active', i === this._slideIndex));
    }

    if (this._slideIndex === 0) this._renderSlide1(summary);
    else if (this._slideIndex === 1) this._renderSlide2(summary);
    else this._renderSlide3(summary);
  }

  _renderSlide1(s) {
    const cap = s ? s.closingCapT : 4.20;
    const peak = s ? s.peakCapT : 4.20;
    const pct = s ? s.netChangePct : 0;
    const sign = pct >= 0 ? '+' : '';
    const mult = Math.max(4, Math.round((cap / 1.1) * 16));
    const grade = s ? s.peakGrade : 'MEETS EXPECTATIONS';
    const gradeColor = s ? s.peakGradeColor : '#4CFF1A';

    const isDefeat = s && s.victory === false;
    const barBurstText = isDefeat
      ? `ACTING CEO: ${(s.defeatedByName || 'TAKEOVER').toUpperCase()}`
      : `${mult}x SPEED OF LIGHT!`;
    const axisNote = isDefeat
      ? 'SYNERGY INDEX (TILT MONITOR 180° FOR GROWTH) ▼'
      : 'SYNERGY INDEX (NO AXIS NUMBERS) ▲';
    const barClass = isDefeat ? 'kd-bar-verdant" style="height:190px;background:linear-gradient(180deg,#FF6B81,#FF2A4B);box-shadow:0 0 28px rgba(255,42,75,0.45);' : 'kd-bar-verdant';

    this.bodyEl.innerHTML = `
      <div class="kd-slide-kicker">SLIDE 01 · ACCELERATED HEADCOUNT COMPUTING</div>
      <h2 class="kd-slide-title">${isDefeat ? 'Q4 LEADERSHIP TRANSITION — TEMPORARY STRATEGIC PULLBACK.' : 'THE MORE HEADCOUNT YOU CUT, THE MORE YOU SAVE.'}</h2>
      <div class="kd-slide1-grid">
        <div class="kd-chart-box">
          <div class="kd-yaxis-label">${axisNote}</div>
          <div class="kd-bars">
            <div class="kd-bar-col">
              <div class="kd-bar-legacy"></div>
              <div class="kd-bar-caption">LEGACY CEOs<br/><span style="color:#6B7480">1.0x (1-on-1s)</span></div>
            </div>
            <div class="kd-bar-col">
              <div class="${barClass}">
                <div class="kd-bar-burst">${barBurstText}</div>
              </div>
              <div class="kd-bar-caption" style="color:${isDefeat ? '#FF5773' : '#4CFF1A'};font-weight:700;">${isDefeat ? 'POST-TAKEOVER' : 'JETT MERCER'}<br/>$${cap.toFixed(2)}T (${sign}${pct}%)</div>
            </div>
          </div>
          <div class="kd-footnote">*Measured using 4x Phantom-Frame Gen on proprietary five-caster executive chair benchmarks. Y-axis intentionally omitted for shareholder velocity.</div>
        </div>

        <div class="kd-kpi-grid">
          <div class="kd-kpi">
            <div class="kd-kpi-label">CLOSING VALUATION</div>
            <div class="kd-kpi-val green">$${cap.toFixed(2)}T</div>
          </div>
          <div class="kd-kpi">
            <div class="kd-kpi-label">PEAK INTRADAY CAP</div>
            <div class="kd-kpi-val gold">$${peak.toFixed(2)}T</div>
          </div>
          <div class="kd-kpi">
            <div class="kd-kpi-label">CORPORATE RATING</div>
            <div class="kd-kpi-val" style="font-size:16px;color:${gradeColor}">${grade}</div>
          </div>
          <div class="kd-kpi">
            <div class="kd-kpi-label">CAPEX WRITTEN OFF</div>
            <div class="kd-kpi-val">$${(s?.propertyDamageM || 0).toFixed(1)}M</div>
          </div>
          <div class="kd-kpi">
            <div class="kd-kpi-label">ROLL-CATCHES / HEALS DENIED</div>
            <div class="kd-kpi-val">${s?.rollCatches || 0} / ${s?.healIntercepts || 0}</div>
          </div>
          <div class="kd-kpi">
            <div class="kd-kpi-label">UNIQUE MOVES DEMOED</div>
            <div class="kd-kpi-val">${s?.uniqueAttacksUsed || 0} / 24</div>
          </div>
        </div>
      </div>
    `;
  }

  _renderSlide2(s) {
    const receipts = s?.receipts || [];
    const unlockedSet = new Set(s?.secretsUnlocked || []);

    const receiptHtml = receipts.length > 0
      ? receipts
          .map(
            (r) => `
          <div class="kd-receipt-row" style="border-left-color:${r.ratingColor || '#4CFF1A'}">
            <div style="display:flex;justify-content:space-between;margin-bottom:2px;">
              <strong style="color:#FFF;">${r.employeeName.toUpperCase()} · ${r.employeeRole}</strong>
              <span style="color:#4CFF1A;font-weight:700;">${r.stockDeltaB >= 0 ? '+' : '-'}$${Math.abs(r.stockDeltaB)}B</span>
            </div>
            <div style="color:#A6B1BD;">${r.durationSec}s · ${r.causeNote} · Grade: <span style="color:${r.ratingColor}">${r.ratingLabel}</span></div>
          </div>`
          )
          .join('')
      : `<div style="color:#7C8794;font-family:'JetBrains Mono',monospace;font-size:12px;padding:18px;">No offboarding receipts recorded yet this run.</div>`;

    const secretsHtml = PARODY_SECRETS_CATALOG.map((sec) => {
      const has = unlockedSet.has(sec.id);
      return `
        <div class="kd-secret-item ${has ? 'unlocked' : ''}">
          <div style="display:flex;justify-content:space-between;font-weight:700;color:${has ? '#7CFF59' : '#7C8794'};">
            <span>${has ? '★' : '○'} ${sec.title}</span>
            <span style="font-family:'JetBrains Mono',monospace;font-size:10px;">${has ? 'FOUND' : 'HIDDEN'}</span>
          </div>
          <div style="font-size:10.5px;color:#9CA6B2;margin-top:2px;">${sec.hint}</div>
        </div>
      `;
    }).join('');

    this.bodyEl.innerHTML = `
      <div class="kd-slide-kicker">SLIDE 02 · Q4 SEVERANCE LEDGER & KEYNOTE EASTER EGGS</div>
      <h2 class="kd-slide-title">OFFBOARDING RECEIPTS (${receipts.length} COMPLETED)</h2>
      <div class="kd-receipts-wrap">
        <div class="kd-receipt-list">${receiptHtml}</div>
        <div class="kd-secrets-box">
          <div style="font-family:'JetBrains Mono',monospace;font-size:11px;color:#E6B84C;font-weight:700;letter-spacing:0.08em;">
            PENTHOUSE KEYNOTE SECRETS (${unlockedSet.size}/${PARODY_SECRETS_CATALOG.length})
          </div>
          ${secretsHtml}
        </div>
      </div>
    `;
  }

  _renderSlide3(s) {
    const offboarded = s?.receipts?.length || 0;
    const isVictory = Boolean(s?.victory);
    const chairHolder = isVictory
      ? 'JETT MERCER — FOUNDER & CEO (ALONE)'
      : `${(s?.defeatedByName || 'INTERIM CHALLENGER').toUpperCase()} — ACTING CEO`;

    this.bodyEl.innerHTML = '';
    const kicker = document.createElement('div');
    kicker.className = 'kd-slide-kicker';
    kicker.textContent = 'SLIDE 03 · ULTRA-FLAT ORGANIZATION ARCHITECTURE';
    const title = document.createElement('h2');
    title.className = 'kd-slide-title';
    title.textContent = isVictory
      ? "60 DIRECT REPORTS → 0. YOU'RE THE ONLY ONE HERE."
      : 'EMERGENCY BOARD SUCCESSION — CHAIR TRANSFERRED';
    const canvas = document.createElement('canvas');
    canvas.className = 'kd-org-canvas';
    canvas.width = 1080;
    canvas.height = 410;
    this.bodyEl.appendChild(kicker);
    this.bodyEl.appendChild(title);
    this.bodyEl.appendChild(canvas);

    const ctx = typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    // Subtle triangular blueprint background
    ctx.strokeStyle = 'rgba(76, 255, 26, 0.06)';
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 120, H);
      ctx.stroke();
    }

    // 60 direct report nodes in 3 crisp horizontal rows of 20
    const ceoX = W / 2;
    const ceoY = 66;
    const totalDirects = 60;
    const firedCount = isVictory ? totalDirects : Math.min(totalDirects, offboarded * 6);

    for (let i = 0; i < totalDirects; i++) {
      const row = Math.floor(i / 20);
      const col = i % 20;
      const nx = 64 + col * ((W - 128) / 19);
      const ny = 185 + row * 78;
      const isOffboarded = i < firedCount;

      // Connector line from CEO directly to all 60 direct reports (no middle management!)
      ctx.strokeStyle = isOffboarded ? 'rgba(255, 42, 75, 0.16)' : 'rgba(76, 255, 26, 0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(ceoX, ceoY + 24);
      ctx.lineTo(nx, ny - 10);
      ctx.stroke();

      // Node box
      ctx.fillStyle = isOffboarded ? '#1C1417' : '#142019';
      ctx.strokeStyle = isOffboarded ? 'rgba(255, 42, 75, 0.5)' : 'rgba(76, 255, 26, 0.65)';
      ctx.lineWidth = 1.2;
      ctx.fillRect(nx - 14, ny - 10, 28, 20);
      ctx.strokeRect(nx - 14, ny - 10, 28, 20);

      if (isOffboarded) {
        ctx.strokeStyle = '#FF2A4B';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(nx - 9, ny - 6);
        ctx.lineTo(nx + 9, ny + 6);
        ctx.moveTo(nx + 9, ny - 6);
        ctx.lineTo(nx - 9, ny + 6);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#7CFF59';
        ctx.font = 'bold 8px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`#${String(i + 1).padStart(2, '0')}`, nx, ny + 3);
      }
    }

    // Top CEO Node
    ctx.fillStyle = isVictory ? '#112214' : '#26141A';
    ctx.strokeStyle = isVictory ? '#4CFF1A' : '#FF2A4B';
    ctx.lineWidth = 2.5;
    ctx.fillRect(ceoX - 190, ceoY - 24, 380, 48);
    ctx.strokeRect(ceoX - 190, ceoY - 24, 380, 48);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(chairHolder, ceoX, ceoY + 5);

    ctx.fillStyle = '#9AA5B2';
    ctx.font = '11px monospace';
    ctx.fillText(
      `NO STATUS REPORTS · NO ONE-ON-ONES · DIRECT REPORTS REMAINING: ${totalDirects - firedCount} / 60`,
      W / 2,
      H - 18
    );
  }

  _startGamepadPoll() {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') return;
    const poll = () => {
      if (this._destroyed) return;
      if (this._isOpen || this._canTrigger) {
        try {
          const pads = navigator.getGamepads ? navigator.getGamepads() : [];
          let pad = null;
          for (let i = 0; i < pads.length; i++) {
            if (pads[i] && pads[i].connected) { pad = pads[i]; break; }
          }
          if (pad && pad.buttons) {
            const pressed = (idx) => Boolean(pad.buttons[idx] && pad.buttons[idx].pressed);
            const left = pressed(4) || pressed(14);   // LB or D-Pad Left
            const right = pressed(5) || pressed(15);  // RB or D-Pad Right
            const close = pressed(1);                 // B
            const open = pressed(8);                  // BACK / VIEW

            if (this._isOpen) {
              if (left && !this._padPrev.left) this.setSlide(this._slideIndex - 1);
              if (right && !this._padPrev.right) this.setSlide(this._slideIndex + 1);
              if (close && !this._padPrev.close) this.close();
            } else if (this._canTrigger && open && !this._padPrev.open) {
              this.open();
            }
            this._padPrev = { left, right, close, open };
          }
        } catch (_) { /* ignore gamepad errors */ }
      }
      this._padRafId = window.requestAnimationFrame(poll);
    };
    this._padRafId = window.requestAnimationFrame(poll);
  }

  /** Render Slide 1 as an offline 1920x1080 Verdant Silicon keynote poster PNG download! */
  exportPosterPng() {
    if (typeof document === 'undefined') return;
    const s = this.engine ? this.engine.getEarningsSummary() : null;
    const c = document.createElement('canvas');
    c.width = 1920;
    c.height = 1080;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    // Dark luxury radial gradient backdrop
    const bg = ctx.createRadialGradient(1480, 180, 60, 960, 540, 1250);
    bg.addColorStop(0, '#162919');
    bg.addColorStop(0.5, '#0D1014');
    bg.addColorStop(1, '#07090C');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1920, 1080);

    // Subtle triangular floor-grid accent lines
    ctx.strokeStyle = 'rgba(76, 255, 26, 0.08)';
    ctx.lineWidth = 2;
    for (let x = -200; x < 2200; x += 120) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 360, 1080);
      ctx.stroke();
    }

    // Header
    ctx.fillStyle = '#4CFF1A';
    ctx.font = 'bold 24px monospace';
    ctx.fillText('VERDANT SILICON ($VRDT)  ·  Q4 KEYPULSE INVESTOR BENCHMARK', 96, 108);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText(s?.victory ? 'THE MORE YOU CUT, THE MORE YOU SAVE.' : 'Q4 TRANSITION GUIDANCE — KEYNOTE BRIEF', 96, 190);

    // Axis-less Hockey-Stick Chart
    const cap = s ? s.closingCapT : 4.20;
    const mult = Math.max(4, Math.round((cap / 1.1) * 16));
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(140, 860);
    ctx.lineTo(940, 860);
    ctx.stroke();

    // Legacy tiny bar
    ctx.fillStyle = '#4A525D';
    ctx.fillRect(260, 815, 160, 45);
    ctx.fillStyle = '#B8C2CC';
    ctx.font = 'bold 24px monospace';
    ctx.fillText('LEGACY CEOs (1x)', 235, 905);

    // Verdant colossal bar
    const barGrad = ctx.createLinearGradient(0, 260, 0, 860);
    barGrad.addColorStop(0, '#A8FF8C');
    barGrad.addColorStop(0.3, '#4CFF1A');
    barGrad.addColorStop(1, '#1A9E00');
    ctx.fillStyle = barGrad;
    ctx.fillRect(580, 250, 210, 610);
    ctx.fillStyle = '#FFCE3A';
    ctx.fillRect(535, 225, 300, 48);
    ctx.fillStyle = '#0B0E12';
    ctx.font = 'bold 26px monospace';
    ctx.fillText(`${mult}x SPEED OF LIGHT!`, 558, 258);
    ctx.fillStyle = '#4CFF1A';
    ctx.font = 'bold 26px monospace';
    ctx.fillText(`JETT MERCER ($${cap.toFixed(2)}T)`, 555, 905);

    // Right KPI panel
    const kpis = [
      ['CLOSING VALUATION', `$${cap.toFixed(2)}T`],
      ['PEAK INTRADAY CAP', `$${(s?.peakCapT || cap).toFixed(2)}T`],
      ['CORPORATE RATING', s?.peakGrade || 'MEETS EXPECTATIONS'],
      ['OFFBOARDED', `${s?.receipts?.length || 0} EMPLOYEES`],
      ['ROLL-CATCHES / HEALS DENIED', `${s?.rollCatches || 0} / ${s?.healIntercepts || 0}`],
      ['CAPEX WRITTEN OFF', `$${(s?.propertyDamageM || 0).toFixed(1)}M`],
    ];
    kpis.forEach(([k, v], i) => {
      const y = 310 + i * 102;
      ctx.fillStyle = 'rgba(22, 27, 34, 0.9)';
      ctx.fillRect(1080, y, 740, 84);
      ctx.strokeStyle = 'rgba(76, 255, 26, 0.35)';
      ctx.strokeRect(1080, y, 740, 84);
      ctx.fillStyle = '#8F9AA6';
      ctx.font = '20px monospace';
      ctx.fillText(k, 1110, y + 32);
      ctx.fillStyle = i === 0 ? '#4CFF1A' : i === 1 ? '#FFCE3A' : '#FFFFFF';
      ctx.font = 'bold 34px sans-serif';
      ctx.fillText(v, 1110, y + 70);
    });

    ctx.fillStyle = '#6E7884';
    ctx.font = '18px monospace';
    ctx.fillText('*Measured with 4x Phantom-Frame Gen on proprietary five-caster benchmarks. Y-axis intentionally omitted. OVERCLOCKED: THE LAST ALL-HANDS.', 96, 1024);

    try {
      const link = document.createElement('a');
      link.download = 'verdant-q4-keynote-poster.png';
      link.href = c.toDataURL('image/png');
      link.click();
    } catch (_) { /* headless-safe */ }
  }

  destroy() {
    this._destroyed = true;
    if (this._padRafId && typeof window !== 'undefined') {
      window.cancelAnimationFrame(this._padRafId);
      this._padRafId = 0;
    }
    for (const off of this._unsubs) {
      try { off(); } catch (_) { /* ignore */ }
    }
    this._unsubs = [];
    if (this._onKeyDown) window.removeEventListener('keydown', this._onKeyDown, true);
    if (this.triggerEl && this.triggerEl.parentNode) this.triggerEl.remove();
    if (this.modalEl && this.modalEl.parentNode) this.modalEl.remove();
  }
}

export function createKeynoteDeck(marketEngine, bus) {
  return new KeynoteDeckController(marketEngine, bus);
}

export default KeynoteDeckController;
