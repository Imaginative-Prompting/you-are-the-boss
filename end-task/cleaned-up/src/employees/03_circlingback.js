// GAG: Project Manager on inline skates. She is "just circling back" - literally: always the same way round, into your back.
// Every backstab plants a trade-show roll-up banner in your chair: JUST CIRCLING BACK :) / SECOND REMINDER / FINAL REMINDER (= ESCALATED). Spin the chair: UNSUBSCRIBED.
// Last words: "Well. That was the deadline." If she wins: "Told you I'd circle back."
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const wrap = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

/* ------------------------------------------------------------------ look */
let K = null; // module cache: geometry, materials, textures, built once
const FONT = "'Arial Black','Archivo Black','Helvetica Neue',Impact,sans-serif";

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function squiggles(g, w, h, cols, n) {
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, a = r() * TAU, k = 22 + r() * 34; g.save(); g.translate(x, y); g.rotate(a);
    g.strokeStyle = g.fillStyle = cols[i % cols.length]; g.lineWidth = 9; g.lineCap = 'round'; g.globalAlpha = .85;
    const m = i % 4; g.beginPath();
    if (m === 0) { for (let q = 0; q <= 24; q++) g.lineTo((q / 24 - .5) * k * 3, Math.sin(q / 24 * TAU * 1.6) * k * .32); g.stroke(); }
    else if (m === 1) { g.moveTo(-k * .6, k * .5); g.lineTo(0, -k * .6); g.lineTo(k * .6, k * .5); g.closePath(); g.stroke(); }
    else if (m === 2) { g.arc(0, 0, k * .38, 0, TAU); g.fill(); }
    else { for (let q = 0; q < 5; q++) { g.moveTo(-k * .6 + q * k * .3, -k * .4); g.lineTo(-k * .75 + q * k * .3, k * .4); } g.stroke(); }
    g.restore();
  }
}
function paneLogo(g, x, y, s, col) { // the company's cracked pane, no colours
  g.save(); g.translate(x, y); g.strokeStyle = col; g.lineWidth = s * .1; g.strokeRect(-s / 2, -s / 2, s, s);
  g.beginPath(); g.moveTo(0, -s / 2); g.lineTo(0, s / 2); g.moveTo(-s / 2, 0); g.lineTo(s / 2, 0); g.stroke();
  g.lineWidth = s * .05; g.beginPath(); g.moveTo(s * .08, -s * .42); g.lineTo(s * .22, -s * .26); g.lineTo(s * .16, -s * .18); g.lineTo(s * .4, -s * .08); g.stroke(); g.restore();
}
function fit(g, txt, x, y, max, size, weight = '900') {
  g.font = `${weight} ${size}px ${FONT}`; const w = g.measureText(txt).width; if (w > max) g.font = `${weight} ${Math.floor(size * max / w)}px ${FONT}`; g.fillText(txt, x, y);
}
function artRoadmap(g, w, h) {
  const bg = g.createLinearGradient(0, 0, w, h); bg.addColorStop(0, '#3a1a86'); bg.addColorStop(.55, '#6a2bb0'); bg.addColorStop(1, '#0fa79d'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  squiggles(g, w, h, ['#ff4f9a', '#29e0d0', '#ffd23f', '#8f5bff'], 26);
  g.fillStyle = '#f6f2ff'; g.fillRect(34, 300, w - 68, 800);
  g.textAlign = 'center'; g.textBaseline = 'middle'; paneLogo(g, w / 2, 92, 96, '#fff'); g.fillStyle = '#fff'; fit(g, 'ROADMAP', w / 2, 216, w - 60, 108);
  const cols = ['#ff4f9a', '#12b8aa', '#ffb21e', '#7a45ff'];
  for (let i = 0; i < 12; i++) { const y = 346 + i * 61, x = 56 + i * 21, l = 120 + ((i * 53) % 90); g.fillStyle = '#ddd4f2'; g.fillRect(50, y + 42, w - 100, 3); g.fillStyle = cols[i % 4]; g.fillRect(x, y, l, 36); g.fillStyle = '#e01f3d'; g.fillRect(x + l, y, Math.max(20, w - 50 - x - l - (i * 37) % 50), 36); }
  g.strokeStyle = '#1b1030'; g.lineWidth = 6; g.setLineDash([18, 12]); g.beginPath(); g.moveTo(210, 312); g.lineTo(210, 1090); g.stroke(); g.setLineDash([]);
  g.fillStyle = '#fff'; fit(g, 'ALL GREEN', w / 2, 1172, w - 80, 84); g.font = `700 40px ${FONT}`; g.fillStyle = '#ffd23f'; g.fillText('booth 404', w / 2, 1262);
}
const PLANTS = [
  { a: '#0fb7a9', b: '#0b5f86', t: ['JUST', 'CIRCLING', 'BACK'], s: ':)', acc: '#ffffff' },
  { a: '#ffb325', b: '#e5661a', t: ['SECOND', 'REMINDER'], s: 'any thoughts?', acc: '#2a1400' },
  { a: '#ff2f4e', b: '#8d0626', t: ['FINAL', 'REMINDER'], s: 'cc: everyone', acc: '#ffffff' },
];
function artPlant(p) {
  return (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, p.a); bg.addColorStop(1, p.b); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.strokeStyle = g.fillStyle = p.acc; g.lineWidth = 46; g.lineCap = 'butt'; const cx = w / 2, cy = 300, r = 150;
    g.beginPath(); g.arc(cx, cy, r, -.35, TAU - 1.15); g.stroke(); g.save(); g.translate(cx + Math.cos(-.35) * r, cy + Math.sin(-.35) * r); g.rotate(-.35 - Math.PI / 2 + .18); g.beginPath(); g.moveTo(92, 0); g.lineTo(-22, -78); g.lineTo(-22, 78); g.closePath(); g.fill(); g.restore();
    g.textAlign = 'center'; g.textBaseline = 'middle'; let y = 610; for (const t of p.t) { fit(g, t, cx, y, w - 56, 138); y += 142; }
    g.font = `700 76px ${FONT}`; g.fillText(p.s, cx, y + 40); paneLogo(g, cx, h - 110, 92, p.acc);
  };
}
function curl(r, len, turns, thick) { // one lock of a proper 1996 perm
  const pts = []; for (let i = 0; i <= 16; i++) { const k = i / 16, a = k * turns * TAU, rr = r * (.55 + .45 * Math.sin(k * 2.6 + .3)); pts.push(new THREE.Vector3(Math.cos(a) * rr, -k * len, Math.sin(a) * rr)); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 18, thick, 4, false);
}
function put(geo, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s));
  const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(m); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return g;
}
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z), cyl = (a, b, h, n = 14) => new THREE.CylinderGeometry(a, b, h, n), sph = (r, a = 16, b = 12) => new THREE.SphereGeometry(r, a, b);

function kit() {
  if (K) return K;
  const std = (color, roughness = .6, metalness = 0, emissive = 0, ei = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness, emissive, emissiveIntensity: ei });
  const M = {
    suit: std('#12938d', .72), suitDark: std('#0b5e63', .8), pink: std('#ff3d8b', .32, 0, '#ff2277', .28), lime: std('#c6ff3d', .4, 0, '#a8ff1a', .75), black: std('#14151a', .42),
    alu: std('#cdd3da', .26, 1), gold: std('#ffc64a', .28, 1), hair: std('#6b2d16', .5), white: std('#f1eee8', .5), lcd: std('#1d2b12', .4, 0, '#8dff5a', .9),
  };
  // skate, origin = ankle joint, sole ~.075 below
  const boot = mergeGeometries([put(box(.112, .11, .27), [0, -.03, .055]), put(cyl(.066, .076, .2, 14), [0, .075, -.012]), put(sph(.06), [0, -.035, .19], [0, 0, 0], [.95, .78, .8]), put(box(.128, .03, .3), [0, -.082, .05])]);
  const buckle = mergeGeometries([put(box(.145, .032, .06), [0, .1, .035]), put(box(.13, .03, .05), [0, .01, .1]), put(box(.045, .09, .045), [0, .16, -.07]), put(box(.05, .05, .05), [0, -.12, -.155])]);
  const frame = mergeGeometries([put(box(.012, .055, .3), [.021, -.118, .05]), put(box(.012, .055, .3), [-.021, -.118, .05]), put(box(.05, .014, .28), [0, -.098, .05])]);
  const wheel = mergeGeometries([0, 1, 2, 3].map(i => put(cyl(.041, .041, .028, 16), [0, -.152, -.055 + i * .072], [0, 0, Math.PI / 2])));
  const kneepad = mergeGeometries([put(sph(.082), [0, .0, .045], [0, 0, 0], [.95, 1.25, .62]), put(cyl(.07, .066, .03, 14), [0, .055, 0]), put(cyl(.066, .062, .03, 14), [0, -.06, 0])]);
  // shoulder pads you could land a helicopter on
  const pads = mergeGeometries([put(sph(.13, 18, 12), [.205, 0, -.005], [0, 0, -.16], [1.12, .5, .98]), put(sph(.13, 18, 12), [-.205, 0, -.005], [0, 0, .16], [1.12, .5, .98])]);
  const buttons = mergeGeometries([.05, -.05].flatMap(x => [0, -.085, -.17].map(y => put(cyl(.016, .016, .012, 12), [x, y, 0], [Math.PI / 2, 0, 0]))));
  // the perm
  const hs = []; let s = 3; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 46; i++) { const a = -2.35 + (i % 23) / 22 * 4.7 + Math.PI, row = i / 23 | 0, y = row ? .11 : .045, R = row ? .085 : .118; hs.push(put(curl(.028 + r() * .012, .2 + r() * .13 - row * .02, 3 + r() * 1.6, .0115), [Math.sin(a) * R, y + r() * .03, Math.cos(a) * R - .012], [Math.cos(a) * -.28, 0, Math.sin(a) * .5])); }
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; hs.push(put(curl(.026, .12, 2.2, .011), [Math.sin(a) * .055, .165 + r() * .02, Math.cos(a) * .055 - .01], [Math.cos(a) * -1.05, 0, Math.sin(a) * 1.05])); }
  for (let i = 0; i < 9; i++) hs.push(put(curl(.022, .075, 1.6, .010), [-.07 + i * .0175, .15, .075], [-1.0, 0, (i - 4) * -.1])); // the fringe
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; hs.push(put(curl(.03, .22, 3, .012), [.1 + Math.sin(a) * .03, .2 + r() * .03, -.03 + Math.cos(a) * .03], [Math.cos(a) * -.8, 0, .7 + Math.sin(a) * .8])); } // side pony
  const hair = mergeGeometries(hs);
  const scrunchie = put(new THREE.TorusGeometry(.036, .02, 8, 14), [.09, .19, -.03], [1.2, .6, 0]);
  const phone = mergeGeometries([put(box(.055, .17, .045)), put(cyl(.007, .009, .13, 8), [.018, .145, .008])]);
  const lcd = put(box(.04, .026, .004), [0, .045, .025]);
  // roll-up banner parts
  const cassette = mergeGeometries([put(box(.64, .085, .105), [0, .2, 0]), put(cyl(.0525, .0525, .64, 14), [0, .235, 0], [0, 0, Math.PI / 2]), put(box(.03, .05, .3), [.24, .15, 0]), put(box(.03, .05, .3), [-.24, .15, 0])]);
  const grip = mergeGeometries([put(cyl(.018, .018, .5, 10), [0, -.03, 0]), put(sph(.03), [0, -.29, 0])]);
  const topbar = mergeGeometries([put(box(.62, .035, .035)), put(cyl(.001, .034, .24, 8), [0, .13, 0]), put(cyl(.02, .02, .06, 8), [.31, 0, 0], [0, 0, Math.PI / 2]), put(cyl(.02, .02, .06, 8), [-.31, 0, 0], [0, 0, Math.PI / 2])]);
  const pole = put(cyl(.012, .015, 1, 8), [0, .5, -.03]);
  const quiver = mergeGeometries([0, 1, 2].map(i => put(cyl(.042, .042, .62, 12), [-.085 + i * .085, .04, -.02 - (i === 1 ? .03 : 0)], [0, 0, .42])));
  const quiverCaps = mergeGeometries([0, 1, 2].flatMap(i => [1, -1].map(q => put(cyl(.05, .05, .05, 12), [-.085 + i * .085 - Math.sin(.42) * .31 * q, .04 + Math.cos(.42) * .31 * q, -.02 - (i === 1 ? .03 : 0)], [0, 0, .42]))));
  const T = [canvasTex(512, 1330, artRoadmap), ...PLANTS.map(p => canvasTex(512, 1330, artPlant(p)))];
  const cloth = T.map((t, i) => new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#ffffff', emissiveIntensity: i ? .42 : .22, roughness: .62, side: THREE.DoubleSide }));
  return K = { M, boot, buckle, frame, wheel, kneepad, pads, buttons, hair, scrunchie, phone, lcd, cassette, grip, topbar, pole, quiver, quiverCaps, cloth };
}
const flat = (g, m, o) => { const x = mesh(g, m, o); x.castShadow = false; return x; };
const mesh = (g, m, o) => { const x = new THREE.Mesh(g, m); x.castShadow = true; x.receiveShadow = false; if (o) x.position.set(...o); return x; };

// a roll-up banner that really rolls up: ext 0..1, the art comes out of the cassette from the top
const CW = 8, CH = 14, FULL = 1.5;
function makeBanner(art = 0) {
  const k = kit(), g = new THREE.Group(), geo = new THREE.PlaneGeometry(1, 1, CW, CH), cloth = new THREE.Mesh(geo, k.cloth[art]); cloth.castShadow = true; cloth.frustumCulled = false;
  const top = mesh(k.topbar, k.M.alu), pole = mesh(k.pole, k.M.alu);
  g.add(mesh(k.cassette, k.M.alu), mesh(k.grip, k.M.pink), top, pole, cloth);
  const B = { g, geo, top, pole, ext: .3, want: .3, wind: .3, t: art * 2, k: 22 };
  B.update = dt => {
    B.t += dt; B.ext = damp(B.ext, B.want, B.k, dt); const L = Math.max(.06, B.ext) * FULL, y0 = .26, P = geo.attributes.position, U = geo.attributes.uv; let i = 0;
    for (let r = 0; r <= CH; r++) { const v = 1 - r / CH; for (let c = 0; c <= CW; c++, i++) { const u = c / CW - .5, edge = Math.abs(u) * 2; const amp = B.wind * Math.sin(v * Math.PI) * (.35 + .65 * edge); P.setXYZ(i, u * .56, y0 + v * L, .012 + amp * .16 * Math.sin(v * 7 - B.t * 13 + u * 3.2)); U.setY(i, 1 - (1 - v) * Math.min(1, B.ext)); } }
    P.needsUpdate = U.needsUpdate = true; geo.computeVertexNormals(); top.position.y = y0 + L; pole.position.y = .2; pole.scale.y = L + .06;
  };
  B.update(0); return B;
}

const SOLE = .108;
function look(G, rig) {
  rig.dress?.({ height: 1.7, build: .32, fem: 1, age: .35, skin: '#b9794f', hair: { style: 'curly', color: '#6b2d16' }, brows: '#3c190c', eyes: '#3f7a4a', top: { type: 'blazer', color: '#12938d', inner: '#ff6fae', sleeves: 'long' }, bottom: { type: 'trousers', color: '#3a2468' }, shoes: { type: 'oxford', color: '#f1eee8' }, lanyard: '#ffd23f', badge: { name: 'RHONDA BOUT', title: 'Project Manager' } });
  if (rig.rest && rig.rest.hipsY) { rig.rest.hipsY += SOLE; if (rig.j?.hips) rig.j.hips.position.y = rig.rest.hipsY; } // she stands on her wheels
  if (G.headless || typeof document === 'undefined') return;
  const k = kit(), M = k.M, j = rig.j, st = rig.rhonda = { wheels: [], planted: [] };
  for (const f of [j.ftL, j.ftR]) f?.add(mesh(k.boot, M.white), flat(k.buckle, M.pink), flat(k.frame, M.alu), flat(k.wheel, M.lime));
  for (const n of [j.knL, j.knR]) n?.add(mesh(k.kneepad, M.pink));
  if (j.chest) { st.pads = mesh(k.pads, M.suit, [0, .17, 0]); j.chest.add(st.pads); }
  const head = rig.headTop && rig.headTop.parent === j.head ? j.head : j.head; if (head) { st.hair = new THREE.Group(); st.hair.add(mesh(k.hair, M.hair), mesh(k.scrunchie, M.pink)); st.hair.position.y = .02; head.add(st.hair); }
  const belt = rig.belt || j.hips; if (belt) { const p = new THREE.Group(); p.add(mesh(k.phone, M.black), mesh(k.lcd, M.lcd)); p.position.set(.17, -.02, .06); p.rotation.set(0, .5, -.12); belt.add(p); }
  const back = rig.back || j.chest; if (back) { st.quiver = new THREE.Group(); st.quiver.add(mesh(k.quiver, M.alu), mesh(k.quiverCaps, M.pink)); if (back === j.chest) st.quiver.position.set(0, .06, -.17); back.add(st.quiver); }
  st.banner = makeBanner(0); (rig.gripR || j.handR)?.add(st.banner.g);
}

/* ------------------------------------------------------------------ the fight */
// how she has changed since you last fired her. Same person, other habits: that's the "she got to know you".
//  1-2 loop    always the same way round (to her left). Lead her, or hit behind you.
//  3   feedback she's had feedback about always going left. Now she always goes right.
//  4   agile   WE'VE GONE AGILE: ten-second sprints on full throttle, then she stops for a retrospective. A different fight.
//  5+  pivot   turns round halfway whenever you answer her line; one in three times agile again.
const ATK = { id: 'unsubscribe', name: 'UNSUBSCRIBED', phase: 1, btn: 'none' };
const BACK = 2.0;                                   // rad off the boss's nose that counts as "behind"
function st(G, e) {
  if (e.rh) return e.rh;
  const n = (G.save && (G.save.rhonda = G.save.rhonda || { met: 0 }).met) || 0;
  const style = G.q?.rhonda || (n < 2 ? 'loop' : n === 2 ? 'feedback' : n === 3 ? 'agile' : G.rng() < .34 ? 'agile' : 'pivot');
  if (!G.headless && !G.practice && G.save) { G.save.rhonda.met = n + 1; G.saveNow?.(); }
  return e.rh = { style, dir: style === 'feedback' ? -1 : 1, stack: 0, planted: [], flying: [], spin: 0, lastYaw: null, esc: 0, foiled: 0, orbiting: 0, sprintT: 0, sprintN: 0, said: 0, tr: null, off: [] };
}
const MUST = { remind2: 1, remind3: 1, unsub: 1 };      // these say what happens to you: they come also while he is talking
const bark = (G, e, key, t) => { if (G.empVoice?.bark) return G.empVoice.bark(key, MUST[key] ? { force: true } : undefined); const l = e.def.lines[key]; if (l) G.say?.(e.def.id, t || G.pick(l), { emp: e, kind: key }); };
const around = (G, e) => { const b = G.boss, dx = e.pos.x - b.pos.x, dz = e.pos.z - b.pos.z; return { d: Math.hypot(dx, dz) || .01, a: Math.atan2(dx, dz), rear: Math.abs(wrap(Math.atan2(dx, dz) - b.yaw)) }; };

// what the others type while they watch: funny, and the honest hint how to beat her
const CHAT = {
  loop: ['why does she always go round the same way', 'she has one move. it is a good move'], r1: ['he has a banner in his back and he does not know'], r2: ['after the third reminder she escalates', 'he could just spin the chair. nobody tell him'],
  esc: ['it has been escalated'], unsub: ['you can UNSUBSCRIBE from Rhonda??', 'three years of reminders. and he just spins'], agile: ['oh no. she has gone agile'], retro: ['retro. she will stand there until somebody says something'], feedback: ['she goes right now. we did a whole workshop on it'], pivot: ['she pivots now'],
};
function chat(G, e, key) {
  if (G.headless || typeof G.chat !== 'function') return; const s = st(G, e), k = '_' + key; if (s[k]) return; s[k] = 1;
  const l = (G.run?.list || []).filter((d, i) => i > G.run.index && d.id !== 'nightguard' && d.id !== e.def.id); if (!l.length) return; try { G.chat(G.pick(l).id, G.pick(CHAT[key]), {}); } catch (x) { /* the call is not up */ }
}
function plant(G, e) { // one more reminder in his back
  const s = st(G, e), b = G.boss; if (s.stack >= 3) return; s.stack++;
  bark(G, e, 'remind' + s.stack); G.sfx?.('banner_open', { pos: b.pos, vol: .9 }); G.bus.emit('reminder', { n: s.stack, emp: e });
  if (s.stack === 3) s.esc = 1.5; else chat(G, e, 'r' + s.stack);
  if (s.stack > 1) G.hud?.prompt?.('[spin] &nbsp;<b>HOLD: UNSUBSCRIBE</b>', s.stack === 3 ? 1.5 : 2.4);      // the first one is her joke, from the second on you see the way out
  if (G.headless || !b.root) return;
  const n = s.stack, B = makeBanner(n), side = [-1, 1, 0][n - 1]; B.n = n; B.ext = .05; B.want = 1; B.wind = .55; B.k = 15;
  B.g.scale.setScalar(.8); B.g.rotation.order = 'YXZ'; B.g.position.set(side * -.36, n === 3 ? 1.32 : 1.1, -.55); B.g.rotation.set(.32, Math.PI, side * -.8); if (n === 3) { B.g.rotation.set(.3, Math.PI, .16); B.g.scale.setScalar(.68); }   // like banderillas: out to the sides, the middle stays clear
  b.root.add(B.g); s.planted.push(B); G.fx?.spawn?.('sparks', { x: b.pos.x, y: 1.4, z: b.pos.z }, {});
}
function fling(G, e, why) { // the chair spins: they all come out, and she is standing right there
  const s = st(G, e), b = G.boss, n = s.stack; if (!n) return; s.stack = 0; s.esc = 0; s.spin = 0;
  G.bus.emit('unsubscribe', { n, emp: e });
  if (why === 'spin') {
    G.say?.('boss', 'You have been unsubscribed.', { force: true, mute: b.phase !== 2 }); G.sfx?.('banner_shut', { pos: b.pos }); G.shake?.(.35, .3);
    G.combat?.strike?.({ shape: 'circle', at: { x: b.pos.x, z: b.pos.z }, r: 4.6, delay: .06, dmg: 11 * n, kb: 8, mark: false, fx: 'impact', color: 0xff3d8b, atk: ATK });
    s.unsubT = .55; chat(G, e, 'unsub');
  }
  for (const B of s.planted) {
    if (why !== 'spin' || G.headless) { B.g.parent?.remove(B.g); B.geo.dispose(); continue; }
    G.scene.attach(B.g); const a = Math.random() * TAU, v = 7 + Math.random() * 5; B.v = { x: Math.sin(a) * v, y: 4 + Math.random() * 3, z: Math.cos(a) * v }; B.w = 9 + Math.random() * 8; B.life = 1.5; B.want = .25; s.flying.push(B);
  }
  s.planted.length = 0;
}
function escalate(G, e) { // three reminders and no answer
  const s = st(G, e), b = G.boss; bark(G, e, 'land'); chat(G, e, 'esc'); G.sfx?.('banner_shut', { pos: b.pos, vol: 1 }); G.sfx?.('hit_heavy', { pos: b.pos });
  G.combat?.hurtBoss?.(38, { move: { id: 'escalate', name: 'ESCALATED', poise: 60 }, emp: e, back: true, heavy: true }); G.shake?.(.7, .5); G.hitstop?.(.12); G.fx?.spawn?.('impact', { x: b.pos.x, y: 1.2, z: b.pos.z }, { r: 2.4, color: 0xff2f4e, big: true });
  fling(G, e, 'burst');
}

// the glowing line her wheels leave on the floor: you SEE that she always goes the same way round, and where she'll be next
const TN = 84;
function makeTrail(G) {
  const geo = new THREE.BufferGeometry(), P = new Float32Array(TN * 4 * 3), C = new Float32Array(TN * 4 * 3), I = [];
  for (let i = 0; i < TN - 1; i++) for (const o of [0, 2]) { const a = i * 4 + o, b = a + 4; I.push(a, a + 1, b, a + 1, b + 1, b); }
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.BufferAttribute(C, 3)); geo.setIndex(I);
  const m = new THREE.Mesh(geo, K.trailMat || (K.trailMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })));
  m.frustumCulled = false; m.renderOrder = 3; G.scene.add(m); return { m, geo, P, C, pts: [], n: 0 };
}
function trailStep(G, e, s, dt) {
  const t = s.tr || (s.tr = makeTrail(G)), x = e.pos.x, z = e.pos.z, l = t.pts[0], now = G.t;
  if (!l || (x - l.x) ** 2 + (z - l.z) ** 2 > .03) { const dx = l ? x - l.x : 0, dz = l ? z - l.z : 1, q = Math.hypot(dx, dz) || 1; const jump = l && q > 2.5; t.pts.unshift({ x, z, nx: dz / q, nz: -dx / q, t: now, v: jump ? 0 : clamp(q / Math.max(.004, now - l?.t || .016) / 9, 0, 1) }); if (t.pts.length > TN) t.pts.pop(); }
  const { P, C } = t; const hot = s.esc > 0 || s.sprintT > 0;
  for (let i = 0; i < TN; i++) { const p = t.pts[Math.min(i, t.pts.length - 1)], k = p ? Math.max(0, 1 - (now - p.t) / 1.7) ** 1.6 * p.v : 0; for (let c = 0; c < 4; c++) { const o = (i * 4 + c) * 3, sd = c < 2 ? -.13 : .13, w = (c % 2 ? 1 : -1) * (.014 + .02 * k); P[o] = p.x + p.nx * (sd + w); P[o + 1] = .024; P[o + 2] = p.z + p.nz * (sd + w); C[o] = 2.6 * k; C[o + 1] = (hot ? 1.1 : .28) * k; C[o + 2] = (hot ? .2 : 1.25) * k; } }
  t.geo.attributes.position.needsUpdate = t.geo.attributes.color.needsUpdate = true;
}
function cleanup(G, e) {
  const s = e.rh; if (!s) return; fling(G, e, 'gone'); if (s.tr) { G.scene.remove(s.tr.m); s.tr.geo.dispose(); s.tr = null; } for (const B of s.flying) { G.scene.remove(B.g); B.geo.dispose(); } s.flying.length = 0; for (const f of s.off) f(); s.off.length = 0;
}

// how she moves: a speed skater's crouch, one hand on the small of her back, leaning into the curve. The dodge is a pirouette, not a roll
function skate(G, e, rig, dt) {
  const s = e.rh, j = rig.j; if (!s || !j?.hipL || !(dt > 0)) return;
  if (G.state !== 'fight' && G.state !== 'view') return;                                                    // scenes pose her themselves
  if (j.hips.position.y !== s.hy) j.hips.position.y += SOLE; s.hy = j.hips.position.y;                      // she stands on her wheels, not in the floor
  const w = s.sk || (s.sk = { ph: 0, k: 0, lean: 0, h: 0, a: 0 });
  const v = Math.hypot(e.vel.x, e.vel.z), free = e.state === 'free' || e.state === 'block' || e.state === 'enter', rolling = e.state === 'roll', want = free ? clamp((v - 1) / 3, 0, 1) : rolling ? 1 : 0;
  w.k = rolling ? 1 : damp(w.k, want, want > w.k ? 13 : 10, dt);
  const h = v > .8 ? Math.atan2(e.vel.x, e.vel.z) : w.h, tr = clamp(wrap(h - w.h) / dt, -6, 6); w.h = h; w.a = damp(w.a, tr, 9, dt);
  w.lean = damp(w.lean, free ? clamp(-w.a * v * .016, -.6, .6) * (e.sprinting ? 1 : 0) : 0, 8, dt); rig.root.rotation.z = w.lean;
  if (w.k < .01) return; w.ph += dt * (2.6 + v * .5); const k = w.k, p = Math.sin(w.ph), H = rig.rest.hipsY || .95;
  const mix = (b, x, y, z) => { const r = b.rotation; r.x += (x - r.x) * k; r.y += (y - r.y) * k; r.z += (z - r.z) * k; }, mv = (y, x) => { j.hips.position.y += (H + y - j.hips.position.y) * k; j.hips.position.x += (x - j.hips.position.x) * k; };
  const leg = (S, d, q) => { const a = -1.02 + 1.3 * q, b = 1.28 - 1.06 * q; mix(j['hip' + S], a, 0, d * (.07 + .6 * q)); mix(j['kn' + S], b, 0, 0); mix(j['ft' + S], -(a + b), d * .3 * q, d * -.3 * q); };
  if (rolling) { const q = clamp(e.t / .5, 0, 1), sp = 1 - (1 - q) ** 2; rig.root.rotation.y = e.yaw + sp * TAU * s.dir; mv(-.24 * Math.sin(Math.min(1, q * 1.2) * Math.PI), 0); mix(j.hips, .12, 0, 0); leg('L', 1, .12); leg('R', -1, .55 * Math.sin(q * Math.PI)); mix(j.spine, .3, 0, 0); mix(j.chest, .2, .3 * s.dir, 0); mix(j.shL, -1.1, 0, .35); mix(j.elL, -1.6, 0, 0); mix(j.shR, -.9, 0, -.9); mix(j.elR, -.7, 0, 0); s.hy = j.hips.position.y; return; }
  const L = Math.max(0, p) ** .8, Q = Math.max(0, -p) ** .8; mv(-.2, p * .05); mix(j.hips, .1, p * .16, p * -.07); leg('L', 1, L); leg('R', -1, Q);
  mix(j.spine, .42, p * -.12, 0); mix(j.chest, .3, p * -.1, 0); mix(j.neck, -.3, 0, 0); mix(j.head, -.32, 0, 0);
  mix(j.shL, .72, .3, .3); mix(j.elL, -1.35, 0, 0); mix(j.shR, -.55 + p * .1, 0, -.42); mix(j.elR, -1.15, 0, 0); s.hy = j.hips.position.y;
}
function hitBack(G, e, m) {
  if (m.id !== 'circleback' || around(G, e).rear < BACK - .5) return;
  G.combat?.hurtBoss?.(9, { move: { id: 'backstab', name: 'JUST CIRCLING BACK', poise: 14 }, emp: e, back: true }); G.shake?.(.3, .25); plant(G, e);
}
function onUpdate(G, e, dt) {
  const s = st(G, e), b = G.boss; if (!b || !(dt > 0)) return; e.noReflex = !!s.retro || !!s.tunnel && G.t - s.orbiting < .1 && around(G, e).rear > 1.3;   // past your shoulder she only has eyes for your back, not for the floor
  if (!s.off.length) { const gone = () => { if (G.emp !== e) cleanup(G, e); }; s.off.push(G.bus.on('empEnter', gone), G.bus.on('state', d => { if (d.to === 'title') cleanup(G, e); }), G.bus.on('empDead', () => fling(G, e, 'gone')), G.bus.on('half', () => fling(G, e, 'gone'))); }
  // does he spin? (only a real whirl counts, not turning after her)
  if (b.atk) s.atkT = G.t;
  if (s.lastYaw != null) { const d = wrap(b.yaw - s.lastYaw), r = d / dt; if (Math.abs(r) > 4.4) { if (s.spin * d < 0) s.spin = 0; s.spin += d; } else s.spin *= Math.exp(-dt * 1.6); if (b.phase === 2 && b.coil > .2) s.spin += 7 * dt; if (s.stack && Math.abs(s.spin) > 4.9) fling(G, e, 'spin'); }   // the wire has no chair: coiling up counts, as on Dale's cord
  s.lastYaw = b.yaw;
  if (s.stack) b.dizzy = Math.max(b.dizzy || 0, .13 * s.stack);       // unanswered reminders weigh on you: he turns more slowly
  if (s.unsubT > 0 && (s.unsubT -= dt) <= 0 && e.hp > 0) bark(G, e, 'unsub');
  if (s.esc > 0 && (s.esc -= dt) <= 0) escalate(G, e);
  if (G.headless) return;
  const w = e.rig?.rhonda || e.rig?.userData?.rhonda, v = Math.hypot(e.vel?.x || 0, e.vel?.z || 0);
  if (w?.banner) { const act = e.state === 'attack'; w.banner.want = act ? 1.12 : e.state === 'exhausted' ? .12 : .42 + .4 * clamp(v / 8, 0, 1); w.banner.k = act ? 26 : 7; w.banner.wind = .15 + .85 * clamp(v / 8, 0, 1); if (act && !w.act) G.sfx?.('banner_open', { pos: e.pos, vol: .5, rate: 1.25 }); w.act = act; w.banner.update(dt); }
  trailStep(G, e, s, dt);
  for (const B of s.planted) { if (s.esc > 0) B.g.visible = (s.esc * 9 | 0) % 3 !== 0; B.wind = .5 + clamp(Math.abs(b.yawV || 0) / 5, 0, 1); B.update(dt); }
  for (let i = s.flying.length - 1; i >= 0; i--) { const B = s.flying[i]; B.life -= dt; B.v.y -= 16 * dt; B.g.position.x += B.v.x * dt; B.g.position.y = Math.max(.1, B.g.position.y + B.v.y * dt); B.g.position.z += B.v.z * dt; if (B.g.position.y > .12) B.g.rotation.z += B.w * dt; B.update(dt); if (B.life <= 0) { G.scene.remove(B.g); B.geo.dispose(); s.flying.splice(i, 1); } }
}

// round and round. Returns 'behind' as soon as she has your back, or why she gave up
function* orbit(G, e, AI, { r = 2.75, max = 3, need = BACK, sprint = true } = {}) {
  const s = st(G, e), t0 = G.t; let sfx = 0, a0 = around(G, e).a;
  while (G.t - t0 < max) {
    const b = G.boss, o = around(G, e), tang = o.a + s.dir * Math.PI / 2, err = clamp((o.d - r) / 1.5, -1, 1);
    // skates: she can't turn on the spot, so she leans into the line and the walls push her in
    let mx = Math.sin(tang) - Math.sin(o.a) * err * .95, mz = Math.cos(tang) - Math.cos(o.a) * err * .95;
    const hx = G.arena.hx - 1, hz = G.arena.hz - 1; if (Math.abs(e.pos.x) > hx && mx * e.pos.x > 0) mx *= .1; if (Math.abs(e.pos.z) > hz && mz * e.pos.z > 0) mz *= .1;
    const l = Math.hypot(mx, mz) || 1; e.pad.mx = mx / l; e.pad.mz = mz / l; e.pad.sprint = sprint && e.st > 6; s.orbiting = G.t;
    if (o.rear > need && o.d < r + 1.2) return 'behind';
    if (e.st < 8) return 'tired';
    if (e.state !== 'free') return 'hurt';
    if ((sfx -= G.dt) <= 0) { sfx = .9; G.sfx?.('skate_carve', { pos: e.pos, vol: .35, rate: .95 + G.rng() * .15 }); }
    yield;
  }
  return 'time';
}

function* brain(G, e, AI) {
  const s = st(G, e);
  if (s.style === 'feedback') { yield* AI.wait(.3); bark(G, e, 'feedback'); chat(G, e, 'feedback'); }
  while (true) {
    if (s.style === 'agile') yield* agile(G, e, AI, s); else yield* loop(G, e, AI, s);
    yield;
  }
}
function* loop(G, e, AI, s) {
  if (e.hp < e.maxHp * .42 && e.heals > 0) { if (yield* AI.retreat(9)) yield* AI.heal(); return; }
  if (G.t - (s.go ?? -9) < .8 && e.st > 16 && G.boss.atk) {              // dodged it: now, while he's still in his follow-through
    s.go = -9; s.tunnel = true; const q = yield* orbit(G, e, AI, { max: 1.3, r: 2.5 }); s.tunnel = false; if (q === 'behind') { yield* backstab(G, e, AI, s); return; }
  }
  if (e.st < 30) { yield* AI.strafe(.4 + G.rng() * .35, s.dir, { dist: 4.6 }); return; }
  if (around(G, e).d > 6.5) yield* AI.approach(3.6, { sprint: true });
  // the boss is winded or staggered: even she knows that's an opening
  if (AI.opening() > .7 && around(G, e).rear < 1.5 && around(G, e).d < 4.5 && G.rng() < .5) { yield* AI.punish(); return; }
  s.tunnel = G.rng() < (s.style === 'loop' ? .92 : .7);
  // he's busy with a blow: all the way round. He just sits there and turns after her: half a lap, a poke in passing, and on she goes
  const idle = G.t - (s.atkT ?? -9) > 1.5, got = yield* orbit(G, e, AI, { max: idle ? .75 + G.rng() * .7 : 2.4 + G.rng() }); s.tunnel = false;
  if (got === 'behind') { yield* backstab(G, e, AI, s); return; }
  if (got === 'tired') { yield* AI.retreat(5); yield* AI.wait(.7 + G.rng() * .5); return; }
  s.laps = (s.laps || 0) + 1; if (s.laps === 4) chat(G, e, s.style === 'feedback' ? 'feedback' : s.style === 'pivot' ? 'pivot' : 'loop');
  if (got === 'hurt') return;
  if (idle && !G.boss.atk) {
    s.foiled += .34; if (s.style === 'pivot' && G.rng() < .3) { s.dir *= -1; bark(G, e, 'pivot', e.def.lines.pivot[0]); }
    if (G.rng() < .22) { if (G.rng() < .4) bark(G, e, 'review'); if (yield* AI.approach(1.6, { sprint: true, bend: s.dir * .9 })) yield* AI.move('review'); return; }
    if (yield* AI.approach(1.7, { sprint: true, bend: s.dir * .9 })) yield* AI.combo(3, 'touch'); return;
  }
  // he keeps facing her. She hasn't got a plan B, only a louder plan A
  s.foiled++;
  if (s.style === 'pivot' || (s.foiled >= 4 && s.style !== 'loop')) { s.dir *= -1; bark(G, e, 'pivot', e.def.lines.pivot[0]); s.foiled = 0; }
  if (G.rng() < .34) { bark(G, e, 'review'); yield* AI.approach(1.7); yield* AI.move('review'); }
  else { if (yield* AI.approach(1.8, { sprint: true })) yield* AI.combo(1 + (G.rng() < .5 ? 1 : 0), 'touch'); }
}
function* backstab(G, e, AI, s) {
  if (around(G, e).rear < BACK - .45) return;                         // he turned round in time
  yield* AI.move('circleback');
  if (s.style !== 'loop' && G.rng() < .4) s.dir *= -1;
}
function* agile(G, e, AI, s) {
  s.sprintN++; if (s.sprintN === 1) { bark(G, e, 'agile'); chat(G, e, 'agile'); } else bark(G, e, 'sprint');
  s.sprintT = 9; const end = G.t + 9;
  while (G.t < end) { e.st = Math.max(e.st, 55); s.sprintT = end - G.t; yield* loop(G, e, AI, s); if (G.rng() < .3) s.dir *= -1; yield; }
  s.sprintT = 0; yield* AI.retreat(4.5); bark(G, e, 'retro'); chat(G, e, 'retro'); s.retro = true; const t1 = G.t; while (G.t - t1 < 3.2 && e.state === 'free') { e.pad.mx = e.pad.mz = 0; yield; } s.retro = false;
}

export default {
  id: 'rhonda', order: 3, hint: 'She only wants your back. Every hit there leaves a reminder, and the third one hurts. Hold {spin}: they all fly off.', name: 'RHONDA BOUT', title: 'Project Manager', years: 3, hp: 100, stamina: 100, heals: 2, forces2: false,
  voice: 'jessica', how: 'bright, relentless',
  look, brain, speed: 1.06, roll: { cost: 24, dur: .62, inv: .37, dist: 5.8, rec: .3, anim: 'dash' },   // skates can't brake: she glides past where she wanted to stop
  start(G, e) { st(G, e); if (!G.headless && e.rig?.update) { const up = e.rig.update; e.rig.update = dt => { up(dt); skate(G, e, e.rig, dt); }; } }, update: onUpdate, end: cleanup,
  onHit: hitBack,                                                    // her blow landed: from behind it leaves a reminder in your chair
  onDodge(G, e) { const s = st(G, e); s.go = G.t; const a = around(G, e).a - G.boss.yaw; if (s.style !== 'loop' && Math.abs(wrap(a)) > .5) s.dir = Math.sign(wrap(a)); },
  onExhausted(G, e) { G.sfx?.('banner_shut', { pos: e.pos, vol: .6 }); },
  viewUpdate(G, e, dt) { const w = e.rig.rhonda; if (w?.banner) { w.banner.want = .85; w.banner.wind = .8; w.banner.update(dt); } },
  skill: { react: .3, dodge: .7, greed: .4, spacing: 3.4, aggression: .75, whiff: .18, learn: .4, through: .6 },
  moves: [
    { id: 'touch', type: 'light', name: 'Quick touch base', range: 1.9, lunge: 1.6, windup: .3, active: .1, recover: .34, dmg: 11, stamina: 12, chain: 'follow', anim: 'thrust' },
    { id: 'follow', type: 'light', name: 'Follow-up', range: 1.9, lunge: 1, windup: .22, active: .1, recover: .3, dmg: 12, stamina: 14, chain: 'upsell', anim: 'slashL' },
    { id: 'upsell', type: 'light', name: 'Action item', range: 2.0, lunge: 1.2, windup: .26, active: .1, recover: .52, dmg: 13, stamina: 16, anim: 'slashR' },
    { id: 'circleback', type: 'special', name: 'JUST CIRCLING BACK', range: 2.0, lunge: 3.2, windup: .4, active: .14, recover: .62, dmg: 17, stamina: 22, anim: 'thrust', when: (G, e) => around(G, e).rear > BACK ? 1 : 0 },
    { id: 'review', type: 'heavy', name: 'Three-sixty review', range: 2.1, lunge: .8, windup: .45, active: .3, recover: .62, dmg: 21, stamina: 26, arc: 6.2, anim: 'spin' },
  ],
  lines: {
    enter: ['Hi Will! Just circling back.', 'Did you get my last seven emails?', 'So. Where are we on this?'],
    hit: ['Okay. That is a blocker.', 'Flagging that as a risk.', 'We are slipping.'],
    land: ['Per my last stab.', 'Quick touch base.', 'And that is a deliverable.'],
    dodge: ['Out of scope.', 'Let us park that.', 'Not on the roadmap.'],
    heal: ["Let's take this offline.", 'Adding some buffer to the timeline.'],
    exhausted: ['I am... at capacity.', 'No... bandwidth.'],
    lowhp: ['Everything is green. Everything is green.'],
    taunt: ['Do you have a hard stop?', 'Can I get a status from you?', "I'll keep circling until somebody decides something."],
    phase2: ['That was not in the project plan.'],
    remind1: ['Just circling back!'],
    remind2: ['Second reminder!'],
    remind3: ["Final reminder. I'm escalating this."],
    unsub: ['Did you just unsubscribe?'],
    pivot: ["Let's pivot!"],
    feedback: ["I've had feedback about always going left."],
    review: ["Let's do a three-sixty review!"],
    agile: ["We've gone agile. Sprint one!"],
    sprint: ['Next sprint!'],
    retro: ['Retrospective. What went well?', 'What could we do better?'],
    die: ['Well. That was the deadline.', "I'll circle ba..."],
    win: ["Told you I'd circle back.", 'Hi all. Just circling back on the layoffs.'],
  },
};
export { makeBanner, kit as rhondaKit, PLANTS, wrap };
