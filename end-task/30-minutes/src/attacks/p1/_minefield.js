// The board of MINESWEEPER (s22): rules + look. Rules run without a browser too (tests), the look only exists where there is one.
// Ticked by src/systems/minefield.js so the last blasts and the flagged duds outlive the attack.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const C = 2.6, NX = 13, NZ = 10, N = NX * NZ;
export const cx = i => ((i % NX) - (NX - 1) / 2) * C, cz = i => (((i / NX) | 0) - (NZ - 1) / 2) * C;
export const cellAt = (x, z) => { const a = Math.round(x / C + (NX - 1) / 2), b = Math.round(z / C + (NZ - 1) / 2); return a < 0 || b < 0 || a >= NX || b >= NZ ? -1 : b * NX + a; };
const AR = []; for (let i = 0; i < N; i++) { const r = [], a = i % NX, b = (i / NX) | 0; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) if ((p || q) && a + p >= 0 && b + q >= 0 && a + p < NX && b + q < NZ) r.push((b + q) * NX + a + p); AR.push(r); }
export const around = i => AR[i];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = k => 1 - (1 - k) ** 3, D = (i, x, z) => Math.hypot(cx(i) - x, cz(i) - z);
const HOT = 0xffae3b, MAXM = 48, VOX = 420;

class Field {
  constructor() {
    this.mine = new Uint8Array(N); this.open = new Float32Array(N); this.flag = new Uint8Array(N); this.num = new Uint8Array(N); this.gone = new Uint8Array(N);
    this.boom = new Float32Array(N); this.y = new Float32Array(N); this.vy = new Float32Array(N); this.pop = new Float32Array(N); this.duds = [];
    this.on = false; this.view = null; this.face = 'smile'; this.level = 0; this.flags = 0; this.t = 0; this.q = -1; this.killer = -1;
  }
  // ---------------------------------------------------------------- rules
  begin(G, b, A) {
    this.gen = (this.gen || 0) + 1; this.G = G; this.lastBoom = 0; this.gt = G.t; this.A = A; this.on = true; this.t = 0; this.x0 = b.pos.x; this.z0 = b.pos.z; this.face = 'smile'; this.level = 0; this.flags = 0; this.q = -1; this.killer = -1; this.fade = 0; this.ending = -1; this.lit = false; this.cur = null;
    for (const a of [this.mine, this.open, this.flag, this.num, this.gone, this.y, this.vy, this.pop]) a.fill(0); this.boom.fill(-1);
    this.yaw = Math.round(b.yaw / (Math.PI / 2)) * Math.PI / 2;
    const e = G.emp; if (e) { const i = cellAt(e.pos.x, e.pos.z); if (i >= 0) this.open[i] = .3; }   // the first click is safe
    this.view?.begin(this);
  }
  get left() { let n = 0; for (let i = 0; i < N; i++) if (this.mine[i] && !this.gone[i] && !this.flag[i]) n++; return n; }
  crowd(i) { let n = this.mine[i]; for (const j of AR[i]) n += this.mine[j]; return n; }
  lay(n, x, z, spread, A) { // under closed squares only, never so many that there's no way out
    const G = this.G, e = G.emp, B = G.boss.pos, own = e ? cellAt(e.pos.x, e.pos.z) : -1, bc = cellAt(B.x, B.z), fx = Math.sin(G.boss.yaw), fz = Math.cos(G.boss.yaw), back = i => { const x = cx(i) - B.x, z = cz(i) - B.z; return x * fx + z * fz < .8 && Math.hypot(x, z) < 7.5; }; let put = 0;   // none behind the chair: that's where the player looks from
    for (let k = 0; k < n; k++) {
      let best = -1, bs = -1;
      for (let i = 0; i < N; i++) {
        if (this.mine[i] || this.open[i] || i === own || i === bc || back(i)) continue;
        const d = D(i, x, z), w = (Math.exp(-(d * d) / (spread * spread)) + .035) * A.rand(.12, 1);
        if (w <= bs) continue;
        if (this.crowd(i) >= 5) continue; let ok = true; for (const j of AR[i]) if (this.crowd(j) >= 5) { ok = false; break; } if (!ok) continue;
        bs = w; best = i;
      }
      if (best < 0) break;
      this.mine[best] = 1; put++; this.vy[best] = 1.6; for (const j of AR[best]) { this.num[j]++; this.vy[j] += .25; if (this.open[j]) this.dirty = true; }
    }
    return put;
  }
  reveal(e) { // squares open up round whoever stands on the board: blank = nothing near, a number = that many next to it
    const i = cellAt(e.pos.x, e.pos.z); if (i < 0) return;
    if (!this.mine[i] && !this.open[i]) this.openCell(i);
    for (const j of AR[i]) if (!this.mine[j] && !this.open[j] && this.A.rand() < .16) this.openCell(j);
  }
  openCell(i) { this.G.sfx?.('mine-tile', { pos: { x: cx(i), y: 0, z: cz(i) }, vol: .4, rate: 1.2 }); this.open[i] = .001; this.pop[i] = .001; this.dirty = true; if (!this.num[i]) for (const j of AR[i]) if (!this.mine[j] && !this.open[j]) { this.open[j] = .001; this.pop[j] = .001; } }
  step(A, e) {
    if (!e || e.dead) return; if ((this.rt = (this.rt || 0) - this.G.dt) <= 0) { this.rt = .1; this.reveal(e); let o = 0; for (let i = 0; i < N; i++) if (this.open[i]) o++; for (let k = 0; k < 3 && o < 40; k++) { const i = Math.min(N - 1, A.rand(0, N) | 0); if (!this.mine[i] && !this.open[i]) { this.open[i] = this.pop[i] = .001; o++; } } }
    const i = cellAt(e.pos.x, e.pos.z);
    if (i >= 0 && this.mine[i] && !this.flag[i] && this.boom[i] < 0 && Math.abs(e.pos.x - cx(i)) < C * .42 && Math.abs(e.pos.z - cz(i)) < C * .42) { // stepped on it: that one, and everything it touches
      this.fuse(i, .45, 15, 'STEPPED ON IT'); this.G.sfx?.('mine-tick', { pos: { x: cx(i), y: 0, z: cz(i) }, rate: 1.5 }); let n = 0;
      const seen = new Set([i]), qu = [[i, .45]];
      while (qu.length && n < 6) { const [a, t] = qu.shift(); for (const j of AR[a]) if (this.mine[j] && !this.flag[j] && !seen.has(j) && this.boom[j] < 0 && n < 6) { seen.add(j); n++; this.fuse(j, t + .16, 12, 'CHAIN REACTION'); qu.push([j, t + .16]); } }
      this.G.bus?.emit('mineChain', { n: n + 1 });
    }
  }
  fuse(i, delay, dmg, why) {
    this.boom[i] = this.t + delay; const x = cx(i), z = cz(i), gen = this.gen;
    this.A.strike({ shape: 'rect', at: { x, z }, yaw: 0, len: C - .12, w: C - .12, delay, dur: .1, dmg, kb: 5.5, mark: false, group: 'mines', gap: .5, fx: false, breaks: true, color: HOT, why,
      onImpact: th => { if (gen === this.gen) this.blow(i, th); }, onHit: () => { if (gen === this.gen) { this.killer = i; this.face = 'dead'; } } });
  }
  plant(e) { // a flag on the nearest one they could walk into. It stays when the board goes
    let best = -1, bd = 4.4; for (let i = 0; i < N; i++) if (this.mine[i] && !this.flag[i] && this.boom[i] < 0) { const d = D(i, e.pos.x, e.pos.z); if (d < bd) { bd = d; best = i; } }
    if (best < 0) return false; this.flag[best] = 1; this.flags++; this.vy[best] = 2; this.dirty = true;
    this.duds.push({ x: cx(best), z: cz(best), i: best, t: 0, life: 15, fuse: -1 }); if (this.duds.length > 6) this.duds.shift(); return true;
  }
  click(x, z) { let i = cellAt(clamp(x, -16.8, 16.8), clamp(z, -12.9, 12.9)); if (i < 0) i = (N / 2) | 0; this.cur = i; this.clickT = this.t; this.lit = true; for (const j of AR[i]) this.vy[j] -= 1.2; this.vy[i] = -3; }
  detonate(A) {
    const c = this.cur, x = cx(c), z = cz(c); let end = 0; this.mine[c] = 1; this.flag[c] = 0; this.gone[c] = 0; // the last click isn't free
    for (let i = 0; i < N; i++) if (this.mine[i] && !this.flag[i] && this.boom[i] < 0) {
      const d = D(i, x, z), t = .42 + Math.min(d, 8) / 8.6 + Math.max(0, d - 8) / 24; this.fuse(i, t, 15, d < 1 ? 'STOOD ON THE CLICK' : 'ROLLED AWAY'); if (t > end) end = t;
    }
    this.lastBoom = this.t + end; return end;
  }
  ask(e) { const i = cellAt(e.pos.x, e.pos.z); if (i >= 0 && i !== this.q) { this.q = i; this.vy[i] += 1.2; this.dirty = true; } }
  last(A, e, delay) {
    const i = Math.max(0, cellAt(e.pos.x, e.pos.z)), x = cx(i), z = cz(i), gen = this.gen; this.q = i; this.qAt = this.t + delay; this.boom[i] = this.qAt; this.gone[i] = 0; this.lastBoom = Math.max(this.lastBoom || 0, this.qAt);
    A.strike({ shape: 'circle', at: { x, z }, r: 2.35, delay, dur: .12, dmg: 26, kb: 9, mark: true, group: 'mines', gap: .2, fx: 'explosion', breaks: true, color: HOT, why: 'FORGOT ONE', onImpact: th => { if (gen === this.gen) this.blow(i, th, 1.7); }, onHit: () => { this.killer = i; this.face = 'dead'; } });
  }
  blow(i, th, big = 1) {
    this.gone[i] = 1; this.open[i] = Math.max(this.open[i], .3); this.pop[i] = Math.max(this.pop[i], .001); this.vy[i] = 11 * big ** .4; this.q = this.q === i ? -1 : this.q; this.dirty = true;
    const G = this.G, x = cx(i), z = cz(i), b = G.boss.pos, e = G.emp?.pos || b, near = Math.min(Math.hypot(b.x - x, b.z - z), Math.hypot(e.x - x, e.z - z));
    for (let j = 0; j < N; j++) { if (j === i || this.gone[j]) continue; const d = D(j, x, z); if (d < 7) this.vy[j] += 3.4 * big / (1 + d * .55); }
    this.view?.burst(x, z, big); G.sfx?.('mine-blast', { pos: { x, y: 0, z }, vol: clamp(1 - near / 30, .25, .9) * (big > 1 ? 1 : .7), rate: (big > 1 ? .75 : .95) + (G.rng ? G.rng() : .5) * .25 });
    G.shake?.(clamp((big > 1 ? .55 : .3) - near * .02, .04, .6), .2);
    if (near < 9 && big === 1) G.fx?.spawn?.('dust', { x, y: .1, z }, { r: 1.4, color: 0xb8b0a0 });
    if (near < 12) G.fx?.light?.({ x, y: 1.6, z }, 0xffa040, big > 1 ? 60 : 30, .22);
  }
  bestTime(G, e) { if (e.minesweeperChamp) return; // nobody has ever survived the whole board. If somebody does, it's a high score and they get the glasses
    this.best = e; e.minesweeperChamp = true; this.view?.shades(e); G.bus?.emit('secret', { id: 'minesweeper_champ', emp: e }); if (G.chat) { G.chat('system', 'New fastest time for EXPERT level. Please enter your name.', { now: true }); G.chat(e.def?.id, 'Anonymous', { delay: 1.4, react: { laugh: 3 } }); } }
  end(delay = 0) { this.ending = this.t + delay; }
  abort() { this.end(0); this.q = -1; for (let i = 0; i < N; i++) if (this.boom[i] > this.t) this.boom[i] = -1; this.lastBoom = 0; }
  clear() { this.on = false; this.duds.length = 0; this.view?.hide(); }
  update(G, dt) {
    if (this.view?.warm > 0 && --this.view.warm === 0) { this.view.warm = 1; this.view.unwarm(); }
    if (!this.on && !this.duds.length) { if (this.view?.busy) this.view.update(this, dt); return; }
    dt = clamp(G.t - (this.gt ?? G.t), 0, .1); this.gt = G.t; this.t += dt;   // the fight's clock, so the picture and the blow never drift apart (hit-stop, slow motion)
    if (this.on) {
      if (this.lit && !this.fade && this.t - this.clickT < 1) for (let i = 0; i < N; i++) if (!this.mine[i] && !this.open[i] && this.t - this.clickT > D(i, cx(this.cur), cz(this.cur)) / 55) this.open[i] = this.pop[i] = .001;
      for (let i = 0; i < N; i++) {
        if (this.open[i]) this.open[i] += dt; if (this.pop[i]) { this.pop[i] += dt; if (this.gone[i]) { this.vy[i] -= 26 * dt; this.y[i] += this.vy[i] * dt; } }
        if (!this.pop[i]) { this.vy[i] += (-this.y[i] * 190 - this.vy[i] * 13) * dt; this.y[i] += this.vy[i] * dt; }
      }
      if (this.ending >= 0 && this.t > Math.max(this.ending, (this.lastBoom || 0) + .25)) { this.fade += dt; if (this.fade > .95) { this.on = false; } }
    }
    // what was flagged is still there. Walk into it, roll the chair over it, or hit it with something
    const e = G.emp;
    for (let k = this.duds.length - 1; k >= 0; k--) {
      const d = this.duds[k]; d.t += dt; d.life -= dt; if (this.on && !this.fade) continue;
      const near = p => p && Math.hypot(p.x - d.x, p.z - d.z);
      if (d.fuse < 0 && ((e && !e.dead && near(e.pos) < .85) || near(G.boss?.pos) < 1.25 || d.hit)) {
        d.fuse = this.t + .38; G.sfx?.('mine-tick', { pos: { x: d.x, y: 0, z: d.z }, rate: 1.6 });
        this.A.strike({ shape: 'circle', at: { x: d.x, z: d.z }, r: 2.2, delay: .38, dur: .1, dmg: 20, kb: 8, mark: true, fx: 'explosion', breaks: true, color: HOT, onImpact: () => { this.view?.burst(d.x, d.z, 1.4); G.sfx?.('mine-blast', { pos: { x: d.x, y: 0, z: d.z } }); G.shake?.(.35, .2); G.bus?.emit('dudBlown', { emp: e }); } });
      }
      if ((d.fuse > 0 && this.t >= d.fuse) || d.life <= 0) this.duds.splice(k, 1);
    }
    this.view?.update(this, dt);
  }
  impact(d) { if (d && d.th?.atk?.id === 'minesweeper') return; if (this.duds.length && (!this.on || this.fade)) for (const u of this.duds) if (Math.hypot(u.x - d.x, u.z - d.z) < (d.r || 1) + .7) u.hit = true; }
}
export const MF = new Field();

// ------------------------------------------------------------------ look
const DIG = { 1: '00100011000010000100001000010001110', 2: '01110100010000100110010001000011111', 3: '11110000010000101110000010000111110', 4: '00010001100101010010111110001000010', 5: '11111100001111000001000011000101110', 6: '00110010001000011110100011000101110', 7: '11111000010001000100010000100001000', 8: '01110100011000101110100011000101110', 9: '01110100011000101111000010001001100', 0: '01110100011001110101110011000101110', '?': '01110100010000100110001000000000100' };
const COL = ['', '#1626ff', '#0c8a1c', '#ff1a1a', '#0a0a96', '#96100a', '#0a9090', '#101010', '#707070'];
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color(), _e = new THREE.Euler();

function glyph(g, ch, x, y, w, col) { const s = DIG[ch], u = w / 5; g.fillStyle = col; for (let i = 0; i < 35; i++) if (s[i] === '1') g.fillRect(x + (i % 5) * u, y + ((i / 5) | 0) * u, u + .6, u + .6); }
function mineIcon(g, x, y, r, col = '#0a0a0a') { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); const w = r * .24; g.fillRect(x - r * 1.5, y - w / 2, r * 3, w); g.fillRect(x - w / 2, y - r * 1.5, w, r * 3); g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.fillRect(-r * 1.3, -w / 2, r * 2.6, w); g.fillRect(-w / 2, -r * 1.3, w, r * 2.6); g.restore(); g.fillStyle = '#fff'; g.fillRect(x - r * .5, y - r * .5, r * .4, r * .4); }
function atlas() {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S * 4; const g = c.getContext('2d');
  for (let k = 0; k < 16; k++) {
    const x = (k % 4) * S, y = ((k / 4) | 0) * S; g.save(); g.beginPath(); g.rect(x, y, S, S); g.clip();
    g.fillStyle = k === 10 ? '#e01208' : k === 13 ? '#1a1512' : '#a9a9a4'; g.fillRect(x, y, S, S);
    if (k !== 13) for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},${Math.random() * .05})`; g.fillRect(x + Math.random() * S, y + Math.random() * S, 3 + Math.random() * 40, 1.5); }
    g.strokeStyle = '#6b6b68'; g.lineWidth = 7; g.strokeRect(x + 1, y + 1, S - 2, S - 2);
    if (k >= 1 && k <= 8) { glyph(g, k, x + 71, y + 49, 114, 'rgba(0,0,0,.28)'); glyph(g, k, x + 66, y + 44, 114, COL[k]); }
    if (k === 9 || k === 10) mineIcon(g, x + 128, y + 128, 62);
    if (k === 12) glyph(g, '?', x + 66, y + 44, 114, '#101010');
    if (k === 13) { const r = g.createRadialGradient(x + 128, y + 128, 8, x + 128, y + 128, 150); r.addColorStop(0, '#ff8a2a'); r.addColorStop(.16, '#7a2408'); r.addColorStop(.45, '#17110e'); r.addColorStop(1, '#3a3632'); g.fillStyle = r; g.fillRect(x, y, S, S); g.strokeStyle = '#050403'; g.lineWidth = 5; for (let i = 0; i < 9; i++) { let a = Math.random() * 7, px = x + 128, py = y + 128; g.beginPath(); g.moveTo(px, py); for (let j = 0; j < 5; j++) { a += (Math.random() - .5) * .9; px += Math.cos(a) * 30; py += Math.sin(a) * 30; g.lineTo(px, py); } g.stroke(); } }
    g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function tileGeo() { // the famous bevel: light from the top left, whatever the room says
  const h = C / 2 - .025, b = .2, y = .09, P = [], NN = [], K = [], I = []; let n = 0;
  const quad = (p, nx, ny, nz, c) => { for (const v of p) { P.push(...v); NN.push(nx, ny, nz); K.push(c, c, c * .985); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; };
  const a = [-h, 0, -h], B = [h, 0, -h], c = [h, 0, h], d = [-h, 0, h], a1 = [-h + b, y, -h + b], b1 = [h - b, y, -h + b], c1 = [h - b, y, h - b], d1 = [-h + b, y, h - b], r = Math.SQRT1_2;
  quad([a1, d1, c1, b1], 0, 1, 0, .62); quad([a, a1, b1, B], 0, r, -r, 1.25); quad([a, d, d1, a1], -r, r, 0, 1.15); quad([d, c, c1, d1], 0, r, r, .2); quad([c, B, b1, c1], r, r, 0, .24); quad([a, B, c, d], 0, -1, 0, .16);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(NN, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); return g;
}
function mineGeo() {
  const L = [new THREE.SphereGeometry(.5, 24, 14)], dirs = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1], [1, 1, 1], [-1, 1, 1], [1, 1, -1], [-1, 1, -1], [1, -1, 1], [-1, -1, 1], [1, -1, -1], [-1, -1, -1]];
  for (const v of dirs) { const k = new THREE.CylinderGeometry(.045, .1, .34, 8, 1, true); k.translate(0, .6, 0); k.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...v).normalize())); L.push(k); }
  return mergeGeometries(L);
}
const heatAttr = (geo, n) => { const h = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); h.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aHeat', h); return h; };
function hot(mat, key, self = .1) { // aHeat: 0 cold, 1 about to go, above 1 = NOW
  mat.onBeforeCompile = s => {
    s.vertexShader = 'attribute float aHeat; varying float vHeat;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vHeat=aHeat;');
    s.fragmentShader = 'varying float vHeat;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n float hh=min(vHeat,1.); totalEmissiveRadiance += diffuseColor.rgb*${self.toFixed(3)} + mix(vec3(1.,.36,.05),vec3(1.,.72,.34),hh)*hh*hh*1.5 + vec3(1.,.9,.7)*max(0.,vHeat-1.)*5.;`);
  }; mat.customProgramCacheKey = () => 'mf-' + key; return mat;
}

export class View {
  constructor(G) {
    this.G = G; const g = this.g = new THREE.Group(); g.name = 'minefield'; g.visible = false; this.busy = false;
    const inst = (geo, mat, n, shadow) => { const m = new THREE.InstancedMesh(geo, mat, n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = !!shadow; m.receiveShadow = true; m.count = 0; g.add(m); return m; };
    const tg = tileGeo(); this.th = heatAttr(tg, N); this.tiles = inst(tg, hot(new THREE.MeshStandardMaterial({ vertexColors: true, color: 0xb4b2ab, roughness: .42, metalness: .05 }), 'tile', .12), N, true);
    // opened squares: number, mine, scorch
    const ng = new THREE.PlaneGeometry(C - .02, C - .02); ng.rotateX(-Math.PI / 2); this.cell = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2); this.cell.setUsage(THREE.DynamicDrawUsage); ng.setAttribute('aCell', this.cell); this.nh = heatAttr(ng, N);
    const nm = new THREE.MeshStandardMaterial({ map: atlas(), roughness: .5, metalness: 0 }); nm.onBeforeCompile = s => {
      s.vertexShader = 'attribute vec2 aCell; attribute float aHeat; varying float vHeat;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vMapUv=(vMapUv+aCell)*.25; vHeat=aHeat;');
      s.fragmentShader = 'varying float vHeat;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb*(.16+vHeat*2.6);');
    }; nm.customProgramCacheKey = () => 'mf-num'; this.nums = inst(ng, nm, N, false);
    const mg = mineGeo(); this.mh = heatAttr(mg, MAXM + 8); this.mines = inst(mg, hot(new THREE.MeshStandardMaterial({ color: 0x0b0b0d, roughness: .16, metalness: .75 }), 'mine', .02), MAXM + 8, true);
    // the blast is made of pixels
    const vg = new THREE.BoxGeometry(1, 1, 1); this.vox = inst(vg, new THREE.MeshBasicMaterial({ color: 0xffffff }), VOX, false); this.vox.setColorAt(0, _c.set(0xffffff)); this.vs = []; for (let i = 0; i < VOX; i++) this.vs.push({ l: 0, L: 1, s: 1, p: new THREE.Vector3(), v: new THREE.Vector3(), r: 0, w: 0, k: 0 }); this.vi = 0;
    // flags
    const pole = new THREE.CylinderGeometry(.05, .05, 1.7, 12); pole.translate(0, .85, 0); const foot = new THREE.CylinderGeometry(.34, .42, .16, 20); foot.translate(0, .08, 0);
    this.poles = inst(mergeGeometries([pole, foot]), new THREE.MeshStandardMaterial({ color: 0x15151a, roughness: .3, metalness: .6 }), 8, true);
    const fs = new THREE.Shape(); fs.moveTo(0, 0); fs.lineTo(.95, .36); fs.lineTo(0, .74); fs.closePath(); const fg = new THREE.ExtrudeGeometry(fs, { depth: .06, bevelEnabled: true, bevelSize: .015, bevelThickness: .015, bevelSegments: 1 }); fg.translate(.03, .92, -.03);
    this.flags = inst(fg, new THREE.MeshStandardMaterial({ color: 0xff1408, emissive: 0xff1408, emissiveIntensity: .7, roughness: .5 }), 8, true);
    // the pointer. Lies over the board as if the floor were the screen, because it is
    const A = [[0, 0], [0, -16], [3.7, -12.4], [6.2, -18.2], [8.6, -17.2], [6.1, -11.4], [11.3, -11.4]], sh = k => { const s = new THREE.Shape(); A.forEach((p, i) => { const x = (p[0] - 4) * k + 4, y = (p[1] + 9) * k - 9; i ? s.lineTo(x, y) : s.moveTo(x, y); }); s.closePath(); return s; };
    const bl = new THREE.ExtrudeGeometry(sh(1), { depth: 1.1, bevelEnabled: true, bevelSize: .55, bevelThickness: .3, bevelSegments: 2 }), wh = new THREE.ExtrudeGeometry(sh(.86), { depth: 1.7, bevelEnabled: true, bevelSize: .1, bevelThickness: .1, bevelSegments: 1 });
    const cur = this.cur = new THREE.Group(), k1 = new THREE.Mesh(bl, new THREE.MeshStandardMaterial({ color: 0x060608, roughness: .3 })), k2 = new THREE.Mesh(wh, new THREE.MeshStandardMaterial({ color: 0xf4f2ea, emissive: 0xfff4dc, emissiveIntensity: .55, roughness: .35 })); k1.castShadow = true; for (const k of [k1, k2]) { k.rotation.x = -Math.PI / 2; k.scale.setScalar(.155); cur.add(k); } g.add(cur);
    // LED counter, smiley, LED clock
    this.pc = document.createElement('canvas'); this.pc.width = 1024; this.pc.height = 256; this.pt = new THREE.CanvasTexture(this.pc); this.pt.colorSpace = THREE.SRGBColorSpace; this.pt.anisotropy = 8;
    this.panel = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 1.9), new THREE.MeshBasicMaterial({ map: this.pt, color: new THREE.Color(1.15, 1.12, 1.05), fog: false })); const back = new THREE.Mesh(new THREE.BoxGeometry(7.8, 2.1, .3), new THREE.MeshStandardMaterial({ color: 0x77756e, roughness: .5 })); back.position.z = -.17; back.castShadow = true; this.panel.add(back); g.add(this.panel);
    // sunglasses for the one who survives an expert board
    const lens = new THREE.BoxGeometry(.085, .05, .02), sg = mergeGeometries([lens.clone().translate(-.05, 0, 0), lens.clone().translate(.05, 0, 0), new THREE.BoxGeometry(.2, .014, .022).translate(0, .024, 0), new THREE.BoxGeometry(.01, .014, .14).translate(-.098, .022, -.07), new THREE.BoxGeometry(.01, .014, .14).translate(.098, .022, -.07)]);
    this.sun = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ color: 0x030304, roughness: .06, metalness: .6 })); this.sun.visible = false; g.add(this.sun);
    G.scene.add(g); this.draw('smile', 0, 0, 0);
    this.warm = 4; g.visible = true; g.position.y = -60; for (const m of [this.tiles, this.nums, this.mines, this.poles, this.flags, this.vox]) m.count = 1; this.sun.visible = true;   // compile everything under the floor while the title is up
  }
  draw(face, n, sec, level) { // redrawn only when something on it changes
    const key = face + n + '|' + sec + '|' + level; if (key === this.pk) return; this.pk = key; const g = this.pc.getContext('2d'), W = 1024, H = 256;
    g.fillStyle = '#b9b7b0'; g.fillRect(0, 0, W, H); const bev = (x, y, w, h, up, t = 9) => { g.fillStyle = up ? '#fbfaf4' : '#6d6b66'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w - t, y + t); g.lineTo(x + t, y + t); g.lineTo(x + t, y + h - t); g.lineTo(x, y + h); g.fill(); g.fillStyle = up ? '#6d6b66' : '#fbfaf4'; g.beginPath(); g.moveTo(x + w, y + h); g.lineTo(x, y + h); g.lineTo(x + t, y + h - t); g.lineTo(x + w - t, y + h - t); g.lineTo(x + w - t, y + t); g.lineTo(x + w, y); g.fill(); };
    bev(0, 0, W, H, true, 12); bev(26, 26, W - 52, H - 52, false, 8);
    const led = (x, v) => { g.fillStyle = '#120000'; g.fillRect(x, 58, 232, 140); bev(x - 6, 52, 244, 152, false, 6); const s = String(clamp(v | 0, 0, 999)).padStart(3, '0'), SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
      for (let i = 0; i < 3; i++) { const X = x + 14 + i * 72, Y = 68, w = 58, h = 120, t = 13; for (const c of 'abcdefg') { g.fillStyle = SEG[s[i]].includes(c) ? '#ff2a12' : '#3a0503'; if (c === 'a') g.fillRect(X + 5, Y, w - 10, t); if (c === 'g') g.fillRect(X + 5, Y + h / 2 - t / 2, w - 10, t); if (c === 'd') g.fillRect(X + 5, Y + h - t, w - 10, t); if (c === 'b') g.fillRect(X + w - t, Y + 5, t, h / 2 - 8); if (c === 'c') g.fillRect(X + w - t, Y + h / 2 + 3, t, h / 2 - 8); if (c === 'f') g.fillRect(X, Y + 5, t, h / 2 - 8); if (c === 'e') g.fillRect(X, Y + h / 2 + 3, t, h / 2 - 8); } } };
    led(58, n); led(W - 290, sec);
    bev(430, 46, 164, 164, face !== 'oh', 10); const X = 512, Y = 128, R = 62; g.fillStyle = '#ffd90a'; g.strokeStyle = '#0a0a0a'; g.lineWidth = 7; g.beginPath(); g.arc(X, Y, R, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#0a0a0a';
    const eye = d => { g.beginPath(); g.arc(X + d, Y - 16, 8, 0, 7); g.fill(); }, cross = d => { g.lineWidth = 7; g.beginPath(); g.moveTo(X + d - 11, Y - 27); g.lineTo(X + d + 11, Y - 5); g.moveTo(X + d + 11, Y - 27); g.lineTo(X + d - 11, Y - 5); g.stroke(); };
    if (face === 'dead') { cross(-23); cross(23); g.beginPath(); g.arc(X, Y + 42, 24, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }
    else if (face === 'cool') { g.fillRect(X - 50, Y - 30, 100, 9); g.beginPath(); g.arc(X - 24, Y - 20, 20, 0, Math.PI); g.fill(); g.beginPath(); g.arc(X + 24, Y - 20, 20, 0, Math.PI); g.fill(); g.beginPath(); g.arc(X, Y + 8, 32, .35, Math.PI - .35); g.stroke(); }
    else if (face === 'oh') { eye(-22); eye(22); g.beginPath(); g.arc(X, Y + 24, 14, 0, 7); g.stroke(); }
    else { eye(-22); eye(22); g.beginPath(); g.arc(X, Y + 2, 34, .35, Math.PI - .35); g.stroke(); }
    g.fillStyle = '#2b2a28'; g.font = 'bold 21px "Tahoma","Verdana",sans-serif'; g.textAlign = 'center'; g.fillText(['BEGINNER', 'INTERMEDIATE', 'EXPERT'][level] || '', X, 241); this.pt.needsUpdate = true;
  }
  begin(M) { this.unwarm(); this.g.visible = true; this.busy = true; this.panelK = 0; this.secT = 0; this.cx = null; }
  unwarm() { if (!this.warm) return; this.warm = 0; this.g.position.y = 0; this.sun.visible = false; this.g.visible = false; }
  hide() { this.g.visible = false; this.busy = false; for (const v of this.vs) v.l = 0; }
  shades(e) { const head = e.rig?.j?.head || e.rig?.joints?.head; if (!head) return; const s = this.sun.clone(); s.visible = true; s.position.set(0, .0965, .101); s.scale.setScalar(.74); head.add(s); }
  burst(x, z, big) {
    const n = big > 1 ? 34 : 15; for (let k = 0; k < n; k++) { const v = this.vs[this.vi = (this.vi + 1) % VOX], a = Math.random() * 6.283, u = Math.random(), r = (1.5 + u * 5.5) * big ** .5; v.L = v.l = .35 + Math.random() * .55 * big; v.s = (.62 - u * .38) * big; v.p.set(x + Math.cos(a) * .4, .3, z + Math.sin(a) * .4); v.v.set(Math.cos(a) * r, 3 + Math.random() * 9 * big ** .4, Math.sin(a) * r); v.r = Math.random() * 6; v.w = (Math.random() - .5) * 9; v.k = k % 4 === 0 ? 1 : 0; } this.busy = true; this.g.visible = true;
  }
  update(M, dt) {
    const t = M.t, G = this.G, live = M.on; let nt = 0, nn = 0, nm = 0; const fz = M.fade || 0, yq = new THREE.Quaternion().setFromAxisAngle(_p.set(0, 1, 0), M.yaw + Math.PI);
    if (live) for (let i = 0; i < N; i++) {
      const x = cx(i), z = cz(i), d = Math.hypot(x - M.x0, z - M.z0), k = clamp((t - d / 44) / .24, 0, 1), out = fz ? clamp((fz - (30 - Math.min(30, d)) / 60) / .3, 0, 1) : 0, on = Math.min(ease(k), 1 - out);
      if (on <= .001) continue; const bt = M.boom[i], rem = bt >= 0 ? bt - t : 9, armed = M.mine[i] && !M.gone[i] && !M.flag[i];
      let h = M.gone[i] ? 0 : bt >= 0 && rem < .75 ? .3 + .7 * clamp(1 - rem / .75, 0, 1) + (rem < .1 ? 1.2 : 0) : armed ? (M.lit ? .42 : .1 + .12 * (Math.sin(t * 7 + i) > .55 ? 1 : 0)) : 0; if (i === M.q) h = Math.max(h, .55 + .25 * Math.sin(t * 26));
      const flip = (1 - on) * Math.PI * (i & 1 ? 1 : -1);
      if (!M.pop[i] || (M.gone[i] && M.pop[i] < 1.3) || M.pop[i] < .22) { // the raised square
        const pk = M.pop[i] && !M.gone[i] ? 1 - M.pop[i] / .22 : 1, fly = M.gone[i] ? M.pop[i] : 0, yy = M.y[i] + Math.sin(on * Math.PI) * 1.1 * (on < 1 ? 1 : 0) + (pk < 1 ? (1 - pk) * .7 : 0);
        if (yy > -.6) { _q.setFromEuler(_e.set(flip + fly * (3 + (i % 5)) * (i & 2 ? 1 : -1), 0, fly * (2 + (i % 3)))); const sc = (fly ? clamp(1.35 - fly, 0, 1) * .92 : 1) * pk; _m.compose(_p.set(x, yy, z), _q, _s.set(sc, sc, sc)); this.tiles.setMatrixAt(nt, _m); this.th.array[nt++] = h; }
      }
      if (M.open[i] || i === M.q) { // what's under it
        const kk = M.gone[i] ? (i === M.killer && M.open[i] < 9 ? 13 : 13) : i === M.q && !M.open[i] ? 12 : i === M.q ? 12 : M.num[i] && M.num[i] < 9 ? M.num[i] : 0; _m.compose(_p.set(x, i === M.q && !M.open[i] ? .16 : .022, z), yq, _s.set(on, 1, on)); this.nums.setMatrixAt(nn, _m); this.cell.setXY(nn, kk % 4, 3 - ((kk / 4) | 0)); this.nh.array[nn++] = M.gone[i] ? clamp(1 - (t - bt) * 1.4, 0, 1) : i === M.q ? .35 + .3 * Math.sin(t * 26) : 0;
      }
      if (armed && (M.lit || bt >= 0) && nm < MAXM) { // and there it is
        const up = clamp((t - (M.lit ? M.clickT : bt - .45)) / .16, 0, 1), sh = clamp(1 - rem / .6, 0, 1) * .07; _q.setFromEuler(_e.set(sh * 3 * Math.sin(t * 50 + i), i, 0)); const sc = .95 * up * (1 + .28 * clamp(1 - rem / .16, 0, 1)); _m.compose(_p.set(x + Math.sin(t * 61 + i) * sh, -.4 + up * .98 + M.y[i] * .6, z + Math.cos(t * 57 + i) * sh), _q, _s.set(sc, sc, sc)); this.mines.setMatrixAt(nm, _m); this.mh.array[nm++] = .14 + .75 * clamp(1 - rem / .22, 0, 1) + (rem < .08 ? 1.2 : 0);
      }
    }
    let nf = 0; for (const u of M.duds) { if (nf >= 8) break; const k = clamp(u.t / .18, 0, 1), el = k < 1 ? k * 1.25 : 1, sc = el * clamp(u.life / .4, 0, 1); _q.setFromAxisAngle(_p.set(0, 1, 0), M.yaw + Math.PI + .25 + Math.sin(t * 2.4 + nf) * .1); _m.compose(_p.set(u.x, .1, u.z), _q, _s.set(sc, sc, sc)); this.poles.setMatrixAt(nf, _m); this.flags.setMatrixAt(nf++, _m); }
    let nv = 0; for (const v of this.vs) { if (v.l <= 0) continue; v.l -= dt; v.v.y -= 17 * dt; v.v.x *= 1 - 1.8 * dt; v.v.z *= 1 - 1.8 * dt; v.p.addScaledVector(v.v, dt); if (v.p.y < .12) { v.p.y = .12; v.v.y *= -.35; } v.r += v.w * dt; const a = 1 - v.l / v.L, sc = v.s * (a < .12 ? .6 + a * 4 : 1.08 - a * a); if (sc <= .02) continue; _q.setFromEuler(_e.set(v.r, v.r * .7, 0)); _m.compose(v.p, _q, _s.set(sc, sc, sc)); this.vox.setMatrixAt(nv, _m);
      if (v.k) _c.setRGB(.36, .35, .33); else if (a < .1) _c.setRGB(13, 9.5, 5); else if (a < .34) _c.setRGB(5.2, 2.1, .32); else if (a < .6) _c.setRGB(2.1, .42, .04); else _c.setRGB(.1, .07, .06); this.vox.setColorAt(nv++, _c); }
    for (const [m, n] of [[this.tiles, nt], [this.nums, nn], [this.mines, nm], [this.poles, nf], [this.flags, nf], [this.vox, nv]]) { m.count = n; if (!n) continue; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    this.th.needsUpdate = this.nh.needsUpdate = this.mh.needsUpdate = this.cell.needsUpdate = true;
    // pointer: follows them while he holds, then it goes down on the square
    const e = G.emp, show = live && !fz && t > .22 && e; this.cur.visible = !!show;
    if (show) { let x, z, y = .42 + Math.sin(t * 5) * .05; if (M.q >= 0 && M.cur != null) { x = cx(M.q); z = cz(M.q); if (M.qAt > t) y = .3; } else if (M.cur != null) { x = cx(M.cur); z = cz(M.cur); const k = t - M.clickT; y = k < .1 ? .75 - k * 5 : .25 + clamp((k - .28) * 2, 0, .3); } else { x = e.pos.x; z = e.pos.z; }
      { const f = M.yaw, o = .55; x -= Math.sin(f) * o + Math.cos(f) * .3; z -= Math.cos(f) * o - Math.sin(f) * .3; }
      if (this.cx == null) { this.cx = G.boss.pos.x; this.cz = G.boss.pos.z; } const f = 1 - Math.exp(-dt * (M.cur != null ? 26 : 9)); this.cx += (x - this.cx) * f; this.cz += (z - this.cz) * f; this.cur.position.set(this.cx, y, this.cz); this.cur.rotation.y = M.yaw + Math.PI; }
    // counter over the far side of the fight, always turned to the player
    this.panelK += ((live && !fz ? 1 : 0) - this.panelK) * (1 - Math.exp(-dt * 11)); this.panel.visible = this.panelK > .02;
    if (this.panel.visible) { const b = G.boss.pos, a = Math.atan2((e?.pos.x ?? 0) - b.x, (e?.pos.z ?? 0) - b.z), r = Math.max(9, (e ? Math.hypot(e.pos.x - b.x, e.pos.z - b.z) : 6) + 5), px = clamp(b.x + Math.sin(a) * r, -15.5, 15.5), pz = clamp(b.z + Math.cos(a) * r, -11.8, 11.8); if (this.px == null || t < .06) { this.px = px; this.pz = pz; } const f = 1 - Math.exp(-dt * 3); this.px += (px - this.px) * f; this.pz += (pz - this.pz) * f; this.panel.position.set(this.px, 4.9 + (1 - this.panelK) * -2, this.pz); this.panel.scale.set(1, Math.max(.01, this.panelK), 1); if (G.camera) { _p.copy(G.camera.position); this.panel.lookAt(_p); } this.draw(M.face, live ? M.left : 0, Math.floor(M.lit ? 999 - 0 * t : t * 10), M.level); }
    if (!live && !nv && !nf) { this.busy = false; this.g.visible = false; }
  }
}
