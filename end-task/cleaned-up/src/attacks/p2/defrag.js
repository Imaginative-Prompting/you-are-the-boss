// DEFRAG (s42). "Your floor is badly fragmented. Let me help."
// He plugs himself into the floor and it becomes the old disk map: 12 x 8 clusters of steel blocks. From then on it runs BY ITSELF while he fights on:
// blocks are read (red, ripped out) and written (they come down where the squares close): one, two ... three. Then everything is COMPACTED: a wall
// of blocks runs through the hall row by row, and the only free space is the lane the boss is in. So the player drags the safe hole around: they
// have to come to him. Sometimes the wave stops in front of them and hangs there: the delayed blow, 34 m wide. At 100 % one cube for the greedy.
// The way out: step to the next square at 1, roll 2, step at 3, then come to him or roll THROUGH the wave (it is thin: one good roll is enough).
import { defragView } from './_defragview.js';

const CX = 12, CZ = 8;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const LINES = ['Your floor is badly fragmented. Let me help.', 'I am just moving everyone to where they belong.', 'This is not a layoff. This is free space.',
  'We are consolidating.', 'Some of you are taking up two desks.', 'Please do not work while I am optimizing.'];
const DONE = ['There. Much tidier without you.', 'One hundred percent. Zero employees.', 'Everything is in order. You are not.'];

export default {
  id: 'defrag', name: 'DEFRAGMENTER', phase: 2, btn: 'room', dir: 'n', cd: 16,
  desc: 'The floor sorts itself, block by block, with them on it. It runs on while you fight: the only free lane is the one YOU are in.',
  tip: 'Takes SPACE away: start it, then stand where you want them to be. The cube at 100% catches the greedy.',
  *run(G, b, A) {
    A.pose('rise', .5); A.track(1.6); A.sfx('clip-rise', { vol: .7 });
    if (A.windup) yield* A.windup(.55, { max: 1.2, onHold: k => { if (k > .1) A.shake(.03 + k * .05, .06); } }); else yield .55;
    A.pose('stuck', .13); A.sfx('clip-stab', { vol: .9 });
    A.fork ? A.fork(field(G, b, A, this)) : yield* field(G, b, A, this);
    yield .13; A.shake(.45, .3); A.sfx('clip-slam', { vol: .8, rate: .8 }); G.fx?.spawn?.('slam', { x: b.pos.x, y: .05, z: b.pos.z }, { r: 3, color: 0xbfe6ff });
    A.say(G.pick ? G.pick(LINES) : LINES[0], { voice: 'defrag' });
    yield .3; A.recover(); A.pose('slump', .4);
    yield 1.0; A.pose('idle', .4);
  },
};

function* field(G, b, A, me) {
  const hx = G.arena.hx, hz = G.arena.hz, SW = 2 * hx / CX, SD = 2 * hz / CZ, V = G.headless ? null : defragView(G);
  const cx = i => -hx + SW * (i + .5), cz = j => -hz + SD * (j + .5), ci = x => clamp(Math.floor((x + hx) / SW), 0, CX - 1), cj = z => clamp(Math.floor((z + hz) / SD), 0, CZ - 1);
  let ok = false;
  try {
    V?.open(G, b.pos.x, b.pos.z); if (V && G.run && !G.run.defragged) { G.run.defragged = 1; try { G.chat?.('system', 'Floor 42 is being defragmented. Please save your desk.', { kind: 'system' }); } catch (e) { } } G.cam?.frame?.({ dist: 2.6, height: 2.6, fov: 5 }, 4.8, { in: .45, out: .8 }); G.sfx?.('defrag-shift', { pos: b.pos, vol: .8 });
    // ---- READ / WRITE: one, two (where the roll away ends) ... three (the panic roll)
    const near = (test, sec) => { const p = A.predict(sec), ti = ci(p.x), tj = cj(p.z), out = []; for (let i = ti - 2; i <= ti + 2; i++) for (let j = tj - 2; j <= tj + 2; j++) if (i >= 0 && j >= 0 && i < CX && j < CZ && test(i - ti, j - tj, i + j)) out.push([i, j]); return out; };
    const beats = []; let nb = 0;
    const volley = (cells, delay, dmg, why) => { const t = G.t + delay; for (const [i, j] of cells) A.strike({ shape: 'rect', at: { x: cx(i), z: cz(j) }, yaw: 0, w: SW, len: SD, delay, dmg, kb: 5, group: 'write', gap: .3, mark: false, fx: false, sfx: null, breaks: true, why }); V?.volley(cells, t); G.sfx?.('defrag-lift', { pos: A.target?.pos || b.pos, vol: .6, rate: .9 + beats.length * .1 }); beats.push(t); };
    const tick = () => { while (nb < beats.length && G.t >= beats[nb] - 1e-3) { G.shake?.(.22 + nb * .07, .2); G.sfx?.('defrag-slam', { pos: A.target?.pos || b.pos, vol: .85, rate: .9 + nb * .1 }); nb++; } };
    const wait = function* (s) { while (s > 0) { s -= (yield) || G.dt; tick(); } };
    const p0 = A.predict(.25), par = (ci(p0.x) + cj(p0.z)) & 1;
    volley(near((di, dj, s) => (s & 1) === par, .25), .8, 7, 'STOOD STILL');
    yield* wait(.4);
    volley(near((di, dj, s) => (s & 1) !== par, .25), .85, 7, 'ROLLED AWAY');
    yield* wait(.65);
    volley(near((di, dj) => (di === 0) !== (dj === 0) || (!di && !dj) || (Math.abs(di) === 2 && Math.abs(dj) === 2), .3), .88, 8, 'PANIC ROLL');
    yield* wait(.45);

    // ---- COMPACT: from the wall behind him, over him, towards them, to the far wall
    const e0 = A.predict(.3), dx = e0.x - b.pos.x, dz = e0.z - b.pos.z, alongZ = Math.abs(dz) / hz >= Math.abs(dx) / hx;
    const K = alongZ ? CZ : CX, L = alongZ ? CX : CZ, sg = (alongZ ? dz : dx) >= 0 ? 1 : -1, iv = alongZ ? .125 : .085, lead = .56, gw = 2;
    const row = k => (sg > 0 ? k : K - 1 - k), rowOf = p => { const n = alongZ ? cj(p.z) : ci(p.x); return sg > 0 ? n : K - 1 - n; };
    const lane = () => clamp(Math.round((alongZ ? (b.pos.x + hx) / SW : (b.pos.z + hz) / SD) - gw / 2), 0, L - gw);
    let gap = lane(), k = 0, tk = G.t + 1.0, crashed = 0, held = 0, stall = A.rand() < .55 ? A.rand(.4, .7) : 0, kt = -1; const rows = [];
    V?.wave({ alongZ, sg, K, L, iv, gw });
    while (crashed < K) {
      while (k < K && G.t >= tk - lead) {
        gap += clamp(lane() - gap, -1, 1); const r = row(k), hitT = Math.max(tk, G.t + .3), d = hitT - G.t, ths = [];
        const seg = (a, z) => { if (z <= a) return; const mid = (a + z) / 2, n = z - a; const o = { shape: 'rect', yaw: 0, delay: d, dmg: 16, kb: 8, group: 'wave', gap: 1.2, mark: false, fx: false, sfx: null, breaks: true, why: held ? 'ROLLED EARLY' : 'NOWHERE TO GO' };
          ths.push(A.strike(alongZ ? { ...o, at: { x: -hx + SW * mid, z: cz(r) }, w: SW * n, len: SD } : { ...o, at: { x: cx(r), z: -hz + SD * mid }, w: SW, len: SD * n })); };
        seg(0, gap); seg(gap + gw, L);
        const R = { k, r, gap, gw, ths, hitT, done: false }; rows.push(R); V?.arm(R); k++; tk = hitT + iv;
      }
      const dt = (yield) || G.dt; tick();
      // the head stops one row before them. Everything from there on hangs in the air and trembles ... and then it goes.
      if (kt < 0 && rows.length && G.emp) { const q = rowOf(G.emp.pos), R = rows[q]; if (R && !R.done && R.hitT - G.t <= .31) kt = q; }
      if (kt > 0 && held < stall) { if (!held) G.sfx?.('defrag-hold', { pos: G.emp?.pos || b.pos, vol: .7 }); held += dt; tk += dt; for (const R of rows) if (R.k >= kt && !R.done) { R.hitT += dt; for (const th of R.ths) { th.hitAt += dt; th.endAt += dt; } } V?.stall(true, held, dt, kt);
        if (held >= stall) { V?.stall(false, held); G.bus.emit('release', { atk: me, id: me.id }); G.sfx?.('clip-snap', { pos: G.emp?.pos || b.pos, vol: .7 }); } }
      for (const R of rows) if (!R.done && G.t >= R.hitT - 1e-3) { R.done = true; crashed++; V?.crash(R); const q = R.gap > L / 2 ? R.gap / 2 : (R.gap + gw + L) / 2, c = alongZ ? { x: -hx + SW * q, y: 0, z: cz(R.r) } : { x: cx(R.r), y: 0, z: -hz + SD * q };
        G.sfx?.('defrag-slam', { pos: c, vol: .8, rate: .8 + R.k * (.7 / K) }); G.shake?.(R.k === kt ? .5 : .2, R.k === kt ? .28 : .15); }
    }
    // ---- 100 %: one last cube for whoever runs in now
    yield* wait(.12);
    const at = A.predict(.4), t = 1.0; at.x = clamp(at.x, -hx + 2.4, hx - 2.4); at.z = clamp(at.z, -hz + 2.4, hz - 2.4);
    A.strike({ shape: 'circle', at: { x: at.x, z: at.z }, r: 2.6, delay: t, dmg: 20, kb: 10, breaks: true, color: 0xbfe6ff, fx: 'slam', sfx: 'defrag-cube', why: 'GREEDY', onImpact: () => { G.shake?.(.7, .4); V?.cubeHit(); G.sfx?.('defrag-done', { pos: { x: at.x, y: 3, z: at.z }, vol: .7 }); } });
    V?.cube(at.x, at.z, G.t + t); ok = true;
    yield* wait(t + .1);
    if (G.emp && G.emp.hp > 0 && A.rand() < .7) G.say?.('boss', G.pick ? G.pick(DONE) : DONE[0], { voice: 'defragdone' });
  } finally { V?.finish(!ok); }
}
