// MEETING RECAP (s100): the assistant writes the minutes of the fight. G.recap(3) -> { title, sub, rows:[{kind, text, tip}], numbers }
// It only looks at what happened (bus events) and says, dryly, why it went that way and one thing worth trying. That is what makes the next run start.
const T1 = {}; // text pools; {a} attack, {b} other attack, {n} number, {e} employee's first name, {m} their move
const low = w => w.length > 2 && w === w.toUpperCase() ? w[0] + w.slice(1).toLowerCase() : w;
const first = n => { const w = String(n || 'Somebody').split(/[\s,]+/).map(low); return /^(the|a)$/i.test(w[0]) ? w.join(' ') : w[0]; };      // "The Night Guard was out of breath", not "The was ..."
const S = { fight: null, last: null };

function fresh(emp, i) {
  return { emp: emp && (emp.def || emp), index: i || 0, t0: 0, t: 0, atk: {}, seq: [], held: 0, feints: 0, hurt: {}, hurtTotal: 0, inAtk: {}, moves: {}, heals: 0, healsHit: 0, exh: 0, exhHit: 0, exhUntil: -9, healUntil: -9, winded: 0, windHurt: 0, stag: 0, far: 0, near: 0, perfect: 0, dodges: 0, p2: false, dmg: 0, killed: null };
}
const A = (F, id, atk) => F.atk[id] || (F.atk[id] = { id, name: (atk && atk.name) || id, btn: atk && atk.btn, use: 0, hits: 0, dodged: 0, hurt: 0, land: 0 });
const pick = (F, l) => l[(F.salt = (F.salt || 0) + 7 + F.index * 3) % l.length];

// every insight looks at the numbers and answers null or {w: how much it explains, kind, text, tip}
const INSIGHTS = [
  F => { const l = Object.values(F.atk).sort((a, b) => b.use - a.use)[0], tot = F.seq.length; if (!l || tot < 6 || l.use / tot < .38) return null;
    return { w: 60 + 60 * l.use / tot, kind: 'bad', text: pick(F, [`${l.name} was used ${l.use} times. It is now in the training material.`, `${l.use} of your ${tot} moves were ${l.name}. Everybody on the call has it by heart.`]), tip: 'Three of the same in a row and they walk through it. Mix, or HOLD the button so the timing is new.' }; },
  F => { const l = Object.values(F.atk).filter(a => a.hurt > 60).sort((a, b) => b.hurt - a.hurt)[0]; if (!l || l.hurt < F.hurtTotal * .28) return null;
    return { w: 55 + 60 * l.hurt / Math.max(1, F.hurtTotal), kind: 'bad', text: pick(F, [`${Math.round(100 * l.hurt / Math.max(1, F.hurtTotal))}% of the damage to you happened during ${l.name}. It takes a while, and so did they.`, `${first(F.emp && F.emp.name)} likes ${l.name}. It is when you are open.`]), tip: `Use ${l.name} when they are far away or out of breath, not when they are standing next to you.` }; },
  F => F.heals - F.healsHit >= 2 ? { w: 70 + 8 * (F.heals - F.healsHit), kind: 'bad', text: pick(F, [`${first(F.emp && F.emp.name)} took ${F.heals} coffee breaks. ${F.healsHit ? F.healsHit + ' got interrupted.' : 'Nobody interrupted.'}`, `Coffee consumed on company time: ${F.heals} cups.`]), tip: 'When they run away with a cup, throw something long: a hit before the sip wastes the whole cup.' } : null,
  F => F.exh >= 2 && F.exhHit / F.exh < .5 ? { w: 78 + 5 * (F.exh - F.exhHit), kind: 'bad', text: pick(F, [`${first(F.emp && F.emp.name)} was completely out of breath ${F.exh} times. ${F.exhHit ? 'You noticed ' + F.exhHit + '.' : 'You did not follow up on it.'}`]), tip: 'An empty green bar means: cannot roll. That is when the biggest, slowest thing you have lands.' } : null,
  F => F.seq.length >= 8 && !F.held ? { w: 74, kind: 'bad', text: pick(F, ['Not one swing was held back. They rolled on the beat and the beat never changed.', ...(F.dodges > 4 ? [`${F.dodges} blows dodged, all on the usual timing.`] : [])]), tip: 'HOLD the button: the blow waits for you. Let go when the roll is over.' } : null,
  F => F.held >= 3 && !F.feints && F.index >= 3 ? { w: 32, kind: 'bad', text: 'Feints: 0. They have started to trust you. Unusual in this building.', tip: 'While you hold a swing, feint it away: they roll for nothing and pay for it in breath.' } : null,
  F => F.windHurt > 110 && F.windHurt > F.hurtTotal * .2 ? { w: 66, kind: 'bad', text: `${Math.round(F.windHurt)} damage arrived while you were catching your breath after a long combo.`, tip: 'The third attack in a chain leaves you winded. Stop at two when they are close.' } : null,
  F => F.t > 25 && F.far / F.t > .5 ? { w: 58, kind: 'bad', text: `You managed this one remotely: ${Math.round(100 * F.far / F.t)}% of the time from across the room.`, tip: 'Far away they get their breath and their coffee back. Roll in, and make them spend it.' } : null,
  F => { const l = Object.values(F.moves).sort((a, b) => b.dmg - a.dmg)[0]; if (!l || l.n < 3 || l.dmg < F.hurtTotal * .4) return null; return { w: 45 + 50 * l.dmg / Math.max(1, F.hurtTotal), kind: 'bad', text: `${first(F.emp && F.emp.name)} hit you ${l.n} times with one thing: ${l.name.toLowerCase()}. It is not a secret any more.`, tip: 'It always comes from the same distance. Be somewhere else, or swing first and hold it.' }; },
  F => { const v = Object.values(F.atk).filter(a => a.use >= 2 && a.land / a.use >= .6).sort((a, b) => b.land / b.use - a.land / a.use || b.use - a.use)[0]; return v ? { w: 40, kind: 'good', text: pick(F, [`${v.name} worked: ${v.land} out of ${v.use}. Please circulate.`, `What went well: ${v.name}, ${v.land} out of ${v.use}.`]), tip: 'They have seen it now. Same thing, other timing.' } : null; },
  F => F.healsHit >= 1 ? { w: 38, kind: 'good', text: pick(F, [`${F.healsHit} coffee${F.healsHit > 1 ? 's' : ''} spilled. The carpet will be deducted.`]), tip: 'A spilled cup is gone for good.' } : null,
  F => F.exhHit >= 1 ? { w: 36, kind: 'good', text: `You caught them out of breath ${F.exhHit > 1 ? F.exhHit + ' times' : 'once'}. That is called workload management.`, tip: 'Beats that come in threes and fours empty the bar fastest.' } : null,
  F => F.held >= 2 && F.killed ? { w: 30, kind: 'good', text: `${F.held} swings held back. ${first(F.emp && F.emp.name)} rolled for all the wrong ones.`, tip: 'The others on the call saw that. Change the rhythm again.' } : null,
];

function build(F, n = 3) {
  if (!F) return null; const rows = [], all = INSIGHTS.map(f => { try { return f(F); } catch { return null; } }).filter(Boolean).sort((a, b) => b.w - a.w), good = all.find(r => r.kind === 'good');
  for (const r of all) if (rows.length < n - (good && !rows.includes(good) && n > 1 ? 1 : 0) && r !== good) rows.push(r); if (good && rows.length < n) rows.push(good);
  if (!rows.length) rows.push({ kind: 'bad', text: `The meeting took ${Math.max(2, Math.round(F.t))} seconds. It could have been an email.`, tip: 'Hold a direction with a button: every direction is a different attack.' });
  const used = Object.keys(F.atk).length;
  return { title: 'Meeting recap', sub: 'Generated automatically. May contain the truth.', rows, emp: F.emp, numbers: { time: F.t, used, moves: F.seq.length, hits: Object.values(F.atk).reduce((s, a) => s + a.hits, 0), dodged: F.dodges, hurt: Math.round(F.hurtTotal), heals: F.heals, held: F.held } };
}

export default {
  id: 'recap', order: 60, build, S,
  init(G) {
    if (!G.headless) import('../scenes/lose.js').then(m => G.warmup?.kit?.(() => m.things(G))).catch(() => {});   // the loss scene's own things are drawn once while the bar is up
    this.G = G; const on = (n, f) => G.bus.on(n, d => { try { if (S.fight) f(S.fight, d || {}); } catch (e) { console.warn('recap', n, e && e.message); } });
    G.recap = n => build(S.last || S.fight, n);
    G.bus.on('fight', d => { S.fight = fresh(d.emp, d.index); });
    on('attack', (F, d) => { if (!d.id || (d.atk && d.atk.internal)) return; const a = A(F, d.id, d.atk); a.use++; F.seq.push(d.id); F.cur = a; F.curHit = false; });
    on('attackEnd', (F, d) => { if (F.cur && d.hits > 0 && F.cur.id === d.id && !F.curHit) { F.cur.land++; } F.lastAtk = F.cur; F.lastEnd = G.t; F.cur = null; });
    on('feint', F => F.feints++);
    on('hit', (F, d) => { const id = d.atk && d.atk.id; F.dmg += d.dmg || 0; if (id) { const a = A(F, id, d.atk); a.hits++; if (F.cur === a && !F.curHit) { a.land++; F.curHit = true; } } if (G.t < F.healUntil) { F.healsHit++; F.healUntil = -9; } if (G.t < F.exhUntil) { F.exhHit++; F.exhUntil = -9; } if (d.killed) F.killed = id; });
    on('dodge', (F, d) => { F.dodges++; if (d.perfect) F.perfect++; const id = d.atk && d.atk.id; if (id) A(F, id, d.atk).dodged++; });
    on('bossHurt', (F, d) => { const v = d.dmg || 0; F.hurtTotal += v; const a = F.cur || (G.t - (F.lastEnd || -9) < 1.3 ? F.lastAtk : null); if (a) a.hurt += v; if (G.boss && G.boss.state === 'winded') F.windHurt += v; const m = d.move; if (m && (m.name || m.id)) { const k = m.id || m.name, o = F.moves[k] || (F.moves[k] = { name: m.name || String(k).replace(/[_-]/g, ' ').replace(/^./, c => c.toUpperCase()), n: 0, dmg: 0 }); o.n++; o.dmg += v; } });
    on('heal', F => { F.heals++; F.healUntil = G.t + 1.2; });
    on('exhausted', F => { F.exh++; F.exhUntil = G.t + 1.8; });
    on('release', (F, d) => { if ((d.held || 0) > .3) F.held++; });
    on('winded', F => F.winded++); on('stagger', F => F.stag++); on('phase', (F, d) => { if (d.n === 2) F.p2 = true; });
    const close = () => { if (S.fight) { S.last = S.fight; S.last.t = S.fight.t; } };
    G.bus.on('runEnd', close); G.bus.on('empDead', close); G.bus.on('bossDead', close);
  },
  update(G, dt) {
    const F = S.fight; if (!F || G.state !== 'fight' || !dt) return; F.t += dt; const b = G.boss, e = G.emp; if (!b || !e || !b.pos || !e.pos) return;
    const d = Math.hypot(b.pos.x - e.pos.x, b.pos.z - e.pos.z); if (d > 9) F.far += dt; else if (d < 4) F.near += dt;
  },
};
