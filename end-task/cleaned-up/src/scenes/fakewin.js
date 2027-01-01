// The ladder is done. This looks exactly like winning (s79). The night guard was never on the invite.
import { place } from './win/kit.js';
const setup = G => {
  const b = G.boss; if (b.phase !== 1) try { b.setPhase(1); } catch (e) { console.error(e); }
  G.despawn && G.despawn(); place(b, 0, -5.6, Math.PI); if (b.seatYaw !== undefined) b.seatYaw = b.heading = Math.PI;
};
export default {
  id: 'fakewin', max: 40, canSkip: () => false,
  * run(G, S) {
    S.bars(true); S.blend = 0; S.keepFade = true; S.fade(1, 0, '#000'); setup(G); S.music('stop');
    const b = G.boss, body = b.rig || {}; try { body.pose && body.pose('idle', .01); } catch (e) { void e; }
    S.par((function* () { while (true) { try { body.update && body.update(S.dt, S.t); } catch (e) { void e; } yield; } })());
    try { G.audio && G.audio.setSpace && G.audio.setSpace('empty'); } catch (e) { void e; }
    S.sfx('empty_office', { vol: .7 });
    S.shot({ p: [0, 1.7, 1.4], l: [0, 3.0, -9], fov: 40, to: { p: [0, 2.0, 5.2], l: [0, 3.3, -9], fov: 45 }, dur: 16, ease: 'soft', hand: .2 });
    S.fade(0, 1.6); yield 2.6;
    const E = G.endscreens; if (!E || !E.fakeEnd || G.headless) { yield 2; return; }
    S.bars(false); const R = E.fakeEnd(); let t = 0; while (!R.done && t < 32) { t += S.dt || 1 / 60; yield; }
    yield .5;
  },
  skip(G) { setup(G); },
};
