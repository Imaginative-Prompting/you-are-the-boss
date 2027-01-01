// EMPLOYEE 7 - TALLY UPTON, Accounts Receivable, 9 years (s60)
// GAG: she counts your swings ('One. Two. Three.') and steps in for exactly one hit; every swing you miss is printed on the paper tape that flies behind her
//      like a hero's scarf: you OWE her, and she collects it all at once ('BALANCE DUE'). Heals by erasing the damage with the back of her giant No. 2 pencil.
// How she plays: the PATIENT one. Never greedy, never out of stamina, exactly one hit per opening. She doesn't watch your blow, she watches the NUMBER:
// she expects as many swings as you did last time, and steps in after the last one. Make the number wrong (one more, or a held one) and she walks into it.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const clamp = (x, a, b) => x < a ? a : x > b ? b : x, lerp = (a, b, k) => a + (b - a) * k, smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const V = () => new THREE.Vector3();
const COUNT = ['One.', 'Two.', 'Three.', 'Four.', 'Five.', 'Six.', 'Seven.'];
const COL = { paper: '#fbf7ea', ink: '#1d2230', red: '#d8242f', led: '#5dffcf', ledDim: '#0d3a33', amber: '#ffb23e', gold: '#ffc84a', yellow: '#f5b32a', eraser: '#ee8f98', wood: '#e8c496' };
const TAPE_LEN = 6, TAPE_W = .3, TAPE_N = 40;

/* ------------------------------------------------------------------ geometry + materials, made once */
let KIT = null;
function kit() {
  if (KIT) return KIT;
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .55, metalness: 0, ...o });
  const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  // pencil lacquer with a foil print on one of six faces
  const lac = cv(1024, 256, (g, w, h) => {
    g.fillStyle = COL.yellow; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) { const y = i * h / 6; const gr = g.createLinearGradient(0, y, 0, y + h / 6); gr.addColorStop(0, 'rgba(120,60,0,.35)'); gr.addColorStop(.12, 'rgba(255,240,190,.35)'); gr.addColorStop(.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(120,60,0,.28)'); g.fillStyle = gr; g.fillRect(0, y, w, h / 6); }
    g.fillStyle = '#17442f'; g.font = '700 30px Georgia,serif'; g.textBaseline = 'middle';
    for (const r of [0, 2, 4]) { g.fillText('PANEFUL  OFFICE  SUPPLY      AUDIT-GRADE      No. 2', 150, r * h / 6 + h / 12 + 1); }
  });
  const K = KIT = {
    std, cv,
    lacquer: new THREE.MeshPhysicalMaterial({ map: lac, roughness: .32, clearcoat: 1, clearcoatRoughness: .12 }),
    wood: std(COL.wood, { roughness: .8 }), lead: new THREE.MeshStandardMaterial({ color: '#23242a', roughness: .25, metalness: .6, emissive: COL.amber, emissiveIntensity: 0 }),
    ferrule: std('#cfd4da', { roughness: .25, metalness: 1 }), green: std('#1f6b4a', { roughness: .3, metalness: .7 }), eraser: std(COL.eraser, { roughness: .95 }),
    beige: std('#d9cfb6', { roughness: .6 }), beigeD: std('#a99f86', { roughness: .7 }), dark: std('#22252b', { roughness: .4 }), strap: std('#5b3420', { roughness: .8 }), brass: std('#c79a4b', { roughness: .3, metalness: 1 }),
    key: std('#f4efe2', { roughness: .5 }), keyG: std('#6d7c86', { roughness: .5 }), keyR: std('#c43b36', { roughness: .5 }), paper: std(COL.paper, { roughness: .9 }),
    visor: new THREE.MeshPhysicalMaterial({ color: '#1fbf6e', emissive: '#0c6b3a', emissiveIntensity: .55, roughness: .12, transparent: true, opacity: .62, side: THREE.DoubleSide, clearcoat: 1 }),
    gold: std('#ffcf5a', { roughness: .28, metalness: 1, emissive: '#7a4a00', emissiveIntensity: .45, side: THREE.DoubleSide }),
  };
  return K;
}
const mesh = (g, m, p, r) => { const o = new THREE.Mesh(g, m); if (p) o.position.set(...p); if (r) o.rotation.set(...r); o.castShadow = true; return o; };

/* a 2.5 m pencil. handle at 0, tip along +Y */
function makePencil() {
  const K = kit(), g = new THREE.Group(), R = .046;
  const body = new THREE.CylinderGeometry(R, R, 1.86, 6, 1, true);
  { const uv = body.attributes.uv; for (let i = 0; i < uv.count; i++) { const u = uv.getX(i), v = uv.getY(i); uv.setXY(i, v, 1 - u); } }
  g.add(mesh(body, K.lacquer, [0, .33, 0]));
  // sharpened end: scalloped wood cone + lead
  g.add(mesh(new THREE.CylinderGeometry(.016, R * .985, .27, 24), K.wood, [0, 1.395, 0]));
  for (let i = 0; i < 6; i++) { const a = (i + .5) * Math.PI / 3; const s = mesh(new THREE.ConeGeometry(R * .5, .11, 12), K.lacquer, [Math.sin(a) * R * .60, 1.30, Math.cos(a) * R * .60]); s.scale.set(1, 1, .34); s.rotation.y = a; g.add(s); }
  const lead = mesh(new THREE.ConeGeometry(.0185, .15, 16), K.lead.clone(), [0, 1.60, 0]); lead.material.userData.solo = 1; g.add(lead);
  // ferrule + eraser
  g.add(mesh(new THREE.CylinderGeometry(R * 1.1, R * 1.1, .15, 24), K.ferrule, [0, -.66, 0]));
  for (const y of [-.605, -.715]) g.add(mesh(new THREE.TorusGeometry(R * 1.1, .007, 8, 24), K.green, [0, y, 0], [Math.PI / 2, 0, 0]));
  g.add(mesh(new THREE.CapsuleGeometry(R * 1.04, .09, 6, 20), K.eraser, [0, -.775, 0]));
  g.userData.lead = lead; g.userData.tip = new THREE.Object3D(); g.userData.tip.position.set(0, 1.66, 0); g.add(g.userData.tip);
  g.userData.butt = new THREE.Object3D(); g.userData.butt.position.set(0, -.86, 0); g.add(g.userData.butt);
  return g;
}

/* seven segment digits, drawn by hand */
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g', E: 'afged', r: 'eg', o: 'cdeg', ' ': '', '=': 'gd' };
function seg7(g, ch, x, y, w, h, on, off) {
  const t = h * .1, m = h / 2, S = { a: [x + t, y, w - 2 * t, t], b: [x + w - t, y + t * .6, t, m - t * 1.1], c: [x + w - t, y + m + t * .5, t, m - t * 1.1], d: [x + t, y + h - t, w - 2 * t, t], e: [x, y + m + t * .5, t, m - t * 1.1], f: [x, y + t * .6, t, m - t * 1.1], g: [x + t, y + m - t / 2, w - 2 * t, t] };
  const L = SEG[ch] ?? ''; for (const k in S) { const lit = L.includes(k); if (!lit && !off) continue; g.fillStyle = lit ? on : off; const [a, b, c, d] = S[k]; g.beginPath(); g.roundRect(a, b, c, d, t * .4); g.fill(); }
}

/* the adding machine she wears like a buckler */
function makeAdder() {
  const K = kit(), g = new THREE.Group();
  g.add(mesh(new RoundedBoxGeometry(.21, .30, .085, 3, .018), K.beige, [0, 0, 0]));
  g.add(mesh(new RoundedBoxGeometry(.19, .085, .06, 3, .012), K.beigeD, [0, .105, .035], [-.35, 0, 0]));
  const c = document.createElement('canvas'); c.width = 256; c.height = 96; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const scr = mesh(new THREE.PlaneGeometry(.165, .058), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), [0, .115, .069], [-.35, 0, 0]); scr.castShadow = false; g.add(scr);
  const kg = new RoundedBoxGeometry(.027, .024, .018, 2, .005); const spots = { key: [], keyG: [], keyR: [] };
  for (let r = 0; r < 5; r++) for (let q = 0; q < 5; q++) spots[q === 4 ? (r === 4 ? 'keyR' : 'keyG') : q === 0 ? 'keyG' : 'key'].push([-.072 + q * .036, .035 - r * .034, .05]);
  const M = new THREE.Matrix4(); for (const k in spots) { const im = new THREE.InstancedMesh(kg, K[k], spots[k].length); spots[k].forEach((p, i) => im.setMatrixAt(i, M.makeTranslation(...p))); g.add(im); }
  // paper roll on top, cheeks, tear bar
  g.add(mesh(new THREE.CylinderGeometry(.058, .058, .17, 24), K.paper, [0, .205, -.012], [0, 0, Math.PI / 2]));
  for (const s of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(.064, .064, .014, 24), K.dark, [s * .096, .205, -.012], [0, 0, Math.PI / 2]));
  g.add(mesh(new THREE.BoxGeometry(.19, .012, .03), K.ferrule, [0, .165, .035]));
  for (const y of [-.09, .05]) g.add(mesh(new THREE.TorusGeometry(.066, .012, 8, 20), K.strap, [0, y, -.075], [Math.PI / 2, 0, 0]));
  const slot = new THREE.Object3D(); slot.position.set(0, .25, .0); g.add(slot);
  let last = '';
  g.userData = { slot, show(txt, color = COL.led) { if (txt + color === last) return; last = txt + color; const x = c.getContext('2d'); x.fillStyle = '#04110f'; x.fillRect(0, 0, 256, 96); const s = String(txt).padStart(5, ' ').slice(-5); x.shadowColor = color; x.shadowBlur = 10; for (let i = 0; i < 5; i++) seg7(x, s[i], 12 + i * 48, 14, 34, 68, color, 'rgba(60,140,120,.12)'); x.shadowBlur = 0; tex.needsUpdate = true; } };
  g.userData.show('0');
  return g;
}

/* green eyeshade, pencil behind the ear, sleeve garters */
function makeVisor() {
  const K = kit(), g = new THREE.Group();
  const s = new THREE.Shape(); s.absarc(0, 0, .185, Math.PI * .04, Math.PI * .96, false); s.absarc(0, .012, .098, Math.PI * .97, Math.PI * .03, true);
  const geo = new THREE.ShapeGeometry(s, 32); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, x * x * 2.1 + Math.max(0, y - .09) * .32); } geo.computeVertexNormals();
  g.add(mesh(geo, K.visor, [0, 0, 0], [Math.PI / 2, 0, 0]));
  const band = mesh(new THREE.TorusGeometry(.104, .011, 10, 40), K.dark, [0, .004, 0], [Math.PI / 2, 0, 0]); band.scale.set(.93, 1.08, 1.6); g.add(band);
  return g;
}

/* ------------------------------------------------------------------ the tape: a ticker tape that remembers what you wasted */
class Tape {
  constructor(G) {
    this.G = G; const n = this.n = TAPE_N; this.p = Array.from({ length: n }, () => V()); this.q = Array.from({ length: n }, () => V()); this.len = .5; this.want = .5; this.k = 0; this.path = null; this.hot = 0; this.t = Math.random() * 9;
    const c = this.c = document.createElement('canvas'); c.width = 2048; c.height = 128; this.x = c.getContext('2d'); this.head = 0; this.shown = 0; this.blank(0, 2048);
    const tex = this.tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping; tex.anisotropy = 8;
    this.mat = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: .22, roughness: .85, side: THREE.DoubleSide });
    const g = this.geo = new THREE.BufferGeometry(); this.pos = new Float32Array(n * 6); this.nor = new Float32Array(n * 6); this.uv = new Float32Array(n * 4);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(this.uv, 2));
    const ix = []; for (let i = 0; i < n - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(ix);
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.fresh = true; G.scene.add(this.mesh);
    this.a = V(); this.b = V(); this.w = V(); this.v = V(); this.o = V(); this.pw = V(); this.w0 = new THREE.Vector3(0, 1, 0);
  }
  blank(x0, w) { const g = this.x; const f = (x, ww) => { g.fillStyle = COL.paper; g.fillRect(x, 0, ww, 128); g.fillStyle = 'rgba(80,120,190,.22)'; g.fillRect(x, 10, ww, 3); g.fillRect(x, 115, ww, 3); }; x0 = ((x0 % 2048) + 2048) % 2048; f(x0, Math.min(w, 2048 - x0)); if (x0 + w > 2048) f(0, x0 + w - 2048); }
  // the newest entry sits at the machine
  print(label, amount, red = true) {
    const g = this.x, w = 300; const at = ((this.head % 2048) + 2048) % 2048; this.blank(at, w);
    for (const off of [0, -2048]) { const x = at + off; g.fillStyle = COL.ink; g.font = '700 26px "Courier New",monospace'; g.textBaseline = 'alphabetic'; g.fillText(label.slice(0, 15).toUpperCase(), x + 12, 38); g.fillStyle = red ? COL.red : COL.ink; g.font = '900 74px "Courier New",monospace'; g.fillText(amount, x + 10, 104); g.fillStyle = 'rgba(30,34,48,.35)'; for (let y = 14; y < 116; y += 12) g.fillRect(x + w - 5, y, 2, 6); }
    this.head += w; this.tex.needsUpdate = true;
  }
  update(dt, anchor, yaw) {
    const n = this.n, p = this.p, q = this.q; this.t += dt; this.len += (this.want - this.len) * Math.min(1, dt * 5); this.shown += (this.head - this.shown) * Math.min(1, dt * 9);
    if (p[0].distanceToSquared(anchor) > 6) this.fresh = true;
    if (this.fresh) { this.fresh = false; for (let i = 0; i < n; i++) { p[i].set(anchor.x - Math.sin(yaw) * i * .02, Math.max(.03, anchor.y - i * .02), anchor.z - Math.cos(yaw) * i * .02); q[i].copy(p[i]); } }
    const seg = this.len / (n - 1), h = Math.min(dt, 1 / 30);
    if (h > 0) {
      for (let i = 1; i < n; i++) { const P = p[i], Q = q[i], s = i / n; const vx = (P.x - Q.x) * .955, vy = (P.y - Q.y) * .93, vz = (P.z - Q.z) * .955; Q.copy(P); const f = Math.sin(this.t * 5.2 - i * .42) * 2.6 * s, u = Math.sin(this.t * 3.1 - i * .3 + 2) * 2.2 * s;
        P.x += vx + (Math.cos(yaw) * f - Math.sin(yaw) * 2.2 * s) * h * h; P.z += vz + (-Math.sin(yaw) * f - Math.cos(yaw) * 2.2 * s) * h * h; P.y += vy + (u - 4.2) * h * h; if (P.y < .035) { P.y = .035; P.x = lerp(P.x, Q.x, .3); P.z = lerp(P.z, Q.z, .3); } }
      if (this.path && this.k > 0) for (let i = 1; i < n; i++) { this.path(i / (n - 1), this.v); p[i].lerp(this.v, this.k); }
      p[0].copy(anchor);
      for (let it = 0; it < 7; it++) for (let i = 1; i < n; i++) { const A = p[i - 1], B = p[i]; let dx = B.x - A.x, dy = B.y - A.y, dz = B.z - A.z; const d = Math.hypot(dx, dy, dz) || 1e-5, e = (d - seg) / d; const a = i === 1 ? 0 : .35, b = 1 - a; A.x += dx * e * a; A.y += dy * e * a; A.z += dz * e * a; B.x -= dx * e * b; B.y -= dy * e * b; B.z -= dz * e * b; }
    }
    // a ribbon that always shows you its broad side, with some twist
    const cam = this.G.camera.position, P = this.pos, N = this.nor, U = this.uv, W = TAPE_W / 2; const { a, b, w, v } = this;
    for (let i = 0; i < n; i++) {
      a.subVectors(p[Math.min(n - 1, i + 1)], p[Math.max(0, i - 1)]); if (a.lengthSq() < 1e-8) a.set(0, -1, 0); a.normalize(); v.subVectors(cam, p[i]).normalize(); w.crossVectors(a, v); if (w.lengthSq() < 1e-6) w.set(0, 1, 0); w.normalize(); { const pw = i ? this.pw : this.w0; if (w.dot(pw) < 0) w.negate(); if (i) w.lerp(pw, .5).normalize(); this.pw.copy(w); if (!i) this.w0.copy(w); }
      const tw = Math.sin(this.t * 2.3 - i * .33) * .75 * (1 - this.k * .8), cw = Math.cos(tw), sw = Math.sin(tw); b.crossVectors(a, w); w.multiplyScalar(cw).addScaledVector(b, sw).normalize(); b.crossVectors(w, a);
      const ww = W * (i < 3 ? .55 + i * .15 : 1), j = i * 6; const x = p[i].x, y = p[i].y, z = p[i].z;
      P[j] = x + w.x * ww; P[j + 1] = y + w.y * ww; P[j + 2] = z + w.z * ww; P[j + 3] = x - w.x * ww; P[j + 4] = y - w.y * ww; P[j + 5] = z - w.z * ww;
      N[j] = N[j + 3] = b.x; N[j + 1] = N[j + 4] = b.y; N[j + 2] = N[j + 5] = b.z;
      const s = (this.shown - (i / (n - 1)) * this.len * (128 / TAPE_W)) / 2048; U[i * 4] = s; U[i * 4 + 1] = 1; U[i * 4 + 2] = s; U[i * 4 + 3] = 0;
    }
    this.geo.attributes.position.needsUpdate = this.geo.attributes.normal.needsUpdate = this.geo.attributes.uv.needsUpdate = true;
    this.mat.emissiveIntensity = .22 + this.hot * .9; this.mat.emissive.setRGB(1, 1 - this.hot * .45, 1 - this.hot * .75);
  }
  dispose() { this.mesh.removeFromParent(); this.geo.dispose(); this.mat.dispose(); this.tex.dispose(); }
}

/* the number over her head: how many she has counted, how many she expects */
class Counter {
  constructor() {
    const c = this.c = document.createElement('canvas'); c.width = 384; c.height = 192; this.tex = new THREE.CanvasTexture(c); this.tex.colorSpace = THREE.SRGBColorSpace;
    this.s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); this.s.renderOrder = 50; this.s.position.set(0, 2.42, 0); this.a = 0; this.pop = 0; this.life = 0; this.key = ''; this.s.visible = false;
  }
  show(txt, { n = 0, of = 0, color = COL.led, life = 1.6 } = {}) {
    this.life = life; const key = txt + '|' + n + '|' + of + color; if (key === this.key && this.a > .3) return; this.key = key; this.pop = 1;
    const g = this.c.getContext('2d'); g.clearRect(0, 0, 384, 192); const w = Math.max(116, txt.length * 74 + 34), x = 192 - w / 2;
    g.fillStyle = 'rgba(4,17,15,.86)'; g.beginPath(); g.roundRect(x, 8, w, 132, 16); g.fill(); g.lineWidth = 5; g.strokeStyle = color; g.stroke();
    g.shadowColor = color; g.shadowBlur = 18; [...txt].forEach((ch, i) => seg7(g, ch, x + 24 + i * 74, 26, 54, 96, color, null)); g.shadowBlur = 0;
    if (of > 0) for (let i = 0; i < Math.max(of, n); i++) { const bw = 30, tot = Math.max(of, n) * 38 - 8, bx = 192 - tot / 2 + i * 38; g.fillStyle = i < n ? (i >= of ? COL.red : color) : 'rgba(4,17,15,.8)'; g.beginPath(); g.roundRect(bx, 154, bw, 24, 6); g.fill(); g.lineWidth = 3; g.strokeStyle = i >= of ? COL.red : color; g.stroke(); }
    this.tex.needsUpdate = true;
  }
  update(dt, cam) { this.life -= dt; if (cam) { const m = this.s.matrixWorld.elements, c = cam.position; this.far = clamp(Math.hypot(m[12] - c.x, m[13] - c.y, m[14] - c.z) / 6.5, 1, 2.1); } this.a += ((this.life > 0 ? 1 : 0) - this.a) * Math.min(1, dt * 14); this.pop = Math.max(0, this.pop - dt * 5); const s = (.8 + this.pop * .35) * (.7 + .3 * this.a) * (this.far || 1); this.s.position.y = 2.34 + .26 * (this.far || 1); /* clear of the small bars over her head */ this.s.visible = this.a > .02; this.s.scale.set(s, s * .5, 1); this.s.material.opacity = this.a; }
}

/* paper slips and gold coins: one pool each, made with her */
class Slips {
  constructor(G, n, geo, mat, o = {}) { this.G = G; this.n = n; this.o = o; this.m = new THREE.InstancedMesh(geo, mat, n); this.m.frustumCulled = false; this.m.castShadow = false; this.a = Array.from({ length: n }, () => ({ l: 0, p: V(), v: V(), r: new THREE.Euler(), w: V(), s: 1 })); this.i = 0; this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.S = V(); this.zero = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < n; i++) this.m.setMatrixAt(i, this.zero); this.live = .4; this.m.visible = true; G.scene.add(this.m); }   // seen for a moment with nothing in it, so that its shader is ready before the first hit
  burst(p, k, o = {}) { const pw = o.power ?? 4; for (let i = 0; i < k; i++) { const a = this.a[this.i++ % this.n], an = Math.random() * 6.283, u = Math.random(); a.l = (o.life ?? 2.6) * (.6 + Math.random() * .7); a.p.set(p.x + (Math.random() - .5) * .5, p.y + (Math.random() - .5) * .5, p.z + (Math.random() - .5) * .5); a.v.set(Math.sin(an) * pw * u + (o.dx || 0), (o.up ?? 3) * (.4 + Math.random()), Math.cos(an) * pw * u + (o.dz || 0)); a.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6); a.w.set((Math.random() - .5) * 16, (Math.random() - .5) * 16, (Math.random() - .5) * 16); a.s = .7 + Math.random() * .7; } this.live = Math.max(this.live, 4.5); this.m.visible = true; }
  update(dt) {
    if (this.live <= 0) { this.m.visible = false; return; } this.live -= dt; const g = this.o.g ?? 5, dr = this.o.drag ?? 2.2, bn = this.o.bounce ?? 0;
    for (let i = 0; i < this.n; i++) { const a = this.a[i]; if (a.l <= 0) { this.m.setMatrixAt(i, this.zero); continue; } a.l -= dt; const d = Math.exp(-dr * dt); a.v.x *= d; a.v.z *= d; a.v.y = a.v.y * d - g * dt; a.p.addScaledVector(a.v, dt); if (a.p.y < .02) { a.p.y = .02; if (bn && a.v.y < -.6) { a.v.y *= -bn; } else { a.v.set(0, 0, 0); a.w.multiplyScalar(.8); a.r.x = Math.PI / 2; a.r.y *= .9; } } a.r.x += a.w.x * dt; a.r.y += a.w.y * dt; a.r.z += a.w.z * dt; const s = a.s * Math.min(1, a.l * 3); this.M.compose(a.p, this.Q.setFromEuler(a.r), this.S.set(s, s, s)); this.m.setMatrixAt(i, this.M); }
    this.m.instanceMatrix.needsUpdate = true;
  }
  dispose() { this.m.removeFromParent(); this.m.dispose(); }
}
function slipMat() { const K = kit(); return K.slip ??= new THREE.MeshStandardMaterial({ roughness: .9, side: THREE.DoubleSide, emissive: '#fff', emissiveIntensity: .18, map: K.cv(128, 64, (g, w, h) => { g.fillStyle = COL.paper; g.fillRect(0, 0, w, h); g.fillStyle = COL.red; g.font = '900 40px "Courier New",monospace'; g.fillText('-30', 24, 46); }) }); }

/* many small parts -> two meshes with vertex colours. Keeps her under 15 draw calls. */
function bake(g) {
  const K = kit(), B = { p: [], m: [] }, C = new THREE.Color(), I = new THREE.Matrix4(); g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), out = [];
  g.traverse(o => { if (!o.isMesh || o.material.map || o.material.transparent || o.material.isMeshBasicMaterial || o.material.userData.solo) return; out.push(o); const add = M => { let q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); q.applyMatrix4(M); for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k); const n = q.attributes.position.count, c = new Float32Array(n * 3); C.copy(o.material.color); for (let i = 0; i < n; i++) { c[i * 3] = C.r; c[i * 3 + 1] = C.g; c[i * 3 + 2] = C.b; } q.setAttribute('color', new THREE.BufferAttribute(c, 3)); B[o.material.metalness > .5 ? 'm' : 'p'].push(q); };
    const W = inv.clone().multiply(o.matrixWorld); if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, I); add(W.clone().multiply(I)); } else add(W); });
  for (const o of out) o.removeFromParent();
  K.bakeP ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55 }); K.bakeM ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .28, metalness: 1 });
  if (B.p.length) g.add(mesh(mergeGeometries(B.p), K.bakeP)); if (B.m.length) g.add(mesh(mergeGeometries(B.m), K.bakeM)); return g;
}

/* everything you see of her that isn't her body. One per employee. */
function makeGear(G, rig) {
  const K = kit(), X = { G, rig };
  X.pencil = bake(makePencil()); rig.gripR.add(X.pencil);
  X.adder = bake(makeAdder()); X.adder.matrixAutoUpdate = true; { const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, -1, 0), new THREE.Vector3(1, 0, 0)); X.adder.quaternion.setFromRotationMatrix(m); } X.adder.position.set(.095, -.14, 0); rig.j.elL.add(X.adder);
  X.visor = bake(makeVisor()); X.visor.position.set(0, .155, .012); X.visor.rotation.x = .1; rig.j.head.add(X.visor);
  const ear = new THREE.Group(); ear.add(mesh(new THREE.CylinderGeometry(.0052, .0052, .13, 6), K.lacquer, [0, 0, 0])); ear.add(mesh(new THREE.ConeGeometry(.0052, .02, 6), K.wood, [0, .075, 0])); ear.position.set(-.088, .10, .03); ear.rotation.set(1.35, 0, .06); rig.j.head.add(ear);
  for (const S of ['L', 'R']) { const t = mesh(new THREE.TorusGeometry(.056, .009, 8, 24), K.std('#7a1620', { roughness: .5 }), [0, -.17, 0], [Math.PI / 2, 0, 0]); rig.j['sh' + S].add(t); }
  X.tape = new Tape(G); X.count = new Counter(); rig.root.add(X.count.s);
  X.slips = new Slips(G, 90, K.slipG ??= new THREE.PlaneGeometry(.17, .085), slipMat(), { g: 3.4, drag: 2.6 });
  X.coins = new Slips(G, 60, K.coinG ??= new THREE.CylinderGeometry(.045, .045, .012, 16), K.gold, { g: 11, drag: .4, bounce: .45 });
  { const t = K.tick ??= K.cv(256, 256, (g) => { g.lineCap = 'round'; g.lineJoin = 'round'; for (const [w, c] of [[44, 'rgba(216,36,47,.35)'], [26, '#ff3a46'], [8, '#ffd9d9']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(44, 140); g.lineTo(100, 200); g.quadraticCurveTo(150, 110, 220, 46); g.stroke(); } });
    X.tick = new THREE.Sprite(K.tickM ??= new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); X.tick.visible = false; X.tick.renderOrder = 49; X.tickT = 0; G.scene.add(X.tick); }
  X.mark = (x, y, z) => { X.tick.position.set(x, y, z); X.tickT = 1; X.tick.material.rotation = (Math.random() - .5) * .5; };
  X.flip = 0; X.flipT = 0; X.glow = 0; X.glowT = 0; X.scrub = 0;
  X.slotP = V(); X.tipP = V(); X.buttP = V(); X.anchor = V();
  X.last = G.rt || 0; X.tape.mesh.onBeforeRender = () => { if (G.state === 'fight' || G.paused || G._stop > 0) return; const d = (G.rt || 0) - X.last; if (d > .03) X.update(Math.min(d, .05)); };
  X.update = (dt, yaw = rig.root.rotation.y) => { X.last = G.rt || 0; let vis = !!rig.root.parent; for (let o = rig.root; o && vis; o = o.parent) vis = o.visible; X.tape.mesh.visible = vis; if (!vis) { X.tick.visible = false; X.tape.fresh = true; }
    X.adder.userData.slot.getWorldPosition(X.slotP); X.tape.update(dt, X.slotP, yaw); X.count.update(dt, G.camera); X.slips.update(dt); X.coins.update(dt);
    X.flip += (X.flipT - X.flip) * Math.min(1, dt * 13); X.pencil.rotation.x = X.flip * Math.PI; X.pencil.position.y = X.flip * .35 + X.scrub; X.glow += (X.glowT - X.glow) * Math.min(1, dt * 16); X.pencil.userData.lead.material.emissiveIntensity = X.glow * 3;
    if (X.tickT > 0) { X.tickT -= dt * 1.5; const k = 1 - X.tickT, s = k < .12 ? lerp(3.4, 1.5, k / .12) : 1.5 + k * .12; X.tick.scale.set(s, s, 1); X.tick.material.opacity = clamp(X.tickT * 2.4, 0, 1); X.tick.visible = X.tickT > 0; }
  };
  const ru = rig.update; rig.update = dt => { ru(dt); try { X.update(dt); } catch (err) { if (!X.bad) { X.bad = 1; console.warn('accountant gear', err); } } };
  X.dispose = () => { X.tick.removeFromParent(); X.tape.dispose(); X.slips.dispose(); X.coins.dispose(); X.count.s.removeFromParent(); };
  rig.gear = X; return X;
}

/* ------------------------------------------------------------------ her two scripts */
let COIN = null; function coinShot(G) { if (G.headless) return null; const K = kit(); COIN ??= new THREE.CylinderGeometry(.13, .13, .03, 20); const m = new THREE.Mesh(COIN, K.gold); const g = new THREE.Group(); m.rotation.x = 1.2; g.add(m); g.geometry = { dispose() { } }; return g; }
// heal: she flips the pencil and rubs the damage out of the books
function* eraseRun(G, e) {
  const a = e.acc, X = e.rig.gear; a.erasing = true; e.stats.heals++; G.bus.emit('heal', { emp: e }); a.say('heal', undefined, .3); e.play('type', 1.25, { windup: .25, active: .8, recover: .2 }); G.sfx?.('acc-erase', { pos: e.pos }); const t0 = G.t; let done = false;
  while (G.t - t0 < 1.25) { const t = G.t - t0; if (X) { X.scrub = t > .3 && t < 1.1 ? Math.sin(t * 34) * .07 : 0; if (t > .35 && t < 1.05 && Math.random() < .3) X.slips.burst(X.slotP, 1, { power: 1.2, up: 1.4, life: .8 }); }
    if (!done && t > .82) { done = true; e.heals--; const h = Math.min(48, e.maxHp - e.hp); e.hp += h; e.tilt *= .5; if (X) { X.tape.print('correction', '+' + Math.round(h), false); X.tape.want = Math.max(X.tape.want, 1.1); } G.fx?.spawn?.('heal', e.pos, { emp: e }); G.sfx?.('emp_heal', { pos: e.pos }); G.bus.emit('healed', { emp: e, hp: h }); } yield; }
  a.erasing = false; if (X) X.scrub = 0;
}
// BALANCE DUE: the whole tape winds up around her, then comes down on you. As long and as hard as what you've missed.
function* collectRun(G, e) {
  const a = e.acc, X = e.rig.gear, W = 1.15, S = .3, R = 2.4 + a.entries * .72, b = G.boss, sum = clamp(20 + a.debt, 30, 140), T = X?.tape; const c = a.collect = { R }; a.show(String(a.debt).slice(0, 3), { color: COL.red, life: 1.7 }); a.say('collect', undefined, .2); e.play('spin', W + S + .85, { windup: W, active: S, recover: .85 }); G.sfx?.('acc-collect', { pos: e.pos }); G.bus.emit('collect', { emp: e, debt: a.debt, r: R });
  const P = e.pos, t0 = G.t; let y0 = e.yaw, th = 0;
  if (T) T.path = (s, o) => { const t = G.t - t0; if (t < W) { const k = smooth(t / W), an = y0 + s * 13 + t * 9, r = lerp(.5, 1.15, k) * (1 - .3 * s); o.set(P.x + Math.sin(an) * r, .25 + s * (1.2 + 1.7 * k), P.z + Math.cos(an) * r); } else { const k = clamp((t - W) / S, 0, 1), an = y0 + lerp(2.7, -2.7, smooth(k)) + s * .5 * (1 - k), r = .5 + s * R; o.set(P.x + Math.sin(an) * r, 1.25 - s * .5 + Math.sin(s * 9 + t * 30) * .08, P.z + Math.cos(an) * r); } };
  while (G.t - t0 < W) { if (a.collect !== c) return; const t = G.t - t0; if (T) { T.k = Math.min(1, t * 3); T.want = R; T.hot = Math.min(1, .4 + t); } if (t < W - .25) y0 = Math.atan2(b.pos.x - P.x, b.pos.z - P.z); e.yaw = y0; yield; }
  let hit = false; G.sfx?.('acc-whip', { pos: e.pos });
  while (G.t - t0 < W + S) { if (!hit && G.t - t0 > W + S * .4) { hit = true; const d = Math.hypot(b.pos.x - P.x, b.pos.z - P.z) - (b.radius || 1.3); if (d < R) { G.combat?.hurtBoss?.(sum, { emp: e, move: { id: 'collect', name: 'BALANCE DUE', dmg: sum, type: 'heavy' }, from: P, heavy: true }); G.shake?.(.5, .4); G.hitstop?.(.09); if (X) { X.mark(b.pos.x, 2.3, b.pos.z); X.coins.burst(new THREE.Vector3(b.pos.x, 2, b.pos.z), 40, { power: 5, up: 6, life: 3 }); } G.sfx?.('acc-ching', { pos: b.pos }); } } yield; }
  a.collect = null; a.debt = 0; a.entries = 0; a.led('0'); if (T) { T.want = .5; T.hot = 0; X.slips.burst(P.clone().setY(1.2), 40, { power: 6, up: 3 }); T.len = 1; } G.bus.emit('debt', { emp: e, debt: 0, entries: 0, paid: true });
  const t1 = G.t; while (G.t - t1 < .85) yield;
}

export { makePencil, makeAdder, makeVisor, Tape, Counter, kit, COL, TAPE_LEN, clamp, lerp, smooth };

export default {
  id: 'accountant', order: 7, name: 'TALLY UPTON', title: 'Accounts Receivable', years: 9, dept: 'Finance',
  hp: 100, stamina: 100, heals: 4, forces2: true,
  voice: 'matilda', how: 'dry, precise, unhurried', hows: { count: 'flat, clipped, counting', wrong: 'startled, offended', collect: 'cold, satisfied', writeoff: 'horrified', phase2: 'deadpan' },
  blurb: 'Hits you once. Writes it down. Hits you once.',
  hint: 'She counts your swings and steps in after the last one. Give her one more than last time.',
  colors: { main: '#2f5d50', accent: COL.led },
  look(G, rig) {
    rig.dress({ height: 1.72, build: .28, fem: .85, age: .4, skin: '#9a6242', hair: { style: 'bun', color: '#1d1512' }, brows: '#1d1512', eyes: '#3d2a1c', glasses: { style: 'round', color: '#d2a552' },
      top: { type: 'vest', color: '#24463d', inner: '#f3efe4', pattern: 'pinstripe', sleeves: 'rolled', tie: '#b3262e', bow: true }, bottom: { type: 'trousers', color: '#262c36' }, shoes: { type: 'oxford', color: '#4a2a1a' }, lanyard: '#1f8f63', badge: { name: 'TALLY UPTON', title: 'Accounts Receivable' } });
    if (!G.headless && typeof document !== 'undefined') makeGear(G, rig);
  },
  viewUpdate(G, e, dt) { const X = e.rig.gear; if (!X) return; if (!X.demo) { X.demo = 1; ['Solitaire', 'Minefield', 'Reject', 'Pop-up', 'CD-ROM', 'Update'].forEach((n, i) => X.tape.print(n, '-' + (22 + i * 4))); X.tape.want = 4.2; X.adder.userData.show('168', COL.amber); } X.count.show('2', { n: 2, of: 3 }); },
  skill: { react: .25, dodge: .86, greed: 0, spacing: 4.1, aggression: .5, whiff: .06, learn: .6 },

  /* ---------------------------------------------------------------- how she fights */
  moves: [
    { id: 'poke', type: 'light', range: 2.9, windup: .25, active: .1, recover: .3, dmg: 25, stamina: 15, anim: 'thrust', lunge: 2.2, arc: 1, w: 1 },
    { id: 'tick', type: 'heavy', range: 2.6, windup: .48, active: .14, recover: .42, dmg: 40, stamina: 24, anim: 'heavy', lunge: 1.8, w: .001 },
    { id: 'bottomline', type: 'run', range: 2.5, min: 3.5, windup: .46, active: .16, recover: .46, dmg: 27, stamina: 22, anim: 'thrust', lunge: 6.5, arc: 1, cd: 6, w: .001 },
    { id: 'petty', type: 'special', range: 16, min: 4.5, windup: .42, active: .1, recover: .3, dmg: 7, stamina: 10, anim: 'throw', cd: 6, w: .001,
      fire(G, e, m) { const y = Math.atan2(G.boss.pos.x - e.pos.x, G.boss.pos.z - e.pos.z); for (const o of [-.13, 0, .13]) { const P = { from: { x: e.pos.x + Math.sin(y) * .6, y: 1.35, z: e.pos.z + Math.cos(y) * .6 }, to: { x: G.boss.pos.x + Math.cos(y) * o * 9, y: 1.5, z: G.boss.pos.z - Math.sin(y) * o * 9 }, speed: 19, r: .26, dmg: m.dmg, life: 1.6, emp: e, move: m, side: 'emp', mesh: coinShot(G) };
        if (G.combat?.shootAtBoss) G.combat.shootAtBoss(P); else e.shots.push({ x: P.from.x, y: 1.35, z: P.from.z, vx: P.to.x - P.from.x, vz: P.to.z - P.from.z, s: 19, r: .26, dmg: m.dmg, life: 1.6, m, mesh: P.mesh }); } } },
    { id: 'erase', type: 'special', range: 0, windup: 0, recover: 0, stamina: 0, w: 0, when: () => 0, run: eraseRun },
    { id: 'collect', type: 'special', range: 0, windup: 0, recover: 0, stamina: 30, w: 0, when: () => 0, run: collectRun },
  ],

  start(G, e) {
    const X = e.rig.gear, a = e.acc = { n: 0, tLast: -9, expect: 2, trust: .92, debt: 0, entries: 0, cap: 3, stepping: 0, collect: null, lastDmg: 20, closed: true, idle: 0, said: -9, offs: [], in: 0 };
    const on = (n, f) => { const u = G.bus.on(n, d => { if (G.emp === e && !e.dead) f(d || {}); }); a.offs.push(typeof u === 'function' ? u : () => { }); };
    a.show = (t, o) => X?.count.show(t, o); a.led = (t, c) => X?.adder.userData.show(t, c);
    a.say = (kind, i, gap = 1.1) => { const l = this.lines[kind]; if (!l || G.rt - a.said < gap) return; a.said = G.rt; G.say?.('accountant', l[i ?? Math.floor(G.rng() * l.length)], { emp: e, kind }); };
    // every blow that lands on the floor is one swing. Blows in the same blink are the same swing.
    const swing = dmg => {
      if (G.t - a.tLast < .34) { a.tLast = G.t; a.lastDmg = Math.max(a.lastDmg, dmg || 0); return; } a.lastDmg = dmg || 18; a.n++; a.tLast = G.t; a.closed = false; const over = a.n > a.expect;
      a.show(String(Math.min(a.n, 9)), { n: a.n, of: a.expect, color: over ? COL.red : COL.led, life: 1.5 }); G.bus.emit('count', { emp: e, n: a.n, of: a.expect, over });
      if (over && a.stepping) { a.trust = Math.max(.25, a.trust - .22); a.show('Err', { color: COL.red, life: 1.4 }); if (G.rt - (a.wrongAt ?? -9) > 3) { a.wrongAt = G.rt; a.say('wrong', undefined, .4); } G.sfx?.('acc-error', { pos: e.pos, vol: .8 }); a.stepping = 0; e.tilt = Math.min(1, (e.tilt || 0) + .35); e.rig.mood?.('scared'); }
      else if (a.n <= 6) a.say('count', a.n - 1, .28);
    };
    on('impact', d => swing(d.dmg ?? d.th?.dmg)); on('sweep', d => { if (d.th && !d.th._c60) { d.th._c60 = 1; swing(d.th.dmg); } });
    on('attack', d => { a.att = d.atk; a.n0 = a.n; }); on('attackEnd', d => { if (a.n === a.n0 && (d.t ?? 1) > .4 && d.why !== 'cancel') swing(16); });
    // you missed: it goes on the tape
    on('miss', d => {
      if (a.entries >= 9) return; const v = clamp(Math.round((a.lastDmg || 20) * .62), 8, 26); a.debt += v; a.entries++; if (X) { X.tape.print(d.atk?.name || d.atk?.id || 'miss', '-' + v); X.tape.want = Math.min(TAPE_LEN, .5 + a.entries * .72); X.tape.hot = Math.max(0, (a.entries - 1) / 4); } a.led(String(a.debt), a.entries >= a.cap - 1 ? COL.red : COL.amber);
      a.show(String(Math.min(999, a.debt)), { n: Math.min(a.entries, a.cap), of: a.cap, color: a.entries >= a.cap ? COL.red : COL.amber, life: 1.7 }); G.sfx?.('acc-print', { pos: e.pos, vol: .7 }); G.bus.emit('debt', { emp: e, debt: a.debt, entries: a.entries });
    });
    if (X) { X.tape.want = .6; X.tape.fresh = true; a.led('0'); }
  },
  end(G, e) { for (const f of e.acc?.offs || []) try { f(); } catch { } e.rig.gear?.dispose(); },

  update(G, e, dt) {
    const a = e.acc, b = G.boss, X = e.rig.gear; if (!a || !b) return;
    // the books close when you've stopped swinging: that number is what she expects next time
    if (!a.closed && !b.atk && G.t - a.tLast > .95) { a.closed = true; if (a.n === a.expect) a.trust = Math.min(.95, a.trust + .1); a.expect = clamp(a.n, 1, 7); a.n = 0; a.done = 0; a.stepping = 0; e.rig.mood?.('focus'); }
    if (X) { X.glowT = e.state === 'attack' && e.t < (e.cur?.m.windup || 0) + .1 ? 1 : 0; X.flipT = a.erasing ? 1 : 0; if (!a.collect) X.tape.k = Math.max(0, X.tape.k - dt * 4); }
    a.idle = b.atk ? 0 : a.idle + dt;
  },
  onHurt(G, e, dmg) {
    const a = e.acc, X = e.rig.gear; if (!a) return; a.collect = null; a.erasing = false; a.stepping = 0;
    if (a.entries > 0) { const lost = a.debt; X?.slips.burst(e.root.position.clone().setY(1.2), 12 + a.entries * 8, { power: 5, up: 4 }); if (X) { X.tape.want = .5; X.tape.len = Math.min(X.tape.len, .9); X.tape.hot = 0; X.tape.k = 0; } if (a.entries >= 2) a.say('writeoff', undefined, .5); if (dmg < 20 && a.entries > 1) { a.entries >>= 1; a.debt = Math.round(a.debt / 2); } else { a.debt = 0; a.entries = 0; } a.led(String(a.debt)); G.sfx?.('acc-tear', { pos: e.pos }); if (X) X.tape.want = .5 + a.entries * .72; G.bus.emit('debt', { emp: e, debt: a.debt, entries: a.entries, lost: lost - a.debt }); }
  },
  onHit(G, e, m) { const a = e.acc, X = e.rig.gear; if (X && m.id !== 'petty') X.mark(G.boss.pos.x + (e.pos.x - G.boss.pos.x) * .3, (G.boss.phase === 2 ? 2.6 : 1.9), G.boss.pos.z + (e.pos.z - G.boss.pos.z) * .3); if (G.rng() < .22) a.say('land'); },
  onHeal(G, e) { e.pad.move = 'erase'; return true; },
  onDeath(G, e) { const X = e.rig.gear; if (!X) return; X.count.life = 0; X.tape.want = .4; X.tape.k = 0; X.slips.burst(e.root.position.clone().setY(1.2), 60, { power: 6, up: 5 }); X.coins.burst(e.root.position.clone().setY(1.4), 50, { power: 4, up: 6, life: 4 }); },

  *brain(G, e, AI) {
    const a = e.acc, b = G.boss, sp = 5.0; if (!a) { yield* AI.default(); return; }
    // what everybody sensible does first: get out and heal, or breathe. She never spends what she doesn't have.
    const big = b.state === 'winded' || b.state === 'stagger', opn = AI.opening();
    if (e.hp / e.maxHp < .52 && e.heals > 0) {      // get away first, wait until you've just swung, then open the books
      a.want ??= G.t; if (AI.gap() < 6.5 && !big) { yield* AI.retreat(7.5, { sprint: e.st > 30, max: 1.1 }); if (AI.gap() < 5) return; }
      const quiet = !(G.threats || []).some(t => { const r = t.shape === 'line' || t.shape === 'rect' ? (t.len || 8) : (t.r || t.maxR || 2); return Math.hypot((t.x ?? 0) - e.pos.x, (t.z ?? 0) - e.pos.z) < r + 1.4; });
      if (AI.gap() > 2.6 && ((quiet && ((big && (b.stateT || 0) < .5) || opn > .85 || (!b.atk && AI.gap() > 6.5 && a.idle > .2))) || (G.t - a.want > 8 && AI.gap() > 6) || G.t - a.want > 13)) { a.want = undefined; yield* AI.heal(); return; }
      yield* AI.strafe(.18, undefined, { dist: 8.5 }); return;
    }
    a.want = undefined;
    if (e.st < 48 && !big) { yield* AI.strafe(.3, undefined, { dist: sp + 2 }); return; }
    const reach = 2.2 + a.entries * .72;
    // collect: enough on the tape, and you're busy
    if (a.entries >= a.cap && AI.gap() < 9 && (big || b.state === 'idle' || opn > .5)) { if (AI.gap() > reach - 1.2) yield* AI.approach(Math.max(2, reach - 1.6), { sprint: true, max: 1.2 }); yield* AI.move('collect'); return; }
    // you're wide open: the big one. One.
    if (big || opn > 1.05) { yield* this.once(G, e, AI, big ? 'tick' : 'poke'); return; }
    // the count
    if (!a.closed && a.n >= a.expect && a.n > 0 && a.done !== a.n) {
      if (G.t - a.tLast < .2) { yield* AI.wait(.05); return; }
      a.done = a.n; if (AI.rnd() < a.trust) { a.stepping = 1; a.show('=1', { color: COL.amber, life: .9 }); yield* this.once(G, e, AI, 'poke'); a.stepping = 0; return; }
    }
    if (opn > .3) { yield* this.once(G, e, AI, 'poke'); return; }
    // nothing on the books: small change, or one clean line through the middle
    if (a.idle > 1.5 + AI.rnd() * 1.6) { a.idle = .4; const g = AI.gap(); const r = AI.rnd(); if (g > 4.6 && r < .4 && !(e.cds.petty > G.t)) { yield* AI.move('petty'); return; } if (g > 3.4 && r < .75 && !(e.cds.bottomline > G.t)) { yield* AI.move('bottomline'); yield* this.leave(e, AI); return; } if (r > .9) a.say('taunt', undefined, 5); yield* this.once(G, e, AI, 'poke'); return; }
    yield* AI.strafe(.16 + AI.rnd() * .3, undefined, { dist: b.atk ? sp + .4 : sp });
  },
  // in, exactly one, out
  *once(G, e, AI, id) { if (AI.gap() > 2.3 && !(yield* AI.approach(2.2, { sprint: true, max: 1.1 }))) return; yield* AI.move(id); yield* this.leave(e, AI); },
  *leave(e, AI) { const y = Math.atan2(e.pos.x - e.AI.G.boss.pos.x, e.pos.z - e.AI.G.boss.pos.z) + (AI.rnd() - .5) * 1.4; if (e.st > 58 && AI.rnd() < .5) yield* AI.dodge(Math.sin(y), Math.cos(y)); else yield* AI.retreat(3.8, { max: .8 }); },
  lines: {
    enter: ['Nine years. I kept every receipt.', 'I ran the numbers. You are not in them.', 'You have an outstanding balance.'],
    land: ['One. Thank you.', 'Paid in part.', 'I only budgeted one.'],
    hit: ['Unplanned expense.', 'That is a liability.', 'I will need a form for that.'],
    dodge: ['Not billable.', 'Noted.', 'That goes on your tab.'],
    heal: ['Clerical error.', 'Let me correct that.'],
    taunt: ['Take your time. It accrues.', 'You miss like our forecast.', 'Please keep swinging. It is all deductible.'],
    count: COUNT.slice(0, 6),
    wrong: ['That does not add up.', 'Who authorised that one?', 'That is one too many!'],
    collect: ['Balance due.', 'I would like to settle up.'],
    writeoff: ['My receipts!', 'That was a legal document!'],
    exhausted: ['That was over budget.'],
    lowhp: ['We are operating at a loss.'],
    phase2: ['Paperclips. I approved nine thousand of those.'],
    die: ['Write me off.', 'I did negotiate one thing.'],
    win: ['I ran the numbers. There is one of us left. We are still over budget.'],
  },
};
