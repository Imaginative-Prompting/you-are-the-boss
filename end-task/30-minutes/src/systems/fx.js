// FX (S14): every particle, telegraph, crack, scrap of paper and weapon trail in the game.
// G.fx.spawn(name,pos,{dir,power,color}) is all most people need. One draw call per kind of thing, everything pooled.
// House rule: the boss bleeds money, the employees bleed coffee.
import * as THREE from 'three';
import { R, TAU, clamp, CELL, makeSprites } from '../lib_fx/sprites.js';
import { presets, at, GUESS } from '../lib_fx/presets.js';
const part = async f => { try { return await import('../lib_fx/' + f); } catch (e) { return null; } };
const dirFrom = (a, b) => ({ x: b.x - a.x, y: 0, z: b.z - a.z });

export default {
  id: 'fx', order: 40,
  async init(G) {
    const no = () => {}, H = { set() { return H; }, kill: no, on() { return H; }, off() { return H; }, color() { return H; } };
    const F = G.fx = Object.assign(G.fx || {}, { spawn: no, mark: () => H, wave: () => H, trail: () => H, bolt: no, debris: no, decal: no, burst: no, shell: no, light: no, text: no, clear: no, reset: no, CELL });
    if (G.headless || typeof document === 'undefined') return;
    const root = new THREE.Group(); root.name = 'fx'; G.scene.add(root);
    const T = { root, time: 0, wd: 0, air: 0, warm: 5, inv: false, sweat: 0, waves: [], tpool: [], mods: [] };
    const sp = T.sp = makeSprites(); root.add(sp.mesh); F.burst = sp.burst;
    T.lights = [0, 1].map(() => { const l = new THREE.PointLight(0xffffff, 0, 14, 1.8); l.position.set(0, 2, 0); root.add(l); return { l, t: 0, life: 1, i: 0 }; }); let li = 0;
    F.light = (pos, color = 0xffffff, i = 60, life = .25) => { const x = T.lights[li = (li + 1) % 2]; x.l.color.set(color); x.l.position.set(pos.x, Math.max(.8, pos.y || 0), pos.z); x.i = i; x.t = x.life = life; };
    const texts = new Map(); // words in the room: comic lettering, or a grey dialog box with {box:true}
    F.text = (s, pos, o = {}) => {
      const key = s + (o.color || '') + (o.box ? 'b' : ''); let t = texts.get(key);
      if (!t) {
        const c = document.createElement('canvas'), g = c.getContext('2d'), f = o.box ? '600 44px Tahoma,"Segoe UI",Arial' : '900 72px Impact,"Arial Black",sans-serif'; g.font = f;
        const w = Math.ceil(g.measureText(s).width) + 60; c.width = w; c.height = 110; g.font = f; g.textBaseline = 'middle'; g.textAlign = 'center';
        if (o.box) { g.fillStyle = '#c3c5ca'; g.fillRect(0, 10, w, 90); g.fillStyle = '#fff'; g.fillRect(0, 10, w, 4); g.fillRect(0, 10, 4, 90); g.fillStyle = '#444'; g.fillRect(0, 96, w, 4); g.fillRect(w - 4, 10, 4, 90); g.fillStyle = '#111'; g.fillText(s, w / 2, 58); }
        else { g.lineWidth = 12; g.lineJoin = 'round'; g.strokeStyle = 'rgba(0,0,0,.85)'; g.strokeText(s, w / 2, 58); g.fillStyle = o.color || '#fff'; g.fillText(s, w / 2, 58); }
        t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.asp = w / 110; texts.set(key, t);
      }
      let x = T.tpool.find(q => q.life <= 0);
      if (!x) { if (T.tpool.length > 9) x = T.tpool[0]; else { const s2 = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false })); s2.renderOrder = 30; root.add(s2); x = { s: s2, life: 0 }; T.tpool.push(x); } }
      x.s.material.map = t; x.s.material.needsUpdate = true; x.h = o.size || .5; x.a = t.asp; x.life = x.max = o.life || .9; x.vy = o.rise === undefined ? .9 : o.rise; x.s.visible = true;
      x.s.position.set(pos.x + R(-.2, .2), (pos.y || 0) + (o.y === undefined ? 2.2 : o.y), pos.z + R(-.2, .2));
    };
    F.wave = o => {
      const p = o.at || o.pos || G.boss.pos, maxR = o.maxR || 8, dur = maxR / (o.speed || 8), c = o.color === undefined ? 0x4f9bff : o.color, h = F.mark({ shape: 'wave', at: p, r: maxR, r0: o.width || .9, dur, color: c });
      F.shell(p, { r0: .3, r1: maxR, h: o.h || .9, life: dur, color: c }); T.waves.push({ x: p.x, z: p.z, t: 0, dur, r: maxR, c: o.dust || 0xb9b2a6 }); return h;
    };
    const P = F.presets = presets(G, F), known = new Map(); F.names = Object.keys(P);
    F.spawn = (name, pos, o) => {
      if (!pos) return; o = o || {}; let f = P[name] || known.get(name);
      if (!f) { const g = GUESS.find(q => q[0].test(name)); f = P[g ? g[1] : 'dust']; known.set(name, f); if (!g) console.warn('fx: no preset "' + name + '", using dust. Presets: ' + F.names.join(' ')); }
      // as big as the blow really was: strikes pass their radius, hits their damage
      const w = typeof o.power === 'number' ? o.power : typeof o.scale === 'number' ? o.scale : o.r > 0 ? clamp(o.r / 2.6, .4, 1.8) : name === 'hit' && o.dmg > 0 ? clamp(.65 + o.dmg / 45, .7, 1.7) : 1;
      f(pos, o, w);
    };
    const on = (n, f) => G.bus && G.bus.on(n, d => { try { f(d || {}); } catch (e) { console.warn('fx', n, e); } });
    // (hits on the employee: combat.js spawns 'hit' itself, and leaves it out for soft damage ticks)
    on('bossHurt', d => { const b = G.boss, e = G.emp; if (!b || !b.pos) return; const v = e && e.pos ? dirFrom(e.pos, b.pos) : { x: 0, y: 0, z: 1 }, l = Math.hypot(v.x, v.z) || 1; F.spawn('bossHit', d.pos || { x: b.pos.x - v.x / l * .7, y: 1.35, z: b.pos.z - v.z / l * .7 }, { dir: { x: -v.x / l, y: .3, z: -v.z / l }, power: clamp(.6 + (d.dmg || 6) / 30, .6, 1.6) }); });
    on('dodge', d => { const e = d.emp || G.emp; if (e && e.pos && d.perfect) F.spawn('perfect', e.pos); });
    on('heal', d => { const e = d.emp || G.emp; if (e && e.pos) F.spawn('heal', e.pos); });
    on('exhausted', () => { T.sweat = 1.6; });
    on('empDead', d => { const e = d.emp || G.emp; if (e && e.pos) F.spawn('deleted', e.pos); });
    this.T = T;
    // the rest plugs in as soon as its file is there
    const [mk, sh, dc, db, rb] = await Promise.all(['marks.js', 'shells.js', 'decals.js', 'debris.js', 'ribbons.js'].map(part));
    if (mk) { const m = T.mk = mk.makeMarks(); root.add(m.mesh); F.mark = m.mark; T.mods.push(m); }
    if (sh) { const m = T.sh = sh.makeShells(); root.add(m.mesh); F.shell = m.shell; T.mods.push(m); }
    if (dc) { const m = T.dc = dc.makeDecals(); root.add(m.mesh); F.decal = m.decal; F.decalLight = m.light; T.mods.push(m); }
    if (db) { const m = T.db = db.makeDebris(G); root.add(m.group); F.debris = m.debris; }
    if (rb) { const m = T.rb = rb.makeRibbons(G); root.add(m.mesh); F.trail = m.trail; F.bolt = m.bolt; }
    F.clear = () => { if (T.mk) T.mk.clear(); if (T.rb) T.rb.clear(); }; F.reset = () => { F.clear(); if (T.dc) T.dc.clear(); if (T.db) T.db.clear(); }; T.warm = 5;
  },
  update(G, dt, rawDt) {
    const T = this.T; if (!T) return; T.time += dt; const t = T.time, F = G.fx, b = G.boss, e = G.emp;
    for (const m of T.mods) m.update(t); if (T.db) T.db.step(Math.min(dt, .04));
    if (T.warm > 0) { T.warm--; for (const m of T.mods) m.mesh.visible = true; if (T.rb) T.rb.mesh.visible = true; } // compile every shader at load, never mid-fight
    for (const x of T.lights) if (x.i) { x.t -= dt; const k = Math.max(x.t / x.life, 0); x.l.intensity = x.i * k * k; if (x.t <= 0) x.i = 0; }
    for (const x of T.tpool) if (x.life > 0) { x.life -= rawDt || dt; const k = 1 - x.life / x.max, s = k < .12 ? .5 + k / .12 * .65 : 1.15 - Math.min((k - .12) * 1.2, .15); x.s.scale.set(x.h * x.a * s, x.h * s, 1); x.s.position.y += x.vy * dt * (1 - k); x.s.material.opacity = k > .7 ? Math.max(0, (1 - k) / .3) : 1; if (x.life <= 0) x.s.visible = false; }
    for (let i = T.waves.length - 1; i >= 0; i--) { const w = T.waves[i]; w.t += dt; if (w.t > w.dur) { T.waves.splice(i, 1); continue; } const r = w.r * w.t / w.dur; for (let k = 0; k < 3; k++) { const a = R(TAU); F.burst({ pos: { x: w.x + Math.cos(a) * r, y: .12, z: w.z + Math.sin(a) * r }, n: 1, up: [.4, 1.2], speed: .4, drag: 2, life: [.35, .7], size: [.3, .6], grow: 1.9, cells: [2, 3], color: w.c, add: 0, alpha: .3 }); } }
    if (b && b.pos && b.vel) { // casters on carpet: dust, then sparks when he really gets going
      const s = Math.hypot(b.vel.x, b.vel.z); T.wd += s * dt;
      if (T.wd > (b.phase === 2 ? .9 : 1.5) && s > 2.2) {
        T.wd = 0; const a = R(TAU), p = { x: b.pos.x + Math.cos(a) * .5, y: .08, z: b.pos.z + Math.sin(a) * .5 };
        if (b.phase === 2) F.burst({ pos: p, n: 3, radius: .5, up: [.3, 1.6], speed: .4, drag: 1, life: [.4, .9], size: [.06, .16], cell: 6, colors: [0x2f6bff, 0x9fc4ff], hdr: 2.2, rot: 0 });
        else { F.burst({ pos: p, n: 1, up: [.1, .5], speed: .5, drag: 2, life: [.4, .8], size: [.22, .42], grow: 2.2, cells: [2, 3, 4], color: 0xb3aa9c, add: 0, alpha: .26 }); if (s > 6.5) F.spawn('caster', p, { dir: { x: -b.vel.x, y: 2, z: -b.vel.z } }); }
      }
    }
    if (e && e.pos) { const inv = e.inv > 0; if (inv && !T.inv) F.spawn('dodge', e.pos, { dir: e.vel }); T.inv = inv; if (T.sweat > 0) { const q = T.sweat; T.sweat -= dt; if ((q * 6 | 0) !== (T.sweat * 6 | 0)) F.spawn('sweat', e.pos); } }
    T.air += rawDt === undefined ? dt : rawDt; // the air of the room: dust in the light, or loose bits once the system has crashed
    if (T.air > .22 && dt > 0) {
      T.air = 0; const c = b && b.pos ? b.pos : { x: 0, z: 0 }, p = { x: c.x + R(-9, 9), y: R(.6, 5), z: c.z + R(-9, 9) };
      if (b && b.phase === 2) F.burst({ pos: p, n: 1, speed: .15, up: .35, life: [4, 7], size: [.07, .15], cells: [6, 34, 35], colors: [0x3f7bff, 0x9fc4ff], hdr: 1.6, alpha: .7, fadeIn: .2, rot: 0, turb: .06 });
      else F.burst({ pos: p, n: 2, jitter: 2, speed: .1, up: .04, life: [6, 10], size: [.014, .03], cell: 0, color: 0xffe9c8, hdr: 2.2, alpha: .75, fadeIn: .25, turb: .09 });
    }
  },
  late(G) { const T = this.T; if (!T) return; if (T.rb) T.rb.update(T.time); T.sp.update(T.time); }
};
