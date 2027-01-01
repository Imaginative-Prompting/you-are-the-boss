// RUN 10: THE MANDATORY 360 DEGREE REVIEW. (owner: S4)
// "How do your employees experience working with you?" For one fight the player has the employee's controller,
// and the chair is driven by a bot that fights with the attacks the PLAYER has used most, in all runs so far.
// It can't cost you the run: win or lose, the review is over and the next one comes up.
const RUN = 10, SLOT = 1;                              // the second fight of the run, so nobody misses it

const mostUsed = (G) => {                              // {attackId: times}: what this player really does all day
  const w = {}, a = G.save.atk || {};
  for (const id in a) w[id] = (a[id] && a[id].use) || +a[id] || 0;
  const used = G.save.used || {}; for (const id in used) w[id] = (w[id] || 0) + used[id];
  return w;
};
const nemesis = (G) => {                               // the one who took the chair most often
  const d = G.save.deaths && Object.keys(G.save.deaths).length ? G.save.deaths : (G.save.lostTo || {});
  let best = null, n = 0; for (const id in d) if (d[id] > n) { n = d[id]; best = id; }
  return best && G.employees.find(e => e.id === best && !e.guest && !e.secret);
};

const S = { on: false, armed: false, bot: null, off: [], t: 0, done: false, mem: null };

async function driver(G) {                             // S98's players drive the chair, through an input of their own
  try {
    const [m, i] = await Promise.all([import('../core/bot.js'), import('../core/input.js')]);
    const I = i.createInput(G, { virtual: true }), BG = Object.create(G, { input: { value: I } });
    const w = mostUsed(G); let top = 0; for (const id in w) top = Math.max(top, w[id]);
    if (top) for (const id in w) w[id] = .25 + 1.5 * w[id] / top;                    // habits, not the only thing he can do
    G.bossInput = I;
    return m.makeBot('good', BG, { weights: top ? w : null, seed: G.seed ^ 0x360 });
  } catch (e) { G.err && G.err('roleswap.bot', e); return null; }
}

function begin(G) {
  if (S.on || !G.emp || !G.boss) return;
  S.on = true; S.done = false; S.t = 0; G.markSpecial?.('roleswap');
  G.swap = true; G.emp.human = true;
  const top = Object.entries(mostUsed(G)).sort((a, b) => b[1] - a[1])[0];
  const fav = top && G.attackById && G.attackById(top[0]);
  G.hooks.outcome = outcome;
  G.bus.emit('swap', { on: true, emp: G.emp, favourite: fav && fav.name });
  G.hud?.banner?.('360° REVIEW', { sub: 'Today you find out what it is like to work for you.', style: 'name', dur: 3.4 });
  G.say('meeting', 'HR: As announced: mandatory 360 degree review. ' + (G.emp.def.name || 'Your employee') + ', Will is now handing you his controller.', { chat: true });
  if (fav) G.say('meeting', 'He opens with "' + fav.name + '" ' + top[1] + ' times out of habit. Just saying.', { chat: true });
}

function finish(G, won) {
  if (S.done) return; S.done = true;
  G.save.swapWins = (G.save.swapWins || 0) + (won ? 1 : 0); G.save.swaps = (G.save.swaps || 0) + 1; G.saveNow();
  const calm = S.t > 0 && !won && S.t < 25;
  G.hud?.banner?.(won ? 'EXCEEDS EXPECTATIONS' : calm ? 'NEEDS IMPROVEMENT' : 'MEETS EXPECTATIONS', {
    sub: won ? 'You were beaten by someone who knows how you think. It was you.' : 'Now you know how that feels. Nothing will change.', style: won ? 'win' : 'lose', dur: 3.6 });
  G.say('meeting', won ? 'I want whatever he had.' : 'So THAT is what we look like from up there.', { chat: true });
  G.bus.emit('swapEnd', { won, emp: G.emp });
  G.slow?.(.25, 1.1);
}

function release(G) {                                  // give everybody their own controller back
  S.on = false; G.swap = false; if (G.emp) G.emp.human = false;
  if (G.hooks.outcome === outcome) delete G.hooks.outcome;
  G.bossInput = null; S.bot = null; G.bus.emit('swap', { on: false });
}

function outcome(G) {                                  // called every step instead of the normal win/lose test
  if (!S.on) return false;
  const b = G.boss, e = G.emp;
  if (S.done) {
    S.after -= 1 / 60; if (b.hp <= 0) b.hp = 1; if (e && e.hp <= 0) e.hp = 0;
    if (S.after <= 0) {
      const i = G.run.index; release(G);
      if (!G.practice && e) { G.run.dead.push(e.def.id); G.bus.emit('empDead', { emp: e, index: i, left: G.run.list.length - i - 1, review: true }); }
      if (S.practice) { S.practice = false; G.toTitle(); } else G.nextFight(i + 1);
    }
    return true;
  }
  if (b.hp <= 0) { b.hp = 1; S.after = 3.2; finish(G, true); return true; }
  if (!e || e.hp <= 0) { S.after = 3.2; finish(G, false); return true; }
  return false;                                        // half health: the normal way, you get to see THAT from down here too
}

const keys = (G) => {
  const g = (a) => (G.input.glyph ? '[' + a + ']' : a), pad = G.input.device === 'pad', gap = ' &nbsp; ';
  return ['You are ' + (G.emp?.def?.name || 'the employee') + ':', g(pad ? 'room' : 'kick') + ' roll', g('light') + ' hit', g('heavy') + ' hit hard', ...((G.emp?.def?.moves || []).some?.(m => m.type === 'special') ? [g(pad ? 'ult' : 'range') + ' special'] : []), g(pad ? 'range' : 'room') + ' heal', g(pad ? 'kick' : 'spin') + ' run'].join(gap);
};

function pads(G, dt) {                                 // the player's hands -> the employee's virtual controller
  const I = G.input, e = G.emp, p = e && e.pad; if (!p || !I) return;
  const dx = G.boss.pos.x - e.pos.x, dz = G.boss.pos.z - e.pos.z, d = Math.hypot(dx, dz) || 1, fx = dx / d, fz = dz / d;
  const mx = I.move.x, my = I.move.y;                  // up = towards the boss, right = right as the camera sees it
  p.mx = fx * my - fz * mx; p.mz = fz * my + fx * mx;
  const pad = I.device === 'pad', on = a => !!(I.pressed && I.pressed(a)), held = a => !!(I.held && I.held(a));
  p.dodge = on(pad ? 'room' : 'kick'); p.light = on('light'); p.heavy = on('heavy');
  p.special = on(pad ? 'ult' : 'range'); p.heal = on(pad ? 'range' : 'room');
  p.sprint = held('spin') || (pad && held('kick')); p.block = false;
  e.human = true;
}

export default {
  id: 'roleswap', chance: 1, phase: 0,
  when(G) { return !!(G.q && G.q.event === 'roleswap') || (!G.headless && !G.practice && !!((G.special && G.special.id === 'roleswap') || (G.save.runs > RUN && G.save.runs % RUN === 0))); },
  start(G) {
    S.armed = true; S.on = false; S.done = false;
    const slot = G.q && G.q.event === 'roleswap' ? G.run.index || 0 : Math.min(SLOT, G.run.list.length - 1), who = nemesis(G);
    if (who) { const l = G.run.list, k = l.findIndex(e => (e.id || e) === who.id); if (k > slot) { const x = l[k]; l.splice(k, 1); l.splice(slot, 0, x); } else if (k < 0) l[slot] = typeof l[slot] === 'string' ? who.id : who; }
    for (const f of S.off) f(); S.off = [];
    S.off.push(G.bus.on('fight', async (d) => {
      if (!S.armed || d.index !== slot) return;
      S.armed = false; G.swap = true; S.bot = await driver(G); begin(G);
      S.keyT = 0;
    }));
    S.off.push(G.bus.on('state', (d) => { if (S.on && (d.to === 'title' || d.to === 'over')) release(G); }));
  },
  update(G, dt) {
    const I = G.bossInput; if (I?.endStep) I.endStep();
    if (!S.on || S.done) { if (S.done && G.emp?.pad) { const p = G.emp.pad; p.mx = p.mz = 0; p.light = p.heavy = p.dodge = p.special = p.heal = p.sprint = false; } return; }
    S.t += dt; pads(G, dt);
    if ((S.keyT = (S.keyT || 0) - dt) <= 0) { S.keyT = .5; G.hud?.prompt?.(keys(G), .9); }   // not the boss's keys: they stay up for the whole fight
    if (!I) return;
    try { I.poll?.(dt); S.bot?.update(dt); } catch (e) { G.err && G.err('roleswap.bot', e); }
  },
  end(G) { release(G); for (const f of S.off) f(); S.off = []; },
};
