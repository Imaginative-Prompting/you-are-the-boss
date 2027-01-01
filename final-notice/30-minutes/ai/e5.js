// Cal Holt • Finance. The case is a shield until the instant it becomes a weapon.
// A heavy hold outlasts his brace, a grab goes through it, and a second hit
// before the case comes down breaks right through the spent guard.
export const profile = {
  speed: 5.8, reaction: .215, skill: .77, patience: .72,
  reserve: 24, rollForward: .52, counter: true, healAt: 39, healDistance: 7.5
};

function strike(name, style, windup, recovery, damage, range, lunge, cost, angle) {
  return {type:'attack', name, style, windup, recovery, damage, range, lunge, cost, angle};
}

const BRACE = {
  ...strike('Chargeback', 'guard', .41, .25, 14, 2.85, 1.35, 12, 2.3), parry:true
};
const HEDGE = {
  ...strike('Hedge', 'guard', .295, .175, 13, 3, 1.85, 11, 2.25), parry:true
};
const RIPOSTE = strike('With Interest', 'backhand', .23, .34, 15, 3, 1.2, 14, 2.6);
const OVERDRAFT = strike('Overdraft', 'backhand', .34, .38, 16, 3.1, 1.15, 16, 2.6);
const JAB = strike('Spot Check', 'thrust', .24, .25, 12, 2.8, 1.25, 13, 1.8);
const CHASE = strike('Margin Call', 'leap', .5, .43, 19, 3.1, 3.65, 19, 1.95);
const SWEEP = strike('Write-Off', 'spin', .38, .43, 17, 3.35, 1.9, 17, 3.6);
const COLLECT = strike('Collections', 'backhand', .36, .4, 17, 3.05, 3.05, 17, 2.6);
const SLAM = strike('Closing Bell', 'slam', .44, .45, 20, 3, 2, 18, 2.1);
// Leave a quarter second to recognize the raised case and begin Recall.
const OVERTIME = {
  ...strike('Open Market', 'guard', .84, .19, 18, 3.1, 2.9, 16, 2.55), parry:true
};
const PAYOUT = strike('Compound Interest', 'spin', .31, .34, 20, 3.45, 1.75, 17, 4.65);

function move(forward, side) {
  return {type:'move', forward, side};
}

// Lock the next decision to this move, never to the frame rate. If knocked out
// of a sequence or forced to evade, abandon it instead of queuing a late hit.
function commit(c, attack, next = null) {
  const {m, t, rng, variant} = c;
  const end = t + attack.windup + attack.recovery;
  m.ready = end + (.45 + .46*rng())/variant.pace;
  m.follow = next;
  m.hedged = attack === HEDGE;
  m.window = end + .19;
  m.side = rng() < .65 ? -m.side : m.side;
  m.feint = variant.id === 'bait';
  m.strokes++;
  return attack;
}

export function decide(c) {
  const {e, m, t, d, read, variant, open, rng} = c;
  const {stamina} = e;
  const {id, pace} = variant;
  if (m.strokes === undefined) {
    m.strokes = 0;
    m.side = variant.side;
    m.ready = id === 'rush' ? 0 : (.95 + .38*rng())/pace;
    m.feint = id === 'bait';
    m.dashAt = 0;
    m.phase = c.phase;
  }
  if (m.phase !== c.phase) {
    m.phase = c.phase;
    m.follow = null;
    m.hedged = false;
    m.ready = t + .28;
    m.dashAt = 0;
    m.banking = false;
  }

  const sweep = read.slot === 0 && read.confidence >= .5 && read.held < .35;
  const ranged = read.slot === 2 && read.confidence >= .5;
  const grab = read.slot === 3 && read.confidence >= .5;
  const pursue = ranged || read.kite > .5;
  const rush = pursue || id === 'rush' || c.phase === 2;
  const blocked = e.riposte;
  const missed = m.hedged && !blocked;
  e.riposte = false;
  m.hedged = false;

  // After a string of quick sweeps he braces on the lift alone, expecting
  // another. Switch to a grab to pull the case aside. Hold the sweep and
  // he'll commit his backhand into the pause after his missed block.
  if (missed && t <= m.window && c.threat && d < 4.1 && stamina >= 40)
    return commit(c, OVERDRAFT);
  if (sweep && c.threat && d < 4.95) {
    if (stamina >= 35 && c.eta < .275) return commit(c, HEDGE);
    if (c.slot !== 0 && stamina >= 36 && c.eta < .36) return commit(c, BRACE);
  }
  if (c.counter && d <= 4.1 && stamina >= 36) return commit(c, BRACE);
  if (c.threat) {
    m.follow = null;
    return move(d > 5 && pursue ? .8 : -.65, m.side * .82);
  }

  // A clean guard gets a quick second swing. He only cashes it in if he can
  // still afford to roll. A marked delay between contacts invites a grab.
  if (blocked && !sweep && t <= m.window && d < 4.2 && stamina >= 38) {
    return commit(c, id === 'overtime' && stamina >= 41 ? PAYOUT : RIPOSTE);
  }

  const next = m.follow;
  if (next && t <= m.window && d < next.range + next.lunge && stamina >= next.cost+24) {
    return commit(c, next);
  }
  m.follow = null;

  // Keep a roll in reserve. Retreat has a little hysteresis so he circles
  // instead of stuttering on the stamina threshold.
  if (stamina < 38) m.banking = true;
  if (stamina >= 55 || (open > .3 && stamina >= 38)) m.banking = false;
  if (m.banking) return move(d < (pursue ? 4 : 6) ? -.79 : -.08, m.side*.64);

  // Two whiffs at the edge teach him to take another step before swinging.
  // The briefcase hooks around a circling chair. Bait it, then turn in.
  if (c.whiffs >= 2) m.collectUntil = t + 4;
  if (t < m.collectUntil) {
    if (d > 4.65) return move(1, .13*m.side);
    if (stamina >= 41 && (t >= m.ready || open > .2)) return commit(c, COLLECT);
    return move((d-2.85)*.7, m.side*.45);
  }

  // When the boss shows a sweep habit, stop chasing into the second cut.
  // Let the boss come to the case. A late hold or a grab can break this read.
  if (sweep && d < 6.5) {
    if (t - c.steppedAt < .54 && open > .12 && d < 4.1 && stamina >= 38) return commit(c, JAB);
    if (t < m.ready || open > 0) return move((d - 3.45)*.7, m.side*.54);
  }

  if (id === 'overtime' && stamina >= 60 && d < 5.95 && (open > .22 || t >= m.ready)) {
    return commit(c, OVERTIME, JAB);
  }

  // He can punish recovery but a short one only earns a single jab.
  if (open > .08 && d < 4.1) {
    if (open > .54 && stamina >= 42) return commit(c, SLAM);
    return commit(c, JAB, id === 'rush' && open > .36 ? RIPOSTE : null);
  }
  if (open > .21 && d < 5.2 && stamina >= 41) return commit(c, SWEEP);

  if (d > 7 && t >= m.dashAt && stamina >= 61 && (rush || open > .32)) {
    m.dashAt = t + 2.15;
    return {type:'dash',forward:1,side:m.side*(id === 'flank' ? .72 : .26),distance:3.7};
  }
  if (d > 5.2 && d < 6.5 && stamina >= 43 && (open > .35 || (rush && t >= m.ready))) {
    return commit(c, CHASE);
  }

  // Show the case just outside reach, then wait half a beat for the swing.
  // A player who keeps waiting will get checked. Bait builds duck away once.
  if (m.feint && d < 4 && stamina >= 62) {
    m.feint = false;
    m.ready = t + .47;
    return {type:'dash',forward:-.64,side:m.side,distance:2.55};
  }
  if (t >= m.ready && d < 5.05 && stamina >= 42) {
    if (id === 'flank' || d > 4.05) return commit(c, SWEEP);
    if (id === 'rush' || pursue) return commit(c, JAB, RIPOSTE);
    if (grab) return commit(c, JAB);
    return commit(c, m.strokes % 3 === 2 ? SLAM : JAB);
  }

  const stand = (grab ? 5.5 : rush ? 2.95 : 3.75) + variant.range;
  const forward = t >= m.ready ? 1 : Math.max(-.78, Math.min(1, (d-stand)*.88));
  const side = id === 'flank' ? .96 : d > stand+1 ? .18 : .53;
  return move(forward, m.side*side);
}
