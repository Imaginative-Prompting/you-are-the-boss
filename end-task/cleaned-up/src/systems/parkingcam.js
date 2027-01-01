// CAM 07 - PARKING (S9). He used to know everybody's number plate by heart. So he has a monitor for it.
// With everyone you beat, a car leaves. When you have won, there is one left. If you lose, somebody parks in your space.
// G.parking.texture  finished CCTV picture (512x288, linear) · G.parking.live  true while something happens down there
// G.parking.show(sec) keep it live (for scenes) · one tiny scene of its own, 7 draw calls, only drawn while somebody can see it.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const W = 512, H = 288, FPS = 12, PITCH = 3.5;
const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, sm = k => (k = clamp(k), k * k * (3 - 2 * k));
// what they drive says who they are: [type, paint]
const CARS = { intern: ['bike', '#c8c8c8'], sales: ['sport', '#d8d2c6'], hr: ['sedan', '#8d8a78'], helpdesk: ['hatch', '#7f8a5a'], marketing: ['van', '#d9a0b0'], accountant: ['sedan', '#5d6670'], copyroom: ['van', '#9a9a94'], legal: ['limo', '#15161a'], sysadmin: ['van', '#2d3136'], remote: ['pod', '#e8e8e8'], assistant: ['hatch', '#a33c3c'], nightguard: ['sedan', '#3d4a55'] };
const TYPES = ['sedan', 'hatch', 'van', 'sport', 'limo', 'bike', 'pod'];
const DIM = { sedan: [1.75, .62, 4.3, .55, 2.1, -.15], hatch: [1.6, .66, 3.4, .62, 1.9, -.45], van: [1.9, 1.0, 4.7, .95, 3.5, -.45], sport: [1.8, .48, 4.2, .42, 1.6, -.35], limo: [1.85, .64, 5.6, .55, 3.3, -.2], bike: [.12, .5, 1.6, 0, 0, 0], pod: [.7, .3, .7, 1.1, .4, 0] };

function part(g, r, gr, b, glass = 0) { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, c = new Float32Array(n * 4); for (let i = 0; i < n; i++) { c[i * 4] = r; c[i * 4 + 1] = gr; c[i * 4 + 2] = b; c[i * 4 + 3] = glass; } g.setAttribute('part', new THREE.BufferAttribute(c, 4)); g.deleteAttribute('uv'); return g; }
function carGeo(type) {
  const [w, h, l, ch, cl, cz] = DIM[type], P = [];
  const wheel = (x, z, r, t) => { const g = new THREE.CylinderGeometry(r, r, t, 14); g.rotateZ(Math.PI / 2); g.translate(x, r, z); P.push(part(g, .03, .03, .03)); };
  if (type === 'bike') { for (const z of [-.5, .5]) { const g = new THREE.TorusGeometry(.32, .035, 6, 18); g.rotateY(Math.PI / 2); g.translate(0, .34, z); P.push(part(g, .5, .5, .5)); } for (const [a, b, len, rx] of [[.62, 0, 1.0, 0], [.85, .42, .5, .4], [.8, -.3, .5, -.3]]) { const g = new THREE.BoxGeometry(.06, rx ? .6 : .06, rx ? .06 : len); g.rotateX(rx); g.translate(0, a, b); P.push(part(g, 1, 1, 1)); } const s = new THREE.BoxGeometry(.5, .05, .08); s.translate(0, 1.1, .5); P.push(part(s, .4, .4, .4)); return mergeGeometries(P); }
  if (type === 'pod') { const b = new RoundedBoxGeometry(.7, .3, .7, 2, .1); b.translate(0, .2, 0); P.push(part(b, 1, 1, 1)); const s = new THREE.CylinderGeometry(.04, .04, 1.1, 8); s.translate(0, .85, 0); P.push(part(s, .3, .3, .3)); const h2 = new RoundedBoxGeometry(.55, .38, .06, 2, .03); h2.translate(0, 1.45, .05); P.push(part(h2, .1, .3, .6, 1)); return mergeGeometries(P); }
  const base = new RoundedBoxGeometry(w, h, l, 3, Math.min(.18, h * .3)); base.translate(0, .3 + h / 2, 0); P.push(part(base, 1, 1, 1));
  const cab = new RoundedBoxGeometry(w * .86, ch, cl, 3, .16), p = cab.attributes.position; for (let i = 0; i < p.count; i++) { const k = (p.getY(i) + ch / 2) / ch; p.setZ(i, p.getZ(i) * (1 - (type === 'van' ? .08 : .26) * k)); p.setX(i, p.getX(i) * (1 - .1 * k)); } cab.translate(0, .3 + h + ch / 2 - .06, cz); cab.computeVertexNormals(); P.push(part(cab, .06, .075, .09, 1));
  const roof = new RoundedBoxGeometry(w * .76, .07, cl * (type === 'van' ? .9 : .7), 2, .03); roof.translate(0, .3 + h + ch - .05, cz); P.push(part(roof, 1, 1, 1));
  for (const x of [-1, 1]) for (const z of [-1, 1]) wheel(x * (w / 2 - .06), z * l * .31, .31, .2);
  for (const x of [-1, 1]) { const f = new THREE.BoxGeometry(.32, .13, .05); f.translate(x * w * .36, .3 + h * .62, l / 2); P.push(part(f, .55, .55, .5)); const b = new THREE.BoxGeometry(.3, .13, .05); b.translate(x * w * .36, .3 + h * .62, -l / 2); P.push(part(b, .22, .02, .02)); }
  const plate = new THREE.BoxGeometry(.5, .13, .04); plate.translate(0, .3 + h * .3, -l / 2 - .01); P.push(part(plate, .75, .75, .68));
  return mergeGeometries(P);
}
const LAMPS = [[-9, 6.6, -.4], [1.5, 6.6, -.4], [12, 6.6, -.4]];
const LGLSL = `const vec3 L0=vec3(-9.,6.6,-.4),L1=vec3(1.5,6.6,-.4),L2=vec3(12.,6.6,-.4);`;
const carMat = () => new THREE.ShaderMaterial({ uniforms: { uCam: { value: new THREE.Vector3() }, uLit: { value: new THREE.Vector4(0, -99, 0, 0) } }, vertexShader: `attribute vec4 part; varying vec3 vN,vP,vC; varying float vG; void main(){ mat4 m=modelMatrix*instanceMatrix; vec4 w=m*vec4(position,1.); vP=w.xyz; vN=mat3(m)*normal; vec3 ic=vec3(1.);
#ifdef USE_INSTANCING_COLOR
 ic=instanceColor;
#endif
 vC=mix(part.rgb,part.rgb*ic,step(.99,part.r)*step(.99,part.g)); vG=part.a; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `uniform vec3 uCam; uniform vec4 uLit; varying vec3 vN,vP,vC; varying float vG; ${LGLSL}
 void add(vec3 L,vec3 n,vec3 V,inout vec3 c){ vec3 d=L-vP; float q=dot(d,d); d/=sqrt(q); float a=26./(6.+q); c+=vec3(1.,.86,.62)*a*(vC*max(dot(n,d),0.)*.9+pow(max(dot(n,normalize(d+V)),0.),vG>.5?90.:34.)*(vG>.5?1.5:.55)); }
 void main(){ vec3 n=normalize(vN),V=normalize(uCam-vP),c=vC*vec3(.05,.06,.09)*(.7+.5*n.y); add(L0,n,V,c); add(L1,n,V,c); add(L2,n,V,c); c+=pow(1.-max(dot(n,V),0.),4.)*vec3(.06,.08,.13); gl_FragColor=vec4(c,1.); }` });

function groundTex() {
  const c = document.createElement('canvas'); c.width = 1400; c.height = 880; const g = c.getContext('2d'), S = 40, X = x => (x + 17.5) * S, Z = z => (z + 11) * S;
  g.fillStyle = '#17181b'; g.fillRect(0, 0, 1400, 880);
  for (let i = 0; i < 26000; i++) { const v = 14 + Math.random() * 26 | 0; g.fillStyle = `rgba(${v},${v},${v + 3},.5)`; g.fillRect(Math.random() * 1400, Math.random() * 880, 2, 2); }
  for (const [x, , z] of LAMPS) { const r = g.createRadialGradient(X(x), Z(z), 10, X(x), Z(z), 400); r.addColorStop(0, 'rgba(255,214,150,.42)'); r.addColorStop(.35, 'rgba(210,165,110,.2)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 1400, 880); }
  for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(4,5,7,${.15 + Math.random() * .3})`; g.beginPath(); g.ellipse(Math.random() * 1400, Math.random() * 880, 20 + Math.random() * 60, 8 + Math.random() * 20, Math.random() * 3, 0, 7); g.fill(); } // puddles, oil
  g.strokeStyle = 'rgba(226,226,214,.72)'; g.lineWidth = 5; for (let i = 0; i <= 8; i++) { const x = X(-14 + i * PITCH); for (const [a, b] of [[-9.2, -3.7], [3.2, 8.7]]) { g.beginPath(); g.moveTo(x, Z(a)); g.lineTo(x, Z(b)); g.stroke(); } }
  g.textAlign = 'center'; g.fillStyle = 'rgba(226,226,214,.7)'; g.font = '700 40px monospace'; for (let i = 0; i < 8; i++) { if (i !== 3) g.fillText('C-' + (i + 1), X(-12.25 + i * PITCH), Z(-3.05)); g.fillText('C-' + (i + 9), X(-12.25 + i * PITCH), Z(2.95)); }
  g.fillStyle = 'rgba(236,190,60,.92)'; g.fillRect(X(-3.4), Z(-9.1), PITCH * S - 8, 5.3 * S); g.fillStyle = '#17181b'; g.font = '900 62px Arial,sans-serif'; g.fillText('CEO', X(-1.75), Z(-6)); g.font = '700 26px Arial,sans-serif'; g.fillText('ONLY', X(-1.75), Z(-5.2)); // his space: painted, of course
  g.fillStyle = 'rgba(226,226,214,.5)'; g.beginPath(); for (const x of [-7, 5]) { g.moveTo(X(x), Z(-.7)); g.lineTo(X(x + 2), Z(0)); g.lineTo(X(x), Z(.7)); } g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function glowTex(kind) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), d = g.createImageData(128, 128);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const u = x / 64 - 1, v = y / 128; let a; if (kind === 'beam') { const w = .12 + v * .8; a = Math.exp(-(u * u) / (w * w) * 2.2) * Math.pow(1 - v, 1.3) * Math.min(1, v * 14); } else { const r = Math.hypot(u, y / 64 - 1); a = Math.pow(Math.max(0, 1 - r), kind === 'shadow' ? .8 : 2.4); } const i = (y * 128 + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = 255; d.data[i + 3] = a * 255; }
  g.putImageData(d, 0, 0); return new THREE.CanvasTexture(c);
}

class Parking {
  constructor(G) {
    this.G = G; this.live = false; this.liveT = 0; this.acc = 1; this.rt = 0; this.moves = []; this.cars = []; this.screens = []; this.min = 17 * 60 + 2; this.dirty = true; this.note = null; this.roll = 0;
    const S = this.scene = new THREE.Scene(); S.background = new THREE.Color(.006, .008, .013);
    const cam = this.cam = new THREE.PerspectiveCamera(41, 16 / 9, .5, 90); cam.position.set(-13.5, 11.5, 15.5); cam.lookAt(-.6, -.6, -1.4); cam.updateMatrixWorld();
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(35, 22), new THREE.MeshBasicMaterial({ map: groundTex() })); ground.rotation.x = -Math.PI / 2; S.add(ground);
    const posts = []; for (const [x, y, z] of LAMPS) { const a = new THREE.CylinderGeometry(.09, .14, y, 8); a.translate(x, y / 2, z); posts.push(part(a, .09, .09, .1)); } const pm = this.cm = carMat(); pm.uniforms.uCam.value.copy(cam.position);
    const wall = new THREE.BoxGeometry(40, 5, .5); wall.translate(0, 2.5, -11.3); posts.push(part(wall, .16, .15, .14)); const door = new THREE.BoxGeometry(2.2, 2.5, .2); door.translate(-1.75, 1.25, -11); posts.push(part(door, .7, .6, .4)); const st = this.st = new THREE.InstancedMesh(mergeGeometries(posts), pm, 1); st.setMatrixAt(0, new THREE.Matrix4()); st.frustumCulled = false; S.add(st);
    const heads = []; for (const [x, y, z] of LAMPS) { const g = new THREE.BoxGeometry(.9, .12, .4); g.translate(x, y, z); heads.push(g); } S.add(new THREE.Mesh(mergeGeometries(heads), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.5, 1.7) })));
    this.mesh = {}; for (const t of TYPES) { const m = new THREE.InstancedMesh(carGeo(t), pm, 6); m.count = 0; m.frustumCulled = false; m.setColorAt(0, new THREE.Color(1, 1, 1)); S.add(m); this.mesh[t] = m; }
    const sm0 = new THREE.PlaneGeometry(1, 1); sm0.rotateX(-Math.PI / 2); this.shadow = new THREE.InstancedMesh(sm0, new THREE.MeshBasicMaterial({ map: glowTex('shadow'), color: 0, transparent: true, depthWrite: false, opacity: .85 }), 20); this.shadow.frustumCulled = false; this.shadow.renderOrder = 1; S.add(this.shadow);
    const beam = new THREE.PlaneGeometry(1, 1); beam.rotateX(-Math.PI / 2); beam.translate(0, 0, .5); const add = (tex, col) => new THREE.MeshBasicMaterial({ map: tex, color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); const gt = glowTex('glow');
    const uv = beam.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i)); // the beam starts at the bumper
    this.lights = [0, 1].map(() => { const o = new THREE.Group(), b = new THREE.Mesh(beam, add(glowTex('beam'), new THREE.Color(1.7, 1.55, 1.2))); b.scale.set(6.5, 1, 11); b.position.set(0, .05, 2); b.renderOrder = 3; o.add(b); o.beam = b; o.dots = []; for (const [x, z, c, s] of [[-.6, 2.2, [6, 5.6, 4.4], 1.5], [.6, 2.2, [6, 5.6, 4.4], 1.5], [-.6, -2.25, [5, .25, .18], 1.2], [.6, -2.25, [5, .25, .18], 1.2]]) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: gt, color: new THREE.Color(...c), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); sp.position.set(x, .75, z); sp.scale.setScalar(s); sp.renderOrder = 4; o.add(sp); o.dots.push(sp); } o.visible = false; S.add(o); return o; });
    this.a = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType }); this.out = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType }); this.texture = this.out.texture;
    const cv = this.cv = document.createElement('canvas'); cv.width = W; cv.height = H; this.g = cv.getContext('2d'); this.ot = new THREE.CanvasTexture(cv); this.ot.colorSpace = THREE.SRGBColorSpace;
    this.pm = new THREE.ShaderMaterial({ depthTest: false, uniforms: { a: { value: this.a.texture }, o: { value: this.ot }, t: { value: 0 }, k: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `uniform sampler2D a,o; uniform float t,k; varying vec2 u; float h(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5); }
 void main(){ vec2 c=u-.5; vec2 p=.5+c*(1.+.11*dot(c,c)*2.); float ln=floor(u.y*144.); float tear=step(.985,h(vec2(ln,floor(t*9.))))*.012*(k+.25); p.x+=tear;
 vec3 s=texture2D(a,p).rgb; vec3 b=texture2D(a,p+vec2(.004,0.)).rgb; s=vec3(b.r,s.g,texture2D(a,p-vec2(.004,0.)).b); s=1.-exp(-s*2.6); float l=dot(s,vec3(.3,.6,.1)); s=mix(vec3(l)*vec3(.82,1.,.9),s,.55);
 s+=(h(u*vec2(512.,288.)+fract(t)*91.)-.5)*.085; s*=.86+.14*sin(u.y*288.*3.14159); s*=1.-.9*dot(c,c); s+=.05*smoothstep(.06,0.,abs(fract(u.y+t*.11)-.5)); vec4 q=texture2D(o,u); s=mix(s,q.rgb*1.1,q.a); s=mix(s,vec3(h(vec2(ln,t))),k*.75); gl_FragColor=vec4(max(s,0.),1.); }` });
    this.qs = new THREE.Scene(); this.qs.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.pm)); this.qs.children[0].frustumCulled = false; this.qc = new THREE.Camera();
    this.reset();
  }
  // who parks where: C-4 is his (painted yellow). The others in the order in which they come up.
  reset(ids) {
    const G = this.G, L = (ids || G.run?.list || G.employees?.filter(e => !e.guest && !e.secret) || []).map(e => e.id || e), slots = [4, 11, 1, 13, 6, 9, 2, 14, 7, 12, 0, 10, 5, 8, 15];
    this.moves.length = 0; this.wait = null; this.cars = [{ id: 'ceo', type: 'sedan', col: new THREE.Color('#6a1f2b'), slot: 3 }];
    L.slice(0, 14).forEach((id, i) => { const [type, col] = CARS[id] || [TYPES[(id.length + i) % 4], ['#6c7076', '#8b8577', '#3b4450', '#7a4b42'][i % 4]]; this.cars.push({ id, type, col: new THREE.Color(col), slot: slots[i] }); });
    for (const c of this.cars) this.park(c); this.min = 17 * 60 + 2; this.note = null; this.dirty = true; this.acc = 1;
  }
  park(c) { const back = c.slot < 8; c.x = -12.25 + (c.slot % 8) * PITCH; c.z = back ? -6.5 : 6; c.yaw = back ? Math.PI : 0; if (c.type === 'bike') { c.x += .9; c.z += back ? 1.5 : -1.5; } c.x0 = c.x; c.z0 = c.z; c.y0 = c.yaw; c.gone = false; c.lit = 0; }
  plate(c) { return 'C-' + (c.slot === 3 ? 4 : c.slot < 8 ? c.slot + 1 : c.slot + 1); }
  leave(id, name) { const c = this.cars.find(q => q.id === id && !q.gone && !q.mv) || this.cars.find(q => q.id !== 'ceo' && !q.gone && !q.mv); if (!c) return; this.min += 7 + (this.moves.length * 3 + id.length) % 9; c.mv = { t: -.7, kind: 'out' }; this.moves.push(c); this.note = { a: this.plate(c), b: (name || id).toUpperCase(), c: 'OUT ' + this.clock(), t: 6 }; this.show(5.6); this.k = 1; }
  takeSpot(id, name) { const boss = this.cars[0], c = this.cars.find(q => q.id === id && !q.gone); boss.gone = true; if (!c) return; this.min += 11; c.mv = { t: -.4, kind: 'take' }; this.moves.push(c); this.note = { a: 'C-4', b: (name || id).toUpperCase(), c: 'RESERVED', t: 9 }; this.show(8); this.k = 1; }
  show(s) { this.liveT = Math.max(this.liveT, s); this.live = true; this.dirty = true; }
  clock() { return String(Math.floor(this.min / 60) % 24).padStart(2, '0') + ':' + String(Math.floor(this.min) % 60).padStart(2, '0'); }
  move(c, dt) {
    const m = c.mv, back = c.slot < 8, s = back ? 1 : -1; m.t += dt; const t = m.t; c.lit = clamp((t + .55) * 4) * (t < -.3 && Math.sin(t * 60) > 0 ? .3 : 1); c.brake = t < .1 || (t > 1.75 && t < 2.15) ? 1.6 : .7;
    const r = sm(t / 1.8), za = -.4; // out of the space, tail to the left
    c.z = lerp(c.z0, za, Math.sin(r * Math.PI / 2)); c.x = c.x0 - 1.9 * r * r; c.yaw = lerp(c.y0, Math.PI / 2 + (back ? 0 : 0), r * r * (3 - 2 * r)); if (t <= 0) { c.x = c.x0; c.z = c.z0; c.yaw = c.y0; }
    if (m.kind === 'out') { if (t > 2.1) c.x += 3.2 * (t - 2.1) ** 2; if (c.x > 26) { c.gone = true; c.mv = null; } }
    else { // round to HIS space, nose out: they plan to stay
      const tx = -1.75, k = sm((t - 2.1) / 1.8), q = sm((t - 3.9) / 1.9); if (t > 2.1) c.x = lerp(c.x0 - 1.9, tx + 1.9, k); if (t > 3.9) { c.x = lerp(tx + 1.9, tx, Math.sin(q * Math.PI / 2)); c.z = lerp(za, -6.5, q * q * .4 + q * .6); c.yaw = lerp(Math.PI / 2, 0, sm(q * 1.4)); } if (t > 6.6) { c.lit = Math.max(0, 1 - (t - 6.6) * 5); if (t > 6.9) { c.mv = null; c.lit = 0; } } }
  }
  update(dt, raw) {
    if (this.wait && (this.wait.t -= raw) <= 0) { const w = this.wait; this.wait = null; this.leave(w.id, w.name); }
    this.rt += raw; this.acc += raw; this.min += raw / 60; if (this.k > 0) this.k = Math.max(0, this.k - raw * 3.5); if (this.note && (this.note.t -= raw) <= 0) { this.note = null; this.dirty = true; }
    if (this.liveT > 0) { this.liveT -= raw; if (this.liveT <= 0) this.live = false; }
    for (let i = this.moves.length - 1; i >= 0; i--) { const c = this.moves[i]; if (c.mv) this.move(c, raw); if (!c.mv) this.moves.splice(i, 1); }
    const busy = this.live || this.moves.length; if (this.acc < 1 / (busy ? FPS : 1.5)) return; if (!busy && !this.seen()) return; this.acc = 0; this.draw();
  }
  seen() { const G = this.G, m = this.screens[0]; if (!m || !G.camera) return false; for (let p = m; p; p = p.parent) if (!p.visible) return false; _pm.multiplyMatrices(G.camera.projectionMatrix, G.camera.matrixWorldInverse); return _fr.setFromProjectionMatrix(_pm).intersectsObject(m); }
  draw() {
    const G = this.G, r = G.renderer; if (!r) return; const n = {}; for (const t of TYPES) n[t] = 0; let sh = 0, li = 0; for (const o of this.lights) o.visible = false;
    for (const c of this.cars) { if (c.gone) continue; const m = this.mesh[c.type], i = n[c.type]++; if (i >= 6) continue; _o.position.set(c.x, 0, c.z); _o.rotation.set(0, c.yaw, 0); _o.scale.set(1, 1, 1); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix); m.setColorAt(i, c.col); const d = DIM[c.type]; _o.position.y = .03; _o.scale.set(d[0] * 1.75, 1, d[2] * 1.35); _o.updateMatrix(); this.shadow.setMatrixAt(sh++, _o.matrix);
      if (c.lit > .02 && li < 2) { const o = this.lights[li++]; o.visible = true; o.position.set(c.x, 0, c.z); o.rotation.y = c.yaw; const b = c.type === 'bike' ? .4 : 1; o.beam.scale.set(6.5 * b, 1, 11 * b); o.beam.position.z = d[2] / 2; o.beam.material.opacity = c.lit * b; o.dots.forEach((s, j) => { s.position.z = (j < 2 ? 1 : -1) * (d[2] / 2 + .05); s.position.x = (j % 2 ? 1 : -1) * d[0] * .36; s.material.opacity = c.lit * (j < 2 ? 1 : c.brake || .7) * (c.type === 'bike' && j % 2 ? 0 : b); }); } }
    for (const t of TYPES) { const m = this.mesh[t]; m.count = Math.min(6, n[t]); m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } this.shadow.count = sh; this.shadow.instanceMatrix.needsUpdate = true;
    const sec = this.rt | 0; if (this.dirty || sec !== this.sec) { this.sec = sec; this.dirty = false; this.text(); }
    const pt = r.getRenderTarget(), tm = r.toneMapping, ac = r.autoClear, au = r.shadowMap.autoUpdate; r.toneMapping = THREE.NoToneMapping; r.autoClear = true; r.shadowMap.autoUpdate = false;
    try { r.setRenderTarget(this.a); r.render(this.scene, this.cam); this.pm.uniforms.t.value = this.rt % 100; this.pm.uniforms.k.value = this.k || 0; r.setRenderTarget(this.out); r.render(this.qs, this.qc); } finally { r.setRenderTarget(pt); r.toneMapping = tm; r.autoClear = ac; r.shadowMap.autoUpdate = au; }
  }
  text() {
    const g = this.g; g.clearRect(0, 0, W, H); g.textBaseline = 'top'; g.font = "400 24px 'VT323',monospace"; g.shadowColor = '#000'; g.shadowBlur = 4; g.fillStyle = 'rgba(235,245,238,.95)'; g.textAlign = 'left'; g.fillText('CAM 07  PARKING', 18, 14); g.textAlign = 'right'; g.fillText(this.clock() + ':' + String((this.rt | 0) % 60).padStart(2, '0'), W - 18, 14);
    const left = this.cars.filter(c => !c.gone && !(c.mv && c.mv.kind === 'out')).length; g.fillText(left + (left === 1 ? ' VEHICLE' : ' VEHICLES'), W - 18, H - 38); g.fillStyle = '#ff5a48'; if ((this.rt | 0) % 2) { g.beginPath(); g.arc(24, H - 26, 5, 0, 7); g.fill(); } g.textAlign = 'left'; g.fillText('REC', 36, H - 38); g.shadowBlur = 0;
    const n = this.note; if (n) { g.font = "400 26px 'VT323',monospace"; const s = n.a + '   ' + n.b + '   ' + n.c, w = g.measureText(s).width + 28; g.fillStyle = 'rgba(8,12,10,.8)'; g.fillRect(W / 2 - w / 2, H - 78, w, 32); g.fillStyle = '#ffd35c'; g.textAlign = 'center'; g.fillText(s, W / 2, H - 75); }
    this.ot.needsUpdate = true;
  }
  // the monitor in the office: an old beige one on a bracket beside the lift
  monitor() {
    const o = new THREE.Group(); o.name = 'parking-monitor'; const paint = (g, c) => { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) { a[i * 3] = k.r; a[i * 3 + 1] = k.g; a[i * 3 + 2] = k.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }, P = [];
    const box = (w, h, d, x, y, z, c, b = .04) => { const g = new RoundedBoxGeometry(w, h, d, 3, b); g.translate(x, y, z); P.push(paint(g, c)); };
    box(2.02, 1.42, .34, 0, 0, 0, '#a99c7c', .07); const tail = new RoundedBoxGeometry(1.7, 1.16, .62, 3, .08), tp = tail.attributes.position; for (let i = 0; i < tp.count; i++) if (tp.getZ(i) < 0) { tp.setX(i, tp.getX(i) * .72); tp.setY(i, tp.getY(i) * .72); } tail.computeVertexNormals(); tail.translate(0, 0, -.44); P.push(paint(tail, '#93876a')); box(1.8, 1.08, .06, 0, .07, .16, '#15140f', .03); for (let i = 0; i < 4; i++) box(.07, .05, .03, .52 + i * .11, -.61, .18, '#3a3528', .012); box(.62, .07, .02, -.6, -.61, .175, '#2a261c', .008); box(.16, .16, .9, 0, .55, -.75, '#1a1a1c', .02); box(.5, .5, .06, 0, .55, -1.18, '#1a1a1c', .02);
    const body = new THREE.Mesh(mergeGeometries(P), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55 })); body.castShadow = false; o.add(body);
    const sg = new THREE.PlaneGeometry(1.68, .945, 16, 10), p = sg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / .84, y = p.getY(i) / .47; p.setZ(i, .05 * (1 - (x * x + y * y) * .5)); } sg.computeVertexNormals(); const scr = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: this.texture, color: new THREE.Color(1.5, 1.55, 1.6) })); scr.position.set(0, .07, .185); o.add(scr); this.screens.push(scr);
    const led = new THREE.Mesh(new THREE.SphereGeometry(.018, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, .3, .15) })); led.position.set(.42, -.61, .19); o.add(led); return o;
  }
}
const _o = new THREE.Object3D(), _pm = new THREE.Matrix4(), _fr = new THREE.Frustum();

export default {
  id: 'parkingcam', order: 58,
  init(G) {
    if (G.headless || !G.renderer) return; const P = G.parking = new Parking(G);
    const m = P.monitor(); m.position.set(-4.6, 4.2, 12.62); m.rotation.set(.13, Math.PI + .1, 0, 'YXZ'); // on the pillar beside the lift, above everybody's head (G.room?.office?.group || G.room?.group || G.scene).add(m); P.obj = m;
    G.bus.on('run', () => P.reset()); G.bus.on('empDead', d => { const e = d.emp?.def; if (e && !G.practice) P.wait = { t: 4.3, id: e.id, name: e.name }; }); G.bus.on('bossDead', () => { const e = G.emp?.def; if (e && !G.practice) P.takeSpot(e.id, e.name); });
    const first = () => { P.draw(); P.leave('__warm'); P.moves.forEach(c => { c.mv = null; c.lit = 1; }); P.draw(); P.reset(); P.live = false; P.liveT = 0; };
    if (G.warmup?.film) G.warmup.film(first); else try { first(); } catch (e) { G.err?.('parkingcam warm', e); } // compiled and drawn once at load, together with everything else (nofreeze.js)
  },
  update(G, dt, raw) { const P = G.parking; if (!P) return; P.update(dt, G.paused ? 0 : raw); if (P.obj) P.obj.visible = !G.camera || G.camera.position.distanceToSquared(P.obj.position) > 9; } // never between the camera and the fight
};
