// The COPIER: weapon of COLLETTE STAPLER (src/employees/08_copyroom.js), her paper, and the photocopy of the boss she prints. (s61)
// Everything is modelled in code. Geometry + materials are cached once.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const cv = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const HEADLESS = typeof document === 'undefined';

// ---------- merged, vertex-coloured solid geometry ----------
function part(list, geo, color, p = [0, 0, 0], r = [0, 0, 0]) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone(), c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(1, 1, 1)));
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
  list.push(g); return g;
}
const RB = (x, y, z, r = .025, s = 3) => new RoundedBoxGeometry(x, y, z, s, r);
const BX = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const CY = (a, b, h, s = 14) => new THREE.CylinderGeometry(a, b, h, s);

let K = null;
export function kit() {
  if (K) return K;
  const BEIGE = '#d9d0b8', BEIGE2 = '#bfb59b', DARK = '#2a2c31', STEEL = '#aab2bb', BLUE = '#3c5f9e', INK = '#15161a';
  // --- the machine (long side = Z = the way it hits, pole goes through its middle, +Y = towards the lid)
  const body = [];
  part(body, RB(.66, .30, .92, .035), BEIGE, [0, .06, 0]);
  part(body, RB(.62, .36, .86, .03), BEIGE2, [0, -.25, 0]);
  part(body, BX(.665, .018, .925), DARK, [0, -.085, 0]);
  part(body, BX(.625, .014, .87), INK, [0, -.255, 0]);
  part(body, BX(.625, .014, .87), INK, [0, -.36, 0]);
  part(body, RB(.60, .05, .80, .02), DARK, [0, .225, .0]);                       // platen frame
  part(body, RB(.17, .05, .50, .02), DARK, [.375, .16, .05], [0, 0, -.42]);      // control panel
  for (let i = 0; i < 12; i++) part(body, CY(.012, .012, .014, 8), i === 11 ? '#36c26a' : '#e9e6da', [.385 + (i % 3) * .024, .186 - (i % 3) * .011, -.10 + Math.floor(i / 3) * .035], [0, 0, -.42]);
  part(body, CY(.026, .026, .02, 14), '#2fae5d', [.41, .178, .08], [0, 0, -.42]);  // START
  part(body, CY(.018, .018, .02, 14), '#d8483b', [.41, .178, .14], [0, 0, -.42]);  // STOP
  for (let i = 0; i < 9; i++) part(body, BX(.012, .15, .018), DARK, [-.334, .04, -.28 + i * .05]);                                  // vents
  part(body, RB(.12, .02, .46, .008), BEIGE2, [-.40, -.02, .08], [0, 0, .45]);   // output tray
  for (const [y, c] of [[-.17, BEIGE], [-.305, BEIGE]]) part(body, RB(.60, .115, .03, .012), c, [0, y, .435]), part(body, RB(.24, .03, .03, .01), DARK, [0, y + .012, .452]);
  for (const [x, z] of [[-.27, -.38], [.27, -.38], [-.27, .38], [.27, .38]]) part(body, CY(.04, .04, .035, 12), INK, [x, -.46, z], [0, 0, Math.PI / 2]);
  // battle damage: steel plates + bolts, a strap with tape (she repaired it herself for fourteen years)
  part(body, BX(.70, .10, .10), STEEL, [0, -.02, -.44]); part(body, BX(.70, .10, .10), STEEL, [0, -.02, .455]);
  for (const x of [-.28, -.1, .1, .28]) part(body, CY(.016, .016, .02, 6), '#777f88', [x, -.02, .512], [Math.PI / 2, 0, 0]), part(body, CY(.016, .016, .02, 6), '#777f88', [x, -.02, -.497], [Math.PI / 2, 0, 0]);
  part(body, BX(.675, .50, .055), '#8d8f94', [0, -.13, -.20]);                     // duct tape
  part(body, BX(.677, .50, .012), '#75777c', [0, -.13, -.165]);
  // --- pole, grip, guillotine-lever pommel
  const pole = [];
  part(pole, CY(.027, .027, 1.32, 14), STEEL, [0, .30, 0]);
  part(pole, CY(.05, .06, .10, 14), '#6c737b', [0, .92, 0]);
  part(pole, CY(.034, .034, .30, 12), INK, [0, 0, 0]); part(pole, CY(.034, .034, .26, 12), INK, [0, .46, 0]);
  for (let i = 0; i < 7; i++) part(pole, new THREE.TorusGeometry(.034, .005, 5, 12), '#3a3d44', [0, -.12 + i * .04, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 5; i++) part(pole, CY(.0285, .0285, .03, 12), i % 2 ? INK : '#f0b429', [0, .68 + i * .032, 0]);
  part(pole, new THREE.SphereGeometry(.045, 14, 10), '#c33127', [0, -.38, 0]);
  const lid = []; part(lid, RB(.62, .065, .86, .025), BEIGE, [0, .0325, .43]); part(lid, BX(.52, .01, .74), '#f3f1ea', [0, -.004, .43]); part(lid, RB(.3, .05, .5, .02), BEIGE2, [-.06, .085, .45]);
  const tray = []; part(tray, RB(.58, .10, .42, .012), BEIGE2, [0, 0, .21]); part(tray, RB(.60, .115, .03, .012), BEIGE, [0, 0, .43]); part(tray, RB(.24, .03, .03, .01), DARK, [0, .012, .447]); part(tray, BX(.44, .02, .34), '#f7f5ee', [0, .055, .2]);
  const plug = []; part(plug, RB(.045, .06, .035, .01), INK); part(plug, BX(.006, .03, .012), STEEL, [-.011, .042, 0]); part(plug, BX(.006, .03, .012), STEEL, [.011, .042, 0]);
  const G = { body: mergeGeometries(body), pole: mergeGeometries(pole), lid: mergeGeometries(lid), tray: mergeGeometries(tray), plug: mergeGeometries(plug) };
  // --- textures
  const grime = cv(512, 512, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { const x = rnd(w), y = rnd(h), r = rnd(4, 60), a = rnd(.02, .10); const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(20,20,26,${a})`); q.addColorStop(1, 'rgba(20,20,26,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
    g.strokeStyle = 'rgba(30,30,34,.35)'; for (let i = 0; i < 70; i++) { g.lineWidth = rnd(.4, 1.6); g.beginPath(); const x = rnd(w), y = rnd(h); g.moveTo(x, y); g.lineTo(x + rnd(-50, 50), y + rnd(-16, 16)); g.stroke(); }
    for (let i = 0; i < 5; i++) { g.fillStyle = `rgba(16,16,20,${rnd(.10, .25)})`; const x = rnd(w), y = rnd(h); for (let f = 0; f < 4; f++) { g.beginPath(); g.ellipse(x + f * 15, y + Math.abs(f - 1.4) * 6, 6, 11, 0, 0, 7); g.fill(); } }   // inky finger prints
  });
  const page = cv(256, 356, (g, w, h) => {
    g.fillStyle = '#f7f5ee'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b1c20'; g.font = '700 25px Helvetica,Arial,sans-serif'; g.fillText('NOTICE TO', 20, 42); g.fillText('ALL STAFF', 20, 70);
    g.fillRect(20, 84, 216, 3); g.globalAlpha = .75; for (let y = 104; y < 300; y += 13) g.fillRect(20, y, y % 4 ? rnd(150, 216) : rnd(60, 130), 5); g.globalAlpha = 1;
    g.save(); g.translate(150, 300); g.rotate(-.22); g.strokeStyle = '#b8261c'; g.lineWidth = 5; g.strokeRect(-72, -26, 146, 48); g.fillStyle = '#b8261c'; g.font = '800 34px Helvetica,Arial,sans-serif'; g.fillText('COPY', -52, 11); g.restore();
    g.fillStyle = 'rgba(20,20,24,.12)'; g.fillRect(w - 14, 0, 5, h);
  });
  const boss = cv(1024, 1280, drawBoss), bossA = boss;
  const M = {
    body: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .52, metalness: .08, map: grime }),
    steel: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .34, metalness: .55 }),
    glass: new THREE.MeshStandardMaterial({ color: '#0d1a1c', roughness: .08, metalness: .3, emissive: '#7dffd8', emissiveIntensity: .12 }),
    bar: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 3.4, 2.7), transparent: true, toneMapped: false }),
    sheet: new THREE.MeshStandardMaterial({ map: page, roughness: .85, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: page, emissiveIntensity: .16 }),
    boss: new THREE.MeshStandardMaterial({ map: boss, roughness: .9, side: THREE.DoubleSide, transparent: true, alphaTest: .35, emissive: '#ffffff', emissiveMap: boss, emissiveIntensity: .32 }),
    cord: new THREE.LineBasicMaterial({ color: '#0c0d10' }),
  };
  return K = { G, M, page, boss: bossA };
}

// ---------- the photocopy of Will Portcullis: high-contrast toner cartoon with halftone, torn paper edge ----------
function drawBoss(g, w, h) {
  const P = (pts, f) => { g.beginPath(); pts.forEach((p, i) => i ? (p.length > 2 ? g.quadraticCurveTo(...p) : g.lineTo(...p)) : g.moveTo(...p)); g.closePath(); g.fillStyle = f; g.fill(); };
  g.clearRect(0, 0, w, h);
  // sheet with torn edges
  g.beginPath(); const e = 26; g.moveTo(e, e); for (let x = e; x < w - e; x += 18) g.lineTo(x, e + rnd(-9, 9)); for (let y = e; y < h - e; y += 18) g.lineTo(w - e + rnd(-9, 9), y); for (let x = w - e; x > e; x -= 18) g.lineTo(x, h - e + rnd(-9, 9)); for (let y = h - e; y > e; y -= 18) g.lineTo(e + rnd(-9, 9), y); g.closePath();
  g.fillStyle = '#f6f4ec'; g.fill(); g.save(); g.clip();
  // halftone vignette
  g.fillStyle = '#17181c'; for (let y = 0; y < h; y += 16) for (let x = (y / 16 % 2) * 8; x < w; x += 16) { const d = Math.hypot((x - w / 2) / w * 1.7, (y - h * .46) / h * 1.6), r = Math.max(0, (d - .52)) * 12; if (r > .5) { g.beginPath(); g.arc(x, y, Math.min(r, 8.6), 0, 7); g.fill(); } }
  const K1 = '#17181c', GR = '#8f8e88', LT = '#f6f4ec';
  // chair back
  P([[230, 1240], [205, 640], [230, 520, 330, 505], [700, 505], [800, 520, 822, 640], [800, 1240]], K1);
  g.strokeStyle = '#4b4c50'; g.lineWidth = 7; for (const x of [370, 512, 655]) { g.beginPath(); g.moveTo(x, 540); g.lineTo(x, 1230); g.stroke(); }
  // arms up, holding the sky like an enormous slam
  P([[330, 860], [150, 700], [70, 420], [165, 380], [250, 610], [420, 740]], GR); P([[694, 860], [874, 700], [954, 420], [859, 380], [774, 610], [604, 740]], GR);
  for (const [x, y, s] of [[112, 340, 1], [912, 340, -1]]) { g.fillStyle = LT; g.strokeStyle = K1; g.lineWidth = 8; g.beginPath(); g.ellipse(x, y, 58, 64, 0, 0, 7); g.fill(); g.stroke(); for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(x + (i - 1.5) * 28, y - 62 + Math.abs(i - 1.5) * 8, 14, 38, (i - 1.5) * .16, 0, 7); g.fill(); g.stroke(); } }
  // sweater + collar + tie
  P([[300, 1250], [315, 830], [380, 735, 470, 720], [554, 720], [644, 735, 712, 830], [726, 1250]], GR);
  P([[418, 728], [512, 905], [606, 728]], LT); P([[486, 762], [538, 762], [552, 890], [512, 940], [474, 890]], K1);
  P([[408, 712], [470, 705], [512, 772], [452, 812]], LT); P([[616, 712], [554, 705], [512, 772], [572, 812]], LT);
  g.strokeStyle = K1; g.lineWidth = 7; g.beginPath(); g.moveTo(408, 712); g.lineTo(452, 812); g.lineTo(512, 772); g.lineTo(572, 812); g.lineTo(616, 712); g.stroke();
  // head
  P([[372, 420], [366, 610, 430, 690], [512, 760, 594, 690], [658, 610, 652, 420], [640, 250, 512, 246], [384, 250, 372, 420]], LT); g.lineWidth = 9; g.stroke();
  // side-parted mop
  P([[352, 455], [330, 250, 440, 190], [600, 130, 668, 262], [700, 330, 676, 452], [654, 380, 640, 352], [560, 372, 452, 300], [430, 350, 392, 372], [372, 400, 352, 455]], K1);
  g.strokeStyle = LT; g.lineWidth = 5; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(452 + i * 10, 292 - i * 9); g.quadraticCurveTo(560 + i * 14, 236 - i * 4, 654, 330 - i * 14); g.stroke(); }
  // huge glasses
  g.fillStyle = 'rgba(255,255,255,.96)'; g.strokeStyle = K1; g.lineWidth = 17; for (const x of [440, 584]) { g.beginPath(); g.roundRect(x - 62, 410, 124, 104, 30); g.fill(); g.stroke(); } g.beginPath(); g.moveTo(500, 446); g.quadraticCurveTo(512, 436, 524, 446); g.stroke();
  g.fillStyle = K1; for (const x of [452, 572]) { g.beginPath(); g.arc(x, 466, 14, 0, 7); g.fill(); } P([[388, 424], [420, 418], [398, 500], [384, 496]], '#c9c7bf'); P([[532, 424], [564, 418], [542, 500], [528, 496]], '#c9c7bf');
  g.lineWidth = 10; g.beginPath(); g.moveTo(378, 398); g.lineTo(488, 412); g.moveTo(646, 398); g.lineTo(536, 412); g.stroke();
  g.lineWidth = 7; g.beginPath(); g.moveTo(512, 510); g.quadraticCurveTo(530, 560, 505, 566); g.stroke();
  P([[446, 610], [512, 600, 582, 610], [560, 672, 512, 672], [464, 672, 446, 610]], K1); g.fillStyle = LT; g.fillRect(466, 612, 96, 15);
  // toner streaks + stamp
  for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(20,20,24,${rnd(.05, .22)})`; g.fillRect(rnd(w), 0, rnd(1, 7), h); } for (let i = 0; i < 500; i++) { g.fillStyle = 'rgba(20,20,24,.5)'; g.fillRect(rnd(w), rnd(h), rnd(1, 4), rnd(1, 4)); }
  g.translate(740, 1140); g.rotate(-.2); g.strokeStyle = '#c22a1e'; g.fillStyle = '#c22a1e'; g.lineWidth = 13; g.strokeRect(-190, -76, 380, 142); g.font = '900 112px Helvetica,Arial,sans-serif'; g.textAlign = 'center'; g.fillText('COPY', 0, 38); g.restore();
}

// ---------- the weapon: handle at 0,0,0, machine up +Y, hits towards +Z ----------
export function makeCopier() {
  const { G, M } = kit(), w = new THREE.Group(), S = m => { m.castShadow = true; m.receiveShadow = true; return m; };
  w.name = 'copier'; w.add(S(new THREE.Mesh(G.pole, M.steel)));
  const head = new THREE.Group(); head.position.y = 1.36; w.add(head); head.add(S(new THREE.Mesh(G.body, M.body)));
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(.50, .72), M.glass.clone()); glass.rotation.x = -Math.PI / 2; glass.position.y = .2525; head.add(glass);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(.50, .012, .035), M.bar.clone()); bar.position.set(0, .258, -.33); head.add(bar);
  const lid = new THREE.Group(); lid.position.set(0, .262, -.43); lid.add(S(new THREE.Mesh(G.lid, M.body))); head.add(lid);
  const tray = new THREE.Group(); tray.position.set(0, -.415, .02); tray.add(S(new THREE.Mesh(G.tray, M.body))); head.add(tray);
  // little LCD: what's in the tray, READY / PAPER JAM / COPYING. It really shows the state of the fight.
  const c = document.createElement('canvas'); c.width = 256; c.height = 96; const lt = new THREE.CanvasTexture(c); lt.colorSpace = THREE.SRGBColorSpace;
  const lcdM = new THREE.MeshBasicMaterial({ map: lt, toneMapped: false }), lcd = new THREE.Mesh(new THREE.PlaneGeometry(.23, .086), lcdM); lcd.position.set(.40, .205, -.02); lcd.rotation.set(-Math.PI / 2, .42, Math.PI / 2, 'YXZ'); head.add(lcd);
  // the same display, big, on the front plate: you can read it from the boss chair
  const front = new THREE.Mesh(new THREE.PlaneGeometry(.46, .17), lcdM); front.position.set(0, .085, .4655); head.add(front);
  const back = front.clone(); back.position.z = -.4655; back.rotation.y = Math.PI; head.add(back);
  let shown = '';
  w.userData = {
    head, lid, tray, bar, glass,
    lcd(txt, color = '#9dffcf', bg = '#0b2a20') { if (txt === shown) return; shown = txt; const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, 256, 96); g.fillStyle = 'rgba(0,0,0,.25)'; for (let y = 0; y < 96; y += 4) g.fillRect(0, y, 256, 1); g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; const L = txt.split('\n'); g.font = `700 ${L.length > 1 ? 34 : 46}px "Courier New",monospace`; L.forEach((s, i) => g.fillText(s, 128, L.length > 1 ? 29 + i * 40 : 50)); lt.needsUpdate = true; },
  };
  w.userData.lcd('READY');
  // power cord with a plug: a verlet rope that whips behind every swing
  const N = 15, pts = Array.from({ length: N }, () => new THREE.Vector3()), old = pts.map(p => p.clone()), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3 * 2 * 3), 3));
  const cordGeo = new THREE.CylinderGeometry(.011, .011, 1, 5, 1), cord = new THREE.InstancedMesh(cordGeo, new THREE.MeshStandardMaterial({ color: '#0e0f12', roughness: .5 }), N - 1); cord.frustumCulled = false; cord.castShadow = true;
  const plug = S(new THREE.Mesh(G.plug, M.steel)); let live = false; const a = new THREE.Vector3(), d = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), mt = new THREE.Matrix4(), sc = new THREE.Vector3(1, 1, 1), L = .085;
  w.userData.cord = cord; w.userData.plug = plug;
  w.userData.tick = dt => {
    head.updateWorldMatrix(true, false); a.set(-.2, -.40, -.45).applyMatrix4(head.matrixWorld); if (!live) { live = true; pts.forEach((p, i) => { p.copy(a); p.y = Math.max(.02, a.y - i * L); old[i].copy(p); }); }
    const h = Math.min(dt, .033); for (let i = 1; i < N; i++) { const p = pts[i], o = old[i], x = p.x, y = p.y, z = p.z; p.x += (p.x - o.x) * .965; p.y += (p.y - o.y) * .965 - 13 * h * h; p.z += (p.z - o.z) * .965; o.set(x, y, z); if (p.y < .02) { p.y = .02; o.x += (p.x - o.x) * .4; o.z += (p.z - o.z) * .4; } }
    pts[0].copy(a); for (let k = 0; k < 6; k++) for (let i = 1; i < N; i++) { d.subVectors(pts[i], pts[i - 1]); const l = d.length() || 1e-4, f = (l - L) / l; if (i > 1) { pts[i - 1].addScaledVector(d, f * .5); pts[i].addScaledVector(d, -f * .5); } else pts[i].addScaledVector(d, -f); }
    for (let i = 0; i < N - 1; i++) { d.subVectors(pts[i + 1], pts[i]); const l = d.length() || 1e-4; q.setFromUnitVectors(up, d.divideScalar(l)); sc.set(1, l * 1.06, 1); a.addVectors(pts[i], pts[i + 1]).multiplyScalar(.5); mt.compose(a, q, sc); cord.setMatrixAt(i, mt); }
    cord.instanceMatrix.needsUpdate = true; plug.position.copy(pts[N - 1]); d.subVectors(pts[N - 1], pts[N - 2]).normalize(); plug.quaternion.setFromUnitVectors(up, d);
  };
  return w;
}

// ---------- paper: one instanced swarm, falls like paper falls, stays on the floor for a while ----------
export class Paper {
  constructor(scene, n = 110) {
    const { M } = kit(); this.n = n; this.i = 0; const g = new THREE.PlaneGeometry(.30, .42, 1, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.cos(p.getY(i) * 6) * .035); g.computeVertexNormals();
    this.m = new THREE.InstancedMesh(g, M.sheet, n); this.m.frustumCulled = false; this.m.castShadow = true; this.m.receiveShadow = true; this.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.p = Array.from({ length: n }, () => ({ on: 0, x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, rz: 0, wx: 0, wy: 0, wz: 0, s: 0, life: 0, ph: 0 })); this.o = new THREE.Object3D(); this.o.scale.setScalar(0); this.o.updateMatrix(); for (let i = 0; i < n; i++) this.m.setMatrixAt(i, this.o.matrix); scene.add(this.m); this.live = 0;
  }
  emit(x, y, z, n, sp = 4, up = 3, dir = null, spread = 1, life = 9) {
    for (let k = 0; k < n; k++) { const q = this.p[this.i = (this.i + 1) % this.n], a = rnd(6.283), v = rnd(.3, 1) * sp * spread; q.on = 1; q.x = x + rnd(-.2, .2); q.y = y + rnd(-.1, .2); q.z = z + rnd(-.2, .2); q.vx = Math.sin(a) * v + (dir ? dir[0] * sp : 0); q.vz = Math.cos(a) * v + (dir ? dir[1] * sp : 0); q.vy = rnd(.4, 1) * up; q.rx = rnd(6); q.ry = rnd(6); q.rz = rnd(6); q.wx = rnd(-9, 9); q.wy = rnd(-9, 9); q.wz = rnd(-6, 6); q.s = rnd(.85, 1.2); q.life = life * rnd(.6, 1.1); q.ph = rnd(6); }
  }
  tick(dt) {
    const o = this.o; let any = false;
    for (let i = 0; i < this.n; i++) { const q = this.p[i]; if (!q.on) continue; any = true; q.life -= dt;
      if (q.y > .02) { const f = Math.exp(-dt * 2.1); q.vx *= f; q.vz *= f; q.vy = Math.max(q.vy * f - 4.2 * dt, -1.15); q.ph += dt * 5; q.x += (q.vx + Math.sin(q.ph) * .55) * dt; q.z += (q.vz + Math.cos(q.ph * .8) * .45) * dt; q.y += q.vy * dt; const w = Math.min(1, Math.abs(q.vy) * .5 + .15); q.rx += q.wx * dt * w; q.ry += q.wy * dt * w * .5; q.rz += q.wz * dt * w; if (q.y <= .02) { q.y = .012 + i * .00012; q.rx = -Math.PI / 2; q.rz = q.ry; q.ry = 0; } }
      if (q.life < 0) q.on = 0; o.position.set(q.x, q.y, q.z); o.rotation.set(q.rx, q.ry, q.rz); o.scale.setScalar(q.on ? q.s * Math.min(1, q.life * 1.5) : 0); o.updateMatrix(); this.m.setMatrixAt(i, o.matrix); }
    if (any || this.live) this.m.instanceMatrix.needsUpdate = true; this.live = any; this.m.visible = any;
  }
  dispose() { this.m.removeFromParent(); this.m.dispose(); }
}

// ---------- the printed boss: stands up out of the copier, bends like paper, slaps flat on the floor ----------
export function makeCutout(scale = 1) {
  const { M } = kit(), W = 2.9 * scale, H = 3.6 * scale, g = new THREE.PlaneGeometry(W, H, 1, 14); g.translate(0, H / 2, 0); const base = g.attributes.position.array.slice(), m = new THREE.Mesh(g, M.boss.clone()); m.castShadow = true; m.frustumCulled = false; const piv = new THREE.Group(); piv.add(m); piv.userData.mesh = m; piv.userData.H = H;
  // bend k: 0 = straight, + = curls forward. unroll u: 0..1 how much of it is out of the machine
  piv.userData.shape = (k, u = 1) => { const a = g.attributes.position.array; for (let i = 0; i < a.length; i += 3) { const y = base[i + 1] * u, t = y / H, th = k * t; let yy = y, zz = 0; if (Math.abs(k) > .001) { const R = H / k; yy = Math.sin(th) * R; zz = (1 - Math.cos(th)) * R; } a[i] = base[i]; a[i + 1] = yy; a[i + 2] = zz; } g.attributes.position.needsUpdate = true; g.computeVertexNormals(); };
  return piv;
}
// paper aeroplane = her copy of anything you shoot
let planeGeo = null;
export function makePlane() {
  if (!planeGeo) { const v = [0, 0, .42, -.26, .07, -.3, -.03, .05, -.3, 0, 0, .42, .03, .05, -.3, .26, .07, -.3, 0, 0, .42, -.03, .05, -.3, 0, -.1, -.3, 0, 0, .42, 0, -.1, -.3, .03, .05, -.3]; planeGeo = new THREE.BufferGeometry(); planeGeo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); planeGeo.setAttribute('uv', new THREE.Float32BufferAttribute(v.flatMap((_, i) => i % 3 ? [] : [v[i] + .5, v[i + 2] + .4]), 2)); planeGeo.computeVertexNormals(); }
  const m = new THREE.Mesh(planeGeo, kit().M.sheet); m.castShadow = true; m.scale.setScalar(1.7); return m;
}
