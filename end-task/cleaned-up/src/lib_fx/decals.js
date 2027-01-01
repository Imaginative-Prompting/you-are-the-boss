// FX (S14): cracks, scorch, coffee, stamps. They stay for a while, so the carpet tells the story of the fight. One draw call.
import * as THREE from 'three';
import { PREMUL, TAIL, R, pick, TAU, clamp, noise2 } from './sprites.js';
const DEC = { crack: 0, crack2: 1, crack3: 2, scorch: 3, coffee: 4, coffee2: 5, ink: 6, skid: 7, stamp: 8, glitch: 9, frost: 10, denied: 14, closed: 15 }, MAX = 160;
function atlas() {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S * 4; const g = c.getContext('2d');
  const cell = (i, fn) => { g.save(); g.translate((i % 4) * S, (i >> 2) * S); g.beginPath(); g.rect(1, 1, S - 2, S - 2); g.clip(); g.translate(S / 2, S / 2); fn(); g.restore(); };
  for (let k = 0; k < 3; k++) cell(k, () => {
    const G = g.createRadialGradient(0, 0, 0, 0, 0, 70); G.addColorStop(0, 'rgba(8,8,12,.75)'); G.addColorStop(1, 'rgba(8,8,12,0)'); g.fillStyle = G; g.fillRect(-128, -128, 256, 256); const n = 9 + k * 2;
    const go = (x, y, a, w, len) => { while (len > 0 && w > .4) { const st = R(6, 15), nx = x + Math.cos(a) * st, ny = y + Math.sin(a) * st; g.lineWidth = w; for (const [o, col] of [[1.6, 'rgba(235,240,255,.28)'], [0, 'rgba(4,4,8,.95)']]) { g.strokeStyle = col; g.beginPath(); g.moveTo(x + o, y + o); g.lineTo(nx + o, ny + o); g.stroke(); } x = nx; y = ny; a += R(-.45, .45); w *= .9; len -= st; if (Math.random() < .2) go(x, y, a + R(-1.1, 1.1), w * .7, len * .6); } };
    for (let i = 0; i < n; i++) go(0, 0, i / n * TAU + R(-.2, .2), R(4, 7), R(75, 120));
    g.lineWidth = 1.6; g.strokeStyle = 'rgba(4,4,8,.7)'; for (let r = 26; r < 90; r += 24) for (let i = 0; i < n; i++) if (Math.random() < .65) { const a = i / n * TAU, b = a + TAU / n; g.beginPath(); g.moveTo(Math.cos(a) * r, Math.sin(a) * r); g.lineTo(Math.cos(b) * r, Math.sin(b) * r); g.stroke(); }
  });
  const splat = (i, col, n, r0) => cell(i, () => { g.fillStyle = col; g.beginPath(); for (let a = 0; a <= 40; a++) { const t = a / 40 * TAU, r = r0 * (.85 + .15 * Math.sin(t * 3 + i) + .1 * Math.sin(t * 7)); g.lineTo(Math.cos(t) * r, Math.sin(t) * r); } g.fill(); for (let k = 0; k < n; k++) { const a = R(TAU), r = R(r0, 118), s = R(2, 11) * (1 - (r - r0) / 150); g.beginPath(); g.ellipse(Math.cos(a) * r, Math.sin(a) * r, s * 1.8, s, a, 0, TAU); g.fill(); } g.globalCompositeOperation = 'source-atop'; const G = g.createRadialGradient(-18, -18, 4, 0, 0, r0 * 1.3); G.addColorStop(0, 'rgba(255,255,255,.22)'); G.addColorStop(.6, 'rgba(255,255,255,0)'); G.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = G; g.fillRect(-128, -128, 256, 256); });
  splat(4, 'rgba(74,38,14,.86)', 26, 52); splat(5, 'rgba(74,38,14,.8)', 46, 24); splat(6, 'rgba(14,18,60,.92)', 30, 48);
  const soot = (i, rgb, b) => { const n = noise2(40 + i), im = g.createImageData(S, S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const r = Math.hypot(x - 128, y - 128) / 126, m = n(x / 26, y / 26), k = (x + y * S) * 4; im.data[k] = rgb[0]; im.data[k + 1] = rgb[1]; im.data[k + 2] = rgb[2]; im.data[k + 3] = 255 * b * clamp((1 - r) * 2.1 - (1 - m) * .9, 0, 1); } g.putImageData(im, (i % 4) * S, (i >> 2) * S); };
  soot(3, [9, 8, 9], .92); soot(10, [205, 230, 255], .7);
  cell(7, () => { for (const x of [-26, 26]) { const G = g.createLinearGradient(0, -124, 0, 124); G.addColorStop(0, 'rgba(8,8,10,0)'); G.addColorStop(.4, 'rgba(8,8,10,.75)'); G.addColorStop(1, 'rgba(8,8,10,0)'); g.fillStyle = G; g.fillRect(x - 6, -124, 12, 248); } });
  const stamp = (i, s) => cell(i, () => { g.rotate(-.12); g.strokeStyle = g.fillStyle = '#c4121f'; g.lineWidth = 9; g.strokeRect(-112, -42, 224, 84); g.font = `900 ${Math.min(62, 330 / s.length)}px Impact,Arial Black,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 0, 4); g.globalCompositeOperation = 'destination-out'; for (let k = 0; k < 260; k++) g.fillRect(R(-124, 124), R(-60, 60), R(1, 5), R(1, 3)); });
  stamp(8, 'REJECTED'); stamp(14, 'DENIED'); stamp(15, 'CLOSED');
  cell(9, () => { for (let k = 0; k < 190; k++) { const a = R(TAU), r = Math.pow(Math.random(), .7) * 112, s = 8 * ((1 + R(2)) | 0); g.fillStyle = pick(['#0b37ff', '#0b37ff', '#1f57ff', '#0016a8', '#ffffff', '#7fb0ff']); g.globalAlpha = R(.5, 1) * (1 - r / 130); g.fillRect(Math.round(Math.cos(a) * r / 8) * 8, Math.round(Math.sin(a) * r / 8) * 8, s, 8); } });
  const t = new THREE.CanvasTexture(c); t.premultiplyAlpha = true; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; return t;
}
export function makeDecals() {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1]), 3)); g.setIndex([0, 2, 1, 0, 3, 2]);
  const A = [0, 1].map(i => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('d' + i, a); return a; }); for (let i = 0; i < MAX; i++) A[1].array[i * 4 + 1] = -1e5; g.instanceCount = MAX;
  const m = new THREE.ShaderMaterial({ ...PREMUL, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, uniforms: { uTime: { value: 0 }, uMap: { value: atlas() }, uLight: { value: new THREE.Color(.62, .64, .7) } }, vertexShader: `
attribute vec4 d0,d1; uniform float uTime; varying vec2 vUv; varying float vA,vG;
void main(){ float age=uTime-d1.y, k=age/max(d1.z,.01); if(age<0.||k>=1.||d0.w<=0.){ gl_Position=vec4(2.,2.,2.,1.); return; } float s=sin(d0.z),c=cos(d0.z),z=d0.w*(.82+.18*smoothstep(0.,.12,age)); vec2 q=position.xz*z;
  gl_Position=projectionMatrix*viewMatrix*vec4(q.x*c+q.y*s+d0.x,.014+d1.w*.00006,-q.x*s+q.y*c+d0.y,1.); vG=(d1.x>8.5&&d1.x<9.5)?1.:0.; vUv=(vec2(mod(d1.x,4.),3.-floor(d1.x/4.))+vec2(position.x,-position.z)*.496+.5)/4.; vA=1.-smoothstep(.8,1.,k); }`, fragmentShader: `
uniform sampler2D uMap; uniform vec3 uLight; uniform float uTime; varying vec2 vUv; varying float vA,vG;
void main(){ vec4 t=texture2D(uMap,vUv); if(t.a<.01) discard; vec3 c=pow(t.rgb/max(t.a,.004),vec3(2.2))*(vG>.5?vec3(1.7+.6*sin(uTime*7.+vUv.x*90.)):uLight); gl_FragColor=vec4(c*t.a*vA,t.a*vA);` + TAIL });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 3; mesh.name = 'fx-decals'; let head = 0, time = 0, until = 0;
  return { mesh, light: m.uniforms.uLight.value, decal(kind, p, o = {}) { const id = DEC[Array.isArray(kind) ? pick(kind) : kind]; if (id === undefined || (p.y || 0) > 2.5) return; const i = head, life = o.life || 45; A[0].setXYZW(i, p.x, p.z, o.yaw === undefined ? R(TAU) : o.yaw, o.r || 1); A[1].setXYZW(i, id, time + (o.delay || 0), life, i); head = (head + 1) % MAX; until = Math.max(until, time + life + 1); A[0].needsUpdate = A[1].needsUpdate = true; },
    clear() { for (let i = 0; i < MAX; i++) A[0].array[i * 4 + 3] = 0; A[0].needsUpdate = true; }, update(t) { time = t; m.uniforms.uTime.value = t; mesh.visible = t < until; } };
}
