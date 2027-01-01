// The chair catalogue (S95). The camera looks at the back of the chair all game long, so a new chair is the best bonus there is.
//   G.chairs.list / .isOpen(id) / .equip(id) / .current() / .loan(id) (for one fight, null gives the old one back) / .preview(id, canvas, angle)
// A chair hangs on the CEO's joints 'seat' and 'back' (src/boss/ceo/rig.js: seat centre = 0,0,0, his back at z -.2, floor at y -.62); the casters stay.
// One or two draw calls each: every part is merged, colours sit in the vertices.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { iconURL } from './icons.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const KEEP = /^chair_(piston|plate|spring|lever|knob)/; // what carries the seat stays under every chair
const spd = G => { const v = G.boss?.vel; return v ? Math.hypot(v.x, v.z) : 0; };
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
class Kit { // collects parts, gives back one mesh
  constructor(mat) { this.g = []; this.mat = mat; }
  add(geo, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz)); g.applyMatrix4(_m);
    const c = new THREE.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); for (const k in g.attributes) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
    this.g.push(g); return this;
  }
  mesh() { const m = new THREE.Mesh(mergeGeometries(this.g), this.mat); m.castShadow = m.receiveShadow = true; return m; }
}
const std = o => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, metalness: 0, ...o });
const box = (w, h, d, r = .02) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
const tube = (pts, r = .016, seg = 40) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'catmullrom', .15), seg, r, 8);
const canvasTex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

const BUILD = {
  folding() { // cheap steel tube, two sheets of beige plastic
    const steel = new Kit(std({ metalness: .9, roughness: .28 })), pl = new Kit(std({ roughness: .5 }));
    for (const s of [-1, 1]) {
      steel.add(tube([[s * .215, -.33, .23], [s * .215, -.02, -.02], [s * .205, .3, -.25], [s * .19, .66, -.30]]), '#c9ced6');
      steel.add(tube([[s * .235, -.33, -.25], [s * .235, -.03, .06], [s * .235, .02, .2]]), '#aab0ba');
    }
    steel.add(tube([[-.19, .66, -.30], [-.13, .70, -.305], [.13, .70, -.305], [.19, .66, -.30]]), '#c9ced6').add(tube([[-.215, -.3, .21], [.215, -.3, .21]], .012, 4), '#aab0ba').add(tube([[-.235, -.3, -.22], [.235, -.3, -.22]], .012, 4), '#aab0ba');
    pl.add(box(.46, .025, .42, .012), '#d8cda8', 0, .0, 0);
    const b = new THREE.BoxGeometry(.40, .23, .018, 14, 1, 1), p = b.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + p.getX(i) * p.getX(i) * .9); b.computeVertexNormals(); pl.add(b, '#d8cda8', 0, .55, -.31, -.12);
    const tag = new THREE.Mesh(new THREE.PlaneGeometry(.17, .085), new THREE.MeshStandardMaterial({ roughness: .8, map: canvasTex(256, 128, (x, w, h) => { x.fillStyle = '#f4f1e6'; x.fillRect(0, 0, w, h); x.fillStyle = '#a4161f'; x.fillRect(0, 0, w, 30); x.fillStyle = '#fff'; x.font = '700 22px sans-serif'; x.fillText('MEETING ROOM 4', 12, 23); x.fillStyle = '#222'; x.font = '700 24px sans-serif'; x.fillText('DO NOT REMOVE', 12, 68); x.font = '19px sans-serif'; x.fillText('Max. load: one intern', 12, 102); }) }));
    tag.position.set(0, .55, -.3245); tag.rotation.set(-.12, Math.PI, .03, 'YXZ');
    const g = new THREE.Group(); g.add(steel.mesh(), pl.mesh(), tag); return { seat: g };
  },
  gaming() { // racing shell with light strips that run through all the colours
    const k = new Kit(std({ roughness: .42, metalness: .1 })), glow = new THREE.MeshStandardMaterial({ color: '#050505', emissive: '#ff0040', emissiveIntensity: 3.2 });
    const sh = new THREE.Shape(); sh.moveTo(-.20, 0); sh.bezierCurveTo(-.33, .12, -.33, .34, -.27, .46); sh.bezierCurveTo(-.25, .52, -.30, .60, -.24, .74); sh.bezierCurveTo(-.20, .86, .20, .86, .24, .74); sh.bezierCurveTo(.30, .60, .25, .52, .27, .46); sh.bezierCurveTo(.33, .34, .33, .12, .20, 0); sh.closePath();
    for (const s of [-1, 1]) { const h = new THREE.Path(); h.absellipse(s * .115, .665, .055, .028, 0, Math.PI * 2, false, s * .35); sh.holes.push(h); }
    const ex = new THREE.ExtrudeGeometry(sh, { depth: .07, bevelEnabled: true, bevelSize: .025, bevelThickness: .025, bevelSegments: 4, curveSegments: 16 });
    const p = ex.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, p.getZ(i) + x * x * 1.5); } ex.computeVertexNormals();
    const back = new THREE.Group(); back.position.set(0, .02, -.275); back.rotation.x = -.1;
    k.add(ex, '#14151b', 0, 0, 0).add(box(.17, .46, .05, .02), '#c4142c', 0, .30, -.045).add(box(.24, .12, .09, .04), '#c4142c', 0, .70, .13);
    back.add(k.mesh());
    const pts = []; for (const [x, y] of sh.getPoints(18).map(v => [v.x, v.y])) pts.push(new THREE.Vector3(x * 1.05, y * 1.0 + .0, x * x * 1.5 - .03)); const strip = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 110, .0105, 6, true), glow); back.add(strip);
    const seat = new Kit(k.mat); seat.add(box(.52, .10, .50, .045), '#14151b', 0, 0, .02).add(box(.28, .03, .44, .014), '#c4142c', 0, .05, .03); for (const s of [-1, 1]) seat.add(box(.09, .13, .46, .04), '#14151b', s * .27, .04, .02, 0, 0, s * -.25).add(box(.07, .035, .26, .015), '#22242c', s * .345, .24, -.0).add(box(.035, .24, .06, .012), '#22242c', s * .345, .12, -.02);
    const g = new THREE.Group(); g.add(seat.mesh()); return { seat: g, back, tick: t => { glow.emissive.setHSL((t * .16) % 1, 1, .5); } };
  },
  ball() { // the exercise ball somebody from wellness recommended
    const geo = new THREE.SphereGeometry(.35, 48, 32), p = geo.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(1 + .008 * Math.sin(Math.acos(v.y / v.length()) * 26)); p.setXYZ(i, v.x, v.y, v.z); } geo.computeVertexNormals();
    const k = new Kit(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .24, clearcoat: .7, clearcoatRoughness: .2 })); k.add(geo, '#2f6fe0', 0, -.27, 0, Math.PI / 2);
    const ring = new Kit(std({ roughness: .4 })); ring.add(new THREE.TorusGeometry(.30, .035, 12, 48), '#20222a', 0, -.42, 0, Math.PI / 2);
    const bm = k.mesh(), g = new THREE.Group(); g.add(bm, ring.mesh()); let a = 0;
    return { seat: g, tick: (t, G) => { const sp = Math.min(1, spd(G) / 5); a += (sp - a) * .08; const b = Math.sin(t * 9) * .035 * (a + .15); bm.scale.set(1 - b * .5, 1 + b, 1 - b * .5); bm.rotation.x = Math.sin(t * .7) * .02; } };
  },
  beanbag() { // came with a start-up. So did the ping-pong table
    const lump = (r, sx, sy, sz, seed) => { const g = new THREE.SphereGeometry(r, 40, 28), p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = Math.sin(v.x * 11 + seed) * Math.cos(v.y * 13 + seed * 2) * Math.sin(v.z * 9 + seed), f = Math.abs(Math.sin(Math.atan2(v.z, v.x) * 4)); v.multiplyScalar(1 + n * .05 - Math.pow(1 - f, 7) * .035); p.setXYZ(i, v.x * sx, v.y * sy, v.z * sz); } g.computeVertexNormals(); return g; };
    const k = new Kit(std({ roughness: .85 })); k.add(lump(.40, 1.02, .62, 1.0, 1), '#f2a21e', 0, -.13, -.02).add(lump(.33, 1.12, 1.05, .52, 4), '#f2a21e', 0, .22, -.30, -.18).add(box(.06, .1, .015, .006), '#e23b5a', .19, .42, -.475, 0, .3, .2);
    const m = k.mesh(), g = new THREE.Group(); g.add(m); return { seat: g, tick: (t, G) => { const sp = spd(G); m.scale.y = 1 + Math.sin(t * 6) * .006 * Math.min(1, sp) - .01; } };
  },
  box() { // the box everybody else got today
    const t = canvasTex(512, 384, (x, w, h) => { x.fillStyle = '#b98a52'; x.fillRect(0, 0, w, h); for (let i = 0; i < 1600; i++) { x.fillStyle = `rgba(${i % 2 ? '70,40,10' : '255,225,170'},${Math.random() * .09})`; x.fillRect(Math.random() * w, Math.random() * h, 30 + Math.random() * 90, 1); } x.fillStyle = 'rgba(222,205,160,.75)'; x.fillRect(0, h * .02, w, 40); x.save(); x.translate(w / 2, h * .56); x.rotate(-.035); x.textAlign = 'center'; x.fillStyle = '#191512'; x.font = '900 78px "Comic Neue","Marker Felt","Segoe Print",cursive'; x.fillText("WILL'S STUFF", 0, 0); x.font = '700 38px "Marker Felt","Segoe Print",cursive'; x.fillText('(all of it)', 40, 62); x.restore(); x.strokeStyle = '#7a1520'; x.lineWidth = 5; x.strokeRect(24, h - 96, 118, 70); x.fillStyle = '#7a1520'; x.font = '800 25px sans-serif'; x.textAlign = 'left'; x.fillText('THIS WAY', 31, h - 66); x.fillText('OUT', 56, h - 38); });
    const mat = new THREE.MeshStandardMaterial({ map: t, roughness: .92, side: THREE.DoubleSide }), plain = new THREE.MeshStandardMaterial({ color: '#b98a52', roughness: .92, side: THREE.DoubleSide }); const g = new THREE.Group(), W = .78, H = .50, D = .70, y0 = -.24;
    const side = (m, w, x, z, ry) => { const s = new THREE.Mesh(new THREE.PlaneGeometry(w, H), m); s.position.set(x, y0 + H / 2, z); s.rotation.y = ry; s.castShadow = s.receiveShadow = true; g.add(s); const f = new THREE.Mesh(new THREE.PlaneGeometry(w, .2), plain); const piv = new THREE.Group(); piv.position.set(x, y0 + H, z); piv.rotation.y = ry; f.position.set(0, .1, 0); const tilt = new THREE.Group(); tilt.rotation.x = 1.95; tilt.add(f); piv.add(tilt); f.castShadow = true; g.add(piv); return tilt; };
    const flaps = [side(mat, W, 0, -D / 2, Math.PI), side(mat, W, 0, D / 2, 0), side(plain, D, W / 2, 0, Math.PI / 2), side(plain, D, -W / 2, 0, -Math.PI / 2)];
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), plain); fl.rotation.x = -Math.PI / 2; fl.position.y = y0 + .02; g.add(fl);
    const k = new Kit(std({ roughness: .7 })); k.add(new THREE.CylinderGeometry(.055, .045, .1, 14), '#c5613a', .30, .24, -.25); for (let i = 0; i < 9; i++) { const a = i * .7; k.add(new THREE.SphereGeometry(.05, 8, 6), i % 2 ? '#2f9a4a' : '#57b95a', .30 + Math.cos(a) * .045, .34 + (i % 3) * .035, -.25 + Math.sin(a) * .045, 0, a, .9, 1.5, .35, .8); } k.add(new THREE.CylinderGeometry(.04, .035, .09, 16), '#f3f3f3', -.30, .29, -.26).add(box(.16, .22, .02, .006), '#2b2f3a', -.20, .30, -.30, -.1, .15, .1); g.add(k.mesh());
    return { seat: g, tick: (tt, G) => { const sp = Math.min(1, spd(G) / 4); flaps.forEach((f, i) => { f.rotation.x = 1.95 + Math.sin(tt * 11 + i * 1.7) * .09 * sp; }); } };
  },
  rack() { // on-premises
    const k = new Kit(std({ roughness: .45, metalness: .55 })), be = new Kit(std({ roughness: .6 }));
    k.add(box(.58, .92, .20, .012), '#1a1c22', 0, .42, -.34).add(box(.56, .09, .50, .02), '#24262e', 0, -.01, .0).add(box(.46, .05, .42, .02), '#4d1626', 0, .045, .02).add(box(.40, .52, .05, .02), '#4d1626', 0, .36, -.225);
    for (const s of [-1, 1]) { be.add(box(.13, .30, .46, .012), '#d6ccaa', s * .355, .10, 0).add(box(.10, .02, .03, .004), '#8f8666', s * .355, .17, .235).add(box(.10, .012, .012, .003), '#8f8666', s * .355, .12, .238); }
    const mk = on => canvasTex(256, 416, (x, w, h) => { x.fillStyle = on ? '#000' : '#15171d'; x.fillRect(0, 0, w, h); for (let u = 0; u < 13; u++) { const y = 6 + u * 31; if (!on) { x.fillStyle = u % 3 ? '#262a34' : '#30343f'; x.fillRect(8, y, w - 16, 27); x.fillStyle = '#0c0d11'; for (let i = 0; i < 9; i++) x.fillRect(18 + i * 15, y + 6, 10, 15); } else for (let i = 0; i < 9; i++) { x.fillStyle = ['#37ff7a', '#37ff7a', '#ffb02e', '#3aa0ff'][(u * 7 + i * 5) % 4]; if ((u * 3 + i) % 4) x.fillRect(158 + (i % 5) * 16, y + 6 + (i > 4 ? 10 : 0), 7, 5); } } });
    const em = mk(true); em.wrapT = THREE.RepeatWrapping; const f = new THREE.Mesh(new THREE.PlaneGeometry(.54, .88), new THREE.MeshStandardMaterial({ map: mk(false), emissiveMap: em, emissive: '#fff', emissiveIntensity: 2.6, roughness: .5 })); f.position.set(0, .42, -.4415); f.rotation.y = Math.PI;
    const g = new THREE.Group(); g.add(k.mesh(), be.mesh(), f); let last = 0; return { seat: g, tick: t => { if (t - last > .13 || t < last) { last = t; f.material.emissiveIntensity = 2 + Math.random() * 1.6; em.offset.y = Math.random() < .3 ? Math.floor(Math.random() * 13) / 13.4 : em.offset.y; } } };
  },
  throne() { // three rings of floppy disks, everything he ever shipped
    const k = new Kit(std({ roughness: .38, metalness: .25 })), au = new Kit(std({ roughness: .22, metalness: 1 }));
    const cols = ['#15161c', '#1b2a6b', '#15161c', '#5c1024', '#15161c', '#0f4a46', '#24262e'], fl = new RoundedBoxGeometry(.155, .16, .012, 1, .005), lab = new THREE.BoxGeometry(.118, .07, .0135), sl = new THREE.BoxGeometry(.075, .045, .0145); let n = 0;
    for (let ring = 0; ring < 3; ring++) { const R = .34 + ring * .125, m = 9 + ring * 3; for (let i = 0; i < m; i++) { const a = (i / (m - 1) - .5) * (2.75 + ring * .1), x = Math.sin(a) * R, y = .25 + Math.cos(a) * R * .9, z = -.315 - ring * .035 + (i % 2) * .014, c = cols[(n++ * 5 + ring) % cols.length]; const sx = Math.sin(-a), cx = Math.cos(-a), off = (dy) => [x - sx * dy * 1, y + cx * dy]; k.add(fl, c, x, y, z, 0, 0, -a); let q = off(-.036); k.add(lab, '#ece7d6', q[0], q[1], z, 0, 0, -a); q = off(.055); au.add(sl, '#cfd4dc', q[0], q[1], z, 0, 0, -a); } }
    au.add(box(.52, .66, .05, .02), '#e8b43c', 0, .34, -.275).add(box(.60, .10, .54, .03), '#e8b43c', 0, -.02, .0); k.add(box(.44, .58, .03, .014), '#5c1024', 0, .35, -.245).add(box(.44, .58, .03, .014), '#5c1024', 0, .35, -.30).add(box(.50, .06, .46, .03), '#5c1024', 0, .045, .02);
    for (const s of [-1, 1]) { au.add(box(.08, .06, .44, .02), '#e8b43c', s * .345, .24, .0).add(box(.05, .24, .06, .015), '#e8b43c', s * .345, .12, .16).add(box(.05, .24, .06, .015), '#e8b43c', s * .345, .12, -.17).add(new THREE.SphereGeometry(.05, 20, 14), '#e8b43c', s * .345, .27, .22).add(new THREE.SphereGeometry(.042, 18, 12), '#e8b43c', s * .24, .70, -.275); }
    const g = new THREE.Group(); g.add(k.mesh(), au.mesh()); return { seat: g };
  },
};
export const CHAIRS = [
  { id: 'exec', n: 'The Executive', d: 'Full leather. Full authority.', how: 'Yours since 1995.', open: () => true },
  { id: 'folding', n: 'Budget Freeze', d: 'From meeting room 4. It squeaks when you are right.', how: 'Lose your chair once.', open: s => s.losses >= 1 },
  { id: 'box', n: 'Severance Package', d: 'Everybody got one today. Yours has wheels.', how: 'Lose your chair 5 times.', open: s => s.losses >= 5, p: s => [s.losses, 5] },
  { id: 'gaming', n: 'Gamer in Chief', d: 'The lights add nothing. The lights are everything.', how: 'Beat 4 employees in one run.', open: s => s.best >= 4, p: s => [s.best, 4] },
  { id: 'ball', n: 'Core Strength', d: 'Wellness insisted. Wellness was laid off.', how: 'Beat somebody without being hit.', open: s => !!s.ach.nohit },
  { id: 'beanbag', n: 'Acquired Start-up', d: 'We bought it for the people. We kept the beanbag.', how: 'Beat 15 employees in total.', open: s => tot(s) >= 15, p: s => [tot(s), 15] },
  { id: 'rack', n: 'On-Premises', d: 'The cloud, but you sit on it. Warm in winter.', how: 'Land 10 different attacks in one run.', open: s => !!s.ach.toolbox },
  { id: 'throne', n: 'Legacy System', d: 'Every disk you ever shipped. Disk 14 is missing.', how: 'Beat everyone.', open: s => s.wins >= 1 },
];
const tot = s => Object.values(s.beaten || {}).reduce((a, b) => a + b, 0);

export default function install(G) {
  const made = {}; let on = null, loan = null, hooked = null, hidden = [], known = null, pv = null, dead = 0;
  const get = id => made[id] ||= BUILD[id] ? BUILD[id]() : null;
  const joints = () => { const c = G.scene.getObjectByName('ceo'); if (!c) return null; const j = { ceo: c }; c.traverse(o => { if (['chair', 'seat', 'back', 'base', 'armrestL', 'armrestR'].includes(o.name) && !j[o.name]) j[o.name] = o; }); return j.seat ? j : null; };
  const undo = () => { for (const o of hidden) o.visible = true; hidden = []; const m = on && made[on]; if (m) for (const p of ['seat', 'back']) m[p]?.removeFromParent(); };
  function apply(id) {
    const j = joints(); if (!j) return false; undo(); on = id; hooked = j.seat; const m = get(id); if (!m) return true;
    const names = new Set(['back', 'armrestL', 'armrestR', 'manSeat', 'hips']), hide = c => { if (c.visible && !c.userData.catalogue && !KEEP.test(c.name)) { c.visible = false; hidden.push(c); } };
    for (const jn of ['seat', 'back', 'armrestL', 'armrestR']) for (const c of j[jn]?.children || []) if (!names.has(c.name)) hide(c);
    for (const c of j.ceo.children) if (/^chair_/.test(c.name)) hide(c); // the mouse on its cord hangs outside the seat
    for (const p of ['seat', 'back']) if (m[p]) { m[p].userData.catalogue = true; j.seat.add(m[p]); }
    return true;
  }
  const want = () => { const id = loan || G.save.equip?.chair || 'exec', c = CHAIRS.find(x => x.id === id); return c && (loan || c.open(G.save) || G.q?.chair) ? id : 'exec'; };
  const api = G.chairs = {
    list: CHAIRS, current: want, isOpen: id => !!CHAIRS.find(c => c.id === id)?.open(G.save),
    equip(id) { if (!api.isOpen(id)) return false; (G.save.equip ||= {}).chair = id; G.saveNow(); apply(want()); G.sfx?.('chairSwap', { vol: .5 }); G.bus.emit('chair', { id }); return true; },
    loan(id) { loan = id || null; apply(want()); },
    // draws a chair into a 2D canvas (menu); its own tiny scene, the game's renderer
    preview(id, cv, ang = .6, dark = false) {
      const r = G.renderer; if (!r?.readRenderTargetPixels) return false; const S = cv.width;
      if (!pv) { const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, .1, 20); sc.add(new THREE.HemisphereLight('#cfe0ff', '#3a2a22', 1.5)); const a = new THREE.DirectionalLight('#fff0d8', 3.4); a.position.set(2, 3, 2); const b = new THREE.DirectionalLight('#5f8cff', 4); b.position.set(-3, 2, -3); sc.add(a, b); const pivot = new THREE.Group(); sc.add(pivot); pv = { sc, cam, pivot, rt: {}, ex: null }; if (G.scene.environment) sc.environment = G.scene.environment; }
      if (G.scene.environment) pv.sc.environment = G.scene.environment;
      let own = pv[id]; if (!own) { own = pv[id] = new THREE.Group(); const src = id === 'exec' ? null : BUILD[id](); if (src) for (const p of ['seat', 'back']) src[p] && own.add(src[p]); else if (id === 'exec') { const j = joints(); if (j) { const w = on; if (w !== 'exec') apply('exec'); for (const jn of ['seat', 'back', 'armrestL', 'armrestR']) for (const c of j[jn]?.children || []) if (!['back', 'armrestL', 'armrestR', 'manSeat', 'hips'].includes(c.name)) { const d = c.clone(); const h = new THREE.Group(); if (jn !== 'seat') { h.position.copy(j[jn].position); h.quaternion.copy(j[jn].quaternion); } h.add(d); own.add(h); } if (w !== 'exec') apply(w); } } const k = new Kit(std({ metalness: .7, roughness: .35 })); k.add(new THREE.CylinderGeometry(.03, .03, .34, 16), '#5a5e6a', 0, -.3, 0); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; k.add(box(.05, .035, .36, .012), '#3a3d48', Math.sin(a) * .18, -.49, Math.cos(a) * .18, 0, a).add(new THREE.SphereGeometry(.04, 12, 8), '#15161c', Math.sin(a) * .36, -.55, Math.cos(a) * .36); } own.add(k.mesh()); own.traverse(o => { o.castShadow = false; }); own._tick = src?.tick; }
      for (const c of [...pv.pivot.children]) pv.pivot.remove(c); pv.pivot.add(own); pv.pivot.rotation.y = ang; own._tick?.(performance.now() / 1000, G);
      pv.cam.position.set(0, .75, 3.9); pv.cam.lookAt(0, .1, 0);
      const rt = pv.rt[S] ||= new THREE.WebGLRenderTarget(S, S, { samples: 4, colorSpace: THREE.SRGBColorSpace }), old = r.getRenderTarget(), cc = new THREE.Color(), ca = r.getClearAlpha(), tm = r.toneMapping, ac = r.autoClear; r.getClearColor(cc);
      r.setRenderTarget(rt); r.setClearColor(0, 0); r.autoClear = true; r.toneMapping = THREE.NoToneMapping; r.clear(); r.render(pv.sc, pv.cam); const buf = pv['b' + S] ||= new Uint8Array(S * S * 4); r.readRenderTargetPixels(rt, 0, 0, S, S, buf); r.setRenderTarget(old); r.setClearColor(cc, ca); r.toneMapping = tm; r.autoClear = ac;
      const x = cv.getContext('2d'), im = x.createImageData(S, S), d = im.data, enc = v => { v /= 255; v = v / (1 + v * .35) * 1.3; return Math.min(255, 255 * Math.pow(v, 1 / 2.2)); };
      const lut = pv.lut ||= Uint8ClampedArray.from({ length: 256 }, (_, v) => enc(v)); for (let y = 0; y < S; y++) { let a = (S - 1 - y) * S * 4, b = y * S * 4; for (let i = 0; i < S; i++, a += 4, b += 4) { d[b] = dark ? 22 : lut[buf[a]]; d[b + 1] = dark ? 26 : lut[buf[a + 1]]; d[b + 2] = dark ? 40 : lut[buf[a + 2]]; d[b + 3] = buf[a + 3]; } } x.putImageData(im, 0, 0); return true;
    },
  };
  // new chairs are delivered the moment they're earned
  const had = () => (G.save.flags.chairsSeen ||= { exec: 1 });
  const deliver = () => { if (G.practice || G.state !== 'fight') return;      // never on top of a scene (losing, the next entrance): it waits for the next fight
    for (const c of CHAIRS) if (!had()[c.id] && c.open(G.save)) { had()[c.id] = 1; G.bus.emit('chairNew', { id: c.id, name: c.n }); (G.hud?.toast || (() => {}))({ title: 'New chair delivered', text: `${c.n}. Try it out under Compensation.`, img: iconURL('chairs', 48), icon: 'info' }); } };
  G.bus.on('award', () => setTimeout(deliver, 1200)); G.bus.on('state', d => { if (d?.to === 'fight') setTimeout(deliver, 2500); });
  // the one who took your chair is still sitting in it: until you beat them you get the folding one
  G.bus.on('special', d => { if (d?.id === 'nemesis') api.loan('folding'); });
  G.bus.on('empDead', () => { if (loan) setTimeout(() => api.loan(null), 900); }); G.bus.on('runStart', () => { if (loan) api.loan(null); });
  if (G.q?.chair) { (G.save.equip ||= {}).chair = G.q.chair; }
  G.systems.push({ id: 'chairs', update(_, dt, raw) {
    if (!hooked || !hooked.parent || on !== want()) { if ((dead -= raw || .016) <= 0) { dead = .5; apply(want()); } }
    // the body can finish loading after the swap: hide late arrivals
    if (on && on !== 'exec' && hooked && (G.frame % 40) === 0 && hooked.children.some(c => c.visible && c.isMesh && !c.userData.catalogue && !KEEP.test(c.name))) apply(on);
    const m = on && made[on]; if (m?.tick) m.tick(G.rt, G);
  } });
}
