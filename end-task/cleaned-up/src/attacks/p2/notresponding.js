// NOT RESPONDING (s40, slot grab/f). A window hangs, and he drags it straight through the room.
// The hung window ploughs across the floor where YOU steer it (stick / WASD while it slides), and leaves the classic trail of copies.
// The copies stand as walls: no walking through, only a roll gets past. HOLD = he waits with it, press again while it slides = he drags on. Then it hangs for a beat, and
// one copy after the other crashes along the whole path, and the last one gets the answer everybody knows: [End Task], a dialog the size of a wall.
// How a good one beats it: roll THROUGH the window (not away from it), stay near where it started, that end crashes first and is safe first.
import * as THREE from 'three';

const W = 4.64, H = 2.9, MAX = 44, STEP = .92;          // a pane, how many, how far apart
const SPEED = 15.5, STEER = 3.3, HOME = 1.2;            // m/s, rad/s with the stick, rad/s by itself
const MIN = 1.05, LONG = 2.3;                           // a drag in seconds, and how long you can stretch it by pressing again
const HANG = .5, DW = 6.6, DH = 3.9;                    // the beat of silence, the last dialog

const wrap = a => { a = (a + Math.PI) % (Math.PI * 2); if (a < 0) a += Math.PI * 2; return a - Math.PI; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const back = k => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
const smooth = k => k * k * (3 - 2 * k);

// ───────────────────────────── what it looks like. Built once, reused for ever.
let V = null;
function bevel(c, x, y, w, h, up = true, t = 3) {
  c.fillStyle = up ? '#ffffff' : '#6e6e6e'; c.fillRect(x, y, w, t); c.fillRect(x, y, t, h);
  c.fillStyle = up ? '#4b4b4b' : '#ffffff'; c.fillRect(x, y + h - t, w, t); c.fillRect(x + w - t, y, t, h);
}
function button(c, x, y, w, h, txt, px, focus) {
  c.fillStyle = '#c0c0c0'; c.fillRect(x, y, w, h); if (focus) { c.fillStyle = '#000'; c.fillRect(x - 4, y - 4, w + 8, h + 8); c.fillStyle = '#c0c0c0'; c.fillRect(x, y, w, h); }
  bevel(c, x, y, w, h, true, 4);
  c.fillStyle = '#000'; c.font = `bold ${px}px Tahoma, Verdana, Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, x + w / 2, y + h / 2 + 1);
  if (focus) { c.strokeStyle = '#000'; c.setLineDash([4, 4]); c.lineWidth = 2; c.strokeRect(x + 12, y + 12, w - 24, h - 24); c.setLineDash([]); }
}
function titleBar(c, x, y, w, h, txt, dead) {
  const g = c.createLinearGradient(x, 0, x + w, 0);
  if (dead) { g.addColorStop(0, '#7d8494'); g.addColorStop(1, '#c3c8d2'); } else { g.addColorStop(0, '#000080'); g.addColorStop(1, '#1f8be0'); }
  c.fillStyle = g; c.fillRect(x, y, w, h);
  c.fillStyle = '#fff'; c.font = `bold ${Math.round(h * .62)}px Tahoma, Verdana, Arial, sans-serif`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(txt, x + 14, y + h / 2 + 2);
  const b = h - 14; ['_', '□', '✕'].forEach((s, i) => button(c, x + w - (3 - i) * (b + 5) - 4, y + 7, b, b, s, b * .6));
}
function paneTexture() {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 704; const c = cv.getContext('2d');
  // chrome: alpha 1. glass: low alpha, the shader makes it frosted
  c.fillStyle = 'rgba(214,232,255,.10)'; c.fillRect(0, 0, 1024, 640);
  c.fillStyle = 'rgba(255,255,255,.5)'; c.font = '600 34px Tahoma, Verdana, Arial, sans-serif'; c.textBaseline = 'middle';
  ['Dear valued colleague,', '', 'it has been a journey.', 'Please find attached: a box.', '', 'We are a family. (Read only)'].forEach((s, i) => c.fillText(s, 60, 190 + i * 58));
  c.fillStyle = 'rgba(255,255,255,.28)'; for (let i = 0; i < 3; i++) c.fillRect(60, 548 + i * 16, 500 - i * 130, 5);
  c.fillStyle = '#c0c0c0'; c.fillRect(0, 0, 1024, 12); c.fillRect(0, 0, 12, 640); c.fillRect(1012, 0, 12, 640); c.fillRect(0, 600, 1024, 40); c.fillRect(0, 76, 1024, 40);
  bevel(c, 0, 0, 1024, 640, true, 5); bevel(c, 12, 116, 1000, 486, false, 4); bevel(c, 14, 606, 640, 28, false, 3); bevel(c, 664, 606, 344, 28, false, 3);
  titleBar(c, 12, 12, 1000, 64, 'goodbye_FINAL_v2.doc');
  c.fillStyle = '#000'; c.font = '30px Tahoma, Verdana, Arial, sans-serif'; c.textAlign = 'left'; let x = 28;
  for (const m of ['File', 'Edit', 'View', 'Layoffs', 'Help']) { c.fillText(m, x, 98); const w = c.measureText(m).width; c.fillRect(x, 113, c.measureText(m[0]).width, 2); x += w + 34; }
  c.font = '20px Tahoma, Verdana, Arial, sans-serif'; c.fillText('Page 1 of 1   Years 11   Unsaved', 26, 621);
  titleBar(c, 12, 640, 1000, 64, 'goodbye_FINAL_v2.doc (Not Responding)', true);
  return tex(cv);
}
function dialogTexture() {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 605; const c = cv.getContext('2d');
  c.fillStyle = '#c0c0c0'; c.fillRect(0, 0, 1024, 605); bevel(c, 0, 0, 1024, 605, true, 7);
  titleBar(c, 14, 14, 996, 74, 'End Task - EMPLOYEE.EXE');
  const g = c.createRadialGradient(128, 210, 10, 140, 226, 74); g.addColorStop(0, '#ff6a6a'); g.addColorStop(1, '#c00000'); c.fillStyle = g; c.beginPath(); c.arc(140, 226, 70, 0, 7); c.fill();
  c.strokeStyle = '#fff'; c.lineWidth = 19; c.lineCap = 'round'; c.beginPath(); c.moveTo(112, 198); c.lineTo(168, 254); c.moveTo(168, 198); c.lineTo(112, 254); c.stroke();
  c.fillStyle = '#000'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.font = 'bold 50px Tahoma, Verdana, Arial, sans-serif'; c.fillText('This employee is not', 250, 178); c.fillText('responding.', 250, 240);
  c.font = '35px Tahoma, Verdana, Arial, sans-serif'; c.fillText('If you end them now, they will lose', 250, 320); c.fillText('any unsaved career.', 250, 366);
  button(c, 250, 446, 330, 96, 'End Task', 44, true); button(c, 626, 446, 300, 96, 'Wait', 44);
  return tex(cv);
}
function tex(cv) { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; }

// one pane, already broken into prisms: the crash happens in the vertex shader, so 44 panes are two draw calls
function brokenPane() {
  let s = 7; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const nx = 6, ny = 4, P = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) P.push([(i / nx - .5) * W + (i && i < nx ? (rnd() - .5) * .5 : 0), (j / ny) * H + (j && j < ny ? (rnd() - .5) * .42 : 0)]);
  const pos = [], nor = [], uv = [], aC = [], aR = [], aE = [], h = .035;
  const tri = (A, B, C) => {
    const cx = (A[0] + B[0] + C[0]) / 3, cy = (A[1] + B[1] + C[1]) / 3, r = [rnd(), rnd(), rnd()];
    const v = (p, z, n, e, u) => { pos.push(p[0], p[1], z); nor.push(...n); uv.push(u, p[1] / H); aC.push(cx, cy, 0); aR.push(...r); aE.push(e); };
    const U = p => p[0] / W + .5;
    for (const p of [A, B, C]) v(p, h, [0, 0, 1], 0, U(p));
    for (const p of [A, C, B]) v(p, -h, [0, 0, -1], 0, 1 - U(p));                    // the back reads the right way round too
    for (const [p, q] of [[A, B], [B, C], [C, A]]) { const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy), n = [dy / l, -dx / l, 0]; for (const [a, z] of [[p, h], [p, -h], [q, h], [q, h], [p, -h], [q, -h]]) v(a, z, n, 1, U(a)); }
  };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = P[j * (nx + 1) + i], b = P[j * (nx + 1) + i + 1], c = P[(j + 1) * (nx + 1) + i + 1], d = P[(j + 1) * (nx + 1) + i]; if (rnd() < .5) { tri(a, b, c); tri(a, c, d); } else { tri(a, b, d); tri(b, c, d); } }
  const g = new THREE.BufferGeometry();
  for (const [n, a, k] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['aC', aC, 3], ['aR', aR, 3], ['aE', aE, 1]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
  return g;
}
const VS = /* glsl */`
attribute vec3 aC; attribute vec3 aR; attribute float aE; attribute vec4 aT;   // aT: born, hung, crash, seed
uniform float uT; varying vec2 vUv; varying float vE, vHung, vPre, vHot, vNew; varying vec3 vN, vW;
mat3 rot(vec3 a, float t){ float c=cos(t), s=sin(t), k=1.-c; return mat3(c+a.x*a.x*k, a.y*a.x*k+a.z*s, a.z*a.x*k-a.y*s, a.x*a.y*k-a.z*s, c+a.y*a.y*k, a.z*a.y*k+a.x*s, a.x*a.z*k+a.y*s, a.y*a.z*k-a.x*s, c+a.z*a.z*k); }
void main(){
  vUv = uv; vE = aE; float t = uT - aT.z, age = uT - aT.x;
  vHung = smoothstep(0., .1, uT - aT.y); vPre = smoothstep(-.42, 0., t) * step(t, 0.); vHot = step(0., t) * exp(-max(t, 0.) * 5.); vNew = exp(-max(age, 0.) * 9.);
  vec3 p = position, n = normal; float b = clamp(age / .1, 0., 1.);
  p.xy = (p.xy - vec2(0., 1.45)) * mix(.8, 1., b) * (1. + vNew * .05) + vec2(0., 1.45); p *= step(0., age);
  p.x += sin(uT * 95. + aT.w * 40.) * .05 * vPre; p.z += sin(uT * 77. + aT.w * 9.) * .07 * vPre;
  if (t > 0.) {
    float k = 1. - smoothstep(.55, 1.15, t + aR.x * .3); mat3 m = rot(normalize(aR - .5 + .001), t * (5. + aR.y * 15.));
    vec3 v = vec3(aC.x * 1.9 + (aR.x - .5) * 4., 1.5 + aR.y * 6.5, (aR.z - .5) * 15.), c = aC + v * (1. - exp(-t * 2.2)) / 2.2 * 1.6; c.y -= 9.5 * t * t;
    float f = .05 + aR.x * .05; if (c.y < f) c.y = f + (f - c.y) * .06 * max(0., 1. - t);
    p = c + m * (position - aC) * k; n = m * n;
  }
  if (aE > .5 && t < 0.) p = aC;
  vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * n);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const FS = /* glsl */`
uniform sampler2D uMap; uniform float uT, uGlass; varying vec2 vUv; varying float vE, vHung, vPre, vHot, vNew; varying vec3 vN, vW;
void main(){
  float y = 1. - vUv.y, ty = y * 640. / 704.;                                            // window at the top of the atlas, the grey title bar under it
  if (vHung > .5 && y > .018 && y < .119) ty = (y * 640. + 628.) / 704.;
  vec4 m = texture2D(uMap, vec2(vUv.x, 1. - ty)); float chrome = step(.8, m.a);
  vec3 V = normalize(cameraPosition - vW); float f0 = clamp(1. - abs(dot(normalize(vN + vec3(1e-5)), V)), 0., 1.), fr = f0 * f0 * f0, g = dot(m.rgb, vec3(.3, .6, .1));
  vec3 HOT = vec3(1., .06, .2), ICE = vec3(.45, .78, 1.);
  float beat = .5 + .5 * sin(uT * 42.);
  if (uGlass < .5) {
    if (vE < .5 && chrome < .5) discard;
    vec3 c = m.rgb * (.55 + .5 * abs(vN.y) + .25 * fr); c = mix(c, vec3(g * .35 + .3), vHung * .55);
    if (vE > .5) c = ICE * (.5 + 2.2 * vHot + .8 * vNew);
    c += HOT * vPre * (.35 + 1.5 * vPre * beat) + vec3(1., .85, .9) * vHot * 3. + ICE * vNew * .8;
    gl_FragColor = vec4(c, 1.);
  } else {
    if (vE > .5 || chrome > .5) discard;
    float a = .05 + m.a * .42 + fr * .25 + vHung * .1 + vPre * .16;
    vec3 c = mix(ICE * .5, vec3(.8), vHung * .6) + m.a * .5 + ICE * vNew * .7 + HOT * vPre * (.4 + 1.6 * beat * vPre) + vec3(1., .9, .95) * vHot * 2.5;
    // a light bar crawls over the glass while it waits
    c += ICE * smoothstep(.05, 0., abs(fract(uT * .8 - vUv.y * .5 - vUv.x * .3) - .5)) * .35 * (1. - vPre);
    gl_FragColor = vec4(c * a, a);
  }
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
// the lane on the floor: marching ants first, then it burns down like a fuse from the start to the end
const RVS = /* glsl */`attribute vec2 aP; varying vec2 vP; void main(){ vP = aP; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const RFS = /* glsl */`
uniform float uT, uLen, uStart, uFuse, uBorn, uEnd, uNow; varying vec2 vP;
void main(){
  float s = vP.x, e = abs(vP.y), ants = step(.5, fract(s * .9 - uT * 2.6));
  float tc = uStart + s / max(uLen, .1) * uFuse, d = uT - tc;                            // when this spot goes off
  float near = uStart > 0. ? smoothstep(-.6, -.02, d) * step(d, 0.) : 0., gone = uStart > 0. ? step(0., d) * exp(-max(d, 0.) * 6.) : 0., left = uStart > 0. ? step(d, 0.) : 1.;
  vec3 ICE = vec3(.55, .85, 1.), HOT = vec3(1., .07, .22);
  float edge = smoothstep(.9, .93, e) * step(e, .99);
  float fill = (.10 + .10 * step(.5, fract(s * .5 + vP.y * 1.1))) * (1. - smoothstep(.0, .95, e) * .4);
  float clk = step(uNow, uT) * exp(-max(uT - uNow, 0.) * 7.);
  vec3 c = vec3(1.) * clk * (.5 + edge * 2.) + ICE * (edge * ants * 1.7 + fill * .75) * left + HOT * near * (1.1 + edge * 2.5) + vec3(1., .75, .8) * gone * 2.4;
  float a = clamp((edge * ants * .95 + fill) * left + near * .65 + gone + clk * .5, 0., 1.) * clamp((uT - uBorn) / .15, 0., 1.) * (1. - smoothstep(uEnd - .3, uEnd, uT));
  if (a < .004) discard; gl_FragColor = vec4(c * a, a * .8);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
function cursorMesh() {
  const pts = [[0, 0], [0, -17], [3.9, -13.3], [6.6, -19.8], [9.4, -18.6], [6.8, -12.3], [12.2, -12.3]], k = .125;
  const shape = (grow) => { const cx = 3.6, cy = -10.6, s = new THREE.Shape(); pts.forEach(([x, y], i) => { const X = (cx + (x - cx) * grow) * k, Y = (cy + (y - cy) * grow) * k; i ? s.lineTo(X, Y) : s.moveTo(X, Y); }); return s; };
  const g = new THREE.Group(), blk = new THREE.MeshStandardMaterial({ color: 0x05060a, roughness: .3, metalness: .2 }), wht = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xdfeaff, emissiveIntensity: .85, roughness: .35 });
  const a = new THREE.Mesh(new THREE.ExtrudeGeometry(shape(1), { depth: .16, bevelEnabled: true, bevelThickness: .04, bevelSize: .07, bevelSegments: 2 }), blk);
  const b = new THREE.Mesh(new THREE.ExtrudeGeometry(shape(.86), { depth: .3, bevelEnabled: true, bevelThickness: .02, bevelSize: .02, bevelSegments: 1 }), wht); b.position.z = -.07;
  g.add(a, b); return g;
}
function build(G) {
  const geo = brokenPane(), map = paneTexture(), aT = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); aT.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aT', aT);
  const uT = { value: 0 }, mk = glass => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { uMap: { value: map }, uT, uGlass: { value: glass } }, side: THREE.DoubleSide, transparent: !!glass, depthWrite: !glass, ...(glass ? { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } : {}) });
  const root = new THREE.Group(); root.name = 'notresponding'; root.visible = false;
  const frame = new THREE.InstancedMesh(geo, mk(0), MAX), glass = new THREE.InstancedMesh(geo, mk(1), MAX); glass.instanceMatrix = frame.instanceMatrix; frame.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  for (const m of [frame, glass]) { m.frustumCulled = false; m.castShadow = m.receiveShadow = false; root.add(m); } glass.renderOrder = 6;
  // the lane
  const N = MAX + 2, rg = new THREE.BufferGeometry(), rp = new THREE.BufferAttribute(new Float32Array(N * 2 * 3), 3), ra = new THREE.BufferAttribute(new Float32Array(N * 2 * 2), 2), ix = [];
  rp.setUsage(THREE.DynamicDrawUsage); ra.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < N - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  rg.setAttribute('position', rp); rg.setAttribute('aP', ra); rg.setIndex(ix); rg.setDrawRange(0, 0);
  const lane = new THREE.Mesh(rg, new THREE.ShaderMaterial({ vertexShader: RVS, fragmentShader: RFS, uniforms: { uT, uLen: { value: 1 }, uStart: { value: 0 }, uFuse: { value: 1 }, uNow: { value: 1e9 }, uBorn: { value: 0 }, uEnd: { value: 60 } }, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
  lane.frustumCulled = false; lane.renderOrder = 3; root.add(lane);
  // the last dialog, hinged at its bottom edge
  const dlg = new THREE.Group(), dt = dialogTexture(), face = new THREE.MeshStandardMaterial({ map: dt, emissive: 0xffffff, emissiveMap: dt, emissiveIntensity: .55, roughness: .5 }), side = new THREE.MeshStandardMaterial({ color: 0xb8bcc6, roughness: .35, metalness: .3 });
  const box = new THREE.Mesh(new THREE.BoxGeometry(DW, DH, .34), [side, side, side, side, face, face]); box.position.y = DH / 2; box.castShadow = true; dlg.add(box); dlg.visible = false; root.add(dlg);
  const cur = cursorMesh(); cur.visible = false; root.add(cur);
  V = { G, root, frame, glass, aT, uT, lane, rp, ra, dlg, box, face, cur, until: 0, born: 0, id: 0, nil: new THREE.Object3D() };
  // it outlives the attack by itself: shards keep falling while he is already doing the next thing
  frame.onBeforeRender = () => { uT.value = G.t; if (G.t > V.until || G.t < V.born - 1) queueMicrotask(() => { V.root.visible = false; }); };
  G.scene.add(root); return V;
}
const E = new THREE.Euler(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), P3 = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);

export default {
  id: 'notresponding', name: 'NOT RESPONDING', phase: 2, btn: 'range', dir: 's', cd: 15, move: 0,
  desc: 'Drag a hung window through the room: YOU steer it. Hold = wait with it. Press again while it slides = drag on. Then every copy it left crashes.',
  tip: 'NOWHERE TO GO: draw the wall round behind them. The last dialog falls on whoever ROLLED AWAY.',
  init(G) { if (!G.headless && !V) build(G); }, warm(G) { if (!G.headless && !V) build(G); }, prewarm(G) { if (G.headless) return null; if (!V) build(G); return V.root; },
  *run(G, b, A) {
    const vis = !G.headless; if (vis && !V) build(G); if (vis && V.root.parent !== G.scene) G.scene.add(V.root);
    const e = A.target, st = { hit: 0, total: 0 }, id = G.t; let launched = false;
    const cap = d => Math.max(4, Math.min(d, 60 - st.total)), clicks = () => { st.hit = G.t; st.total += 24; A.sfx('dragwindow-shatter', { vol: .5 }); };
    let copies = [], yaw = b.yaw, x, z, s = 0;                        // {x,z,yaw,s,crash}
    try {
      // ── WINDUP. The coil rears, a window pops open in front of it, the arrow takes it by the title bar. HOLD = it waits
      A.pose('rear', .4); A.say((G.pick || (a => a[0]))(LINES)); A.track(2.6); A.sfx('clip-rise');
      if (vis) { const u = V.lane.material.uniforms; V.id = id; V.root.visible = true; V.born = id; V.until = id + 30; V.dlg.visible = false; V.cur.visible = true; u.uStart.value = 0; u.uBorn.value = id; u.uEnd.value = id + 60; u.uNow.value = 1e9; V.lane.geometry.setDrawRange(0, 0); for (let i = 0; i < MAX; i++) V.aT.setXYZW(i, 1e9, 1e9, 1e9, Math.random()); V.aT.setX(0, id + .08); V.aT.needsUpdate = true; }
      const put = (i, X, Z, Y, born, lean = 0) => { if (!vis || i >= MAX) return; M.compose(P3.set(X, .04, Z), Q.setFromEuler(E.set(lean, Y, 0, 'YXZ')), ONE); V.frame.setMatrixAt(i, M); V.frame.instanceMatrix.needsUpdate = true; if (born !== undefined) { V.aT.setX(i, born); V.aT.needsUpdate = true; } };
      // the arrow hangs on the title bar, on the side the boss (and the camera) sees
      const arrow = (X, Z, Y, k = 1, press = 0) => { if (!vis) return; const c = V.cur, sx = Math.cos(Y), sz = -Math.sin(Y), o = .5 - press * .3; c.position.set(X - Math.sin(Y) * o - sx * 1.1, H + .1 + (1 - k) * 3, Z - Math.cos(Y) * o - sz * 1.1); c.rotation.set(.14, Y + Math.PI, .1 + press * .12); c.scale.setScalar(.66 * (.6 + .4 * k)); };
      const ribbon = extra => { if (!vis) return; const L = extra ? [...copies, extra] : copies, n = Math.min(L.length, MAX + 2); for (let i = 0; i < n; i++) { const c = L[i], hx = Math.cos(c.yaw) * 2.45, hz = -Math.sin(c.yaw) * 2.45; V.rp.setXYZ(i * 2, c.x - hx, .025, c.z - hz); V.rp.setXYZ(i * 2 + 1, c.x + hx, .025, c.z + hz); V.ra.setXY(i * 2, c.s, -1); V.ra.setXY(i * 2 + 1, c.s, 1); } V.rp.needsUpdate = V.ra.needsUpdate = true; V.lane.geometry.setDrawRange(0, Math.max(0, n - 1) * 6); V.lane.material.uniforms.uLen.value = Math.max(1, L[n - 1]?.s || 1); };
      const aim = (k, lean) => { yaw = b.yaw; x = b.pos.x + Math.sin(yaw) * 3.1; z = b.pos.z + Math.cos(yaw) * 3.1; put(0, x, z, yaw, undefined, lean); arrow(x, z, yaw, smooth(clamp(k * 2.2, 0, 1)), k > .8 ? 1 : 0); const r = 10 * smooth(clamp(k, 0, 1)); copies = [{ x, z, yaw, s: 0 }]; ribbon({ x: x + Math.sin(yaw) * r, z: z + Math.cos(yaw) * r, yaw, s: r }); };
      const w0 = A.windup(.7); let r0 = w0.next(), T = G.t;
      while (!r0.done) { const k = (G.t - T) / .7; aim(k, -.1 * smooth(clamp(k, 0, 1)) + (k > 1 ? Math.sin(G.t * 60) * .012 : 0)); r0 = w0.next((yield) || G.dt); }

      // ── CLICK. From here it's honest: .3 s, and it bites
      A.track(0); b.trackRate = 0; A.pose('hook', .16); A.sfx('balloon-click', { vol: .8 }); if (vis) V.lane.material.uniforms.uNow.value = G.t;
      const T1 = G.t + .3, tag = { group: 'drag', gap: 9, dmg: 24, kb: 6, why: 'NOWHERE TO GO', onHit: clicks };
      A.strike({ ...tag, shape: 'line', at: { x: x - Math.sin(yaw) * 1.8, z: z - Math.cos(yaw) * 1.8 }, yaw, len: 4.2, w: W, delay: .3, mark: false, fx: false });
      while (G.t < T1 - 1e-4) { const k = 1 - (T1 - G.t) / .3; put(0, x - Math.sin(yaw) * .5 * smooth(k), z - Math.cos(yaw) * .5 * smooth(k), yaw, undefined, -.1 - .16 * smooth(k)); arrow(x - Math.sin(yaw) * .5 * k, z - Math.cos(yaw) * .5 * k, yaw, 1, 1); yield; }

      // ── DRAG. It goes where you steer it. Every 92 cm one more of it stays behind.
      A.pose('point', .12); A.sfx('dragwindow-drag'); A.shake(.35, .25); G.post?.fx?.punch?.(.35);
      copies = [{ x, z, yaw, s: 0 }]; put(0, x, z, yaw); let n = 1, slow = -1, again = false;
      const p = A.shoot({ ...tag, from: { x, y: 1.1, z }, vel: { x: Math.sin(yaw) * SPEED, y: 0, z: Math.cos(yaw) * SPEED }, r: 1.95, life: LONG + .4, pierce: true, align: false, mesh: vis ? V.nil : null });
      try {
        while (true) {
          const t = G.t - T1, dt = G.dt || 1 / 60; if (!A.holding) again = true; if (t >= LONG || n >= MAX - 1 || (t >= MIN && !(A.holding && again))) break;
          // the stick first, otherwise it leans towards them by itself
          const w = b.wish ? b.wish() : { l: 0 }; let want = yaw, rate = 0;
          if (w.l > .3) { want = Math.atan2(w.x, w.z); rate = STEER; } else if (e && e.pos && !st.hit) { want = Math.atan2(e.pos.x - x, e.pos.z - z); rate = HOME * (Math.abs(wrap(want - yaw)) > 1.9 ? 1.6 : 1); }
          yaw = wrap(yaw + clamp(wrap(want - yaw), -rate * dt, rate * dt));
          const v = SPEED * dt; x += Math.sin(yaw) * v; z += Math.cos(yaw) * v; s += v;
          // the walls of the room: it scrapes along, like a window that doesn't fit the screen
          const hx = G.arena.hx - .9, hz = G.arena.hz - .9, ox = Math.abs(x) > hx, oz = Math.abs(z) > hz;
          if (ox || oz) { x = clamp(x, -hx, hx); z = clamp(z, -hz, hz); yaw = Math.atan2(Math.sin(yaw) * (ox ? -.3 : 1), Math.cos(yaw) * (oz ? -.3 : 1)); if (t - slow > .3) { slow = t; A.shake(.3, .2); A.fx('spark', { x, y: 1.2, z }, { n: 14 }); } }
          if (!p.ended) { p.pos.x = x; p.pos.z = z; p.vel.x = Math.sin(yaw) * SPEED; p.vel.z = Math.cos(yaw) * SPEED; }
          // whoever it catches goes along for the ride
          if (st.hit && e && e.hp > 0 && G.t - st.hit < .6) { e.pos.x = clamp(x + Math.sin(yaw) * .9, -hx, hx); e.pos.z = clamp(z + Math.cos(yaw) * .9, -hz, hz); }
          if (s - copies[copies.length - 1].s >= STEP) { copies.push({ x, z, yaw, s }); put(n, x, z, yaw, G.t); n++; if (n % 5 === 0) A.shake(.12, .1); }
          arrow(x, z, yaw, 1, 1); ribbon({ x, z, yaw, s }); walls(e, copies, copies.length - 2);
          b.yaw = wrap(b.yaw + clamp(wrap(Math.atan2(x - b.pos.x, z - b.pos.z) - b.yaw), -2.4 * dt, 2.4 * dt));
          yield;
        }
      } finally { p.kill(); }

      // ── IT HANGS. Silence. Everything goes white, the title bars go grey: (Not Responding)
      const len = Math.max(1, s), chain = clamp(len / 20, .7, 1.4), T2 = G.t, Tc = T2 + HANG; A.sfx('progress-stall'); A.pose('freeze', .12);
      copies.push({ x, z, yaw, s: s + .5 }); ribbon(); copies.pop();
      if (vis) { const u = V.lane.material.uniforms; u.uLen.value = len; u.uStart.value = Tc; u.uFuse.value = chain; u.uEnd.value = Tc + chain + 1.6; }
      copies.forEach((c, i) => {
        c.crash = Tc + c.s / len * chain;
        if (vis) { V.aT.setY(i, T2 + i * .008); V.aT.setZ(i, c.crash); }
        if (i % 2 === 0) A.strike({ shape: 'line', at: { x: c.x - Math.sin(c.yaw) * .55, z: c.z - Math.cos(c.yaw) * .55 }, yaw: c.yaw, len: 1.95, w: W + .2, delay: c.crash - T2, dur: .06, dmg: 14, kb: 3.5, mark: false, fx: i % 6 === 0 ? 'impact' : false, breaks: i % 4 === 0, group: 'crash', gap: 9, why: 'NOWHERE TO GO', onHit: () => { st.total += 14; } });
      });
      if (vis) V.aT.needsUpdate = true;
      // from here the room does the work by itself, also when he is already busy with the next thing
      launched = true; A.fork(crash(G, b, A, { copies, x, z, yaw, Tc, chain, cap, st, id }));
      // and HE doesn't respond either. That's the opening.
      yield .35; A.pose('slump', .3); A.recover(); b.moveMul = .3; yield 1.15;
    } finally { if (!launched && vis && V.id === id) { V.until = 0; V.root.visible = false; } }
  },
};

function* crash(G, b, A, o) {
  const { copies, x, z, Tc, chain, cap, st } = o, vis = !G.headless, mine = () => vis && V.id === o.id; let done = false;
  const Td = Tc + chain * .35, FALL = Tc + chain + .42, ax = G.arena.hx - 1, az = G.arena.hz - 1, dx = clamp(x, -ax, ax), dz = clamp(z, -az, az);
  let dy = o.yaw, i = 0, last = null, clicked = false;
  try {
    while (G.t < FALL) {
      const now = G.t, e = G.emp; walls(e, copies, copies.length, now);
      for (; i < copies.length && copies[i].crash <= now; i++) { const c = copies[i]; if (i % 4 === 0) { A.sfx('dragwindow-shatter', { pos: { x: c.x, y: 1.4, z: c.z }, vol: .55, rate: .9 + i * .012 }); A.shake(.2, .12); } if (i % 3 === 0) A.fx('glass', { x: c.x, y: 1.4, z: c.z }, { n: 6 }); }
      // the answer everybody knows: a dialog as big as a wall opens where the trail ends, turns to the employee, and falls on them
      if (e && now < FALL - .34) dy = wrap(dy + clamp(wrap(Math.atan2(e.pos.x - dx, e.pos.z - dz) - dy), last ? -3.2 * (G.dt || .0167) : -9, last ? 3.2 * (G.dt || .0167) : 9));
      if (!last && now >= Td) {
        last = A.strike({ shape: 'line', at: { x: dx, z: dz }, yaw: dy, len: DH + .35, w: DW, delay: FALL - now, dur: .1, dmg: 34, kb: 6, fx: 'slam', sfx: 'attach-stamp', color: '#bfe6ff', breaks: true, why: 'ROLLED AWAY' });
        if (mine()) { V.dlg.visible = true; V.dlg.position.set(dx, .02, dz); V.dlg.rotation.order = 'YXZ'; } A.sfx('balloon-click');
      }
      if (last) { last.dmg = cap(34); last.yaw = dy; }
      if (last && mine()) {
        const k = clamp((now - Td) / .16, 0, 1), f = clamp((now - (FALL - .28)) / .28, 0, 1), c = V.cur; V.dlg.scale.setScalar(Math.max(.01, back(k)));
        V.dlg.rotation.set(f * f * f * Math.PI / 2 * .985 - .07 * Math.sin(clamp((now - Td) / (FALL - .28 - Td), 0, 1) * Math.PI), dy, 0);
        // the arrow goes for the button and clicks. Click = it falls
        const g = smooth(clamp((now - Td) / .3, 0, 1)), pr = clamp((now - (FALL - .4)) / .1, 0, 1), sx = Math.cos(dy), sz = -Math.sin(dy), ox = .6, d = .75 - pr * .4;
        c.position.x += (dx - Math.sin(dy) * d + sx * ox - c.position.x) * g * .4; c.position.z += (dz - Math.cos(dy) * d + sz * ox - c.position.z) * g * .4; c.position.y += (1.35 - c.position.y) * g * .4; c.rotation.y += wrap(dy + Math.PI - c.rotation.y) * .3; c.visible = f < .05;
      }
      if (!clicked && now >= FALL - .3) { clicked = true; A.sfx('balloon-click', { rate: .7 }); }
      yield;
    }
    A.shake(.7, .4); if (mine()) { V.until = G.t + 1.8; V.cur.visible = false; }
    const T3 = G.t; while (G.t - T3 < 1.5) { const k = (G.t - T3) / 1.5; if (mine()) { V.dlg.rotation.set(Math.PI / 2 * .985, dy, 0); V.dlg.position.y = .02 - smooth(clamp((k - .5) / .5, 0, 1)) * .5; V.face.emissiveIntensity = .55 + Math.exp(-k * 14) * 2; } yield; }
    done = true; if (mine()) V.dlg.visible = false;
  } finally { if (!done && mine()) { V.until = 0; V.root.visible = false; } }
}

// the copies are real: you can't walk through a window. A roll gets you past.
function walls(e, copies, n, now = -1) {
  if (!e || !e.pos || e.hp <= 0) return;
  if (e.inv > 0 || e.grabbed || e.state === 'roll' || e.state === 'dash' || e.state === 'hit') return;
  for (let i = 0; i < n; i++) {
    const c = copies[i]; if (c.crash && c.crash <= now) continue;
    const X = e.pos.x - c.x, Z = e.pos.z - c.z, sn = Math.sin(c.yaw), cs = Math.cos(c.yaw), f = X * sn + Z * cs, r = X * cs - Z * sn;
    if (Math.abs(r) < W / 2 + .2 && Math.abs(f) < .34) { const d = (f < 0 ? -.34 : .34) - f; e.pos.x += sn * d; e.pos.z += cs * d; if (e.vel && typeof e.vel.x === 'number') { const v = e.vel.x * sn + e.vel.z * cs; if (v * d < 0) { e.vel.x -= sn * v; e.vel.z -= cs * v; } } }
  }
}

const LINES = ['This employee is not responding.', 'Hm. It hangs. Let me drag it.', 'Do not unplug anything.', 'Have you tried turning yourself off?', 'It does that. Just wait.'];
