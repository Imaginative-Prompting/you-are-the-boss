// A short, local record of resolved impacts. Position sampling is deliberately
// coarse between impacts, but each verdict carries its exact simulation pose.
const span = 12;
function pose(actor) {
  return {
    x: actor.x, z: actor.z, yaw: actor.yaw, hp: actor.hp,
    action: actor.action, stamina: actor.stamina, protected: actor.invulnerable
  };
}
function read(s) {
  return { t: s.fightTime, phase: s.phase, boss: pose(s.boss), enemy: pose(s.enemy) };
}
function enemyZone(e) {
  return {
    x:e.x, z:e.z, yaw:e.yaw, shape:e.ranged ? 'line' : 'arc',
    angle:e.angle ?? 2, range:e.range ?? 3, inner:0, width:e.width ?? 1.4
  };
}

export function record(ctx) {
  const s = ctx.state;
  const frames = [], hits = [];
  let incoming = null, outgoing = null;
  function reset() {
    frames.length = hits.length = 0;
    incoming = outgoing = null;
  }
  function keep(frame) {
    const prior = frames.at(-1);
    if (prior && frame.t === prior.t) frames.pop();
    frames.push(frame);
    const cutoff = frame.t - span;
    while (frames.length && frames[0].t < cutoff) frames.shift();
    while (hits.length && hits[0].t < cutoff) hits.shift();
  }
  function begin(zones) {
    const b = s.boss, e = s.enemy;
    return {
      ...read(s), zones,
      readStep: !!e.readStep,
      delay: b.delay || 0,
      recovering: !!b.move && b.hitIndex === b.move.hits.length,
      combo: b.combo?.name,
      protection: e.invulnerable
        ? Math.max(0, (e.readStep ? .205 : s.ai?.rollSafe ?? .32) - e.actionTime) : 0,
    };
  }
  function resolve(event) {
    const outgoingHit = event.target === 'enemy';
    const hit = outgoingHit ? outgoing : incoming;
    if (!hit || hit.t !== s.fightTime) return;
    if (outgoingHit) outgoing = null;
    else incoming = null;
    // Record pre-contact positions plus the *resulting* health and stamina.
    hit.boss.hp = s.boss.hp;
    hit.enemy.hp = s.enemy.hp;
    hit.enemy.stamina = s.enemy.stamina;
    hit.target = event.target;
    hit.damage = event.damage || 0;
    hit.name = event.move?.name || 'Strike';
    hit.reason = event.reason || '';
    hit.punish = event.punish || '';
    hit.grab = !!event.grab;
    hits.push(hit);
    keep(hit);
  }
  const listeners = [
    ctx.on('duel', reset),
    ctx.on('strike', ({zones}) => { outgoing = begin(zones); }),
    ctx.on('enemyStrike', strike => { incoming = begin([enemyZone(strike)]); }),
    ctx.on('hit', resolve),
    ctx.on('miss', resolve),
    ctx.on('healed', () => keep(read(s))),
  ];
  return {
    update() {
      if (s.mode !== 'fight' || !s.boss || !s.enemy || !Number.isFinite(s.fightTime)) return;
      if (frames.length && s.fightTime < frames.at(-1).t) reset();
      if (!frames.length || s.fightTime - frames.at(-1).t >= .04) keep(read(s));
    },
    get available() { return hits.length > 0; },
    clip() {
      const start = frames[0]?.t || 0;
      const end = frames.at(-1)?.t || start;
      return {start, end, frames:frames.slice(), hits:hits.slice()};
    },
    dispose() {
      listeners.forEach(unsubscribe => unsubscribe?.());
      reset();
    }
  };
}
