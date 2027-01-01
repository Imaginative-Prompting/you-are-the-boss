import { drawAvatar } from '../meeting/portraits.js';
import { guide } from './attacks.js';
import { panelFrame, keycap, backKeys, upDown, leftRight } from './frame.js';
import { settings } from './settings.js';

const forms = ['Sterling Voss', 'The Cloud'];
const numbers = ['I', 'II'];
const twoDigits = n => String(n).padStart(2, '0');
const tenure = n => n < 1 ? `${Math.round(n * 12)} mo` : `${n} yr`;

// Each phase is represented by a brass stamp. Mirror a single engraving to
// keep the two sides, casters and six wings perfectly balanced.
function seal(phase) {
  const seraph = phase === 2;
  const wings = `<path d="M-11 -17L-43 -62 -81 -83 -58 -48 -29 -19Z
    M-34 -17L-63 -45 -78 -52 -64 -31 -50 -20Z M-47 -26L-17 -15 -36 -38Z"
    fill-rule="evenodd" />
    <path d="M-19 -11L-62 -16 -106 -5 -69 1 -29 0Z
      M-30 4L-86 3 -68 11 -39 12Z M-46 16L-69 15 -59 20Z" />
    <path d="M-18 5L-83 40 -49 37 -25 25Z M-22 28L-63 47 -74 64 -32 44Z
      M-25 37L-53 62 -54 75 -30 54Z" />`;
  const throne = `<path d="M-2 -65L-25 -61 -40 -51 -47 -36 -43 -5 -38 -6 -40 -35 -35 -46 -24 -56 -2 -60Z
    M-5 -53L-22 -50 -33 -37 -31 -9 -23 -10 -23 -36 -16 -45Z
    M-35 -5L-59 -2 -59 7 -31 6Z M-54 11L-50 30 -39 33 -40 12Z
    M-36 17L-32 8 -19 6 -5 12 -5 31 -31 29Z
    M-1 36L-32 34 -25 41 -6 44 -6 52 -39 58 -43 64 -8 60 -2 66Z"/>
    <circle cx="-36" cy="71" r="6" />
    <path d="M-60 -35L-56 -25 -47 -22 -56 -19 -60 -7 -63 -19 -73 -22 -63 -25Z"/>
    <path opacity=".6" d="M-34 -45L-6 -56 -19 -45 -20 -27 -26 -22Z M-28 1L-26 -17 -6 -32 -3 -14 -8 6Z" />`;
  const half = seraph ? wings : throne;
  return `<svg class="fnp-seal" viewBox="-112 -94 224 188" fill="currentColor" aria-hidden="true">
    <g fill="none" stroke="currentColor" opacity=".38">
      <circle r="82"/><circle r="86" stroke-dasharray="1 6.5"/>
      <path d="M-87 0L0 -87 87 0 0 87Z"/>
    </g>
    <g>${half}</g><g transform="scale(-1 1)">${half}</g>
    ${seraph ? `<ellipse cy="-51" rx="28" ry="7" fill="none" stroke="currentColor" stroke-width="4"/>
      <path d="M0 -40L10 -23 0 -13 -10 -23Z M0 -9L15 -3 10 29 0 65 -10 29 -15 -3Z" />
      <path d="M0 -4L6 9 0 19 -6 9Z" fill="var(--ink)"/> `
      : `<path d="M-15 -30L-21 -39 -9 -47 13 -47 22 -42 15 -30Z M-15 -26H15V-20L8 -16H-8L-15 -20Z
      M-7 -12H7L2 -3 5 5 0 10 -5 5 -2 -3Z M-20 36H20L3 55H-3Z" /><circle cy="68" r="8" />`}
  </svg>`;
}

const descriptions = [
  'Wheel in close. Hold an attack to catch an early dodge.',
  'Glide across the arena and unleash eight new attacks.'
];

function phaseButtons(large) {
  return forms.map((name, i) => `<button type="button" class="fnp-phase" data-phase="${i + 1}">
    ${large ? seal(i + 1) : ''}
    <small>Phase ${numbers[i]}</small><strong>${name}</strong>
  </button>`).join('');
}

function buildPractice(ui, roster) {
  const view = panelFrame(ui, 'Practice');
  view.header.innerHTML = `<div class="fnp-infinite">
    <svg width="50" height="30" viewBox="0 0 50 30" aria-hidden="true"><path d="M25 15C13 -3 2 3 2 15S13 33 25 15S48 -3 48 15S37 33 25 15Z" fill="none" stroke="currentColor" stroke-width="3"/></svg>
    You can’t die. Beat them and the duel starts again.
  </div>`;
  view.body.innerHTML = `<div class="fnp-roster">
    <div class="fnp-columns fnp-label"><span>Opponent</span><span>Role</span><span>Tenure</span></div>
    ${roster.map(({name, job, years, color}, i) => `<button type="button" class="fnp-peer" data-index="${i}" style="--staff:${color}">
      <span>${twoDigits(i+1)}</span><canvas width="180" height="180"></canvas>
      <strong>${name}</strong><span>${job}</span><span>${tenure(years)}</span>
    </button>`).join('')}
    </div>
    <div class="fnp-config"><div class="fnp-label">Starting form</div>
      <div class="fnp-forms">${phaseButtons(true)}</div>
      <div class="fnp-desc"></div>
      <button type="button" class="fn-option selected fnp-start" data-begin>Start practice</button>
    </div>`;
  view.body.querySelectorAll('canvas').forEach((c, i) => drawAvatar(c.getContext('2d'), roster[i].id, 'transparent'));
  return view;
}

function buildControls(ui) {
  const view = panelFrame(ui, 'Controls');
  view.header.innerHTML = `<div class="fnp-switch">${phaseButtons(false)}</div>`;
  return view;
}

function buttonKey(key, pad) {
  return `<span class="fnp-key">${keycap(key)}${keycap(pad, true)}</span>`;
}

function hints(view, training, rebind) {
  view.footer.innerHTML = `
    ${training ? `<span>${upDown} Opponent</span>` : ''}
    <span>${leftRight} Phase</span>
    ${training ? `<button type="button" data-begin>${buttonKey('Enter','A')} Start practice</button>` : ''}
    ${!training && rebind ? `<button type="button" data-rebind>${buttonKey('R','Y')} Rebind</button>` : ''}
    <button type="button" class="fnp-back" data-back>${backKeys} Back</button>`;
}

export function init(ctx, ui) {
  ui.style(styles);
  const s = ctx.state;
  const preferences = settings(ctx, ui);
  const pause = document.createElement('section');
  pause.className = 'fnp-pause';
  pause.setAttribute('aria-label', 'Paused');
  ui.root.append(pause);
  const views = { pause: { root: pause } };
  let active = '', phase = 1, index = 0, cursor = 0, confirming = false;
  let lastPad, list = [], mode, practicePhase = 1, rebound = false;
  pause.style.display = 'none';

  function build(name) {
    if (views[name]) return views[name];
    const training = name === 'practice';
    const view = training ? buildPractice(ui, s.roster) : buildControls(ui);
    view.root.addEventListener('click', ev => {
      if (active !== name) return;
      const button = ev.target.closest('button');
      if (!button) return;
      if (button.hasAttribute('data-back')) nav('back');
      else if (button.hasAttribute('data-begin')) nav('confirm');
      else if (button.hasAttribute('data-rebind')) nav('rebind');
      else if (button.dataset.phase) chooseForm(+button.dataset.phase);
      else if (button.dataset.index != null) chooseEmployee(+button.dataset.index);
    });
    return views[name] = view;
  }

  function chooseForm(value) {
    if (value === phase) return;
    phase = value;
    if (active === 'practice') practicePhase = phase;
    ui.sound('move');
    paintSelection();
  }

  function chooseEmployee(value) {
    if (value === index) return;
    index = value;
    ui.sound('move');
    paintSelection();
  }

  function paintSelection() {
    const view = views[active];
    view.root.querySelectorAll('[data-phase]').forEach(el =>
      el.setAttribute('aria-pressed', +el.dataset.phase === phase));
    if (active === 'controls') {
      view.body.replaceChildren(guide(phase));
    } else {
      view.body.querySelectorAll('[data-index]').forEach(el =>
        el.setAttribute('aria-pressed', +el.dataset.index === index));
      view.body.querySelector('.fnp-desc').textContent = descriptions[phase-1];
    }
  }

  function renderPause() {
    const player = forms[s.phase - 1];
    const opponent = s.roster[s.index];
    list = confirming ? [['Cancel', 'cancel'], ['End run', 'exit']] : [
      ['Resume', 'resume'], ['Controls', 'controls']
    ];
    if (!confirming) {
      if (s.practice) list.push(['Change duel', 'practice']);
      if (ctx.systems?.meeting?.nav) list.push(['Meeting recap', 'meeting']);
      if (ctx.photo?.open) list.push(['Photo mode', 'photo']);
      list.push(['Settings', 'settings']);
      list.push(['Return to title', s.practice ? 'exit' : 'ask']);
    }
    cursor = Math.min(cursor, list.length - 1);
    const overline = s.practice ? 'Practice' : `Duel ${twoDigits(s.index + 1)} / ${twoDigits(s.roster.length)}`;
    pause.innerHTML = `<div class="fnp-pause-menu">
      <div class="fnp-label">${overline}</div>
      <h2>${confirming ? 'End this run?' : 'Paused'}</h2>
      <p>${confirming ? 'Your next run will begin with the first employee.' : `${player} <b>vs</b> ${opponent.name}`}</p>
      ${list.map(([label], i) => `<button type="button" data-pick="${i}" class="fn-option${i === cursor ? ' selected' : ''}">${label}</button>`).join('')}
      <div class="fnp-hints">
        <span>${upDown} Navigate</span>
        <span>${buttonKey('Enter','A')} Select</span>
        <button type="button" data-back>${backKeys} ${confirming ? 'Back' : 'Resume'}</button>
      </div>
    </div>`;
  }

  function pointAt(value) {
    if (value === cursor) return;
    cursor = value;
    ui.sound('move');
    pause.querySelectorAll('[data-pick]').forEach(el =>
      el.classList.toggle('selected', +el.dataset.pick === cursor));
  }

  pause.addEventListener('pointermove', ev => {
    const el = ev.target.closest('[data-pick]');
    if (el && active === 'pause') pointAt(+el.dataset.pick);
  });
  pause.addEventListener('click', ev => {
    if (active !== 'pause') return;
    const el = ev.target.closest('button');
    if (!el) return;
    if (el.hasAttribute('data-back')) return nav('back');
    cursor = +el.dataset.pick;
    nav('confirm');
  });

  function act(value) {
    ui.sound(value === 'cancel' || value === 'resume' ? 'back' : 'select');
    switch (value) {
      case 'resume': ctx.action('resume'); break;
      case 'controls':
      case 'settings':
      case 'meeting':
      case 'practice': ui.open(value); break;
      case 'photo': ctx.photo.open(); break;
      case 'ask':
      case 'cancel':
        confirming = value === 'ask';
        // Cancel goes back to the line it came from, the last one.
        cursor = confirming ? 0 : Infinity;
        renderPause();
        break;
      case 'exit': ctx.action('menu'); break;
    }
  }

  // Keep event handling synchronous even when several navigation events are
  // delivered during a single animation frame or the active controller changes.
  function update() {
    preferences.update();
    if (mode !== s.mode) {
      mode = s.mode;
      confirming = false;
      cursor = 0;
      rebound = false;
    }
    const next = ctx.photo?.active ? '' :
      ui.panel === 'controls' || ui.panel === 'practice' ? ui.panel :
      mode === 'pause' && !ui.panel ? 'pause' : '';
    if (active !== next) {
      if (active) views[active].root.style.display = 'none';
      active = next;
      if (!next) return;
      const view = build(next);
      view.root.style.display = '';
      if (next === 'pause') {
        renderPause();
      } else {
        if (next === 'controls' && !rebound) phase = s.phase || 1;
        if (next === 'practice') phase = mode === 'pause' ? s.phase : practicePhase;
        rebound = false;
        if (next === 'practice' && mode === 'pause') index = s.index;
        paintSelection();
        hints(view, next === 'practice', ctx.rebind);
      }
      lastPad = undefined;
    }
    if (active && lastPad !== !!s.pad) {
      views[active].root.classList.toggle('fnp-gamepad', !!s.pad);
      lastPad = !!s.pad;
    }
  }

  function nav(key) {
    update();
    if (ui.panel === 'settings') return preferences.nav(key);
    const vertical = key === 'up' ? -1 : key === 'down' ? 1 : 0;
    const horizontal = key === 'left' || key === 'right';
    if (active === 'pause') {
      if (vertical) pointAt((cursor + vertical + list.length) % list.length);
      else if (key === 'back') act(confirming ? 'cancel' : 'resume');
      else if (key === 'confirm') act(list[cursor][1]);
    } else if (active === 'practice' || active === 'controls') {
      if (key === 'rebind' && active === 'controls' && ctx.rebind) {
        ui.sound('select');
        rebound = true;
        ui.open('bindings');
      } else if (horizontal) chooseForm(3 - phase);
      else if (key === 'back' || (key === 'confirm' && active === 'controls')) {
        ui.sound('back');
        ui.open();
      } else if (vertical && active === 'practice') {
        chooseEmployee((index + vertical + s.roster.length) % s.roster.length);
      } else if (key === 'confirm') {
        ui.sound('select');
        ui.open();
        ctx.action('practice', { phase, index, run: s.run });
      }
    }
    update();
  }

  function dispose() {
    preferences.dispose();
    for (const view of Object.values(views)) view.root.remove();
  }
  return { update, nav, dispose };
}

const styles = `
.fnp-key>.fnf-pad,.fnp-gamepad .fnp-key>.fnf-key:not(.fnf-pad) {display:none}
.fnp-gamepad .fnp-key>.fnf-pad {display:inline-flex}
.fnp-label,.fnp-phase small {font:600 19px/1.2 var(--body);letter-spacing:.18em;color:var(--gold);text-transform:uppercase}
.fnp-infinite {height:100%;display:flex;align-items:center;justify-content:flex-end;gap:20px;font:400 26px/1.2 var(--body);color:#f2e6d8}
.fnp-infinite svg {color:var(--gold)}
.fnp-roster,.fnp-config {position:absolute;top:0;height:620px}
.fnp-roster {width:638px}
.fnp-columns,.fnp-peer {display:grid;grid-template-columns:48px 88px 230px 150px 102px;align-items:center;text-align:left;padding:0 10px}
.fnp-columns {height:44px}
.fnp-columns span:first-child {grid-column:span 3;padding-left:10px}
.fnp-columns span:last-child,.fnp-peer span:last-child {text-align:right;padding-right:9px}
.fnp-peer {position:relative;width:100%;height:72px;color:#e6dccc;
  box-shadow:inset 0 1px #d8ad753d;transition:background-color .15s}
.fnp-peer:hover {background-color:#f2d7bc11}
.fnp-peer[aria-pressed=true] {background:linear-gradient(100deg,#c99f5680,#e2ac5238 42%,#ecc67c0f);
  box-shadow:inset 3px 0 var(--gold),inset 0 1px #f7d693bd,inset 0 -1px #f7d693bd;color:var(--ivory)}
.fnp-peer[aria-pressed=true]::after {content:"";position:absolute;width:10px;height:10px;left:-18px;top:31px;
  background:var(--ivory);transform:rotate(45deg);box-shadow:0 0 11px var(--gold)}
.fnp-peer span:first-child {font-variant-numeric:tabular-nums;text-align:center;color:#c9b697;font-size:20px}
.fnp-peer canvas {width:62px;height:62px;background:radial-gradient(ellipse at 50% 85%,var(--staff),transparent 75%);border-radius:50%}
.fnp-peer strong {font:500 25px/1.15 var(--display);color:var(--ivory)}
.fnp-config {right:0;width:552px;text-align:center}
.fnp-config::before {content:"";position:absolute;left:-43px;top:0;width:1px;height:100%;background:linear-gradient(transparent,#d9aa6a88 16%,#d9aa6a88 84%,transparent)}
.fnp-config>.fnp-label {height:44px;display:flex;align-items:center;justify-content:center}
.fnp-forms,.fnp-switch {display:flex;gap:16px;justify-content:flex-end}
.fnp-forms {margin-top:13px}
.fnp-switch {align-items:center;height:100%}
.fnp-phase {display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;width:268px;height:311px;
  border:1px solid #dbb47652;color:#cfc5ba;position:relative;
  background:linear-gradient(#d2b78a08,#d2b78a12);transition:color .18s,background-color .18s,border-color .18s}
.fnp-phase small {font-size:17px;letter-spacing:.2em;color:inherit}
.fnp-phase strong {font:500 24px/1.2 var(--display)}
.fnp-seal {color:#b8abb3;width:216px;margin-bottom:13px;opacity:.68;transition:color .2s,opacity .2s}
.fnp-phase:hover {background-color:#f1d49715}
.fnp-phase[aria-pressed=true] {border-color:#efc47c;color:var(--ivory);
  background:radial-gradient(ellipse at 50% 24%,#e79a3d27,transparent 75%),linear-gradient(180deg,#f3c89c05,#b47b3738);
  box-shadow:inset 0 0 0 4px #1f1b26,inset 0 0 0 5px #f0bc6654}
.fnp-phase[aria-pressed=true]::after {content:"";position:absolute;bottom:-5px;left:calc(50% - 5px);width:10px;height:10px;
  transform:rotate(45deg);background:#f8cf8d;box-shadow:0 0 12px #f8cc83}
.fnp-phase[aria-pressed=true] .fnp-seal {color:#f8cf8d;opacity:1;filter:drop-shadow(0 2px 14px #f5a64845)}
.fnp-switch .fnp-phase {height:82px;gap:3px}
.fnp-desc {padding:0 35px;height:138px;display:flex;align-items:center;justify-content:center;text-wrap:balance;font:400 26px/1.3 var(--body);color:#ece1d2}
button.fnp-start.fn-option {width:552px;height:82px;font-size:29px;--fn-option-inset:55px}
button.fnp-back {margin-left:auto}
.fnf-footer button,.fnp-hints button {padding:8px 0;color:var(--ivory)}
.fnf-footer button:hover,.fnp-hints button:hover {color:var(--gold)}
.fnp-pause {position:absolute;inset:calc(-1 * var(--bleed-y,0px)) calc(-1 * var(--bleed-x,0px));pointer-events:auto;display:grid;place-items:center;z-index:55;
  background:radial-gradient(ellipse 1030px 830px at center,#060915f7 4%,#080911df 36%,#10122493 66%,#080a1399);
  font:500 22px/1.2 var(--body);color:var(--ivory)}
.fnp-pause-menu {width:900px;text-align:center;display:flex;flex-direction:column;align-items:center}
.fnp-pause-menu h2 {font:500 76px/1.3 var(--display);letter-spacing:.1em;text-indent:.1em;margin:5px 0 0;text-transform:uppercase}
.fnp-pause-menu p {font:400 27px/1.2 var(--body);margin:3px 0 40px;color:#eee0cc}
.fnp-pause-menu b {font:500 21px/1 var(--display);margin:0 10px;color:var(--gold)}
.fnp-pause button.fn-option {width:680px;height:72px;font-size:29px}
.fnp-hints {display:flex;align-items:center;justify-content:center;gap:40px;margin-top:38px;font:500 21px/1.2 var(--body)}
`;
