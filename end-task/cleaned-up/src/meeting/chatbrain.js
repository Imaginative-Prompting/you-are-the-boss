// What the call does with the chat besides talking (s77): floating reactions, live polls that end with WHY somebody went down,
// screenshots of your best and worst moments, attachments, quoting the boss back at himself, and the CEO's honest drafts.
// (plain lines: src/systems/banter.js + src/writing/* · what they learned: src/meeting/learn.js)
const pick = a => a[Math.floor(Math.random() * a.length)];
const bag = a => { let q = []; return () => { if (!q.length) q = a.slice().sort(() => Math.random() - .5); return q.pop(); }; };
// 'honest~sent': he types the first half, deletes it, sends the second
const MEMO = [
  'Honestly {n} was better than me~{n} has decided to pursue other opportunities.',
  'I feel awful about this~Please join me in thanking {n}. Keep it brief.',
  'Who was {n}~{n} was like family. We are restructuring the family.',
  'I will miss {n}~{n}’s calendar is now free. Please don’t all book it at once.',
  'That one really hurt~We are excited about what this means for {n}’s parking space.',
  'Sorry sorry sorry~Going forward, {n} will not be going forward.',
  'I should have raised their salary~{n} leaves behind a strong pipeline and one yoghurt.',
  'Is it too late to say sorry~Reminder: {n}’s laptop is company property. Please bring me both halves.',
  'My arms are so tired~Great energy from {n} today. Unfortunately the role has been consolidated.',
  'I am running out of people~We are now a very lean organisation. Thank you, {n}.',
  'What have I done~{n} asked for feedback. Feedback has been given.',
  'Please don’t send the next one~Productivity per employee has never been higher.',
  'It’s so quiet~All hands is now one pair of hands.',
];
const DRAFTS = ['Does anybody want to stay~', 'Can somebody turn on the lights please~', 'Is the coffee machine still working~', 'I peaked in 95~', 'How do I mute myself~', 'What does {n} do here again~', 'Did somebody take my stapler~', 'Remind me to be nicer~'];
const CLIP_HIT = ['new team photo just dropped', 'new profile picture for {n}', 'this goes in the onboarding deck', '{n}’s last known location', 'for the insurance', 'exhibit A', 'can someone make this an emoji', 'sending this to Facilities', 'print this in colour', '{n}, open to work', 'that’s going in the newsletter', 'this is the thumbnail'];
const CLIP_OW = ['he’s receiving feedback', 'the 360 review is going well', 'look at his FACE', 'finally, a performance review', 'setting this as my wallpaper', 'someone frame this', 'quarterly results are in', 'upward feedback'];
const QUOTE = ['noted.', 'can we get that in writing', 'he says this every quarter', 'is this in the FAQ', 'bold words from a man on wheels', '+1 to the opposite', 'who approved this text', 'putting this on my next desk', 'what does this mean for pizza Friday', 'I have that on a mug', 'legal is typing', 'this could have been a silence', 'saving this for my memoir', 'he read that off his hand'];
const FILES = [['severance_FAQ_DRAFT_do_not_send.docx', 'oops. ignore that'], ['who_took_my_lunch_evidence.zip', 'since we’re all leaving anyway'], ['org_chart_v{k}.pptx', 'updated. much easier to read now'], ['exit_interview_FINAL_final2.docx', 'question 4 is just “why”'], ['org_chart_v{k}_FINAL.pptx', 'it’s nearly one box'], ['boss_fight_retro_action_items.xlsx', 'action item 1: don’t get hit'], ['parking_spots_now_available.pdf', 'dibs on 14'], ['team_building_budget_unspent.xlsx', 'so that’s where it went'], ['goodbye_cake_quote.pdf', 'they want to know how many candles']];
export function createChatBrain(G) {
  const B = G.bus, chat = G.chat; if (!chat) return null; const S = {}; let t = 0, poll = null, tPoll = -99, tClip = -99, tQuote = -20, tFile = 40, tReact = 0, kills = 0, lastHeal = -9, lastExh = -9, lastEmpAtk = -9, clipping = false, idle = 0, draftT = 25;
  const memo = bag(MEMO.slice(0, 10)), bags = { hit: bag(CLIP_HIT), ow: bag(CLIP_OW), quote: bag(QUOTE), file: bag(FILES), draft: bag(DRAFTS) };
  const name = e => { const p = chat.person(e?.def?.id || e?.id || 'emp'); return (p.name || 'they').replace(/^the /i, 'the ').split(' ').slice(0, /^the /i.test(p.name) ? 3 : 1).join(' '); };
  const Up = s => s[0].toUpperCase() + s.slice(1);
  const fill = s => s.replace(/\{n\}/g, S.n || 'they').replace(/\{k\}/g, 11 + kills), crowd = () => chat.alive(), some = () => pick(crowd());
  const react = (emo, n) => { const c = crowd(); if (!c.length) return; const k = Math.min(n, Math.ceil(c.length * .8)); for (let i = 0; i < k; i++) chat.react(pick(c), Array.isArray(emo) ? pick(emo) : emo, 1); };
  // --- polls: everybody bets, the bars follow the fight, and it closes with the real reason
  const CAUSE = { roll: 'Rolled too early', greed: 'One hit too many', drink: 'Drank at the wrong time', tired: 'Ran out of stamina', stand: 'Stood there to look at it' };
  function cause(d) { const e = d?.emp || G.emp, why = String(d?.reason?.code || d?.reason || '').toLowerCase(); if (/heal|drink|flask/.test(why) || t - lastHeal < 1.6) return 'drink'; if (/stam|exhaust|tired/.test(why) || t - lastExh < 2.4 || (e && e.stamina != null && e.stamina < 6)) return 'tired'; if (/early|roll|dodge/.test(why)) return 'roll'; if (/greed|attack|recover/.test(why) || t - lastEmpAtk < 1) return 'greed'; return 'stand'; }
  let why = 'stand';
  function startPoll() { const c = crowd(); if (c.length < 2 || t - tPoll < 45) return; tPoll = t; const k = Object.keys(CAUSE).sort(() => Math.random() - .5).slice(0, 2), opt = [...k.map(x => ({ id: x, t: CAUSE[x], v: 1 + Math.floor(Math.random() * 3) })), { id: 'win', t: S.n + ' wins', v: 2 }]; poll = { q: 1, options: opt, done: false }; poll.m = chat(pick(c), 'What gets ' + S.n + '?', { poll, delay: .5 }); }
  function stepPoll() { if (!poll || poll.done) return; const e = G.emp, b = G.boss; if (!e || !b) return; const n = crowd().length + 1, hope = Math.max(.05, Math.min(.95, .5 + .5 * ((e.hp / (e.maxHp || e.hpMax || 100)) - (b.hp / (b.maxHp || b.hpMax || 1000))))); poll.options[2].v = Math.round(hope * n * 2); poll.options[0].v = Math.max(1, Math.round((1 - hope) * n * (why === poll.options[0].id ? 1.6 : .9))); poll.options[1].v = Math.max(0, Math.round((1 - hope) * n * (why === poll.options[1].id ? 1.6 : .7))); chat.redraw(); }
  function endPoll(won) { if (!poll || poll.done) return; const p = poll; p.done = true; poll = null; let o = p.options.find(x => x.id === (won ? 'win' : why)); if (!o) { o = p.options[p.options[0].v > p.options[1].v ? 1 : 0]; o.id = why; o.t = CAUSE[why]; } o.win = true; o.v = Math.max(...p.options.map(x => x.v)) + 3; chat.redraw(); }
  // --- pictures of the fight: a few small frames of the live camera, read back without stalling
  async function clip(kind) { // the live camera keeps a ring of its last pictures: take six of them a moment after the blow, read them back asynchronously
    const R = G.renderer, L = G.livecam, ring = L?.ring; if (clipping || !crowd().length || t - tClip < 24 || !ring?.length || !R?.readRenderTargetPixelsAsync) return; tClip = t; clipping = true; const who = some(), text = fill(bags[kind]()), frames = [];
    try {
      await new Promise(r => setTimeout(r, 420)); if (L.mode === 'replay') await new Promise(r => setTimeout(r, 900));
      const n = ring.length, step = Math.max(1, Math.min(3, Math.floor(n / 9))), w = ring[0].width, h = ring[0].height, jobs = [];
      for (let f = 6; f >= 0; f--) { const i = (L.head - f * step + n * 9) % n; if (L.stamps && L.stamps[i] < 0) continue; const buf = new Uint8Array(w * h * 4); jobs.push(R.readRenderTargetPixelsAsync(ring[i], 0, 0, w, h, buf).then(() => buf)); }
      const big = document.createElement('canvas'); big.width = w; big.height = h; const x = big.getContext('2d'), im = x.createImageData(w, h), d32 = new Uint32Array(im.data.buffer);
      for (const j of jobs) { const buf = await j, s32 = new Uint32Array(buf.buffer); for (let y = 0; y < h; y++) d32.set(s32.subarray((h - 1 - y) * w, (h - y) * w), y * w); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255; x.putImageData(im, 0, 0); const s = document.createElement('canvas'); s.width = 384; s.height = 216; const q = s.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(big, 0, 0, 384, 216); frames.push(s); await new Promise(r => setTimeout(r, 30)); }
    } catch (e) { console.warn('[chat clip]', e.message); }
    clipping = false; if (frames.length > 1) { frames.push(frames[frames.length - 1], frames[frames.length - 1]); chat(who, text, { kind: 'clip', frames, react: kind === 'hit' ? { laugh: 3, skull: 1 } : { heart: 3, laugh: 2, hundred: 1 } }); }
  }
  chat.clip = clip;
  // --- the fight
  B.on('run', () => { chat.clear(); kills = 0; poll = null; tPoll = t - 60; tFile = t + 35; chat('system', 'Will Portcullis started the meeting', { now: true }); chat('system', 'Recording has started. Smile', { now: true }); });
  B.on('empEnter', d => { S.n = name(d.emp); why = 'stand'; chat.left.delete(d.emp?.def?.id); const id = d.emp?.def?.id; for (const p of (chat.M?.people || [])) if (p.status === 'left') chat.left.add(p.id); chat('system', Up(S.n) + ' put their status to “Do not disturb”', { now: true }); react(['clap', 'fire', 'like', 'party'], 5); if ((d.index ?? 0) % 2 === 0 || Math.random() < .4) chat.later(4, startPoll); });
  B.on('heal', () => { lastHeal = t; if (Math.random() < .5) react(['coffee', 'eyes', 'sweat'], 3); }); B.on('exhausted', () => { lastExh = t; react('sweat', 2); }); B.on('empMove', () => { lastEmpAtk = t; });
  B.on('hit', d => { why = cause(d); const big = (d.dmg || 0) >= 30; react(d.killed ? ['skull', 'sad', 'wow'] : ['wow', 'sad', 'skull', 'sweat'], big ? 5 : 2); if (big && G.state === 'fight') clip('hit'); });
  B.on('dodge', d => { if (d.perfect && t - tReact > 1.2) { tReact = t; react(['clap', 'fire', 'hundred'], 3); } });
  B.on('bossHurt', d => { if (t - tReact < .5) return; tReact = t; const big = d.crit || (d.dmg || 0) > 30; react(['heart', 'laugh', 'clap', 'like'], big ? 6 : 2); if (big) { chat.burst(['laugh', 'heart', 'clap'], 10); if (Math.random() < .6) clip('ow'); } });
  B.on('stagger', () => { chat.burst(['laugh', 'clap', 'popcorn'], 14); clip('ow'); }); B.on('crash', d => { if ((d.speed || 0) > 5) react('laugh', 3); });
  B.on('empDead', d => { S.n = name(d.emp); const id = d.emp?.def?.id; endPoll(false); if (G.practice) return; kills++; const left = crowd().length; for (let i = 0; i < Math.min(12, left); i++) chat.later(.2 + i * .16, () => react('fkey', 1)); if (left) chat.burst(['fkey', 'salute', 'box'], Math.min(22, 5 + left * 1.5)); chat.leave(id); chat.later(1, () => chat('system', 'Will Portcullis removed ' + S.n + ' from the chat', { now: true, icon: 'leave' })); chat.later(2.2, () => chat('boss', G.boss?.phase === 2 && left > 0 ? 'It looks like ' + S.n + ' is leaving the company. Would you like help carrying the box?' : fill(left === 0 ? 'I won~I won. Please react to this message.' : left < 3 ? MEMO[10 + Math.min(2, 2 - left)] : memo()), { react: left > 2 ? pick([{ down: Math.min(6, left) }, { fkey: Math.min(5, left) }, { mad: 2, down: 3 }]) : null })); });
  const AGAIN = bag(['not the paperclip', 'it’s back', 'ALT F4. ALT F4', 'everybody close your laptops', 'it can see what I’m typing', 'oh good, it’s helping again', 'I had that as a screensaver once', 'do NOT click yes', 'who keeps reinstalling it', 'at least this one listens']); let nHalf = 0;
  B.on('half', () => { chat.burst(['wow', 'skull', 'clip', 'wow'], 26); for (const [k, s] of nHalf++ ? [[AGAIN(), .3], [AGAIN(), 1.5]] : [['WHAT IS THAT', .2], ['is that the paperclip', .9], ['it looks like you’re trying to scream', 1.6], ['who left the beta features on', 2.2], ['I closed that thing EVERY DAY for nine years', 2.8]]) { const w = some(); if (w) chat(w, k, { delay: s, react: s > .8 && s < 1 ? { wow: 5 } : null }); } });
  B.on('goalposts', () => { const w = some(); if (w) chat(w, 'did he just MOVE the word SAFE', { react: { wow: 4, mad: 2 } }); }); B.on('safe', () => { const w = some(); if (w) chat(w, 'finally somebody who reads the whole sentence', { react: 'clap' }); });
  // second form: the assistant is in the chat now, and it wants to help with everything anybody types
  const HELP = [[/dead|die|skull|kill|rip/i, 'It looks like you’re writing an obituary. Would you like a template?'], [/\?/, 'It looks like you’re asking a question. I have closed it for you.'], [/run|roll|dodge/i, 'It looks like you’re trying to leave. Would you like help staying?'], [/no|not|don’t|stop/i, 'It looks like you’re saying no. Did you mean “yes”?'], [/he|his|him/i, 'It looks like you’re talking about me. Hello!'], [/./, 'It looks like you’re typing. Would you like help with that?'], [/./, 'It looks like you’re writing a resignation letter. I have already sent it.'], [/./, 'Tip: people who don’t work here type 100% less.']]; let tHelp = 0, nHelp = 0;
  B.on('chatPosted', d => { if (G.boss?.phase !== 2 || G.state !== 'fight' || d.kind !== 'msg' || d.who === 'boss' || d.who === 'paperclypse' || d.who === 'system' || t - tHelp < 13) return; tHelp = t; const h = nHelp++ % 2 ? HELP[5 + (nHelp >> 1) % 3] : HELP.find(h => h[0].test(d.text)); chat.later(.9, () => chat('paperclypse', h[1], { now: true, quote: { who: d.who, text: d.text }, react: { down: 3, mad: 1 } })); });
  B.on('tea', d => { const w = some(), x = { chime: 'four o’clock. watch this', served: 'is Constance serving him TEA', drunk: 'he DRANK it', refused: 'he let it go cold. unforgivable', broken: 'not the good china' }[d.state]; if (w && x) chat(w, x, { react: d.state === 'served' ? { coffee: 4 } : 'wow' }); });
  B.on('bossStatus', d => chat('system', d.status === 'away' ? 'Will Portcullis is away' : 'Will Portcullis is available', { now: true }));
  B.on('phase', () => react('clip', 4)); B.on('recycled', () => { react(['wow', 'skull'], 6); const w = some(); if (w) chat(w, 'did he just drag ' + S.n + ' into the bin', { react: { wow: 3 } }); });
  B.on('say', d => { if (d.who !== 'boss' || !d.text || d.text.length < 14 || t - tQuote < 32 || G.state !== 'fight' || Math.random() > .4) return; tQuote = t; const w = some(); if (w) chat(w, bags.quote(), { quote: { who: 'boss', text: d.text }, delay: 1.2, react: 'laugh' }); });
  B.on('bossDead', d => { endPoll(true); chat.burst(['party', 'heart', 'fire', 'clap', 'party'], 40, { spread: 2 }); const n = name(d.emp); chat('system', Up(n) + ' is now the organizer', { now: true }); chat('system', 'Will Portcullis left the chat', { now: true, icon: 'leave', delay: 1.5 }); });
  // before the call starts (behind the title), during the announcement, and when there's nobody left
  const lobby = () => { if (chat.msgs.length || G.q?.fight) return; const c = crowd(), w = i => c[(i * 5 + 2) % Math.max(1, c.length)]; if (!c.length) return; [['does anybody know what this is about', 0], ['it says “quick chat, nothing bad”', .1], ['on a Friday :eyes:', .2], ['my badge stopped working this morning', 3], ['same', 5], ['same', 5.6], ['haha weird. same', 7]].forEach(([x, d], i) => chat.later(d, () => { if (G.state !== 'fight') chat(w(i), x, { now: true }); })); }; chat.later(.5, lobby);
  B.on('scene', d => { if (d.id !== 'intro' && d.id !== 'opening') return; [['good morning Will!', 1.5], ['wait', 7], ['what', 7.7], ['all of us??', 8.6], ['is this about the yoghurt', 10], ['“nothing bad”', 11.5], ['I’m coming up there', 13.5]].forEach(([x, s], i) => { const c = crowd(); if (c.length) chat(c[(i * 5 + 1) % c.length], x, { now: true, delay: s, ghost: true, react: i === 6 ? { like: 9, fire: 4 } : i === 1 ? { wow: 3 } : null }); }); chat.later(13.6, () => chat.burst(['mad', 'fire', 'hand', 'like'], 24)); });
  B.on('win', () => { [['Hello?', 3], ['Anyone?', 8], ['Great meeting everybody.', 14], ['Same time next week?', 21]].forEach(([x, s]) => chat.later(s, () => chat('boss', x, { human: true }))); });
  return {
    update(dt) {
      t += dt; if (G.state !== 'fight') return; if ((idle += dt) > 1.4) { idle = 0; stepPoll(); }
      if (t > tFile && crowd().length > 1) { tFile = t + 75 + Math.random() * 50; const [f, x] = bags.file(); chat(some(), fill(x), { file: fill(f), react: 'laugh' }); }
      if ((draftT -= dt) < 0) { draftT = 48 + Math.random() * 40; const d = fill(bags.draft()); chat.draft(d); }
    },
  };
}
