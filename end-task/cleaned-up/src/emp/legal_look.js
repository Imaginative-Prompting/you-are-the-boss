// JUSTINE CASE, General Counsel: everything you can see of her that isn't her (s62).
// The umbrella (closed / open / blown inside out, one morphing mesh), the blade that sleeps in it, the coat tails,
// the contract pages that fly when she parries, the rubber stamps, the wax seals that count, and actual red tape.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const COL = { ink: '#0d0e13', silk: '#101118', blood: '#a50f22', gold: '#e6bd62', paper: '#f6f1e4', steel: '#e9eef6' };
const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k;
const cache = {}, once = (k, f) => cache[k] || (cache[k] = f());
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .55, metalness: 0, ...o });
const paint = (geo, color) => { const g = geo.index ? geo.toNonIndexed() : geo; for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a); const c = new THREE.Color(color), n = g.attributes.position.count, arr = new Float32Array(n * 3); for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(arr, 3)); return g; };
const at = (geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { geo.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1))); return geo; };

// ------------------------------------------------------------------ the blade: handle at 0, blade +Y, edge +Z. The grip IS the umbrella's crook
export function makeKatana() {
  const g = new THREE.Group(); g.name = 'case-blade';
  const N = 22, L = 1.04, pos = [], idx = [], edge = [], eidx = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, y = .13 + L * t, bend = -.075 * t * t, w = .021 * (1 - .22 * t) * (t > .93 ? (1 - t) / .07 : 1), th = .0042 * (1 - .4 * t);
    pos.push(th, y, bend, 0, y + (t > .93 ? 0 : 0), bend + w, -th, y, bend, 0, y, bend - w * .75);
    edge.push(.0009, y, bend + w * .55, .0009, y, bend + w + .0012, -.0009, y, bend + w * .55, -.0009, y, bend + w + .0012);
    if (i < N) { const a = i * 4, b = a + 4; for (let k = 0; k < 4; k++) { const k2 = (k + 1) % 4; idx.push(a + k, b + k, a + k2, a + k2, b + k, b + k2); }
      eidx.push(a, a + 1, b, b, a + 1, b + 1, a + 2, b + 2, a + 3, a + 3, b + 2, b + 3); }
  }
  const bl = new THREE.BufferGeometry(); bl.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bl.setIndex(idx); const bl2 = bl.toNonIndexed(); bl2.computeVertexNormals();
  const blade = new THREE.Mesh(bl2, M(COL.steel, { metalness: 1, roughness: .14, side: THREE.DoubleSide, emissive: '#9fb4d8', emissiveIntensity: .12 })); blade.castShadow = true;
  const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.Float32BufferAttribute(edge, 3)); eg.setIndex(eidx);
  const edgeM = new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide, transparent: true, opacity: .9 }); const em = new THREE.Mesh(eg, edgeM);
  const crook = new THREE.CatmullRomCurve3([[0, .12, 0], [0, 0, 0], [0, -.12, 0], [0, -.19, .012], [0, -.235, .055], [0, -.215, .105], [0, -.165, .12]].map(p => new THREE.Vector3(...p)));
  const parts = [paint(new THREE.TubeGeometry(crook, 26, .0155, 10), '#4a1c10'), paint(at(new THREE.SphereGeometry(.0175, 12, 8), 0, -.165, .12), COL.gold),
    paint(at(new THREE.CylinderGeometry(.021, .021, .03, 16), 0, .118, 0), COL.gold), paint(at(new THREE.CylinderGeometry(.019, .019, .012, 16), 0, .06, 0), COL.gold), paint(at(new THREE.CylinderGeometry(.019, .019, .012, 16), 0, -.075, 0), COL.gold)];
  const handle = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .26, metalness: .45 })); handle.castShadow = true;
  g.add(blade, em, handle); g.userData = { blade, edge: em, edgeM, tip: new THREE.Vector3(0, .13 + L, -.075), base: new THREE.Vector3(0, .2, 0) };
  return g;
}

// ------------------------------------------------------------------ the umbrella: shaft along +Y, tip at y = .98. morph 0 = open, 1 = blown inside out
function canopyGeo() {
  const P = 8, S = 4, R = 9, cols = P * S, mk = (fn) => { const a = []; for (let r = 0; r <= R; r++) for (let c = 0; c <= cols; c++) { const s = r / R, ph = c / cols * TAU, rib = Math.sin((c % S) / S * Math.PI); a.push(...fn(s, ph, rib)); } return a; };
  const closed = mk((s, ph, rib) => { const p = ph + s * 1.7, rr = .012 + .034 * Math.sin(Math.min(1, s * 1.35) * Math.PI * .62) * (1 - .38 * rib); return [Math.cos(p) * rr, .95 - .79 * s, Math.sin(p) * rr]; });
  const A = 1.12, open = mk((s, ph, rib) => { const a = s * A, rr = .86 * Math.sin(a) / Math.sin(A) * (1 - .085 * s * s * rib), y = .95 - .37 * (1 - Math.cos(a)) / (1 - Math.cos(A)) - .035 * s * rib; return [Math.cos(ph) * rr, y, Math.sin(ph) * rr]; });
  const inv = mk((s, ph, rib) => { const rr = (.16 * s + .52 * s * s) * (1 - .16 * s * rib), y = .95 - .16 * Math.sin(s * Math.PI * .5) + .62 * s * s + (Math.sin(ph * 3) * .06 + rib * -.07) * s; return [Math.cos(ph) * rr, y, Math.sin(ph) * rr]; });
  const uv = []; for (let r = 0; r <= R; r++) for (let c = 0; c <= cols; c++) { const s = r / R, ph = c / cols * TAU; uv.push(.5 - .495 * s * Math.cos(ph), .5 + .495 * s * Math.sin(ph)); }
  const idx = []; for (let r = 0; r < R; r++) for (let c = 0; c < cols; c++) { const a = r * (cols + 1) + c, b = a + cols + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const full = (p) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  const g = full(closed), o = full(open), v = full(inv); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.morphAttributes.position = [o.attributes.position, v.attributes.position]; g.morphAttributes.normal = [o.attributes.normal, v.attributes.normal];
  return g;
}
const silkTex = () => once('silk', () => canvas(1024, 1024, (x, w) => {
  const c = w / 2; x.fillStyle = '#0c0d13'; x.fillRect(0, 0, w, w);
  const gr = x.createRadialGradient(c, c, 20, c, c, c); gr.addColorStop(0, '#2a2c38'); gr.addColorStop(.55, '#14151d'); gr.addColorStop(1, '#08080c'); x.fillStyle = gr; x.fillRect(0, 0, w, w);
  x.strokeStyle = 'rgba(230,189,98,.55)'; x.lineWidth = 5; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; x.beginPath(); x.moveTo(c, c); x.lineTo(c + Math.cos(a) * c, c + Math.sin(a) * c); x.stroke(); }
  x.strokeStyle = COL.gold; x.lineWidth = 12; x.beginPath(); x.arc(c, c, c * .955, 0, TAU); x.stroke(); x.lineWidth = 4; x.beginPath(); x.arc(c, c, c * .9, 0, TAU); x.stroke();
  x.save(); x.translate(c, c); x.fillStyle = COL.gold; x.font = '600 34px Georgia, "Times New Roman", serif'; x.textAlign = 'center'; const T = 'JUST IN CASE  ·  WITHOUT PREJUDICE  ·  ALL RIGHTS RESERVED  ·  JUST IN CASE  ·  WITHOUT PREJUDICE  ·  ALL RIGHTS RESERVED  ·  ';
  for (let i = 0; i < T.length; i++) { x.save(); x.rotate(i / T.length * TAU); x.fillText(T[i], 0, -c * .83); x.restore(); } x.restore();
  x.fillStyle = COL.gold; x.shadowColor = 'rgba(255,200,90,.8)'; x.shadowBlur = 24; x.font = '700 560px Georgia, "Times New Roman", serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('§', c, c + 24);
}));
export function makeUmbrella() {
  const g = new THREE.Group(); g.name = 'umbrella'; const geo = canopyGeo();
  const outM = new THREE.MeshStandardMaterial({ map: silkTex(), emissiveMap: silkTex(), emissive: '#ffffff', emissiveIntensity: .35, roughness: .42, metalness: .1, side: THREE.FrontSide });
  const inM = new THREE.MeshStandardMaterial({ color: COL.blood, emissive: '#7a0a18', emissiveIntensity: .45, roughness: .6, side: THREE.BackSide });
  const a = new THREE.Mesh(geo, outM), b = new THREE.Mesh(geo, inM); a.castShadow = true; for (const m of [a, b]) { m.frustumCulled = false; m.updateMorphTargets(); }
  const parts = [paint(at(new THREE.CylinderGeometry(.0085, .0085, 1.0, 8), 0, .47, 0), '#2c2f38'), paint(at(new THREE.ConeGeometry(.012, .075, 10), 0, 1.0, 0), COL.gold), paint(at(new THREE.CylinderGeometry(.019, .019, .055, 14), 0, -.02, 0), COL.gold), paint(at(new THREE.CylinderGeometry(.016, .016, .03, 12), 0, .955, 0), COL.gold)];
  const shaft = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .24, metalness: .8 })); shaft.castShadow = true;
  g.add(a, b, shaft);
  g.userData = { a, b, outM, inM, open: 0, inv: 0, set(o, i) { this.open = o; this.inv = i; for (const m of [a, b]) { m.morphTargetInfluences[0] = o * (1 - i); m.morphTargetInfluences[1] = i; } } };
  return g;
}

// ------------------------------------------------------------------ coat tails: black outside, blood red inside, they lag behind her
export function makeTails(rig) {
  const C = 11, R = 7, n = (C + 1) * (R + 1), p = new Float32Array(n * 3), idx = [], uv = [];
  for (let r = 0; r <= R; r++) for (let c = 0; c <= C; c++) uv.push(c / C, r / R);
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { if (c === 5 && r > 1) continue; const a = r * (C + 1) + c, b = a + C + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const o = new THREE.Mesh(g, M('#15161d', { roughness: .7, side: THREE.FrontSide })), i = new THREE.Mesh(g, M(COL.blood, { roughness: .5, side: THREE.BackSide, emissive: '#5c0712', emissiveIntensity: .5 })); o.castShadow = true; o.frustumCulled = i.frustumCulled = false;
  const grp = new THREE.Group(); grp.name = 'tails'; grp.add(o, i); rig.j.hips.add(grp);
  let lx = 0, lz = 0, t = 0;
  grp.userData.update = (dt, vx, vz, lift = 0) => { t += dt; const k = Math.min(1, dt * 7); lx += (clamp(vx, -9, 9) - lx) * k; lz += (clamp(vz, -9, 9) - lz) * k; const len = .78;
    for (let r = 0; r <= R; r++) { const s = r / R, s2 = s * s; for (let c = 0; c <= C; c++) { const u = c / C * 2 - 1, a = Math.PI + u * 1.55, rad = .165 + .1 * s + .04 * Math.sin(u * 9) * s, q = (r * (C + 1) + c) * 3, w = Math.sin(t * 3.1 + u * 3 + s * 3) * .025 * s;
      p[q] = Math.sin(a) * rad * (1 + .25 * s) - lx * .055 * s2 + w; p[q + 1] = .06 - len * s * (1 - .1 * Math.abs(u)) + (Math.hypot(lx, lz) * .034 + lift) * s2; p[q + 2] = Math.cos(a) * rad - lz * .075 * s2 - .02 * s + w; } }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals(); };
  grp.userData.update(0, 0, 0);
  return grp;
}

// ------------------------------------------------------------------ papers, stamps, seals, the cut, the red tape. One instance per fight, everything pooled
const pageTex = () => once('page', () => canvas(256, 360, (x, w, h) => { x.fillStyle = COL.paper; x.fillRect(0, 0, w, h); x.fillStyle = '#23242c'; x.font = '700 21px Georgia,serif'; x.textAlign = 'center'; x.fillText('AGREEMENT', w / 2, 38); x.fillStyle = 'rgba(40,42,52,.55)'; for (let i = 0; i < 17; i++) x.fillRect(26, 58 + i * 14, (i % 5 === 4 ? .5 : .8 + .1 * Math.sin(i * 7)) * (w - 52), 4); x.fillStyle = '#b5162b'; x.beginPath(); x.arc(196, 316, 21, 0, TAU); x.fill(); x.strokeStyle = '#1a2a6a'; x.lineWidth = 3; x.beginPath(); x.moveTo(30, 320); x.bezierCurveTo(60, 290, 70, 345, 96, 312); x.bezierCurveTo(110, 300, 118, 330, 142, 314); x.stroke(); }));
const STAMP = {
  objection: ['OBJECTION', '#ff2b45'], sustained: ['SUSTAINED', '#ff2b45'], closed: ['CASE CLOSED', '#ff2b45'], premature: ['PREMATURE', '#9aa3b5'], overruled: ['OVERRULED', '#ffb43a'], served: ['SERVED', '#ff2b45'],
  recess: ['RECESS', '#e6bd62'], withdrawn: ['WITHDRAWN', '#9aa3b5'], record: ['OFF THE RECORD', '#ffb43a'], appeal: ['APPEAL GRANTED', '#ffb43a'],
};
const stampTex = (k) => once('st-' + k, () => canvas(1024, 320, (x, w, h) => { const [t, c] = STAMP[k]; x.translate(w / 2, h / 2); x.strokeStyle = c; x.fillStyle = c; x.lineJoin = 'round';
  x.lineWidth = 16; x.strokeRect(-w / 2 + 34, -h / 2 + 40, w - 68, h - 80); x.lineWidth = 5; x.strokeRect(-w / 2 + 56, -h / 2 + 62, w - 112, h - 124);
  let s = 168; x.textAlign = 'center'; x.textBaseline = 'middle'; do { x.font = `900 ${s}px "Arial Black", Impact, "Helvetica Neue", Arial, sans-serif`; s -= 6; } while (x.measureText(t).width > w - 170); x.fillText(t, 0, 8);
  x.globalCompositeOperation = 'destination-out'; let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 620; i++) { x.globalAlpha = .25 + .75 * rnd(); x.beginPath(); x.arc((rnd() - .5) * w, (rnd() - .5) * h, .8 + rnd() * 3.4, 0, TAU); x.fill(); } }));
const sealTex = () => once('seal', () => canvas(128, 128, (x, w) => { const c = w / 2; x.fillStyle = '#ff3049'; x.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, r = 54 + 5 * Math.sin(i * 2.3) + 3 * Math.sin(i * 5.1); x.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r); } x.fill(); x.strokeStyle = '#7d0a1b'; x.lineWidth = 5; x.beginPath(); x.arc(c, c, 38, 0, TAU); x.stroke(); x.fillStyle = '#ffe9c4'; x.font = '700 60px Georgia,serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('§', c, c + 3); }));
const tapeTex = () => once('tape', () => { const t = canvas(1024, 64, (x, w, h) => { x.fillStyle = '#d3122b'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffd9dd'; x.fillRect(0, 3, w, 4); x.fillRect(0, h - 7, w, 4); x.font = '900 36px "Arial Black",Arial,sans-serif'; x.textBaseline = 'middle'; x.fillText('INJUNCTION  ///  RED TAPE  ///  PENDING REVIEW  ///', 14, h / 2 + 2, w - 24); }); t.wrapS = THREE.RepeatWrapping; t.repeat.set(2, 1); return t; });

export function makeLegalFx(G) {
  const fx = { group: new THREE.Group() }, grp = fx.group; grp.name = 'legal-fx'; G.scene.add(grp);
  // pages: every sheet is two halves that travel together until somebody cuts them
  const N = 72, W = .23, H = .32, half = (top) => { const g = new THREE.PlaneGeometry(W, H / 2); g.translate(0, top ? H / 4 : -H / 4, 0); const u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setY(i, u.getY(i) * .5 + (top ? .5 : 0)); return g; };
  const pm = new THREE.MeshStandardMaterial({ map: pageTex(), side: THREE.DoubleSide, roughness: .8, emissive: '#fff6e0', emissiveMap: pageTex(), emissiveIntensity: .28 });
  const im = [new THREE.InstancedMesh(half(true), pm, N), new THREE.InstancedMesh(half(false), pm, N)]; const zero = new THREE.Matrix4().makeScale(0, 0, 0);
  for (const m of im) { m.frustumCulled = false; for (let i = 0; i < N; i++) m.setMatrixAt(i, zero); grp.add(m); }
  const S = Array.from({ length: N }, () => ({ on: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: new THREE.Euler(), wx: 0, wy: 0, wz: 0, cut: 0, cs: 0, ph: 0 })); let next = 0, live = 0;
  fx.papers = (x, y, z, n = 26, dx = 0, dz = 0, pow = 5) => { for (let k = 0; k < n; k++) { const s = S[next]; next = (next + 1) % N; const a = Math.random() * TAU, v = pow * (.35 + Math.random() * .8); s.on = 1; s.x = x; s.y = y + Math.random() * .3; s.z = z; s.vx = Math.cos(a) * v * .7 + dx * pow * .5; s.vz = Math.sin(a) * v * .7 + dz * pow * .5; s.vy = 1.6 + Math.random() * pow * .8; s.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6); s.wx = (Math.random() - .5) * 14; s.wy = (Math.random() - .5) * 14; s.wz = (Math.random() - .5) * 9; s.cut = 0; s.cs = 0; s.ph = Math.random() * 6; s.life = 5 + Math.random() * 2.5; } live = 1; };
  fx.cutPapers = () => { for (const s of S) if (s.on && s.y > .06) { s.cut = .001; s.cs = .9 + Math.random() * 1.2; s.vy += .8; s.wx *= 1.6; } };
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v3 = new THREE.Vector3(), up = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  // stamps
  const stamps = Array.from({ length: 4 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: null, transparent: true, depthTest: false, depthWrite: false, opacity: 0, toneMapped: false })); s.renderOrder = 60; s.visible = false; s.userData = { t: 9 }; grp.add(s); return s; }); let sn = 0;
  fx.stamp = (k, x, y, z, size = 2.1, hold = .55) => { const s = stamps[sn++ % stamps.length]; s.material.map = stampTex(k); s.material.needsUpdate = true; const cam = G.camera; if (y > 3 && cam?.position) y = Math.max(y, 2.5 + size * .1 + .2 * Math.hypot(x - cam.position.x, 2 - cam.position.y, z - cam.position.z) * Math.tan((cam.fov || 50) * .00873)); /* above her speech bubble, which keeps its size on the screen however far away she is */ s.position.set(x, y, z); s.userData = { t: 0, size, hold, rot: (-.16 + Math.random() * .08) * (Math.random() < .25 ? -1 : 1) }; s.visible = true; };
  // the three counts
  const seals = [0, 1, 2].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sealTex(), transparent: true, depthWrite: false, opacity: .12 })); s.scale.setScalar(.17); s.userData = { k: 0, pop: 0 }; grp.add(s); return s; });
  fx.count = 0; fx.setCount = (n) => { if (n > fx.count) seals[Math.min(2, n - 1)].userData.pop = 1; fx.count = n; };
  // the cut
  const cutG = new THREE.PlaneGeometry(1, 1), cutM = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, side: THREE.DoubleSide, opacity: 0, toneMapped: false }), cut = new THREE.Mesh(cutG, cutM); cut.renderOrder = 59; cut.visible = false; grp.add(cut); let cutT = 9;
  fx.cut = (x, y, z, yaw, tilt = .12) => { cut.position.set(x, y, z); cut.rotation.set(0, yaw + Math.PI / 2, tilt, 'YXZ'); cutT = 0; cut.visible = true; fx.cutPapers(); };
  // red tape round the boss
  const tape = new THREE.Group(), tapeM = new THREE.MeshStandardMaterial({ map: tapeTex(), emissive: '#ff2036', emissiveMap: tapeTex(), emissiveIntensity: .75, side: THREE.DoubleSide, transparent: true, roughness: .5 }); tape.visible = false; grp.add(tape); let tapeOff = 0;
  [[.98, .55, .3], [1.02, .95, -.34], [.9, 1.36, .2], [.96, .75, 1.0]].forEach(([r, y, z], i) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, .095, 48, 1, true), tapeM); m.position.y = y; m.rotation.set(i * .3, i * 2.1, z); tape.add(m); });
  fx.tape = (on) => { if (on) { tape.visible = true; tapeOff = 0; tapeM.opacity = 1; tape.scale.setScalar(1.7); } else if (tape.visible && !tapeOff) tapeOff = .001; };
  fx.taped = () => tape.visible && !tapeOff;

  fx.update = (dt, e) => {
    if (live) { live = 0; for (let i = 0; i < N; i++) { const s = S[i]; if (!s.on) continue; live = 1; s.life -= dt; const air = s.y > .03;
        if (air) { const d = Math.exp(-2.1 * dt); s.vx *= d; s.vz *= d; s.vy = Math.max(-1.25, s.vy * Math.exp(-1.4 * dt) - 4.2 * dt); s.x += (s.vx + Math.sin(s.ph + s.life * 4) * .5) * dt; s.z += (s.vz + Math.cos(s.ph + s.life * 3.4) * .5) * dt; s.y += s.vy * dt; const w = Math.exp(-.9 * dt); s.wx *= w; s.wy *= w; s.r.x += (s.wx + 1.4) * dt; s.r.y += s.wy * dt; s.r.z += s.wz * dt; if (s.y <= .03) { s.y = .012 + (i % 9) * .0015; s.r.set(-Math.PI / 2, 0, s.r.z); } }
        if (s.cut) s.cut += dt * (air ? s.cs : 0);
        const fade = s.life < .5 ? Math.max(0, s.life * 2) : 1; q.setFromEuler(s.r); one.setScalar(fade);
        for (let h = 0; h < 2; h++) { v3.set(s.x, s.y, s.z); if (s.cut) { up.set(0, h ? -1 : 1, 0).applyQuaternion(q); v3.addScaledVector(up, s.cut * .28); } m4.compose(v3, q, one); im[h].setMatrixAt(i, fade > 0 ? m4 : zero); }
        if (s.life <= 0) { s.on = 0; im[0].setMatrixAt(i, zero); im[1].setMatrixAt(i, zero); } }
      im[0].instanceMatrix.needsUpdate = im[1].instanceMatrix.needsUpdate = true; }
    for (const s of stamps) { if (!s.visible) continue; const u = s.userData; u.t += dt; const a = clamp(u.t / .09, 0, 1), k = lerp(2.5, 1, a * a) * (1 + .04 * Math.sin(Math.min(u.t, .4) * 40) * Math.exp(-u.t * 9)), out = clamp((u.t - u.hold) / .25, 0, 1); s.scale.set(u.size * k, u.size * .3125 * k, 1); s.material.rotation = u.rot; s.material.opacity = Math.min(1, a * 1.5) * (1 - out); s.position.y += dt * .12; if (out >= 1) s.visible = false; }
    if (e) { const p = e.pos, yaw = e.yaw || 0; for (let i = 0; i < 3; i++) { const s = seals[i], u = s.userData; u.k += ((i < fx.count ? 1 : 0) - u.k) * Math.min(1, dt * 12); u.pop = Math.max(0, u.pop - dt * 2.5); const a = -.55 + i * .55; const ox = Math.sin(a) * .42, oy = 2.06 + Math.cos(a) * .13 + Math.sin((G.t || 0) * 2 + i) * .015; s.position.set(p.x + Math.cos(yaw) * ox, (p.y || 0) + oy, p.z - Math.sin(yaw) * ox); s.material.opacity = .13 + .87 * u.k; s.material.color.setScalar(.35 + 1.15 * u.k + u.pop * 1.5); s.scale.setScalar(.15 + .07 * u.k + u.pop * .35); } } else for (const s of seals) s.material.opacity *= .85;
    if (cut.visible) { cutT += dt; const k = clamp(cutT / .32, 0, 1); cut.scale.set(11 * (.3 + .7 * Math.min(1, cutT / .05)), .07 * (1 - k) + .004, 1); cutM.opacity = 1 - k; if (k >= 1) cut.visible = false; }
    if (tape.visible) { const b = G.boss.pos; tape.position.set(b.x, b.y || 0, b.z); tape.rotation.y += dt * (tapeOff ? 7 : 1.1); if (tapeOff) { tapeOff += dt; tape.scale.setScalar(1 + tapeOff * 3.2); tapeM.opacity = Math.max(0, 1 - tapeOff * 2.4); if (tapeOff > .45) { tape.visible = false; tapeOff = 0; } } else tape.scale.setScalar(Math.max(1, tape.scale.x - dt * 5)); }
  };
  fx.dispose = () => { G.scene.remove(grp); for (const m of im) { m.geometry.dispose(); m.dispose(); } cutG.dispose(); };
  return fx;
}
