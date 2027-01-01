// SYSTEM RESTORE (s39). Two presses, one trap.
// 1st press: a restore point is taken where the employee stands (small flash hit). From then on every step is on tape, and he goes on fighting.
// 2nd press: they are pulled back along their own tape to that spot, whatever they drank since is undone, their old versions blow up
//            towards them, then the point itself (HOLD: it hangs), then a ring for whoever rolled out. Not pressed: it goes off by itself after 6 s.
// Beat it: keep stamina for two rolls, land, leave the tape's side, then step back INTO the crater before the ring.
const PLANT = ['Restore point created.', 'Let me save this. You look defeated here.', 'Hold still. Backing you up.'];
const FIRE = ['Let us go back to a version of you that worked.', 'Undoing recent changes. You are the recent changes.', 'Have you tried being who you were six seconds ago?'];
const HEAL = ['That coffee? Never happened.', 'Your break has been rolled back.', 'Refreshments made after the restore point are not kept.'];
import sys from '../../systems/restorepoint.js';
const CALL = ['did he just undrink that coffee', 'do not drink while the calendar is up', 'he can roll back LUNCH?', 'note to self: drink after the restore, not before', 'my last three appraisals make sense now'];
const pick = (G, a) => a[Math.floor((G.rng ? G.rng() : Math.random()) * a.length)];

const idle = (G, rp) => !(Math.abs(G.t - rp.tick) < .03);      // nobody else is stepping it (also true when its clock is from an older fight)

export default {
  id: 'restore', name: 'SYSTEM RESTORE', phase: 2, btn: 'range', dir: 'b', cd: .55, cool: 15, move: .45,
  desc: 'Save where they stand. Press again and they are back there, heal undone, and it blows up. Hold to delay.',
  tip: 'catches runners and healers: save them next to you, let them run off and drink, press again',
  unheal(G) {
    G.say?.('boss', pick(G, HEAL));
    const n = G.run ? (G.run._unheals = (G.run._unheals || 0) + 1) : 1; if (!G.chat || n % 2 === 0) return;      // the call notices, not every time
    const who = (G.employees || []).filter(x => x && x.id !== G.emp?.id && !x.secret).slice(-6); const x = who[Math.floor(Math.random() * who.length)];
    if (x) try { G.chat(x.id, pick(G, CALL), { delay: .5 }); } catch (e) { }
  },
  *run(G, b, A) {
    if (!G.restorePoint) sys.init(G);
    const rp = G.restorePoint;
    const cool = t => { if (b.cds) b.cds[A.def.id] = G.t + t; };
    if (rp.active) {
      cool(A.def.cool);
      // ---------------- press two: back you go
      if (b.stale) b.stale[A.def.id] = Math.max(0, (b.stale[A.def.id] || 0) - .34); // it's one attack, not two
      A.track(4); A.pose('wheel', .16); A.sfx('restore-rewind', { rate: 1.6 }); A.say(pick(G, FIRE)); A.shake(.2, .2);
      const reel = b.rig?.clip; if (reel) reel.roll = -26;            // he IS the tape reel
      const ease = () => { if (reel) reel.roll = 0; };
      try {
      G.cam?.frame?.({ dist: 3.2, height: 2.4, fov: 6 }, 1.9, { in: .2, out: .6 }); G.cam?.roll?.(-2.5);
      yield .16;
      const ok = rp.fire(o => A.strike(o), { atk: A.def, holding: () => A.holding, onUnheal: () => A.def.unheal(G) });
      if (!ok) { cool(1); return; }
      let up = false;
      const T0 = A.t;
      while (rp.state === 'rewind' || (rp.state === 'blast' && !rp.boomed)) { const dt = (yield) || G.dt || 1 / 60; if (A.t - T0 > 5) { rp.stop(); break; } if (idle(G, rp)) rp.update(Math.min(.05, Math.max(dt, G.t - rp.tick || 0))); if (!up && rp.state === 'blast') { up = true; ease(); A.pose('rear', .3); A.sfx('clip-rise'); } }
      } finally { ease(); }                                   // staggered in the middle of it: the reel stops too
      A.track(0); A.pose('slam', .12); A.sfx('clip-slam');
      yield .62; A.recover(); A.pose('slump', .4);
      yield .75; A.pose('idle', .3);                                              // the price: he has to read the log
      return;
    }
    // ---------------- press one: save
    const e = A.target; if (!e) return;
    cool(1.2); if (b.chain > 0) b.chain--;                               // saving doesn't wind him
    A.track(3.4); A.pose('point', .25); A.sfx('clip-tap');
    yield* A.windup(.3, { max: 1.4, keepTrack: true });       // hold: he keeps pointing. Let go when they stand where you want them back
    if (!rp.plant(A.target || e, A.def)) return;
    A.fork(function* () { while (rp.state !== 'idle') { const dt = (yield) || 1 / 60; if (idle(G, rp)) rp.update(Math.min(.05, Math.max(dt, G.t - rp.tick || 0))); } });
    A.say(pick(G, PLANT));
    A.strike({ shape: 'circle', at: { x: rp.x, z: rp.z }, r: 1.6, delay: .55, dmg: 12, kb: 1.5, fx: 'flash' });
    A.track(1.2); yield .3; cool(0); A.recover(); yield .28;      // from here on the same press means: back you go
    A.pose('idle', .3);
    yield .12;
  },
};
