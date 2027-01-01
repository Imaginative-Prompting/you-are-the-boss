/**
 * Light that swells and fades instead of switching.
 * glide() walks from `now` towards `goal`, at most `up` per second upwards and `down` per second downwards:
 * with the defaults 0 to 1 takes about 6 pictures, 1 to 0 about 22.
 */
export function glide(now, goal, dt, up = 10, down = 2.8) {
  return goal > now ? Math.min(goal, now + up * dt) : Math.max(goal, now - down * dt);
}

/** 0..1 over a one-shot effect: rises over the first `rise` of its life, then fades to the very end, both without a corner. */
export function swell(t, rise = 0.28) {
  if (t <= 0 || t >= 1) return 0;
  const k = t < rise ? t / rise : (1 - t) / (1 - rise);
  return k * k * (3 - 2 * k);
}
