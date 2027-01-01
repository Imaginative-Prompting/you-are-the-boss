/**
 * src/attacks/one-clock.js
 * One blow = one clock.
 *
 * An attack's hooks are called by the BossController (wind-up to recovery) and, while it is active, a second time per
 * step by the GameEngine, the only one whose hits count. Run by both, every sound came twice and the picture, the
 * sound and the hit of one blow drifted apart. onOneClock() lets the attack live in the controller's calls only and
 * hands what it spawns to the engine in the same step.
 */
const SPAWNS = ['spawnHitbox', 'spawnProjectile', 'spawnHazard'];

/** True when the GameEngine calls (its hits are the real ones). */
export function isEngineCall(ctx) {
  return typeof ctx?.wasEmitted === 'function';
}

/**
 * @param {object} def attack definition with onActive / onTick
 * @param {{ activeSpeed?: number }} [opts] activeSpeed: how many ticks one step is worth while the attack is active
 */
export function onOneClock(def, { activeSpeed = 1 } = {}) {
  const runActive = def.onActive;
  const runTick = def.onTick;

  const viewOf = (ctx) => {
    const bag = ctx.scratch;
    if (!bag._oneClock) {
      const view = Object.create(ctx);
      const link = { view, engine: null, waiting: [] };
      for (const name of SPAWNS) {
        view[name] = (spec) => {
          if (link.engine) return link.engine[name](spec);
          link.waiting.push([name, spec]);
          return spec?.id ?? null;
        };
      }
      bag._oneClock = link;
    }
    return bag._oneClock;
  };

  def.onActive = function (ctx) {
    if (!ctx?.scratch) return;
    if (!isEngineCall(ctx)) {
      const { view } = viewOf(ctx);
      // The lunge used to be given twice (once per caller): it keeps its reach
      view.applyBossImpulse = (vx, vz, spin) => ctx.applyBossImpulse?.(vx * 2, vz * 2, spin);
      runActive.call(def, view);
      delete view.applyBossImpulse;
      return;
    }
    const link = ctx.scratch._oneClock;
    if (!link) return;
    link.engine = ctx;
    for (const [name, spec] of link.waiting.splice(0)) ctx[name](spec);
  };

  def.onTick = function (ctx) {
    if (isEngineCall(ctx) || !ctx?.scratch) return;
    const { view } = viewOf(ctx);
    const times = ctx.boss?.state === 'ACTIVE' ? activeSpeed : 1;
    for (let i = 0; i < times; i++) runTick.call(def, view);
  };
  return def;
}
