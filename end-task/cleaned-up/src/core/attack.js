// The thin layer between boss.js (which button) and combat.js (what hurts, windup/hold/release/fork). Owner: s3.
// Adds what neither of them can know alone: the TIMINGS of every attack, measured while it runs (tell -> release -> first/last blow -> free again).
//   - recovering = the LAST beat has fallen, so mashing never cuts your own combo in half
//   - G.timings[id] = {wind, first, last, dur, n}: what the employees can read, what the HUD and QA can show
//   - a held blow hits up to 25 % harder; b.holdK 0..1 while it hangs (bodies, sound and camera can tremble with it)
import { TIMINGS } from './timings.js';

const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export const HOLD_MAX = 1.2, HOLD_BONUS = .25;

let hooked = null, c = null;                    // c = the attack that is being measured right now
function hook(G) {
  if (hooked === G) return; hooked = G;
  const T = G.timings = G.timings || JSON.parse(JSON.stringify(TIMINGS));
  c = null;
  G.bus.on('attack', e => { const id = e.id || (e.atk && e.atk.id); c = { id, t0: G.t, held: 0, wind: 0, first: -1, last: -1 }; });
  G.bus.on('release', e => { const b = G.boss, h = e.held || 0; if (b) { b.holdK = 0; if (h > .1) b.dmgMul = (b.dmgMul || 1) * (1 + HOLD_BONUS * clamp(h / HOLD_MAX, 0, 1)); } if (c && c.id === e.id) { c.held = h; c.wind = G.t - c.t0 - h; } });
  G.bus.on('impact', e => { if (!c || !e.atk || e.atk.id !== c.id) return; const t = G.t - c.t0 - c.held; if (c.first < 0) c.first = t; c.last = t; });
  G.bus.on('attackEnd', e => {
    const k = c; c = null; if (G.boss) G.boss.holdK = 0; if (!k || e.id !== k.id || e.why !== 'done' || k.first < 0) return;
    const o = T[k.id] || (T[k.id] = { wind: 0, first: 9, last: 0, dur: 0, n: 0 }), d = G.t - k.t0 - k.held;
    o.wind = k.wind; o.first = Math.min(o.first, k.first); o.last = o.n ? Math.max(o.last * .5 + k.last * .5, k.last) : k.last; o.dur = d; o.n++;
  });
}

export function runAttack(G, b, def, opts = {}) {
  hook(G);
  if (opts.dmgMul != null) b.dmgMul = opts.dmgMul;
  b.holdK = 0;
  const run = G.combat.start(def, b, { ...opts, btn: def.btn });
  if (!run) return { done: true, t: 0, recovering: true, windup: false, held: 0, left: 0, A: null, update() {}, stop() {} };
  const A = run.A;
  return {
    A, run, def,
    get done() { return run.done; }, get t() { return run.t; }, get held() { return A._held || 0; }, 
    // until the first blow has fallen everything is a wind-up: he can still take it back (feint)
    get windup() { return !run.done && (!!run.windup || (!A.recovering && !A.hits && !!c && c.id === def.id && c.first < 0 && run.t < ((G.timings[def.id]?.first || 1) + (A._held || 0)))); },
    get recovering() {
      if (run.done || A.recovering) return true;
      if (!run.recovering) return false;
      const k = G.timings[def.id], t = run.t - (A._held || 0);
      return k && k.n !== 0 && k.last ? t > k.last + .05 : run.wait > .35;
    },
    // roughly how long the opening still lasts
    get left() { const k = G.timings[def.id]; return k && k.dur ? Math.max(0, k.dur - (run.t - (A._held || 0))) : Math.max(0, run.wait); },
    update() { b.holdK = run.windup && A._held ? clamp(A._held / HOLD_MAX, 0, 1) : 0; },
    stop(why = 'cancel') { b.holdK = 0; if (!run.done && G.combat.run === run) G.combat.cancel(why); },
  };
}
export default runAttack;
