// FX (S14): ribbons: weapon trails (smooth, sampled from the hand) and lightning. One mesh for all of them.
import * as THREE from 'three';
import { PREMUL, TAIL, R, clamp, lin } from './sprites.js';
const RB = 28, RN = 36, V = new THREE.Vector3(), V2 = new THREE.Vector3(), V3 = new THREE.Vector3(), V4 = new THREE.Vector3();
const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
export function makeRibbons(G) {
  const pos = new Float32Array(RB * RN * 6), uv = new Float32Array(RB * RN * 4), col = new Float32Array(RB * RN * 8), idx = []; for (let r = 0; r < RB; r++) for (let i = 0; i < RN - 1; i++) { const a = (r * RN + i) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(pos, 3), U = new THREE.BufferAttribute(uv, 2), C = new THREE.BufferAttribute(col, 4); for (const a of [P, U, C]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', P); g.setAttribute('uv', U); g.setAttribute('c', C); g.setIndex(idx);
  const m = new THREE.ShaderMaterial({ ...PREMUL, side: THREE.DoubleSide, vertexShader: 'attribute vec4 c; varying vec2 vUv; varying vec4 vC; void main(){ vUv=uv; vC=c; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: `
varying vec2 vUv; varying vec4 vC;
void main(){ float x=vUv.x,y=vUv.y;
  if(vC.a<0.){ float d=abs(y-.5)*2., a=-vC.a; gl_FragColor=vec4((vec3(1.)*smoothstep(.35,.0,d)*2.2+vC.rgb*pow(1.-d,2.)*1.2)*a,0.); }
  else { float a=pow(1.-x,1.6)*vC.a, st=.65+.35*sin(y*37.+x*5.)*sin(y*13.), tip=smoothstep(0.,.9,y)*smoothstep(1.02,.93,y); gl_FragColor=vec4((vC.rgb*tip*st*1.4+vec3(1.)*pow(y,14.)*step(y,.985)*.8)*a,a*tip*.18); }` + TAIL });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 19; mesh.name = 'fx-ribbons'; const slots = new Array(RB).fill(null), pa = new THREE.Vector3(), pb = new THREE.Vector3(); let time = 0;
  const blank = r => pos.fill(0, r * RN * 6, (r + 1) * RN * 6), paint = (q, x, c, a) => { const u = q * 4, k = q * 8; uv[u] = uv[u + 2] = x; uv[u + 1] = 0; uv[u + 3] = 1; for (let e = 0; e < 8; e += 4) { col[k + e] = c[0]; col[k + e + 1] = c[1]; col[k + e + 2] = c[2]; col[k + e + 3] = a; } };
  function trail(obj, tip, base, o = {}) { const r = slots.indexOf(null), h = { t: 1, obj, tip: new THREE.Vector3(tip.x, tip.y, tip.z), base: new THREE.Vector3(base.x, base.y, base.z), life: o.life || .2, c: lin(o.color === undefined ? 0x9fd0ff : o.color), al: o.alpha === undefined ? 1 : o.alpha, hist: [], live: o.on !== false, on() { h.live = true; return h; }, off() { h.live = false; return h; }, color(c) { h.c = lin(c); return h; }, set() { return h; }, kill() { h.dead = true; h.live = false; } }; if (r >= 0) slots[r] = h; return h; }
  function bolt(a, b, o = {}) { const r = slots.indexOf(null); if (r < 0) return null; return slots[r] = { a: new THREE.Vector3(a.x, a.y || .1, a.z), b: new THREE.Vector3(b.x, b.y || .1, b.z), w: o.width || .16, life: o.life || .22, t0: time, c: lin(o.color === undefined ? 0x6fc3ff : o.color), jit: o.jitter === undefined ? .35 : o.jitter, next: 0, kill() { this.life = 0; } }; }
  function update(t) {
    time = t; let any = false;
    for (let r = 0; r < RB; r++) {
      const h = slots[r]; if (!h) continue; any = true; const q0 = r * RN;
      if (h.t) {
        if (h.live && h.obj) { h.obj.updateWorldMatrix(true, false); pa.copy(h.base).applyMatrix4(h.obj.matrixWorld); pb.copy(h.tip).applyMatrix4(h.obj.matrixWorld); if (!h.hist.length || h.hist[0].t < t) { const s = h.hist.length > 14 ? h.hist.pop() : {}; s.t = t; s.v = [pa.x, pa.y, pa.z, pb.x, pb.y, pb.z]; h.hist.unshift(s); } }
        const H = h.hist; while (H.length && t - H[H.length - 1].t > h.life) H.pop(); const n = H.length; if (n < 2) { blank(r); if (h.dead) slots[r] = null; continue; }
        for (let i = 0; i < RN; i++) { const f = i / (RN - 1) * (n - 1), k = Math.min(f | 0, n - 2), u = f - k, a = H[Math.max(k - 1, 0)], b = H[k], c = H[k + 1], d = H[Math.min(k + 2, n - 1)], p = (q0 + i) * 6; for (let e = 0; e < 6; e++) pos[p + e] = cr(a.v[e], b.v[e], c.v[e], d.v[e], u); paint(q0 + i, clamp((t - (b.t + (c.t - b.t) * u)) / h.life, 0, 1), h.c, h.al); }
      } else {
        const age = t - h.t0; if (age > h.life) { blank(r); slots[r] = null; continue; }
        if (t >= h.next) { h.next = t + .035; const cam = G.camera ? G.camera.position : V3.set(0, 9, 0); V.subVectors(h.b, h.a); const L = V.length() || 1; V.divideScalar(L); let ox = 0, oy = 0, oz = 0; for (let i = 0; i < RN; i++) { const f = i / (RN - 1), env = Math.sin(f * Math.PI); if (i % 3 === 0) { ox = R(-1, 1) * h.jit; oy = R(-1, 1) * h.jit; oz = R(-1, 1) * h.jit; } V2.copy(h.a).addScaledVector(V, L * f); V2.x += ox * env; V2.y = Math.max(.05, V2.y + oy * env); V2.z += oz * env; V4.crossVectors(V, V3.subVectors(cam, V2)).normalize().multiplyScalar(h.w); const p = (q0 + i) * 6; pos[p] = V2.x - V4.x; pos[p + 1] = V2.y - V4.y; pos[p + 2] = V2.z - V4.z; pos[p + 3] = V2.x + V4.x; pos[p + 4] = V2.y + V4.y; pos[p + 5] = V2.z + V4.z; } }
        const a = -(1 - age / h.life) * (Math.random() < .15 ? .4 : 1) - .001; for (let i = 0; i < RN; i++) paint(q0 + i, 0, h.c, a);
      }
    }
    mesh.visible = any; if (any) P.needsUpdate = U.needsUpdate = C.needsUpdate = true;
  }
  return { mesh, trail, bolt, update, clear() { for (let r = 0; r < RB; r++) if (slots[r] && !slots[r].t) { blank(r); slots[r] = null; } } };
}
