// Achievements (S95): the CEO just fired everybody, so the Compensation Committee keeps approving BONUSES for him.
//   G.award(id)            approve a bonus by hand (secrets, events). Everything else is seen on the bus by itself.
//   G.openBonuses(close)   the full-screen page (src/meta/page.js): bonuses, chairs, personnel files, annual report
//   G.bonusTotal()         dollars so far
// It also keeps the long-term book: fights, wins, losses, fastest, attacks landed, history. Practice never counts.
import { BONUSES, byId, money, TIER_NAME } from '../meta/bonus_data.js';
import { iconURL } from '../meta/icons.js';

const inc = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; return o[k]; };
let G0 = null;
const F = {};            // this fight
let R = {};              // this run
const queue = [];        // toasts waiting for a calm moment
let shown = null, toastT = 0, spinA = 0, lastYaw = null, idleT = 0, moveD = 0, px = null, pz = null, saveT = 0;

function freshRun() { R = { heals: 0, broken: 0, atks: new Set(), why: new Set(), beaten: 0, fair: true }; }
function freshFight(emp, index) {
  Object.assign(F, { emp, index: index || 0, t0: G0.t, hurt: 0, half: false, tools: new Set(), last: [], lastHit: null, dodged: 0, lastFeint: -99, multi: {}, perAtk: null, startPhase: G0.boss?.phase || 1, lastHurtRt: -99, idleHp: 0, muteT: 0 });
  spinA = 0; idleT = 0; lastYaw = null;
}
const live = () => G0 && !G0.practice && (G0.q?.ach || (!G0.q?.god && !G0.q?.bot && !G0.headless)); // ?ach: count in bot runs too (tests)
const hpK = o => o ? Math.max(0, o.hp) / (o.maxHp || o.def?.hp || 100) : 1;

function award(id) {
  const G = G0, b = byId[id]; if (!G || !b || G.save.ach[id] || G.practice) return false;
  G.save.ach[id] = Date.now(); G.save.bonus = (G.save.bonus || 0) + b.$;
  queue.push(b); G.bus.emit('award', { id, name: b.n, amount: b.$, tier: b.t, total: G.save.bonus }); G.saveNow();
  if (id !== 'all' && BONUSES.every(x => x.id === 'all' || G.save.ach[x.id])) award('all');
  return true;
}

function showToast(b) {
  const G = G0, secret = b.s ? 'Undisclosed bonus' : 'Bonus approved';
  const o = { title: b.n, text: b.memo, kind: 'bonus', icon: iconURL(b.id, 64), head: secret, amount: '+' + money(b.$), tier: b.t, tierName: TIER_NAME[b.t], dur: 4.2 };
  G.sfx?.('bonus', { vol: .55 });
  if (G.bonusToast) G.bonusToast(o); else if (G.hud?.toast) G.hud.toast({ ...o, title: `${secret}: ${o.amount}`, text: `${b.n}. ${b.memo}` });
}

export default {
  id: 'achievements', order: 60,
  init(G) {
    G0 = G; const s = G.save;
    const need = { beaten: {}, lostTo: {}, fought: {}, fastest: {}, atk: {}, ach: {}, seen: {}, flags: {}, equip: {}, history: [] };
    for (const k in need) if (!s[k] || typeof s[k] !== 'object') s[k] = need[k];
    for (const k of ['bonus', 'broken', 'metres', 'bestTime', 'playTime', 'streak', 'bestStreak']) if (!Number.isFinite(s[k])) s[k] = 0;
    freshRun(); freshFight(null, 0);
    G.award = award; G.bonusTotal = () => G.save.bonus || 0; G.bonusList = BONUSES;
    if (!G.headless) {
      import('../meta/toast.js').then(m => m.default?.(G)).catch(e => G.err?.('bonus toast', e));
      import('../meta/page.js').then(m => m.default?.(G)).catch(e => G.err?.('bonus page', e));
      import('../meta/chairs.js').then(m => m.default?.(G)).catch(e => G.err?.('chairs', e));
      if (G.q?.award) setTimeout(() => String(G.q.award).split(',').forEach(id => { delete s.ach[id]; award(id); }), 1500);
      if (G.q?.bonuses) setTimeout(() => G.openBonuses?.(null, { tab: G.q.bonuses }), 1500);
    }
    const on = (n, f) => G.bus.on(n, d => { if (live()) f(d || {}); });

    // ---- runs
    on('runStart', () => { freshRun(); });
    on('run', d => { if ((d.n || s.runs) >= 10) award('tenruns'); });
    on('fight', d => {
      freshFight(d.emp, d.index); const id = d.emp?.def?.id; if (id) inc(s.fought, id);
      R.nemesis = s.lastWinner;
      const list = G.run?.list; if (list && list.length > 4 && d.index >= list.length - 1) award('last');
    });
    on('empDead', d => {
      const e = d.emp || F.emp, id = e?.def?.id, b = G.boss, t = G.t - F.t0, n = (G.run?.beaten ?? R.beaten + 1), nth = (d.index ?? F.index) + 1;
      R.beaten = n; if (id) { inc(s.beaten, id); if (!s.fastest[id] || t < s.fastest[id]) s.fastest[id] = Math.round(t * 10) / 10; }
      s.streak++; s.bestStreak = Math.max(s.bestStreak, s.streak); s.best = Math.max(s.best || 0, n);
      const a = F.lastHit?.atk?.id || F.lastHit?.atk; if (a) { (s.atk[a] ||= {}).kill = (s.atk[a].kill || 0) + 1; }
      award('first_fire'); if (n >= 3) award('three'); if (n >= 5) award('five'); if (n >= 7) award('seven');
      if (F.hurt <= 0) { award('nohit'); if (nth >= 6) award('nohit_late'); }
      if (b?.phase === 2) award('p2kill'); else if (nth >= 5) award('first_form');
      if (id && id === s.lastWinner) { award('revenge'); s.lastWinner = null; }
      if (F.exhausted) award('burnout');
      if (nth >= 3 && F.tools.size === 1) award('one_tool');
      if (t < 15) award('quick'); if (t > 180) award('long');
      if (hpK(b) < .05) award('close');
      if (F.lastHit && G.t - F.lastHit.t < 1.5) { if (F.lastHit.dist > 12) award('remote'); if (F.lastHit.grab) award('grab_kill'); }
      const now = new Date(); if (now.getHours() < 5) award('overtime'); if (now.getDay() === 5) award('friday');
      const ch = s.equip.chair || 'exec'; const used = (s.flags.chairsUsed ||= {}); used[ch] = 1; if (Object.keys(used).length >= 4) award('chairs');
      const all = (G.employees || []).filter(x => !x.secret && !x.guest && !x.finale); if (all.length > 4 && all.every(x => s.beaten[x.id])) award('everyone');
      G.saveNow();
    });
    on('win', () => {
      award('win'); if ((s.wins || 0) + 1 >= 3) award('win3');
      const t = G.run?.time || 0; if (t && (!s.bestTime || t < s.bestTime)) s.bestTime = Math.round(t); if (t && t < 720) award('win_fast');
    });
    on('runEnd', d => {
      s.history.push({ n: s.runs, beaten: d.beaten || 0, killer: d.killer || null, won: !!d.won, time: Math.round(d.time || 0), date: Date.now(), bonus: s.bonus });
      if (s.history.length > 30) s.history.shift();
      s.best = Math.max(s.best || 0, d.beaten || 0);
      if (!d.won) {
        s.streak = 0; award('lose1'); if ((s.losses || 0) + 1 >= 10) award('lose10');
        if ((d.beaten || 0) === 0 && (F.index || 0) === 0) award('lose_first');
        if (F.emp && hpK(F.emp) < .05) award('lose_close');
        const who = new Set(Object.keys(s.lostTo)); if (d.killer) who.add(d.killer); if (who.size >= 6) award('lose_six');
      }
      G.saveNow();
    });
    on('half', () => { F.half = true; award('half'); });

    // ---- the fight
    on('attack', d => { const id = d.id || d.atk?.id || d.atk; if (!id) return; inc(s.atk[id] ||= {}, 'use'); F.perAtk = { id, n: 0, hit: false }; F.dodgedThis = false; spinA = 0; });
    on('hit', d => {
      const id = d.atk?.id || d.atk || F.perAtk?.id, e = d.emp || G.emp, t = G.t; if (!id) return;
      inc(s.atk[id] ||= {}, 'hit'); F.tools.add(id); R.atks.add(id); F.dodged = 0;
      const b = G.boss, dist = e?.pos && b?.pos ? Math.hypot(e.pos.x - b.pos.x, e.pos.z - b.pos.z) : 0, atk = G.attackById?.(id);
      F.lastHit = { atk: id, t, dist, grab: !!d.grab || /grab|embrace|acquisition/i.test(id + ' ' + (atk?.name || '')) };
      F.exhausted = !!(e?.exhausted || (Number.isFinite(e?.stamina) && e.stamina <= 1));
      if (F.lastHit.grab) award('grab');
      F.last = F.last.filter(x => t - x.t < 5); F.last.push({ id, t }); if (new Set(F.last.map(x => x.id)).size >= 3) award('escalate');
      if (F.perAtk && F.perAtk.id === id) { F.perAtk.n++; if (F.perAtk.n >= 4) award('cc_all'); }
      if (t - F.lastFeint < 2) award('feint_hit');
      if ((d.held || b?.held || 0) > .22 && F.dodgedThis) award('late_hit');
      if (e?.healing || e?.state === 'heal' || d.healing || t - (F.healT ?? -99) < .15) { award('heal_cancel'); if (t - (F.healCount ?? -99) > 1.5) { F.healCount = t; if (++R.heals >= 4) award('heal3'); } }
      if (R.atks.size >= 10) award('toolbox');
      if (d.reason) { R.why.add(String(d.reason)); if (R.why.size >= 7) award('reasons'); }
      for (const p of [1, 2]) { const L = (G.attacks?.[p] || []).filter(a => a.btn || a.slot); if (L.length > 5 && L.every(a => s.atk[a.id]?.hit)) award('features' + p); }
    });
    on('dodge', () => { F.dodgedThis = true; if (!F.perAtk?.dodged) { if (F.perAtk) F.perAtk.dodged = true; if (++F.dodged >= 12) award('lucky_miss'); } });
    on('feint', () => { F.lastFeint = G.t; });
    on('heal', () => { F.healT = G.t; });
    on('bossHurt', d => { F.hurt += d.dmg || 1; F.lastHurtRt = G.rt; idleT = 0; });
    on('fooled', () => award('fooled')); on('baited', () => award('fooled'));
    on('camdown', () => award('camdown')); on('wifi', d => { if (d.on === false) award('camdown'); });
    on('glassesBack', () => award('glasses')); on('late', () => award('late')); on('tea', d => { if (d.state === 'drunk') award('tea'); });
    on('salesCall', d => { if (d.stage === 'lost') award('lost_deal'); if (d.stage === 'won' && d.own) award('own_customer'); });
    on('kevin', d => { if (d.what === 'photobomb') award('photobomb'); if (d.what === 'umbrella') award('umbrella'); });
    on('rated', d => { if (d.stars >= 5 && !d.won) award('five_stars'); }); on('stayed', () => award('stayed'));
    on('recycled', () => award('recycled')); on('reeledIn', () => award('reeled')); on('goalposts', () => award('goalposts'));
    on('tmDenied', d => { if ((d.n || 0) >= 5) award('denied'); }); on('resign', () => award('resign'));
    on('break', () => { s.broken++; if (++R.broken >= 15) award('open_plan'); if (s.broken >= 200) award('facilities'); });
    on('event', () => award('rare')); on('rare', () => award('rare')); on('special', () => award('rare'));
    on('secret', d => { if (d.id === 'two_sugars') return award('sugars'); const seen = (s.flags.secrets ||= {}); if (d.id) seen[d.id] = 1; award('secret1'); if (d.of && (d.n >= d.of || Object.keys(seen).length >= d.of)) award('secret_all'); });
    G.bus.on('scene', () => { if (shown && toastT > 2.4) queue.unshift(shown); shown = null; toastT = 0; });      // cut off by a scene: again in the next fight
    G.bus.on('pause', d => { if (live() && d?.on && G.rt - F.lastHurtRt < .7) award('offline'); });
  },

  update(G, dt, raw) {
    // one toast at a time, never into a scene
    toastT -= raw || 0;
    if (queue.length && toastT <= 0 && !G.paused && (G.state === 'fight' || G.state === 'ending') && !G.updateShown?.() && (!G.flags.callScreen || (G.flags.callScreen === 'alone' && G.flags.alone))) { toastT = 4.6; shown = queue.shift(); showToast(shown); }
    if (G.state !== 'fight' || !live()) { px = null; lastYaw = null; return; }
    const b = G.boss, s = G.save; if (!b?.pos || !dt) return;
    s.playTime += dt;
    if (px != null) {
      const d = Math.hypot(b.pos.x - px, b.pos.z - pz); if (d < 2) { moveD += d; if (moveD > 5) { s.metres += moveD; moveD = 0; if (s.metres >= 5000) award('road_show'); } }
      idleT = d < .004 && !b.attack && !b.atk && !b.busy ? idleT + dt : 0; if (idleT > 20) award('quiet');
    }
    px = b.pos.x; pz = b.pos.z;
    const yaw = b.yaw ?? 0; if (lastYaw != null) { let a = yaw - lastYaw; a = Math.atan2(Math.sin(a), Math.cos(a)); if (spinA * a < 0) spinA *= .9; spinA += a; if (Math.abs(spinA) > Math.PI * 20) { award('swivel'); spinA = 0; } } lastYaw = yaw;
    const vol = Math.min(G.audio?.vols?.master ?? 1, s.opts?.vol ?? 1); if (vol === 0) { F.muteT += dt; if (F.muteT > 8) award('muted'); } else F.muteT = 0;
    saveT += dt; if (saveT > 20) { saveT = 0; G.saveNow(); }
  },
};
