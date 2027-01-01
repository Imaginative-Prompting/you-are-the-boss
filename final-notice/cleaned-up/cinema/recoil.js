// Camera impulses are layered over the unshaken lock-on every frame. There
// is no accumulated drift, including across a duel reset or a skipped cut.
// x: lateral shove, y: vertical shock. A returning cut swaps the shoulders.
const accents = [
  [ 1.12, .36], [ .18, 1.20], [ .4, .63], [-.46,-.55],
  [-1.06, .27], [ .14, 1.14], [ .58,.44], [ .89,-.46],
  [-1.18, .53], [ .16, 1.13], [ .34,.71], [-.71,-.59],
  [ 1.02, .56], [ .34, 1.04], [ .77,.48], [-.54, .95],
];
const ripostes = {
  slash: [-.97,.44], backhand: [.97,.52], thrust: [-.56,-.83],
  slam: [-.25,1.15], leap: [.45,1.04], spin: [1.15,.32],
  guard: [-.82,-.42], cast: [-.42,.68],
};
const smooth = x => x < 0 ? 0 : x > 1 ? 1 : x*x*(3-2*x);

export function makeRecoil(ctx) {
  const camera = ctx.camera;
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let age = 1, force = 0, lateral = 0, lift = 0, lens = 0, pull = false;

  function kick(amplitude, x, y, zoom = 0, grab = false) {
    // Simultaneous strike/contact events collapse to the stronger one.
    if (amplitude < force * Math.exp(-age * 16)) return;
    age = 0;
    force = Math.min(amplitude, 1.16);
    lateral = x;
    lift = y;
    lens = zoom;
    pull = grab;
  }
  const offStrike = ctx.on('strike', ({hit, index, move}) => {
    // Misses shake the environment in proportion to its contact with the
    // ground. The distinct lens response is reserved for a successful blow.
    const [x,y] = accents[move?.id] || accents[0];
    const weight = move?.slot === 1 ? .34 : hit?.damage >= 28 ? .20 : .115;
    kick(weight, index % 2 ? -x : x, y);
  });
  const offHit = ctx.on('hit', ({ damage, target, grab, lethal, move, punish }) => {
    const taken = target === 'boss';
    const extra = punish ? .095 : 0;
    const mass = Math.min(1, (damage || 0) / 43);
    const intensity = lethal ? 1.16 : .38 + mass*.64 + extra + (taken ? .14 : 0);
    const [x,y] = taken ? ripostes[move?.style] || ripostes.slash :
                            accents[move?.id] || accents[0];
    const back = !taken && (ctx.state.boss.hitIndex % 2 === 0);
    // A caught roll, counter or heal interruption lingers in the framing.
    kick(intensity, back ? -x : x, y, taken ? -1.45 : 1.82 + extra*6, grab);
  });
  const clear = () => { age = 1; };
  const offDuel = ctx.on('duel', clear);

  function update(dt) {
    if (age > .48) return;
    if (ctx.state.reduceFX ?? ctx.state.reducedMotion ?? reduced?.matches) {
      clear();
      return;
    }
    const t = age;
    age += dt;
    const a = force * Math.exp(-t*12);
    const x = lateral * a * Math.cos(t*47);
    const y = lift * a * Math.cos(t*59);
    const roll = lateral * a * Math.cos(t*33);

    camera.translateX(.035 * x);
    camera.translateY(.042 * y);
    camera.translateZ(.055 * a * Math.cos(t*36));
    camera.rotateX(.0098 * y);
    camera.rotateY(-.0085 * x);
    camera.rotateZ(.012 * roll);

    if (ctx.state.mode !== 'fight' || !lens) return;
    // Aggressor closes in, victim reels out. Strike contact is held through
    // hitstop, then recovers in time to see the employee's next windup.
    const hold = 1 - smooth((t-.033)/.228);
    camera.fov -= lens * force * hold;
    if (pull) {
      // Follow the tether into the chair. Ease back before the punish ends.
      const tug = smooth(t/.185) * (1 - smooth((t-.20)/.265));
      camera.fov -= 2.25*tug;
      camera.rotateZ(.016*lateral*tug);
      camera.translateZ(-.13*tug);
    }
  }

  return {
    update, clear,
    dispose() {
      offStrike?.();
      offHit?.();
      offDuel?.();
    },
  };
}
