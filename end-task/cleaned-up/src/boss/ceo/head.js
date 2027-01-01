// WILL PORTCULLIS' head: sculpted skin (head.bin, made by notes/bake/head-bake.mjs), eyes, hair clumps, the glasses, and a face that acts.
// Everything in here is in centimetres inside a group that is scaled to the rig.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const HEAD_SCALE = .0132;
const EYE = [3.12, 4.95, 6.85];
const { min, max, abs, sin, cos, exp, sqrt, PI, hypot } = Math;
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const rnd = (() => { let s = 1955; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();

const bin = typeof document === 'undefined' ? null : await fetch(new URL('./head.bin', import.meta.url)).then(r => r.arrayBuffer());

const HAIR_DARK = new THREE.Color(0x58381f), HAIR_MID = new THREE.Color(0xa8773f), HAIR_LIGHT = new THREE.Color(0xe2b676);

// ---------------------------------------------------------------- textures
function canvas(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; }
function tex(c, srgb = true) { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }
let _t; const T = () => _t || (_t = {
  pores: tex(canvas(256, 256, (g, w, h) => {
    g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5200; i++) { const x = rnd() * w, y = rnd() * h, r = .5 + rnd() * 1.3; g.fillStyle = rnd() > .45 ? `rgba(40,40,40,${.12 + rnd() * .22})` : `rgba(230,230,230,${.08 + rnd() * .14})`; g.beginPath(); g.ellipse(x, y, r, r * (.6 + rnd() * .6), rnd() * 3, 0, 7); g.fill(); }
  }), false),
  strands: tex(canvas(128, 256, (g, w, h) => {
    g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { const x = rnd() * w, v = 70 + rnd() * 185 | 0; g.strokeStyle = `rgba(${v},${v},${v},${.25 + rnd() * .5})`; g.lineWidth = .5 + rnd() * 1.6; g.beginPath(); g.moveTo(x, -4); g.bezierCurveTo(x + rnd() * 8 - 4, h * .3, x + rnd() * 8 - 4, h * .7, x + rnd() * 6 - 3, h + 4); g.stroke(); }
  }), false),
  eye: tex(canvas(512, 256, (g, w, h) => {
    g.fillStyle = '#efe6df'; g.fillRect(0, 0, w, h);
    const cx = w * .25, cy = h * .5; // three's sphere: u=.25 looks to +Z
    let gr = g.createRadialGradient(cx, cy, 20, cx, cy, 120); gr.addColorStop(0, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(205,140,125,.55)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(190,60,50,.22)'; for (let i = 0; i < 46; i++) { const a = rnd() * 7; g.lineWidth = .5 + rnd() * .7; g.beginPath(); g.moveTo(cx + cos(a) * 100, cy + sin(a) * 100); g.quadraticCurveTo(cx + cos(a + .1) * 75, cy + sin(a + .1) * 75, cx + cos(a + .16) * (44 + rnd() * 12), cy + sin(a + .16) * (44 + rnd() * 12)); g.stroke(); }
    gr = g.createRadialGradient(cx, cy, 6, cx, cy, 31); gr.addColorStop(0, '#0a0d12'); gr.addColorStop(.36, '#0c1016'); gr.addColorStop(.42, '#5d86a5'); gr.addColorStop(.75, '#4c7da6'); gr.addColorStop(.93, '#1e3a55'); gr.addColorStop(1, 'rgba(30,50,70,.0)');
    g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, 31, 0, 7); g.fill();
    for (let i = 0; i < 90; i++) { const a = i / 90 * PI * 2; g.strokeStyle = `rgba(${170 + rnd() * 70 | 0},${205 + rnd() * 40 | 0},235,${.08 + rnd() * .3})`; g.lineWidth = .8; g.beginPath(); g.moveTo(cx + cos(a) * 13, cy + sin(a) * 13); g.lineTo(cx + cos(a + .05) * (21 + rnd() * 7), cy + sin(a + .05) * (21 + rnd() * 7)); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.arc(cx + 9, cy - 10, 4.2, 0, 7); g.fill();
  })),
  crack: tex(canvas(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h); const cx = 92, cy = 84;
    for (let i = 0; i < 15; i++) { let a = i / 15 * 6.283 + rnd() * .3, x = cx, y = cy; g.lineWidth = 1 + rnd() * 2; g.strokeStyle = `rgba(235,248,255,${.55 + rnd() * .45})`; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 7; s++) { a += rnd() * .5 - .25; x += cos(a) * 26; y += sin(a) * 26; g.lineTo(x, y); } g.stroke(); }
    for (let r = 14; r < 80; r += 17) { g.lineWidth = 1; g.strokeStyle = 'rgba(235,248,255,.5)'; g.beginPath(); for (let i = 0; i <= 15; i++) { const a = i / 15 * 6.283, q = r * (.75 + rnd() * .5); g[i ? 'lineTo' : 'moveTo'](cx + cos(a) * q, cy + sin(a) * q); } g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.arc(cx, cy, 5, 0, 7); g.fill();
  })),
});

// ---------------------------------------------------------------- the glasses (his logo, really)
const LW = 3.02, LH = 2.55; // half width, half height of a lens
function lensPoint(a, k = 1, out = new THREE.Vector2()) { // big squarish 90s lens, a bit narrower at the bottom
  const c = cos(a), s = sin(a), n = 2 / 3.1; const x = Math.sign(c) * abs(c) ** n * LW, y = Math.sign(s) * abs(s) ** n * LH;
  return out.set(x * (1 + .06 * y / LH) * k, (y + .08 * (x / LW) * (y > 0 ? 1 : .2)) * k);
}
const lensVert = `varying vec3 vN; varying vec3 vV; varying vec2 vUv; void main(){ vUv=uv; vec4 p=modelViewMatrix*vec4(position,1.); vV=-p.xyz; vN=normalMatrix*normal; gl_Position=projectionMatrix*p; }`;
const lensFrag = `uniform sampler2D tMap; uniform float tAmt; uniform float glare; uniform float glow; uniform vec3 glowC; uniform float t; varying vec3 vN; varying vec3 vV; varying vec2 vUv;
void main(){ vec3 n=normalize(vN), v=normalize(vV); if(dot(n,v)<0.) n=-n; float f=pow(1.-max(dot(n,v),0.),4.);
 vec3 r=reflect(-v,n); vec2 q=r.xy/(abs(r.z)+.35);                             // what a window behind the camera leaves on a lens: four panes
 q=(q-vec2(-.34,.42))*mat2(.97,-.2,.2,.97); vec2 a=abs(q); float w=step(a.x,.33)*step(a.y,.38)*smoothstep(.018,.034,a.x)*smoothstep(.018,.034,a.y);
 vec3 c=vec3(.62,.8,1.)*(w*.85+f*.9)+vec3(.05,.08,.11);
 float al=clamp(w*.62+f*.55+.05,0.,1.);
 vec2 u=vUv*2.-1.; float scan=.75+.25*sin(u.y*46.+t*9.); float pane=smoothstep(.02,.07,abs(u.x))*smoothstep(.02,.07,abs(u.y));
 c=mix(c, glowC*(1.2+2.6*pane)*scan, clamp(glow,0.,1.)); al=mix(al,.96,clamp(glow,0.,1.));
 vec2 lu=vec2(.5-u.x*(.46-.05*u.y*u.y), .5+u.y*(.46-.05*u.x*u.x)); vec3 pic=texture2D(tMap,lu).rgb; c=mix(c, pic*1.25+c*.25, tAmt); al=mix(al,max(.93,al),tAmt);
 c=mix(c,vec3(2.2),glare); al=mix(al,1.,glare);
 gl_FragColor=vec4(c,al);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
export function buildGlasses({ scale = HEAD_SCALE, color = 0x3a2314 } = {}) {
  const g = new THREE.Group(); g.name = 'glasses';
  const inner = new THREE.Group(); inner.scale.setScalar(scale); g.add(inner);
  const frame = new THREE.MeshPhysicalMaterial({ color, roughness: .22, metalness: .25, clearcoat: 1, clearcoatRoughness: .08 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xd9b46a, roughness: .22, metalness: 1 });
  const parts = [], golds = [];
  const lensMat = new THREE.ShaderMaterial({ uniforms: { glow: { value: 0 }, glowC: { value: new THREE.Color(.25, .55, 1) }, t: { value: 0 }, tMap: { value: null }, tAmt: { value: 0 }, glare: { value: 0 } }, vertexShader: lensVert, fragmentShader: lensFrag, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  lensMat.userData.noFlash = true;
  const cracks = [];
  for (const s of [1, -1]) {
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(.05, s * .13, 0)).setPosition(s * 3.42, -.25, -.12);
    const pts = []; for (let i = 0; i < 56; i++) { const p = lensPoint(i / 56 * PI * 2); pts.push(new THREE.Vector3(p.x * s, p.y, -.10 * (p.x / LW) ** 2).applyMatrix4(m)); }
    const curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', .5);
    parts.push(new THREE.TubeGeometry(curve, 112, .215, 10, true));
    // brow bar: the upper rim is a little thicker, as they were
    const top = pts.slice(4, 25); parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(top.map(p => p.clone().add(new THREE.Vector3(0, .06, .03)))), 40, .25, 10, false));
    const sh = new THREE.Shape(); for (let i = 0; i < 56; i++) { const p = lensPoint(i / 56 * PI * 2, .985); i ? sh.lineTo(p.x * s, p.y) : sh.moveTo(p.x * s, p.y); }
    const lg = new THREE.ShapeGeometry(sh, 1), lp = lg.attributes.position, uv = lg.attributes.uv;
    for (let i = 0; i < lp.count; i++) uv.setXY(i, lp.getX(i) / LW * .5 + .5, lp.getY(i) / LH * .5 + .5);
    // bulge the normals, so that the glint travels over the lens
    const ln = lg.attributes.normal; for (let i = 0; i < lp.count; i++) { const v = new THREE.Vector3(lp.getX(i) * .055, lp.getY(i) * .055, 1).normalize(); ln.setXYZ(i, v.x, v.y, v.z); }
    lg.applyMatrix4(m); const lens = new THREE.Mesh(lg, lensMat); lens.renderOrder = 6; lens.userData.noShadow = true; lens.name = 'lens' + (s > 0 ? 'L' : 'R'); inner.add(lens);
    const cr = new THREE.Mesh(lg, new THREE.MeshBasicMaterial({ map: T().crack, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 })); cr.renderOrder = 7; cr.visible = false; cr.userData.noShadow = true; inner.add(cr); cracks.push(cr);
    // temples: hinge, bar, ear hook
    const ox = s * 6.62;
    parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[ox - s * .25, .72, -.35], [ox + s * .35, .75, -.75], [ox + s * .92, .72, -3.4], [ox + s * 1.12, .5, -8], [ox + s * 1.0, .3, -10.6], [ox + s * .75, -1.0, -12.2], [ox + s * .5, -2.4, -12.8]].map(a => new THREE.Vector3(...a))), 48, .2, 8));
    const hinge = new THREE.BoxGeometry(.34, .5, .5); hinge.translate(ox + s * .12, .74, -.42); golds.push(hinge);
    const pad = new THREE.SphereGeometry(.36, 12, 8); pad.scale(.5, 1.15, .8); pad.rotateZ(s * .35); pad.translate(s * .82, -.85, -.55); golds.push(pad);
    const arm = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[s * .78, -.85, -.5], [s * .95, -.6, -.15], [s * .8, -.2, -.02]].map(a => new THREE.Vector3(...a))), 10, .06, 6); golds.push(arm);
  }
  parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-.66, .45, 0], [-.3, .82, .16], [.3, .82, .16], [.66, .45, 0]].map(a => new THREE.Vector3(...a))), 16, .23, 10));
  const cln = a => a.map(x => { const y = x.index ? x.toNonIndexed() : x; return y; });
  inner.add(new THREE.Mesh(mergeGeometries(cln(parts)), frame), new THREE.Mesh(mergeGeometries(cln(golds)), gold));
  g.userData = { lensMat, frame, cracks, setGlow(k, c) { lensMat.uniforms.glow.value = k; if (c !== undefined) lensMat.uniforms.glowC.value.set(c); }, setCrack(k) { cracks[1].visible = k > .3; cracks[1].material.opacity = clamp((k - .3) * 3); cracks[0].visible = k > .75; cracks[0].material.opacity = clamp((k - .75) * 4); }, tick(t) { lensMat.uniforms.t.value = t; } };
  return g;
}

// ---------------------------------------------------------------- hair: clumps that grow, are combed, and fall
const scalp = (x, y, z) => { const e = (cx, cy, cz, a, b, c) => { const px = x - cx, py = y - cy, pz = z - cz, k0 = hypot(px / a, py / b, pz / c), k1 = hypot(px / a / a, py / b / b, pz / c / c) || 1e-6; return k0 * (k0 - 1) / k1; }; const a = e(0, 9, -1, 7.35, 7.9, 9.3), b = e(0, 10.2, 3.2, 6, 4.9, 5.3), h = max(2.2 - abs(a - b), 0) / 2.2; return min(a, b) - h * h * .55; };
const N3 = (p, o) => { const h = .05; o.set(scalp(p.x + h, p.y, p.z) - scalp(p.x - h, p.y, p.z), scalp(p.x, p.y + h, p.z) - scalp(p.x, p.y - h, p.z), scalp(p.x, p.y, p.z + h) - scalp(p.x, p.y, p.z - h)); return o.normalize(); };
export const hairLine = (x, y, z) => { // >0 where hair grows
  const ax = abs(x);
  if (z > 1.8) return y - (13.1 - .035 * ax * ax + ss(4.2, 6.4, ax) * -1.2 + (ax > 5.6 ? (z - 1.8) * 1.3 - 4.8 : 0));
  if (z > -1.6) return y - mix(4.6, 6.6, ss(-1.6, 1.8, abs(z - .8) * 1.2));
  return y - mix(6.2, -1.2, ss(-1.6, -4.2, z));
};
const PARTX = 3.1; // the parting is on his left
function buildHair() {
  const P = [], N = [], C = [], U = [], ID = [], S = 4; const p = new THREE.Vector3(), n = new THREE.Vector3(), d = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Vector3(), c = new THREE.Color();
  const roots = [];
  for (let i = 0; i < 1080; i++) { // evenly on the ellipsoid, thinned by the hair line
    const u = (i + .5) / 1080, th = Math.acos(1 - 1.62 * u), ph = i * 2.399963; const x = 7.35 * sin(th) * cos(ph), y = 9 + 7.9 * cos(th), z = -1 + 9.3 * sin(th) * sin(ph);
    if (hairLine(x, y, z) > 0) roots.push([x, y, z, 0]);
  }
  for (let i = 0; i < 150; i++) { const k = (i % 75) / 74, r2 = i > 74 ? 1 : 0; roots.push([mix(-5.2, PARTX - .1, k ** .8) + rnd() * .3, 13.5 + r2 * 1.1 + rnd() * .5 - abs(k - .55) * .8, 7.1 - r2 * 1.5 - (k - .6) ** 2 * 3, 1]); } // the fringe
  for (let i = 0; i < 34; i++) roots.push([PARTX + .12, 0, mix(5.6, -4, i / 33), 2], [PARTX - .18, 0, mix(5.6, -5, i / 33), 3]); // both banks of the parting
  for (const [x0, y0, z0, kind] of roots) {
    p.set(x0, kind > 1 ? 9 + 7.9 * sqrt(max(.05, 1 - (x0 / 7.35) ** 2 - ((z0 + 1) / 9.6) ** 2)) : y0, z0); N3(p, n); p.addScaledVector(n, -scalp(p.x, p.y, p.z) - .1);
    const top = ss(10.5, 14.5, p.y), back = ss(-1, -7, p.z), left = p.x > PARTX, front = ss(1, 6.5, p.z);
    const len = (kind === 1 ? 8.3 : left ? 6.4 : mix(5.2, 8.2, top)) * (.82 + rnd() * .36) * mix(1, .85, ss(5, -1, p.y)), seg = 7, step = len / seg;
    const lift = (kind === 1 ? 1.35 : mix(.75, 1.75, top) * (left ? .85 : 1)) * (.75 + rnd() * .5), wild = rnd() < .075 ? 1 : 0, w0 = mix(.52, .84, rnd()) * (kind === 1 ? .95 : 1);
    const jx = rnd() * .5 - .25, jz = rnd() * .5 - .25, tone = rnd() ** 1.3, base = P.length / 3, wave = rnd() * 6.28, sweep = left ? 1 : -1;
    for (let s = 0; s <= seg; s++) {
      const k = s / seg; N3(p, n);
      // combing: away from the parting, forwards in front, down everywhere in the end
      d.set(sweep * mix(1.05, .28, back) * mix(.35, 1, top), -mix(.12, 1.25, ss(.15, .95, k)) - (1 - top) * .9 - back * .5, mix(-.25, .62, front) * (kind === 1 ? 1.3 : 1) - back * .35);
      if (kind === 1) d.set(-.95 + .15 * k, -.16 - k * k * .95, .55 - k * .75);
      d.x += jx + sin(wave + k * 4) * .12; d.z += jz * .8; d.addScaledVector(n, -d.dot(n)).normalize();
      const want = lift * sin(min(1, k * 1.25 + .12) * PI * .62) + wild * k * k * 1.6 + (k > .8 ? (k - .8) * 1.1 : 0), sd = scalp(p.x, p.y, p.z);
      if (s) { p.addScaledVector(d, step); N3(p, n); p.addScaledVector(n, (want - scalp(p.x, p.y, p.z)) * .7); } else p.addScaledVector(n, want * .4 - sd * .4);
      b.crossVectors(n, d).normalize();
      const w = w0 * (k < .15 ? mix(.6, 1, k / .15) : 1 - ss(.45, 1, k) * .93), th = w * .42;
      for (let r = 0; r < S; r++) { const a = r / S * PI * 2, ca = cos(a), sa = sin(a); q.copy(b).multiplyScalar(ca * w).addScaledVector(n, sa * th); P.push(p.x + q.x, p.y + q.y, p.z + q.z); q.copy(b).multiplyScalar(ca * .55).addScaledVector(n, sa + .35).normalize(); N.push(q.x, q.y, q.z);
        c.copy(HAIR_DARK).lerp(HAIR_MID, ss(0, .4, k) * .8 + .2 * tone).lerp(HAIR_LIGHT, (ss(.25, 1, k) * .55 + top * .15) * (.35 + tone * .75)); const ao = mix(.45, 1, ss(-.6, 1, sa)) * mix(.55, 1, ss(0, .3, k)); C.push(c.r * ao, c.g * ao, c.b * ao); U.push(r / S * .5 + tone, k * 1.2); }
      if (s) for (let r = 0; r < S; r++) { const a = base + (s - 1) * S + r, e = base + (s - 1) * S + (r + 1) % S; ID.push(a, e, a + S, e, e + S, a + S); }
    }
  }
  return geo(P, N, C, U, ID);
}
function geo(P, N, C, U, ID) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); if (C) g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); if (U) g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(ID); return g; }
function buildBrow(s) {
  const P = [], N = [], C = [], ID = [], c = new THREE.Color();
  for (let i = 0; i < 90; i++) {
    const k = i / 89, x = mix(-1.75, 1.85, k), y = .32 * sin(k * 2.6) + (rnd() - .5) * .46, z = -.30 * (x + .6) * (x + .6) * .32 + .05, b = P.length / 3, l = mix(.55, .85, rnd()), ang = mix(1.1, -.12, ss(0, .75, k)) + rnd() * .3 - .15, w = .075;
    c.copy(HAIR_DARK).lerp(HAIR_MID, .35 + rnd() * .5); const dx = cos(ang) * l, dy = sin(ang) * l;
    P.push(s * (x - dy * w), y + dx * w * .8, z, s * (x + dy * w), y - dx * w * .8, z, s * (x + dx * .6 - dy * w), y + dy * .6 + dx * w, z + .16, s * (x + dx * .6 + dy * w), y + dy * .6 - dx * w, z + .16, s * (x + dx), y + dy, z + .05);
    for (let q = 0; q < 5; q++) { N.push(0, .35, .93); C.push(c.r, c.g, c.b); }
    ID.push(b, b + 1, b + 2, b + 1, b + 3, b + 2, b + 2, b + 3, b + 4);
  }
  return geo(P, N, C, null, ID);
}

// ---------------------------------------------------------------- the skin
let headGeo, hairGeo;
const lipY = (ax) => -1.22 + .085 * ax * ax;
function skinGeometry() {
  if (headGeo) return headGeo;
  const [nv, ni] = new Uint32Array(bin, 0, 2); let o = 8; const q = new Int16Array(bin, o, nv * 4); o += nv * 8; const nn = new Int8Array(bin, o, nv * 4); o += nv * 4; const cc = new Uint8Array(bin, o, nv * 4); o += nv * 4; const idx = new Uint32Array(bin, o, ni);
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), U = new Float32Array(nv * 2), c = new THREE.Color();
  for (let i = 0; i < nv; i++) {
    const x = P[i * 3] = q[i * 4] / 1500, y = P[i * 3 + 1] = q[i * 4 + 1] / 1500, z = P[i * 3 + 2] = q[i * 4 + 2] / 1500; const l = hypot(nn[i * 4], nn[i * 4 + 1], nn[i * 4 + 2]) || 1;
    N[i * 3] = nn[i * 4] / l; N[i * 3 + 1] = nn[i * 4 + 1] / l; N[i * 3 + 2] = nn[i * 4 + 2] / l;
    c.setRGB(cc[i * 4] / 255, cc[i * 4 + 1] / 255, cc[i * 4 + 2] / 255, THREE.SRGBColorSpace); const h = (z < -1.6 ? ss(.4, 3.6, hairLine(x, y, z)) : ss(-.5, .7, hairLine(x, y, z))) * (abs(x) > 7.3 && y < 7 && z > -3 ? 0 : 1); c.lerp(HAIR_DARK, h * .93);
    C[i * 3] = c.r; C[i * 3 + 1] = c.g; C[i * 3 + 2] = c.b; U[i * 2] = Math.atan2(x, z) * 1.6; U[i * 2 + 1] = y * .22;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  // the face acts: shapes as offsets
  const G3 = (x, y, z, cx, cy, cz, r) => exp(-((x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2) / (r * r));
  const shapes = {
    jaw(x, y, z, o) { const ax = abs(x), wide = mix(.07, 2.6, ss(1.7, 3.8, ax)), w = ss(wide * .5, -wide, y - lipY(min(ax, 2.6)) + .04) * ss(-2.5, 3.5, z) * ss(-11, -6.5, y) * (1 - .42 * ss(.6, 2.7, ax) * ss(-4.6, -1.8, y)); const a = .36 * w, py = y - 2.2, pz = z + .5; o.set(0, py * cos(a) - pz * sin(a) - py, py * sin(a) + pz * cos(a) - pz); },
    smile(x, y, z, o) { const s = Math.sign(x), ax = abs(x), k = G3(ax, y, z, 2.7, -1.0, 7.7, 1.5), c = G3(ax, y, z, 3.5, 1.4, 7.6, 1.9), m = G3(ax, y, z, 0, -1.2, 9, 1.4); o.set(s * k * .72, k * .85 + c * .42 - m * .08, -k * .42 + c * .28 - m * .15); },
    frown(x, y, z, o) { const s = Math.sign(x), ax = abs(x), k = G3(ax, y, z, 2.5, -1.2, 7.8, 1.4), m = G3(ax, y, z, 0, 6.9, 8.6, 1.6), b = G3(ax, y, z, 1.8, 6.6, 8.2, 1.9), nz = G3(ax, y, z, 1.4, 1.8, 9.3, 1.2); o.set(-s * (k * .22 + b * .3), -k * .55 - m * .3 - b * .55 + nz * .25, b * .25 + m * .2); },
    brow(x, y, z, o) { const ax = abs(x), k = G3(ax, y, z, 2.6, 6.9, 7.8, 2.4); o.set(0, k * .75, k * .1); },
  };
  g.morphAttributes.position = []; g.morphAttributes.normal = []; g.morphTargetsRelative = true; g.userData.names = Object.keys(shapes);
  const v = new THREE.Vector3(), base = g.attributes.position;
  const tmp = new THREE.BufferGeometry(); tmp.setIndex(g.index); tmp.setAttribute('position', base.clone()); tmp.computeVertexNormals(); const n0 = tmp.attributes.normal.array.slice();
  for (const k in shapes) {
    const D = new Float32Array(nv * 3), M = tmp.attributes.position; for (let i = 0; i < nv; i++) { shapes[k](P[i * 3], P[i * 3 + 1], P[i * 3 + 2], v); D[i * 3] = v.x; D[i * 3 + 1] = v.y; D[i * 3 + 2] = v.z; M.setXYZ(i, P[i * 3] + v.x, P[i * 3 + 1] + v.y, P[i * 3 + 2] + v.z); }
    tmp.computeVertexNormals(); const n1 = tmp.attributes.normal.array, DN = new Float32Array(nv * 3); for (let i = 0; i < nv * 3; i++) DN[i] = n1[i] - n0[i];
    g.morphAttributes.position.push(new THREE.BufferAttribute(D, 3)); g.morphAttributes.normal.push(new THREE.BufferAttribute(DN, 3));
  }
  return headGeo = g;
}

// skin that lets a little light through: red wraps around the terminator, and the rim catches the sky
function skinMaterial() {
  const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .5, metalness: 0, bumpMap: T().pores, bumpScale: .35, roughnessMap: null, sheen: .35, sheenRoughness: .55, sheenColor: new THREE.Color(1, .72, .6), specularIntensity: .7 });
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{ float nv=saturate(dot(normal,normalize(vViewPosition))); float lum=dot(reflectedLight.directDiffuse,vec3(.33)); outgoingLight += diffuseColor.rgb*vec3(.42,.10,.05)*(smoothstep(.0,.12,lum)*(1.-smoothstep(.12,.55,lum)))*.55; outgoingLight += diffuseColor.rgb*vec3(.9,.45,.32)*pow(1.-nv,3.)*.10; }
#include <opaque_fragment>`); };
  return m;
}

// expression = weights of the shapes + what brows, lids and mouth do
const FACES = {
  grin: { smile: 1.1, brow: .3, lid: .22, jaw: .2 }, shout: { frown: .9, lid: -.05, jaw: .95, brow: .1 }, smirk: { smile: .7, brow: .15, lid: .34, jaw: 0, tilt: .7 }, squint: { frown: .55, lid: .55, jaw: 0, smile: .15 }, strain: { frown: 1, lid: .42, jaw: .26, smile: .35, brow: -.1 }, pain: { frown: .8, lid: .85, jaw: .45, smile: .3 }, tired: { frown: .3, brow: .6, lid: .5, jaw: .16, smile: -.25 }, dizzy: { brow: .9, lid: .3, jaw: .38, tilt: .9, smile: .1 },
  neutral: { smile: .3, brow: .12, lid: -.05, jaw: 0 }, smile: { smile: .95, brow: .25, lid: .2, jaw: .14 }, smug: { smile: .62, brow: .1, lid: .42, jaw: 0, tilt: .5 }, angry: { frown: 1, brow: -.2, lid: .24, jaw: .2, smile: -.1 }, roar: { frown: 1, lid: 0, jaw: 1, brow: -.1 },
  shock: { brow: 1.2, lid: -.3, jaw: .6 }, hurt: { frown: .75, lid: .8, jaw: .4, smile: .3 }, laugh: { smile: 1.1, brow: .5, lid: .62, jaw: .62 }, sad: { frown: .5, brow: .9, lid: .35, smile: -.3 }, focus: { frown: .5, lid: .4, jaw: 0, smile: 0 }, dead: { lid: 1, jaw: .35, smile: -.2, brow: .2 }, proud: { smile: .75, brow: .45, lid: .3, jaw: .03 },
};

export function buildHead(rig) {
  const j = rig.j, g = new THREE.Group(); g.name = 'headSkin'; g.scale.setScalar(HEAD_SCALE); j.head.add(g);
  const geoS = skinGeometry(), skin = skinMaterial(), face = new THREE.Mesh(geoS, skin); face.name = 'face'; g.add(face); face.morphTargetInfluences = geoS.userData.names.map(() => 0);
  const mi = Object.fromEntries(geoS.userData.names.map((n, i) => [n, i]));
  // eyes
  const eyeM = new THREE.MeshPhysicalMaterial({ map: T().eye, roughness: .12, clearcoat: 1, clearcoatRoughness: .02 }), eyes = {}, lids = {}, brows = {};
  const lidM = new THREE.MeshPhysicalMaterial({ color: 0xdba386, roughness: .5, side: THREE.DoubleSide });
  const browM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7, side: THREE.DoubleSide });
  for (const [S, s] of [['L', 1], ['R', -1]]) {
    const e = eyes[S] = new THREE.Group(); e.position.set(s * EYE[0], EYE[1], EYE[2]); const ball = new THREE.Mesh(new THREE.SphereGeometry(1.16, 32, 24), eyeM); ball.name = 'ball'; ball.userData.noShadow = true; ball.rotation.y = 0; e.add(ball); g.add(e); j['eye' + S] = e;
    // three's sphere has u=.25 at +Z only after a turn: vertex(u) = (-cos(2pi u), ., sin(2pi u))
    const l = lids[S] = new THREE.Mesh(new THREE.SphereGeometry(1.2, 28, 10, 0, PI * 2, 0, PI * .5), lidM); l.position.copy(e.position); l.rotation.x = -.35; g.add(l);
    const b = brows[S] = new THREE.Mesh(buildBrow(s), browM); b.position.set(s * 3.0, 7.35, 8.62); b.rotation.y = s * .16; b.userData.noShadow = true; g.add(b); j['brow' + S] = b;
  }
  // teeth and the dark behind them
  const teethM = new THREE.MeshPhysicalMaterial({ color: 0xf1e9da, roughness: .25, clearcoat: .6 }), tp = [];
  const tooth = (x, y, w, h, z) => { const b = new THREE.SphereGeometry(.5, 10, 8), bp = b.attributes.position; for (let q = 0; q < bp.count; q++) { const f = (v) => Math.sign(v) * abs(2 * v) ** .5 * .5; bp.setXYZ(q, f(bp.getX(q)), f(bp.getY(q)), bp.getZ(q)); } b.scale(w * .97, h, .42); b.translate(x, y, z - .16 * x * x); tp.push(b.toNonIndexed()); };
  for (let i = -4; i < 4; i++) tooth((i + .5) * .49, -.98, .52, .98, 8.05); const upper = new THREE.Mesh(mergeGeometries(tp), teethM); g.add(upper); tp.length = 0;
  const jaw = new THREE.Group(); jaw.position.set(0, 2.2, -.5); g.add(jaw); j.jaw = jaw; for (let i = -4; i < 4; i++) tooth((i + .5) * .42, -1.95 - 2.2, .44, .8, 7.75 + .5); jaw.add(new THREE.Mesh(mergeGeometries(tp), teethM));
  const tong = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), new THREE.MeshPhysicalMaterial({ color: 0xa8433f, roughness: .35, clearcoat: .5 })); tong.scale.set(1.35, .42, 1.7); tong.position.set(0, -4.35, 6.9); jaw.add(tong);
  // hair
  const hair = new THREE.Mesh(hairGeo || (hairGeo = buildHair()), new THREE.MeshPhysicalMaterial({ vertexColors: true, map: T().strands, roughness: .52, bumpMap: T().strands, bumpScale: 1.4, sheen: .6, sheenRoughness: .35, sheenColor: new THREE.Color(0xd8a566), side: THREE.DoubleSide })); hair.name = 'hair'; g.add(hair); j.hair = hair;
  hair.material.map.colorSpace = THREE.NoColorSpace;
  const uni = { t: { value: 0 }, sway: { value: new THREE.Vector3() }, mess: { value: 0 } };
  hair.material.onBeforeCompile = (s) => { Object.assign(s.uniforms, { hT: uni.t, hS: uni.sway, hM: uni.mess }); s.vertexShader = 'uniform float hT; uniform vec3 hS; uniform float hM;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  { float k=clamp(uv.y/1.2,0.,1.); float f=k*k; transformed += hS*f*1.6 + vec3(sin(hT*1.7+position.x*.8),sin(hT*2.1+position.z*.7),cos(hT*1.5+position.y))*f*.07; transformed += normal*f*hM*(1.2+sin(position.x*9.+position.z*7.)*1.3); }`).replace('#include <uv_vertex>', '#include <uv_vertex>'); };
  // glasses
  const glasses = buildGlasses(); glasses.position.set(0, 4.98 * HEAD_SCALE, 9.75 * HEAD_SCALE); glasses.rotation.x = .03; j.head.add(glasses); j.glasses = glasses;

  const cur = { smile: .2, frown: 0, brow: 0, lid: .12, jaw: 0, tilt: 0 }; let target = 'neutral', until = 0, base = 'neutral', time = 0, talk = 0, blink = 0, nextBlink = 1.5, dmg = 0;
  const look = new THREE.Vector3(), lookL = new THREE.Vector3(), prev = new THREE.Vector3(), now = new THREE.Vector3(), vel = new THREE.Vector3(), sway = uni.sway.value, qh = new THREE.Quaternion(); let hasLook = false, dart = 0, dx = 0, dy = 0;
  const api = {
    group: g, glasses, face, hair, eyes, mats: [skin, lidM],
    expression(n, secs) { if (!FACES[n]) n = 'neutral'; target = n; if (secs) until = time + secs; else { base = n; until = 0; } },
    talk(k) { talk = k; }, lookAt(v) { if (v) { look.copy(v); hasLook = true; } else hasLook = false; },
    setDamage(k) { dmg = k; uni.mess.value = k * .55; glasses.userData.setCrack(k); },
    glow(k, c) { glasses.userData.setGlow(k, c); },
    lens(texture, amount = 1) { const u = glasses.userData.lensMat.uniforms; u.tMap.value = texture; u.tAmt.value = texture ? amount : 0; }, // a picture mirrored in both lenses
    glare(k) { glasses.userData.lensMat.uniforms.glare.value = k; },                                                                   // anime glasses blink() { blink = 1; },
    update(dt) {
      dt = min(max(dt || 0, 0), .1); time += dt; if (until && time > until) { target = base; until = 0; }
      const f = FACES[target], r = 1 - exp(-dt * 13); for (const k in cur) cur[k] += ((f[k] || 0) - cur[k]) * r;
      const m = face.morphTargetInfluences, tj = talk * (.35 + .3 * sin(time * 23) + .2 * sin(time * 37 + 1)), jo = clamp(cur.jaw + max(0, tj), 0, 1.15);
      m[mi.jaw] = jo - .1 * (1 - ss(0, .12, jo)); m[mi.smile] = cur.smile + talk * .12 * sin(time * 17); m[mi.frown] = max(0, cur.frown); m[mi.brow] = cur.brow * .8; jaw.rotation.x = jo * .36; jaw.visible = jo > .03; upper.visible = jo > .015;
      nextBlink -= dt; if (nextBlink < 0) { blink = 1; nextBlink = 1.4 + Math.random() * 3.6; } blink = max(0, blink - dt * 6.5);
      const bl = max(clamp(cur.lid, -.3, 1), sin(clamp(blink) * PI)); for (const S of ['L', 'R']) { const s = S === 'L' ? 1 : -1; lids[S].rotation.x = -.52 + bl * .97; const b = brows[S]; b.position.y = 7.35 + cur.brow * .75 - max(0, cur.frown) * .62 + (s > 0 ? cur.tilt * .5 : 0); b.position.z = 8.62 + max(0, cur.frown) * .2; b.rotation.z = s * (max(0, cur.frown) * .36 - cur.brow * .08); }
      dart -= dt; if (dart < 0) { dart = .5 + Math.random() * 1.6; dx = (Math.random() - .5) * .12; dy = (Math.random() - .5) * .07; }
      if (hasLook) { lookL.copy(look); j.head.worldToLocal(lookL); lookL.multiplyScalar(1 / HEAD_SCALE); const y = clamp(Math.atan2(lookL.x, max(20, lookL.z)), -.5, .5), p = clamp(-Math.atan2(lookL.y - EYE[1], max(20, hypot(lookL.x, lookL.z))), -.35, .35); for (const S of ['L', 'R']) { const e = eyes[S]; e.rotation.y += (y + dx - e.rotation.y) * min(1, dt * 22); e.rotation.x += (p + dy - e.rotation.x) * min(1, dt * 22); } }
      // the mop follows the head late
      j.head.getWorldPosition(now); if (prev.lengthSq() && dt > 0) { vel.copy(now).sub(prev).divideScalar(max(dt, .004)); j.head.getWorldQuaternion(qh).invert(); vel.applyQuaternion(qh).multiplyScalar(-.16).clampLength(0, 1.6); sway.lerp(vel, min(1, dt * 9)); } prev.copy(now);
      uni.t.value = time; glasses.userData.tick(time);
    },
  };
  api.update(.016);
  return api;
}
