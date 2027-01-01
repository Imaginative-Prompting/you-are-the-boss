/**
 * WorkLink Organizer Privileges UI Bar & Axis-Less Keynote Slide Presenter
 * ------------------------------------------------------------------------
 * Owner: Session 7 (@research — Unexpected AAA Feature)
 *
 * Mounts sleek 1:1 WorkLink dark-mode Organizer action pills cleanly in the
 * upper-left safe zone (below WorkLink 36px top bar, completely clear of
 * center combat, right tile rail, bottom HUD, and top-center employee bar).
 *
 * Includes:
 *  - [1 / ◀] Mute All pill with radial/bar active + cooldown progress
 *  - [2 / ▼] Share Slide pill + crisp non-obstructive Axis-Less KeyPulse Slide card
 *            (with a hockey-stick bar literally erupting past the card border!)
 *  - [3 / ▶] ● REC Toggle pill with live blinking red dot & HH:MM timer
 *  - renderSlideToCanvas(ctx, w, h) helper so 3D Penthouse Jumbotron can mirror it!
 */

import { ORGANIZER_EVENTS } from '../systems/organizer-privileges.js';

function formatClock(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function buildSlideSvg(slide) {
  if (!slide) return '';
  if (slide.kind === 'hockey_stick') {
    return `
      <svg class="wl-slide-svg" viewBox="0 0 280 96" aria-hidden="true">
        <line x1="18" y1="84" x2="264" y2="84" stroke="rgba(255,255,255,0.22)" stroke-width="1"/>
        <line x1="18" y1="12" x2="18" y2="84" stroke="rgba(255,255,255,0.22)" stroke-width="1" stroke-dasharray="3 3"/>
        <text x="8" y="48" fill="#8b949e" font-size="7" transform="rotate(-90 8 48)">[NO AXIS]</text>
        <rect x="46" y="74" width="38" height="10" rx="2" fill="#4b5563"/>
        <text x="65" y="93" fill="#9ca3af" font-size="8" text-anchor="middle">OTHER GUYS</text>
        <rect x="116" y="66" width="38" height="18" rx="2" fill="#6b7280"/>
        <text x="135" y="93" fill="#9ca3af" font-size="8" text-anchor="middle">LAST GEN</text>
        <rect x="186" y="-14" width="52" height="98" rx="3" fill="url(#vrdtBarGrad)"/>
        <text x="212" y="93" fill="#34d399" font-size="9" font-weight="700" text-anchor="middle">VERDANT*</text>
        <text x="212" y="18" fill="#04150d" font-size="10" font-weight="800" text-anchor="middle">1000×</text>
        <defs>
          <linearGradient id="vrdtBarGrad" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stop-color="#059669"/>
            <stop offset="100%" stop-color="#34f59e"/>
          </linearGradient>
        </defs>
      </svg>`;
  }
  if (slide.kind === 'flat_org') {
    const dots = [];
    for (let i = 0; i < 18; i++) {
      const x = 18 + i * 14.4;
      dots.push(`<line x1="140" y1="22" x2="${x.toFixed(1)}" y2="74" stroke="rgba(52,245,158,0.26)" stroke-width="0.9"/>`);
      dots.push(`<circle cx="${x.toFixed(1)}" cy="76" r="3.2" fill="#64748b"/>`);
    }
    return `
      <svg class="wl-slide-svg" viewBox="0 0 280 96" aria-hidden="true">
        ${dots.join('')}
        <rect x="104" y="6" width="72" height="22" rx="4" fill="#10b981"/>
        <text x="140" y="20" fill="#04150d" font-size="9.5" font-weight="800" text-anchor="middle">JETT MERCER</text>
        <text x="140" y="92" fill="#9ca3af" font-size="7.5" text-anchor="middle">60 DIRECT REPORTS · ZERO MIDDLE MANAGERS</text>
      </svg>`;
  }
  if (slide.kind === 'buy_more') {
    return `
      <svg class="wl-slide-svg" viewBox="0 0 280 96" aria-hidden="true">
        <path d="M 24 80 Q 150 76 254 12" fill="none" stroke="#34f59e" stroke-width="3.5"/>
        <polygon points="258,8 242,12 252,22" fill="#34f59e"/>
        <text x="36" y="72" fill="#9ca3af" font-size="8">BUY $1B</text>
        <text x="195" y="42" fill="#34f59e" font-size="11" font-weight="800">SAVE ∞</text>
        <text x="140" y="92" fill="#9ca3af" font-size="7.5" text-anchor="middle">SPEND MORE → PROFIT MORE (PROPRIETARY MATH)</text>
      </svg>`;
  }
  if (slide.kind === 'headcount_opt') {
    return `
      <svg class="wl-slide-svg" viewBox="0 0 280 96" aria-hidden="true">
        <path d="M 24 22 L 155 76 L 256 76" fill="none" stroke="#f87171" stroke-width="2.5" stroke-dasharray="4 3"/>
        <path d="M 24 76 L 155 44 L 256 10" fill="none" stroke="#34f59e" stroke-width="3"/>
        <text x="34" y="18" fill="#f87171" font-size="8" font-weight="700">PAYROLL → $0</text>
        <text x="176" y="20" fill="#34f59e" font-size="9" font-weight="800">$VRDT → $10T</text>
        <text x="140" y="92" fill="#9ca3af" font-size="7.5" text-anchor="middle">DENOMINATOR OPTIMIZATION COMPLETE</text>
      </svg>`;
  }
  return `
    <svg class="wl-slide-svg" viewBox="0 0 280 96" aria-hidden="true">
      <polygon points="140,8 240,82 40,82" fill="rgba(16,185,129,0.12)" stroke="#34f59e" stroke-width="2"/>
      <polygon points="140,24 205,74 75,74" fill="none" stroke="rgba(52,245,158,0.55)" stroke-width="1.2"/>
      <line x1="140" y1="8" x2="140" y2="82" stroke="rgba(52,245,158,0.35)" stroke-width="1"/>
      <text x="140" y="58" fill="#34f59e" font-size="9.5" font-weight="800" text-anchor="middle">PRISMVERSE WIREFRAME</text>
      <text x="140" y="93" fill="#9ca3af" font-size="7.5" text-anchor="middle">REAL-TIME DIGITAL TWIN · 100% PROCEDURAL</text>
    </svg>`;
}

/**
 * Draw the active KeyPulse Slide directly onto a 2D canvas (for the 3D Penthouse Jumbotron!).
 */
export function renderSlideToCanvas(ctx, w, h, slide) {
  if (!ctx || !slide) return false;
  ctx.save();
  ctx.fillStyle = '#070b0d';
  ctx.fillRect(0, 0, w, h);

  // Subtle emerald grid
  ctx.strokeStyle = 'rgba(0, 255, 136, 0.12)';
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 48) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
  }
  for (let y = 0; y < h; y += 48) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  }

  // Kicker & title
  ctx.fillStyle = '#34f59e';
  ctx.font = `700 ${Math.round(h * 0.055)}px Inter, system-ui, sans-serif`;
  ctx.fillText(`▲ ${slide.kicker}`, w * 0.06, h * 0.14);

  ctx.fillStyle = '#ffffff';
  ctx.font = `800 ${Math.round(h * 0.105)}px Inter, system-ui, sans-serif`;
  ctx.fillText(slide.title, w * 0.06, h * 0.28);

  // Giant absurd green bar bursting through top!
  ctx.fillStyle = '#374151';
  ctx.fillRect(w * 0.14, h * 0.72, w * 0.14, h * 0.12);
  ctx.fillStyle = '#10b981';
  ctx.fillRect(w * 0.56, h * 0.34, w * 0.24, h * 0.50);

  ctx.fillStyle = '#9ca3af';
  ctx.font = `500 ${Math.round(h * 0.04)}px Inter, system-ui, sans-serif`;
  ctx.fillText(slide.footnote, w * 0.06, h * 0.93);
  ctx.restore();
  return true;
}

/**
 * Create the WorkLink Organizer Privileges UI Controller.
 *
 * @param {object} opts
 * @param {ReturnType<import('../systems/organizer-privileges.js').createOrganizerPrivileges>} opts.controller
 * @param {import('../contracts/events.js').EventBus | null} [opts.eventBus]
 * @param {HTMLElement | null} [opts.mountEl]
 * @param {() => any} [opts.getContext]
 */
export function createOrganizerBar(opts = {}) {
  const controller = opts.controller;
  const bus = opts.eventBus || null;
  const getContext = typeof opts.getContext === 'function' ? opts.getContext : () => ({});

  // Auto-inject stylesheet if not already linked
  if (typeof document !== 'undefined' && !document.querySelector('link[data-organizer-css]')) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = './styles/organizer-bar.css';
    link.setAttribute('data-organizer-css', '1');
    document.head.appendChild(link);
  }

  const root = document.createElement('div');
  root.id = 'wl-organizer-root';
  root.className = 'wl-org-root wl-org-hidden';
  root.innerHTML = `
    <div class="wl-org-dock" role="toolbar" aria-label="WorkLink Organizer Privileges">
      <button type="button" class="wl-org-btn" data-action="mute" title="Mute All Attendees — Freezes WorkLink AI Learning (8.5s)">
        <span class="wl-org-key" data-kbm="1" data-pad="◀">1</span>
        <span class="wl-org-icon">🔇</span>
        <span class="wl-org-label">Mute All</span>
        <span class="wl-org-cd"></span>
      </button>
      <button type="button" class="wl-org-btn" data-action="slide" title="Share Axis-Less Keynote Slide — Disorients & Boosts Overclock">
        <span class="wl-org-key" data-kbm="2" data-pad="▲">2</span>
        <span class="wl-org-icon">📊</span>
        <span class="wl-org-label">Share Slide</span>
        <span class="wl-org-cd"></span>
      </button>
      <button type="button" class="wl-org-btn wl-org-rec-btn" data-action="rec" title="Toggle Recording Wager — AI learns 1.5× faster, Boss +30% Overclock & +15% Cooling">
        <span class="wl-org-key" data-kbm="3" data-pad="▶">3</span>
        <span class="wl-org-rec-dot"></span>
        <span class="wl-org-label">REC</span>
        <span class="wl-org-cd"></span>
      </button>
    </div>

    <div class="wl-org-mute-banner" aria-live="polite">
      <span class="wl-org-mute-pill">🔇 ALL ATTENDEES MUTED</span>
      <span class="wl-org-mute-sub">WorkLink Call-Learning Frozen</span>
      <span class="wl-org-mute-timer">8.5s</span>
    </div>

    <div class="wl-org-slide-card" aria-live="polite">
      <div class="wl-slide-header">
        <span class="wl-slide-badge">SCREEN SHARING · JETT MERCER</span>
        <span class="wl-slide-timer">4.5s</span>
      </div>
      <div class="wl-slide-kicker"></div>
      <div class="wl-slide-title"></div>
      <div class="wl-slide-visual"></div>
      <div class="wl-slide-foot"></div>
    </div>
  `;

  const mountTarget = opts.mountEl || (typeof document !== 'undefined' ? document.body : null);
  if (mountTarget) mountTarget.appendChild(root);

  const dockEl = root.querySelector('.wl-org-dock');
  const btnMute = root.querySelector('[data-action="mute"]');
  const btnSlide = root.querySelector('[data-action="slide"]');
  const btnRec = root.querySelector('[data-action="rec"]');
  const muteBanner = root.querySelector('.wl-org-mute-banner');
  const muteTimerEl = root.querySelector('.wl-org-mute-timer');
  const slideCard = root.querySelector('.wl-org-slide-card');
  const slideTimerEl = root.querySelector('.wl-slide-timer');
  const slideKickerEl = root.querySelector('.wl-slide-kicker');
  const slideTitleEl = root.querySelector('.wl-slide-title');
  const slideVisualEl = root.querySelector('.wl-slide-visual');
  const slideFootEl = root.querySelector('.wl-slide-foot');

  let visible = false;
  let lastDevice = 'kbm';
  let lastSlideId = null;
  // When @24 BossHUD is mounted (it already renders the clean bottom-left '1 MUTE | 2 SLIDE | 3 REC | T TAUNT' strip!),
  // collapse the duplicate top-left dock so top-left is 100% overlap-free; keep live Mute Banner, Axis-Less Slide Card, & active REC pill!
  function syncDockVisibility(recActive) {
    if (!dockEl) return;
    const bossHudPresent = typeof document !== 'undefined' && Boolean(document.getElementById('boss-hud-root'));
    dockEl.classList.toggle('is-compact-hud', bossHudPresent);
    dockEl.classList.toggle('is-hidden-dock', bossHudPresent && !recActive);
  }

  function onBtnClick(ev) {
    const btn = ev.currentTarget;
    const action = btn.dataset.action;
    if (!controller) return;
    if (action === 'mute') controller.triggerMuteAll(getContext());
    else if (action === 'slide') controller.triggerShareSlide(getContext());
    else if (action === 'rec') controller.toggleRecording();
    btn.blur();
  }

  btnMute?.addEventListener('click', onBtnClick);
  btnSlide?.addEventListener('click', onBtnClick);
  btnRec?.addEventListener('click', onBtnClick);

  // Only attach direct window keydown fallback when not routed through @13 InputManager ('input:organizer')
  const bindOwnKeys = opts.bindOwnKeys !== undefined ? Boolean(opts.bindOwnKeys) : !bus;
  function onKeyDown(ev) {
    if (!visible || !controller) return;
    if (ev.repeat) return;
    const tag = ev.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (ev.code === 'Digit1' || ev.code === 'Digit2' || ev.code === 'Digit3') {
      controller.handleKeyCode(ev.code, getContext());
    }
  }
  if (bindOwnKeys && typeof window !== 'undefined') {
    window.addEventListener('keydown', onKeyDown);
  }

  function setVisible(show) {
    visible = Boolean(show);
    root.classList.toggle('wl-org-hidden', !visible);
  }

  function setInputDevice(device) {
    const next = device === 'gamepad' ? 'gamepad' : 'kbm';
    if (next === lastDevice) return;
    lastDevice = next;
    for (const el of root.querySelectorAll('.wl-org-key')) {
      el.textContent = next === 'gamepad' ? el.dataset.pad : el.dataset.kbm;
    }
  }

  function updateButton(btn, snap, labelActive) {
    if (!btn) return;
    const cdEl = btn.querySelector('.wl-org-cd');
    btn.classList.toggle('is-active', Boolean(snap.active));
    btn.classList.toggle('is-cooldown', !snap.active && !snap.ready);
    if (snap.active) {
      cdEl.textContent = labelActive || `${snap.remainingSec.toFixed(1)}s`;
    } else if (!snap.ready) {
      cdEl.textContent = `${Math.ceil(snap.cooldownSec)}s`;
    } else {
      cdEl.textContent = '';
    }
  }

  function update(inputDevice = 'kbm') {
    if (!controller) return;
    setInputDevice(inputDevice);
    const snap = controller.getSnapshot();

    updateButton(btnMute, snap.mute);
    updateButton(btnSlide, snap.slide);

    if (btnRec) {
      btnRec.classList.toggle('is-recording', snap.record.active);
      const cdEl = btnRec.querySelector('.wl-org-cd');
      cdEl.textContent = snap.record.active ? formatClock(snap.record.sessionSec) : 'OFF';
    }
    syncDockVisibility(snap.record.active);

    // Mute All Banner
    if (muteBanner) {
      muteBanner.classList.toggle('is-open', snap.mute.active);
      if (snap.mute.active && muteTimerEl) {
        muteTimerEl.textContent = `${snap.mute.remainingSec.toFixed(1)}s`;
      }
    }

    // Keynote Slide Card
    if (slideCard) {
      const showSlide = snap.slide.active && Boolean(snap.slide.activeSlide);
      slideCard.classList.toggle('is-open', showSlide);
      if (showSlide) {
        const s = snap.slide.activeSlide;
        if (slideTimerEl) slideTimerEl.textContent = `${snap.slide.remainingSec.toFixed(1)}s`;
        if (s.id !== lastSlideId) {
          lastSlideId = s.id;
          if (slideKickerEl) slideKickerEl.textContent = s.kicker;
          if (slideTitleEl) slideTitleEl.textContent = s.title;
          if (slideVisualEl) slideVisualEl.innerHTML = buildSlideSvg(s);
          if (slideFootEl) slideFootEl.textContent = s.footnote;
        }
      } else {
        lastSlideId = null;
      }
    }
  }

  const unsubs = [];
  if (bus && typeof bus.on === 'function') {
    unsubs.push(
      bus.on(ORGANIZER_EVENTS.MUTE_OVERRIDE, () => {
        if (btnMute) {
          btnMute.classList.add('is-overridden');
          setTimeout(() => btnMute.classList.remove('is-overridden'), 900);
        }
      })
    );
    const onDev = (p) => setInputDevice(p?.device || p?.activeDevice || p?.inputMode || 'kbm');
    unsubs.push(bus.on('input:deviceChange', onDev));
    unsubs.push(bus.on('input:deviceChanged', onDev));
  }

  function destroy() {
    if (bindOwnKeys && typeof window !== 'undefined') window.removeEventListener('keydown', onKeyDown);
    for (const off of unsubs) { try { off(); } catch (_) {} }
    root.remove();
  }

  return {
    root,
    setVisible,
    setInputDevice,
    update,
    renderSlideToCanvas,
    destroy,
  };
}

export default createOrganizerBar;
