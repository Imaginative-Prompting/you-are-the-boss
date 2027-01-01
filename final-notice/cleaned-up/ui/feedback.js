// Feedback is attached to each fighter in screen space. A volley has one
// running total, so rapid pulses never cover each other or obscure the target.
const css = `
.fn-delta {
  --accent:#ffe69a;
  position:absolute; top:0; left:0; width:280px; height:90px; text-align:center;
  pointer-events:none; isolation:isolate; color:var(--accent); white-space:nowrap;
  will-change:opacity,transform; transform-origin:center;
}
.fn-delta[hidden], .fn-delta [hidden] { display:none }
.fn-delta strong {
  display:block; position:relative;
  font:600 52px/1.1 var(--display); letter-spacing:.015em; color:#fff6da;
  paint-order:stroke fill; -webkit-text-stroke:2.6px #2c1720bd;
  text-shadow:0 2px 2px #130c15,0 0 10px #261622b8,0 0 20px #672709b8;
}
.fn-delta[data-type=loss] { --accent:#ffc0a4 }
/* The number shares its name's dark plate: red on the golden wings can't be read. */
.fn-delta[data-type=loss] strong {
  font-size:43px; color:#ff9d87; width:max-content; margin:0 auto; padding:0 42px;
  text-shadow:0 2px 3px #240f14,0 0 8px #420707,0 0 16px #f33218da;
  background:linear-gradient(90deg,transparent,#0f1122d9 24%,#0d101ee6 50%,#0f1122d9 76%,transparent);
}
.fn-delta[data-type=heal] { --accent:#81ffff }
.fn-delta[data-type=miss] { --accent:#f4f4fc }
.fn-delta span {
  position:relative; display:inline-block; padding:7px 34px 9px; margin-top:-2px;
  font:600 21px/1.1 var(--body); text-transform:uppercase; letter-spacing:.095em;
  text-indent:.095em; text-shadow:0 1px 3px #000;
  background:linear-gradient(90deg,transparent,#0f1122d9 18%,#0d101ee6 50%,#0f1122d9 82%,transparent);
}
.fn-delta[data-type=loss] span { font-size:19px; letter-spacing:.08em }
.fn-delta span:before {
  content:''; position:absolute; height:1px; top:0; left:8%; right:8%; opacity:.84;
  background:linear-gradient(90deg,transparent,currentColor,transparent)
}
.fn-delta[data-type=miss] span:before { opacity:.4 }
.fn-delta[data-type=hit] span:after {
  content:''; position:absolute; width:6px; height:6px; top:-2px; left:calc(50% - 3px);
  transform:rotate(45deg); background:currentColor; box-shadow:0 0 11px #f99d23;
}
`;

const clamp = (v, low, high) => Math.max(low, Math.min(high, v));

function cause({reason, x, z}, area, readStep) {
  if (reason === 'block') return 'Blocked';
  if (reason === 'roll') return readStep ? 'Pattern read' : 'Dodged';
  if (!area) return 'Miss';
  if (area.shape === 'spots') return 'Escaped';
  const d = Math.hypot(x - area.x, z - area.z);
  if (d + .22 < area.inner) return 'Too close';
  if (d > area.range + .22) return 'Out of reach';
  return 'Sidestepped';
}

function cue(ctx, ui, boss) {
  const item = document.createElement('div');
  item.className = 'fn-delta';
  item.innerHTML = '<strong></strong><span></span>';
  item.hidden = true;
  ui.root.append(item);
  const value = item.firstElementChild;
  const label = item.lastElementChild;
  const point = new ctx.THREE.Vector3();
  let age = 0, life = 0, x = 0, y = 0, snap = false;

  function show(type, number, text) {
    item.dataset.type = type;
    item.hidden = false;
    value.textContent = number;
    label.textContent = text;
    value.hidden = !number;
    label.hidden = !text;
    age = 0;
    life = type === 'miss' ? .68 : type === 'loss' ? .78 : .85;
    snap = true;
  }
  function clear() {
    item.hidden = true;
    life = 0;
  }
  function update(dt) {
    if (!life) return;
    const s = ctx.state;
    if (s.mode !== 'fight' || age >= life) return clear();
    const actor = boss ? s.boss : s.enemy;
    const cloud = s.phase === 2;
    const height = boss ? (cloud ? 2.1 : 1.34) : 1.65;
    point.set(actor.x, height, actor.z).project(ctx.camera);
    const px = 960 + point.x * ui.width / 2;
    const py = 540 - point.y * ui.height / 2;
    const shift = boss ? (cloud ? -249 : -200) : px > 1550 ? -160 : 149;
    const destX = clamp(px + shift, boss ? 170 : 485, boss ? 810 : 1730);
    const destY = clamp(py - (boss ? 0 : 44), destX > 1370 || destX < 590 ? 413 : 208, 748);
    // Damp camera kick. The number tracks a moving employee, never the ground.
    const follow = snap ? 1 : 1 - Math.exp(-11 * dt);
    x += (destX - x) * follow;
    y += (destY - y) * follow;
    snap = false;
    const t = age / life;
    const lift = 38 * (1 - (1-t)**3) + 12 * t;
    const bump = s.reduceFX ? 1 : 1 + .17 * Math.exp(-11 * age);
    item.style.opacity = Math.min(1, (life - age) / .2);
    item.style.transform = 'translate3d(' + (x - 140) + 'px,' + (y - 45 - lift) + 'px,0) scale(' + bump + ')';
    age += dt;
  }
  return { show, clear, update, remove: () => item.remove() };
}

export function init(ctx, ui) {
  ui.style(css);
  const enemy = cue(ctx, ui, false);
  const boss = cue(ctx, ui, true);
  let total = 0, count = 0, zone;
  const off = [
    ctx.on('attack', () => { total = count = 0; }),
    ctx.on('strike', pulse => { zone = pulse.zones?.[0]; }),
    ctx.on('hit', hit => {
      if (hit.lethal || !hit.damage) return;
      if (hit.target === 'boss') {
        boss.show('loss', '−' + Math.round(hit.damage), hit.move?.name || '');
      } else {
        total += hit.damage;
        count++;
        const label = hit.punish || (count > 1 ? count + ' hits' : hit.grab ? 'Grabbed' : '');
        enemy.show('hit', String(Math.round(total)), label);
      }
    }),
    ctx.on('miss', event => {
      if (event.target === 'enemy') enemy.show('miss', '', cause(event, zone, ctx.state.enemy?.readStep));
    }),
    ctx.on('healed', () => enemy.show('heal', '', 'Healed')),
    ctx.on('duel', () => {
      total = count = 0;
      zone = null;
      enemy.clear();
      boss.clear();
    })
  ];
  function update(dt) {
    enemy.update(dt);
    boss.update(dt);
  }
  function dispose() {
    off.forEach(unsubscribe => unsubscribe?.());
    boss.remove();
    enemy.remove();
  }
  return {update, dispose};
}
