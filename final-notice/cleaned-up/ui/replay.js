import { record } from './record.js';
import { mapRenderer } from './map.js';
import { panelFrame, keycap, escapeKeys } from './frame.js';

const styles = `
.fnr {font-variant-numeric:tabular-nums}
.fnr .fnf-title {font-size:55px;top:54px}
.fnr .fnf-header {width:600px}
.fnr-head {display:flex;height:100%;align-items:center;justify-content:flex-end;gap:18px}
.fnr-head b {font:500 27px/1 var(--display);letter-spacing:.04em}
.fnr-head span,.fnr-label {font:600 18px/1.1 var(--body);letter-spacing:.14em;color:#e8c58f;text-transform:uppercase}
.fnr-map {position:absolute;left:0;top:9px;width:602px;height:602px}
.fnr-desk {position:absolute;right:0;top:6px;width:610px;height:606px}
.fnr-row {display:flex;align-items:center;gap:15px;padding:10px 0}
.fnr-row b {font:600 23px/1 var(--display);color:var(--mark);width:226px}
.fnr-row i {background:#080b16;box-shadow:inset 0 0 0 1px #ffffff24;flex:1;height:10px}
.fnr-row i::before {content:'';display:block;width:var(--hp);background:var(--mark);height:100%}
.fnr-row span {font-size:21px;color:var(--mark);min-width:68px;text-align:right}
.fnr-mark {display:inline-block;margin-left:4px;width:16px;height:16px;border:3px solid var(--mark);transform:rotate(45deg)}
.fnr-enemy .fnr-mark {border-radius:100%}
.fnr-boss {--mark:#ffd184}
.fnr-enemy {--mark:#ff9986}
.fnr-log {position:relative;margin-top:23px;padding:26px 30px;height:232px;box-sizing:border-box;
  background:linear-gradient(109deg,color-mix(in srgb,var(--mark) 10%,#13182b),#13182936 90%);
  border-left:2px solid var(--mark)}
.fnr-log .fnr-label {display:flex;justify-content:space-between;color:var(--mark)}
.fnr-log h3 {margin:18px 0 8px;font:500 35px/1.2 var(--display);color:var(--ivory);letter-spacing:.01em}
.fnr-log strong {display:block;color:var(--mark);font:600 23px/1.25 var(--body)}
.fnr-log p {margin:7px 0;color:#e4dfd6;font:400 23px/1.25 var(--body);text-wrap:pretty}
.fnr-time {display:flex;position:relative;align-items:center;gap:10px;margin-top:25px}
.fnr-time b {margin-left:auto;font:500 24px/1 var(--body);letter-spacing:.025em}
.fnr-track {position:relative;margin:8px 0 5px;display:block;width:100%;height:84px;cursor:ew-resize;
  background:linear-gradient(to right,#050914b0,#0a0f21);border:1px solid #ffffff24;touch-action:none}
.fnr-track .fnr-lanes {position:absolute;left:15px;right:15px;top:8px;bottom:8px;
  background:linear-gradient(#ffd18447,#ffd18447) left 25%/100% 1px no-repeat,
    linear-gradient(#ff998647,#ff998647) left 75%/100% 1px no-repeat}
.fnr-lanes i {position:absolute;transform:translate(-50%,-50%);top:25%;height:13px;width:13px;
  background:#19192a;border:2px solid var(--mark);rotate:45deg;transform-origin:0 0}
.fnr-lanes i.fnr-enemy {top:75%;border-radius:99px}
.fnr-lanes .fnr-contact {background:var(--mark)}
.fnr-lanes .fnr-chosen {box-shadow:0 0 11px var(--mark);border-color:#fff}
.fnr-clock {position:absolute;left:0;top:-6px;width:2px;height:80px;background:white;box-shadow:0 0 6px #e5c291;opacity:.83}
.fnr-clock::before {position:absolute;content:'';left:-4px;top:-2px;border:5px solid transparent;border-top:6px solid #fff}
.fnr-meta {display:flex;gap:23px;align-items:center;padding-top:8px;font:400 19px/1 var(--body);color:#e3d8c9}
.fnr-meta i {display:inline-block;height:10px;width:10px;border:1px solid currentColor;vertical-align:1px;margin-right:7px}
.fnr-meta i.fnr-filled {background:currentColor}
.fnr-meta i.fnr-safe {color:#82f8f8;border-radius:100%;border-width:2px}
.fnr-ctrl {display:flex;align-items:center;gap:5px;white-space:nowrap}
.fnr .fnf-footer {gap:39px}
.fnr-ctrl:last-child {margin-left:auto}
.fnr-ctrl button {padding:7px 3px}
.fnr-ctrl button:hover {color:#ffd483}
.fnr-ctrl button:hover .fnf-key {background:#dba85c33}
`;

const fixed = t => t.toFixed(2) + 's';
const pct = (a, b) => (100 * a / Math.max(.001,b)).toFixed(3)+'%';
const team = hit => hit.target === 'enemy' ? 'fnr-boss' : 'fnr-enemy';
const actorRow = side => `<div class="fnr-row fnr-${side}"><em class="fnr-mark"></em><b></b><i></i><span></span></div>`;
const controls = (key, text, pad = false) =>
  `<button type="button" data-control="${key}">${keycap(text,pad)}</button>`;

function verdict(hit) {
  const z = hit.zones[0];
  const theirs = hit.target === 'boss';
  // Locked telegraphs can stay in place as their caster moves.
  const distance = Math.hypot(z.x-hit.enemy.x, z.z-hit.enemy.z);
  const impact = theirs ? 'You took ' : 'You dealt ';
  const damage = impact + Math.round(hit.damage) + ' damage';
  if (hit.reason === 'roll') {
    return [
      hit.readStep ? 'Pattern read' : 'Dodged',
      'They rolled through. Hit ' + fixed(Math.max(.01, hit.protection)) + ' later.'
    ];
  }
  if (hit.reason === 'block') return ['Blocked','Their guard stopped the strike. A grab breaks a guard.'];
  if (hit.reason) {
    if (theirs) return ['You escaped','The red strike missed your position.'];
    if (z.shape === 'spots') return ['Escaped','They left the marked area before impact.'];
    if (distance + .22 < z.inner) return ['Too close','The inner edge left them safe. Leave more space for this wave.'];
    if (distance > z.range + .22) return ['Out of reach','The strike reaches ' + z.range.toFixed(1) + ' m. Move closer before committing.'];
    return ['Off target','They moved outside the strike. Try covering both sides.'];
  }
  if (theirs) {
    const text = hit.recovering ? 'They struck during your recovery.'
      : hit.boss.action === 'attack' ? 'They hit while you were committed to an attack.'
      : z.shape === 'line' ? 'You were in the red lane. Move out of it sideways before it hits.'
      : 'You were inside the red arc at impact.';
    return [damage,text];
  }
  const explanation = {
    'ROLL CAUGHT':'You caught them at the end of their roll.',
    'HEAL DENIED':'You interrupted their drink before it restored health.',
    'BAITED':'You switched tactics after teaching them a pattern.',
    'OVERCOMMITTED':'They were recovering from a swing.',
    'GUARD BROKEN':'The grab went through their guard.',
    'COUNTER HIT':'You caught their attack during windup.',
    'INTERCEPTED':'You caught them partway through a dash.',
    'EXHAUSTED':'They had less than one roll’s worth of stamina.'
  };
  return [damage, explanation[hit.punish] || (hit.combo
    ? hit.combo + ' increased your damage.' : hit.grab
    ? 'You pulled them into reach for a follow-up.'
    : hit.delay > .01 ? 'You held back the strike for an extra ' + fixed(hit.delay) + '.'
    : 'They were inside the gold area at impact.')];
}

function panel(ctx, ui) {
  const view = panelFrame(ui, 'Tactical Replay');
  const { root, header, body, footer } = view;
  root.classList.add('fnr');
  root.hidden = true;
  header.innerHTML = '<div class="fnr-head"><span>Executive office</span> · <b></b></div>';
  body.innerHTML = `
    <canvas class="fnr-map" width="1204" height="1204" aria-label="Overhead map of the duel"></canvas>
    <div class="fnr-desk">
      ${actorRow('boss')}${actorRow('enemy')}
      <div class="fnr-log">
        <div class="fnr-label"><span></span><time></time></div>
        <h3></h3><strong></strong><p></p>
      </div>
      <div class="fnr-time"><span class="fnr-label">Impact history</span><b></b></div>
      <button type="button" class="fnr-track" aria-label="Seek replay">
        <span class="fnr-lanes"></span>
      </button>
      <div class="fnr-meta">
        <span><i class="fnr-filled"></i>Hit</span>
        <span><i></i>Miss or block</span>
        <span><i class="fnr-safe"></i>Safe while rolling</span>
      </div>
    </div>`;
  const el = selector => root.querySelector(selector);
  const map = mapRenderer(el('.fnr-map'));
  const log = el('.fnr-log');
  const track = el('.fnr-track');
  const lanes = el('.fnr-lanes');
  const clock = document.createElement('span');
  clock.className = 'fnr-clock';
  let clip, index, time, playing, person, device, dirty = false, marks, fresh;

  function hints() {
    device = !!ctx.state.pad;
    footer.innerHTML = `
      <div class="fnr-ctrl">${controls('left','←',device)}${controls('right','→',device)} Previous / next hit</div>
      <div class="fnr-ctrl">${controls('up','↑',device)}${controls('down','↓',device)} Forward / back</div>
      <div class="fnr-ctrl"><button type="button" data-control="confirm">
        ${keycap(device ? 'A' : 'Enter',device)} ${playing ? 'Pause' : 'Play'} · ½ speed
      </button></div>
      <div class="fnr-ctrl"><button type="button" data-control="back">
        ${device ? keycap('B',true) : escapeKeys} Back to recap
      </button></div>`;
  }
  function describe(i) {
    if (marks[index]) marks[index].classList.remove('fnr-chosen');
    index = i;
    marks[i].classList.add('fnr-chosen');
    const hit = clip.hits[i];
    const d = Math.hypot(hit.boss.x - hit.enemy.x, hit.boss.z - hit.enemy.z).toFixed(1);
    const [result, note] = verdict(hit);
    log.className = 'fnr-log ' + team(hit);
    el('.fnr-log span').textContent = hit.target === 'enemy' ? 'Your strike' : person.name;
    el('.fnr-log time').textContent = fixed(hit.t) + '   ·   ' + d + ' m';
    el('.fnr-log h3').textContent = hit.name;
    el('.fnr-log strong').textContent = result;
    el('.fnr-log p').textContent = note;
  }
  function seek(value, to = null) {
    fresh = false;
    time = Math.max(clip.start,Math.min(clip.end,value));
    const i = to ?? Math.max(0,clip.hits.findLastIndex(h => h.t <= time));
    if (index !== i) describe(i);
    dirty = true;
  }
  function jump(i) {
    i = Math.max(0,Math.min(clip.hits.length-1,i));
    seek(clip.hits[i].t,i);
  }
  function show(data) {
    clip = data;
    person = ctx.state.roster[ctx.state.index];
    index = -1;
    playing = false;
    const length = clip.end - clip.start;
    el('.fnr-head b').textContent = person.name;
    el('.fnr-row.fnr-enemy b').textContent = person.name;
    lanes.replaceChildren();
    marks = clip.hits.map(hit => {
      const mark = document.createElement('i');
      mark.className = team(hit) + (hit.reason ? '' : ' fnr-contact');
      mark.style.left = pct(hit.t-clip.start, length);
      lanes.append(mark);
      return mark;
    });
    lanes.append(clock);
    jump(clip.hits.length-1);
    fresh = true;
    hints();
    root.hidden = false;
  }
  function stop() {
    if (playing) { playing = false; hints(); }
  }
  function nav(key) {
    if (root.hidden || !clip) return;
    if (key === 'back') {
      ui.sound('back');
      ui.open('meeting');
      return;
    }
    if (key === 'confirm') {
      if (!playing && (fresh || time >= clip.end-.05)) seek(clip.start);
      playing = !playing;
      ui.sound('select');
      hints();
      return;
    }
    stop();
    if (key === 'left') jump(time > clip.hits[index].t+.03 ? index : index-1);
    if (key === 'right') jump(time < clip.hits[index].t-.03 ? index : index+1);
    if (key === 'up' || key === 'down') seek(time + (key === 'up' ? .2 : -.2));
    ui.sound('move');
  }
  footer.onclick = event => nav(event.target.closest('button')?.dataset.control);
  function scrub(event) {
    const rect = lanes.getBoundingClientRect();
    const fraction = (event.clientX-rect.left)/rect.width;
    const target = clip.start + fraction * (clip.end-clip.start);
    let nearest = -1, best = Infinity;
    clip.hits.forEach((h,i) => {
      const distance = Math.abs(h.t-target);
      if (distance < best) { nearest = i; best = distance; }
    });
    if (best < (clip.end-clip.start)*.015) jump(nearest);
    else seek(target);
  }
  track.onpointerdown = event => {
    stop();
    track.setPointerCapture(event.pointerId);
    scrub(event);
  };
  track.onpointermove = event => {
    if (track.hasPointerCapture(event.pointerId)) scrub(event);
  };
  function update(dt) {
    if (device !== !!ctx.state.pad) hints();
    if (playing) {
      seek(time + .5 * dt);
      if (time >= clip.end) stop();
    }
    if (!dirty) return;
    dirty = false;
    const now = map(clip.frames,clip.hits[index],time);
    for (const key of ['boss','enemy']) {
      const row = el('.fnr-row.fnr-' + key);
      row.style.setProperty('--hp',now[key].hp+'%');
      row.lastElementChild.textContent = Math.ceil(now[key].hp) + ' HP';
    }
    el('.fnr-row.fnr-boss b').textContent = now.phase === 2 ? 'The Cloud' : 'Sterling Voss';
    el('.fnr-time b').textContent = fixed(time) + '  /  ' + fixed(clip.end);
    clock.style.left = pct(time-clip.start,clip.end-clip.start);
  }
  return {root, show, update, nav};
}

export function init(ctx, ui) {
  const tape = record(ctx);
  ctx.replay = tape;
  let deck;
  function update(dt) {
    tape.update();
    if (ui.panel !== 'replay' || !tape.available) {
      if (deck && !deck.root.hidden) deck.root.hidden = true;
      return;
    }
    if (!deck) {
      ui.style(styles);
      deck = panel(ctx,ui);
    }
    if (deck.root.hidden) deck.show(tape.clip());
    deck.update(dt);
  }
  return {
    update, nav(key) { update(0); deck?.nav(key); },
    dispose() {
      tape.dispose();
      deck?.root.remove();
      delete ctx.replay;
    }
  };
}
