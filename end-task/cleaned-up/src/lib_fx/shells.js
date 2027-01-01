// FX (S14): upright shells: the wall of a shock wave, pillars of light. One draw call.
import * as THREE from 'three';
import { PREMUL, TAIL, lin } from './sprites.js';
const MAX = 32;
export function makeShells() {
  const g0 = new THREE.CylinderGeometry(1, 1, 1, 56, 1, true); g0.translate(0, .5, 0); const g = new THREE.InstancedBufferGeometry(); g.index = g0.index; g.setAttribute('position', g0.attributes.position); g.setAttribute('uv', g0.attributes.uv);
  const A = [0, 1, 2].map(i => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('s' + i, a); return a; }); for (let i = 0; i < MAX; i++) A[1].array[i * 4 + 2] = -1e5; g.instanceCount = MAX;
  const m = new THREE.ShaderMaterial({ ...PREMUL, side: THREE.DoubleSide, uniforms: { uTime: { value: 0 } }, vertexShader: `
attribute vec4 s0,s1,s2; uniform float uTime; varying vec2 vUv; varying vec4 vC; varying float vK,vPil;
void main(){ float k=(uTime-s1.z)/max(s1.w,.01); vUv=uv; vC=s2; vK=k; vPil=s0.w<0.?1.:0.; if(k<0.||k>=1.){ gl_Position=vec4(2.,2.,2.,1.); return; }
  float e=vPil>.5?1.-pow(1.-k,3.):k, r=mix(s1.x,s1.y,e), h=abs(s0.w)*(vPil>.5?1.:1.-k*.8); gl_Position=projectionMatrix*viewMatrix*vec4(position.x*r+s0.x,position.y*h+s0.y,position.z*r+s0.z,1.); }`, fragmentShader: `
varying vec2 vUv; varying vec4 vC; varying float vK,vPil; uniform float uTime;
void main(){ float y=vUv.y, a=pow(1.-y,2.2)*(1.-vK*vK); a*=.75+.25*sin(vUv.x*88.+y*5.+uTime*9.); if(vPil>.5) a*=.8*smoothstep(0.,.08,vK);
  vec3 c=mix(vC.rgb,vec3(1.),pow(1.-y,9.)*.6)*a*vC.a; gl_FragColor=vec4(c,a*.12);` + TAIL });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 18; mesh.name = 'fx-shells'; let head = 0, time = 0, until = 0;
  return { mesh, shell(p, o = {}) { const i = head; head = (head + 1) % MAX; const c = lin(o.color === undefined ? 0x6fb0ff : o.color), life = o.life || .5; A[0].setXYZW(i, p.x, o.y || 0, p.z, o.pillar ? -(o.h || 5) : (o.h || .8)); A[1].setXYZW(i, o.r0 === undefined ? .2 : o.r0, o.r1 || 4, time + (o.delay || 0), life); A[2].setXYZW(i, c[0], c[1], c[2], o.hdr || 1.1); for (const a of A) a.needsUpdate = true; until = Math.max(until, time + life + (o.delay || 0)); },
    update(t) { time = t; m.uniforms.uTime.value = t; mesh.visible = t < until; } };
}
