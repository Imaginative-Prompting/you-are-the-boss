/**
 * Canonical Non-Blocking Verdant Silicon ($VRDT) Live Ticker,
 * Corporate Showmanship Grade Pill & Severance Receipt Slip HUD.
 *
 * Strictly honors notes/ui-meeting-spec.md layout & z-index rules:
 * - z-index: 15 (above #boss-hud-root 10, below #worklink-root 20 & #overlays-root 40)
 * - pointer-events: none during combat (ZERO input obstruction)
 * - Anchored cleanly in top-left under --wl-top-inset; yields smoothly to @80's
 *   Challenger Intro Plate during EMPLOYEE_ENTRANCE and hides on Menus / Cinematics.
 *
 * Owner: Session 9 (@research) — fused cleanly with @8 (keynote-overlay.js) per @6!
 */

import { EVENTS, GAME_STATE } from '../contracts/index.js';
import { MARKET_EVENTS } from '../systems/market-engine.js';

const STYLE_ID = 'vrdt-market-hud-style';

/** The ticker speaks in words, not in code names: exhausted_punish -> EXHAUSTED PUNISH */
const plainWords = (text) => String(text || '').replace(/_/g, ' ').toUpperCase();

const HUD_CSS = `
#vrdt-market-hud {
  position: fixed;
  top: calc(var(--wl-top-inset, 36px) + 12px);
  left: 18px;
  z-index: 15;
  pointer-events: none;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
  color: #EAECEF;
  display: flex;
  flex-direction: row;
  align-items: flex-start;
  gap: 10px;
  transition: opacity 240ms ease, transform 240ms ease;
  user-select: none;
}

.vrdt-side-col {
  display: flex;
  flex-direction: column;
  gap: 7px;
  width: 236px;
}

#vrdt-market-hud.is-hidden {
  opacity: 0;
  transform: translateY(-8px);
}

#vrdt-market-hud.is-yielded {
  opacity: 0.14;
  transform: translateY(-4px) scale(0.95);
}

.vrdt-card {
  width: 266px;
  max-height: 102px;
  box-sizing: border-box;
  background: linear-gradient(155deg, rgba(13, 16, 20, 0.946) 0%, rgba(20, 25, 31, 0.910) 100%);
  border: 1px solid rgba(76, 255, 26, 0.26);
  border-radius: 8px;
  padding: 7px 10px 6px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.48), inset 0 1px 0 rgba(255, 255, 255, 0.05);
  transition: border-color 220ms ease, box-shadow 220ms ease;
}

.vrdt-card.is-bear {
  border-color: rgba(255, 42, 75, 0.46);
}

.vrdt-card.is-halt {
  border-color: rgba(255, 206, 58, 0.82);
  box-shadow: 0 0 24px rgba(255, 206, 58, 0.26), 0 8px 24px rgba(0, 0, 0, 0.5);
}

.vrdt-row-top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}

.vrdt-symbol-wrap {
  display: flex;
  align-items: center;
  gap: 6px;
}

.vrdt-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #4CFF1A;
  box-shadow: 0 0 8px #4CFF1A;
}

.vrdt-card.is-bear .vrdt-dot { background: #FF2A4B; box-shadow: 0 0 8px #FF2A4B; }
.vrdt-card.is-halt .vrdt-dot { background: #FFCE3A; box-shadow: 0 0 10px #FFCE3A; }

.vrdt-symbol {
  font-family: 'JetBrains Mono', monospace;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.06em;
  color: #FFFFFF;
}

.vrdt-cap {
  font-family: 'JetBrains Mono', monospace;
  font-size: 15px;
  font-weight: 700;
  color: #4CFF1A;
  letter-spacing: -0.02em;
}

.vrdt-card.is-bear .vrdt-cap { color: #FF5773; }
.vrdt-card.is-halt .vrdt-cap { color: #FFCE3A; }

.vrdt-delta {
  font-family: 'JetBrains Mono', monospace;
  font-size: 10.5px;
  font-weight: 600;
  padding: 1px 5px;
  border-radius: 4px;
  background: rgba(76, 255, 26, 0.14);
  color: #6CFF42;
}

.vrdt-delta.neg { background: rgba(255, 42, 75, 0.18); color: #FF637D; }
.vrdt-delta.halt { background: rgba(255, 206, 58, 0.22); color: #FFE07A; }

.vrdt-sparkline {
  display: block;
  width: 244px;
  height: 26px;
  margin: 4px 0 3px;
}

.vrdt-wire {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 10px;
  line-height: 1.25;
  color: #C2C9D2;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.vrdt-wire-tag {
  flex: 0 0 auto;
  font-family: 'JetBrains Mono', monospace;
  font-size: 9px;
  font-weight: 700;
  padding: 1px 4px;
  border-radius: 3px;
  background: rgba(76, 255, 26, 0.18);
  color: #82FF5E;
  letter-spacing: 0.04em;
}

.vrdt-card.is-bear .vrdt-wire-tag { background: rgba(255, 42, 75, 0.22); color: #FF8297; }
.vrdt-card.is-halt .vrdt-wire-tag { background: rgba(255, 206, 58, 0.28); color: #FFE58A; }

.vrdt-wire-text { overflow: hidden; text-overflow: ellipsis; }

/* Corporate Showmanship Rating Pill */
.vrdt-rating {
  background: rgba(13, 16, 20, 0.937);
  border-left: 3px solid #4CFF1A;
  border-radius: 0 7px 7px 0;
  padding: 6px 10px;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.42);
  transition: opacity 220ms ease, transform 220ms ease, border-color 200ms ease;
}

.vrdt-rating.is-idle { opacity: 0; transform: translateX(-10px); }
.vrdt-rating.is-pulse { transform: scale(1.04); }

.vrdt-rating-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.vrdt-rating-label {
  font-family: 'Space Grotesk', 'Inter', sans-serif;
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.06em;
}

.vrdt-rating-sub {
  font-family: 'JetBrains Mono', monospace;
  font-size: 9.5px;
  color: #9BA3AE;
}

.vrdt-rating-bar-bg {
  height: 3px;
  margin-top: 4px;
  border-radius: 2px;
  background: rgba(255, 255, 255, 0.10);
  overflow: hidden;
}

.vrdt-rating-bar-fill {
  height: 100%;
  width: 0%;
  border-radius: 2px;
  transition: width 160ms ease-out, background-color 200ms ease;
}

.vrdt-rating-reason {
  margin-top: 3px;
  font-family: 'JetBrains Mono', monospace;
  font-size: 9.5px;
  color: #D7E2EC;
  min-height: 12px;
}

.vrdt-rating-reason.warn { color: #FFB547; }

/* Thermal-printer style Severance Receipt slip */
.vrdt-receipt {
  background: linear-gradient(180deg, rgba(17, 21, 26, 0.94), rgba(12, 14, 18, 0.95));
  border: 1px dashed rgba(230, 184, 76, 0.52);
  border-radius: 6px;
  padding: 8px 10px;
  font-family: 'JetBrains Mono', monospace;
  font-size: 10px;
  color: #DDE3EA;
  box-shadow: 0 10px 26px rgba(0, 0, 0, 0.54);
  opacity: 0;
  transform: translateY(-6px);
  transition: opacity 260ms ease, transform 260ms ease;
}

.vrdt-receipt.is-visible { opacity: 1; transform: translateY(0); }

.vrdt-receipt-title {
  color: #E6B84C;
  font-weight: 700;
  letter-spacing: 0.06em;
  display: flex;
  justify-content: space-between;
  margin-bottom: 3px;
}

.vrdt-receipt-line { color: #B4BEC9; line-height: 1.35; }
.vrdt-receipt-gain { color: #4CFF1A; font-weight: 700; }
`;

/**
 * Upgrade Jett Mercer's Phase 1 leather jacket meshes to the high-gloss KeyPulse '25 metallic scale
 * finish when the Glass Jacket Vault shatters. Pure duck-typing — zero Three.js import required!
 * Accepts either the createBossP1Model() handle ({ group, materials }) OR any THREE.Object3D!
 * @param {any} bossModelOrRoot
 */
export function applyShinyJacketUpgrade(bossModelOrRoot) {
  if (!bossModelOrRoot) return false;
  let upgraded = 0;
  const seenMats = new Set();

  const upgradeMat = (mat) => {
    if (!mat || seenMats.has(mat)) return;
    seenMats.add(mat);
    if (typeof mat.roughness === 'number') mat.roughness = 0.34;
    if (typeof mat.metalness === 'number') mat.metalness = Math.max(mat.metalness, 0.46);
    if ('clearcoat' in mat) mat.clearcoat = 1.0;
    if ('clearcoatRoughness' in mat) mat.clearcoatRoughness = 0.06;
    if (typeof mat.emissiveIntensity === 'number') {
      mat.emissiveIntensity = Math.max(mat.emissiveIntensity, 0.25);
    }
    mat.needsUpdate = true;
    upgraded += 1;
  };

  // Direct handle path (src/boss/model-p1.js returns { group, materials: { leather, quiltedLeather } })
  if (bossModelOrRoot.materials) {
    if (bossModelOrRoot.materials.leather) upgradeMat(bossModelOrRoot.materials.leather);
    if (bossModelOrRoot.materials.quiltedLeather) upgradeMat(bossModelOrRoot.materials.quiltedLeather);
  }

  const root =
    typeof bossModelOrRoot.traverse === 'function'
      ? bossModelOrRoot
      : bossModelOrRoot.group || bossModelOrRoot.root || bossModelOrRoot.mesh || null;

  if (root && typeof root.traverse === 'function') {
    root.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.material) return;
      const name = String(obj.name || '').toLowerCase();
      const mat = obj.material;
      const matName = String(mat.name || '').toLowerCase();
      const isJacket =
        name.includes('jacket') ||
        name.includes('yoke') ||
        name.includes('sleeve') ||
        name.includes('collar') ||
        name.includes('shoulderpad') ||
        name.includes('bicepquilt') ||
        name.includes('elbow') ||
        name.includes('piping') ||
        matName.includes('leather') ||
        matName.includes('jacket');
      if (isJacket) upgradeMat(mat);
    });
  }
  return upgraded > 0;
}

export class MarketHudController {
  /**
   * @param {import('../systems/market-engine.js').MarketShowmanshipEngine} marketEngine
   * @param {import('../contracts/events.js').EventBus | null} [bus]
   * @param {{ mountEl?: HTMLElement, bossP1RootGetter?: () => any }} [opts]
   */
  constructor(marketEngine, bus = null, opts = {}) {
    this.engine = marketEngine;
    this.bus = bus || marketEngine?.bus || null;
    this._getBossP1Root = typeof opts.bossP1RootGetter === 'function' ? opts.bossP1RootGetter : null;
    this._unsubs = [];
    this._receiptTimer = 0;
    this._pulseTimer = 0;
    this._sceneState = GAME_STATE.MENU;
    this._destroyed = false;

    if (typeof document === 'undefined') return;

    this._injectStyles();
    this._buildDom(opts.mountEl || document.body);
    this._bindEvents();
    if (this.engine) {
      this._renderSnapshot(this.engine.getSnapshot());
    }
  }

  _injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = HUD_CSS;
    document.head.appendChild(style);
  }

  _buildDom(mountEl) {
    const existing = document.getElementById('vrdt-market-hud');
    if (existing && typeof existing.remove === 'function') existing.remove();

    const el = (tag, cls, text) => {
      const node = document.createElement(tag);
      if (cls) node.className = cls;
      if (text !== undefined) node.textContent = text;
      return node;
    };

    const root = el('div', 'is-hidden');
    root.id = 'vrdt-market-hud';
    root.setAttribute('aria-hidden', 'true');

    // Card: $VRDT live ticker + sparkline + breaking wire
    const card = el('div', 'vrdt-card');
    const rowTop = el('div', 'vrdt-row-top');
    const symWrap = el('div', 'vrdt-symbol-wrap');
    symWrap.appendChild(el('span', 'vrdt-dot'));
    symWrap.appendChild(el('span', 'vrdt-symbol', '$VRDT'));
    const capEl = el('span', 'vrdt-cap', '$4.20T');
    const deltaEl = el('span', 'vrdt-delta', '+0.0%');
    rowTop.appendChild(symWrap);
    rowTop.appendChild(capEl);
    rowTop.appendChild(deltaEl);

    const spark = el('canvas', 'vrdt-sparkline');
    spark.width = 244;
    spark.height = 26;

    const wire = el('div', 'vrdt-wire');
    const tagEl = el('span', 'vrdt-wire-tag', 'LIVE WIRE');
    const headlineEl = el('span', 'vrdt-wire-text', 'ALL-HANDS LIVE');
    wire.appendChild(tagEl);
    wire.appendChild(headlineEl);

    card.appendChild(rowTop);
    card.appendChild(spark);
    card.appendChild(wire);

    // Right side column: Corporate Showmanship Grade + Severance Receipt
    const sideCol = el('div', 'vrdt-side-col');

    const rating = el('div', 'vrdt-rating is-idle');
    const ratingHead = el('div', 'vrdt-rating-head');
    const ratingLabel = el('span', 'vrdt-rating-label', 'MEETS EXPECTATIONS');
    const ratingSub = el('span', 'vrdt-rating-sub', 'On Guidance');
    ratingHead.appendChild(ratingLabel);
    ratingHead.appendChild(ratingSub);
    const ratingBarBg = el('div', 'vrdt-rating-bar-bg');
    const ratingFill = el('div', 'vrdt-rating-bar-fill');
    ratingBarBg.appendChild(ratingFill);
    const ratingReason = el('div', 'vrdt-rating-reason', '');
    rating.appendChild(ratingHead);
    rating.appendChild(ratingBarBg);
    rating.appendChild(ratingReason);

    const receipt = el('div', 'vrdt-receipt');
    const receiptTitle = el('div', 'vrdt-receipt-title');
    receiptTitle.appendChild(el('span', '', 'SEVERANCE RECEIPT'));
    const receiptGain = el('span', 'vrdt-receipt-gain', '+$580B');
    receiptTitle.appendChild(receiptGain);
    const receiptEmp = el('div', 'vrdt-receipt-line', '');
    const receiptCause = el('div', 'vrdt-receipt-line', '');
    receipt.appendChild(receiptTitle);
    receipt.appendChild(receiptEmp);
    receipt.appendChild(receiptCause);

    sideCol.appendChild(rating);
    sideCol.appendChild(receipt);

    root.appendChild(card);
    root.appendChild(sideCol);
    mountEl.appendChild(root);

    this.root = root;
    this.elCard = card;
    this.elCap = capEl;
    this.elDelta = deltaEl;
    this.elSpark = spark;
    this.sparkCtx = typeof spark.getContext === 'function' ? spark.getContext('2d') : null;
    this.elTag = tagEl;
    this.elHeadline = headlineEl;

    this.elRating = rating;
    this.elRatingLabel = ratingLabel;
    this.elRatingSub = ratingSub;
    this.elRatingFill = ratingFill;
    this.elRatingReason = ratingReason;

    this.elReceipt = receipt;
    this.elReceiptGain = receiptGain;
    this.elReceiptEmp = receiptEmp;
    this.elReceiptCause = receiptCause;
  }

  _bindEvents() {
    if (!this.bus) return;
    const on = (ev, fn) => this._unsubs.push(this.bus.on(ev, fn));

    on(EVENTS.STATE_CHANGED, (p) => {
      this.setSceneState(p?.next || GAME_STATE.MENU);
    });

    on(MARKET_EVENTS.UPDATE, (snap) => {
      this._renderSnapshot(snap);
    });

    on(MARKET_EVENTS.RATING_UP, () => {
      this._pulseTimer = 0.28;
      if (this.elRating) this.elRating.classList.add('is-pulse');
    });

    on(MARKET_EVENTS.RECEIPT, (r) => {
      this._showReceipt(r);
    });

    on(MARKET_EVENTS.SHINY_JACKET, () => {
      if (this._getBossP1Root) {
        applyShinyJacketUpgrade(this._getBossP1Root());
      }
    });
  }

  setSceneState(state) {
    this._sceneState = state;
    if (!this.root) return;

    // Hide cleanly during EMPLOYEE_ENTRANCE cinematic letterbox & menus; show crisp in live FIGHTING/FINISHER
    const showInCombat =
      state === GAME_STATE.FIGHTING ||
      state === GAME_STATE.EMPLOYEE_FINISHER;

    this.root.classList.toggle('is-hidden', !showInCombat);
    this.root.classList.remove('is-yielded');
  }

  _showReceipt(r) {
    if (!this.elReceipt || !r) return;
    const sign = r.stockDeltaB >= 0 ? '+' : '-';
    this.elReceiptGain.textContent = `${sign}$${Math.abs(r.stockDeltaB)}B`;
    this.elReceiptEmp.textContent = `${r.employeeName.toUpperCase()} (${r.durationSec}s) · ${r.ratingLabel}`;
    this.elReceiptCause.textContent = r.causeNote;
    this.elReceipt.classList.add('is-visible');
    this._receiptTimer = 3.8;
  }

  _renderSnapshot(snap) {
    if (!snap || !this.root || !this.elCard) return;

    const isBear = snap.sentiment === 'bear' || snap.deltaPct < -0.2;
    const isHalt = Boolean(snap.tradingHalted);
    this.elCard.classList.toggle('is-bear', isBear && !isHalt);
    this.elCard.classList.toggle('is-halt', isHalt);

    if (this.elCap) this.elCap.textContent = `$${snap.marketCapT.toFixed(2)}T`;
    if (this.elDelta) {
      if (isHalt) {
        this.elDelta.textContent = 'HALTED ▲';
        this.elDelta.className = 'vrdt-delta halt';
      } else {
        const sign = snap.deltaPct >= 0 ? '+' : '';
        this.elDelta.textContent = `${sign}${snap.deltaPct.toFixed(1)}%`;
        this.elDelta.className = `vrdt-delta${snap.deltaPct < 0 ? ' neg' : ''}`;
      }
    }

    if (this.elTag) this.elTag.textContent = plainWords(snap.headlineTag) || 'WIRE';
    if (this.elHeadline) this.elHeadline.textContent = snap.headline || '';

    this._drawSparkline(snap.history, isHalt ? '#FFCE3A' : isBear ? '#FF2A4B' : '#4CFF1A');

    const r = snap.rating;
    const showRating = r && (r.score >= 16 || r.spamWarning);
    if (this.elRating) this.elRating.classList.toggle('is-idle', !showRating);
    if (r && this.elRating) {
      const color = r.spamWarning ? '#FFB547' : r.color;
      this.elRating.style.borderLeftColor = color;
      if (this.elRatingLabel) {
        this.elRatingLabel.textContent = r.label;
        this.elRatingLabel.style.color = color;
      }
      if (this.elRatingSub) this.elRatingSub.textContent = r.subtitle;
      if (this.elRatingFill) {
        this.elRatingFill.style.width = `${r.score}%`;
        this.elRatingFill.style.backgroundColor = color;
      }
      if (this.elRatingReason) {
        this.elRatingReason.textContent = plainWords(r.reason);
        this.elRatingReason.classList.toggle('warn', Boolean(r.spamWarning));
      }
    }
  }

  _drawSparkline(values, strokeColor) {
    const ctx = this.sparkCtx;
    if (!ctx || !values || values.length < 2) return;
    const w = this.elSpark.width;
    const h = this.elSpark.height;
    ctx.clearRect(0, 0, w, h);

    let min = Infinity;
    let max = -Infinity;
    for (let i = 0; i < values.length; i++) {
      if (values[i] < min) min = values[i];
      if (values[i] > max) max = values[i];
    }
    const span = Math.max(0.25, max - min);
    const padMin = min - span * 0.12;
    const padSpan = span * 1.24;

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, h - 1);
    ctx.lineTo(w, h - 1);
    ctx.stroke();

    ctx.beginPath();
    for (let i = 0; i < values.length; i++) {
      const x = (i / (values.length - 1)) * w;
      const y = h - 3 - ((values[i] - padMin) / padSpan) * (h - 6);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 1.75;
    ctx.stroke();

    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(
      0,
      strokeColor === '#FF2A4B'
        ? 'rgba(255,42,75,0.28)'
        : strokeColor === '#FFCE3A'
          ? 'rgba(255,206,58,0.28)'
          : 'rgba(76,255,26,0.26)'
    );
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fill();
  }

  update(dt) {
    if (this._destroyed || !Number.isFinite(dt)) return;
    if (this._receiptTimer > 0) {
      this._receiptTimer -= dt;
      if (this._receiptTimer <= 0 && this.elReceipt) {
        this.elReceipt.classList.remove('is-visible');
      }
    }
    if (this._pulseTimer > 0) {
      this._pulseTimer -= dt;
      if (this._pulseTimer <= 0 && this.elRating) {
        this.elRating.classList.remove('is-pulse');
      }
    }
  }

  destroy() {
    this._destroyed = true;
    for (const off of this._unsubs) {
      try { off(); } catch (_) { /* ignore */ }
    }
    this._unsubs = [];
    if (this.root && this.root.parentNode) {
      this.root.parentNode.removeChild(this.root);
    }
  }
}

export function createMarketHud(marketEngine, bus, opts) {
  return new MarketHudController(marketEngine, bus, opts);
}

export default MarketHudController;
