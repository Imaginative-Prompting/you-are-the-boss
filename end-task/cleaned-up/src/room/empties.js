// THE OFFICE EMPTIES (s70). Everything on and behind the west wall.
// Behind the glass is the open-plan floor: one desk for everybody who is still employed. They have turned their chairs round
// to watch the fight. Roll near the glass and they all swing back and pretend to work. With every firing one desk goes dark,
// from the far end towards you: lamp, ceiling panel, screen, then the box, then the desk itself. In the end one phone rings
// in the dark and nobody picks up. Motion-sensor lights: roll past the glass and they come on for a moment, over nothing.
// Above the glass: the split-flap HEADCOUNT board and the EMPLOYEE OF THE MONTH wall, where everybody you beat becomes you.
//   G.room.empties: setProgress(beaten,total,instant) · layoff(sec) board runs from 17640 down · headcount(n,sec) · view = camera spots
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const XW = -19, N = 15, CEIL = 3.45, FLOORW = 18, HZ = 14, BIG = 17640;
const COLS = [-31.9, -27.4, -22.9], ROWS = [-10.6, -5.3, 0, 5.3, 10.6];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k;
const ease = k => k * k * (3 - 2 * k), angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

// who sits there: shirt, hair, skin, long hair?, what is on the desk, what the screen shows, the face in the frame
const WHO = {
  intern: ['#e8b23a', '#5a3620', '#efc3a0', 0, 'cans', 'todo'], sales: ['#eaf1fb', '#6b4320', '#e2ab88', 0, 'trophy', 'chart'],
  circlingback: ['#7fa6c9', '#a8743c', '#f0c8a8', 1, 'papers', 'mail'], helpdesk: ['#3f7f6a', '#2a1c14', '#c98f68', 0, 'cans', 'tickets'],
  facilities: ['#d07a2c', '#8b8b86', '#d8a27c', 0, 'plant', 'plan'], hr: ['#b65a7c', '#7a2f1c', '#f1c9ae', 1, 'plant', 'smile'],
  accountant: ['#8d8f98', '#c9c5ba', '#ecc4a4', 0, 'papers', 'sheet'], attorney: ['#2b2f3d', '#191614', '#a9714c', 1, 'papers', 'doc'],
  legal: ['#2b2f3d', '#191614', '#a9714c', 1, 'papers', 'doc'], manager: ['#9db7d8', '#4a3526', '#e6b592', 0, 'trophy', 'calendar'],
  qa: ['#6d5fa8', '#1d1a22', '#e9bd9b', 1, 'cans', 'bugs'], janitor: ['#5b6f86', '#b9b9b4', '#c08a64', 0, 'plant', 'plan'],
  remote: ['#c9c2b0', '#6a4a30', '#f0c6a6', 0, 'plant', 'beach'], assistant: ['#c03a48', '#23150f', '#d9a27e', 1, 'papers', 'calendar'],
  sysadmin: ['#22242a', '#4b4640', '#dcaa88', 1, 'cans', 'term'], founder: ['#b7a27a', '#e3e0d6', '#eec6a8', 0, 'trophy', 'term'],
};
const ANY = [['#5f86b0', '#3a2518', '#e8bb98', 0, 'plant', 'sheet'], ['#b04a4a', '#7c5a34', '#f0c8a8', 1, 'cans', 'mail'], ['#6f9a63', '#1b1714', '#a06a48', 0, 'papers', 'chart'], ['#cfc9bb', '#8b3a20', '#f2ccb2', 1, 'trophy', 'doc']];
const who = d => WHO[d?.id] || ANY[((d?.order || 0) + (d?.id || '').length) % ANY.length];

// ------------------------------------------------------------------ small geometry kit, everything ends up in one vertex-coloured mesh
const _c = new THREE.Color();
function paint(g, c) { g = g.index ? g.toNonIndexed() : g; _c.set(c); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = _c.r; a[i * 3 + 1] = _c.g; a[i * 3 + 2] = _c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; }
const put = (g, x, y, z, rx = 0, ry = 0, rz = 0) => { if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); return g.translate(x, y, z); };
const box = (w, h, d, x, y, z, c, rx, ry, rz) => paint(put(new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz), c);
const cyl = (a, b, h, x, y, z, c, s = 12, rx, ry, rz) => paint(put(new THREE.CylinderGeometry(a, b, h, s), x, y, z, rx, ry, rz), c);
const ball = (r, x, y, z, c, sx = 1, sy = 1, sz = 1, s = 14) => paint(put(new THREE.SphereGeometry(r, s, Math.max(6, s * .7 | 0)).scale(sx, sy, sz), x, y, z), c);
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
function limb(p, q, r0, r1, c) { _a.set(...p); _b.set(...q); const l = _a.distanceTo(_b), g = new THREE.CylinderGeometry(r1, r0, l, 9, 1, true); _q.setFromUnitVectors(UP, _b.clone().sub(_a).normalize()); g.applyQuaternion(_q); g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); return [paint(g, c), ball(r0, ...p, c, 1, 1, 1, 9), ball(r1, ...q, c, 1, 1, 1, 9)]; }
const merge = a => { const g = mergeGeometries(a.flat(9), false); g.computeBoundingSphere(); return g; };

// ------------------------------------------------------------------ 15 ceiling panels + 15 desk lamps + 15 screens as light, for the price of one shader loop
const U = { uP: { value: [] }, uL: { value: [] }, uS: { value: [] }, uCrash: { value: new THREE.Vector4(0, 0, 0, 0) }, uAmb: { value: 1 } };
for (let i = 0; i < N; i++) { U.uP.value.push(new THREE.Vector4(0, CEIL, 0, 0)); U.uL.value.push(new THREE.Vector4(0, 1.2, 0, 0)); U.uS.value.push(new THREE.Vector4(0, 1.1, 0, 0)); }
function lit(m, k = 1) {
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    prev?.call(m, s, r); Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vEW;').replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 ew=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        ew=instanceMatrix*ew;
      #endif
      vEW=(modelMatrix*ew).xyz; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vEW; uniform vec4 uP[${N}]; uniform vec4 uL[${N}]; uniform vec4 uS[${N}]; uniform vec4 uCrash; uniform float uAmb;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { if(uCrash.w>0. && distance(vEW,uCrash.xyz)<uCrash.w) discard;
        vec3 nW=normalize(inverseTransformDirection(normal,viewMatrix)), acc=vec3(0.), d; float r2;
        for(int i=0;i<${N};i++){
          if(uP[i].w>.003){ d=uP[i].xyz-vEW; r2=dot(d,d); acc+=vec3(.80,.92,1.)*uP[i].w*(max(dot(nW,d)*inversesqrt(r2),0.)*.9+.1)/(1.+r2*.34); }
          if(uL[i].w>.003){ d=uL[i].xyz-vEW; r2=dot(d,d); acc+=vec3(1.,.64,.27)*uL[i].w*(max(dot(nW,d)*inversesqrt(r2),0.)*.85+.15)/(.10+r2*3.2); }
          if(uS[i].w>.003){ d=uS[i].xyz-vEW; r2=dot(d,d); acc+=vec3(.35,.72,1.)*uS[i].w*(max(dot(nW,d)*inversesqrt(r2),0.)*.9+.1)/(.12+r2*3.); }
        }
        totalEmissiveRadiance+=diffuseColor.rgb*acc*${k.toFixed(2)}; }`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        reflectedLight.directDiffuse*=.05*uAmb; reflectedLight.directSpecular*=.03; reflectedLight.indirectDiffuse*=.12*uAmb; reflectedLight.indirectSpecular*=.10*uAmb;`);
  };
  m.customProgramCacheKey = () => 'empties' + k + (m.map ? 1 : 0) + (m.vertexColors ? 1 : 0);
  return m;
}

// ------------------------------------------------------------------ a handful of quads that can move and change their picture: 1 draw call
class Quads {
  constructor(n, mat, sph) {
    this.g = new THREE.BufferGeometry(); this.p = new Float32Array(n * 12); this.u = new Float32Array(n * 8); this.k = new Float32Array(n * 12).fill(1);
    const ix = []; for (let i = 0; i < n; i++) ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
    this.g.setIndex(ix); this.g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); this.g.setAttribute('uv', new THREE.BufferAttribute(this.u, 2)); this.g.setAttribute('color', new THREE.BufferAttribute(this.k, 3));
    this.mesh = new THREE.Mesh(this.g, mat); if (sph) this.g.boundingSphere = sph; else this.mesh.frustumCulled = false;
  }
  // corners: bottom-left, bottom-right, top-right, top-left
  pos(i, a, b, c, d) { const p = this.p, o = i * 12; for (let k = 0; k < 3; k++) { p[o + k] = a[k]; p[o + 3 + k] = b[k]; p[o + 6 + k] = c[k]; p[o + 9 + k] = d[k]; } this.g.attributes.position.needsUpdate = true; }
  uv(i, u0, v0, u1, v1) { const o = i * 8; this.u.set([u0, v0, u1, v0, u1, v1, u0, v1], o); this.g.attributes.uv.needsUpdate = true; }
  tint(i, r, g = r, b = r) { for (let k = 0; k < 4; k++) { this.k[i * 12 + k * 3] = r; this.k[i * 12 + k * 3 + 1] = g; this.k[i * 12 + k * 3 + 2] = b; } this.g.attributes.color.needsUpdate = true; }
}
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const texOf = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

// ------------------------------------------------------------------ pictures
const SW = 256, SH = 192;
function drawScreen(x, ox, oy, kind, name) {
  x.save(); x.translate(ox, oy); x.beginPath(); x.rect(0, 0, SW, SH); x.clip();
  const bar = (t, c = '#0a2a8c') => { x.fillStyle = '#c3c7cb'; x.fillRect(8, 8, SW - 16, SH - 16); x.fillStyle = c; x.fillRect(11, 11, SW - 22, 20); x.fillStyle = '#fff'; x.font = 'bold 14px Verdana,sans-serif'; x.fillText(t, 17, 26); x.fillStyle = '#c3c7cb'; x.fillRect(SW - 30, 13, 16, 15); x.fillStyle = '#000'; x.fillText('x', SW - 26, 25); };
  x.fillStyle = '#0b8080'; x.fillRect(0, 0, SW, SH);
  if (kind === 'off') { x.fillStyle = '#04060a'; x.fillRect(0, 0, SW, SH); }
  else if (kind === 'gone') { x.fillStyle = '#0a1ea8'; x.fillRect(0, 0, SW, SH); x.fillStyle = '#e9eeff'; x.textAlign = 'center'; x.font = 'bold 21px Courier New,monospace'; x.fillText('ACCOUNT', SW / 2, 66); x.fillText('DISABLED', SW / 2, 90); x.font = '13px Courier New,monospace'; x.fillText(name.toUpperCase().slice(0, 26), SW / 2, 122); x.fillText('Thank you for your service_', SW / 2, 150); }
  else if (kind === 'sheet') { bar('Budget_final_FINAL'); x.fillStyle = '#fff'; x.fillRect(12, 34, SW - 24, SH - 48); x.strokeStyle = '#b8bcc4'; for (let i = 0; i < 8; i++) { x.strokeRect(12.5 + i * 29, 34.5, 29, SH - 48); } for (let i = 0; i < 10; i++) x.strokeRect(12.5, 34.5 + i * 14.5, SW - 24, 14.5); x.fillStyle = '#c4141c'; x.font = '10px Verdana'; for (let i = 0; i < 40; i++) x.fillText('-' + (17 + i * 37 % 83), 16 + (i % 8) * 29, 46 + (i / 8 | 0) * 29); x.fillStyle = '#1f9d3a'; x.fillRect(128, 92, 29, 15); }
  else if (kind === 'chart') { bar('Q4 pipeline'); x.fillStyle = '#fff'; x.fillRect(12, 34, SW - 24, SH - 48); ['#1769d1', '#e0a41a', '#c4262e', '#1f9d3a', '#1769d1', '#e0a41a'].forEach((c, i) => { x.fillStyle = c; const h = 100 - i * 16; x.fillRect(28 + i * 35, 168 - h, 24, h); }); x.strokeStyle = '#c4141c'; x.lineWidth = 5; x.beginPath(); x.moveTo(22, 52); x.lineTo(236, 158); x.stroke(); }
  else if (kind === 'mail') { bar('Inbox (4,812)'); x.fillStyle = '#fff'; x.fillRect(12, 34, SW - 24, SH - 48); x.font = '12px Verdana'; for (let i = 0; i < 8; i++) { x.fillStyle = i < 5 ? '#000' : '#667'; x.fillText('RE: '.repeat(1 + (i * 3) % 5) + 'circling back', 18, 50 + i * 16); } }
  else if (kind === 'term') { x.fillStyle = '#020a04'; x.fillRect(0, 0, SW, SH); x.fillStyle = '#35f06a'; x.font = '13px Courier New,monospace'; ['$ whoami', 'the only one who knows', '$ uptime', '9131 days', '$ rm -rf /ceo', 'permission denied', '$ sudo rm -rf /ceo', '[sudo] password: ****', '_'].forEach((t, i) => x.fillText(t, 10, 22 + i * 18)); }
  else if (kind === 'bugs') { bar('Known bugs: 65,535', '#7a1020'); x.fillStyle = '#fff'; x.fillRect(12, 34, SW - 24, SH - 48); x.font = '12px Verdana'; for (let i = 0; i < 8; i++) { x.fillStyle = '#c4141c'; x.fillRect(18, 42 + i * 16, 9, 9); x.fillStyle = '#111'; x.fillText(['works on my pane', 'will not fix', 'it is a feature', 'cannot reproduce'][i % 4], 34, 51 + i * 16); } }
  else if (kind === 'doc') { bar('Severance_v9.doc'); x.fillStyle = '#fff'; x.fillRect(48, 36, 160, SH - 44); x.fillStyle = '#333'; for (let i = 0; i < 13; i++) x.fillRect(60, 48 + i * 10, i % 4 === 3 ? 70 : 134, 3); x.fillStyle = '#c4141c'; x.font = 'bold 22px Georgia'; x.fillText('$0.00', 98, 168); }
  else if (kind === 'calendar') { bar('My week'); for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) { x.fillStyle = ['#e25b5b', '#4a90e2', '#e2b04a', '#62b36c'][(i * 3 + j * 5) % 4]; x.fillRect(14 + i * 46, 36 + j * 20, 43, 18); } }
  else if (kind === 'tickets') { bar('Tickets waiting: 104'); x.fillStyle = '#fff'; x.fillRect(12, 34, SW - 24, SH - 48); x.fillStyle = '#c4141c'; x.font = 'bold 64px Verdana'; x.textAlign = 'center'; x.fillText('104', SW / 2, 112); x.fillStyle = '#222'; x.font = '13px Verdana'; x.fillText('Did you turn it off and on?', SW / 2, 150); }
  else if (kind === 'beach') { const g = x.createLinearGradient(0, 0, 0, SH); g.addColorStop(0, '#ff9b57'); g.addColorStop(.6, '#ffd98a'); g.addColorStop(.61, '#2a9bb5'); g.addColorStop(1, '#1a6d8c'); x.fillStyle = g; x.fillRect(0, 0, SW, SH); x.fillStyle = '#fff4c8'; x.beginPath(); x.arc(150, 96, 26, 0, 7); x.fill(); x.fillStyle = '#e8cf9a'; x.fillRect(0, 160, SW, 32); }
  else if (kind === 'smile') { bar('Wellbeing survey'); x.fillStyle = '#ffd23c'; x.beginPath(); x.arc(SW / 2, 104, 46, 0, 7); x.fill(); x.fillStyle = '#111'; x.beginPath(); x.arc(112, 92, 6, 0, 7); x.arc(144, 92, 6, 0, 7); x.fill(); x.lineWidth = 5; x.strokeStyle = '#111'; x.beginPath(); x.arc(SW / 2, 106, 26, .3, Math.PI - .3); x.stroke(); }
  else { bar(kind === 'plan' ? 'Floor plan' : 'To do'); x.fillStyle = '#fff'; x.fillRect(12, 34, SW - 24, SH - 48); x.fillStyle = '#222'; x.font = '14px Verdana'; ['learn everyone\'s name', 'find the bathroom', 'get a login', 'fight the CEO'].forEach((t, i) => { x.strokeRect(20, 44 + i * 30, 13, 13); x.fillText(t, 42, 56 + i * 30); }); }
  x.restore();
}
const PW = 200, PH = 250;
function drawPortrait(x, ox, oy, d, boss) {
  x.save(); x.translate(ox, oy); x.beginPath(); x.rect(0, 0, PW, PH); x.clip();
  const w = boss ? ['#7d2230', '#8a5a34', '#f0c5a2', 0] : who(d), cx = PW / 2;
  const g = x.createRadialGradient(cx, 90, 20, cx, 110, 180); if (boss) { g.addColorStop(0, '#5f86c8'); g.addColorStop(1, '#12224e'); } else { g.addColorStop(0, '#c9d3da'); g.addColorStop(1, '#5d6b78'); }
  x.fillStyle = g; x.fillRect(0, 0, PW, PH);
  if (w[3]) { x.fillStyle = w[1]; x.beginPath(); x.ellipse(cx, 104, 52, 68, 0, 0, 7); x.fill(); }                       // long hair behind
  x.fillStyle = w[0]; x.beginPath(); x.moveTo(14, 212); x.quadraticCurveTo(22, 164, 74, 156); x.lineTo(126, 156); x.quadraticCurveTo(178, 164, 186, 212); x.lineTo(186, 212); x.closePath(); x.fill();
  x.fillStyle = '#fff'; x.beginPath(); x.moveTo(78, 154); x.lineTo(cx, 186); x.lineTo(122, 154); x.closePath(); x.fill();
  x.fillStyle = boss ? '#c69a2c' : '#33425e'; x.beginPath(); x.moveTo(cx - 7, 172); x.lineTo(cx + 7, 172); x.lineTo(cx + 9, 212); x.lineTo(cx - 9, 212); x.closePath(); x.fill();
  x.fillStyle = w[2]; x.fillRect(cx - 14, 134, 28, 26); x.beginPath(); x.ellipse(cx, 100, 38, 48, 0, 0, 7); x.fill();
  x.beginPath(); x.ellipse(cx - 39, 104, 7, 11, 0, 0, 7); x.ellipse(cx + 39, 104, 7, 11, 0, 0, 7); x.fill();
  x.fillStyle = w[1]; x.beginPath();
  if (boss) { x.moveTo(58, 104); x.quadraticCurveTo(48, 44, 98, 42); x.quadraticCurveTo(152, 40, 143, 104); x.quadraticCurveTo(140, 82, 128, 76); x.quadraticCurveTo(98, 84, 76, 70); x.quadraticCurveTo(64, 82, 58, 104); }
  else { x.moveTo(61, 98); x.quadraticCurveTo(56, 46, 100, 46); x.quadraticCurveTo(146, 46, 139, 98); x.quadraticCurveTo(134, 74, 118, 70); x.quadraticCurveTo(88, 76, 74, 74); x.quadraticCurveTo(64, 80, 61, 98); }
  x.fill();
  x.fillStyle = '#23262c'; x.beginPath(); x.arc(85, 102, 4, 0, 7); x.arc(115, 102, 4, 0, 7); x.fill();
  x.strokeStyle = '#7b4a35'; x.lineWidth = 3; x.beginPath(); x.arc(cx, 116, boss ? 19 : 14, .35, Math.PI - .35); x.stroke();
  if (boss) { x.strokeStyle = '#b98a3a'; x.lineWidth = 4.5; for (const s of [-1, 1]) { x.beginPath(); x.roundRect(cx + s * 19 - 17, 88, 34, 29, 11); x.stroke(); x.fillStyle = 'rgba(200,225,255,.28)'; x.fill(); } x.beginPath(); x.moveTo(cx - 3, 98); x.lineTo(cx + 3, 98); x.stroke(); }
  x.fillStyle = '#c9a24a'; x.fillRect(0, 212, PW, 38); x.fillStyle = '#2a1c08'; x.textAlign = 'center'; x.font = 'bold 13px Georgia,serif'; x.fillText('EMPLOYEE OF THE MONTH', cx, 228); x.font = '12px Georgia,serif'; x.fillText(boss ? 'W. Portcullis (again)' : (d?.name || 'vacant').slice(0, 24), cx, 243);
  x.restore();
}

export function create(G) {
  const group = new THREE.Group(); group.name = 'empties';
  const std = lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, metalness: .02 }), 1.15);
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler();
  const SPH = new THREE.Sphere(new THREE.Vector3(XW - FLOORW / 2, 1.7, 0), 17), SPW = new THREE.Sphere(new THREE.Vector3(XW, 6.2, 0), 12.6);
  const inst = (g, m = std) => { const o = new THREE.InstancedMesh(g, m, N); o.boundingSphere = SPH; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); group.add(o); return o; };
  const setM = (o, i, x, y, z, yaw = 0, s = 1, rx = 0, rz = 0) => { M4.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, yaw, rz, 'YXZ')), S.setScalar(Math.max(s, 1e-4))); o.setMatrixAt(i, M4); o.instanceMatrix.needsUpdate = true; };

  // ---- the shell behind the glass
  const cx = XW - FLOORW / 2, shell = [];
  const carpet = (() => { const c = canvas(256, 256), x = c.getContext('2d'); x.fillStyle = '#565d66'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 9000; i++) { const v = 70 + Math.random() * 46 | 0; x.fillStyle = `rgba(${v},${v + 6},${v + 14},.5)`; x.fillRect(Math.random() * 256, Math.random() * 256, 1.6, 1.6); } x.fillStyle = 'rgba(20,24,34,.35)'; x.fillRect(0, 0, 256, 2); x.fillRect(0, 0, 2, 256); const t = texOf(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(FLOORW, HZ * 2); return t; })();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(FLOORW, HZ * 2).rotateX(-Math.PI / 2), lit(new THREE.MeshStandardMaterial({ map: carpet, roughness: .95 }), 1)); floor.position.set(cx, .002, 0); group.add(floor);
  shell.push(box(FLOORW, .1, HZ * 2, cx, CEIL + .05, 0, '#8f9499'), box(.2, CEIL, HZ * 2, XW - FLOORW, CEIL / 2, 0, '#6b7683'), box(FLOORW, CEIL, .2, cx, CEIL / 2, -HZ, '#727b86'), box(FLOORW, CEIL, .2, cx, CEIL / 2, HZ, '#727b86'));
  for (let i = 1; i < 12; i++) shell.push(box(FLOORW, .012, .035, cx, CEIL - .004, -HZ + i * 2.33, '#5c6269')); for (let i = 1; i < 10; i++) shell.push(box(.035, .012, HZ * 2, XW - i * 1.8, CEIL - .004, 0, '#5c6269'));
  for (const z of [-7.95, 7.95]) shell.push(box(.55, CEIL, .55, -25.1, CEIL / 2, z, '#8b9096'));
  shell.push(box(.06, 2.2, 1.1, XW - FLOORW + .13, 1.1, 2.6, '#4a525c'), box(.05, .3, .85, XW - FLOORW + .16, 2.5, 2.6, '#0b3b22'));           // the way out
  for (let i = 0; i < 6; i++) shell.push(box(.5, 1.35, .62, XW - FLOORW + .4, .675, -11.5 + i * .66, i % 2 ? '#7d8791' : '#858f99'), box(.02, .06, .2, XW - FLOORW + .66, .95, -11.5 + i * .66, '#c9ced4')); // filing cabinets
  shell.push(box(.75, 1.05, .6, XW - FLOORW + .6, .52, 7.2, '#cfc8b4'), box(.8, .12, .66, XW - FLOORW + .6, 1.1, 7.2, '#b9b19b'), box(.5, .02, .4, XW - FLOORW + .75, 1.17, 7.2, '#f4f4f0'));            // the printer, out of paper
  shell.push(cyl(.17, .17, .95, XW - FLOORW + .5, .48, 9, '#e6e9ec', 16), cyl(.15, .12, .42, XW - FLOORW + .5, 1.2, 9, '#7fb6dc', 16));
  group.add(new THREE.Mesh(merge(shell), std));
  const exit = new THREE.Mesh(new THREE.PlaneGeometry(.8, .26), new THREE.MeshBasicMaterial({ map: (() => { const c = canvas(256, 84), x = c.getContext('2d'); x.fillStyle = '#04140b'; x.fillRect(0, 0, 256, 84); x.fillStyle = '#4dffa0'; x.font = '900 66px Arial,sans-serif'; x.textAlign = 'center'; x.fillText('EXIT', 128, 66); return texOf(c); })(), color: new THREE.Color(1.5, 1.5, 1.5) })); exit.rotation.y = Math.PI / 2; exit.position.set(XW - FLOORW + .2, 2.5, 2.6); group.add(exit);

  // ---- glass, frames, and the wood above
  const fr = [], PANES = 8, pw = HZ * 2 / PANES, bronze = '#3a2c1e';
  for (let i = 0; i <= PANES; i++) fr.push(box(.14, CEIL, .1, XW, CEIL / 2, clamp(-HZ + i * pw, -HZ + .06, HZ - .06), bronze));
  fr.push(box(.2, .12, HZ * 2, XW, .06, 0, bronze), box(.3, .34, HZ * 2, XW, CEIL + .1, 0, '#2b1d12'), box(.34, .05, HZ * 2, XW + .02, CEIL + .3, 0, '#c79a45'));
  const frames = new THREE.Mesh(merge(fr), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35, metalness: .55 })); frames.castShadow = frames.receiveShadow = true; group.add(frames);
  const glassM = new THREE.MeshPhysicalMaterial({ color: 0xbfd6e2, roughness: .04, metalness: 0, transparent: true, opacity: .06, depthWrite: false, envMapIntensity: .55, specularIntensity: .8 }); const panes = [], pg = new THREE.BoxGeometry(.03, CEIL - .15, pw - .1);
  for (let i = 0; i < PANES; i++) { const m = new THREE.Mesh(pg, glassM); m.position.set(XW, CEIL / 2 + .04, -HZ + (i + .5) * pw); m.userData.glass = true; m.renderOrder = 3; group.add(m); panes.push(m); }
  const wallG = new THREE.BoxGeometry(.3, 9 - CEIL - .25, HZ * 2); let wallM = new THREE.MeshStandardMaterial({ color: 0x3a1c10, roughness: .42, metalness: .05 }); const wall = new THREE.Mesh(wallG, wallM); wall.position.set(XW - .1, (9 + CEIL + .25) / 2, 0); wall.receiveShadow = true; group.add(wall);
  import('./textures.js').then(T => { if (T.mat && T.fit) { wallG.translate(0, wall.position.y, 0); T.fit(wallG, 'walnut'); wallG.translate(0, -wall.position.y, 0); wall.material = T.mat('walnut', { color: 0xc9b29c }); } }).catch(() => { });

  // ---- the desks. Local +Z looks at the monitor; the screen looks back at whoever sits there
  const oak = '#a98a62', grey = '#cfc8b6', dark = '#23262b', part = '#5b7284';
  const desk = inst(merge([box(1.75, .045, .82, 0, .73, .78, oak), box(1.75, .06, .03, 0, .715, .38, '#7d6343'), box(.05, .72, .76, -.84, .36, .78, '#8f9398'), box(.42, .66, .7, .6, .37, .8, '#9a9ea3'), box(.02, .02, .18, .6, .52, .44, dark), box(.02, .02, .18, .6, .3, .44, dark),
    box(1.95, 1.22, .06, 0, .66, 1.24, part), box(1.98, .05, .09, 0, 1.28, 1.24, '#c9ced2'), box(.06, 1.22, 1.5, -.97, .66, .5, part), box(.09, .05, 1.5, -.97, 1.28, .5, '#c9ced2'), box(.4, .26, .008, -.5, 1.02, 1.2, '#b58a56'), box(.1, .1, .01, -.6, 1.04, 1.19, '#f6e45a'), box(.1, .1, .01, -.44, 1.0, 1.19, '#f29ab0'), box(.1, .12, .01, -.36, 1.08, 1.19, '#8ed4f0')]));
  const gear = inst(merge([box(.42, .36, .1, .0, 1.02, .8, grey), box(.36, .3, .3, 0, 1.02, .98, '#bdb5a1'), box(.3, .05, .28, 0, .775, .92, '#b3ab97'), box(.46, .03, .17, 0, .768, .5, '#d9d2c0'), box(.42, .012, .13, 0, .788, .5, '#efe9d9'), box(.07, .03, .11, .34, .768, .5, '#d9d2c0'), box(.2, .44, .46, -.62, .25, .82, grey), box(.14, .03, .01, -.62, .4, .585, dark), cyl(.04, .035, .1, -.36, .8, .52, '#c8403a', 12), box(.22, .05, .3, .62, .78, .62, '#f1efe8', 0, .2), box(.2, .03, .28, .6, .82, .63, '#e4e0d2', 0, -.15)]));
  const extras = { plant: inst(merge([cyl(.075, .055, .13, -.62, .82, .95, '#a5532c'), ...[0, 1, 2, 3, 4, 5, 6].map(i => ball(.085, -.62 + Math.cos(i * .9) * .08, .98 + (i % 3) * .06, .95 + Math.sin(i * .9) * .08, i % 2 ? '#3f7a3a' : '#57964a', 1, .55, 1, 8))])), cans: inst(merge([0, 1, 2, 3, 4].map(i => cyl(.033, .033, .13, -.7 + (i % 3) * .08, .82 + (i > 2 ? .13 : 0), .92 + (i > 2 ? .02 : 0), i % 2 ? '#2ee06a' : '#c8ccd2', 10)))), trophy: inst(merge([box(.1, .06, .1, -.62, .785, .95, '#2a1a10'), cyl(.02, .03, .1, -.62, .86, .95, '#d8a93a'), cyl(.075, .03, .12, -.62, .96, .95, '#e6bb48'), ball(.03, -.62, 1.04, .95, '#ffe08a')])), papers: inst(merge([0, 1, 2, 3, 4, 5, 6, 7].map(i => box(.22, .045, .3, -.62, .775 + i * .045, .92, i % 3 ? '#f1eee4' : '#d8c48a', 0, (i * 37 % 10 - 5) * .04)))) };
  const lampG = inst(merge([cyl(.07, .08, .025, .52, .765, .98, '#1f5b46'), cyl(.009, .009, .42, .52, .96, 1.0, '#c9a24a', 8, .12), cyl(.05, .11, .1, .5, 1.17, .93, '#1f7a58', 16, -.35)]));
  const bulbs = inst(new THREE.SphereGeometry(.052, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const chair = inst(merge([box(.48, .07, .46, 0, .48, 0, '#2b3038'), box(.44, .56, .07, 0, .86, -.25, '#2f353e', .1), cyl(.025, .025, .34, 0, .28, 0, '#9aa0a6', 8), ...[0, 1, 2, 3, 4].map(i => box(.05, .035, .3, Math.sin(i * 1.257) * .15, .09, Math.cos(i * 1.257) * .15, '#3c4148', 0, i * 1.257)), ...[0, 1, 2, 3, 4].map(i => ball(.035, Math.sin(i * 1.257) * .29, .035, Math.cos(i * 1.257) * .29, '#14161a', 1, 1, 1, 8))]));
  const cartonG = inst(merge([box(.5, .3, .36, 0, .15, 0, '#b48a55'), box(.44, .02, .3, 0, .295, 0, '#3a2a18'), box(.5, .16, .02, 0, .33, -.21, '#c29a64', -.5), box(.5, .16, .02, 0, .33, .21, '#c29a64', .5), box(.51, .05, .37, 0, .16, 0, '#d8c08e'), box(.16, .2, .02, -.1, .38, .03, '#8b5a2b', .15, .3), box(.12, .15, .005, -.1, .385, .045, '#dfe8f2', .15, .3), cyl(.05, .04, .1, .12, .35, .02, '#f2f2ee', 12), ball(.06, .15, .46, -.08, '#4b8a43', 1, 1.3, 1, 8), ball(.05, .08, .5, -.06, '#5f9f50', 1, 1.2, 1, 8), cyl(.035, .03, .1, .12, .34, -.07, '#a5532c', 10)]));
  const phone = inst(merge([box(.2, .05, .22, 0, .025, 0, '#d8d0bb'), box(.055, .045, .24, -.06, .075, 0, '#c9c0a8'), box(.09, .01, .12, .045, .055, .02, '#6d675a'), cyl(.006, .006, .7, -.3, .01, .14, '#8d8674', 6, 0, .5, Math.PI / 2)]));
  const blink = inst(new THREE.SphereGeometry(.03, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));

  // ---- the people. Local +Z is where they look
  const W = '#ffffff', skinV = '#ffffff';
  const body = inst(merge([paint(put(new THREE.CapsuleGeometry(.165, .3, 5, 14).scale(1.12, 1, .74), 0, .83, 0), W), ball(.19, 0, .6, .02, '#3a4152', 1, .6, .95), limb([-.1, .56, .02], [-.13, .54, .44], .095, .075, '#3a4152'), limb([.1, .56, .02], [.13, .54, .44], .095, .075, '#3a4152'), limb([-.13, .54, .44], [-.13, .1, .4], .068, .05, '#343b4a'), limb([.13, .54, .44], [.13, .1, .4], .068, .05, '#343b4a'), box(.1, .07, .25, -.13, .045, .47, '#15110e'), box(.1, .07, .25, .13, .045, .47, '#15110e'), limb([-.205, 1.0, 0], [-.27, .76, .05], .062, .05, W), limb([.205, 1.0, 0], [.27, .76, .05], .062, .05, W), limb([-.27, .76, .05], [-.15, .74, .33], .048, .036, W), limb([.27, .76, .05], [.15, .74, .33], .048, .036, W), box(.055, .3, .015, 0, .9, .128, '#2a3550', -.06), box(.12, .05, .03, 0, 1.06, .095, '#f4f6fa')]));
  const head = inst(merge([cyl(.05, .055, .12, 0, -.13, -.01, skinV, 10), ball(.112, 0, 0, 0, skinV, .9, 1.16, 1), ball(.02, 0, -.012, .112, skinV, 1, 1.1, 1.1, 8), ball(.025, -.1, -.01, 0, skinV, .5, 1, 1, 8), ball(.025, .1, -.01, 0, skinV, .5, 1, 1, 8), ball(.0165, -.04, .018, .098, '#15120f', 1, 1.25, .6, 8), ball(.0165, .04, .018, .098, '#15120f', 1, 1.25, .6, 8), box(.055, .012, .01, 0, -.06, .1, '#6b3328')]));
  const hairS = inst(merge([paint(put(new THREE.SphereGeometry(.121, 18, 12, 0, 6.2832, 0, 1.95).scale(.95, 1.13, 1.02), 0, .012, -.012, -.72), W), ball(.075, .035, .088, .062, W, 1.05, .5, .62, 10), ball(.03, -.098, .01, .012, W, .5, 1.5, 1, 8), ball(.03, .098, .01, .012, W, .5, 1.5, 1, 8)]));
  const hairL = inst(merge([paint(put(new THREE.SphereGeometry(.127, 18, 12, 0, 6.2832, 0, 1.95).scale(.97, 1.13, 1.03), 0, .012, -.014, -.66), W), ball(.105, 0, -.1, -.062, W, 1.12, 1.4, .6, 12), ball(.04, -.1, -.07, .02, W, .5, 2.1, .9, 8), ball(.04, .1, -.07, .02, W, .5, 2.1, .9, 8), ball(.07, .03, .092, .06, W, 1.1, .5, .6, 10)]));

  // ---- light you can see: ceiling panels, pools of haze under them
  const panelM = new THREE.MeshBasicMaterial({ color: 0xffffff }), panel = inst(new THREE.BoxGeometry(1.25, .03, .62), panelM);
  const hazeT = (() => { const c = canvas(128, 128), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(40, 0); x.lineTo(88, 0); x.lineTo(128, 128); x.lineTo(0, 128); x.fill(); x.globalCompositeOperation = 'destination-in'; const h = x.createLinearGradient(0, 0, 128, 0); h.addColorStop(0, 'rgba(0,0,0,0)'); h.addColorStop(.5, 'rgba(0,0,0,1)'); h.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = h; x.fillRect(0, 0, 128, 128); return texOf(c); })();
  const haze = inst(new THREE.PlaneGeometry(3.6, CEIL).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ map: hazeT, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .2, side: THREE.DoubleSide })); haze.renderOrder = 2;

  // ---- screens
  const sc = canvas(SW * 4, SH * 4), sx = sc.getContext('2d'), sT = texOf(sc); sT.anisotropy = 4;
  const screens = new Quads(N, new THREE.MeshBasicMaterial({ map: sT, vertexColors: true }), SPH); group.add(screens.mesh);

  // ---- slots: the far corner first (the newest sit furthest away), the last one right behind the glass
  const slots = []; for (const x of COLS) for (const z of ROWS) slots.push({ x, z, d: Math.hypot(x - XW, z * .8) }); slots.sort((a, b) => b.d - a.d);
  const D = slots.map((s, i) => ({ i, x: s.x, z: s.z, def: null, stage: 9, panel: 0, panelTo: 0, lamp: 0, screen: 0, flick: 0, sense: 0, yaw: -Math.PI / 2, bodyYaw: 0, chairYaw: 0, spin: 0, up: 0, duck: 0, walk: -1, box: 0, boxTo: 0, gear: 0, gearTo: 0, desk: 0, deskTo: 0, ph: Math.random() * 9, seat: 0, react: 0, t: 0 }));
  const DY = -Math.PI / 2;                                                       // desks look west, so you see the screens and they sit with their backs to you
  const local = (d, lx, ly, lz) => { const s = Math.sin(DY), c = Math.cos(DY); return [d.x + lx * c + lz * s, ly, d.z - lx * s + lz * c]; };
  for (const d of D) {
    U.uP.value[d.i].set(d.x, CEIL - .06, d.z, 0); const l = local(d, .5, 1.1, .9); U.uL.value[d.i].set(l[0], l[1], l[2], 0); const s = local(d, 0, 1.05, .6); U.uS.value[d.i].set(s[0], s[1], s[2], 0);
    const w = .175, a = local(d, w, .895, .744), b = local(d, -w, .895, .744), c = local(d, -w, 1.155, .744), e = local(d, w, 1.155, .744); screens.pos(d.i, a, b, c, e);
    const u = d.i % 4, v = d.i / 4 | 0; screens.uv(d.i, u / 4 + .002, 1 - (v + 1) / 4 + .002, (u + 1) / 4 - .002, 1 - v / 4 - .002);
  }
  const redraw = (d, kind) => { d.kind = kind; drawScreen(sx, (d.i % 4) * SW, (d.i / 4 | 0) * SH, kind, d.def?.name || ''); sT.needsUpdate = true; };

  // ---- HEADCOUNT, a split-flap board like in an old station
  const BZ = 4.9, BY = 6.35, BX = XW + .2, CW = 1.02, CH = 1.62, digits = 6;
  const bd = [box(.22, 3.0, BZ * 2, XW + .12, BY, 0, '#0d0e11'), box(.06, 3.14, .1, XW + .24, BY, -BZ, '#b98f42'), box(.06, 3.14, .1, XW + .24, BY, BZ, '#b98f42'), box(.06, .1, BZ * 2 + .1, XW + .24, BY + 1.54, 0, '#b98f42'), box(.06, .1, BZ * 2 + .1, XW + .24, BY - 1.54, 0, '#b98f42')];
  for (let i = 0; i < digits; i++) bd.push(box(.05, CH + .1, CW + .1, BX + .02, BY - .3, (i - (digits - 1) / 2) * -1.34, '#1b1d22'));
  const boardMesh = new THREE.Mesh(merge(bd), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .38, metalness: .5 })); boardMesh.castShadow = true; group.add(boardMesh);
  const dc = canvas(1024, 512), dx = dc.getContext('2d');
  const glyphs = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', ' ', ','];
  glyphs.forEach((g, i) => { const X = (i % 6) * 128, Y = (i / 6 | 0) * 200, gr = dx.createLinearGradient(0, Y, 0, Y + 200); gr.addColorStop(0, '#2a2c33'); gr.addColorStop(.49, '#1b1d22'); gr.addColorStop(.5, '#24262c'); gr.addColorStop(1, '#15161a'); dx.fillStyle = gr; dx.fillRect(X, Y, 128, 200); dx.fillStyle = '#fff3d2'; dx.font = '700 176px "Arial Narrow",Helvetica,Arial,sans-serif'; dx.textAlign = 'center'; dx.textBaseline = 'middle'; dx.fillText(g, X + 64, Y + 108); dx.fillStyle = 'rgba(0,0,0,.8)'; dx.fillRect(X, Y + 99, 128, 2.5); });
  dx.fillStyle = '#0d0e11'; dx.fillRect(0, 410, 1024, 102); dx.fillStyle = '#f2c14e'; dx.textAlign = 'left'; dx.textBaseline = 'middle'; dx.font = '700 60px Arial,Helvetica,sans-serif'; dx.fillText('PANEFUL', 18, 462); dx.fillStyle = '#fff3d2'; dx.font = '400 56px Arial,Helvetica,sans-serif'; dx.fillText('PEOPLE STILL WORKING HERE', 330, 462, 676);
  const dT = texOf(dc), flapM = new THREE.MeshBasicMaterial({ map: dT, vertexColors: true, side: THREE.DoubleSide }), flaps = new Quads(digits * 4 + 1, flapM, SPW); group.add(flaps.mesh);
  const cells = []; for (let i = 0; i < digits; i++) cells.push({ z: (i - (digits - 1) / 2) * -1.34, cur: ' ', next: ' ', k: 1, to: ' ', sp: 9 });
  const L = digits * 4; flaps.pos(L, [BX + .06, BY + .78, 4.55], [BX + .06, BY + .78, -4.55], [BX + .06, BY + 1.42, -4.55], [BX + .06, BY + 1.42, 4.55]); flaps.uv(L, 0, 0, 1, 102 / 512); flaps.tint(L, 1.15);
  const guv = (ch, half) => { const i = Math.max(0, glyphs.indexOf(ch)), X = (i % 6) * 128, Y = (i / 6 | 0) * 200 + (half ? 100 : 0); return [X / 1024 + .0015, 1 - (Y + 100) / 512, (X + 128) / 1024 - .0015, 1 - Y / 512]; };
  function drawCell(i) {
    const c = cells[i], y = BY - .3, h = CH / 2, w = CW / 2, x = BX + .05, z = c.z, k = c.k, n = i * 4;
    flaps.pos(n, [x, y, z + w], [x, y, z - w], [x, y + h, z - w], [x, y + h, z + w]); flaps.uv(n, ...guv(c.next, 0)); flaps.tint(n, k < 1 ? .55 + k * .4 : .95);
    flaps.pos(n + 1, [x, y - h, z + w], [x, y - h, z - w], [x, y, z - w], [x, y, z + w]); flaps.uv(n + 1, ...guv(k < 1 ? c.cur : c.next, 1)); flaps.tint(n + 1, k < 1 ? .95 - Math.max(0, k - .5) * .7 : .95);
    const a = k * Math.PI, co = Math.cos(a) * h, si = Math.sin(a) * h;                                                    // the falling flap: old top half, then new bottom half
    if (k < .5) { flaps.pos(n + 2, [x + .012, y, z + w], [x + .012, y, z - w], [x + .012 + si, y + co, z - w], [x + .012 + si, y + co, z + w]); flaps.uv(n + 2, ...guv(c.cur, 0)); flaps.tint(n + 2, 1 - k * .9); flaps.pos(n + 3, [0, -9, 0], [0, -9, 0], [0, -9, 0], [0, -9, 0]); }
    else if (k < 1) { flaps.pos(n + 3, [x + .012 + si, y + co, z + w], [x + .012 + si, y + co, z - w], [x + .012, y, z - w], [x + .012, y, z + w]); flaps.uv(n + 3, ...guv(c.next, 1)); flaps.tint(n + 3, .7 + (k - .5) * .7); flaps.pos(n + 2, [0, -9, 0], [0, -9, 0], [0, -9, 0], [0, -9, 0]); }
    else { flaps.pos(n + 2, [0, -9, 0], [0, -9, 0], [0, -9, 0], [0, -9, 0]); flaps.pos(n + 3, [0, -9, 0], [0, -9, 0], [0, -9, 0], [0, -9, 0]); }
  }
  const board = { shown: 0, from: 0, to: 0, t: 0, dur: 0, on: false };
  const fmt = n => { let s = String(Math.max(0, Math.round(n))); if (s.length > 3) s = s.slice(0, -3) + ',' + s.slice(-3); return s.padStart(digits, ' '); };
  function showNumber(n, instant) { const s = fmt(n); board.shown = n; for (let i = 0; i < digits; i++) { const c = cells[i]; c.to = s[i]; if (instant) { c.cur = c.next = c.to; c.k = 1; drawCell(i); } } }
  function headcount(n, sec = 0) { if (!sec) { board.on = false; const was = board.shown; showNumber(n); if (was !== n) G.sfx('splitflap', { pos: new THREE.Vector3(XW, BY, 0), vol: .8 }); return; } board.from = board.shown; board.to = n; board.t = 0; board.dur = sec; board.on = true; G.sfx('splitflap', { pos: new THREE.Vector3(XW, BY, 0), vol: 1 }); }

  // ---- EMPLOYEE OF THE MONTH
  const FN = 14, pc = canvas(PW * 8, PH * 2), px = pc.getContext('2d'), pT = texOf(pc);
  const frameG = [box(.05, 1.42, 1.16, -.02, 0, 0, '#c79a45'), box(.06, 1.3, 1.04, -.005, 0, 0, '#2a1a10')].flat(), frame = new THREE.InstancedMesh(merge(frameG), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: .6 }), FN); frame.boundingSphere = SPW; group.add(frame);
  const pics = new Quads(FN, new THREE.MeshStandardMaterial({ map: pT, roughness: .35, emissiveMap: pT, emissive: 0xffffff, emissiveIntensity: .30, color: 0x5a5a5a, envMapIntensity: .35 }), SPW); group.add(pics.mesh);
  const F = []; for (let i = 0; i < FN; i++) { const left = i < 7, k = i % 7, col = k < 4 ? k : k - 4, row = k < 4 ? 0 : 1; F.push({ i, z: (left ? 1 : -1) * (6.3 + col * 1.42 + (row ? .71 : 0)), y: row ? 5.35 : 7.15, k: 1, spin: 0, def: null, boss: false }); }
  { const nrm = new Float32Array(FN * 12); for (let i = 0; i < FN * 4; i++) nrm[i * 3] = 1; pics.g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3)); }
  function drawFrame(f) {
    const a = f.spin, c = Math.cos(a), s = Math.sin(a), X = XW + .12, w = .48, h = .6, tilt = f.tilt || 0; M4.compose(P.set(X, f.y, f.z), Q.setFromEuler(E.set(tilt, a, 0, 'YXZ')), S.setScalar(1)); frame.setMatrixAt(f.i, M4); frame.instanceMatrix.needsUpdate = true;
    const e = (zz, yy) => { const v = _a.set(.034, yy, zz).applyMatrix4(M4); return [v.x, v.y, v.z]; }; pics.pos(f.i, e(w, -h), e(-w, -h), e(-w, h), e(w, h)); void c; void s;
  }
  const drawPic = f => { drawPortrait(px, (f.i % 8) * PW, (f.i / 8 | 0) * PH, f.def, f.boss); pT.needsUpdate = true; };
  for (const f of F) { const u = f.i % 8, v = f.i / 8 | 0; pics.uv(f.i, u / 8, 1 - (v + 1) / 2, (u + 1) / 8, 1 - v / 2); drawPic(f); drawFrame(f); }

  // ---- WE ARE A FAMILY! One letter falls with every firing: ... A FAIL ... FAIL ... AI ... I
  const LET = 'WEAREAFAMILY!', DROP = [12, 11, 8, 0, 1, 3, 4, 2, 5, 6, 10, 7], GAP = { 2: 1, 5: 1, 6: 1 }, HUE = ['#d8403a', '#f0b429', '#2f8f5b', '#2f6fb5'];
  const lc = canvas(13 * 128, 160), lx = lc.getContext('2d'); [...LET].forEach((ch, i) => { const X = i * 128; lx.fillStyle = HUE[i % 4]; lx.beginPath(); lx.moveTo(X + 6, 0); lx.lineTo(X + 122, 0); lx.lineTo(X + 122, 122); lx.lineTo(X + 64, 158); lx.lineTo(X + 6, 122); lx.fill(); lx.fillStyle = '#fffaf0'; lx.font = '900 112px Arial,Helvetica,sans-serif'; lx.textAlign = 'center'; lx.fillText(ch, X + 64, 106); });
  const flags = new Quads(13, lit(new THREE.MeshStandardMaterial({ map: texOf(lc), alphaTest: .5, side: THREE.DoubleSide, roughness: .85, emissiveMap: null }), 1.3), SPH); { const nn = new Float32Array(13 * 12); for (let i = 0; i < 52; i++) nn[i * 3] = 1; flags.g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); } group.add(flags.mesh);
  const B = []; { let z = 0; const wz = []; for (let i = 0; i < 13; i++) { if (GAP[i]) z += .62; wz.push(z); z += .94; } const mid = (wz[12]) / 2; for (let i = 0; i < 13; i++) { flags.uv(i, i / 13, 0, (i + 1) / 13, 1); B.push({ i, z: mid - wz[i], f: -1, vy: 0, y: 0, r: 0, lie: 0, sx: 0, ph: i * 1.7 }); } }
  const ropeY = z => 3.28 - .34 * (1 - (z / 8.2) ** 2), BXX = XW - .42;
  { const pts = []; for (let i = 0; i <= 30; i++) { const z = -8.2 + i * 16.4 / 30; pts.push(new THREE.Vector3(BXX, ropeY(z) + .0, z)); } const r = new THREE.Mesh(paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, .012, 5), '#e9e2cf'), std); group.add(r); }
  const down = (n, T0) => { const s = new Set(), k = clamp(Math.round(n / Math.max(1, T0 - 1) * 12), 0, 12); for (let i = 0; i < k; i++) s.add(DROP[i]); return s; };
  function family(n, instant) { const s = down(n, total); for (const b of B) { if (s.has(b.i)) { if (b.f < 0) { b.f = instant ? 9 : 0; if (instant) { b.y = 0; b.lie = 1; b.sx = -.5 - (b.i * 37 % 10) * .06; b.r = b.i * 2.4; } } } else { b.f = -1; b.lie = 0; } } }
  function drawFlag(b, T) {
    const w = .44, h = .55; if (b.f < 0) { const y = ropeY(b.z), a = Math.sin(T * .8 + b.ph) * .06 + Math.sin(T * 2.1 + b.ph * 2) * .02, dxx = Math.sin(a) * h * 2, dy = Math.cos(a) * h * 2; flags.pos(b.i, [BXX + dxx, y - dy, b.z + w], [BXX + dxx, y - dy, b.z - w], [BXX, y, b.z - w], [BXX, y, b.z + w]); return; }
    const y = b.y, a = b.r, c = Math.cos(a), s = Math.sin(a), tilt = lerp(Math.PI / 2 + Math.sin(b.f * 5 + b.ph) * .7, 0.02, b.lie), ct = Math.cos(tilt), st = Math.sin(tilt), X = BXX + b.sx, Z = b.z;
    const e = (u, v) => [X + u * w * s - v * h * c * ct, .02 + b.i * .001 + y + v * h * st * (b.lie < 1 ? 1 : 0) + (b.lie < 1 ? h * st : 0), Z + u * w * c + v * h * s * ct]; flags.pos(b.i, e(1, -1), e(-1, -1), e(-1, 1), e(1, 1));
  }

  // ---- the vacuum robot. The last one with a job
  const robot = new THREE.Mesh(merge([cyl(.2, .21, .08, 0, .055, 0, '#1b1d21', 20), cyl(.12, .12, .02, 0, .1, 0, '#3a3e45', 18), box(.3, .05, .04, 0, .05, .19, '#50555e')]), std); group.add(robot); const roboL = new THREE.Mesh(new THREE.SphereGeometry(.028, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(.4, 2.2, 1) })); robot.add(roboL); roboL.position.set(0, .115, .06);
  const rb = { x: -29.6, z: 3, yaw: 0, to: 0, t: 0 };

  // ---------------------------------------------------------------- the story
  let total = 0, beaten = 0, playing = null, panic = 0, mourn = 0, cheer = 0, ringT = 14, ring = 0, amb = null; const timers = [];
  const later = (s, f) => timers.push({ s, f });
  const say = (n, o) => { try { return G.sfx(n, o); } catch (e) { return null; } };
  function colours(d) { const w = who(d.def); body.setColorAt(d.i, _c.set(w[0])); head.setColorAt(d.i, _c.set(w[2])); hairS.setColorAt(d.i, _c.set(w[1])); hairL.setColorAt(d.i, _c.set(w[1])); for (const o of [body, head, hairS, hairL]) o.instanceColor.needsUpdate = true; d.long = w[3]; d.thing = w[4]; }
  // stage: 0 sits there · 1 is upstairs with you · 2 fired: box on the desk · 3 desk cleared · 4 desk gone, phone on the floor
  function stage(d, s, instant) {
    d.stage = s; const on = s <= 1;
    d.panelTo = on ? 1 : 0; d.lampTo = on ? 1 : 0; d.boxTo = s === 2 ? 1 : 0; d.gearTo = s <= 2 ? 1 : 0; d.deskTo = s <= 3 ? 1 : 0; d.seatTo = s === 0 ? 1 : 0;
    if (s === 1 && !instant) { d.walk = 0; d.spin = 9; } if (s === 2 && !instant) { d.flick = 1.1; }
    redraw(d, s <= 1 ? who(d.def)[5] : s === 2 ? 'gone' : 'off'); d.screenTo = s <= 2 ? 1 : 0;
    if (instant) { d.panel = d.panelTo; d.lamp = d.lampTo; d.box = d.boxTo; d.gear = d.gearTo; d.desk = d.deskTo; d.seat = d.seatTo; d.screen = d.screenTo; d.walk = -1; d.flick = 0; }
  }
  const seatOf = (s, places, T) => { const a = T > places ? Math.max(0, 2 * places - T) : T; return s < a ? s : a + (s - a) * 2 + 1; };
  function setProgress(n, tot, instant = false, active = true) {
    const list = G.run?.list || []; total = tot || list.length || 13; const off = Math.max(0, N - total);
    if (instant || !playing || playing !== list) {
      playing = list;
      for (const d of D) { const k = d.i < off ? -1 : seatOf(d.i - off, N, total); d.def = k >= 0 ? (list[k] || G.employees?.[k] || { id: '', name: '' }) : null; d.k = k; if (k >= 0) colours(d); }
      for (const f of F) { f.k = f.i < total ? seatOf(f.i, FN, total) : -1; f.def = f.k >= 0 ? (list[f.k] || G.employees?.[f.k]) : null; f.boss = f.k < n; f.spin = 0; f.t = undefined; drawPic(f); drawFrame(f); }
      instant = true; showNumber(total - n + 1, true);
    }
    beaten = n; family(n, instant);
    for (const d of D) { if (d.k < 0) { if (d.stage !== 4 || instant) stage(d, 4, true); continue; } const age = n - d.k, s = age < 0 ? 0 : age === 0 ? (active ? 1 : 0) : Math.min(4, age + 1); if (s !== d.stage || instant) stage(d, s, instant); }
  }
  function fired(i) {                                                            // one more
    mourn = 2.6; const d = D.find(d => d.k === i), f = F.find(f => f.k === i);
    later(.5, () => { if (d) { d.flick = 1.2; d.panelTo = d.lampTo = 0; say('lights-out', { pos: new THREE.Vector3(d.x, 3, d.z), vol: .9 }); redraw(d, 'gone'); d.boxTo = 1; d.stage = 2; } });
    later(1.2, () => headcount(total - i));
    later(1.7, () => { if (f) f.t = 0; }); later(2.3, () => family(i + 1));
  }
  const layoff = (sec = 4) => { showNumber(BIG, true); headcount(total + 1, sec); };
  G.bus.on('run', () => setProgress(0, G.run.list.length, true, false));
  G.bus.on('scene', e => { if (e.id === 'intro') { showNumber(BIG, true); later(16, () => { if (G.state === 'scene' && board.shown === BIG && !board.on) headcount(total + 1, 3); }); } });
  G.bus.on('intro', e => { if (e?.beat === 'laidoff' && board.shown === BIG && !board.on) later(.12, () => { if (board.shown === BIG && !board.on) headcount(total + 1, 2.4); }); });
  G.bus.on('empEnter', e => { board.on = false; if (board.shown !== total - e.index + 1) showNumber(total - e.index + 1, board.shown === BIG); setProgress(e.index, G.run.list.length, !G.run || Math.abs(e.index - beaten) > 1); });
  G.bus.on('empDead', e => { if (!G.practice) fired(e.index); });
  G.bus.on('win', () => { U.uCrash.value.w = 0; phase2(false); setProgress(total, total, true, false); showNumber(1, true); });
  G.bus.on('sceneEnd', e => { if (e.id === 'intro' && board.shown !== total + 1) { board.on = false; showNumber(total + 1); } });
  G.bus.on('hit', () => { for (const d of D) if (d.stage === 0 && Math.random() < .5) d.react = .35; });
  G.bus.on('bossHurt', e => { cheer = Math.min(1.4, cheer + ((e?.dmg || 10) > 18 ? 1.1 : .35)); });
  G.bus.on('attack', e => { if (e?.atk?.btn === 'room' || e?.atk?.btn === 'heavy') for (const d of D) if (d.stage === 0) d.react = .5; });
  setProgress(0, G.employees?.filter?.(e => !e.secret && !e.guest).length || 13, true, false); showNumber(total + 1, true);
  for (let i = 0; i < digits; i++) drawCell(i);

  const col = new THREE.Color(), bp = new THREE.Vector3(-8, 0, 0); let T = 0, busyV = -1;
  function update(G, dt, raw) {
    if (!group.visible) return; const rt = Math.min(raw ?? dt ?? .016, .1); T += rt;
    for (let i = timers.length - 1; i >= 0; i--) if ((timers[i].s -= rt) <= 0) { const f = timers[i].f; timers.splice(i, 1); f(); }
    const b = G.boss; if (b?.pos) bp.set(b.pos.x, 0, b.pos.z);
    const gd = bp.x - XW, near = gd < 7.5 && G.state === 'fight';               // the boss is at the glass
    if (near && panic <= 0 && beaten < total - 1) { say('typing-panic', { pos: new THREE.Vector3(XW - 2, 1, bp.z), vol: .75 }); }
    panic = near ? 2.2 : Math.max(0, panic - rt); mourn = Math.max(0, mourn - rt); cheer = Math.max(0, cheer - rt);
    let alive = 0;
    for (const d of D) {
      const i = d.i; if (d.stage === 0) alive++;
      // light: flicker out, or wake up because something moved
      if (near && d.stage > 1 && Math.hypot(bp.x - d.x, bp.z - d.z) < 11.5) { if (d.sense <= 0) d.flick = .5; d.sense = 3.4; } d.sense = Math.max(0, d.sense - rt);
      d.flick = Math.max(0, d.flick - rt); let pt = Math.max(d.panelTo, d.sense > 0 ? .8 : 0); if (d.flick > 0) pt = (Math.sin(T * 61 + d.ph) + Math.sin(T * 37 + i)) > .1 ? .9 : .06;
      d.panel += (pt - d.panel) * Math.min(1, rt * (d.flick > 0 ? 40 : 12)); d.lamp += ((d.lampTo || 0) - d.lamp) * Math.min(1, rt * 8); d.screen += ((d.screenTo || 0) - d.screen) * Math.min(1, rt * 6);
      U.uP.value[i].w = d.panel * 1.0; U.uL.value[i].w = d.lamp * .26; const cr = d.screen * (.92 + .08 * Math.sin(T * 9 + d.ph)); U.uS.value[i].w = cr * .2;
      screens.tint(i, cr * 1.25); setM(panel, i, d.x, CEIL - .012, d.z); panel.setColorAt(i, col.setRGB(.05 + d.panel * 1.5, .055 + d.panel * 1.62, .06 + d.panel * 1.75)); setM(haze, i, d.x, CEIL / 2, d.z); haze.setColorAt(i, col.setRGB(d.panel * .55, d.panel * .68, d.panel * .85));
      const lp = U.uL.value[i]; setM(bulbs, i, lp.x, lp.y + .015, lp.z, 0, d.gear); bulbs.setColorAt(i, col.setRGB(.1 + d.lamp * 2.4, .08 + d.lamp * 1.6, .05 + d.lamp * .7));
      // things
      const k = Math.min(1, rt * 5); d.box += (d.boxTo - d.box) * k; d.gear += (d.gearTo - d.gear) * k; d.desk += (d.deskTo - d.desk) * k; d.seat += ((d.seatTo || 0) - d.seat) * Math.min(1, rt * 4);
      setM(desk, i, d.x, 0, d.z, DY, d.desk > .5 ? 1 : 0); setM(gear, i, d.x, 0, d.z, DY, d.gear > .5 ? 1 : 0); setM(lampG, i, d.x, 0, d.z, DY, d.gear > .5 ? 1 : 0);
      for (const n in extras) setM(extras[n], i, d.x, 0, d.z, DY, d.def && d.thing === n && d.stage <= 1 ? 1 : 0);
      const bx = local(d, .38, .755 + (1 - d.box) * .9, .55); setM(cartonG, i, bx[0], bx[1], bx[2], DY + .25, d.stage === 2 ? d.box : 0);
      const ph = local(d, -.45, d.deskTo ? .755 : 0, .55); setM(phone, i, ph[0], ph[1], ph[2], DY + (d.deskTo ? 0 : d.ph)); const ringing = ring > 0 && i === ringer; setM(blink, i, ph[0] + .03, ph[1] + .09, ph[2] - .05, 0, 1); blink.setColorAt(i, ringing && Math.sin(T * 22) > 0 ? col.setRGB(5, .35, .2) : col.setRGB(.08, .01, .01));
      // people: watch the fight, or suddenly very busy
      const watch = Math.atan2(bp.x - d.x, bp.z - d.z), work = DY, busy = panic > 0 || mourn > .4; const want = d.stage === 0 && !busy ? watch : work;
      if (d.stage === 0) { const lag = 1 - Math.exp(-rt * (busy ? 9 : 2.4 + (d.ph % 1) * 1.5)); d.bodyYaw += angDiff(d.bodyYaw, want) * lag; d.chairYaw = d.bodyYaw; }
      else { d.spin *= Math.exp(-rt * .55); d.chairYaw += d.spin * rt; }
      setM(chair, i, d.x, 0, d.z, d.chairYaw, d.gear > .5 && d.stage < 3 ? 1 : 0);
      d.react = Math.max(0, d.react - rt); let x = d.x, z = d.z, y = 0, yaw = d.bodyYaw, vis = d.stage === 0 ? 1 : 0, lean = .02 + (busy ? .2 : 0) + Math.sin(T * 1.3 + d.ph) * .015, bob = Math.sin(T * 1.7 + d.ph) * .006;
      if (busy && d.stage === 0) bob += Math.sin(T * 31 + d.ph) * .008; if (d.react > 0) { lean -= .2 * Math.sin(d.react / .5 * Math.PI); y += .05 * Math.sin(d.react / .5 * Math.PI); } if (cheer > 0 && !busy) y += Math.abs(Math.sin(T * 9 + d.ph)) * .12 * Math.min(1, cheer);
      const duck = d.stage === 0 && gd < 3.6 && G.state === 'fight' && Math.abs(bp.z - d.z) < 4.5 && d.x > -25 ? 1 : 0; d.duck += (duck - d.duck) * Math.min(1, rt * (duck ? 9 : 1.6)); y -= d.duck * .62; lean += d.duck * .35;
      if (d.walk >= 0) { d.walk += rt; const w = d.walk; vis = w < 3.4 ? 1 : 0; if (w >= 3.4) d.walk = -1; const u = ease(clamp(w / .6, 0, 1)); y += u * .36; const g = Math.max(0, w - .6); x += Math.min(g * 1.6, 1.7); z += Math.max(0, g - 1) * 3.2; yaw = g > 1 ? 0 : g > 0 ? Math.PI / 2 : yaw; y += Math.abs(Math.sin(g * 9)) * .035; lean = .05; }
      setM(body, i, x, y + bob, z, yaw, vis, lean); const hy = 1.235, fx = Math.sin(yaw) * Math.sin(lean) * hy, fz = Math.cos(yaw) * Math.sin(lean) * hy, look = d.stage === 0 && !busy ? clamp(angDiff(yaw, watch), -1.1, 1.1) : Math.sin(T * .6 + d.ph) * .15; const hp = busy && d.stage === 0 ? .22 : mourn > 0 ? .45 : -.03 + Math.sin(T * .9 + d.ph) * .03;
      setM(head, i, x + fx, y + bob + hy * Math.cos(lean) + .01, z + fz, yaw + look, vis, hp); setM(hairS, i, x + fx, y + bob + hy * Math.cos(lean) + .01, z + fz, yaw + look, vis && !d.long ? 1 : 0, hp); setM(hairL, i, x + fx, y + bob + hy * Math.cos(lean) + .01, z + fz, yaw + look, vis && d.long ? 1 : 0, hp);
    }
    for (const o of [panel, haze, bulbs, blink]) o.instanceColor.needsUpdate = true;
    // nobody picks up
    ringT -= rt; ring = Math.max(0, ring - rt); if (ringT <= 0) { ringT = lerp(46, 15, beaten / Math.max(1, total)) + Math.random() * 10; if (beaten > 1 && G.state === 'fight') { const c = D.filter(d => d.stage >= 2 && d.k >= 0); if (c.length) { ringer = c[Math.random() * c.length | 0].i; ring = 5; for (const q of [0, 1.7, 3.4]) say('phone-ring', { pos: new THREE.Vector3(D[ringer].x, 1, D[ringer].z), vol: .3 + .5 * beaten / total, delay: q }); } } }
    // the board
    if (board.on) { board.t += rt; const k = clamp(board.t / board.dur, 0, 1), e = 1 - Math.pow(1 - k, 3.2); showNumber(k >= 1 ? board.to : board.from + (board.to - board.from) * e); if (k >= 1) board.on = false; }
    for (let i = 0; i < digits; i++) { const c = cells[i]; if (c.k < 1) { c.k = Math.min(1, c.k + rt * (board.on ? 17 : 5.5)); if (c.k >= 1) c.cur = c.next; drawCell(i); } else if (c.cur !== c.to) { c.next = board.on || c.to === ' ' || c.cur === ' ' || c.to === ',' ? c.to : (c.cur === c.to ? c.to : c.to); c.k = 0; } }
    // the wall of fame: it swings round, and it's you
    for (const f of F) if (f.t !== undefined) { f.t += rt; const k = clamp(f.t / 1.1, 0, 1); f.spin = ease(k) * Math.PI * 2; if (!f.boss && k > .5) { f.boss = true; drawPic(f); } f.tilt = Math.sin(k * 18) * (1 - k) * .12; if (k >= 1) { f.spin = 0; f.tilt = 0; f.t = undefined; } drawFrame(f); }
    for (const b of B) { if (b.f >= 0 && b.lie < 1) { if (b.f === 0) { b.y = 2.1; b.vy = 0; b.sx = 0; } b.f += rt; b.vy = Math.max(-1.5, b.vy - rt * 3); b.y += b.vy * rt * (.7 + .5 * Math.sin(b.f * 6)); b.r += rt * 1.6; b.sx -= rt * .35 * (1 + Math.sin(b.f * 5)); if (b.y <= 0) { b.y = 0; b.lie = 1; } } drawFlag(b, T); }
    // the vacuum
    rb.t -= rt; if (rb.t <= 0) { rb.to = Math.random() * 6.28; rb.t = 2 + Math.random() * 4; } rb.yaw += angDiff(rb.yaw, rb.to) * Math.min(1, rt * 2.2); const nx = rb.x + Math.sin(rb.yaw) * rt * .55, nz = rb.z + Math.cos(rb.yaw) * rt * .55; let bump = nx > XW - .5 || nx < XW - FLOORW + 1.4 || Math.abs(nz) > HZ - .5; for (const d of D) if (d.desk > .5 && Math.hypot(nx - d.x + .8, nz - d.z) < 1.35) bump = true; if (bump) { rb.to = rb.yaw + 2.2 + Math.random() * 1.8; rb.t = 2.4; rb.yaw += rt * 2.5; } else { rb.x = nx; rb.z = nz; } robot.position.set(rb.x, 0, rb.z); robot.rotation.y = rb.yaw;
    // the room tone: busy office -> nothing
    U.uAmb.value += ((.22 + .78 * Math.max(0, alive) / Math.max(1, total)) - U.uAmb.value) * Math.min(1, rt * 1.5);
    if (!amb && G.audio?.loop && (G.state === 'fight' || G.state === 'scene')) { try { const p = new THREE.Vector3(XW - 3, 1.5, 0), a = G.audio.loop('office-busy', { pos: p, vol: .01, bus: 'amb' }), c = G.audio.loop('office-empty', { pos: p, vol: .01, bus: 'amb' }); amb = { set(v) { a?.set?.({ vol: .85 * Math.pow(v, .7), t: 1.5 }); c?.set?.({ vol: .15 + .7 * (1 - v), t: 1.5 }); } }; busyV = -1; } catch (e) { amb = {}; } }
    const v = Math.max(0, alive) / Math.max(1, total); if (Math.abs(v - busyV) > .01) { busyV = v; if (amb?.set) amb.set(v); G.bus.emit('officeTone', { busy: v }); }
  }
  let ringer = 0;
  function phase2(on) { group.visible = !on; } G.bus.on('phase', e => { if (e.n === 2) phase2(true); }); G.bus.on('empEnter', () => { U.uCrash.value.w = 0; phase2((G.boss?.phase || 1) === 2); }); G.bus.on('runStart', () => { U.uCrash.value.w = 0; phase2(false); }); G.bus.on('state', e => { if (e.to === 'title') { U.uCrash.value.w = 0; phase2(false); } });
  return { group, update, setProgress, layoff, headcount, panes, fired, board: () => ({ text: cells.map(c => c.to).join(''), shown: board.shown, running: board.on }), family: () => B.filter(b => b.f < 0).map(b => LET[b.i]).join(''), crash: (x, y, z, r) => U.uCrash.value.set(x, y, z, r), desks: D, view: { board: { from: [-7, 4.6, 1.5], to: [XW, 6.1, 0] }, floor: { from: [-15.5, 2.3, 4], to: [-27, 1.0, 0] }, wide: { from: [-9.5, 3.2, 8.5], to: [-24, 2.4, -3] } } };
}
