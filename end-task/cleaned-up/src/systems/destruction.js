// DESTRUCTION (s69). G.destroy: everything that breaks, flies, cracks and falls.
//   G.destroy.impact({shape:'circle'|'line'|'arc'|'ring', x,z,r,yaw,len,w,dmg,breaks,color})   a boss hit lands on the floor
//   G.destroy.burst(kind, {x,y,z}, n, {speed,up,dir:{x,z},color,size,spread,delay})             loose pieces
//   G.destroy.prop(prop, dir, power) · glass(mesh) · breakPane(i,{x,y,z}) · crater(x,z,r) · everything({x,z}) · reset()
//   kinds: splinter chunk shard paper metal key pixel tile floppy foam coin
import * as THREE from 'three';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const srnd = (a = 1) => (Math.random() * 2 - 1) * a;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = V(), S = V(), C = new THREE.Color(), E = new THREE.Euler();
const GRAV = 17;

// ───────────────────────────────────────── geometry of the pieces (all made here, thinnest axis = y)
function flat(geo) { const g = geo.index ? geo.toNonIndexed() : geo; g.computeVertexNormals(); return g; }
function prism(poly, h, top = null, side = null, taper = .9) {          // poly: [[x,z]…] ccw, extruded in y
  const pos = [], col = [], n = poly.length, a = new THREE.Color(top ?? 0xffffff), b = new THREE.Color(side ?? 0xffffff);
  const put = (x, y, z, c) => { pos.push(x, y, z); col.push(c.r, c.g, c.b); };
  let cx = 0, cz = 0; for (const [x, z] of poly) { cx += x / n; cz += z / n; }
  const lo = poly.map(([x, z]) => [cx + (x - cx) * taper, cz + (z - cz) * taper]);
  for (let i = 0; i < n; i++) {
    const [x0, z0] = poly[i], [x1, z1] = poly[(i + 1) % n], [u0, w0] = lo[i], [u1, w1] = lo[(i + 1) % n];
    put(cx, h / 2, cz, a); put(x1, h / 2, z1, a); put(x0, h / 2, z0, a);
    put(cx, -h / 2, cz, b); put(u0, -h / 2, w0, b); put(u1, -h / 2, w1, b);
    put(x0, h / 2, z0, b); put(x1, h / 2, z1, b); put(u0, -h / 2, w0, b);
    put(x1, h / 2, z1, b); put(u1, -h / 2, w1, b); put(u0, -h / 2, w0, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}
const G_ = {
  splinter() { return prism([[-.5, -.08], [-.2, -.14], [.32, -.1], [.5, .02], [.18, .06], [.1, .13], [-.3, .1], [-.42, .02]], .09); },
  chunk() {
    const g = new THREE.IcosahedronGeometry(.5, 0), p = g.attributes.position, seen = {};
    for (let i = 0; i < p.count; i++) {
      const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(2)).join(); const f = seen[k] ??= rnd(.62, 1.12);
      p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * .72, p.getZ(i) * f);
    }
    return flat(g);
  },
  shard() { return prism([[-.5, -.36], [.5, -.22], [.02, .52], [-.2, .3]], .03, 0xffffff, 0xd8fff4, 1); },
  paper() {
    const g = new THREE.PlaneGeometry(.21, .297, 3, 4); g.rotateX(-Math.PI / 2); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, .035 * Math.sin(p.getX(i) * 13) * Math.cos(p.getZ(i) * 7)); g.computeVertexNormals(); return g;
  },
  metal() { return prism([[-.5, -.12], [.36, -.12], [.5, .3], [.36, .34], [.24, .02], [-.5, .02]], .07, 0xffffff, 0xcccccc, 1); },
  key() { return prism([[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]], .6, 0xffffff, 0xb9b29c, 1.25); },
  pixel() { return flat(new THREE.BoxGeometry(1, 1, 1)); },
  tile() { return prism([[-.5, -.42], [.1, -.5], [.52, -.3], [.44, .36], [-.05, .5], [-.46, .3]], .3, 0x27345a, 0x626a80, .82); },
  floppy() {
    const b = prism([[-.5, -.5], [.42, -.5], [.5, -.42], [.5, .5], [-.5, .5]], .07, 0xffffff, 0x888888, 1);
    return b;
  },
  foam() { return prism([[-.5, -.4], [.3, -.5], [.5, .22], [.08, .5], [-.4, .36]], .13, 0xf2efe6, 0xcfcabb, .96); },
  coin() { const p = []; for (let i = 0; i < 10; i++) p.push([Math.cos(i / 10 * 6.283) * .5, Math.sin(i / 10 * 6.283) * .5]); return prism(p, .12, 0xffffff, 0xddbb66, 1); },
};
const KINDS = {        // max pieces, size, bounce, friction, drag, material
  splinter: { max: 420, size: [.25, .8], e: .28, f: .55, col: 0x6b3a1f, rough: .75, shadow: 1 },
  chunk: { max: 420, size: [.08, .34], e: .22, f: .5, col: 0x7b8192, rough: .95, shadow: 1 },
  shard: { max: 620, size: [.12, .5], e: .3, f: .6, col: 0xd9fbff, glass: 1 },
  paper: { max: 520, size: [.95, 1.25], e: 0, f: .2, col: 0xf6f3ea, rough: .9, paper: 1, dbl: 1 },
  metal: { max: 160, size: [.18, .5], e: .38, f: .6, col: 0xb9bdc4, rough: .3, met: .9, shadow: 1 },
  key: { max: 200, size: [.045, .06], e: .45, f: .65, col: 0xe9e2cd, rough: .55 },
  pixel: { max: 620, size: [.08, .3], e: .4, f: .7, col: 0x58c8ff, glow: 1 },
  tile: { max: 220, size: [.25, .66], e: .16, f: .4, col: 0xffffff, rough: .95, shadow: 1 },
  floppy: { max: 90, size: [.16, .2], e: .35, f: .55, col: 0x2b3a86, rough: .5 },
  foam: { max: 140, size: [.3, .8], e: .1, f: .4, col: 0xffffff, rough: 1, shadow: 1 },
  coin: { max: 120, size: [.09, .12], e: .55, f: .75, col: 0xffcf4a, rough: .25, met: 1 },
};

// ───────────────────────────────────────── rigid bits: one pool = one draw call
class Bits {
  constructor(max, o, mesh) {
    Object.assign(this, { max, o, mesh, head: 0, high: 0, awake: 0 });
    this.p = new Float32Array(max * 3); this.v = new Float32Array(max * 3); this.q = new Float32Array(max * 4);
    this.w = new Float32Array(max * 3); this.s = new Float32Array(max * 3); this.e = new Float32Array(max * 3);
    this.st = new Uint8Array(max); this.t = new Float32Array(max); this.dl = new Float32Array(max); this.off = new Float32Array(max * 3); this.life = new Float32Array(max);
  }
  write(i, m) { this.mesh.setMatrixAt(i, m); }
  tint(i, c) { this.mesh.setColorAt(i, c); }
  add(x, y, z, vx, vy, vz, sx, sy, sz, color, delay = 0, q = null, spin = 9, life = 0) {
    const i = this.head; this.head = (i + 1) % this.max; if (i + 1 > this.high) this.high = i + 1;
    const a = i * 3, b = i * 4; this.st[i] = delay > 0 ? 3 : 1; this.t[i] = 0; this.dl[i] = delay; this.life[i] = life;
    this.p[a] = x; this.p[a + 1] = y; this.p[a + 2] = z; this.v[a] = vx; this.v[a + 1] = vy; this.v[a + 2] = vz;
    this.s[a] = sx; this.s[a + 1] = sy; this.s[a + 2] = sz;
    const h = this.half; this.e[a] = sx * h.x; this.e[a + 1] = sy * h.y; this.e[a + 2] = sz * h.z;
    this.w[a] = srnd(spin); this.w[a + 1] = srnd(spin); this.w[a + 2] = srnd(spin);
    if (!q) q = Q.setFromEuler(E.set(rnd(6.3), rnd(6.3), rnd(6.3)));
    this.q[b] = q.x; this.q[b + 1] = q.y; this.q[b + 2] = q.z; this.q[b + 3] = q.w;
    if (color) this.tint(i, color);
    this.put(i); this.dirtyC = true; return i;
  }
  put(i) {
    const a = i * 3, b = i * 4; Q.set(this.q[b], this.q[b + 1], this.q[b + 2], this.q[b + 3]);
    M.compose(P.set(this.p[a], this.p[a + 1], this.p[a + 2]), Q, S.set(this.s[a], this.s[a + 1], this.s[a + 2])); this.write(i, M); this.dirty = true;
  }
  kill(i) { this.st[i] = 0; const a = i * 3; this.s[a] = this.s[a + 1] = this.s[a + 2] = 0; this.put(i); }
  clear() { for (let i = 0; i < this.high; i++) this.kill(i); this.head = 0; }
  push(x, z, r, pow, up, dx = 0, dz = 0, flat = 0) {                   // wake and kick everything in the circle
    const p = this.p, v = this.v, r2 = r * r; let k = 0;
    for (let i = 0; i < this.high; i++) {
      const s = this.st[i]; if (s !== 1 && s !== 2) continue; const a = i * 3, ex = p[a] - x, ez = p[a + 2] - z, d2 = ex * ex + ez * ez;
      if (d2 > r2 || p[a + 1] > 3.5) continue; const d = Math.sqrt(d2) + .05, f = pow * (1.05 - d / r) * rnd(.5, 1.25);
      v[a] += ex / d * f + dx * rnd(.5, 1); v[a + 2] += ez / d * f + dz * rnd(.5, 1); v[a + 1] += up * rnd(.35, 1) * (1.1 - d / r);
      this.w[a] += srnd(f * 2 + 2); this.w[a + 1] += srnd(f * 2 + 2); this.w[a + 2] += srnd(f * 2 + 2);
      if (this.o.paper) { v[a + 1] += rnd(1.5) * (flat ? .5 : 1); }
      this.st[i] = 1; this.t[i] = 0; k++;
    }
    return k;
  }
  step(dt, sys) {
    const { p, v, q, w, e, s, st, t, o } = this, paper = o.paper, bx = sys.bx, bz = sys.bz; let awake = 0;
    for (let i = 0; i < this.high; i++) {
      const state = st[i]; if (state === 0 || state === 2) { if (state === 2 && this.life[i]) { this.life[i] -= dt; if (this.life[i] <= 0) this.kill(i); } continue; }
      const a = i * 3, b = i * 4;
      if (state === 3) { this.dl[i] -= dt; if (this.dl[i] > 0) continue; st[i] = 1; }
      awake++; t[i] += dt;
      let vx = v[a], vy = v[a + 1], vz = v[a + 2];
      if (paper) {
        const k = i * 1.7 + t[i] * 3.1; vy += (-GRAV * .34) * dt; const dr = Math.exp(-2.1 * dt); vx *= dr; vz *= dr; if (vy < -1.15) vy += (-1.15 - vy) * Math.min(1, 7 * dt);
        if (p[a + 1] > .08) { vx += Math.sin(k) * 3.4 * dt; vz += Math.cos(k * .83) * 3.4 * dt; const wi = sys.wind; vx += wi.x * dt; vz += wi.z * dt; }
      } else { vy -= GRAV * (o.grav ?? 1) * dt; }
      p[a] += vx * dt; p[a + 1] += vy * dt; p[a + 2] += vz * dt;
      let wx = w[a], wy = w[a + 1], wz = w[a + 2], x = q[b], y = q[b + 1], z = q[b + 2], ww = q[b + 3];
      const hd = .5 * dt; let nx = x + hd * (wx * ww + wy * z - wz * y), ny = y + hd * (wy * ww + wz * x - wx * z), nz = z + hd * (wz * ww + wx * y - wy * x), nw = ww - hd * (wx * x + wy * y + wz * z);
      const l = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz + nw * nw); x = q[b] = nx * l; y = q[b + 1] = ny * l; z = q[b + 2] = nz * l; ww = q[b + 3] = nw * l;
      const uy = 1 - 2 * (x * x + z * z);
      const h = Math.abs(2 * (x * y + ww * z)) * e[a] + Math.abs(uy) * e[a + 1] + Math.abs(2 * (y * z - ww * x)) * e[a + 2] + (paper ? .012 + (i % 40) * .0006 : .004);
      const out = Math.abs(p[a]) > bx + .4 || Math.abs(p[a + 2]) > bz + .4;
      if (p[a + 1] < h && !(out && sys.open)) {
        p[a + 1] = h; const hit = -vy;
        if (vy < 0) { vy = hit > 1.2 ? hit * o.e : 0; const fr = 1 - (1 - o.f) * Math.min(1, dt * 60 * (hit > 1 ? 1 : .22)); vx *= fr; vz *= fr; const wd = hit > 1.2 ? .72 : 1 - Math.min(.9, 9 * dt); wx *= wd; wy *= wd; wz *= wd; if (hit > 2.2) { wx += srnd(hit); wz += srnd(hit); } }
        const sg = uy >= 0 ? 1 : -1, ux = 2 * (x * y - ww * z), uz = 2 * (y * z + ww * x), tq = 26 * dt; wx += -uz * sg * tq; wz += ux * sg * tq;   // topple flat
        if (vx * vx + vz * vz + vy * vy < .03 && Math.abs(uy) > .985 && wx * wx + wy * wy + wz * wz < .4 || t[i] > 9) { st[i] = 2; vx = vy = vz = wx = wy = wz = 0; }
      }
      if (p[a + 1] < 8.8) {
        if (p[a] > bx && vx > 0 && !sys.isOpen(p[a], p[a + 1], p[a + 2])) { p[a] = bx; vx *= -.35; } else if (p[a] < -bx && vx < 0 && !sys.isOpen(p[a], p[a + 1], p[a + 2])) { p[a] = -bx; vx *= -.35; }
        if (p[a + 2] > bz && vz > 0 && !sys.isOpen(p[a], p[a + 1], p[a + 2])) { p[a + 2] = bz; vz *= -.35; } else if (p[a + 2] < -bz && vz < 0) { p[a + 2] = -bz; vz *= -.35; }
      }
      v[a] = vx; v[a + 1] = vy; v[a + 2] = vz; w[a] = wx; w[a + 1] = wy; w[a + 2] = wz;
      if (this.life[i]) { this.life[i] -= dt; if (this.life[i] < .35) { const k = Math.max(0, this.life[i] / .35); s[a] *= k; s[a + 1] *= k; s[a + 2] *= k; } if (this.life[i] <= 0) { this.kill(i); continue; } }
      if (p[a + 1] < -30) { this.kill(i); continue; }
      this.put(i);
    }
    this.awake = awake; this.flush();
  }
  flush() {
    const m = this.mesh; if (!m.isInstancedMesh) return; m.count = this.high;
    if (this.dirty) { m.instanceMatrix.needsUpdate = true; this.dirty = false; }
    if (this.dirtyC && m.instanceColor) { m.instanceColor.needsUpdate = true; this.dirtyC = false; }
  }
}
function pool(scene, kind) {
  const o = KINDS[kind], geo = G_[kind](); geo.computeBoundingBox(); const hf = geo.boundingBox.getSize(V()).multiplyScalar(.5);
  const mat = o.glass ? new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .42, roughness: .04, metalness: .05, envMapIntensity: 2.2, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false, emissive: 0x16323a, emissiveIntensity: .5 })
    : o.glow ? new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })
    : new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: o.rough ?? .8, metalness: o.met ?? 0, vertexColors: !!geo.attributes.color, side: o.dbl ? THREE.DoubleSide : THREE.FrontSide });
  const mesh = new THREE.InstancedMesh(geo, mat, o.max); mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.setColorAt(0, C.set(o.col)); mesh.frustumCulled = false; mesh.castShadow = !!o.shadow; mesh.receiveShadow = !o.glow && !o.glass; mesh.count = 0; mesh.name = 'debris-' + kind;
  scene.add(mesh); const b = new Bits(o.max, o, mesh); b.half = hf; return b;
}

// ───────────────────────────────────────── fracture: a unit cube cut into convex pieces, stretched over any part of a prop
function cut(polys, n, d) {                                             // keep the side n·p <= d
  const out = [], cap = [];
  for (const f of polys) {
    const r = []; for (let i = 0; i < f.length; i++) {
      const a = f[i], b = f[(i + 1) % f.length], da = n.dot(a) - d, db = n.dot(b) - d;
      if (da <= 0) r.push(a); if (da * db < 0) { const p = a.clone().lerp(b, da / (da - db)); r.push(p); cap.push(p); }
    }
    if (r.length > 2) out.push(r);
  }
  if (cap.length > 2) {
    const c = V(); cap.forEach(p => c.add(p)); c.multiplyScalar(1 / cap.length); const u = cap[0].clone().sub(c).normalize(), w = n.clone().cross(u);
    out.push(cap.map(p => ({ p, a: Math.atan2(p.clone().sub(c).dot(w), p.clone().sub(c).dot(u)) })).sort((a, b) => a.a - b.a).map(o => o.p));
  }
  return out;
}
const CUBE = () => { const v = (x, y, z) => V(x * .5, y * .5, z * .5); return [[v(1, -1, -1), v(1, 1, -1), v(1, 1, 1), v(1, -1, 1)], [v(-1, -1, 1), v(-1, 1, 1), v(-1, 1, -1), v(-1, -1, -1)], [v(-1, 1, 1), v(1, 1, 1), v(1, 1, -1), v(-1, 1, -1)], [v(-1, -1, -1), v(1, -1, -1), v(1, -1, 1), v(-1, -1, 1)], [v(-1, -1, 1), v(1, -1, 1), v(1, 1, 1), v(-1, 1, 1)], [v(1, -1, -1), v(-1, -1, -1), v(-1, 1, -1), v(1, 1, -1)]]; };
function fracture(mode, n) {                                            // → [{geo, c:centre, h:half size}]
  let cells = []; const seeds = [];
  for (let i = 0; i < n; i++) seeds.push(mode === 'bar' ? V((i + .5) / n - .5 + srnd(.1), srnd(.3), srnd(.3)) : mode === 'slab' ? V(srnd(.5), srnd(.12), srnd(.5)) : V(srnd(.5), srnd(.5), srnd(.5)));
  for (const s of seeds) {
    let poly = CUBE();
    for (const o of seeds) if (o !== s) { const nn = o.clone().sub(s), mid = o.clone().add(s).multiplyScalar(.5); if (mode === 'bar') { nn.y *= .25; nn.z *= .25; } nn.normalize(); poly = cut(poly, nn, nn.dot(mid)); if (poly.length < 4) break; }
    if (poly.length < 4) continue;
    const box = new THREE.Box3(); poly.forEach(f => f.forEach(p => box.expandByPoint(p))); const c = box.getCenter(V()), h = box.getSize(V()).multiplyScalar(.5), pos = [];
    for (const f of poly) for (let i = 1; i < f.length - 1; i++) for (const p of [f[0], f[i], f[i + 1]]) pos.push(p.x - c.x, p.y - c.y, p.z - c.z);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); cells.push({ geo: g, c, h });
  }
  return cells;
}

// ───────────────────────────────────────── cracks in the floor
function crackTexture() {
  const N = 1024, H = N / 2, cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, N, N); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.lineJoin = 'round';
  for (let k = 0; k < 4; k++) {
    const ox = (k % 2) * H + H / 2, oy = (k >> 1) * H + H / 2, R = H * .47; c.save(); c.beginPath(); c.rect(ox - H / 2, oy - H / 2, H, H); c.clip();
    const g = c.createRadialGradient(ox, oy, 0, ox, oy, R); g.addColorStop(0, 'rgba(0,0,235,1)'); g.addColorStop(.22, 'rgba(0,0,150,1)'); g.addColorStop(.6, 'rgba(0,0,46,1)'); g.addColorStop(1, 'rgba(0,0,0,1)'); c.fillStyle = g; c.fillRect(ox - H / 2, oy - H / 2, H, H);
    const rays = [], n = 9 + (Math.random() * 5 | 0);
    const walk = (x, y, a, len, wd, dep) => {
      const pts = [[x, y]]; let l = 0; while (l < len) { const st = rnd(8, 22); a += srnd(.42); x += Math.cos(a) * st; y += Math.sin(a) * st; if (Math.hypot(x - ox, y - oy) > R) break; pts.push([x, y]); l += st; if (dep < 3 && Math.random() < .2) walk(x, y, a + (Math.random() < .5 ? -1 : 1) * rnd(.4, 1.1), (len - l) * rnd(.4, .8), wd * .6, dep + 1); }
      for (let i = 0; i < pts.length - 1; i++) { const f = 1 - i / pts.length, W = wd * (.25 + .75 * f); for (const [col, m, al] of [['0,255,0', 9, .05], ['0,255,0', 5, .1], ['0,255,0', 2.6, .22], ['255,0,0', 1, 1]]) { c.strokeStyle = `rgba(${col},${al * (.4 + .6 * f)})`; c.lineWidth = W * m; c.beginPath(); c.moveTo(...pts[i]); c.lineTo(...pts[i + 1]); c.stroke(); } }
      return pts;
    };
    for (let i = 0; i < n; i++) rays.push(walk(ox, oy, i / n * 6.283 + srnd(.25), R * rnd(.6, 1), rnd(3.5, 6.5), 0));
    for (let i = 0; i < n; i++) for (const q of [2, 4, 7]) { const a = rays[i][Math.min(q, rays[i].length - 1)], b = rays[(i + 1) % n][Math.min(q + (Math.random() * 2 | 0), rays[(i + 1) % n].length - 1)]; if (Math.random() < .74) { c.strokeStyle = 'rgba(255,0,0,.8)'; c.lineWidth = rnd(1.4, 3.4); c.beginPath(); c.moveTo(...a); c.lineTo((a[0] + b[0]) / 2 + srnd(9), (a[1] + b[1]) / 2 + srnd(9)); c.lineTo(...b); c.stroke(); } }
    c.restore();
  }
  const t = new THREE.CanvasTexture(cv); t.anisotropy = 8; return t;
}
class Cracks {
  constructor(scene, max = 90) {
    const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2); this.max = max; this.i = 0; this.a = new Float32Array(max * 4); this.c = new Float32Array(max * 3); this.age = new Float32Array(max).fill(99);
    geo.setAttribute('aD', this.at = new THREE.InstancedBufferAttribute(this.a, 4).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('aC', this.ac = new THREE.InstancedBufferAttribute(this.c, 3));
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { t: { value: crackTexture() } },
      vertexShader: `attribute vec4 aD; attribute vec3 aC; varying vec2 vU; varying vec2 vL; varying vec4 vD; varying vec3 vC; void main(){ vL=uv*2.-1.; float k=aD.x; vU=(uv*.96+.02+vec2(mod(k,2.),1.-floor(k/2.)))*.5; vD=aD; vC=aC; gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform sampler2D t; varying vec2 vU; varying vec2 vL; varying vec4 vD; varying vec3 vC;
        void main(){ vec3 s=texture2D(t,vU).rgb; float d=length(vL); float g=smoothstep(vD.y,vD.y-.12,d); float cr=smoothstep(.18,.6,s.r)*g; float a=max(cr*.94,s.b*.62*g)*vD.w;
          vec3 heat=vC*(cr*2.6+s.g*1.5)*vD.z*g*(1.15-d*.7); gl_FragColor=vec4(vec3(.012,.011,.014)*a+vec3(.10,.095,.09)*s.b*.35*g*vD.w*(1.-cr)+heat,a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
    this.mesh = new THREE.InstancedMesh(geo, this.mat, max); this.mesh.frustumCulled = false; this.mesh.count = 0; this.mesh.renderOrder = 2; this.mesh.name = 'cracks'; scene.add(this.mesh);
  }
  add(x, z, r, color = 0xff7a2a, heat = 1, strength = 1) {
    const i = this.i; this.i = (i + 1) % this.max; this.mesh.count = Math.max(this.mesh.count, i + 1); const a = i * 4;
    this.a[a] = Math.random() * 4 | 0; this.a[a + 1] = .05; this.a[a + 2] = heat; this.a[a + 3] = strength; this.age[i] = 0; this.h = this.h || []; this.h[i] = heat;
    C.set(color); this.c.set([C.r, C.g, C.b], i * 3); this.ac.needsUpdate = true;
    this.mesh.setMatrixAt(i, M.compose(P.set(x, .014 + (i % 30) * .0007, z), Q.setFromEuler(E.set(0, rnd(6.3), 0)), S.set(r * 2, 1, r * 2))); this.mesh.instanceMatrix.needsUpdate = true;
  }
  update(dt) {
    let d = false; for (let i = 0; i < this.mesh.count; i++) { if (this.age[i] > 6) continue; const t = this.age[i] += dt, a = i * 4; d = true; this.a[a + 1] = 1.12 * (1 - Math.pow(1 - Math.min(1, t / .28), 3)); this.a[a + 2] = t > 6 ? 0 : this.h[i] * (Math.exp(-t * 1.1) + .35 * Math.exp(-t * 14)); }
    if (d) this.at.needsUpdate = true;
  }
  clear() { this.mesh.count = 0; this.i = 0; this.age.fill(99); }
}

// ───────────────────────────────────────── floor slabs that break up out of the ground around a hit
class Slabs {
  constructor(scene, max = 260) {
    const geo = prism([[-.5, -.4], [.05, -.52], [.5, -.34], [.46, .34], [0, .5], [-.48, .36]], .34, 0x27345a, 0x6b7287, .7);
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, metalness: 0 });
    mat.onBeforeCompile = s => {                                         // broken stone, not plastic
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp=(instanceMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));} float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}').replace('#include <color_fragment>', '#include <color_fragment>\nfloat nn=n3(vWp*7.)*.5+n3(vWp*19.)*.3+n3(vWp*47.)*.2; diffuseColor.rgb*=.45+nn*1.05;');
    };
    this.max = max; this.i = 0; this.list = new Array(max); this.mesh = new THREE.InstancedMesh(geo, mat, max); this.mesh.setColorAt(0, C.set(0xffffff)); this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.count = 0; this.mesh.name = 'slabs'; scene.add(this.mesh);
    this.stay = 4.6;
  }
  add(x, z, dirYaw, size, lift, tilt, delay = 0, tint = 0xffffff, stay = this.stay) {
    const i = this.i; this.i = (i + 1) % this.max; this.mesh.count = Math.max(this.mesh.count, i + 1);
    this.list[i] = { x, z, yaw: dirYaw, sz: size, ry: rnd(6.3), lift, tilt, t: -delay, stay: stay * rnd(.7, 1.3), sh: rnd(.75, 1.25), sx: rnd(.8, 1.3) }; this.mesh.setColorAt(i, C.set(tint).multiplyScalar(rnd(.8, 1.15))); this.mesh.instanceColor.needsUpdate = true; this.pose(i, 0);
  }
  pose(i, k) {
    const s = this.list[i]; const q = Q.setFromAxisAngle(P.set(Math.cos(s.yaw), 0, -Math.sin(s.yaw)), s.tilt * k); Q2.setFromAxisAngle(P.set(0, 1, 0), s.ry); q.multiply(Q2);
    M.compose(P.set(s.x, -s.sz * .24 + (s.lift + s.sz * .1) * k, s.z), q, k <= 0 ? S.set(0, 0, 0) : S.set(s.sz * s.sx, s.sz * s.sh, s.sz)); this.mesh.setMatrixAt(i, M); this.d = true;
  }
  update(dt) {
    for (let i = 0; i < this.mesh.count; i++) {
      const s = this.list[i]; if (!s || s.dead) continue; const o = s.t; s.t += dt; if (s.t < 0) continue; let k;
      if (s.t < .42) { const u = s.t / .16; k = u < 1 ? 1.28 * (1 - (1 - u) * (1 - u)) : 1 + .28 * Math.exp(-(u - 1) * 2.4) * Math.cos((u - 1) * 5); }
      else if (s.t < s.stay) { if (o >= .42 && s.rest) continue; k = 1; s.rest = 1; } else { k = 1 - (s.t - s.stay) / 1.6; k = k > 0 ? k * k * (3 - 2 * k) : 0; if (k <= 0) s.dead = 1; }
      this.pose(i, k);
    }
    if (this.d) { this.mesh.instanceMatrix.needsUpdate = true; this.d = false; }
  }
  clear() { this.mesh.count = 0; this.i = 0; }
}
const Q2 = new THREE.Quaternion();

// ───────────────────────────────────────── the bill
const PRICES = { wood: 799, glass: 1450, metal: 620, plaster: 380, plant: 89, electronics: 2199, paper: 12 };
const money = n => '$' + Math.round(n).toLocaleString('en-US');

// ───────────────────────────────────────── the system
const D = {
  id: 'destruction', order: 4,
  init(G) {
    this.G = G; G.destroy = this; const sc = G.scene; this.root = new THREE.Group(); this.root.name = 'destruction'; sc.add(this.root);
    this.bx = (G.arena?.hx ?? 18) + .8; this.bz = (G.arena?.hz ?? 13) + .8; this.wind = V(); this.open = false; this.holes = []; this.bill = 0; this.items = []; this.count = 0; this.later = []; this.glassList = []; this.mode = 'office';
    this.pools = {}; for (const k in KINDS) this.pools[k] = pool(this.root, k);
    // fragments of props: 3 kinds of cuts x variants, one BatchedMesh
    this.frac = { slab: [], bar: [], block: [] }; let nv = 0; const all = [];
    for (const [m, n, v] of [['slab', 9, 4], ['bar', 4, 3], ['block', 9, 4]]) for (let i = 0; i < v; i++) { const f = fracture(m, n); this.frac[m].push(f); for (const c of f) { all.push(c); nv += c.geo.attributes.position.count; } }
    const FM = this.fmax = 640, bm = new THREE.BatchedMesh(FM, nv, 0, new THREE.MeshStandardMaterial({ roughness: .72, metalness: .04 })); bm.perObjectFrustumCulled = false; bm.sortObjects = false; bm.frustumCulled = false; bm.castShadow = bm.receiveShadow = true; bm.name = 'fragments';
    for (const c of all) c.id = bm.addGeometry(c.geo); for (let i = 0; i < FM; i++) { const id = bm.addInstance(all[0].id); bm.setMatrixAt(id, M.makeScale(0, 0, 0)); bm.setVisibleAt(id, false); }
    bm.setColorAt(0, C.set(0xffffff)); this.root.add(bm); const fb = this.fb = new Bits(FM, { e: .22, f: .5 }, bm); fb.half = V(1, 1, 1); fb.kill = function (i) { this.st[i] = 0; bm.setVisibleAt(i, false); };
    this.cracks = new Cracks(this.root); this.slabs = new Slabs(this.root); this.bodies = [];
    const on = (n, f) => G.bus?.on?.(n, f); on('half', () => this.mode = 'crash'); on('phase', d => { this.mode = (d?.n ?? d) === 2 ? 'os' : 'office'; }); on('state', d => { if (d?.to === 'title') this.reset(); });
    on('impact', e => { const h = e.th; if (!h) return; this.impact({ shape: h.shape, x: h.x, z: h.z, r: h.r, r0: h.r0, angle: h.angle, len: h.len, w: h.w, yaw: h.yaw, dmg: h.dmg, breaks: !!h.breaks, color: h.o?.color, safe: h.o?.safe }); });
    on('empEnter', () => { this.mode = G.boss?.phase === 2 ? 'os' : 'office'; }); on('runStart', () => this.reset());
    // the chair (or the serpent) against furniture: boss.js asks here. Slow = bump, rolling = straight through.
    if (G.arena) { G.arena.solids ??= []; G.arena.collide = (pos, r, b) => {
      const v = b.vel || { x: 0, z: 0 }, sp = Math.hypot(v.x, v.z), a = G.arena.solids;
      for (let i = 0; i < a.length; i++) { const s = a[i]; if (s.broken || s.gone) continue; const dx = pos.x - s.x, dz = pos.z - s.z, d = Math.hypot(dx, dz), R = (s.r || .5) + r * .8; if (d >= R || d < .01) continue;
        const p = typeof s.prop === 'object' ? s.prop : this.props().find(q => q.def?.id === s.prop); if (p && !p.broken && sp > 2.3 && !(G.t - (p._cd ?? -9) < .5)) { p._cd = G.t; if (this.prop(p, { x: v.x / sp, z: v.z / sp }, clamp(sp / 7, .6, 1.6))) return { broke: true }; }
        pos.x = s.x + dx / d * R; pos.z = s.z + dz / d * R; }
      return null; }; }
    on('crash', d => { const q = d?.pos, n = d?.n; if (!q || this.mode === 'os') return; const x = q.x + (n?.x || 0) * .8, z = q.z + (n?.z || 0) * .8, sp = d.speed || 4; this.burst('chunk', { x, y: 1.1, z }, 6 + sp, { speed: 2 + sp * .3, up: 4, spread: .5, size: .7 }); this.burst('splinter', { x, y: 1.1, z }, 4 + sp * .6, { speed: 3, up: 4 }); if (sp > 6.5) { let bi = -1, bd = 3.2; this.panes().forEach((p, i) => { const e = Math.hypot(p.x - q.x, p.z - q.z); if (p.alive !== false && e < bd) { bd = e; bi = i; } }); if (bi >= 0) this.breakPane(bi, { x: q.x, y: 1.3, z: q.z }); } });
    const at = e => e?.pos || e?.obj?.position; on('hit', d => { const q = at(d?.emp || G.emp); if (q) { this.burst('paper', { x: q.x, y: 1.2, z: q.z }, 3 + (d.dmg || 10) * .18, { speed: 4, up: 5 }); if ((d.dmg || 0) > 24) this.burst('key', { x: q.x, y: 1.3, z: q.z }, 8, { speed: 5, up: 5 }); } });
    on('empDead', d => { const q = at(d?.emp); if (q) { this.burst('paper', { x: q.x, y: 1, z: q.z }, 34, { speed: 5, up: 8 }); this.burst('floppy', { x: q.x, y: 1, z: q.z }, 4, { speed: 4, up: 7 }); this.burst('coin', { x: q.x, y: 1, z: q.z }, 7, { speed: 4, up: 7 }); } });
    on('phase', d => this.away((d?.n ?? d) === 2)); on('empEnter', () => { if (G.boss?.phase !== 2) this.away(false); });
    for (const a of G._breakables || []) this.add(...a); G._breakables = null;
    this.colours();
    this.ui();
  },
  // inside the OS there's no furniture; what's left of it waits outside
  away(v) { if (!!v === !!this._aw) return; this._aw = !!v; const a = this.G.arena?.solids || []; for (const p of this.G.props || []) { if (!p.def?.breaks || !p.obj) continue; if (v && !p.broken) { p._away = 1; p.obj.visible = false; const i = a.indexOf(p.solid); if (i >= 0) a.splice(i, 1); p._in = 0; } else if (!v && p._away) { p._away = 0; if (!p.broken) p.obj.visible = true; } } for (const k in this.pools) this.pools[k].clear(); this.fb.clear(); this.cracks.clear(); this.slabs.clear(); this._sy = 0; },

  // ── loose pieces
  burst(kind, at, n = 10, o = {}) {
    const b = this.pools[kind] || this.pools.chunk, k = KINDS[kind] || KINDS.chunk, sp = o.speed ?? 5, up = o.up ?? sp * .8, d = o.dir, sprd = o.spread ?? .25; n = Math.min(n, k.max * .5 | 0);
    for (let i = 0; i < n; i++) {
      const a = rnd(6.283), r = Math.sqrt(Math.random()) * sprd, sz = rnd(...k.size) * (o.size ?? 1), f = sp * rnd(.25, 1); C.set(o.colors ? o.colors[Math.random() * o.colors.length | 0] : o.color ?? k.col); if (!k.glow) C.multiplyScalar(rnd(.78, 1.12)); else C.multiplyScalar(o.glow ?? 1.6);
      b.add(at.x + Math.cos(a) * r, Math.max(.05, (at.y ?? .3) + srnd(sprd * .5)), at.z + Math.sin(a) * r, Math.cos(a) * f + (d ? d.x * sp * rnd(.4, 1.1) : 0), up * rnd(.35, 1.15), Math.sin(a) * f + (d ? d.z * sp * rnd(.4, 1.1) : 0), sz, sz, sz, C, o.delay ? rnd(o.delay) : 0, null, 11, o.life ?? (k.glow ? rnd(1.6, 3.4) : 0));
    }
  },
  crater(x, z, r, o = {}) {
    const os = this.mode === 'os', G = this.G, tint = o.tint ?? (os ? 0x9fd8ff : 0xffffff); if (Math.abs(x) > this.bx || Math.abs(z) > this.bz) return;
    this.cracks.add(x, z, r * 1.35, o.color ?? (os ? 0x39b6ff : 0xff7a2e), o.heat ?? 1.1); if (o.slabs === 0) return;
    const n = clamp(Math.round(r * 6.5), 7, 26);
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + srnd(.16), rr = r * rnd(.74, 1.02), s = clamp(r * .36, .45, 1.15) * rnd(.65, 1.25); this.slabs.add(x + Math.sin(a) * rr, z + Math.cos(a) * rr, a, s, .1 + r * .045 * rnd(.5, 1.5), -rnd(.3, .75), rr * .018, tint); }
    if (r > 1.6) { const m = n * .6 | 0; for (let i = 0; i < m; i++) { const a = i / m * 6.283 + srnd(.3), rr = r * rnd(.34, .58); this.slabs.add(x + Math.sin(a) * rr, z + Math.cos(a) * rr, a, r * rnd(.16, .3), .03, rnd(.05, .3), 0, tint, 5); } }
    const p = { x, y: .2, z }; if (os) { this.burst('pixel', p, 10 + r * 9, { speed: 4 + r, up: 5 + r, spread: r * .8, colors: [0x2f7bff, 0x57d0ff, 0xffffff, 0x1a45ff] }); } else { this.burst('chunk', p, 5 + r * 5, { speed: 2.5 + r, up: 5 + r * .8, spread: r * .8 }); this.burst('tile', p, 2 + r * 2, { speed: 2 + r * .8, up: 4 + r, spread: r * .7 }); }
    G.fx?.spawn?.('dust', V(x, .15, z), { r, n: 6 + r * 4 | 0, color: os ? 0x3a86ff : 0xb5aa9a });
  },
  furrow(x, z, yaw, len, w, o = {}) {                                     // a torn line in the floor
    const sx = Math.sin(yaw), cz = Math.cos(yaw), n = Math.max(3, Math.round(len / .8)), os = this.mode === 'os';
    for (let i = 0; i < n; i++) { const d = (i + .5) / n * len, px = x + sx * d, pz = z + cz * d; if (Math.abs(px) > this.bx || Math.abs(pz) > this.bz) break; for (const s of [-1, 1]) this.slabs.add(px + cz * s * w * .5, pz - sx * s * w * .5, yaw + s * 1.57, clamp(w * .42, .4, .95) * rnd(.7, 1.2), .12 * rnd(.5, 1.6), -rnd(.3, .7), i * (o.step ?? .014), os ? 0x9fd8ff : 0xffffff); if (i % 2 === 0) this.cracks.add(px, pz, w * .95, os ? 0x39b6ff : o.color ?? 0xff7a2e, o.heat ?? .62); if (i % 2) this.burst(os ? 'pixel' : 'chunk', { x: px, y: .2, z: pz }, 4, { speed: 3, up: 5, spread: w * .4 }); }
  },

  // ── a boss hit
  impact(o) {
    const G = this.G, x = o.x ?? o.at?.x ?? 0, z = o.z ?? o.at?.z ?? 0, shape = o.shape || 'circle', r = o.r ?? 2, pw = o.power ?? clamp((o.dmg ?? 24) / 28, .4, 2.2), yaw = o.yaw ?? 0, br = o.breaks !== false; this.count++;
    const len = o.len ?? r, w = o.w ?? 1.6, inside = (px, pz, pad) => {
      const dx = px - x, dz = pz - z, d = Math.hypot(dx, dz); if (shape === 'line') { const a = dx * Math.sin(yaw) + dz * Math.cos(yaw), b = Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)); return a > -pad && a < len + pad && b < w / 2 + pad; }
      if (shape === 'arc') { let a = Math.atan2(dx, dz) - yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); return d < r + pad && Math.abs(a) < (o.angle ?? 2) / 2 + pad / Math.max(.5, d); }
      if (shape === 'ring') return d < r + pad && d > (o.r0 ?? 0) - pad; return d < r + pad;
    };
    if (br) {
      if (shape === 'line') this.furrow(x, z, yaw, len, w, o); else if (shape === 'arc') { const n = clamp(Math.round(r * (o.angle ?? 2) * .5), 3, 9); for (let i = 0; i < n; i++) { const a = yaw + ((i + .5) / n - .5) * (o.angle ?? 2), d = r * rnd(.62, .92); this.cracks.add(x + Math.sin(a) * d, z + Math.cos(a) * d, rnd(.7, 1.3), o.color, .8); this.slabs.add(x + Math.sin(a) * d, z + Math.cos(a) * d, a, rnd(.4, .8), .1, -rnd(.25, .6), i * .012, this.mode === 'os' ? 0x9fd8ff : 0xffffff); } this.burst(this.mode === 'os' ? 'pixel' : 'chunk', { x: x + Math.sin(yaw) * r * .8, y: .2, z: z + Math.cos(yaw) * r * .8 }, 8 * pw, { speed: 4, up: 5, spread: r * .4, dir: { x: Math.sin(yaw), z: Math.cos(yaw) } }); }
      else if (shape === 'ring') { const rr = ((o.r0 ?? r * .6) + r) / 2, n = clamp(Math.round(rr * 2.2), 6, 22); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + srnd(.1); this.slabs.add(x + Math.sin(a) * rr, z + Math.cos(a) * rr, a, rnd(.45, .9), .12, -rnd(.3, .6), rnd(.05), this.mode === 'os' ? 0x9fd8ff : 0xffffff); if (i % 3 === 0) this.cracks.add(x + Math.sin(a) * rr, z + Math.cos(a) * rr, rnd(.9, 1.5), o.color, .8); } }
      else if (shape === 'field') { for (let i = 0; i < 9; i++) { const px = srnd(this.bx - 2), pz = srnd(this.bz - 2); if ((o.safe || []).some?.(q => Math.hypot(q.x - px, q.z - pz) < (q.r ?? 2) + 1.5)) continue; this.later.push({ t: rnd(.14), f: () => { this.crater(px, pz, rnd(1.2, 2.3), o); return true; } }); } }
      else this.crater(x, z, clamp(r, .6, 6), o);
    }
    if (shape === 'field') { for (const k in this.pools) this.pools[k].push(x, z, 30, 1.6, 6); this.fb.push(x, z, 30, 1.2, 5); return; }
    const rr = shape === 'line' ? len * .5 : r, mx = shape === 'line' ? x + Math.sin(yaw) * rr : x, mz = shape === 'line' ? z + Math.cos(yaw) * rr : z;
    for (const k in this.pools) this.pools[k].push(mx, mz, rr + 1, 3.2 * pw, 5.5 * pw); this.fb.push(mx, mz, rr + 1, 2.4 * pw, 4 * pw);
    if (br && r > 2.2 && !(G.t - (this._ds ?? -9) < 1)) { this._ds = G.t; G.sfx?.('debris', { pos: V(mx, .3, mz), vol: .45, delay: .1 }); }
    if (!br && pw < .5) return;
    for (const p of this.props()) { if (p.broken || p._away || !p.def?.breaks) continue; const pad = (p.r ?? .8) * .85; if (inside(p.x, p.z, pad)) { const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz) || 1; this.prop(p, shape === 'line' || shape === 'arc' ? { x: Math.sin(yaw) * .7 + dx / d * .5, z: Math.cos(yaw) * .7 + dz / d * .5 } : { x: dx / d, z: dz / d }, pw); } }
    this.shakeGlass(mx, mz, rr, pw); if (pw > .85 && r > 2) this.ceiling(mx, mz, pw);
  },

  // ── props
  add(def, obj, x, z, r, solid = true) { const G = this.G; obj.position.x = x; obj.position.z = z; if (!obj.parent) this.root.add(obj); const p = { def, obj, x, z, r, solid: solid ? { x, z, r: solid === true ? r : solid } : null, broken: false }; (G.props ??= []).push(p); this._pl = null; return p; },
  syncSolids() { const a = this.G.arena; if (!a) return; a.solids ??= []; for (const p of this.props()) if (p.solid && !p.broken && !p._away && !p._in) { p._in = 1; const s = p.solid; s.prop = p; s.r ??= p.r; if (!a.solids.includes(s)) a.solids.push(s); } },
  props() { const G = this.G; if (!this._pl || this._pn !== (G.props?.length ?? 0) || G.t - (this._pt ?? -9) > 2) { this._pn = G.props?.length ?? 0; this._pt = G.t; this._pl = (Array.isArray(G.props) ? G.props : G.props ? Object.values(G.props) : []).filter(p => p && (p.obj || p.object || p.group)); for (const p of this._pl) { p.obj ??= p.object || p.group; if (p.x === undefined) { p.obj.updateWorldMatrix(true, true); const b = new THREE.Box3().setFromObject(p.obj), c = b.getCenter(V()), s = b.getSize(V()); p.x = c.x; p.z = c.z; p.r = Math.max(.3, Math.max(s.x, s.z) * .45); } } } return this._pl; },
  prop(p, dir = { x: 0, z: 0 }, pw = 1) {
    if (p.broken || p._away) return false; const G = this.G, def = p.def || p, br = def.breaks === true ? {} : def.breaks; if (!br || def.solidForever) return false; p.hp = (p.hp ?? br?.hp ?? 1) - 1;
    if (p.hp > 0) { this.jolt(p, dir); G.sfx?.('thud', { pos: V(p.x, 1, p.z) }); return false; }
    p.broken = true; const kind = br?.kind || 'wood', c = V(p.x, .8, p.z); let block = false; try { block = def.onBreak?.(G, dir, p) === true; } catch (e) { console.warn('onBreak', def.id, e); }
    if (!block) this.shatterObject(p.obj, dir, pw, kind); this.unsolid(p);
    const t = { wood: [['splinter', 22], ['paper', 26]], glass: [['shard', 46], ['metal', 5]], metal: [['metal', 16], ['paper', 6]], plaster: [['chunk', 26], ['foam', 6]], plant: [['splinter', 6], ['chunk', 12]], electronics: [['key', 26], ['metal', 12], ['shard', 12], ['floppy', 7]], paper: [['paper', 70], ['floppy', 5]] }[kind] || [];
    for (const [k, n] of t) this.burst(k, c, n * (this.G.low ? .5 : 1), { speed: 3.4 + pw * 2, up: 6 + pw * 2, dir, spread: p.r ?? .6 }); if (br?.burst) for (const [k, n, oo] of br.burst) this.burst(k, c, n, { speed: 4, up: 7, dir, spread: p.r ?? .6, ...oo });
    try { if (br?.spill) G.floormem?.coffee?.(p.x, p.z, br.spill); else G.floormem?.dust?.(p.x, p.z, (p.r ?? 1) * 1.7, .7); } catch { }
    G.fx?.spawn?.('dust', c, { r: p.r ?? 1, n: 8 }); if (kind === 'electronics') { G.fx?.spawn?.('sparks', c, { n: 30, dir }); this.zap(c); } G.sfx?.(br?.sfx || 'break_' + kind, { pos: c, vol: .9 }); if (kind !== 'paper' && kind !== 'plant') G.sfx?.('debris', { pos: c, vol: .5, delay: .12 }); G.shake?.(.16 + pw * .08, .2);
    this.charge(br?.label ?? def.name ?? def.id ?? 'Office furniture', br?.price ?? PRICES[kind] ?? 400, c); G.bus?.emit?.('break', { prop: p, id: def.id, kind, label: br?.label ?? def.name ?? def.id, price: br?.price ?? PRICES[kind] }); return true;
  },
  unsolid(p) { const a = this.G.arena; for (const k of ['solids', 'solid', 'obstacles']) if (Array.isArray(a?.[k])) for (let i = a[k].length - 1; i >= 0; i--) { const s = a[k][i]; if (s === p.solid || s.prop === p || s === p || (p.def?.solid && s.x === p.x && s.z === p.z)) { (this.gone ??= []).push([a[k], s]); s.broken = true; a[k].splice(i, 1); } } },
  jolt(p, d) { const o = p.obj, r0 = o.rotation.clone(); let t = 0; this.later.push({ f: dt => { t += dt; const k = Math.exp(-t * 7) * Math.sin(t * 38) * .06; o.rotation.set(r0.x + d.z * k, r0.y, r0.z - d.x * k); if (t > .8) { o.rotation.copy(r0); return true; } } }); },
  // the colour of every piece that can break is read while the game loads: at the blow that would make the game wait for the graphics chip, once per texture
  colours() { if (typeof document === 'undefined' || this.G.headless) return; const t0 = performance.now(); try { for (const p of this.G.props || []) if (p.def?.breaks) p.obj?.traverse(m => { if (m.isMesh && m.material && !m.userData.parts && !m.userData.noFrag) this.colorOf(m); }); } catch (e) { console.warn('colours', e); } (this.G.boot ||= {}).colours = Math.round(performance.now() - t0); },
  colorOf(m) { let mt = Array.isArray(m.material) ? m.material[0] : m.material; const c = new THREE.Color(0xffffff); if (mt?.color) c.copy(mt.color); const im = mt?.map?.image; if (im && (im.width ?? 0) > 0) { let a = this._avg?.get(im); if (!a) { try { const cv = this._cv ??= Object.assign(document.createElement('canvas'), { width: 4, height: 4 }), x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, 4, 4); const d = x.getImageData(0, 0, 4, 4).data; let r = 0, g = 0, b = 0; for (let i = 0; i < 64; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; } a = new THREE.Color().setRGB(r / 4080, g / 4080, b / 4080, THREE.SRGBColorSpace); } catch { a = new THREE.Color(.5, .4, .3); } (this._avg ??= new Map()).set(im, a); } c.multiply(a); } if (mt?.emissive && mt.emissiveIntensity > .2) c.lerp(mt.emissive, .25); return c; },
  shatterObject(obj, dir = { x: 0, z: 0 }, pw = 1, kind) {
    obj.updateWorldMatrix(true, true); const parts = []; let boxes = null; obj.traverse(m => { if (m.userData.parts) { (boxes ??= []).push([m, m.userData.parts]); return; } if (m.userData.noFrag || !m.isMesh || !m.visible || !m.geometry) return; if (m.isInstancedMesh) { for (let i = 0; i < Math.min(m.count, 40); i++) { m.getMatrixAt(i, M2); parts.push([m, M2.clone().premultiply(m.matrixWorld)]); } } else parts.push([m, m.matrixWorld.clone()]); });
    const box = new THREE.Box3().setFromObject(obj), cc = box.getCenter(V()), vol = []; for (const [m, mw] of parts) { const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); const sz = g.boundingBox.getSize(V()), sc = V().setFromMatrixScale(mw), d = sz.multiply(sc); vol.push({ m, mw, d, v: d.x * d.y + d.y * d.z + d.x * d.z }); } vol.sort((a, b) => b.v - a.v);
    let budget = 150; if (boxes) for (const [m, ps] of boxes) for (const b of ps) { if (budget <= 0) break; const mw = b.m.clone().premultiply(m.matrixWorld); if (b.glass) { this.burst('shard', V().setFromMatrixPosition(mw), clamp((b.d.x * b.d.y + b.d.y * b.d.z + b.d.x * b.d.z) * 12, 8, 46), { speed: 4, up: 5, dir, spread: Math.max(b.d.x, b.d.z) * .5, color: b.color }); continue; } budget -= this.fragment({ d: b.d, mw, col: b.color, c0: V().setFromMatrixPosition(mw) }, dir, pw, cc); }
    for (const q of vol) { if (budget <= 0) break; if (q.m.userData.glass || q.m.material?.transparent && q.m.material.opacity < .75) { const w = V().setFromMatrixPosition(q.mw); this.burst('shard', w, clamp(q.v * 12, 6, 40), { speed: 4, up: 5, dir, spread: Math.max(q.d.x, q.d.z) * .5 }); continue; } budget -= this.fragment(q, dir, pw, cc); }
    obj.visible = false;
  },
  fragment({ m, mw, d, col: col0, c0 }, dir, pw, cc) {
    c0 ??= m.geometry.boundingBox.getCenter(V()).applyMatrix4(mw); const ax = [V(1, 0, 0), V(0, 1, 0), V(0, 0, 1)].map(v => v.transformDirection(mw)), dm = [Math.abs(d.x), Math.abs(d.y), Math.abs(d.z)].map(v => Math.max(v, .012)), o = [0, 1, 2].sort((a, b) => dm[b] - dm[a]);
    const L = dm[o[0]], Md = dm[o[1]], T = dm[o[2]], mode = L > Md * 3.2 ? 'bar' : T < Md * .35 ? 'slab' : 'block', X = ax[o[0]], Zz = ax[o[1]].clone(), Y = Zz.clone().cross(X).normalize(); Zz.copy(X).cross(Y); M2.makeBasis(X, Y, Zz); const q = new THREE.Quaternion().setFromRotationMatrix(M2), col = col0 ? new THREE.Color(col0) : this.colorOf(m);
    const V0 = this.frac[mode], set = L < .22 ? null : V0[Math.random() * V0.length | 0], fb = this.fb; if (!set) { this.pools.chunk.add(c0.x, c0.y, c0.z, srnd(3) + dir.x * 4, rnd(2, 6), srnd(3) + dir.z * 4, L, L, L, col); return 1; }
    for (const f of set) {
      const p = V(f.c.x * L, f.c.y * T, f.c.z * Md).applyQuaternion(q).add(c0), out = p.clone().sub(cc), l = out.length() || 1, sp = (2.2 + pw * 1.6) * rnd(.5, 1.2);
      const i = fb.head; fb.mesh.setGeometryIdAt(i, f.id); fb.mesh.setVisibleAt(i, true); fb.half.copy(f.h); C.copy(col).multiplyScalar(rnd(.86, 1.06));
      fb.add(p.x, Math.max(p.y, .02), p.z, out.x / l * sp + dir.x * (3 + pw * 2.4) * rnd(.5, 1.2), (1.5 + out.y / l * 2 + pw * 2.6) * rnd(.6, 1.3), out.z / l * sp + dir.z * (3 + pw * 2.4) * rnd(.5, 1.2), L, T, Md, C, 0, q, 5);
    } return set.length;
  },
  zap(c) { this.G.fx?.light?.(c, { color: 0x9fd0ff, power: 60, life: .6, flicker: true }); },

  // ── glass
  glass(mesh) { mesh.geometry.computeBoundingBox(); this.glassList.push({ mesh, hp: 2 }); return mesh; },
  panes() { return this.G.room?.office?.panes || []; },
  isOpen(x, y, z) { for (const h of this.holes) if (Math.abs(h.x - x) < h.ax && Math.abs(h.z - z) < h.az && y > h.y0 && y < h.y1) return true; return false; },
  shakeGlass(x, z, r, pw) {
    const P_ = this.panes(); for (let i = 0; i < P_.length; i++) { const p = P_[i]; if (p.alive === false) continue; const d = Math.hypot(p.x - x, p.z - z) - r; if (d < 1.1 + pw * .7) this.breakPane(i, { x, y: 1.2, z }); }
    for (const g of this.glassList) { if (g.broken) continue; g.mesh.getWorldPosition(P); if (Math.hypot(P.x - x, P.z - z) - r < 1.2 + pw * .6 && --g.hp <= 0) { g.broken = true; const b = g.mesh.geometry.boundingBox.getSize(V()); this.shardWall(P.clone(), g.mesh.getWorldQuaternion(new THREE.Quaternion()), b.x, b.y, { x, y: 1, z }); g.mesh.visible = false; } }
  },
  breakPane(i, from = { x: 0, y: 1.5, z: 0 }) {
    const p = this.panes()[i], G = this.G; if (!p || p.alive === false) return false; try { G.room.office.breakPane?.(i); } catch (e) { console.warn(e); } p.alive = false; const w = p.w ?? 3, h = p.h ?? 8, cy = p.y ?? h / 2;
    this.shardWall(V(p.x, cy, p.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, p.yaw ?? 0, 0)), w, h, from); this.holes.push({ i, x: p.x, z: p.z, ax: Math.abs(Math.cos(p.yaw ?? 0)) * w / 2 + 1.2, az: Math.abs(Math.sin(p.yaw ?? 0)) * w / 2 + 1.2, y0: cy - h / 2, y1: cy + h / 2 }); this.open = true;
    const l = Math.hypot(p.x, p.z) || 1; this.gust = { x: p.x / l, z: p.z / l, t: 3.2 }; for (let k = 0; k < 3; k++) this.burst('paper', { x: p.x * .7, y: 1 + k, z: p.z * .7 }, 14, { speed: 4, up: 4, dir: { x: p.x / l, z: p.z / l }, spread: 2.5 });
    this.charge('Panoramic window', 18400, V(p.x, 3, p.z)); G.shake?.(.35, .35); G.sfx?.('break_glass', { pos: V(p.x, 2, p.z), vol: 1 }); G.bus?.emit?.('break', { prop: p, id: 'window', kind: 'glass', price: 18400 }); return true;
  },
  shardWall(c, q, w, h, from) {                                          // stays up for a blink, then rains down from the point of the hit
    const n = clamp(w * h * 5.5 | 0, 24, 190), b = this.pools.shard, X = V(1, 0, 0).applyQuaternion(q), N = V(0, 0, 1).applyQuaternion(q), dx = from.x - c.x, dz = from.z - c.z, sg = N.x * dx + N.z * dz > 0 ? -1 : 1, fu = clamp(X.x * dx + X.z * dz, -w / 2, w / 2), fv = clamp((from.y ?? 1.2) - c.y, -h / 2, h / 2), nx = Math.max(2, Math.round(Math.sqrt(n * w / h))), ny = Math.ceil(n / nx), qq = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2).premultiply(q); C.set(0xe6fdff);
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const u = ((i + .5 + srnd(.3)) / nx - .5) * w, v = ((j + .5 + srnd(.3)) / ny - .5) * h, d = Math.hypot(u - fu, v - fv), s = Math.max(w / nx, h / ny) * rnd(1, 1.7), f = 5.5 / (1 + d * .8), out = sg * f * rnd(.4, 1.1) + srnd(.7); Q2.setFromAxisAngle(N, rnd(6.3)).multiply(qq);
      b.add(c.x + X.x * u, c.y + v, c.z + X.z * u, N.x * out + X.x * (u - fu) * .6, rnd(-.6, 1.6) / (1 + d * .5), N.z * out + X.z * (u - fu) * .6, s * rnd(.55, 1.25), 1, s * rnd(.5, 1.2), C, .02 + d * .055 + rnd(.05), Q2, 5);
    }
    this.cracks && (this.G.fx?.spawn?.('glass', c, { w, h }));
  },
  ceiling(x, z, pw) { const h = (this.G.arena?.h ?? 9) - .2; if (this.mode !== 'office') return; const n = 1 + pw * 2 | 0; for (let i = 0; i < n; i++) { const a = rnd(6.3), r = rnd(1.5, 6), px = clamp(x + Math.cos(a) * r, -this.bx + 1, this.bx - 1), pz = clamp(z + Math.sin(a) * r, -this.bz + 1, this.bz - 1); this.pools.foam.add(px, h, pz, srnd(.5), 0, srnd(.5), 1, 1, 1, C.set(0xf4f0e4), rnd(.05, .5), null, 3, 14); this.burst('chunk', { x: px, y: h, z: pz }, 3, { speed: .8, up: 0, size: .35, life: 6, spread: .5 }); this.G.fx?.spawn?.('dust', V(px, h - .2, pz), { r: .5, n: 3 }); } },
  everything(o = {}) { const x = o.x ?? 0, z = o.z ?? 0, sp = o.speed ?? 14; for (const p of this.props()) if (!p.broken) { const d = Math.hypot(p.x - x, p.z - z) || 1; this.later.push({ t: d / sp, f: () => { this.quiet = true; this.prop(p, { x: (p.x - x) / d, z: (p.z - z) / d }, 1.8); this.quiet = false; return true; } }); } this.panes().forEach((p, i) => { if (p.alive !== false) { const d = Math.hypot(p.x - x, p.z - z); this.later.push({ t: d / sp, f: () => { this.breakPane(i, { x, y: 1.5, z }); return true; } }); } }); },

  // ── the bill: everything goes on the company card
  charge(label, price, at) { this.bill += price; this.items.push([label, price]); const G = this.G; if (G.run) G.run.bill = this.bill; if (G.save) { G.save.bill = (G.save.bill || 0) + price; } G.bus?.emit?.('bill', { label, price, total: this.bill, at }); if (!this.el || this.quiet) return; if (!this.inHud) { const h = document.getElementById('hud'); if (h) { this.inHud = true; h.append(this.el); } }      // under the call window, in the display's own scale: bottom left sits the helper
    const e = document.createElement('div'); e.innerHTML = `<span>${label}</span><b>−${money(price)}</b>`; this.list.append(e); while (this.list.children.length > 3) this.list.firstChild.remove(); setTimeout(() => e.classList.add('x'), 2300); setTimeout(() => e.remove(), 2800); this.sum.textContent = money(this.bill); this.el.classList.add('on'); clearTimeout(this._h); this._h = setTimeout(() => this.el.classList.remove('on'), 3000); },
  ui() {
    const host = document.getElementById('ui'); if (!host || this.G.headless) return; const st = document.createElement('style');
    st.textContent = `#bill{position:absolute;right:40px;top:496px;width:300px;font:500 17px/1.45 "Segoe UI",system-ui,-apple-system,Arial,sans-serif;color:#efece2;opacity:0;transform:translateY(8px);transition:.25s;text-shadow:0 0 2px #000,0 0 4px #000,0 1px 7px #000}#bill.on{opacity:.96;transform:none}#bill>div>div{display:flex;justify-content:space-between;animation:billin .22s cubic-bezier(.2,1.5,.4,1);transition:opacity .4s}#bill .x{opacity:0}#bill b{font-variant-numeric:tabular-nums;color:#ff9d7a;font-weight:600}#bill p{margin:5px 0 0;padding-top:5px;border-top:1px solid #efece255;display:flex;justify-content:space-between;font-size:15px;letter-spacing:.02em}@keyframes billin{from{opacity:0;transform:translateX(26px)}}`;
    document.head.append(st); const e = this.el = document.createElement('div'); e.id = 'bill'; e.innerHTML = '<div></div><p><span>Property damage</span><b>$0</b></p>'; host.append(e); this.list = e.firstChild; this.sum = e.querySelector('p b');
  },

  reset() { for (const k in this.pools) this.pools[k].clear(); this.fb.clear(); this.cracks.clear(); this.slabs.clear(); this.holes = []; this.open = false; this.bill = 0; this.items = []; this.later = []; for (const p of this._pl || []) if (p.broken) { p.broken = false; p.hp = undefined; p.obj.visible = true; p._in = 0; } for (const [a, s] of this.gone || []) { s.broken = false; if (!a.includes(s)) a.push(s); } this.gone = []; for (const g of this.glassList) { g.broken = false; g.hp = 2; g.mesh.visible = true; } try { this.G.room?.office?.resetPanes?.(); } catch { } this.mode = 'office'; },

  update(G, dt) {
    if (!dt) return; const st = Math.min(dt, .04); if ((this._sy = (this._sy || 0) - dt) <= 0) { this._sy = 1; this.syncSolids(); } this.wind.set(0, 0, 0); if (this.gust) { this.gust.t -= dt; const k = Math.max(0, this.gust.t) * 5; this.wind.set(this.gust.x * k, 0, this.gust.z * k); if (this.gust.t <= 0) this.gust = null; }
    for (let i = this.later.length - 1; i >= 0; i--) { const l = this.later[i]; if (l.t > 0) { l.t -= dt; continue; } if (l.f(dt)) this.later.splice(i, 1); }
    // the chair ploughs through what lies around; employees kick paper up
    const b = G.boss, bp = b?.pos || b?.obj?.position; if (bp) { const lx = this._lx ?? bp.x, lz = this._lz ?? bp.z, vx = (bp.x - lx) / dt, vz = (bp.z - lz) / dt, sp = Math.hypot(vx, vz); this._lx = bp.x; this._lz = bp.z; if (sp > 1.2 && sp < 60) { const pw = Math.min(5, sp * .5); for (const k in this.pools) this.pools[k].push(bp.x, bp.z, 1.35, pw, pw * .5, vx * .25, vz * .25, 1); this.fb.push(bp.x, bp.z, 1.35, pw * .8, pw * .3, vx * .3, vz * .3, 1); } }
    const e = G.emp, ep = e?.pos || e?.obj?.position; if (ep) { const vx = (ep.x - (this._ex ?? ep.x)) / dt, vz = (ep.z - (this._ez ?? ep.z)) / dt, sp = Math.hypot(vx, vz); this._ex = ep.x; this._ez = ep.z; if (sp > 3 && sp < 40) { this.pools.paper.push(ep.x, ep.z, .8, 1.6, 1.6, vx * .16, vz * .16); this.pools.key.push(ep.x, ep.z, .5, 1.5, 1); } }
    for (const k in this.pools) this.pools[k].step(st, this); this.fb.step(st, this); this.cracks.update(st); this.slabs.update(st);
  },
  stats() { const o = {}; for (const k in this.pools) o[k] = [this.pools[k].high, this.pools[k].awake]; o.frag = [this.fb.high, this.fb.awake]; return o; },
};
export default D;
