// THEY LEARN (s78). No DOM, no three: runs headless too.
// The call watches the boss, notices HABITS ("after REJECTED he always spins"), writes them into a shared doc and
// BACKSEATS the fighter: they shout what comes next, and the fighter moves before anything is visible.
// That is the weapon you turn around: teach them a pattern, break it, and the fighter is caught flat-footed, the note
// gets struck through, the caller gets the blame, and nobody listens to the call for a while.
// Rhythm (tap / hold timing) lives in core/memory.js. This file is about WHAT comes next and WHO said so.
// Only what a camera can see goes in here: past attacks and what the fighter did. Never a key, never a cooldown.
//
//   G.learn.know(atkId, e)   0..1  how well this fighter knows the attack (already x skill.learn)
//   G.learn.guess(e)         null | {atk, at, dir:'l'|'r'|'b'|'in', conf, why, by}   what they believe comes next; dodge at g.at-.18
//   G.learn.acted(e, g)      the brain tells us it moved on that guess
//   G.learn.expecting        the live callout for HUD and camera, or null: {atk, name, by, conf, t0, until}
//   G.learn.notes            [{id, key, atk, text, by, conf, right, wrong, strike, t}]  newest last
//   G.learn.trust            0..1  how much the fighter still listens to the call
//   G.learn.access           false once they noticed the doc was shared with you
//   G.learn.blind(sec)       the camera is down: nothing is learned, nobody calls anything
// bus out: callout{by,text,atk,name} called{by,atk,emp} baited{by,atk,real,emp,wasted} note{note} noteStrike{note} access{on,by} learn{atk,level,who} camdown{t} camup{}
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const nice = s => String(s || '').replace(/[_-]+/g, ' ').toUpperCase();

const NOTE = {
  '^': b => [`Opens with ${b}. Every single time.`, `First thing out of him is ${b}. Be somewhere else.`],
  heal: b => [`Do not drink in the open. He answers with ${b}.`, `Coffee breaks end in ${b}.`],
  tired: b => [`Out of breath = ${b}. Pace yourself.`, `He waits until you're tired. Then ${b}.`],
  hurt: b => [`Touch him and he does ${b}. Two hits, then leave.`, `Hit him and out comes ${b}. It's a reflex.`],
  far: b => [`Stay away too long and you get ${b}.`, `Social distancing gets you ${b}.`],
  '*': b => [`If in doubt, it's ${b}. It's always ${b}.`, `His whole strategy is ${b}.`, `He has one idea and it's ${b}.`],
  '>': (b, a) => a === b
    ? [`${a} comes twice. It always comes twice.`, `One ${a} is never one ${a}.`]
    : [`After ${a} comes ${b}.`, `${a}, then ${b}. Same as every quarter.`, `If you see ${a}, get ready for ${b}.`],
};
const CALL = {
  go: [b => `${b} next!`, b => `Now ${b}!`, b => `Here comes ${b}!`, b => `${b}! Every time!`, b => `${b}. Wait for it.`],
  l: ['Left! Go left!', 'LEFT!'], r: ['Right! Right!', 'Go right!'], b: ['Back up!', 'Get out of there!'], in: ['Go in! In!', 'Get behind him!'],
};
const SAID = {
  called: ['Called it.', 'Told you.', 'See? It\'s in the doc.', 'Page one of the doc.', 'He is so predictable.', 'That one was a gift.', 'I should be a consultant.'],
  baited: [
    ['Who said {b}.', 'I said {b}.', 'It was NOT {b}.'], ['He read the doc.', 'He can\'t have read the doc.'], ['I\'m updating the doc.', 'Maybe stop updating the doc.'],
    ['He always does {b}!', 'He always DID {b}.'], ['OK so ignore the doc.', 'I had the doc open!'], ['That was a {r}.', 'I can see that it was a {r}, thank you.'],
    ['Sorry. My bad.', 'Tell that to HR. Oh wait.'], ['It worked in the simulation.', 'Which simulation.', 'The one in my head.'],
  ],
  wasted: [['Why did you roll?', 'You said {b}!', 'I said NEXT.'], ['He didn\'t do anything.', 'I noticed.'], ['Nice roll though.', 'Not helping.']],
  distrust: ['Can everyone please mute except the person fighting.', 'New rule: nobody shouts directions.', 'I\'m turning my headset off.'],
  regain: ['OK, I\'m listening again.', 'Fine. What does the doc say?'],
  leak: [['Wait. Can HE see this doc?', 'It\'s shared with the whole company.', 'He IS the company.', 'Removing his access. Now.']],
  oops: ['I got an access request and clicked Approve. It\'s a reflex.', 'Who approved his request?', 'Sorry, I approve everything on Mondays.'],
  blind: [['Is it frozen for you too?', 'He broke the camera.', 'Did anyone see what he did?'], ['I can only hear screaming.', 'That\'s the normal audio.'], ['Can someone from IT fix the camera?', 'IT is in the lobby. With an axe.']],
  back: ['OK it\'s back. What did we miss?', 'Picture\'s back. Oh no.', 'We\'re back. Who\'s winning? Never mind.'],
};

export function createLearn(G) {
  const rng = () => (G.rng ? G.rng() : Math.random());
  const pick = a => a[Math.floor(rng() * a.length) % a.length];
  const bags = {};                                    // never the same line twice until all were said
  const draw = (k, list) => { let b = bags[k]; if (!b || !b.length) b = bags[k] = list.map((_, i) => i).sort(() => rng() - .5); return list[b.pop()]; };

  const L = {
    trust: 1, notes: [], access: true, expecting: null, baits: 0, calls: 0, streak: 0, blindT: 0,
    book: Object.create(null), beat: Object.create(null), seen: Object.create(null), names: Object.create(null),
  };
  let open = [], cur = null, queue = [], noteN = 0, hurtN = 0, hurtT = -9, farT = 0, leakPlan = 0, leakT = 0, fightN = 0, saidT = -9, sitT = 0, callT = -9;

  // ---- who is in the call -------------------------------------------------------------------------------------------
  const eid = e => e && (e.id || (e.def && e.def.id));
  const def = e => e && (e.def || e);
  function callers() {                                  // those still sitting in the call: not fired yet, not in the room
    const R = G.run; if (!R || !R.list) return [];
    const me = eid(G.emp), dead = R.dead || [];
    return R.list.slice((R.index || 0) + 1).map(def).filter(d => d && d.id && d.id !== me && !dead.includes(d.id) && !d.guest && !d.secret && !d.finale && d.id !== 'nightguard');
  }
  const who = d => (d && d.id) || 'system';
  const first = d => { const n = String((d && d.name) || 'Somebody'); return /^the /i.test(n) ? n : n.split(' ')[0]; };      // "THE NIGHT GUARD" stays whole: "THE" is nobody
  L.first = id => first((G.employees || []).find(x => x && x.id === id));
  const skill = e => { const s = e && def(e) && def(e).skill; return s && s.learn != null ? clamp(s.learn, 0, 1) : .5; };

  function say(id, text, wait = 0) { queue.push({ t: (G.rt || G.t || 0) + wait, id, text }); }
  function talk(lines, vars, a, b) {                   // a short dialogue between two people in the call
    const cs = callers(); if (!cs.length) return;
    const A = a || b && cs.find(c => c !== b) || pick(cs), B = b && b !== A ? b : pick(cs.filter(c => c !== A).concat(cs.length < 2 ? cs : []));
    if (A === B) lines = lines.slice(0, 1);             // only one left to talk: no dialogue with yourself
    lines.forEach((s, i) => say(who(i % 2 ? B : A), s.replace(/\{(\w)\}/g, (_, k) => vars && vars[k] || ''), .35 + i * 1.15));
  }

  // ---- habits: in situation KEY, the boss usually does X -------------------------------------------------------------
  function observe(key, id, gap) {
    const h = L.book[key] || (L.book[key] = { n: 0, to: Object.create(null) });
    for (const k in h.to) h.to[k].n *= .82;            // what you did lately counts most: a broken habit fades quickly
    h.n = h.n * .82 + 1;
    const o = h.to[id] || (h.to[id] = { n: 0, gap: gap, seen: 0 });
    o.n += 1; o.seen++; o.gap += (gap - o.gap) * .45;
    if (id === '-') return;
    const p = o.n / h.n;
    if (key === '*' ? o.seen >= 3 && p >= .46 && h.n > 2.6 : o.seen >= 2 && p >= .6) write(key, id, p, o.seen);
  }
  function top(key, min = .58, many = 1.5) {
    const h = L.book[key]; if (!h || h.n < many) return null;
    let best = null; for (const k in h.to) if (!best || h.to[k].n > h.to[best].n) best = k;
    if (!best || best === '-') return null;
    const p = h.to[best].n / h.n;
    return p < min ? null : { key, atk: best, p, n: h.n, gap: h.to[best].gap };
  }
  function write(key, id, p, seen) {
    let n = L.notes.find(x => x.key === key && x.atk === id);
    if (n) { n.conf = p; n.seen = seen; n.old = false; if (n.strike && n.wrong < 2) { n.strike = false; G.bus.emit('note', { note: n }); } return; }
    const cs = callers(); const by = cs.length ? pick(cs) : def(G.emp);
    const kind = key[0] === '>' ? '>' : key;
    const a = kind === '>' ? L.names[key.slice(1)] || nice(key.slice(1)) : '';
    n = { id: ++noteN, key, atk: id, text: pick((NOTE[kind] || NOTE['>'])(L.names[id] || nice(id), a)), by: who(by), conf: p, seen, right: 0, wrong: 0, strike: false, t: G.rt || G.t };
    L.notes.push(n);
    if (L.notes.length > 14) { const i = L.notes.findIndex(x => x.strike); L.notes.splice(i < 0 ? 0 : i, 1); }
    G.bus.emit('note', { note: n, text: n.text, by: n.by });
    G.bus.emit('learn', { atk: id, level: p, who: n.by });
  }
  const noteOf = E => L.notes.find(n => n.key === E.key && n.atk === E.atk);

  // which way out beats it: from what worked before, else from the shape people saw on the floor
  function wayOut(id) {
    const b = L.beat[id]; if (!b) return pick(['l', 'r']);
    let m = 'l'; for (const k of ['l', 'r', 'b', 'in']) if ((b[k] || 0) > (b[m] || 0)) m = k;
    return m;
  }
  function learnShape(id) {
    if (L.beat[id]) return;
    const t = (G.threats || []).find(t => !t.atk || t.atk === id || (t.atk && t.atk.id === id)); if (!t) return;
    const s = t.shape || t.type, b = L.beat[id] = { l: 0, r: 0, b: 0, in: 0 };
    if (s === 'line') b[rng() < .5 ? 'l' : 'r'] = 1; else if (s === 'arc') b.in = 1; else if (s === 'ring') b.in = 1; else b.b = 1;
  }
  function dirOf(e) {
    const B = G.boss, p = pos(e), q = pos(B), v = e.vel || e.v; if (!p || !q || !v) return null;
    const x = p.x - q.x, z = p.z - q.z, d = Math.hypot(x, z) || 1, s = Math.hypot(v.x, v.z); if (s < 1) return null;
    const out = (v.x * x + v.z * z) / (d * s), side = (v.x * z - v.z * x) / (d * s);
    return out > .6 ? 'b' : out < -.6 ? 'in' : side > 0 ? 'l' : 'r';
  }
  const pos = o => o && (o.pos || o.position || (o.obj && o.obj.position) || (o.x != null ? o : null));

  // ---- a situation begins: does the call know what comes next? --------------------------------------------------------
  function situation(key) {
    if (!live()) return;
    open = open.filter(c => c.key !== key); open.push({ key, t: G.t });
    if (L.blindT > 0) return;
    const g = top(key) || (key[0] === '>' && top('*', .46, 2.6)), e = G.emp; if (!g || !e || G.t - callT < 2.6) return;   // no pattern here? then their favourite
    const cs = callers(), solo = !cs.length;            // the last one has nobody left to call for them: they know the doc by heart
    const sk = skill(e), conf = clamp(g.p * clamp(g.n / 2.6, .45, 1) * (.3 + .7 * (solo ? Math.max(.7, L.trust) : L.trust)) * (.45 + .6 * sk), 0, .97);
    if (L.expecting && L.expecting.conf >= conf) return;
    const by = solo ? def(e) : cs.slice().sort((a, b) => skill(b) - skill(a))[Math.floor(rng() * Math.min(3, cs.length))];
    const name = L.names[g.atk] || nice(g.atk), hear = .16 + rng() * .2;
    const E = { key: g.key, atk: g.atk, name, by: who(by), byName: first(by), conf, solo, dir: wayOut(g.atk), t0: G.t, at: G.t + Math.max(hear, g.gap + (rng() - .5) * .16) + .18, until: G.t + g.gap + 1.5, follow: g.gap < 2.4 && rng() < conf, acted: false, hear };   // a long gap: they warn, but nobody rolls three seconds early
    E.text = rng() < .3 && !solo ? pick(CALL[E.dir]) : pick(CALL.go)(name);
    L.expecting = E; callT = G.t;
    if (!solo) G.bus.emit('callout', { by: E.by, name, text: E.text, atk: E.atk, conf, dir: E.dir, emp: e });
  }

  function settle(real) {                               // the boss moved (real = attack id) or did nothing (null)
    const E = L.expecting; if (!E) return; L.expecting = null;
    const n = noteOf(E), e = G.emp, nm = { b: E.name, r: real ? (L.names[real] || nice(real)) : '' };
    if (real === E.atk) {
      L.trust = clamp(L.trust + .09, 0, 1); L.streak = 0; L.calls++; if (n) n.right++;
      if (e) e.sawItComing = G.t;
      G.bus.emit('called', { by: E.by, atk: E.atk, name: E.name, emp: e, acted: E.acted, solo: E.solo });
      if (rng() < .3 && G.t - saidT > 9 && !E.solo) { saidT = G.t; say(E.by, draw('called', SAID.called), .9); }
      return;
    }
    const wasted = !real;
    if (!E.acted && !(E.follow && real)) { L.trust = clamp(L.trust - .05, 0, 1); if (n) n.conf *= .8; G.bus.emit('calloff', { by: E.by, atk: E.atk, real }); return; }
    // caught: they moved on a prediction and it was the wrong one
    L.baits++; L.streak++; const before = L.trust;
    L.trust = clamp(L.trust - (wasted ? .14 : .3) * (E.solo ? .5 : 1), 0, 1);
    if (n) { n.wrong++; n.conf *= .5; if (!n.strike && !wasted) { n.strike = true; G.bus.emit('noteStrike', { note: n }); } }
    if (e && !wasted) e.hesitate = Math.max(e.hesitate || 0, G.t + .35 + .25 * (1 - skill(e)));
    G.bus.emit('baited', { by: E.by, atk: E.atk, name: E.name, real, realName: nm.r, emp: e, wasted, streak: L.streak, solo: E.solo });
    if (E.solo) return;
    const A = callers().find(c => c.id !== E.by), B = callers().find(c => c.id === E.by);
    if (G.t - saidT > 6) { saidT = G.t; const d = draw(wasted ? 'wasted' : 'baited', wasted ? SAID.wasted : SAID.baited); talk(d, nm, wasted ? B : A, wasted ? A : B); }
    if (before >= .4 && L.trust < .4) say(eid(e) || E.by, draw('distrust', SAID.distrust), 3.4);
    // somebody finally wonders why the boss knows what's in the doc
    if (L.access && L.baits >= 5 && fightN >= 4 && !leakPlan) leakPlan = (G.rt || 0) + 6;
    else if (!L.access && L.streak >= 2) { L.access = true; L.streak = 0; const who2 = E.by; say(who2, draw('oops', SAID.oops), 2.6); G.bus.emit('access', { on: true, by: who2 }); }
  }

  const live = () => G.state === 'fight' && G.emp && G.boss;

  // ---- API -----------------------------------------------------------------------------------------------------------
  L.know = (id, e = G.emp) => {
    const m = (e && e.mem) || (G.memory && (G.memory.shared || G.memory));
    let k = m && m.familiar ? m.familiar(id) : 1 - Math.exp(-(L.seen[id] || 0) / 2.6);
    if (e && e.sawItComing && G.t - e.sawItComing < 1.5) k = Math.max(k, .85);
    return clamp(k * (.4 + .6 * skill(e)), 0, 1);
  };
  L.guess = e => { const E = L.expecting; return !E || E.acted || !E.follow || L.blindT > 0 || G.t < E.t0 + E.hear ? null : { atk: E.atk, at: E.at, dir: E.dir, conf: E.conf, why: E.key, by: E.by, E }; };
  L.acted = (e, g) => { const E = L.expecting; if (E && (!g || g.atk === E.atk)) { E.acted = true; E.actedAt = G.t; } };
  L.blind = sec => { const was = L.blindT > 0; L.blindT = Math.max(L.blindT, sec); L.expecting = null; if (!was) { G.bus.emit('camdown', { t: sec }); if (callers().length) talk(draw('blind', SAID.blind)); } };
  L.revoke = by => { if (!L.access) return; L.access = false; G.bus.emit('access', { on: false, by }); };
  L.reset = () => {                                     // a new run: new meeting, new doc
    L.trust = 1; L.notes.length = 0; L.access = true; L.expecting = null; L.baits = L.calls = L.streak = 0; L.blindT = 0; leakPlan = 0; fightN = 0;
    L.book = Object.create(null); L.seen = Object.create(null); open = []; cur = null; queue = [];
  };

  // ---- what the camera sees -------------------------------------------------------------------------------------------
  const on = (n, f) => G.bus.on(n, d => { try { f(d || {}); } catch (err) { console.warn('learn', n, err); } });
  const idOf = d => d.id || (d.atk && (d.atk.id || d.atk));
  on('attack', d => {
    const id = idOf(d); if (!id) return;
    const a = d.atk && d.atk.id ? d.atk : (G.attackById && G.attackById(id)) || null;
    L.names[id] = a && a.name ? String(a.name).toUpperCase() : L.names[id] || nice(id);
    if (!live() || (cur && cur.id === id && G.t - cur.t < .06)) return;   // boss and runner both announce it
    settle(id);
    cur = { id, t: G.t };
    if (L.blindT > 0 || G.wifiOff) { open = []; return; }
    L.seen[id] = (L.seen[id] || 0) + 1;
    for (const c of open) observe(c.key, id, G.t - c.t);
    observe('*', id, clamp(G.t - sitT, .3, 8)); open = [];
  });
  // people shout the moment they see the blow land, not when the boss has finished: so YOU still have time to do something else
  const landed = () => { if (cur && !cur.hit) { cur.hit = true; sitT = G.t; situation('>' + cur.id); } };
  const ended = d => { const id = (d && idOf(d)) || (cur && cur.id); if (!id || !cur || cur.id !== id) return; landed(); cur = null; const c = open.find(c => c.key === '>' + id); if (c) c.t2 = G.t; };
  on('impact', d => { if (cur && (!d.atk || idOf(d) === cur.id)) landed(); });
  on('attackEnd', ended);
  on('feint', () => { cur = null; });
  on('dodge', d => { const id = cur && cur.id, e = d.emp || G.emp; if (!id || !e) return; const w = dirOf(e); if (w) { const b = L.beat[id] || (L.beat[id] = { l: 0, r: 0, b: 0, in: 0 }); b[w] += d.perfect ? 1.5 : 1; } });
  on('heal', () => { if (!cur) situation('heal'); });
  on('exhausted', () => { if (!cur) situation('tired'); });
  on('bossHurt', () => { hurtN = G.t - hurtT < 1.4 ? hurtN + 1 : 1; hurtT = G.t; if (hurtN === 2 && !cur) situation('hurt'); });
  on('empEnter', () => { fightN++; open = []; cur = null; L.expecting = null; L.trust = clamp(L.trust + .3, .35, 1); L.startT = -1; });
  on('empDead', () => { L.expecting = null; open = []; });
  on('phase', () => { L.expecting = null; open = []; cur = null; });
  on('wifi', d => { if (d.on === false) L.expecting = null; });
  // whoever beat you took notes. They're in the next call again, and so is what they wrote down.
  on('runEnd', d => {
    if (d.won || G.practice) { if (d.won && G.save) G.save.habits = null; return; }
    const best = L.notes.filter(n => !n.strike && !n.old && n.key !== 'x').sort((a, b) => b.conf * b.seen - a.conf * a.seen).slice(0, 3);
    if (best.length && G.save) { G.save.habits = { by: d.killer || 'system', list: best.map(n => ({ key: n.key, atk: n.atk, text: n.text, name: L.names[n.atk] })) }; G.saveNow && G.saveNow(); }
  });
  on('run', () => {
    L.reset(); const H = !G.practice && G.save && G.save.habits; if (!H || !H.list) return;
    for (const h of H.list) {
      if (G.attackById && !G.attackById(h.atk)) continue; if (h.name) L.names[h.atk] = h.name;
      L.book[h.key] = { n: 1.7, to: { [h.atk]: { n: 1.55, gap: 1.1, seen: 1 } } };
      L.notes.push({ id: ++noteN, key: h.key, atk: h.atk, text: 'Last time: ' + h.text, by: H.by, conf: .7, seen: 1, right: 0, wrong: 0, strike: false, old: true, t: G.rt || G.t });
    }
  });

  L.update = (dt) => {
    L.lastTick = G.t;
    const rt = G.rt || G.t || 0;
    if (queue.length) { queue = queue.filter(q => { if (rt < q.t) return true; if (G.chat) G.chat(q.id, q.text, { from: 'learn' }); G.bus.emit('callsay', { who: q.id, text: q.text }); return false; }); }
    if (L.blindT > 0) { L.blindT -= dt; if (L.blindT <= 0) { L.blindT = 0; G.bus.emit('camup', {}); const cs = callers(); if (cs.length) say(who(pick(cs)), draw('back', SAID.back), .6); } }
    if (leakPlan && rt > leakPlan) { leakPlan = -1; if (callers().length > 1) { const d = SAID.leak[0]; talk(d); leakT = rt + 5; } }
    if (leakT && rt > leakT) { leakT = 0; const cs = callers(); L.revoke(cs.length ? who(pick(cs)) : 'system'); }
    if (!live()) return;
    if (L.startT === -1) { L.startT = G.t; situation('^'); }
    if (cur && G.t - cur.t > .1) learnShape(cur.id);
    // an attack that never told us it was over
    if (cur && G.boss && G.boss.attacking === false && G.t - cur.t > .4) ended();
    open = open.filter(c => { const lim = c.key === '^' ? 6 : 2.4; if (G.t - (c.t2 || c.t) < lim || (cur && c.key === '>' + cur.id)) return true; if (L.blindT <= 0) observe(c.key, '-', lim); return false; });
    const p = pos(G.emp), q = pos(G.boss);
    if (p && q && Math.hypot(p.x - q.x, p.z - q.z) > 9) { farT += dt; if (farT > 1.6 && !cur) { farT = -4; situation('far'); } } else farT = Math.min(0, farT);
    if (L.expecting && G.t > L.expecting.until) settle(null);
  };
  return L;
}
