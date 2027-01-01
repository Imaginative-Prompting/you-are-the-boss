// EMPLOYEE 2 - BRADLEY CLOSE, Senior Account Executive (s55)
// GAG: takes a client call in the middle of the boss fight, one finger up at you. "One second, Will."
// How he plays: the GREEDY one. Every opening he takes one hit too many, and every time you let him get away with it
// he takes one more. Bait him. When his phone rings he answers it: hit him in the call and the deal is dead (he tilts and
// swings at anything), let him finish and it's CLOSED (bell, commission, he's back on his feet).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const C = { vest: '#1b2c4d', shirt: '#eaf1fb', chino: '#b99b6a', shoe: '#5a2f1a', hair: '#6b4320', skin: '#e2ab88',
  bag: 0xa01828, bagDark: 0x24090d, steel: 0xdfe4ec, gold: 0xffc53d, call: 0x2fe07a, dead: 0xff3b4e };
const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .55, metalness: 0, ...o });
const mesh = (geo, mat, p, r, s) => { const m = new THREE.Mesh(geo, mat); if (p) m.position.set(p[0], p[1], p[2]); if (r) m.rotation.set(r[0], r[1], r[2]); if (s) m.scale.set(s[0], s[1], s[2]); m.castShadow = true; return m; };
const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.userData = { c }; return t; };

// everything that doesn't move on its own becomes two meshes (matt + metal, colours in the vertices): draw calls are for the fight
const MATT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: 0 }), METAL = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .22, metalness: 1 });
function bake(g) {
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), lots = [[], []], gone = [], v = new THREE.Matrix4();
  g.traverse(o => { if (!o.isMesh || o.userData.live || !o.material.isMeshStandardMaterial || o.material.map) return; let q = o.parent; while (q && q !== g) { if (q.userData.live) return; q = q.parent; }
    const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); geo.applyMatrix4(v.multiplyMatrices(inv, o.matrixWorld)); const n = geo.attributes.position.count, c = new Float32Array(n * 3), k = o.material.color; for (let i = 0; i < n; i++) { c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b; }
    for (const a of Object.keys(geo.attributes)) if (a !== 'position' && a !== 'normal') geo.deleteAttribute(a); geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); lots[o.material.metalness > .5 ? 1 : 0].push(geo); gone.push(o); });
  gone.forEach(o => o.parent.remove(o));
  lots.forEach((l, i) => { if (!l.length) return; const m = new THREE.Mesh(mergeGeometries(l), i ? METAL : MATT); m.castShadow = true; m.receiveShadow = true; g.add(m); });
  return g;
}

// ---------- the driver: a greatsword that is a golf club (handle at 0, shaft along +Y, face towards +Z)
function makeDriver() {
  const g = new THREE.Group(); g.name = 'driver';
  const steel = M(C.steel, { metalness: 1, roughness: .18 }), rubber = M(0x15161a, { roughness: .85 }), carbon = M(0x14161c, { roughness: .22, metalness: .55 }),
    gold = M(C.gold, { metalness: 1, roughness: .25 }), white = M(0xf4f6fa, { roughness: .4 });
  g.add(mesh(new THREE.CylinderGeometry(.021, .016, .34, 12), rubber, [0, .04, 0]));
  for (let i = 0; i < 6; i++) g.add(mesh(new THREE.TorusGeometry(.0205, .0035, 6, 14), white, [0, -.1 + i * .05, 0], [Math.PI / 2 + .35, 0, 0]));
  g.add(mesh(new THREE.SphereGeometry(.024, 12, 8), gold, [0, -.14, 0]));
  g.add(mesh(new THREE.CylinderGeometry(.0105, .0135, 1.12, 10), steel, [0, .76, 0]));
  for (let i = 0; i < 9; i++) g.add(mesh(new THREE.CylinderGeometry(.0155, .0155, .008, 10), steel, [0, .34 + i * .1, 0]));
  g.add(mesh(new THREE.CylinderGeometry(.017, .026, .1, 10), gold, [0, 1.3, .0]));
  // the head: three times life size, because he is in sales
  const head = new THREE.Group(); head.position.set(.085, 1.385, .035); head.rotation.z = Math.PI - .12; head.scale.set(1.14, 1, 1); g.add(head);
  const pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14 * Math.PI / 2; pts.push(new THREE.Vector2(Math.cos(t) * .2, Math.sin(t) * .115)); }
  const crown = mesh(new THREE.LatheGeometry(pts, 28), carbon, [0, 0, -.02], [0, 0, 0], [1, 1, 1.05]); head.add(crown);
  head.add(mesh(new THREE.CylinderGeometry(.2, .185, .05, 28), gold, [0, -.02, -.02], null, [1, 1, 1.05]));
  head.add(mesh(new THREE.CylinderGeometry(.185, .12, .045, 28), carbon, [0, -.065, -.02], null, [1, 1, 1.05]));
  const face = mesh(new THREE.BoxGeometry(.34, .13, .035), steel, [0, .0, .165]); head.add(face);
  for (let i = 0; i < 5; i++) head.add(mesh(new THREE.BoxGeometry(.2, .005, .006), rubber, [0, -.04 + i * .02, .184]));
  const sweet = mesh(new THREE.CircleGeometry(.036, 20), new THREE.MeshBasicMaterial({ color: C.gold }), [0, .0, .189]); sweet.castShadow = false; head.add(sweet);
  const soleT = canvasTex(256, 128, (x, w, h) => { x.fillStyle = '#14161c'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffc53d'; x.font = 'bold 54px Georgia,serif'; x.textAlign = 'center'; x.fillText('CLOSER', w / 2, 62); x.font = '20px Georgia,serif'; x.fillText('10.5°  STIFF', w / 2, 94); });
  head.add(mesh(new THREE.CircleGeometry(.118, 24), new THREE.MeshStandardMaterial({ map: soleT, roughness: .3, metalness: .4 }), [0, -.0885, -.02], [Math.PI / 2, 0, Math.PI]));
  sweet.userData.live = true; g.userData = { head, sweet, tip: new THREE.Vector3(0, 1.4, .1) };
  return bake(g);
}

// ---------- the bag on his back, clubs rattling like a quiver, and the Q4 flag flying over his shoulder like a samurai banner
function makeBag() {
  const g = new THREE.Group(); g.name = 'golfbag';
  const red = M(C.bag, { roughness: .42 }), white = M(0xf2efe8, { roughness: .5 }), dark = M(C.bagDark, { roughness: .7 }), steel = M(C.steel, { metalness: 1, roughness: .2 }), gold = M(C.gold, { metalness: 1, roughness: .3 });
  g.add(mesh(new THREE.CylinderGeometry(.125, .11, .72, 20), red, [0, 0, 0], null, [1, 1, .88]));
  for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(.035, .66, .2), white, [.075 * s, 0, -.02]));
  g.add(mesh(new THREE.TorusGeometry(.128, .017, 8, 24), dark, [0, .36, 0], [Math.PI / 2, 0, 0], [1, .88, 1]));
  g.add(mesh(new THREE.TorusGeometry(.114, .015, 8, 24), dark, [0, -.355, 0], [Math.PI / 2, 0, 0], [1, .88, 1]));
  g.add(mesh(new THREE.BoxGeometry(.15, .24, .07), red, [0, -.13, -.12])); g.add(mesh(new THREE.BoxGeometry(.13, .012, .075), gold, [0, -.02, -.122]));
  const patch = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#f2efe8'; x.fillRect(0, 0, w, h); x.fillStyle = '#a01828'; x.textAlign = 'center'; x.font = 'bold 40px Georgia,serif'; x.fillText('PRESIDENT’S', w / 2, 96); x.font = 'bold 74px Georgia,serif'; x.fillText('CLUB', w / 2, 168); x.font = '24px Georgia,serif'; x.fillText('(regional)', w / 2, 208); x.lineWidth = 8; x.strokeStyle = '#a01828'; x.strokeRect(12, 12, w - 24, h - 24); });
  g.add(mesh(new THREE.PlaneGeometry(.13, .13), new THREE.MeshStandardMaterial({ map: patch, roughness: .6 }), [0, .15, -.114], [0, Math.PI, 0]));
  g.add(mesh(new THREE.TorusGeometry(.222, .013, 6, 36), dark, [0, -.06, .187], [-.2, Math.PI / 2, 0], [1, 1.45, 1.7])); // the strap runs right around him
  g.add(mesh(new THREE.BoxGeometry(.05, .034, .016), gold, [0, -.016, .417], [-.2, 0, 0]));
  const clubs = new THREE.Group(); clubs.position.y = .3; clubs.userData.live = true; g.add(clubs);
  const spots = [[-.06, .03, .16, -.1], [.055, .04, .2, .12], [-.02, -.05, .27, .03], [.065, -.035, .14, .06], [-.075, -.02, .1, -.16]];
  spots.forEach(([x, z, h, tilt], i) => {
    const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.z = -tilt; clubs.add(c);
    c.add(mesh(new THREE.CylinderGeometry(.0065, .0065, .34 + h, 6), steel, [0, .12 + h / 2, 0]));
    if (i === 2) { c.add(mesh(new THREE.SphereGeometry(.066, 16, 12), M(0x1d4fa0, { roughness: .8 }), [0, .33 + h, .02], null, [1, .95, 1.25])); c.add(mesh(new THREE.SphereGeometry(.022, 10, 8), white, [0, .4 + h, .02])); } // head cover with a pompom
    else c.add(mesh(new THREE.BoxGeometry(.026, .062, .085), steel, [0, .3 + h, .03], [.35, 0, .1]));
  });
  // the flag
  const pole = new THREE.Group(); pole.userData.live = true; pole.position.set(-.05, .3, .0); pole.rotation.z = .16; g.add(pole);
  pole.add(mesh(new THREE.CylinderGeometry(.009, .009, 1.05, 8), white, [0, .5, 0])); pole.add(mesh(new THREE.SphereGeometry(.02, 10, 8), gold, [0, 1.04, 0]));
  const fg = new THREE.PlaneGeometry(.5, .32, 12, 5); fg.translate(.25, 0, 0);
  const ft = canvasTex(512, 328, (x, w, h) => { x.fillStyle = '#d21f35'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(0,0,0,.14)'; x.fillRect(0, 0, 26, h); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '900 190px Georgia,serif'; x.fillText('Q4', w / 2 + 8, 206); x.font = 'bold 40px Georgia,serif'; x.fillText('OR ELSE', w / 2 + 8, 276); });
  const flag = mesh(fg, new THREE.MeshStandardMaterial({ map: ft, roughness: .7, side: THREE.DoubleSide, emissive: 0x4a0710, emissiveIntensity: .35 }), [0, .86, 0]); pole.add(flag);
  g.userData = { clubs, pole, flag, base: fg.attributes.position.array.slice() };
  bake(clubs); pole.remove(flag); bake(pole); pole.add(flag);
  return bake(g);
}

// ---------- the phone (a slab with a green heart) and the deal card that floats over his head while he's on it
function makePhone() {
  const g = new THREE.Group(); g.name = 'phone';
  g.add(mesh(new THREE.BoxGeometry(.078, .16, .013), M(0x101216, { roughness: .25, metalness: .6 })));
  const scr = mesh(new THREE.PlaneGeometry(.068, .146), new THREE.MeshBasicMaterial({ color: C.call }), [0, 0, .0072]); scr.castShadow = false; g.add(scr);
  g.userData = { scr }; g.visible = false; return g;
}
const STAGES = ['LEAD', 'DEMO', 'NEGOTIATION', 'CLOSED'];
function makeCard() {
  const c = document.createElement('canvas'); c.width = 640; c.height = 232; const x = c.getContext('2d');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); s.scale.set(2.1, .761, 1); s.center.set(.5, 0); s.visible = false; s.renderOrder = 40;
  const F = (w, z) => `${w} ${z}px "Segoe UI","Open Sans",Inter,system-ui,sans-serif`;
  const rr = (a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); };
  const money = n => '$' + Math.round(n).toLocaleString('en-US');
  const draw = d => {
    x.clearRect(0, 0, 640, 232);
    const lost = d.mode === 'lost', won = d.mode === 'won', ring = d.mode === 'ring';
    x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = 16; x.shadowOffsetY = 4; x.fillStyle = lost ? '#3a0d13' : won ? '#3a2c06' : '#1f2430'; rr(14, 12, 612, 200, 18); x.fill(); x.shadowColor = 'transparent';
    x.lineWidth = 3; x.strokeStyle = lost ? '#ff3b4e' : won ? '#ffc53d' : '#2fe07a'; x.stroke();
    x.fillStyle = lost ? '#ff3b4e' : won ? '#ffc53d' : '#2fe07a'; x.beginPath(); x.arc(66, 66, 30 + (ring ? Math.sin(d.t * 22) * 4 : 0), 0, 7); x.fill();
    x.fillStyle = '#fff'; x.save(); x.translate(66, 66); x.rotate(lost ? 2.35 : ring ? Math.sin(d.t * 30) * .35 : 0); x.lineWidth = 9; x.lineCap = 'round'; x.strokeStyle = '#fff'; x.beginPath(); x.arc(0, 8, 17, Math.PI * 1.17, Math.PI * 1.83); x.stroke(); x.restore();
    x.textAlign = 'left'; x.fillStyle = '#fff'; x.font = F(700, 42); x.fillText(ring ? 'Incoming call' : lost ? 'CLOSED: LOST' : won ? 'CLOSED: WON' : 'Closing…', 112, 62);
    const tip = d.mode === 'talk' && d.t % 2.6 > 1.1; x.fillStyle = tip ? '#ffd66b' : 'rgba(255,255,255,.85)'; x.font = F(tip ? 700 : 500, 29); x.fillText(lost ? 'Reason: loud noises' : won ? (d.own ? 'You bought your own software' : 'Commission: health + stamina') : tip ? 'HIT HIM BEFORE HE CLOSES' : d.who, 112, 102);
    x.textAlign = 'right'; x.fillStyle = lost ? '#ff8c97' : '#fff'; x.font = F(700, 38); const val = money(d.value); x.fillText(val, 604, 60); if (lost) { const w = x.measureText(val).width; x.fillStyle = '#ff3b4e'; x.fillRect(604 - w - 4, 46, w + 8, 6); }
    for (let i = 0; i < 4; i++) { const a = 40 + i * 142, k = Math.max(0, Math.min(1, d.k * 4 - i)); x.fillStyle = 'rgba(255,255,255,.13)'; rr(a, 124, 134, 26, 6); x.fill(); if (k > 0) { x.fillStyle = lost ? '#ff3b4e' : won || i === 3 ? '#ffc53d' : '#2fe07a'; rr(a, 124, Math.max(12, 134 * k), 26, 6); x.fill(); }
      x.textAlign = 'center'; x.fillStyle = d.k * 4 > i ? '#fff' : 'rgba(255,255,255,.45)'; x.font = F(700, i === 2 ? 18 : 22); x.fillText(STAGES[i], a + 67, 182); }
    t.needsUpdate = true;
  };
  s.userData = { draw }; return s;
}

const CV = new THREE.Vector3();
const BALL = new THREE.SphereGeometry(.055, 16, 12), BALLM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .35, emissive: 0xffffff, emissiveIntensity: .25 });
const CALLERS = ['A very big client', 'Procurement, 9th floor', 'Someone from the golf course', 'The competition', 'A prince with an inheritance', 'Wrong number (still counts)'];
const ball = () => { const b = new THREE.Mesh(BALL, BALLM); b.scale.setScalar(2.4); return b; };
const say = (G, e, key, i) => { const l = e.def.lines[key]; if (!l) return; const n = i ?? Math.floor(Math.random() * l.length); G.say?.(e.id, l[Math.min(n, l.length - 1)], { emp: e, kind: key }); };
const POSE = { ear: { shL: [-1.6, -.45, .36], elL: [-2.45, 0, 0], handL: [0, -.94, 0], head: [.05, -.1, -.28] }, finger: { shL: [-1.57, -.04, .03], elL: [-1.29, 0, 0], handL: [0, 1.17, 0], head: [0, 0, .06] } };
function overlay(rig, dt) {
  const R = rig.sales; if (!R || !rig.j) return; const w = R.want, sp = Math.min(1, dt * 11); R.kE = (R.kE || 0) + ((w === 'ear' ? 1 : 0) - (R.kE || 0)) * sp; R.kF = (R.kF || 0) + ((w === 'finger' ? 1 : 0) - (R.kF || 0)) * sp; R.fin.visible = R.kF > .5;
  for (const [k, P] of [[R.kF, POSE.finger], [R.kE, POSE.ear]]) if (k > .01) for (const n in P) { const r = rig.j[n]?.rotation, p = P[n]; if (!r) continue; r.x += (p[0] - r.x) * k; r.y += (p[1] - r.y) * k; r.z += (p[2] - r.z) * k; }
  if (Math.max(R.kE, R.kF) > .3) rig.curl?.('L', R.kF > R.kE ? 1 : .62);
}
// what the others type about it
const CHAT = { ring: ['is he taking a call', 'he is taking a call. in a boss fight.', 'please mute', 'classic Bradley'], won: ['\u{1F514}\u{1F514}\u{1F514}', 'he closed a deal WHILE being fired', 'who gets the commission now', 'congrats Bradley!! \u{1F514}'], lost: ['you hung up on a CLIENT', 'that was the whole quarter', 'F', 'so that was the Christmas party'], own: ['Will. you just bought your own software.', 'did he just sell us to us'] };
const crowd = (G, key, n = 1) => { if (typeof G.chat !== 'function' || !G.run?.list) return; const L = G.run.list.slice((G.run.index || 0) + 1).map(x => x.id || x), T = [...CHAT[key]]; for (let i = 0; i < n && L.length && T.length; i++) try { G.chat(L.splice(Math.floor(Math.random() * L.length), 1)[0], T.splice(Math.floor(Math.random() * T.length), 1)[0]); } catch (err) { void err; } };
const pick = a => a[Math.floor(Math.random() * a.length)];
const rnd = (a, b) => a + Math.random() * (b - a);

export default {
  id: 'sales', order: 2, name: 'BRADLEY CLOSE', title: 'Senior Account Executive', years: 1, dept: 'Sales',
  hp: 105, stamina: 105, heals: 1, forces2: false, tier: 1,
  voice: 'liam', how: 'smug, fast, salesy',
  blurb: 'Never leaves an opening on the table.',
  hint: 'Let him have two free hits. He will always come back for the third.',
  colors: { main: 0x1b2c4d, accent: C.bag },
  skill: { react: .3, dodge: .6, greed: .97, spacing: 3.1, aggression: .92, whiff: .14, learn: .3, hold: .16, healAt: .45, healDist: 6, reserve: 14, through: .3 },
  moves: [
    { id: 'chip', name: 'CHIP SHOT', type: 'light', starter: true, range: 1.9, windup: .22, active: .1, recover: .27, dmg: 12, stamina: 11, chain: 'slice', anim: 'slash1', lunge: 1.1, sfx: 'golf-swing' },
    { id: 'slice', name: 'SLICE', type: 'light', range: 1.9, windup: .2, active: .1, recover: .27, dmg: 12, stamina: 11, chain: 'hook', anim: 'slash2', lunge: .9, sfx: 'golf-swing' },
    { id: 'hook', name: 'HOOK', type: 'light', range: 2, windup: .24, active: .12, recover: .34, dmg: 14, stamina: 13, chain: 'drive', anim: 'slash3', lunge: .9, sfx: 'golf-swing' },
    { id: 'drive', name: 'THE DRIVE', type: 'heavy', starter: true, w: .3, range: 2.2, windup: .58, active: .12, recover: .62, dmg: 26, stamina: 22, chain: 'chip', anim: 'heavy', lunge: 1.2, sfx: 'golf-drive' },
    { id: 'closer', name: 'THE CLOSER', type: 'jump', w: .7, min: 3, range: 2.1, windup: .56, active: .14, recover: .72, dmg: 28, stamina: 24, anim: 'jump', lunge: 5.2, cd: 7, sfx: 'golf-drive' },
    { id: 'fore', name: 'FORE!', type: 'special', min: 5, range: 17, windup: .95, active: .1, recover: .5, dmg: 12, stamina: 20, anim: 'heavy', cd: 5, sfx: 'golf-drive', say: 'Fore!', proj: { speed: 30, r: .28, dmg: 12, mesh: () => ball() } },
  ],
  lines: {
    enter: ['Will. Bradley, from Sales. Got two minutes? I only need one.', 'I brought my own clubs.', 'I closed eleven deals this quarter. You are number twelve.'],
    hit: ['That is just an objection.', 'I am hearing a maybe.', 'Okay. So there is interest.'],
    dodge: ['Not in my budget.', 'Let us take that offline.', 'Hard pass.'],
    heal: ['Expensing this.', 'Per diem.', 'Client lunch.'],
    land: ['One more.', 'And one more.', 'And I can throw in one more.'],
    taunt: ['This price is only good today.', 'What would it take to get you out of that chair today?', 'I would ask my manager, but you fired her.'],
    lowhp: ['I can go lower.'],
    phase2: ['Okay. Strong rebrand.'],
    die: ['Put me down as a maybe.', 'I will follow up Thursday.'],
    win: ['Great news, team. I have sold the company.', 'The bad news is, I sold it twice.'],
    call: ['One second, Will. I have to take this.', 'No, great time. I am just in a meeting.', 'He is right here. He is very hands on.'],
    closed: ['Closed! Ring the bell!'],
    lost: ['That was my whole quarter!'],
    fore: ['Fore!'],
    exhausted: ['End of quarter. Always like this.'],
  },
  look(G, rig) {
    rig.dress?.({ height: 1.81, build: .46, fem: 0, age: .28, skin: C.skin, hair: { style: 'short', color: C.hair }, brows: C.hair, eyes: '#3f8fd0', hat: 'visor',
      top: { type: 'vest', color: C.vest, inner: C.shirt, pattern: 'check', sleeves: 'rolled' }, bottom: { type: 'trousers', color: C.chino }, shoes: { type: 'oxford', color: C.shoe }, lanyard: '#ff8a1f', badge: { name: 'BRADLEY', title: 'SALES' } });
    const driver = makeDriver(), bag = makeBag(), phone = makePhone(), card = makeCard();
    (rig.gripR || rig.j?.handR)?.add(driver); 
    const back = rig.back || rig.j?.chest; if (back) { bag.position.set(0, .02, -.13); bag.rotation.set(-.08, 0, -.42); back.add(bag); }
    const ear = new THREE.Group(); ear.add(mesh(new THREE.CapsuleGeometry(.013, .045, 4, 8), M(0x15171c, { roughness: .3, metalness: .5 }), [0, 0, .02], [1.2, 0, 0]));
    const led = mesh(new THREE.SphereGeometry(.008, 8, 6), new THREE.MeshBasicMaterial({ color: 0x3aa0ff }), [-.008, .006, .045]); led.castShadow = false; ear.add(led); ear.position.set(-.088, .1, .01); rig.j?.head?.add(ear);
    // a tee and a ball for FORE!, waiting in his pocket
    const tee = new THREE.Group(); tee.add(mesh(new THREE.ConeGeometry(.03, .16, 8), M(0xff8a1f), [0, .08, 0], [Math.PI, 0, 0]), mesh(BALL, BALLM, [0, .22, 0])); tee.visible = false; tee.position.set(-.28, 0, .5); rig.root?.add(tee);
    card.position.set(0, 2.72, 0); rig.root?.add(card);
    rig.sales = { driver, bag, phone, card, led, tee, t: Math.random() * 9, sx: 0, sv: 0, fx: 0, fv: 0, px: null, pz: 0, spd: 0, turn: 0, yaw: null, cd: 0 };
    // one finger up at you, then the phone at his ear: laid over whatever the body is doing
    const fin = mesh(new THREE.CapsuleGeometry(.0105, .062, 4, 8), M(new THREE.Color(C.skin)), [-.022, -.125, .004]); fin.visible = false; rig.j?.handL?.add(fin); rig.sales.fin = fin;
    phone.position.set(0, 0, 0); if (rig.j?.head) { rig.j.head.add(phone); phone.position.set(.108, .062, .045); phone.rotation.set(-.35, Math.PI / 2, 0); }
    const base = rig.update, self = this, ghost = { rig, root: rig.root, pos: rig.root.position, state: 'free' }; rig.update = dt => { base(dt); const e = rig.sales.e || ghost; if (e === ghost) ghost.yaw = rig.root.rotation.y; try { self.viewUpdate(G, e, dt); } catch (err) { void err; } overlay(rig, dt); };
  },
  // ------------------------------------------------------------------ how he plays
  start(G, e) {
    const n = G.save?.beaten?.sales || 0;
    e.sale = { t: 0, next: rnd(8, 11), calls: 0, more: 1, run: 0, tilt: 0, call: null, base: { ...e.skill }, far: 0, n }; if (e.rig?.sales) e.rig.sales.e = e;
  },
  // one loop of his head: phone > revenge > "one more" > whatever everybody does
  *brain(G, e, AI) {
    const m = e.sale, c = m.call;
    if (c && (c.mode === 'ring' || c.mode === 'talk')) return void (yield* this.onThePhone(G, e, AI, m));
    if (m.tilt > 0) { // the deal is dead: straight in and swing. No roll, no plan.
      if (AI.gap() > 1.7 && !(yield* AI.approach(1.3, { sprint: true, max: 1.8 }))) return; yield* AI.combo(4 + Math.floor(AI.rnd() * 3), 'chip'); return;
    }
    const op = AI.opening();
    if (op > .2 && AI.gap() / 8 < op + .35) { // an opening. Two are free. The third is greed, the fourth is Sales.
      if (AI.gap() > 1.5 && !(yield* AI.approach(1.3, { sprint: true, max: 1.5 }))) return;
      const safe = Math.max(1, Math.floor((AI.opening() + .1) / .42)); const ok = yield* AI.combo(Math.min(7, safe + Math.round(m.more)), 'chip');
      if (ok && AI.rnd() < .35 && e.st > 26) yield* AI.dodge();
      return;
    }
    yield* AI.default();
  },
  *onThePhone(G, e, AI, m) {
    // he paces, in little circles, at what he thinks is a polite distance. After a lost deal he goes further away first.
    const far = Math.min(12, 7.5 + m.far * 2.2);
    if (AI.gap() < far - 2) { yield* AI.retreat(far, { sprint: m.far > 0 && e.st > 30, max: 1.5, bend: .8 }); return; }
    const dir = Math.sin(m.t * .55) > 0 ? 1 : -1; yield* AI.strafe(.5 + AI.rnd() * .5, dir, { dist: far, watch: false });
    if (AI.rnd() < .25) yield* AI.wait(.35);
  },
  update(G, e, dt) {
    const m = e.sale; if (!m) return; m.t += dt; const c = m.call, S = e.skill, B = m.base, busy = c && (c.mode === 'ring' || c.mode === 'talk');
    if (m.tilt > 0 && (m.tilt -= dt) <= 0) { m.tilt = 0; m.next = Math.max(m.next, m.t + 7); }
    // got away with it: next time he stays longer. That's how you bait him.
    if (m.run && G.t - m.hitT > 1.1) { if (m.run > 1) m.more = Math.min(4.4, m.more + .8); m.run = 0; }
    // one ear on the line, one eye on you
    this.ignoresOpenings = !!busy || m.tilt > 0; S.aggression = busy ? 0 : B.aggression; S.greed = busy ? 0 : B.greed + (m.more - 1) * .35; S.spacing = busy ? 8 : B.spacing; S.react = B.react + (busy ? .1 : m.tilt > 0 ? .14 : 0); S.dodge = B.dodge - (busy ? .08 : m.tilt > 0 ? .22 : 0); e.speedMul = m.tilt > 0 ? 1.1 : m.hot > m.t ? 1.12 : 1; e.buff = m.hot > m.t ? 1.2 : 1;
    if (!c) { if (G.state === 'fight' && m.t > m.next && m.calls < 4 && (e.state === 'free' || e.state === 'block') && !(G.boss?.phase === 2 && m.calls > 1)) this.ring(G, e, m); }
    else { c.t += dt;
      if (c.mode === 'ring' && c.t > 1.25) { c.mode = 'talk'; c.t = 0; e.rig?.talk?.(2.2); G.sfx?.('click', { pos: e.pos }); say(G, e, 'call', m.calls === 1 ? 0 : undefined); }
      else if (c.mode === 'talk') { c.k = Math.min(1, c.k + dt / c.dur); c.value = c.v0 * Math.pow(c.v1 / c.v0, c.k); if (c.t > 3.2 && !c.said) { c.said = 1; e.rig?.talk?.(2.2); say(G, e, 'call', m.calls === 1 ? 1 : undefined); } if (c.k > .72 && !c.said2) { c.said2 = 1; e.rig?.talk?.(2); say(G, e, 'call', 2); } if (c.k >= 1) this.won(G, e, m, c); }
      else if (c.t > 1.7) { c.out = (c.out || 0) + dt; if (c.out > .35) m.call = null; } }
    e.salesHeavy = e.state === 'attack' && /drive|closer|fore/.test(e.cur?.m.id || '') ? Math.min(1, e.t / (e.cur.m.windup || .5)) * (e.t < e.cur.m.windup + .12 ? 1 : 0) : 0; e.salesTee = e.state === 'attack' && e.cur?.m.id === 'fore' && e.t < e.cur.m.windup;
  },
  ring(G, e, m) {
    m.calls++; const own = m.calls > 1 && Math.random() < .3 && (G.save?.runs || 0) >= 3, who = own ? 'W. Portcullis (your desk)' : pick(CALLERS);
    m.call = { mode: 'ring', t: 0, k: 0, who, own, dur: 6.2, v0: 24000 + Math.random() * 20000, v1: 380000 + Math.random() * 600000, value: 24000 };
    G.sfx?.('sales-ring', { pos: e.pos, vol: 1 }); G.bus?.emit('salesCall', { emp: e, who, stage: 'ring' }); crowd(G, 'ring');
  },
  won(G, e, m, c) {
    c.mode = 'won'; c.t = 0; c.k = 1; m.far = 0; m.next = m.t + rnd(15, 20); e.hp = Math.min(e.maxHp, e.hp + 45); e.st = e.maxSt; m.hot = m.t + 9; m.more = Math.min(4.4, m.more + 1);
    G.sfx?.('sales-bell', { pos: e.pos, vol: 1 }); G.sfx?.('keynote-cheer', { vol: .25, rate: 1.1 }); say(G, e, 'closed', 0); e.rig?.mood?.('happy'); G.fx?.spawn?.('heal', e.pos, { emp: e }); G.fx?.spawn?.('confetti', { x: e.pos.x, y: 2.2, z: e.pos.z }, {}); G.fx?.spawn?.('money', { x: e.pos.x, y: 1.6, z: e.pos.z }, {});
    if (c.own) G.combat?.hurtBoss?.(40, { emp: e, move: { id: 'invoice', name: 'INVOICE' }, from: e.pos }); G.bus?.emit('salesCall', { emp: e, who: c.who, stage: 'won', value: c.value, own: c.own }); crowd(G, c.own ? 'own' : 'won', 2);
  },
  lost(G, e, m, c) {
    c.mode = 'lost'; c.t = 0; m.far++; m.tilt = 6.5; m.next = m.t + rnd(17, 23); G.sfx?.('error', { pos: e.pos, vol: .9 }); if (e.hp > 0) say(G, e, 'lost', 0); e.rig?.mood?.('angry'); G.bus?.emit('salesCall', { emp: e, who: c.who, stage: 'lost', value: c.value }); crowd(G, 'lost', 2);
  },
  onHurt(G, e, dmg) { const m = e.sale, c = m?.call; if (!m) return; m.run = 0; m.more = Math.max(.6, m.more - 1.6); if (c && (c.mode === 'ring' || c.mode === 'talk')) this.lost(G, e, m, c); },
  onHit(G, e, move) { const m = e.sale; if (!m) return; m.run++; m.hitT = G.t; if (m.run > 2 && move?.id !== 'fore') say(G, e, 'land', Math.min(2, m.run - 3)); },
  // cloth, clubs, card: everything on him that moves by itself
  viewUpdate(G, e, dt) {
    const R = e.rig?.sales; if (!R || dt <= 0) return; R.t += dt; const T = R.t, x = e.pos?.x || 0, z = e.pos?.z || 0, yaw = e.yaw || 0;
    if (R.px == null) { R.px = x; R.pz = z; R.yaw = yaw; }
    const vx = (x - R.px) / dt, vz = (z - R.pz) / dt, fwd = vx * Math.sin(yaw) + vz * Math.cos(yaw), side = vx * Math.cos(yaw) - vz * Math.sin(yaw); R.px = x; R.pz = z;
    const sp = Math.min(12, Math.hypot(vx, vz)); R.spd += (sp - R.spd) * Math.min(1, dt * 7);
    // clubs rattle on a spring, the flag pole bends the other way
    const acc = Math.max(-1, Math.min(1, -fwd * .05)), sa = Math.max(-1, Math.min(1, side * .05));
    R.sv += ((acc - R.sx) * 170 - R.sv * 9) * dt; R.sx += R.sv * dt; R.fv += ((sa - R.fx) * 120 - R.fv * 7) * dt; R.fx += R.fv * dt;
    R.bag.visible = e.rig.gripR?.visible !== false; // sits down in your chair without the clubs
    const b = R.bag.userData; b.clubs.rotation.x = R.sx * .16 + Math.sin(T * 17) * .012 * R.spd / 6; b.clubs.rotation.z = R.fx * .2; b.pole.rotation.x = R.sx * .55; b.pole.rotation.z = .16 + R.fx * .5;
    const a = b.flag.geometry.attributes.position, B = b.base, w = .25 + R.spd * .12, f = 4.2 + R.spd * 1.5;
    for (let i = 0; i < a.count; i++) { const u = B[i * 3] * 2, v = B[i * 3 + 1]; a.setZ(i, (Math.sin(u * 5.2 - T * f + v * 3) * .06 + Math.sin(u * 9 - T * f * 1.7) * .018) * u * (.5 + w)); a.setY(i, v - u * u * Math.max(0, .1 - R.spd * .02)); }
    a.needsUpdate = true; if ((R.nrm = (R.nrm || 0) + 1) % 2) b.flag.geometry.computeVertexNormals();
    R.led.visible = (T % 1.6) < .12 || !!e.sale?.call;
    // the sweet spot burns while he winds up a big one
    const hv = e.salesHeavy || 0; R.driver.userData.sweet.scale.setScalar(1 + hv * 1.6); R.driver.userData.sweet.material.color.setHex(C.gold).multiplyScalar(1 + hv * 7);
    // the call card
    if (e.sale?.call && (e.state === 'dead' || G.state !== 'fight')) { const q = e.sale.call; q.t += dt; if (q.t > 2.4) e.sale.call = null; }
    const c = e.sale?.call, calm = e.state === 'free' || e.state === 'block'; R.want = c && calm ? (c.mode === 'ring' ? 'finger' : c.mode === 'talk' ? 'ear' : null) : null;
    R.card.visible = !!c && (G.state === 'fight' || !G.state); R.phone.visible = !!c && c.mode === 'talk'; R.tee.visible = !!e.salesTee;
    if (c) { const pop = Math.min(1, c.t * 5), k = pop * (1 + .12 * Math.sin(Math.min(1, c.t * 3) * Math.PI)); const far = G.camera ? Math.hypot(G.camera.position.x - x, G.camera.position.y - 2, G.camera.position.z - z) : 8, W = Math.max(1.9, Math.min(5.4, far * .3)) * k; R.card.scale.set(W, W * .3625, 1); R.card.position.y = 1.98 + Math.sin(T * 2.2) * .03; /* beside him: over his head hang the small bar, his words and the colleagues' warnings */ const nx = G.camera ? CV.set(x, 1.8, z).project(G.camera).x : 0; if (nx > .4) R.left = true; else if (nx < .25) R.left = false; R.card.center.set(R.left ? 1 + .5 / Math.max(.05, W) : -.5 / Math.max(.05, W), 1); R.card.material.rotation = c.mode === 'ring' ? Math.sin(T * 34) * .035 : c.mode === 'lost' ? -.09 : 0; R.card.material.opacity = c.out != null ? Math.max(0, 1 - c.out * 3) : 1;
      R.cd -= dt; if (R.cd <= 0) { R.cd = .08; R.card.userData.draw({ ...c, t: T }); } R.phone.userData.scr.material.color.setHex(c.mode === 'won' ? C.gold : C.call).multiplyScalar(c.mode === 'ring' ? (Math.sin(T * 24) > 0 ? 3 : .4) : 1.6); }
  },
};
