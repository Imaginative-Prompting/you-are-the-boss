// THE NIGHT GUARD - employee no. 13, always the last one. (owner: s66)
// GAG: He walked everybody else out of the building today. Nobody invited him to the call, so nobody fired him. Forty years of
//      'Good night, sir.' and the boss never once said it back, or asked his name (it's on the badge: DOUG).
// THE QUESTION HE ASKS: can you hit somebody who makes no mistakes?  ANSWER: he is a man of routine. His watch beeps, he does his ROUNDS.
//   Four watchman's stations in the corners, always clockwise. Whatever happens, he clocks in. You know where he'll be before he does.
//   Smash a station and he stands in front of it, lost. Smash all four and he's OFF THE CLOCK: cap off, no more routine, no more mercy.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[(Math.random() * a.length) | 0];
const std = (color, roughness = .6, metalness = 0, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...o });
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; return o; };

// everything rigid inside a group becomes one mesh per material (20 draw calls for the whole man, not 200)
function bake(g, shadow = true) {
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), by = new Map(), gone = [];
  g.traverse(o => { if (!o.isMesh || o.userData.keep) return; for (let p = o; p && p !== g; p = p.parent) if (p.userData.keep) return; gone.push(o);
    let q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); q.applyMatrix4(inv.clone().multiply(o.matrixWorld));
    if (!q.attributes.uv) q.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2));
    for (const n of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(n)) q.deleteAttribute(n);
    (by.get(o.material) || by.set(o.material, []).get(o.material)).push(q); });
  for (const o of gone) o.parent.remove(o);
  for (const [m, l] of by) { const o = new THREE.Mesh(mergeGeometries(l), m); o.castShadow = shadow; g.add(o); }
  return g;
}
const keep = o => { o.userData.keep = true; return o; };

/* ------------------------------------------------------------------ materials */
let M;
function mats() {
  if (M) return M;
  M = {
    navy: std('#10172a', .82),
    navyDark: std('#0a0f1c', .9),
    leather: std('#0c0b0c', .38, .1),
    chrome: std('#c9ced6', .18, 1),
    steel: std('#8d949f', .3, 1),
    black: std('#0b0c0e', .34, .75),
    brass: std('#d9a441', .28, 1),
    grey: std('#6d7075', .5, .3),
    stripe: new THREE.MeshStandardMaterial({ color: '#e9f0f2', emissive: '#cfe9ff', emissiveIntensity: .55, roughness: .3, metalness: .2 }),
    lens: new THREE.MeshBasicMaterial({ color: '#fff6dc', toneMapped: false }),
    led: new THREE.MeshBasicMaterial({ color: '#ff3524', toneMapped: false }),
  };
  return M;
}
function textTex(lines, { w = 512, h = 160, bg = '#dfe8ea', fg = '#0b1020', font = '900 118px Arial Narrow, Arial, sans-serif' } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = font;
  lines.forEach((t, i) => g.fillText(t, w / 2, h * (i + .5) / lines.length + 6, w * .92));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/* ------------------------------------------------------------------ the cap */
function buildCap() {
  const m = mats(), g = new THREE.Group();
  const pts = [[.0, .092], [.06, .094], [.112, .088], [.150, .070], [.152, .060], [.118, .030], [.112, .026], [.113, -.012], [.108, -.014]]
    .map(p => new THREE.Vector2(p[0], p[1]));
  const crown = mesh(new THREE.LatheGeometry(pts.slice().reverse(), 40), m.navy); crown.scale.set(1, 1, 1.12); g.add(crown);
  const band = mesh(new THREE.CylinderGeometry(.1145, .1145, .026, 40, 1, true), m.leather, 0, .008, 0); band.scale.z = 1.12; g.add(band);
  const cord = mesh(new THREE.TorusGeometry(.116, .0036, 8, 40, Math.PI), m.chrome, 0, .0, .002);
  cord.rotation.set(Math.PI / 2, 0, 0); cord.scale.y = 1.12; g.add(cord);
  // peak: a curved, polished visor that keeps the eyes in shadow
  const N = 22, R = 5, pos = [], idx = [];
  for (let r = 0; r <= R; r++) for (let i = 0; i <= N; i++) {
    const a = lerp(-1.18, 1.18, i / N), k = r / R, edge = Math.cos(a / 1.18 * Math.PI / 2);
    const rad = .113 + k * .078 * Math.pow(edge, .55);
    pos.push(Math.sin(a) * rad, -.006 - k * .036 * (.4 + .6 * edge) - Math.abs(Math.sin(a)) * .014, Math.cos(a) * rad * 1.12);
  }
  for (let r = 0; r < R; r++) for (let i = 0; i < N; i++) { const a = r * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); pg.setIndex(idx); pg.computeVertexNormals();
  const peak = mesh(pg, std('#08090b', .14, .35, { side: THREE.DoubleSide })); g.add(peak);
  // cap badge: a shield with the cracked pane
  const sh = new THREE.Shape(); sh.moveTo(0, .032); sh.lineTo(.026, .02); sh.lineTo(.022, -.012); sh.lineTo(0, -.032); sh.lineTo(-.022, -.012); sh.lineTo(-.026, .02); sh.closePath();
  const bg = new THREE.ExtrudeGeometry(sh, { depth: .005, bevelEnabled: true, bevelSize: .002, bevelThickness: .002, bevelSegments: 2 });
  const badge = mesh(bg, m.brass, 0, .052, .142); badge.rotation.x = -.42; g.add(badge);
  return bake(g);
}

/* ------------------------------------------------------------------ the coat: a real, lagging, flaring skirt */
class Coat {
  constructor(parent, { len = .84, r0 = .196, r1 = .335, rings = 9, seg = 56 } = {}) {
    this.parent = parent; this.len = len; this.rings = rings; this.seg = seg; this.r0 = r0; this.r1 = r1;
    const m = mats(), n = (rings + 1) * (seg + 1);
    this.pos = new Float32Array(n * 3); const uv = new Float32Array(n * 2), idx = [];
    for (let k = 0; k <= rings; k++) for (let i = 0; i <= seg; i++) { const o = k * (seg + 1) + i; uv[o * 2] = i / seg; uv[o * 2 + 1] = 1 - k / rings; }
    for (let k = 0; k < rings; k++) for (let i = 0; i < seg; i++) { const a = k * (seg + 1) + i, b = a + 1, c = a + seg + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = this.g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d');
    x.fillStyle = '#10172a'; x.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(${rnd(60, 130) | 0},${rnd(70, 140) | 0},${rnd(100, 170) | 0},.05)`; x.fillRect(rnd(512), rnd(256), 1, rnd(2, 12)); }
    x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(254, 40, 4, 216);
    const e = document.createElement('canvas'); e.width = 512; e.height = 256; const y = e.getContext('2d'); y.fillStyle = '#000'; y.fillRect(0, 0, 512, 256);
    for (const [q, col] of [[x, '#e6edf0'], [y, '#bfe0ff']]) { q.fillStyle = col; q.fillRect(0, 186, 512, 20); q.fillRect(0, 214, 512, 8); }
    const t1 = new THREE.CanvasTexture(c), t2 = new THREE.CanvasTexture(e); t1.colorSpace = t2.colorSpace = THREE.SRGBColorSpace;
    this.mat = new THREE.MeshStandardMaterial({ map: t1, emissiveMap: t2, emissive: '#ffffff', emissiveIntensity: .5, roughness: .78, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.castShadow = true; this.mesh.frustumCulled = false; parent.add(this.mesh);
    this.node = Array.from({ length: rings + 1 }, () => ({ p: V(), v: V(), l: V() })); this.first = true; this.t = Math.random() * 9;
    this.write(0, 0);
  }
  update(dt, legs) {
    dt = Math.min(dt, .033); if (dt <= 0) return; this.t += dt;
    const P = this.parent, up = V(0, 1, 0), rest = V(), d = V(); P.updateWorldMatrix(true, false);
    const s = this.len / this.rings; let speed = 0;
    for (let k = 0; k <= this.rings; k++) {
      const N = this.node[k]; rest.set(0, -k * s, 0); P.localToWorld(rest);
      if (this.first) N.p.copy(rest);
      if (k === 0) { d.copy(rest).sub(N.p); this.vel = d.length() / dt; N.p.copy(rest); N.l.set(0, 0, 0); continue; }
      // hang from the ring above, want to fall straight down, remember where you were
      const prev = this.node[k - 1].p; const down = V(prev.x, prev.y - s, prev.z).lerp(rest, .45);
      const st = lerp(260, 95, k / this.rings);
      N.v.addScaledVector(d.copy(down).sub(N.p), st * dt).multiplyScalar(Math.exp(-9 * dt));
      N.p.addScaledVector(N.v, dt);
      d.copy(N.p).sub(prev); const L = d.length() || 1; N.p.copy(prev).addScaledVector(d, clamp(L, s * .8, s * 1.08) / L);
      if (N.p.y < .04) N.p.y = .04;
      N.l.copy(N.p); P.worldToLocal(N.l); N.l.y += k * s;
    }
    this.first = false; this.write(clamp((this.vel || 0) / 9, 0, 1), legs);
    this.g.attributes.position.needsUpdate = true; this.g.computeVertexNormals();
  }
  write(flare, legs) {
    const { rings, seg, pos } = this; let o = 0; const s = this.len / rings;
    for (let k = 0; k <= rings; k++) {
      const q = k / rings, n = this.node[k].l, r = lerp(this.r0, this.r1 + flare * .14, Math.pow(q, .85));
      for (let i = 0; i <= seg; i++) {
        // open at the front: the coat starts at one lapel and goes round the back to the other
        const a = lerp(.24 + q * (.16 + flare * .34), Math.PI * 2 - .24 - q * (.16 + flare * .34), i / seg), sx = Math.sin(a), cz = Math.cos(a);
        const fold = Math.sin(a * 7 + 1.3) * .016 * q + Math.sin(a * 3 + this.t * 5 + k * .7) * .018 * q * (.3 + flare);
        const fwd = legs ? Math.max(0, cz) * q * Math.max(0, sx > 0 ? legs.l : legs.r) * .34 : 0;
        const back = legs ? Math.max(0, -cz) * q * Math.max(0, sx > 0 ? -legs.l : -legs.r) * .26 : 0;
        pos[o++] = sx * (r + fold) * 1.08 + n.x; pos[o++] = -k * s + n.y; pos[o++] = cz * (r * .82 + fold) + fwd - back + n.z;
      }
    }
  }
}

/* ------------------------------------------------------------------ flashlight: real light, visible cone, glare when it looks at you */
const coneVS = `varying vec3 vP; varying vec3 vN; varying vec3 vV; varying vec3 vW;
void main(){ vP=position; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); vV=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }`;
const coneFS = `varying vec3 vP; varying vec3 vN; varying vec3 vV; varying vec3 vW; uniform float uI,uT,uL; uniform vec3 uC;
float h(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453); }
float n(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
void main(){ float d=clamp(vP.y/uL,0.,1.); float rim=pow(abs(dot(normalize(vN),vV)),1.7);
 float fall=pow(1.-d,1.6)*.9+.55*exp(-d*14.); float dust=.55+.9*n(vW*1.7+vec3(uT*.25,uT*.08,-uT*.2))*n(vW*4.3-uT*.15);
 float a=uI*rim*fall*dust; gl_FragColor=vec4(uC*a,a); }`;
function glowTex() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(255,250,235,1)'); g.addColorStop(.08, 'rgba(255,240,205,.85)'); g.addColorStop(.25, 'rgba(255,226,170,.22)'); g.addColorStop(1, 'rgba(255,220,160,0)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256); x.globalCompositeOperation = 'lighter';
  for (const [w, h] of [[256, 3], [3, 180]]) { const q = x.createLinearGradient(128 - w / 2, 0, 128 + w / 2, 0); x.fillStyle = 'rgba(255,240,210,.35)'; x.fillRect(128 - w / 2, 128 - h / 2, w, h); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
class Torch {
  constructor() {
    const m = mats(), g = this.group = new THREE.Group(); this.on = 1; this.k = 1; this.flash = 0;
    // handle at 0,0,0, light goes out along +Y
    g.add(mesh(new THREE.CylinderGeometry(.019, .019, .27, 20), m.black, 0, .02, 0));
    for (let i = 0; i < 9; i++) g.add(mesh(new THREE.TorusGeometry(.0195, .0018, 6, 20), m.leather, 0, -.09 + i * .021, 0).rotateX(Math.PI / 2));
    g.add(mesh(new THREE.CylinderGeometry(.036, .02, .06, 24), m.black, 0, .185, 0));
    g.add(mesh(new THREE.CylinderGeometry(.038, .036, .035, 24), m.black, 0, .232, 0));
    g.add(mesh(new THREE.TorusGeometry(.036, .004, 8, 24), m.chrome, 0, .25, 0).rotateX(Math.PI / 2));
    this.lens = mesh(new THREE.CircleGeometry(.034, 24), m.lens.clone(), 0, .2505, 0); this.lens.rotation.x = -Math.PI / 2; this.lens.castShadow = false; keep(this.lens); g.add(this.lens);
    const L = this.light = new THREE.SpotLight('#ffe9bd', 0, 30, .36, .55, 1.25); L.position.set(0, .26, 0); L.castShadow = true;
    L.shadow.mapSize.set(1024, 1024); L.shadow.bias = -.0006; L.shadow.normalBias = .03; L.shadow.camera.near = .4; L.shadow.camera.far = 26;
    L.target.position.set(0, 6, 0); g.add(L, L.target);
    this.len = 11; const cg = new THREE.CylinderGeometry(this.len * Math.tan(.33), .034, this.len, 40, 1, true); cg.translate(0, this.len / 2, 0);
    this.cone = new THREE.Mesh(cg, new THREE.ShaderMaterial({ vertexShader: coneVS, fragmentShader: coneFS, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uI: { value: .3 }, uT: { value: 0 }, uL: { value: this.len }, uC: { value: new THREE.Color('#ffe2ad') } } }));
    this.cone.position.y = .25; this.cone.frustumCulled = false; this.cone.renderOrder = 5; keep(this.cone); g.add(this.cone); bake(g, false);
    this.glare = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false })); this.glare.position.y = .27; g.add(this.glare);
  }
  update(dt, G, dark) {
    this.k = lerp(this.k, this.on, 1 - Math.exp(-(this.on ? 26 : 34) * dt)); this.flash = Math.max(0, this.flash - dt * 2.6);
    this.f = (this.f || 0) + 1; this.light.shadow.autoUpdate = false; const ev = G?.emp?.ng?.dark > 0 ? 2 : G?.boss?.phase === 2 ? 3 : 4; if (this.f % ev === 0 || this.f < 3) this.light.shadow.needsUpdate = true;   /* the whole room again from his hand: often only when his torch is all there is */
    const flick = this.on && Math.random() < .004 ? .3 : 1, k = this.k * flick, f = this.flash;
    this.light.intensity = k * (dark ? 130 : 55) * (1 + f * 4); this.cone.material.uniforms.uI.value = k * (dark ? .5 : .2) * (1 + f * 2); this.cone.material.uniforms.uT.value = G.t || 0;
    this.lens.material.color.setRGB(1, .95, .82).multiplyScalar(.04 + k * (3 + f * 9));
    // glare: as strong as the beam points into the camera
    const a = V(), b = V(0, 1, 0); this.group.getWorldPosition(a); b.transformDirection(this.group.matrixWorld);
    const c = V().copy(G.camera ? G.camera.position : a).sub(a), dist = c.length() || 1; c.divideScalar(dist);
    const look = clamp(b.dot(c), 0, 1), s = k * (.35 + Math.pow(look, 6) * (dark ? 3.4 : 2.1) + f * 3.2) * (.28 + dist * .032);
    this.glare.scale.setScalar(Math.max(.001, s)); this.glare.material.opacity = clamp(k * (.4 + look * .6) + f, 0, 1);
  }
}

/* ------------------------------------------------------------------ the trick weapon: baton <-> staff */
class Baton {
  constructor() {
    const m = mats(), g = this.group = new THREE.Group(); this.want = 0; this.k = 0;
    g.add(mesh(new THREE.CylinderGeometry(.0175, .0185, .2, 18), m.leather, 0, 0, 0));
    for (let i = 0; i < 7; i++) g.add(mesh(new THREE.TorusGeometry(.0182, .0016, 6, 18), m.black, 0, -.08 + i * .026, 0).rotateX(Math.PI / 2));
    g.add(mesh(new THREE.SphereGeometry(.022, 16, 12), m.steel, 0, -.108, 0));
    g.add(mesh(new THREE.CylinderGeometry(.02, .02, .022, 18), m.chrome, 0, .108, 0));
    this.seg = [.0145, .012, .0098].map((r, i) => { const s = new THREE.Group(); s.add(mesh(new THREE.CylinderGeometry(r * .97, r, 1, 16), i % 2 ? m.chrome : m.steel, 0, .5, 0), mesh(new THREE.CylinderGeometry(r * 1.16, r * 1.16, .02, 16), m.chrome, 0, .99, 0)); g.add(s); return s; });
    for (const q of this.seg) { bake(q); keep(q); }
    this.tip = keep(new THREE.Group()); this.tip.add(mesh(new THREE.SphereGeometry(.021, 18, 14), m.chrome)); g.add(this.tip);
    this.tail = new THREE.Group(); this.tail.add(mesh(new THREE.CylinderGeometry(.012, .012, 1, 14), m.steel, 0, -.5, 0), mesh(new THREE.SphereGeometry(.019, 14, 12), m.chrome, 0, -1, 0)); keep(bake(this.tail)); g.add(this.tail); bake(g);
    this.write();
  }
  write() {
    const L = lerp(.17, .46, this.k), t = lerp(.001, .62, this.k); let y = .11;
    for (const s of this.seg) { s.position.y = y; s.scale.y = L; y += L * .985; }
    this.tip.position.y = y; this.length = y; this.tail.position.y = -.1; this.tail.scale.set(1, t, 1); this.tail.visible = this.k > .03;
  }
  update(dt) { const v = this.want - this.k; if (Math.abs(v) < .001) return; this.k = clamp(this.k + Math.sign(v) * dt * 9, 0, 1); if (Math.abs(this.want - this.k) < .02) this.k = this.want; this.write(); }
}
function buildKeys() {
  const m = mats(), g = new THREE.Group(), ring = mesh(new THREE.TorusGeometry(.034, .0032, 8, 28), m.steel, 0, -.034, 0); g.add(ring); g.keys = [];
  for (let i = 0; i < 9; i++) {
    const k = new THREE.Group(), mat = i % 3 ? m.brass : m.chrome, bow = mesh(new THREE.TorusGeometry(.0085, .0032, 6, 14), mat, 0, -.009, 0), L = rnd(.032, .05);
    k.add(bow, mesh(new THREE.BoxGeometry(.0045, L, .002), mat, 0, -.018 - L / 2, 0), mesh(new THREE.BoxGeometry(.009, .006, .002), mat, .005, -.014 - L, 0), mesh(new THREE.BoxGeometry(.007, .005, .002), mat, .004, -.004 - L, 0));
    const a = lerp(-1.25, 1.25, i / 8); k.position.set(Math.sin(a) * .034, -.034 - Math.cos(a) * .034, 0); k.rotation.set(rnd(-.4, .4), rnd(-.6, .6), a * .5); g.add(k); g.keys.push(k);
  }
  return bake(g, false);
}
function buildThermos() {
  const m = mats(), g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(.036, .036, .17, 24), std('#2f4a3c', .35, .55)), mesh(new THREE.CylinderGeometry(.03, .036, .02, 24), m.chrome, 0, .095, 0), mesh(new THREE.CylinderGeometry(.03, .031, .045, 24), m.chrome, 0, .126, 0), mesh(new THREE.CylinderGeometry(.0365, .0365, .012, 24), m.chrome, 0, -.082, 0), mesh(new THREE.TorusGeometry(.03, .0045, 8, 18, Math.PI), m.leather, .036, .01, 0).rotateZ(-Math.PI / 2));
  return bake(g, false);
}

/* ------------------------------------------------------------------ dress */
function look(G, rig) {
  const m = mats();
  rig.dress?.({
    height: 1.84, build: .62, fem: 0, age: .85, skin: '#b9896a', hair: { style: 'short', color: '#b9bcc0' }, beard: 'moustache', brows: '#a9acb0', eyes: '#7d94a8',
    top: { type: 'coat', color: '#10172a', inner: '#8fa3b8', sleeves: 'long', tie: '#07090f', hem: .86 }, bottom: { type: 'trousers', color: '#0b0f1a' }, shoes: { type: 'boots', color: '#08080a' },
  });
  const j = rig.j, N = rig.night = {};
  N.cap = buildCap(); N.cap.position.set(0, -.066, .004); N.cap.rotation.x = .05; (rig.headTop || j.head).add(N.cap); N.capHome = N.cap.parent;
  N.coat = new Coat(j.hips);
  // reflective harness over the coat + SECURITY on the back: what you see of him when the lights are out
  const back = mesh(new THREE.PlaneGeometry(.3, .082), new THREE.MeshStandardMaterial({ map: textTex(['SECURITY']), emissiveMap: textTex(['SECURITY'], { bg: '#bcdcff', fg: '#000' }), emissive: '#ffffff', emissiveIntensity: .5, roughness: .3 }), 0, .19, -.158);
  back.rotation.y = Math.PI; back.castShadow = false; j.chest.add(back); N.backMat = back.material;
  N.stripes = [];
  const strap = (p, w, h, x, y, z, rx = 0, ry = 0, rz = 0) => { const s = mesh(new THREE.BoxGeometry(w, h, .008), m.stripe, x, y, z); s.rotation.set(rx, ry, rz); s.castShadow = false; p.add(s); N.stripes.push(s); return s; };
  // arm bands
  for (const el of [j.elL, j.elR]) { const b = mesh(new THREE.CylinderGeometry(.056, .053, .026, 22, 1, true), m.stripe, 0, -.11, 0); b.castShadow = false; el.add(b); const c = mesh(new THREE.CylinderGeometry(.054, .052, .01, 22, 1, true), m.stripe, 0, -.14, 0); c.castShadow = false; el.add(c); }
  // radio on the shoulder, whistle chain, badge that nobody ever read
  const radio = new THREE.Group(); radio.add(mesh(new THREE.BoxGeometry(.045, .075, .028), m.black), mesh(new THREE.CylinderGeometry(.005, .006, .085, 10), m.leather, .014, .078, 0)); N.led = mesh(new THREE.SphereGeometry(.0045, 8, 8), m.led.clone(), -.012, .03, .016); radio.add(N.led); keep(N.led); bake(radio, false);
  radio.position.set(.105, .27, .118); radio.rotation.set(-.2, .25, 0); j.chest.add(radio);
  const badge = N.badge = mesh(new THREE.BoxGeometry(.058, .036, .004), new THREE.MeshStandardMaterial({ map: textTex(['DOUG'], { w: 256, h: 160, bg: '#d8b45a', fg: '#1a1206', font: '900 92px Georgia, serif' }), roughness: .3, metalness: .6 }), -.085, .2, .142); badge.rotation.x = -.16; j.chest.add(badge);
  // belt: keys (you hear them before you see him), thermos (his flask)
  N.keys = buildKeys(); N.keys.position.set(-.215, -.01, .03); N.keys.rotation.y = -1.2; j.hips.add(N.keys);
  N.thermos = buildThermos(); N.thermos.position.set(.245, -.09, -.03); N.thermos.rotation.z = .1; j.hips.add(N.thermos);
  const belt = mesh(new THREE.CylinderGeometry(.2, .206, .045, 40, 1, true), m.leather, 0, .02, 0); belt.scale.z = .84; j.hips.add(belt);
  const buckle = mesh(new THREE.BoxGeometry(.05, .036, .012), m.brass, 0, .02, .174); j.hips.add(buckle);
  // weapons
  N.baton = new Baton(); (rig.gripR || j.handR).add(N.baton.group);
  N.torch = new Torch(); (rig.gripL || j.handL).add(N.torch.group);
  N.back = back; N.t = 0;
  rig.lightsOn = v => { N.torch.on = v ? 1 : 0; };
}


/* ==================================================================== THE FIGHT ====================================================================
   Phase by phase, the way he thinks:
   ROUNDS      every ~28 s the watch beeps (3 beeps, the next station's lamp turns amber): he goes there and turns his key. 0.95 s in which he does nothing else.
   FLASH       the torch in your face: you turn slowly for two seconds. He uses them to walk round your chair. Hit him while the lens charges.
   ESCORT      from behind, both hands on your backrest: he rolls you out. Press anything, a lot: you spin loose and HE is on the floor.
   LIGHTS OUT  the room goes dark. Rule: beam on = he watches. Beam off = he is coming. Hit him hard and the lights come back.
   OFF THE CLOCK  no stations left: no routine left.                                                                                                        */
const POSTS = [[-15.2, -11.2], [15.2, -11.2], [15.2, 11.2], [-15.2, 11.2]];
const ESC_KEYS = ['light', 'heavy', 'range', 'room', 'kick', 'spin', 'ult'];
const wrap = a => { a = (a + Math.PI) % (Math.PI * 2); return a < 0 ? a + Math.PI : a - Math.PI; };
const N = (G, e) => e.ng || (e.ng = { next: 21, beeped: false, post: -1, posts: [1, 1, 1, 1], darkCd: 16, dark: 0, flashCd: 7, escCd: 9, flankCd: 0, torch: 1, step: 0, off: false, rounds: 0, clocking: 0, offs: [] });
const bark = (G, e, k) => { const l = e.def.lines[k]; if (!l) return; if (G.empVoice?.bark) { try { if (G.empVoice.bark(k)) return; } catch { } } G.say?.(e.def.id, l[Math.floor((G.rng ? G.rng() : Math.random()) * l.length)], { emp: e, kind: k }); };
const alive = i => i >= 0;
const nextPost = s => { for (let k = 1; k <= 4; k++) { const i = (s.post + k + 4) % 4; if (s.posts[i]) return i; } return -1; };
const W = G => G.nightwatch;      // what you see of all this (src/systems/nightwatch.js), absent when headless
const behind = (G, e) => { const b = G.boss; return Math.abs(wrap(Math.atan2(e.pos.x - b.pos.x, e.pos.z - b.pos.z) - b.yaw)); };   // 0 = in his face, PI = at his back

function setDark(G, e, sec) {
  const s = N(G, e); if (sec > 0) { s.dark = sec; s.torch = 1; s.flankCd = 1.6; W(G)?.dark(true); } else if (s.dark > 0 || sec === 0) { s.dark = 0; s.torch = 1; s.darkCd = 34; W(G)?.dark(false); }
}

const SPECIAL = {
  // the torch in your face
  *flash(G, e, AI) {
    const s = N(G, e), b = G.boss; e.play?.('cast', .95, { windup: .46, active: .08, recover: .4 }); s.charge = .001; s.torch = 1; G.sfx?.('ng-flash', { pos: e.pos, vol: .9 }); bark2(G, e, 'light');
    for (let t = 0; t < .46; t += AI.dt) { e.yaw = Math.atan2(b.pos.x - e.pos.x, b.pos.z - e.pos.z); s.charge = t / .46; yield; }
    s.charge = 0; const T = e.rig?.night?.torch; if (T) T.flash = 1.4;
    const d = Math.hypot(b.pos.x - e.pos.x, b.pos.z - e.pos.z), seen = behind(G, e) < 1.15 && d < 12;
    if (seen) { b.dizzy = 1; s.blind = 2; G.flash?.('#fff3d6', .75); G.post?.fx?.flash?.('#fff3d6', .85, .12); G.shake?.(.18, .3); W(G)?.blind(); G.bus?.emit('blinded', { emp: e }); if (e.def.lines.land && Math.random() < .3) bark(G, e, 'land'); }
    for (let t = 0; t < .34; t += AI.dt) yield;
    s.wantBack = seen ? 2.2 : 0;
  },
  // both hands on the backrest: 'Allow me, sir.'
  *escort(G, e, AI) {
    const s = N(G, e), b = G.boss; s.escCd = 24; e.play?.('grab', .5);
    for (let t = 0; t < .3; t += AI.dt) { const y = b.yaw + Math.PI, tx = b.pos.x + Math.sin(y) * 1.45, tz = b.pos.z + Math.cos(y) * 1.45; e.pos.x = lerp(e.pos.x, tx, .22); e.pos.z = lerp(e.pos.z, tz, .22); e.yaw = b.yaw; yield; }
    const d = Math.hypot(b.pos.x - e.pos.x, b.pos.z - e.pos.z);
    if (AI.danger() && d > 1.9 || b.phase !== 1 || d > 2.7 || behind(G, e) < 1.5 || ['dead', 'transform', 'scene'].includes(b.state)) { for (let t = 0; t < .35; t += AI.dt) yield; return; }
    // go: towards the wall he is facing anyway, the lift if possible
    let yaw = b.yaw; bark(G, e, 'escort'); b.stopAttack?.('grab'); b.set?.('stagger'); b.staggerT = 9; b.spinKick = 0; e.ghost = true; s.escort = true; let n = 0; const need = 7;
    G.input?.clear?.(); G.hud?.prompt?.('[light] [heavy] [range] [room]  <b>MASH! SPIN LOOSE</b>', 1.8); G.sfx?.('ng-push', { pos: b.pos, vol: 1 }); G.bus?.emit('escort', { emp: e }); e._keepVel = true; try { e.anim?.pose?.({ shL: [-1.32, 0, .08], shR: [-1.32, 0, -.08], elL: [-.3, 0, 0], elR: [-.3, 0, 0], spine: [.3, 0, 0], chest: [.12, 0, 0], neck: [-.25, 0, 0] }, .14); } catch { }
    let v = 2, crash = false, free = false;
    for (let t = 0; t < 2.6; t += AI.dt) {
      v = Math.min(12.5, v + 17 * AI.dt); b.spinKick = 0; b.vel.x = Math.sin(yaw) * v; b.vel.z = Math.cos(yaw) * v; b.pos.x += b.vel.x * AI.dt * .02; b.freeRoll = .1; b.yaw = yaw + Math.sin(t * 19) * .05 * (1 + n * .5);
      e.pos.x = b.pos.x - Math.sin(yaw) * 1.4; e.pos.z = b.pos.z - Math.cos(yaw) * 1.4; e.yaw = yaw; e.vel.x = b.vel.x; e.vel.z = b.vel.z; e.inv = Math.max(e.inv, .05); G.shake?.(.1 + v * .012, .08);
      for (const k of ESC_KEYS) if (G.input?.pressed?.(k)) { n++; G.shake?.(.3, .12); G.bus?.emit('mash', { n, need }); b.tilt && (b.tilt.vz += (n % 2 ? 3 : -3)); }
      if (n >= need) { free = true; break; }
      const hx = (G.arena?.hx ?? 17) - b.radius - .25, hz = (G.arena?.hz ?? 13) - b.radius - .25; if (Math.abs(b.pos.x) >= hx || Math.abs(b.pos.z) >= hz) { crash = true; break; }
      yield;
    }
    e.ghost = false; s.escort = false; e._keepVel = false; e.vel.set(0, 0, 0); try { e.anim?.pose?.(null); } catch { } b.freeRoll = 0; b.staggerT = b.stateT; b.set?.('idle');
    if (free) {           // the chair whips round, and he goes flying
      b.spinKick = 14; b.vel.x *= .25; b.vel.z *= .25; const y = yaw + Math.PI; e.stagger?.(1.7, { anim: 'knock' }); e.vel.x = Math.sin(y) * 9; e.vel.z = Math.cos(y) * 9; G.hitstop?.(.09); G.shake?.(.6, .3); G.sfx?.('hit_heavy', { pos: e.pos }); G.fx?.spawn?.('hit', { x: e.pos.x, y: 1.1, z: e.pos.z }, { big: true, dmg: 30 }); G.bus?.emit('escortBroken', { emp: e }); return;
    }
    if (crash) { const dmg = 36; (G.combat?.hurtBoss || b.hurt).call(G.combat?.hurtBoss ? G.combat : b, dmg, { emp: e, move: { id: 'escort', type: 'special', dmg, poise: 45 }, from: e.pos, heavy: true, back: true }); e.stats.dealt += dmg; b.vel.x *= -.3; b.vel.z *= -.3; b.dizzy = Math.max(b.dizzy, .7); G.hitstop?.(.12); G.shake?.(.95, .5); G.sfx?.('crash_wall', { pos: b.pos }); G.fx?.spawn?.('slam', { x: b.pos.x, y: 0, z: b.pos.z }, { r: 2.4 }); G.bus?.emit('break', { x: b.pos.x, z: b.pos.z }); }
    const y = yaw + Math.PI; for (let t = 0; t < .34; t += AI.dt) { e.pos.x += Math.sin(y) * 7 * AI.dt; e.pos.z += Math.cos(y) * 7 * AI.dt; yield; }
  },
  *lightsout(G, e, AI) {
    const s = N(G, e); e.play?.('cast', 1.05, { windup: .6, active: .1, recover: .35 }); bark(G, e, 'dark');
    for (let t = 0; t < .62; t += AI.dt) yield; G.sfx?.('ng-breaker', { vol: 1 }); G.shake?.(.35, .4); setDark(G, e, 17); G.bus?.emit('lightsOut', { emp: e }); for (let t = 0; t < .38; t += AI.dt) yield;
  },
  // turns his key. Nothing in the world can stop him from finishing it, that is the whole problem with him.
  *clockin(G, e, AI) {
    const s = N(G, e), i = s.going; e.play?.('use', 1.25, { windup: .3, active: .5, recover: .3 }); s.clocking = 1.05; e.noReflex = true; G.sfx?.('ng-clock', { pos: e.pos, vol: 1 });
    for (let t = 0; t < 1.05; t += AI.dt) { const p = POSTS[i] || [0, 0]; e.yaw = Math.atan2(p[0] - e.pos.x, p[1] - e.pos.z); s.clocking = 1.05 - t; yield; }
    e.noReflex = false; s.clocking = 0; s.post = i; s.rounds++; W(G)?.post(i, 'done'); G.bus?.emit('clockedIn', { emp: e, post: i }); bark(G, e, 'clock');
  },
  *lost(G, e, AI) {     // the box is gone. Forty years it hung there.
    const s = N(G, e); e.play?.('lookaround', 1.5); e.noReflex = true; bark(G, e, 'lost'); e.rig?.mood?.('scared');
    for (let t = 0; t < 1.35; t += AI.dt) yield; e.noReflex = false; e.rig?.mood?.('focus');
  },
};
function bark2() { }

function* goTo(G, e, AI, x, z, near = 1.15, max = 5) {
  for (let t = 0; t < max; t += AI.dt) {
    const dx = x - e.pos.x, dz = z - e.pos.z, d = Math.hypot(dx, dz); if (d < near) return true; if (e.state === 'dead') return false;
    let mx = dx / d, mz = dz / d; const b = G.boss.pos, bx = e.pos.x - b.x, bz = e.pos.z - b.z, bd = Math.hypot(bx, bz) || 1;      // round the boss, never through him
    if (bd < 4.6 && (bx * mx + bz * mz) < 0) { const side = Math.sign(bx * mz - bz * mx) || 1; mx = mx * .35 + side * bz / bd * -1; mz = mz * .35 + side * -bx / bd * -1; const l = Math.hypot(mx, mz) || 1; mx /= l; mz /= l; }
    e.pad.mx = mx; e.pad.mz = mz; e.pad.sprint = e.st > 52; yield;
  }
  return false;
}

const FIGHT = {
  start(G, e) {
    const s = N(G, e); const again = (G.save?.lostTo?.nightguard || 0) + (G.save?.beaten?.nightguard || 0);
    // he was never in the call: the first time you meet him he has seen nothing of you. After that he has forty years of memory.
    if (!again && e.memory) for (const k in e.memory) delete e.memory[k];
    s.again = again; W(G)?.begin(e);
    const off = G.bus?.on?.('impact', d => { if (!d || e.dead) return; if (!((d.breaks && (d.dmg || 0) >= 26) || (d.dmg || 0) >= 38)) return; for (let i = 0; i < 4; i++) if (s.posts[i] && hitsPost(d, POSTS[i])) this._smash(G, e, i); });
    s.offs.push(typeof off === 'function' ? off : () => { });
    e.lights = v => { s.torch = v ? 1 : 0; e.rig?.lightsOn?.(v); }; const T = e.rig?.night?.torch; e.beam = T ? T.light : null; e.beamCone = T ? T.cone : null; e.torch = T;
  },
  end(G, e) { const s = N(G, e); for (const f of s.offs) f(); s.offs.length = 0; W(G)?.end(e); },
  _smash(G, e, i) {
    const s = N(G, e); s.posts[i] = 0; W(G)?.post(i, 'broken'); G.sfx?.('metal_break', { pos: { x: POSTS[i][0], y: 1, z: POSTS[i][1] } }); G.bus?.emit('postBroken', { emp: e, post: i, left: s.posts.filter(Boolean).length }); s.lost = i;
    if (!s.posts.some(Boolean)) s.wantOff = 1.2;
  },
  update(G, e, dt) {
    const s = N(G, e); if (G.state !== 'fight') return;
    s.next -= dt; s.darkCd -= dt; s.flashCd -= dt; s.escCd -= dt; s.flankCd -= dt; if (s.wantBack > 0) s.wantBack -= dt;
    if (s.next < 1.9 && !s.beeped && !s.off) { s.beeped = true; s.going = nextPost(s); if (s.going < 0) s.going = 0; G.sfx?.('ng-beep', { pos: e.pos, vol: .9 }); W(G)?.post(s.going, 'next'); G.bus?.emit('rounds', { emp: e, post: s.going }); if (Math.random() < .6) bark(G, e, 'rounds'); }
    if (s.dark > 0) { s.dark -= dt; if (s.dark <= 0) setDark(G, e, 0); }
    // you hear him: keys, one jingle per stride
    if (!G.headless) { const v = Math.hypot(e.vel.x, e.vel.z); s.step += v * dt; if (s.step > (s.dark > 0 ? 2.1 : 3.4)) { s.step = 0; G.sfx?.('ng-keys', { pos: e.pos, vol: s.dark > 0 ? 1 : .32, rate: .94 + Math.random() * .14 }); } }
  },
  onHurt(G, e, dmg) {
    const s = N(G, e); if (s.dark > 0 && dmg >= 20) { s.dark = 0; setDark(G, e, 0); G.sfx?.('ng-lights', { vol: 1 }); G.bus?.emit('lightsBack', { emp: e }); }
    e.noReflex = false; if (s.escort) { s.escort = false; e._keepVel = false; try { e.anim?.pose?.(null); } catch { } } e.ghost = false; s.charge = 0; if (G.boss?.staggerT === 9) { G.boss.staggerT = 0; }
    if (s.clocking > 0) { s.clocking = 0; s.next = 26; s.beeped = false; s.post = s.going; W(G)?.post(s.going, 'idle'); G.bus?.emit('caughtOnRounds', { emp: e, dmg }); return dmg * 1.15; }
  },
  onPhase2(G, e) { const s = N(G, e); s.darkCd = Math.min(s.darkCd, 9); s.flashCd = 5; if (s.dark > 0) setDark(G, e, 0); },
  onDeath(G, e) { const s = N(G, e); setDark(G, e, 0); W(G)?.end(e); },
  *brain(G, e, AI) {
    const s = N(G, e), b = G.boss, gap = AI.gap(), hp = e.hp / e.maxHp, idle = !b.atk;
    // the boxes are all gone: the uniform comes off
    if (s.wantOff && !s.off) { s.off = true; s.wantOff = 0; yield* AI.wait(.3); bark(G, e, 'off'); e.play?.('taunt', 1.4); W(G)?.capOff(e); yield* AI.wait(1.1); Object.assign(e.skill, { aggression: .97, greed: .3, spacing: 3.2, react: .19, healAt: -1 }); e.speedMul = 1.14; e.heals = 0; e.st = e.maxSt; G.bus?.emit('offTheClock', { emp: e }); return; }
    // rounds come first. Always. That is his whole character, and his only weakness.
    if (!s.off && s.next <= 0) {
      const i = s.going, p = POSTS[i];
      if (yield* goTo(G, e, AI, p[0] * .93, p[1] * .93, 1.1)) {
        if (s.posts[i]) { yield* AI.move('clockin'); if (e.heals > 0 && e.hp < e.maxHp * .62 && AI.gap() > 5) yield* AI.heal(); } else { yield* AI.move('lost'); s.post = i; }
        s.next = lerp(25, 31, AI.rnd()); s.beeped = false;
      }
      return;
    }
    if (e.st < 26) { yield* AI.default(); return; }
    // dazzled: round the back, hands on the chair
    if ((s.wantBack > 0 || b.state === 'stagger' || b.state === 'winded') && b.phase === 1 && s.escCd <= 0 && gap < 9) {
      const y = b.yaw + Math.PI, r = 2.1; if (yield* goTo(G, e, AI, b.pos.x + Math.sin(y) * r, b.pos.z + Math.cos(y) * r, .8, 1.3)) if (behind(G, e) > 1.9 && AI.gap() < 1.9) { yield* AI.move('escort'); s.wantBack = 0; return; }
      if (AI.gap() < 1.9) { yield* AI.combo(behind(G, e) > 1.6 ? 3 : 2); return; } s.wantBack = 0; return;
    }
    // lights out
    if (s.dark <= 0 && s.darkCd <= 0 && gap > 3.5 && (idle || b.recovering?.()) && (hp < .8 || b.hp < b.maxHp * .82)) { yield* AI.move('lightsout'); return; }
    if (s.dark > 0 && s.flankCd <= 0) {      // beam off = he's coming. From the side you're not looking at.
      s.flankCd = lerp(3.4, 5, AI.rnd()); s.torch = 0; G.sfx?.('ng-keys', { pos: e.pos, vol: 1 });
      const sd = AI.rnd() < .5 ? 1 : -1, y = b.yaw + sd * lerp(1.7, 2.7, AI.rnd()), r = 4.2; yield* goTo(G, e, AI, b.pos.x + Math.sin(y) * r, b.pos.z + Math.cos(y) * r, 1, 1.5);
      s.torch = 1; if (!AI.danger()) { const m = AI.rnd() < .5 ? 'staff' : 'jump'; yield* AI.move(m); if (AI.opening() > .4) yield* AI.combo(2, 'baton1'); else yield* AI.retreat(5, { max: .8 }); } return;
    }
    if (s.flashCd <= 0 && (idle || b.recovering?.()) && gap > 1.6 && gap < 9 && behind(G, e) < 1.1 && AI.rnd() < .6) { s.flashCd = lerp(12, 17, AI.rnd()); yield* AI.move('flash'); return; }
    // long, clean opening: the big one, exactly once
    if (AI.opening() > 1.15 && gap < 5 && e.st > 55 && AI.rnd() < .5) { yield* AI.approach(2, { sprint: true, max: .6 }); if (AI.opening() > .95) { yield* AI.move('charged'); yield* AI.dodge(); return; } }
    yield* AI.default();
  },
  // every frame, also in the viewer: coat, torch, keys, baton
  viewUpdate(G, e, dt) { dress(G, e, dt); },
};
function hitsPost(d, p) {
  const th = d.th; if (!th) return Math.hypot((d.x || 0) - p[0], (d.z || 0) - p[1]) < (d.r || 2) + .5; const dx = p[0] - th.x, dz = p[1] - th.z, l = Math.hypot(dx, dz), pad = .55;
  if (th.shape === 'line' || th.shape === 'rect') { const s = Math.sin(th.yaw), c = Math.cos(th.yaw), f = dx * s + dz * c, r = dx * c - dz * s; return (th.shape === 'line' ? f > -pad && f < th.len + pad : Math.abs(f) < th.len / 2 + pad) && Math.abs(r) < th.w / 2 + pad; }
  if (th.shape === 'arc') return l < th.r + pad && Math.abs(wrap(Math.atan2(dx, dz) - th.yaw)) < th.angle / 2 + .1; if (th.shape === 'ring') return l < th.r + pad && l > (th.r0 || 0) - pad; return l < (th.r || 1) + pad;
}
// cloth, light, steel: runs in late() of src/systems/nightwatch.js, after the animation has set the bones
const LG = { l: 0, r: 0 };
export function dress(G, e, dt) {
  const R = e.rig?.night, j = e.rig?.j; if (!R || !(dt >= 0)) return; const s = e.ng || {}; R.t += dt;
  LG.l = -(j.hipL?.rotation.x || 0); LG.r = -(j.hipR?.rotation.x || 0); R.coat.update(dt, LG);
  const m = e.cur?.m; R.baton.want = (m && (m.long || m.id === 'escort')) || s.off || e.state === 'win' ? 1 : 0; if (R.baton.want && !R.wasLong) G.sfx?.('ng-baton', { pos: e.pos, vol: .7 }); R.wasLong = !!R.baton.want; R.baton.update(dt);
  const dark = (s.dark || 0) > 0; R.torch.on = e.dead ? (R.t % .5 < .12 ? .6 : .25) : s.torch ?? 1; if (s.charge > 0) R.torch.flash = Math.max(R.torch.flash, s.charge * .55); R.torch.update(dt, G, dark || G.boss?.phase === 2);
  const v = Math.hypot(e.vel?.x || 0, e.vel?.z || 0); R.keys.rotation.z = Math.sin(R.t * 17) * Math.min(.5, v * .05); R.keys.rotation.x = Math.sin(R.t * 13 + 1) * Math.min(.4, v * .04);
  R.led.material.color.setRGB(R.t % 1.6 < .12 ? 5 : .25, .05, .03); const g = dark ? 1.5 : .5; mats().stripe.emissiveIntensity += (g - mats().stripe.emissiveIntensity) * Math.min(1, dt * 4); R.coat.mat.emissiveIntensity = R.backMat.emissiveIntensity = mats().stripe.emissiveIntensity * .8;
}

export default {
  id: 'nightguard', order: 13, hint: 'He always does his rounds. When the watch beeps, one station in the corner lights up. Be there before he is, or smash it first.', name: 'THE NIGHT GUARD', title: 'Building Security · name not on file', years: 40, realName: 'Doug',
  // torch held high beside the cheek and pointed at you, baton low: how every night watchman in the world stands in a dark corridor
  anim: { energy: .45, slouch: .15, stance: { hip: [0, -.06, 0], rot: [0, -20, 0], spine: [6, 4, 0], L: [-.1, -.18, .5], Lw: [.02, -.02, 1], Le: [.7, -.7, -.1], R: [-.04, -.66, .24], Rw: [-.15, -.2, .96], fL: [.13, 0, .2], fR: [-.16, 0, -.2] } },
  voice: 'bill', how: 'low, calm, tired, polite',
  hp: 100, stamina: 125, heals: 4, stRegen: 1.12, roll: { inv: .47, dur: .55, rec: .08, cost: 20, dist: 4.9 }, forces2: true, last: true, neverInCall: true, tile: 'Front desk', color: '#ffe2ad',
  look,
  skill: { react: .2, dodge: .965, greed: .16, spacing: 4.0, aggression: .92, whiff: .03, learn: .95, healAt: .5, healDist: 12, reserve: 30, through: .85, hold: .72 },
  moves: [
    { id: 'baton1', type: 'light', range: 1.9, windup: .24, active: .1, recover: .26, dmg: 12, stamina: 11, chain: 'baton2', anim: 'slash1', lunge: 1.2 },
    { id: 'baton2', type: 'chain', range: 1.9, windup: .19, active: .1, recover: .28, dmg: 12, stamina: 11, chain: 'baton3', anim: 'slash2', lunge: .9 },
    { id: 'baton3', type: 'chain', range: 2.1, windup: .3, active: .12, recover: .42, dmg: 17, stamina: 15, chain: 'sweep', anim: 'slash3', lunge: 1.1, kb: 3 },
    { id: 'sweep', type: 'chain', range: 3.2, windup: .4, active: .14, recover: .5, dmg: 23, stamina: 18, anim: 'spin', lunge: .8, arc: 6.2, long: true },
    { id: 'staff', type: 'heavy', range: 3.4, windup: .5, active: .13, recover: .46, dmg: 25, stamina: 20, chain: 'thrust', anim: 'heavy', lunge: 1.6, long: true, w: .6 },
    { id: 'thrust', type: 'light', starter: true, range: 3.7, windup: .32, active: .1, recover: .4, dmg: 15, stamina: 15, anim: 'thrust', lunge: 1.4, arc: .7, long: true, w: .8 },
    { id: 'running', type: 'run', range: 2.4, windup: .22, active: .14, recover: .36, dmg: 16, stamina: 15, anim: 'running', lunge: 3.2, min: 3, w: .8 },
    { id: 'jump', type: 'jump', range: 2.6, windup: .56, active: .14, recover: .52, dmg: 26, stamina: 24, anim: 'jump', lunge: 4.6, min: 3, iframes: [.12, .5], long: true, w: .5, cd: 6 },
    { id: 'charged', type: 'heavy', range: 2.8, windup: 1.0, active: .14, recover: .62, dmg: 40, stamina: 30, anim: 'charged', lunge: 1.4, long: true, w: 0, cd: 9 },
    { id: 'flash', type: 'special', range: 0, windup: .46, active: .08, recover: .34, dmg: 0, stamina: 18, w: 0, run: SPECIAL.flash },
    { id: 'escort', type: 'special', range: 0, windup: .3, active: .1, recover: .3, dmg: 30, stamina: 28, w: 0, run: SPECIAL.escort },
    { id: 'lightsout', type: 'special', range: 0, windup: .62, active: .1, recover: .4, dmg: 0, stamina: 8, w: 0, run: SPECIAL.lightsout },
    { id: 'clockin', type: 'special', range: 0, windup: .3, active: .5, recover: .3, dmg: 0, stamina: 0, w: 0, run: SPECIAL.clockin },
    { id: 'lost', type: 'special', range: 0, windup: .3, active: 1, recover: .6, dmg: 0, stamina: 0, w: 0, run: SPECIAL.lost },
  ],
  ...FIGHT,
  lines: {
    enter: ['Evening, sir. Building is closed.', 'I am going to need you to come with me, sir.', 'Nobody told me about a call.'],
    hit: ['That will leave a report.', 'Hm. Slippery floor.', 'Forty years. Not a scratch. Until you.'],
    land: ['This way, sir.', 'Mind the step.', 'Badge, please.'],
    dodge: ['Easy now, sir.', 'I know this floor in the dark.', 'I have seen you do that every night.'],
    heal: ['Coffee.', 'Long shift.', 'Still warm.'],
    exhausted: ['Not as young as the building.', 'One moment, sir.'],
    lowhp: ['My shift is not over.'],
    taunt: ['I walked everybody else out today.', 'You never asked my name.', 'They all said goodbye. To me.', 'You are the last one in the building.'],
    phase2: ['Sir. No pets in the building.'],
    die: [],                                                  // he says it in the farewell scene (scenes/kill.js, guard). Once.
    win: ['Good evening. This is the front desk.', 'The building is now closed.'],
    rounds: ['Excuse me, sir. Rounds.', 'Two a m. Rounds.', 'Rounds. It is on the list.'], clock: ['All quiet.', 'Nothing to report.'],
    lost: ['That was there yesterday.', 'Forty years it hung there.'], dark: ['Lights out, sir.'], off: ['Then I am off the clock.'],
    escort: ['Allow me, sir.', 'Let me get the door.'],
  },
};
