// EMPLOYEE 12 - CONSTANCE HOLD, Executive Assistant, 29 years (s65)
// GAG: she runs your calendar. Every attack you use gets booked: it hangs behind her shoulders as a paper wing. Third time: DECLINED (perfect parry).
// She parries at the BOOKED minute, so be late (hold the button) and she stands there open. She has seven slots: use more than seven things and the oldest falls out.
// And at four o'clock, in the middle of the duel, she serves you your tea. As always. What you do then is up to you.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const C = { ivory: '#efe6d2', ivoryD: '#d9cdb2', silk: '#15151b', gold: 0xd8a93f, leather: 0x14110f, page: 0xf3ead2, lining: 0x0b6b5c,
  red: 0xff3b30, blue: 0x3f7bff, amber: 0xffb02e, hair: '#2a2125', skin: '#74462f' };
const TABS = [0xff5a4d, 0xffb02e, 0xf4e04d, 0x5ad17a, 0x3fa7ff, 0x7d8cff, 0xc77dff];
const SLOTS = 7;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const ease = k => k < 0 ? 0 : k > 1 ? 1 : k * k * (3 - 2 * k);
const back = k => { const c = 1.7; k = clamp(k, 0, 1) - 1; return 1 + (c + 1) * k * k * k + c * k * k; };
const say = (G, e, kind, o) => { const l = (DEF.lines[kind] || []); if (!l.length) return; const h = e.hold; if (!h) return; h.said = h.said || {}; const n = h.said[kind] || 0; h.said[kind] = n + 1;
  const text = l[(n + (h.seed | 0)) % l.length]; e._said = G.rt; G.say(DEF.id, text, { emp: e, kind, ...o }); };

// ---------------------------------------------------------------- drawing (browser only)
const has = () => typeof document !== 'undefined' && !!document.createElement;
const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.userData = { c, g }; return t; };
const FONT = '"Segoe UI","Helvetica Neue",Arial,sans-serif';
function fit(g, text, w, size, min = 20, weight = 800) { do { g.font = `${weight} ${size}px ${FONT}`; size -= 2; } while (g.measureText(text).width > w && size > min); return size + 2; }
function twoLines(s) { s = String(s || 'TBD').toUpperCase().replace(/[^\w\s'!?%&.:+-]/g, '').trim(); const w = s.split(/\s+/); if (w.length < 2 || s.length < 9) return [s];
  let best = null; for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join(' '), b = w.slice(i).join(' '); const m = Math.max(a.length, b.length); if (!best || m < best.m) best = { m, l: [a, b] }; } return best.l; }

// one appointment slip: 256 x 400
function drawSlip(tex, a) {
  const { g, c } = tex.userData, w = c.width, h = c.height; const lvl = a ? a.n : 0;
  g.clearRect(0, 0, w, h);
  const col = lvl >= 3 ? '#d3261c' : lvl === 2 ? '#e08a00' : '#2f62d9';
  g.fillStyle = '#fbf6e8'; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 16); g.fill();
  g.fillStyle = col; g.beginPath(); g.roundRect(6, 6, w - 12, 84, [16, 16, 0, 0]); g.fill();
  g.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(36 + i * 46, 16, 7, 0, 7); g.fill(); }
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 46px ${FONT}`; g.fillText(a ? a.time : '--:--', w / 2, 58);
  g.strokeStyle = 'rgba(40,60,120,.18)'; g.lineWidth = 2; for (let y = 124; y < h - 20; y += 32) { g.beginPath(); g.moveTo(18, y); g.lineTo(w - 18, y); g.stroke(); }
  if (a) {
    g.fillStyle = '#16171c'; const L = twoLines(a.name); let y = L.length > 1 ? 160 : 190; for (const s of L) { fit(g, s, w - 36, 62); g.fillText(s, w / 2, y); y += 62; }
    g.save(); g.translate(w / 2, 318); g.rotate(-.12);
    const st = lvl >= 3 ? 'DECLINED' : lvl === 2 ? 'CONFIRMED' : 'PENCILED IN'; g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 6; fit(g, st, w - 74, 44); const tw = g.measureText(st).width; g.strokeRect(-tw / 2 - 12, -28, tw + 24, 56); g.fillText(st, 0, 2); g.restore();
  }
  tex.needsUpdate = true;
}
function stampTex(text, col) {
  return canvasTex(1024, 384, (g, w, h) => { g.translate(w / 2, h / 2); g.rotate(-.09); g.strokeStyle = g.fillStyle = col; g.lineWidth = 22; fit(g, text, 800, 190, 40, 900); g.textAlign = 'center'; g.textBaseline = 'middle';
    const tw = g.measureText(text).width; g.beginPath(); g.roundRect(-tw / 2 - 44, -122, tw + 88, 244, 22); g.stroke(); g.lineWidth = 6; g.beginPath(); g.roundRect(-tw / 2 - 26, -104, tw + 52, 208, 14); g.stroke(); g.fillText(text, 0, 10);
    g.globalCompositeOperation = 'destination-out'; let s = 7; for (let i = 0; i < 900; i++) { s = (s * 16807) % 2147483647; const x = (s % 1000) / 1000 * w - w / 2; s = (s * 16807) % 2147483647; const y = (s % 1000) / 1000 * h - h / 2; g.globalAlpha = .35 + (s % 7) / 12; g.fillRect(x, y, 2 + s % 9, 1 + s % 4); } });
}
// the floor block: a calendar entry somebody else put into your day
function meetingTex() {
  return canvasTex(1024, 768, (g, w, h) => { g.fillStyle = 'rgba(46,98,217,.55)'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(120,170,255,1)'; g.fillRect(0, 0, 34, h); g.strokeStyle = 'rgba(190,215,255,1)'; g.lineWidth = 14; g.strokeRect(7, 7, w - 14, h - 14);
    g.fillStyle = '#fff'; g.textBaseline = 'top'; g.font = `800 118px ${FONT}`; g.fillText('MANDATORY', 78, 60); g.fillText('SYNC', 78, 180); g.font = `600 64px ${FONT}`; g.fillText('4:00 - 5:00  Weekly', 78, 340); g.fillText('Required: you', 78, 424);
    g.globalAlpha = .8; g.font = `600 52px ${FONT}`; g.fillText('No agenda', 78, 520); g.globalAlpha = .5; for (let i = 0; i < 9; i++) { g.save(); g.translate(120 + i * 120, h - 60); g.rotate(-.7); g.fillRect(-8, -60, 16, 130); g.restore(); } });
}

let K = null; // shared geometry, materials, textures: made once
function kit() {
  if (K) return K;
  const gold = new THREE.MeshStandardMaterial({ color: C.gold, metalness: 1, roughness: .24, emissive: 0x3a2400, emissiveIntensity: .5 });
  const steel = new THREE.MeshStandardMaterial({ color: 0xf2f5fb, metalness: 1, roughness: .12, emissive: 0x9fb4d8, emissiveIntensity: .28 });
  const leather = new THREE.MeshStandardMaterial({ color: C.leather, roughness: .42, metalness: .1 });
  const page = new THREE.MeshStandardMaterial({ color: C.page, roughness: .9 });
  const pearl = new THREE.MeshStandardMaterial({ color: 0xfff7ea, roughness: .18, metalness: .15, emissive: 0x3a342a, emissiveIntensity: .6 });
  const china = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .15, metalness: 0, emissive: 0x40382c, emissiveIntensity: .7 });
  const teaM = new THREE.MeshStandardMaterial({ color: 0xa4551a, roughness: .08, emissive: 0x5a2600, emissiveIntensity: .8 });
  const pencil = new THREE.MeshStandardMaterial({ color: 0xffc21f, roughness: .5, emissive: 0x4a3000, emissiveIntensity: .4 });
  const eraser = new THREE.MeshStandardMaterial({ color: 0xff8f9f, roughness: .8 });
  const wood = new THREE.MeshStandardMaterial({ color: 0xe8c596, roughness: .8 });
  const glow = canvasTex(128, 128, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 2, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.35, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
  // letter opener: a rapier with a slim diamond blade
  const blade = new THREE.CylinderGeometry(.0035, .024, 1.22, 4, 1); blade.rotateY(Math.PI / 4); blade.scale(.34, 1, 1); blade.translate(0, .74, 0);
  const cup = new THREE.LatheGeometry([[0, .0], [.03, .002], [.058, .018], [.074, .05], [.08, .062]].map(p => new THREE.Vector2(p[0], p[1])), 24);
  const slipG = new THREE.PlaneGeometry(.5, .78); slipG.translate(0, .39, 0);
  const envG = new THREE.PlaneGeometry(.34, .22);
  const envT = canvasTex(256, 168, (g, w, h) => { g.fillStyle = '#fbf6e8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b9ab8a'; g.lineWidth = 5; g.strokeRect(3, 3, w - 6, h - 6); g.beginPath(); g.moveTo(4, 4); g.lineTo(w / 2, h * .58); g.lineTo(w - 4, 4); g.stroke(); g.fillStyle = '#c9261c'; g.beginPath(); g.arc(w / 2, h * .56, 22, 0, 7); g.fill(); });
  K = { gold, steel, leather, page, pearl, china, teaM, pencil, eraser, wood, glow, blade, cup, slipG, envG, envT,
    declined: stampTex('DECLINED', '#ff3226'), late: stampTex('LATE', '#ffc22e'), inmeet: stampTex('IN A MEETING', '#6fa0ff'), meet: meetingTex() };
  return K;
}
const M = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; return m; };

// one mesh per material: a hero prop may have thirty parts, but not thirty draw calls
function weld(g) { const by = new Map(), keep = []; for (const m of [...g.children]) { if (!m.isMesh || m.isInstancedMesh) { keep.push(m); continue; } m.updateMatrix(); const q = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrix); for (const n of Object.keys(q.attributes)) if (n !== 'position' && n !== 'normal' && n !== 'uv') q.deleteAttribute(n); if (!by.has(m.material)) by.set(m.material, []); by.get(m.material).push(q); }
  const o = new THREE.Group(); for (const [mat, l] of by) { const m = new THREE.Mesh(l.length > 1 ? mergeGeometries(l) : l[0], mat); m.castShadow = true; o.add(m); } for (const k of keep) o.add(k); return o; }

function buildOpener() {
  const k = kit(), g = new THREE.Group();
  g.add(M(new THREE.CylinderGeometry(.015, .013, .17, 12), k.leather, 0, 0, 0));
  for (let i = -2; i <= 2; i++) g.add(M(new THREE.TorusGeometry(.0155, .0028, 6, 16), k.gold, 0, i * .032, 0, Math.PI / 2));
  g.add(M(new THREE.SphereGeometry(.026, 16, 12), k.gold, 0, -.105, 0));
  const shell = new THREE.SphereGeometry(.078, 24, 10, 0, Math.PI * 2, 0, Math.PI * .46); g.add(M(shell, k.gold, 0, .07, 0));
  g.add(M(new THREE.CylinderGeometry(.007, .007, .27, 8), k.gold, 0, .105, 0, Math.PI / 2)); g.add(M(new THREE.SphereGeometry(.014, 10, 8), k.gold, 0, .105, .135)); g.add(M(new THREE.SphereGeometry(.014, 10, 8), k.gold, 0, .105, -.135));
  const bow = new THREE.TorusGeometry(.1, .006, 6, 24, Math.PI); g.add(M(bow, k.gold, 0, -.005, .02, 0, -Math.PI / 2, -Math.PI / 2));
  g.add(M(k.blade, k.steel)); return weld(g);
}
function buildPlanner(e) {
  const k = kit(), g = new THREE.Group(); const c = new THREE.BoxGeometry(.27, .37, .014);
  g.add(M(c, k.leather, 0, 0, .036)); g.add(M(c, k.leather, 0, 0, -.036)); g.add(M(new THREE.BoxGeometry(.25, .35, .06), k.page, .006, 0, 0)); g.add(M(new THREE.CylinderGeometry(.043, .043, .37, 10, 1, false, Math.PI, Math.PI), k.leather, -.132, 0, 0));
  for (const s of [-1, 1]) for (const t of [-1, 1]) g.add(M(new THREE.BoxGeometry(.04, .04, .09), k.gold, .12 * s, .17 * t, 0));
  g.add(M(new THREE.BoxGeometry(.05, .06, .096), k.gold, .13, 0, 0)); g.add(M(new THREE.TorusGeometry(.05, .008, 8, 24), k.gold, 0, .03, .046));
  const o = weld(g), T = new THREE.InstancedMesh(new THREE.BoxGeometry(.05, .034, .012), new THREE.MeshBasicMaterial({ color: 0xffffff }), TABS.length), mx = new THREE.Matrix4(), col = new THREE.Color(); TABS.forEach((c, i) => { mx.makeTranslation(.145, .138 - i * .046, .014 - i * .005); T.setMatrixAt(i, mx); T.setColorAt(i, col.setHex(c).multiplyScalar(.45)); }); o.add(T);
  e.tabs = TABS.map((c, i) => ({ set emissiveIntensity(v) { T.setColorAt(i, col.setHex(c).multiplyScalar(.35 + v)); T.instanceColor.needsUpdate = true; } })); return o;
}
// ivory coat worn over the shoulders, like people who never carry their own bags. Cheap cloth: every row lags a bit more.
function buildCape() {
  const W = 10, H = 12, geo = new THREE.PlaneGeometry(1, 1, W, H), p = geo.attributes.position, base = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) + .5, v = .5 - p.getY(i), a = (u - .5) * Math.PI * (.98 - .18 * v), r = .235 + .17 * v; base[i * 3] = Math.sin(a) * r * 1.12; base[i * 3 + 1] = -v * 1.12 + (1 - Math.abs(u - .5) * 2) * .035 * (1 - v); base[i * 3 + 2] = -Math.cos(a) * r * .74 + .1 - .05 * v; }
  const out = new THREE.MeshStandardMaterial({ color: C.ivory, roughness: .74, side: THREE.BackSide, emissive: 0x2c2820, emissiveIntensity: .35 }), inn = new THREE.MeshStandardMaterial({ color: C.lining, roughness: .34, metalness: .25, side: THREE.FrontSide, emissive: 0x00251f, emissiveIntensity: .6 });
  const g = new THREE.Group(), a = new THREE.Mesh(geo, out), b = new THREE.Mesh(geo, inn); a.castShadow = true; a.frustumCulled = b.frustumCulled = false; g.add(a, b);
  g.userData = { geo, base, W, H, vx: 0, vz: 0, tw: 0 }; return g;
}
const _v = new THREE.Vector3();
function updateCape(cape, e, dt, t) {
  const u = cape.userData, p = u.geo.attributes.position, yaw = e.yaw || 0; const px = e.pos.x, pz = e.pos.z; if (u.px === undefined) { u.px = px; u.pz = pz; u.yaw = yaw; }
  const vx = clamp((px - u.px) / Math.max(dt, .001), -12, 12), vz = clamp((pz - u.pz) / Math.max(dt, .001), -12, 12); u.px = px; u.pz = pz;
  let dy = yaw - u.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); u.yaw = yaw; const s = Math.sin(yaw), c = Math.cos(yaw), fwd = vx * s + vz * c, side = vx * c - vz * s; const k = 1 - Math.exp(-dt * 9);
  u.vz += (fwd - u.vz) * k; u.vx += (side - u.vx) * k; u.tw += (clamp(dy / Math.max(dt, .001), -9, 9) - u.tw) * k;
  const back = clamp(u.vz * .085, -.12, .62), lat = clamp(u.vx * .07, -.5, .5), sp = Math.min(1, Math.hypot(u.vz, u.vx) / 6);
  for (let i = 0; i < p.count; i++) { const bx = u.base[i * 3], by = u.base[i * 3 + 1], bz = u.base[i * 3 + 2], v = -by / 1.12, v2 = v * Math.sqrt(Math.max(v, 0)); const w = Math.sin(t * (2.2 + sp * 7) + v * 4.2 + bx * 5) * (.018 + .05 * sp) * v;
    p.setXYZ(i, bx * (1 + v * sp * .12) - lat * v2 - u.tw * .035 * v2, by + back * v2 * .55 + Math.abs(lat) * v2 * .25, bz - back * v2 * 1.25 + w); }
  p.needsUpdate = true; u.n = (u.n || 0) + 1; if (u.n % 2) u.geo.computeVertexNormals();
}

// ---------------------------------------------------------------- the calendar
const APPT = ['8:15', '9:00', '9:45', '10:30', '11:15', '12:00', '1:30', '2:15', '3:15', '3:45', '4:30', '5:00'];
function book(G, e, id, n = 1, quiet) {
  const h = e.hold; let a = h.book.find(x => x.id === id); const atk = G.attackById?.(id);
  if (a) { a.n = Math.min(3, a.n + n); a.used = G.t; a.pop = 1; } else {
    if (h.book.length >= SLOTS) { h.book.sort((x, y) => x.used - y.used); const o = h.book.shift(); h.free.push(o.slot); dropSlip(G, e, o); G.bus.emit('calendar', { emp: e, id: o.id, state: 'erased' }); }
    a = { id, name: atk?.name || id, n: Math.max(1, n), used: G.t, slot: h.free.shift() ?? 0, time: APPT[(h.k++) % APPT.length], pop: 1, flare: 0 }; h.book.push(a);
  }
  const s = e.slips?.[a.slot]; if (s) { drawSlip(s.tex, a); s.m.visible = true; s.a = a; if (e.tabs) { e.tabs[a.slot].emissiveIntensity = .4 + a.n * .5; } if (!quiet) G.sfx('paper', { pos: e.pos, vol: .5 }); }
  if (!quiet) G.bus.emit('calendar', { emp: e, id, state: ['', 'penciled', 'confirmed', 'declined'][a.n], name: a.name });
  return a;
}
function dropSlip(G, e, a) { const s = e.slips?.[a.slot]; if (!s) return; s.a = null; s.m.visible = false; if (e.tabs) e.tabs[a.slot].emissiveIntensity = .15; shed(e, s, 1); }
// a slip that leaves her shoulders becomes loose paper
function shed(e, s, pow = 1) { if (!e.loose) return; const f = e.loose[e.looseI++ % e.loose.length]; s.m.getWorldPosition(f.m.position); f.m.position.y += .3; f.m.material.map = s.tex; f.m.material.opacity = 1; f.m.visible = true; f.t = 0; const a = (s.i - 3) * .4 + (e.yaw || 0) + Math.PI; f.v.set(Math.sin(a) * 2.4 * pow, 2.6 * pow, Math.cos(a) * 2.4 * pow); f.m.quaternion.copy(s.m.getWorldQuaternion(f.m.quaternion)); }

function buildWings(G, e) {
  kit(); const g = new THREE.Group(); e.slips = [];
  for (let i = 0; i < SLOTS; i++) { const tex = canvasTex(256, 400, () => { }), mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, depthWrite: true, alphaTest: .4 }); const m = new THREE.Mesh(K.slipG, mat); m.visible = false; g.add(m); drawSlip(tex, null); e.slips.push({ i, tex, m, mat, a: null, k: 0 }); }
  // fan order: middle first, then outwards, so few appointments already look like a pair of wings
  g.scale.setScalar(1.22); e.wings = g; e.loose = []; e.looseI = 0;
  for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(K.slipG, new THREE.MeshBasicMaterial({ map: e.slips[0].tex, transparent: true, side: THREE.DoubleSide, alphaTest: .3 })); m.visible = false; G.scene.add(m); e.loose.push({ m, v: new THREE.Vector3(), t: 9 }); }
}
const FAN = [2, 4, 1, 5, 0, 6, 3]; // slot -> place in the fan
function updateWings(G, e, dt, t) {
  const h = e.hold; const R = e.root; e.wings.position.set(R.position.x, R.position.y + 1.02, R.position.z); e.wings.rotation.y = R.rotation.y; e.wings.visible = R.visible !== false; const low = e.state === 'roll' || e.state === 'down' ? .3 : 1; h.spread += (low - h.spread) * (1 - Math.exp(-dt * 12));
  for (const s of e.slips) { const a = s.a; if (!a) { s.k = 0; continue; } s.k = Math.min(1, s.k + dt * 3.2); a.pop = Math.max(0, a.pop - dt * 2.4); a.flare += ((h.appt && h.appt.id === a.id ? 1 : 0) - a.flare) * (1 - Math.exp(-dt * 14));
    const f = FAN[s.i], ang = (f - 3) * .43 * h.spread, o = back(s.k), up = .24 + a.flare * .12 + Math.sin(t * 2 + f) * .012; s.m.position.set(-Math.sin(ang) * up * 1.25, Math.cos(ang) * up + .1, -.34 - (3 - Math.abs(f - 3)) * .025); s.m.rotation.set(.12, 0, ang); const sc = o * (1 + a.pop * .35 + a.flare * .4) * (.75 + .25 * h.spread); s.m.scale.setScalar(Math.max(.001, sc));
    const b = .64 + a.pop * .9 + a.flare * (1.3 + .5 * Math.sin(t * 30)); s.mat.color.setRGB(b, b * (1 - a.flare * .25), b * (1 - a.flare * .3)); }
  for (const f of e.loose) { if (!f.m.visible) continue; f.t += dt; f.v.y -= dt * 3.2; f.v.multiplyScalar(1 - dt * .9); f.m.position.addScaledVector(f.v, dt); f.m.position.x += Math.sin(f.t * 5 + f.v.x) * dt * .8; if (f.m.position.y < .03) { f.m.position.y = .03; f.v.set(0, 0, 0); f.m.rotation.set(-Math.PI / 2, 0, f.m.rotation.z); } else { f.m.rotation.x += dt * 3; f.m.rotation.z += dt * 2; } if (f.t > 5) { f.m.material.opacity = Math.max(0, 6 - f.t); if (f.t > 6) f.m.visible = false; } }
}

// ---------------------------------------------------------------- big stamps in the air
function stamp(e, map, x, y, z, size = 3.4) { if (!e.stamps) return; const s = e.stamps[e.stampI++ % e.stamps.length]; s.m.material.map = map; s.m.material.needsUpdate = false; const cam = globalThis.G?.camera; if (cam?.position) y = Math.max(y, 2.5 + size * .1 + .2 * Math.hypot(x - cam.position.x, 2 - cam.position.y, z - cam.position.z) * Math.tan((cam.fov || 50) * .00873)); /* above her speech bubble, which keeps its size on the screen however far away she is */ s.m.position.set(x, y, z); s.t = 0; s.size = size; s.m.visible = true; }
function updateStamps(e, dt) { for (const s of e.stamps) { if (!s.m.visible) continue; s.t += dt; const k = clamp(s.t / .09, 0, 1), sc = s.size * (1 + (1 - k) * 2.2); s.m.scale.set(sc, sc * .375, 1); s.m.material.opacity = s.t < .75 ? k : Math.max(0, 1 - (s.t - .75) / .35); if (s.t > 1.1) s.m.visible = false; } }

// ---------------------------------------------------------------- boss helpers: work with whatever the boss offers
const bossDist = (G, e) => Math.hypot(G.boss.pos.x - e.pos.x, G.boss.pos.z - e.pos.z);
const busy = G => !!(G.boss.cur || G.boss.atk || G.boss.state === 'attack');
function hurtBoss(G, e, dmg, o) { const b = G.boss, q = { emp: e, move: { id: o?.id || 'email', poise: 2 }, from: { x: o?.x ?? e.pos.x, z: o?.z ?? e.pos.z }, ranged: true }; if (G.combat?.hurtBoss) return G.combat.hurtBoss(dmg, q); return b.hurt?.({ ...q, dmg }); }
function reel(G, sec) { const b = G.boss; if (b.state !== 'stagger') b.stagger?.(sec); }
function healBoss(G, n) { const b = G.boss; if (b.heal) return b.heal(n); b.hp = Math.min(b.maxHp || 1000, b.hp + n); G.bus.emit('bossHeal', { n }); }

// ---------------------------------------------------------------- MEETING REQUEST: she books the floor under you
function invite(G, e, x, z, yaw, delay = 1.15) {
  const h = e.hold; let m = h.meets.find(q => !q.on); if (!m) return; Object.assign(m, { on: true, x, z, yaw, t: 0, delay, w: 5.2, d: 3.9, caught: false });
  if (m.g) { m.g.visible = true; m.g.position.set(x, .035, z); m.g.rotation.y = yaw; } G.sfx('notify', { pos: { x, y: 1, z }, vol: .8 }); G.bus.emit('invite', { emp: e, x, z });
}
function buildMeets(G, e) { const k = kit(); for (const m of e.hold.meets) { const g = new THREE.Group(); const f = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: k.meet, transparent: true, depthWrite: false, opacity: .9, polygonOffset: true, polygonOffsetFactor: -4 })); f.rotation.x = -Math.PI / 2; f.renderOrder = 3; g.add(f);
    const wm = new THREE.MeshBasicMaterial({ color: 0x5c93ff, transparent: true, opacity: .32, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }); const bg = new THREE.BoxGeometry(1, 1, 1); bg.translate(0, .5, 0); const w = new THREE.Mesh(bg, wm); g.add(w); g.visible = false; G.scene.add(g); m.g = g; m.f = f; m.wall = w; m.wm = wm; } }
function updateMeets(G, e, dt) {
  const h = e.hold; for (const m of h.meets) { if (!m.on) continue; m.t += dt; const b = G.boss, live = m.t >= m.delay;
    if (live && !m.checked) { m.checked = true; const dx = b.pos.x - m.x, dz = b.pos.z - m.z, c = Math.cos(m.yaw), s = Math.sin(m.yaw), lx = dx * c - dz * s, lz = dx * s + dz * c; if (Math.abs(lx) < m.w / 2 + .2 && Math.abs(lz) < m.d / 2 + .2 && G.state === 'fight') { m.caught = true; for (const o of h.meets) if (o !== m && o.on && !o.checked) { o.on = false; if (o.g) o.g.visible = false; } h.caught = 1.5; h.caughtN++; G.shake(.35, .25); G.sfx('door', { pos: b.pos }); stamp(e, K?.inmeet, b.pos.x, 4.3, b.pos.z, 4.2); say(G, e, 'caught'); G.bus.emit('inMeeting', { emp: e }); } else G.sfx('close', { pos: { x: m.x, y: 0, z: m.z }, vol: .4 }); }
    if (m.g) { const k = clamp(m.t / m.delay, 0, 1), o = clamp(m.t / .16, 0, 1); m.f.scale.set(m.w * o, m.d * o, 1); m.f.material.opacity = live ? Math.max(0, 1 - (m.t - m.delay) / (m.caught ? 1.6 : .4)) : .5 + .5 * Math.abs(Math.sin(m.t * (6 + k * 14))); const hh = live ? (m.caught ? 2.7 : .4) : .05 + k * k * .7; m.wall.scale.set(m.w * o, hh, m.d * o); m.wm.opacity = live ? Math.max(0, .5 - (m.t - m.delay) * (m.caught ? .3 : 1.5)) : .12 + .3 * k; }
    if (m.t > m.delay + (m.caught ? 1.6 : .4)) { m.on = false; m.checked = false; if (m.g) m.g.visible = false; } }
}

// ---------------------------------------------------------------- PER MY LAST EMAIL: envelopes
function buildEnvs(G, e) { const k = kit(); for (const q of e.hold.envs) { const m = new THREE.Mesh(k.envG, new THREE.MeshBasicMaterial({ map: k.envT, side: THREE.DoubleSide, color: 0xfff2dc })); m.visible = false; m.castShadow = true; G.scene.add(m); q.m = m; } }
function mail(G, e, n = 3) { const h = e.hold, b = G.boss, a0 = Math.atan2(b.pos.x - e.pos.x, b.pos.z - e.pos.z); let k = 0; for (const q of h.envs) { if (q.on) continue; const a = a0 + (k - (n - 1) / 2) * .16; Object.assign(q, { on: true, x: e.pos.x + Math.sin(a) * .7, y: 1.35, z: e.pos.z + Math.cos(a) * .7, vx: Math.sin(a) * 15, vz: Math.cos(a) * 15, t: 0 }); if (q.m) q.m.visible = true; if (++k >= n) break; } G.sfx('throw', { pos: e.pos }); }
function updateEnvs(G, e, dt) { const b = G.boss; for (const q of e.hold.envs) { if (!q.on) continue; q.t += dt; q.x += q.vx * dt; q.z += q.vz * dt; const dx = b.pos.x - q.x, dz = b.pos.z - q.z, d = Math.hypot(dx, dz); if (q.t < .5 && d > .1) { q.vx += dx / d * 26 * dt; q.vz += dz / d * 26 * dt; const s = 15 / Math.hypot(q.vx, q.vz); q.vx *= s; q.vz *= s; }
    if (q.m) { q.m.position.set(q.x, q.y + Math.sin(q.t * 9) * .06, q.z); q.m.rotation.set(-1.2, Math.atan2(q.vx, q.vz), q.t * 22); }
    if (d < (b.r || 1.1) && G.state === 'fight') { q.on = false; if (q.m) q.m.visible = false; hurtBoss(G, e, 6, { id: 'email', light: true, x: q.x, y: q.y, z: q.z }); G.fx.spawn('paper', { x: q.x, y: q.y, z: q.z }, { n: 5 }); } else if (q.t > 1.6 || Math.abs(q.x) > 19 || Math.abs(q.z) > 15) { q.on = false; if (q.m) q.m.visible = false; } } }

// ---------------------------------------------------------------- FOUR O'CLOCK: your tea
function buildTea(G, e) { const k = kit(), g = new THREE.Group(); g.add(M(new THREE.CylinderGeometry(.13, .075, .016, 28), k.china, 0, .008, 0)); g.add(M(k.cup, k.china, 0, .018, 0)); g.add(M(new THREE.TorusGeometry(.028, .007, 8, 16), k.china, .092, .055, 0)); g.add(M(new THREE.CircleGeometry(.07, 24), k.teaM, 0, .07, 0, -Math.PI / 2)); g.add(M(new THREE.TorusGeometry(.128, .004, 6, 32), k.gold, 0, .017, 0, Math.PI / 2)); const tw = weld(g); tw.scale.setScalar(2.1);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), new THREE.MeshBasicMaterial({ map: k.glow, color: 0xffb860, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .6 })); halo.rotation.x = -Math.PI / 2; halo.position.y = .012; const st = []; const w = new THREE.Group(); w.add(tw, halo);
  for (let i = 0; i < 4; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: k.glow, color: 0xfff3dd, transparent: true, opacity: .2, depthWrite: false })); w.add(s); st.push(s); } w.visible = false; G.scene.add(w); e.hold.tea.g = w; e.hold.tea.st = st; e.hold.tea.halo = halo; }
function placeTea(G, e) { const q = e.hold.tea; q.on = true; q.t = 0; q.x = e.pos.x + Math.sin(e.yaw) * .75; q.z = e.pos.z + Math.cos(e.yaw) * .75; if (q.g) { q.g.visible = true; q.g.position.set(q.x, 0, q.z); } G.sfx('con-teacup', { pos: { x: q.x, y: 0, z: q.z } }); G.bus.emit('tea', { emp: e, state: 'served' }); }
function updateTea(G, e, dt) { const h = e.hold, q = h.tea; if (!q.on) return; q.t += dt; const b = G.boss;
  if (q.g) { q.st.forEach((s, i) => { const k = (q.t * .45 + i / 4) % 1; s.position.set(Math.sin(k * 5 + i) * .07, .2 + k * .8, 0); s.scale.setScalar(.12 + k * .34); s.material.opacity = .26 * (1 - k) * clamp(k * 5, 0, 1); }); q.halo.material.opacity = .45 + .25 * Math.sin(q.t * 4); }
  const d = Math.hypot(b.pos.x - q.x, b.pos.z - q.z);
  if (q.t > .5 && d < 1.5 && !busy(G)) { q.on = false; if (q.g) q.g.visible = false; h.thanked++; h.moved = 2.1; healBoss(G, 90); G.sfx('sip', { pos: b.pos }); G.fx.spawn('heal', { x: b.pos.x, y: 1.5, z: b.pos.z }, { color: 0xffb860 }); say(G, e, 'teaDrunk'); G.bus.emit('tea', { emp: e, state: 'drunk', n: h.thanked }); }
  else if (q.t > 26) { q.on = false; if (q.g) q.g.visible = false; } }
function breakTea(G, e) { const q = e.hold.tea; if (!q.on) return; q.on = false; if (q.g) q.g.visible = false; e.hold.cross = 1; G.sfx('con-china', { pos: { x: q.x, y: 0, z: q.z } }); G.fx.spawn('glass', { x: q.x, y: .1, z: q.z }, { color: 0xffffff, power: .5 }); G.fx.spawn('coffee', { x: q.x, y: .1, z: q.z }, { power: .5 }); say(G, e, 'teaBroken'); G.bus.emit('tea', { emp: e, state: 'broken' }); }

// ---------------------------------------------------------------- the employee
const DEF = {
  id: 'assistant', order: 12, name: 'CONSTANCE HOLD', title: 'Executive Assistant', years: 29, dept: 'Office of the CEO',
  hp: 100, stamina: 120, heals: 4, forces2: true,
  voice: 'lily', how: 'crisp, polite, dry',
  blurb: 'She has run your calendar for twenty-nine years. She knows what you do at 3:15.',
  hint: 'What you repeat, she books. What she booked, she parries on the minute. So be late: HOLD the button.',
  colors: { main: C.ivory, accent: '#d8a93f' },
  anim: { stance: 'shield', energy: .4, slouch: -.1 },     // planner up like a buckler, letter opener low and pointed at you
  skill: { react: .225, dodge: .95, greed: .12, spacing: 4.2, aggression: .52, whiff: .04, learn: .55, reserve: 44, healAt: .5, healDist: 8, through: .75, hold: .5, discipline: .85, jitter: .04 },
  moves: [
    { id: 'thrust1', type: 'light', range: 2.1, windup: .21, active: .08, recover: .27, dmg: 9, stamina: 12, chain: 'thrust2', anim: 'thrust', lunge: 1.3, w: 1.2 },
    { id: 'thrust2', type: 'light', range: 2.1, windup: .17, active: .08, recover: .28, dmg: 8, stamina: 12, chain: 'slash3', anim: 'slash2', lunge: .9 },
    { id: 'slash3', type: 'light', range: 2.1, windup: .24, active: .1, recover: .38, dmg: 11, stamina: 14, anim: 'slash3', lunge: .9 },
    { id: 'lunge', type: 'run', range: 2.0, min: 2.6, windup: .38, active: .16, recover: .5, dmg: 18, stamina: 22, anim: 'thrust', lunge: 4.6, cd: 2.2, w: .7 },
    { id: 'stamp', type: 'heavy', range: 2.2, windup: .64, active: .1, recover: .6, dmg: 23, stamina: 24, anim: 'heavy', lunge: 1.8, cd: 5, w: .35 },
    { id: 'riposte', type: 'special', range: 2.8, windup: .3, active: .12, recover: .5, dmg: 28, stamina: 0, anim: 'thrust', lunge: 3, w: 0, when: () => 0 },
  ],
  lines: {
    enter: ['Mr. Portcullis. Your four o\'clock is here. It is me.', 'I have cleared your calendar. All of it.', 'You laid me off in a meeting I booked.'],
    hit: ['Noted.', 'I will need that in writing.', 'Not on the agenda.'],
    land: ['Action item.', 'Sign here, please.', 'And initial here.'],
    dodge: ['He is unavailable.', 'Rescheduled.', 'Can we move that to never?'],
    parry: ['Declined.', 'It is in the calendar, Will.', 'You did this one on Tuesday.', 'Quarter past three. As always.'],
    late: ['You are... late?', 'You are never late.', 'This is not in the calendar.'],
    heal: ['I am taking my lunch. The first one.', 'I have saved up some breaks.'],
    invite: ['You have a meeting.', 'It is a recurring one.', 'Attendance is mandatory.'],
    caught: ['This could have been an email.', 'Somebody should take notes.'],
    email: ['Per my last email.', 'As previously stated.'],
    tea: ['Four o\'clock. Your tea.', 'Two sugars. As always.', 'It is four again.'],
    teaHit: ['Twenty-nine years. Not one thank you.'],
    teaDrunk: ['You finished it. You never finish it.', 'You are... welcome.'],
    teaBroken: ['That was the good china.'],
    taunt: ['I wrote your apologies. All of them.', 'You have a hard stop coming up.', 'I know your password. It is "password".'],
    exhausted: ['I am between meetings.', 'One moment, please.'],
    lowhp: ['I can stay late.'],
    phase2: ['This is not in the calendar.', 'I will need a bigger planner.'],
    die: ['Who is going to tell you where to be?', 'Your evening is free.'],
    resign: ['You could have asked me to stay.'],
    win: ['Good morning. I have been running this company since nineteen ninety-seven. Now it says so on the door.'],
  },

  look(G, rig) {
    try { rig.dress?.({ height: 1.77, build: .2, fem: 1, age: .42, skin: C.skin, hair: { style: 'updo', color: C.hair }, brows: '#1d1517', eyes: '#4a2f20', top: { type: 'blazer', color: C.ivory, inner: C.silk, pattern: 'plain', sleeves: 'long', bow: '#0b6b5c' }, bottom: { type: 'trousers', color: C.ivory }, shoes: { type: 'heels', color: '#15151b' }, badge: { name: 'C. HOLD', title: 'Executive Assistant' } }); } catch (x) { G.err?.('assistant dress', x); }
    if (G.headless || !has()) return; const k = kit(), parts = rig.parts12 = {};
    rig.gripR?.add(buildOpener()); rig.curl?.('R', 1); rig.curl?.('L', .9);
    const pl = buildPlanner(parts); pl.position.set(.02, .1, .07); pl.rotation.set(0, Math.PI / 2, 0); rig.gripL?.add(pl); parts.planner = pl;
    // the pencil through the bun: 29 years of "do you have something to write with"
    const pen = new THREE.Group(); pen.add(M(new THREE.CylinderGeometry(.0085, .0085, .27, 6), k.pencil)); pen.add(M(new THREE.CylinderGeometry(.0088, .0088, .026, 10), k.gold, 0, .147, 0)); pen.add(M(new THREE.CylinderGeometry(.0088, .0088, .024, 10), k.eraser, 0, .171, 0)); pen.add(M(new THREE.ConeGeometry(.0085, .035, 6), k.wood, 0, -.152, 0, Math.PI)); pen.position.set(0, .2, -.105); const pw = weld(pen); pw.position.copy(pen.position); pw.rotation.set(.2, .2, 1.15); (rig.j?.head || rig.root).add(pw);
    const pearls = new THREE.InstancedMesh(new THREE.SphereGeometry(.0095, 10, 8), k.pearl, 26), mm = new THREE.Matrix4(); for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; mm.makeTranslation(Math.sin(a) * .066, -.012 - Math.max(0, Math.cos(a)) * .028, Math.cos(a) * .064 + .008); pearls.setMatrixAt(i, mm); } (rig.j?.neck || rig.root).add(pearls);
    const ear = new THREE.Group(); for (const x of [-.079, .079]) ear.add(M(new THREE.TorusGeometry(.019, .0036, 8, 20), k.gold, x, .028, .002, 0, Math.PI / 2)); (rig.j?.head || rig.root).add(weld(ear));
    const cape = parts.cape = buildCape(); if (rig.j?.chest) { cape.position.set(0, .2, -.02); rig.j.chest.add(cape); } else { cape.position.set(0, 1.45, 0); rig.root.add(cape); }
  },

  start(G, e) { init(G, e); },
  end(G, e) { e.hold?.clean?.(); },

  onBossAttack(G, e, d) {
    const h = init(G, e), id = d?.id || d?.atk?.id; if (!id) return; h.last = id; h.appt = null; const a = h.book.find(x => x.id === id); if (!a) return; a.used = G.t;
    const t = a.t || e.memory?.[id]?.times?.[0]?.mean; if (t > .2 && G.rng() < [0, .6, .92, 1][a.n]) h.appt = { id, a, at: G.t + t, st: 0 };
  },

  // she stands exactly where the blow lands, at the booked minute: DECLINED
  parried(G, e, id) {
    const h = e.hold; h.parry = 0; h.appt = null; h.guard = 0; h.parriedN++; h.riposte = 1; e.inv = Math.max(e.inv, .45); const b = G.boss, mx = (b.pos.x + e.pos.x) / 2, mz = (b.pos.z + e.pos.z) / 2, p = { x: e.pos.x + Math.sin(e.yaw) * .7, y: 1.35, z: e.pos.z + Math.cos(e.yaw) * .7 };
    G.hitstop(.12); G.slow?.(.35, .3); G.shake(.4, .2); G.sfx('parry', { pos: e.pos, vol: 1 }); G.fx.spawn('parry', p, { n: 26, color: 0xffd27a, big: true }); G.fx.spawn('sparks', p, { n: 26, color: 0xffd27a }); stamp(e, K?.declined, mx, 4.1, mz, 3.8);
    if (bossDist(G, e) < 7.5) reel(G, 1.2); say(G, e, 'parry'); G.bus.emit('parry', { emp: e, atk: id, ok: true }); G.bus.emit('calendar', { emp: e, id, state: 'parried' });
  },
  onIncoming(G, e, hit) { const h = e.hold; if (h && h.parry > 0 && !hit?.unblockable && !hit?.grab) { DEF.parried(G, e, hit?.atk?.id || h.last); return true; } return false; },

  onHurt(G, e, dmg) {
    const h = init(G, e); h.riposte = 0; h.moved = 0; h.parry = 0; let out = dmg;
    if (h.lateT > 0) { h.lateT = 0; out = Math.min(60, dmg * 1.35); G.fx.spawn('crit', { x: e.pos.x, y: 1.4, z: e.pos.z }, { color: 0xffc22e }); }
    if (h.teaT > 0) { h.teaT = 0; h.cross = 1; h.teaN = 9; say(G, e, 'teaHit'); G.bus.emit('tea', { emp: e, state: 'refused' }); }
    if (h.thanked >= 2 && !h.cross && !h.resigned && e.hp - out <= 24) { h.resigned = 1; say(G, e, 'resign'); G.bus.emit('secret', { id: 'two_sugars', emp: e }); return Math.max(out, e.hp + 1); }
    return out;
  },
  onDeath(G, e) { const h = e.hold; if (!h) return; h.appt = null; h.parry = 0; if (e.slips) for (const s of e.slips) if (s.a) { shed(e, s, 1.7); s.a = null; s.m.visible = false; } for (const m of h.meets) { m.on = false; if (m.g) m.g.visible = false; } },
  onPhase2(G, e) { const h = init(G, e); if (h.p2) return; h.p2 = 1; for (const a of h.book.splice(0)) { h.free.push(a.slot); dropSlip(G, e, a); } h.free.sort(); h.appt = null; h.surprised = 1.4; h.cdMeet = 5; },   // twenty-nine years, and this was never in the calendar

  update(G, e, dt) {
    const h = init(G, e); for (const k of ['parry', 'lateT', 'teaT', 'moved', 'caught', 'cdMeet', 'cdMail']) if (h[k] > 0) h[k] -= dt;
    if (G.boss.phase === 2 && !h.p2) DEF.onPhase2(G, e);
    // the booked minute: planner up a breath before, a window of a third of a second, and then... nothing came?
    const q = h.appt; h.guard = q && q.st > 0 && q.st < 3 ? 1 : 0;
    if (q && G.state === 'fight') {
      const left = q.at - G.t, able = e.state === 'free' || e.state === 'block'; e.noReflex = left < .55 && bossDist(G, e) < 9 && !h.unb;
      if (q.st === 0 && left < .34) { h.unb = (G.threats || []).some(t => t.unblockable || t.shape === 'grab' || t.o?.unblockable); if (h.unb || !able) { h.appt = null; e.noReflex = false; } else { q.st = 1; e.play?.('parry', .55); G.sfx('page', { pos: e.pos, vol: .7 }); } }
      if (q.st === 1 && left < .13) { q.st = 2; h.parry = .32; }
      if (q.st === 2) { if (h.parry > 0) e.inv = Math.max(e.inv, dt * 1.5); else { q.st = 3; h.appt = null; e.noReflex = false;
        if (busy(G) && bossDist(G, e) < 10 && !h.unb) { h.lateT = .95; h.lateN++; stamp(e, K?.late, e.pos.x, 3.5, e.pos.z, 2.3); say(G, e, 'late'); G.bus.emit('late', { emp: e, id: q.id }); q.a.n = 1; if (e.slips) drawSlip(e.slips[q.a.slot].tex, q.a); e.stagger?.(.85, { anim: 'guardbreak' }); } } }
    } else if (!q) { e.noReflex = false; h.unb = false; }
    if (h.caught > 0) { G.boss.vel.x *= .2; G.boss.vel.z *= .2; }    // in a meeting: you can shout, you can't leave
    updateMeets(G, e, dt); updateEnvs(G, e, dt); updateTea(G, e, dt);
  },
  viewUpdate(G, e, dt) { const h = init(G, e); if (!h.book.length && G.attackById) for (const [i, a] of (G.attacks?.[1] || []).slice(0, 7).entries()) book(G, e, a.id, 1 + i % 3, true); visual(G, e, dt); },

  // her own way of playing on top of the shared brain (distances = gap to the chair)
  *brain(G, e, AI) {
    const h = init(G, e);
    for (;;) {
      if (h.tick === G.t) yield; h.tick = G.t;               // never two decisions in one frame: a branch that did nothing must not spin forever
      const b = G.boss, d = AI.gap(), ft = G.fightT || 0;
      if (h.surprised > 0) { const s = h.surprised; h.surprised = 0; yield* AI.retreat(8, { max: 1 }); yield* AI.wait(s * .5); continue; }
      if (h.lateT > 0) { yield* AI.wait(Math.max(.05, h.lateT)); continue; }
      if (h.moved > 0) { yield* AI.wait(Math.max(.05, h.moved)); h.moved = 0; continue; }           // you drank it. She needs a second.
      if (h.riposte) { h.riposte = 0; if (d < 6) { yield* AI.wait(.12); yield* AI.move('riposte'); yield* AI.combo(2, 'thrust1'); } continue; }
      if (h.appt && h.appt.st < 3) { const left = h.appt.at - G.t; if (d > 1.6 && left > .45) yield* AI.approach(1.4, { max: Math.max(.05, left - .4), sprint: d > 5 }); else { e.pad.block = false; yield* AI.wait(.03); } continue; }   // she knows this one: she walks INTO it
      if (h.caught > .35) { if (d > 1.8) yield* AI.approach(1.4, { sprint: true, max: .7 }); yield* AI.combo(3, 'thrust1'); continue; }
      if (!h.cross && !h.tea.on && ft > h.teaAt && d > 3 && !G.threats.length && !busy(G) && h.teaN < 3) {        // four o'clock
        h.teaN++; h.teaAt = ft + 40; h.teaT = 1.95; G.sfx('con-chime4', { pos: e.pos }); G.bus.emit('tea', { emp: e, state: 'chime' }); say(G, e, 'tea'); e.play?.('bow', 1.7); yield* AI.wait(1.35); if (h.teaT > 0) { placeTea(G, e); yield* AI.wait(.45); h.teaT = 0; yield* AI.retreat(6); } continue; }
      if (h.cdMeet <= 0 && d > 2 && d < 12 && !busy(G) && AI.rnd() < .5) { h.cdMeet = h.p2 ? 11 : 14; say(G, e, 'invite'); e.play?.('point', .6); const reps = h.p2 ? 3 : 1;
        for (let i = 0; i < reps; i++) { invite(G, e, clamp(b.pos.x + (b.vel?.x || 0) * .5, -15, 15), clamp(b.pos.z + (b.vel?.z || 0) * .5, -11, 11), e.yaw, h.p2 ? 1.05 : 1.2); yield* AI.wait(i < reps - 1 ? .62 : .3); if (h.caught > 0) break; } yield* AI.approach(3, { max: 1 }); continue; }
      if (e.heals > 0 && e.hp < e.maxHp * .58) {         // lunch: never in front of him, always as soon as it's quiet
        const near = G.threats.some(t => { const r = t.shape === 'line' ? (t.len || 8) : (t.r || 2); return Math.hypot((t.x || 0) - e.pos.x, (t.z || 0) - e.pos.z) < r + 3; }), op = AI.opening();
        if (op > 1.3 || !near && (d > 7.5 || d > 5 && !busy(G))) { yield* AI.heal(); continue; }
        if (e.st > 14) { yield* AI.retreat(9.5, { max: .45, sprint: true }); if (AI.gap() > 7) continue; yield* AI.wait(.02); continue; } yield* AI.strafe(.2, undefined, { dist: 9, run: true }); continue; }
      if (h.cdMail <= 0 && d > 5 && AI.rnd() < .55) { h.cdMail = 5; if (AI.rnd() < .45) say(G, e, 'email'); e.play?.('throw', .42); if (yield* AI.wait(.26)) mail(G, e, h.p2 ? 5 : 3); yield* AI.wait(.2); continue; }
      yield* AI.default();
    }
  },
};

// everything you only see: runs with the picture, also while a scene plays
function visual(G, e, dt) {
  const h = e.hold; if (!h || !e.wings) return; h.t += dt; if (e.pos && dt > 0) { const p = e.rig?.parts12; if (p?.cape) updateCape(p.cape, e, dt, h.t); if (p?.planner) { h.gk = (h.gk || 0) + ((h.guard ? 1 : 0) - (h.gk || 0)) * (1 - Math.exp(-dt * 20)); p.planner.scale.setScalar(1 + h.gk * .35); } }
  updateWings(G, e, dt, h.t); updateStamps(e, dt);
}

function init(G, e) {
  if (e.hold) return e.hold;
  const h = e.hold = { t: 0, seed: Math.floor(G.rng() * 5), book: [], free: [0, 1, 2, 3, 4, 5, 6], k: Math.floor(G.rng() * 6), appt: null, parry: 0, lateT: 0, lateN: 0, parriedN: 0, guard: 0, riposte: 0, spread: 1, p2: 0, surprised: 0, caught: 0, caughtN: 0, cdMeet: 6, cdMail: 2,
    teaAt: 22 + G.rng() * 12, teaN: 0, teaT: 0, thanked: 0, cross: 0, moved: 0, tea: { on: false }, meets: [{}, {}, {}], envs: Array.from({ length: 8 }, () => ({})) };
  const sys = { id: 'assistant_fx', update: (g, dt) => visual(g, e, dt) };
  if (!G.headless && has()) { try { buildWings(G, e); G.scene.add(e.wings); e.stamps = []; e.stampI = 0; for (let i = 0; i < 3; i++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: K.declined, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); m.renderOrder = 20; m.visible = false; G.scene.add(m); e.stamps.push({ m, t: 9, size: 3 }); } buildMeets(G, e); buildEnvs(G, e); buildTea(G, e); e.tabs = e.rig?.parts12?.tabs; G.systems?.push(sys); } catch (x) { G.err?.('assistant fx', x); } }
  // she has watched the whole day on the call: what you leaned on is already in her book
  const mem = G.memory?.book || {}, used = Object.keys(mem).map(k => [k, mem[k]?.n || 0]).filter(x => x[1] >= 2 && G.attackById?.(x[0])?.phase === 1).sort((x, y) => y[1] - x[1]).slice(0, 4); for (const [id, c] of used.reverse()) { const a = book(G, e, id, c >= 4 ? 2 : 1, true); a.t = mem[id].tap || mem[id].t || 0; }
  const off = [];
  // the lesson = how long it took from the first sign to the blow, as everybody could see it
  off.push(G.bus.on('lesson', l => { if (G.emp !== e || e.dead) return; const a = book(G, e, l.id, l.held > .12 ? 0 : 1); if (a && !(l.held > .12)) a.t = a.t ? a.t + (l.t - a.t) * .5 : l.t; }));
  off.push(G.bus.on('dodge', d => { if (d?.emp === e && h.parry > 0) DEF.parried(G, e, d.atk?.id || h.last); }));
  off.push(G.bus.on('impact', p => { const q = h.tea; if (q.on && q.t > .3 && p && p.x !== undefined && Math.hypot(p.x - q.x, p.z - q.z) < Math.min(p.r || 1.5, 6)) breakTea(G, e); }));
  h.clean = () => { for (const f of off.splice(0)) try { f(); } catch (x) { } const i = G.systems?.indexOf(sys) ?? -1; if (i >= 0) G.systems.splice(i, 1); for (const o of [e.wings, h.tea.g, ...(e.stamps || []).map(s => s.m), ...(e.loose || []).map(s => s.m), ...h.meets.map(m => m.g), ...h.envs.map(q => q.m)]) if (o) o.parent?.remove(o); };
  return h;
}

export default DEF;
DEF.kit = { invite, placeTea, mail, book, stamp: (e, k, ...a) => stamp(e, K?.[k], ...a) };   // for tests and scenes
