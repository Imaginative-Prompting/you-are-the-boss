// Ground movement is relative to the employee's lock-on, in metres per second.
// Rolls, dashes and attacks take control of the body in ai/index.js.
export function walk(c, action) {
  const {e, ux, uz, dt} = c;
  const forward = action?.forward ?? 0;
  const side = action?.side ?? 0;
  const speed = (action?.speed ?? c.profile.speed) / Math.max(1, Math.hypot(forward, side));
  let x = (ux * forward - uz * side) * speed;
  let z = (uz * forward + ux * side) * speed;
  const f = c.footing ??= {at:-Infinity, turn:0};

  // A player backing up to the glass turns down the open lane. Keep
  // their chosen side when the stick points almost straight at the wall.
  const r = Math.hypot(e.x, e.z);
  if (r > 12.6 && e.x * x + e.z * z > 0) {
    const nx = e.x / r, nz = e.z / r;
    const v = Math.hypot(x, z);
    const tangent = nx * z - nz * x;
    if (Math.abs(tangent) > v * .24) f.turn = Math.sign(tangent);
    else if (!f.turn) f.turn = -Math.sign(side || c.variant.side);
    const bend = Math.min(1, (r - 12.6) / 1.55);
    const outward = (nx * x + nz * z) * (1 - bend) - .14 * v * bend;
    const along = f.turn * Math.sqrt(Math.max(0, v * v - outward * outward));
    x = nx * outward - nz * along;
    z = nz * outward + nx * along;
  } else if (r < 12) {
    f.turn = 0;
  }

  // Build to full stride over 70–100 ms. A committed reversal takes
  // two steps. Never inherit a roll or a lunge's much faster velocity.
  const walking = c.t - f.at <= dt + 1e-6;
  const vx = walking ? f.vx : 0, vz = walking ? f.vz : 0;
  const acceleration = c.profile.speed * (10 + 4 * c.profile.skill);
  const delta = Math.hypot(x - vx, z - vz);
  const k = delta > 0 ? Math.min(1, acceleration * dt / delta) : 1;
  f.at = c.t;
  e.vx = f.vx = vx + (x - vx) * k;
  e.vz = f.vz = vz + (z - vz) * k;
  e.x += e.vx * dt;
  e.z += e.vz * dt;
}

function openSide(c) {
  const right = c.e.z * c.ux - c.e.x * c.uz;
  return Math.abs(right) > 3 ? -Math.sign(right) : c.variant.side;
}

export function retreat(c) {
  const {e, profile, d, t, read} = c;
  const skill = profile.skill;
  // When the wings unfold, plant both feet, then circle off the line.
  // There is no protection here. A genuine danger can still provoke a roll.
  if (c.transformAt != null) {
    const beat = (t - c.transformAt) / (.64 - .125 * skill);
    if (beat < 1) {
      if (c.scatterSide == null) {
        c.scatterSide = openSide(c);
        c.footing = c.drink = null;
      }
      const stride = Math.max(0, Math.min(1, (beat - .16) * 4, (1 - beat) * 4));
      return {type:'move', forward:0, side:c.scatterSide * stride * .82};
    }
  }
  if (!e.heals || e.hp > (profile.healAt ?? 42) || e.hp <= 0) return null;
  if (c.counter || e.riposte) return null;
  if (t < c.drink?.retry) return null;
  if (!c.drink || c.drink.retry) {
    // Pick the less cramped exit once. Pip still turns the same way
    // every time. Angling out gives the boss a line to intercept.
    c.drink = {
      start:t, side:profile.healSide ?? openSide(c),
      goal:(profile.healDistance ?? 6.5 + 2 * skill) + (c.rng() - .5) * .65,
      wary:skill > .5 && read.slot === 2 && read.confidence >= .5,
      wait:0
    };
  }
  const p = c.drink;
  const elapsed = t - p.start;
  const opening = skill > .4 && c.open > .38;
  const enough = d >= p.goal - (opening ? 1.75 : 0);
  const panic = skill < .4 && elapsed > 1.2 && d > 3.8;

  // A favorite barrage conditions veterans to sidestep before drinking.
  // The boss can withhold the volley and fire as they plant their feet.
  if (enough && !p.wait) p.wait = t + (p.wary ? .44 : 0);
  // Perception can see the recovery on the very tick the swing lands.
  // Don't consume the can before the player can see the hand go up.
  const impact = c.justStruck || c.eta <= .04;
  if (!impact && (panic || (enough && !c.threat && (opening || t >= p.wait)))) {
    c.drink = null;
    return {type:'heal'};
  }
  // A chase that closes the gap makes them abandon the drink and fight.
  // Don't let a chair pin them in a perpetual retreat at the glass.
  if (elapsed > 1.85 - .42 * skill && !(enough && p.wait > t)) {
    p.retry = t + 2.2;
    return null;
  }
  if (enough || (c.threat && c.slot === 2)) {
    return {type:'move', forward:-.16, side:p.side};
  }
  return {type:'move', forward:-1, side:(.18 + .31 * skill) * p.side};
}
