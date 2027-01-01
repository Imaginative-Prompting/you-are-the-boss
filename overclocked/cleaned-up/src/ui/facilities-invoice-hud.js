/**
 * OVERCLOCKED: THE LAST ALL-HANDS
 * src/ui/facilities-invoice-hud.js
 *
 * Zero-Obstruction Penthouse 480V Power Grid Status Pill, Work-Order Micro-Toasts,
 * Fresh-Wax Caster Slip Indicator, & Post-Run Itemized Property-Damage Receipt Modal!
 *
 * Owner: Session 63 (@employees / Go-Further Systems)
 * Pure Browser-Guarded ES2022 module (safe to import in Node 24 — no-ops cleanly without document).
 * Zero external fonts/CSS/images; matches WorkLink obsidian-and-emerald aesthetic.
 */

import { panelMayOpen } from './panel-keys.js';

const STYLE_ID = 'vrdt-facilities-invoice-styles';

function formatUsd(amount) {
  const n = Math.round(Number(amount) || 0);
  const sign = n < 0 ? '-' : '';
  return `${sign}$${Math.abs(n).toLocaleString('en-US')}`;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function ensureStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .vrdt-fac-pill-wrap {
      position: fixed;
      top: 56px;
      left: 16px;
      z-index: 34;
      display: flex;
      flex-direction: column;
      gap: 6px;
      pointer-events: none;
      font-family: 'JetBrains Mono', 'Inter', ui-monospace, system-ui, sans-serif;
      user-select: none;
    }
    .vrdt-fac-pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 5px 10px;
      border-radius: 6px;
      background: rgba(16, 19, 24, 0.928);
      border: 1px solid rgba(255, 255, 255, 0.14);
      color: #e2e8f0;
      font-size: 11px;
      letter-spacing: 0.04em;
      opacity: 0;
      transform: translateY(-4px);
      transition: opacity 180ms ease, transform 180ms ease, border-color 180ms ease;
    }
    .vrdt-fac-pill.visible {
      opacity: 1;
      transform: translateY(0);
    }
    .vrdt-fac-pill.warn {
      border-color: rgba(251, 146, 60, 0.72);
      color: #fed7aa;
    }
    .vrdt-fac-pill.brownout {
      border-color: rgba(239, 68, 68, 0.88);
      background: rgba(34, 12, 16, 0.90);
      color: #fecaca;
      box-shadow: 0 0 18px rgba(239, 68, 68, 0.28);
    }
    .vrdt-fac-pill.wax {
      border-color: rgba(56, 216, 255, 0.75);
      background: rgba(10, 26, 36, 0.88);
      color: #bae6fd;
    }
    .vrdt-fac-dot {
      width: 7px;
      height: 7px;
      border-radius: 999px;
      background: #00f080;
      box-shadow: 0 0 8px #00f080;
      flex: 0 0 auto;
    }
    .vrdt-fac-pill.warn .vrdt-fac-dot { background: #fb923c; box-shadow: 0 0 8px #fb923c; }
    .vrdt-fac-pill.brownout .vrdt-fac-dot { background: #ef4444; box-shadow: 0 0 10px #ef4444; }
    .vrdt-fac-pill.wax .vrdt-fac-dot { background: #38d8ff; box-shadow: 0 0 8px #38d8ff; }

    .vrdt-fac-toast-stack {
      display: flex;
      flex-direction: column;
      gap: 4px;
      max-width: 340px;
    }
    .vrdt-fac-toast {
      padding: 5px 9px;
      border-radius: 5px;
      background: rgba(18, 20, 25, 0.86);
      border-left: 3px solid #fb923c;
      color: #e5e7eb;
      font-size: 10.5px;
      line-height: 1.3;
      display: flex;
      justify-content: space-between;
      gap: 10px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.35);
    }
    .vrdt-fac-toast.credit { border-left-color: #00f080; color: #bbf7d0; }
    .vrdt-fac-toast.personal { border-left-color: #facc15; color: #fef08a; }
    .vrdt-fac-toast-amt { font-weight: 700; white-space: nowrap; }

    .vrdt-invoice-backdrop {
      position: fixed;
      inset: 0;
      z-index: 95;
      background: rgba(7, 9, 12, 0.901);
      display: none;
      align-items: center;
      justify-content: center;
      padding: 24px;
      font-family: 'Inter', system-ui, sans-serif;
    }
    .vrdt-invoice-backdrop.open { display: flex; }

    .vrdt-invoice-card {
      width: min(680px, 94vw);
      max-height: 84vh;
      overflow-y: auto;
      background: #14171d;
      border: 1px solid rgba(255, 255, 255, 0.14);
      border-top: 3px solid #00f080;
      border-radius: 10px;
      color: #e5e7eb;
      box-shadow: 0 24px 64px rgba(0, 0, 0, 0.65);
      padding: 20px 24px 18px;
      position: relative;
    }
    .vrdt-invoice-hdr {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 1px dashed rgba(255, 255, 255, 0.16);
      padding-bottom: 12px;
      margin-bottom: 12px;
    }
    .vrdt-invoice-kicker {
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-size: 10px;
      letter-spacing: 0.12em;
      color: #00f080;
      text-transform: uppercase;
    }
    .vrdt-invoice-title {
      font-size: 19px;
      font-weight: 700;
      margin: 2px 0 0;
      color: #f8fafc;
    }
    .vrdt-invoice-meta {
      text-align: right;
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-size: 11px;
      color: #94a3b8;
      line-height: 1.45;
    }
    .vrdt-invoice-table {
      width: 100%;
      border-collapse: collapse;
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-size: 11.5px;
      margin-bottom: 14px;
    }
    .vrdt-invoice-table th {
      text-align: left;
      font-size: 10px;
      color: #94a3b8;
      border-bottom: 1px solid rgba(255, 255, 255, 0.12);
      padding: 5px 4px;
      letter-spacing: 0.06em;
    }
    .vrdt-invoice-table td {
      padding: 6px 4px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.06);
      vertical-align: top;
    }
    .vrdt-invoice-table td.num, .vrdt-invoice-table th.num { text-align: right; white-space: nowrap; }
    .vrdt-invoice-table tr.credit td { color: #4ade80; }
    .vrdt-invoice-table tr.personal td { color: #fde047; }

    .vrdt-invoice-summary {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
      background: rgba(255, 255, 255, 0.03);
      border: 1px solid rgba(255, 255, 255, 0.09);
      border-radius: 7px;
      padding: 10px 12px;
      margin-bottom: 14px;
      font-family: 'JetBrains Mono', ui-monospace, monospace;
    }
    .vrdt-invoice-stat-lbl { font-size: 10px; color: #94a3b8; text-transform: uppercase; }
    .vrdt-invoice-stat-val { font-size: 15px; font-weight: 700; margin-top: 2px; }
    .vrdt-invoice-stat-val.pos { color: #00f080; }
    .vrdt-invoice-stat-val.neg { color: #fb923c; }

    .vrdt-invoice-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 14px;
      flex-wrap: wrap;
    }
    .vrdt-invoice-stamp {
      display: inline-block;
      padding: 5px 10px;
      border: 2px solid #00f080;
      color: #00f080;
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-weight: 800;
      font-size: 11px;
      letter-spacing: 0.08em;
      border-radius: 4px;
      transform: rotate(-1.5deg);
    }
    .vrdt-invoice-stamp.warning { border-color: #fb923c; color: #fb923c; }
    .vrdt-invoice-stamp.danger { border-color: #ef4444; color: #f87171; }
    .vrdt-invoice-note { font-size: 12px; color: #cbd5e1; flex: 1 1 260px; line-height: 1.4; }
    .vrdt-invoice-btn {
      white-space: nowrap;
      pointer-events: auto;
      background: #00f080;
      color: #09110d;
      border: none;
      border-radius: 6px;
      padding: 7px 14px;
      font-weight: 700;
      font-size: 12px;
      cursor: pointer;
    }
    .vrdt-invoice-btn:hover { filter: brightness(1.08); }
  `;
  document.head.appendChild(style);
}

/**
 * Mount zero-obstruction Facilities Grid status pill, work-order micro-toasts,
 * and toggleable ([I] key) / post-run Property-Damage Invoice receipt!
 *
 * @param {import('../systems/facilities-grid.js').FacilitiesGridSystem} facilitiesGrid
 * @param {any} [bus]
 * @param {object} [opts]
 */
export function createFacilitiesInvoiceHud(facilitiesGrid, bus = null, opts = {}) {
  if (typeof document === 'undefined' || !facilitiesGrid) {
    return {
      update() {},
      openInvoice() {},
      closeInvoice() {},
      toggleInvoice() {},
      isOpen: () => false,
      dispose() {},
    };
  }

  ensureStyles();

  const wrap = document.createElement('div');
  wrap.className = 'vrdt-fac-pill-wrap';
  wrap.setAttribute('aria-live', 'polite');

  const gridPill = document.createElement('div');
  gridPill.className = 'vrdt-fac-pill';
  gridPill.innerHTML = `<span class="vrdt-fac-dot"></span><span class="vrdt-fac-pill-text"></span>`;

  const waxPill = document.createElement('div');
  waxPill.className = 'vrdt-fac-pill wax';
  waxPill.innerHTML = `<span class="vrdt-fac-dot"></span><span>FRESH WAX — CASTER DRIFT ACTIVE</span>`;

  const toastStack = document.createElement('div');
  toastStack.className = 'vrdt-fac-toast-stack';

  wrap.append(gridPill, waxPill, toastStack);
  document.body.appendChild(wrap);

  const backdrop = document.createElement('div');
  backdrop.className = 'vrdt-invoice-backdrop';
  backdrop.innerHTML = `<div class="vrdt-invoice-card" role="dialog" aria-label="Verdant Facilities Property Damage Invoice"></div>`;
  document.body.appendChild(backdrop);

  const card = backdrop.querySelector('.vrdt-invoice-card');
  const pillText = gridPill.querySelector('.vrdt-fac-pill-text');
  let open = false;
  let lastToastKey = '';
  const unsubs = [];

  function renderInvoice(inv) {
    if (!inv || !card) return;
    const rows =
      inv.lineItems.length > 0
        ? inv.lineItems
            .slice(0, 12)
            .map((li) => {
              const cls = li.totalUsd < 0 ? 'credit' : li.personal ? 'personal' : '';
              return `<tr class="${cls}">
                <td>${escapeHtml(li.code)}</td>
                <td>${escapeHtml(li.item)}${li.count > 1 ? ` ×${li.count}` : ''}</td>
                <td class="num">${escapeHtml(formatUsd(li.totalUsd))}</td>
              </tr>`;
            })
            .join('')
        : `<tr><td>WO-CLEAN</td><td>Zero Penthouse Property Damage Recorded (H. Kowalski Approves)</td><td class="num">$0</td></tr>`;

    const netCls = inv.netShareholderDeltaUsd >= 0 ? 'pos' : 'neg';
    card.innerHTML = `
      <div class="vrdt-invoice-hdr">
        <div>
          <div class="vrdt-invoice-kicker">VERDANT SILICON · PRISM CAMPUS FACILITIES · FLOOR 42</div>
          <h2 class="vrdt-invoice-title">PENTHOUSE INCIDENT &amp; WORK-ORDER INVOICE</h2>
        </div>
        <div class="vrdt-invoice-meta">
          <div>${escapeHtml(inv.invoiceNumber)}</div>
          <div>PEAK DRAW: ${escapeHtml(inv.peakKw)} kW · BROWNOUTS: ${escapeHtml(inv.brownoutCount)}</div>
          <div>WAX POLISHES: ${escapeHtml(inv.hankPolishesCount)} · SHORT-CIRCUITS: ${escapeHtml(inv.shortCircuitsCount)}</div>
        </div>
      </div>
      <table class="vrdt-invoice-table">
        <thead><tr><th>CODE</th><th>ITEMIZED INCIDENT</th><th class="num">AMOUNT</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="vrdt-invoice-summary">
        <div>
          <div class="vrdt-invoice-stat-lbl">Net Property Damage</div>
          <div class="vrdt-invoice-stat-val neg">${escapeHtml(formatUsd(inv.netDamageUsd))}</div>
        </div>
        <div>
          <div class="vrdt-invoice-stat-lbl">Severance Saved (${escapeHtml(inv.employeesTerminated)})</div>
          <div class="vrdt-invoice-stat-val pos">${escapeHtml(formatUsd(inv.severanceSavedUsd))}</div>
        </div>
        <div>
          <div class="vrdt-invoice-stat-lbl">Net Shareholder Delta</div>
          <div class="vrdt-invoice-stat-val ${netCls}">${escapeHtml(formatUsd(inv.netShareholderDeltaUsd))}</div>
        </div>
      </div>
      <div class="vrdt-invoice-footer">
        <span class="vrdt-invoice-stamp ${escapeHtml(inv.stampTone)}">${escapeHtml(inv.stampText)}</span>
        <div class="vrdt-invoice-note">${escapeHtml(inv.verdictNote)}</div>
        <button type="button" class="vrdt-invoice-btn" data-close-invoice>BACK [ESC / BACKSPACE]</button>
      </div>
    `;
    const btn = card.querySelector('[data-close-invoice]');
    if (btn) btn.addEventListener('click', closeInvoice);
  }

  function openInvoice(invOverride = null) {
    const inv = invOverride || facilitiesGrid.finalInvoice || facilitiesGrid.buildInvoice({});
    renderInvoice(inv);
    open = true;
    backdrop.classList.add('open');
  }

  function closeInvoice() {
    open = false;
    backdrop.classList.remove('open');
  }

  function toggleInvoice() {
    if (open) closeInvoice();
    else openInvoice();
  }

  const onBackdropClick = (e) => {
    if (e.target === backdrop) closeInvoice();
  };
  backdrop.addEventListener('click', onBackdropClick);

  const onKeyDown = (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'i' || e.key === 'I') {
      if (open || (panelMayOpen() && window.__GAME__?.sim?.state !== 'MENU')) toggleInvoice();
    } else if (e.key === 'Escape' && open) {
      closeInvoice();
    }
  };
  window.addEventListener('keydown', onKeyDown);

  if (bus && typeof bus.on === 'function') {
    const offInv = bus.on('facilities:invoice:ready', (inv) => {
      if (opts.autoShowOnRunEnd) {
        openInvoice(inv);
      }
    });
    if (typeof offInv === 'function') unsubs.push(offInv);
  }

  function update() {
    const snap = facilitiesGrid.getHudSnapshot();

    // Only display kW warning pill during high load (>= 72%), brownout, or active combat invoice > $100k (zero clutter!)
    const showGrid = snap.inBrownout || snap.loadPercent >= 72 || snap.netDamageUsd >= 150000;
    gridPill.classList.toggle('visible', showGrid);
    gridPill.classList.toggle('brownout', snap.inBrownout);
    gridPill.classList.toggle('warn', !snap.inBrownout && snap.loadPercent >= 72);

    if (showGrid && pillText) {
      if (snap.inBrownout) {
        pillText.textContent = `480V BROWNOUT (${snap.lastTrippedBreaker || 'B-4'}) · +40% OVERCLOCK SURGE · ${snap.brownoutTimer.toFixed(1)}s`;
      } else {
        pillText.textContent = `GRID ${snap.totalKw}/${snap.ratedKw} kW (${snap.loadPercent}%) · DMG ${formatUsd(snap.netDamageUsd)}`;
      }
    }

    waxPill.classList.toggle('visible', Boolean(snap.onFreshWax));

    // Render work-order micro-toasts only when list changes (zero DOM churn per frame!)
    const toastKey = snap.toasts.map((t) => t.id).join('|');
    if (toastKey !== lastToastKey) {
      lastToastKey = toastKey;
      toastStack.innerHTML = snap.toasts
        .map((t) => {
          const cls = t.usd < 0 ? 'credit' : t.personal ? 'personal' : '';
          return `<div class="vrdt-fac-toast ${cls}">
            <span>${escapeHtml(t.id)} · ${escapeHtml(t.item)}</span>
            <span class="vrdt-fac-toast-amt">${escapeHtml(formatUsd(t.usd))}</span>
          </div>`;
        })
        .join('');
    }
  }

  function dispose() {
    backdrop.removeEventListener('click', onBackdropClick);
    window.removeEventListener('keydown', onKeyDown);
    for (const off of unsubs) {
      try { off(); } catch { /* noop */ }
    }
    wrap.remove();
    backdrop.remove();
  }

  return {
    update,
    openInvoice,
    closeInvoice,
    toggleInvoice,
    isOpen: () => open,
    dispose,
  };
}

export default createFacilitiesInvoiceHud;
