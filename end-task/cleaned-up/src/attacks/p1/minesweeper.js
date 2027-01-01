// MINESWEEPER (s22): the whole floor turns over and is the grey bevelled board. It comes with every machine.
// Tap: a small board round them. HOLD: more and more mines go down (BEGINNER, INTERMEDIATE, EXPERT) while the smiley holds its breath,
// and whoever rolls on a mine meanwhile sets off everything next to it. Let go = the click: they go off from the cursor outwards,
// about as fast as somebody rolls. Away from the click is the wrong way, into the hole it left is the right one.
// Then there's always one you forgot: a '?' follows them from square to square. Press again (or wait) and that one goes too.
// The square they stand on when it starts is never mined: the first click is safe. Old rule. Fair is fair.
import { MF } from './_minefield.js';

const LEVEL = [[9, 'BEGINNER'], [22, 'INTERMEDIATE'], [42, 'EXPERT']];
const START = ['It comes with every machine.', 'Nobody ever read the rules.', 'The first click is free. That was the trial.', 'You spent nine years on this. On my time.', 'Let\'s see what you did all day.'];
const EXPERT = ['Expert.', 'Ninety-nine open issues.', 'I have the high score. I am the high score.'];
const LAST = ['There\'s always one left.', 'You forgot one.', 'And that one?'];
const FLAG = ['Flagged.', 'Flagged. Like I flagged it in March.', 'Corners first. Amateur.', 'Known issue.'];
const pick = (A, a) => a[Math.min(a.length - 1, A.rand(0, a.length) | 0)];

export default {
  id: 'minesweeper', name: 'MINESWEEPER', phase: 1, btn: 'range', dir: 'b', cd: 8,
  desc: 'The floor becomes the board. Hold: more mines. Let go: they go off outwards. Press again: the one they forgot.',
  tip: 'Catches rollers: the blasts run as fast as they roll. Save the second press for the moment their roll ends.',
  *run(G, b, A) {
    const M = MF, e0 = A.target, e = () => A.target; let was = true, done = false;
    const dn = () => A.down ? A.down() : A.holding, pressed = () => { const h = dn(), p = h && !was; was = h; return p; };
    A.winding = true; A.ownHold = true; M.begin(G, b, A);
    const cam = G.cam?.frame?.({ dist: 3, height: 3.4, fov: 5, side: 0, yaw: 0, pitch: 0 }, 6, { in: .4, out: .7 });   // the board wants to be seen from above
    try {
      // the floor turns over, from the chair outwards
      A.pose('conjure', .28); A.track(2.2); A.sfx('floor-drop', { vol: .5, rate: 1.3 }); A.say(pick(A, START)); A.shake(.16, .35);
      for (let k = 0; k < 6; k++) { A.sfx('mine-tile', { vol: .75 - k * .08, rate: .8 + k * .09 }); yield* A.wait(.05); }
      A.pose('point', .16); A.sfx('click');
      let laid = 0, lv = 0, tick = 0, flagT = .75, h = 0;
      const lay = n => { const p = A.predict(.55); laid += M.lay(n, p.x, p.z, laid < 12 ? 4.2 : 8, A); };
      lay(LEVEL[0][0]);
      yield* A.wait(.14);
      // HOLD: he keeps the button down and the smiley says "oh"
      const smart = () => { const t = e(); return t ? Math.max(t.mem?.familiar?.('minesweeper') || 0, ((t.def?.order || 1) - 4) * .2) : 0; };
      while (dn() && h < 2.1) {
        const dt = (yield) || G.dt; if (!h) { G.bus.emit('hold', { id: this.id, atk: this }); b.rig?.hold?.(true); } h += dt; tick -= dt; flagT -= dt;
        M.face = 'oh'; A._held = h;
        if (tick <= 0 && laid < LEVEL[2][0]) { tick = .1; lay(2); A.sfx('mine-tick', { vol: .5, rate: .85 + laid / 60 }); }
        const nl = laid >= LEVEL[2][0] - 1 ? 2 : laid >= LEVEL[1][0] ? 1 : 0;
        if (nl > lv) { lv = nl; M.level = lv; A.sfx('err-ding', { rate: 1 + lv * .2 }); if (lv === 2) { A.say(pick(A, EXPERT)); A.shake(.2, .3); } }
        M.step(A, e());                                   // somebody walks around on it
        if (flagT <= 0 && e()) {                          // the ones who know the game put a flag on it
          flagT = .6; if (A.rand() < smart() && M.flags < 3 && M.plant(e())) { A.sfx('mine-flag', {}); if (M.flags === 1) G.say?.(e().def?.id || 'emp', pick(A, FLAG)); }
        }
      }
      if (h) b.rig?.hold?.(false); G.bus.emit('release', { id: this.id, held: h, atk: this }); A.winding = false; A.wound = true;
      // the click. The front runs away from the cursor as fast as somebody rolls
      const p = A.predict(.18); M.click(p.x, p.z); M.face = 'oh'; was = dn();
      A.track(.5); A.pose('press', .1); A.sfx('mouse_click', { vol: 1 }); A.sfx('mine-tile', { rate: .6 });
      M.detonate(A); A.shake(.2, .15);
      let t = 0; while (t < .92) { t += (yield) || G.dt; pressed(); }
      // by the time it's past them they relax. There's one you forgot: press again, or wait
      A.track(0); let q = 0; M.face = 'smile';
      if (e()) { M.ask(e()); A.sfx('err-ding', { rate: .7 }); if (A.rand() < .5) A.say(pick(A, LAST)); A.pose('summonR', .2); }
      while (e() && !e().dead && q < .62) { q += (yield) || G.dt; M.ask(e()); if (pressed() && q > .08) break; }
      if (e()) { A.pose('snap', .1); A.sfx('click'); M.last(A, e(), .42); }
      done = true; A.recover();
      yield .55;
      // your turn: he sits there and looks at the smiley
      M.face = A.hits ? 'dead' : 'cool'; A.pose(A.hits ? 'laugh' : 'slump', .3);
      A.sfx(A.hits ? 'err-big' : 'mine-win', { vol: .6 });
      if (!A.hits && laid >= LEVEL[2][0] - 1 && e() === e0 && e0) M.bestTime(G, e0);
      M.end(.3);
      yield A.hits ? .7 : .85;
    } finally { G.cam?.unframe?.(cam); A.winding = false; if (!done) M.abort(); }
  }
};
