// Employees watch poses and floor marks through a short perceptual delay.
// No controls, queue, hold state or unrevealed branch enter this module.
import { contains } from '../combat/zones.js';
const { max, hypot, sqrt } = Math;

// Once both the silhouette and the timing are familiar, a veteran can
// slip through with a shorter, cheaper step. The second form is fast
// enough to make them commit to the read after seeing just two in a row.
function canSlip(c, focus, held, charged) {
  if (c.profile.skill < .55 || focus < (c.phase === 2 ? .54 : .75)) return false;
  // Five lifts with one button and mixed timing teach both rhythms.
  // A player who always holds can still bait the step with a single tap.
  if (focus === 1 && held > 0 && held < 1) return true;
  return charged ? held > .75 : held < .25;
}

export function learnedStep(c) {
  const frame = c.tells?.frame;
  if (!frame || !frame.cue.known) return false;
  const {cue,move} = frame;
  return canSlip(c, cue.focus, cue.held, move.charged);
}

function practicedMail(c, id, focus) {
  return id === 2 && focus >= .7 && c.profile.skill >= .45;
}

// Share the HUD's low stamina warning with hit explanations. In neutral
// only the last completed attacks can suggest which escape is available.
export function defenseCost(c) {
  if (!c?.profile || !c.read) return 24;
  const frame = c.tells?.frame;
  if (frame?.cue.known && c.slot >= 0 && c.open === 0) {
    return learnedStep(c) || practicedMail(c,frame.move.id,frame.cue.focus) ? 12 : 24;
  }
  const {slot, confidence, held} = c.read;
  const mail = c.phase === 1 && held < 1 && practicedMail(c,slot,confidence);
  return mail || canSlip(c,confidence,held,held > .5) ? 12 : 24;
}

// A held attack starts with the SAME silhouette. Keep sampled geometry by
// value so a late branch or steering adjustment cannot rewrite the past.
function observe(c, state) {
  const b = state.boss;
  if (c.tells?.phase !== c.phase) c.tells = { phase:c.phase, pending:[], next:0 };
  const eye = c.tells;
  if (!b.move) eye.current = null;
  else {
    const m = b.move;
    if (!eye.current || b.actionTime < eye.age) {
      const {slot, confidence, held, count, kite} = c.read;
      eye.current = { start:c.t-b.actionTime, slot, confidence, held, count, kite };
      eye.next = 0;
    }
    eye.age = b.actionTime;
    if (c.t >= eye.next || m.id !== eye.id) {
      eye.next = c.t + .045;
      eye.id = m.id;
      const zones = state.zones.map(z => ({
        x:z.x, z:z.z, yaw:z.yaw, width:z.width, angle:z.angle,
        at:z.at, shape:z.shape, radius:z.radius, range:z.range,
        inner:z.inner, index:z.index, locked:z.locked, grab:z.hit.grab
      }));
      eye.pending.push({
        cue:eye.current, move:m, zones, seen:c.t + c.profile.reaction,
        x:c.e.x, z:c.e.z, stamp:c.t-b.actionTime
      });
    }
  }
  while (eye.pending.length && eye.pending[0].seen <= c.t + 1e-7)
    eye.frame = eye.pending.shift();
  return eye.frame;
}

// A roll is a commitment. Settle on a timing once per tell, including
// mistakes, instead of rolling dice on every simulation tick.
function recognize(c, cue, slot) {
  const { profile:p, rng } = c;
  const match = cue.slot === slot;
  const learned = match ? cue.confidence : 0;
  const patience = p.patience ?? p.skill;
  const surprise = !match && rng() < cue.confidence*p.skill;
  const error = max(.05, 1 - patience - .22*learned);
  cue.wait = cue.count >= 2 && cue.held > .56 &&
    rng() < cue.held * patience * (match ? 1.18 : .68);
  cue.side = (rng() < .69 ? 1 : -1) * c.variant.side;
  cue.parry = p.counter && rng() < .61;
  cue.lead = .155 + .16*error + (rng()-.5)*(.075+.21*error);
  if (surprise) cue.lead -= .095;
  if (rng() < .012 + error*.09) cue.lead = .022;
  if (learned >= (c.phase === 2 ? .54 : .7) && p.skill >= .55)
    cue.lead = .13 + .045*rng();
  cue.focus = learned;
  cue.known = true;
}

function escape(c, frame, age) {
  const { profile:p, m, e, d, ux, uz } = c;
  const cue = frame.cue;
  let approach = p.rollForward ?? .25;
  if (cue.kite > .5 || d > 8) approach = .88;
  if (cue.confidence >= .5) approach = [-.92,.74,.91,-.18][cue.slot];
  let f = m.rollForward ?? approach;
  // A sweep read draws a retreat at the edge. If the chair chases all
  // the way in, cross the arc instead and come up in jabbing distance.
  const closeRead = p.skill >= .55 && cue.focus >= (c.phase === 2 ? .54 : .7) &&
    (cue.slot === 0 || cue.slot === 3);
  if (closeRead && d < 5.7) f = .77 + .21*c.rng();
  const side = m.rollSide || p.rollSide || cue.side;
  const pref = side*sqrt(max(0,1-f*f));
  const roll = {type:'roll', forward:f, side:pref};
  if (p.panic || c.rng() > p.skill) return roll;

  // Experienced players check where the next pulse will catch their feet.
  // Prefer their usual direction unless it would put them against glass.
  let best = -Infinity;
  function score(forward, lateral) {
    const x = e.x + c.rollReach*(ux*forward - uz*lateral);
    const z = e.z + c.rollReach*(uz*forward + ux*lateral);
    let value = forward*f + lateral*pref - max(0,hypot(x,z)-14.05)*1.8;
    for (const zone of frame.zones) {
      const dt = zone.at-age;
      if (dt <= c.rollSafe || dt > .84) continue;
      if (contains(zone,x,z,.45)) value -= 1.5;
    }
    if (value > best) {
      best = value;
      roll.forward = forward;
      roll.side = lateral;
    }
  }
  score(f, pref);
  for (const dir of [side, -side]) {
    score(.8, .6*dir);
    score(-.8, .6*dir);
    score(0, dir);
  }
  return roll;
}

// Reply All puts the first set of envelopes across the lane and the
// second along it. After a few examples, cut diagonally on the lock.
// A dash is cheaper than a roll and carries NO invulnerability here.
function mailDash(c, frame, danger) {
  const {d, ux, uz, e} = c;
  // Two dashes per volley can leave no energy to counter. With space,
  // run the first line instead. A wall, a late start, or a changed
  // second telegraph can catch this unprotected sprinter.
  if (danger.index === 0) {
    const cue = frame.cue;
    if (!cue.sprint && e.stamina < 56 && c.eta > .34) cue.sprint = d > 5.5 ? 1 : -1;
    if (cue.sprint) return {type:'move',forward:cue.sprint,side:.1*cue.side,speed:7.4};
  }
  if (c.eta > .31 || c.eta < .21 || e.stamina < 12) return null;
  const f = danger.index === 0 ? (d > 4.7 ? .96 : d < 2.25 ? -.76 : .73)
    : d > 4 ? .75 : .56;
  let side = frame.cue.side * sqrt(1-f*f);
  const dx = ux*f - uz*side, dz = uz*f + ux*side;
  if (hypot(e.x+dx*3.6,e.z+dz*3.6) > 14.35) side = -side;
  return {type:'dash',forward:f,side};
}

export function dodge(c,state,locked=false) {
  c.eta = Infinity;
  c.open = 0;
  c.slot = -1;
  c.justStruck = c.threat = c.counter = false;
  const frame = observe(c,state);
  const { profile:p, e, t, tells:eye } = c;
  const free = !locked && !(c.m.greedyUntil > t);
  if (p.panic && free && t < eye.again && e.stamina >= 24) {
    eye.again = 0;
    return {type:'roll', forward:p.rollForward, side:p.rollSide};
  }
  if (!frame) return null;
  const {cue, move, zones} = frame;
  // Extrapolate linearly from the last seen pose. Holding a charged move
  // can still catch the step until the slower animation is perceived.
  const age = t - frame.stamp;
  if (age >= move.duration) return null;
  c.slot = move.slot;
  if (!cue.known) recognize(c,cue,move.slot);
  // AI acts just before contact is resolved. Avoid consuming a drink on
  // the very frame a predicted impact would interrupt its first pose.
  for (const hit of move.hits) {
    if (age >= hit.at-1e-7 && age <= hit.at+.04) c.justStruck = true;
  }

  // Habit is exploitable. Someone who expects another delayed swing may
  // wait for the second tell while a tap goes straight through.
  if (cue.wait && !move.charged && age < .35+p.reaction) {
    c.threat = true;
    return null;
  }
  if (age >= move.duration-move.recovery) {
    c.open = move.duration-age;
    return null;
  }
  let danger;
  for (const zone of zones) {
    const eta = zone.at-age;
    if (eta < 0 || eta >= c.eta) continue;
    const tracking = zone.shape === 'spots' && !zone.locked;
    const pad = .42 + (!zone.locked ? move.lunge*.85 : 0);
    if (contains(zone,tracking ? frame.x : e.x,tracking ? frame.z : e.z,pad)) {
      c.eta = eta;
      danger = zone;
    }
  }
  if (!danger) return null;
  c.threat = true;
  if (!free) return null;
  if (cue.parry && !danger.grab && c.d <= 4 && e.stamina >= 36 && c.eta <= .31) {
    c.counter = true;
    cue.parry = false;
    return null;
  }
  if (practicedMail(c,move.id,cue.focus)) {
    const step = mailDash(c,frame,danger);
    if (step) return step;
  }
  if (e.stamina < (learnedStep(c) ? 12 : 24)) return null;
  if (p.panic && !cue.panicked) {
    cue.panicked = true;
    eye.again = t+.72;
    return escape(c,frame,age);
  }
  if (c.eta > cue.lead) return null;
  if (p.skill >= .6 && c.eta < .03) return null;
  return escape(c,frame,age);
}
