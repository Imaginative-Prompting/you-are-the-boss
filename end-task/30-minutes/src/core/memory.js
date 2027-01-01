// What an employee knows about the boss's rhythm. Pure, no DOM, no three.
// "You don't beat their reactions, you beat their PREDICTIONS."
//
//   const mem = createMemory({rng, seed: G.meetingMemory})      one per employee (starts as a blurry copy of what the meeting saw)
//   mem.see(atkId, impactT, {held, weight})                     tell -> impact, in seconds, as it really happened (weight 1 = lived it, .2-.8 = watched it)
//   mem.seeOpening(atkId, sec, weight)                          last impact -> boss can act again: how long the punish window was
//   mem.expect(atkId)        -> {t, sigma, n, conf 0..1, holdRate 0..1, last, streak}
//   mem.plan(atkId, skill)   -> {mode:'predict'|'react'|'panic', at, sigma, react, discipline}
//        at = seconds after the tell at which the roll STARTS ('react': wait for the bus event 'release', roll `react` seconds after it)
//        skill = {react:.18-.4 s, discipline:0..1, noise:.02-.2 s, lead:.12, iframes:.4}
//   mem.opening(atkId, greed)-> seconds they BELIEVE they have. greed>0 makes them believe more than there is.
//   mem.familiar(atkId)      -> 0..1 how well this attack is known (HUD: the little eyes; meeting: "seen it")
//   mem.merge(other, weight) / mem.dump() / createMemory({dump})
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;

export function gauss(rng) { // roughly normal, never further out than 3 sigma
  const u = rng() + rng() + rng() + rng() + rng() + rng();
  return clamp((u - 3) * 1.4142, -3, 3);
}

export function createMemory({ rng = Math.random, dump = null, blur = 1 } = {}) {
  const book = Object.create(null);
  if (dump) for (const id in dump) {
    const d = dump[id];
    book[id] = { t: d.t, v: d.v, n: d.n * blur, hold: d.hold, tap: d.tap, tapN: (d.tapN || 0) * blur, open: d.open, openN: (d.openN || 0) * blur, last: 0, streak: 0, order: [] };
  }
  let lastId = null, streak = 0;

  const page = (id) => book[id] || (book[id] = { t: 0, v: .04, n: 0, hold: 0, tap: 0, tapN: 0, open: 0, openN: 0, last: 0, streak: 0, order: [] });

  const M = {
    book,
    see(id, t, { held = 0, weight = 1 } = {}) {
      const p = page(id);
      p.n += weight;
      // recent rhythm counts most: that's why changing it catches people
      const a = clamp(weight / Math.min(p.n, 4), .05, 1);
      const d = t - p.t;
      if (p.n <= weight + 1e-6) { p.t = t; p.v = .03; }
      else { p.t += a * d; p.v += a * (d * d - p.v); }
      p.hold += clamp(weight / Math.min(p.n, 5), .05, 1) * ((held > .12 ? 1 : 0) - p.hold);
      if (held <= .12) { p.tapN += weight; p.tap += clamp(weight / Math.min(p.tapN, 5), .05, 1) * (t - p.tap); }
      p.last = t;
      if (weight >= .9) { streak = id === lastId ? streak + 1 : 1; lastId = id; p.streak = streak; }
    },
    seeOpening(id, sec, weight = 1) {
      const p = page(id);
      p.openN += weight;
      p.open += clamp(weight / Math.min(p.openN, 5), .05, 1) * (sec - p.open);
    },
    familiar(id) {
      const p = book[id]; if (!p) return 0;
      return clamp(1 - Math.exp(-p.n / 2.2), 0, 1);
    },
    expect(id) {
      const p = book[id];
      if (!p || p.n < .15) return { t: 0, sigma: .5, n: 0, conf: 0, holdRate: 0, last: 0, streak: 0 };
      const conf = M.familiar(id);
      // the rhythm they bank on: a tap they know well, or the blurred mean if the boss keeps mixing
      const mixed = p.hold * (1 - p.hold) * 4;                       // 0 = always the same, 1 = half and half
      const t = p.tapN > .3 && p.hold < .5 ? p.tap : p.t;
      return { t, sigma: clamp(Math.sqrt(p.v) * .35 * mixed + .16 * (1 - conf), .012, .45), n: p.n, conf, holdRate: p.hold, last: p.last, streak: id === lastId ? streak : 0 };
    },
    plan(id, { react = .28, discipline = .5, noise = .06, lead = .13 } = {}) {
      const e = M.expect(id);
      const r = Math.max(.12, react + noise * gauss(rng) * .8);
      // never seen it: they roll at the first thing that moves, or they freeze and react to the release
      if (e.conf < .22) {
        const panic = rng() > .25 + discipline * .7;
        return panic ? { mode: 'panic', at: r + .1 + rng() * .3, sigma: .2, react: r, discipline } : { mode: 'react', at: Infinity, sigma: noise, react: r * 1.1, discipline };
      }
      // the more it was held lately, the more they wait and watch, and the slower they are when it's a quick one
      const watch = clamp(e.holdRate * 1.15 + (1 - e.conf) * .3 - .12, 0, .95) * (.35 + .65 * discipline);
      if (rng() < watch) return { mode: 'react', at: Infinity, sigma: noise, react: r + .05 * (1 - discipline) + .05 * e.holdRate, discipline };
      const s = Math.hypot(e.sigma, noise);
      return { mode: 'predict', at: Math.max(.08, e.t - lead + s * gauss(rng)), sigma: s, react: r, discipline };
    },
    // 'predict' and the blow has not been let go when the roll is due: do they hold themselves back? (roll-catch if not)
    inhibits(id, discipline = .5) {
      const e = M.expect(id);
      return rng() < clamp(discipline * .55 + e.holdRate * .5 * discipline, 0, .93);
    },
    opening(id, greed = 0) {
      const p = book[id];
      const know = p ? clamp(p.openN / 3, 0, 1) : 0;
      const guess = .75 + greed * .6;                                 // what somebody assumes who has never seen it
      return (p ? p.open : 0) * know * (1 + greed * .35) + guess * (1 - know);
    },
    merge(other, w = .5) {
      const b = other.book || other;
      for (const id in b) {
        const o = b[id]; if (!o.n) continue;
        const p = page(id), k = (o.n * w) / (o.n * w + p.n + 1e-6);
        p.t += (o.t - p.t) * k; p.v += (o.v - p.v) * k; p.hold += (o.hold - p.hold) * k;
        if (o.tapN) { const kt = (o.tapN * w) / (o.tapN * w + p.tapN + 1e-6); p.tap += (o.tap - p.tap) * kt; p.tapN += o.tapN * w; }
        if (o.openN) { const ko = (o.openN * w) / (o.openN * w + p.openN + 1e-6); p.open += (o.open - p.open) * ko; p.openN += o.openN * w; }
        p.n += o.n * w;
      }
      return M;
    },
    // people forget between runs: keep the shape, lose the certainty
    fade(k = .6) { for (const id in book) { const p = book[id]; p.n *= k; p.tapN *= k; p.openN *= k; p.v = Math.min(.09, p.v * 1.25 + .002); } return M; },
    dump() {
      const o = {};
      for (const id in book) { const p = book[id]; if (p.n > .05) o[id] = { t: +p.t.toFixed(3), v: +p.v.toFixed(4), n: +Math.min(p.n, 12).toFixed(2), hold: +p.hold.toFixed(2), tap: +p.tap.toFixed(3), tapN: +Math.min(p.tapN, 12).toFixed(2), open: +p.open.toFixed(2), openN: +Math.min(p.openN, 12).toFixed(2) }; }
      return o;
    },
  };
  return M;
}

// Wires itself to the bus: measures every attack tell -> release -> impact -> idle once, for everybody who watches.
// G.meeting = the shared memory of the call (S78/S4 decide who watched how closely). Call from game reset.
export function createWatcher(G, { onLesson } = {}) {
  const W = { shared: createMemory({ rng: () => G.rng(), dump: G.save && G.save.meetingMemory }), cur: null };
  const learn = (id, t, held) => {
    W.shared.see(id, t, { held, weight: 1 });
    if (typeof G.emp?.mem?.see === 'function') G.emp.mem.see(id, t, { held, weight: 1 });
    onLesson && onLesson({ id, t, held, familiar: W.shared.familiar(id) });
    G.bus.emit('lesson', { id, t, held, familiar: W.shared.familiar(id) });
  };
  const now = () => G.t;
  G.bus.on('attack', (e) => { W.cur = { id: e.id || (e.atk && e.atk.id), t0: now(), held: 0, first: 0, last: 0 }; });
  G.bus.on('release', (e) => { if (W.cur) W.cur.held = e && e.held || 0; });
  G.bus.on('feint', () => { W.cur = null; });
  G.bus.on('impact', () => { const c = W.cur; if (!c) return; const t = now() - c.t0; if (!c.first) { c.first = t; learn(c.id, t, c.held); } c.last = t; });
  G.bus.on('attackEnd', () => { const c = W.cur; if (!c) return; if (c.last) { const o = now() - c.t0 - c.last; W.shared.seeOpening(c.id, o); if (typeof G.emp?.mem?.seeOpening === 'function') G.emp.mem.seeOpening(c.id, o); } W.cur = null; });
  return W;
}
