// what SCREENSAVER looks like (s39): the logo as a thick slab of light, the copies it leaves behind, its line on the floor, and the corner.
import * as THREE from 'three';
const COL = [0x37e6ff, 0xff4fd8, 0x9dff3c, 0xffe14a, 0x6f7bff, 0xff5a5a, 0x3cffb4, 0xffffff].map(c => new THREE.Color(c));
const LAY = 8, TR = 12, DASH = 96, NC = 170, W = 3.7, H = 2.45;
const o3 = new THREE.Object3D(), c3 = new THREE.Color(), v3 = new THREE.Vector3();

function logoTex() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 680; const g = c.getContext('2d'); g.clearRect(0, 0, 1024, 680); g.fillStyle = g.strokeStyle = '#fff'; g.lineJoin = 'miter';
  // the window: heavy frame, four panes, one of them cracked
  g.save(); g.translate(512, 232); g.transform(1, -.07, -.13, 1, 0, 0); g.lineWidth = 40; g.strokeRect(-210, -186, 420, 372); g.lineWidth = 28; g.beginPath(); g.moveTo(0, -186); g.lineTo(0, 186); g.moveTo(-210, 0); g.lineTo(210, 0); g.stroke();
  g.globalAlpha = .98; const pane = (x, y, a) => { g.fillStyle = `rgba(255,255,255,${a})`; g.fillRect(x, y, 158, 136); };
  g.lineWidth = 11; g.beginPath(); const hx = 104, hy = 92; for (const [x, y] of [[26, 22], [98, 20], [188, 36], [190, 112], [140, 166], [66, 168], [24, 120]]) { g.moveTo(hx, hy); g.lineTo(hx + (x - hx) * .5 + 9, hy + (y - hy) * .5 - 7); g.lineTo(x, y); } g.stroke(); g.lineWidth = 7; g.beginPath(); g.moveTo(66, 58); g.lineTo(100, 48); g.lineTo(148, 62); g.lineTo(150, 104); g.lineTo(122, 130); g.lineTo(78, 124); g.closePath(); g.stroke();
  g.restore();
  g.fillStyle = '#fff'; g.font = '900 168px "Arial Black","Segoe UI Black",Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText('PANEFUL', 512, 628, 990);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.generateMipmaps = true; return t;
}
class FX {
  constructor(G) { this.G = G; this.p = null; this.n = 0; this.t = 0; this.aimT = 0; this.path = null; this.tr = []; this.col = COL[0].clone(); this.glow = 0; }
  build() {
    const G = this.G, r = this.root = new THREE.Group(); r.name = 'screensaver'; G.scene.add(r); const T = this.tex = logoTex(), pl = new THREE.PlaneGeometry(W, H);
    const im = (g, m, n, ro) => { const x = new THREE.InstancedMesh(g, m, n); x.frustumCulled = false; x.renderOrder = ro; x.instanceMatrix.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < n; i++) { x.setColorAt(i, COL[0]); x.setMatrixAt(i, o3.matrix.makeScale(0, 0, 0)); } r.add(x); return x; };
    this.slab = im(pl, new THREE.MeshBasicMaterial({ map: T, alphaTest: .5, side: THREE.DoubleSide, toneMapped: false }), LAY, 6); r.remove(this.slab);
    this.mesh = new THREE.Group(); this.mesh.add(this.slab);
    const add = { map: T, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false };
    this.trail = im(pl, new THREE.MeshBasicMaterial(add), TR, 5);
    const fl = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    this.dash = im(fl, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }), DASH, 4);
    const gt = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, '#fff'); q.addColorStop(.35, 'rgba(255,255,255,.4)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
    this.pool = im(fl, new THREE.MeshBasicMaterial({ map: gt, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }), 2, 3);
    this.conf = im(new THREE.PlaneGeometry(.26, .26), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), NC, 6);
    this.cp = Array.from({ length: NC }, () => ({ l: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Vector3(), w: new THREE.Vector3() })); this.ci = 0;
    this.warm = 4; G.scene.add(this.mesh); this.mesh.position.y = -70; this.layers(1.6);
  }
  layers(k) { // a stack of cut-outs reads as one thick extruded sign: dark behind, bright in front
    for (let i = 0; i < LAY; i++) { o3.position.set(0, 0, (i - LAY + 1) * .055); o3.rotation.set(0, 0, 0); o3.scale.setScalar(1); o3.updateMatrix(); this.slab.setMatrixAt(i, o3.matrix); this.slab.setColorAt(i, c3.copy(this.col).multiplyScalar(i === LAY - 1 ? k : .16 + .05 * i)); }
    this.slab.instanceMatrix.needsUpdate = this.slab.instanceColor.needsUpdate = true;
  }
  aim(path, pos, t) { this.path = path; if (path && this.root) { this.aimT = t; this.aimPos = pos; } }
  start(p) { this.p = p; this.n = 0; this.tr.length = 0; this.age = 0; this.pulse = 1; this.path = null; if (this.root) { this.col.copy(COL[0]); this.layers(1.8); } }
  bounce(at, n, hard) { this.n = n; this.pulse = hard ? 1.6 : 1; if (this.root) { this.col.copy(COL[n % COL.length]); this.layers(1.8); this.burst(at, hard ? 26 : 12, hard ? 9 : 5); } }
  burst(at, n, pow) { for (let i = 0; i < n; i++) { const q = this.cp[this.ci = (this.ci + 1) % NC], a = Math.random() * 6.283, u = .3 + Math.random() * .7; q.l = .6 + Math.random() * .7 + (pow > 12 ? 1.4 : 0); q.p.set(at.x, (at.y || 1.5) + Math.random() - .3, at.z); q.v.set(Math.cos(a) * pow * u, Math.random() * pow * .9, Math.sin(a) * pow * u); q.r.set(a, u * 6, 0); q.w.set(9 * u, 7 - 14 * u, 5); this.conf.setColorAt(this.ci, c3.copy(pow > 12 ? COL[i % COL.length] : this.col).multiplyScalar(1.5)); } this.conf.instanceColor.needsUpdate = true; }
  corner(at) { this.p = null; this.jack = { at, t: 0 }; if (this.root) { this.burst({ x: at.x, y: 2, z: at.z }, NC - 4, 19); } }
  end() { this.p = null; if (this.root) this.burst(this.mesh.position, 20, 6); }
  update(dt) {
    if (!this.root) return; const G = this.G; this.t += dt;
    if (this.warm > 0) { if (--this.warm <= 0) G.scene.remove(this.mesh); return; }
    const cam = G.camera, p = this.p, M = this.mesh, hide = i => o3.matrix.makeScale(0, 0, 0);
    let any = false;
    if (p && !p.ended) {
      any = true; this.age += dt; this.pulse = Math.max(0, this.pulse - dt * 3.4); const x = p.pos.x, z = p.pos.z, y = 1.62 + Math.sin(this.t * 3) * .08;
      M.position.set(x, y, z); if (cam) M.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z), Math.sin(this.t * 1.7) * .03); const s = Math.min(1, this.age * 6) * (1 + .22 * this.pulse) * Math.min(1, Math.max(.01, p.life * 3)); M.scale.setScalar(s);
      if (!this.tr.length || Math.hypot(this.tr[0].x - x, this.tr[0].z - z) > .62) { this.tr.unshift({ x, z, y, r: M.rotation.y, c: this.n }); if (this.tr.length > TR) this.tr.pop(); }
      o3.position.set(x, .04, z); o3.rotation.set(0, 0, 0); o3.scale.set(7.5, 1, 7.5); o3.updateMatrix(); this.pool.setMatrixAt(0, o3.matrix); this.pool.setColorAt(0, c3.copy(this.col).multiplyScalar(.55 + this.pulse * .8));
    } else { this.pool.setMatrixAt(0, hide()); if (this.tr.length) this.tr.pop(); }
    for (let i = 0; i < TR; i++) { const q = this.tr[i]; if (!q) { this.trail.setMatrixAt(i, hide()); continue; } any = true; o3.position.set(q.x, q.y, q.z); o3.rotation.set(0, q.r, 0); o3.scale.setScalar(.98); o3.updateMatrix(); this.trail.setMatrixAt(i, o3.matrix); this.trail.setColorAt(i, c3.copy(COL[q.c % COL.length]).multiplyScalar(.42 * Math.pow(1 - i / TR, 1.6))); }
    // the line it will take: dashes that run along it, gold when it ends in a corner
    let k = 0; const P = this.path; this.pool.setMatrixAt(1, hide());
    if (P) {
      any = true; const win = P.corner > 0; let run = -((this.t * 7) % .95), tot = 0; const max = Math.min(1, this.aimT / .35) * 70;
      for (let i = 1; i < P.pts.length; i++) { const a = P.pts[i - 1], b = P.pts[i], L = Math.hypot(b.x - a.x, b.z - a.z), ry = Math.atan2(b.x - a.x, b.z - a.z); let d = run + .95; for (; d < L && k < DASH && tot + d < max; d += .95) { const f = d / L, w = win ? 1.9 : 1.25 / (1 + (i - 1) * .55); o3.position.set(a.x + (b.x - a.x) * f, .05, a.z + (b.z - a.z) * f); o3.rotation.set(0, ry, 0); o3.scale.set(win ? .24 : .17, 1, .58); o3.updateMatrix(); this.dash.setMatrixAt(k, o3.matrix); this.dash.setColorAt(k++, c3.set(win ? 0xffffff : 0x7fdcff).multiplyScalar(w)); } run = d - .95 - L; tot += L; }
      if (win) { const e = P.pts[P.pts.length - 1], s = 4.5 + Math.sin(this.t * 16); o3.position.set(e.x, .05, e.z); o3.rotation.set(0, 0, 0); o3.scale.set(s, 1, s); o3.updateMatrix(); this.pool.setMatrixAt(1, o3.matrix); this.pool.setColorAt(1, c3.set(0xffffff).multiplyScalar(1.6)); }
      if (this.aimPos) { const s = Math.min(1, this.aimT / .3); if (!M.parent) G.scene.add(M); M.position.set(this.aimPos.x, 5.1 + Math.sin(this.t * 9) * .06, this.aimPos.z); M.rotation.set(0, cam ? Math.atan2(cam.position.x - M.position.x, cam.position.z - M.position.z) : 0, 0); M.scale.setScalar(s * .8 + .001); this.held = true; }
    } else if (this.held) { this.held = false; if (!p) G.scene.remove(M); }
    for (; k < DASH; k++) this.dash.setMatrixAt(k, hide());
    if (this.jack) { const J = this.jack; J.t += dt; any = true; const s = 10 + J.t * 60; o3.position.set(J.at.x, .06, J.at.z); o3.rotation.set(0, 0, 0); o3.scale.set(s, 1, s); o3.updateMatrix(); this.pool.setMatrixAt(1, o3.matrix); this.pool.setColorAt(1, c3.set(0xffffff).multiplyScalar(Math.max(0, 2.2 - J.t * 2.6))); if (J.t < .5 && Math.random() < dt * 40) this.burst({ x: J.at.x, y: 1, z: J.at.z }, 10, 17); if (J.t > .85) this.jack = null; }
    for (let i = 0; i < NC; i++) { const q = this.cp[i]; if (q.l <= 0) { this.conf.setMatrixAt(i, hide()); continue; } any = true; q.l -= dt; q.v.y -= 15 * dt; q.v.multiplyScalar(1 - 1.1 * dt); q.p.addScaledVector(q.v, dt); if (q.p.y < .05) { q.p.y = .05; q.v.y *= -.35; q.v.x *= .6; q.v.z *= .6; } q.r.addScaledVector(q.w, dt); o3.position.copy(q.p); o3.rotation.set(q.r.x, q.r.y, q.r.z); o3.scale.setScalar(Math.min(1, q.l * 2.5)); o3.updateMatrix(); this.conf.setMatrixAt(i, o3.matrix); }
    for (const m of [this.trail, this.dash, this.pool, this.conf]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } this.root.visible = any;
  }
}
export default {
  id: 'screensaver_fx', order: 57, sim: true,
  init(G) { const S = G.screensaver = new FX(G); if (!G.headless && G.scene) try { S.build(); } catch (e) { console.warn('screensaver fx', e); S.root = null; } const off = () => { if (S.p) { S.p.life = -1; S.p.silent = true; S.p = null; } S.path = null; }; for (const n of ['empEnter', 'bossDead', 'empDead']) G.bus?.on?.(n, off);
    G.bus?.on?.('state', d => { if (d.to !== 'title' || d.from === 'boot' || S.warm > 0) return; off(); S.held = false; S.tr.length = 0; S.jack = null; S.mesh?.removeFromParent(); for (const q of S.cp || []) q.l = 0; }); },   // left in the middle of it: no frames standing on the title
  update(G, dt) { const S = G.screensaver; if (S) try { S.update(dt); } catch (e) { console.warn('screensaver fx', e); if (S.root) S.root.visible = false; S.root = null; } }
};
