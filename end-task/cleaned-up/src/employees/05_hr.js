// EMPLOYEE 5 - PAM PHLETT, Human Resources, 4 years (s58)
// GAG: she processed everybody's layoff this morning, then found her own form at the bottom of the pile. She has read the handbook. She IS carrying the handbook. It's the size of a door.
// How she plays: the GREATSHIELD POKER. Stands behind the EMPLOYEE HANDBOOK and pokes you round the side with a telescopic pointer.
// Every blow you land on the closed book is an INCIDENT, stamped on the cover: one, two, three. On the third she OPENS the book and reads it to you.
// How you beat her: (1) heavies and strings empty her stamina -> the binder bursts, pages everywhere, she has to pick them up. (2) HOLD a swing: after a
// second behind the book she peeks. (3) waves, floor and grabs go under and around the cover. (4) while the book is OPEN it blocks nothing: feed her three
// incidents and smash it. (5) she heals behind the book, stood on the floor like a wall: hit it hard and it falls on her.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const W = .98, H = 1.38, D = .2;
const HEAD = typeof document === 'undefined';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, TAU = Math.PI * 2;
const wrap = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
const R = () => Math.random();

// ------------------------------------------------------------------ drawing
const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
function drawCover(x, w, h) {
  const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#7a2143'); g.addColorStop(.5, '#5e1633'); g.addColorStop(1, '#3d0c20'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 5200; i++) { x.fillStyle = R() < .5 ? 'rgba(255,190,210,.045)' : 'rgba(10,0,5,.09)'; const s = 1 + R() * 3; x.fillRect(R() * w, R() * h, s, s * .7); }
  x.strokeStyle = '#e9c67a'; x.lineWidth = 7; x.strokeRect(26, 26, w - 52, h - 52); x.lineWidth = 2; x.strokeRect(40, 40, w - 80, h - 80);
  x.setLineDash([9, 7]); x.strokeStyle = 'rgba(255,214,230,.35)'; x.lineWidth = 3; x.strokeRect(11, 11, w - 22, h - 22); x.setLineDash([]);
  // the house mark: a dark window with one cracked pane
  x.save(); x.translate(w / 2, 104); x.strokeStyle = '#e9c67a'; x.lineWidth = 6; x.strokeRect(-30, -34, 60, 68); x.beginPath(); x.moveTo(0, -34); x.lineTo(0, 34); x.moveTo(-30, 0); x.lineTo(30, 0); x.stroke(); x.lineWidth = 2.5; x.beginPath(); x.moveTo(3, -4); x.lineTo(13, -14); x.lineTo(11, -22); x.moveTo(13, -14); x.lineTo(24, -18); x.moveTo(13, -14); x.lineTo(20, -30); x.stroke(); x.restore();
  x.textAlign = 'center'; x.fillStyle = '#f2d48e'; x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 5; x.shadowOffsetY = 3;
  x.font = '700 25px Georgia,serif'; x.fillText('P A N E F U L', w / 2, 176);
  x.font = '700 65px Georgia,serif'; x.fillText('EMPLOYEE', w / 2, 258); x.fillText('HANDBOOK', w / 2, 332);
  x.font = 'italic 25px Georgia,serif'; x.fillText('ninth edition, unabridged', w / 2, 372); x.shadowColor = 'transparent'; x.shadowBlur = 0; x.shadowOffsetY = 0;
  // the incident log in its clear pocket
  x.fillStyle = '#f7f2e6'; x.fillRect(58, 408, w - 116, 206); x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.moveTo(58, 408); x.lineTo(190, 408); x.lineTo(96, 614); x.lineTo(58, 614); x.fill();
  x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 2; x.strokeRect(58, 408, w - 116, 206);
  x.fillStyle = '#33202a'; x.font = '700 25px Arial,sans-serif'; x.fillText('INCIDENTS THIS MEETING', w / 2, 443);
  for (let i = 0; i < 3; i++) { const a = 80 + i * 121; x.setLineDash([8, 6]); x.strokeStyle = '#b9a9a0'; x.lineWidth = 3; x.strokeRect(a, 462, 110, 110); x.setLineDash([]); x.fillStyle = 'rgba(120,90,90,.28)'; x.font = '700 72px Georgia,serif'; x.fillText(i + 1, a + 55, 542); }
  x.fillStyle = '#6d5a5a'; x.font = '19px Arial,sans-serif'; x.fillText('three incidents = mandatory reading', w / 2, 599);
  x.fillStyle = '#e9c67a'; x.font = '700 22px Arial,sans-serif'; x.fillText('PROPERTY OF H.R.  DO NOT HIT', w / 2, 664);
}
function drawPage(x, w, h) {
  x.fillStyle = '#fbf6ea'; x.fillRect(0, 0, w, h); x.fillStyle = '#5b1730'; x.font = '700 46px Georgia,serif'; x.fillText('SECTION 9', 40, 78); x.font = 'italic 27px Georgia,serif'; x.fillText('Conduct towards leadership', 40, 116);
  x.strokeStyle = '#5b1730'; x.lineWidth = 3; x.beginPath(); x.moveTo(40, 134); x.lineTo(w - 40, 134); x.stroke();
  x.fillStyle = '#2a2226'; x.font = '700 28px Georgia,serif'; const L = ['9.1  Do not hit the CEO.', '9.2  See 9.1.', '9.3  (removed by Legal)', '9.4  Chairs are not vehicles.', '9.5  This page is watching.']; L.forEach((s, i) => x.fillText(s, 40, 184 + i * 50));
  x.strokeStyle = '#ff2a3c'; x.lineWidth = 7; x.lineCap = 'round'; x.beginPath(); x.moveTo(34, 178); x.lineTo(382, 170); x.moveTo(36, 186); x.lineTo(376, 180); x.stroke();
  x.fillStyle = '#b8ada6'; for (let i = 0; i < 15; i++) x.fillRect(40, 440 + i * 17, (w - 80) * (.62 + .38 * Math.abs(Math.sin(i * 7.3))), 6);
}
function drawStamps(x, w, h) {
  const s = h; for (let i = 0; i < 3; i++) { x.save(); x.translate(s * (i + .5), s / 2); x.strokeStyle = x.fillStyle = '#ff1f38'; x.lineWidth = s * .045; x.beginPath(); x.roundRect(-s * .42, -s * .42, s * .84, s * .84, s * .09); x.stroke(); x.lineWidth = s * .014; x.strokeRect(-s * .355, -s * .355, s * .71, s * .71);
    x.textAlign = 'center'; x.font = `900 ${s * .44}px Georgia,serif`; x.fillText(i + 1, 0, s * .12); x.font = `900 ${s * .125}px Arial,sans-serif`; x.fillText('INCIDENT', 0, s * .275);
    x.globalCompositeOperation = 'destination-out'; for (let k = 0; k < 420; k++) { x.fillStyle = `rgba(0,0,0,${R() * .55})`; x.fillRect((R() - .5) * s, (R() - .5) * s, 1 + R() * 4, 1 + R() * 2); } x.restore(); }
}
function drawTraining(x, w, h) {
  const c = w / 2; x.save(); x.beginPath(); x.arc(c, c, c - 4, 0, TAU); x.clip(); const g = x.createRadialGradient(c, c, 20, c, c, c); g.addColorStop(0, 'rgba(214,196,255,.62)'); g.addColorStop(1, 'rgba(120,80,210,.5)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.fillStyle = 'rgba(40,16,80,.88)'; x.fillRect(0, c - 128, w, 112); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '800 58px Arial,sans-serif'; x.fillText('MANDATORY', c, c - 74 + 12); x.font = '800 58px Arial,sans-serif'; x.fillStyle = '#2a1050'; x.fillText('TRAINING', c, c + 46);
  x.font = '600 26px Arial,sans-serif'; x.fillText('Module 1 of 48', c, c + 92); x.fillStyle = 'rgba(42,16,80,.3)'; x.fillRect(c - 130, c + 114, 260, 16); x.fillStyle = '#ff5c8a'; x.fillRect(c - 130, c + 114, 9, 16); x.restore();
  x.strokeStyle = '#fff'; x.lineWidth = 7; x.beginPath(); x.arc(c, c, c - 8, 0, TAU); x.stroke();
}

// ------------------------------------------------------------------ geometry, made once
let L = null;
function lib() {
  if (L) return L; L = {};
  const paint = (geo, color, p, r) => { geo = geo.index ? geo.toNonIndexed() : geo; const m = new THREE.Matrix4().compose(new THREE.Vector3(...(p || [0, 0, 0])), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(r || [0, 0, 0]))), new THREE.Vector3(1, 1, 1)); geo.applyMatrix4(m); const n = geo.attributes.position.count, c = new Float32Array(n * 3), k = new THREE.Color(color); for (let i = 0; i < n; i++) { c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b; } geo.deleteAttribute('uv'); geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); return geo; };
  L.paint = paint;
  const slab = (w, h, d, r = .03) => { const s = new THREE.Shape(), a = w / 2 - .006, b = h / 2 - .006; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); const g = new THREE.ExtrudeGeometry(s, { depth: d - .012, bevelEnabled: true, bevelThickness: .006, bevelSize: .006, bevelSegments: 2, curveSegments: 5 }); g.translate(0, 0, -(d - .012) / 2); return g; };
  const matt = [paint(slab(W, H, .034), 0x5b1730, [0, 0, -D / 2]), paint(new THREE.BoxGeometry(.034, H - .02, D), 0x4a1026, [-W / 2 + .01, 0, 0])];
  // the pages: a fat, slightly uneven block, and the dividers sticking out of it
  for (let i = 0; i < 9; i++) matt.push(paint(new THREE.BoxGeometry(W * .9 - R() * .012, H * .93 - R() * .012, D * .078), i % 2 ? 0xf3ecdb : 0xe6dcc6, [.02 + R() * .006, R() * .004, -D * .37 + i * D * .083]));
  const tabs = [0xff5c6c, 0xffa53d, 0xffe14d, 0x5fd68a, 0x4cc3ff, 0x8a7dff, 0xff7ad1]; tabs.forEach((c, i) => matt.push(paint(new THREE.BoxGeometry(.075, .13, .008), c, [W / 2 - .012, H * .36 - i * .165, -D * .32 + i * D * .095])));
  L.matt = mergeGeometries(matt);
  const met = []; for (const y of [-.42, 0, .42]) met.push(paint(new THREE.TorusGeometry(.082, .011, 8, 22), 0xdfe5ee, [-W / 2 + .12, y, .012], [Math.PI / 2, 0, 0]));
  for (const y of [-.5, .5]) met.push(paint(new THREE.CylinderGeometry(.02, .02, .04, 12), 0xe9c67a, [-W / 2 - .004, y, 0], [0, 0, Math.PI / 2]));
  met.push(paint(new THREE.TorusGeometry(.055, .014, 8, 24), 0xdfe5ee, [-W / 2 - .008, -.1, 0], [0, Math.PI / 2, 0]));          // the finger hole every lever-arch file has
  met.push(paint(new THREE.BoxGeometry(.05, .3, .03), 0xdfe5ee, [.02, .02, -D / 2 - .06]), paint(new THREE.BoxGeometry(.04, .035, .06), 0xdfe5ee, [.02, .16, -D / 2 - .035]), paint(new THREE.BoxGeometry(.04, .035, .06), 0xdfe5ee, [.02, -.12, -D / 2 - .035]));
  L.met = mergeGeometries(met);
  const front = slab(W, H, .034); front.translate(W / 2, 0, 0); L.front = paint(front, 0x5b1730);
  const cor = []; for (const [a, b] of [[W - .055, H / 2 - .055], [W - .055, -H / 2 + .055]]) { cor.push(paint(new THREE.BoxGeometry(.12, .12, .046), 0xe9c67a, [a, b, 0])); } L.corners = mergeGeometries(cor);
  L.mMatt = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .58, metalness: 0 }); L.mMet = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .2, metalness: 1 });
  L.tCover = tex(512, 720, drawCover); L.tPage = tex(512, 720, drawPage); L.tStamp = tex(768, 256, drawStamps); L.tTrain = tex(512, 512, drawTraining);
  L.stamp = [0, 1, 2].map(i => { const g = new THREE.PlaneGeometry(.225, .225), uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setX(k, (uv.getX(k) + i) / 3); return g; });
  // a loose sheet, slightly curled
  const pg = new THREE.PlaneGeometry(.22, .3, 3, 1), pp = pg.attributes.position; for (let i = 0; i < pp.count; i++) pp.setZ(i, Math.pow(pp.getX(i) / .11, 2) * .022); pg.computeVertexNormals(); L.sheet = pg;
  L.tSheet = tex(64, 88, (x, w, h) => { x.fillStyle = '#fffaf0'; x.fillRect(0, 0, w, h); x.fillStyle = '#5b1730'; x.fillRect(7, 8, 34, 5); x.fillStyle = '#a79c98'; for (let i = 0; i < 9; i++) x.fillRect(7, 20 + i * 7, 30 + ((i * 37) % 20), 2.4); });
  // the badges she collected this morning, on a ring at her hip like trophies
  const bd = []; const cols = [0xe0567a, 0x3f7bff, 0x2bb673, 0xffa53d, 0x8a7dff, 0x20b7c9, 0xd94b3d, 0xf2c530]; cols.forEach((c, i) => { const a = -.75 + i * .21, y = -.11 - (i % 3) * .035; bd.push(paint(new THREE.BoxGeometry(.055, .078, .005), 0xf7f7f4, [a * .13, y, .012 + i * .0035], [.12, 0, a * .55]), paint(new THREE.BoxGeometry(.056, .02, .006), c, [a * .13 - .0, y + .028, .0135 + i * .0035], [.12, 0, a * .55]), paint(new THREE.BoxGeometry(.008, .1, .003), c, [a * .075, y * .42, .008 + i * .003], [0, 0, a * .8])); }); L.badges = mergeGeometries(bd);
  const pc = []; for (const s of [-1, 1]) { pc.push(paint(new THREE.CylinderGeometry(.0068, .0068, .23, 6), s > 0 ? 0xf2b61f : 0xe0567a, [0, 0, 0], [.35, 0, s * .95]), paint(new THREE.CylinderGeometry(.0074, .0074, .028, 8), 0xf59ab5, [-s * .1, .066, .024], [.35, 0, s * .95])); } L.pencils = mergeGeometries(pc);
  return L;
}

// ------------------------------------------------------------------ loose pages (one instanced mesh for everything, world space)
const N = 150; let P = null;
function pages(G) {
  if (P) { if (P.mesh.parent !== G.scene) G.scene.add(P.mesh); return P; }
  const l = lib(), m = new THREE.InstancedMesh(l.sheet, new THREE.MeshStandardMaterial({ map: l.tSheet, roughness: .85, side: THREE.DoubleSide, emissive: 0xfff2dc, emissiveIntensity: .22, emissiveMap: l.tSheet }), N);
  m.frustumCulled = false; m.count = N; m.castShadow = false; m.receiveShadow = false; const M0 = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < N; i++) m.setMatrixAt(i, M0); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  P = { mesh: m, i: 0, live: 0, d: Array.from({ length: N }, () => ({ on: 0 })), t: 0, at: 0 }; G.scene.add(m);
  m.onBeforeRender = () => { const n = performance.now(), dt = Math.min(.05, (n - P.at) / 1000); if (dt < .002) return; P.at = n; stepPages(G.paused || G._stop > 0 ? 0 : dt * (G._slowT > 0 ? G._slow : 1)); };      // they keep falling in the scenes too
  return P;
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
function throwPage(x, y, z, vx, vy, vz, life = 2.2, size = 1) { if (!P) return; P.mesh.visible = true; const d = P.d[P.i = (P.i + 1) % N]; d.on = 1; d.x = x; d.y = y; d.z = z; d.vx = vx; d.vy = vy; d.vz = vz; d.rx = R() * TAU; d.ry = R() * TAU; d.rz = R() * TAU; d.wx = (R() - .5) * 16; d.wy = (R() - .5) * 9; d.life = d.max = life * (.8 + R() * .4); d.ph = R() * TAU; d.s = size * (.85 + R() * .4); d.floor = 0; }
function stepPages(dt) {
  if (!P || dt <= 0) return; let any = 0; P.t += dt;
  for (let i = 0; i < N; i++) { const d = P.d[i]; if (!d.on) continue; any = 1; d.life -= dt;
    if (d.life <= 0) { d.on = 0; P.mesh.setMatrixAt(i, _m.makeScale(0, 0, 0)); continue; }
    if (!d.floor) { const k = Math.exp(-dt * 1.7); d.vx *= k; d.vz *= k; d.vy = d.vy * Math.exp(-dt * 2.2) - 4.2 * dt; d.x += (d.vx + Math.sin(P.t * 5 + d.ph) * .5) * dt; d.y += d.vy * dt; d.z += (d.vz + Math.cos(P.t * 4.3 + d.ph) * .5) * dt; d.rx += d.wx * dt; d.ry += d.wy * dt; d.wx *= .985;
      if (d.y < .02) { d.y = .016 + i * .00012; d.floor = 1; d.rx = -Math.PI / 2; d.ry = 0; d.life = Math.min(d.life + 1.5, 4); d.max = d.life + 1; } }
    const s = d.s * Math.min(1, d.life * 2.5); _e.set(d.rx, d.floor ? 0 : d.ry, d.rz); P.mesh.setMatrixAt(i, _m.compose(_p.set(d.x, d.y, d.z), _q.setFromEuler(_e), _s.set(s, s, s))); }
  if (any || P.live) P.mesh.instanceMatrix.needsUpdate = true; P.live = any; P.mesh.visible = !!any;
}
function burst(x, y, z, n, v = 3.4, up = 3) { for (let i = 0; i < n; i++) { const a = R() * TAU, s = v * (.3 + R()); throwPage(x + Math.sin(a) * .2, y + (R() - .5) * .8, z + Math.cos(a) * .2, Math.sin(a) * s, up * (.3 + R()), Math.cos(a) * s, 2.8); } }

// ------------------------------------------------------------------ the binder (a child of rig.root, moved in root space by its own springs)
// p = position of its middle, r = rotation, open = how far the cover is open, L/R = where the hands are
const MODES = {
  carry: { p: [.46, .92, .1], r: [.12, .95, -.12], open: 0 }, guard: { p: [.07, .86, .5], r: [-.06, .04, 0], open: 0 }, peek: { p: [.2, .56, .46], r: [.22, .16, -.1], open: 0 }, poke: { p: [.27, .85, .46], r: [-.04, .42, -.05], open: 0 },
  bash: { p: [.03, 1.02, 1.12], r: [-.24, 0, 0], open: 0 }, cock: { p: [.2, .95, .24], r: [.18, .3, .06], open: 0 }, raise: { p: [0, 2.12, -.12], r: [-1.05, 0, 0], open: 0 }, slam: { p: [0, .16, 1.28], r: [1.5, 0, 0], open: 0 },
  rest: { p: [.12, H / 2, .56], r: [.1, .1, .03], open: 0 },
  open: { p: [.06, 1.12, .52], r: [-.2, .08, 0], open: 2.55 }, broken: { p: [.62, .5, .42], r: [.5, .5, -1.15], open: 1.9 }, back: { p: [0, 1.22, -.3], r: [.12, Math.PI, .16], open: 0 }, plant: { p: [0, H / 2 + .01, .78], r: [0, 0, 0], open: 0 }, fall: { p: [0, .24, .22], r: [-1.44, 0, 0], open: .5 }, aside: { p: [.98, H / 2, -.1], r: [0, .35, .04], open: 0 }, drop: { p: [.55, .12, .5], r: [1.5, .3, .4], open: 2.2 },
};
function makeBinder() {
  const l = lib(), g = new THREE.Group(); g.name = 'handbook'; const add = (geo, mat, par = g, sh = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = sh; m.receiveShadow = true; par.add(m); return m; };
  add(l.matt, l.mMatt); add(l.met, l.mMet);
  const page = add(new THREE.PlaneGeometry(W * .88, H * .9), new THREE.MeshStandardMaterial({ map: l.tPage, roughness: .8, emissive: 0xffffff, emissiveMap: l.tPage, emissiveIntensity: .05 }), g, false); page.position.set(.02, 0, D * .345);
  const piv = new THREE.Group(); piv.position.set(-W / 2, 0, D / 2 - .002); g.add(piv); add(l.front, l.mMatt, piv); add(l.corners, l.mMet, piv);
  const face = add(new THREE.PlaneGeometry(W - .05, H - .05), new THREE.MeshStandardMaterial({ map: l.tCover, roughness: .5, metalness: .08, emissive: 0xff2040, emissiveIntensity: 0 }), piv, false); face.position.set(W / 2, 0, .0185);
  const inner = add(new THREE.PlaneGeometry(W * .9, H * .9), new THREE.MeshStandardMaterial({ color: 0xe9dcc8, roughness: .9 }), piv, false); inner.position.set(W / 2, 0, -.0185); inner.rotation.y = Math.PI;
  const st = l.stamp.map((geo, i) => { const m = add(geo, new THREE.MeshBasicMaterial({ map: l.tStamp, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, toneMapped: false }), piv, false); m.position.set(W / 2 + (i - 1) * .2198, (.5 - 517 / 720) * (H - .05), .0215 + i * .0006); m.rotation.z = [.16, -.1, .22][i]; m.visible = false; return m; });
  return { g, piv, face, page, st, mode: 'carry', stiff: 16, cur: { p: new THREE.Vector3(.46, .92, .1), q: new THREE.Quaternion(), open: 0 }, jolt: 0, joltV: 0, n: 0, stampT: 9, glow: 0, heat: 0, tilt: 0 };
}
// the pointer: four chrome tubes that slide out of each other, and a red ball
function makePointer() {
  const g = new THREE.Group(); g.name = 'pointer'; const l = lib(), chrome = new THREE.MeshStandardMaterial({ color: 0xe8edf5, metalness: 1, roughness: .14 }), seg = [];
  const grip = new THREE.Mesh(mergeGeometries([l.paint(new THREE.CylinderGeometry(.021, .018, .24, 12), 0x1a1418, [0, .02, 0]), l.paint(new THREE.TorusGeometry(.021, .005, 6, 16), 0xe9c67a, [0, .14, 0], [Math.PI / 2, 0, 0]), l.paint(new THREE.BoxGeometry(.008, .14, .012), 0xe9c67a, [0, .06, .024])]), l.mMatt); grip.castShadow = true; g.add(grip);
  for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.0145 - i * .0026, .0145 - i * .0026, .46, 10), chrome); m.castShadow = i < 2; g.add(m); seg.push(m); }
  const tip = new THREE.Mesh(new THREE.SphereGeometry(.036, 16, 12), new THREE.MeshStandardMaterial({ color: 0xff2a3c, emissive: 0xff1a30, emissiveIntensity: 1.5, roughness: .3 })); g.add(tip);
  const set = k => { for (let i = 0; i < 4; i++) seg[i].position.y = .34 + i * (.05 + .39 * k); tip.position.y = seg[3].position.y + .25; }; set(.12); return { g, set, tip, k: .12, want: .12 };
}

// two-bone arm: put the hand of side S at a point given in root space
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _mi = new THREE.Matrix4();
function reach(rig, S, x, y, z, swivel, w = 1) {
  const j = rig.j, sh = j['sh' + S], el = j['el' + S], a = rig.P.up, b = rig.P.fore + .07; if (!sh) return;
  rig.root.updateWorldMatrix(true, false); j.chest.updateWorldMatrix(true, false); _a.set(x, y, z).applyMatrix4(rig.root.matrixWorld).applyMatrix4(_mi.copy(j.chest.matrixWorld).invert()).sub(sh.position);
  const d = clamp(_a.length(), .12, a + b - .004), bend = Math.PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1)); _b.set(0, -a - b * Math.cos(bend), b * Math.sin(bend)).normalize(); _c.copy(_a).normalize();
  _qa.setFromUnitVectors(_b, _c); _qb.setFromAxisAngle(_c, swivel); _qa.premultiply(_qb); if (w >= 1) sh.quaternion.copy(_qa); else sh.quaternion.slerp(_qa, w); el.rotation.set(el.rotation.x + (-bend - el.rotation.x) * w, el.rotation.y * (1 - w), el.rotation.z * (1 - w)); j['hand' + S].rotation.set(0, 0, 0);
}

const _tp = new THREE.Vector3(), _tq = new THREE.Quaternion(), _te = new THREE.Euler(0, 0, 0, 'YXZ'), _f = new THREE.Vector3();
function animate(rig, dt) {           // runs after the shared animator, every frame, in the fight, in scenes and in the webcam tile
  const h = rig.hr; if (!h) return; const B = h.b, T = h.p, m = MODES[B.mode] || MODES.carry; h.t += dt;
  const br = Math.sin(h.t * 2.1) * .012, k = 1 - Math.exp(-dt * B.stiff);
  B.joltV += (-B.jolt * 260 - B.joltV * 17) * dt; B.jolt += B.joltV * dt;
  _tp.set(m.p[0], m.p[1] + (B.mode === 'plant' || B.mode === 'fall' || B.mode === 'drop' ? 0 : br), m.p[2] + B.jolt * .3); _te.set(m.r[0] - B.jolt * .5, m.r[1], m.r[2] + (h.shake ? Math.sin(h.t * 47) * .035 * h.shake : 0)); _tq.setFromEuler(_te);
  if (B.mode === 'back') { rig.root.updateWorldMatrix(true, false); rig.j.chest.updateWorldMatrix(true, false); _mi.copy(rig.root.matrixWorld).invert().multiply(rig.j.chest.matrixWorld); _tp.set(0, -.12, -.3).applyMatrix4(_mi); _qa.setFromRotationMatrix(_mi); _te.set(0, Math.PI, .16); _tq.setFromEuler(_te).premultiply(_qa); B.cur.p.lerp(_tp, .5); B.cur.q.slerp(_tq, .5); }
  if (B.mode === 'carry') { _tp.y += Math.abs(Math.sin(h.t * 7)) * .03 * (h.run || 0); }
  B.cur.p.lerp(_tp, k); B.cur.q.slerp(_tq, k); B.cur.open += (m.open - B.cur.open) * (1 - Math.exp(-dt * 13)); B.g.position.copy(B.cur.p); B.g.quaternion.copy(B.cur.q); B.piv.rotation.y = -B.cur.open + (B.mode === 'open' ? Math.sin(h.t * 31) * .04 : 0);
  B.heat = Math.max(0, B.heat - dt * 3.2); B.face.material.emissiveIntensity = B.heat * .8; const gl = B.mode === 'open' ? 1.5 + Math.sin(h.t * 26) * .35 : .05; B.page.material.emissiveIntensity += (gl - B.page.material.emissiveIntensity) * Math.min(1, dt * 12);
  B.stampT += dt; B.st.forEach((s, i) => { s.visible = i < B.n; if (s.visible) { const z = i === B.n - 1 ? 1 + 1.6 * Math.pow(clamp(1 - B.stampT / .13, 0, 1), 2) : 1; s.scale.set(z, z, 1); } });
  T.k += (T.want - T.k) * (1 - Math.exp(-dt * (T.want > T.k ? 42 : 11))); T.set(T.k);
  // hands
  if (h.arms > .01) { const c = B.cur; _f.set(.02, .02, -D / 2 - .06).applyQuaternion(c.q).add(c.p); const wL = h.arms * (B.mode === 'plant' || B.mode === 'fall' || B.mode === 'drop' || B.mode === 'back' || B.mode === 'broken' ? 0 : 1); if (wL > 0) reach(rig, 'L', _f.x, _f.y, _f.z, -.45, wL);
    if (B.mode === 'raise' || B.mode === 'slam' || B.mode === 'open' || B.mode === 'bash') { _f.set(.38, -.1, -D / 2 - .04).applyQuaternion(c.q).add(c.p); if (B.mode !== 'bash') reach(rig, 'R', B.cur.p.x - .3, _f.y, _f.z, .45, h.arms); }
    if (h.point > .01) { const e = h.lunge; reach(rig, 'R', -.36 + .16 * e, 1.24 + .06 * e, .16 + .48 * e, .7, h.point * h.arms); } }
  if (h.arms > .3 && h.point > .3) aimPointer(rig, .1, .08, h.aim ?? 0);
  rig.curl('L', 1); rig.curl('R', 1);
}
// aim the pointer (it sits in the right fist) along a direction in root space
function aimPointer(rig, yaw, pitch, w) { const g = rig.hr.p.g, par = g.parent; if (!par) return; par.updateWorldMatrix(true, false); par.getWorldQuaternion(_qa).invert(); rig.root.getWorldQuaternion(_qb); _te.set(Math.PI / 2 - pitch, yaw, 0); _tq.setFromEuler(_te); _qa.multiply(_qb).multiply(_tq); g.quaternion.slerp(_qa, w); }


// ------------------------------------------------------------------ the fight
// what the book can't stop: whatever comes along the floor (waves, zones, rings under her feet), grabs, and anything from behind
const under = th => !!th && (th.unblockable || ['wave', 'zone', 'ring', 'grab', 'body', 'cells', 'field', 'rect'].includes(th.shape) || th.kind === 'unblockable' || th.kind === 'grab');
const hitT = th => th.hitAt ?? th.at ?? 0;
const front = (G, e, o) => { if (o && o.th && o.th.shape === 'proj' && o.dir) return Math.abs(wrap(Math.atan2(-o.dir.x, -o.dir.z) - e.yaw)) < 1.35; const f = G.boss.pos; const x = f.x ?? G.boss.pos.x, z = f.z ?? G.boss.pos.z; return Math.abs(wrap(Math.atan2(x - e.pos.x, z - e.pos.z) - e.yaw)) < 1.25; };
const bark = (G, e, key, always) => { const t = G.pick(def.lines[key] || []); if (!t || (!always && G.rt - (e._said || -9) < 2)) return; e._said = G.rt; G.say?.(def.id, t, { emp: e, kind: key }); };
const st = e => e._hr || (e._hr = { inc: 0, incT: -9, guardT: 0, peek: 0, peekAt: 9, want: false, seen: new Map(), read: 0, need: false, px: 0, pz: 0, broken: 0, plant: 0, under: 0, tick: 0, ticks: 0, train: null, sit: 0, blocks: 0, atkT: -9, atkId: null, blockedT: -9, threat: null });

function incident(G, e, h) {
  if (G.t - h.incT < .8 || h.need) return; h.incT = G.t; h.inc++; const B = e.rig.hr?.b; if (B) { B.n = h.inc; B.stampT = 0; }
  G.sfx?.('hr-stamp', { pos: e.pos, vol: .9, rate: 1 + h.inc * .05 }); bark(G, e, 'incident' + h.inc, h.inc === 3); G.bus.emit('incident', { emp: e, n: h.inc }); if (h.inc >= 3) h.need = true;
}
function clearIncidents(e, h) { h.inc = 0; h.need = false; const B = e.rig.hr?.b; if (B) B.n = 0; }
function guardBreak(G, e, h, dir, sec = 2.35) {
  h.broken = sec; h.want = false; h.plant = 0; clearIncidents(e, h); const B = e.rig.hr?.b; if (B) { B.stiff = 9; }
  if (!G.headless) { pages(G); burst(e.pos.x, 1.05, e.pos.z, 64, 4, 4.4); } G.sfx?.('hr-burst', { pos: e.pos, vol: 1 }); G.fx?.spawn?.('guardbreak', { x: e.pos.x, y: 1.1, z: e.pos.z }, { dir, big: true }); G.shake?.(.4, .3); G.hitstop?.(.09);
  e.stagger(sec, { anim: 'guardbreak' }); e.st = Math.max(e.st, 22); e.vel.set((dir?.x || 0) * 6, 0, (dir?.z || 0) * 6); bark(G, e, 'guardbreak', true); G.bus.emit('guardbreak', { emp: e }); G.feel?.verdict?.('guardbreak', { emp: e, good: true });
}
let trainMesh = null;
function training(G, h) {              // you were read to: now you're enrolled. A projected slide on the floor, your casters stick to it. Roll out of it.
  const b = G.boss; h.train = { x: b.pos.x, z: b.pos.z, t: 5.5, r: 3.4 }; if (G.headless) return;
  if (!trainMesh) { trainMesh = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 6.8), new THREE.MeshBasicMaterial({ map: lib().tTrain, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); trainMesh.rotation.x = -Math.PI / 2; trainMesh.renderOrder = 3; }
  trainMesh.position.set(h.train.x, .025, h.train.z); trainMesh.rotation.z = Math.atan2(b.pos.x - G.emp.pos.x, b.pos.z - G.emp.pos.z); G.scene.add(trainMesh);
}
let cone = null;
function coneMesh(G) { if (!cone) { const g = new THREE.CircleGeometry(9, 28, Math.PI / 2 - .5, 1); g.rotateX(-Math.PI / 2); g.rotateY(Math.PI); cone = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xff7aa8, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3 })); cone.renderOrder = 2; } if (cone.parent !== G.scene) G.scene.add(cone); return cone; }

const slip = () => { const l = lib(); if (!l.slipM) { l.slipM = new THREE.MeshStandardMaterial({ map: tex(128, 176, (x, w, h) => { x.fillStyle = '#ff9fc0'; x.fillRect(0, 0, w, h); x.fillStyle = '#5b0f2c'; x.textAlign = 'center'; x.font = '900 24px Arial'; x.fillText('WRITTEN', w / 2, 40); x.fillText('WARNING', w / 2, 68); x.fillStyle = 'rgba(91,15,44,.45)'; for (let i = 0; i < 6; i++) x.fillRect(16, 90 + i * 13, w - 32 - (i * 23) % 40, 5); }), side: THREE.DoubleSide, roughness: .8, emissive: 0xff5c94, emissiveIntensity: .45 }); l.slipG = new THREE.PlaneGeometry(.42, .58); } const g = new THREE.Group(), m = new THREE.Mesh(l.slipG, l.slipM); m.rotation.x = 1.2; g.add(m); g.geometry = { dispose() { } }; return g; };


function blockFx(G, e, h, dmg, dir) {
  h.px += dir.x * (2.2 + dmg * .13); h.pz += dir.z * (2.2 + dmg * .13); const B = e.rig.hr?.b; if (B) { B.joltV = -(3 + dmg * .22); B.heat = 1; } if (e.state === 'block') e.play('blockhit', .3);
  G.sfx?.('hr-block', { pos: e.pos, vol: clamp(.55 + dmg / 60, .6, 1), rate: 1.15 - dmg / 160 }); G.fx?.spawn?.('block', { x: e.pos.x + Math.sin(e.yaw) * .7, y: 1.05, z: e.pos.z + Math.cos(e.yaw) * .7 }, { dir, dmg, color: '#ffd27a' }); G.shake?.(.16 + dmg / 160, .16); G.hitstop?.(.045); G.bus.emit('blocked', { emp: e, dmg });
  if (!G.headless) { pages(G); for (let i = 0; i < 5; i++) throwPage(e.pos.x + Math.sin(e.yaw) * .5, 1 + R() * .6, e.pos.z + Math.cos(e.yaw) * .5, dir.x * 2 + (R() - .5) * 4, 2 + R() * 2.5, dir.z * 2 + (R() - .5) * 4, 1.8); }
}
// a blow on the closed book costs her breath but no health: the game says so at the hit, like every other verdict (feel.js)
const blockedWord = (G, e, h) => G.feel?.verdict?.('blocked', { emp: e, good: false, why: h.inc >= 3 ? 'now she opens the book: hit it' : h.inc === 2 ? 'one more and she opens the book' : 'heavy blows wear her out' });
function* guardTo(G, e, h, AI, want, max) { e.interrupted = false; for (let t = 0; t < max; t += AI.dt) { const g = AI.gap(), a = Math.atan2(G.boss.pos.x - e.pos.x, G.boss.pos.z - e.pos.z) + (h.dir || 1) * .5; e.pad.block = !(g > 8); if (g > want + .15) { e.pad.mx = Math.sin(a); e.pad.mz = Math.cos(a); } else { const q = a + (h.dir || 1) * 1.2; e.pad.mx = Math.sin(q) * .4; e.pad.mz = Math.cos(q) * .4; } yield; if (e.interrupted) return false; if (!h.coming && g <= want + .2 && !(G.boss.atk && !G.boss.recovering?.())) break; } return true; }
function* guardStrafe(G, e, h, AI, s) { e.interrupted = false; for (let t = 0; t < s; t += AI.dt) { const q = Math.atan2(G.boss.pos.x - e.pos.x, G.boss.pos.z - e.pos.z) + (h.dir || 1) * 1.5; e.pad.block = true; e.pad.mx = Math.sin(q) * .55; e.pad.mz = Math.cos(q) * .55; yield; if (e.interrupted || AI.opening() > .3) return; } }
function* reading(G, e, AI, m) {
  const h = st(e), b = G.boss; h.read = 1; e.play('cast', 3, { hold: true }); G.sfx?.('hr-stamp', { pos: e.pos, vol: .6, rate: .7 }); G.bus.emit('empBig', { emp: e, id: 'section9' });
  const turn = r => { const w = wrap(Math.atan2(b.pos.x - e.pos.x, b.pos.z - e.pos.z) - e.yaw); e.yaw = wrap(e.yaw + clamp(w, -r * AI.dt, r * AI.dt)); return w; };
  const cm = G.headless ? null : coneMesh(G); for (let t = 0; t < .9; t += AI.dt) { turn(2.6); if (cm) { cm.position.set(e.pos.x, .03, e.pos.z); cm.rotation.y = e.yaw; cm.material.opacity = .1 + .22 * t; } yield; }
  let next = 0, hits = 0; G.sfx?.('hr-storm', { pos: e.pos, vol: 1 }); h.read = 2; if (!G.headless) pages(G);
  for (let t = 0; t < 1.6; t += AI.dt) { const w = turn(.85), d = Math.hypot(b.pos.x - e.pos.x, b.pos.z - e.pos.z), sx = Math.sin(e.yaw), sz = Math.cos(e.yaw); if (cm) { cm.position.set(e.pos.x, .03, e.pos.z); cm.rotation.y = e.yaw; cm.material.opacity = .3 + Math.sin(t * 40) * .06; }
    if (!G.headless) for (let i = 0; i < 2; i++) { const a = e.yaw + (R() - .5) * .8, v = 13 + R() * 9; throwPage(e.pos.x + sx * .7 + (R() - .5) * .5, 1 + R() * .7, e.pos.z + sz * .7 + (R() - .5) * .5, Math.sin(a) * v, 2 + R() * 3.4, Math.cos(a) * v, .95, 1.25); }
    if ((next -= AI.dt) <= 0) { next = .25; if (d < 9.4 && Math.abs(w) < .5 + .9 / Math.max(1, d)) { hits++; G.combat?.hurtBoss?.(m.dmg, { emp: e, move: m, from: e.pos, ranged: true }); b.push?.(e.yaw, .7); } } yield; }
  if (cm) cm.removeFromParent(); clearIncidents(e, h); h.read = 0; if (hits >= 4) training(G, h); for (let t = 0; t < .5; t += AI.dt) yield;
}
function* selfcare(G, e) {
  const h = st(e), dt = 1 / 60; h.plant = 1; e.play('heal', 1.7); G.bus.emit('heal', { emp: e }); bark(G, e, 'heal'); e.stats.heals++; G.sfx?.('hr-block', { pos: e.pos, vol: .5, rate: .8 }); for (let t = 0; t < 1.15; t += dt) { if (h.plant <= 0) return; yield; }
  e.heals--; e.hp = Math.min(e.maxHp, e.hp + 45); e.st = Math.min(e.maxSt, e.st + 40); G.fx?.spawn?.('heal', e.pos, { emp: e }); G.sfx?.('emp_heal', { pos: e.pos }); G.bus.emit('healed', { emp: e }); for (let t = 0; t < .5; t += dt) yield; h.plant = 0;
}
// what the body and the book look like in every state
const MV = { poke: 'poke', poke2: 'poke', poke3: 'poke', warning: 'peek' };
function look(G, e, h, v, s, dt, d) {
  const B = v.b, c = e.cur, m = c?.m, A0 = m ? m.windup : 0, on = c && s === 'attack' && e.t > A0 - .05 && e.t < A0 + (m.active || .1) + .06; let mode = 'carry', arms = 1, pt = 1, lunge = 0, want = .16;
  if (h.under > 0) { mode = 'fall'; arms = 0; } else if (s === 'dead') { mode = 'drop'; arms = 0; }
  else if (h.broken > 0) { mode = 'broken'; arms = 0; } else if (s === 'roll') { mode = 'back'; arms = 0; } else if (s === 'block') mode = h.peek ? 'peek' : 'guard'; else if (h.plant > 0) { mode = 'plant'; arms = 0; } else if (h.read > 0) { mode = 'open'; pt = 0; }
  else if (s === 'attack') { const id = m.id; if (MV[id]) { mode = MV[id]; if (id !== 'warning') { want = on ? 1 : e.t < A0 ? .05 : .5; lunge = on ? 1 : e.t < A0 ? -.35 : .3; } } else if (id === 'bash') { mode = e.t < A0 - .04 ? 'cock' : 'bash'; } else { mode = e.t < A0 - .06 ? 'raise' : 'slam'; pt = 0; if (on && !c.dust) { c.dust = 1; G.fx?.spawn?.('slam', { x: e.pos.x + Math.sin(e.yaw) * 1.3, y: 0, z: e.pos.z + Math.cos(e.yaw) * 1.3 }, { r: 1.6, color: '#ffd9a0' }); G.sfx?.('hr-block', { pos: e.pos, vol: 1, rate: .75 }); G.shake?.(.3, .2); burst(e.pos.x + Math.sin(e.yaw) * 1.3, .3, e.pos.z + Math.cos(e.yaw) * 1.3, 12, 3, 2.4); } } }
  else if (s === 'exhausted') { mode = 'rest'; arms = 0; } else if (s === 'hurt' || s === 'down' || s === 'grabbed') { mode = 'carry'; arms = 0; } else if (e.sprinting) mode = 'carry'; else if (s === 'free' && d < 7 && !h.tired) mode = 'peek';
  B.mode = mode; B.stiff = mode === 'bash' || mode === 'slam' ? 34 : mode === 'broken' ? 8 : mode === 'guard' ? 24 : mode === 'plant' || mode === 'fall' ? 20 : 15; const k = 1 - Math.exp(-dt * 18);
  v.arms += (arms - v.arms) * k; v.point += (pt - v.point) * k; v.lunge += (lunge - v.lunge) * (1 - Math.exp(-dt * (on ? 45 : 16))); v.p.want = want; v.run = e.sprinting ? 1 : 0; v.shake = e.st < 30 && s === 'block' ? 1 : 0; v.aim = MV[m?.id] === 'poke' || s === 'block' ? 1 : .35; v.p.tip.material.emissiveIntensity = c && e.t < A0 ? 5 : 1.5; v.dt = dt;
  v.pages = 1;
}
const def = {
  id: 'hr', order: 5, name: 'PAM PHLETT', title: 'Human Resources', years: 4, dept: 'HR', tier: 3,
  hp: 100, stamina: 100, heals: 2, forces2: false, stance: 'shield',
  voice: 'laura', how: 'sweet, passive-aggressive',
  blurb: 'Has read the handbook. Is holding the handbook.',
  hint: 'Do not feed the binder. Go around it, under it, or wait until it opens.',
  colors: { main: 0x5b1730, accent: 0xb59ad8 },
  skill: { react: .26, dodge: .78, greed: .35, spacing: 3.1, aggression: .6, whiff: .12, learn: .42, through: .5, reserve: 24 },
  lines: {
    enter: ['Hi! Is now a good time? It is not optional.', 'You laid off H R. Who did you think does the paperwork?', 'I just need five minutes and your badge.'],
    hit: ['That goes in your file.', 'Noted. With a time stamp.', 'Ow. Section four.'],
    dodge: ['Let us keep this professional.', 'I hear you. I do not agree, but I hear you.', 'Try that again with an I statement.'],
    heal: ['Self-care is in the handbook.', 'I am taking my wellness minute.', 'Mandatory break. Legally mandatory.'],
    taunt: ['My door is always open. Yours was locked.', 'On a scale of one to five, how was that swing?', 'This is a safe space. For me.', 'Your anonymous feedback is in. All of it.'],
    die: ['Put me down as voluntary.', 'I waive my exit interview.'],
    win: ['Hi team! Exciting news about your benefits.', 'There are none. Who wants to share first?'],
    incident1: ['That is one.'],
    incident2: ['That is two.'],
    incident3: ['And three. You may want to sit down. Oh. Good.'],
    guardbreak: ['My binder! That was alphabetical!'],
  },

  moves: [
    { id: 'poke', type: 'light', range: 2.9, windup: .27, active: .09, recover: .2, dmg: 12, stamina: 10, chain: 'poke2', anim: 'thrust', lunge: .7, arc: 1.1, sfx: 'hr-poke', w: 1.4 },
    { id: 'poke2', type: 'light', range: 2.9, windup: .2, active: .09, recover: .22, dmg: 12, stamina: 10, chain: 'poke3', anim: 'thrust', lunge: .6, arc: 1.1, sfx: 'hr-poke' },
    { id: 'poke3', type: 'light', range: 3.3, windup: .3, active: .1, recover: .42, dmg: 17, stamina: 14, chain: 'bash', anim: 'thrust', lunge: 1.1, arc: 1.1, sfx: 'hr-poke' },
    { id: 'bash', type: 'heavy', range: 1.5, windup: .3, active: .14, recover: .5, dmg: 18, stamina: 16, anim: 'shield', lunge: 2.6, arc: 1.7, w: .5 },
    { id: 'policy', type: 'heavy', range: 2.1, windup: .46, active: .12, recover: .62, dmg: 27, stamina: 24, anim: 'heavy', lunge: 2, arc: 1.5, w: .35, cd: 3 },
    { id: 'townhall', type: 'jump', range: 2.3, min: 3, windup: .64, active: .12, recover: .78, dmg: 30, stamina: 27, anim: 'jump', lunge: 5.2, arc: 1.7, w: .6, cd: 6 },
    { id: 'warning', type: 'special', range: 15, min: 6, windup: .5, active: .1, recover: .42, dmg: 10, stamina: 14, anim: 'throw', w: .5, cd: 3.2, proj: { speed: 15, r: .35, mesh: G => slip() } },
    { id: 'section9', type: 'none', range: 9, windup: .9, active: 1.6, recover: .5, dmg: 6, stamina: 4, w: 0, *run(G, e, AI) { yield* reading(G, e, AI, this); } },
    { id: 'selfcare', type: 'none', range: 0, windup: 1, active: .1, recover: .5, dmg: 0, stamina: 0, w: 0, *run(G, e) { yield* selfcare(G, e); } },
  ],
  start(G, e) { const h = st(e); if (G.headless) return; pages(G);
    h.off = G.bus.on('bossDead', () => { const v = e.rig.hr; if (v) { v.b.mode = 'aside'; v.b.stiff = 6; v.arms = v.point = 0; v.p.want = .1; } trainMesh?.removeFromParent(); cone?.removeFromParent(); h.train = null; }); },
  onDeath(G, e) { const v = e.rig.hr; if (G.headless || !v) return; v.b.mode = 'drop'; v.b.stiff = 9; v.arms = v.point = 0; v.p.want = 0; pages(G); burst(e.pos.x, 1.1, e.pos.z, 90, 4.6, 5.4); G.sfx?.('hr-burst', { pos: e.pos, vol: 1 }); trainMesh?.removeFromParent(); cone?.removeFromParent(); },
  end(G, e) { if (trainMesh) trainMesh.removeFromParent(); if (cone) cone.removeFromParent(); const h = e._hr; if (h) { h.train = null; if (typeof h.off === 'function') h.off(); } },
  onThreat(G, e, th) { st(e).seen.set(th, G.t + e.skill.react * (.85 + G.rng() * .35)); },
  onBossAttack(G, e, a) { const h = st(e), id = a?.id || a?.atk?.id; h.atkT = G.t; h.atkId = id; const m = e.memory?.[id], q = m?.times?.[0]; h.peekAt = q && q.n > 0 ? clamp(q.mean + .34, 1, 2.8) : 1.95; },
  onExhausted(G, e) { st(e).want = false; },
  onHeal(G, e) { st(e).sit = 1; return true; },
  // every blow comes through here first
  onHurt(G, e, dmg, o = {}) {
    const h = st(e), dir = o.dir || { x: -Math.sin(e.yaw), z: -Math.cos(e.yaw) }, th = o.th, f = front(G, e, o), free = under(th) || o.unblockable || o.grab || o.dot || o.light && !th;
    if (h.read > 0) { h.read = 0; clearIncidents(e, h); if (!G.headless) { pages(G); burst(e.pos.x, 1.1, e.pos.z, 46, 5, 4); } G.sfx?.('hr-burst', { pos: e.pos, vol: 1 }); G.bus.emit('interrupt', { emp: e, what: 'reading' }); return Math.round(dmg * 1.25); }
    if (h.plant > 0) {                 // sitting behind the book: hit it hard and it falls on her
      if (free || !f) { h.plant = 0; return dmg; }
      if (dmg < 20) { blockFx(G, e, h, dmg, dir); G.feel?.verdict?.('blocked', { emp: e, good: false, why: 'too light: hit the book harder' }); return 'negate'; }
      h.plant = 0; h.under = 2.1; h.broken = 0; clearIncidents(e, h); G.sfx?.('hr-block', { pos: e.pos, vol: 1, rate: .7 }); G.shake?.(.5, .3); G.hitstop?.(.08); if (!G.headless) { pages(G); burst(e.pos.x, .5, e.pos.z, 26, 3, 2.4); } h.fell = true; G.bus.emit('squashed', { emp: e }); return Math.round(dmg * .7);
    }
    if (h.broken > 0) return dmg;
    if (e.state === 'block' && !h.peek && f && !free) {
      const cost = dmg * 1.05 + 3; h.blocks++; h.blockedT = G.t; e.spend(Math.min(cost, e.st)); e._empty = false; blockFx(G, e, h, dmg, dir);
      if (e.st <= 0) { guardBreak(G, e, h, dir); e.hp = Math.max(1, e.hp - dmg * .3); return 'negate'; }
      incident(G, e, h); blockedWord(G, e, h); return 'negate';
    }
    if (h.peek) G.bus.emit('peeked', { emp: e }); return dmg;
  },
  update(G, e, dt) {
    const h = st(e), b = G.boss, v = e.rig.hr, s = e.state, d = Math.hypot(b.pos.x - e.pos.x, b.pos.z - e.pos.z);
    if (h.px || h.pz) { e.pos.x += h.px * dt; e.pos.z += h.pz * dt; const k = Math.exp(-dt * 7); h.px *= k; h.pz *= k; if (Math.abs(h.px) + Math.abs(h.pz) < .05) h.px = h.pz = 0; }
    if (h.fell) { h.fell = false; e.stagger(h.under, { anim: 'knockdown' }); }
    if (h.broken > 0 && (h.broken -= dt) <= 0) { h.broken = 0; e.st = Math.max(e.st, 55); if (v) v.b.stiff = 16; }
    if (h.under > 0) h.under = Math.max(0, h.under - dt); if (s !== 'script') { h.read = 0; if (s !== 'hurt' && s !== 'down') h.plant = 0; }
    // which of the things I can see is going to hit me first, and does the book help against it?
    let first = 9, dodge = false, coming = false; for (const th of G.threats) { const at = h.seen.get(th); if (at === undefined || G.t < at) continue; const t = Math.max(0, hitT(th) - G.t); if (t > 1.6 || !G.combat?.contains?.(th, e.pos.x, e.pos.z, .5) && th.shape !== 'wave' && th.shape !== 'proj') continue; coming = true; if (t < first) { first = t; dodge = under(th); } }
    if (h.seen.size > 60) h.seen.clear(); h.coming = coming; h.first = first;
    e.noReflex = !dodge && !h.tired && h.broken <= 0;     // the floor makes her roll, everything else makes her hide
    // behind the book for too long, and nothing has come: a look over the top. That's what a held swing is for.
    if (s === 'block') { h.guardT += dt; const el = G.t - h.atkT; if (!h.peek && !coming && b.atk && !b.recovering?.() && el > h.peekAt && el < h.peekAt + .3) h.peek = .5; } else h.guardT = 0; if (h.peek > 0) h.peek = coming ? 0 : Math.max(0, h.peek - dt);
    if ((s === 'free' || s === 'block') && h.broken <= 0) { if (coming && !dodge && first < .9 && e.st > 12) { e.pad.sprint = false; e.pad.block = true; } else e.pad.block = d < 9 && !e.pad.sprint && !h.tired; }
    // enrolled
    if (h.train) { const T = h.train; T.t -= dt; const inz = Math.hypot(b.pos.x - T.x, b.pos.z - T.z) < T.r; if (inz) { const k = Math.exp(-dt * 3.4); b.vel.x *= k; b.vel.z *= k; } if (T.t <= 0) { h.train = null; trainMesh?.removeFromParent(); } else if (trainMesh) trainMesh.material.opacity = Math.min(1, T.t * 1.5) * (inz ? .95 : .6); }
    if (v) look(G, e, h, v, s, dt, d);
  },
  viewUpdate(G, e, dt) { const v = e.rig?.hr; if (v) { v.b.mode = 'guard'; v.point = 1; } },
  *brain(G, e, AI) {
    const h = st(e), b = G.boss, g = AI.gap(), hpK = e.hp / e.maxHp;
    // three incidents: she has to read it to you, wherever you are, as soon as she can
    if (h.need && e.state !== 'hurt' && h.broken <= 0 && e.st > 5) { if (g > 7.5) yield* guardTo(G, e, h, AI, 6.5, 1.2); else if (g < 4.2 && !h.coming && e.st > 20) yield* AI.retreat(5, { max: .6 }); const busy = b.atk && !b.recovering?.(); if (h.need && !h.coming && (!busy || G.rng() < .04)) { yield* AI.move('section9'); return; } if (busy || h.coming) { yield* guardStrafe(G, e, h, AI, .2); return; } }
    // her break. Not far enough away, and behind the book, because the book has always worked
    if ((hpK < .45 || h.sit && hpK < .7) && e.heals > 0) { h.sit = 0; if (g < 7) yield* AI.retreat(7.5 + e.skill.dodge * 2, { max: 1.5, sprint: e.st > 25 }); if (!h.coming && (!(b.atk && !b.recovering?.()) || AI.gap() > 5.5 || G.rng() < .15)) { yield* AI.move('selfcare'); return; } h.sit = 1; yield* guardStrafe(G, e, h, AI, .2); return; }
    // arms tired: she lowers the book and backs off. That's the moment.
    if (e.st < 18) { h.tired = true; e.noReflex = false; AI.say('exhausted'); yield* AI.retreat(6, { max: .9, sprint: false }); for (let t = 0; t < .5 && e.st < 50; t += AI.dt) { yield; } h.tired = false; return; }
    const op = AI.opening();
    if (h.coming || b.atk && !b.recovering?.() && G.t - h.atkT > e.skill.react) { yield* guardTo(G, e, h, AI, Math.min(g, 3.2), .25); return; }
    // you just hit the book and you're still open: this is what she waits for
    if (op > .25 || G.t - h.blockedT < .5 && !b.atk) { if (g > 2.4) { const ok = yield* AI.approach(2.2, { max: .9, sprint: g > 5 }); if (!ok) return; }
      if (op > .55 && G.rng() < .45) { yield* AI.move('policy'); return; } const n = 2 + (G.rng() < .5 ? 1 : 0) + (G.rng() < e.skill.greed ? 1 : 0); yield* AI.combo(n, 'poke'); return; }
    // neutral: creep closer behind the cover, one or two pokes round the side, back behind it
    const r = G.rng(); if (g > 8 && r < .35 && (e.cds.warning || 0) < G.t) { yield* AI.move('warning'); return; } if (g > 3.4 && g < 7.5 && r < .22 && e.st > 60 && (e.cds.townhall || 0) < G.t) { yield* AI.move('townhall'); return; }
    if (g > 6.2 && !b.atk) { yield* AI.approach(4.2, { sprint: e.st > 45, max: 1, bend: (h.dir || 1) * .6 }); return; }
    if (g > 3) { yield* guardTo(G, e, h, AI, 2.6, .7); return; }
    if (r < .5) { yield* AI.combo(1 + (G.rng() < .6 ? 1 : 0) + (G.rng() < e.skill.greed * .7 ? 1 : 0), 'poke'); h.dir = G.rng() < .5 ? 1 : -1; } else if (r < .62) { yield* AI.move('bash'); }
    if (G.rng() < .1) AI.say('taunt'); yield* guardStrafe(G, e, h, AI, .35 + G.rng() * .5);
  },
  look(G, rig) {
    rig.dress({ height: 1.7, build: .34, fem: 1, age: .35, skin: '#e0aa88', hair: { style: 'bun', color: '#4a2416' }, brows: '#3a1c12', eyes: '#4d8a6a', glasses: { style: 'round', color: '#c2324f' },
      top: { type: 'cardigan', color: '#b59ad8', inner: '#fbf4e8', pattern: 'plain', sleeves: 'long' }, bottom: { type: 'skirt', color: '#3a3350' }, shoes: { type: 'heels', color: '#8c2446' }, lanyard: '#e0567a', badge: { name: 'PAM PHLETT', title: 'HUMAN RESOURCES' } });
    if (HEAD || G.headless) return;
    const l = lib(), b = makeBinder(), p = makePointer(); rig.root.add(b.g); rig.gripR.add(p.g);
    const bd = new THREE.Mesh(l.badges, l.mMatt); bd.castShadow = true; bd.position.set(-.13, .0, -.02); bd.rotation.y = -.7; rig.belt.add(bd); const pc = new THREE.Mesh(l.pencils, l.mMatt); pc.position.set(0, -.035, -.085); rig.headTop.add(pc);
    rig.hr = { b, p, t: R() * 10, arms: 1, point: 0, aim: 0, lunge: 0, run: 0, shake: 0 };
    const u = rig.update; rig.update = dt => { u(dt); try { animate(rig, dt); } catch (e) { if (!rig.hr.err) { rig.hr.err = 1; console.error('[hr] animate', e); } } };
  },
};
export default def;
