// Pip Bell, Intern. A nervous two-beat clipboard combo and a very
// predictable double roll. Holding a swing catches Pip standing back up.
export const profile = {
  speed: 5.25, reaction: .34, skill: .12, reserve: 17,
  healAt: 42, healDistance: 6.2, healSide: 1,
  rollForward: .12, rollSide: 1, panic: true, patience: .06
};

const initial = { type: 'attack', name: 'Initial Here', style: 'thrust',
  windup: .32, recovery: .28, damage: 10, range: 2.75, lunge: .85, angle: 1.55, cost: 15 };
const sign = { type: 'attack', name: 'And Here', style: 'backhand',
  windup: .26, recovery: .38, damage: 11, range: 2.9, lunge: .65, angle: 2.5, cost: 16 };
const stamp = { type: 'attack', name: 'Expedite', style: 'leap',
  windup: .46, recovery: .48, damage: 13, range: 2.85, lunge: 2.45, angle: 1.9, cost: 21 };
const spin = { type: 'attack', name: 'Carbon Copy', style: 'spin',
  windup: .38, recovery: .39, damage: 12, range: 3.15, lunge: 1, angle: 5.4, cost: 18 };
const finish = { type: 'attack', name: 'Final Approval', style: 'slam',
  windup: .54, recovery: .55, damage: 14, range: 3, lunge: 1.65, angle: 1.85, cost: 22 };

function step(forward, side) {
  return { type: 'move', forward, side };
}

function swing(c, move, next, rest) {
  const p = c.m.pip;
  p.turns++;
  p.next = next;
  p.hp = c.e.hp;
  const end = c.t + move.windup + move.recovery;
  p.followUntil = end + .2;
  p.restUntil = end + (rest + c.rng() * .16) / c.variant.pace;
  return { ...move };
}

export function decide(c) {
  const { e, m, t, d, open, read, variant } = c;
  const p = m.pip ??= { turns: 0, next: null, restUntil: 0, dashAt: 0, closeUntil: 0,
    start: .19 + c.rng() * .16 };
  const side = variant.side || 1;
  const overtime = variant.id === 'overtime';
  const bait = variant.id === 'bait';
  const flank = variant.id === 'flank';
  const rush = variant.id === 'rush' || overtime;
  const learned = read.confidence > .5;
  const chase = read.kite > .5 || (learned && read.slot === 2);

  // If interrupted or out of reach, abandon the second signature.
  if (p.next) {
    const move = p.next;
    p.next = null;
    if (e.hp === p.hp && t <= p.followUntil && d <= move.range + move.lunge && e.stamina >= move.cost) {
      return swing(c, move, overtime && move === spin ? finish : null, .48);
    }
  }

  // Pip stops to check the paperwork. This is a clean window even for a
  // heavy. A long boss whiff gives Pip the confidence to start early.
  if (e.stamina < initial.cost || (t < p.restUntil && open < .38)) {
    return step(d < 3.5 ? -.54 : .08, side * .47);
  }

  // Approach on a shallow curve. On later runs some openings involve
  // sidestepping or feinting a rush just outside the reach of a grab.
  if (!p.turns && !chase && t < p.start && !rush) return step(.42, .52 * side);
  if (!p.turns && bait && d < 6 && t < 1.65 && open < .2) return step(-.32, .85 * side);
  if (d > 5.7 && d < 10.5 && (rush || chase || open > .3) && t >= p.dashAt && e.stamina >= 46) {
    p.dashAt = t + 3;
    return { type: 'dash', forward: 1, side: side * .16, distance: 3.1 };
  }

  // After missing twice, spend a few seconds taking an extra step before
  // swinging. A chair in a wide spiral can otherwise bait the same miss forever.
  if (c.whiffs >= 2) p.closeUntil = t + 5;
  const closer = t < p.closeUntil;
  const committed = rush || chase || open > .22 || (learned && read.slot === 3);
  if (d > 3.25 && d <= (committed && !closer ? 4.85 : 4.1) && e.stamina >= stamp.cost &&
      (committed || p.turns % 4 === 3)) {
    return swing(c, stamp, overtime ? spin : null, .47);
  }
  if (closer && d > 2.9) return step(1, side * .1);
  if (d > 3.25) return step(1, side * (flank ? .87 : chase ? .06 : .25));

  if (flank && p.turns % 2 === 0 && e.stamina >= spin.cost)
    return swing(c, spin, null, .37);

  // Practice the signature twice, but rarely dare on a first approach.
  const follow = overtime ? spin : (!bait && (open > .18 || rush || p.turns % 4 === 1) ? sign : null);
  return swing(c, initial, follow, bait ? .77 : .44);
}
