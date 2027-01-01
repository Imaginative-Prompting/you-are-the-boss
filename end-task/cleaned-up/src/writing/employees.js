// Everything written about ONE person (s92). Read by banter.js, tiles/roster (status), office-empties (left), cards (bio).
// status = the little status text under the name · ooo = the automatic reply once they've gone dark · left = what stays on their desk
// after = what THAT colleague types when this one goes dark · ceo = what they say in the next run when this one had beaten you
const w = (who, text) => ({ who, text });
export const PEOPLE = {
  intern: {
    first: 'Kevin', bio: 'Day three. Has four coffees and no login.', status: 'does anyone know where I sit',
    ooo: 'Hi! I am out of the office. I never found it.', left: 'Four coffees. The one for Brenda is still warm.',
    after: [w('sales', 'who was that'), w('rhonda', 'moving "onboard Kevin" to Done'), w('helpdesk', 'his login just came through'), w('hr', 'He was technically still on probation.'),
      w('marketing', 'we should name a room after him. a small one'), w('accountant', 'Three days. He still owes us for the lanyard.'), w('copyroom', 'He put the paper in the right way round. Once.'),
      w('legal', 'He signed the waiver. Then he asked what a waiver was.'), w('sysadmin', 'deleting kevin. oh. he was never in the system'), w('remote', 'was that the intern? for me he is still walking in'), w('assistant', 'He brought me a coffee. It was the right one.')],
    ceo: [w('assistant', 'Kevin was a good CEO. He asked where things go.'), w('sales', 'bring back kevin'), w('helpdesk', 'kevin was ceo for one evening and knew everyones name'), w('accountant', 'Best quarter we ever had. It lasted forty minutes.')],
  },
  sales: {
    first: 'Bradley', bio: 'Closes everything. Including doors, on people.', status: 'In a call. In two calls.',
    ooo: 'I am out of the office but NOT out of options. Call my cell.', left: 'A bell, a golf ball, and an expense report for both.',
    after: [w('rhonda', 'he still owes me a forecast'), w('helpdesk', 'his phone is still ringing'), w('hr', 'That closes eleven complaints.'), w('marketing', 'he sold things we dont make. i will miss that'),
      w('accountant', 'His last expense report is just the word "yes".'), w('copyroom', 'He printed his own face. In color. Nine times.'), w('legal', 'Somebody has to tell his clients there is no roof terrace.'),
      w('sysadmin', 'his password was password. he told people'), w('remote', 'he sold a bug of mine as a feature. twice'), w('assistant', 'I have cancelled his lunch. And his lunch. And his lunch.')],
    ceo: [w('accountant', 'Bradley sold the company twice. We are still giving one back.'), w('legal', 'Under Bradley we were two companies. I miss the quiet one.'), w('marketing', 'the bell. he rang the bell all night')],
  },
  rhonda: {
    first: 'Rhonda', bio: 'Will circle back. Is circling back. Is behind you.', status: 'Be right back',
    ooo: 'I am out of the office. I will circle back.', left: 'A timeline. It ends today. She was exactly on time.',
    after: [w('helpdesk', 'she scheduled her emails. they keep coming'), w('hr', 'Her exit interview had an agenda.'), w('marketing', 'who is going to ask me for things now'), w('accountant', 'She finished on budget. First project ever.'),
      w('copyroom', 'I printed her timeline once. It is in the hallway. It is the hallway.'), w('legal', 'She always put me in copy. I never found out of what.'), w('sysadmin', 'her calendar is still inviting me to things'),
      w('remote', 'i have a meeting with her in five. do i still go'), w('assistant', 'She was the only one who ever answered an invitation.')],
    ceo: [w('helpdesk', 'rhonda was ceo for a day. we had nineteen meetings about it'), w('copyroom', 'I still have her org chart. It is a circle.'), w('sysadmin', 'she circled back. we said she would')],
  },
  helpdesk: {
    first: 'Dale', bio: 'Tier one support. There is no tier two.', status: 'On hold',
    ooo: 'Your message has been received. It has not been read.', left: 'A headset. It is still playing the hold music.',
    after: [w('hr', 'He never took a day off. I have that here as a complaint.'), w('marketing', 'so who do i call about my mouse'), w('accountant', 'He expensed forty metres of phone cord. Now I see why.'),
      w('copyroom', 'He told me to restart the copier. It worked. I never told him.'), w('legal', 'His calls were recorded for training. We never trained anybody.'), w('sysadmin', 'dale was tier one. i am tier two. there is no tier three'),
      w('remote', 'has anyone tried restarting him'), w('assistant', 'He always said "please hold" so nicely.')],
    ceo: [w('sysadmin', 'dale turned the company off and on again. honestly it helped'), w('hr', 'Under Dale we all had a ticket number. I was four.'), w('remote', 'best ceo we had. never picked up')],
  },
  hr: {
    first: 'Pam', bio: 'Has read the handbook. Is holding the handbook.', status: 'My door is open! (by appointment)',
    ooo: 'I am out of the office. Please be kind to each other. This is mandatory.', left: 'A scented candle. It is against the fire policy. She wrote the fire policy.',
    after: [w('marketing', 'so who do we report this to'), w('accountant', 'She sent the email about the emails.'), w('copyroom', 'I printed that handbook. Four hundred pages. She laminated the angry ones.'), w('legal', 'The handbook did not cover this. I told her it would come up.'),
      w('sysadmin', 'i can finally unsubscribe from the wellness newsletter'), w('remote', 'is the training cancelled? i was at 94 percent'), w('assistant', 'She did her own paperwork this morning. By the book.')],
    ceo: [w('marketing', 'when pam was ceo we all had to say one nice thing. still stuck on bradley'), w('legal', 'Pam gave him a written warning after he was gone. I respected that.')],
  },
  marketing: {
    first: 'Skip', bio: 'Vice President of saying it louder.', status: 'Crushing it (sponsored)',
    ooo: 'I am OUT of office and INTO what is next.', left: 'A mood board. The mood is over.',
    after: [w('accountant', 'Forty percent of the budget just went dark.'), w('copyroom', 'He wanted the posters bigger. There is no bigger.'), w('legal', 'He never once used the word "guaranteed" correctly.'),
      w('sysadmin', 'he had a tab playing music. for three years. it just stopped'), w('remote', 'it says i can skip him in 5 seconds'), w('assistant', 'He renamed the meeting rooms. I renamed them back.')],
    ceo: [w('legal', 'Skip changed our name for one day. I still get mail for it.'), w('accountant', 'Skip spent the entire budget on announcing the budget.')],
  },
  accountant: {
    first: 'Tally', bio: 'Counts your swings. Rounds nothing.', status: 'Do not disturb. Counting.',
    ooo: 'I am out of the office. It balances.', left: 'A receipt for everything he broke. It reaches the door.',
    after: [w('copyroom', 'She counted my staples once. There were nine too many. She let me keep them.'), w('legal', 'She had a parachute in her contract. I thought it was a metaphor.'), w('sysadmin', 'she read the whole license agreement. for the price'),
      w('remote', 'so who pays my internet now. the bill is from 1997'), w('assistant', 'She rounded up exactly once. For the intern.')],
    ceo: [w('copyroom', 'Under Tally we had one pen. We took turns. It was fine.'), w('sysadmin', 'tally charged us for the air. itemized')],
  },
  copyroom: {
    first: 'Collette', bio: 'Fourteen years in a room without a window. Lifts.', status: 'Do not touch tray two',
    ooo: 'Automatic reply: Automatic reply: Automatic reply:', left: 'Her resignation. And a copy. And a copy.',
    after: [w('legal', 'Who has the original?'), w('sysadmin', 'the printer says ready. it has never said ready'), w('remote', 'she once faxed me a sandwich. it arrived'), w('assistant', 'She never asked what she was copying. I was grateful.')],
    ceo: [w('sysadmin', 'when collette was ceo there were nine of her'), w('legal', 'Collette was the first CEO whose memos came with a second page.')],
  },
  legal: {
    first: 'Justine', bio: 'Has never lost a case, an argument or an umbrella.', status: 'This status is confidential',
    ooo: 'This is not a reply.', left: 'An umbrella. It was never used for rain.',
    after: [w('sysadmin', 'can we say things now'), w('remote', 'does the nda still count? asking for a robot'), w('assistant', 'She told him to apologize once. He asked if that was cheaper.')],
    ceo: [w('assistant', 'Justine had us all sign something. I was the only one who corrected a comma.'), w('remote', 'by reading this i agreed to justine')],
  },
  sysadmin: {
    first: 'Cora', bio: 'Knows every password. Is disappointed by every password.', status: 'I can see your status',
    ooo: 'Everything will keep running for about nine days.', left: 'A yellow note with all the passwords. It was on the monitor the whole time.',
    after: [w('remote', 'my robot is asking me for an administrator'), w('assistant', 'She knew everything about everyone. She only ever used it to fix the printer.')],
    ceo: [w('remote', 'when cora was ceo nothing broke. it was eerie'), w('assistant', 'I did say thank you. It took nineteen years, but I did.')],
  },
  remote: {
    first: 'Desmond', bio: 'Working from home since before there was a home page.', status: 'Reconnecting',
    ooo: 'Sorry, you go. No, you go. Sorry.', left: 'A robot. It is still looking for the elevator.',
    after: [w('assistant', 'He joined this meeting in 1997. I never had the heart to end it.')],
    ceo: [w('assistant', 'Desmond was a fine CEO. On about half of the screens.'), w('sysadmin', 'desmond is still ceo for some people. depends on the connection')],
  },
  assistant: {
    first: 'Constance', bio: 'He signs. She decides what.', status: 'He will see you now',
    ooo: 'I have already answered this.', left: 'His calendar. Today only says: be nice.',
    after: [], ceo: [w('sysadmin', 'constance was ceo. nobody noticed a difference'), w('accountant', 'Under Constance every meeting ended on time. We did not know what to do with ourselves.')],
  },
  nightguard: { first: 'Doug', bio: 'Forty years. Never invited to a call.', status: '', ooo: '', left: 'A badge. It says DOUG. It has said that for forty years.', after: [],
    ceo: [w('assistant', 'Somebody locked up last night. Very neatly.'), w('any', 'who is doug'), w('any', 'someone mopped my desk. it looks great')] },
  attorney: { first: 'Counsel', bio: 'Objects.', status: 'Objection', ooo: 'I object to this reply.', left: 'One half of a stapler.', after: [w('legal', 'Good. I do the objecting here.'), w('assistant', 'He billed us for coming in.')], ceo: [w('accountant', 'He invoiced us for his own coronation.')] },
  // ---- the rare ones
  consultant: { first: 'The consultant', bio: 'Will tell you what time it is. On your watch.', status: 'Billable', ooo: 'This reply has been invoiced.', left: 'An invoice. It has a cover page. The cover page is invoiced too.', after: [w('accountant', 'We paid them to leave. We also paid them to arrive.'), w('any', 'what did they actually do'), w('any', 'there was a slide about that')], ceo: [w('accountant', 'The consultant recommended a consultant.')] },
  quiet: { first: '', bio: 'Does exactly what is in the contract.', status: 'Here', ooo: 'no', left: 'Nothing. That was the point.', after: [w('hr', 'Honestly? Very healthy boundaries.'), w('any', 'he hit someone who was just sitting there')], ceo: [w('any', 'the last ceo did nothing. best one so far')] },
  kevin_again: { first: 'Kevin', bio: 'Tenth first day. Level one. No healing. Coffee anyway.', status: 'I know where I sit now', ooo: 'Hi! I am out of the office. See you Monday.', left: 'Ten welcome balloons. He kept the string.',
    after: [w('helpdesk', 'his login works now. he never used it'), w('assistant', 'He knew every step you make. He wrote them on his cup.'), w('any', 'he did NOT roll. did you see that. he did not roll'), w('hr', 'He is still on probation. Technically. Ten times.')],
    ceo: [w('any', 'kevin. KEVIN'), w('assistant', 'I told you all to be nice to the intern.')] },
  replacement: { first: 'It', bio: 'Trained on all of you. Sorry about that.', status: 'Always available', ooo: 'Yes. All of them were automatic.', left: 'A confident summary of what just happened. It is wrong.', after: [w('any', 'it had my job for four minutes'), w('sysadmin', 'it wrote its own goodbye card. in our style'), w('copyroom', 'Now THAT was a copy.')], ceo: [w('any', 'the machine was ceo. it apologized a lot and kept going')] },
  speedrun: { first: '', bio: 'Any percent. No meetings.', status: '0:00.00', ooo: 'skipped', left: 'A stopwatch. It is still running.', after: [w('any', 'was somebody here'), w('remote', 'that one was too fast for my connection')], ceo: [w('any', 'last ceo resigned before he sat down. new record')] },
  invader: { first: '', bio: 'Does not work here.', status: 'Joined from another company', ooo: 'good game', left: 'A visitor badge. Signed in at 1:58. Signed out by you.', after: [w('hr', 'Who let him in?'), w('assistant', 'He signed the visitor book. Beautiful handwriting.')], ceo: [w('any', 'we were run by a guest for a day'), w('legal', 'I checked. That is not illegal.')] },
  board: { first: 'The board', bio: 'Has decided. Will inform you what.', status: 'In session', ooo: 'The board will reply at the next board meeting.', left: 'Minutes. They say nothing happened.', after: [w('legal', 'He just laid off the board. I need to sit down.'), w('any', 'can he DO that')], ceo: [w('any', 'the board voted. it was the chair or us')] },
};

// how it happened. 'any' = whoever is left, typed the way people type
export const BY_ATTACK = {
  deskplow: ['killed by furniture. hr has a form for that', 'hit by a hot desk', 'seven years of approvals. all at once'],
  discgolf: ['the third one skips. it always skips', 'killed by a compact disc. in this decade'],
  cupholder: ['it was NOT a cup holder', 'we all put a cup in it once'],
  anykey: ['he found the any key', 'which key was it. any of them'],
  extinguish: ['we all knew the third word', 'that is not what the extinguisher is for'],
  startmenu: ['well that is one way to begin', 'he began the menu ON somebody'],
  screensaver: ['beaten by a screensaver', 'it only does that when nobody touches the mouse'],
  starfield: ['this is why i move the mouse every five minutes', 'away for five minutes and look at it'],
  zip: ['compressed. to forty percent', 'and now nobody knows the password'],
  none: ['killed by a blank page. every writer knows', 'this page was left blank on purpose'],
  solitaire: ['killed by a card game. at work', 'gone the way we all spent our afternoons', 'and then the cards do the bouncing thing'],
  minesweeper: ['nobody ever explained the numbers to us', 'should have put a flag on it', 'was it a 1? it was a 1'],
  pipes: ['beaten by a screensaver', 'i used to watch those pipes for hours. they were saving their strength'],
  progressbar: ['it said two minutes', '99% is the worst place to be', 'he waited. HE WAITED and then he did it'],
  update: ['should have clicked remind me later', 'updated in the middle of work. relatable'],
  popups: ['they clicked OK. never click OK', 'nobody reads those anyway'],
  cdrom: ['killed by a compact disc. in this decade', 'please insert disc two'],
  chairjump: ['he has practiced that jump since the nineties', 'did he just jump over his own chair', 'why is that the thing he is good at'],
  spreadsheet: ['row 14. never forget', 'merged. the cells got merged', 'finally someone used a pivot table'],
  ctrlaltdel: ['all three. he pressed ALL THREE', 'that is how i start my day too'],
  keyboard: ['strongly worded email', 'he types with his whole arm'],
  mouseflail: ['a mouse with a CABLE', 'retro'],
  embrace: ['first he hugs you. then he owns you', 'we all know the third word'],
  hourglass: ['got the little hourglass', 'i lost years to that thing too'],
  launchparty: ['he danced. somebody lost and he DANCED', 'he dances like the quarterly numbers'],
  tidalmemo: ['drowned in a memo. like the rest of us', 'he SURFED it'],
  helpballoon: ['there was a No button. it was very small', 'never answer the balloon'],
  attach: ['see attached', 'he got attached. they always warn you about attachments'],
  restore: ['restored to an earlier version. of not being here'],
  notresponding: ['not responding. same', 'have you tried waiting'],
  fatal: ['well it did say fatal', 'the screen was blue for a reason'],
  defrag: ['sorted by size', 'the whole floor is so tidy now'],
  recyclebin: ['right click. restore. RIGHT CLICK. RESTORE', 'did he just empty it'],
  select_delete: ['selected', 'he could have pressed undo. he did not press undo'],
  circleback: ['now even the paperclip is circling back', 'rhonda would have been proud'],
  linkedlist: ['next. next. next. finish', 'they were all connected. of course they were'],
  wordart: ['killed by a font', 'it was the rainbow one too', 'centered, though'],
  shutdown: ['it is now safe to turn off your colleague', 'did anyone save'],
  rubberband: ['the good rubber bands. from the good drawer', 'that is a workplace injury'],
  paste: ['copied from himself. bold', 'control v. of course'],
  cursor: ['double clicked to death', 'it is just an arrow. it was JUST an arrow'],
  dialup: ['somebody picked up the phone', 'that SOUND', 'nineteen ninety six says hello'],
  minimize: ['minimized. down there next to the clock', 'can you maximize a person'],
  unbend: ['so that is what they look like unbent', 'we all did that to one in a meeting. it remembers'],
};
export const HOW = {
  healing: [w('hr', 'That was a legally protected break.'), w('any', 'mid sip'), w('any', 'the coffee. THE COFFEE'), w('accountant', 'That coffee was one dollar forty.'), w('any', 'never drink where he can see you')],
  exhausted: [w('any', 'no stamina left. same'), w('any', 'rolled until there was no roll left'), w('hr', 'We offered a yoga class. Nobody came.')],
  quick: [w('any', '{s} seconds. ive had longer elevator rides'), w('accountant', 'That was {s} seconds of work. I am rounding up.'), w('assistant', 'I had blocked half an hour.'), w('rhonda', 'we are ahead of schedule??'), w('any', 'ok i was still reading the invite')],
  flawless: [w('legal', 'No signs of a struggle. That is what worries me.'), w('any', 'did anybody even touch him'), w('any', 'his sweater is not even wrinkled'), w('remote', 'my picture froze and i missed nothing')],
  close: [w('any', 'one hit. it was ONE HIT'), w('any', 'SO close'), w('sysadmin', 'he is at {hp} percent. {hp}.'), w('assistant', 'He is holding his side. He only does that when it is bad.'), w('any', 'i already started the applause'), w('accountant', 'He has {hp} percent left. I do not round.')],
  long: [w('any', '{m} minutes. thats longer than my last review'), w('rhonda', 'we are over time'), w('any', 'can we take five. nobody? ok'), w('assistant', 'He has missed his four o\'clock.')],
};
// the player did something the call can't not mention
export const DID = {
  crash: [w('any', 'he parks like that too'), w('copyroom', 'That wall was fine this morning.'), w('hr', 'We have a course for that chair.'), w('any', 'indoor voice. indoor DRIVING'), w('assistant', 'He took the corner chair for a reason.')],
  idle: [w('assistant', 'He does this in reviews too. Wait for it.'), w('any', 'is he thinking or buffering'), w('any', 'nobody blink'), w('legal', 'He is using silence. Do not fill the silence.'), w('marketing', 'love the tension. cut to a product shot')],
  feint: [w('marketing', 'that was just a teaser'), w('any', 'he cancelled. like my vacation'), w('any', 'that was a trailer'), w('legal', 'He withdrew it. That still counts as intent.')],
  healhit: [w('hr', 'He is on BREAK, Will.'), w('any', 'you do NOT hit someone who is drinking'), w('any', 'that was still hot'), w('accountant', 'And there goes the mug. Eleven dollars.')],
  streak: [w('any', '{n} in a row. someone stop him'), w('rhonda', 'can we get that down to one item per meeting'), w('any', 'he is presenting all the slides at once'), w('hr', 'One at a time, please.')],
  mercy: [w('any', 'he let them finish the coffee. is he ok'), w('hr', 'That was almost kind, Will.'), w('assistant', 'He used to do that. Years ago.'), w('any', 'wait why is he being nice'), w('legal', 'Do not trust it.')],
  winded: [w('any', 'he is out of breath. from SITTING'), w('any', 'he has to breathe. he is just like us'), w('sysadmin', 'he is overheating. go'), w('assistant', 'There. Now. That is the gap.')],
};
// what he breaks gets added up. {n} = the real sum of everything that broke in this fight and the ones before
export const BILL = { 5000: 'That is ${n} so far.', 25000: 'We are at ${n}. It is not even lunch.', 60000: '${n}. That was the holiday party.', 120000: '${n}. That was the holiday.', 220000: '${n}. That was my entire bonus. For nine years.', 400000: '${n}. I have stopped using the small calculator.', 700000: '${n}. We could have just kept everybody.' };
// what everybody remembers from the last times: number of the run -> a short exchange
export const AGAIN = {
  2: [w('any', 'is it just me or did we have this meeting before'), w('any', 'it was an email then')],
  3: [w('any', 'third time he lays me off this week'), w('accountant', 'It is still cheaper than keeping you.')],
  4: [w('any', 'i did not even unpack this time')],
  5: [w('any', 'do we get severance every time'), w('accountant', 'No.')],
  6: [w('any', 'i have a box now. a good box. it lives in the car')],
  7: [w('any', 'can someone make this a recurring meeting'), w('rhonda', 'already did')],
  8: [w('any', 'he reads it better every time'), w('marketing', 'he found the pause. i told him about the pause')],
  9: [w('any', 'my landlord thinks this is my job'), w('any', 'it is, kind of')],
  10: [w('any', 'tenth layoff. is there cake'), w('assistant', 'There is cake. It says "Good luck". It is the same cake.')],
  12: [w('legal', 'At this point it is a tradition. Legally.')],
  15: [w('any', 'fifteen. i put it on my resume as project experience')],
  20: [w('any', 'twenty layoffs. i have been here longer unemployed than employed')],
  25: [w('assistant', 'That was the twenty-fifth time. He still reads it from paper.')],
  50: [w('any', 'fifty'), w('any', 'does he ever get tired of it'), w('any', 'do we')],
};
// Desmond's connection is about half a minute behind. {x} = what really happened back then
// {x} was CEO after the last run and is an employee again today
export const EXCEO = [['wasnt {x} the ceo yesterday', 'it was a lot of meetings'], ['hi {x}. how was it at the top', 'the chair squeaks'], ['{x} you were ceo for a whole day', 'i gave it back. it kept moving'], ['so {x} why did you stop being ceo', 'you all kept calling me will']];
export const LATE = {
  dead: ['wait. {x}??', 'oh no. {x}. NO', 'did {x} just go dark for you too', 'careful {x} he is about to. oh'],
  hit: ['ooh that one hurt. {x}. ouch', 'WATCH OUT. {X}', 'dodge the {x}. DODGE THE {X}'],
  half: ['why is it blue', 'is anybody else getting a paperclip'],
};
export default PEOPLE;
