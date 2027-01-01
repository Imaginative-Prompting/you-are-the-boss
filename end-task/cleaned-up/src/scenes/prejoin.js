// The first three seconds of the first run (s79): he checks his picture, tries a smile, puts it away again, and joins.
import { place } from './win/kit.js';
export default {
  id: 'prejoin', max: 14, canSkip: () => false,
  * run(G, S) {
    const b = G.boss, E = G.endscreens; if (!b || !E || !E.prejoin || G.headless) return;
    const B = () => b.body || b.rig || {}, call = (f, ...a) => { try { const o = B(); o[f] && o[f](...a); } catch (e) { void e; } };
    S.blend = 0; S.bars(false); S.keepFade = true; S.fade(1, 0, '#000');
    place(b, 0, -9.25, Math.PI); if (b.seatYaw !== undefined) b.seatYaw = b.heading = Math.PI; b.baseYaw = Math.PI + .3;
    S.par((function* () { while (true) { call('update', S.dt, S.t); yield; } })());
    call('pose', 'idle', .01); call('expression', 'neutral');
    S.shot({ p: [0, 2.6, -12.2], l: [0, 2.72, -9.25], fov: 36, to: { p: [0, 2.6, -12.05], fov: 35 }, dur: 5, hand: .12 });
    yield .12; const R = E.prejoin({ sec: 3.1 }); S.fade(0, .3);
    let t = 0, k = 0; while (!R.done && t < 8) { t += S.dt || 1 / 60; if (k === 0 && t > .9) { k = 1; call('expression', 'smile'); } if (k === 1 && t > 1.9) { k = 2; call('expression', 'neutral'); } yield; }
    yield .42; S.fade(1, .22, '#000'); yield .26;
  },
};
