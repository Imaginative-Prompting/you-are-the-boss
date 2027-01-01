// Omar Pike • IT. Stake out a lane, then follow a sidestep with a running
// keyboard strike. His tell is the turn sideways just before he presses Enter.
export const profile = {
  speed: 5.8, reaction: .268, skill: .46, training: .48, patience: .49, reserve: 22,
  rollForward: .57, healAt: 43, healDistance: 8
};

const hotkey = { type: 'attack', name: 'Hotkey', style: 'thrust', windup: .24,
  recovery: .23, damage: 11, range: 2.98, cost: 12, angle: 2.2, lunge: 2.08 };
const control = { type: 'attack', name: 'Control', style: 'thrust', windup: .32,
  recovery: .23, damage: 12, range: 2.8, cost: 15, angle: 1.95, lunge: 1.6 };
const alt = { type: 'attack', name: 'Alt', style: 'backhand', windup: .26,
  recovery: .24, damage: 10, range: 3, cost: 14, angle: 2.35, lunge: .8 };
const del = { type: 'attack', name: 'Delete', style: 'slam', windup: .55,
  recovery: .50, damage: 19, range: 3, cost: 21, angle: 1.85, lunge: 2.1 };
const remote = { type: 'attack', name: 'Remote Access', style: 'cast', ranged: true,
  range: 18, width: 2.2, windup: .85, recovery: .37, cost: 22, damage: 17 };
const ping = { type: 'attack', name: 'Ping', style: 'cast', ranged: true,
  range: 20, width: 1.4, windup: .63, recovery: .32, cost: 17, damage: 13 };

function move(forward, side) {
  return { type: 'move', forward, side };
}

function start(c) {
  const { variant: v, rng, t } = c;
  return {
    side: v.side || (rng() < .5 ? 1 : -1),
    ready: t + (v.id === 'flank' ? .85 : .32 + .18 * rng()),
    chase: v.id === 'rush' || v.id === 'overtime',
    chain: 0, until: 0, volley: false, phase: c.phase,
    rushUntil: 0, nextDash: t + .25, pokeAgain: 0, freeAt: 0, dropAt: 0
  };
}

export function decide(c) {
  const { m, t, e, d, rng, variant: v, read } = c;
  const o = m.pike ??= start(c);
  const stamina = e.stamina;
  const overtime = v.id === 'overtime';
  const bait = v.id === 'bait';
  const flank = v.id === 'flank';
  // Two clean sidesteps bait a rush. Close an extra step and follow
  // the chair for a few seconds before trying the keyboard beam again.
  if (c.whiffs >= 2) {
    o.chase = true;
    o.rushUntil = t + 4.2;
  }
  const rushing = t < o.rushUntil;
  const habit = read.confidence >= .66 ? read.slot : -1;
  const rangedHabit = habit === 2 || (habit === 1 && read.held > .56);
  const keepOut = habit >= 0 && !rangedHabit && !rushing && (v.id !== 'rush' || t > 7);
  const kiting = !keepOut && (read.kite > .5 || d > 13);
  const closeIn = kiting || rangedHabit;
  m.rollForward = keepOut ? -.88 : rangedHabit ? .85 : undefined;
  const sweetSpot = 7 + v.range;
  const opening = c.open > .15;
  if (o.phase !== c.phase) {
    // The Cloud changes his plan. The IT guy tries to take it offline in person.
    o.phase = c.phase;
    o.chain = 0;
    o.chase = true;
    o.ready = t + .2;
    o.volley = false;
  }

  // After seeing repeated long lifts, learn to sprint across
  // the targeting mark. Keep the same world direction past the outer ring.
  if (habit === 1 && read.held > .7 && c.phase === 1 && c.slot === 1) {
    if (t < o.freeAt) {
      return move(o.dx*c.ux + o.dz*c.uz, o.dz*c.ux - o.dx*c.uz);
    }
    if (c.eta > .66 && Number.isFinite(c.eta)) o.dropAt = t + c.eta;
    if (o.dropAt > t + .25 && o.dropAt < t + .32 && stamina >= 12) {
      const f = d > 7 ? .88 : d > 4 ? .52 : 0;
      const side = Math.sign(e.x*c.uz - e.z*c.ux) || o.side;
      const x = side * Math.sqrt(1-f*f);
      o.dx = f*c.ux - x*c.uz;
      o.dz = f*c.uz + x*c.ux;
      o.freeAt = t + .8;
      return { type:'dash', forward:f, side:x, distance:4.18 };
    }
  }

  // When interrupted or forced to roll away, abandon buffered combo swings.
  if (t > o.until || c.threat || d > 4.6 || o.comboHP !== e.hp) o.chain = 0;
  if (o.chain && stamina >= 28 && !rangedHabit && !keepOut) {
    const finish = o.chain === 2;
    o.chain = !finish && overtime && stamina >= 41 ? 2 : 0;
    o.until = t + .73;
    o.ready = t + (finish ? 1.46 : .99);
    return { ...(finish ? del : alt) };
  }

  // After enough footage of the same swing, range the edge of that move.
  // Draw out another attempt and shoot back down the lane. A change to
  // ranged fire catches him planted while the team still expects melee.
  if (keepOut) {
    const grab = habit === 3 && read.held < .5;
    const gap = grab ? (c.phase === 2 ? 16.55 : 11.9) : (c.phase === 2 ? 10.5 : 8.5);
    if (d < gap && d >= 2.2 && Math.hypot(e.x,e.z) < 13.6) {
      if (d < gap - 3.9 && stamina >= 55 && !c.threat && t >= o.nextDash) {
        o.nextDash = t + 2.2;
        return { type:'dash', forward:-1, side:.24*o.side, distance:3.6 };
      }
      return move(-1, .26*o.side);
    }
  }
  // Slip a single jab under a long lift or into the recovery.
  const pocket = opening || rangedHabit || (c.threat && c.eta > .6 && Number.isFinite(c.eta));
  if (pocket && d < 5.08 && stamina >= 19 && (!c.threat || c.eta > .6) && t >= o.pokeAgain) {
    o.chase = true;
    o.chain = 0;
    o.ready = t + .57;
    o.pokeAgain = t + .86;
    return { ...hotkey };
  }

  if (c.threat || stamina < profile.reserve + 12) {
    return move(d < 3.2 ? -.28 : .75, .72 * o.side);
  }

  if (t < o.ready && !opening && !keepOut) {
    const forward = o.chase || closeIn ? .78 : Math.max(-.8, Math.min(.7, (d - sweetSpot) * .4));
    return move(forward, (flank ? 1 : .68) * o.side);
  }

  if (d < (rushing ? 3.25 : 4.12) || (opening && d < 4.52)) {
    // A quick key jab ends the chase. Normally he buffers one more key,
    // making his recovery predictable. Overtime enables the full chord.
    const hard = !overtime && c.open > .54 && rng() < .66;
    o.chain = !hard && !bait && stamina >= 45 && (overtime || rng() < .72) ? 1 : 0;
    o.comboHP = e.hp;
    o.until = t + .78;
    o.ready = t + (hard ? 1.62 : 1.02);
    o.side *= -1;
    o.chase = !hard && (v.id === 'rush' || rushing);
    o.volley = false;
    return { ...(hard ? del : control) };
  }

  const pursue = !keepOut && (rushing || o.chase || closeIn || (opening && d < 9));
  if (pursue && (d < 12.5 || rushing)) {
    if (t >= o.nextDash && d > 5.4 && stamina > 53) {
      o.nextDash = t + 2.2;
      return { type: 'dash', forward: 1, side: o.side * (flank ? .55 : .17),
        distance: Math.min(4.1, d - 2.3) };
    }
    return move(1, o.side * (flank && (!rushing || d > 5) ? .5 : .12));
  }

  // Paint a line that stops tracking immediately. The first shot buys a
  // sidestep. One follow-up maximum, then chase unless he expects another close attack.
  if (d < 17 && stamina >= 39) {
    const shot = o.volley || opening || kiting ? ping : remote;
    o.volley = !o.volley && (bait || keepOut || rng() < .26);
    o.chase = !o.volley;
    o.side *= -1;
    o.ready = t + shot.windup + shot.recovery + (.14 + rng() * .20) / v.pace;
    return { ...shot };
  }

  return move(d > sweetSpot ? 1 : -.4, .35 * o.side);
}
