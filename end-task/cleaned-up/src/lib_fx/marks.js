// FX (S14): shock waves on the floor (instanced, one draw call). Attack telegraphs live in core/telegraph.js.
import * as THREE from 'three';
import { PREMUL, TAIL, lin } from './sprites.js';
const MAX = 48;
export function makeMarks() {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1]), 3)); g.setIndex([0, 2, 1, 0, 3, 2]);
  const A = [0, 1].map(i => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('m' + i, a); return a; });
  const C = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3); g.setAttribute('mc', C); for (let i = 0; i < MAX; i++) A[1].array[i * 4 + 1] = -1e5; g.instanceCount = MAX;
  const m = new THREE.ShaderMaterial({ ...PREMUL, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { uTime: { value: 0 } }, vertexShader: `
attribute vec4 m0,m1; attribute vec3 mc; uniform float uTime; varying vec2 vP; varying vec4 vM; varying vec3 vC;
void main(){ float k=(uTime-m1.y)/max(m1.z,.01); vM=vec4(m0.z,m0.w,clamp(k,0.,1.),0.); vC=mc; if(k<0.||k>1.){ gl_Position=vec4(2.,2.,2.,1.); return; }
  vP=position.xz*(m0.z+.4); gl_Position=projectionMatrix*viewMatrix*vec4(vP.x+m0.x,.04,vP.y+m0.y,1.); }`, fragmentShader: `
varying vec2 vP; varying vec4 vM; varying vec3 vC;
void main(){ float k=vM.z, L=length(vP), x=vM.x*k-L, w=vM.y;
  float lead=smoothstep(-.12,0.,x)*exp(-max(x,0.)*7.), body=smoothstep(0.,.1,x)*smoothstep(w*2.8,0.,x), rip=.6+.4*sin(x*22.-atan(vP.x,vP.y)*6.), fade=1.-k*k*k;
  vec3 c=(mix(vC,vec3(1.),.6)*lead*2.4+vC*body*rip*.7)*fade; if(lead+body<.004) discard; gl_FragColor=vec4(c,body*.22*fade);` + TAIL });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.name = 'fx-waves'; let head = 0, time = 0, until = 0;
  const H = { set() { return H; }, kill() {} };
  return { mesh, mark(o) { const p = o.at || o.pos; if (!p || o.shape !== 'wave') return H; const i = head; head = (head + 1) % MAX; const dur = o.dur || .4, c = lin(o.color === undefined ? 0x4f9bff : o.color); A[0].setXYZW(i, p.x, p.z, o.r || 4, o.r0 || .8); A[1].setXYZW(i, 0, time, dur, 0); C.setXYZ(i, c[0], c[1], c[2]); A[0].needsUpdate = A[1].needsUpdate = C.needsUpdate = true; until = Math.max(until, time + dur); return H; },
    clear() { for (let i = 0; i < MAX; i++) A[1].array[i * 4 + 1] = -1e5; A[1].needsUpdate = true; }, update(t) { time = t; m.uniforms.uTime.value = t; mesh.visible = t < until; } };
}
