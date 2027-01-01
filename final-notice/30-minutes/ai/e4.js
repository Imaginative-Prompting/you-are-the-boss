// Vera Knox • Legal. The first rap is a question. After that she plants her
// feet, raises the gavel and tracks a retreat. Interrupt her long verdict
// and she remembers to shorten the next one. All times are combat seconds.
export const profile = {
  speed: 5.75, reaction: .245, skill: .62, training: .60, reserve: 24,
  healAt: 45, healDistance: 7.3, rollForward: .36, patience: .69
};

function gavel(name, style, windup, recovery, damage, range, lunge, angle, cost) {
  return {type:'attack', name, style, windup, recovery, damage, range, lunge, angle, cost};
}
const order   = gavel('Standing Order','leap',     .410, .279, 18, 3.35, 4.2, 1.9, 17);
const precedent = gavel('Precedent',     'slam',     .280, .223, 18, 3.05, 1.95,1.7, 14);
const answer  = gavel('Contempt',      'thrust',   .220, .170, 14, 2.95, 2.5, 1.8, 11);
const ask     = gavel('Objection',     'backhand', .255, .195, 12, 2.7,  1.3, 2.4, 13);
const sustain = gavel('Final Ruling',  'slam',     .680, .460, 20, 2.85, 2.1, 1.5, 20);
const summary = gavel('Overruled',     'slam',     .325, .295, 15, 2.8,  1.8, 1.8, 16);
const writ    = gavel('Bench Warrant', 'leap',     .455, .350, 17, 2.95, 3.3, 1.5, 18);
const stay    = gavel('Injunction',    'thrust',   .290, .260, 13, 2.7,  2.2, 1.2, 15);
const classAct = gavel('Class Action',  'spin',     .405, .370, 17, 3.15, 1.6, 5.5, 18);
const appeal  = gavel('Appeal',        'slash',    .220, .185, 11, 2.8,  1.4, 2.5, 13);
const triple  = gavel('Treble Damages','leap',     .595, .480, 20, 3.05, 3.7, 1.9, 21);

export function decide(c) {
  const {e, m, t, d, phase, open, variant:v, read, rng} = c;
  const {stamina, hp} = e;
  const bait = v.id === 'bait', rush = v.id === 'rush';
  const flank = v.id === 'flank', overtime = v.id === 'overtime';
  const habit = read.confidence >= .54 ? read.slot : -1;
  const chase = read.kite > .5 || habit === 2;
  const opening = open >= .16;
  const stepped = t - (c.steppedAt ?? -1) < .56;
  const predicted = habit >= 0 && read.confidence >= .7;
  const suppress = predicted && (habit === 3 || habit === 0);
  const engage = chase || opening || stepped || suppress;
  const free = stamina - profile.reserve;

  if (m.phase !== phase) {
    m.phase = phase;
    m.side = v.side;
    m.next = m.last = null;
    m.pause = m.dashAt = m.closeUntil = 0;
    m.brief = phase === 2;
    m.feint = bait;
    m.rest = false;
    m.approach = true;
    m.leapAt = 0;
    m.firstRaised = phase === 2;
    m.nextBait = false;
  }
  const walk = (forward, side) => ({
    type:'move', forward, side:m.side * side, speed:profile.speed * v.pace
  });
  const swing = (strike, next = null) => {
    m.last = strike;
    if (strike === sustain || strike === summary || strike === triple) m.firstRaised = true;
    m.nextBait = strike === stay;
    m.next = next;
    m.hp = hp;
    m.end = t + strike.windup + strike.recovery;
    m.pause = m.end + (next ? 0 : (bait ? .64 : rush || chase ? .09 : .25) + rng() * .16);
    m.approach = false;
    m.feint = false;
    if (!next) m.side *= -1;
    return strike;
  };

  // She knows when she's been hit. No access to the boss's current inputs.
  if (m.last && hp < m.hp) {
    if (m.last === sustain) m.brief = true;
    m.next = m.last = null;
    m.pause = 0;
  }
  if (m.last && t > m.end) m.last = null;
  m.rollForward = engage || habit === 1 ? .86 : habit === 0 ? -.72 : .74;
  m.rollSide = m.side;

  // Seen a tell? Step across a grab, out of a sweep, into a long cast.
  if (c.threat) {
    if (c.eta > .51 && d < 4.7 && free >= answer.cost)
      return swing(answer);
    return walk(engage || d > 5.4 ? .9 : .46, .73);
  }

  // The second miss exposes a retreating spiral. Stop throwing the
  // hammer at maximum reach and take two more strides before committing.
  if (c.whiffs >= 2) m.closeUntil = t + 3.65;
  if (t < m.closeUntil) {
    if (d > 4.45 || free < writ.cost) return walk(d > 2.6 ? 1 : 0, .13);
    return swing(d < 3.25 ? answer : writ);
  }

  // Repetition buys her a read. Close a little farther than the boss
  // expects with a longer jump. Changing the pattern exposes the landing.
  if (predicted && t >= m.leapAt && stamina >= order.cost + 12 && d > 5.45 &&
      d < 7.2 && (habit === 0 || (chase && opening))) {
    m.leapAt = t+3.1;
    return swing(order);
  }
  // A learned sidestep leaves time for one hard blow. On a narrow
  // opening she can risk a light jab, leaving just enough for one dash.
  const jab = stepped || predicted || (open > .18 && free < ask.cost && !m.rest);
  if (stepped && predicted && open > .08 && d < 4.8 && stamina >= precedent.cost + 12)
    return swing(precedent);
  if (jab && d <= 5.35 && open > .04 && stamina >= answer.cost + 12)
    return swing(answer);

  // Quick rap -> held ruling. Learn one abbreviated follow-up after an
  // interruption. Overtime adds a second rap and a long flying third beat.
  if (m.next && t <= m.end + .19 && free >= m.next.cost) {
    const strike = m.next;
    if (d <= strike.lunge + strike.range) {
      if (strike === summary) m.brief = false;
      return swing(strike, strike === appeal ? triple : null);
    }
    if (chase && d <= 6.05 && free >= writ.cost) return swing(writ);
    return walk(1, .07);
  }
  m.next = null;

  if (free < ask.cost) m.rest = true;
  if (free >= 32 || (opening && free >= ask.cost)) m.rest = false;
  if (m.rest || (t < m.pause && !opening && !chase)) {
    const orbit = (engage ? 3.65 : 4.6) + v.range;
    return walk(Math.max(-.85, Math.min(.85, (d - orbit) * .8)), .77);
  }

  // Bank a long opening for the raised gavel before her usual combo.
  if (!m.firstRaised && !predicted && opening && d < 4.75 &&
      !overtime && !rush && free >= sustain.cost) return swing(sustain);
  // Flank arrives obliquely. Quiet quitting fakes a rush and withdraws once.
  if (m.feint && d < 5.6 && !opening && !chase) {
    m.feint = false;
    m.pause = t + .53;
    return walk(-.91, .6);
  }
  if (d > 6.2 && t >= m.dashAt && free >= 32 &&
      (rush || chase || overtime || opening || (flank && m.approach))) {
    m.dashAt = t + 1.74;
    return {type:'dash', forward:1, side:m.side * (flank ? .86 : .16), distance:3.7};
  }
  if (flank && d < 4.6 && free >= classAct.cost && m.approach) return swing(classAct);
  if (d <= 3.9) {
    if (overtime) return swing(ask, appeal);
    if (bait && !opening && !m.nextBait) return swing(ask);
    const quick = m.brief || rush || habit === 0 || (phase === 2 && rng() < .55);
    return swing(ask, quick ? summary : sustain);
  }
  if (d <= 4.8 && free >= stay.cost && (opening || (bait && !m.nextBait) || habit === 3))
    return swing(stay, bait ? null : summary);
  if (d <= 6.05 && free >= writ.cost && (chase || rush || opening || phase === 2))
    return swing(writ, rush ? ask : null);
  return walk(1, chase || opening ? .1 : flank || habit === 3 ? .81 : .32);
}
