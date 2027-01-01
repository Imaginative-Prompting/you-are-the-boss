import { moves } from '../attacks/moves.js';
import { moveIcon } from '../ui/attacks.js';
import { emblemPath } from '../arena/emblem.js';
import { eraser } from '../ui/frame.js';

// A shared presentation inside the call. Its rows follow the same five
// observations as the staff's pattern recognition, including missed casts.
const tips = [
  'Pip rolls early. Hold a slam to catch her landing.',
  'Dex loves a follow-up. Spin twice when he gets close.',
  'Iris commits to long thrusts. Catch her with a grab.',
  'Omar likes open space. Cut off his retreat with a volley.',
  'Vera delays her swing. Tap an attack to interrupt it.',
  'Cal can block a blow. Grab him through his guard.',
  'Mae circles behind you. Catch her with a quick sweep.',
  'Noel watches your timing. Hold two attacks, then tap one.'
];
const cloudTips = [
  'Pip rolls early. Catch her landing with Asset Split.',
  'Dex loves a follow-up. Stop him with Halo Effect.',
  'Iris lunges. Stop her with Halo Effect.',
  'Omar backs away. Line up Light Audit as he runs.',
  tips[4],
  'Cal can block a blow. Pull him in with Data Mining.',
  'Mae circles behind you. Catch her with Asset Split.',
  tips[7]
];

const styles = `
.fncall-deck {
  position:absolute; inset:0; overflow:hidden; color:#18223a; text-align:left;
  background:linear-gradient(115deg,#fff4dc 0%,#fff9eb 65%,#efd5ae 120%);
  font-variant-numeric:tabular-nums; line-height:1.25;
}
.fncall-deck[hidden]{display:none}
.fncall-deck *{box-sizing:border-box}
.fncall-deck .fr-rules {
  position:absolute; inset:0; mix-blend-mode:multiply; pointer-events:none;
  background:repeating-radial-gradient(ellipse at 100% 0%,transparent 0 19px,#b68c531e 20px 21px,transparent 22px 25px);
  mask-image:linear-gradient(35deg,transparent 56%,black 86%);
}
.fncall-deck .fr-content {position:relative; margin:34px 46px 0}
.fncall-deck .fr-brand {
  display:flex; align-items:center; gap:13px; font-size:13px; font-weight:650;
  text-transform:uppercase; letter-spacing:.15em; color:#66364b;
}
.fncall-deck .fr-brand > i {display:block; height:1px; flex:1; background:#b7805890}
.fncall-deck .fr-brand > b {letter-spacing:.32em}
.fncall-deck .fr-head {display:flex; align-items:baseline; gap:20px; margin:9px 0 23px}
.fncall-deck .fr-title {font-size:44px; font-weight:720; letter-spacing:-.038em}
.fncall-deck .fr-current {font-size:17px; margin-left:auto}
.fncall-deck .fr-body {display:grid; grid-template-columns:598px 372px; gap:48px}
.fncall-deck .fr-video {
  position:relative; display:flex; width:372px; height:209px; background:#242132; align-items:center;
  justify-content:center; border-radius:4px; overflow:hidden; color:#fff0d9;
}
.fncall-deck .fr-video canvas {display:block; position:absolute; inset:0; width:100%; height:100%}
.fncall-deck .fr-video i {position:absolute; top:10px; left:10px; font-style:normal; letter-spacing:.09em;
  font-size:11px; font-weight:640; background:#171721c7; border-radius:3px; padding:5px 8px}
.fncall-deck .fr-diagnosis {margin-top:16px; font-size:19px; line-height:1.28; font-weight:550}
.fncall-deck .fr-diagnosis small {display:block; font-size:13px; font-weight:700; letter-spacing:.14em;
  text-transform:uppercase; color:#75394f; margin-bottom:7px}
.fncall-deck .fr-tip {margin-top:8px; font-size:17px; line-height:1.3}
.fncall-deck .fr-rows {width:100%;border-collapse:collapse;table-layout:fixed}
.fncall-deck .fr-rows th {font-weight:650; font-size:15px; padding:0 0 11px; color:#67334f}
.fncall-deck .fr-rows th:first-child {width:40%}
.fncall-deck .fr-rows th:nth-child(2) {width:21%}
.fncall-deck .fr-rows th:nth-child(3) {width:19%}
.fncall-deck .fr-rows :is(th,td):last-child {text-align:right}
.fncall-deck .fr-rows td {height:56px; border-top:1px solid #c9ab84a8; font-size:17px; padding:0}
.fncall-deck .fr-rows td:first-child {font-weight:650}
.fncall-deck .fr-rows td > div {display:flex;align-items:center;gap:10px}
.fncall-deck .fr-rows svg {width:32px;height:32px;color:#643051;flex:none}
.fncall-deck .fr-rows .fr-hit {color:#236054;font-weight:640}
.fncall-deck .fr-note {border-top:1px solid #bd9874;margin-top:8px;padding-top:13px;
  color:#584955;font-size:15px;line-height:1.43}
.fncall-deck .fr-empty {padding:34px 0 20px;font-size:24px;font-weight:670;line-height:1.27}
.fncall-deck .fr-empty span {display:block;max-width:530px;font-weight:400;font-size:19px;line-height:1.43;margin-top:12px}
.fncall-deck .fr-controls {
  position:absolute; bottom:0; left:0; right:0; height:64px; padding:0 24px;
  display:flex; align-items:center; gap:10px;
  font-size:15px; color:#e7e6e6; background:#242424;
}
.fncall-deck .fr-controls button {
  font:inherit; display:inline-flex; gap:10px; align-items:center; padding:8px 13px;
  background:#393939; color:white; border-radius:5px; border:1px solid #575757;
  pointer-events:auto; cursor:pointer;
}
.fncall-deck .fr-controls button:hover {background:#49494a}
.fncall-deck button.fr-back {margin-left:auto; background:#6466ae; border-color:#9292cb}
.fncall-deck button.fr-back:hover {background:#7276c1}
.fncall-deck kbd {font:inherit;font-weight:650}
.fncall-deck kbd.fr-second:not([hidden]) {display:inline-flex;margin-left:-2px;opacity:.85}
.fncall-deck .fr-controls button:active {transform:translateY(1px)}
`;

const brand = '<svg width="47" height="28" viewBox="0 0 100 60" fill="currentColor"><path d="' + emblemPath + '"/></svg>';
const reasons = {range:'Missed', roll:'Dodged', block:'Parried'};

export function makeRecap(ctx, el, call, {chat, tiles}) {
  const s = ctx.state;
  const results = new WeakMap();
  // Record the first contact and aggregate subsequent pulses until another
  // move enters the history. Old records expire with their observations.
  function record(data) {
    if (data.target !== 'enemy') return;
    const last = s.plan?.history?.at(-1);
    if (!last || data.move?.id !== last.id) return;
    const result = results.get(last) || { damage:0, reversed:s.read?.reversed };
    if (data.lethal) result.lethal = true;
    result.damage += data.damage || 0;
    if (data.reason && (data.reason !== 'range' || !result.reason)) result.reason = data.reason;
    results.set(last, result);
  }
  const offHit = ctx.on('hit',record);
  const offMiss = ctx.on('miss',record);
  const root = document.createElement('section');
  root.className = 'fncall-deck';
  root.setAttribute('aria-label','Meeting recap');
  root.hidden = true;
  el.append(root);
  let device, replayAvailable, entered = false;
  function historyTable(history) {
    if (!history.length) return `
      <div class="fr-empty">No attacks recorded yet.
        <span>Everyone on the call can see your attacks. They remember the last five, even if the target dodged.</span>
        <span>Try the same move twice, then switch to a different attack to catch their response.</span>
      </div>`;
    const rows = history.slice().reverse().map(item => {
      const actor = s.roster[item.index] || s.roster[s.index];
      const move = moves[item.id];
      const hit = results.get(item);
      const outcome = hit?.lethal ? 'Dismissed' : hit?.damage ? Math.round(hit.damage) + ' damage'
        : reasons[hit?.reason] || 'Recorded';
      return `<tr><td><div>${moveIcon(item.id)}${move.name}</div></td>
        <td>${actor.name.split(' ')[0]}</td><td>${item.distance.toFixed(1)} m</td>
        <td class="${hit?.damage?'fr-hit':''}">${outcome}</td></tr>`;
    }).join('');
    return `<table class="fr-rows"><thead><tr><th>Recent attacks</th><th>Target</th>
      <th>Distance</th><th>Result</th></tr></thead><tbody>${rows}</tbody></table>`;
  }
  function render() {
    const history = s.plan?.history || [];
    const person = s.roster[s.index];
    const bait = history.findLast(item => {
      const hit = results.get(item);
      return hit?.reversed && hit.damage > 0;
    });
    let note = history.length ? 'The team remembers your last five attacks. Newest first.' :
      'This review is visible to everyone you fired.';
    if (bait) note = moves[bait.id].name + ' broke the pattern and caught ' +
      s.roster[bait.index].name.split(' ')[0] + ' by surprise.';
    const guess = s.read?.line;
    const tip = s.read?.tip || (s.phase === 2 ? cloudTips : tips)[person.id];
    device = s.pad;
    replayAvailable = !!ctx.replay?.available;
    root.innerHTML = `<style>${styles}</style><div class="fr-rules"></div>
      <div class="fr-content">
        <div class="fr-brand">${brand}<b>Halcyon</b><i></i>People Operations</div>
        <div class="fr-head"><div class="fr-title">Performance review</div>
          <div class="fr-current"><b>${person.name}</b> &nbsp; · &nbsp; ${person.job} &nbsp; · &nbsp; ${person.variant?.name || 'Regular hours'}</div>
        </div>
        <div class="fr-body">
          <div>${historyTable(history)}
            <div class="fr-note">${note}</div>
          </div>
          <div>
            <div class="fr-video">${call.clip ? '' : brand + ' &nbsp; Waiting for footage'}</div>
            <div class="fr-diagnosis"><small>What the team expects</small>
              ${guess ? '“' + guess + '”' : 'No clear pattern yet.'}</div>
            <div class="fr-tip">${tip}</div>
          </div>
        </div>
      </div>
      <div class="fr-controls">
        <button data-action="up" aria-label="Earlier messages"><kbd>↑</kbd></button>
        <button data-action="down" aria-label="Later messages"><kbd>↓</kbd></button>
        Scroll chat
        <button style="margin-left:24px" data-action="left" aria-label="Previous person"><kbd>←</kbd></button>
        <button data-action="right" aria-label="Next person"><kbd>→</kbd></button>
        People
        ${replayAvailable ? `<button style="margin-left:24px" data-action="replay">
          <kbd>${device ? 'A' : 'Enter'}</kbd> Tactical replay</button>` : ''}
        <button class="fr-back" data-action="back"><kbd>${device ? 'B' : 'Esc'}</kbd><kbd class="fr-second"${device ? ' hidden' : ''}>${eraser}</kbd> Back to pause</button>
      </div>`;
    if (call.clip) {
      const movie = root.querySelector('.fr-video');
      const badge = document.createElement('i');
      badge.textContent = 'REPLAY';
      movie.append(call.clip, badge);
    }
  }

  function nav(key) {
    if (s.mode !== 'pause' || ctx.systems.ui?.panel !== 'meeting') return;
    if (tiles.nav?.(key)) return;
    if (key === 'up' || key === 'down') {
      chat.scroll(key === 'up' ? -1 : 1);
      ctx.emit('ui', {action:'move'});
    } else if ((key === 'confirm' || key === 'replay') && ctx.replay?.available) {
      ctx.systems.ui.open('replay');
      ctx.emit('ui', {action:'select'});
    } else if (key === 'back') leave();
  }
  function leave() {
    ctx.systems.ui.open();
    ctx.emit('ui', {action:'back'});
  }
  root.addEventListener('click', event => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;
    // A click on Back means the recap, even while a contact card is open.
    if (button.dataset.action === 'back') leave();
    else nav(button.dataset.action);
  });
  return {
    nav, leave,
    update() {
      if (call.recap) {
        if (!entered || replayAvailable !== !!ctx.replay?.available) {
          render();
          root.hidden = false;
        } else if (device !== s.pad) {
          // A mouse press can switch devices before the release event.
          // Keep the original click target, only change its key hint.
          device = s.pad;
          root.querySelector('.fr-back kbd').textContent = device ? 'B' : 'Esc';
          root.querySelector('.fr-second').hidden = !!device;
          const hint = root.querySelector('[data-action="replay"] kbd');
          if (hint) hint.textContent = device ? 'A' : 'Enter';
        }
      } else if (entered) {
        root.hidden = true;
        root.replaceChildren();
      }
      entered = call.recap;
    },
    dispose() { offHit(); offMiss(); root.remove(); }
  };
}
