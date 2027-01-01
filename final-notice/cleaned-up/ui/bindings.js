import { keys, pad, rebind, restoreBindings } from '../combat/bindings.js';
import { moves } from '../attacks/moves.js';
import { moveIcon } from './attacks.js';
import { keycap, panelFrame, escapeKeys, dpad } from './frame.js';

const instructions = [
  'Press a letter or number. WASD, M and P are reserved.',
  'Press X, Y, LB, LT, RB or RT on your controller.'
];
const defaults = ['Reset keyboard', 'Reset controller'];

function action(index) {
  return `<div class="fnb-move">${moveIcon(index)}<div>
    <strong>${moves[index].name}</strong>
    <span>Hold · ${moves[index + 4].name}</span>
  </div></div>`;
}
function button(row, col) {
  return `<button type="button" data-row="${row}" data-col="${col}"></button>`;
}

export function init(ctx, ui) {
  const input = ctx.systems?.combat?.input;
  if (!input?.capture) return {};
  ctx.rebind = true;
  ui.style(styles);
  const {root, header, body, footer} = panelFrame(ui, 'Bindings');
  root.hidden = true;
  header.innerHTML = `<div class="fnb-intro">Both forms use the same buttons.<br>
    Choosing an assigned button swaps the two attacks.</div>`;
  body.innerHTML = `
    <div class="fnb-grid fnb-columns"><span>Sterling Voss</span><span>The Cloud</span>
      <span>Keyboard</span><span>Controller</span></div>
    ${[0,1,2,3].map(i => `<div class="fnb-grid fnb-row">${action(i)}${action(i+8)}
      ${button(i,0)}${button(i,1)}</div>`).join('')}
    <div class="fnb-grid fnb-bottom">
      <span role="status"></span>${button(4,0)}${button(4,1)}
    </div>`;
  const message = body.querySelector('[role=status]');
  const choices = body.querySelectorAll('button');
  // Keep the click target alive if a player changes from pad to mouse between
  // pointer-down and pointer-up. Only the keycap text should change.
  footer.innerHTML = `<span></span><span></span><span></span>
    <button class="fnb-back" type="button"></button>`;
  const [vertical, horizontal, selectHint, backButton] = footer.children;
  let active = false, listening = false, confirming = false;
  let row = 0, col = 0, lastPad, noticeTime = 0;

  function hints() {
    lastPad = !!ctx.state.pad;
    const ok = lastPad ? keycap('A', true) : keycap('Enter');
    const back = lastPad ? keycap('B', true) : escapeKeys;
    const cancel = listening || confirming;
    vertical.innerHTML = (lastPad ? keycap(dpad(true), true) : keycap('↑') + keycap('↓')) + ' Attack';
    horizontal.innerHTML = (lastPad ? keycap(dpad(false), true) : keycap('←') + keycap('→')) + ' Device';
    vertical.hidden = horizontal.hidden = selectHint.hidden = listening;
    selectHint.innerHTML = ok + (confirming ? ' Confirm reset' : ' Select');
    backButton.innerHTML = back + (cancel ? ' Cancel' : ' Back');
  }

  function notice(text = '') {
    message.textContent = text || 'Left and right click remain available for the first two attacks.';
    noticeTime = text ? 2.6 : 0;
  }
  function paint() {
    for (const el of choices) {
      const i = +el.dataset.row;
      const device = +el.dataset.col;
      const selected = i === row && device === col;
      const waiting = selected && listening;
      el.setAttribute('aria-pressed', selected);
      el.classList.toggle('fnb-listening', waiting);
      if (i === 4) el.textContent = selected && confirming ? 'Reset now?' : defaults[device];
      else if (waiting) el.textContent = device ? 'Press a button' : 'Press a key';
      else el.innerHTML = keycap(device ? pad[i] : keys[i], !!device);
      if (i < 4) {
        const source = device ? 'Controller' : 'Keyboard';
        el.setAttribute('aria-label', source + ', ' + moves[i].name + ' and ' + moves[i + 8].name + ', ' + el.textContent);
      }
    }
    hints();
  }
  function cancel() {
    input.capture();
    listening = confirming = false;
    notice();
    paint();
  }
  function select(r, c) {
    if (r === row && c === col) return;
    if (confirming) notice();
    row = r;
    col = c;
    confirming = false;
    ui.sound('move');
    paint();
  }
  function captured(controller, code) {
    if (code === 'Escape' || code === 'Backspace' || code === 1 || code === 9) {
      ui.sound('back');
      cancel();
      return;
    }
    if (!!col !== controller || !rebind(controller, row, code)) {
      notice(instructions[col]);
      return;
    }
    ui.sound('select');
    cancel();
    notice(moves[row].name + ' and ' + moves[row + 8].name + ' now use ' + (col ? pad : keys)[row] + '.');
  }

  function nav(key) {
    update(0);
    if (!active) return;
    if (key === 'back') {
      ui.sound('back');
      if (listening || confirming) cancel();
      else ui.open('controls');
    } else if (!listening) {
      if (key === 'up' || key === 'down') select((row + (key === 'up' ? 4 : 1)) % 5, col);
      else if (key === 'left' || key === 'right') select(row, 1 - col);
      else if (key === 'confirm') {
        ui.sound('select');
        if (row !== 4) {
          listening = true;
          input.capture(captured);
          notice(instructions[col]);
        } else if (!confirming) {
          confirming = true;
          notice('Restore the default ' + (col ? 'controller' : 'keyboard') + ' buttons?');
        } else {
          restoreBindings(!!col);
          confirming = false;
          notice('Defaults restored.');
        }
        paint();
      }
    }
  }
  body.addEventListener('pointermove', event => {
    const el = event.target.closest('button');
    if (el && !listening) select(+el.dataset.row, +el.dataset.col);
  });
  body.addEventListener('click', event => {
    const el = event.target.closest('button');
    if (!el || listening) return;
    select(+el.dataset.row, +el.dataset.col);
    nav('confirm');
  });
  footer.addEventListener('click', event => {
    if (event.target.closest('.fnb-back')) nav('back');
  });

  function update(dt) {
    const show = ui.panel === 'bindings';
    if (show !== active) {
      active = show;
      root.hidden = !show;
      row = 0;
      col = Number(!!ctx.state.pad);
      cancel();
    }
    if (!active) return;
    if (lastPad !== !!ctx.state.pad) hints();
    if (!listening && !confirming && noticeTime > 0 && (noticeTime -= dt) <= 0) notice();
  }
  return {
    update, nav, dispose() {
      input.capture();
      root.remove();
      delete ctx.rebind;
    }
  };
}

const styles = `
.fnb-intro {height:100%;display:flex;justify-content:center;flex-direction:column;text-align:right;
  color:#e8dac8;font:400 24px/1.38 var(--body)}
.fnb-grid {display:grid;grid-template-columns:396px 396px 234px 234px;align-items:center}
.fnb-columns {height:54px;color:var(--gold);font:600 20px/1 var(--body);letter-spacing:.16em;text-transform:uppercase}
.fnb-columns span:nth-child(n+3){text-align:center}
.fnb-row {height:113px;border-top:1px solid #dbb17b4d}
.fnb-move {display:flex;gap:19px;align-items:center}
.fnb-move strong {font:600 23px/1.2 var(--display);display:block}
.fnb-move span {color:#dfcfbe;display:block;margin-top:5px;font:400 22px/1.2 var(--body)}
.fnb-move svg {display:block;width:64px;height:64px;color:#edc78d}
.fnb-grid button {position:relative;display:flex;justify-content:center;align-items:center;justify-self:center;
  width:214px;height:82px;background:#eec99007;border:1px solid #dbb17b33;
  font:500 23px/1.25 var(--body);color:var(--ivory)}
.fnb-grid button[aria-pressed=true] {border-color:#f0c17f;
  background:linear-gradient(135deg,#9c703758,#e5b56823);box-shadow:inset 0 0 20px #efaf4e20}
.fnb-grid button[aria-pressed=true]::before,.fnb-grid button[aria-pressed=true]::after {
  content:"";position:absolute;width:9px;height:9px;background:#f9d18f;transform:rotate(45deg);
  box-shadow:0 0 12px #ffb84baa;left:-5px}
.fnb-grid button[aria-pressed=true]::after {left:auto;right:-5px}
.fnb-grid button .fnf-key {margin:0;min-width:46px;height:46px;padding:0 8px;font-size:23px}
.fnb-grid button[aria-pressed=true] .fnf-key {color:#1b1622;background:#f3ce90;box-shadow:inset 0 -4px #ab733974}
.fnb-grid button.fnb-listening {background:#ebca91;color:#1b1622}
.fnb-bottom {height:106px;border-top:1px solid #dbb17b4d}
.fnb-bottom span {grid-column:span 2;color:#e4d4bf;font:400 23px/1.25 var(--body)}
.fnb-bottom button {height:60px}
button.fnb-back {margin-left:auto}
`;
