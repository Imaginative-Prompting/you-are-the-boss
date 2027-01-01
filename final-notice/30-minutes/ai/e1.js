// Dex Hall, Sales. He sees a two-hit window and tries to close in three.
// Once he starts the pitch he stops looking at the chair until the last swing.
export const profile = {
  speed: 5.25, reaction: .325, skill: .2, reserve: 16, healAt: 37, healDistance: 6.8
};

const call = {
  type: 'attack', name: 'Cold Call', style: 'slash', windup: .27, recovery: .21,
  damage: 10, range: 2.7, cost: 14, lunge: 1.25, angle: 2.1
};
const follow = {
  type: 'attack', name: 'Follow Up', style: 'backhand', windup: .24, recovery: .24,
  damage: 9, range: 2.8, cost: 14, lunge: .85, angle: 2.5
};
const close = {
  type: 'attack', name: 'Hard Close', style: 'slam', windup: .55, recovery: .74,
  damage: 13, range: 3.05, cost: 21, lunge: 1.4, angle: 1.6
};
const drive = {
  type: 'attack', name: 'Sales Drive', style: 'leap', windup: .47, recovery: .29,
  damage: 12, range: 2.8, cost: 18, lunge: 3.2, angle: 1.7
};
const spin = {
  type: 'attack', name: 'Full Commission', style: 'spin', windup: .44, recovery: .62,
  damage: 12, range: 3.15, cost: 19, lunge: .7, angle: 5.7
};
const bonus = {
  type: 'attack', name: 'Stretch Goal', style: 'leap', windup: .62, recovery: .82,
  damage: 14, range: 3, cost: 22, lunge: 2.6, angle: 2.1
};

function move(forward, side) {
  return {type: 'move', forward, side};
}

function pitch(c, strike, last = false) {
  const {m, t, e, variant} = c;
  const finish = t + strike.windup + strike.recovery;
  m.hp = e.hp;
  if (last) {
    m.step = 0;
    m.greedyUntil = 0;
    m.breakUntil = finish + (.26 + c.rng() * .35) / variant.pace;
    m.side *= -1;
    m.rounds++;
  } else {
    m.step++;
    // Enough time to queue one follow-up. A dodge, stagger or heal breaks it.
    m.greedyUntil = finish + .14;
  }
  return strike;
}

export function decide(c) {
  const {e, m, t, d, open, threat, variant, read} = c;
  const {stamina} = e;
  const {id} = variant;
  if (m.step === undefined) {
    m.step = m.rounds = m.breakUntil = m.nextDash = 0;
    m.side = variant.side;
    m.feint = id === 'bait' ? .55 : id === 'flank' ? .34 : 0;
  }

  // The standard double into an unsafe, narrow overhead is the lesson.
  // Off the fairway he swings anyway. Rolling away can strand him mid-pitch.
  if (m.step) {
    if (m.hp === e.hp && t <= m.greedyUntil) {
      const extra = id === 'overtime';
      const last = m.step >= (extra ? 3 : 2);
      const strike = m.step === 1 ? follow : extra ? (last ? bonus : spin)
        : id === 'flank' ? spin : id === 'bait' && !m.rounds ? drive : close;
      if (stamina >= strike.cost && d < strike.range + strike.lunge + 1.2) {
        return pitch(c, strike, last);
      }
    }
    m.step = m.greedyUntil = 0;
    m.side *= -1;
  }

  const expects = read.confidence >= .55 ? read.slot : -1;
  // A retreating chair can draw him into rolling backwards at the edge of
  // every sweep. After a rehearsed string of quick sweeps he gambles on
  // crossing the next one. A late swing still catches his landing.
  if (d > 6 && expects === 0 && read.confidence > .9 && read.held < .2) {
    m.crossUntil = t + 1.35;
  }
  m.rollForward = t < m.crossUntil ? .94 : undefined;
  const chase = read.kite > .5 || expects === 2;
  const punish = open > .2;
  const goLong = chase || id === 'rush' || id === 'overtime' || c.phase === 2;
  const reserve = id === 'overtime' ? 73 : goLong ? 53 : 49;

  // Catch his breath. Walk the edge of club range rather than idling in melee.
  if (stamina < reserve || (t < m.breakUntil && !punish)) {
    if (punish && stamina >= 29 && d < 3.4 && t > m.breakUntil) {
      return pitch(c, call, true);
    }
    return move(d < 4.4 ? -.78 : d > 6 ? .85 : .16, m.side * .72);
  }

  // He tries to draw out the same swing he just watched on the call.
  if (expects === 0 || expects === 3) {
    if (!m.rounds && t < 1.35 && !punish && d < 6.4) {
      return move(d < 5 ? -.55 : .12, m.side * .92);
    }
  }
  if (m.feint > 0 && !punish && !chase && d < 6.8) {
    m.feint -= c.dt;
    return move(id === 'bait' ? -.36 : .4, m.side * .88);
  }

  // Two whiffs against a circling chair make him leave the driver down
  // and take another stride. The third swing is still a commitment.
  const measured = c.whiffs >= 2;
  if (!measured && goLong && d > 3.5 && d < 5.75) return pitch(c, drive);
  if (d <= (measured ? 2.8 : punish ? 4 : 3.55)) return pitch(c, call);
  if ((!measured || d > 4.85) && t >= m.nextDash && stamina >= reserve + 12 && d < (goLong ? 9.1 : 6.8)
      && (!threat || punish || chase)) {
    m.nextDash = t + 1.25;
    return {type: 'dash', forward: 1, side: m.side * (id === 'flank' ? .56 : .14), distance: 3.45};
  }
  return move(1, m.side * (threat ? .6 : id === 'flank' ? .45 : .14));
}
