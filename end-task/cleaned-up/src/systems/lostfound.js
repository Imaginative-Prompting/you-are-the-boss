// LOST & FOUND (s91). Whoever you beat leaves one thing on the carpet, glowing. Roll over it: item card, one Focus. The collection (title menu / pause) shows them in 3D.
// G.lostfound.open(onClose) · .isOpen · .count() · .total · .has(id) · .give(id) · bus: 'lostFound' {id, who, count, total, lore} · saved in G.save.flags.lost
import * as THREE from 'three';
import { ITEMS, CONSOLATION, byWho, byId } from '../text/items.js';
import { make } from '../lostfound/models.js';

const CSS = `
#lfc{position:absolute;right:52px;bottom:372px;width:476px;padding:15px 20px 17px 142px;min-height:128px;box-sizing:border-box;color:#f4ead4;background:linear-gradient(90deg,rgba(10,7,9,.0),rgba(10,7,9,.86) 22%,rgba(10,7,9,.9));border-top:1px solid rgba(214,196,150,.75);border-bottom:1px solid rgba(214,196,150,.75);opacity:0;transform:translateX(60px);transition:opacity .35s,transform .45s cubic-bezier(.2,.9,.3,1)}
#lfc.on{opacity:1;transform:none}
#lfc canvas{position:absolute;left:6px;top:50%;width:132px;height:132px;margin-top:-66px;filter:drop-shadow(0 0 16px rgba(255,214,140,.55));animation:lfs 3.4s ease-in-out infinite}
@keyframes lfs{0%,100%{transform:rotate(-4deg) scale(1)}50%{transform:rotate(4deg) scale(1.05)}}
#lfc .k{font:400 18px/1 'VT323',monospace;letter-spacing:.09em;color:#cbb98a}#lfc .n{font:700 25px/1.1 'Cinzel',serif;margin:4px 0 5px}
#lfc .t{font:600 19px/1.16 'Cormorant',serif;color:#efe4cd;white-space:pre-line}#lfc .m{font:italic 600 19px/1.16 'Cormorant',serif;color:#ffd98a;margin-top:4px;white-space:pre-line}
html.nohud #lfu{display:none}
html.lfopen #ui,html.lfopen #menu{visibility:hidden!important}html.lfopen #ui *,html.lfopen #menu *{visibility:hidden!important}
#lfu,#lfv{position:absolute;left:0;top:0;width:1920px;height:1080px;transform-origin:0 0}#lfu{pointer-events:none}
#lfw{position:fixed;inset:0;z-index:80;display:none;cursor:grab}#lfw.on{display:block}#lfw:active{cursor:grabbing}
#lfv h1{position:absolute;left:110px;top:62px;margin:0;font:500 62px/1 'Cinzel',serif;letter-spacing:.1em;color:#ffdf9a;text-shadow:0 0 30px rgba(217,138,30,.55)}
#lfv .sb{position:absolute;left:113px;top:136px;font:italic 600 26px/1 'Cormorant',serif;color:#cbbd9c}
#lfv .ct{position:absolute;right:110px;top:78px;font:400 40px/1 'VT323',monospace;color:#ffd98a}
#lfv .gr{position:absolute;left:110px;top:190px;width:640px;display:grid;grid-template-columns:300px 300px;column-gap:30px;row-gap:9px}
#lfv .p .l{font:400 20px/1 'VT323',monospace;letter-spacing:.06em;color:#b8a988;height:20px;white-space:nowrap;overflow:hidden}
#lfv .p .r{display:flex;gap:8px}
#lfv .s{position:relative;width:72px;height:72px;background:radial-gradient(circle at 50% 40%,rgba(70,54,36,.62),rgba(12,9,10,.86));border:1px solid rgba(203,185,138,.4);cursor:pointer;box-sizing:border-box}
#lfv .s canvas{position:absolute;left:1px;top:1px;width:68px;height:68px}#lfv .s.no{background:rgba(8,7,9,.72);border-color:rgba(203,185,138,.18)}
#lfv .s.no:after{content:'?';position:absolute;inset:0;text-align:center;font:500 30px/70px 'Cinzel',serif;color:rgba(203,185,138,.22)}
#lfv .s.sel{border-color:#fff1c8;box-shadow:0 0 0 2px #ffcf6a,0 0 26px rgba(255,190,90,.6);z-index:2}#lfv .s.new:before{content:'';position:absolute;right:5px;top:5px;width:9px;height:9px;border-radius:9px;background:#ffcf6a;box-shadow:0 0 10px #ffcf6a;z-index:3}
#lfv .d{position:absolute;left:987px;top:738px;width:860px;text-shadow:0 0 12px #000,0 1px 3px #000;text-align:center;color:#f4ead4}
#lfv .d .n{font:700 46px/1.05 'Cinzel',serif;letter-spacing:.03em}#lfv .d .w{font:400 24px/1 'VT323',monospace;letter-spacing:.06em;color:#cbb98a;margin:9px 0 14px}
#lfv .d .t{font:600 30px/1.2 'Cormorant',serif;white-space:pre-line}#lfv .d .m{font:italic 600 30px/1.2 'Cormorant',serif;color:#ffd98a;margin-top:8px;white-space:pre-line}
#lfv .hp{position:absolute;left:110px;top:1009px;display:flex;align-items:center;gap:30px;white-space:nowrap;font:400 24px/1 'VT323',monospace;color:#a99a78}#lfv .hp b{color:#ffd98a;font-weight:400}
#lfv .hp button{font:700 23px/1 'Cinzel',serif;letter-spacing:.08em;color:#ffdf9a;background:rgba(26,18,14,.9);border:1px solid rgba(203,185,138,.7);padding:10px 20px;cursor:pointer}#lfv .hp button:hover{background:#ffdf9a;color:#1a120c}#lfv .hp button i{font:400 22px/1 'VT323',monospace;letter-spacing:0;opacity:.8;margin-left:14px}
`;
const el = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
let pre = [], preT = 0; let G, card, wrap, view, grid, det, cnt, S = null, cardT = 0, sc = 1;
const drops = [];
const st = () => { const f = G.save.flags ||= {}; return f.lost ||= {}; };
const count = () => ITEMS.reduce((n, i) => n + (st()[i.id] ? 1 : 0), 0);
const empDef = who => G.employees.find(e => e.id === who);
const WHO = ['intern', 'sales', 'rhonda', 'helpdesk', 'hr', 'marketing', 'accountant', 'copyroom', 'legal', 'sysadmin', 'remote', 'assistant', 'nightguard'];

// ---------------------------------------------------------------- little pictures
let rt = null, tsc = null, tcam = null; const thumbs = new Map();
function lights(s) {
  const k = new THREE.DirectionalLight(0xffdfb0, 3.6); k.position.set(2.2, 3, 3); const r = new THREE.DirectionalLight(0x86b4ff, 3.2); r.position.set(-3, 1.6, -2.4); const f = new THREE.HemisphereLight(0xfff0dc, 0x2a2230, 1.15); s.add(k, r, f);
  s.environment = G.scene.environment || null; s.environmentIntensity = .9;
}
const POSE = { umbrella: [0, .3], club: [0, .4], slippers: [.35, .5], skate: [.1, -.5], stapler: [.25, .5], stamp: [.2, .4], book: [-.35, .25], cable: [.1, .3], frozen: [.12, -.4], parachute: [.05, -.45], coffee: [.3, .35], chip: [.1, .4], cards: [.1, -.3], calc: [-.25, .4], tape: [-.15, .4], headset: [.1, .5] };
function booth(r, px = 160) { if (!rt) { rt = new THREE.WebGLRenderTarget(px, px, { samples: 4 }); tsc = new THREE.Scene(); lights(tsc); tcam = new THREE.PerspectiveCamera(26, 1, .1, 20); tcam.position.set(0, .12, 2.7); tcam.lookAt(0, 0, 0); } }
/** its shaders are built in the background first, and only then is the picture taken: at once, thirteen of them held up the opening for seconds. true = ready */
const asked = new Set(), told = new WeakSet();
function develop(it) {
  const r = G.renderer; if (!r?.compile || thumbs.has(it.id)) return true;
  const o = make(it.kind), all = fn => o.traverse(m => { for (const x of [].concat(m.material || [])) fn(x); });
  if (!asked.has(it.kind)) { asked.add(it.kind); booth(r); const par = o.parent, old = r.getRenderTarget(); tsc.add(o); r.setRenderTarget(rt); try { r.compile(o, tcam, tsc); } finally { r.setRenderTarget(old); tsc.remove(o); if (par) par.add(o); } return false; }
  let ok = true; all(x => { for (const p of r.properties.get(x).programs?.values() || []) { if (!ok || told.has(p)) continue; ok = false; if (p.isReady()) { told.add(p); p.getUniforms(); p.getAttributes(); } } }); return ok;   // one program per call
}
function thumb(it, px = 160, quiet = false) {
  if (thumbs.has(it.id)) return thumbs.get(it.id);
  const r = G.renderer; if (!r) return null;
  booth(r, px);
  const o = make(it.kind), par = o.parent, p0 = o.position.clone(), r0 = o.rotation.clone(), s0 = o.scale.x; tsc.add(o); o.position.set(0, 0, 0); const P = POSE[it.kind] || [-.1, .32]; o.rotation.set(P[0], P[1], 0); o.scale.setScalar(1);
  const old = r.getRenderTarget(), ac = r.autoClear, cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha(); r.setClearColor(0x000000, 0); r.autoClear = true; r.setRenderTarget(rt); r.clear(); r.render(tsc, tcam);
  const buf = new Uint8Array(px * px * 4), later = quiet && r.readRenderTargetPixelsAsync; let got = null; if (later) got = r.readRenderTargetPixelsAsync(rt, 0, 0, px, px, buf); else r.readRenderTargetPixels(rt, 0, 0, px, px, buf); r.setRenderTarget(old); r.setClearColor(cc, ca); r.autoClear = ac;
  tsc.remove(o); if (par) par.add(o); o.position.copy(p0); o.rotation.copy(r0); o.scale.setScalar(s0);
  if (later) { got.then(() => { if (!thumbs.has(it.id)) develop.print(it, px, buf); }).catch(() => {}); return null; }      // the graphics chip hands the pixels over when it has them, nobody waits
  return develop.print(it, px, buf);
}
develop.print = (it, px, buf) => {
  const c = document.createElement('canvas'); c.width = c.height = px; const x = c.getContext('2d'), im = x.createImageData(px, px), d = im.data;
  for (let y = 0; y < px; y++) for (let i = 0; i < px; i++) { const a = ((px - 1 - y) * px + i) * 4, b = (y * px + i) * 4; for (let k = 0; k < 3; k++) d[b + k] = 255 * Math.pow(Math.min(1, buf[a + k] / 255 * 1.05), 1 / 2.2); d[b + 3] = buf[a + 3]; }
  x.putImageData(im, 0, 0); thumbs.set(it.id, c); return c;
};
const copyTo = (dst, src) => { if (!src) return; dst.width = src.width; dst.height = src.height; dst.getContext('2d').drawImage(src, 0, 0); };

// ---------------------------------------------------------------- the thing on the carpet
let pool = null;
function buildPool() {
  const g = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const glow = g(128, 128, (x) => { const r = x.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.18, 'rgba(255,240,205,.6)'); r.addColorStop(.5, 'rgba(255,210,140,.14)'); r.addColorStop(1, 'rgba(255,200,120,0)'); x.fillStyle = r; x.fillRect(0, 0, 128, 128); });
  const beam = g(32, 256, (x) => { const v = x.createLinearGradient(0, 0, 0, 256); v.addColorStop(0, 'rgba(255,230,180,0)'); v.addColorStop(.75, 'rgba(255,230,180,.38)'); v.addColorStop(1, 'rgba(255,240,210,.95)'); x.fillStyle = v; x.fillRect(0, 0, 32, 256); x.globalCompositeOperation = 'destination-in'; const h = x.createLinearGradient(0, 0, 32, 0); h.addColorStop(0, 'rgba(0,0,0,0)'); h.addColorStop(.5, '#000'); h.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = h; x.fillRect(0, 0, 32, 256); });
  const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false };
  pool = [];
  for (let i = 0; i < 3; i++) {
    const root = new THREE.Group(), sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, ...add })), fl = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glow, ...add }));
    const bm = new THREE.Sprite(new THREE.SpriteMaterial({ map: beam, ...add })); bm.center.set(.5, 0); bm.scale.set(.5, 3.4, 1); fl.rotation.x = -Math.PI / 2; fl.position.y = .03; fl.scale.setScalar(3); sp.scale.setScalar(2.1);
    const n = 26, pos = new Float32Array(n * 3), pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const pt = new THREE.Points(pg, new THREE.PointsMaterial({ map: glow, size: .11, color: new THREE.Color(2, 1.7, 1.1), ...add })); pt.frustumCulled = false;
    const seed = Array.from({ length: n }, () => [Math.random() * 6.28, .1 + Math.random() * .5, Math.random(), .35 + Math.random() * .5]);
    const hold = new THREE.Group(); root.add(fl, bm, sp, pt, hold); root.visible = false; root.traverse(o => { o.userData.noCrash = true; }); G.scene.add(root); pool.push({ root, sp, fl, bm, pt, seed, hold, on: false });
  }
}
function tint(d, p2) { const c = p2 ? [.75, 1.15, 1.8] : [1.5, 1.18, .72]; d.sp.material.color.setRGB(...c); d.fl.material.color.setRGB(...c).multiplyScalar(.7); d.bm.material.color.setRGB(...c).multiplyScalar(.75); d.pt.material.color.setRGB(...c).multiplyScalar(1.5); }
function drop(it, x, z) {
  if (!pool) buildPool();
  let d = pool.find(p => !p.on); if (!d) { d = drops.shift(); release(d); }
  const a = G.arena; d.it = it; d.x = Math.max(-a.hx + 1.4, Math.min(a.hx - 1.4, x)); d.z = Math.max(-a.hz + 1.4, Math.min(a.hz - 1.4, z)); d.t = 0; d.take = 0; d.on = true; d.root.visible = true; d.root.position.set(d.x, 0, d.z);
  d.hold.clear(); d.obj = make(it.kind); d.hold.add(d.obj); d.obj.position.set(0, 0, 0); d.obj.rotation.set(0, 0, 0); d.obj.scale.setScalar(.95); tint(d, G.boss?.phase === 2); drops.push(d);
  try { thumb(it); } catch (e) { G.err?.('lostfound thumb', e); } d.hold.add(d.obj);
}
function release(d) { if (!d) return; d.on = false; d.root.visible = false; if (d.obj?.parent === d.hold) d.hold.remove(d.obj); d.obj = null; const i = drops.indexOf(d); if (i >= 0) drops.splice(i, 1); }
function next(who) { const l = byWho(who); return l.find(i => !st()[i.id] && !drops.some(d => d.it === i)) || CONSOLATION; }

function give(it, silent) {
  const fresh = it !== CONSOLATION && !st()[it.id];
  if (fresh) { st()[it.id] = Date.now(); G.save.flags.lostNew = { ...(G.save.flags.lostNew || {}), [it.id]: 1 }; G.saveNow?.(); G.bus.emit('lostFound', { id: it.id, who: it.who, name: it.name, count: count(), total: ITEMS.length, lore: !!it.lore }); }
  if (!silent) showCard(it);
  const need = ITEMS.filter(i => WHO.includes(i.who)); const L = byId('letter');
  if (fresh && !it.last && !st().letter && need.every(i => st()[i.id])) setTimeout(() => { if (!G.boss) return; drop(L, G.boss.pos.x * .3, G.boss.pos.z * .3); }, 2500);
}
function showCard(it) {
  if (!card) return; const e = empDef(it.who);
  card.querySelector('.k').textContent = it === CONSOLATION ? 'LEFT BEHIND' : `LOST & FOUND  ${count()}/${ITEMS.length}` + (e ? '  ' + (e.id === 'nightguard' && it.n < 2 ? 'NIGHT GUARD' : e.name) : '');
  card.querySelector('.n').textContent = it.name; card.querySelector('.t').textContent = it.text; card.querySelector('.m').textContent = it.more || '';
  try { copyTo(card.querySelector('canvas'), thumb(it)); } catch {} card.classList.add('on'); cardT = 6.5 + it.text.length * .018;
}

// ---------------------------------------------------------------- the collection
let V = null;
function buildView() {
  const s = new THREE.Scene(); lights(s); const c = new THREE.PerspectiveCamera(30, 16 / 9, .1, 60); c.position.set(0, .25, 5.2); c.lookAt(0, 0, 0);
  const t = document.createElement('canvas'); t.width = 1024; t.height = 576; const x = t.getContext('2d'); x.fillStyle = '#070508'; x.fillRect(0, 0, 1024, 576); const r = x.createRadialGradient(745, 230, 10, 745, 230, 420); r.addColorStop(0, '#6a4524'); r.addColorStop(.35, '#2e1c14'); r.addColorStop(1, 'rgba(7,5,8,0)'); x.fillStyle = r; x.fillRect(0, 0, 1024, 576);
  for (let i = 0; i < 9; i++) { x.fillStyle = `rgba(255,214,150,${.012 + i * .002})`; x.beginPath(); x.moveTo(700 + i * 5, 0); x.lineTo(790 - i * 5, 0); x.lineTo(1010 - i * 22, 576); x.lineTo(480 + i * 22, 576); x.fill(); }
  const bt = new THREE.CanvasTexture(t); bt.colorSpace = THREE.SRGBColorSpace; s.background = bt;
  const box = new THREE.Group(), cb = new THREE.MeshStandardMaterial({ color: 0x9a7248, roughness: .92 }); // the cardboard box they carried their desk in
  const W = 1.7, H = .62, D = 1.0; const pl = (w, h, px, py, pz, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .03), cb); m.position.set(px, py, pz); m.rotation.set(rx, ry, rz); box.add(m); };
  pl(W, H, 0, 0, D / 2); pl(W, H, 0, 0, -D / 2); pl(D, H, -W / 2, 0, 0, 0, Math.PI / 2); pl(D, H, W / 2, 0, 0, 0, Math.PI / 2); pl(W, D, 0, -H / 2, 0, Math.PI / 2); pl(W, .3, 0, H / 2 + .08, D / 2 + .13, -1.0); pl(.3, D, W / 2 + .13, H / 2 + .07, 0, Math.PI / 2, -.5); pl(.3, D, -W / 2 - .13, H / 2 + .07, 0, Math.PI / 2, .5);
  const lt = document.createElement('canvas'); lt.width = 512; lt.height = 150; const lx = lt.getContext('2d'); lx.font = "600 104px 'VT323',monospace"; lx.fillStyle = 'rgba(40,24,12,.86)'; lx.textAlign = 'center'; lx.fillText('LOST & FOUND', 256, 108); const lb = new THREE.Mesh(new THREE.PlaneGeometry(1.2, .35), new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(lt), transparent: true, roughness: .9 })); lb.position.set(0, -.02, D / 2 + .017); box.add(lb);
  box.position.set(1.27, -1.02, -.35); box.rotation.y = -.13; s.add(box);
  const hold = new THREE.Group(); hold.position.set(1.18, .34, 0); s.add(hold);
  const n = 90, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = .1 + Math.random() * 2.4; pos[i * 3 + 1] = -1 + Math.random() * 2.4; pos[i * 3 + 2] = -1 + Math.random() * 2.4; } const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const dust = new THREE.Points(pg, new THREE.PointsMaterial({ size: .012, color: 0xffd9a0, transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending })); s.add(dust);
  V = { s, c, hold, dust, rx: 0, ry: 0, vx: 0, vy: .5, obj: null, pop: 0 };
}
function buildGrid() {
  grid.innerHTML = ''; S.slots = []; const F = st(), N = G.save.flags.lostNew || {}; S.todo = [];
  const row = (label, its, x) => { const r = el(`<div class="p"><div class="l"></div><div class="r"></div></div>`); r.querySelector('.l').textContent = label; its.forEach((it, c) => { const s = el(`<div class="s${F[it.id] ? '' : ' no'}${N[it.id] ? ' new' : ''}">${F[it.id] ? '<canvas></canvas>' : ''}</div>`); r.lastChild.append(s); s.onmouseenter = () => select(S.slots.findIndex(o => o.s === s)); S.slots.push({ s, it, row: x.row, col: x.col * 3 + c, has: !!F[it.id] }); if (F[it.id]) S.todo.push({ s, it }); }); grid.append(r); };
  WHO.forEach((w, i) => { const e = empDef(w), known = byWho(w).some(t => F[t.id]) || G.save.beaten?.[w] || G.save.lostTo?.[w]; row(known && e ? (w === 'nightguard' ? (F.nightguard2 ? 'DOUG' : 'THE NIGHT GUARD') : e.name) : '- - - - -', byWho(w), { row: i / 2 | 0, col: i % 2 }); });
  row('?', [byId('letter')], { row: 6, col: 1 });
  const vis = ITEMS.filter(i => i.who && !WHO.includes(i.who)); row('VISITORS', vis.slice(0, 3), { row: 7, col: 0 }); row('\u00a0', vis.slice(3), { row: 7, col: 1 });
}
function select(i) {
  if (i < 0 || !S || i === S.i) return; S.slots[S.i]?.s.classList.remove('sel'); S.i = i; const o = S.slots[i], it = o.it; o.s.classList.add('sel'); G.sfx?.('ui_move', { vol: .4 });
  if (o.has && o.s.classList.contains('new')) { o.s.classList.remove('new'); const N = G.save.flags.lostNew; if (N) { delete N[it.id]; G.saveNow?.(); } }
  const e = empDef(it.who); det.querySelector('.n').textContent = o.has ? it.name : it.last ? 'Not Found' : 'Still on Somebody\'s Desk';
  det.querySelector('.w').textContent = o.has ? (e ? (it.who === 'nightguard' && !st().nightguard2 ? 'THE NIGHT GUARD' : `${e.name}  ·  ${e.title}`) : it.last ? 'FROM THE PRINTER BEHIND YOUR DESK' : '') : '';
  det.querySelector('.t').textContent = o.has ? it.text : it.last ? 'There is one more thing. Bring everything else first.' : it.who && WHO.includes(it.who) ? (it.n === 1 ? 'Beat them once, and look at the carpet.' : 'They have not left everything yet.') : 'Some people only come by now and then.'; det.querySelector('.m').textContent = o.has ? it.more || '' : '';
  if (V.obj) V.hold.remove(V.obj); V.obj = null; if (o.has) { V.obj = make(it.kind); V.obj.position.set(0, 0, 0); V.obj.rotation.set(0, 0, 0); V.obj.scale.setScalar(1.18); V.hold.add(V.obj); V.rx = .08; V.ry = -.75; V.vy = .5; V.vx = 0; V.pop = 0; }
}
function nav(dx, dy) { const c = S.slots[S.i] || S.slots[0]; let best = -1, bd = 1e9; S.slots.forEach((o, i) => { const a = o.col - c.col, b = o.row - c.row; if (dx ? (Math.sign(a) !== dx || b) : Math.sign(b) !== dy) return; const d = Math.abs(a) * (dx ? 1 : 1.01) + Math.abs(b) * (dx ? 9 : 4); if (d < bd) { bd = d; best = i; } }); if (best >= 0) select(best); }
function open(done) {
  if (S) return; if (!V) buildView(); V.s.environment = G.scene.environment || V.s.environment; S = { done, i: -1, slots: [], drag: null, pad: {}, rep: 0 }; api.isOpen = true; document.documentElement.classList.add('lfopen'); wrap.classList.add('on'); keysLine((G.menu?.nav?.open ? G.menu.nav.device : G.input?.device) === 'pad' ? 'pad' : 'kbm'); buildGrid(); cnt.textContent = `${count()} / ${ITEMS.length}`;
  const first = S.slots.findIndex(o => o.has && o.s.classList.contains('new')); select(Math.max(0, first >= 0 ? first : S.slots.findIndex(o => o.has))); G.sfx?.('paper_open', { vol: .6 }); document.exitPointerLock?.();
}
function close() { if (!S) return; const d = S.done; if (V.obj) V.hold.remove(V.obj); V.obj = null; S = null; document.documentElement.classList.remove('lfopen'); wrap.classList.remove('on'); G.sfx?.('ui_back', { vol: .5 }); setTimeout(() => { api.isOpen = false; }, 120); d?.(); }
let hdev = '';
function keysLine(d) { if (d === hdev) return; hdev = d; const p = d === 'pad', h = view.querySelector('.hp'); h.innerHTML = `<button tabindex="-1">Back<i>${p ? 'B' : 'BACKSPACE'}</i></button><span><b>${p ? 'LEFT STICK' : 'ARROWS'}</b> choose &nbsp;&nbsp; <b>${p ? 'RIGHT STICK' : 'DRAG'}</b> turn it over</span>`; h.firstChild.onclick = close; }
function onKey(e) {
  if (!S) return; e.stopImmediatePropagation(); if (e.type !== 'keydown') return; e.preventDefault(); keysLine('kbm'); const k = e.code;
  if (k === 'Escape' || k === 'Backspace' || k === 'KeyQ') close(); else if (k === 'ArrowLeft' || k === 'KeyA') nav(-1, 0); else if (k === 'ArrowRight' || k === 'KeyD') nav(1, 0); else if (k === 'ArrowUp' || k === 'KeyW') nav(0, -1); else if (k === 'ArrowDown' || k === 'KeyS') nav(0, 1);
}
function pad(dt) {
  const p = [...(navigator.getGamepads?.() || [])].find(Boolean); if (!p) return; const b = i => p.buttons[i]?.pressed, ax = p.axes[0] || 0, ay = p.axes[1] || 0;
  const dx = b(14) || ax < -.6 ? -1 : b(15) || ax > .6 ? 1 : 0, dy = b(12) || ay < -.6 ? -1 : b(13) || ay > .6 ? 1 : 0; S.rep -= dt;
  if (dx || dy || b(1)) keysLine('pad'); if (!dx && !dy) S.rep = 0; else if (S.rep <= 0) { nav(dx, dx ? 0 : dy); if (S) S.rep = .19; }
  if (Math.abs(p.axes[2] || 0) > .2) { V.ry += p.axes[2] * dt * 3; V.vy = 0; } if (Math.abs(p.axes[3] || 0) > .2) V.rx += p.axes[3] * dt * 2;
  if (b(1)) S.pad.b = 1; else if (S.pad.b) close();
}
function layout() { sc = Math.min(innerWidth / 1920, innerHeight / 1080); const x = (innerWidth - 1920 * sc) / 2, y = (innerHeight - 1080 * sc) / 2; view.style.transform = `translate(${x}px,${y}px) scale(${sc})`; const u = document.getElementById('lfu'); if (u) { u.style.width = innerWidth / sc + 'px'; u.style.height = innerHeight / sc + 'px'; u.style.transform = `scale(${sc})`; } }

const api = { open, close, isOpen: false, count, total: ITEMS.length, has: id => !!st()[id], give: id => { const i = byId(id); if (i) give(i); }, drop: (id, x, z) => { const i = byId(id); if (i) drop(i, x, z); }, items: ITEMS };
export default {
  id: 'lostfound', order: 62,
  async init(g) {
    G = g; G.lostfound = api;
    // the texts on the things are drawn with these: they have to be here first
    try { const F = [['VT323', 'vt323-latin-400-normal', {}], ['Cinzel', 'cinzel-latin-700-normal', { weight: '700' }], ['Cormorant', 'cormorant-garamond-latin-600-normal', { weight: '600' }], ['Cormorant', 'cormorant-garamond-latin-600-italic', { weight: '600', style: 'italic' }]].map(([n, f, o]) => { const a = new FontFace(n, `url(${new URL('../../lib/fonts/hud/' + f + '.woff2', import.meta.url)})`, o); document.fonts.add(a); return a.load(); }); await Promise.race([Promise.allSettled(F), new Promise(r => setTimeout(r, 1500))]); } catch { /* the fallback font will do */ }
    const s = document.createElement('style'); s.textContent = CSS; document.head.append(s);
    const u = el('<div id="lfu"><div id="lfc"><canvas></canvas><div class="k"></div><div class="n"></div><div class="t"></div><div class="m"></div></div></div>'); G.ui.append(u); card = u.firstChild;
    wrap = el(`<div id="lfw"><div id="lfv"><h1>LOST &amp; FOUND</h1><div class="sb">What they left on the carpet.</div><div class="ct"></div><div class="gr"></div><div class="d"><div class="n"></div><div class="w"></div><div class="t"></div><div class="m"></div></div><div class="hp"></div></div></div>`); document.body.append(wrap);
    view = wrap.firstChild; grid = view.querySelector('.gr'); det = view.querySelector('.d'); cnt = view.querySelector('.ct'); layout(); addEventListener('resize', layout);
    for (const t of ['keydown', 'keyup', 'keypress']) addEventListener(t, onKey, true);
    for (const t of ['pointerdown', 'mousedown', 'mouseup', 'click', 'contextmenu', 'wheel']) wrap.addEventListener(t, e => { e.stopPropagation(); if (t === 'pointerdown' && S && !e.target.closest('.s,button')) S.drag = [e.clientX, e.clientY]; if (t === 'contextmenu') { e.preventDefault(); close(); } });
    addEventListener('pointermove', e => { if (!S?.drag) return; const dx = e.clientX - S.drag[0], dy = e.clientY - S.drag[1]; S.drag = [e.clientX, e.clientY]; V.ry += dx * .009; V.rx = Math.max(-1.5, Math.min(1.5, V.rx + dy * .009)); V.vy = dx * .4; }); addEventListener('pointerup', () => { if (S) S.drag = null; });
    buildPool(); ['visitor', 'club', 'tape'].forEach((k, i) => pool[i].hold.add(make(k))); // their shaders get warmed up with the room
    G.bus.on('run', () => { if (!G.practice) pre = (G.run?.list || []).map(e => next(e.id || e)).filter(i => i && !thumbs.has(i.id)); });
    G.bus.on('empDead', ({ emp }) => { if (G.practice || !emp?.def) return; const id = emp.def.id; if (!byWho(id).length) return; let it = next(id);
      // after the night guard comes the ending: nobody could ever pick his things up, so they simply are in the list
      if (id === 'nightguard') { if (it !== CONSOLATION) { st()[it.id] = Date.now(); G.save.flags.lostNew = { ...(G.save.flags.lostNew || {}), [it.id]: 1 }; G.saveNow?.(); } return; }
      if (it === CONSOLATION && !st().letter && !drops.some(d => d.it.last) && ITEMS.every(i => !WHO.includes(i.who) || st()[i.id])) it = byId('letter');
      drop(it, emp.pos.x, emp.pos.z); });
    G.bus.on('phase', ({ n }) => { for (const d of drops) tint(d, n === 2); });
    G.bus.on('runStart', () => { while (drops.length) release(drops[0]); }); G.bus.on('state', ({ to }) => { if (to === 'title') { while (drops.length) release(drops[0]); card.classList.remove('on'); cardT = 0; } });
  },
  update(g, dt, raw) {
    const b = G.boss; preT -= raw; if (pre.length && preT < 0 && (G.state === 'title' || G.state === 'scene' && /^(intro|enter)$/.test(G.sceneNow?.id || ''))) {      // never in a fight, a last blow or the change: each question to the graphics chip waits for all it is doing
      preT = .12; const it = pre[0]; if (drops.some(d => d.it === it) || S) pre.shift(); else try { if (develop(it)) { pre.shift(); thumb(it, 160, true); } else preT = 0; } catch (e) { pre.shift(); G.err('lostfound', e); } }
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i]; d.root.visible = !(G.state === 'ending' || G.state === 'over' || G.state === 'scene' && (/win$|^transform|^lose$|^enter$/.test(G.sceneNow?.id || '') || G.sceneNow?.id === 'kill' && G.emp?.def?.id === 'nightguard')); d.t += raw; const t = d.t, k = Math.min(1, t / .7), up = 1 - (1 - k) ** 3;
      d.hold.position.y = .35 + up * .85 + Math.sin(t * 2.1) * .07 + Math.sin(k * Math.PI) * .9; d.hold.rotation.y = t * 1.15; d.hold.rotation.x = .12 * Math.sin(t * .9);
      const pl = .85 + .15 * Math.sin(t * 3.1); d.sp.position.y = d.hold.position.y; d.sp.material.opacity = .62 * pl * k; d.fl.material.opacity = .5 * pl * k; d.bm.material.opacity = .55 * pl * k;
      const p = d.pt.geometry.attributes.position; d.seed.forEach((s, j) => { const h = (s[2] + t * s[3] * .5) % 1; p.setXYZ(j, Math.cos(s[0] + t * .6) * s[1] * (1 - h * .5), h * 2.6, Math.sin(s[0] + t * .6) * s[1] * (1 - h * .5)); }); p.needsUpdate = true;
      if (d.take) { d.take += raw * 3.2; const q = Math.min(1, d.take - 1), e = q * q; d.root.position.x = d.x + (b.pos.x - d.x) * e; d.root.position.z = d.z + (b.pos.z - d.z) * e; d.hold.position.y = 1.2 + 1.1 * q; d.obj?.scale.setScalar(.95 * (1 - e)); d.sp.scale.setScalar(2.1 + q * 1.6); d.sp.material.opacity = .9 * (1 - e); d.bm.material.opacity = d.fl.material.opacity = 0; if (q >= 1) { d.sp.scale.setScalar(2.1); release(d); } }
      else if (b && G.state === 'fight' && t > .5 && Math.hypot(b.pos.x - d.x, b.pos.z - d.z) < 1.75) { d.take = 1; b.focus = Math.min(3, (b.focus || 0) + 1); G.sfx?.('item_pickup_chime', { pos: d.root.position, vol: .9 }); G.fx?.spawn?.('sparks', d.root.position, { color: 0xffe2a0, n: 24 }); give(d.it); }
    }
    if (cardT > 0) { cardT -= raw; if (cardT <= 0) card.classList.remove('on'); }
    if (S) { pad(raw); if (!S) return; for (let n = 0; n < 3 && S.todo.length; n++) { const o = S.todo.shift(); try { copyTo(o.s.querySelector('canvas'), thumb(o.it)); } catch (e) { G.err('lostfound', e); } if (V.obj && V.obj.parent !== V.hold) V.hold.add(V.obj); }
      if (!S.drag) { V.ry += V.vy * raw; V.vy += (.5 - V.vy) * Math.min(1, raw * 1.2); V.rx += (.08 - V.rx) * Math.min(1, raw * .5); } V.pop = Math.min(1, V.pop + raw * 4); const e = 1 + 2.2 * (V.pop - 1) ** 3 + 1.2 * (V.pop - 1) ** 2; V.hold.scale.setScalar(Math.max(.01, e)); V.hold.rotation.set(V.rx, V.ry, 0); V.hold.position.y = .34 + Math.sin(performance.now() / 900) * .025; V.dust.rotation.y = Math.sin(performance.now() / 9000) * .1; }
  },
  overlay(g, r) {
    if (!S || !V) return; const tm = r.toneMapping, ex = r.toneMappingExposure, ac = r.autoClear, sh = r.shadowMap.autoUpdate; r.setRenderTarget(null); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.autoClear = true; r.shadowMap.autoUpdate = false;
    V.c.aspect = innerWidth / innerHeight; V.c.fov = V.c.aspect < 16 / 9 ? 30 * (16 / 9) / V.c.aspect : 30; V.c.updateProjectionMatrix(); r.render(V.s, V.c); r.toneMapping = tm; r.toneMappingExposure = ex; r.autoClear = ac; r.shadowMap.autoUpdate = sh;
  },
};
