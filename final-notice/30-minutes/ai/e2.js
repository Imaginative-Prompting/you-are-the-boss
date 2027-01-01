// Iris Penn • Designer. Draw one straight line, tap the endpoint, lift the pen.
// She's good at finding that line. Once she has it she ALWAYS commits.
export const profile = {
  speed: 5.75, reaction: .28, skill: .45, training: .14,
  reserve: 21, healAt: 41, healDistance: 7.2, rollForward: -.3, patience: .39
};

const hairline = {
  type: 'attack', name: 'Hairline', style: 'thrust',
  windup: .28, recovery: .24, damage: 11, range: 2.85,
  lunge: 1.9, angle: 1.31, cost: 13
};
const stroke = {
  type: 'attack', name: 'Snap to Grid', style: 'thrust',
  windup: .47, recovery: .29, damage: 14, range: 2.65,
  lunge: 3.7, angle: 1.26, cost: 18
};
const point = {
  type: 'attack', name: 'Anchor Point', style: 'thrust',
  windup: .23, recovery: .28, damage: 10, range: 2.7,
  lunge: .62, angle: 1.63, cost: 14
};
const curve = {
  type: 'attack', name: 'Bézier Curve', style: 'backhand',
  windup: .32, recovery: .32, damage: 12, range: 2.68,
  lunge: 1.1, angle: 3.2, cost: 16
};
const redraw = {
  type: 'attack', name: 'Final_Final_v2', style: 'leap',
  windup: .54, recovery: .46, damage: 18, range: 3.05,
  lunge: 4.35, angle: 1.8, cost: 21
};

function walk(forward, side, speed) {
  return { type: 'move', forward, side, speed };
}
function dash(forward, side, distance) {
  return { type: 'dash', forward, side, distance };
}

// Store a short-lived follow-up. A roll, heal or stagger breaks the sequence.
function commit(c, move, next) {
  c.m.next = next;
  c.m.until = c.t + (move.type === 'dash' ? .32 : move.windup + move.recovery) + .15;
  c.m.atHP = c.e.hp;
  return move;
}

export function decide(c) {
  const {m, d, t, e, read, variant} = c;
  const {stamina} = e;
  const {id} = variant;
  const rush = id === 'rush', flank = id === 'flank', bait = id === 'bait';
  const favorite = read.confidence > .5 ? read.slot : -1;
  const learned = favorite >= 0 && read.confidence >= .72;
  const speed = profile.speed * variant.pace;
  m.lineup = 0;
  m.rollForward = learned && (favorite === 0 || favorite === 3) ? .78 : undefined;

  if (!m.side) {
    m.side = variant.side;
    m.strokes = 0;
    m.ready = 0;
    m.dashAfter = 0;
    m.chaseUntil = 0;
    m.phase = c.phase;
  }
  if (m.phase !== c.phase) {
    m.phase = c.phase;
    m.next = null;
    m.ready = t + .42;
    m.side *= -1;
  }

  // A single tap after the thrust, then a diagonal exit. The overtime
  // revision turns the familiar exit into the first half of a new attack.
  if (m.next && (t > m.until || e.hp !== m.atHP)) m.next = null;
  // If the chair has pulled clear by the time she recovers, shorten the
  // next line. Standing still again can lure her right into a swing.
  if (m.next === 'endpoint' && d > 3.5) m.chaseUntil = t + 4;
  const chasing = t < m.chaseUntil || read.kite > .5;
  const crowd = chasing || favorite === 2;
  if (m.next) {
    const next = m.next;
    m.next = null;
    if (next === 'endpoint' && !c.threat && d < 3.5 && !bait) {
      const finisher = flank || (rush && m.strokes % 2 === 0) ? curve : point;
      if (stamina >= finisher.cost + profile.reserve) return commit(c, finisher, 'lift');
    }
    if (next === 'redo' && d < 6.6 && stamina >= redraw.cost) {
      return commit(c, redraw, 'finish');
    }
    m.side *= -1;
    if (id === 'overtime' && next !== 'finish' && d < 4 && stamina >= 38) {
      return commit(c, dash(-.68, .74 * m.side, 3.65), 'redo');
    }
    m.ready = 0;
    if (!crowd && !rush && d < 4 && stamina >= 36) {
      m.dashAfter = t + 1;
      return dash(-.88, .48 * m.side, 3.15);
    }
  }

  // After an observed whiff, reach for the stylus even if it leaves only
  // part of a roll in reserve. This is where delayed follow-ups catch her.
  const punish = c.open > .14;
  if (!c.threat && learned && d < 4.52 && stamina >= 21) {
    return commit(c, hairline, 'lift');
  }
  const ready = stamina >= stroke.cost + (punish ? 12 : profile.reserve);
  if (ready && punish && d < 3.2) return commit(c, point, 'lift');

  // Favor a slightly wider arc against repeated sweeps and grabs. Keep the
  // point close against ranged builds. The boss can teach her the wrong gap.
  const gap = crowd ? 4.1 : (favorite === 0 || favorite === 3) ? 5.55 : 5;
  const radius = Math.min(5.75, gap + .35 * variant.range);
  if (d > 7.1) {
    m.ready = 0;
    if (t >= m.dashAfter && stamina >= 54 && (rush || crowd || d > 11.2)) {
      m.dashAfter = t + 1.15;
      return dash(.98, .2 * m.side, 3.65);
    }
    return walk(1, (flank ? .58 : .17) * m.side, speed);
  }
  if (!m.ready) {
    const pause = bait ? .64 : flank ? .56 : rush ? .04 : .33;
    m.ready = t + (pause + c.rng() * .12) / variant.pace;
    // Bait opens with a false start before the usual line.
    if (bait && !m.strokes && !m.feint && stamina >= 56) {
      m.feint = true;
      return dash(.16, m.side, 2.8);
    }
  }
  const reach = chasing ? (c.phase === 2 ? 4.55 : 5) : 5.88;
  if ((!c.threat || !learned) && ready && d < reach && (punish || crowd || t >= m.ready)) {
    m.strokes++;
    m.ready = 0;
    return commit(c, stroke, 'endpoint');
  }
  if (ready && d >= reach && (chasing || t > m.ready + .52)) {
    return walk(1, .12 * m.side, speed);
  }

  // For a measured stroke she steadies her hand. The same scalar drives
  // her leaning pose and the stylus glint before the actual wind-up.
  if (ready && !crowd && d < 6.6 && m.ready > t) {
    m.lineup = Math.max(0, 1 - (m.ready - t) / .24);
  }
  // Back out to reload stamina while moving tangentially to the chair.
  const offset = d - radius;
  const forward = Math.max(-.82, Math.min(1, offset * .67));
  return walk(forward, m.side * (flank ? .95 : .71) * (1 - .7 * m.lineup), speed);
}
