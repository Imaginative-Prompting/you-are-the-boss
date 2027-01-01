import { panelFrame, backKeys, upDown, leftRight } from './frame.js';

// Only the presentation preferences belong to the interface. Graphics, the
// audio mixer and haptics also have shortcuts, so read their live values.
const prefix = 'clean.halcyon.final-notice.';
function saved(key, defaultValue) {
  try {
    const item = localStorage.getItem(prefix + key);
    if (item !== null) return item === '1';
  } catch {}
  return defaultValue;
}
function store(key, value) {
  try { localStorage.setItem(prefix + key, value ? '1' : '0'); } catch {}
}

const glyphs = {
  graphics: '<path d="M4 5H36V28H4Z M15 34H25 M20 28V34 M9 16L16 10 22 17 26 13 31 20"/>',
  reduced: '<path d="M3 20Q20 -3 37 20Q20 43 3 20Z M7 34L33 6"/><circle cx="20" cy="20" r="7"/>',
  size: '<path d="M4 6H36V30H23L16 36V30H4Z M17 16A4 4 0 1 0 17 21 M29 16A4 4 0 1 0 29 21"/>',
  wide: '<path d="M3 15V7H12 M28 7H37V15 M3 25V33H12 M28 33H37V25 M3 20H37 M8 15L3 20 8 25 M32 15L37 20 32 25"/>',
  rumble: '<path d="M20 12L12 11 Q6 11 5 19L3 29Q4 35 9 31L14 27H26L31 31Q36 35 37 29L35 19Q34 11 28 11L20 12 M10 19H16 M13 16V22 M26 20H27 M29 17H30 M7 6L11 4 M33 6L29 4"/>',
  mute: '<path d="M5 15H11L21 7V33L11 25H5Z M26 14Q32 20 26 26 M31 9Q41 20 31 31"/>',
  music: '<path d="M13 29V11L32 6V24 M13 16L32 11"/><ellipse cx="8" cy="29" rx="5" ry="4"/><ellipse cx="27" cy="24" rx="5" ry="4"/>',
  fx: '<path d="M4 16V24 M10 10V30 M16 14V26 M22 5V35 M28 13V27 M34 17V23"/>',
  voice: '<rect x="14" y="4" width="12" height="20" rx="6"/><path d="M9 17V20A11 11 0 0 0 31 20V17 M20 31V36 M15 36H25"/>'
};

const graphicsHints = {
  Auto: 'Adapt resolution to keep combat smooth.',
  Quality: 'Sharpen details at a higher graphics cost.',
  Performance: 'Lower resolution for smoother combat.'
};
const toggle = yes => yes ? 'On' : 'Off';

export function settings(ctx, ui) {
  ui.style(styles);
  const state = ctx.state, audio = ctx.systems?.audio, graphics = ctx.graphics;
  let large = saved('largeCaptions', false);
  state.reduceFX = saved('reduceFX', !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  state.wideView = saved('wideView', false);
  function apply() {
    ui.root.style.setProperty('--fn-caption-scale', large ? '1.2' : '1');
    ui.root.classList.toggle('fns-reduced', state.reduceFX);
  }
  apply();

  const view = panelFrame(ui, 'Settings');
  view.root.style.display = 'none';
  view.header.innerHTML = '<div class="fns-note">Changes apply immediately.</div>';
  view.footer.innerHTML = `
    <span>${upDown} Navigate</span>
    <span>${leftRight} Adjust</span>
    <button type="button" class="fnp-back" data-back>${backKeys} Back</button>`;
  const rows = [];
  const savedLevels = {};
  function row(id, name, detail, get, change, slider = false) {
    rows.push({id,name,detail,get,change,slider});
  }
  if (graphics?.cycle) {
    row('graphics', 'Graphics', () => graphicsHints[graphics.mode],
      () => graphics.mode, direction => graphics.cycle(direction));
  }
  row('reduced', 'Reduce effects', 'Soften flashes and camera shake.',
    () => toggle(state.reduceFX), () => {
      state.reduceFX = !state.reduceFX;
      store('reduceFX', state.reduceFX);
      apply();
    });
  row('size', 'Captions', 'Choose a size for spoken dialogue.',
    () => large ? 'Large' : 'Standard', () => {
      large = !large;
      store('largeCaptions', large);
      apply();
    });
  row('wide', 'Combat view', 'Widen the view to see more attack paths.',
    () => state.wideView ? 'Wide' : 'Standard', () => {
      state.wideView = !state.wideView;
      store('wideView', state.wideView);
    });
  row('rumble', 'Vibration', () => state.rumbleSupported ?
    'Feel impacts through your controller.' : 'Requires a compatible controller.',
    () => toggle(state.rumble), () => ctx.emit('rumble', { enabled: !state.rumble }));
  if (audio?.setMuted) {
    row('mute', 'Sound', 'Press M to toggle all game audio.',
      () => toggle(!audio.muted), () => audio.setMuted(!audio.muted));
  }
  function bus(id, name, detail) {
    row(id, name, detail, () => audio.levels[id], (direction, amount) => {
      const current = audio.levels[id];
      if (current > 0) savedLevels[id] = current;
      const target = amount ?? (direction ? current + direction * 10 :
        current ? 0 : savedLevels[id] || 100);
      audio.setLevel(id, Math.max(0, Math.min(100, target)));
    }, true);
  }
  if (audio?.levels && audio.setLevel) {
    bus('music', 'Music', 'Score and musical cues.');
    bus('fx', 'Effects', 'Weapons, footsteps and combat cues.');
    bus('voice', 'Voices', 'Employee and executive dialogue.');
  }

  const chevron = '<svg width="22" height="28" viewBox="0 0 22 28" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 4L16 14 6 24"/></svg>';
  view.body.className += ' fns-list';
  view.body.innerHTML = rows.map(({id,name,slider}, i) => `
    <div class="fns-entry" data-setting="${i}" data-option="${id}">
      <svg width="37" height="37" viewBox="0 0 40 40" fill="none" stroke="currentColor"
        stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${glyphs[id]}</svg>
      <span class="fns-name">${name}</span>
      <span class="fns-desc"></span>
      <button type="button" data-dir="-1" aria-label="Previous ${name}">${chevron}</button>
      <div class="fns-control">
        ${slider ? '<div role="slider" class="fns-track" aria-valuemin="0" aria-valuemax="100"><i></i><b></b></div>' : ''}
        <span class="fns-readout"></span>
      </div>
      <button type="button" data-dir="1" aria-label="Next ${name}">${chevron}</button>
    </div>`).join('');
  const items = Array.from(view.body.children);
  let visible = false, cursor = 0, pad, muted, supportsRumble, suspended;
  let drag = null;

  function paint() {
    pad = !!state.pad;
    muted = audio?.muted;
    supportsRumble = !!state.rumbleSupported;
    suspended = audio?.ac?.state === 'suspended';
    view.header.firstChild.textContent = suspended && !muted
      ? 'Press a key or click to enable browser audio.'
      : 'Changes apply immediately.';
    view.root.classList.toggle('fnp-gamepad', pad);
    rows.forEach(({get,detail,name,slider}, i) => {
      const value = get(), item = items[i];
      item.querySelector('.fns-desc').textContent = typeof detail === 'function' ? detail() : detail;
      item.querySelector('.fns-readout').textContent = slider ? value + '%' : value;
      item.classList.toggle('selected', i === cursor);
      item.classList.toggle('fns-quiet', !!muted && slider);
      if (slider) {
        const track = item.querySelector('.fns-track');
        track.setAttribute('aria-label', name);
        track.setAttribute('aria-valuenow', value);
        track.style.setProperty('--level', value + '%');
      }
    });
  }

  function select(i) {
    if (i === cursor) return;
    cursor = i;
    ui.sound('move');
    paint();
  }
  function change(direction, amount) {
    const option = rows[cursor];
    const before = option.get();
    option.change(direction, amount);
    if (before !== option.get()) {
      paint();
      ui.sound('select');
    }
  }
  function back() {
    ui.sound('back');
    ui.open();
    update();
  }
  function nav(key) {
    update();
    if (key === 'up' || key === 'down') {
      select((cursor + (key === 'up' ? -1 : 1) + rows.length) % rows.length);
    } else if (key === 'left' || key === 'right') change(key === 'left' ? -1 : 1);
    else if (key === 'confirm') change(0);
    else if (key === 'back') back();
  }

  // Pointer capture keeps a volume drag stable even outside the little rail.
  function scrub(e) {
    const {left,width} = drag.getBoundingClientRect();
    change(0, Math.round((e.clientX - left) / width * 20) * 5);
  }
  view.body.addEventListener('pointerdown', e => {
    if (e.button !== 0 || drag) return;
    const track = e.target.closest('.fns-track');
    if (!track) return;
    select(+track.closest('[data-setting]').dataset.setting);
    drag = track;
    track.setPointerCapture(e.pointerId);
    scrub(e);
  });
  view.body.addEventListener('pointermove', e => {
    if (drag) return scrub(e);
    const item = e.target.closest('[data-setting]');
    if (item) select(+item.dataset.setting);
  });
  view.body.addEventListener('lostpointercapture', () => { drag = null; });
  view.body.addEventListener('click', e => {
    const item = e.target.closest('[data-setting]');
    if (!item || e.target.closest('.fns-track')) return;
    select(+item.dataset.setting);
    // A click on the words of a volume only picks the line. It never mutes it.
    const direction = Number(e.target.closest('[data-dir]')?.dataset.dir || 0);
    if (direction || !rows[cursor].slider) change(direction);
  });
  view.footer.querySelector('button').addEventListener('click', back);

  function update() {
    const show = ui.panel === 'settings' && !ctx.photo?.active;
    if (show !== visible) {
      visible = show;
      view.root.style.display = visible ? '' : 'none';
      drag = null;
      if (visible) { cursor = 0; paint(); }
    } else if (visible && (pad !== !!state.pad || muted !== audio?.muted ||
      supportsRumble !== !!state.rumbleSupported || suspended !== (audio?.ac?.state === 'suspended'))) paint();
  }
  return {update, nav, dispose: () => view.root.remove()};
}

const styles = `
.fns-note {height:100%;display:flex;align-items:center;justify-content:flex-end;color:#efdfc9;font:400 25px/1.2 var(--body)}
.fns-list {display:flex;flex-direction:column;justify-content:center}
.fns-entry {display:grid;grid-template-columns:67px 315px 1fr 54px 265px 54px;
  padding:0 12px 0 29px;height:77px;align-items:center;cursor:pointer;position:relative;
  box-shadow:inset 0 1px #d8ad753d;color:var(--ivory);font:500 24px/1.2 var(--body)}
.fns-entry:first-child {box-shadow:none}
.fns-entry.selected {background:linear-gradient(90deg,#d0a05b4a,#c88e4710 65%,#f6cf7d1c);
  box-shadow:inset 3px 0 var(--gold),inset 0 1px #f7d69390,inset 0 -1px #f7d69390}
.fns-entry.selected:before {content:"";position:absolute;left:-18px;top:calc(50% - 5px);width:10px;height:10px;transform:rotate(45deg);background:#ffe7ac;box-shadow:0 0 10px var(--gold)}
.fns-entry>svg {color:var(--gold)}
.fns-entry button {display:grid;place-items:center;color:#eec486;height:60px}
.fns-entry button:hover {color:white;filter:drop-shadow(0 0 4px var(--gold))}
.fns-entry button[data-dir="-1"] svg {transform:scaleX(-1)}
.fns-name {font:500 25px/1.2 var(--display)}
.fns-desc {font:400 23px/1.2 var(--body);color:#ddd3cc}
.fns-control {display:flex;justify-content:center;align-items:center;gap:12px}
.fns-track {height:50px;flex:1;position:relative;touch-action:none;cursor:ew-resize}
.fns-track::before,.fns-track i {content:"";position:absolute;left:0;top:23px;height:4px;width:100%;background:#e6c49237}
.fns-track i {width:var(--level);background:linear-gradient(to right,#bf843c,#f5d183)}
.fns-track b {position:absolute;left:var(--level);top:18px;margin-left:-7px;width:14px;height:14px;transform:rotate(45deg);background:#ffedbc;box-shadow:0 0 10px #edac516b}
.fns-track+.fns-readout {width:62px;text-align:right;font-variant-numeric:tabular-nums}
.fns-quiet .fns-control {opacity:.64}
.fns-reduced .fnf-folder {animation:none}
`;
