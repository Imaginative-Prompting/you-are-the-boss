// Mae Cross • HR. Two cuts from opposing sides, then a conspicuous exit.
// The boss can shorten that exit with the wall, or delay into her return.
export const profile = {
  speed: 6.45, reaction: .19, skill: .91, patience: .9, reserve: 24,
  healAt: 47, healDistance: 7.6, rollForward: .35
};

const cut = {
  type: 'attack', name: 'Quick Sync', style: 'slash',
  windup: .235, recovery: .17, damage: 12, range: 2.85, lunge: .8, angle: 2.15, cost: 14
};
const riposte = {
  type: 'attack', name: 'Fast Track', style: 'thrust',
  windup: .22, recovery: .165, damage: 15, range: 3, lunge: 2.8, angle: 1.55, cost: 12
};
const cross = {
  type: 'attack', name: 'Benefits Cut', style: 'backhand',
  windup: .265, recovery: .32, damage: 17, range: 3.05, lunge: 1.35, angle: 2.55, cost: 17
};
const chase = {
  type: 'attack', name: 'Exit Interview', style: 'thrust',
  windup: .335, recovery: .28, damage: 16, range: 2.85, lunge: 2.95, angle: 1.35, cost: 18
};
const wheel = {
  type: 'attack', name: 'Annual Cuts', style: 'spin',
  windup: .29, recovery: .35, damage: 18, range: 3.3, lunge: .9, angle: 6.28, cost: 19
};
const overtime = {
  type: 'attack', name: 'Unpaid Overtime', style: 'leap',
  windup: .395, recovery: .22, damage: 17, range: 3.0, lunge: 3.35, angle: 2.2, cost: 18
};

export function decide(c) {
  const { e, m, t, d, open, threat, rng, read, variant } = c;
  const rush = variant.id === 'rush', bait = variant.id === 'bait';
  const flank = variant.id === 'flank', extra = variant.id === 'overtime';
  const s = m.mae ??= {
    side: variant.side, turn: t + 1.4, dash: 0, breakUntil: 0,
    follow: 0, expire: 0, stepUntil: 0, catchBreath: false,
    // The opening in the bait fight is a fake rush.
    feint: bait, phase: c.phase, hp: e.hp, last: null
  };

  const chaseHabit = read.kite > .5 || read.slot === 2;
  const circle = read.slot === 1 || read.slot === 3;
  const sweep = read.slot === 0;
  const repeated = read.confidence > .5 && read.held < .45 && read.slot !== 1;
  const stamina = e.stamina;
  const press = chaseHabit || rush || c.phase === 2;
  const speed = profile.speed * variant.pace;
  const walk = (forward, side) => ({type: 'move', forward, side: s.side * side, speed});
  const punish = open > .215;

  // The choice of follow-up is made on the first cut. Rolls and stuns
  // run out the clock on a combo. Nobody waits to see the boss's next input.
  function strike(attack, follow = 0) {
    s.last = attack;
    s.follow = follow;
    const end = t + attack.windup + attack.recovery;
    s.side *= -1;
    s.turn = end + .8 + rng() * .5;
    if (follow) {
      s.stepUntil = end + (press || punish ? .04 : .13) + rng() * .055;
      s.expire = end + .43;
    } else {
      s.breakUntil = end + (bait ? .9 : press ? .26 : .46) + .18 * rng();
    }
    return attack;
  }

  // A trade breaks the string. When punished during a cross, she fakes
  // the next entry, giving the boss time to place a strike at her exit.
  if (e.hp < s.hp) {
    if (s.follow || s.last === cross) s.feint = true;
    s.follow = 0;
  }
  s.hp = e.hp;
  if (s.phase !== c.phase) {
    s.phase = c.phase;
    s.follow = 0;
    s.breakUntil = 0;
    s.dash = 0;
  }
  if (t >= s.turn) {
    s.turn = t + 1.25 + rng() * 1.1;
    s.side *= -1;
  }
  m.rollSide = s.side;
  m.rollForward = repeated ? .9 : sweep ? -.75 : chaseHabit ? .85 : profile.rollForward;
  if (threat) {
    s.follow = 0;
    if (c.eta < Infinity && c.eta > .56 && d < 3.45 && stamina >= 42) return strike(cut);
    return walk(sweep ? -.95 : chaseHabit ? .45 : -.23, sweep ? .45 : 1);
  }

  // A repeated quick attack teaches her to roll *into* it and stab
  // as she rises. A change of timing can leave her without a roll.
  if (repeated && (open > .01 || t - c.steppedAt < .5)) {
    if (d < 5.6 && stamina >= 16) return strike(riposte);
    return walk(1, .2);
  }

  if (stamina < profile.reserve + cut.cost) s.catchBreath = true;
  if (stamina >= 63 || (punish && stamina >= 41)) s.catchBreath = false;
  if (s.catchBreath) {
    const spacing = (sweep ? 6.6 : chaseHabit ? 3.4 : 4.8) + variant.range;
    return walk((d - spacing) * .7, .78);
  }

  // When the chair keeps spiralling out of reach, close an extra step
  // before committing to a wider cut. No bonus reach or tracking.
  if (c.whiffs >= 2 && !punish && stamina >= 43) {
    s.follow = 0;
    if (d < 3.1) return strike(wheel);
    if (d > 5.3 && d < 10 && t >= s.dash && stamina >= 62) {
      s.dash = t + 2.2;
      return {type:'dash', forward:1, side:s.side*.1, distance:4};
    }
    return walk(1, .1);
  }

  // Cross back through the first cut. Overtime adds a third, spinning cut.
  if (s.follow && t < s.expire) {
    const next = s.follow === 2 ? wheel : cross;
    if (t < s.stepUntil && !punish) return walk(.05, 1);
    if (stamina >= next.cost + profile.reserve && d <= next.range + next.lunge - .18) {
      return strike(next, extra && s.follow === 1 ? 2 : 0);
    }
    if (d > 4 && stamina > 43) return walk(1, .35);
  }
  s.follow = 0;
  if (!punish && t < s.breakUntil) return walk(d < 4.8 ? -.8 : .05, .76);
  if (s.feint && d < 5.3 && !punish) {
    s.feint = false;
    s.breakUntil = t + .38;
    return walk(-.75, .85);
  }

  const pair = () => !bait && stamina >= 56 && (punish || press || extra || rng() < .72) ? 1 : 0;
  if (d <= 3.35) return strike(cut, pair());
  if (flank && d <= 3.9 && stamina >= 43) return strike(wheel);
  if (extra && d <= 6 && stamina >= 43) return strike(overtime, 1);

  // Catch a retreat with the tip of a thrust. At the edge of its reach,
  // sidestepping the narrow angle earns a longer punish than the quick cut.
  const reach = press || punish || sweep ? 5.45 : flank || s.last === chase || s.last === cross ? 3.35 : 4.5;
  if (d < reach && stamina >= 42) return strike(chase, pair());
  if (d > reach + .9 && d < 11 && t >= s.dash && stamina >= 67 && !bait) {
    s.dash = t + 2.2;
    return {type: 'dash', forward: 1, side: s.side * (flank ? .8 : rush ? .06 : .34),
      distance: Math.min(4.1, d - 2.8)};
  }
  return walk(1, press || punish ? .19 : flank || circle ? .95 : .51);
}
