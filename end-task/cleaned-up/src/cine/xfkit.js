// Parts for the change at half health: a chrome wire that really bends, the glasses that fall, the body that breaks into pixels,
// the error boxes that smear over a frozen picture, and the help bubble.
import * as THREE from 'three';

/* ---------------------------------------------------------------- chrome */
let _env = null;
export function blueEnv(G) {
  if (G.noEnv) return null;
  if (_env) return _env;
  const s = new THREE.Scene(); s.background = new THREE.Color(0x01020c);
  const box = (w, h, d, x, y, z, c, k) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); s.add(m); };
  box(24, .1, 24, 0, -5, 0, 0x0716a8, 1.5);
  box(.1, 9, 20, -11, 0, 0, 0x1a34ff, 1.2); box(.1, 9, 20, 11, 0, 0, 0x0a1cc0, 1.0);
  box(9, 1.1, .1, 0, 3.4, -10, 0xffffff, 14); box(9, .35, .1, 0, 1.2, -10, 0x9fc4ff, 9); box(1, 8, .1, -8, 0, -9, 0xcfe0ff, 10);
  box(.1, .8, 14, 10, 4, 0, 0xffffff, 10); box(12, .1, 1.2, 0, 7, 2, 0xffffff, 16); box(1.4, 6, .1, 6, 0, 10, 0x6d8cff, 7); box(10, .5, .1, -2, -2, 10, 0x35e0ff, 3);
  const p = new THREE.PMREMGenerator(G.renderer); _env = p.fromScene(s, .012).texture; p.dispose();
  s.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  return _env;
}
export function chrome(G, o = {}) {
  return new THREE.MeshStandardMaterial(Object.assign({ color: 0xdfe6f4, metalness: 1, roughness: .13, envMap: blueEnv(G), envMapIntensity: 1.25, fog: false }, o));
}

/* ---------------------------------------------------------------- the wire: straight -> paperclip, by turning its curvature on bend by bend */
const PI = Math.PI;
export class BendWire {
  constructor(G, { scale = 1, rad = .17, N = 300, M = 14 } = {}) {
    this.k = [0, 0, 0]; this.N = N; this.M = M; this.rad = rad; this.lift = null; this.rise = 1; this.extra = 0;
    const s = scale;
    this.seg = [ // [length, total angle, bend index]
      [2.9 * s, 0, -1], [PI * .60 * s, PI, 0], [4.35 * s, 0, -1], [PI * .88 * s, PI, 1], [4.95 * s, 0, -1], [PI * 1.16 * s, PI, 2], [3.7 * s, 0, -1]];
    this.len = this.seg.reduce((a, b) => a + b[0], 0);
    const n = (N + 1) * (M + 1), g = this.geo = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
    const uv = new Float32Array(n * 2), ix = new Uint32Array(N * M * 6); let q = 0;
    for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { uv[(i * (M + 1) + j) * 2] = i / N; uv[(i * (M + 1) + j) * 2 + 1] = j / M; }
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; ix[q++] = a; ix[q++] = b; ix[q++] = a + 1; ix[q++] = b; ix[q++] = b + 1; ix[q++] = a + 1; }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(ix, 1));
    this.mat = chrome(G); this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.castShadow = true;
    const capG = new THREE.SphereGeometry(rad, 18, 12); this.capA = new THREE.Mesh(capG, this.mat); this.capB = new THREE.Mesh(capG, this.mat); this.capA.scale.setScalar(1); this.mesh.add(this.capA, this.capB);
    this.cx = new Float32Array(N + 1); this.cy = new Float32Array(N + 1); this.th = new Float32Array(N + 1); this.cz = new Float32Array(N + 1);
    this.top = new THREE.Vector3(); this.tip = new THREE.Vector3(); this.elbow = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    this.build();
  }
  /** k = [bend1, bend2, bend3] 0..1, rise 0..1 = how far it has come out of the floor */
  build() {
    const { N, M, rad, cx, cy, th, cz, seg, k } = this, ds = this.len / N;
    let x = 0, y = 0, a = PI / 2, si = 0, left = seg[0][0], minY = 0, z = 0;
    for (let i = 0; i <= N; i++) {
      cx[i] = x; cy[i] = y; th[i] = a; cz[i] = z; if (y < minY) minY = y;
      let r = ds;
      while (r > 1e-6) {
        const st = Math.min(r, left), S = seg[si], K = S[2] < 0 ? 0 : -(S[1] / S[0]) * k[S[2]];
        const am = a + K * st * .5; x += Math.cos(am) * st; y += Math.sin(am) * st; a += K * st; r -= st; left -= st;
        if (S[2] >= 0) { z += st * .0; this.elbow[S[2]].set(x, y, 0); }
        if (left <= 1e-6) { if (si < seg.length - 1) { si++; left = seg[si][0]; } else break; }
      }
    }
    const p = this.geo.attributes.position.array, n = this.geo.attributes.normal.array; let q = 0;
    const f = k[0]; let sx = 0; if (f > 0) { let mn = 1e9, mx = -1e9; for (let i = 0; i <= N; i++) { mn = Math.min(mn, cx[i]); mx = Math.max(mx, cx[i]); } sx = -(mn + mx) / 2 * Math.min(1, k[2] * 1.0 + 0); }
    this.sx = sx;
    const oy = -minY + rad - (1 - this.rise) * (this.len + .5) + this.extra; this.oy = oy;
    for (let i = 0; i <= N; i++) {
      const c = Math.cos(th[i]), s = Math.sin(th[i]), X = cx[i] + sx, Y = cy[i] + oy;
      for (let j = 0; j <= M; j++) { const u = j / M * PI * 2, cu = Math.cos(u), su = Math.sin(u), nx = -s * cu, ny = c * cu, nz = su; n[q] = nx; n[q + 1] = ny; n[q + 2] = nz; p[q] = X + nx * rad; p[q + 1] = Y + ny * rad; p[q + 2] = nz * rad + cz[i]; q += 3; }
    }
    this.geo.attributes.position.needsUpdate = this.geo.attributes.normal.needsUpdate = true;
    this.capA.position.set(cx[0] + sx, cy[0] + oy, cz[0]); this.capB.position.set(cx[N] + sx, cy[N] + oy, cz[N]); this.tip.copy(this.capB.position);
    let ty = -1e9, ti = 0; for (let i = 0; i <= N; i++) if (cy[i] > ty) { ty = cy[i]; ti = i; } this.top.set(cx[ti] + sx, ty + oy, 0);
    for (const e of this.elbow) { e.x += sx; e.y += oy; }
  }
}

/* ---------------------------------------------------------------- big 90s glasses, lenses that mirror a blue screen */
export function makeGlasses(G, s = 1) {
  const g = new THREE.Group(), fr = new THREE.MeshStandardMaterial({ color: 0x24140d, metalness: .15, roughness: .2, envMap: blueEnv(G), envMapIntensity: 1.6, fog: false });
  const W = .034, H = .029, rr = .0044, P = 3.4;
  const sup = (cx, k = 1) => { const a = []; for (let i = 0; i < 40; i++) { const t = i / 40 * PI * 2, c = Math.cos(t), d = Math.sin(t); a.push(new THREE.Vector3(cx + Math.sign(c) * Math.pow(Math.abs(c), 2 / P) * W * k, Math.sign(d) * Math.pow(Math.abs(d), 2 / P) * H * k - (d < 0 ? .002 : 0), 0)); } return a; };
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const x = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  g.userData.screen = (on, t = 0) => { x.fillStyle = '#0208a8'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#dfe6ff'; x.font = 'bold 11px Menlo,Consolas,monospace'; x.fillRect(96, 12, 64, 14); for (let i = 0; i < 6; i++) x.fillRect(22, 38 + i * 11, 90 + ((i * 53) % 110), 4); if (on) x.fillRect(22, 108, 9, 12); tex.needsUpdate = true; };
  g.userData.screen(true);
  const lm = new THREE.MeshStandardMaterial({ color: 0x0a0f2a, metalness: .2, roughness: .06, envMap: blueEnv(G), envMapIntensity: 1.1, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: .55, transparent: true, opacity: .82, side: THREE.DoubleSide, fog: false });
  for (const sg of [-1, 1]) {
    const cx = sg * .0415, rim = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sup(cx), true), 90, rr, 10, true), fr); g.add(rim);
    const sh = new THREE.Shape(sup(cx, .98).map(v => new THREE.Vector2(v.x, v.y))), lg = new THREE.ShapeGeometry(sh, 8), uv = lg.attributes.uv, po = lg.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (po.getX(i) - cx + W) / (2 * W), (po.getY(i) + H) / (2 * H));
    g.add(new THREE.Mesh(lg, lm));
    const V = (a, b, c) => new THREE.Vector3(a, b, c);
    const tmp = new THREE.CatmullRomCurve3([V(cx + sg * W, .012, 0), V(cx + sg * (W + .006), .013, -.006), V(cx + sg * (W + .007), .012, -.05), V(cx + sg * (W + .005), .010, -.1), V(cx + sg * (W + .003), -.006, -.128), V(cx + sg * (W + .002), -.024, -.138)]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(tmp, 40, .0032, 8), fr));
  }
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-.0085, .006, 0), new THREE.Vector3(0, .0115, .003), new THREE.Vector3(.0085, .006, 0)]), 16, rr, 8), fr));
  
  g.scale.setScalar(s); g.traverse(o => { o.castShadow = o.isMesh; });
  g.userData.lens = lm; g.userData.halfH = (H + rr) * s; return g;
}

/* ---------------------------------------------------------------- the body breaks into pixels */
export function makeDissolve(G, root, { n = 5200, size = .05 } = {}) {
  root.updateWorldMatrix(true, true);
  const ms = []; let tot = 0; const box = new THREE.Box3();
  root.traverseVisible(o => {
    if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return; const m = [].concat(o.material)[0]; if (!m || m.transparent && m.opacity < .4) return;
    o.geometry.boundingSphere || o.geometry.computeBoundingSphere(); const sc = o.matrixWorld.getMaxScaleOnAxis(), r = o.geometry.boundingSphere.radius * sc; if (!(r > .001) || r > 6) return;
    const w = Math.pow(r, 1.5); tot += w; ms.push({ o, m, w }); });
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), rnd = new Float32Array(n * 4), v = new THREE.Vector3(), c = new THREE.Color(); let q = 0, y0 = 1e9, y1 = -1e9;
  for (const { o, m, w } of ms) {
    const k = Math.round(n * w / tot), P = o.geometry.attributes.position, cl = o.geometry.attributes.color; c.copy(m.color || c.set(0x8899aa));
    for (let i = 0; i < k && q < n; i++, q++) {
      const a = (Math.random() * P.count) | 0; v.fromBufferAttribute(P, a); if (o.isSkinnedMesh && o.applyBoneTransform) o.applyBoneTransform(a, v); v.applyMatrix4(o.matrixWorld);
      v.x += (Math.random() - .5) * .05; v.y += (Math.random() - .5) * .05; v.z += (Math.random() - .5) * .05; pos.set([v.x, v.y, v.z], q * 3); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y);
      const vr = cl && m.vertexColors ? cl.getX(a) : 1, vg = cl && m.vertexColors ? cl.getY(a) : 1, vb = cl && m.vertexColors ? cl.getZ(a) : 1; const t = m.map ? .75 : 1; col.set([c.r * vr * t, c.g * vg * t, c.b * vb * t], q * 3); rnd.set([Math.random(), Math.random(), Math.random(), Math.random()], q * 4);
    }
  }
  const g = new THREE.InstancedBufferGeometry(), b = new THREE.BoxGeometry(1, 1, 1); g.index = b.index; g.setAttribute('position', b.attributes.position); g.setAttribute('normal', b.attributes.normal); g.instanceCount = q;
  g.setAttribute('aP', new THREE.InstancedBufferAttribute(pos, 3)); g.setAttribute('aC', new THREE.InstancedBufferAttribute(col, 3)); g.setAttribute('aR', new THREE.InstancedBufferAttribute(rnd, 4));
  const ctr = new THREE.Vector3(); root.getWorldPosition(ctr);
  const u = { uT: { value: -1 }, uY0: { value: y0 }, uY1: { value: y1 }, uDur: { value: 1.1 }, uS: { value: size }, uC: { value: ctr }, uSuck: { value: 0 } };
  const mat = new THREE.ShaderMaterial({ uniforms: u, fog: false,
    vertexShader: `attribute vec3 aP,aC; attribute vec4 aR; uniform float uT,uY0,uY1,uDur,uS,uSuck; uniform vec3 uC; varying vec3 vC; varying float vK; varying vec3 vN;
      void main(){ float t0=(aP.y-uY0)/(uY1-uY0)*uDur - .12*aR.x; float p=max(uT-t0,0.); float on=step(.0001,p); float life=1.5+aR.y*1.3; float k=clamp(p/life,0.,1.);
        vec3 d=aP-uC; float an=p*(1.2+aR.z*2.6); float ex=1.+p*(.5+aR.w*1.5); vec2 r=mat2(cos(an),-sin(an),sin(an),cos(an))*d.xz*ex;
        vec3 q=vec3(uC.x+r.x, aP.y + p*p*(1.3+aR.x*3.2) - p*.25*aR.w, uC.z+r.y);
        q=floor(q/.045+.5)*.045*step(.12,p)+q*(1.-step(.12,p));
        q=mix(q, uC+vec3(0.,.1,0.), uSuck*uSuck*(1.));
        float s=uS*(.55+aR.z*1.1)*on*(1.-k*k)*(1.-uSuck*.8); vC=mix(aC,mix(vec3(.02,.06,1.6),vec3(1.6,1.9,2.6),step(.72,aR.w)),smoothstep(0.02,.45,p)); vK=k; vN=normal;
        s*=smoothstep(.55,1.5,-(viewMatrix*vec4(q,1.)).z);   // a crumb right in front of the lens would be a blue wall
        gl_Position=projectionMatrix*viewMatrix*vec4(q+position*s,1.); }`,
    fragmentShader: `varying vec3 vC; varying float vK; varying vec3 vN; void main(){ float l=.55+.45*max(dot(normalize(vN),normalize(vec3(.3,.9,.4))),0.); gl_FragColor=vec4(vC*l,1.); }` });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.userData.y0 = y0; mesh.userData.y1 = y1; mesh.userData.u = u;
  return mesh;
}
/** hides everything of `root` below a moving height (clip plane), returns {set(y), off()} */
export function bodyClipper(G, root) {
  const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), 50), mats = new Map(), was = G.renderer.localClippingEnabled; G.renderer.localClippingEnabled = true;
  root.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) if (m && !mats.has(m)) { mats.set(m, m.clippingPlanes); m.clippingPlanes = [pl]; m.clipShadows = true; } });
  return { set(y) { pl.constant = -y; }, off() { for (const [m, c] of mats) { m.clippingPlanes = c; } G.renderer.localClippingEnabled = was; } };
}

/* ---------------------------------------------------------------- frozen picture + error boxes that smear trails */
export function grabFrame(G) { // the finished frame, taken right after it was drawn
  return new Promise(res => {
    const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const x = c.getContext('2d'); let done = false;
    const sys = { id: 'xf-grab', overlay() { if (done) return; done = true; try { x.drawImage(G.renderer.domElement, 0, 0, 1280, 720); } catch (e) { } G.systems.splice(G.systems.indexOf(sys), 1); res(c); } };
    G.systems.push(sys);
  });
}
const UIF = '"MS Sans Serif","Tahoma","Segoe UI","Helvetica Neue",Arial,sans-serif';
export function errorBox(title, lines, btns, w = 520, h = 176, icon = 'x') {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  const bev = (X, Y, W, H, up = true, fill = '#c3c3c3') => { x.fillStyle = fill; x.fillRect(X, Y, W, H); x.fillStyle = up ? '#fff' : '#5a5a5a'; x.fillRect(X, Y, W, 2); x.fillRect(X, Y, 2, H); x.fillStyle = up ? '#3a3a3a' : '#fff'; x.fillRect(X, Y + H - 2, W, 2); x.fillRect(X + W - 2, Y, 2, H); };
  bev(0, 0, w, h); const gr = x.createLinearGradient(4, 0, w, 0); gr.addColorStop(0, '#050a86'); gr.addColorStop(1, '#2a7bd0'); x.fillStyle = gr; x.fillRect(5, 5, w - 10, 28);
  x.fillStyle = '#fff'; x.font = 'bold 17px ' + UIF; x.textBaseline = 'middle'; x.fillText(title, 13, 20);
  bev(w - 31, 9, 21, 20); x.strokeStyle = '#000'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(w - 25, 14); x.lineTo(w - 16, 24); x.moveTo(w - 16, 14); x.lineTo(w - 25, 24); x.stroke();
  if (icon) { x.fillStyle = '#d3131c'; x.beginPath(); x.arc(46, 76, 23, 0, 7); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 6; x.lineCap = 'round'; x.beginPath(); x.moveTo(37, 67); x.lineTo(55, 85); x.moveTo(55, 67); x.lineTo(37, 85); x.stroke(); }
  x.fillStyle = '#000'; x.font = '18px ' + UIF; lines.forEach((l, i) => x.fillText(l, icon ? 86 : 22, 62 + i * 25));
  const bw = 124; let bx = (w - btns.length * (bw + 14)) / 2 + 7; x.font = '17px ' + UIF; x.textAlign = 'center'; for (const b of btns) { bev(bx, h - 46, bw, 32); x.fillStyle = '#000'; x.fillText(b, bx + bw / 2, h - 29); bx += bw + 14; }
  return c;
}
export const BOXES = () => [
  errorBox('CEO.EXE', ['This boss has performed an illegal', 'operation and will be shut down.'], ['Close', 'Blame IT']),
  errorBox('Paneful', ['Not enough employees to complete', 'this operation.'], ['Retry', 'Rehire']),
  errorBox('Error', ['The error could not be displayed', 'because of an error.'], ['OK', 'OK?']),
  errorBox('Paneful Update', ['Will Portcullis must restart', 'to finish being Will Portcullis.'], ['Now', 'Also now']),
];

/* ---------------------------------------------------------------- the help bubble */
export function helpBubble() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 720; const x = c.getContext('2d');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const rr = (X, Y, W, H, r) => { x.beginPath(); x.roundRect(X, Y, W, H, r); };
  const draw = (k = 1, pick = -1, lines = ['It looks like you\u2019re trying', 'to kill your boss.']) => {
    x.clearRect(0, 0, 1024, 720); x.lineJoin = 'round'; x.fillStyle = 'rgba(0,0,0,.35)'; rr(34, 34, 976, 560, 46); x.fill();
    x.fillStyle = '#fffbc9'; x.strokeStyle = '#111'; x.lineWidth = 8; rr(16, 16, 976, 560, 46); x.fill(); x.stroke();
    x.beginPath(); x.moveTo(640, 572); x.lineTo(760, 706); x.lineTo(772, 572); x.closePath(); x.fill(); x.stroke(); x.fillRect(636, 556, 142, 20);
    x.fillStyle = '#111'; x.textBaseline = 'middle'; x.font = 'bold 66px ' + UIF; let n = Math.round(k * lines.join('').length); lines.forEach((l, i) => { x.fillText(l.slice(0, Math.max(0, n)), 62, 98 + i * 82); n -= l.length; });
    const a = Math.max(0, Math.min(1, (k - .8) * 5)); x.globalAlpha = a; x.font = '50px ' + UIF;
    ['Get help with killing the boss', 'Just die without help'].forEach((s, i) => { const y = 290 + i * 80; x.lineWidth = 5; x.beginPath(); x.arc(96, y, 21, 0, 7); x.fillStyle = i === pick ? '#1c4bd8' : '#fff'; x.fill(); x.stroke(); x.fillStyle = '#111'; x.fillText(s, 142, y + 2); });
    x.fillStyle = '#fff'; x.strokeRect(76, 478, 38, 38); x.fillRect(76, 478, 38, 38); x.fillStyle = '#555'; x.font = '40px ' + UIF; x.fillText('Don\u2019t show me this again', 142, 499); x.globalAlpha = 1; x.strokeStyle = '#111'; t.needsUpdate = true;
  };
  draw(0);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.024, .72), new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: .02, depthWrite: true, fog: false, color: 0xd8d8d8, side: THREE.DoubleSide }));
  m.geometry.translate(-.24, .36, 0); m.renderOrder = 9100; m.userData.draw = draw; return m;
}
