// What the chair leaves behind (s13): heel skids and wheel tracks on the floor, dust under the shoes, the gas lift that sinks with his health.
// Phase 2: the wire scratches a trail of dying pixels into the desktop. Two draw calls in all, nothing allocated while playing.
import * as THREE from 'three';
const N = 360, P = 90, clamp = (v, a, b) => v < a ? a : v > b ? b : v;

export default {
  id: 'chairfeel', order: 6,
  init(G) {
    if (G.headless) return;
    // ---- marks: a ring of quads, colour with alpha per corner
    const g = new THREE.BufferGeometry(), pos = new Float32Array(N * 12), col = new Float32Array(N * 16), ix = new Uint16Array(N * 6);
    for (let i = 0; i < N; i++) { const v = i * 4; ix.set([v, v + 1, v + 2, v + 2, v + 1, v + 3], i * 6); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(col, 4).setUsage(THREE.DynamicDrawUsage)); g.setIndex(new THREE.BufferAttribute(ix, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 60);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, toneMapped: true, side: THREE.DoubleSide }));
    m.renderOrder = 2; m.name = 'chairmarks'; m.frustumCulled = false; G.scene.add(m);
    this.M = { m, pos, col, life: new Float32Array(N), max: new Float32Array(N), a: new Float32Array(N), i: 0, live: 0 };
    // ---- dust: soft round puffs with their own size
    const pg = new THREE.BufferGeometry(), pp = new Float32Array(P * 3), pc = new Float32Array(P * 4), ps = new Float32Array(P);
    pg.setAttribute('position', new THREE.BufferAttribute(pp, 3).setUsage(THREE.DynamicDrawUsage)); pg.setAttribute('color', new THREE.BufferAttribute(pc, 4).setUsage(THREE.DynamicDrawUsage)); pg.setAttribute('aS', new THREE.BufferAttribute(ps, 1).setUsage(THREE.DynamicDrawUsage));
    pg.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 60);
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'), gr = x.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(.45, 'rgba(255,255,255,.36)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    const pm = new THREE.PointsMaterial({ size: 1, map: new THREE.CanvasTexture(cv), vertexColors: true, transparent: true, depthWrite: false, sizeAttenuation: true });
    pm.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('uniform float size;', 'uniform float size;\nattribute float aS;').replace('gl_PointSize = size;', 'gl_PointSize = size * aS;'); };
    const pts = new THREE.Points(pg, pm); pts.renderOrder = 3; pts.frustumCulled = false; pts.name = 'chairdust'; G.scene.add(pts);
    this.D = { pts, pp, pc, ps, v: new Float32Array(P * 3), life: new Float32Array(P), max: new Float32Array(P), s0: new Float32Array(P), a: new Float32Array(P), i: 0, live: 0 };
    this.last = { x: 0, z: 0, ok: false };
    const on = (n, f) => G.bus.on(n, f), B = () => G.boss;
    on('kick', d => { const b = B(); if (!b || b.phase === 2) return; const s = Math.hypot(b.kick.x, b.kick.z) || 1, dx = b.kick.x / s, dz = b.kick.z / s, side = b.kick.side * .3; this.puff(b.pos.x - dx * .55 - dz * side, b.pos.z - dz * .55 + dx * side, 2 + Math.round(3 * d.power), -dx, -dz, .5 + d.power * .5); });
    on('crash', d => { for (let i = 0; i < 10; i++) this.puff(d.pos.x + d.n.x * .9, d.pos.z + d.n.z * .9, 1, -d.n.x + (Math.random() - .5) * 2, -d.n.z + (Math.random() - .5) * 2, 1); });
    on('phase', () => this.clear()); on('empEnter', () => { this.last.ok = false; });
    this.G = G;
  },
  clear() { const M = this.M; if (!M) return; M.life.fill(0); M.col.fill(0); M.m.geometry.attributes.color.needsUpdate = true; this.last.ok = false; },
  puff(x, z, n, dx, dz, k = 1) {
    const D = this.D; if (!D) return;
    for (let i = 0; i < n; i++) { const j = D.i; D.i = (j + 1) % P; const r = () => Math.random() - .5;
      D.pp[j * 3] = x + r() * .18; D.pp[j * 3 + 1] = .05 + Math.random() * .06; D.pp[j * 3 + 2] = z + r() * .18;
      D.v[j * 3] = dx * (.7 + Math.random()) * k + r() * .5; D.v[j * 3 + 1] = .18 + Math.random() * .32 * k; D.v[j * 3 + 2] = dz * (.7 + Math.random()) * k + r() * .5;
      D.life[j] = D.max[j] = .45 + Math.random() * .5 * k; D.s0[j] = .16 + Math.random() * .2 * k; D.a[j] = .2 + .16 * k; }
    D.live = 1.2;
  },
  mark(x0, z0, x1, z1, w, a, life, c) {
    const M = this.M, dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz); if (l < .004) return; const nx = -dz / l * w / 2, nz = dx / l * w / 2, i = M.i; M.i = (i + 1) % N;
    const p = M.pos, o = i * 12, y = .012 + (i % 7) * .0004; p[o] = x0 + nx; p[o + 1] = y; p[o + 2] = z0 + nz; p[o + 3] = x0 - nx; p[o + 4] = y; p[o + 5] = z0 - nz; p[o + 6] = x1 + nx; p[o + 7] = y; p[o + 8] = z1 + nz; p[o + 9] = x1 - nx; p[o + 10] = y; p[o + 11] = z1 - nz;
    for (let k = 0; k < 4; k++) { const q = i * 16 + k * 4; M.col[q] = c[0]; M.col[q + 1] = c[1]; M.col[q + 2] = c[2]; M.col[q + 3] = a; }
    M.life[i] = M.max[i] = life; M.a[i] = a; M.m.geometry.attributes.position.needsUpdate = true; M.live = life + .1;
  },
  update(G, dt) {
    const b = G.boss, M = this.M; if (!M || !b) return;
    // the gas lift
    const an = b.rig && b.rig.anim; if (an && b.phase === 1) an.gas = (b.seatH || 0) / 1.72;
    const L = this.last, vis = b.root ? b.root.visible : true;
    if (dt > 0 && vis && (G.state === 'fight')) {
      const sp = b.speed(), mv = Math.hypot(b.pos.x - L.x, b.pos.z - L.z);
      if (!L.ok || mv > 2.5) { L.x = b.pos.x; L.z = b.pos.z; L.ok = true; L.pts = null; }
      else if (mv > .05) {
        const dx = (b.pos.x - L.x) / mv, dz = (b.pos.z - L.z) / mv, px = -dz, pz = dx;
        if (b.phase === 1 && !(b.pos.y > .1)) {
          const hard = b.skid > .25 || b.freeRoll > 0, w = clamp((sp - 2.4) / 4, 0, 1), was = L.pts;
          const offs = hard ? [-.42, -.2, .2, .42] : [-.42, .42], c = DARK;
          if (hard || w > .05) for (let i = 0; i < offs.length; i++) { const o = offs[i]; this.mark(L.x + px * o, L.z + pz * o, b.pos.x + px * o, b.pos.z + pz * o, Math.abs(o) < .3 ? .1 : .05, hard ? .5 : .05 + .16 * w, hard ? 9 : 3.5, c); }
          if (b.skid > .4 && Math.random() < .5) this.puff(b.pos.x + dx * .5, b.pos.z + dz * .5, 1, dx * .8, dz * .8, .9);
          if (b.freeRoll > 0 && Math.random() < .5) this.puff(b.pos.x - dx * .6 + px * (Math.random() - .5), b.pos.z - dz * .6 + pz * (Math.random() - .5), 1, -dx, -dz, 1);
          void was;
        } else if (b.phase === 2 && sp > 1) {
          // dying pixels
          for (let i = 0; i < 2; i++) { const o = (Math.random() - .5) * 1.5, q = .08 + Math.random() * .16, x = Math.round((b.pos.x + px * o) / .16) * .16, z = Math.round((b.pos.z + pz * o) / .16) * .16; this.mark(x - q / 2, z, x + q / 2, z, q, .5 + Math.random() * .4, .5 + Math.random() * 1.4, PIX[(Math.random() * PIX.length) | 0]); }
        }
        L.x = b.pos.x; L.z = b.pos.z;
      }
    }
    if (M.live > 0) { M.live -= dt; const c = M.col; for (let i = 0; i < N; i++) { if (M.life[i] <= 0) continue; M.life[i] -= dt; const a = M.life[i] <= 0 ? 0 : M.a[i] * clamp(M.life[i] / (M.max[i] * .6), 0, 1); const q = i * 16; c[q + 3] = c[q + 7] = c[q + 11] = c[q + 15] = a; } M.m.geometry.attributes.color.needsUpdate = true; }
    M.m.visible = M.live > 0;
    const D = this.D; if (D.live > 0) { D.live -= dt; for (let i = 0; i < P; i++) { if (D.life[i] <= 0) { D.pc[i * 4 + 3] = 0; continue; } D.life[i] -= dt; const k = 1 - Math.max(0, D.life[i]) / D.max[i], f = Math.exp(-dt * 3.2); for (let q = 0; q < 3; q++) D.pp[i * 3 + q] += D.v[i * 3 + q] * dt; D.v[i * 3] *= f; D.v[i * 3 + 1] *= f; D.v[i * 3 + 2] *= f; D.ps[i] = D.s0[i] * (1 + 2.4 * k); const t = b.phase === 2 ? .5 : .74; D.pc[i * 4] = t; D.pc[i * 4 + 1] = t * .95; D.pc[i * 4 + 2] = t * .88; D.pc[i * 4 + 3] = D.a[i] * (1 - k) * Math.min(1, k * 8); }
      const at = D.pts.geometry.attributes; at.position.needsUpdate = at.color.needsUpdate = at.aS.needsUpdate = true; }
    D.pts.visible = D.live > 0;
  },
};
const DARK = [.02, .018, .016], PIX = [[.1, .35, 1], [.5, .85, 1], [1, 1, 1], [0, .55, .55], [.75, .75, .75]];
