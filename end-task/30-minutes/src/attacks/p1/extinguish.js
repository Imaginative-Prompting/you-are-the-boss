// EXTINGUISH (s31): the same input again after an embrace nobody walked into. The "opening" wasn't one: foam for whoever ran in.
import { blast, drawExt, along, smooth, P_AIM, P_KICK } from './embrace.js';
export default {
  id: 'extinguish', name: 'EXTINGUISH ANYWAY', phase: 1, btn: 'light', dir: 'b', cd: 4, move: .25,
  desc: 'Right after a hug nobody wanted: a cone of foam. Slow, white, slippery.',
  tip: 'Catches the greedy one who runs in to punish the missed hug. The foam stays and slows them down: follow up.',
  when: G => G.t - (G.embraceMiss ?? -99) < 1.5,
  *run(G, b, A) {
    G.embraceMiss = -99;
    try {
      A.pose(P_AIM, .2); A.track(2.6); A.sfx('click'); A.say('Extinguish.');
      yield* along(A.windup(.36, { max: .8, keepTrack: true }), (dt, t) => drawExt(G, b, Math.min(1, t / .26), 0));
      A.track(0); const D = .28;
      A.strike({ shape: 'arc', r: 6.4, angle: 1.25, delay: D, dmg: 18, kb: 8, dur: .14, fx: false, why: 'GREEDY', color: 0xbfe0ff });
      yield* along(A.wait(D), () => drawExt(G, b, 1, 0));
      blast(G, b, A, { reach: 6.6, angle: 1.3, life: 5 }); A.pose(P_KICK, .08);
      yield* along(A.wait(.6), (dt, t) => drawExt(G, b, 1, .6 + .4 * Math.sin(t * 70)));
      A.recover(); A.pose('dust', .3);
      yield* along(A.wait(.75), (dt, t) => drawExt(G, b, 1 - smooth(t / .35), 0));
    } finally { drawExt(G, b, 0, 0); }
  },
};
