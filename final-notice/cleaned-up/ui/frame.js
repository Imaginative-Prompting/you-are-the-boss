// Shared mat and engraved brass frame for the three executive folders.
const styled = new WeakSet();

function ornaments() {
  const corner = `
    <path d="M4 94V49L49 4H154 M13 99V53L53 13H174 M23 82V56L56 23H87" />
    <path d="M17 17L46 29 29 46Z M31 31L58 58" />
    <path d="M17 17L46 29 31 31Z M49 49L52 45 59 59 45 52Z" fill="currentColor" />
    <path d="M66 10l14 3-14 3-5-3ZM10 66l3 14 3-14-3-5Z" fill="currentColor" />`;
  return `<svg class="fnf-metal" viewBox="0 0 1400 930" fill="none" stroke="currentColor" aria-hidden="true">
    <path opacity=".4" d="M4 94V836M1396 94V836M154 4H1246M154 926H1246"/>
    <path opacity=".32" d="M13 99V831M1387 99V831M174 13H1226M174 917H1226"/>
    <g>${corner}</g><g transform="translate(1400 0) scale(-1 1)">${corner}</g>
    <g transform="translate(0 930) scale(1 -1)">${corner}</g><g transform="translate(1400 930) scale(-1 -1)">${corner}</g>
    <g opacity=".75"><path d="M70 147H1330 M70 808H1330" opacity=".56" />
    <path d="M70 147l40-2v4ZM1330 147l-40-2v4Z M70 808l40-2v4ZM1330 808l-40-2v4Z" fill="currentColor"/></g>
  </svg>`;
}

export function keycap(label, pad = false) {
  return `<span class="fnf-key${pad ? ' fnf-pad' : ''}">${label}</span>`;
}

// Escape belongs to the browser first (full screen), so every way out has a
// second key. The sign is the one people know from their phone's keyboard.
export const eraser = '<svg class="fnf-erase" role="img" aria-label="Backspace" width="25" height="17" viewBox="0 0 25 17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="M8.5 1.5H23.5V15.5H8.5L1.5 8.5Z M12.6 5.6L18.6 11.4 M18.6 5.6L12.6 11.4"/></svg>';
export const escapeKeys = keycap('Esc') + keycap(eraser);
// Both keys and the controller's button. The panel shows whichever is in use.
export const backKeys = '<span class="fnp-key">' + escapeKeys + keycap('B', true) + '</span>';
// A direction pad with the two directions in question filled in.
export const dpad = upright => '<svg role="img" aria-label="D-pad" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M8.5 1.5H15.5V8.5H22.5V15.5H15.5V22.5H8.5V15.5H1.5V8.5H8.5Z"/><path fill="currentColor" stroke="none" d="' +
  (upright ? 'M12 3L15 7.4H9Z M12 21L9 16.6H15Z' : 'M3 12L7.4 9V15Z M21 12L16.6 15V9Z') + '"/></svg>';
export const upDown = '<span class="fnp-key">' + keycap('↑') + keycap('↓') + keycap(dpad(true), true) + '</span>';
export const leftRight = '<span class="fnp-key">' + keycap('←') + keycap('→') + keycap(dpad(false), true) + '</span>';

export function panelFrame(ui, title) {
  if (!styled.has(ui)) {
    ui.style(styles);
    styled.add(ui);
  }
  const root = document.createElement('section');
  root.className = 'fnf-root';
  root.setAttribute('aria-label', title);
  root.innerHTML = `<div class="fnf-folder">
    ${ornaments()}
    <h2 class="fnf-title"></h2><div class="fnf-header"></div>
    <div class="fnf-body"></div><div class="fnf-footer"></div>
  </div>`;
  root.querySelector('.fnf-title').textContent = title;
  const header = root.querySelector('.fnf-header');
  const body = root.querySelector('.fnf-body');
  const footer = root.querySelector('.fnf-footer');
  ui.root.append(root);
  return { root, header, body, footer };
}

const styles = `
.fnf-root {
  pointer-events:auto; position:absolute; z-index:60;
  inset:calc(-1 * var(--bleed-y,0px)) calc(-1 * var(--bleed-x,0px));
  background:radial-gradient(ellipse 1280px 780px at center,#050612b8,#080b17d8 72%,#050712f8);
  color:var(--ivory); font:500 22px/1.2 var(--body);
}
.fnf-folder {
  position:absolute; left:50%; top:50%; margin:-465px -700px; width:1400px; height:930px;
  animation:fnf-unfold .23s cubic-bezier(.15,.75,.19,1) both;
  background:
    radial-gradient(ellipse 80% 75% at 87% 118%,#3a24496e,transparent),
    radial-gradient(ellipse 66% 85% at 0 -19%,#5e53684d,transparent),
    linear-gradient(120deg,#181b2c,#101523 48%,#161925);
  box-shadow:0 14px 75px #020412b0;
}
.fnf-metal {pointer-events:none; position:absolute; inset:0; width:100%; height:100%; color:#d9ac6f}
.fnf-title {position:absolute; left:70px; top:43px; margin:0; font:500 68px/1.36 var(--display);
  color:var(--ivory); text-transform:uppercase; letter-spacing:.08em}
.fnf-header {position:absolute; top:19px; right:70px; width:760px; height:132px}
.fnf-body {position:absolute; top:170px; left:70px; width:1260px; height:620px}
.fnf-footer {position:absolute; left:70px; top:818px; width:1260px; height:80px;
  display:flex; align-items:center; gap:50px; color:#e0d6cc; font:500 22px/1.2 var(--body)}
.fnf-key {display:inline-flex; box-sizing:border-box; justify-content:center; align-items:center;
  height:34px; padding:0 9px; min-width:34px; margin-right:5px; vertical-align:middle;
  color:var(--ivory); background:#f7e7b70a; border:1px solid #ffe9bcab; border-radius:5px;
  box-shadow:inset 0 -3px 0 #ffe9bc2c; font:600 18px/1 var(--body); text-transform:uppercase;
  letter-spacing:.06em}
.fnf-key.fnf-pad {border-radius:24px; font-size:21px; padding:0 6px; letter-spacing:0}
.fnf-footer :is(.fnp-back,.fncr-return,.fnb-back,[data-control=back]) {padding:9px 18px 9px 11px;
  border:1px solid #dfbe875c; background:#0c101ccf; color:var(--ivory); transition:background-color .15s,border-color .15s}
.fnf-footer :is(.fnp-back,.fncr-return,.fnb-back,[data-control=back]):hover {background:#dba85c33; border-color:#ffecc8}
@keyframes fnf-unfold {0% {opacity:0; transform:translateY(8px)} 100% {opacity:1; transform:none}}
@media (prefers-reduced-motion:reduce) {.fnf-folder {animation:none}}
`;
