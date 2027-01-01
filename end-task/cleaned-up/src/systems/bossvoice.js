// THE BOSS'S VOICE (s89). Every line Will Portcullis / Paperclypse says is a recorded clip (src/data/bosslines.js: text -> file).
// 1. plays whatever anybody lets him say: G.say('boss', text, {voice:NAME}) / A.say(text): by name, or by the text itself.
// 2. decides himself when he opens his mouth: he answers what the player and the employee just DID (verdicts, heals, burnout, streaks,
//    habits, who came in, how empty the office is). Unheard lines first, across runs, never over himself, never over a scene.
// 3. moves his mouth (body.talk), and tells the others: G.bossVoice {talking, level, text, until}, bus 'bossSpeak' {text, dur, prio, tag}.
import { LINES, TAGS, NAMES, norm } from '../data/bosslines.js';

const DIR = 'assets/voice/boss/';
const BOSS = /^(boss|will|ceo|portcullis|clip|paperclypse|system|os|call)$/i;
// tag: [priority, chance, own cooldown s, silence needed since his last word s]
const RULE = {
  enter: [6, 1, 0, 0], retry: [6, 1, 0, 0], kill: [7, 1, 0, 0], start: [6, 1, 0, 0],
  v_healing: [5, .9, 5, .2], v_burnout: [5, .8, 6, .2], v_greedy: [5, .85, 7, .3], fooled: [5, .9, 5, .2], feint: [4, .7, 8, .4], v_cornered: [4, .8, 12, .6], v_running: [4, .75, 10, .6],
  v_newthing: [3, .6, 14, 1], v_late: [3, .7, 9, .6], v_chain: [5, .9, 9, .2], v_read: [3, .7, 11, .8], v_perfect: [2, .4, 14, 1.4], v_parried: [5, 1, 5, .1], v_spaced: [2, .35, 14, 1.6],
  reply: [3, .6, 11, .3], callout: [3, .45, 18, .6], baited: [5, .9, 8, .2],
  practice: [5, 1, 90, 0],
  heal: [4, .9, 6, .25], tired: [4, .9, 7, .25], bighit: [4, .7, 6, .5], hit: [2, .34, 6, 1.6], miss: [2, .3, 9, 1.8], missrow: [4, 1, 12, .5],
  hurt: [2, .42, 7, 1.2], hurtrow: [4, 1, 14, .4], low: [5, 1, 40, .3], stagger: [6, 1, 6, 0], taunt: [5, 1, 1, 0],
  spam: [3, .8, 24, 1], idle: [2, 1, 16, 2.5], learned: [3, .6, 22, 1], break: [2, .3, 16, 1.6], glass: [3, .8, 20, .8], left3: [3, 1, 90, 1.5], left6: [3, 1, 40, 1.5], left9: [3, 1, 40, 1.5], alone: [3, 1, 60, 1.5],
};
const VERDICT = { rollcatch: 'fooled', baited: 'feint', healing: 'v_healing', burnout: 'v_burnout' };

const G0last = G => G.run?.list?.length > 2 && G.run.index === G.run.list.length - 1 && Math.random() < .5;

export default {
  id: 'bossvoice', order: 61,
  init(G) {
    this.G = G;
    const st = this.st = { h: null, prio: 0, end: -9, start: 0, line: null, last: {}, said: {}, missRow: 0, hurtRow: 0, hurtT: -9, atk: [], actT: 0, low: false, q: null, lastEmp: null, breakN: 0, enters: 0 };
    this.next = {};
    const heard = G.save ? (G.save.bossHeard ||= {}) : {};
    this.heard = heard;
    G.bossVoice = { talking: false, level: 0, text: '', until: 0, say: (tag, o) => this.react(tag, o), dur: (t, o) => this.find(t, o)?.d || 0, stop: f => this.stop(f), has: (t, o) => !!this.find(t, o) };
    if (G.headless && !G.simVoice) return;
    // a joke he made half a minute ago, or in the middle of another sentence, isn't said at all: no voice, no caption
    const say0 = G.say; G.say = (who, text, o) => { if (typeof who === 'string' && BOSS.test(who) && this.skipLine(text, o || {})) return null; return say0(who, text, o); };
    const on = (n, f) => G.bus.on(n, e => { try { f(e || {}); } catch (x) { if (!this._err) { this._err = 1; console.error('[bossvoice]', n, x); } } });

    on('say', e => {
      const who = typeof e.who === 'string' ? e.who : e.who && e.who === G.boss ? 'boss' : '';
      if (!BOSS.test(who) && !(e.voice && NAMES[e.voice]) || e.mute) return;
      const L = this.find(e.text, e); if (!L) { (G.bossVoice.missing ||= new Set()).add(e.text); return; }
      const scene = G.state === 'scene' || G.state === 'ending' || e.cine, cue = L.t.split(' ').length <= 2, own = e._own;
      if (own) return;
      // an attack may say its line every time it's used: a cue word always, a joke only now and then
      this.play(L, { prio: scene ? 9 : e.prio ?? (cue ? 5 : 3), call: /^(system|os|call|pa|hr)$/i.test(who) || /^(os|call|pa|hr)-/.test(L.f), scene, cue, vol: e.vol });
    });

    const react = (t, o) => this.react(t, o);
    on('verdict', e => { const t = VERDICT[e.kind] || 'v_' + e.kind; react(t); });
    on('hit', e => {
      st.missRow = 0; if ((e.dmg || 0) < 6 || e.killed) return;
      const big = e.dmg >= 34; setTimeout(() => react(big ? 'bighit' : 'hit'), 130); // the verdict speaks first, if there is one
    });
    on('miss', () => { if (++st.missRow >= 4) { st.missRow = 0; react('missrow'); } else react('miss'); });
    on('bossHurt', e => {
      if ((e.dmg || 0) < 2) return; const now = G.rt; st.hurtRow = now - st.hurtT < 1.5 ? st.hurtRow + 1 : 1; st.hurtT = now;
      const b = G.boss, k = b ? b.hp / b.maxHp : 1;
      if (b && !st.low && (b.phase === 2 || !b.canPhase2) && k < .22 && k > 0) { st.low = true; return react('low'); }
      if (st.hurtRow === 4) react('hurtrow'); else if (st.hurtRow < 3) react('hurt');
    });
    on('stagger', () => react('stagger'));
    on('taunt', () => react('taunt'));
    on('heal', () => react('heal'));
    on('exhausted', () => react('tired'));
    on('learn', e => { if ((e.level ?? 1) > .6) react('learned'); });
    on('break', e => { const n = String(e.prop?.id || e.prop?.kind || e.id || e.kind || ''); if (/glass|window|pane/i.test(n)) react('glass'); else if (++st.breakN % 3 === 1) react('break'); });
    on('attack', e => {
      const id = e.id || e.atk?.id; if (!id || ['kick', 'spin', 'taunt'].includes(id)) return;
      st.actT = G.rt; st.atk.push(id); if (st.atk.length > 4) st.atk.shift();
      if (st.atk.length === 4 && st.atk.every(a => a === id)) { st.atk.length = 0; react('spam'); }
    });
    on('empEnter', e => {
      st.low = false; st.missRow = st.hurtRow = 0; st.atk.length = 0; st.actT = G.rt + 6; st.enters++;
      const id = this.idOf(e.emp), again = st.lost && st.lost === id; st.lost = null;
      this.preload(id); this.pendEnter = { id, again, at: G.rt + .4 }; // an entrance scene may start in this very frame: wait for it
    });
    on('empDead', e => {
      const id = this.idOf(e.emp), P = G.boss?.phase === 2 ? 'p2' : 'p1';
      this.stop(.04); st.q = null; this.mood = null; if (e.left === 0 || e.emp?.peaceful) return; // the last one gets a scene of their own
      this.pendKill = { at: G.rt + .95, until: G.rt + 2.3, go: () => {
        if (!(TAGS[`${P}:kill:${id}`] && Math.random() < .8 && this.react('kill:' + id, { rule: 'kill', scene: true }))) this.react('kill', { scene: true });
        const n = e.left; if (n !== undefined && Math.random() < .6) this.mood = n <= 3 ? (Math.random() < .5 ? 'alone' : 'left9') : n <= 6 ? 'left6' : 'left3';
      } };
    });
    on('speak', e => { if (e.kind === 'taunt' && e.live) this.queue('reply', (e.dur || 1) + .2); });
    on('callout', () => react('callout'));
    on('baited', () => react('baited'));
    // moments that already have the perfect line somewhere else
    const line = (t, prio = 4) => { const L = this.find(t); if (L && G.state === 'fight' && !this.sceneOn && !(this.busy() && prio <= st.prio)) this.play(L, { prio, own: true }); }; G.bossVoice.line = line;
    on('salesCall', e => { if (G.boss?.phase === 2) return; line({ ring: 'Who is still on this call?', lost: "Let's take that offline.", won: 'Noted. Not appreciated.' }[e.stage], e.stage === 'lost' ? 6 : 4); });
    on('dizzy', () => { if (G.boss?.phase !== 2) line('Give me a second. Give me a second!', 5); });
    on('fight', () => { if (this.mood) this.queue(this.mood, 7); this.mood = null; }); // the emptier office, once the next fight is on
    on('practice', () => this.queue('practice', 2.2));
    // his last words, in his own voice, whatever he had turned into
    on('bossDead', () => { this.pendKill = this.pendEnter = null; this.stop(.05); const L = [1, 2, 3, 4].map(i => LINES[NAMES['boss_lose_boss_' + i]]).filter(Boolean).sort((a, b) => (this.heard[a.f] || 0) - (this.heard[b.f] || 0) + Math.random() - .5)[0]; if (L) { this.G.audio?.preload?.(DIR + L.f + '.mp3'); setTimeout(() => this.play(L, { prio: 8, scene: true, own: true, tag: 'last words' }), 450); } });
    on('runEnd', e => { st.lost = e.won ? null : typeof e.killer === 'string' ? e.killer : this.idOf(e.killer); st.q = null; });
    on('phase', () => { st.low = false; st.hurtRow = 0; this.preload(); });
    on('cine', e => { this.sceneOn = !!e.on; if (e.on) st.q = null; else { if (e.skipped) this.stop(.08); if (this.pendEnter) { if (st.sceneSaid && G.rt - st.sceneSaid < 5) this.pendEnter = null; else this.pendEnter.at = G.rt + .15; } } });
    on('sceneSkip', () => this.stop(.08));
    on('state', e => { if (e.to === 'title') this.stop(.2); if (e.to === 'fight') { st.actT = G.rt + 5; this.sceneOn = false; } });
    setTimeout(() => this.preload(), 2500);
  },

  skipLine(text, o) {
    const G = this.G, st = this.st; if (o.cine || o.force || this.sceneOn || G.state !== 'fight') return false;
    const L = this.find(text, o); if (!L || L.t.split(' ').length <= 2) return false;
    const now = G.rt, gap = this.heard[L.f] ? 16 : 7; // room to breathe: what answers the player goes first
    if (now - (st.said[L.f] ?? -99) < 24 || now - (st.joke ?? -99) < gap || this.busy() && (o.prio ?? 3) <= st.prio || G.speaking?.live && now < G.speaking.until - .1) return true;
    st.joke = now; return false;
  },
  idOf(e) { return e ? e.def?.id || e.id || (typeof e === 'string' ? e : null) : null; },
  busy() { return this.G.rt < this.st.end - .05; },
  greet(id, again) {
    const P = this.G.boss?.phase === 2 ? 'p2' : 'p1';
    if (P === 'p2' && !TAGS[`p2:enter:${id}`]) return this.react('start') || this.react('taunt');
    if (P === 'p1' && G0last(this.G) && this.react('last', { rule: 'enter' })) return;
    if (again && Math.random() < .75 && this.react('retry')) return;
    if (TAGS[`${P}:enter:${id}`] && Math.random() < .8 && this.react('enter:' + id, { rule: 'enter' })) return;
    this.react('enter');
  },
  quiet() { const q = this.G.speaking; return !(q && q.live && this.G.rt < q.until - .05); },
  queue(tag, sec) { this.st.q = { tag, at: this.G.rt + sec }; },

  // by name first, then by what is said, in the voice of the form he is in
  find(text, o = {}) {
    const vn = o && typeof o.voice === 'string' ? o.voice.replace(/^boss\//, '') : ''; if (vn && NAMES[vn] && LINES[NAMES[vn]]) return LINES[NAMES[vn]];
    const n = norm(text || ''); if (!n) return null; const p2 = this.G.boss?.phase === 2 || o && o.voice === 'clip';
    for (const f of p2 ? ['p2', 'p1', 'os', 'call'] : ['p1', 'p2', 'os', 'call']) if (LINES[f + '|' + n]) return LINES[f + '|' + n];
    return null;
  },

  // pick the least heard line of a tag; say nothing when it's not the moment
  react(tag, o = {}) {
    const G = this.G, st = this.st, R = RULE[o.rule || tag]; if (!R || G.headless && !G.simVoice) return false;
    if (this.sceneOn && !o.scene) return false; if (G.state !== 'fight' && !/^(enter|kill|retry|start)/.test(o.rule || tag)) return false;
    const now = G.rt, P = G.boss?.phase === 2 ? 'p2' : 'p1', L = TAGS[`${P}:${tag}`]; if (!L || !L.length) return false;
    if (now - (st.last[tag] ?? -99) < R[2]) return false;
    if (this.busy() ? R[0] <= st.prio : now - st.end < R[3]) return false;
    if (R[0] < 5 && G.speaking?.live && now < G.speaking.until - .1) return false; // they're talking: he can wait
    if (Math.random() > R[1]) return false;
    const key = `${P}:${tag}`, best = this.next[key] || this.prep(key); if (!best) return false;
    delete this.next[key]; st.last[tag] = now; this.play(best, { prio: R[0], tag, own: true }); setTimeout(() => this.prep(key), 1500); return true;
  },

  stop(f = .06) { const st = this.st; if (st.h) { try { st.h.stop(f); } catch (e) { /* gone */ } } st.h = null; st.end = -9; st.line = null; },

  play(L, o = {}) {
    const G = this.G, st = this.st, now = G.rt; if (this.busy()) { if (o.prio < st.prio || o.prio === st.prio && !o.cue && !o.scene) return; this.stop(.05); }
    const b = G.boss, p2 = L.f.startsWith('p2'), pos = () => { const q = b && b.pos; return q ? { x: q.x, y: p2 ? 3.6 : 2.6, z: q.z } : null; };
const left = G.run?.list ? 1 - (G.run.index || 0) / Math.max(1, G.run.list.length) : 1, k = b ? b.hp / b.maxHp : 1; // fewer people, more echo
    const opt = { bus: o.call ? 'call' : 'voice', vol: o.vol ?? (o.call ? .95 : 1), wet: (p2 ? .3 : .16) + (1 - left) * .22, rate: p2 && k < .22 && !o.scene ? .84 + k * .7 : 1, ...(o.call || o.scene ? {} : { pos }) }, url = DIR + L.f + '.mp3', g = this.glitch(L, o), dur = g ? g.d : L.d / opt.rate;
    try {
      if (g) { const hs = g.seg.map(([offset, d, delay]) => G.audio.play(url, { ...opt, offset, dur: d, delay })); st.h = { stop: f => hs.forEach(h => h.stop(f)) }; }
      else st.h = G.audio?.play?.(url, { ...opt, trim: false, dur: L.d + .5 }) || null; // the quiet end of a word belongs to it
      G.audio?.duck?.(o.prio >= 6 ? .55 : .3, dur);
      // the call is live: his big lines come back a moment later out of the wall screen
      if (o.prio >= 6 && !o.scene && !o.call && !g) { const h = st.h, e = G.audio.play(url, { bus: 'call', filter: 'laptop', vol: .2, delay: .31, trim: false, dur: L.d + .3, pos: { x: 0, y: 5, z: -13.5 } }); st.h = { stop: f => { h?.stop(f); e.stop(f); } }; }
    } catch (e) { st.h = null; }
    st.prio = o.prio || 0; st.start = now; st.end = now + dur; st.line = L; st.said[L.f] = now; this.heard[L.f] = (this.heard[L.f] || 0) + 1;
    if (o.scene) st.sceneSaid = now;
    const v = G.bossVoice; v.other = !!o.call; v.talking = !o.call; v.text = L.t; v.until = st.end; v.dur = dur; v.glitch = !!g;
    if (p2) b?.body?.say?.(L.d);
    G.bus.emit('bossSpeak', { text: L.t, dur, glitch: !!g, prio: o.prio, tag: o.tag, form: p2 ? 2 : 1 });
    if (o.own) G.bus.emit('say', { who: 'boss', text: L.t, dur, tag: o.tag, _own: true }); // captions, chat and the meeting hear him too
  },

  // only the NEXT line of every tag is decoded and waiting (all of them would be 140 MB of samples)
  prep(key) {
    const G = this.G, L = TAGS[key]; if (!L) return null; const now = G.rt, st = this.st;
    let best = null, bs = 1e9; for (const k of L) { const l = LINES[k]; if (!l) continue; const s = (this.heard[l.f] || 0) + Math.random() * .7 + (now - (st.said[l.f] ?? -999) < 90 ? 2 : 0); if (s < bs) { bs = s; best = l; } }
    if (best) { this.next[key] = best; try { G.audio?.preload?.(DIR + best.f + '.mp3'); } catch (e) { /* plays on demand */ } }
    return best;
  },
  preload(id) {
    const P = this.G.boss?.phase === 2 ? 'p2' : 'p1', l = Object.keys(TAGS).filter(t => t.startsWith(P + ':') && !this.next[t] && !/:atk:/.test(t) && (!/:(enter|kill):/.test(t) || id && t.endsWith(':' + id)));
    if (P === 'p1' && !this.cues) { this.cues = true; for (const n in NAMES) { const L = LINES[NAMES[n]]; if (L && L.f.startsWith('p1') && L.t.split(' ').length <= 2) l.push('=' + L.f); } }
    const step = () => { for (let i = 0; i < 5 && l.length; i++) { const k = l.shift(); if (k[0] === '=') this.G.audio?.preload?.(DIR + k.slice(1) + '.mp3'); else this.prep(k); } if (l.length) setTimeout(step, 160); }; step();
  },

  // he is crashing: the closer to half health, the more often a word hangs and repeats, until the blue screen explains it
  glitch(L, o) {
    const b = this.G.boss; if (!b || b.phase !== 1 || !b.canPhase2 || o.scene || o.cue || L.w.length < 2) return null;
    const k = Math.min(1, Math.max(0, (.84 - b.hp / b.maxHp) / .3)); if (Math.random() > k * .85) return null;
    const at = L.w.map((w, i) => i && w[1] - w[0] > .14 ? w[0] : 0).filter(Boolean).sort(() => Math.random() - .5).slice(0, k > .6 ? 2 : 1).sort((x, y) => x - y); if (!at.length) return null;
    const seg = []; let prev = 0, T = 0;
    for (const p of at) { const s = .065 + Math.random() * .05, n = 2 + Math.floor(Math.random() * (2 + k * 3)); seg.push([prev, p + s - prev, T]); T += p + s - prev; for (let i = 0; i < n; i++) { seg.push([p, s, T]); T += s; } prev = p; }
    seg.push([prev, L.d + .5 - prev, T]); T += L.d - prev; return { seg, d: T };
  },

  update(G) {
    const st = this.st, v = G.bossVoice, now = G.rt; if (G.headless && !G.simVoice || !v) return;
    const b = G.boss;
    if (st.line) {
      const t = now - st.start; let k = 0;
      for (let i = 0; i < st.line.w.length; i++) { const w = st.line.w[i]; if (t >= w[0] && t <= w[1]) { const p = (t - w[0]) / Math.max(.08, w[1] - w[0]), n = Math.max(1, Math.round((w[1] - w[0]) / .17)); k = .35 + .65 * Math.abs(Math.sin(p * Math.PI * n)); break; } }
      v.level += (k - v.level) * .5; if (!v.other) b?.body?.talk?.(v.level);
      if (now >= st.end) { st.line = null; v.talking = false; v.level = 0; b?.body?.talk?.(0); }
    }
    if (this.pendKill && now >= this.pendKill.at && (this.quiet() || now > this.pendKill.until)) { const p = this.pendKill; this.pendKill = null; p.go(); }
    if (this.pendEnter && !this.pendKill && !this.busy() && !this.sceneOn && now >= this.pendEnter.at && G.state !== 'scene' && this.quiet()) { const p = this.pendEnter; this.pendEnter = null; if (!this.busy()) this.greet(p.id, p.again); }
    if (st.q && now >= st.q.at && !this.busy()) { if (this.react(st.q.tag) || now > st.q.at + 6) st.q = null; }
    if (G.state === 'fight' && G.emp && !this.sceneOn && now - st.actT > 9) { st.actT = now; this.react('idle'); }
  },
};
