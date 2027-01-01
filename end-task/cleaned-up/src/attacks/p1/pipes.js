// FULL PIPELINE: the boss goes idle, so the pipes start (the old 3D screensaver, and every sales meeting ever).
// He leans back, hands behind his head: it reads as an opening (and for half a second it is one). Then pipes break out of the
// floor round the chair and grow in right-angle steps round the employee. They stay as walls you can only roll over (stamina!),
// then burst joint by joint in the order they grew. Press again while they stand = the valve: they go NOW.
// Roll the chair into one = that joint blows. The simulation runs as a fork in combat.js, drawing in src/systems/pipefield.js.
import * as THREE from 'three';

const C = 2.0, R = 0.36, Y = 0.5;   // grid cell, pipe radius, height of its centre
const STEP = 0.15, AIR = 0.07;      // seconds per cell on the floor / up in the air (the part that is only for show)
const LEAD = 0.55;                  // the floor mark is this far ahead of the metal
const STAND = 4.2;                  // seconds the walls stay before they go by themselves
const MAX = 240, FRAG = 110, CAP = 58, CD = 15;
const DX = [0, 1, 0, -1, 0, 0], DZ = [1, 0, -1, 0, 0, 0], DY = [0, 0, 0, 0, 1, -1];
const COLORS = [0xe3222b, 0x10b3a3, 0xf5c211, 0x7a3ce6, 0x2fa245, 0xff7414, 0x1e6cf0, 0xf1f1ee];
const LINES = [A => A.say('There is a lot in the pipeline.'), A => A.say('Our pipeline has never been stronger.'), A => A.say('You looked idle.'), A => A.say('Let me walk you through our pipeline.')];
const VALVE = [A => A.say('Who touched the mouse?'), A => A.say('It is not a leak. It is a feature.'), A => A.say('And the pipeline is closed.')];
const YAWS = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color(), _e = new THREE.Euler();
const Q6 = [0, 1, 2, 3, 4, 5].map(d => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(DX[d], DY[d], DZ[d]).normalize()));
Q6[2].setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

function pipeMaterial() { // aHeat < 0: fresh out of the extruder, glows in its own colour. > 0: under pressure, glows hot
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.3, roughness: 0.16, envMapIntensity: 1.3 });
  m.onBeforeCompile = s => {
    s.vertexShader = 'attribute float aHeat; varying float vHeat;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vHeat = aHeat;');
    s.fragmentShader = 'varying float vHeat;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n float hh=max(vHeat,0.); totalEmissiveRadiance += vec3(1.0,.36,.07)*hh*hh*3.6 + diffuseColor.rgb*(.06+max(-vHeat,0.)*1.5);')
      // a pipe right in front of the lens dissolves (same grain as the hole in the wire), it hid boss and employee
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n { float nk=1.-smoothstep(2.6,4.6,length(vViewPosition)); if(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))<nk) discard; }');
  };
  m.customProgramCacheKey = () => 'hotpipe';
  return m;
}
function teapot(mat) { // our own, turned on the lathe: a joint that is a teapot, once in a blue moon
  const g = new THREE.Group(), v = (x, y) => new THREE.Vector3(x, y, 0), tube = (p, n, r, k) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), n, r, k);
  const pts = [[0, -.62], [.42, -.62], [.66, -.42], [.78, -.12], [.72, .2], [.5, .42], [.46, .47], [.5, .5], [.3, .66], [.1, .72], [.09, .78], [.15, .86], [.1, .95], [0, .97]].map(p => new THREE.Vector2(p[0], p[1]));
  for (const q of [new THREE.LatheGeometry(pts, 28), tube([v(.6, -.2), v(.95, -.1), v(1.08, .22), v(1.32, .42)], 14, .12, 10), tube([v(-.66, .22), v(-1.12, .3), v(-1.16, -.12), v(-.7, -.36)], 16, .085, 8)]) { const m = new THREE.Mesh(q, mat); m.castShadow = true; g.add(m); }
  return g;
}

class Field {
  constructor(G) {
    this.G = G; this.segs = []; this.pipes = []; this.occ = new Set(); this.ths = []; this.on = false; this.t = 0; this.pop = [];
    this.fragS = []; for (let i = 0; i < FRAG; i++) this.fragS.push({ l: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Vector3(), w: new THREE.Vector3(), c: new THREE.Color() });
    this.fi = 0; this.show = !G.headless; if (this.show) this.build();
  }
  build() {
    this.g = new THREE.Group(); this.g.name = 'pipes'; this.mat = pipeMaterial();
    const cyl = new THREE.CylinderGeometry(R, R, 1, 20, 1, true); cyl.rotateX(Math.PI / 2); cyl.translate(0, 0, .5);
    const col = new THREE.CylinderGeometry(R * 1.2, R * 1.2, .16, 20); col.rotateX(Math.PI / 2);
    const mk = (geo, n) => {
      const h = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); h.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aHeat', h);
      const me = new THREE.InstancedMesh(geo, this.mat, n); me.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      me.setColorAt(0, _c.set(0xffffff)); me.castShadow = me.receiveShadow = true; me.frustumCulled = false; me.count = 0; this.g.add(me); return me;
    };
    this.cyl = mk(cyl, MAX); this.ball = mk(new THREE.SphereGeometry(R * 1.42, 18, 12), MAX); this.col = mk(col, MAX);
    this.frag = mk(new THREE.CylinderGeometry(R, R * .96, .55, 10, 1, true, 0, Math.PI * 1.25), FRAG);
    this.teaM = new THREE.MeshStandardMaterial({ metalness: .45, roughness: .12, side: THREE.DoubleSide }); this.teaG = teapot(this.teaM); this.teaG.visible = false; this.g.add(this.teaG);
    this.g.visible = false; this.G.scene.add(this.g);
  }
  get standing() { return this.on && !this.bursting && this.segs.some(s => !s.dead && !s.air); }

  start(A, o) {
    const G = this.G; this.A = A; this.t = 0; this.on = true; this.bursting = false; this.segs.length = this.pipes.length = this.ths.length = 0; this.occ.clear(); this.dealt = 0;
    this.grownAt = 1e9; this.n = 0; this.ox = 0; this.oz = 0; this.stuck = 0; this.splatT = .8; this.t0 = G.t; this.tea = o.tea ? 3 + (G.rng() * 4 | 0) : -1; if (this.g) this.g.visible = true;
    const b = G.boss.pos, e = G.emp ? G.emp.pos : { x: b.x, z: b.z + 6 }, toE = Math.atan2(e.x - b.x, e.z - b.z), aim = A.predict ? A.predict(.25) : e, cols = COLORS.slice(); let ci = G.rng() * cols.length | 0; this.ox = aim.x - Math.round(aim.x / C) * C; this.oz = aim.z - Math.round(aim.z / C) * C; const ox = this.ox, oz = this.oz;
    for (let i = 0; i < o.pipes; i++) { // they break out in a fan round the chair: two for the flanks, one straight on, one to close the door behind
      const a = toE + [0.25, -0.75, 1.0, -1.7, 2.5, -2.5][i % 6]; let cx = Math.round((b.x - ox + Math.sin(a) * 3) / C), cz = Math.round((b.z - oz + Math.cos(a) * 3) / C);
      if (!this.inb(cx, cz) || this.occ.has(cx + ',' + cz)) { cx = Math.round((b.x - ox + Math.sin(toE) * 3) / C) + (i % 2 ? 1 : -1); cz = Math.round((b.z - oz + Math.cos(toE) * 3) / C); if (!this.inb(cx, cz) || this.occ.has(cx + ',' + cz)) continue; }
      this.pipes.push({ cx, cz, cy: Y, d: Math.round((a / (Math.PI / 2)) + 8) % 4, run: 0, left: o.cells + (G.rng() * 3 | 0), air: 9 + (G.rng() * 5 | 0), next: i * .09, col: cols[(ci += 3) % cols.length], side: [0, i % 2 ? 1 : -1, o.pipes > 3 ? -1 : 2, 2, 1.6, -1.6][i % 6], i, n: 0, done: false, tail: null });
      this.occ.add(cx + ',' + cz);
    }
  }
  inb(x, z) { const a = this.G.arena; return Math.abs(x * C + this.ox) <= a.hx - .6 && Math.abs(z * C + this.oz) <= a.hz - .6; }

  plan(p) { // the next cell: round the employee, never through another pipe, turning often because that's what the thing does
    const G = this.G, b = G.boss.pos, e = G.emp ? G.emp.pos : b, vx = e.x - b.x, vz = e.z - b.z, L = Math.hypot(vx, vz) || 1, fx = vx / L, fz = vz / L, s = p.side;
    const pr = s ? e : (this.A.predict ? this.A.predict(.5) : e); let tx = pr.x, tz = pr.z; if (!s && !p.past) { if (Math.hypot(p.cx * C + this.ox - tx, p.cz * C + this.oz - tz) < 1.6) p.past = 1; } else if (!s) { tx += fx * 4.7; tz += fz * 4.7; }
    if (Math.abs(s) === 1) { tx += (-fz * s + fx * .4) * 3; tz += (fx * s + fz * .4) * 3; } else if (s) { const k = 3.4, w = s === 2 ? 0 : s > 0 ? 2 : -2; tx += fx * k - fz * w; tz += fz * k + fx * w; }
    let best = -1, bs = 1e9;
    for (let d = 0; d < 4; d++) {
      if (p.n && d === (p.d + 2) % 4) continue; const nx = p.cx + DX[d], nz = p.cz + DZ[d], wx = nx * C + this.ox, wz = nz * C + this.oz;
      if (!this.inb(nx, nz) || this.occ.has(nx + ',' + nz) || Math.hypot(wx - b.x, wz - b.z) < 1.9) continue;
      const sc = Math.hypot(wx - tx, wz - tz) + G.rng() * (s ? 1.5 : .4) + (d === p.d ? (p.run > 2 ? (s ? 2.6 : .9) : 0) : (p.run < 2 ? (s ? 1.6 : .5) : 0)); if (sc < bs) { bs = sc; best = d; }
    }
    return best;
  }
  add(p, d, dur, lead, air) {
    const turn = p.n === 0 || d !== p.d; p.run = turn ? 1 : p.run + 1; p.d = d; p.n++;
    const s = { x0: p.cx * C + this.ox, y0: p.cy, z0: p.cz * C + this.oz, d, joint: turn, col: p.col, t0: this.t + lead - dur, dur, k: 0, heat: 0, dead: false, dieAt: 0, i: this.n++, last: true, tea: false, air };
    p.cx += DX[d]; p.cz += DZ[d]; p.cy += DY[d] * C; s.x1 = p.cx * C + this.ox; s.y1 = p.cy; s.z1 = p.cz * C + this.oz; if (p.tail) p.tail.last = false; p.tail = s; this.segs.push(s); return s;
  }
  grow(p) {
    const d = p.left > 0 ? this.plan(p) : -1, G = this.G, f = this;
    if (d < 0 || this.segs.length >= MAX - 4) { p.left = 0; if (p.n < 2 || !this.show) p.done = true; else { p.sky = true; p.next = Math.max(p.next, this.t + LEAD); } return; }
    p.left--; const s = this.add(p, d, STEP, LEAD, false), turn = s.joint; this.occ.add(p.cx + ',' + p.cz);
    if (turn && this.tea >= 0 && s.i >= this.tea) { s.tea = true; this.tea = -1; }
    this.hit({ shape: 'line', at: { x: s.x0 - DX[d] * .3, z: s.z0 - DZ[d] * .3 }, yaw: YAWS[d], len: C + .5, w: 1.1, delay: LEAD, dur: .12, dmg: 14, kb: 4, color: p.col, alpha: .9,
      onImpact() { if (s.dead || !f.on) return; G.sfx('pipe-grow', { pos: { x: s.x1, y: Y, z: s.z1 }, vol: turn ? .6 : .32, rate: [1, 1.125, 1.25, 1.5, 1.667, 2][(p.n + p.i * 2) % 6] * .8 }); if (turn) G.fx.spawn('sparks', { x: s.x0, y: Y, z: s.z0 }, { power: .4 }); } });
  }
  sky(p) { // the part that is only for show: up to the ceiling and round the room, never between the camera and the fight
    if (p.air-- <= 0 || this.segs.length >= MAX - 2) { p.done = true; return; }
    const G = this.G, cam = G.camera.position, e = G.emp ? G.emp.pos : G.boss.pos; let best = -1, bs = 1e9;
    for (let d = 0; d < 6; d++) {
      if (d === [2, 3, 0, 1, 5, 4][p.d]) continue; const x = (p.cx + DX[d]) * C + this.ox, y = p.cy + DY[d] * C, z = (p.cz + DZ[d]) * C + this.oz;
      if (y > 8.6 || (y < 4 && d !== 4) || Math.abs(x) > 17 || Math.abs(z) > 12.6 || this.occ.has(x + ',' + y + ',' + z)) continue;
      const lx = e.x - cam.x, ly = 1 - cam.y, lz = e.z - cam.z, u = clamp(((x - cam.x) * lx + (y - cam.y) * ly + (z - cam.z) * lz) / (lx * lx + ly * ly + lz * lz || 1), 0, 1), off = Math.hypot(x - cam.x - lx * u, y - cam.y - ly * u, z - cam.z - lz * u);
      if (off < 3.4 && p.cy > 2) continue;
      const sc = Math.random() * 3 + (p.cy < 4 && d === 4 ? -9 : 0) - Math.hypot(x - e.x, z - e.z) * .12 + (d === p.d && p.run > 1 ? 1.6 : 0); if (sc < bs) { bs = sc; best = d; }
    }
    if (best < 0) { p.done = true; return; }
    const s = this.add(p, best, AIR, AIR, true); this.occ.add(s.x1 + ',' + s.y1 + ',' + s.z1);
  }
  hit(o) { // one blow of the pipes: they share one grace period and one ceiling, so nobody is ground up between them
    const f = this, th = this.A.strike({ group: 'pipes', gap: .5, fx: false, ...o, onHit(e) { f.dealt += th.dmg; f.A.hits++; const left = CAP - f.dealt; for (const t of f.ths) if (!t.fired) t.dmg = clamp(Math.min(t.dmg * .8, left), 2, 60); } });
    th.dmg = clamp(Math.min(th.dmg, CAP - this.dealt), 2, 60); this.ths.push(th); return th;
  }

  burst(quick) { // in the order they grew: watch it come round the corner
    if (this.bursting || !this.on) return; this.bursting = true; const lead = quick ? .5 : .85, gap = quick ? .03 : .045; let i = 0;
    const e = this.G.emp && this.G.emp.pos, b = this.G.boss.pos, L = e ? Math.hypot(e.x - b.x, e.z - b.z) || 1 : 1, spots = e ? [e, { x: e.x + (e.x - b.x) / L * 4.5, z: e.z + (e.z - b.z) / L * 4.5 }] : [], late = new Set();
    for (const q of spots) { let best = null, bd = 3.6; for (const s of this.segs) if (!s.dead && !s.dieAt && !s.air && (s.joint || s.last)) { const d = Math.hypot((s.joint ? s.x0 : s.x1) - q.x, (s.joint ? s.z0 : s.z1) - q.z); if (d < bd) { bd = d; best = s; } } if (best) late.add(best); }
    // the stubborn joint: one next to him and one where his roll away ends hold out half a second longer, swell, and go bigger
    for (const s of this.segs) { if (s.dead || s.dieAt) continue; s.dieAt = this.t + lead + s.i * gap; s.late = late.has(s); if (s.late) s.dieAt += .5; if (!s.air && (s.joint || s.last || ++i % 3 === 0)) this.boom(s, s.dieAt - this.t); }
    this.G.sfx('pipe-rattle', { vol: .7 }); this.G.boss.cds.pipes = Math.max(this.t0 + CD, this.G.t + 5);
  }
  boom(s, delay) {
    const G = this.G, f = this, x = s.last && !s.joint ? s.x1 : s.x0, z = s.last && !s.joint ? s.z1 : s.z0, big = s.tea, late = s.late;
    this.hit({ shape: 'circle', at: { x, z }, r: big ? 3.2 : late ? 2.4 : 1.75, delay, dmg: big ? 34 : late ? 25 : 18, kb: late ? 8 : 6, why: late ? 'ROLLED TOO EARLY' : 'WALLED IN', color: 0xff7a22, breaks: true,
      onImpact() {
        const p = { x, y: Y, z }; G.fx.spawn('pipe', p, { power: big ? 2 : late ? 1.4 : .8 });
        G.sfx(big ? 'teapot-whistle' : 'pipe-burst', { pos: p, vol: big ? 1 : .6, rate: .9 + Math.random() * .25 }); G.shake(big ? .5 : .15, .18);
        if (big) f.A.zone({ at: { x, z }, r: 2.8, dur: 6, slow: .55, color: 0x8a4b18 });
      } });
  }
  abort() { // knocked out of his chair while they grew: the whole thing just falls down
    if (!this.on || this.bursting) return; this.bursting = true; for (const t of this.ths) if (!t.fired) t.cancel(); let i = 0;
    for (const s of this.segs) if (!s.dead) s.k < 1 ? s.dead = true : s.dieAt = this.t + .05 + (i++) * .012;
  }
  collapse() { // a scene begins: nothing may stand between the camera and the last blow, so it all comes down at once
    if (!this.on) return; for (const t of this.ths) if (!t.fired) t.cancel(); for (const s of this.segs) if (!s.dead && s.k > 0) this.breakAt(s);
    this.segs.length = this.pipes.length = this.ths.length = 0; this.on = false; this.bursting = false; if (this.G.emp) this.G.emp.walled = 0;
  }
  breakAt(s) {
    if (s.dead) return; s.dead = true; if (!this.g) return;
    for (let k = 0; k < (s.air ? 1 : 2); k++) {
      const f = this.fragS[this.fi = (this.fi + 1) % FRAG], w = .5 + (Math.random() - .5) * .6; f.l = 1.2 + Math.random() * .9;
      f.p.set(s.x0 + (s.x1 - s.x0) * w, s.y0 + (s.y1 - s.y0) * w, s.z0 + (s.z1 - s.z0) * w); f.v.set((Math.random() - .5) * 7, s.air ? Math.random() * 2 : 4 + Math.random() * 6, (Math.random() - .5) * 7);
      f.r.set(Math.random() * 6, Math.random() * 6, 0); f.w.set((Math.random() - .5) * 18, (Math.random() - .5) * 18, (Math.random() - .5) * 12); f.c.set(s.col);
    }
  }
  near(s, p, rr) { const ux = s.x1 - s.x0, uz = s.z1 - s.z0, u = clamp(((p.x - s.x0) * ux + (p.z - s.z0) * uz) / (C * C), 0, 1), dx = p.x - (s.x0 + ux * u), dz = p.z - (s.z0 + uz * u), d = Math.hypot(dx, dz); return d < rr ? [dx / (d || 1), dz / (d || 1), rr - d] : null; }

  sim(dt) {
    const G = this.G; this.t += dt; const t = this.t; let growing = false;
    for (const p of this.pipes) { if (p.done || this.bursting) continue; growing = true; let n = 0; while (!p.done && t >= p.next && n++ < 4) { if (p.sky) { this.sky(p); p.next += AIR; } else { this.grow(p); if (!p.sky) p.next += STEP; } } }
    if (!this.pipes.some(p => p.left > 0) && this.grownAt > 1e8) this.grownAt = t;
    if (!this.bursting && t > this.grownAt + LEAD + STAND) this.burst(false);
    // walls: walking stops at them, a roll goes over. The chair goes straight through, and that joint blows.
    const e = G.emp, ep = e && e.pos, b = G.boss.pos, over = !e || e.inv > 0 || e.grabbed || (e.rollT > 0) || /roll|dash|dodge|jump|step|down|dead|fly|grab/i.test(String(e.state || '')); const thrown = e && !e.dead && (e.state === 'hurt' || e.state === 'down') && e.vel && e.vel.x * e.vel.x + e.vel.z * e.vel.z > 9; let live = 0, push = false; // knocked INTO a pipe by any other blow: it bursts in his back
    for (const s of this.segs) {
      s.k = clamp((t - s.t0) / s.dur, 0, 1); if (s.dieAt && t >= s.dieAt) this.breakAt(s); if (s.dead) continue; live++;
      s.heat = s.dieAt ? clamp(1 - (s.dieAt - t) / .8, .12, 1) : -Math.max(0, .8 - (t - s.t0) * 1.4) * (s.k > 0 ? 1 : 0);
      if (s.k < 1 || s.air) continue;
      if (ep && thrown && t > this.splatT) { const h = this.near(s, ep, R + .55); if (h) { this.splatT = t + 1.2; s.dieAt = t; e.vel.x *= -.25; e.vel.z *= -.25; G.sfx('clang', { pos: ep, vol: 1 }); G.fx.spawn('pipe', { x: ep.x, y: .9, z: ep.z }, { power: 1.3 }); G.fx.text?.('CLOGGED', ep, { color: '#ffb35a', size: .5, y: 2.3 }); G.shake(.45, .25); G.combat.hurtEmp(14, { atk: this.A.def, ignoreInv: true, kb: 2, why: 'THROWN INTO A PIPE', dir: { x: h[0], z: h[1] } }); this.breakAt(s); continue; } }
      if (ep && !over) { const h = this.near(s, ep, R + .34); if (h) { ep.x += h[0] * h[2]; ep.z += h[1] * h[2]; push = true; } }
      if (!s.dieAt && t > 1.6) { const h = this.near(s, b, 1.05); if (h) { s.dieAt = t + .4; this.boom(s, .4); G.shake(.2, .15); } }
    }
    for (const h of this.ths) if (h.dodged && !h.seen) { h.seen = true; h.owner.groups.pipes = G.t; }
    if (e) { this.stuck = push ? this.stuck + dt : Math.max(0, this.stuck - dt); e.walled = this.stuck; if (this.stuck > .28 && !e.human && e.state === 'free' && e.st > 26 && e.pad) { e.pad.dodge = true; this.stuck = 0; } }
    if (!live && !this.pipes.some(p => !p.done && !this.bursting)) this.segs.length = 0;
    if (!this.segs.length) { this.on = false; if (e) e.walled = 0; }
  }
  draw(dt) {
    if (!this.g || !this.g.visible) return; const { cyl, ball, col, frag } = this, t = this.t; let nc = 0, nb = 0, nk = 0, nf = 0, tea = null;
    const put = (m, i, x, y, z, q, sx, sy, sz, heat) => { _m.compose(_p.set(x, y, z), q, _s.set(sx, sy, sz)); m.setMatrixAt(i, _m); m.setColorAt(i, _c); m.geometry.attributes.aHeat.array[i] = heat; };
    for (const s of this.segs) {
      if (s.dead || s.k <= 0) continue; const h = s.heat, sh = s.dieAt ? h * .07 : 0, x = s.x0 + (Math.random() - .5) * sh, y = s.y0 + (Math.random() - .5) * sh, z = s.z0 + (Math.random() - .5) * sh, q = Q6[s.d], w = 1 + (s.dieAt ? Math.max(0, h) * (s.late || s.tea ? .55 : .22) : 0); _c.set(s.col);
      put(cyl, nc++, x, y, z, q, w, w, C * s.k, h);
      if (s.tea) tea = s; else if (s.joint) { const a = Math.min(1, (t - s.t0) / .22), el = (a < 1 ? 1 + Math.sin(a * Math.PI) * .45 : 1) * w; put(ball, nb++, x, y, z, q, el, el, el, h); put(col, nk++, x + DX[s.d] * .56, y + DY[s.d] * .56, z + DZ[s.d] * .56, q, w, w, 1, h); }
      if (s.last) put(ball, nb++, x + DX[s.d] * C * s.k, y + DY[s.d] * C * s.k, z + DZ[s.d] * C * s.k, q, w, w, w, s.k < 1 ? -.9 : h);
    }
    this.teaG.visible = !!tea; if (tea) { const h = Math.max(0, tea.heat); this.teaM.color.set(tea.col); this.teaM.emissive.setRGB(h * h * 2, h * h * .8, h * .2); this.teaG.position.set(tea.x0, .66 + Math.random() * h * .06, tea.z0); this.teaG.rotation.y = YAWS[tea.d] + .6; this.teaG.scale.setScalar(1.1 * Math.min(1, (t - tea.t0) / .25) * (1 + h * .25)); }
    for (const f of this.fragS) {
      if (f.l <= 0) continue; f.l -= dt; f.v.y -= 22 * dt; f.p.addScaledVector(f.v, dt); f.r.addScaledVector(f.w, dt);
      if (f.p.y < .18 && f.v.y < 0) { f.p.y = .18; f.v.y *= -.42; f.v.x *= .7; f.v.z *= .7; f.w.multiplyScalar(.6); }
      _c.copy(f.c); const k = clamp(f.l * 2.5, 0, 1); put(frag, nf++, f.p.x, f.p.y, f.p.z, _q.setFromEuler(_e.set(f.r.x, f.r.y, f.r.z)), k, k, k, Math.max(0, f.l - 1));
    }
    for (const [m, n] of [[cyl, nc], [ball, nb], [col, nk], [frag, nf]]) { m.count = n; m.visible = n > 0; if (!n) continue; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; m.geometry.attributes.aHeat.needsUpdate = true; }
    if (!this.on && !nf) this.g.visible = false;
  }
  clear() { this.on = false; this.bursting = false; this.segs.length = this.pipes.length = this.ths.length = 0; for (const f of this.fragS) f.l = 0; if (this.g) this.g.visible = false; if (this.G.emp) this.G.emp.walled = 0; }
}

const fields = new WeakMap(); let cur = null;
const fieldOf = G => { let f = fields.get(G); if (!f) fields.set(G, f = new Field(G)); return cur = f; };
export { fieldOf };

export default {
  id: 'pipes', get name() { return cur && cur.standing ? 'OPEN THE VALVE' : 'FULL PIPELINE'; },   // the button says what it does right now
  phase: 1, btn: 'room', dir: 's', cd: CD,
  desc: 'Lean back and go idle. Pipes grow round them like walls, then burst joint by joint. Hold: more pipes. Again: they burst now.',
  tip: 'Looks like an opening: the greedy come running. Walls cost a roll each. Knock somebody into one with any other blow and it bursts in their back.',
  *run(G, b, A) {
    const F = fieldOf(G), say = l => l[G.rng() * l.length | 0](A);
    if (F.standing) { // the valve
      say(VALVE); A.pose('valve', .18); A.track(2.5); yield .42;
      A.track(0); A.pose('slam', .1); A.shake(.35, .25); A.sfx('valve', {}); G.cam?.punch?.(-4); G.hitstop(.06); F.A = A; F.burst(true); yield .9;
      A.recover(); A.strikes = 0; A.pose('wipe', .25); yield 1.1; return;   // the steam has fogged his glasses
    }
    F.clear();
    // going idle: no mark on the floor yet. This is the bait, and any other button still gets him out of it
    G.bus.emit('bossStatus', { status: 'away' }); say(LINES); A.pose('nap', .28); A.sfx('spring', { vol: .4 }); A.recovering = true; A.track(.6);
    let ok = false, n = 3; const z = k => G.fx.text?.(k > 4 ? 'Zzz' : k > 3 ? 'Zz' : 'z', { x: b.pos.x + .5, y: 1.3 + k * .12, z: b.pos.z }, { color: '#' + COLORS[k + 1].toString(16).padStart(6, '0'), size: .3 + k * .07, life: 1.1, rise: 1.1 }); z(2);
    try {
      yield .45; let told = false; while (A.holding && A.t < 1.6) { if (!told && A.t > .6) { told = true; G.bus.emit('hold', { id: 'pipes', atk: A.def }); } const k = 3 + Math.min(3, Math.floor((A.t - .45) / .36)); if (k > n) { n = k; A.sfx('click', { vol: .5, rate: .8 + k * .1 }); z(k - 1); } yield; }
      if (told) G.bus.emit('release', { id: 'pipes', held: A.t - .45, atk: A.def });
      A.recovering = false; A.track(0);
      const runs = (G.run && G.run.n) || G.save.runs || 1, tea = !G.q?.notea && (G.q?.tea || G.rng() < (runs >= 10 && !G.save.teapot ? .5 : .05));
      F.start(A, { pipes: n, cells: 8, tea });
      A.fork(function* () { while (F.on && F.A) { const dt = yield; F.sim(dt || 1 / 60); } });
      A.strike({ shape: 'circle', r: 3.3, delay: LEAD, dmg: 22, kb: 9, color: 0xffffff, breaks: true, sfx: 'slam-huge', onHit() { F.dealt += 22; } }); // they come up through the floor round the chair
      G.cam?.frame?.({ dist: 2.2, height: 2.4, fov: 4 }, 3, { in: .5, out: .9 }); A.sfx('pipe-run', { vol: .55 });
      yield LEAD - .12; A.pose('snap', .12); yield .12; ok = true; b.cds.pipes = G.t + .7; A.shake(.5, .4); G.cam?.kick?.(0, 0, 1);   // a snap of the fingers, eyes still closed
      if (tea) { A.say('Oh. The teapot.'); G.save.teapot = 1; G.saveNow?.(); G.bus.emit('secret', { id: 'teapot' }); }
      yield .5; A.recover(); A.pose('slump', .35); G.bus.emit('bossStatus', { status: 'available' }); yield 1.2; A.strikes = 0;
    } finally { if (!ok) { b.cds.pipes = G.t + 4; if (F.on) F.abort(); G.bus.emit('bossStatus', { status: 'available' }); } }
  }
};
