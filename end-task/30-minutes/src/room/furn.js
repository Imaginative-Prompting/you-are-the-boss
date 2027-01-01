// Furniture of the executive floor. Shared materials, every piece built from few meshes so it can fly apart (destruction.js).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as TX from './textures.js';

let S = null;
export function shared() {
  if (S) return S; const m = (n, o, fb) => { try { if (TX?.mat) return TX.mat(n, o || {}); } catch (e) { console.warn('[furn]', n, e.message); } return new THREE.MeshStandardMaterial({ ...fb, ...(o || {}) }); };
  S = { wood: m('mahogany', null, { color: '#4a2413', roughness: .3 }), dark: m('walnut', null, { color: '#22120b', roughness: .35 }), brass: m('brass', null, { color: '#c08a3e', metalness: 1, roughness: .25 }),
    beige: m('beigePlastic', null, { color: '#b9ad8f', roughness: .55 }), black: m('blackPlastic', null, { color: '#0b0c0e', roughness: .4 }), leather: m('leather', null, { color: '#2a1410', roughness: .42 }),
    green: new THREE.MeshStandardMaterial({ color: '#0f3b28', roughness: .5 }), chrome: m('chrome', null, { color: '#e8ecf2', metalness: 1, roughness: .08 }), marble: m('marbleBlack', null, { color: '#15161a', roughness: .2 }),
    bronze: new THREE.MeshStandardMaterial({ color: '#8a5a2c', metalness: 1, roughness: .34 }), glow: new THREE.MeshBasicMaterial({ color: new THREE.Color('#9dffc0').multiplyScalar(1.3) }), warm: new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd08a').multiplyScalar(2) }),
    glass: new THREE.MeshStandardMaterial({ color: '#cfe4ff', metalness: .2, roughness: .03, transparent: true, opacity: .16, depthWrite: false }) };
  return S;
}
const FIT = { wood: 'mahogany', dark: 'walnut', brass: 'brass', beige: 'beigePlastic', black: 'blackPlastic', leather: 'leather', chrome: 'chrome', marble: 'marbleBlack' };
// a little kit: k.box(mat,w,h,d,x,y,z,{ry,rx,rz,bev}), k.cyl, k.sph, k.add(mat,geo); k.done(names) -> Group with one mesh per material
export function kit() {
  const bins = {}, fit = {}, k = {}; const put = (m, g, nofit) => { if (g.index) g = g.toNonIndexed(); (bins[m] ||= []).push(g); (fit[m] ||= []).push(nofit ? 0 : 1); return g; };
  const tr = (g, x, y, z, o = {}) => { if (o.rx) g.rotateX(o.rx); if (o.rz) g.rotateZ(o.rz); if (o.ry) g.rotateY(o.ry); g.translate(x, y, z); return g; };
  k.add = (m, g, x = 0, y = 0, z = 0, o) => put(m, tr(g, x, y, z, o), true);
  k.box = (m, w, h, d, x, y, z, o = {}) => put(m, tr(o.bev === 0 ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, Math.max(w, h, d) < .9 ? 1 : 2, Math.min(o.bev ?? .02, Math.min(w, h, d) * .45)), x, y, z, o));
  k.cyl = (m, a, b, h, x, y, z, o = {}) => put(m, tr(new THREE.CylinderGeometry(a, b, h, o.s || 24, 1, !!o.open), x, y, z, o), true);
  k.sph = (m, r, x, y, z, o = {}) => { const g = new THREE.SphereGeometry(r, o.s || 24, o.t || 16, 0, 6.2832, o.t0 || 0, o.t1 || Math.PI); if (o.sc) g.scale(...o.sc); return put(m, tr(g, x, y, z, o), true); };
  k.cap = (m, r, a, b, o = {}) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), l = d.length(); const g = new THREE.CylinderGeometry(o.r1 ?? r, r, l, 16, 1); const e = new THREE.SphereGeometry(r, 16, 10), f = new THREE.SphereGeometry(o.r1 ?? r, 16, 10); e.translate(0, -l / 2, 0); f.translate(0, l / 2, 0); const mg = mergeGeometries([g.toNonIndexed(), e.toNonIndexed(), f.toNonIndexed()]); if (o.flat) mg.scale(1, 1, o.flat); mg.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); mg.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); return put(m, mg, true); };
  k.done = () => { const s = shared(), g = new THREE.Group(); for (const m in bins) { bins[m].forEach((q, i) => { if (fit[m][i] && FIT[m] && TX?.fit) try { TX.fit(q, FIT[m]); } catch {} }); const mg = mergeGeometries(bins[m]); if (!mg) { console.warn('[furn] merge', m); continue; } const me = new THREE.Mesh(mg, s[m]); me.name = m; me.castShadow = m !== 'glass' && m !== 'glow' && m !== 'warm'; me.receiveShadow = true; g.add(me); } return g; };
  return k;
}
export const label = (w, h, draw, o = {}) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.Mesh(new THREE.PlaneGeometry(o.w || 1, o.h || (h / w)), o.basic ? new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(o.k || 1, o.k || 1, o.k || 1) }) : new THREE.MeshStandardMaterial({ map: t, roughness: o.r ?? .4, metalness: o.m ?? 0 })); };
export const solid = (G, p) => { (G.arena.solids ??= []).push(p); return p; };

// atlas of 16 old monitor pictures, one draw call for all of them
let atlas = null;
export function screens() {
  if (atlas) return atlas; const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'), F = n => n + 'px "VT323",monospace';
  const cell = (i, f) => { g.save(); g.beginPath(); g.translate((i % 4) * 256, (i >> 2) * 256); g.rect(0, 0, 256, 256); g.clip(); f(); g.restore(); };
  const win = (x, y, w, h, t, a = '#000a80') => { g.fillStyle = '#c6c6c6'; g.fillRect(x, y, w, h); g.strokeStyle = '#fff'; g.strokeRect(x + 1, y + 1, w - 2, h - 2); g.fillStyle = a; g.fillRect(x + 4, y + 4, w - 8, 22); g.fillStyle = '#fff'; g.font = F(21); g.fillText(t, x + 9, y + 21); };
  const T = [
    () => { g.fillStyle = '#0a32c8'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#fff'; g.font = F(26); ['A fatal error has', 'occurred in this', 'company.', '', '* Press any key', '* Press it harder'].forEach((s, i) => g.fillText(s, 22, 60 + i * 30)); },
    () => { g.fillStyle = '#0a7a7a'; g.fillRect(0, 0, 256, 256); win(30, 50, 196, 130, 'Setup'); g.fillStyle = '#000'; g.font = F(24); g.fillText('99% complete', 60, 112); g.fillStyle = '#000a80'; for (let i = 0; i < 13; i++) g.fillRect(46 + i * 12.5, 128, 10, 24); g.fillStyle = '#aaa'; g.fillRect(0, 232, 256, 24); },
    () => { g.fillStyle = '#04140a'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#4dff8a'; g.font = F(23); ['C:\\>dir staff', '', ' Volume is EMPTY', ' 0 file(s)', ' 0 people', '', 'C:\\>_'].forEach((s, i) => g.fillText(s, 14, 40 + i * 30)); },
    () => { g.fillStyle = '#0a5a1c'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 16; i++) { const x = 20 + i * 12, y = 150 - Math.abs(Math.sin(i * .55)) * 110; g.fillStyle = '#fff'; g.fillRect(x, y, 44, 62); g.strokeStyle = '#222'; g.strokeRect(x, y, 44, 62); g.fillStyle = i % 2 ? '#c00' : '#111'; g.font = F(26); g.fillText('K', x + 5, y + 22); } },
    () => { g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); g.lineWidth = 17; g.lineCap = 'round'; for (const [col, p] of [['#d23a3a', [10, 40, 170, 40, 170, 190, 240, 190]], ['#3a8ad2', [60, 250, 60, 90, 230, 90, 230, 10]], ['#e0b23a', [10, 160, 120, 160, 120, 240]]]) { g.strokeStyle = col; g.beginPath(); for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); g.stroke(); } },
    () => { g.fillStyle = '#c6c6c6'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const n = (x * 7 + y * 13 + x * y) % 9; g.fillStyle = n < 5 ? '#d2d2d2' : '#a9a9a9'; g.fillRect(8 + x * 30, 8 + y * 30, 28, 28); if (n < 3) { g.fillStyle = ['#00c', '#080', '#c00'][n]; g.font = F(28); g.fillText(n + 1, 16 + x * 30, 31 + y * 30); } if (n === 8) { g.fillStyle = '#000'; g.beginPath(); g.arc(22 + x * 30, 22 + y * 30, 8, 0, 7); g.fill(); } } },
    () => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#1b6e3c'; g.fillRect(0, 0, 256, 26); g.strokeStyle = '#bbb'; for (let i = 0; i < 9; i++) { g.strokeRect(i * 34, 26, 34, 230); g.strokeRect(0, 26 + i * 26, 256, 26); } g.fillStyle = '#c00'; g.font = F(22); ['-17,640', '0', '0', '#REF!', '#REF!'].forEach((s, i) => g.fillText(s, 72, 72 + i * 26)); },
    () => { g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 90; i++) { const a = i * 2.4, r = 6 + i * 1.5; g.fillStyle = `rgba(255,255,255,${.3 + i / 130})`; g.fillRect(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 2 + i / 30, 2 + i / 30); } },
    () => { g.fillStyle = '#0a7a7a'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 5; i++) win(18 + i * 16, 24 + i * 26, 150, 86, 'Error', i > 3 ? '#a00' : '#000a80'); },
    () => { g.fillStyle = '#101018'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#ff5b4a'; g.lineWidth = 5; g.beginPath(); [20, 60, 80, 70, 120, 120, 150, 110, 190, 190, 236, 236].forEach((v, i, a) => { if (i % 2 === 0) g[i ? 'lineTo' : 'moveTo'](v, a[i + 1]); }); g.stroke(); g.fillStyle = '#ff5b4a'; g.font = F(30); g.fillText('MORALE', 90, 40); },
    () => { g.fillStyle = '#c6c6c6'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#000'; g.font = F(46); g.fillText('It is now', 46, 96); g.fillText('safe to', 62, 140); g.fillText('go home.', 58, 184); },
    () => { g.fillStyle = '#07090f'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#ff9f3a'; g.font = F(27); g.fillText('No signal', 78, 134); },
  ];
  for (let i = 0; i < 16; i++) cell(i, T[i % T.length]);
  g.fillStyle = 'rgba(0,0,0,.2)'; for (let y = 0; y < 1024; y += 4) g.fillRect(0, y, 1024, 1.5);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; atlas = new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(1.35, 1.35, 1.35) }); return atlas;
}
// one CRT screen quad (bulged) showing atlas cell i
export function crtFace(i, w, h) { const g = new THREE.PlaneGeometry(w, h, 8, 6), p = g.attributes.position, u = g.attributes.uv; for (let n = 0; n < p.count; n++) { const a = p.getX(n) / w * 2, b = p.getY(n) / h * 2; p.setZ(n, .035 * (1 - a * a) + .03 * (1 - b * b)); u.setXY(n, (i % 4 + .02 + u.getX(n) * .96) / 4, 1 - ((i >> 2) + 1 - (.02 + u.getY(n) * .96)) / 4); } g.computeVertexNormals(); return g.toNonIndexed(); }
