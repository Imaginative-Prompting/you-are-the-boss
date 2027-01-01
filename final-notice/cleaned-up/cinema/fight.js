// Shoulder-mounted lock-on. Frame the casters at a fixed screen height, then
// truck toward the inside of the duel to keep the employee out of the wings.
const rad = Math.PI / 180;
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
function ease(a, b, x) {
  const t = clamp((x-a)/(b-a), 0, 1);
  return t*t*(3-2*t);
}
function wrap(angle) {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

// Critically damped, wrap-aware follow with a speed governor. One spring
// steers the horizon, another follows the distance between the duelists.
function spring(circular = false) {
  let value, velocity = 0;
  return (goal, dt, cut, rate, limit) => {
    if (cut) {
      velocity = 0;
      return value = goal;
    }
    const error = circular ? wrap(goal-value) : goal-value;
    const decay = Math.exp(-rate*dt);
    const c = velocity - rate*error;
    const step = error + (c*dt - error)*decay;
    velocity = clamp((velocity - rate*c*dt)*decay, -limit, limit);
    value += clamp(step, -limit*dt, limit*dt);
    return value;
  };
}

export function init(ctx) {
  const camera = ctx.camera;
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const steer = spring(true), lift = spring(), breathe = spring(), crane = spring();
  const dip = spring();
  let phase = 0, x, z, previousHeading;

  function compose(dt, snap) {
    const s = ctx.state, b = s.boss, e = s.enemy;
    if (!b || !e) return;
    const cloud = s.phase === 2 ? 1 : 0;
    const cut = snap || phase !== s.phase || previousHeading === undefined;
    phase = s.phase;
    const dx = e.x - b.x, dz = e.z - b.z;
    const d = Math.hypot(dx, dz);
    const aim = d > .08 ? Math.atan2(-dx,-dz) : (b.yaw || 0);
    const calm = s.reduceFX ?? s.reducedMotion ?? reduced?.matches;
    const move = b.action === 'attack' && b.move;
    const age = b.actionTime || 0;
    // Draw back through the lift, peak as the hit lands, then settle.
    const windup = move?.windup || .52;
    const duration = b.actionDuration || move?.duration || 1.4;
    const reveal = move && (move.id === 1 || move.id === 5);
    const expansion = breathe(!calm && move
      ? ease(0, Math.max(.24, windup-.14), age) * (1 - ease(.65, 1, age/duration))
      : 0, dt, cut, 17, 4);
    // The brass stamp and parachute descend from above both combatants.
    // Leave room for the full silhouette of either, even at point blank.
    const overhead = crane(calm ? .62*(1-cloud) : reveal
      ? ease(0, .37, age) * (1 - ease(windup-.03, windup+.45, age))
      : 0, dt, cut, 19, 3.5);

    // A short translation lag gives the rolling chair weight. Bound it
    // independently of attack impulse speed so the boss stays in frame.
    const lag = Math.exp(-18*dt);
    x = cut ? b.x : b.x + clamp((x-b.x)*lag,-.34,.34);
    z = cut ? b.z : b.z + clamp((z-b.z)*lag,-.34,.34);
    const gap = cut ? 0 : wrap(aim-previousHeading);
    const error = Math.abs(gap);
    // Orbit sooner when the employee is cutting behind the boss. In the
    // other direction there's more clear floor before we have to catch up.
    const urgency = gap > 0 ? ease(.28, .65, error) : ease(.42, 1, error);
    const limit = (calm ? 2.35 : 2.86) + 2.28*urgency;
    const heading = steer(aim, dt, cut, 17 + 9*ease(.14, .52, error), limit);
    previousHeading = heading;
    const distance = lift(Math.min(d, 19), dt, cut, 12, 8.5);
    const close = 1 - ease(1.6, 10, distance);
    const melee = calm ? .32 + close*.46 : close;
    const far = ease(10, 19, distance);

    // At ten meters the low lens frames the sun above the tower. At arm's
    // length look down to see attacks under and behind the executive chair.
    // Wide view trades a little skyline for more floor around both actors.
    // Ease the difference at long range so a distant heal still reads.
    const wide = s.wideView ? 1 : 0;
    const fov = 49 + 2*cloud + 2*expansion + 6.5*overhead - 1.3*far
      + (6.5 - 3*far - 2*overhead)*wide;
    const back = 5.18 + 1.3*cloud - (.84+.45*cloud)*melee
      + .14*expansion + .62*overhead + .42*wide;
    const height = 2.58 + 1.90*cloud + (2.12 - .38*cloud)*melee - .24*cloud*far
      + .16*expansion + (.87+.29*melee)*wide;
    const half = Math.tan(rad*fov/2);
    const base = Math.atan2(height, back);
    const pitch = base - Math.atan((.55-.065*wide)*half);
    const depth = back*Math.cos(pitch) + (height-1.24-.57*cloud)*Math.sin(pitch);
    const aspect = clamp(camera.aspect || 16/9, .85, 1.93);
    const shoulder = depth * half * aspect * (.34 + .045*cloud - .09*melee - .042*wide);
    // Give a sudden lunge a little lead over the crane, especially when
    // pulling the employee in with the tie or the electrified tether.
    const leading = distance + .28*Math.min(0, d-distance);
    const orbit = Math.atan2(3.75 + cloud*.98, Math.hypot(2.4+.60*cloud, leading));
    const yaw = heading + orbit;
    const right = Math.cos(yaw), aft = Math.sin(yaw);
    camera.position.set(
      x + aft*back + right*shoulder, height,
      z + right*back - aft*shoulder
    );
    // A roll around a caster can briefly put the employee closer to the
    // lens than the boss. Follow their feet until the orbit catches up.
    const reach = back - (e.x-x)*aft - (e.z-z)*right;
    const behind = Math.max(0, Math.atan2(height, reach) - base);
    const tilt = dip(behind*.82, dt, cut, 24, 1.42);
    const extra = Math.max(tilt, behind-.093);
    camera.rotation.set(-pitch-extra, yaw, 0, 'YXZ');
    camera.fov = fov;
  }

  return {
    snap() { compose(0, true); },
    update(dt) { compose(clamp(dt, 0, .12), false); }
  };
}
