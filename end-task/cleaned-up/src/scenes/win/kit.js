// Things the last blow and the ending are made of: pink slips, cardboard boxes, ID badges, window glass, a golden parachute, the tower.
// Everything is created once and pooled. (s82)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2;
export const hash = s => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
export const rnd = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const tex = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
export const objOf = x => { if (!x) return null; if (x.isObject3D) return x; for (const k of ['root', 'obj', 'group', 'mesh', 'model']) if (x[k] && x[k].isObject3D) return x[k]; return x.body ? objOf(x.body) : x.rig ? objOf(x.rig) : null; };
export const jointsOf = x => (x && (x.j || (x.rig && x.rig.j) || (x.body && (x.body.j || (x.body.rig && x.body.rig.j))))) || {};

/** puts boss or employee somewhere, model included */
export function place(ent, x, z, yaw, y = 0) {
  if (!ent) return; if (ent.pos) ent.pos.set(x, y, z); if (yaw !== undefined) ent.yaw = yaw;
  if (ent.vel && ent.vel.set) ent.vel.set(0, 0, 0);
  const o = objOf(ent); if (o) { o.position.set(x, y, z); if (yaw !== undefined) o.rotation.set(0, yaw, 0); }
}

function paint(g, color) { // one colour per part, so a whole box of belongings is one mesh
  g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, c = new THREE.Color(color), a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
  return g;
}
const at = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => { const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s)); return g.applyMatrix4(m); };

// ------------------------------------------------------------------ pink slips
let slipMat = null;
function slipTexture() {
  const [c, x] = canvas(256, 362); x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 362);
  x.fillStyle = '#22242c'; x.font = '700 19px Georgia,serif'; x.textAlign = 'center'; x.fillText('NOTICE', 128, 42); x.font = '600 11px Georgia,serif'; x.fillText('of the elimination of your position', 128, 60);
  x.fillStyle = 'rgba(30,32,44,.62)'; const r = rnd(5); for (let y = 86; y < 270; y += 13) { let w = y % 52 < 13 ? 90 + r() * 60 : 180 + r() * 26; x.fillRect(26, y, w, 4); }
  x.strokeStyle = '#1d2f8a'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(150, 312); for (let i = 0; i < 26; i++) x.lineTo(150 + i * 3, 312 + Math.sin(i * 1.3) * 9 * (1 - i / 34)); x.stroke(); x.fillStyle = '#22242c'; x.fillRect(146, 324, 86, 1.6);
  return tex(c);
}
export class Slips {
  constructor(max = 420) {
    this.max = max; this.n = 0; this.wind = new THREE.Vector3(); this.live = 0; this.i = 0;
    const g = new THREE.PlaneGeometry(.3, .42, 2, 3); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, Math.cos(p.getZ(i) * 5) * .028 - .02 + p.getX(i) * p.getZ(i) * .25); g.computeVertexNormals();
    slipMat = slipMat || new THREE.MeshStandardMaterial({ map: slipTexture(), roughness: .82, side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: .05 });
    const m = this.mesh = new THREE.InstancedMesh(g, slipMat, max); m.frustumCulled = false; m.receiveShadow = true; m.castShadow = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.setColorAt(0, new THREE.Color(1, 1, 1)); m.count = 0; m.name = 'slips';
    this.p = new Float32Array(max * 3); this.v = new Float32Array(max * 3); this.a = new Float32Array(max * 3); this.w = new Float32Array(max * 3); this.s = new Uint8Array(max); this.ph = new Float32Array(max);
    this.O = new THREE.Object3D(); this.C = new THREE.Color();
  }
  burst(pos, n = 60, { spread = .5, speed = 5, up = 3, dir = null, pink = .65 } = {}) {
    for (let k = 0; k < n; k++) {
      const i = this.i; this.i = (this.i + 1) % this.max; this.n = Math.min(this.max, this.n + 1); const j = i * 3, a = Math.random() * TAU, r = Math.sqrt(Math.random()), h = Math.random();
      this.p[j] = pos.x + Math.cos(a) * r * spread; this.p[j + 1] = pos.y + (h - .4) * spread * 2.4; this.p[j + 2] = pos.z + Math.sin(a) * r * spread;
      const s = speed * (.25 + Math.random()); this.v[j] = Math.cos(a) * r * s + (dir ? dir.x * speed : 0); this.v[j + 1] = up * (.3 + Math.random() * 1.1); this.v[j + 2] = Math.sin(a) * r * s + (dir ? dir.z * speed : 0);
      for (let q = 0; q < 3; q++) { this.a[j + q] = Math.random() * TAU; this.w[j + q] = (Math.random() - .5) * 16; }
      this.s[i] = 1; this.ph[i] = Math.random() * TAU; this.mesh.setColorAt(i, Math.random() < pink ? this.C.setRGB(1, .43 + Math.random() * .1, .58) : this.C.setRGB(.95, .94, .9));
    }
    this.mesh.count = this.n; this.mesh.instanceColor.needsUpdate = true; this.live = 1;
  }
  clear() { this.n = this.i = 0; this.mesh.count = 0; this.s.fill(0); }
  update(dt) {
    if (!this.live || dt <= 0) return; let any = 0; const { p, v, a, w, s, O, wind } = this, gust = wind.lengthSq() > .01;
    for (let i = 0; i < this.n; i++) {
      if (!s[i] && !(gust && (i + ((this.tk = (this.tk || 0) + 1) & 31)) % 47 === 0)) continue; if (!s[i]) { s[i] = 1; v[i * 3 + 1] = 1.2 + Math.random(); w[i * 3] = 6 * Math.random(); }
      any = 1; const j = i * 3, f = Math.exp(-2.1 * dt), t = this.ph[i] += dt * 3.4; v[j] = (v[j] - wind.x) * f + wind.x + Math.sin(t) * dt * 5; v[j + 2] = (v[j + 2] - wind.z) * f + wind.z + Math.cos(t * .83) * dt * 5; v[j + 1] = Math.max(-1.5, v[j + 1] * Math.exp(-1.6 * dt) - 4.6 * dt) + wind.y * dt;
      p[j] += v[j] * dt; p[j + 1] += v[j + 1] * dt; p[j + 2] += v[j + 2] * dt; const e = Math.exp(-1.1 * dt); for (let q = 0; q < 3; q++) { w[j + q] *= e; a[j + q] += w[j + q] * dt + (q === 0 ? Math.sin(t * 1.7) * dt * 3 : 0); }
      if (p[j + 1] < .03 && Math.abs(p[j]) < 19) { p[j + 1] = .012 + (i % 29) * .0011; s[i] = 0; a[j] = 0; a[j + 2] = 0; }
      O.position.set(p[j], p[j + 1], p[j + 2]); O.rotation.set(a[j], a[j + 1], a[j + 2]); O.updateMatrix(); this.mesh.setMatrixAt(i, O.matrix);
    }
    this.live = any || gust; this.mesh.instanceMatrix.needsUpdate = true;
  }
}

// ------------------------------------------------------------------ the cardboard box with somebody's years in it
let boxMat = null;
function cardboard() { const [c, x] = canvas(256, 256); x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 256); const r = rnd(9); for (let i = 0; i < 1400; i++) { x.fillStyle = `rgba(${r() < .5 ? '70,48,24' : '255,240,210'},${r() * .1})`; x.fillRect(r() * 256, r() * 256, 1 + r() * 26, 1); } const t = tex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
const B = (w, h, d) => new THREE.BoxGeometry(w, h, d), Cy = (a, b, h, n = 18) => new THREE.CylinderGeometry(a, b, h, n);
const STUFF = {
  plant: r => { const o = [paint(at(Cy(.075, .055, .12), 0, .06, 0), 0xb5562c), paint(at(Cy(.066, .066, .01), 0, .117, 0), 0x2a1c12)]; for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + r(), l = .16 + r() * .16; o.push(paint(at(new THREE.SphereGeometry(1, 8, 5), Math.sin(a) * l * .42, .14 + l * .62, Math.cos(a) * l * .42, .75, a, 0, [.035, l * .55, .012]), i % 3 ? 0x3f7a3a : 0x5c9a48)); } return o; },
  cactus: () => [paint(at(Cy(.06, .045, .09), 0, .045, 0), 0xd9d2c2), paint(at(new THREE.CapsuleGeometry(.042, .13, 6, 12), 0, .18, 0), 0x4a7f45), paint(at(new THREE.CapsuleGeometry(.02, .05, 4, 8), .06, .2, 0, 0, 0, -.5), 0x4a7f45), paint(at(new THREE.SphereGeometry(.018, 8, 6), 0, .3, 0), 0xe75a8a)],
  mug: r => { const c = [0xe8e4da, 0x2f5fd0, 0xc23b2e, 0xf0b429][r() * 4 | 0]; return [paint(at(new THREE.CylinderGeometry(.05, .045, .11, 20, 1, false), 0, .055, 0), c), paint(at(new THREE.TorusGeometry(.03, .009, 8, 16), .062, .057, 0), c), paint(at(Cy(.043, .043, .004), 0, .108, 0), 0x2b1608)]; },
  frame: r => [paint(at(B(.2, .16, .016), 0, .1, 0, -.18), 0x3a2414), paint(at(B(.165, .125, .003), 0, .1015, .0095, -.18), 0xf4efe2), paint(at(B(.13, .09, .003), 0, .102, .0112, -.18), [0x86b6d8, 0xd8a886, 0x9cc48a][r() * 3 | 0]), paint(at(new THREE.SphereGeometry(.02, 8, 6), -.02, .1, .012, 0, 0, 0, [1, 1.3, .25]), 0xe8c3a0), paint(at(new THREE.SphereGeometry(.018, 8, 6), .025, .095, .012, 0, 0, 0, [1, 1.3, .25]), 0xc79b72)],
  trophy: () => [paint(at(B(.09, .05, .09), 0, .025, 0), 0x1e1a18), paint(at(Cy(.012, .02, .08), 0, .09, 0), 0xe0ac34), paint(at(new THREE.SphereGeometry(.05, 16, 10, 0, TAU, Math.PI / 2, Math.PI / 2), 0, .19, 0, 0, 0, 0, [1, 1.2, 1]), 0xf0c04a), paint(at(new THREE.TorusGeometry(.028, .006, 6, 14), .055, .165, 0), 0xe0ac34), paint(at(new THREE.TorusGeometry(.028, .006, 6, 14), -.055, .165, 0), 0xe0ac34)],
  files: r => { const o = []; for (let i = 0; i < 7; i++) o.push(paint(at(B(.24, .2 + r() * .05, .014), 0, .13, i * .02 - .06, -.06 + r() * .05), [0xd8b26a, 0xc99f58, 0x6d8fb8, 0xe4c98a, 0xb8584c][r() * 5 | 0])); return o; },
  tubes: r => [0, 1].map(i => paint(at(Cy(.024, .024, .5), i * .055, .24, i * .02, .12, 0, .16 - i * .3), i ? 0xf2efe6 : 0xd9c8a0)),
  keyboard: () => { const o = [paint(at(B(.36, .14, .022), 0, .16, 0, .1, 0, .22), 0xd8cfb4)]; for (let y = 0; y < 4; y++) o.push(paint(at(B(.31, .021, .012), .005 - y * .006, .115 + y * .03, .014 + y * .001, .1, 0, .22), 0xf1ead4)); return o; },
  duck: () => [paint(at(new THREE.SphereGeometry(.05, 14, 10), 0, .05, 0, 0, 0, 0, [1.25, .9, 1]), 0xffd21f), paint(at(new THREE.SphereGeometry(.034, 14, 10), .042, .105, 0), 0xffd21f), paint(at(new THREE.ConeGeometry(.013, .03, 10), .083, .1, 0, 0, 0, -Math.PI / 2), 0xf07018)],
  lamp: () => [paint(at(Cy(.06, .065, .02), 0, .01, 0), 0x3a6a4a), paint(at(Cy(.008, .008, .3), .04, .16, 0, 0, 0, -.26), 0xb9b9b9), paint(at(Cy(.008, .008, .2), .03, .37, 0, 0, 0, .9), 0xb9b9b9), paint(at(new THREE.CylinderGeometry(.03, .075, .1, 18, 1, true), -.07, .4, 0, 0, 0, .7), 0x3a6a4a)],
};
export function makeBox(def, big = 1.25) {
  const r = rnd(hash(def.id || def.name || 'x')), P = [], K = 0xb98a55, K2 = 0xa67945, w = .56, h = .34, d = .42;
  P.push(paint(at(B(w, .012, d), 0, .006, 0), K2), paint(at(B(w, h, .012), 0, h / 2, d / 2), K), paint(at(B(w, h, .012), 0, h / 2, -d / 2), K), paint(at(B(.012, h, d), w / 2, h / 2, 0), K2), paint(at(B(.012, h, d), -w / 2, h / 2, 0), K2));
  P.push(paint(at(B(w, .17, .01), 0, h - .03, d / 2 + .055, .72), 0xc99a64), paint(at(B(w, .17, .01), 0, h - .02, -d / 2 - .06, -.95), 0xc99a64), paint(at(B(.01, .16, d), w / 2 + .055, h - .03, 0, 0, 0, -.7), 0xc2935c), paint(at(B(.01, .16, d), -w / 2 - .06, h - .01, 0, 0, 0, 1.05), 0xc2935c));
  const keys = Object.keys(STUFF), plant = r() < .5 ? 'plant' : 'cactus', got = [def.box && STUFF[def.box] ? def.box : plant]; while (got.length < 5) { const k = keys[r() * keys.length | 0]; if (!got.includes(k)) got.push(k); }
  const slots = [[-.17, -.08], [.17, -.09], [.02, .02], [-.16, .11], [.18, .11]];
  got.forEach((k, i) => { const y = .1 + r() * .05, a = (r() - .5) * 1.1; for (const g of STUFF[k](r)) P.push(at(g, slots[i][0], y, slots[i][1], 0, a, 0, 1.12)); });
  const geo = mergeGeometries(P.map(g => { if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; }));
  boxMat = boxMat || new THREE.MeshStandardMaterial({ map: cardboard(), vertexColors: true, roughness: .78 });
  const m = new THREE.Mesh(geo, boxMat); m.castShadow = m.receiveShadow = true; m.name = 'box:' + (def.id || '');
  const [c, x] = canvas(256, 128); x.clearRect(0, 0, 256, 128); x.fillStyle = '#17130f'; x.textAlign = 'center'; const nm = String(def.short || (def.name || '').replace(/["“].*?["”]\s*/g, '').split(' ')[0] || '').toUpperCase(); x.font = `700 ${Math.min(64, 330 / Math.max(4, nm.length))}px "Marker Felt","Comic Sans MS","Segoe Print",cursive`; x.save(); x.translate(128, 70); x.rotate(-.035); x.fillText(nm, 0, 0); x.font = '600 25px "Marker Felt","Comic Sans MS","Segoe Print",cursive'; x.fillText(yearsText(def), 0, 38); x.restore();
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(.46, .23), new THREE.MeshStandardMaterial({ map: tex(c), transparent: true, roughness: .8, polygonOffset: true, polygonOffsetFactor: -2 })); lab.position.set(0, .16, d / 2 + .0075); m.add(lab);
  const o = new THREE.Group(); m.scale.setScalar(big); o.add(m); o.userData.box = m; o.name = 'belongings'; return o;
}
export const yearsText = def => { const y = def.years; if (y === undefined) return ''; if (y < 1) { const w = Math.max(1, Math.round(y * 52)); return w < 9 ? w + ' weeks' : Math.round(y * 12) + ' months'; } return Math.round(y) + (Math.round(y) === 1 ? ' year' : ' years'); };

// ------------------------------------------------------------------ ID badge (with a photo taken by the game itself)
const badgeGeo = () => badgeGeo.g || (badgeGeo.g = (() => { const s = new THREE.Shape(), w = .1, h = .15, r = .014; s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h); const g = new THREE.ShapeGeometry(s, 4), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) + w) / (2 * w), (p.getY(i) + h) / (2 * h)); return g; })());
const LANY = [0x2b56d8, 0xc7372c, 0x1f9a6a, 0xe39a1c, 0x7a3fc4, 0x1f8fb0, 0xd04a86, 0x4a5a6a];
export function badgeCanvas(def, photo, stamp) {
  const [c, x] = canvas(320, 480), col = '#' + new THREE.Color(LANY[hash(def.id || '') % LANY.length]).getHexString();
  const g = x.createLinearGradient(0, 0, 320, 480); g.addColorStop(0, '#fbfaf6'); g.addColorStop(1, '#dedbd2'); x.fillStyle = g; x.fillRect(0, 0, 320, 480); x.fillStyle = col; x.fillRect(0, 0, 320, 78);
  x.fillStyle = '#10131a'; x.fillRect(22, 20, 38, 38); x.fillStyle = '#dfe8ff'; x.fillRect(26, 24, 13, 13); x.fillRect(43, 24, 13, 13); x.fillRect(26, 41, 13, 13); x.fillRect(43, 41, 13, 13); x.strokeStyle = '#10131a'; x.lineWidth = 2; x.beginPath(); x.moveTo(43, 54); x.lineTo(50, 46); x.lineTo(48, 43); x.lineTo(56, 40); x.stroke();
  x.fillStyle = '#fff'; x.font = '700 31px "Segoe UI","Selawik",Inter,Arial'; x.textAlign = 'left'; x.fillText('PANEFUL', 74, 50);
  x.fillStyle = '#c3cbd6'; x.fillRect(64, 98, 192, 212); if (photo) x.drawImage(photo, 64, 98, 192, 212); else { x.fillStyle = '#8791a0'; x.beginPath(); x.arc(160, 184, 44, 0, TAU); x.fill(); x.beginPath(); x.ellipse(160, 312, 80, 76, 0, Math.PI, TAU); x.fill(); }
  x.strokeStyle = 'rgba(20,24,34,.5)'; x.lineWidth = 2; x.strokeRect(64, 98, 192, 212);
  x.fillStyle = '#14161c'; x.textAlign = 'center'; const nm = String(def.name || ''); let fs = 34; do { x.font = `700 ${fs}px "Segoe UI","Selawik",Inter,Arial`; fs -= 2; } while (x.measureText(nm).width > 286 && fs > 14); x.fillText(nm, 160, 356);
  let tt = String(def.title || ''), f2 = 20; do { x.font = `500 ${f2}px "Segoe UI","Selawik",Inter,Arial`; f2 -= 1; } while (x.measureText(tt).width > 290 && f2 > 11); x.fillStyle = '#4b5160'; x.fillText(tt, 160, 386);
  const r = rnd(hash(def.id || '')); x.fillStyle = '#14161c'; for (let i = 0, px = 60; px < 258; i++) { const w = 1 + r() * 4 | 0; if (i % 2) x.fillRect(px, 408, w, 44); px += w + 1; }
  if (stamp) { x.save(); x.translate(160, 230); x.rotate(-.36); x.strokeStyle = x.fillStyle = 'rgba(206,22,22,.94)'; x.lineWidth = 7; x.strokeRect(-142, -40, 284, 80); x.font = '900 57px "Arial Black",Impact,Arial'; x.textAlign = 'center'; x.fillText('REVOKED', 0, 21, 266); x.globalCompositeOperation = 'destination-out'; x.restore(); }
  return c;
}
export function makeBadge(def, photo) {
  const o = new THREE.Group(); o.name = 'badge'; const col = LANY[hash(def.id || '') % LANY.length];
  const T0 = tex(badgeCanvas(def, photo, false)), T1 = tex(badgeCanvas(def, photo, true));
  const m = new THREE.MeshStandardMaterial({ map: T0, roughness: .22, metalness: 0, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: T0, emissiveIntensity: .16 });
  const card = new THREE.Mesh(badgeGeo(), m); card.position.y = -.2; card.castShadow = true; o.add(card);
  const strapM = new THREE.MeshStandardMaterial({ color: col, roughness: .7, side: THREE.DoubleSide, emissive: col, emissiveIntensity: .12 });
  const strap = mergeGeometries([at(new THREE.PlaneGeometry(.026, .34), .035, .115, 0, 0, 0, -.2), at(new THREE.PlaneGeometry(.026, .34), -.035, .115, .002, 0, 0, .2), at(new THREE.PlaneGeometry(.03, .05), 0, -.045, .003)]); const st = new THREE.Mesh(strap, strapM); o.add(st);
  o.userData = { card, strap: st, stamp() { m.map = m.emissiveMap = T1; m.needsUpdate = false; } }; return o;
}
const PW = 192, PH = 212;
const booth = () => { const T = takePhoto; T.rt ||= new THREE.WebGLRenderTarget(PW, PH, { samples: 0 }); T.cam ||= new THREE.PerspectiveCamera(24, PW / PH, .1, 12); T.sc ||= (() => { const s = new THREE.Scene(); s.background = new THREE.Color(.32, .4, .52); const k = new THREE.DirectionalLight(0xffffff, 2.6); k.position.set(1, 1.4, 2.4); const f = new THREE.HemisphereLight(0xffffff, 0x9aa4b8, 2); s.add(k, f, new THREE.DirectionalLight(0xffffff, 0)); return s; })(); return T; };   // the second lamp is dark: with it the portrait of whoever beat you (room/secret_leaders.js) uses the same shaders
/** the photo's own light needs its own shaders: built in the background while they walk in. Built at the last blow, they stopped it for seconds */
export function warmPhoto(G, emp) {
  const root = objOf(emp), R = G.renderer; if (!root || !R?.compile || !R.readRenderTargetPixels) return; const { rt, cam, sc } = booth(), old = R.getRenderTarget(); sc.environment = G.scene.environment;
  R.setRenderTarget(rt); try { R.compile(root, cam, sc); } catch (e) { console.warn('[photo]', e.message); } R.setRenderTarget(old);
  const l = new Set(); root.traverse(o => { for (const m of [].concat(o.material || [])) for (const p of R.properties.get(m).programs?.values() || []) l.add(p); }); return [...l];
}
/** one of them per call: asks it for its uniforms as soon as the driver has it, so the first photo asks nothing any more. false = nothing left */
export function warmNext(list) { const i = list.findIndex(p => { try { return p.isReady(); } catch (e) { return true; } }); if (i < 0) return list.length > 0; const p = list.splice(i, 1)[0]; try { p.getUniforms(); p.getAttributes(); } catch (e) { void e; } return list.length > 0; }
/** an ID photo of the real model: head and shoulders, own little render, read back once */
export function takePhoto(G, emp) {
  const root = objOf(emp), R = G.renderer; if (!root || !R || !R.readRenderTargetPixels) return null;
  const W = PW, H = PH, { rt, cam, sc } = booth();
  const par = root.parent, p0 = root.position.clone(), r0 = root.rotation.clone(), v0 = root.visible; let out = null;
  const old = R.getRenderTarget(), tm = R.toneMapping, sh = R.shadowMap.enabled;
  try {
    sc.add(root); root.position.set(0, 0, 0); root.rotation.set(0, 0, 0); root.visible = true; root.updateMatrixWorld(true);
    const head = jointsOf(emp).head, h = new THREE.Vector3(0, 1.62, 0); if (head) head.getWorldPosition(h);
    cam.position.set(h.x + .12, h.y + .1, h.z + 2.1); cam.lookAt(h.x, h.y + .03, h.z); cam.updateMatrixWorld(); sc.environment = G.scene.environment;
    R.toneMapping = THREE.NoToneMapping; R.shadowMap.enabled = false; R.setRenderTarget(rt); R.clear(); R.render(sc, cam);
    const px = takePhoto.px || (takePhoto.px = new Uint8Array(W * H * 4)); R.readRenderTargetPixels(rt, 0, 0, W, H, px);
    const [c, x] = canvas(W, H), im = x.createImageData(W, H); for (let y = 0; y < H; y++) for (let i = 0; i < W; i++) { const a = ((H - 1 - y) * W + i) * 4, b = (y * W + i) * 4; for (let q = 0; q < 3; q++) im.data[b + q] = 255 * Math.pow(px[a + q] / 255, .4545); im.data[b + 3] = 255; }
    x.putImageData(im, 0, 0); out = c;
  } catch (e) { console.warn('[photo]', e.message); }
  R.setRenderTarget(old); R.toneMapping = tm; R.shadowMap.enabled = sh; if (par) par.add(root); else sc.remove(root); root.position.copy(p0); root.rotation.copy(r0); root.visible = v0; root.updateMatrixWorld(true);
  return out;
}

// ------------------------------------------------------------------ a window that somebody goes through
export class Shards {
  constructor(n = 520) {
    this.max = n; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-.5, -.4, .012, .55, -.3, .012, .05, .6, .012, -.5, -.4, -.012, .05, .6, -.012, .55, -.3, -.012]), 3)); g.computeVertexNormals();
    const m = this.mesh = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: 0xcfe6ff, metalness: .55, roughness: .06, transparent: true, opacity: .62, side: THREE.DoubleSide, depthWrite: false, emissive: 0x9fc4ff, emissiveIntensity: .22 }), n); m.frustumCulled = false; m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.p = new Float32Array(n * 3); this.v = new Float32Array(n * 3); this.a = new Float32Array(n * 3); this.w = new Float32Array(n * 3); this.s = new Float32Array(n * 2); this.O = new THREE.Object3D();
  }
  /** pane in the plane x = X, centre y,z, size w (z) x h (y), hit at (hy,hz), flying to +x */
  smash(X, cy, cz, w, h, hy, hz, power = 9) {
    this.mesh.count = this.max; for (let i = 0; i < this.max; i++) {
      const j = i * 3, near = i < this.max * .55, a = Math.random() * TAU, q = Math.pow(Math.random(), near ? 1.2 : .5) * (near ? 1.8 : 1); let y = near ? hy + Math.sin(a) * q : cy + (Math.random() - .5) * h, z = near ? hz + Math.cos(a) * q : cz + (Math.random() - .5) * w; y = Math.min(cy + h / 2, Math.max(cy - h / 2, y));
      const dy = y - hy, dz = z - hz, D = Math.hypot(dy, dz) + .3, f = power * Math.exp(-D * .34) * (.35 + Math.random()); this.p[j] = X; this.p[j + 1] = y; this.p[j + 2] = z; this.v[j] = f + .4; this.v[j + 1] = dy / D * f * .55 + Math.random(); this.v[j + 2] = dz / D * f * .55;
      for (let k = 0; k < 3; k++) { this.a[j + k] = k === 1 ? Math.PI / 2 : Math.random() * TAU; this.w[j + k] = (Math.random() - .5) * 13; } this.s[i * 2] = near ? .05 + Math.random() * .22 : .16 + Math.random() * .5; this.s[i * 2 + 1] = .5 + Math.random() * 1.4;
    } this.on = true; this.update(0);
  }
  update(dt) { if (!this.on) return; const { p, v, a, w, s, O } = this; for (let i = 0; i < this.max; i++) { const j = i * 3; v[j + 1] -= 9.8 * dt; for (let k = 0; k < 3; k++) { p[j + k] += v[j + k] * dt; a[j + k] += w[j + k] * dt; } O.position.set(p[j], p[j + 1], p[j + 2]); O.rotation.set(a[j], a[j + 1], a[j + 2]); O.scale.set(s[i * 2], s[i * 2] * s[i * 2 + 1], 1); O.updateMatrix(); this.mesh.setMatrixAt(i, O.matrix); } this.mesh.instanceMatrix.needsUpdate = true; }
}

// ------------------------------------------------------------------ golden parachute
export function makeParachute() {
  const o = new THREE.Group(), N = 16, R = 3.1, seg = [], idx = [], col = [], rows = 9, cg = [new THREE.Color(0xf2b632), new THREE.Color(0xfff0c4)];
  for (let g = 0; g < N; g++) for (let y = 0; y < rows; y++) for (let k = 0; k < 6; k++) {
    const q = [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]][k], u = (g + (k === 0 || k === 3 || k === 5 ? 0 : 1)) / N * TAU, sub = 6; void sub;
    const t = (y + q[1]) / rows, th = t * 1.42; seg.push([u, th]); const c = cg[g % 2]; col.push(c.r, c.g, c.b);
  }
  const pos = []; for (let i = 0; i < seg.length; i++) { const [u, th] = seg[i], puff = 1 - .06 * Math.sin(th * 1.1); pos.push(Math.cos(u) * Math.sin(th) * R * puff, Math.cos(th) * R * .78, Math.sin(u) * Math.sin(th) * R * puff); } void idx;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .42, roughness: .34, side: THREE.DoubleSide, emissive: 0xb06a08, emissiveIntensity: .55 })); o.add(m);
  const L = []; for (let i = 0; i < N; i++) { const u = i / N * TAU, th = 1.42; L.push(Math.cos(u) * Math.sin(th) * R * .95, Math.cos(th) * R * .78, Math.sin(u) * Math.sin(th) * R * .95, 0, -3.5, 0); }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(L, 3)); o.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xffe9b0, transparent: true, opacity: .75 })));
  o.traverse(q => { q.frustumCulled = false; }); return o;
}

// ------------------------------------------------------------------ the tower, seen from outside. One row of windows is the office.
export function makeTower() {
  const o = new THREE.Group(); o.name = 'tower';
  const [c, x] = canvas(256, 288); x.fillStyle = '#0a0d14'; x.fillRect(0, 0, 256, 288); const [e, z] = canvas(256, 288); z.fillStyle = '#000'; z.fillRect(0, 0, 256, 288); const r = rnd(12);
  for (let i = 0; i < 4; i++) { const g = x.createLinearGradient(0, 30, 0, 280); g.addColorStop(0, '#26344e'); g.addColorStop(.5, '#141d2f'); g.addColorStop(1, '#0c121f'); x.fillStyle = g; x.fillRect(i * 64 + 4, 34, 56, 236); x.fillStyle = 'rgba(160,190,255,.07)'; x.fillRect(i * 64 + 6 + r() * 20, 34, 8 + r() * 12, 236); } x.fillStyle = '#1b2130'; x.fillRect(0, 0, 256, 26); x.fillStyle = '#2b3346'; x.fillRect(0, 24, 256, 4); x.fillStyle = '#05070b'; x.fillRect(0, 272, 256, 16);
  const map = tex(c); map.wrapS = map.wrapT = THREE.RepeatWrapping; const rough = map; void rough; void e;
  const mat = new THREE.MeshStandardMaterial({ map, roughness: .16, metalness: .72, emissive: 0x5a78b8, emissiveMap: map, emissiveIntensity: .5 });
  const P = [], quad = (ax, ay, bx, by, f) => { const g = new THREE.BufferGeometry(), v = [f(ax, ay), f(bx, ay), f(bx, by), f(ax, ay), f(bx, by), f(ax, by)], u = [[ax, ay], [bx, ay], [bx, by], [ax, ay], [bx, by], [ax, by]]; g.setAttribute('position', new THREE.Float32BufferAttribute(v.flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u.flatMap(([a, b]) => [a / 8, b / 4.5]), 2)); g.computeVertexNormals(); P.push(g); };
  const E = (a, b) => [19.32, b, -a], So = (a, b) => [a, b, 14.32], lo = -170, hi = 40.5, y0 = -.12, y1 = 9.05;
  quad(-14.32, lo, 14.32, y0, E); quad(-14.32, y1, 14.32, hi, E); quad(-19.32, lo, 19.32, y0, So); quad(-19.32, y1, 19.32, hi, So);
  const body = new THREE.Mesh(mergeGeometries(P), mat); body.frustumCulled = false; o.add(body);
  const T = [], trim = (w, h, d, X, Y, Z) => T.push(at(B(w, h, d), X, Y, Z)); trim(.5, .34, 29.2, 19.45, -.2, 0); trim(.5, .34, 29.2, 19.45, 9.2, 0); trim(39.2, .34, .5, 0, -.2, 14.45); trim(39.2, .34, .5, 0, 9.2, 14.45); trim(39.4, 1.4, 29.4, 0, 41, 0); trim(28, 7, 19, 0, 45, 0); trim(.35, 22, .35, 6, 58, 2); trim(.9, 212, .9, 19.32, -64, 14.32); trim(.9, 212, .9, 19.32, -64, -14.32); trim(.9, 212, .9, -19.32, -64, 14.32);
  const tm = new THREE.Mesh(mergeGeometries(T), new THREE.MeshStandardMaterial({ color: 0x151b28, roughness: .35, metalness: .7, emissive: 0x25304a, emissiveIntensity: .4 })); tm.frustumCulled = false; o.add(tm);
  const [sc, sx] = canvas(1024, 192); sx.font = '700 170px "Segoe UI","Selawik",Inter,Arial'; sx.textAlign = 'center'; sx.fillStyle = '#fff'; sx.shadowColor = '#7fb0ff'; sx.shadowBlur = 26; sx.fillText('PANEFUL', 512, 154); const sign = new THREE.Mesh(new THREE.PlaneGeometry(22, 4.1), new THREE.MeshBasicMaterial({ map: tex(sc), transparent: true, color: new THREE.Color(1.5, 1.8, 2.6), depthWrite: false })); sign.position.set(19.9, 37.2, 0); sign.rotation.y = Math.PI / 2; sign.frustumCulled = false; o.add(sign); o.userData.sign = sign;
  const bl = new THREE.Mesh(new THREE.SphereGeometry(.5, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, .25, .2) })); bl.position.set(6, 69, 2); o.add(bl); o.userData.beacon = bl;
  // the rest of the city behind it: windows still lit, everybody else has somewhere to be
  const [w, k] = canvas(128, 256); k.fillStyle = '#04060a'; k.fillRect(0, 0, 128, 256); for (let y = 4; y < 252; y += 8) for (let i = 4; i < 124; i += 8) { const q = r(); if (q < .3) { k.fillStyle = q < .07 ? '#cfe0ff' : q < .2 ? '#ffc978' : '#8a5a2c'; k.globalAlpha = .35 + r() * .65; k.fillRect(i, y, 5, 4); } } k.globalAlpha = 1; const ct = tex(w); ct.wrapS = ct.wrapT = THREE.RepeatWrapping;
  const cg = B(1, 1, 1), n = 230, cm = new THREE.InstancedMesh(cg, new THREE.MeshBasicMaterial({ map: ct, color: 0xb8c4e0 }), n), O = new THREE.Object3D(); for (let i = 0; i < n; i++) { const a = r() * 2.6 + Math.PI - 1.3, D = 90 + r() * 300, hh = 60 + r() * 130 - D * .08; O.position.set(Math.cos(a) * D, -170 + hh / 2, Math.sin(a) * D); O.scale.set(14 + r() * 24, hh + 40, 14 + r() * 24); O.rotation.y = r() * .4; O.updateMatrix(); cm.setMatrixAt(i, O.matrix); } cm.frustumCulled = false; o.add(cm); o.userData.city = cm;
  const sky = new THREE.Mesh(new THREE.SphereGeometry(390, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 d;float h(vec3 p){return fract(sin(dot(p,vec3(12.98,78.23,37.7)))*43758.5);}void main(){float y=d.y;vec3 c=mix(vec3(.16,.085,.075),vec3(.012,.02,.055),smoothstep(-.12,.28,y));c+=vec3(.13,.05,.02)*exp(-abs(y+.06)*14.);vec3 g=floor(d*210.);float s=step(.9986,h(g))*smoothstep(.05,.4,y);c+=s*vec3(.7,.8,1.);gl_FragColor=vec4(c,1.);}' })); sky.renderOrder = -10; sky.frustumCulled = false; o.add(sky); o.userData.sky = sky;
  return o;
}
