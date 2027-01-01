// Small keycaps that fly out of the floor, stay there for the rest of the fight, and get kicked around by chair and people. (S23)
// G.keylitter.burst(x, z, n, power)
import * as THREE from 'three';
import { capGeometry, letterAtlas, LETTERS } from '../kit/keycap.js';
import { keyKit } from '../attacks/p1/ctrlaltdel.js';

const MAX = 110, H = .2;
const P = Array.from({ length: MAX }, () => ({ on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, q: new THREE.Quaternion(), w: new THREE.Vector3(), rest: 0, s: 1, spin: 0 }));
const Q = new THREE.Quaternion(), AX = new THREE.Vector3(), M = new THREE.Matrix4(), PO = new THREE.Vector3(), SC = new THREE.Vector3(), E = new THREE.Euler();
let mesh, off, top = 0, next = 0, dirty = false, zero = false, warm = 4;

export default {
  id: 'keylitter', order: 62,
  init(G) {
    G.keylitter = { burst: () => {}, clear() {} }; if (G.headless || typeof document === 'undefined') return;
    const geo = capGeometry(.36, .36, H, { q: .3, solid: true }); geo.clearGroups(); geo.deleteAttribute('color');
    // sides take the plain corner of their letter's tile
    const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) { let u = uv.getX(i), v = uv.getY(i); if (u < .02 || u > .98 || v < .02 || v > .98) { u = .05; v = .05; } uv.setXY(i, .03 + u * .94, .03 + v * .94); }
    off = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 2), 2); geo.setAttribute('aOff', off);
    const mat = new THREE.MeshStandardMaterial({ map: letterAtlas(), roughness: .48 });
    mat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aOff;').replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\n vMapUv = vMapUv * vec2(.125,.25) + aOff;\n#endif'); };
    mesh = new THREE.InstancedMesh(geo, mat, MAX); mesh.frustumCulled = false; mesh.castShadow = true; mesh.receiveShadow = true; mesh.count = MAX; M.makeScale(0, 0, 0); for (let i = 0; i < MAX; i++) mesh.setMatrixAt(i, M);
    mesh.name = 'keylitter'; G.scene.add(mesh);
    G.keylitter = {
      burst(x, z, n = 10, pow = 1) {
        for (let i = 0; i < n; i++) {
          const k = next++ % MAX, p = P[k]; top = Math.max(top, k + 1); const a = Math.random() * 6.283, r = .8 + Math.random() * 1.6, sp = (1.5 + Math.random() * 4.5) * pow, l = Math.random() * LETTERS.length | 0;
          Object.assign(p, { on: true, x: x + Math.sin(a) * r, y: .1, z: z + Math.cos(a) * r, vx: Math.sin(a) * sp, vz: Math.cos(a) * sp, vy: (4.5 + Math.random() * 6) * Math.sqrt(pow), rest: 0, s: .8 + Math.random() * .5 });
          p.w.set((Math.random() - .5) * 26, (Math.random() - .5) * 12, (Math.random() - .5) * 26); p.q.setFromEuler(E.set(Math.random() * 6, Math.random() * 6, 0));
          off.setXY(k, (l % 8) * .125, (3 - (l >> 3)) * .25);
        }
        off.needsUpdate = true; dirty = true;
      },
      clear() { for (const p of P) p.on = false; top = next = 0; dirty = true; },
      count: () => P.reduce((s, p) => s + p.on, 0),
    };
    for (const n of ['run', 'state']) G.bus?.on(n, d => { if (n === 'run' || (d?.to === 'title' && d.from !== 'boot')) { G.keylitter.clear(); zero = false; } }); // a new run starts in a whole room
    G.bus?.on('phase', e => { zero = e?.n === 2; if (zero) for (const p of P) if (p.on) { p.rest = 0; p.vy = 1 + Math.random() * 2.4; p.w.set(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(2.5); } dirty = true; });
    // the first DELETE must not hitch: everything is drawn once, under the floor
    const kit = keyKit(); if (kit) { kit.root.position.y = -40; for (const k of kit.keys) { k.m.visible = k.sh.visible = true; k.cap.frustumCulled = k.sh.frustumCulled = false; } G.scene.add(kit.root); this.kit = kit; }
  },
  update(G, dt) {
    if (!mesh) return;
    if (warm > 0 && --warm === 0 && this.kit) { const { root, keys } = this.kit; root.position.y = 0; if (root.parent === G.scene) G.scene.remove(root); for (const k of keys) { k.m.visible = k.sh.visible = false; k.cap.frustumCulled = k.sh.frustumCulled = true; } }
    if (this.kit && !warm && this.kit.root.parent && Math.abs(G.t - (this.kit.seen ?? 0)) > .4) { G.scene.remove(this.kit.root); for (const k of this.kit.keys) k.st = 'off'; } // fight was reset under them
    const b = G.boss, e = G.emp, bs = b ? Math.hypot(b.vel?.x || 0, b.vel?.z || 0) : 0, es = e ? Math.hypot(e.vel?.x || 0, e.vel?.z || 0) : 0, hx = (G.arena?.hx ?? 18) + .4, hz = (G.arena?.hz ?? 13) + .4; let live = dirty;
    for (let i = 0; i < MAX; i++) {
      const p = P[i]; if (!p.on) { if (dirty) { M.makeScale(0, 0, 0); mesh.setMatrixAt(i, M); } continue; }
      if (p.rest > 1) { // lying there, until somebody comes through
        if (bs > 1.2) { const dx = p.x - b.pos.x, dz = p.z - b.pos.z, d2 = dx * dx + dz * dz; if (d2 < 1) kick(p, dx, dz, Math.sqrt(d2), bs * .8); }
        if (es > 3 && p.rest > 1) { const dx = p.x - e.pos.x, dz = p.z - e.pos.z, d2 = dx * dx + dz * dz; if (d2 < .2) kick(p, dx, dz, Math.sqrt(d2), es * .45); }
        if (p.rest > 1 && !dirty) continue;
      }
      live = true;
      if (p.rest <= 1) {
        p.vy += (zero ? .35 : -17) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (Math.abs(p.x) > hx) { p.x = Math.sign(p.x) * hx; p.vx *= -.5; } if (Math.abs(p.z) > hz) { p.z = Math.sign(p.z) * hz; p.vz *= -.5; }
        const w = p.w.length(); if (w > .01) p.q.premultiply(Q.setFromAxisAngle(AX.copy(p.w).divideScalar(w), w * dt));
        if (zero) { if (p.y > 9) p.on = false; }
        else if (p.y < H * .5 && p.vy < 0) {
          p.y = H * .5; p.vy *= -.38; p.vx *= .62; p.vz *= .62; p.w.multiplyScalar(.6);
          if (Math.abs(p.vy) < 1.1) { p.rest += .02; p.vy = 0; const up = 1 - 2 * (p.q.x * p.q.x + p.q.z * p.q.z), y = Math.atan2(2 * (p.q.w * p.q.y + p.q.x * p.q.z), 1 - 2 * (p.q.x * p.q.x + p.q.y * p.q.y)); Q.setFromEuler(E.set(up > -.25 ? 0 : Math.PI, y, 0)); p.q.slerp(Q, .3); p.flip = up <= -.25; p.w.multiplyScalar(.7); if (p.q.angleTo(Q) < .04 && Math.hypot(p.vx, p.vz) < .4) { p.q.copy(Q); p.rest = 2; } }
        }
      }
      const y = p.rest > 1 ? (p.flip ? H * p.s : .005) : p.y - H * .5; M.compose(PO.set(p.x, y, p.z), p.q, SC.setScalar(p.s)); mesh.setMatrixAt(i, M);
    }
    if (live) mesh.instanceMatrix.needsUpdate = true; dirty = false; mesh.count = Math.max(1, top); // only as many as have been thrown (one stays, so that its shader is known)
  },
};
function kick(p, dx, dz, d, v) { d = d || 1; p.rest = 0; p.vx = dx / d * v + (Math.random() - .5) * 2; p.vz = dz / d * v + (Math.random() - .5) * 2; p.vy = 1.5 + Math.random() * 2 + v * .25; p.w.set((Math.random() - .5) * 18, (Math.random() - .5) * 8, (Math.random() - .5) * 18); p.y = H * .5 + .01; }
