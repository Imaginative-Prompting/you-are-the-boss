// Everything of Will Portcullis below the head, and his chair. Sculpted by notes/sdf/*.mjs, dressed here:
// cable-knit sweater, shirt, tie, flannels, argyle socks, penny loafers; a Chesterfield throne with his old PC built into its back.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ChairScreen } from './chairscreen.js';

async function bin(url) {
  const b = await (await fetch(url)).arrayBuffer(), n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o = 4 + n;
  h.geo = {};
  for (const p of h.parts) {
    const g = new THREE.BufferGeometry(), at = (T, off, k, norm) => new THREE.BufferAttribute(new T(b, o + off, p.n * k), k, norm);
    g.setAttribute('position', at(Float32Array, p.pos, 3)); g.setAttribute('normal', at(Int8Array, p.nor, 4, true)); g.setAttribute('color', at(Uint8Array, p.col, 4, true));
    if (p.uv !== undefined) g.setAttribute('uv', at(Float32Array, p.uv, 2));
    if (p.si !== undefined) { g.setAttribute('skinIndex', at(Uint8Array, p.si, 4)); g.setAttribute('skinWeight', at(Uint8Array, p.sw, 4, true)); }
    g.setIndex(new THREE.BufferAttribute(new (p.i32 ? Uint32Array : Uint16Array)(b, o + p.idx, p.ni), 1)); g.computeBoundingSphere(); g.name = p.name; h.geo[p.name] = g;
  }
  return h;
}
const load = async (f) => { try { return await bin(new URL('../../../assets/body/' + f, import.meta.url)); } catch (e) { console.error('[ceo body]', f, e); return null; } };
const [BODY, CHAIR] = await Promise.all([load('man.bin'), load('chair.bin')]);

// ---------------------------------------------------------------- textures, drawn once
const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); f(x, w, h); return c; };
const tex = (c, srgb = true, rep = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
function normalFrom(w, h, height, k) { // height(u,v) 0..1, tiles
  return canvas(w, h, (x) => { const d = x.createImageData(w, h), H = new Float32Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) H[j * w + i] = height(i / w, j / h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = H[j * w + (i + 1) % w] - H[j * w + (i + w - 1) % w], b = H[((j + 1) % h) * w + i] - H[((j + h - 1) % h) * w + i], nx = -a * k, ny = b * k, l = Math.hypot(nx, ny, 1), q = (j * w + i) * 4;
      d.data[q] = (nx / l * .5 + .5) * 255; d.data[q + 1] = (ny / l * .5 + .5) * 255; d.data[q + 2] = (1 / l * .5 + .5) * 255; d.data[q + 3] = 255; } x.putImageData(d, 0, 0); });
}
const fr = (x) => x - Math.floor(x);
const T = {};
function textures() {
  if (T.knit) return T;
  const N = 4; // stitches per tile: little Vs
  const knitH = (u, v) => { const a = fr(u * N), s = a < .5 ? a : 1 - a, y = fr(v * N + (a < .5 ? a : 1 - a) * 1.1 - .2); const across = Math.sin(Math.min(1, s * 2.05) * Math.PI), along = Math.pow(Math.sin(y * Math.PI), .55); return across * along + .05 * Math.sin((u * 3 + v * 5) * 40); };
  T.knit = tex(normalFrom(128, 128, knitH, 1.5), false);
  T.knitC = tex(canvas(128, 128, (x) => { const d = x.createImageData(128, 128); for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) { const h = knitH(i / 128, j / 128), c = 150 + 105 * Math.min(1, h * 1.15) - 12 * Math.random(), q = (j * 128 + i) * 4; d.data[q] = c; d.data[q + 1] = c * .985; d.data[q + 2] = c * .97; d.data[q + 3] = 255; } x.putImageData(d, 0, 0); }));
  T.flannel = tex(normalFrom(128, 128, (u, v) => .5 + .5 * Math.sin((u * 32 + v * 32) * Math.PI * 2) * .6 + .4 * Math.random(), .55), false);
  T.flannelC = tex(canvas(128, 128, (x) => { x.fillStyle = '#d8d8dc'; x.fillRect(0, 0, 128, 128); for (let i = 0; i < 2600; i++) { x.strokeStyle = Math.random() < .5 ? 'rgba(255,255,255,.16)' : 'rgba(20,22,30,.16)'; const a = Math.random() * 128, b = Math.random() * 128, r = Math.random() * 6.3; x.beginPath(); x.moveTo(a, b); x.lineTo(a + Math.cos(r) * 5, b + Math.sin(r) * 5); x.stroke(); } }));
  T.tie = tex(canvas(128, 128, (x) => { x.fillStyle = '#10264f'; x.fillRect(0, 0, 128, 128); x.lineWidth = 9; for (let i = -2; i < 5; i++) { x.strokeStyle = '#d9b154'; x.beginPath(); x.moveTo(i * 64 - 20, 140); x.lineTo(i * 64 + 140, -20); x.stroke(); x.lineWidth = 3; x.strokeStyle = '#e8e4d8'; x.beginPath(); x.moveTo(i * 64 - 4, 140); x.lineTo(i * 64 + 156, -20); x.stroke(); x.lineWidth = 9; } }));
  T.argyle = tex(canvas(128, 128, (x) => { x.fillStyle = '#17343d'; x.fillRect(0, 0, 128, 128); const dia = (c, X, Y) => { x.fillStyle = c; x.beginPath(); x.moveTo(X, Y - 62); x.lineTo(X + 32, Y); x.lineTo(X, Y + 62); x.lineTo(X - 32, Y); x.fill(); }; dia('#d98b2b', 32, 64); dia('#1f8f86', 96, 64); x.strokeStyle = '#f3ead2'; x.lineWidth = 2; x.setLineDash([5, 4]); for (const s of [1, -1]) for (let i = -2; i < 4; i++) { x.beginPath(); x.moveTo(i * 64, s > 0 ? 0 : 128); x.lineTo(i * 64 + 64, s > 0 ? 128 : 0); x.stroke(); } }));
  T.leather = tex(normalFrom(256, 256, (() => { const n = 20, q = Array.from({ length: n * n }, () => [Math.random(), Math.random()]); return (u, v) => { // grain: cells on a jittered grid, only the neighbours count
    const X = u * n, Y = v * n, i0 = Math.floor(X), j0 = Math.floor(Y); let a = 9, b = 9; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const c = q[((j0 + j + n) % n) * n + (i0 + i + n) % n], dx = i0 + i + c[0] - X, dy = j0 + j + c[1] - Y, d = dx * dx + dy * dy; if (d < a) { b = a; a = d; } else if (d < b) b = d; }
    return Math.min(1, (Math.sqrt(b) - Math.sqrt(a)) * 1.9); }; })(), 1.1), false);
  return T;
}
// ---------------------------------------------------------------- materials: baked AO sits in the vertex alpha, cloth gets a soft fuzzy rim
function mat(o, { fuzz = 0, fuzzC = '#ffffff', aoTint = '#241018', tri = 0, sss = 0 } = {}) {
  const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, ...o });
  m.onBeforeCompile = (s) => {
    s.uniforms.uFuzz = { value: new THREE.Color(fuzzC).multiplyScalar(fuzz) }; s.uniforms.uAoT = { value: new THREE.Color(aoTint) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vBao; varying vec3 vObj; varying vec3 vObN;').replace('#include <color_vertex>', '#ifdef USE_COLOR_ALPHA\n vColor = vec4(color.rgb, 1.); vBao = color.a;\n#else\n vBao = 1.;\n#endif\n vObj = position; vObN = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vBao; varying vec3 vObj; varying vec3 vObN; uniform vec3 uFuzz; uniform vec3 uAoT;')
      .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.a = opacity; diffuseColor.rgb *= mix(uAoT, vec3(1.), smoothstep(.05, .95, vBao));')
      .replace('#include <aomap_fragment>', `float bao = smoothstep(0., .9, vBao); reflectedLight.indirectDiffuse *= bao; reflectedLight.indirectSpecular *= bao * bao; reflectedLight.directSpecular *= mix(.35, 1., bao); reflectedLight.directDiffuse *= mix(.6, 1., bao);
        float fz = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 3.); reflectedLight.indirectDiffuse += uFuzz * fz * bao * (.25 + reflectedLight.directDiffuse * 1.6 + reflectedLight.indirectDiffuse);`);
    if (tri) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', `{ vec3 w = pow(abs(normalize(vObN)), vec3(4.)); w /= w.x + w.y + w.z; vec3 q = vObj * ${tri.toFixed(1)};
        vec2 a = (texture2D(normalMap, q.zy).xy * 2. - 1.) * w.x + (texture2D(normalMap, q.xz).xy * 2. - 1.) * w.y + (texture2D(normalMap, q.xy).xy * 2. - 1.) * w.z; a *= normalScale;
        vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition); vec3 t = normalize(cross(vec3(0., 1., .001), normal)), bt = cross(normal, t); normal = normalize(normal + t * a.x + bt * a.y); }`);
  };
  m.customProgramCacheKey = () => 'ceo' + tri + (o.sheen ? 's' : '');
  return m;
}
const M = {};
function materials() {
  if (M.sweater) return M;
  const t = textures(), rep = (x, a, b) => { x.repeat.set(a, b); return x; };
  M.sweater = mat({ color: '#a3182c', roughness: .93, normalMap: t.knit, map: t.knitC, normalScale: new THREE.Vector2(.75, .75), specularIntensity: .35 }, { fuzz: .75, fuzzC: '#ff7a78', aoTint: '#1c0208' });
  M.shirt = mat({ color: '#c9dcf4', roughness: .72, side: THREE.DoubleSide, specularIntensity: .4 }, { fuzz: .12, aoTint: '#8aa3c8' });
  M.tie = mat({ map: t.tie, roughness: .42, sheen: .6, sheenRoughness: .4, sheenColor: new THREE.Color('#8fb0ff') }, { fuzz: .1, aoTint: '#05070f' });
  M.pants = mat({ color: '#4a4f5c', roughness: .95, map: t.flannelC, normalMap: t.flannel, normalScale: new THREE.Vector2(.35, .35), specularIntensity: .3 }, { fuzz: .35, fuzzC: '#b9c6e6', aoTint: '#0a0b12' });
  M.sock = mat({ map: t.argyle, roughness: .95 }, { fuzz: .3, aoTint: '#05080c' });
  M.shoes = mat({ color: '#5a2413', roughness: .28, clearcoat: .7, clearcoatRoughness: .16 }, { aoTint: '#150502' });
  M.soles = mat({ color: '#1c120d', roughness: .7 }, {});
  M.skin = mat({ color: '#e8b294', roughness: .55, clearcoat: .12, clearcoatRoughness: .5 }, { fuzz: .35, fuzzC: '#ff9a80', aoTint: '#7a2a1e' });
  // chair
  M.leather = mat({ color: '#1b5640', roughness: .38, clearcoat: .45, clearcoatRoughness: .3, normalMap: t.leather, normalScale: new THREE.Vector2(.30, .30) }, { fuzz: .12, fuzzC: '#9fe0c0', aoTint: '#010604', tri: 9 });
  M.plastic = mat({ color: '#d8cfb4', roughness: .52, normalMap: t.leather, normalScale: new THREE.Vector2(.05, .05) }, { fuzz: .10, aoTint: '#3d3018', tri: 30 });
  M.dark = mat({ color: '#16171b', roughness: .5, metalness: .2 }, { aoTint: '#000000' });
  M.wood = mat({ color: '#4d2312', roughness: .3, clearcoat: .8, clearcoatRoughness: .12 }, { aoTint: '#120300' });
  M.black = new THREE.MeshStandardMaterial({ color: '#17181c', roughness: .45, metalness: .3 });
  M.chrome = new THREE.MeshPhysicalMaterial({ color: '#dfe5ee', roughness: .12, metalness: 1 });
  M.brass = new THREE.MeshPhysicalMaterial({ color: '#d9a441', roughness: .24, metalness: 1 });
  M.rubber = new THREE.MeshStandardMaterial({ color: '#0d0e11', roughness: .62 });
  return M;
}

// ---------------------------------------------------------------- the man
const E = new THREE.Euler();
export function dressBody(rig) {
  const { j } = rig, m = materials(), root = rig.root;
  for (const [S, s] of [['L', 1], ['R', -1]]) { // more finger joints than the rig came with
    const add = (n, p, x, y, z) => { const o = new THREE.Object3D(); o.name = n; o.position.set(x, y, z); j[p].add(o); j[n] = o; };
    j['thumb' + S].position.set(s * .036, -.028, .010); add('thumb2' + S, 'thumb' + S, s * .027, -.036, .012);
    j['fingers' + S].position.set(0, -.102, 0); add('fing2' + S, 'fingers' + S, 0, -.045, 0); add('index' + S, 'hand' + S, s * .033, -.100, 0); add('index2' + S, 'index' + S, 0, -.043, 0);
  }
  const curl = { L: [.25, 0], R: [.25, 0] };
  rig.setHand = (S, c = 0, p = 0) => {
    const s = S === 'L' ? 1 : -1, i = c * (1 - p); curl[S][0] = c; curl[S][1] = p;
    j['fingers' + S].rotation.x = -.06 - c * 1.35; j['fing2' + S].rotation.x = -.08 - c * 1.5; j['index' + S].rotation.x = -.04 - i * 1.3; j['index2' + S].rotation.x = -.05 - i * 1.5;
    j['thumb' + S].rotation.set(-c * .75, -s * c * .55, -s * c * .35); j['thumb2' + S].rotation.set(-.1 - c * .5, 0, -s * c * .55);
  };
  // bind in the sculpting pose, then give the joints back
  const keep = new Map(); for (const k in j) if (j[k] && j[k].isObject3D && k !== 'manSeat') keep.set(j[k], j[k].rotation.clone());
  for (const o of keep.keys()) o.rotation.set(0, 0, 0);
  for (const k in BODY.bind) if (j[k]) j[k].rotation.set(...BODY.bind[k]);
  rig.group.updateMatrixWorld(true);
  const sk = new THREE.Skeleton(BODY.bones.map((n) => j[n])), inv = new THREE.Matrix4().copy(j.hips.matrixWorld).invert().multiply(root.matrixWorld), meshes = {};
  for (const n in BODY.geo) {
    const o = new THREE.SkinnedMesh(BODY.geo[n], m[n]); o.name = 'ceo_' + n; o.frustumCulled = false;
    j.hips.add(o); inv.decompose(o.position, o.quaternion, o.scale); o.updateMatrixWorld(true); o.bind(sk, o.matrixWorld.clone());
    if (n === 'soles' || n === 'tie' || n === 'sock') o.userData.noShadow = true; meshes[n] = o;
  }
  for (const [o, r] of keep) o.rotation.copy(r);
  rig.group.updateMatrixWorld(true); rig.setHand('L', .3); rig.setHand('R', .3);
  // a coin in each loafer
  const coin = new THREE.CylinderGeometry(.0095, .0095, .003, 20); for (const S of ['L', 'R']) { const c = new THREE.Mesh(coin, m.brass); c.position.set(0, -.0275, .083); c.rotation.x = .42; c.userData.noShadow = true; j['foot' + S].add(c); }
  return { meshes, skeleton: sk };
}

// everything rigid that hangs on the same joint and has the same material becomes one mesh
function melt(out) {
  const groups = new Map(); for (const o of out.meshes) { if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.userData.keep || o.children.length || o.geometry.attributes.color) continue; const k = o.parent.uuid + o.material.uuid; (groups.get(k) || groups.set(k, []).get(k)).push(o); }
  for (const l of groups.values()) { if (l.length < 2) continue; const p = l[0].parent, g = mergeGeometries(l.map((o) => { o.updateMatrix(); const q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const a in q.attributes) if (a !== 'position' && a !== 'normal') q.deleteAttribute(a); q.applyMatrix4(o.matrix); return q; })); if (!g) continue;
    const m = new THREE.Mesh(g, l[0].material); m.name = l[0].name; m.userData.noShadow = l.every((o) => o.userData.noShadow); p.add(m); for (const o of l) { p.remove(o); out.meshes.splice(out.meshes.indexOf(o), 1); } out.meshes.push(m); }
}
// ---------------------------------------------------------------- the chair
export function dressChair(rig) {
  const { j } = rig, m = materials(), out = { meshes: [] }, add = (g, mm, p, o = {}) => { const x = new THREE.Mesh(g, mm); x.name = 'chair_' + (o.n || g.name || ''); if (o.p) x.position.set(...o.p); if (o.r) x.rotation.set(...o.r); if (o.ns) x.userData.noShadow = true; p.add(x); out.meshes.push(x); return x; };
  const lathe = (pts, n = 28) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), n);
  // chrome star, gas piston, twin casters
  add(lathe([[0, .165], [.036, .165], [.05, .158], [.058, .14], [.062, .118], [.05, .10], [0, .098]].reverse()), m.chrome, j.base, { n: 'hub' });
  const legG = (() => { const s = new THREE.Shape(); s.moveTo(-.027, -.012); s.quadraticCurveTo(-.03, .016, -.012, .020); s.lineTo(.012, .020); s.quadraticCurveTo(.03, .016, .027, -.012); s.lineTo(-.027, -.012); const g = new THREE.ExtrudeGeometry(s, { depth: .36, bevelEnabled: true, bevelThickness: .006, bevelSize: .004, bevelSegments: 3, steps: 14, curveSegments: 8 }), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i) / .36, k = 1.15 - .45 * z; p.setX(i, p.getX(i) * k); p.setY(i, p.getY(i) * k + .034 * Math.sin((1 - z) * 1.4) - .006 * z); } g.computeVertexNormals(); return g; })();
  const twin = lathe([[0, -.012], [.026, -.012], [.036, -.009], [.0385, 0], [.036, .009], [.026, .012], [0, .012]], 26), hood = new THREE.SphereGeometry(.036, 20, 10, 0, Math.PI * 2, 0, Math.PI * .48), cap = new THREE.CylinderGeometry(.015, .015, .052, 16);
  for (const y of rig.wheels) {
    const l = add(legG, m.chrome, j.base, { n: 'leg', p: [0, .112, 0] }); l.rotation.y = Math.atan2(y.position.x, y.position.z); l.translateZ(.045);
    const h = add(hood, m.black, y, { n: 'hood', p: [0, -.028, -.022], ns: 1 }); h.scale.set(.62, 1.12, 1.18); add(new THREE.CylinderGeometry(.008, .008, .05, 10), m.chrome, y, { n: 'stem', p: [0, .012, 0], ns: 1 });
    for (const s of [-1, 1]) { const w = add(twin, m.rubber, y.wheel, { n: 'wheel', p: [s * .021, 0, 0], r: [0, 0, Math.PI / 2] }); w.scale.setScalar(1.12); } add(cap, m.brass, y.wheel, { n: 'cap', r: [0, 0, Math.PI / 2], ns: 1 }).scale.set(1, 1.35, 1);
  }
  add(new THREE.CylinderGeometry(.036, .036, .26, 24), m.black, j.base, { n: 'sleeve', p: [0, .29, 0] });
  out.piston = add(new THREE.CylinderGeometry(.021, .021, .34, 20), m.chrome, j.seat, { n: 'piston', p: [0, -.26, 0] });
  add(new THREE.BoxGeometry(.20, .035, .26), m.black, j.seat, { n: 'plate', p: [0, -.125, -.01] });
  add(new THREE.CylinderGeometry(.007, .007, .22, 10), m.chrome, j.seat, { n: 'lever', p: [-.20, -.12, .05], r: [0, 0, Math.PI / 2], ns: 1 }); add(new THREE.SphereGeometry(.017, 14, 10), m.black, j.seat, { n: 'knob', p: [-.31, -.12, .05], ns: 1 });
  add(new THREE.TorusGeometry(.10, .008, 10, 32), m.chrome, j.seat, { n: 'spring', p: [0, -.16, 0], r: [Math.PI / 2, 0, 0], ns: 1 });
  const map = { seat: [j.seat, 'leather'], backL: [j.back, 'leather'], frame: [j.back, 'wood'], crt: [j.back, 'plastic'], pc: [j.back, 'plastic'], holes: [j.back, 'dark'], armL: [j.armrestL, 'leather'], armR: [j.armrestR, 'leather'], postL: [j.armrestL, 'wood'], postR: [j.armrestR, 'wood'] };
  if (CHAIR) for (const n in CHAIR.geo) if (map[n]) add(CHAIR.geo[n], m[map[n][1]], map[n][0], { n });
  // brass nails along every edge of the leather
  if (CHAIR && CHAIR.nails) for (const [k, list] of Object.entries(CHAIR.nails)) { const g = new THREE.SphereGeometry(.0088, 8, 3, 0, Math.PI * 2, 0, Math.PI * .5), im = new THREE.InstancedMesh(g, m.brass, list.length), q = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3(); list.forEach((v, i) => { q.position.set(v[0], v[1], v[2]); q.quaternion.setFromUnitVectors(up, d.set(v[3], v[4], v[5])); q.scale.set(1, .8, 1); q.updateMatrix(); im.setMatrixAt(i, q.matrix); }); im.name = 'chair_nails'; im.userData.noShadow = true; im.frustumCulled = false; j[k].add(im); out.meshes.push(im); }
  out.screen = new ChairScreen(j.back, m, add);
  // power and monitor cables into the seat, and the old ball mouse still hanging from its cord: it swings when he spins
  const V = (a) => new THREE.Vector3(...a), tube = (pts, r, n = 40) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V)), n, r, 7);
  add(tube([[.11, .30, -.10], [.232, .27, -.12], [.246, .19, -.13], [.225, .13, -.12], [.15, .06, -.10], [.08, -.02, -.02]], .0058), m.rubber, j.back, { n: 'cable', ns: 1 });
  add(tube([[-.12, .13, -.12], [-.19, .06, -.15], [-.10, .015, -.19], [.02, .03, -.17], [.05, -.03, -.05]], .0075), m.rubber, j.back, { n: 'cable2', ns: 1 });
  const mouse = new THREE.Group(); mouse.name = 'chair_mouse'; const mg = new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI * .5); mg.scale(.030, .021, .052);
  const mb = add(mg, M.plastic2, mouse, { n: 'mouse', ns: 1 }); mb.rotation.x = 0; add(new THREE.CylinderGeometry(.0105, .0105, .006, 18), m.rubber, mouse, { n: 'ball', p: [0, -.002, -.006], ns: 1 }); add(new THREE.BoxGeometry(.0022, .012, .040), m.black, mouse, { n: 'split', p: [0, .0145, .022], ns: 1 });
  const N = 9, cg = new THREE.CylinderGeometry(.0042, .0042, 1, 6), cord = new THREE.InstancedMesh(cg, M.plastic2, N - 1); cord.name = 'chair_cord'; cord.frustumCulled = false; cord.userData.noShadow = true; const hook = new THREE.Object3D(); hook.position.set(-.205, .150, -.15); j.back.add(hook); rig.group.add(cord, mouse); out.meshes.push(cord, mouse);
  const P = Array.from({ length: N }, () => new THREE.Vector3()), O = Array.from({ length: N }, () => new THREE.Vector3()), im = new THREE.Matrix4(), a = new THREE.Vector3(), d = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), sc = new THREE.Vector3(), mt = new THREE.Matrix4(); let live = false;
  out.swing = (dt) => { // rope in world space
    const L = .50 * rig.scale / (N - 1); hook.getWorldPosition(a); if (!live || a.distanceToSquared(P[0]) > 9) { for (let i = 0; i < N; i++) { P[i].copy(a); P[i].y -= i * L; O[i].copy(P[i]); } live = true; }
    dt = Math.min(dt, .033); if (dt <= 0) return; P[0].copy(a); for (let i = 1; i < N; i++) { d.copy(P[i]).sub(O[i]).multiplyScalar(.985); O[i].copy(P[i]); P[i].add(d); P[i].y -= 14 * dt * dt; }
    for (let k = 0; k < 6; k++) for (let i = 1; i < N; i++) { d.copy(P[i]).sub(P[i - 1]); const l = d.length() || 1, e = (l - L) / l; if (i === 1) P[i].addScaledVector(d, -e); else { P[i - 1].addScaledVector(d, e * .5); P[i].addScaledVector(d, -e * .5); } if (P[i].y < .05) P[i].y = .05; }
    im.copy(rig.group.matrixWorld).invert(); for (let i = 1; i < N; i++) { d.copy(P[i]).sub(P[i - 1]); const l = d.length() || 1; q.setFromUnitVectors(up, d.multiplyScalar(1 / l)); mt.compose(a.copy(P[i]).add(P[i - 1]).multiplyScalar(.5), q, sc.set(rig.scale, l * 1.05, rig.scale)).premultiply(im); cord.setMatrixAt(i - 1, mt); } cord.instanceMatrix.needsUpdate = true;
    d.copy(P[N - 1]).sub(P[N - 2]).normalize(); q.setFromUnitVectors(sc.set(0, 0, -1), d); mt.compose(P[N - 1], q, sc.setScalar(rig.scale)).premultiply(im); mt.decompose(mouse.position, mouse.quaternion, mouse.scale);
    cord.visible = mouse.visible = rig.j.chair.visible !== false && j.back.visible !== false && out.screen.mesh.visible; // gone with this chair when another one is chosen
  };
  melt(out);
  return out;
}

export function dressCEO(rig, G) {
  const body = BODY ? dressBody(rig) : null, chair = dressChair(rig);
  rig.screen = chair.screen;
  return { ...body, chair, mats: M, screen: chair.screen, update(dt, loco) { chair.screen.update(dt, G, loco); chair.swing(dt); } };
}
