/**
 * OVERCLOCKED: THE LAST ALL-HANDS
 * src/ui/speedrun-mutator-hud.js — Zero-Obstruction Run-Twist Pill, Screen-Share Interrupt Card
 * & Kyle (QA) Live Any% Layoff% Speedrun Split Timer HUD
 *
 * Owner: Session 10 (@research)
 * Browser-only lightweight DOM overlay. Strict zero-obstruction layout (pinned cleanly to
 * bottom-left / upper-left margins; NEVER covers center combat silhouette or WorkLink strip!).
 * Zero real trademarks.
 */

const STYLE_ID = 'overclocked-run-mutator-hud-styles';

function ensureStyles() {
  if (typeof document === 'undefined') return;
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .oc-mutator-root {
      position: fixed;
      inset: 0;
      pointer-events: none;
      z-index: 28;
      font-family: 'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif;
      color: #f3f7f5;
    }
    .oc-run-pill {
      position: absolute;
      top: calc(var(--wl-top-inset, var(--wl-top, 52px)) + 174px);
      right: calc(var(--wl-right-inset, var(--wl-right, 164px)) + 14px);
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 5px 12px;
      border-radius: 999px;
      background: rgba(11, 16, 18, 0.910);
      border: 1px solid rgba(0, 255, 136, 0.36);
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.09em;
      text-transform: uppercase;
      box-shadow: 0 4px 18px rgba(0, 0, 0, 0.45);
      transition: opacity 0.25s ease, transform 0.25s ease;
    }
    .oc-run-pill-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #00ff88;
      box-shadow: 0 0 8px #00ff88;
    }
    .oc-run-pill-sub {
      color: #9bb8ad;
      font-weight: 500;
      letter-spacing: 0.03em;
      text-transform: none;
      max-width: 240px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .oc-mutator-toasts {
      position: absolute;
      bottom: calc(var(--wl-bottom-inset, 0px) + 296px);
      right: calc(var(--wl-right-inset, var(--wl-right, 164px)) + 14px);
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 6px;
      max-width: 312px;
    }
    .oc-mutator-toast {
      width: 100%;
      padding: 8px 12px;
      border-radius: 6px;
      background: rgba(10, 14, 17, 0.90);
      border-right: 3px solid #00ff88;
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.55);
      animation: ocSlideIn 0.22s ease-out;
    }
    .oc-mutator-toast-title {
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.09em;
      text-transform: uppercase;
      color: #00ff88;
    }
    .oc-mutator-toast-detail {
      margin-top: 2px;
      font-size: 12px;
      color: #d9e6e0;
      line-height: 1.3;
    }
    .oc-screenshare-card {
      position: absolute;
      bottom: calc(var(--wl-bottom-inset, 0px) + 146px);
      right: calc(var(--wl-right-inset, var(--wl-right, 164px)) + 14px);
      width: 292px;
      padding: 10px 12px;
      border-radius: 8px;
      background: rgba(16, 20, 26, 0.92);
      border: 1px solid rgba(56, 248, 196, 0.5);
      box-shadow: 0 8px 26px rgba(0, 0, 0, 0.6);
      transition: opacity 0.2s ease, transform 0.2s ease;
    }
    .oc-screenshare-card.oc-disconnected {
      border-color: #ff5566;
      background: rgba(34, 12, 16, 0.92);
    }
    .oc-ss-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 0.08em;
      color: #38f8c4;
      text-transform: uppercase;
    }
    .oc-ss-title {
      margin-top: 4px;
      font-size: 12px;
      font-weight: 700;
      color: #ffffff;
    }
    .oc-ss-tip {
      margin-top: 2px;
      font-size: 11px;
      color: #b7cbc3;
    }
    .oc-ss-cta {
      margin-top: 6px;
      font-size: 10px;
      font-weight: 700;
      color: #ffd700;
      letter-spacing: 0.06em;
    }
    .oc-speedrun-panel {
      position: absolute;
      top: calc(var(--wl-top-inset, var(--wl-top, 52px)) + 214px);
      right: calc(var(--wl-right-inset, var(--wl-right, 164px)) + 14px);
      width: 256px;
      padding: 10px 12px;
      border-radius: 8px;
      background: rgba(9, 12, 15, 0.90);
      border: 1px solid rgba(255, 215, 0, 0.55);
      box-shadow: 0 8px 28px rgba(0, 0, 0, 0.65);
      font-variant-numeric: tabular-nums;
    }
    .oc-sr-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 0.09em;
      color: #ffd700;
      text-transform: uppercase;
      border-bottom: 1px solid rgba(255, 255, 255, 0.10);
      padding-bottom: 5px;
    }
    .oc-sr-clock {
      margin: 6px 0;
      font-family: ui-monospace, 'SFMono-Regular', Menlo, monospace;
      font-size: 24px;
      font-weight: 800;
      letter-spacing: 0.03em;
      color: #00ff88;
      text-align: right;
    }
    .oc-sr-clock.red { color: #ff5566; }
    .oc-sr-badges {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
      margin-bottom: 6px;
    }
    .oc-sr-badge {
      font-size: 9px;
      font-weight: 800;
      padding: 2px 6px;
      border-radius: 4px;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      background: rgba(0, 255, 136, 0.14);
      color: #00ff88;
      border: 1px solid rgba(0, 255, 136, 0.35);
    }
    .oc-sr-badge.gold { background: rgba(255, 215, 0, 0.16); color: #ffd700; border-color: rgba(255, 215, 0, 0.45); }
    .oc-sr-badge.red  { background: rgba(255, 68, 102, 0.18); color: #ff6680; border-color: rgba(255, 68, 102, 0.45); }
    .oc-sr-splits {
      display: flex;
      flex-direction: column;
      gap: 4px;
      font-size: 11px;
    }
    .oc-sr-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 3px 5px;
      border-radius: 4px;
      background: rgba(255, 255, 255, 0.03);
    }
    .oc-sr-row-label { color: #cfe0d9; }
    .oc-sr-row-val { font-family: ui-monospace, Menlo, monospace; font-weight: 700; color: #8da69c; }
    .oc-sr-row-val.gold { color: #ffd700; }
    .oc-sr-row-val.behind { color: #ff6680; }
    @keyframes ocSlideIn {
      from { opacity: 0; transform: translateX(12px); }
      to   { opacity: 1; transform: translateX(0); }
    }
  `;
  document.head.appendChild(style);
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtSplitSec(sec) {
  if (sec == null) return '--:--.--';
  const m = Math.floor(sec / 60);
  const s = (sec % 60).toFixed(2).padStart(5, '0');
  return `${m}:${s}`;
}

export class SpeedrunMutatorHUD {
  /** @param {HTMLElement} [container] */
  constructor(container = null) {
    this._mounted = false;
    this._lastSig = '';
    if (typeof document === 'undefined') return;
    ensureStyles();

    this.root = document.createElement('div');
    this.root.className = 'oc-mutator-root';
    this.root.innerHTML = `
      <div class="oc-run-pill" data-role="pill" style="display:none;">
        <span class="oc-run-pill-dot" data-role="dot"></span>
        <span data-role="badge"></span>
        <span class="oc-run-pill-sub" data-role="sub"></span>
      </div>
      <div class="oc-mutator-toasts" data-role="toasts"></div>
      <div class="oc-screenshare-card" data-role="screenshare" style="display:none;"></div>
      <div class="oc-speedrun-panel" data-role="speedrun" style="display:none;"></div>
    `;

    (container || document.body).appendChild(this.root);
    this._elPill = this.root.querySelector('[data-role="pill"]');
    this._elDot = this.root.querySelector('[data-role="dot"]');
    this._elBadge = this.root.querySelector('[data-role="badge"]');
    this._elSub = this.root.querySelector('[data-role="sub"]');
    this._elToasts = this.root.querySelector('[data-role="toasts"]');
    this._elSS = this.root.querySelector('[data-role="screenshare"]');
    this._elSR = this.root.querySelector('[data-role="speedrun"]');
    this._mounted = true;
  }

  /**
   * Update DOM cleanly from `runMutatorDirector.getSnapshot()`.
   * @param {Object | null} snapshot
   * @param {boolean} [inCombat=true]
   */
  update(snapshot, inCombat = true) {
    if (!this._mounted) return;
    if (!snapshot || !inCombat) {
      this.root.style.display = 'none';
      return;
    }
    this.root.style.display = 'block';

    // 1. Run Event Pill
    const ev = snapshot.runEvent;
    if (ev && (snapshot.runNumber >= 2 || snapshot.activeMutators?.length > 0)) {
      this._elPill.style.display = 'inline-flex';
      const accent = snapshot.runNumber >= 10 ? '#ffd700' : '#00ff88';
      this._elDot.style.background = accent;
      this._elDot.style.boxShadow = `0 0 8px ${accent}`;
      this._elBadge.textContent = ev.badge || `RUN ${snapshot.runNumber}`;
      this._elSub.textContent = snapshot.usurperActive
        ? 'ACTING CEO GRUDGE MATCH'
        : snapshot.verifiedFixBuff
          ? `${ev.title} · +20% OVERCLOCK`
          : ev.title;
    } else {
      this._elPill.style.display = 'none';
    }

    // 2. Active Toasts (deduplicated render signature)
    const toasts = snapshot.toasts || [];
    const toastSig = toasts.map((t) => `${t.title}:${t.detail}`).join('|');
    if (toastSig !== this._lastToastSig) {
      this._lastToastSig = toastSig;
      // Only a new one slides in, the others stay where they are
      const keyOf = (t) => `${t.title}:${t.detail}`;
      const there = new Map(Array.from(this._elToasts.children).map((el) => [el.dataset.tid, el]));
      const html = (t) => `
            <div class="oc-mutator-toast" style="border-right-color:${escapeHtml(t.accent || '#00ff88')}">
              <div class="oc-mutator-toast-title" style="color:${escapeHtml(t.accent || '#00ff88')}">${escapeHtml(t.title)}</div>
              <div class="oc-mutator-toast-detail">${escapeHtml(t.detail)}</div>
            </div>
          `;
      const wanted = new Set(toasts.map(keyOf));
      for (const [id, el] of there) if (!wanted.has(id)) el.remove();
      toasts.forEach((t, i) => {
        if (there.has(keyOf(t))) return;
        const box = document.createElement('div');
        box.innerHTML = html(t);
        const el = box.firstElementChild;
        el.dataset.tid = keyOf(t);
        this._elToasts.insertBefore(el, this._elToasts.children[i] || null);
      });
    }

    // 3. Interruptible WorkLink Screen Share Card
    const ss = snapshot.screenShare;
    if (ss && ss.active && ss.slide) {
      this._elSS.style.display = 'block';
      this._elSS.classList.remove('oc-disconnected');
      this._elSS.innerHTML = `
        <div class="oc-ss-header">
          <span>● WORKLINK SCREEN SHARE</span>
          <span>${ss.remainingSec.toFixed(1)}s</span>
        </div>
        <div class="oc-ss-title">${escapeHtml(ss.slide.title)}</div>
        <div class="oc-ss-tip">${escapeHtml(ss.slide.speaker)}: "${escapeHtml(ss.slide.tip)}"</div>
        <div class="oc-ss-cta">⚡ LAND HEAVY / GRAB / SMASH PROP TO DISCONNECT!</div>
      `;
    } else if (ss && ss.disconnectedFlashSec > 0) {
      this._elSS.style.display = 'block';
      this._elSS.classList.add('oc-disconnected');
      this._elSS.innerHTML = `
        <div class="oc-ss-header" style="color:#ff6680;">
          <span>✕ UPLINK INTERRUPTED</span>
          <span>144p</span>
        </div>
        <div class="oc-ss-title">SCREEN SHARE DISCONNECTED!</div>
        <div class="oc-ss-tip">You cut off their coaching.</div>
      `;
    } else {
      this._elSS.style.display = 'none';
    }

    // 4. Kyle (QA) Live Any% Speedrun Split Timer HUD
    const sr = snapshot.speedrun;
    if (sr && sr.active) {
      this._elSR.style.display = 'block';
      const badges = [];
      badges.push(
        sr.noHitStreak
          ? `<span class="oc-sr-badge gold">NO-HIT LIVE</span>`
          : `<span class="oc-sr-badge red">NO-HIT BROKEN</span>`
      );
      if (sr.bowStatus === 'honored') badges.push(`<span class="oc-sr-badge gold">BOW HONORED</span>`);
      if (sr.bowStatus === 'disrespected' || sr.rgbOverdrive) badges.push(`<span class="oc-sr-badge red">RGB OVERDRIVE</span>`);
      if (sr.offScriptGlitch) badges.push(`<span class="oc-sr-badge">OFF-SCRIPT FEINT</span>`);
      if (sr.boxKnockedOff) badges.push(`<span class="oc-sr-badge gold">BOX POPPED</span>`);

      const rows = (sr.splits || [])
        .map((sp) => {
          let val = `PB ${fmtSplitSec(sp.pbSec)}`;
          let cls = '';
          if (sp.actualSec !== null) {
            const sign = sp.deltaSec <= 0 ? '' : '+';
            val = `${fmtSplitSec(sp.actualSec)} (${sign}${sp.deltaSec.toFixed(1)}s)`;
            cls = sp.isGold ? 'gold' : 'behind';
          }
          return `
            <div class="oc-sr-row">
              <span class="oc-sr-row-label">${escapeHtml(sp.label)}</span>
              <span class="oc-sr-row-val ${cls}">${val}</span>
            </div>
          `;
        })
        .join('');

      this._elSR.innerHTML = `
        <div class="oc-sr-header">
          <span>KYLE (QA) · ${sr.mode === 'smoke_test' ? 'REPRO #10' : 'ANY% LAYOFF%'}</span>
          <span>${sr.finished ? 'GG' : 'LIVE'}</span>
        </div>
        <div class="oc-sr-clock ${sr.splitStatus === 'red' ? 'red' : ''}">${escapeHtml(sr.splitTimeLabel || fmtSplitSec(sr.elapsedSec))}</div>
        <div class="oc-sr-badges">${badges.join('')}</div>
        <div class="oc-sr-splits">${rows}</div>
      `;
    } else {
      this._elSR.style.display = 'none';
    }
  }

  dispose() {
    if (this.root && this.root.parentNode) {
      this.root.parentNode.removeChild(this.root);
    }
    this._mounted = false;
  }

  destroy() {
    this.dispose();
  }
}

export default SpeedrunMutatorHUD;
