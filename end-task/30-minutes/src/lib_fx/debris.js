// FX (S14): real bouncing pieces: wood, glass, keycaps, paper, cards, money, paperclips. They stay on the carpet, and the chair kicks them up again.
import * as THREE from 'three';
import { R, pick, TAU } from './sprites.js';
const V = new THREE.Vector3(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
const SHEET = { memo: 0, table: 1, notice: 2, chart: 3, spade: 4, heart: 5, bill: 6, badge: 7 }, NAMES = { paper: ['sheet', [0, 1, 2, 3]], card: ['sheet', [4, 5]], money: ['sheet', [6]] };
function sheetTex() {
  const W = 128, H = 176, c = document.createElement('canvas'); c.width = W * 4; c.height = H * 2; const g = c.getContext('2d'); const cell = (i, bg, f) => { g.save(); g.translate((i % 4) * W, (i >> 2) * H); g.beginPath(); g.rect(0, 0, W, H); g.clip(); g.fillStyle = bg; g.fillRect(0, 0, W, H); f(); g.restore(); }; const lines = (y0, y1) => { g.fillStyle = '#8d93a3'; for (let y = y0; y < y1; y += 8) g.fillRect(14, y, 100 * R(.6, 1), 3); };
  cell(0, '#f7f6f2', () => { g.fillStyle = '#23262e'; g.font = 'bold 17px Arial'; g.fillText('MEMO', 14, 28); lines(42, 160); });
  cell(1, '#fbfcfb', () => { g.fillStyle = '#1f7a45'; g.fillRect(0, 0, W, 18); g.strokeStyle = '#b9c4bd'; for (let x = 0; x < W; x += 21) { g.beginPath(); g.moveTo(x, 18); g.lineTo(x, H); g.stroke(); } for (let y = 18; y < H; y += 11) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } g.fillStyle = '#c33'; g.fillRect(63, 62, 21, 11); g.fillRect(84, 117, 21, 11); });
  cell(2, '#fbf7ee', () => { g.fillStyle = '#a01420'; g.font = 'bold 15px Arial'; g.fillText('NOTICE', 14, 26); lines(38, 118); g.translate(64, 138); g.rotate(-.2); g.strokeStyle = g.fillStyle = '#c4121f'; g.lineWidth = 3; g.strokeRect(-46, -14, 92, 27); g.font = 'bold 17px Impact,Arial'; g.textAlign = 'center'; g.fillText('LAID OFF', 0, 7); });
  cell(3, '#f8f8fb', () => { [['#2c5fd8', 0, 3.7], ['#e8a020', 3.7, 5], ['#c8354a', 5, 6.283]].forEach(([k, a, b]) => { g.fillStyle = k; g.beginPath(); g.moveTo(64, 66); g.arc(64, 66, 42, a, b); g.fill(); }); lines(124, 164); });
  const card = (i, s, col, n) => cell(i, '#fdfdfb', () => { g.strokeStyle = '#444'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, W - 3, H - 3); g.fillStyle = col; g.font = 'bold 34px Georgia'; g.fillText(n, 10, 36); g.font = '84px Georgia'; g.textAlign = 'center'; g.fillText(s, 64, 116); }); card(4, '♠', '#15161c', 'A'); card(5, '♥', '#e8202e', 'K');
  cell(6, '#9fc7a0', () => { g.translate(64, 88); g.rotate(Math.PI / 2); g.strokeStyle = g.fillStyle = '#1f5a36'; g.lineWidth = 5; g.strokeRect(-80, -56, 160, 112); g.beginPath(); g.ellipse(0, 0, 30, 38, 0, 0, TAU); g.fill(); g.font = 'bold 26px Georgia'; g.fillText('100', -70, -26); g.fillText('100', 26, 44); g.fillStyle = '#cfe6cd'; for (const [x, y] of [[-14, -16], [2, -16], [-14, 2], [2, 2]]) g.fillRect(x, y, 13, 15); });
  cell(7, '#eef2f8', () => { g.fillStyle = '#2353c9'; g.fillRect(0, 0, W, 40); g.fillStyle = '#9aa7bd'; g.fillRect(34, 54, 60, 62); g.fillStyle = '#e9cdb5'; g.beginPath(); g.arc(64, 80, 16, 0, TAU); g.fill(); g.fillStyle = '#333'; g.fillRect(22, 128, 84, 7); g.fillRect(36, 142, 56, 5); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export function makeDebris(G) {
  const kinds = {}, all = [], group = new THREE.Group(), mtx = new THREE.Matrix4(), sc = new THREE.Vector3(), col = new THREE.Color(), kick = []; group.name = 'fx-debris';
  const add = (name, geo, mat, max, o) => { const m = new THREE.InstancedMesh(geo, mat, max); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mtx.makeScale(0, 0, 0); for (let i = 0; i < max; i++) { m.setMatrixAt(i, mtx); m.setColorAt(i, col.set(0xffffff)); } m.count = 1; m.frustumCulled = false; m.castShadow = !!o.shadow; m.receiveShadow = true; group.add(m); return all[all.push(kinds[name] = { m, max, head: 0, items: [], o }) - 1]; };
  const flat = g => { g.rotateX(-Math.PI / 2); return g; };
  add('chunk', new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: .75 }), 240, { rest: .32, size: [.06, .26], cols: [0x6b4a30, 0x7d5a3c, 0x3b3d45, 0x9a9ca3], shadow: true });
  { const g = new THREE.ExtrudeGeometry(new THREE.Shape([[-.5, -.42], [.55, -.2], [.05, .6]].map(p => new THREE.Vector2(...p))), { depth: .07, bevelEnabled: false }); g.center(); add('glass', flat(g), new THREE.MeshStandardMaterial({ roughness: .06, metalness: .25, emissive: 0x16324a, emissiveIntensity: .5 }), 220, { rest: .3, size: [.08, .32], cols: [0xcfe9ff, 0xe8f6ff, 0x9fd0ff], flat: true }); }
  { const g = new THREE.CylinderGeometry(.36, .52, .55, 4, 1); g.rotateY(Math.PI / 4); add('key', g, new THREE.MeshStandardMaterial({ roughness: .5 }), 120, { rest: .45, size: [.06, .1], cols: [0x1b1c20, 0x26282e, 0xd9dade] }); }
  { const g = flat(new THREE.PlaneGeometry(.727, 1)), mat = new THREE.MeshStandardMaterial({ map: sheetTex(), side: THREE.DoubleSide, roughness: .9 }), k = add('sheet', g, mat, 320, { rest: .05, size: [.3, .36], cols: [0xffffff], flat: true, sheet: true }); k.cell = new THREE.InstancedBufferAttribute(new Float32Array(640), 2); g.setAttribute('aCell', k.cell);
    mat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aCell;').replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv=(vMapUv+aCell)*vec2(.25,.5);\n#endif'); }; }
  { const pts = [new THREE.Vector3(.12, 0, -.2)], arc = (cx, cy, r, a, b) => { for (let i = 0; i <= 8; i++) { const q = a + (b - a) * i / 8; pts.push(new THREE.Vector3(cx + Math.cos(q) * r, 0, cy + Math.sin(q) * r)); } }; arc(0, .3, .12, 0, Math.PI); arc(.04, -.36, .16, Math.PI, TAU); pts.push(new THREE.Vector3(.2, 0, .36)); add('clip', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', .1), 32, .028, 4), new THREE.MeshStandardMaterial({ metalness: 1, roughness: .22 }), 140, { rest: .4, size: [.18, .34], cols: [0xffffff, 0xcfd6e2, 0x9fc4ff], flat: true }); }
  function debris(kind, pos, o = {}) {
    let name = kind, cells = null; if (NAMES[kind]) [name, cells] = NAMES[kind]; else if (SHEET[kind] !== undefined) { name = 'sheet'; cells = [SHEET[kind]]; } const k = kinds[name]; if (!k || !pos) return;
    const n = Math.min(o.n === undefined ? 6 : o.n, 60), sp = o.speed || 4, sz = o.size || k.o.size, cs = o.colors || (o.color !== undefined ? [o.color] : k.o.cols), dir = o.dir, sw = dir ? .45 : 1;
    for (let j = 0; j < n; j++) {
      const i = k.head; k.head = (i + 1) % k.max; k.m.count = Math.max(k.m.count, i + 1); const d = k.items[i] || (k.items[i] = { p: new THREE.Vector3(), v: new THREE.Vector3(), q: new THREE.Quaternion(), w: new THREE.Vector3(), s: new THREE.Vector3() }), a = R(TAU), s = R(.35, 1) * sp;
      d.p.set(pos.x + R(-.3, .3), Math.max(.05, (pos.y || 0) + R(-.1, .4)), pos.z + R(-.3, .3)); d.v.set(Math.cos(a) * s * sw, R(.2, 1) * s + 1, Math.sin(a) * s * sw); if (dir) { d.v.x += dir.x * s; d.v.y += (dir.y || 0) * s; d.v.z += dir.z * s; }
      d.q.set(R(-1, 1), R(-1, 1), R(-1, 1), R(.1, 1)).normalize(); d.w.set(R(-14, 14), R(-14, 14), R(-14, 14)); const z = R(sz[0], sz[1]); if (name === 'chunk') d.s.set(z * R(.5, 1.4), z * R(.3, .8), z); else d.s.setScalar(z);
      d.on = true; d.sleep = false; d.rest = 0; d.life = o.life || R(35, 70); d.ph = R(TAU); k.m.setColorAt(i, col.set(pick(cs))); k.m.instanceColor.needsUpdate = true; if (k.cell) { const c = pick(cells || [0]); k.cell.setXY(i, c % 4, 1 - (c >> 2)); k.cell.needsUpdate = true; }
    }
  }
  const lookKick = b => { if (b && b.pos && b.vel) { const s = Math.hypot(b.vel.x, b.vel.z); if (s > 1.2) kick.push([b.pos.x, b.pos.z, b === G.boss ? 1.5 : .55, b.vel.x, b.vel.z, s]); } };
  function step(dt) {
    if (dt <= 0) return; kick.length = 0; lookKick(G.boss); lookKick(G.emp); const X = (G.arena && G.arena.hx || 18) + .6, Z = (G.arena && G.arena.hz || 13) + .6;
    for (const k of all) {
      const sheet = k.o.sheet; let dirty = false;
      for (let i = 0; i < k.m.count; i++) {
        const d = k.items[i]; if (!d || !d.on) continue; d.life -= dt;
        if (d.sleep && d.life > 1) { for (const q of kick) { const dx = d.p.x - q[0], dz = d.p.z - q[1]; if (dx * dx + dz * dz < q[2] * q[2]) { const l = Math.hypot(dx, dz) + .1, s = q[5]; d.sleep = false; d.rest = 0; d.v.set(dx / l * s * .35 + q[3] * .3, sheet ? R(.8, 2.2) : R(.5, 1.6), dz / l * s * .35 + q[4] * .3); d.w.set(R(-6, 6), R(-6, 6), R(-6, 6)); } } if (d.sleep) continue; }
        dirty = true; if (d.life <= 0) { d.on = false; k.m.setMatrixAt(i, mtx.makeScale(0, 0, 0)); continue; }
        if (sheet) { d.v.multiplyScalar(Math.exp(-dt * (1.6 + d.v.length() * .25))); d.v.y -= 3.4 * dt; d.ph += dt * 5; if (d.p.y > .15) { d.v.x += Math.cos(d.ph) * 5 * dt; d.v.z += Math.sin(d.ph * .8) * 5 * dt; } } else d.v.y -= 15 * dt;
        d.p.addScaledVector(d.v, dt); if (Math.abs(d.p.x) > X) { d.p.x = Math.sign(d.p.x) * X; d.v.x *= -.5; } if (Math.abs(d.p.z) > Z) { d.p.z = Math.sign(d.p.z) * Z; d.v.z *= -.5; }
        const wl = d.w.length(); if (wl > .01) { Q.setFromAxisAngle(V.copy(d.w).divideScalar(wl), wl * dt); d.q.premultiply(Q); }
        const half = sheet ? .02 + (i % 9) * .0016 : k.o.flat ? .025 : d.s.y * .5;
        if (d.p.y < half) { // land, slide, lie down flat on the nearest side
          d.p.y = half; if (d.v.y < 0) d.v.y *= -k.o.rest; if (d.v.y < .5) d.v.y = 0; const f = Math.exp(-dt * (sheet ? 5 : 7)); d.v.x *= f; d.v.z *= f; d.w.multiplyScalar(Math.exp(-dt * 14));
          V.set(0, 1, 0).applyQuaternion(Q2.copy(d.q).invert()); const ax = Math.abs(V.x), ay = Math.abs(V.y), az = Math.abs(V.z); if (k.o.flat || (ay >= ax && ay >= az)) V.set(0, V.y < 0 ? -1 : 1, 0); else if (ax > az) V.set(Math.sign(V.x), 0, 0); else V.set(0, 0, Math.sign(V.z));
          V.applyQuaternion(d.q).normalize(); Q.setFromUnitVectors(V, UP); Q2.identity().slerp(Q, 1 - Math.exp(-dt * 16)); d.q.premultiply(Q2).normalize(); if (d.v.lengthSq() < .02) { d.rest += dt; if (d.rest > .5) d.sleep = true; }
        }
        sc.copy(d.s); if (d.life < 1) sc.multiplyScalar(Math.max(d.life, .001)); k.m.setMatrixAt(i, mtx.compose(d.p, d.q, sc));
      }
      if (dirty) k.m.instanceMatrix.needsUpdate = true;
    }
  }
  return { group, debris, step, clear() { for (const k of all) { k.head = 0; mtx.makeScale(0, 0, 0); for (let i = 0; i < k.m.count; i++) { k.m.setMatrixAt(i, mtx); if (k.items[i]) k.items[i].on = false; } k.m.instanceMatrix.needsUpdate = true; k.m.count = 1; } } };
}
