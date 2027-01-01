// Dialogue is driven by the public fight events and the staff's shared reads.
// No controller state, AI internals or future attack information comes in here.
const welcome = [
  [6, 'Quick reminder. Attendance is mandatory.'],
  [1, 'Is this about the bonus?'],
  [5, 'No.'],
  [0, 'It’s my first all hands!'],
  [4, 'I would start recording.']
];
// Voss's recording starts at 0.24 s. Let the staff believe him until “PDF”.
const beats = [
  [1.2, -1, 'Recording started'],
  [3.15, 0, 'We’re safe!'],
  [5.18, 2, 'A PDF?'],
  [5.45, -2],
  [6.54, 7, 'All of us?']
];

// In roster order. Repeat calls alternate between individual remarks and
// specific warnings about the opening pattern the employee will use this time.
const entrance = [
  ['Do I put this on my timesheet?', 'Can I still put this on my résumé?', 'Does this count for credit?'],
  ['I only need three good swings.', 'I’m a little short of quota.', 'Let’s get him on the floor by five.'],
  ['I work in straight lines.', 'I’m going to need a bigger margin.', 'Pencil me in for a minute.'],
  ['I can still see your calendar.', 'I’ve closed all the other windows.', 'Is his chair on the office network?'],
  ['My notes will be admissible.', 'Leave the recording on.', 'I bill in six-minute increments.'],
  ['I found a very large expense.', 'That chair is fully depreciated.', 'Time to review his compensation.'],
  ['I’ll handle the exit interview.', 'This is a safe space. For now.', 'Please bring a witness.'],
  ['We built this place together.', 'My key still fits.', 'Sterling. You promised.']
];
const shifts = {
  rush:['I moved our meeting up.', 'Going in early.', 'I can squeeze this in now.'],
  bait:['I’ll let him swing first.', 'Let him think I’m coming in.', 'Going to pull back at the last minute.'],
  flank:['Taking the scenic route.', 'I’ll come in from the side.', 'I’ve found another angle.'],
  overtime:['Overtime. My favorite kind of unpaid.', 'I’ve got one last shift in me.', 'Double shift. Double trouble.']
};
const sendoff = [
  ['There goes our entire graduate program.', 'She was our succession plan.', 'Who signs her hours now?'],
  ['Return to office. To clear out your desk.', 'Dex just missed his last target.', 'Please stop forwarding his leads.'],
  ['Those were the only editable files.', 'Who has the original font?', 'No more revisions. She’d like that.'],
  ['Nobody log out. He had the passwords.', 'Now who do we call about the printer?', 'We’ve lost admin rights.'],
  ['So we’re free to say anything now?', 'Is the recording still privileged?', 'I’m deleting this chat.'],
  ['Who’s going to cancel the subscriptions?', 'Payroll just became a volunteer role.', 'That’s next month’s rent gone.'],
  ['I guess I’m HR now.', 'And then there were two.', 'I never did finish that survey.']
];
// The new host has just finished delivering their own announcement.
const succession = [
  'Is there a form for being in charge?',
  'That counts as a close.',
  'I’m changing the font on Monday.',
  'I’ve made myself an admin.',
  'No further questions.',
  'The numbers work now.',
  'My door is always open. Your badges won’t work.',
  'I kept your seat warm, Sterling.'
];
const ascent = [
  'He moved himself to the Cloud.',
  'The wings were under office supplies.',
  'Can everyone else see the wings?',
  'So that’s where all our printers went.',
  'That explains the ceiling height.',
  'We could have spent that on raises.',
  'Is this included in the free tier?',
  'Does he need six separate licenses?'
];

// Each move gets its own exchange, including the rarely seen held variants.
const moves = [
  ['That’s his idea of a generous package.', 'I would’ve taken cash.'],
  ['That counts as a structural change.', 'I think we just lost a floor.'],
  ['Please remove me from this thread.', 'I’m still on the mailing list.'],
  ['I thought ties were optional.', 'So that’s the return-to-office policy.'],
  ['Can he expense both trips?', 'He’s going in circles again.'],
  ['There’s the pension fund.', 'Is the money still in there?'],
  ['We’re going to need more shredders.', 'I opted out of paper notices.'],
  ['A very hands-on manager.', 'I was told we had a flat hierarchy.'],
  ['Mind the wings on the way out.', 'Was that a two-for-one split?'],
  ['The floor plan’s changed again.', 'Watch the second ring.'],
  ['I can see the audit trail from here.', 'That could have been a laser pointer.'],
  ['I didn’t consent to that.', 'I knew I should’ve read the terms.'],
  ['He does love a circular argument.', 'It comes back to the middle.'],
  ['Surely one copy was enough.', 'Did he sign all three?'],
  ['Send me the deck. I’ll read it later.', 'Could you go back one slide?'],
  ['He’s pulling everyone into the office.', 'I miss remote work.']
];
const comments = {
  range: ['We’re outside his remit.', 'He’s struggling to reach his targets.', 'That was within budget, at least.'],
  roll: ['Wait for the swing. Then roll.', 'If he pauses, wait him out.', 'Good roll. Save one for the follow-up.'],
  block: ['That’s a good block. Watch for grabs.', 'That was a formal objection.'],
  healed: ['Taking a paid break. Bold.', 'That was the last of the coffee.', 'Put that on expenses.'],
  double: ['Was there a second attachment?', 'We said one at a time!', 'The follow-up is what gets you.'],
  receipts: ['I appear to have enabled read receipts.', 'Did we have to acknowledge both?'],
  boss: ['He felt that one.', 'That’s coming out of his bonus.', 'Can we get that in the minutes?', 'Excellent feedback.'],
  combo: ['Keep going. He’s wide open.', 'I’d like to endorse that feedback.', 'Now watch the counteroffer.'],
  reversed: ['Disregard my last message.', 'I stand corrected.', 'He knew we’d expect that.', 'So much for my forecast.'],
  'ROLL CAUGHT': ['That roll was a little early.', 'He waited for the roll to finish.', 'Watch for the delay.'],
  'GUARD BROKEN': ['Right. Grabs go through a guard.', 'A grab goes straight through.'],
  'HEAL DENIED': ['Break denied.', 'He made you spill the only coffee.', 'Maybe take your break off-site.'],
  'OVERCOMMITTED': ['You only had time for one.', 'Leave yourself time to roll.', 'I’d cut the last swing.'],
  'COUNTER HIT': ['He got there first.', 'That windup needs a trim.', 'Try the short version.'],
  'INTERCEPTED': ['He saw you coming.', 'Try the side entrance.', 'A straight line might be a mistake.'],
  'EXHAUSTED': ['Save some stamina to roll!', 'You’re running on fumes.', 'You need a breather.'],
  clock: ['It’s five. Are we on overtime?', 'It’s five. Who’s locking up?', 'Are we billing for this?']
};

const incidents = {
  glass: 'That pane was leased.',
  moraleCrash: 'The morale survey is in.',
  lift: 'Taking the stairs. Be there in three weeks.',
  desks: 'So that’s what he meant by hot desking.',
  trees: 'Those were our carbon offsets.',
  chandelier: 'The chandelier was a rental.',
  dismissAll: 'That button is for cookies.',
  paperTrail: 'I see you’ve reviewed our feedback.',
  contractor: 'Facilities has been outsourced.',
  softDelete: 'Can IT restore that?'
};

// One place to choose what earns the player's attention. A read outranks a
// quip. If the read changes while someone is typing, drop the stale advice.
export function directChat(ctx, call, view) {
  const s = ctx.state;
  call.lastPosts = [];
  const used = new Set(), heard = new Set(), reported = new Set();
  const desks = new Set(), trees = new Set();
  const idle = 0, remark = 1, beat = 2, incident = 3, tactic = 4, reversal = 5;
  let roster, mode, pending, lastRead, informant, seq, intro, count, varied;
  let hits, rolls, streak, crossed, left, quit, once, age;

  function hide() {
    call.react = null;
    view.hide();
  }
  function post(index, text, tactical = false) {
    if (!text || !roster[index]) return;
    heard.add(text);
    call.lastPosts[index] = text;
    call.react = {index,text,tactical,age:0};
    age = 0;
    view.post(index,text,tactical);
    ctx.emit('chat', {speaker:index,text,tactical});
  }
  function spectator() {
    const first = Math.min(roster.length - 1, s.index + 1);
    const n = roster.length - first;
    let who = first + (s.run + seq++ + s.index) % n;
    if (n > 1 && who === call.react?.index) who = first + (who - first + 1) % n;
    return who;
  }
  function offer(key, text, priority, speaker, delay = .26) {
    if (!text || used.has(key) || (pending && pending.priority >= priority)) return;
    pending = {key,text,speaker:speaker ?? spectator(),priority,delay};
  }
  function respond(key, lines = comments[key], priority = idle, speaker) {
    if (s.mode !== 'fight' || !lines || used.has(key) || pending?.priority >= priority) return;
    if (s.index === roster.length - 1 && priority < incident) return;
    for (let i = 0; i < lines.length; i++) {
      const text = lines[(s.run + s.index + seq + i) % lines.length];
      if (!heard.has(text)) {
        offer(key,text,priority,speaker);
        return;
      }
    }
  }
  function report(key) {
    if (reported.has(key) || s.mode !== 'fight') return;
    reported.add(key);
    offer(key,incidents[key],incident);
  }
  function onHit({target,move,punish,lethal}) {
    if (lethal || s.mode !== 'fight') return;
    if (target === 'boss') {
      if (++streak === 3) respond('combo');
      else if (streak === 1) respond('boss');
      return;
    }
    if (target !== 'enemy') return;
    streak = 0;
    hits++;
    if (s.read?.reversed) respond('reversed', comments.reversed, reversal, informant);
    if (punish === 'HEAL DENIED' || punish === 'GUARD BROKEN') respond(punish,comments[punish],beat);
    if (hits > 1 && move?.id === 2) respond('receipts',comments.receipts,beat);
    if (crossed) respond('double',comments.double,remark);
    if (varied) respond(punish,comments[punish],remark);
    respond('move' + move?.id, moves[move?.id], remark);
    respond(punish);
  }
  const off = [
    ctx.on('attack', () => { hits = 0; crossed = false; varied = (++once % 2 === 0); }),
    ctx.on('miss', ({target,reason}) => {
      if (target !== 'enemy') return;
      if (reason === 'roll') {
        crossed = true;
        if (++rolls === 2) respond('roll', comments.roll, remark);
      } else if (reason === 'block') respond('block',comments.block,remark);
      else if (reason === 'range' && !hits) respond('range');
    }),
    ctx.on('hit',onHit),
    ctx.on('healed', () => respond('healed', comments.healed, beat)),
    ctx.on('dismissAll', () => report('dismissAll')),
    ctx.on('liftDamage', e => { if (e.both) report('lift'); }),
    ctx.on('glass', e => { if (e.phase === 1 && e.severity === 2) report('glass'); }),
    ctx.on('chandelier', () => report('chandelier')),
    ctx.on('moraleCrash', () => report('moraleCrash')),
    ctx.on('deskHit', e => { if (!e.transform && desks.add(e.index).size === 3) report('desks'); }),
    ctx.on('pineHit', e => { if (trees.add(e.tree).size === 4) report('trees'); }),
    ctx.on('contractor', () => report('contractor')),
    ctx.on('softDelete', () => report('softDelete')),
    ctx.on('paperTrail', () => report('paperTrail'))
  ];

  function newCall() {
    roster = s.roster;
    mode = pending = null;
    intro = seq = 0;
    age = Infinity;
    reported.clear();
    heard.clear();
    call.lastPosts.length = 0;
    hide();
    view.reset();
    if (s.mode === 'menu') return;
    view.notice('Meeting started');
    for (const [id,text] of welcome) {
      call.lastPosts[id] = text;
      view.post(id,text,false,true);
    }
    if (s.mode !== 'intro' && s.mode !== 'menu') view.notice('Recording started');
  }
  function duel() {
    count = hits = rolls = streak = 0;
    once = s.index + s.run;
    lastRead = informant = null;
    left = crossed = false;
    used.clear();
    desks.clear();
    trees.clear();
  }
  function disconnect() {
    if (left || s.practice) return;
    left = true;
    view.notice(roster[s.index].name + ' left the meeting');
  }
  function transition(next) {
    const previous = mode;
    mode = next;
    pending = null;
    view.typing('');
    if (mode === 'enter') {
      if (previous === 'victory' && !left && !s.practice && s.index > 0) {
        view.notice(roster[s.index - 1].name + ' left the meeting');
      }
      duel();
      const variant = roster[s.index].variant?.id;
      const opening = shifts[variant];
      const choices = opening && (variant === 'overtime' || s.run % 2 === 0) ?
        opening : entrance[s.index];
      const i = variant === 'overtime' && !s.index ? 0 : (s.run - 1) % choices.length;
      offer('entrance',heard.has(choices[i]) ? entrance[s.index][i] : choices[i],beat,s.index);
    } else if (mode === 'transform') {
      age = Infinity;
      hide();
    } else if (mode === 'fight' && s.phase === 2 && previous !== 'enter') {
      const text = s.index === roster.length - 1 ? 'I remember signing off on this.' :
        ascent[(s.run + s.index) % ascent.length];
      offer('phase',text,beat);
    } else if (mode === 'victory') {
      if (!s.practice && s.index < roster.length - 1) {
        const lines = sendoff[s.index];
        offer('sendoff', lines[(s.run - 1) % lines.length], beat);
      }
    } else if (mode === 'win') {
      disconnect();
      view.notice('Recording stopped');
    } else if (mode === 'defeat') {
      quit = false;
      view.notice(roster[s.index].name + ' is now the organizer');
    }
  }
  function introBeat() {
    const line = beats[intro];
    if (!line) return;
    const [at,index,text] = line;
    if (s.modeTime >= at) {
      intro++;
      if (index === -2) view.upload();
      else if (index < 0) view.notice(text);
      else post(index,text);
      view.typing('');
    } else if (index >= 0 && s.modeTime > at - .6) view.typing(roster[index].name);
  }
  function observe() {
    const read = s.read?.line;
    if (pending?.priority === tactic && pending.text !== read) pending = null;
    if (read && read !== lastRead && count < 2 && pending?.priority !== tactic) {
      offer('read' + count,read,tactic,undefined,.16);
    }
    if (call.time >= 60 && call.time < 64 && s.index < roster.length - 1) {
      respond('clock',comments.clock,remark,6);
    }
  }
  function update(dt) {
    if (s.paused || s.mode === 'pause') return;
    if (s.roster !== roster || (s.mode === 'intro' && mode !== 'intro')) {
      newCall();
      duel();
    }
    if (s.mode !== mode) transition(s.mode);
    if (!call.visible) return;
    age += dt;
    if (call.react) {
      call.react.age = age;
      const stale = call.react.tactical && call.react.text !== s.read?.line;
      if (age > (stale ? 1.75 : call.react.tactical ? 4 : 2.95)) hide();
    }
    if (mode === 'intro') return introBeat();
    if (mode === 'victory' && s.modeTime >= 1.92) disconnect();
    if (mode === 'defeat' || mode === 'win') {
      view.attachment();
      if (mode === 'defeat' && !quit && s.modeTime > 3.9) {
        post(s.index,succession[s.index]);
        quit = true;
      }
      return;
    }
    if (mode === 'enter' || mode === 'fight') observe();
    if (!pending) return;
    const {key,priority,speaker,text} = pending;
    pending.delay -= dt;
    // Ordinary observations expire. A strategic warning can wait for the
    // preceding line to be read, and only fires while it remains accurate.
    if (pending.delay < -1.35 && priority < beat) { pending = null; return; }
    const cooldown = priority >= beat ? 1.75 : priority === remark ? 3.7 : 4.25;
    if (pending.delay > 0 || age < cooldown) return;
    if (priority === tactic) { lastRead = text; informant = speaker; count++; }
    used.add(key);
    post(speaker,text,priority === tactic);
    pending = null;
  }
  return {update, dispose() { for (const remove of off) remove?.(); }};
}
