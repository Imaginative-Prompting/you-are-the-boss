// FOLEY (s87): everything that moves, rolls, lands or breaks is heard, and it is heard from where it happens.
// Attacks play their own sounds (A.sfx); this file adds what nobody has to think of: wheels, shoes, cloth, leather, the thud under a blow, the wind through a broken window.
import ALIAS from '../core/audio-alias.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
// names of mine: [recording, rate, volume]. Whatever core/audio-alias.js already says stays as it is, except the heal: the gulp starts with the cup, this is the moment it works
const AL = {
  emp_heal: ['heal-chime', 1, .6], chair_spin: ['chair-spin', 1, .8], chair_land: ['chair-land', 1, .9], secret_thud: ['thud', 1, .9],
  break_electronics: ['crt-implode', 1, .9], break_plaster: ['wall-break', 1, .9], break_plastic: ['plastic-smash', 1, .8], break_water: ['cooler-burst', 1, .9], break_lamp: ['tube-pop', 1, .8], break_plant: ['china', .8, .8], break_ceramic: ['china', 1, .8], break_stone: ['wall-break', .8, 1], break_fabric: ['body-tumble', .8, .8],
};
// what is under their feet: [step sound, stride in m, volume] or a rolling loop
const WHEELS = { circlingback: ['wheels-small', 1.15, .15], rhonda: ['wheels-small', 1.15, .15], facilities: ['wheels-small', .8, .2], remote: ['servo-loop', .8, .06], copyroom: ['wheels-small', .62, .2] };
// you know who is coming before you see them
const SHOES = { intern: 'step-sneaker', helpdesk: 'step-sneaker', sysadmin: 'step-boot', nightguard: 'step-boot', dale: 'step-boot', facilities: 'step-boot', hr: 'step-heel', assistant: 'step-heel', marketing: 'step-heel', legal: 'step-heel' };
let G, A, roll, spin, empRoll, wind, R = 1;
const S = { dist: 0, foot: 0, creak: 0, lastSfx: -9, q: [], state: '', air: false, turnT: 0, rough: 0, emp: null, windN: 0, wrecks: [] };
const now = () => A.ctx.currentTime, r = (a, b) => a + Math.random() * (b - a);
const play = (n, o) => A.play(n, o);
// leather and springs: never more than about one a second, or the chair turns into a door in a ghost house
const creak = (vol, rate, gap = 1.1, o) => { const t = now(); if (t - S.creak < gap) return; S.creak = t; A.play('chair-creak', { pos: G.boss.pos, vol, rate, wet: .15, ...o }); };
const isWhooshing = new Map();   // does this attack bring its own whoosh? then I keep quiet
const own = (atk, re, k) => { if (!atk?.run) return true; const id = atk.id + k; let v = isWhooshing.get(id); if (v === undefined) isWhooshing.set(id, v = re.test(String(atk.run))); return v; };
// what you smashed does not go quiet: a dead monitor spits sparks from where it lies, a burst water cooler drips. The room keeps the score
const wreck = (k, at) => { S.wrecks.push({ k, x: at.x, z: at.z, next: now() + r(1.5, 4), n: 0 }); if (S.wrecks.length > 9) S.wrecks.shift(); };
const stopAll = () => { roll?.stop(.2); spin?.stop(.1); empRoll?.stop(.15); roll = spin = empRoll = null; };

export default { id: 'foley', order: 6,
  init(g) {
    G = g; A = G.audio; if (!A?.ctx) { A = null; return; }
    for (const k in AL) if (!ALIAS[k] || k === 'emp_heal') ALIAS[k] = AL[k];
    const sfx0 = G.sfx; G.sfx = (n, o) => { if (o?.vol === undefined || o.vol > .3) S.lastSfx = now(); return sfx0(n, o); };
    const on = (e, f) => G.bus.on(e, d => { try { f(d || {}); } catch (x) { console.error('[foley] ' + e, x); } });

    // ---- the boss: a heavy man in a leather chair on five wheels
    on('kick', d => { if (G.boss.phase === 2) return; const p = clamp(d.power || .5, .2, 1); play('shoe-push', { pos: G.boss.pos, vol: .12 + .12 * p, rate: r(.8, .95), wet: .1 }); if (p > .6) creak(.07, r(1.05, 1.3), 2.4); });
    on('skid', d => { if (G.boss.phase === 2 || now() - (S.skid || -9) < .35) return; S.skid = now(); play('chair-skid', { pos: d.pos, vol: clamp((d.speed || 3) / 16, .1, .32), rate: r(.9, 1.1) }); });
    on('crash', d => { if (G.boss.phase === 2) return; const v = clamp((d.speed || 3) / 7, .3, 1); play('slam-mid', { pos: d.pos, vol: .3 + .45 * v, rate: r(.95, 1.15) }); play('debris', { pos: d.pos, vol: .3 * v, delay: .08 }); });
    on('attack', d => { const b = G.boss, a = d.atk; if (!a || a.internal || b.phase === 2) return; const big = a.btn === 'heavy' || a.btn === 'room' || a.btn === 'ult';
      creak(big ? .26 : .13, big ? r(.72, .85) : r(1, 1.2), big ? .7 : 1.4); });
    on('release', d => { const a = d.atk; if (own(a, /whoosh|swing|throw|fly|clip-|whirl|whip/, 'w')) return; const big = a.btn === 'heavy' || a.btn === 'room' || a.btn === 'ult'; play(big ? 'whoosh-heavy' : 'whoosh-mid', { pos: G.boss.pos, vol: big ? .6 : .36, rate: r(.9, 1.05) }); });
    on('feint', () => play('whoosh-rise', { pos: G.boss.pos, vol: .3, rate: 1.5 }));
    on('winded', () => { if (G.boss.phase === 1) play('gas-lift', { pos: G.boss.pos, vol: .4, rate: .8 }); });
    on('stagger', d => { if (G.boss.phase === 2) return; play(d.parried ? 'clang' : 'slam-mid', { pos: G.boss.pos, vol: .9 }); if (G.boss.phase === 1) play('chair-crash', { pos: G.boss.pos, vol: .5, delay: .04 }); });
    on('bossHurt', d => { const t = now(); if (G.boss.phase === 2 || t - (S.hurt || -9) < .06) return; S.hurt = t; const v = clamp((d.dmg || 8) / 26, .25, 1), p = G.boss.pos; play('leather-smack', { pos: p, vol: .4 + .4 * v, rate: r(.88, 1.1) * (1.1 - .2 * v) }); if (v > .6) creak(.24, .8, .8, { delay: .05 }); });

    // ---- blows that land: nothing heavy may hit the floor without being heard. I only step in when the attack itself said nothing at that moment
    on('impact', d => G.boss.phase !== 2 && S.q.push({ t: now(), x: d.x, z: d.z, r: d.r || 1, dmg: d.dmg || 0, th: d.th }));
    on('hit', d => { const e = d.emp; if (!e) return; const p = { x: e.pos.x, y: 1, z: e.pos.z }; if ((d.dmg || 0) >= 26 || d.killed) { play('body-tumble', { pos: p, vol: .45, delay: .16, rate: r(.92, 1.05) }); S.down = now(); } });

    // ---- the ones who come up
    on('heal', d => { const p = d.emp?.pos; if (p) S.gulp = play('coffee-gulp', { pos: p, vol: .5, rate: r(.95, 1.08), wet: .1 }); });
    on('exhausted', d => { const p = d.emp?.pos; if (p) S.pant = play('pant', { pos: p, vol: .45, rate: r(.95, 1.08), wet: .1 }); });
    on('empDead', d => { const e = d.emp; if (e) play('body-tumble', { pos: { x: e.pos.x, y: .5, z: e.pos.z }, vol: .5, delay: .35, rate: .85 }); S.gulp?.stop(.05); S.pant?.stop(.05); });

    // ---- the room
    on('break', d => { const p = d.prop || d.pos; const at = p && p.x !== undefined ? { x: p.x, y: 1, z: p.z } : p?.position || null; if (at) play('debris', { pos: at, vol: .24, delay: .12, rate: r(.85, 1.15) });
      if (at && (d.kind === 'electronics' || /pc|crt|monitor|copier|printer|server|lamp/i.test(d.id || ''))) wreck('spark', at); else if (at && (d.kind === 'water' || /cooler|aquarium|coffee/i.test(d.id || ''))) wreck('drip', at);
      if (/win/i.test(d.id || '')) { S.windN++; const v = Math.min(.62, .26 + .1 * S.windN); if (!wind || wind.stopped) wind = A.loop('wind-high', { bus: 'amb', vol: 0, rate: 1, fade: 1.5 }); wind.vol(v, 2.5); } });
    on('phase', d => { if (d.n === 2) { S.wrecks.length = 0; roll?.stop(.15); spin?.stop(.1); roll = spin = null; wind?.stop(1.2); wind = null; } });
    on('runStart', () => { wind?.stop(.6); wind = null; S.windN = 0; S.wrecks.length = 0; });
    on('state', d => { if (d.to !== 'fight') stopAll(); if (d.to === 'title') { wind?.stop(1); wind = null; S.windN = 0; } });
  },
  update(g, dt, raw) {
    if (!A) return; const b = G.boss, e = G.emp, live = G.state === 'fight' && !G.paused && !A.mute, t = now();
    // blows without a sound of their own
    for (let i = S.q.length - 1; i >= 0; i--) { const q = S.q[i]; if (t - q.t < .035) continue; S.q.splice(i, 1); if (Math.abs(S.lastSfx - q.t) < .05 || t - (S.lastImp || -9) < .05) continue; S.lastImp = t;
      const big = q.r >= 3.4 || q.dmg >= 36, mid = q.r >= 1.9 || q.dmg >= 22; play(big ? 'slam-huge' : mid ? 'slam-mid' : 'impact-small', { pos: { x: q.x, y: 0, z: q.z }, vol: big ? .95 : mid ? .62 : .34, rate: r(.92, 1.1) }); if (big) play('debris', { pos: { x: q.x, y: 0, z: q.z }, vol: .24, delay: .15 }); }
    if (!live || !b) { if (roll || spin || empRoll) stopAll(); return; }
    for (const w of S.wrecks) if (t > w.next) { w.n++; const drip = w.k === 'drip'; w.next = t + (drip ? r(.7, 1.9) : r(3, 9) + w.n * .6); play(drip ? 'drip' : 'spark-tick', { pos: { x: w.x, y: .5, z: w.z }, vol: drip ? .07 : .16, rate: r(.85, 1.15), wet: .4 }); if (!drip && b.phase === 1) G.fx?.spawn?.('sparks', { x: w.x, y: .45, z: w.z }, { n: 7, scale: .6 }); }
    // the wheels
    if (b.phase === 1) {
      const sp = Math.hypot(b.vel.x, b.vel.z), turn = Math.abs(b.yawRate || 0) * .55, air = (b.pos.y || 0) > .25, v = air ? 0 : clamp((sp + turn - .12) / 3.6, 0, 1.25);
      if (v > 0 && !roll) roll = A.loop('chair-roll', { pos: () => b.pos, vol: 0, rate: .8, wet: .12, fade: .05 });
      if (roll) roll.set({ vol: Math.pow(v, .85) * .25, rate: .74 + .34 * Math.min(1.5, v) + .02 * Math.sin(t * 9), t: .07 });
      if (S.air && !air && (!b.atk || !own(b.atk, /land|slam|crash|boom/, 'l'))) play('chair-land', { pos: b.pos, vol: .7 }); S.air = air;
      const sr = Math.max(Math.abs(b.spinRate || 0), Math.abs(b.seatV || 0) * .7);
      if (sr > 2.2) { if (!spin) spin = A.loop('spin-loop', { pos: () => b.pos, vol: 0, rate: 1, wet: .15, fade: .05 }); spin.set({ vol: clamp((sr - 1.5) / 18, 0, .36), rate: clamp(sr / 6.283 / 1.0 * .9, .5, 2.4), t: .06 }); }
      else if (spin) { spin.stop(.22); spin = null; }
      // turning his weight while standing: leather
      if (Math.abs(b.yawRate || 0) > 1.5 && sp < 1) creak(.08, r(1.1, 1.4), 2.2);
    } else if (roll || spin) { roll?.stop(.1); spin?.stop(.1); roll = spin = null; }
    // the shoes of whoever is trying to kill you: you can hear them come
    if (e && !e.dead && e.pos) {
      if (S.emp !== e) { S.emp = e; S.dist = 0; empRoll?.stop(.1); empRoll = null; S.st = ''; }
      const id = e.def?.id || e.id, w = WHEELS[id], sp = Math.hypot(e.vel?.x || 0, e.vel?.z || 0), st = e.state;
      if (w) { const v = clamp((sp - .2) / 6, 0, 1.1); if (v > 0 && !empRoll) empRoll = A.loop(w[0], { pos: () => e.pos, vol: 0, rate: w[1], wet: .12, fade: .05 }); empRoll?.set({ vol: v * w[2] * 1.6, rate: w[1] * (.75 + .5 * v), t: .06 }); }
      else if (st !== 'roll' && st !== 'down' && st !== 'grabbed' && sp > .7) { S.dist += sp * dt; const stride = sp > 6 ? 1.7 : sp > 3 ? 1.25 : .8; if (S.dist > stride) { S.dist = 0; play(SHOES[id] || 'step', { pos: e.pos, vol: clamp(.05 + sp * .013, .06, .16), rate: r(.9, 1.12) * (e.def?.weight ? 1.15 - .2 * e.def.weight : 1), wet: .14 }); } }
      if (st !== S.st) { if ((S.st === 'heal') && st !== 'free') S.gulp?.stop(.06); if (S.st === 'exhausted') S.pant?.stop(.25); if (st === 'down' && t - (S.down || -9) > .5) play('body-tumble', { pos: e.pos, vol: .4 }); S.st = st; }
    } else if (empRoll) { empRoll.stop(.1); empRoll = null; }
  }
};
