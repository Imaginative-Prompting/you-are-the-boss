// THE HELPER (S11). A chrome paperclip with glasses and a tie sits in the corner and watches HOW YOU PLAY.
// It is the tutorial (one thing at a time, ticks itself off when you've done it), the coach (real advice from what your hands are doing)
// and the running gag: at half health it says "It looks like you need help", climbs out of its corner, and that is what you turn into.
// In: bus events + G.input. Out: bus 'helper' {id,text} when it speaks, 'helperLeaves' at half health, 'secret' {id:'helper_quit'}.
const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k);
const nm = n => { const w = String(n || 'They').split(' ').map(x => x.length > 2 && x === x.toUpperCase() ? x[0] + x.slice(1).toLowerCase() : x); return /^the$/i.test(w[0]) ? w.join(' ') : w[0]; };
const W = 118, H = 158;                          // the clip's own little stage, css px

// ───── what it says. {light} = the button, drawn. task = ticks itself off. prio: higher may interrupt
const LESSONS = [
  { id:'ult', t:'Your synergy is full.', b:'{ult} escalates. Nobody knows what that means. It hurts.', task:'Escalate', done:s => s.btns.has('ult'), when:s => s.syn >= 1 },
  { id:'light', t:'It looks like you\'re letting someone go.', b:'{light} is how that works. {move} rolls you over there.', task:'Swing', done:s => s.attacks > 0 },
  { id:'hold', t:'They roll the moment your arm moves.', b:'Keep {light} held down. Let go <b>after</b> the roll.', task:'Hold it, then let go', done:s => s.heldRelease > 0, when:s => s.attacks >= 2 },
  { id:'dir', t:'Same button, other direction, other attack.', b:'Hold {move} while you press. All four are different.', task:'Attack in two directions', done:s => s.dirs.size >= 2, when:s => s.attacks >= 3 },
  { id:'heavy', t:'Some people need it in writing.', b:'{heavy}{orK} is slow. So is getting up afterwards.', task:'Slam', done:s => s.btns.has('heavy'), when:s => s.attacks >= 4 },
  { id:'range', t:'Working from a distance?', b:'{range} also works remotely.', task:'Send them something', done:s => s.btns.has('range'), when:s => s.attacks >= 5 },
  { id:'room', t:'You won\'t be needing the office.', b:'{room} uses all of it.', task:'Wreck the room', done:s => s.btns.has('room'), when:s => s.attacks >= 7 },
  { id:'chain', t:'Press the next one while the last one lands.', b:'Attacks flow into each other. After the last one you need air.', task:'Two in a row', done:s => s.chain >= 2, when:s => s.attacks >= 8 },
  { id:'kick', t:'It\'s a chair with wheels.', b:'{kick} pushes off. Nobody is watching. Everybody is watching.', task:'Push off', done:s => s.kicks > 0, when:s => s.attacks >= 10 },
  { id:'feint', t:'Changed your mind mid-swing?', b:'Still holding: {feint}. Or press another attack, that costs one Focus. They\'ll roll anyway.', task:'Fake one', done:s => s.feints > 0, when:s => s.attacks >= 13 && s.heldRelease > 1 },
];
const TIPS = {
  tipped:{ cd:75, p:3, l:[['Your chair tipped over.', 'The orange bar under your health was full. Their blows fill it, your big ones empty it.']] },
  exhausted:{ cd:45, p:3, l:[['They\'re out of breath.', 'The green bar is empty, so no more rolling. That\'s called a deadline.'], ['No stamina left.', 'The big slow one. Now.']] },
  heal:{ cd:40, p:3, l:[['They\'re taking a break.', 'Breaks are no longer company policy. {range}'], ['It looks like they\'re drinking.', 'They can\'t roll with their mouth full.']] },
  mash:{ cd:50, p:2, l:[['Clicking more doesn\'t make it load faster.', 'One press. Hold. Then ruin their day.'], ['You have clicked {n} times.', 'He heard you the first time.']] },
  whiff:{ cd:42, p:2, l:[['They roll when they see your arm go up.', 'Hold it longer than feels polite.'], ['That\'s {n} in a row they\'ve dodged.', 'You always let go at the same moment. They noticed.'], ['Missed again.', 'Hit where they roll <b>to</b>. {room} hits everywhere.']] },
  spam:{ cd:50, p:2, l:[['{atk}, again?', 'It\'s in the chat now. The eyes under the button show how well they know it.'], ['You really like {atk}.', 'So do they. They know when it lands.']] },
  idle:{ cd:60, p:1, l:[['Your status has been set to Away.', 'They haven\'t noticed. They\'re just hitting you.'], ['Are you still in this meeting?', 'Move with {move}.']] },
  far:{ cd:55, p:1, l:[['They came all the way up here.', 'The least you can do is roll over.']] },
  winded:{ cd:60, p:2, l:[['Three attacks and you need air.', 'Stop at two and you don\'t.'], ['That wheeze is what they wait for.', 'End on something that keeps them away.']] },
  low:{ cd:120, p:3, l:[['You have unsaved progress.', 'And very little health.'], ['It looks like you\'re losing.', 'Would you like help?<br>○ Yes &nbsp; ○ Also yes']] },
  praise:{ cd:70, p:1, l:[['That timing was very good.', 'Shall I save it as a template?'], ['They rolled. You waited.', 'That\'s management.']] },
  fooled:{ cd:60, p:2, l:[['They told each other to roll there.', 'You read the chat too.']] },
};
const KILLS = [['Shall I take them off the birthday list?', ''], ['Their access has been revoked.', 'Their mug is still in the sink.'], ['One chair less.', 'I\'ve updated the seating plan.'], ['It looks like you\'re letting everybody go.', 'I helped with the letter.'],
  ['You clicked Yes, by the way.', 'You didn\'t read it. Nobody ever reads it.'], ['The kitchen is very clean now.', 'I wanted to say something positive.'], ['The next one has been here longer than I have.', 'And I came with the building.'], ['One left.', 'If you need help, I\'m right here. I\'m always right here.']];
const BACK = [['Welcome back.', 'I told them you were on leave.'], ['Good morning. Again.', 'Same meeting, same people. They remember you.'], ['It looks like you\'re trying again.', 'I\'ve removed the other person\'s photo from your desk.'], ['Version {n} of you.', 'Known issues: all of them.']];
const POKES = [['Please don\'t poke the assistant.', ''], ['That\'s my good side.', ''], ['I\'m writing this down.', 'With what? With myself.'], ['HR has been informed.', 'You fired HR.'], ['One more and I hand in my notice.', ''], ['I quit.', 'You will find me in the next version.']];
const TIPBUTTONS = /\{(light|heavy|range|room|kick|feint|taunt|ult|spin|move)\}/g;

const css = `
#helper{position:absolute;left:18px;bottom:16px;width:${W}px;height:${H}px;transform-origin:0 100%;opacity:0;transition:opacity .5s;pointer-events:none;z-index:14}
#helper.on{opacity:1}#helper canvas{position:absolute;left:0;bottom:0;width:${W}px;height:${H}px}
#helper.click{pointer-events:auto;cursor:pointer}
#helper .bub{position:absolute;left:${W - 14}px;bottom:62px;width:max-content;max-width:300px;background:#ffffe1;color:#111;border:1.5px solid #16161a;border-radius:9px;padding:9px 13px 10px;box-shadow:3px 4px 0 rgba(0,0,0,.42);
 font:17px/1.32 Tahoma,Verdana,"DejaVu Sans",Geneva,sans-serif;transform-origin:0 100%;transform:scale(.2);opacity:0;transition:transform .2s cubic-bezier(.3,1.6,.5,1),opacity .12s}
#helper .bub.on{transform:none;opacity:1}
#helper .bub:after{content:"";position:absolute;left:-9px;bottom:15px;width:15px;height:15px;background:#ffffe1;border-left:1.5px solid #16161a;border-bottom:1.5px solid #16161a;transform:skewX(-38deg) rotate(8deg);z-index:-1}
#helper .bub h4{margin:0 0 3px;font-size:17px;font-weight:700}#helper .bub p{margin:0}#helper .bub svg{margin:-2px 1px;transform:scale(.86)}
#helper .task{display:flex;align-items:center;gap:7px;margin-top:7px;padding-top:6px;border-top:1px solid #cfcfa8;color:#333}
#helper .task i{width:12px;height:12px;border:1.5px solid #333;background:#fff;display:block;position:relative;box-shadow:inset 1px 1px 0 #999}
#helper .task.ok{color:#0a7a2c;font-weight:700}#helper .task.ok i:after{content:"";position:absolute;left:3px;top:-3px;width:4px;height:9px;border:solid #0a7a2c;border-width:0 2.6px 2.6px 0;transform:rotate(42deg)}
`;

export default {
  id:'helper', order:62,
  init(G) {
    if (G.headless || typeof document === 'undefined') return;
    const st = document.createElement('style'); st.textContent = css; document.head.append(st);
    const el = document.createElement('div'); el.id = 'helper'; el.innerHTML = '<div class="bub"></div><canvas></canvas>';
    (document.getElementById('ui') || document.body).append(el);
    const cv = el.querySelector('canvas'), dpr = Math.min(2, window.devicePixelRatio || 1) < 1.5 ? 1.5 : 2; cv.width = W * dpr; cv.height = H * dpr;
    const c = cv.getContext('2d');
    const save = G.save.helper ??= { done:{}, told:{}, quits:0 };
    const S = this.S = { el, cv, c, dpr, bub:el.querySelector('.bub'), save, q:null, cur:null, curT:0, gap:1.5, cds:{}, task:null, taskOk:0, gone:0, leave:-1, pokes:0, wasTip:{}, killed:0, t:0, drawT:0,
      pose:{ lean:0, str:1, arm:0, brow:0, sad:0, sq:0, blink:0, nextBlink:2, px:0, py:0, talk:0, jump:0 },
      s:{ attacks:0, heldRelease:0, dirs:new Set(), btns:new Set(), chain:0, kicks:0, feints:0, syn:0 }, f:null };
    this.resetFight(G);
    const on = (n, f) => G.bus.on(n, f), s = S.s;
    on('press', e => { const F = S.f; F.presses.push(G.rt); while (F.presses.length && G.rt - F.presses[0] > 2) F.presses.shift(); F.lastPress = G.rt;
      if (e.a === 'kick') s.kicks++; if (F.presses.length >= 13 && G.state === 'fight') { this.tip(G, 'mash', { n:F.presses.length }); F.presses.length = 0; } });
    on('attack', e => { const a = e.atk || {}; if (a.internal || !e.id || S.f.lastAtkT === G.t) return; S.f.lastAtkT = G.t; s.attacks++; s.chain = e.chain || s.chain; if (a.btn) s.btns.add({ swing:'light', slam:'heavy', soft:'range', grab:'room' }[a.btn] || a.btn); s.dirs.add(a.dir || 'n');
      const F = S.f; F.used.push(e.id); if (F.used.length > 6) F.used.shift(); const n = F.used.filter(x => x === e.id).length; if (n >= 4) { this.tip(G, 'spam', { atk:a.name || 'that one' }); F.used.length = 0; } });
    on('release', e => { if ((e.held || 0) > .15) s.heldRelease++; });      // .15 = what the people in front of you call held (core/ai.js)
    on('feint', () => { s.feints++; });
    on('attackEnd', e => { if (e.atk?.internal) return; const F = S.f; if (e.hits > 0) F.whiffs = 0; else if (e.strikes !== 0 && ++F.whiffs >= 4) { this.tip(G, 'whiff', { n:F.whiffs }); F.whiffs = 1; } });
    on('hit', () => { S.f.whiffs = 0; S.pose.jump = Math.max(S.pose.jump, .45); S.pose.brow = 1; });
    on('verdict', e => { if (e.kind === 'rollcatch' || e.kind === 'baited') { if (++S.f.catches >= 3) { S.f.catches = 0; this.tip(G, 'praise'); } } });
    on('exhausted', () => this.tip(G, 'exhausted')); on('heal', () => this.tip(G, 'heal')); on('fooled', () => this.tip(G, 'fooled'));
    on('stagger', () => this.tip(G, 'tipped'));
    on('winded', () => { if (++S.f.winded >= 2) { S.f.winded = 0; this.tip(G, 'winded'); } });
    on('bossHurt', e => { S.pose.sq = .8; const b = G.boss; if (b && b.hp / b.maxHp < (b.phase === 2 ? .2 : .62) && !S.f.low && b.phase === 1 && b.hp / b.maxHp > .5 && s.attacks > 6) { S.f.low = 1; this.tip(G, 'low'); } });
    on('empDead', e => { const i = e.index ?? S.killed; S.killed = i + 1; S.pose.jump = 1; if (S.gone || S.leave >= 0) return; const l = (e.left === 1) ? KILLS[7] : KILLS[Math.min(i, 6)], r = S.round; setTimeout(() => { if (r === S.round) this.say(G, 'kill' + i, l[0], l[1], { time:3.4, p:4, anyState:true }); }, 900); });
    on('fight', e => { this.newRound(); this.resetFight(G); this.hint(G, e.emp || G.emp); });
    on('half', () => this.climbOut(G));
    on('phase', e => { if (e.n === 2) { S.gone = 1; S.leave = -1; S.cur = null; S.show = false; S.bub.classList.remove('on'); el.classList.remove('on'); S.cv.style.opacity = S.cv.style.transform = ''; el.style.transition = ''; setTimeout(() => { if (G.boss?.phase === 2 && !save.told.auto) { save.told.auto = 1; this.auto(G); } }, 6500); } });
    on('empEnter', () => { if (S.gone !== 2) this.comeBack(); });
    on('runStart', () => { this.newRound(); S.killed = 0; S.pokes = 0; this.comeBack(); const n = G.save.runs || 0; if (n > 1) S.greet = BACK[(n - 2) % BACK.length].map(x => x.replace('{n}', n + '.0')); });
    on('runEnd', e => { const r = S.round; if (!e.won) setTimeout(() => { if (r !== S.round) return; S.gone = S.gone === 2 ? 2 : 0; const w = G.save.lastWinnerName || G.emp?.def?.name, who = w ? nm(w) : ''; this.say(G, 'traitor', 'Hello' + (who ? ', ' + who : '') + '!', 'It looks like this is your office now.', { time:6, p:6, anyState:true }); }, 2600); });
    el.addEventListener('mousedown', ev => { if (G.state === 'fight' && !G.paused) return; ev.stopPropagation(); this.poke(G); });
    G.helper = { say:(t, b, o) => this.say(G, 'ext', t, b, o || {}), S };
  },
  resetFight(G) { const S = this.S; S.f = { presses:[], lastPress:G.rt, used:[], whiffs:0, catches:0, winded:0, low:0, far:0, t:0, lastAtkT:-1 }; S.gap = 1.1; S.cds = {}; },
  newRound() { const S = this.S; S.round = (S.round || 0) + 1; if (S.cur?.id === 'traitor') { S.cur = null; S.bub.classList.remove('on'); } },      // whoever sat in your chair is not greeted in your next fight
  comeBack() { const S = this.S; if (S.gone === 2) return; S.gone = 0; S.leave = -1; S.cv.style.transform = ''; S.pose.str = .1; },

  // somebody who has beaten you twice: a real hint about how THEY play, never a word before
  hint(G, e) {
    const S = this.S, d = e?.def; if (!d) return; const n = Math.max(G.save.lostTo?.[d.id] || 0, G.save.deaths?.[d.id] || 0);
    if (S.greet) { const g = S.greet; S.greet = null; this.say(G, 'back', g[0], g[1], { time:3.6, p:4 }); return; }
    const h = d.hint || d.tell || d.counter || d.tip; if (n < 2 || !h) return;
    this.say(G, 'hint', `${nm(d.name)} has your number. ${n} times now.`, typeof h === 'string' ? h : h[n % h.length], { time:6, p:5 });       // before a joke about the last one
  },
  tip(G, id, o = {}) {
    const S = this.S, T = TIPS[id]; if (!T || S.gone || G.state !== 'fight' || G.save.settings?.helper === false) return;
    if ((S.cds[id] || -99) > S.t) return;
    const known = S.save.told[id] || 0; if (known > 7 && Math.random() < .6) return;              // it learns to shut up
    const l = T.l[known % T.l.length], f = x => x.replace('{n}', o.n ?? '').replace('{atk}', o.atk ?? '');
    if (this.say(G, id, f(l[0]), f(l[1]), { time:4.2, p:T.p })) { S.cds[id] = S.t + T.cd; S.save.told[id] = known + 1; }
  },
  say(G, id, t, b, o = {}) {
    const S = this.S; if (S.gone && !o.force) return false; if (S.leave >= 0 && !o.force) return false;
    const p = o.p ?? 2; if (S.cur && (S.cur.p > p || (S.cur.p === p && S.curT > 0))) return false; if (!S.cur && S.gap > 0 && p < 3) return false;
    S.cur = { id, p, task:o.task || null }; S.curT = o.time ?? 4; S.taskOk = 0;
    const I = G.input, k2 = I?.device === 'kbm' && I.bindings?.KeyK?.includes('heavy') ? ' or ' + I.glyphHTML('K', 28) : '';      // a trackpad has no right button one can hold
    const g = x => (x || '').replace('{orK}', k2).replace(TIPBUTTONS, (_, a) => G.input?.glyphHTML?.(a, 28) || `<b>${a}</b>`);
    S.bub.innerHTML = `<h4>${t}</h4>${b ? `<p>${g(b)}</p>` : ''}${o.task ? `<div class="task"><i></i><span>${o.task}</span></div>` : ''}`;
    S.bub.classList.remove('on'); void S.bub.offsetWidth; S.bub.classList.add('on');
    S.pose.talk = 1; S.pose.arm = 1; S.pose.brow = 1; S.pose.str = 1.16;
    try { G.sfx?.('helper_pop', { vol:.5 }); } catch {}
    G.bus.emit('helper', { id, text:t }); return true;
  },
  hush() { const S = this.S; S.cur = null; S.bub.classList.remove('on'); S.gap = 5.5; },
  poke(G) { const S = this.S; if (S.gone) return; const l = POKES[Math.min(S.pokes, POKES.length - 1)]; S.pokes++; S.cur = null; S.pose.sq = 1; S.pose.sad = S.pokes / 6; this.say(G, 'poke', l[0], l[1], { time:3, p:9 });
    if (S.pokes >= POKES.length) { S.save.quits++; G.saveNow?.(); S.quitT = 1.7; G.bus.emit('secret', { id:'helper_quit' }); } },
  // HALF HEALTH: it looks at you, says the line, and pulls itself out of the corner
  climbOut(G) {
    const S = this.S; if (S.gone || !S.el) return; S.cur = null; this.say(G, 'half', 'It looks like you need help.', '', { time:9, p:20, force:true, anyState:true }); S.leave = 0; S.el.classList.add('on'); G.bus.emit('helperLeaves', {});
  },
  auto(G) { const S = this.S; S.el.classList.add('on'); S.cv.style.opacity = 0; this.say(G, 'auto', 'Automatic reply', 'I am no longer in this corner.<br>I\'m the big one.', { time:4.5, p:9, force:true }); S.autoT = 5; },

  update(G, dt, raw) {
    const S = this.S; if (!S) return; const P = S.pose, F = S.f; raw = Math.min(raw || dt || .016, .05); S.t += raw;
    const fight = G.state === 'fight', over = G.state === 'over', scene = G.state === 'scene';
    if (fight && G.boss?.phase === 2 && !S.gone && S.leave < 0) { S.gone = 1; S.cur = null; S.bub.classList.remove('on'); }      // in the second form it is the boss, also when practice starts there
    const show = (fight || over || (scene && S.leave >= 0)) && S.gone !== 2 && (!S.gone || S.autoT > 0) && G.q?.hud !== '0' && !G.photo?.active && G.save.settings?.helper !== false;
    const z = Math.min(innerWidth / 1920, innerHeight / 1080); if (z !== S.z) { S.z = z; S.el.style.transform = `scale(${z})`; }       // as large as the rest of the display
    if (show !== S.show) { S.show = show; S.el.classList.toggle('on', show); }
    const tk = show && !!S.cur; if (tk !== S.tk) { S.tk = tk; document.documentElement.classList.toggle('helpertalks', tk); }       // the slips in the same corner wait for it
    const click = !!(G.paused || over); if (click !== S.click) { S.click = click; S.el.classList.toggle('click', click); }
    if (S.autoT > 0 && (S.autoT -= raw) <= 0) { this.hush(); S.cv.style.opacity = ''; S.gone = 1; }
    if (S.quitT > 0 && (S.quitT -= raw) <= 0) { S.gone = 2; this.hush(); S.el.classList.remove('on'); S.show = false; }
    if (!show) return;
    if (!G.paused) {
      // talking, ticking off, falling silent
      if (S.cur) {
        const L = S.cur.lesson;
        if (L && !S.taskOk && L.done(S.s)) { S.taskOk = 1; S.save.done[L.id] = 1; G.saveNow?.(); S.bub.querySelector('.task')?.classList.add('ok'); S.curT = 1.1; P.jump = 1; try { G.sfx?.('helper_ok', { vol:.45 }); } catch {} }
        if ((S.curT -= raw) <= 0) { if (L && !S.taskOk) { S.save.tries ??= {}; if ((S.save.tries[L.id] = (S.save.tries[L.id] || 0) + 1) >= 3) S.save.done[L.id] = 2; } this.hush(); if (L) S.gap = S.taskOk ? 1.2 : 6; }
      } else S.gap -= raw;
      if (fight && !S.gone && S.leave < 0) {
        F.t += raw; const e = G.emp, b = G.boss; S.s.syn = b?.synergy || 0;
        // a lesson that you did before it was taught needs no teaching
        for (const L of LESSONS) if (!S.save.done[L.id] && L.done(S.s) && S.cur?.lesson !== L) S.save.done[L.id] = 1;
        if (!S.cur && S.gap <= 0 && !G.practice?.quiet) { const L = LESSONS.find(l => !S.save.done[l.id] && (!l.when || l.when(S.s))); if (L && this.say(G, 'lesson_' + L.id, L.t, L.b, { time:L.id === 'light' ? 12 : 8, p:2, task:L.task })) S.cur.lesson = L; }
        if (Math.abs(G.input?.move?.x || 0) + Math.abs(G.input?.move?.y || 0) > .2) F.lastPress = G.rt;
        if (G.rt - F.lastPress > 7 && !G.bot) { F.lastPress = G.rt; this.tip(G, 'idle'); }
        if (e && b) { const d = Math.hypot(e.pos.x - b.pos.x, e.pos.z - b.pos.z); F.far = d > 11 ? F.far + raw : 0; if (F.far > 9) { F.far = 0; this.tip(G, 'far'); } }
      }
    }
    // leaving: stretches, looks straight at you, whips up and out of the corner
    let ox = 0, oy = 0, big = 1, rot = 0;
    if (S.leave >= 0) {
      S.leave += raw; const k = S.leave; P.brow = 1; P.arm = 0;
      if (k > .95) S.bub.classList.remove('on');
      if (k > .8) { const j = ease(clamp((k - .8) / .28, 0, 1)); P.str = lerp(1, .52, j); }
      if (k > 1.08) { const j = clamp((k - 1.08) / .55, 0, 1), jj = j * j; P.str = lerp(.52, 1.02, Math.min(1, j * 3)); ox = jj * innerWidth * .42 / S.z; oy = -Math.sin(j * Math.PI * .62) * innerHeight * .62 / S.z; big = 1 + jj * 4.6; P.lean = 0; rot = j * 1.4;      // the sheet he is drawn on turns, not he on it: stretched and leaning he was cut off by its edge
        S.cv.style.opacity = j > .82 ? (1 - j) / .18 : 1; }
      if (k > 1.66) { S.gone = 1; S.leave = -1; S.cur = null; S.cv.style.opacity = ''; S.cv.style.transform = ''; S.el.classList.remove('on'); S.show = false; P.lean = 0; P.str = .1; return; }
      S.cv.style.transform = `translate(${ox}px,${oy}px) scale(${big}) rotate(${rot * 160}deg)`;
    }
    // the body: every spring settles by itself, so that everything above just kicks it
    const k = 1 - Math.exp(-raw * 9);
    if (S.leave < 0) { P.str = lerp(P.str, over ? 1.02 : 1, k); P.lean = lerp(P.lean, Math.sin(S.t * .9) * .05 + (S.cur ? .1 : 0) + (over ? .12 : 0), k * .6); }
    P.arm = lerp(P.arm, S.cur ? .75 + Math.sin(S.t * 7) * .2 * P.talk : .04 + Math.max(0, Math.sin(S.t * .37)) ** 24 * .5, k); P.brow = lerp(P.brow, S.cur ? .5 : 0, k * .25); P.sq *= Math.exp(-raw * 6); P.jump *= Math.exp(-raw * 3.4); P.talk = S.cur ? Math.max(.25, P.talk - raw * .4) : 0;
    P.sad = lerp(P.sad, over ? 0 : clamp((S.killed - 2) / 7, 0, .7), k * .08);
    if ((P.nextBlink -= raw) < 0) { P.nextBlink = 1.6 + Math.random() * 3.6; P.blink = 1; } P.blink = Math.max(0, P.blink - raw * 7);
    // the eyes follow whoever you're fighting; when it talks, they look at you
    let ex = 0, ey = 0;
    if (G.emp && G.camera && !S.cur && S.leave < 0) { const v = this.v ??= new G.THREE.Vector3(); v.set(G.emp.pos.x, 1.2, G.emp.pos.z).project(G.camera); const sx = (v.x * .5 + .5) * innerWidth - 70, sy = innerHeight - 100 - (-v.y * .5 + .5) * innerHeight, l = Math.hypot(sx, sy) || 1; ex = clamp(sx / l * Math.min(1, l / 260), -1, 1); ey = -clamp(sy / l * Math.min(1, l / 260), -1, 1); }
    P.px = lerp(P.px, ex, k); P.py = lerp(P.py, ey, k);
    S.drawT -= raw; if (S.drawT <= 0) { S.drawT = 1 / 40; this.draw(S); }
  },

  draw(S) {
    const { c, dpr, pose:P } = S, t = S.t; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    const jy = Math.abs(Math.sin(t * 9)) * P.jump * 13, sy = P.str * (1 - P.sq * .16) * (1 + Math.sin(t * 2.1) * .012), sx = 1 / Math.sqrt(clamp(sy, .3, 2)), S0 = 47, bx = W / 2 + 4, by = H - 12;
    // the ground shadow
    c.fillStyle = 'rgba(0,0,0,.38)'; c.beginPath(); c.ellipse(bx + 2, by + 3, 27 * sx * (1 - jy / 40), 5, 0, 0, TAU); c.fill();
    // one wire: up, over, down, under, up, over, down (0 = foot, 1 = crown); the first free end is its arm
    const pts = S.pts ??= wire(), lean = P.lean + P.sad * .1, map = (x, y, out) => { const h = clamp(y, 0, 2.4), b = lean * h * h * .34 + Math.sin(t * 3 + h * 2) * .008; out[0] = bx + (x * sx + b) * S0; out[1] = by - jy - h * sy * S0 * (1 - P.sad * .07); return out; };
    const o = S.o ??= [0, 0], line = (w, col, dx, dy) => { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); for (let i = 0; i < pts.length; i++) { let [x, y, a] = pts[i]; if (a > 0) { const r = a * a * P.arm * 1.3, px = -.43, py = 1.32, X = x - px, Y = y - py; x = px + X * Math.cos(r) + Y * Math.sin(r); y = py - X * Math.sin(r) + Y * Math.cos(r); } map(x, y, o); i ? c.lineTo(o[0] + dx, o[1] + dy) : c.moveTo(o[0] + dx, o[1] + dy); } c.stroke(); };
    c.lineCap = c.lineJoin = 'round';
    line(10.5, 'rgba(8,9,14,.9)', 0, 0); line(8, '#59616f', 0, 0); const g = c.createLinearGradient(0, H * .1, 0, H); g.addColorStop(0, '#f4f7ff'); g.addColorStop(.3, '#9aa6b8'); g.addColorStop(.48, '#e8eefa'); g.addColorStop(.62, '#6d7889'); g.addColorStop(1, '#c3cddd');
    line(5.6, g, -.7, -.5); line(1.5, 'rgba(255,255,255,.92)', -1.8, -1.4);
    // tie
    map(.02, .98, o); const tx = o[0], ty = o[1], sw = Math.sin(t * 2.3) * 2 + P.lean * 10;
    c.fillStyle = '#7c1f35'; c.strokeStyle = 'rgba(8,9,14,.9)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(tx - 5, ty - 5); c.lineTo(tx + 5, ty - 5); c.lineTo(tx + 3, ty + 3); c.lineTo(tx + 7 + sw, ty + 24); c.lineTo(tx + sw, ty + 32); c.lineTo(tx - 7 + sw, ty + 24); c.lineTo(tx - 3, ty + 3); c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = '#d9a441'; c.lineWidth = 1.7; c.beginPath(); c.moveTo(tx - 4 + sw * .35, ty + 14); c.lineTo(tx + 4 + sw * .35, ty + 9); c.moveTo(tx - 5.5 + sw * .7, ty + 22); c.lineTo(tx + 5.5 + sw * .7, ty + 16); c.stroke();
    // eyes, glasses, brows
    map(0, 1.72, o); const fx = o[0], fy = o[1], bl = P.blink > .5 ? (1 - P.blink) * 2 : 1 - P.blink * 2 * (P.blink > .5 ? 0 : 1), open = clamp(Math.min(1, Math.abs(P.blink - .5) * 2 + (P.blink <= 0 ? 1 : 0)), .06, 1) * (1 - P.sad * .25);
    for (const s of [-1, 1]) {
      const x = fx + s * 15.5, y = fy; c.save(); c.beginPath(); rr(c, x - 13.5, y - 11.5, 27, 23, 6); c.fillStyle = '#f7f9ff'; c.fill(); c.clip();
      c.fillStyle = '#11131a'; c.beginPath(); c.ellipse(x + P.px * 6.4 - s * 1.2, y + P.py * 5, 5, 5.6 * open, 0, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x + P.px * 6.4 - s * 1.2 - 1.8, y + P.py * 5 - 2, 1.6 * open, 0, TAU); c.fill();
      if (open < .95) { c.fillStyle = '#aab4c4'; c.fillRect(x - 14, y - 12, 28, 24 * (1 - open) * .98); }
      c.fillStyle = 'rgba(150,200,255,.2)'; c.beginPath(); c.moveTo(x - 13, y + 8); c.lineTo(x + 2, y - 12); c.lineTo(x + 8, y - 12); c.lineTo(x - 8, y + 12); c.fill(); c.restore();
      c.lineWidth = 3; c.strokeStyle = '#2a1d12'; c.beginPath(); rr(c, x - 13.5, y - 11.5, 27, 23, 6); c.stroke(); c.lineWidth = 1; c.strokeStyle = '#a87b45'; c.beginPath(); rr(c, x - 14, y - 12, 28, 24, 6.5); c.stroke();
      const up = 5 + P.brow * 6 - P.sad * 1, tilt = s * (P.sad * 5 - P.brow * 1.5); c.lineWidth = 4; c.strokeStyle = '#1a1410'; c.beginPath(); c.moveTo(x - 8, y - 12 - up + (s < 0 ? tilt * -1 : -tilt * -1) * .6); c.quadraticCurveTo(x, y - 15.5 - up, x + 8, y - 12 - up - (s < 0 ? tilt * -1 : -tilt * -1) * .6); c.stroke();
    }
    c.lineWidth = 3; c.strokeStyle = '#2a1d12'; c.beginPath(); c.moveTo(fx - 2.4, fy - 2); c.quadraticCurveTo(fx, fy - 4.5, fx + 2.4, fy - 2); c.stroke();
  },
};
function rr(c, x, y, w, h, r) { c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function wire() {
  const p = [], seg = (x0, y0, x1, y1, n, arm) => { for (let i = 0; i <= n; i++) { const k = i / n; p.push([lerp(x0, x1, k), lerp(y0, y1, k), arm ? 1 - k : 0]); } }, arc = (cx, cy, r, a0, a1, n) => { for (let i = 1; i <= n; i++) { const a = lerp(a0, a1, i / n); p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, 0]); } };
  seg(-.43, .5, -.43, 1.32, 10, true); seg(-.43, 1.36, -.43, 2.02, 4); arc(0, 2.02, .43, Math.PI, 0, 14); seg(.43, 2, .43, .42, 8); arc(.07, .42, .36, 0, -Math.PI, 14); seg(-.29, .44, -.29, 1.2, 5); arc(-.03, 1.2, .26, Math.PI, 0, 12); seg(.23, 1.18, .23, .66, 4);
  return p;
}
