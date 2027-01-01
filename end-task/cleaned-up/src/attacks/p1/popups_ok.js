// OK (s27). The second half of POP-UP STORM: every dialog still open on the floor gets clicked, rolling outward from the boss.
// Only there while three or more are open. Hold the button = his finger hangs over ENTER and they all wait.
import { F, openCount, openOnes, arm, boom, LIFE } from './popups.js';

export default {
  id: 'popups_ok', name: 'OK', phase: 1, btn: 'range', dir: 'n', cd: 1.2, move: .55,
  desc: 'He clicks OK. On all of them.', tip: 'Wait until they are standing among the open ones. Hold: the finger waits, and so do they.',
  when: () => openCount() >= 3,
  *run(G, b, A) {
    A.track(2); A.pose('point', .25); A.sfx('click', { vol: 1 });
    for (const o of openOnes()) o.t0 = Math.max(o.t0, G.t - LIFE + 3);          // nobody times out under his finger
    let said = 0; yield* A.windup(.32, { max: 1.3, onHold: k => { if (!said && k > .3) { said = 1; A.sfx('hang-tick', { vol: .9 }); } } });
    const list = openOnes().map(o => ({ o, d: Math.hypot(o.x - b.pos.x, o.z - b.pos.z) })).sort((p, q) => p.d - q.d); if (!list.length) return;
    A.pose('press', .1); A.sfx('err-big', { vol: 1 }); A.shake(.15, .15); if (A.rand() < .5) A.say(A.rand() < .5 ? 'OK.' : 'OK. OK. OK. OK.');
    const d0 = list[0].d, e = A.target; let last = 0, n = 0, late = null;
    // one of them doesn't answer at once: the one nearest to where a roll away would end. It goes off half a second later
    if (e && list.length > 3) { const ax = e.pos.x - b.pos.x, az = e.pos.z - b.pos.z, l = Math.hypot(ax, az) || 1, tx = e.pos.x + ax / l * 4.2, tz = e.pos.z + az / l * 4.2; let bd = 1e9; for (const k of list) { const q = Math.hypot(k.o.x - tx, k.o.z - tz); if (q < bd) { bd = q; late = k; } } }
    for (const k of list) {
      const { o, d } = k, isLate = k === late, w = isLate ? .5 + (Math.max(d0, Math.hypot((e?.pos.x ?? 0) - b.pos.x, (e?.pos.z ?? 0) - b.pos.z)) - d0) / 21 + .46 : .5 + (d - d0) / 21;
      last = Math.max(last, w); arm(G, o, w); const loud = isLate || n++ % 2 === 0, bang = isLate || n % 3 === 1;
      A.strike({ shape: 'circle', at: { x: o.x, z: o.z }, r: isLate ? 2.5 : 1.8, delay: w, dmg: isLate ? 24 : 20, kb: isLate ? 8 : 6, fx: false, group: isLate ? 'late' : 'ok', gap: .42, why: isLate ? 'ROLLED AWAY' : undefined, breaks: isLate || n % 6 === 1, color: 0xff3b30, onImpact: () => { boom(G, o); if (!G.headless) G.fx?.spawn?.(bang ? 'explosion' : 'sparks', { x: o.x, y: 0, z: o.z }, { power: isLate ? .62 : bang ? .36 : .5, color: 0xff3b30 }); if (loud) A.sfx('mine-blast', { pos: o, vol: isLate ? .95 : .7, rate: isLate ? .8 : 1 + n * .01 }); A.shake(isLate ? .4 : .22, .2); } });
    }
    yield last + .05; A.recover(); A.pose('dust', .3); yield .75;
  },
};
