// ATTACH (s38): THE grab of phase 2. The wire opens like a clip, lunges, snaps shut. Caught: coiled, clipped to their own
// termination letter, stamped (every press = one more stamp), folded into a paper plane, sent across the hall.
// Missed: "You mentioned an attachment, but nothing is attached. [Send anyway]" -> press again = he really does.
import * as THREE from 'three';
import { LETTER, STAMPS, LINES } from './_attach_text.js';

const HL = typeof document === 'undefined';
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const ease = k => 1 - (1 - k) ** 3, easeIn = k => k * k * k, io = k => k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
const lerp = (a, b, k) => a + (b - a) * k;
const W = 3.1, H = 4.3;                    // the letter, in metres

// ───────────────────────────────────────── a very small origami simulator: flat folds are found once, then only replayed
function makeFold() {
  let polys = [{ p: [[-W / 2, H / 2], [-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, H / 2]].map(([x, y]) => ({ x, y, u: x, v: y })), ops: [] }];
  const lines = [];
  const split = (poly, px, py, dx, dy) => {
    const L = [], R = [], P = poly.p, s = P.map(q => dx * (q.y - py) - dy * (q.x - px));
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length], sa = s[i], sb = s[(i + 1) % P.length];
      if (sa >= -1e-6) L.push(a); if (sa <= 1e-6) R.push(a);
      if ((sa > 1e-6 && sb < -1e-6) || (sa < -1e-6 && sb > 1e-6)) { const t = sa / (sa - sb), m = {}; for (const k of ['x', 'y', 'u', 'v']) m[k] = lerp(a[k], b[k], t); L.push(m); R.push(m); }
    }
    return [L.length > 2 ? L : null, R.length > 2 ? R : null];
  };
  const fold = (px, py, dx, dy, group, flat) => {
    const id = lines.push({ px, py, dx, dy, group }) - 1, out = [];
    for (const q of polys) {
      const [L, R] = split(q, px, py, dx, dy);
      if (R) out.push({ p: R, ops: [...q.ops] });
      if (L) out.push({ p: flat ? L.map(a => { const s = dx * (a.y - py) - dy * (a.x - px); return { x: a.x + 2 * s * dy, y: a.y - 2 * s * dx, u: a.u, v: a.v }; }) : L, ops: [...q.ops, id] });
    }
    polys = out;
  };
  const A = H / 2, r2 = Math.SQRT1_2, sn = Math.sin(Math.PI / 8), cs = Math.cos(Math.PI / 8), kx = .3;
  fold(0, A, r2, -r2, 0, true); fold(0, A, r2, r2, 0, true);           // both corners to the middle
  fold(0, A, sn, -cs, 1, true); fold(0, A, sn, cs, 1, true);           // and once more: the dart
  fold(kx, 0, 0, -1, 2, false); fold(-kx, 0, 0, 1, 2, false);          // wings
  fold(0, 0, 0, -1, 3, false); fold(0, 0, 0, 1, 3, false);             // keel
  // triangles, cut fine enough to flutter
  const src = [], cut = (a, b, c, n, ops, lay) => {
    if (!n) { for (const q of [a, b, c]) src.push({ u: q.u, v: q.v, ops, lay }); return; }
    const m = (p, q) => ({ u: (p.u + q.u) / 2, v: (p.v + q.v) / 2 }), ab = m(a, b), bc = m(b, c), ca = m(c, a);
    cut(a, ab, ca, n - 1, ops, lay); cut(ab, b, bc, n - 1, ops, lay); cut(ca, bc, c, n - 1, ops, lay); cut(ab, bc, ca, n - 1, ops, lay);
  };
  for (const q of polys) { const lay = q.ops.filter(i => lines[i].group < 2).length; for (let i = 1; i < q.p.length - 1; i++) cut(q.p[0], q.p[i], q.p[i + 1], 2, q.ops, lay); }
  const n = src.length, pos = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  src.forEach((q, i) => { uv[i * 2] = q.u / W + .5; uv[i * 2 + 1] = q.v / H + .5; });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const ang = [0, 0, 0, 0];
  const set = (k, t = 0, amp = 0, dent = 0) => {                       // k: 0 flat … 1 corners … 2 dart … 3 plane
    ang[0] = Math.PI * io(clamp(k)); ang[1] = Math.PI * io(clamp(k - 1)); const w = io(clamp(k - 2)); ang[2] = -1.32 * w; ang[3] = 1.42 * w;
    const f = amp * (1 - clamp(k));
    for (let i = 0; i < n; i++) {
      const q = src[i]; let x = q.u, y = q.v, z = f ? Math.sin(q.v * 1.5 - t * 9) * f * (.35 + (.5 - q.v / H)) + Math.cos(q.u * 1.7 + t * 5) * f * .4 : 0;
      if (dent) { const d2 = q.u * q.u * .5 + (q.v - .5) * (q.v - .5) * .4; z -= dent * Math.exp(-d2 * 1.6); }
      for (let o = 0; o < q.ops.length; o++) {
        const l = lines[q.ops[o]], a = ang[l.group]; if (!a) continue;
        const s = l.dx * (y - l.py) - l.dy * (x - l.px), c = Math.cos(a), sn2 = Math.sin(a);           // s = distance left of the line, z = height
        const s1 = s * c - z * sn2, z1 = s * sn2 + z * c; x += -l.dy * (s1 - s); y += l.dx * (s1 - s); z = z1;
      }
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z + q.lay * .012 * clamp(k);
    }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
  };
  set(0); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 6);
  return { geo, set };
}

// ───────────────────────────────────────── the props, built once
let K = null;
function kit() {
  if (K || HL) return K;
  K = {};
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 1420; const c = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const paper = new THREE.MeshStandardMaterial({ map: tex, roughness: .82, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: .3 });
  paper.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n if(!gl_FrontFacing) diffuseColor.rgb = vec3(.86,.87,.84);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n if(!gl_FrontFacing) totalEmissiveRadiance = vec3(.2);'); };
  const fold = makeFold();
  K.letter = new THREE.Mesh(fold.geo, paper); K.letter.castShadow = true; K.letter.frustumCulled = false; K.fold = fold.set;
  const chrome = K.chrome = new THREE.MeshStandardMaterial({ color: 0xdfe6f2, metalness: 1, roughness: .13, emissive: 0x2a3550, emissiveIntensity: .35, envMapIntensity: 1.5 });

  // a paperclip, 1.9 m, bent from one wire
  const P = [[-.34, -.55], [-.34, .62], [-.3, .82], [0, 1], [.3, .82], [.34, .6], [.34, -.72], [.28, -.92], [.05, -1.04], [-.17, -.9], [-.2, -.7], [-.2, .42], [-.14, .6], [.02, .68], [.17, .58], [.2, .42], [.2, -.35]];
  const cg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(([x, y], i) => new THREE.Vector3(x, y, i > 7 ? .07 : -.03)), false, 'catmullrom', .35), 110, .052, 10);
  K.clip = new THREE.Mesh(cg, chrome); K.clip.castShadow = true;

  // the wire that winds round them: one long helix, drawn as far as it has got
  const N = 7, h = new THREE.CatmullRomCurve3(Array.from({ length: N * 16 + 1 }, (_, i) => { const k = i / (N * 16), a = k * N * Math.PI * 2, r = .62 + .1 * Math.sin(k * 9) + (k < .06 ? (.06 - k) * 24 : 0); return new THREE.Vector3(Math.cos(a) * r, k * 2.1 - .05, Math.sin(a) * r); }));
  K.helixG = new THREE.TubeGeometry(h, 340, .085, 9); K.helix = new THREE.Mesh(K.helixG, chrome); K.helix.castShadow = true; K.helixN = K.helixG.index.count;

  // the jaw on the floor: a huge open clip loop, glowing
  const loop = new THREE.CatmullRomCurve3([[-1.1, -4.6], [-1.1, 1], [-.8, 2.1], [0, 2.5], [.8, 2.1], [1.1, 1], [1.1, -3.6], [.8, -4.3], [.1, -4.5], [-.5, -4.1], [-.62, -3.4], [-.62, .6], [0, 1.35], [.62, .6], [.62, -2.6]].map(p => new THREE.Vector3(p[0], 0, p[1])), false, 'catmullrom', .4);
  K.jawM = new THREE.MeshBasicMaterial({ color: 0xffd23c, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false });
  K.jaw = new THREE.Mesh(new THREE.TubeGeometry(loop, 120, .05, 6), K.jawM); K.jaw.renderOrder = 4;

  // the stamp: turned wood, brass collar, a rubber foot full of ink. Its foot looks along +Z, so it can hit a standing page
  const S = K.stamp = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: 0x5a2413, roughness: .28, metalness: .05, emissive: 0x2a0d05, emissiveIntensity: .5 }), brass = new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 1, roughness: .25, emissive: 0x3a2504, emissiveIntensity: .5 });
  const lathe = (pts, m, seg = 28) => { const o = new THREE.Mesh(new THREE.LatheGeometry(pts.slice().reverse().map(p => new THREE.Vector2(...p)), seg), m); o.rotation.x = -Math.PI / 2; o.castShadow = true; S.add(o); return o; };
  lathe([[0, 2.75], [.3, 2.72], [.5, 2.55], [.56, 2.3], [.5, 2.05], [.3, 1.86], [.2, 1.7], [.17, 1.4], [.2, 1.05], [.34, .78], [.5, .7]], wood); lathe([[.5, .72], [.62, .7], [.64, .6], [.52, .54]], brass);
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.15, .42), wood); base.position.z = -.36; base.castShadow = true; S.add(base);
  K.ink = new THREE.MeshStandardMaterial({ color: 0xb01018, roughness: .3, emissive: 0x900810, emissiveIntensity: .9 });
  const foot = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.05, .16), K.ink); foot.position.z = -.08; S.add(foot);

  // loose sheets
  const sm = new THREE.MeshStandardMaterial({ color: 0xf3f1ea, roughness: .9, side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: .22 });
  K.sheets = new THREE.InstancedMesh(new THREE.PlaneGeometry(.42, .58), sm, 90); K.sheets.frustumCulled = false; K.sheets.count = 0; K.sheets.castShadow = false;

  // "You mentioned an attachment"
  const bc = document.createElement('canvas'); bc.width = 900; bc.height = 470; K.bctx = bc.getContext('2d'); K.btex = new THREE.CanvasTexture(bc); K.btex.colorSpace = THREE.SRGBColorSpace;
  K.balloon = new THREE.Sprite(new THREE.SpriteMaterial({ map: K.btex, transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false })); K.balloon.renderOrder = 30; K.balloon.center.set(.2, 0);

  K.draw = e => { drawLetter(c, cv, e); tex.needsUpdate = true; };
  K.inkOn = (i, word) => { drawStamp(c, i, word); tex.needsUpdate = true; };
  K.ballon = (hot, glyph) => { drawBalloon(K.bctx, hot, glyph); K.btex.needsUpdate = true; };
  K.draw(null);
  return K;
}

function drawLetter(c, cv, e) {
  const d = (e && e.def) || {}, w = cv.width, h = cv.height, L = LETTER(d);
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.fillStyle = '#f4f1e6'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${i % 2 ? '120,100,60' : '255,255,255'},.05)`; c.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 26, 1.5); }
  c.fillStyle = '#0a1f66'; c.fillRect(0, 0, w, 104); c.fillStyle = '#fff'; c.font = '700 40px Georgia, serif'; c.textBaseline = 'middle'; c.fillText(L.head, 54, 54);
  c.font = '26px Georgia, serif'; c.textAlign = 'right'; c.fillText(L.form, w - 54, 56); c.textAlign = 'left';
  c.fillStyle = '#15161a'; c.font = '700 84px Georgia, serif'; c.fillText(L.title[0], 54, 196); c.fillText(L.title[1], 54, 286);
  let y = 386; for (const [k, v] of L.rows) { c.font = '26px "Courier New", monospace'; c.fillStyle = '#6b6a63'; c.fillText(k, 54, y); c.font = '700 34px "Courier New", monospace'; c.fillStyle = '#15161a'; c.fillText(String(v).slice(0, 27), 290, y); c.strokeStyle = '#b9b5a5'; c.lineWidth = 2; c.beginPath(); c.moveTo(290, y + 24); c.lineTo(w - 54, y + 24); c.stroke(); y += 62; }
  y += 22; for (const [on, t] of L.boxes) { c.strokeStyle = '#15161a'; c.lineWidth = 4; c.strokeRect(56, y - 17, 34, 34); if (on) { c.lineWidth = 7; c.beginPath(); c.moveTo(60, y - 12); c.lineTo(86, y + 13); c.moveTo(86, y - 12); c.lineTo(60, y + 13); c.stroke(); } c.font = '31px Georgia, serif'; c.fillStyle = '#15161a'; c.fillText(t, 110, y + 1); y += 54; }
  y += 20; c.font = '29px Georgia, serif'; for (const t of L.body) { c.fillText(t, 54, y); y += 43; }
  c.font = 'italic 62px "Snell Roundhand", "Brush Script MT", cursive'; c.fillStyle = '#132a8a'; c.fillText(L.sign, 70, h - 128); c.font = '25px Georgia, serif'; c.fillStyle = '#55534b'; c.fillText(L.under, 54, h - 62);
  for (let x = 640; x < 960;) { const b = 2 + Math.random() * 7; c.fillStyle = '#15161a'; c.fillRect(x, h - 130, b, 76); x += b + 2 + Math.random() * 6; }
}
const SPOT = [[330, 560, -.2], [690, 1010, .14], [610, 330, -.09], [380, 1180, .1], [560, 760, -.32]];
function drawStamp(c, i, word) {
  const [x, y, r] = SPOT[i % SPOT.length], col = word === 'SENT' ? '20,60,190' : '186,14,22';
  c.save(); c.translate(x, y); c.rotate(r); c.globalAlpha = .86; c.font = '900 118px Impact, "Arial Black", sans-serif'; const w = Math.min(760, c.measureText(word).width);
  c.strokeStyle = c.fillStyle = `rgba(${col},1)`; c.lineWidth = 13; c.strokeRect(-w / 2 - 34, -84, w + 68, 168); c.lineWidth = 4; c.strokeRect(-w / 2 - 18, -68, w + 36, 136);
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(word, 0, 8, 760);
  c.globalAlpha = .75; c.fillStyle = '#f4f1e6'; for (let k = 0; k < 260; k++) { const s = 1 + Math.random() * 5; c.fillRect((Math.random() - .5) * (w + 90), (Math.random() - .5) * 190, s, s); }
  c.globalAlpha = .7; c.fillStyle = `rgba(${col},1)`; for (let k = 0; k < 46; k++) { const a = Math.random() * 6.28, q = 90 + Math.random() * 130; c.beginPath(); c.arc(Math.cos(a) * q * 1.7, Math.sin(a) * q * .8, 1 + Math.random() * 7, 0, 7); c.fill(); }
  c.restore();
}
function drawBalloon(c, hot, glyph) {
  c.clearRect(0, 0, 900, 470); c.lineJoin = 'round'; c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.roundRect(18, 18, 868, 350, 34); c.fill();
  c.beginPath(); c.roundRect(8, 8, 868, 350, 34); c.fillStyle = '#ffffcc'; c.fill(); c.strokeStyle = '#111'; c.lineWidth = 5; c.stroke();
  c.beginPath(); c.moveTo(170, 355); c.lineTo(180, 455); c.lineTo(270, 355); c.fill(); c.beginPath(); c.moveTo(170, 358); c.lineTo(180, 455); c.lineTo(270, 358); c.stroke();
  c.fillStyle = '#111'; c.textBaseline = 'middle'; c.font = '700 45px Tahoma, Verdana, sans-serif'; c.fillText('You mentioned an attachment,', 52, 78); c.fillText('but nothing is attached.', 52, 136);
  const bt = (x, w, t, on) => { c.fillStyle = on ? '#0a1f8c' : '#c0c0c0'; c.fillRect(x, 212, w, 96); c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); c.moveTo(x, 308); c.lineTo(x, 212); c.lineTo(x + w, 212); c.stroke(); c.strokeStyle = '#404040'; c.beginPath(); c.moveTo(x, 308); c.lineTo(x + w, 308); c.lineTo(x + w, 212); c.stroke(); c.fillStyle = on ? '#fff' : '#111'; c.font = '700 40px Tahoma, Verdana, sans-serif'; c.textAlign = 'center'; c.fillText(t, x + w / 2, 262); c.textAlign = 'left'; };
  bt(52, 480, 'Send anyway' + (glyph ? '  [' + glyph + ']' : ''), hot); bt(560, 270, 'My mistake', false);
}

// ───────────────────────────────────────── loose paper, a tiny simulation of its own
const M = HL ? null : new THREE.Matrix4(), Q = HL ? null : new THREE.Quaternion(), E = HL ? null : new THREE.Euler(), P3 = HL ? null : new THREE.Vector3(), S3 = HL ? null : new THREE.Vector3();
const bits = [];
function burst(n, x, y, z, pow, up = 1) {
  if (!K) return; if (!K.sheets.parent && G0) G0.scene.add(K.sheets);
  for (let i = 0; i < n; i++) { if (bits.length >= 90) bits.shift(); const a = Math.random() * 6.28, v = pow * (.3 + Math.random()); bits.push({ x, y: y + (Math.random() - .5), z, vx: Math.cos(a) * v, vy: up * (2 + Math.random() * 6), vz: Math.sin(a) * v, r: Math.random() * 6, w: 4 + Math.random() * 9, s: .8 + Math.random() * .7, t: 0, l: 2.6 + Math.random() * 2 }); }
}
let G0 = null, ticking = false;
function tickBits(dt) {
  if (!K || !bits.length) { if (K && K.sheets.count) { K.sheets.count = 0; K.sheets.removeFromParent(); } return; }
  let n = 0;
  for (let i = bits.length - 1; i >= 0; i--) {
    const b = bits[i]; b.t += dt; if (b.t > b.l) { bits.splice(i, 1); continue; }
    if (b.y > .05) { b.vy -= 9 * dt; if (b.vy < -1.5) b.vy = -1.5; const d = Math.exp(-1.6 * dt); b.vx = b.vx * d + Math.sin(b.t * 4 + b.r) * 2.2 * dt; b.vz = b.vz * d + Math.cos(b.t * 3.3 + b.r) * 2.2 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.r += b.w * dt * .45; } else b.y = .04 + (i % 7) * .003;
    const flat = b.y <= .05; E.set(flat ? -Math.PI / 2 : b.r, flat ? 0 : b.r * .7, flat ? b.r : b.r * .3); Q.setFromEuler(E); const s = b.s * Math.min(1, (b.l - b.t) * 3); K.sheets.setMatrixAt(n++, M.compose(P3.set(b.x, b.y, b.z), Q, S3.set(s, s, s)));
  }
  K.sheets.count = n; K.sheets.instanceMatrix.needsUpdate = true;
}

// for src/systems/attach_fx.js: the paper keeps falling after the attack is over, and everything is on the graphics card before it's needed
export const attachFx = { tick: tickBits, warm(G) { G0 = G; const k = kit(); if (!k) return; const g = new THREE.Group(); g.add(k.letter, k.clip, k.helix, k.jaw, k.stamp, k.balloon); try { G.renderer?.compile?.(g, G.camera, G.scene); } catch (e) { void e; } for (const o of [...g.children]) g.remove(o); }, burst };

// ───────────────────────────────────────── the attack
const pressed = (b, any) => { const q = b.queue; if (!q || (!any && (q.act || q.btn) !== 'range')) return null; b.queue = null; return q; };
const own = (G, A) => { const r = G.combat.run; if (r) try { Object.defineProperty(r, 'recovering', { get: () => !!A.recovering, configurable: true }); } catch (e) { void e; } };   // I say when it's an opening
const LEN = 10.5, WID = 2.7;

export default {
  id: 'attach', name: 'SEE ATTACHED', phase: 2, btn: 'range', dir: 'f', cd: 7, move: .35,
  desc: 'The grab. Clips them to their own termination letter, stamps it, sends it.',
  tip: 'HOLD to hold the lunge. Caught: every press = one more stamp, stick = where it gets sent. Missed: press again to "Send anyway".',
  *run(G, b, A) {
    const k = G.headless ? null : kit(); own(G, A); A.winding = true; G0 = G;
    let got = null; const catchIt = e => { got = e; };
    const F = dt => dt || G.dt || 1 / 60;
    if (k) { A.add(k.jaw); k.jawM.opacity = 0; }

    // ── 1. the wire opens. The lane follows his nose until he goes; HOLD keeps him coiled
    A.pose('drawn', .5); A.sfx('attach-windup'); A.sfx('clip-coil', { vol: .5 }); A.track(2.5); b.coil = 1;
    if (Math.random() < .5) A.say(G.pick(LINES.windup));
    const th = A.strike({ shape: 'line', follow: true, len: LEN, w: WID, delay: .86, dur: .2, dmg: 4, kb: 0, unblockable: true, color: 0xffc21c, fx: false, onHit: catchIt, why: 'STOOD IN THE LANE' });
    let t = 0, let_go = false;
    while (G.t < th.hitAt - .1) {
      const dt = F(yield); t += dt;
      if (t > .56 && !let_go) { if (A.holding && t < 1.9) { th.hitAt = G.t + .3; th.endAt = th.hitAt + .2; } else { let_go = true; A._held = Math.max(0, t - .58); if (t > .66) { th.hitAt = G.t + .3; th.endAt = th.hitAt + .2; } G.bus.emit('release', { atk: this, id: this.id, held: A._held }); A.sfx('clip-rise', { vol: .7 }); A.track(1.1); } }
      if (G.t > th.hitAt - .2) A.track(0);
      if (k) { const o = ease(clamp(t / .5)), hot = let_go ? 1 : 0; place(k.jaw, b, 4.9, .12); k.jaw.scale.set((.75 + .35 * o) * (1 + .05 * Math.sin(t * 22) * o), 1, .5 + .5 * o); k.jawM.opacity = .25 + .5 * o + hot * .5; k.jawM.color.setHex(hot ? 0xffffff : 0xffc21c); }
    }

    // ── 2. the lunge, and the clip that snaps shut where he lands (that one is for whoever rolled backwards)
    th.follow = null; A.winding = false; A.wound = true; A.track(0); b.coil = 0; A.pose('bite', .1); A.sfx('attach-lunge'); A.sfx('clip-lunge', { vol: .6 }); A.shake(.35, .25); G.cam?.punch?.(7);
    const yaw = b.yaw, go = clamp(A.dist + 1.1, 5, 8.6); A.lunge(go, .24, { yaw, ease: 'out' });
    const end = { x: clamp(b.pos.x + Math.sin(yaw) * (go + 1.7), -16.5, 16.5), z: clamp(b.pos.z + Math.cos(yaw) * (go + 1.7), -12.5, 12.5) };
    const snap = A.strike({ shape: 'circle', at: end, r: 2.7, delay: .5, dur: .08, dmg: 4, kb: 0, unblockable: true, color: 0xffc21c, fx: false, onHit: catchIt, why: 'ROLLED AWAY' });
    t = 0; const jx = k && k.jaw.position.x, jz = k && k.jaw.position.z;
    while (!got && t < .62) {
      const dt = F(yield); t += dt;
      if (k) { const c = clamp((t - .3) / .2), q = clamp(t / .25); k.jaw.position.set(lerp(jx, end.x, ease(q)), .12 + .7 * easeIn(c), lerp(jz, end.z, ease(q))); k.jaw.scale.set(1.1 * (1 - .55 * easeIn(c)), 1, 1 - .45 * easeIn(c)); k.jawM.opacity = t > .52 ? (.62 - t) * 9 : .9; }
      if (t >= .5 && t - dt < .5) { A.sfx('clip-snap'); A.shake(.3, .2); A.fx('spark', { x: end.x, y: .6, z: end.z }, { n: 14, color: 0xffe28a }); }
    }
    snap.cancel(); if (k) k.jawM.opacity = 0;
    if (got) { yield* caught(G, b, A, k, got); return; }

    // ── 3. nobody in it. The sentence everybody has written once
    A.pose('question', .35); b.trackRate = 1.2; A.track(1.4); A.sfx('attach-none'); if (k) { k.ballon(false, G.input?.glyph?.('range')); A.add(k.balloon); burst(5, end.x, 2.2, end.z, 1.6, .5); }
    let again = null; t = 0;
    while (t < .95 && !again) {
      const dt = F(yield); t += dt; again = t > .08 && pressed(b);
      if (b.queue) A.recovering = true;                         // any other button: that attack, at once
      if (k) balloon(k, b, G, t, 1);
    }
    if (again) {
      if (k) { k.ballon(true, G.input?.glyph?.('range')); } A.sfx('balloon-click'); A.say(G.pick(LINES.again));
      // ── 4. "Send anyway": quicker, turns harder, right into whoever came to collect
      A.pose('drawn', .2); b.coil = .7; A.track(5.5); if (k) A.add(k.jaw);
      const t2 = A.strike({ shape: 'line', follow: true, len: 8.5, w: 2.9, delay: .52, dur: .2, dmg: 4, kb: 0, unblockable: true, color: 0xff7a1c, fx: false, onHit: catchIt, why: 'GREEDY' });
      t = 0; while (G.t < t2.hitAt - .1) { const dt = F(yield); t += dt; if (G.t > t2.hitAt - .22) A.track(0); if (k) { balloon(k, b, G, 1, 1 - clamp(t / .3)); place(k.jaw, b, 4, .12); k.jaw.scale.set(1.1, 1, .85); k.jawM.color.setHex(0xff9a3c); k.jawM.opacity = .5 + .5 * Math.sin(t * 30); } }
      if (k) { k.jawM.opacity = 0; A.remove(k.balloon); }
      t2.follow = null; b.coil = 0; A.pose('bite', .1); A.sfx('attach-lunge', { rate: 1.12 }); A.shake(.35, .25); A.lunge(clamp(A.dist + .8, 4, 7), .22, { yaw: b.yaw });
      t = 0; while (!got && t < .34) t += F(yield);
      if (got) { yield* caught(G, b, A, k, got); return; }
      A.pose('slump', .35); A.track(.6); A.recovering = true; yield 1.35; return;
    }
    A.recovering = true; A.track(.8); t = 0; while (t < .35) { t += F(yield); if (k) balloon(k, b, G, 1, 1 - clamp(t / .25)); }
  },
};

function place(o, b, ahead, y) { o.position.set(b.pos.x + Math.sin(b.yaw) * ahead, y, b.pos.z + Math.cos(b.yaw) * ahead); o.rotation.set(0, b.yaw, 0); }
function balloon(k, b, G, t, a) { const s = a * (t < .16 ? ease(t / .16) * 1.12 : 1) * 4.6; k.balloon.position.set(b.pos.x + Math.sin(b.yaw) * 1.2, 5 + Math.sin(G.t * 3) * .06, b.pos.z + Math.cos(b.yaw) * 1.2); k.balloon.scale.set(Math.max(.001, s), Math.max(.001, s * .522), 1); }

function* caught(G, b, A, k, e) {
  const F = dt => dt || G.dt || 1 / 60, yaw = b.yaw, sx = Math.sin(yaw), sz = Math.cos(yaw), dead = () => e.dead || e.hp <= 0;
  if (dead()) return;
  const cx = clamp(e.pos.x, -14.5, 14.5), cz = clamp(e.pos.z, -10.5, 10.5), x0 = e.pos.x, z0 = e.pos.z, LY = 3.55;
  let feet = 0, press = 0, stamps = 0, t = 0; b.queue = null; A.recovering = false;
  e.grab?.(true, { time: 9 }); e.grabbed = true; e.grabbedBy = b; e.yaw = yaw + Math.PI; e.inv = 0; G.bus.emit('grab', { emp: e, atk: A.def });
  const hold = (x, y, z) => { e.pos.x = x; e.pos.y = feet = y; e.pos.z = z; if (e.vel) { e.vel.x = e.vel.z = 0; } };
  const free = () => { e.grabbed = false; e.grabbedBy = null; e.pos.y = 0; if (e.root) { e.root.rotation.x = e.root.rotation.z = 0; e.root.scale.set(1, 1, 1); } if (!dead()) e.grab?.(false); };
  const hurt = (n, o = {}) => { const g = e.grab; G.combat.hurtEmp(n, { atk: A.def, ignoreInv: true, kb: 0, light: true, th: { x: b.pos.x, z: b.pos.z }, ...o }); void g; };
  // the blow that finishes them can be a stamp: the scene that follows must find them on the floor and the air empty (but for paper)
  const who = e, off = G.bus.on('empDead', () => { if (k) { const p = who.pos; burst(44, p.x, Math.max(1.4, p.y + 1), p.z, 6); for (const o of [k.letter, k.clip, k.stamp, k.helix]) A.remove(o); } b.rig?.coilAt?.(null); if (e) free(); });
  G.slow?.(.35, .16); G.cam?.frame?.({ dist: -1.8, height: -2.4, side: 3.4, yaw: .42, lookY: 1.7, fov: -4 }, 3.1, { in: .35, out: .5 });
  A.sfx('attach-catch'); A.sfx('clip-coil'); A.say(G.pick(LINES.caught)); const wrapB = !!(k && b.rig?.coilAt); if (wrapB) b.rig.coilAt({ x: cx, y: .9, z: cz }, .95, 3.2, .3); else A.pose('clasp', .2);
  try {
    // the wire winds round them, up they go
    if (k) { if (!wrapB) A.add(k.helix); k.helix.scale.set(1, 1, 1); }
    while (t < .38) { const dt = F(yield), q = clamp((t += dt) / .38); hold(lerp(x0, cx, q), ease(q) * 1.3, lerp(z0, cz, q)); if (k) { k.helixG.setDrawRange(0, Math.floor(k.helixN * ease(q) / 3) * 3); k.helix.position.set(e.pos.x, feet, e.pos.z); k.helix.rotation.y = -t * 16; } }
    // the letter comes down like a guillotine, the clip bites
    if (k) { k.draw(e); k.fold(0, 0, .3); A.add(k.letter); A.add(k.clip); k.clip.scale.setScalar(1.25); k.letter.rotation.set(0, yaw + Math.PI, 0); }
    A.sfx('attach-paper'); if (wrapB) b.rig.coilAt(null); A.pose('raise', .4); A.lunge(-3.4, .5, { yaw, ease: 'out' });
    const LX = cx + sx * .34, LZ = cz + sz * .34;
    t = 0; while (t < .5) {
      const dt = F(yield), q = clamp((t += dt) / .3), c = clamp((t - .24) / .16); hold(cx, lerp(1.3, LY - .95, io(clamp(t / .42))), cz);
      if (k) { k.letter.position.set(LX, lerp(11, LY, easeIn(q)) , LZ); k.fold(0, t, .34 * (1 - clamp((t - .28) / .2)) + .02); k.clip.position.set(cx - sx * .3, lerp(11, LY + 1.45, easeIn(c)), cz - sz * .3); k.clip.rotation.set(0, yaw + Math.PI, 0); k.helix.position.set(cx, feet, cz); k.helix.scale.set(1 - .7 * c, 1, 1 - .7 * c); if (c >= 1) k.helix.visible = false; }
      if (c >= 1 && t - dt < .4) { A.sfx('clip-snap'); A.shake(.35, .2); G.hitstop?.(.05); A.fx('spark', { x: cx, y: LY + .8, z: cz }, { n: 18, color: 0xffffff }); }
      if (pressed(b, true)) press++;
    }
    if (k) { A.remove(k.helix); k.helix.visible = true; A.add(k.stamp); }
    // stamp. Two for free, every press buys one more, five fit on the page
    while (stamps < 2 || (press > 0 && stamps < 5)) {
      const word = stamps >= 4 ? 'SENT' : STAMPS[(stamps + (G.run?.dead?.length || 0)) % 4]; if (stamps >= 2) press--;
      const fast = Math.max(.6, 1 - stamps * .12), up = .27 * fast, ox = (stamps % 2 ? .42 : -.42), oy = [.25, -.55, .5, -.8, 0][stamps];
      const rx = Math.cos(yaw), rz = -Math.sin(yaw); let dent = 0, done = false; t = 0;
      while (t < up + .34 * fast) {
        const dt = F(yield); t += dt; if (pressed(b, true)) press = Math.min(3, press + 1);
        const q = clamp(t / up), out = clamp((t - up - .1) / (.24 * fast)), d = t < up ? lerp(5.2, .12, q < .55 ? .12 * ease(q / .55) : .12 + .88 * easeIn((q - .55) / .45)) : lerp(.12, 4.6, easeIn(out));
        if (t >= up && !done) { done = true; dent = .55; stamps++; hurt(5 + (stamps > 2 ? 1 : 0)); if (k) k.inkOn(stamps - 1, word); A.sfx('attach-stamp', { rate: 1 + stamps * .04 }); G.hitstop?.(.07 + stamps * .012); A.shake(.45 + stamps * .08, .3); G.cam?.punch?.(-5); A.fx('dust', { x: cx, y: LY, z: cz }, { n: 10, color: 0xc01018 }); G.input?.rumble?.(.9, .5, 140); if (k) burst(3, cx - sx * .6, LY, cz - sz * .6, 3, .6); if (dead()) break; }
        dent *= Math.exp(-dt * 7);
        if (k) { const side = (1 - q) * (stamps % 2 ? 2.2 : -2.2) * (t < up ? 1 : 0); k.stamp.position.set(cx - sx * (.3 + d) + rx * (ox + side), LY + oy + d * .42, cz - sz * (.3 + d) + rz * (ox + side)); k.stamp.rotation.set(0, 0, 0); k.stamp.rotation.order = 'YXZ'; k.stamp.rotation.y = yaw; k.stamp.rotation.x = d * .11; k.stamp.rotation.z = Math.sin(stamps * 2.3) * .2; k.fold(0, G.t, .05, dent); k.letter.position.set(LX + sx * dent * .5, LY, LZ + sz * dent * .5); k.letter.rotation.x = -dent * .12; }
        hold(cx + sx * dent * .5, LY - .95, cz + sz * dent * .5); if (e.root && k) { e.root.scale.set(1 + dent * .5, 1 + dent * .12, 1 - dent * 1.35); }
      }
      if (dead()) break;
    }
    if (k) A.remove(k.stamp); if (e.root) e.root.scale.set(1, 1, 1);
    if (dead()) { if (k) { A.remove(k.letter); A.remove(k.clip); burst(40, cx, LY, cz, 6); } A.sfx('attach-crash'); return; }
    // fold: the letter lies down in the air and becomes a paper plane, with them still on it
    A.sfx('attach-fold'); A.pose('whipR', .4); t = 0; const w = b.wish(), dir = w.l > .3 ? Math.atan2(w.x, w.z) : yaw; let yw = yaw + Math.PI, turn = Math.atan2(Math.sin(dir - yaw), Math.cos(dir - yaw));
    const plane = (px, py, pz, dy, pitch, roll) => { if (!k) return; k.letter.position.set(px, py, pz); k.letter.rotation.order = 'YXZ'; k.letter.rotation.set(-Math.PI / 2 + pitch, dy + Math.PI, 0); k.letter.rotateY(roll); k.clip.position.set(px + Math.sin(dy) * .9, py + .5, pz + Math.cos(dy) * .9); k.clip.rotation.order = 'YXZ'; k.clip.rotation.set(-Math.PI / 2 + pitch, dy + Math.PI, 0); };
    while (t < .58) {
      const dt = F(yield), q = clamp((t += dt) / .58), f = io(clamp(q * 1.25)); 
      if (k) { k.fold(q * 3, G.t, .02); k.letter.rotation.order = 'YXZ'; k.letter.position.set(lerp(LX, cx, f), lerp(LY, 3.1, f), lerp(LZ, cz, f)); k.letter.rotation.set(-Math.PI / 2 * f, yaw + Math.PI + turn * f, 0); const cf = lerp(-.3, .9, f); k.clip.position.set(cx + Math.sin(yaw + turn * f) * cf, lerp(LY + 1.45, 3.6, f), cz + Math.cos(yaw + turn * f) * cf); k.clip.rotation.order = 'YXZ'; k.clip.rotation.set(-Math.PI / 2 * f, yaw + Math.PI + turn * f, 0); }
      yw = yaw + turn * f; hold(cx - Math.sin(yw) * .95 * f, lerp(LY - .95, 3.28, f), cz - Math.cos(yw) * .95 * f); if (e.root) { e.root.rotation.order = 'YXZ'; e.root.rotation.x = -1.42 * f; } e.yaw = yw + Math.PI;
    }
    // send
    A.sfx('attach-throw'); A.sfx('clip-whip'); A.say(G.pick(LINES.sent)); A.pose('sweepL', .16); A.shake(.4, .3); G.cam?.punch?.(9);
    const dx = Math.sin(dir), dz = Math.cos(dir), hx = (G.arena?.hx ?? 17) - .9, hz = (G.arena?.hz ?? 13) - .9;
    let far = 13; if (dx) far = Math.min(far, ((dx > 0 ? hx : -hx) - cx) / dx); if (dz) far = Math.min(far, ((dz > 0 ? hz : -hz) - cz) / dz); far = Math.max(1, far); const T = clamp(far / 17, .22, .75);
    t = 0; let trail = 0; while (t < T) {
      const dt = F(yield), q = clamp((t += dt) / T), px = cx + dx * far * q, pz = cz + dz * far * q, py = 3.1 + Math.sin(q * Math.PI) * 1.5 - q * q * 1.9;
      plane(px, py, pz, dir, Math.cos(q * Math.PI) * .3 - q * .45, Math.sin(q * Math.PI * 2) * .5); hold(px - dx * .95, py + .2, pz - dz * .95); e.yaw = dir + Math.PI; if ((trail -= dt) < 0) { trail = .06; burst(1, px, py, pz, .6, .1); }
    }
    // crash
    const ex = cx + dx * far, ez = cz + dz * far; if (k) { A.remove(k.letter); A.remove(k.clip); k.fold(0); burst(48, ex, 1.6, ez, 7, 1); }
    free(); e.pos.x = ex; e.pos.z = ez; A.sfx('attach-crash'); A.shake(.75, .45); G.bus.emit('impact', { x: ex, z: ez, r: 2.6, breaks: true, dmg: 14, atk: A.def });
    A.fx('explosion', { x: ex, y: .6, z: ez }, { r: 2.4, color: 0xfff4d0 }); hurt(14, { light: false, down: true, kb: 5, dir: { x: -dx, z: -dz }, from: { x: ex + dx, z: ez + dz }, why: 'SENT' });
    e = null; A.recovering = true; A.track(1.6); yield .55;
  } finally { off?.(); if (e) free(); b.rig?.coilAt?.(null); if (k) { k.helix.visible = true; k.letter.rotation.set(0, 0, 0); k.clip.rotation.set(0, 0, 0); } }
}
