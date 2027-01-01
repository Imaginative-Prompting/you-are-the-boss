// Noel Ward • Co-founder
// The first shareholder fences to a rhythm. Let the attack beat pass and
// Noel steps in. Show a long lift and there's time to steal one cut first.
export const profile = {
  speed: 6.65, reaction: .18, skill: .98, patience: .96,
  reserve: 25, healAt: 39, healDistance: 8.4, counter: true,
};

function sword(name, style, windup, recovery, damage, range, lunge, angle, cost) {
  return { type: 'attack', name, style, windup, recovery, damage, range, lunge, angle, cost };
}
const point = sword('Point of Order', 'thrust', .235, .215, 13, 3.1, 1.7, 1.7, 14);
const returnCut = sword('Rebuttal', 'backhand', .27, .27, 16, 3.2, 1.42, 2.6, 16);
const traverse = sword('Across the Aisle', 'spin', .34, .33, 18, 3.4, 2.05, 4.6, 17);
const bind = { ...sword('Veto', 'guard', .33, .2, 12, 3, 1.1, 2.45, 12), parry: true };
const proxy = { ...sword('Proxy Vote', 'guard', .295, .14, 14, 3.1, 1.9, 2.15, 12), parry: true };
const carry = sword('Motion Carried', 'thrust', .23, .19, 16, 3.15, 2.65, 1.75, 13);
const divide = sword('Split Decision', 'slash', .265, .22, 15, 3.2, 2.28, 2.25, 16);
const chase = sword('Hostile Bid', 'leap', .425, .34, 20, 3.3, 4.08, 2.14, 19);
const finish = sword('Casting Vote', 'slam', .39, .36, 20, 3.2, 2, 2.35, 19);
const special = sword('Emergency Session', 'thrust', .33, .18, 15, 3.25, 3.25, 1.55, 16);

export function decide(c) {
  const { t, m, e, d, phase, open, threat, read, variant, rng } = c;
  const { id, pace } = variant;
  const rush = id === 'rush', bait = id === 'bait', flank = id === 'flank';
  const extra = id === 'overtime';
  const s = m.noel ??= {
    phase, side: variant.side, beat: t + (rush ? .15 : bait ? 1.7 : .95),
    dashAt: t, intent: id, follow: null, bank: false, count: 0
  };
  if (phase !== s.phase) {
    // The Cloud breaks the familiar tempo. Lead with a leaping attack.
    s.phase = phase;
    s.follow = null;
    s.beat = t + .34;
    s.intent = 'rush';
    s.dashAt = t + .75;
    s.side *= -1;
  }

  // Pre-position on the call's expectation, even when that read is wrong.
  const expect = read.confidence >= .53 ? read.slot : -1;
  const pursue = read.kite > .5 || expect === 2;
  const practiced = expect === 0 && read.confidence >= .65 && read.held < .51 && phase === 2;
  const wide = expect === 0 && !pursue && !practiced;
  const pressure = pursue || phase === 2 || rush;
  const ready = t >= s.beat;
  const stamina = e.stamina;
  const reserve = profile.reserve;
  m.rollSide = s.side;
  if (practiced) m.rollForward = .88;
  else if (wide) m.rollForward = -.94;
  else if (pursue || expect === 1) m.rollForward = .91;
  else m.rollForward = expect === 3 ? -.35 : .44;
  const walk = (forward, side) => ({
    type: 'move', forward, side: s.side * side, speed: profile.speed * pace
  });
  function dash(forward, side, distance) {
    s.dashAt = t + 1.55;
    return { type: 'dash', forward, side: s.side * side, distance };
  }
  function commit(move, next = null) {
    const end = t + move.windup + move.recovery;
    s.follow = next;
    s.until = end + .17;
    s.beat = end + ((pressure ? .29 : bait ? .71 : .47) + .22 * rng()) / pace;
    s.intent = '';
    s.side *= -1;
    ++s.count;
    return move;
  }
  const can = move => stamina >= reserve + move.cost && d <= move.range + move.lunge;

  const riposte = e.riposte;
  e.riposte = false;
  // The wing sweep is slow enough to bind twice on a good read. A
  // second guard costs another 36 stamina. Grabs cut through both.
  if (practiced && threat && c.slot === 0 && d <= 4.95 &&
      c.eta <= .28 && stamina >= 36) return commit(proxy);
  if (c.counter && d < (expect >= 0 ? 4.1 : 2.9) && stamina >= 36) return commit(bind);
  if (threat) {
    s.follow = null;
    // Jab under a visible lift, leaving time for the roll. A player who
    // only showed slow heavies on the call can punish this with a quick tap.
    if (Number.isFinite(c.eta) && c.eta > (expect < 0 ? .82 : .64) &&
        can(point) && (ready || read.held > .58)) return commit(point);
    if (c.slot === 2 || c.slot === 3) return walk(pursue ? .5 : .08, 1);
    if (c.slot === 0 && practiced) return walk(.92, .34);
    if (c.slot === 0 && d > 3.8) return walk(-1, .32);
    return walk(d > 4.5 ? .73 : .1, .9);
  }
  // Dash into the familiar tell, thrust out of it. The step itself is
  // controlled by dodge.js and can be caught by an unexpected delay.
  if (c.steppedAt > t - .51 && can(carry)) return commit(carry);
  if (riposte && can(returnCut) && t < s.until) return commit(returnCut);

  // Two strokes at most unless the office is working overtime. Evading
  // or being interrupted costs the follow-up. Bait the return cut to win
  // a committed window for grabs, or force a third roll to empty reserves.
  if (s.follow && t <= s.until && can(s.follow)) {
    return commit(s.follow, extra && s.follow === returnCut ? finish : null);
  }
  s.follow = null;
  if (stamina < reserve + point.cost) s.bank = true;
  if (stamina >= 58 || (open > .17 && stamina >= reserve + point.cost)) s.bank = false;
  if (s.bank) return walk((d - (wide ? 7.25 : pursue ? 3.7 : 5.4)) * .7, .86);

  // Reach into the recovery on the first safe beat, including after a roll.
  if (open > (expect < 0 ? .265 : .06)) {
    if (extra && can(special)) return commit(special, returnCut);
    if (open > .5 && can(point)) return commit(point, returnCut);
    if (can(point)) return commit(point);
    if (can(divide)) return commit(divide);
    if (can(chase)) return commit(chase);
  }

  // The opening footwork is legible before the sword comes out.
  if (s.intent === 'bait' && d < 6.25 && stamina > 61) {
    s.intent = '';
    s.beat = t + .58;
    return dash(-.6, 1, 2.4);
  }
  if (s.intent === 'flank' && d < 7.85 && stamina > 61) {
    s.intent = '';
    s.beat = t + .35;
    return dash(.71, 1, 3.7);
  }
  if (d >= 7.4 && t >= s.dashAt && stamina >= 59 &&
      (s.intent === 'rush' || pursue || ready || open > .28))
    return dash(1, flank ? .54 : .17, Math.min(4.42, d - 4.2));

  // If the chair spirals just beyond the tip, stop swinging from the
  // same distance. Take one more step before committing to a thrust.
  if (ready && c.whiffs >= 2) {
    if (d < 4.05 && can(point)) return commit(point);
    return walk(1, .08);
  }

  if (ready) {
    if (extra && can(special)) return commit(special, returnCut);
    if (can(chase) && (s.intent === 'rush' || d > 5.5)) return commit(chase);
    if (can(traverse) && (flank || expect === 3)) return commit(traverse);
    if (can(point) && (rush || (pressure && s.count % 2 === 0))) return commit(point, returnCut);
    if (can(finish) && s.count % 3 === 2) return commit(finish);
    if (can(divide)) return commit(divide, !bait && stamina > 60 ? returnCut : null);
    if (can(point)) return commit(point);
  }

  // Between beats drift back to measure. A sideways reset invites a
  // mistimed slash. One full approach later the side of the duel reverses.
  const measure = (wide ? 7.42 : pursue ? 2.9 : expect === 3 ? 5.8 : 4.25) + variant.range;
  if (ready || d > measure + 1.5 || open > .06) return walk(1, flank ? .61 : .24);
  return walk((d - measure) * .84, .88);
}
