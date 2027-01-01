// MODELS + EFFECTS for employee 06, SKIP ADD, VP Marketing (s59). Everything is built once and reused.
import * as THREE from 'three';

export const PAL = { teal: 0x12b5a6, pink: 0xff2e88, sun: 0xffd21f, navy: 0x141a3a, white: 0xf7f4ea, red: 0xe8232a, gold: 0xffc648, ink: 0x15151c };
const cache = new Map();
const once = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
export const mat = (k, color, o = {}) => once('m:' + k, () => new THREE.MeshStandardMaterial({ color, roughness: .55, metalness: 0, ...o }));
const hasDOM = () => typeof document !== 'undefined';

export function canvasTex(w, h, draw) {
  if (!hasDOM()) return null;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'); draw(x, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const HEAVY = '900 italic {}px "Arial Black", Impact, "Helvetica Neue", Arial, sans-serif';
const font = (px, base = HEAVY) => base.replace('{}', px);
function fit(x, text, maxW, px, base) { x.font = font(px, base); while (x.measureText(text).width > maxW && px > 8) { px -= 4; x.font = font(px, base); } return px; }

// ---- extruded words: twelve cut-out layers in one draw call, reads as solid 3D letters from every side
export function wordMesh(text, { h = 1, depth = .22, top = '#ffffff', bottom = '#ffd21f', edge = '#c4005a', side = [.75, .02, .3], glow = 1.6, layers = 12 } = {}) {
  const key = 'w:' + text + top + bottom + edge + h;
  const made = once(key, () => {
    let ratio = Math.max(1, text.length * .72);
    const tex = canvasTex(Math.min(1024, Math.round(160 * ratio)), 200, (x, W, H) => {
      const px = fit(x, text, W - 40, 168); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
      const g = x.createLinearGradient(0, H * .15, 0, H * .9); g.addColorStop(0, top); g.addColorStop(1, bottom);
      x.lineWidth = 22; x.strokeStyle = edge; x.strokeText(text, W / 2, H * .54); x.fillStyle = g; x.fillText(text, W / 2, H * .54);
      ratio = W / H;
    });
    const w = h * ratio, pos = [], uv = [], col = [], idx = [];
    for (let i = 0; i < layers; i++) {
      const z = -depth / 2 + depth * i / (layers - 1), front = i === layers - 1, o = i * 4, c = front ? [1, 1, 1] : side.map(v => v * (.35 + .5 * i / layers));
      pos.push(-w / 2, -h / 2, z, w / 2, -h / 2, z, w / 2, h / 2, z, -w / 2, h / 2, z); uv.push(0, 0, 1, 0, 1, 1, 0, 1);
      for (let k = 0; k < 4; k++) col.push(...c); idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeBoundingSphere();
    const m = new THREE.MeshBasicMaterial({ map: tex, vertexColors: true, alphaTest: .5, side: THREE.DoubleSide, toneMapped: true }); m.color.setScalar(glow);
    return { g, m, w };
  });
  const mesh = new THREE.Mesh(made.g, made.m); mesh.userData.w = made.w; mesh.userData.h = h; return mesh;
}

// ---- starburst (the NEW! sticker)
export function starGeo(r = .3, n = 14, depth = .03) {
  return once('star' + r + n + depth, () => {
    const s = new THREE.Shape();
    for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * Math.PI * 2, q = i % 2 ? r * .78 : r; i ? s.lineTo(Math.cos(a) * q, Math.sin(a) * q) : s.moveTo(q, 0); }
    s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 1 });
    g.translate(0, 0, -depth / 2); const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, (p.getZ(i) < 0 ? -1 : 1) * p.getX(i) / (2 * r) + .5, p.getY(i) / (2 * r) + .5); // readable from behind too
    return g;
  });
}
export function starMat(text, bg = '#ffd21f', fg = '#e8232a') {
  return once('starm' + text + bg, () => {
    const map = canvasTex(256, 256, (x, W, H) => {
      const g = x.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, W * .55); g.addColorStop(0, '#fffbe0'); g.addColorStop(.6, bg); g.addColorStop(1, bg); x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.save(); x.translate(W / 2, H / 2); x.rotate(-.2); x.textAlign = 'center'; x.textBaseline = 'middle'; fit(x, text, W * .74, 96); x.lineWidth = 12; x.lineJoin = 'round'; x.strokeStyle = '#fff'; x.strokeText(text, 0, 4); x.fillStyle = fg; x.fillText(text, 0, 4); x.restore();
    });
    return new THREE.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .55, roughness: .35 });
  });
}

// ---- the megaphone: as long as an arm and a half, carried on the shoulder like a rocket launcher. Points along +Z, grip at the origin.
export function megaphone(gold = false) {
  const g = new THREE.Group(); g.name = 'megaphone';
  const shell = gold ? mat('mgold', PAL.gold, { metalness: .95, roughness: .22 }) : mat('mshell', PAL.white, { roughness: .28 });
  const band = gold ? mat('mgoldb', 0x2a1a05, { metalness: .6, roughness: .3 }) : mat('mband', PAL.pink, { roughness: .3 });
  const dark = mat('mdark', PAL.ink, { roughness: .4, metalness: .4 });
  const horn = once('g:horn', () => { const p = []; for (let i = 0; i <= 18; i++) { const t = i / 18; p.push(new THREE.Vector2(.075 + .33 * Math.pow(t, 2.3), t * .78)); } p.push(new THREE.Vector2(.43, .79), new THREE.Vector2(.43, .815), new THREE.Vector2(.40, .815)); for (let i = 18; i >= 0; i--) { const t = i / 18; p.push(new THREE.Vector2(.06 + .325 * Math.pow(t, 2.3), t * .775 + .012)); } const q = new THREE.LatheGeometry(p, 36); q.rotateX(Math.PI / 2); return q; });
  const add = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; g.add(o); return o; };
  add(horn, shell, 0, .1, .12);
  add(once('g:band1', () => new THREE.TorusGeometry(.17, .022, 10, 36)), band, 0, .1, .62);
  add(once('g:band2', () => new THREE.TorusGeometry(.415, .024, 10, 40)), band, 0, .1, .925);
  add(once('g:body', () => { const q = new THREE.CylinderGeometry(.095, .105, .46, 24); q.rotateX(Math.PI / 2); return q; }), band, 0, .1, -.08);
  add(once('g:cap', () => { const q = new THREE.CylinderGeometry(.115, .09, .12, 24); q.rotateX(Math.PI / 2); return q; }), dark, 0, .1, -.35);
  add(once('g:grip', () => new THREE.CapsuleGeometry(.026, .13, 4, 10)), dark, 0, -.045, 0, .25);
  add(once('g:grip2', () => new THREE.CapsuleGeometry(.022, .1, 4, 10)), dark, 0, -.02, .28, .25);
  // what's glowing deep in the horn: idle = a dim ember, charging = the sun
  const core = add(once('g:core', () => new THREE.SphereGeometry(.09, 16, 12)), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, .7, 1.6), transparent: true, opacity: .9 }), 0, .1, .28);
  core.castShadow = false; g.userData.core = core;
  const st = add(starGeo(.11, 12, .012), starMat('LOUD'), .118, .13, -.06, 0, Math.PI / 2, 0); st.castShadow = false;
  g.userData.muzzle = new THREE.Object3D(); g.userData.muzzle.position.set(0, .1, .95); g.add(g.userData.muzzle);
  return g;
}

// ---- the product. Nobody knows what it does. It ships.
const cracked = (x, cx, cy, s) => { // PANEFUL's mark: a dark window frame with one cracked pane
  x.save(); x.translate(cx, cy); x.fillStyle = '#2b1c10'; x.fillRect(-s, -s, s * 2, s * 2);
  const p = s * .42, gap = s * .07; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([i, j], k) => {
    const g = x.createLinearGradient(0, j * p, 0, j * p + p); g.addColorStop(0, '#dff3ff'); g.addColorStop(1, '#79b9dd'); x.fillStyle = k === 1 ? '#0d1420' : g; const X = i < 0 ? -p * 2 - gap / 2 + gap : gap / 2, Y = j < 0 ? -p * 2 - gap / 2 + gap : gap / 2; x.fillRect(X, Y, p * 2 - gap, p * 2 - gap);
    if (k === 1) { x.strokeStyle = '#eaf7ff'; x.lineWidth = s * .035; const mx = X + p * .8, my = Y + p * .9; for (let a = 0; a < 7; a++) { const t = a / 7 * 6.28 + .3; x.beginPath(); x.moveTo(mx, my); x.lineTo(mx + Math.cos(t) * p * .45, my + Math.sin(t) * p * .3); x.lineTo(mx + Math.cos(t + .2) * p * .95, my + Math.sin(t + .15) * p * .9); x.stroke(); } }
  }); x.restore();
};
function boxTextures(premium) {
  return once('boxtex' + premium, () => {
    const face = canvasTex(512, 640, (x, W, H) => {
      const g = x.createLinearGradient(0, 0, 0, H); if (premium) { g.addColorStop(0, '#1b1508'); g.addColorStop(.6, '#4a3510'); g.addColorStop(1, '#c79a34'); } else { g.addColorStop(0, '#0b2a6b'); g.addColorStop(.55, '#1fa0d8'); g.addColorStop(1, '#dff6ff'); } x.fillStyle = g; x.fillRect(0, 0, W, H);
      for (let i = 0; i < 26; i++) { const cx = (i * 97) % W, cy = H * .28 + (i * 53) % (H * .4), r = 26 + (i * 31) % 50; const q = x.createRadialGradient(cx, cy, 2, cx, cy, r); q.addColorStop(0, premium ? 'rgba(255,220,130,.35)' : 'rgba(255,255,255,.55)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(cx - r, cy - r, r * 2, r * 2); }
      x.fillStyle = premium ? '#d8a93c' : '#f7f4ea'; x.fillRect(0, 0, W, 74); x.fillStyle = premium ? '#1b1508' : '#0b2a6b'; x.font = '900 34px "Arial Black",Arial'; x.textAlign = 'left'; x.fillText(premium ? 'THE SAME ONE, BUT MORE' : 'FINALLY. AGAIN.', 26, 50);
      cracked(x, W / 2, 230, 104);
      x.textAlign = 'center'; x.lineJoin = 'round'; fit(x, 'PANEFUL', W - 50, 104, '900 {}px "Arial Black",Impact,Arial'); x.lineWidth = 16; x.strokeStyle = premium ? '#1b1508' : '#0b2a6b'; x.strokeText('PANEFUL', W / 2, 430); x.fillStyle = '#fff'; x.fillText('PANEFUL', W / 2, 430);
      x.font = '900 118px "Arial Black",Impact,Arial'; x.strokeText('95', W / 2, 540); x.fillStyle = premium ? '#ffd76a' : '#ffd21f'; x.fillText('95', W / 2, 540);
      x.fillStyle = premium ? '#1b1508' : '#0b2a6b'; x.font = '700 24px Arial'; x.fillText('Only 37 disks. Reboot after each.', W / 2, 606);
      x.save(); x.translate(W - 96, 132); x.rotate(.22); x.fillStyle = '#e8232a'; x.beginPath(); for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283, r = i % 2 ? 58 : 76; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.fill(); x.fillStyle = '#fff'; x.font = '900 28px "Arial Black",Arial'; x.fillText(premium ? 'NEWER!' : 'NEW!', 0, 10); x.restore();
    });
    const spine = canvasTex(128, 640, (x, W, H) => { x.fillStyle = premium ? '#2a1f0a' : '#0b2a6b'; x.fillRect(0, 0, W, H); x.translate(W / 2, H / 2); x.rotate(-Math.PI / 2); x.fillStyle = premium ? '#ffd76a' : '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 62px "Arial Black",Arial'; x.fillText('PANEFUL 95', 0, 0); });
    return { face, spine };
  });
}
const flameMat = () => once('flame', () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, k: { value: 1 } },
  vertexShader: 'varying vec2 v;uniform float t;void main(){v=uv;vec3 p=position;float w=1.-uv.y;p.xz*=1.+.18*sin(t*41.+uv.y*17.)*w;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
  fragmentShader: 'varying vec2 v;uniform float t,k;void main(){float n=.6+.4*sin(v.x*38.+t*50.+v.y*9.)*sin(v.y*21.-t*63.);float a=pow(v.y,1.5)*n*k;vec3 c=mix(vec3(1.,.12,.45),vec3(2.6,1.9,.7),pow(v.y,2.2));gl_FragColor=vec4(c*a*2.2,a);}' }));
export function productBox(premium = false) { // 1.5 x 1.9 x .5, flies with its front towards you, thrusters underneath/behind
  const g = new THREE.Group(), T = boxTextures(premium);
  const mk = (k, map) => once('bm' + k + premium, () => new THREE.MeshStandardMaterial({ map, roughness: .16, metalness: .05, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .42 }));
  const face = mk('f', T.face), spine = mk('s', T.spine), cap = mat('boxcap' + premium, premium ? 0x2a1f0a : 0x0b2a6b, { roughness: .2 });
  const b = new THREE.Mesh(once('g:box', () => new THREE.BoxGeometry(1.5, 1.9, .5)), [spine, spine, cap, cap, face, face]); b.castShadow = true; g.add(b);
  const fl = new THREE.Group(); const fg = once('g:flame', () => { const q = new THREE.ConeGeometry(.3, 1.7, 14, 6, true); q.rotateX(-Math.PI / 2); q.translate(0, 0, -.95); return q; });
  for (const [x, y] of [[-.45, -.6], [.45, -.6], [-.45, .6], [.45, .6]]) { const f = new THREE.Mesh(fg, flameMat()); f.position.set(x, y, -.2); fl.add(f); } g.add(fl);
  g.userData = { flames: fl, box: b }; return g;
}

// ---- the billboard he charges behind
export const ADS = [
  ['9 OUT OF 10 EMPLOYEES', 'were let go today.', 'The 10th is behind this sign.', '#0a7d74', '#ffd21f'],
  ['DO NOT LOOK', 'BEHIND THIS BILLBOARD', '(limited time offer)', '#c4005a', '#ffffff'],
  ['TIRED OF MEETINGS?', 'Try another meeting.', 'Now with 15 people', '#1c3faa', '#ffd21f'],
  ['BOSSES HATE HIM', 'One weird trick. Three seconds.', 'You can hear him counting.', '#15151c', '#ff2e88'],
  ['YOUR JOB HERE', '', 'call now, everybody else is', '#e8a500', '#15151c'],
  ['PANEFUL 95', 'It starts.', '(starting may take a while)', '#0b2a6b', '#8fe0ff'],
];
export function billboard(i = 0) {
  const g = new THREE.Group(), ad = ADS[i % ADS.length];
  const map = once('ad' + i % ADS.length, () => canvasTex(1024, 560, (x, W, H) => {
    x.fillStyle = ad[3]; x.fillRect(0, 0, W, H); x.save(); x.globalAlpha = .13; x.fillStyle = '#fff'; x.translate(W * .5, H * .55); for (let k = 0; k < 24; k += 2) { x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, W, k / 24 * 6.283, (k + 1) / 24 * 6.283); x.fill(); } x.restore();
    x.textAlign = 'center'; x.fillStyle = ad[4]; const top = ad[1] ? 200 : 290; fit(x, ad[0], W - 90, 150); x.lineJoin = 'round'; x.lineWidth = 16; x.strokeStyle = 'rgba(0,0,0,.55)'; x.strokeText(ad[0], W / 2, top); x.fillText(ad[0], W / 2, top);
    if (ad[1]) { x.fillStyle = '#fff'; fit(x, ad[1], W - 120, 86, '800 {}px Arial'); x.strokeText(ad[1], W / 2, 330); x.fillText(ad[1], W / 2, 330); }
    x.fillStyle = 'rgba(255,255,255,.92)'; x.font = '600 44px Arial'; x.fillText(ad[2], W / 2, 455); x.lineWidth = 14; x.strokeStyle = '#f7f4ea'; x.strokeRect(12, 12, W - 24, H - 24);
  }));
  const face = once('adm' + i % ADS.length, () => new THREE.MeshStandardMaterial({ map, roughness: .5, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .75 }));
  const steel = mat('steel', 0x596070, { metalness: .8, roughness: .35 }), back = mat('adback', 0x3a3f4c, { roughness: .7 });
  const add = (geo, m, x, y, z, rx = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.x = rx; o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  add(once('g:adb', () => new THREE.BoxGeometry(4.4, 2.4, .12)), [back, back, back, back, face, back], 0, 1.75, 0);
  add(once('g:post', () => new THREE.CylinderGeometry(.06, .06, 3.1, 10)), steel, -1.6, 1.5, -.13); add(once('g:post', 0), steel, 1.6, 1.5, -.13);
  add(once('g:foot', () => new THREE.BoxGeometry(.5, .08, 1.2)), steel, -1.6, .04, -.1); add(once('g:foot', 0), steel, 1.6, .04, -.1);
  const lampM = once('lamp', () => new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.5, 1.6) }));
  for (const x of [-1.3, 0, 1.3]) { add(once('g:arm', () => new THREE.CylinderGeometry(.02, .02, .6, 6)), steel, x, 3.05, .26, Math.PI / 2.4); const l = add(once('g:lamp', () => new THREE.SphereGeometry(.09, 12, 8)), lampM, x, 3.0, .55); l.castShadow = false; }
  return g;
}

// ---- confetti: one pool, one draw call, real tumbling paper
export class Confetti {
  constructor(scene, n = 420) {
    this.n = n; this.i = 0; this.live = 0;
    const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(.085, .13), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .4, metalness: .15, emissive: 0xffffff, emissiveIntensity: .06 }), n);
    m.frustumCulled = false; m.castShadow = false; this.m = m; this.p = Array.from({ length: n }, () => ({ on: 0, x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, a: 0, b: 0, c: 0, va: 0, vb: 0 }));
    const C = [PAL.pink, PAL.sun, PAL.teal, 0x3aa0ff, PAL.white, PAL.red].map(c => new THREE.Color(c)); for (let i = 0; i < n; i++) m.setColorAt(i, C[i % C.length]);
    this.d = new THREE.Object3D(); this.d.position.y = -50; this.d.updateMatrix(); for (let i = 0; i < n; i++) m.setMatrixAt(i, this.d.matrix); m.visible = false; scene.add(m);
  }
  burst(x, y, z, dx = 0, dy = 1, dz = 0, n = 120, speed = 9, spread = .7) {
    const r = Math.random; this.m.visible = true; this.live = 14;
    for (let k = 0; k < n; k++) { const q = this.p[this.i = (this.i + 1) % this.n], s = speed * (.35 + r() * .9); q.on = 6 + r() * 6; q.x = x; q.y = y; q.z = z; q.vx = (dx + (r() - .5) * 2 * spread) * s; q.vy = (dy + (r() - .5) * 2 * spread) * s; q.vz = (dz + (r() - .5) * 2 * spread) * s; q.a = r() * 6; q.b = r() * 6; q.c = r() * 6; q.va = (r() - .5) * 22; q.vb = (r() - .5) * 18; }
  }
  update(dt) {
    if (this.live <= 0) { this.m.visible = false; return; } this.live -= dt; const d = this.d, D = Math.exp(-2.6 * dt);
    for (let i = 0; i < this.n; i++) { const q = this.p[i]; if (q.on <= 0) continue; q.on -= dt;
      if (q.y > .02) { q.vx *= D; q.vz *= D; q.vy = q.vy * D - 3.4 * dt; q.x += (q.vx + Math.sin(q.a) * .5) * dt; q.y += q.vy * dt; q.z += (q.vz + Math.cos(q.b) * .5) * dt; q.a += q.va * dt; q.b += q.vb * dt; } else { q.y = .015 + (i % 9) * .0012; q.a = -Math.PI / 2; q.b = 0; }
      d.position.set(q.x, q.on <= 0 ? -50 : q.y, q.z); d.rotation.set(q.a, q.b, q.c); d.scale.setScalar(Math.min(1, q.on)); d.updateMatrix(); this.m.setMatrixAt(i, d.matrix); }
    this.m.instanceMatrix.needsUpdate = true;
  }
  dispose() { this.m.parent?.remove(this.m); this.m.geometry.dispose(); }
}

// ---- floppy disks that spill out of the box
export class Disks {
  constructor(scene, n = 26) { this.n = n; this.i = 0; this.live = 0; const g = new THREE.BoxGeometry(.3, .025, .3); this.m = new THREE.InstancedMesh(g, mat('disk', 0x20242e, { roughness: .35, metalness: .2 }), n); this.m.castShadow = true; this.m.frustumCulled = false;
    const C = [0x20242e, 0x1c3faa, 0xc4005a, 0x0a7d74, 0xe8a500].map(c => new THREE.Color(c)); this.p = []; this.d = new THREE.Object3D(); this.d.position.y = -50; this.d.updateMatrix(); for (let i = 0; i < n; i++) { this.m.setColorAt(i, C[i % 5]); this.m.setMatrixAt(i, this.d.matrix); this.p.push({ on: 0 }); } this.m.visible = false; scene.add(this.m); }
  burst(x, y, z, n = 26) { const r = Math.random; this.live = 7; this.m.visible = true; for (let k = 0; k < n; k++) { const q = this.p[this.i = (this.i + 1) % this.n], a = r() * 6.28, s = 2 + r() * 6; Object.assign(q, { on: 4 + r() * 2.5, x, y, z, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: 2 + r() * 6, a: r() * 6, b: r() * 6, va: (r() - .5) * 20, vb: (r() - .5) * 20 }); } }
  update(dt) { if (this.live <= 0) { this.m.visible = false; return; } this.live -= dt; const d = this.d; for (let i = 0; i < this.n; i++) { const q = this.p[i]; if (q.on <= 0) continue; q.on -= dt; q.vy -= 16 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.a += q.va * dt; q.b += q.vb * dt; if (q.y < .03) { q.y = .03; if (Math.abs(q.vy) > 2) { q.vy *= -.38; q.va *= .5; q.vb *= .5; } else { q.vy = 0; q.va = q.vb = 0; q.a = 0; } q.vx *= .7; q.vz *= .7; }
      d.position.set(q.x, q.on <= 0 ? -50 : q.y, q.z); d.rotation.set(q.a, q.b, 0); d.scale.setScalar(Math.min(1, q.on * 2)); d.updateMatrix(); this.m.setMatrixAt(i, d.matrix); } this.m.instanceMatrix.needsUpdate = true; }
  dispose() { this.m.parent?.remove(this.m); this.m.geometry.dispose(); }
}

// ---- the stage: a ring of chasing bulbs on the floor + three follow spots from the ceiling that close in while he counts
export function stage() {
  const g = new THREE.Group(), n = 28, bulbs = new THREE.InstancedMesh(once('g:bulb', () => new THREE.SphereGeometry(.07, 8, 6)), new THREE.MeshBasicMaterial({ color: 0xffffff }), n), o = new THREE.Object3D(), c = new THREE.Color();
  for (let i = 0; i < n; i++) { const a = i / n * 6.283; o.position.set(Math.cos(a) * 1.7, .07, Math.sin(a) * 1.7); o.updateMatrix(); bulbs.setMatrixAt(i, o.matrix); bulbs.setColorAt(i, c.setRGB(1, 1, 1)); } bulbs.frustumCulled = false; g.add(bulbs);
  const cone = once('g:spot', () => { const q = new THREE.ConeGeometry(1.15, 9, 28, 1, true); q.translate(0, -4.5, 0); return q; });
  const sm = once('spotm', () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { k: { value: 1 } }, vertexShader: 'varying vec2 v;varying vec3 n,e;void main(){v=uv;vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-p.xyz);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec2 v;varying vec3 n,e;uniform float k;void main(){float f=pow(abs(dot(n,e)),1.6);float a=f*(.05+.3*v.y*v.y)*k;gl_FragColor=vec4(vec3(1.5,1.25,.95)*a,a);}' }));
  const spots = [0, 1, 2].map(i => { const s = new THREE.Mesh(cone, sm); s.userData.a = i / 3 * 6.283; g.add(s); return s; });
  g.userData.set = (k, t) => { // k 0..1 how far the count is
    for (let i = 0; i < n; i++) { const on = ((i + Math.floor(t * 22)) % 4) === 0; c.setRGB(...(on ? [4, 2.6, .8] : [.5, .08, .25])); bulbs.setColorAt(i, c); } bulbs.instanceColor.needsUpdate = true;
    for (const s of spots) { const a = s.userData.a + t * 1.4, R = 4.2 * (1 - k); s.position.set(Math.cos(a) * 4.5, 9, Math.sin(a) * 4.5); const tx = Math.cos(a + 2.4) * R, tz = Math.sin(a + 2.4) * R; o.position.copy(s.position); o.up.set(0, 1, 0); s.rotation.set(Math.atan2(-(tz - s.position.z), 9), 0, Math.atan2(tx - s.position.x, 9)); }
    sm.uniforms.k.value = .5 + k * .9;
  };
  g.visible = false; return g;
}
export const flames = { tick(t, k = 1) { const m = cache.get('m:flame') || cache.get('flame'); if (m) { m.uniforms.t.value = t; m.uniforms.k.value = k; } } };
// everything that will ever be shown, once, so the first launch doesn't hitch
export function warm() { const g = new THREE.Group(); g.add(productBox(false), billboard(0), wordMesh('NEW!', { h: .8 }), megaphone(false), megaphone(true), stage()); return g; }
