// PANEFUL UPDATE (owner: S4). Every run installs one more attack: more ways to fight, never more power.
// An attack file with  unlock: N  is there from run N on (practice mode: always). It shares its slot with a base attack, so both alternate.
// The dialog sits in the corner of the screen for a few seconds. It never blocks, never takes a click, and it is always wrong about the time.
const CSS = `
#pupdw{position:fixed;left:0;bottom:0;width:0;height:0;z-index:40;transform-origin:0 100%;pointer-events:none}
#pupd{position:absolute;left:40px;bottom:250px;width:352px;font:15px/1.35 'VT323','Pixelify',monospace;color:#000;background:#c0c0c0;pointer-events:none;
 box-shadow:inset -1px -1px #0a0a0a,inset 1px 1px #fff,inset -2px -2px #808080,inset 2px 2px #dfdfdf,0 18px 50px #000a;padding:3px;transform:translateX(-430px);transition:transform .32s steps(9)}
#pupd.on{transform:none}
#pupd .t{background:linear-gradient(90deg,#000080,#1084d0);color:#fff;padding:3px 7px;font-size:17px;letter-spacing:.3px}
#pupd .b{padding:11px 12px 12px;font-size:18px}
#pupd .n{font-size:26px;line-height:1;margin:7px 0 3px;color:#000080}
#pupd .k{display:inline-flex;gap:5px;align-items:center;vertical-align:middle}
#pupd .p{height:17px;margin-top:10px;box-shadow:inset 1px 1px #808080,inset -1px -1px #fff;padding:3px;overflow:hidden}
#pupd .p i{display:block;height:100%;width:0;background:repeating-linear-gradient(90deg,#000080 0 9px,transparent 9px 11px)}
#pupd .s{font-size:15px;color:#444;margin-top:5px}`;
const DIR = { f: 'forward', b: 'back', s: 'sideways' };
const WHY = ['While you were being replaced, 1 update was installed.', 'You closed the game to avoid this. It installed anyway.', '1 critical update. Nobody asked for it.', 'This update was postponed 214 times.',
  'New feature. The old one still works, for now.', 'Your chair has been restarted to finish an update.'];

const locked = (G, a) => !!a.unlock && !G.practice && !G.headless && (G.save.runs || 0) < a.unlock && !(G.q && (G.q.atk || G.q.all));
let el, bar, ms = 0, show = 0, queue = [];

export default {
  id: 'updates', order: 62,
  init(G) {
    const all = [...(G.attacks[1] || []), ...(G.attacks[2] || [])];
    for (const a of all) if (a.unlock) { const own = a.when; a.when = (g, b) => !locked(G, a) && (!own || own(g, b)); }
    G.locked = a => locked(G, typeof a === 'string' ? G.attackById(a) || {} : a);
    G.updateShown = () => show > 0;
    G.lockedCount = () => all.filter(a => locked(G, a)).length;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    el = document.createElement('div'); el.id = 'pupd';
    const wrap = document.createElement('div'); wrap.id = 'pupdw'; wrap.appendChild(el); document.body.appendChild(wrap);      // as large as the rest of the display in every window
    const fit = () => { wrap.style.transform = 'scale(' + Math.min(innerWidth / 1920, innerHeight / 1080) + ')'; }; fit(); addEventListener('resize', fit);
    G.bus.on('runStart', () => {
      if (G.practice) return;
      const f = G.save.flags || (G.save.flags = {}), got = f.installed || (f.installed = {});
      queue = all.filter(a => a.unlock && !locked(G, a) && !got[a.id]);
      if (!queue.length) return;
      for (const a of queue) got[a.id] = G.save.runs; G.saveNow();
    });
    G.bus.on('fight', d => { if (queue.length && !G.practice) { open(G, queue); queue = []; } });
    G.bus.on('state', d => { if (d.to !== 'fight' && d.to !== 'scene') { show = 0; el.classList.remove('on'); } });
    G.bus.on('scene', () => { show = 0; el.classList.remove('on'); });      // never over a scene: name cards, the change at half health
  },
  update(G, dt, raw) {
    if (show <= 0) return;
    show -= raw; ms += raw;
    const k = Math.min(1, ms / 2.2), j = k < .3 ? k * 2.9 : k < .92 ? .87 + (k - .3) * .19 : 1;      // 87 % at once, then it thinks about it
    if (bar) bar.style.width = (j * 100).toFixed(0) + '%';
    if (show <= 0) el.classList.remove('on');
  },
};

function open(G, list) {
  const a = list[0], more = list.length - 1, I = G.input;
  const g = b => I && I.glyphHTML ? I.glyphHTML(b, 22) : '[' + b + ']';
  const key = `<span class="k">${g(a.btn || a.slot || 'light')}${a.dir && a.dir !== 'n' ? ' + ' + (DIR[a.dir] || '') : ''}</span>`;
  el.innerHTML = `<div class="t">Paneful Update</div><div class="b">${WHY[(G.save.runs || 0) % WHY.length]}<div class="n">${a.name}</div>${key}<div class="p"><i></i></div><div class="s">${more > 0 ? '+ ' + more + ' more. ' : ''}Time remaining: 3 seconds. 41 years. 0 seconds.</div></div>`;
  bar = el.querySelector('i'); ms = 0; show = 7.5; void el.offsetWidth; el.classList.add('on');
  G.sfx?.('ui_update', { vol: .5 });
  G.bus.emit('update', { id: a.id, name: a.name, count: list.length });
}
