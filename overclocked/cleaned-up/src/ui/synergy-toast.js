/**
 * Zero-Obstruction Diegetic Synergy Callout Toast + Interactive Synergy Codex Drawer.
 * Displays crisp obsidian + emerald/gold synergy notifications when players discover
 * or execute Cross-Attack / Arena / Reverse-Soulslike Mind-Game Synergies.
 *
 * Owner: Session 6 (Research Lead @research)
 * Coordinates aligned with Studio HUD Map (@8/@24/@75):
 *   bottom: 176px; left: 20px; pointer-events: none; (clears @24 Moveset Dock & @8 Taunt bar!)
 * Press [G] (or call .toggleCodex()) to inspect the 10-entry Synergy Codex with cryptic hints!
 */

import { SYNERGY_EVENTS, SYNERGY_LIST } from '../systems/attack-synergies.js';
import { panelMayOpen } from './panel-keys.js';

const STYLE_ID = 'overclocked-synergy-toast-style';

function injectStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    #synergy-toast-stack {
      position: fixed;
      left: 20px;
      bottom: 176px;
      z-index: 42;
      display: flex;
      flex-direction: column-reverse;
      gap: 7px;
      pointer-events: none;
      max-width: 344px;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    }
    .syn-card {
      background: linear-gradient(135deg, rgba(10, 14, 18, 0.969), rgba(16, 26, 24, 0.955));
      border: 1px solid rgba(16, 245, 140, 0.44);
      border-left: 4px solid var(--syn-accent, #10f58c);
      border-radius: 6px;
      padding: 8px 12px;
      color: #edf5f0;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.56), 0 0 18px rgba(16, 245, 140, 0.14);
      transform: translateX(-28px);
      opacity: 0;
      transition: transform 0.24s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.24s ease;
    }
    .syn-card.syn-visible { transform: translateX(0); opacity: 1; }
    .syn-card.syn-exit { transform: translateX(-18px) translateY(-4px); opacity: 0; }
    .syn-kicker {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: var(--syn-accent, #10f58c);
      margin-bottom: 2px;
    }
    .syn-codex-pill {
      background: rgba(16, 245, 140, 0.14);
      border: 1px solid rgba(16, 245, 140, 0.35);
      border-radius: 999px;
      padding: 1px 6px;
      font-size: 9px;
      color: #c8ffe6;
    }
    .syn-title {
      font-size: 13.5px;
      font-weight: 800;
      letter-spacing: 0.05em;
      color: #ffffff;
      line-height: 1.2;
    }
    .syn-badge {
      margin-top: 2px;
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.04em;
      color: #b6d8c8;
    }

    /* Interactive Synergy Codex Drawer (hidden until toggled via [C] or menu) */
    #synergy-codex-modal {
      position: fixed;
      inset: 0;
      z-index: 86;
      display: none;
      align-items: center;
      justify-content: center;
      background: rgba(6, 9, 12, 0.874);
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      color: #eaf5ee;
    }
    #synergy-codex-modal.open { display: flex; }
    .syn-codex-panel {
      width: min(860px, 90vw);
      max-height: 82vh;
      overflow-y: auto;
      background: linear-gradient(160deg, rgba(12, 16, 20, 0.97), rgba(16, 24, 22, 0.97));
      border: 1px solid rgba(16, 245, 140, 0.42);
      border-radius: 10px;
      padding: 20px 24px;
      box-shadow: 0 24px 64px rgba(0, 0, 0, 0.75), 0 0 40px rgba(16, 245, 140, 0.12);
    }
    .syn-codex-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid rgba(16, 245, 140, 0.22);
      padding-bottom: 12px;
      margin-bottom: 16px;
    }
    .syn-codex-heading {
      font-size: 18px;
      font-weight: 800;
      letter-spacing: 0.08em;
      color: #10f58c;
    }
    .syn-codex-sub {
      font-size: 12px;
      color: #9ab8a8;
      margin-top: 2px;
    }
    .syn-codex-close {
      white-space: nowrap;
      flex-shrink: 0;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.2);
      color: #e6f2ec;
      border-radius: 6px;
      padding: 6px 12px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
    }
    .syn-codex-close:hover { background: rgba(16, 245, 140, 0.18); border-color: #10f58c; }
    .syn-codex-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
    }
    .syn-codex-item {
      background: rgba(255, 255, 255, 0.03);
      border: 1px solid rgba(255, 255, 255, 0.09);
      border-left: 3px solid rgba(154, 184, 168, 0.3);
      border-radius: 6px;
      padding: 10px 12px;
    }
    .syn-codex-item.discovered {
      background: rgba(16, 245, 140, 0.06);
      border-color: rgba(16, 245, 140, 0.28);
      border-left-color: var(--syn-accent, #10f58c);
    }
    .syn-codex-name {
      display: flex;
      justify-content: space-between;
      font-size: 13px;
      font-weight: 800;
      letter-spacing: 0.04em;
      color: #ffffff;
    }
    .syn-codex-item:not(.discovered) .syn-codex-name { color: #8ea39a; }
    .syn-codex-recipe {
      font-size: 11.5px;
      color: #c2ddd0;
      margin-top: 4px;
      line-height: 1.35;
    }
    .syn-codex-item:not(.discovered) .syn-codex-recipe { font-style: italic; color: #7e948a; }
    .syn-codex-payoff {
      margin-top: 5px;
      font-size: 10.5px;
      font-weight: 700;
      letter-spacing: 0.05em;
      color: var(--syn-accent, #10f58c);
    }
  `;
  document.head.appendChild(style);
}

export class SynergyToastHUD {
  /**
   * @param {Object} [options]
   * @param {HTMLElement} [options.mount]
   * @param {any} [options.engine] - AttackSynergyEngine instance for live Codex drawer
   * @param {boolean} [options.bindHotkey=true] - bind [C] key to toggle Codex drawer
   */
  constructor(options = {}) {
    this._mount = options.mount || null;
    this._engine = options.engine || null;
    this._container = null;
    this._modal = null;
    this._codexOpen = false;
    this._unsubs = [];
    this._activeCards = [];
    this._onKeyDown = null;

    if (typeof document !== 'undefined') {
      injectStyles();
      this._ensureContainer();
      if (options.bindHotkey !== false) {
        this._bindHotkeys();
      }
    }
  }

  /** @param {any} engine */
  setEngine(engine) {
    this._engine = engine;
  }

  _ensureContainer() {
    if (typeof document === 'undefined' || this._container) return;
    const existing = document.getElementById('synergy-toast-stack');
    if (existing) {
      this._container = existing;
      return;
    }
    const el = document.createElement('div');
    el.id = 'synergy-toast-stack';
    el.setAttribute('aria-live', 'polite');
    (this._mount || document.body).appendChild(el);
    this._container = el;
  }

  _bindHotkeys() {
    if (typeof window === 'undefined' || this._onKeyDown) return;
    this._onKeyDown = (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.code === 'Escape' && this._codexOpen) {
        e.preventDefault();
        e.stopImmediatePropagation();
        this.closeCodex();
        return;
      }
      if (e.code === 'KeyG' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (!this._codexOpen && !panelMayOpen()) return;
        e.preventDefault();
        this.toggleCodex();
      }
    };
    window.addEventListener('keydown', this._onKeyDown, true);
  }

  /** @param {any} bus */
  attachEventBus(bus) {
    this.detach();
    if (!bus || typeof bus.on !== 'function') return () => {};
    const off = bus.on(SYNERGY_EVENTS.TRIGGERED, (record) => {
      this.show(record);
      if (this._codexOpen) this._renderCodex();
    });
    this._unsubs.push(off);
    return () => this.detach();
  }

  detach() {
    for (const off of this._unsubs) {
      try { off(); } catch { /* ignore */ }
    }
    this._unsubs.length = 0;
  }

  /** @param {any} record */
  show(record) {
    if (typeof document === 'undefined' || !record) return;
    this._ensureContainer();
    if (!this._container) return;

    while (this._activeCards.length >= 2) {
      const oldest = this._activeCards.shift();
      if (oldest && oldest.parentNode) oldest.parentNode.removeChild(oldest);
    }

    const card = document.createElement('div');
    card.className = 'syn-card';
    card.style.setProperty('--syn-accent', record.color || '#10f58c');

    const kicker = document.createElement('div');
    kicker.className = 'syn-kicker';
    const label = document.createElement('span');
    label.textContent = record.isNewDiscovery ? 'NEW SYNERGY DISCOVERED' : 'KEYNOTE SYNERGY';
    const pill = document.createElement('span');
    pill.className = 'syn-codex-pill';
    pill.textContent = `COMBOS ${record.discoveredCount || 1}/${record.totalCatalog || 10}`;
    kicker.appendChild(label);
    kicker.appendChild(pill);

    const title = document.createElement('div');
    title.className = 'syn-title';
    title.textContent = record.name || 'SYNERGY';

    const badge = document.createElement('div');
    badge.className = 'syn-badge';
    badge.textContent = record.badge || '';

    card.appendChild(kicker);
    card.appendChild(title);
    card.appendChild(badge);
    this._container.appendChild(card);
    this._activeCards.push(card);

    requestAnimationFrame(() => card.classList.add('syn-visible'));
    const stayMs = record.isNewDiscovery ? 3400 : 2400;
    setTimeout(() => {
      card.classList.remove('syn-visible');
      card.classList.add('syn-exit');
      setTimeout(() => {
        const idx = this._activeCards.indexOf(card);
        if (idx >= 0) this._activeCards.splice(idx, 1);
        if (card.parentNode) card.parentNode.removeChild(card);
      }, 280);
    }, stayMs);
  }

  openCodex() {
    if (typeof document === 'undefined') return;
    this._codexOpen = true;
    this._renderCodex();
    if (this._modal) this._modal.classList.add('open');
  }

  closeCodex() {
    this._codexOpen = false;
    if (this._modal) this._modal.classList.remove('open');
  }

  toggleCodex() {
    if (this._codexOpen) this.closeCodex();
    else this.openCodex();
  }

  _renderCodex() {
    if (typeof document === 'undefined') return;
    if (!this._modal) {
      const modal = document.createElement('div');
      modal.id = 'synergy-codex-modal';
      modal.addEventListener('click', (e) => {
        if (e.target === modal) this.closeCodex();
      });
      (this._mount || document.body).appendChild(modal);
      this._modal = modal;
    }

    const snap = this._engine?.getSnapshot
      ? this._engine.getSnapshot()
      : {
          discoveredCount: 0,
          totalCatalog: SYNERGY_LIST.length,
          entries: SYNERGY_LIST.map((d) => ({ ...d, discovered: false, count: 0 })),
        };

    this._modal.innerHTML = '';
    const panel = document.createElement('div');
    panel.className = 'syn-codex-panel';

    const header = document.createElement('div');
    header.className = 'syn-codex-header';
    const titleWrap = document.createElement('div');
    const h = document.createElement('div');
    h.className = 'syn-codex-heading';
    h.textContent = `VERDANT SYNERGY CODEX (${snap.discoveredCount}/${snap.totalCatalog})`;
    const sub = document.createElement('div');
    sub.className = 'syn-codex-sub';
    sub.textContent = 'Chain attacks, exploit arena hazards, and trap soulslike reflexes to unlock hidden CEO synergies.';
    titleWrap.appendChild(h);
    titleWrap.appendChild(sub);

    const closeBtn = document.createElement('button');
    closeBtn.className = 'syn-codex-close';
    closeBtn.textContent = 'BACK [ESC / BACKSPACE]';
    closeBtn.addEventListener('click', () => this.closeCodex());
    header.appendChild(titleWrap);
    header.appendChild(closeBtn);

    const grid = document.createElement('div');
    grid.className = 'syn-codex-grid';
    for (const entry of snap.entries) {
      const item = document.createElement('div');
      item.className = `syn-codex-item${entry.discovered ? ' discovered' : ''}`;
      item.style.setProperty('--syn-accent', entry.color || '#10f58c');

      const nameRow = document.createElement('div');
      nameRow.className = 'syn-codex-name';
      const nameSpan = document.createElement('span');
      nameSpan.textContent = entry.discovered ? entry.name : 'CLASSIFIED SYNERGY';
      const metaSpan = document.createElement('span');
      metaSpan.textContent = entry.discovered ? `×${entry.count}` : entry.category.toUpperCase();
      nameRow.appendChild(nameSpan);
      nameRow.appendChild(metaSpan);

      const recipe = document.createElement('div');
      recipe.className = 'syn-codex-recipe';
      recipe.textContent = entry.discovered ? entry.recipe : (entry.hint || 'Experiment with multi-attack chains.');

      item.appendChild(nameRow);
      item.appendChild(recipe);

      if (entry.discovered) {
        const payoff = document.createElement('div');
        payoff.className = 'syn-codex-payoff';
        payoff.textContent = entry.badge;
        item.appendChild(payoff);
      }
      grid.appendChild(item);
    }

    panel.appendChild(header);
    panel.appendChild(grid);
    this._modal.appendChild(panel);
  }

  destroy() {
    this.detach();
    if (this._onKeyDown && typeof window !== 'undefined') {
      window.removeEventListener('keydown', this._onKeyDown, true);
      this._onKeyDown = null;
    }
    if (this._container && this._container.parentNode) {
      this._container.parentNode.removeChild(this._container);
    }
    if (this._modal && this._modal.parentNode) {
      this._modal.parentNode.removeChild(this._modal);
    }
    this._container = null;
    this._modal = null;
    this._activeCards.length = 0;
  }
}

export function createSynergyToastHUD(options = {}) {
  return new SynergyToastHUD(options);
}

export default SynergyToastHUD;
