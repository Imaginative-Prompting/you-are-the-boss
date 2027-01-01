// What DEFRAG looks like (s42): 864 bevelled steel blocks in ONE instanced mesh, the reading head (a gantry as wide as the hall),
// the light over the free cluster, pixel debris and the progress dialog. Everything is built once and reused. No lights, no logic here.
import * as THREE from 'three';

const CX = 12, CZ = 8, S = 3, PER = S * S, NC = CX * CZ, N = NC * PER, H = 1.2, REST = .045, DEB = 420;
const col = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const DATA = ['#0a2ad0', '#0d47ff', '#0a2ad0', '#0b1c8c', '#0fa3b8', '#0a2ad0', '#1266ff', '#0b1c8c'].map(col);
const READ = col('#ff2b2b'), WRITE = col('#7fd4ff'), NOW = col('#ff2d55'), OPT = col('#1040ff'), OPT2 = col('#0c2fd8'), FREE = col('#16ff84'), FIXED = col('#59647a'), DARK = col('#050a26');
const lerp = (a, b, k) => a + (b - a) * k, sat = v => (v < 0 ? 0 : v > 1 ? 1 : v), out3 = k => 1 - (1 - k) ** 3, smooth = k => k * k * (3 - 2 * k);

// a block with chamfered edges, 44 triangles
function chamfer(w, h, d, c) {
  const X = w / 2, Y = h / 2, Z = d / 2, p = [], n = [], u = [];
  const tri = (a, b, e) => { const ax = b[0] - a[0], ay = b[1] - a[1], az = b[2] - a[2], bx = e[0] - a[0], by = e[1] - a[1], bz = e[2] - a[2]; let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const mx = (a[0] + b[0] + e[0]) / 3, my = (a[1] + b[1] + e[1]) / 3, mz = (a[2] + b[2] + e[2]) / 3; if (nx * mx + ny * my + nz * mz < 0) { nx = -nx; ny = -ny; nz = -nz; [b, e] = [e, b]; } for (const v of [a, b, e]) { p.push(...v); n.push(nx, ny, nz); u.push(v[0] / w + .5, v[2] / d + .5); } };
  const quad = (a, b, e, f) => { tri(a, b, e); tri(a, e, f); };
  const x = X - c, y = Y - c, z = Z - c;
  for (const s of [-1, 1]) { quad([s * X, -y, -z], [s * X, y, -z], [s * X, y, z], [s * X, -y, z]); quad([-x, s * Y, -z], [x, s * Y, -z], [x, s * Y, z], [-x, s * Y, z]); quad([-x, -y, s * Z], [x, -y, s * Z], [x, y, s * Z], [-x, y, s * Z]); }
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    quad([a * X, b * y, -z], [a * X, b * y, z], [a * x, b * Y, z], [a * x, b * Y, -z]);
    quad([-x, a * Y, b * z], [x, a * Y, b * z], [x, a * y, b * Z], [-x, a * y, b * Z]);
    quad([a * X, -y, b * z], [a * X, y, b * z], [a * x, y, b * Z], [a * x, -y, b * Z]);
    for (const e of [-1, 1]) tri([a * X, b * y, e * z], [a * x, b * Y, e * z], [a * x, b * y, e * Z]);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); return g;
}

class View {
  constructor(G) {
    this.G = G; this.t = 0; this.on = false; this.uT = { value: 0 };
    const hx = this.hx = G.arena.hx, hz = this.hz = G.arena.hz; this.SW = 2 * hx / CX; this.SD = 2 * hz / CZ; const px = this.px = this.SW / S, pz = this.pz = this.SD / S;
    const g = this.group = new THREE.Group(); g.name = 'defrag'; g.visible = false;
    const f = n => new Float32Array(n);
    this.hxs = f(N); this.hzs = f(N); this.y = f(N); this.v = f(N); this.ty = f(N); this.c = f(N * 3); this.tc = f(N * 3); this.gl = f(N); this.tg = f(N); this.kind = f(N); this.mark = f(N).fill(-1); this.mlen = f(N).fill(1);
    this.mode = new Uint8Array(N); this.t0 = f(N); this.t1 = f(N); this.x0 = f(N); this.z0 = f(N); this.x1 = f(N); this.z1 = f(N); this.y1 = f(N); this.ap = f(N); this.sp = f(N); this.rnd = f(N); this.pop = f(N).fill(1e9); this.fix = new Uint8Array(N); this.sh = f(N); this.free = new Uint8Array(NC);
    // blocks
    const geo = chamfer(px * .955, H, pz * .955, .07);
    this.aS = new THREE.InstancedBufferAttribute(f(N * 4), 4).setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aS', this.aS);
    const mat = this.mat = new THREE.MeshStandardMaterial({ metalness: .42, roughness: .3, envMapIntensity: 1.1 });
    mat.onBeforeCompile = s => {
      s.uniforms.uT = this.uT;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aS; varying vec4 vS; varying vec3 vLp; varying vec3 vLn; varying vec2 vLu;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=aS; vLp=position; vLn=normal; vLu=uv;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uT; varying vec4 vS; varying vec3 vLp; varying vec3 vLn; varying vec2 vLu; vec3 dfE;')
        .replace('#include <color_fragment>', `#include <color_fragment>
        { float glow=vS.x, kd=floor(vS.y+.001), pr=fract(vS.y+.001); vec2 cu=(vS.zw+vLu)/3.; vec2 q=abs(cu-.5)*2.; float sq=max(q.x,q.y); float top=step(.85,vLn.y);
          vec3 base=diffuseColor.rgb; float pat=.0;
          vec2 e=abs(vLu-.5)*2.; float rim=smoothstep(.80,.93,max(e.x,e.y));                       // every block has a lit edge
          if(kd>1.5&&kd<2.5){ float target=1.-pr; float ringA=(1.-smoothstep(0.,.09,abs(sq-target))); float brd=smoothstep(.86,.95,sq); float m=step(.5,fract((cu.x+cu.y)*4.5-uT*1.6)); pat=max(max(ringA*1.3,brd*(.45+.55*m)),pr*pr*.55*step(sq,1.-pr*.0)); pat*=top; pat+= (1.-top)*.5; }
          else if(kd>.5&&kd<1.5){ pat=top*(.35+.65*step(.5,fract(cu.y*4.-uT*2.5)))+(1.-top)*(.35+.65*(1.-smoothstep(-.6,.6,vLp.y))); }
          else if(kd>2.5&&kd<3.5){ pat=top*(.55+.45*smoothstep(.5,1.,sq)); }
          else { pat=top*(rim*.75+.12)+(1.-top)*.55*(1.-smoothstep(-.6,.1,vLp.y)); }
          diffuseColor.rgb=base*(kd>1.5&&kd<2.5?.35:1.);
          vec2 bv=vLu; float hl=top*(step(bv.x,.07)+step(bv.y,.07))*.5, dk=top*(step(.93,bv.x)+step(.93,bv.y))*.5; diffuseColor.rgb=diffuseColor.rgb*(1.-.55*clamp(dk,0.,1.))+vec3(.16,.2,.3)*clamp(hl,0.,1.);
          dfE=base*glow*pat; }`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=dfE;');
    };
    mat.customProgramCacheKey = () => 'defrag1';
    const m = this.mesh = new THREE.InstancedMesh(geo, mat, N); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor = new THREE.InstancedBufferAttribute(f(N * 3), 3).setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; g.add(m);
    let n = 0; for (let j = 0; j < CZ; j++) for (let i = 0; i < CX; i++) for (let b = 0; b < S; b++) for (let a = 0; a < S; a++, n++) { this.hxs[n] = -hx + px * (i * S + a + .5); this.hzs[n] = -hz + pz * (j * S + b + .5); this.aS.array[n * 4 + 2] = a; this.aS.array[n * 4 + 3] = b; this.rnd[n] = ((n * 7919) % 997) / 997; }
    this.lift(m.instanceMatrix.array);
    // debris: pixels
    this.deb = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ toneMapped: true }), DEB); this.deb.frustumCulled = false; this.deb.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.deb.instanceColor = new THREE.InstancedBufferAttribute(f(DEB * 3), 3).setUsage(THREE.DynamicDrawUsage); this.deb.instanceMatrix.array.fill(0); g.add(this.deb);
    this.dp = f(DEB * 3); this.dv = f(DEB * 3); this.dl = f(DEB); this.ds = f(DEB); this.di = 0;
    // the reading head: a gantry over the full width with a curtain of light
    const hd = this.head = new THREE.Group(); hd.visible = false; g.add(hd);
    const steel = new THREE.MeshStandardMaterial({ color: 0xb9c4d8, metalness: .95, roughness: .22 }), hot = this.hot = new THREE.MeshBasicMaterial({ color: new THREE.Color(.5, 1.3, 2.4) });
    const box = new THREE.BoxGeometry(1, 1, 1), mk = (sx, sy, sz, x, y, z, mt) => { const o = new THREE.Mesh(box, mt); o.scale.set(sx, sy, sz); o.position.set(x, y, z); return o; };
    this.beam = mk(1, .5, .7, 0, 6.6, 0, steel); this.strip = mk(1, .09, .16, 0, 6.3, 0, hot); this.trolley = new THREE.Group(); this.trolley.add(mk(1.9, .9, 1.5, 0, 6.5, 0, steel), mk(1.3, .16, .9, 0, 5.98, 0, hot));
    this.curU = { uT: this.uT, uC: { value: new THREE.Color(.25, .75, 1.5) }, uA: { value: 0 } };
    this.curtain = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: this.curU,
      vertexShader: 'varying vec2 vU; void main(){vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec2 vU; uniform float uT,uA; uniform vec3 uC; void main(){ float l=.35+.65*step(.55,fract(vU.x*68.)); float s=.6+.4*sin(vU.y*60.-uT*30.); float a=pow(clamp(vU.y,0.,1.),2.2)*.35+(1.-smoothstep(0.,.06,vU.y))*.9; gl_FragColor=vec4(uC*a*l*s*uA,1.); }' }));
    this.curtain.position.y = 3.15; hd.add(this.beam, this.strip, this.trolley, this.curtain);
    // light standing on the free cluster of every row
    this.shaft = new THREE.InstancedMesh(new THREE.CylinderGeometry(Math.SQRT1_2, Math.SQRT1_2, 1, 4, 1, true).rotateY(Math.PI / 4), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: this.uT },
      vertexShader: 'varying vec2 vU; varying float vA; void main(){vU=uv; vA=instanceColor.r; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}'.replace('instanceColor.r', 'instanceColor.r'),
      fragmentShader: 'varying vec2 vU; varying float vA; uniform float uT; void main(){ float a=pow(clamp(1.-vU.y,0.,1.),1.8)*.55*vA; a*=.8+.2*sin(vU.y*26.-uT*9.); gl_FragColor=vec4(vec3(.08,1.,.5)*a,1.); }' }), 12); this.shaft.frustumCulled = false; this.shaft.instanceColor = new THREE.InstancedBufferAttribute(f(36), 3); this.shaft.instanceMatrix.array.fill(0); g.add(this.shaft); this.sh = Array.from({ length: 12 }, () => ({ x: 0, z: 0, a: 0, ta: 0, off: 0 }));
    // the dialog
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 420; this.g2 = cv.getContext('2d'); this.tex = new THREE.CanvasTexture(cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
    this.dlg = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 3.36), new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, side: THREE.DoubleSide, color: 0xd8dce6 })); this.dlg.visible = false; g.add(this.dlg); this.dlgS = { p: -1, s: '', h: false };
    this.O = new THREE.Object3D(); G.scene.add(g);
    for (const o of [this.head, this.dlg]) { o.position.y = -60; o.visible = true; o.traverse(m => { m.frustumCulled = false; }); }
    this.warm = 4; g.visible = true; m.count = N; this.on = false;   // drawn once below the floor so that the first use doesn't hitch
  }
  lift(a) { for (let n = 0; n < N; n++) { const o = n * 16; a[o] = a[o + 5] = a[o + 10] = a[o + 15] = 1; a[o + 12] = this.hxs[n]; a[o + 13] = -40; a[o + 14] = this.hzs[n]; } }
  cell(i, j) { return (j * CX + i) * PER; }
  setCell(q, fn) { for (let n = q; n < q + PER; n++) fn(n); }
  paint(n, c, g, kd) { this.tc[n * 3] = c[0]; this.tc[n * 3 + 1] = c[1]; this.tc[n * 3 + 2] = c[2]; this.tg[n] = g; this.kind[n] = kd; }

  open(G, bx, bz) {
    this.on = true; this.group.visible = true; this.t = G.t; this.closing = 0; this.hold = false; this.headOut = 0; this.pct = 0; this.goal = 6; this.cubeT = 0; this.bx = bx; this.bz = bz; this.W = null; this.rows = []; this.vol = []; this.stalled = 0; this.head.visible = false; this.status = null;
    for (let q = 0; q < NC; q++) { const c = DATA[(q * 5 + ((q * q) >> 2)) % DATA.length], n0 = q * PER, fx = Math.hypot(this.hxs[n0 + 4] - bx, this.hzs[n0 + 4] - bz) < 2.1;
      for (let n = n0; n < n0 + PER; n++) { this.mode[n] = 0; this.y[n] = -1.6; this.v[n] = 0; this.ty[n] = -1.6; this.mark[n] = -1; this.fix[n] = fx ? 1 : 0; this.free[q] = 0; const d = Math.hypot(this.hxs[n] - bx, this.hzs[n] - bz); this.pop[n] = G.t + d / 42 + this.rnd[n] * .05;
        const k = .8 + this.rnd[n] * .4, cc = fx ? FIXED : c; this.c[n * 3] = 2; this.c[n * 3 + 1] = 2.6; this.c[n * 3 + 2] = 3.4; this.gl[n] = 2; this.tc[n * 3] = cc[0] * k; this.tc[n * 3 + 1] = cc[1] * k; this.tc[n * 3 + 2] = cc[2] * k; this.tg[n] = .8; this.kind[n] = 0; } }
    for (const s of this.sh) { s.ta = 0; s.off = 0; }
    const e = G.emp?.def?.name || 'employee'; this.who = e.split(' ')[0]; this.dlg.visible = true; this.dlgIn = 0; const yaw = G.boss ? Math.atan2((G.emp?.pos.x ?? 0) - bx, (G.emp?.pos.z ?? 0) - bz) : 0; this.dx = Math.sin(yaw); this.dz = Math.cos(yaw);
  }
  // blocks are ripped out somewhere else and thrown onto these cells, landing at hitT
  volley(cells, hitT) {
    const t = this.t, taken = new Set(cells.map(([i, j]) => j * CX + i)); this.goal = Math.min(52, this.goal + 14); this.status = 'read';
    for (const [i, j] of cells) {
      const q = this.cell(i, j); this.setCell(q, n => { this.mark[n] = hitT; this.mlen[n] = hitT - t; this.paint(n, WRITE, 1.5, 2); });
      let src = -1; for (let tr = 0; tr < 24; tr++) { const s = Math.floor(Math.random() * NC); if (taken.has(s) || this.fix[s * PER] || this.free[s] || this.mode[s * PER]) continue; const dd = Math.hypot(this.hxs[s * PER + 4] - this.hxs[q + 4], this.hzs[s * PER + 4] - this.hzs[q + 4]); if (dd < 4 && tr < 18) continue; src = s; break; }
      if (src < 0) continue; taken.add(src); this.free[src] = 1;
      for (let a = 0; a < PER; a++) { const n = src * PER + a, d = this.rnd[n] * .08; this.mode[n] = 1; this.t0[n] = t + d; this.t1[n] = hitT + (a % 3) * .012; this.x0[n] = this.hxs[n]; this.z0[n] = this.hzs[n]; this.x1[n] = this.hxs[q + a]; this.z1[n] = this.hzs[q + a]; this.ap[n] = 5.2 + this.rnd[n] * 1.6; this.sp[n] = (this.rnd[n] - .5) * 9; this.paint(n, READ, 2.1, 1); }
    }
    this.vol.push({ cells, hitT });
  }
  wave(W) { this.W = W; this.head.position.set(0, 9, 0); this.headOut = 0; this.head.visible = true; this.headIn = 0; this.curU.uA.value = 0; const len = W.alongZ ? 2 * this.hx : 2 * this.hz; this.beam.scale.x = this.strip.scale.x = this.curtain.scale.x = len; this.curtain.scale.y = 6.3; this.head.rotation.y = W.alongZ ? 0 : Math.PI / 2; this.headP = null; this.status = 'pack'; }
  rc(R, q) { return this.W.alongZ ? [q, R.r] : [R.r, q]; }
  arm(R) {
    this.rows.push(R); const L = this.W.L; const gm = R.gap + (R.gw - 1) / 2, [gi, gj] = this.rc(R, gm); const s = this.sh[R.k % 12]; s.x = -this.hx + this.SW * (gi + .5); s.z = -this.hz + this.SD * (gj + .5); s.wx = this.W.alongZ ? R.gw : 1; s.wz = this.W.alongZ ? 1 : R.gw; s.ta = 1; s.off = 1e9; R.s = s;
    for (let q = 0; q < L; q++) { const [i, j] = this.rc(R, q), c = this.cell(i, j);
      if (q >= R.gap && q < R.gap + R.gw) { this.setCell(c, n => { this.back(n); this.mode[n] = 0; this.ty[n] = -.06; this.mark[n] = -1; this.paint(n, FREE, 1.7, 3); }); continue; }
      this.setCell(c, n => { if (this.mode[n]) this.back(n); this.mode[n] = 2; this.x1[n] = q; this.y1[n] = this.y[n]; this.ap[n] = 2.7 + this.rnd[n] * .9; this.mark[n] = R.hitT; this.mlen[n] = R.hitT - this.t; this.paint(n, WRITE, 1.7, 2); }); }
  }
  back(n) { if (this.mode[n] === 1 || this.mode[n] === 3) { this.y[n] = -1.6; this.v[n] = 0; this.ty[n] = 0; } this.mode[n] = 0; }
  crash(R) {
    R.done = true; const L = this.W.L; this.goal = Math.max(this.goal, 52 + 47 * (R.k + 1) / this.W.K); if (R.s) R.s.off = this.t + .5;
    for (let q = 0; q < L; q++) { const [i, j] = this.rc(R, q), c = this.cell(i, j); if (q >= R.gap && q < R.gap + R.gw) { this.setCell(c, n => { this.tg[n] = 1.1; }); continue; }
      this.setCell(c, n => { this.mode[n] = 0; this.y[n] = 0; this.v[n] = -3 - this.rnd[n] * 2; this.ty[n] = 0; this.mark[n] = -1; this.c[n * 3] = 2.4; this.c[n * 3 + 1] = .5; this.c[n * 3 + 2] = .9; this.gl[n] = 2.6; const o = (R.k & 1) ? OPT : OPT2; this.paint(n, o, 1.0, 0); });
      this.burst(-this.hx + this.SW * (i + .5), -this.hz + this.SD * (j + .5), 4, q % 3 ? OPT : WRITE); }
    const nz = R.r + this.W.sg; for (let q = 0; q < L; q++) { const [i, j] = this.W.alongZ ? [q, nz] : [nz, q]; if (i < 0 || j < 0 || i >= CX || j >= CZ) continue; this.setCell(this.cell(i, j), n => { if (this.mode[n] === 0) this.v[n] += 1.8; }); }
    const mid = this.W.alongZ ? { x: clampN(this.G.emp?.pos.x ?? 0, this.hx), y: .1, z: -this.hz + this.SD * (R.r + .5) } : { x: -this.hx + this.SW * (R.r + .5), y: .1, z: clampN(this.G.emp?.pos.z ?? 0, this.hz) };
    this.G.fx?.spawn?.('dust', mid, { r: 3, color: 0x9fc4ff, n: 10 });
  }
  stall(on, held, dt = 0, kt = 0) { this.stalled = on ? held : 0; this.hold = on; if (dt) for (const R of this.rows) if (!R.done && R.k >= kt) for (let q = 0; q < this.W.L; q++) { const [i, j] = this.rc(R, q); this.setCell(this.cell(i, j), n => { if (this.mark[n] > 0) this.mark[n] += dt; }); } }
  release(left) { this.left = left; }
  // the finished drive as one cube: 48 blocks fly together above them and come down as one
  cube(x, z, hitT) {
    const list = []; for (let tr = 0; list.length < 48 && tr < 600; tr++) { const s = Math.floor(Math.random() * NC), n0 = s * PER; if (this.fix[n0] || this.free[s] || this.mode[n0] || Math.hypot(this.hxs[n0 + 4] - x, this.hzs[n0 + 4] - z) < 4) continue; this.free[s] = 1; for (let a = 0; a < PER && list.length < 48; a++) list.push(n0 + a); }
    this.cubeAt = { x, z, hitT, list }; list.forEach((n, i) => { const a = i % 4, b = (i >> 2) % 4, c = (i / 16) | 0; this.back(n); this.mode[n] = 4; this.t0[n] = this.t + this.rnd[n] * .16; this.t1[n] = hitT; this.x0[n] = this.hxs[n]; this.z0[n] = this.hzs[n]; this.x1[n] = x + (a - 1.5) * this.px; this.z1[n] = z + (b - 1.5) * this.pz; this.y1[n] = 6.6 + c * H; this.ap[n] = c; this.paint(n, i % 3 ? OPT : WRITE, 1.6, 0); });
    this.goal = 99; this.status = 'cube';
  }
  cubeHit() { const c = this.cubeAt; if (!c) return; this.goal = this.pct = 100; this.status = 'done'; for (const n of c.list) { this.mode[n] = 3; this.t0[n] = this.t + .28 + this.rnd[n] * .25; this.y[n] = this.ap[n] * H + 1.15; }
    for (let n = 0; n < N; n++) if (this.mode[n] === 0) { const d = Math.hypot(this.hxs[n] - c.x, this.hzs[n] - c.z); if (d < 15) { this.v[n] += 7 * Math.exp(-d * .16) * (d < 1.8 ? 0 : 1); this.gl[n] = Math.max(this.gl[n], 3.2 * Math.exp(-d * .3)); } }
    for (let i = 0; i < 10; i++) this.burst(c.x + (Math.random() - .5) * 3, c.z + (Math.random() - .5) * 3, 9, i % 2 ? WRITE : NOW, 1.7); }
  finish(abort) { if (!this.on) return; if (abort) { this.head.visible = false; for (let n = 0; n < N; n++) if (this.mode[n] === 2) { this.mode[n] = 0; this.mark[n] = -1; this.paint(n, DARK, .1, 0); } this.closeAt = this.t + .25; this.left = null; } else this.closeAt = Math.max(this.cubeAt?.hitT || 0, this.t) + 1.0; this.closing = 1; this.hold = false; }
  kill() { this.on = false; this.closing = 0; this.group.visible = false; this.cubeAt = null; }
  burst(x, z, n, c, pw = 1) { for (let k = 0; k < n; k++) { const i = this.di = (this.di + 1) % DEB, a = Math.random() * 6.283, s = (1.5 + Math.random() * 4.5) * pw; this.dp[i * 3] = x + (Math.random() - .5) * 2; this.dp[i * 3 + 1] = .3; this.dp[i * 3 + 2] = z + (Math.random() - .5) * 2; this.dv[i * 3] = Math.cos(a) * s; this.dv[i * 3 + 1] = (3 + Math.random() * 6) * pw; this.dv[i * 3 + 2] = Math.sin(a) * s; this.dl[i] = .7 + Math.random() * .6; this.ds[i] = .07 + Math.random() * .15; const g = 1.2 + Math.random(); this.deb.instanceColor.array.set([c[0] * g, c[1] * g, c[2] * g], i * 3); } this.deb.instanceColor.needsUpdate = true; }

  step(dt) {
    if (this.warm > 0) { this.warm--; if (!this.warm && !this.on) this.group.visible = false; }
    if (!this.on) return; const G = this.G; this.t = G.t; this.uT.value += dt; const t = this.t; dt = Math.min(dt, .05);
    // rows that still fall after the attack has ended
    if (this.left) { for (const R of this.left) if (!R.done && t >= R.hitT) { this.crash(R); G.sfx?.('defrag-slam', { pos: { x: 0, y: 0, z: 0 }, vol: .6, rate: .82 + R.k * (.62 / this.W.K) }); G.shake?.(.12, .14); } }
    for (const v of this.vol) if (!v.done && t >= v.hitT) { v.done = true; for (const [i, j] of v.cells) { const x = -this.hx + this.SW * (i + .5), z = -this.hz + this.SD * (j + .5); this.setCell(this.cell(i, j), n => { this.mark[n] = -1; if (this.mode[n] === 0) { this.y[n] = 0; this.v[n] = -4; this.c[n * 3] = 2.6; this.c[n * 3 + 1] = .5; this.c[n * 3 + 2] = .9; this.gl[n] = 3; this.paint(n, OPT, .9, 0); } }); this.burst(x, z, 7, NOW); }
        for (const [i, j] of v.cells.slice(0, 3)) G.fx?.spawn?.('dust', { x: -this.hx + this.SW * (i + .5), y: .1, z: -this.hz + this.SD * (j + .5) }, { r: 1.6, color: 0x9fc4ff, n: 8 });
        for (let n = 0; n < N; n++) if (this.mode[n] === 0) this.v[n] += this.rnd[n] * 1.6; }
    if (this.closing && t >= this.closeAt) { this.closing = 2; this.closeAt = 1e9; this.head.visible = false; this.cubeAt = null; this.left = null; this.endAt = t + 1.1; for (let n = 0; n < N; n++) { const d = Math.hypot(this.hxs[n] - this.bx, this.hzs[n] - this.bz); this.pop[n] = -(t + d / 60 + this.rnd[n] * .12); this.tg[n] = .15; } for (const s of this.sh) s.ta = 0; }
    if (this.closing === 2 && t > this.endAt) { this.kill(); return; }
    const M = this.mesh.instanceMatrix.array, CA = this.mesh.instanceColor.array, SA = this.aS.array, kc = 1 - Math.exp(-dt * 13), kg = 1 - Math.exp(-dt * 9), O = this.O, tr = this.hold ? .045 + this.stalled * .06 : 0;
    for (let n = 0; n < N; n++) {
      const o = n * 16, md = this.mode[n]; let x = this.hxs[n], z = this.hzs[n], y = this.y[n], rot = false;
      const pp = this.pop[n]; if (pp >= 0) { if (t >= pp && pp < 1e8) { this.pop[n] = 1e9; this.ty[n] = 0; this.v[n] = 7.5; if (md) this.mode[n] = md; } } else if (t >= -pp) { this.ty[n] = -1.7; this.pop[n] = 1e9; if (md) this.mode[n] = 0; }
      if (md === 0) { const a = -240 * (y - this.ty[n]) - 15 * this.v[n]; this.v[n] += a * dt; y += this.v[n] * dt; this.y[n] = y; }
      else if (md === 1) { // read: up, across, down
        const k = sat((t - this.t0[n]) / (this.t1[n] - this.t0[n])), h = smooth(sat((k - .2) / .55)); x = lerp(this.x0[n], this.x1[n], h); z = lerp(this.z0[n], this.z1[n], h); y = k < .34 ? this.ap[n] * out3(k / .34) : k < .8 ? this.ap[n] + Math.sin(t * 9 + n) * .06 : lerp(this.ap[n], .5, ((k - .8) / .2) ** 2);
        const s = this.sp[n] * (1 - smooth(sat((k - .5) / .3))) * smooth(sat(k * 4)) * .16; O.rotation.set(s, s * 1.7, s * .8); rot = true; if (k > .8) { this.tg[n] = 2.8; }
        if (k >= 1) { this.mode[n] = 3; this.t0[n] = t + .1 + this.rnd[n] * .1; this.y[n] = .5; } }
      else if (md === 2) { // the wave: up like a wall, down like a hammer
        const T = this.mark[n], lead = .5 + this.rnd[n] * .1, u = (t - (T - lead)) / lead; if (u <= 0) y = lerp(this.y1[n], .16, sat((this.mlen[n] - (T - t)) * 4)) + Math.sin(t * 31 + n) * .03; else if (u < .74) y = .16 + this.ap[n] * out3(u / .74); else y = (.16 + this.ap[n]) * (1 - ((sat(u) - .74) / .26) ** 2); y += tr * Math.sin(t * 55 + n * 1.7); this.y[n] = y; }
      else if (md === 3) { x = this.x1[n]; z = this.z1[n]; if (t > this.t0[n]) { y -= dt * 7; this.y[n] = y; if (y < -1.5) { this.mode[n] = 0; this.y[n] = -1.6; this.v[n] = 2; this.ty[n] = 0; this.paint(n, OPT2, .7, 0); } } }
      else if (md === 4) { const T = this.t1[n], up = sat((t - this.t0[n]) / Math.max(.2, T - .34 - this.t0[n])), h = smooth(up); x = lerp(this.x0[n], this.x1[n], h); z = lerp(this.z0[n], this.z1[n], h); y = this.y1[n] * out3(sat(up * 1.25)); const f = sat((t - (T - .2)) / .2); if (f > 0) y = lerp(this.y1[n], this.ap[n] * H + .55, f * f); const s = (1 - h) * h * 9 * (this.rnd[n] - .5); O.rotation.set(s, s, s * .5); rot = true; }
      // colour
      const mk = this.mark[n]; let kd = this.kind[n], g = this.tg[n];
      if (mk > 0 && kd === 2) { const l = mk - t, pr = sat(1 - l / Math.max(.2, this.mlen[n])); if (l < .14) { this.tc[n * 3] = NOW[0]; this.tc[n * 3 + 1] = NOW[1]; this.tc[n * 3 + 2] = NOW[2]; g = 3; kd = 1; } else kd = 2 + Math.min(.98, pr); }
      const c3 = n * 3; for (let i = 0; i < 3; i++) CA[c3 + i] = this.c[c3 + i] += (this.tc[c3 + i] - this.c[c3 + i]) * kc; SA[n * 4] = this.gl[n] += (g - this.gl[n]) * kg; SA[n * 4 + 1] = kd;
      if (rot) { O.position.set(x, y + REST - H / 2 + (md === 4 ? .6 : 0), z); O.updateMatrix(); O.matrix.toArray(M, o); }
      else { M[o] = M[o + 5] = M[o + 10] = 1; M[o + 1] = M[o + 2] = M[o + 4] = M[o + 6] = M[o + 8] = M[o + 9] = 0; M[o + 12] = x; M[o + 13] = y + REST - H / 2; M[o + 14] = z; }
    }
    this.mesh.instanceMatrix.needsUpdate = this.mesh.instanceColor.needsUpdate = this.aS.needsUpdate = true;
    // debris
    const D = this.deb.instanceMatrix.array; for (let i = 0; i < DEB; i++) { const o = i * 16; if (this.dl[i] <= 0) { if (D[o]) D[o] = D[o + 5] = D[o + 10] = 0; continue; } this.dl[i] -= dt; const k = i * 3; this.dv[k + 1] -= 17 * dt; this.dp[k] += this.dv[k] * dt; this.dp[k + 1] += this.dv[k + 1] * dt; this.dp[k + 2] += this.dv[k + 2] * dt; if (this.dp[k + 1] < .06) { this.dp[k + 1] = .06; this.dv[k + 1] *= -.45; this.dv[k] *= .7; this.dv[k + 2] *= .7; } const s = this.ds[i] * sat(this.dl[i] * 4); D[o] = D[o + 5] = D[o + 10] = s; D[o + 15] = 1; D[o + 12] = this.dp[k]; D[o + 13] = this.dp[k + 1]; D[o + 14] = this.dp[k + 2]; } this.deb.instanceMatrix.needsUpdate = true;
    // reading head: runs ahead of the row that falls next
    if (this.W && this.head.visible) { const W = this.W, nx = this.rows.find(R => !R.done), sz = W.alongZ ? this.SD : this.SW, ho = W.alongZ ? this.hz : this.hx, begun = this.rows.length > 0, r = nx ? nx.k + 1 - sat((nx.hitT - t) / W.iv) : begun ? W.K + 1 : 0, pos = W.sg * (-ho + sz * (r - .5)); this.headP = this.headP == null ? pos : lerp(this.headP, pos, 1 - Math.exp(-dt * 16)); if (W.alongZ) this.head.position.z = this.headP; else this.head.position.x = this.headP; this.headIn = Math.min(1, this.headIn + dt * 3); this.head.position.y = (1 - out3(this.headIn)) * 8 + (this.hold ? Math.sin(t * 60) * .03 : 0);
      this.curU.uA.value = lerp(this.curU.uA.value, nx || !begun ? 1 : 0, 1 - Math.exp(-dt * 8)); const h = this.hold; this.curU.uC.value.setRGB(h ? 1.6 : .25, h ? .25 : .75, h ? .5 : 1.5); const gx = nx ? (W.alongZ ? -this.hx + this.SW * (nx.gap + nx.gw / 2) : -(-this.hz + this.SD * (nx.gap + nx.gw / 2))) : this.trolley.position.x; this.trolley.position.x = lerp(this.trolley.position.x, gx, 1 - Math.exp(-dt * 12)); if (!nx && begun) { this.headOut = (this.headOut || 0) + dt; this.head.position.y = this.headOut * this.headOut * 22; if (this.headOut > .7) { this.head.visible = false; this.headOut = 0; } } else this.headOut = 0; }
    // free clusters
    const SM = this.shaft.instanceMatrix.array, SC = this.shaft.instanceColor.array; for (let i = 0; i < 12; i++) { const s = this.sh[i]; if (t > s.off) s.ta = 0; s.a += (s.ta - s.a) * kg; const o = i * 16; if (s.a < .02) { SM[o] = SM[o + 5] = SM[o + 10] = 0; } else { SM[o] = this.SW * .94 * (s.wx || 1); SM[o + 10] = this.SD * .94 * (s.wz || 1); SM[o + 5] = 5.2; SM[o + 12] = s.x; SM[o + 13] = 2.6; SM[o + 14] = s.z; SM[o + 15] = 1; } SC[i * 3] = s.a; } this.shaft.instanceMatrix.needsUpdate = this.shaft.instanceColor.needsUpdate = true;
    // dialog: hangs over the far end of the hall, faces the boss
    this.pct += (this.goal - this.pct) * (1 - Math.exp(-dt * 4)); this.dlgIn = Math.min(1, this.dlgIn + dt * 3.2) - (this.closing === 2 ? dt * 7 : 0); const b = G.boss?.pos, e = G.emp?.pos; if (b && e) { const dx = e.x - b.x, dz = e.z - b.z, l = Math.hypot(dx, dz) || 1; this.dx = lerp(this.dx, dx / l, .02); this.dz = lerp(this.dz, dz / l, .02); const ca = .927, sa = .375, ox = this.dx * ca + this.dz * sa, oz = this.dz * ca - this.dx * sa, cx = clampN(b.x + ox * 17, this.hx), cz = clampN(b.z + oz * 17, this.hz); this.dlg.position.set(cx, 6.2 + Math.sin(t * 1.3) * .12, cz); this.dlg.rotation.set(0, Math.atan2(b.x - cx, b.z - cz), 0); } const di = Math.max(0, out3(sat(this.dlgIn))); this.dlg.scale.set(di, di > .6 ? 1 : .02 + di * .3, 1); this.dlg.visible = di > .01; this.draw();
  }
  draw() {
    const p = Math.round(this.pct), h = !!this.hold, s = h ? 'Paused. (' + this.who + ' is still in use.)' : this.status === 'read' ? 'Moving ' + this.who + '...' : this.status === 'pack' ? 'Closing gaps between employees...' : this.status === 'cube' ? 'Checking for survivors...' : this.status === 'done' ? 'Defragmentation of the staff is complete.' : 'Reading employee information...', S0 = this.dlgS;
    if (S0.p === p && S0.s === s) return; S0.p = p; S0.s = s; const g = this.g2, W = 1024, Hh = 420, F = "Tahoma,Verdana,'DejaVu Sans',sans-serif";
    const bev = (x, y, w, hh, up, f = '#c3c3c3') => { g.fillStyle = f; g.fillRect(x, y, w, hh); g.fillStyle = up ? '#fff' : '#6d6d6d'; g.fillRect(x, y, w, 4); g.fillRect(x, y, 4, hh); g.fillStyle = up ? '#111' : '#fff'; g.fillRect(x, y + hh - 4, w, 4); g.fillRect(x + w - 4, y, 4, hh); if (up) { g.fillStyle = '#808080'; g.fillRect(x + 4, y + hh - 8, w - 8, 4); g.fillRect(x + w - 8, y + 4, 4, hh - 8); } };
    bev(0, 0, W, Hh, true); const gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, '#000082'); gr.addColorStop(1, '#1084d0'); g.fillStyle = gr; g.fillRect(12, 12, W - 24, 62); g.fillStyle = '#fff'; g.font = `700 38px ${F}`; g.textBaseline = 'middle'; g.fillText('Defragmenting Floor 42', 30, 45);
    bev(W - 72, 20, 48, 46, true); g.strokeStyle = '#000'; g.lineWidth = 6; g.beginPath(); g.moveTo(W - 60, 32); g.lineTo(W - 38, 54); g.moveTo(W - 38, 32); g.lineTo(W - 60, 54); g.stroke();
    g.fillStyle = '#000'; g.font = `400 36px ${F}`; g.fillText(s, 44, 122); bev(44, 160, W - 88, 74, false, '#fff'); const n = Math.floor((W - 104) * p / 100 / 30); g.fillStyle = h ? '#b0002c' : '#000082'; for (let i = 0; i < n; i++) g.fillRect(52 + i * 30, 168, 25, 58);
    g.fillStyle = '#000'; g.font = `700 44px ${F}`; g.fillText(p + '% Complete', 44, 280); ['Stop', h ? 'Resume' : 'Pause', 'Show Regrets'].forEach((l, i) => { const x = 44 + i * 300; bev(x, 322, 276, 72, !(h && i === 1)); g.fillStyle = i ? '#000' : '#808080'; g.font = `400 36px ${F}`; g.textAlign = 'center'; g.fillText(l, x + 138, 358); g.textAlign = 'left'; });
    this.tex.needsUpdate = true;
  }
}
const clampN = (v, a) => (v < -a + 1 ? -a + 1 : v > a - 1 ? a - 1 : v);
let V = null;
export function defragView(G) { if (!V || V.G !== G) V = new View(G); return V; }
