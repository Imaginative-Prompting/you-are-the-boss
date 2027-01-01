// All written words of END TASK that aren't tied to one employee (those: src/writing/employees.js, s92).
// pick('boss.kill', {name:'Kevin'}) -> {t:'text', v:'boss_kill_3' (voice file name), key, i}. Never repeats a line until the whole list was used, across runs.
// A list entry is 'text' or ['text', 'how it is said']. {name} {first} {atk} {n} {years} {title} are filled in from ctx.

export const LINES = {
  // ------------------------------------------------------------------ OPENING (spoken, in this order)
  'open': [
    ['Can everyone hear me? Good.', 'reading from paper, polite, flat, slightly nasal, in no hurry'],
    ["You're all laid off.", 'completely casual, like reading a lunch menu'],
    ['All of you. The whole company. Today is your last day.', 'helpful clarification, still reading from the paper'],
    ['Please clear the parking lot. I know your license plates by heart.', 'dry, proud of it'],
    ['If there are any questions... my door is always open.', 'folds the paper, wants to be done'],
    ["...It's an expression.", 'quiet, to himself, the elevator has just dinged'],
  ],
  // ------------------------------------------------------------------ BOSS, FORM ONE (spoken)
  'boss.start': [
    ['Do you have an appointment?', 'dry'], ["Let's keep this short.", 'dry, tired'], ['You have five minutes. I had you down for four.', 'dry'],
    ['Badge on the desk, please.', 'polite'], ['Come in. Leave the door.', 'calm'], ["Oh good. A walk-in.", 'flat'],
    ["Is this about the email?", 'mildly curious'], ["I don't think we've met. I've seen your license plate.", 'pleased with himself'],
  ],
  'boss.retry': [ // same employee who beat you last time comes in again, or you start over
    ['Where were we.', 'calm'], ["I've installed an update.", 'dry, confident'], ['I restarted. It helps.', 'dry'], ["Let's pretend that was the demo.", 'embarrassed, brisk'],
    ['Last time was a beta.', 'brisk'], ['Get out of my chair.', 'quiet, cold'],
  ],
  'boss.taunt': [
    ["I've jumped over chairs taller than you.", 'proud, deadpan'], ['My door is always open.', 'daring them'], ["Take your time. I'm not paying for it.", 'dry'],
    ['I know your license plate.', 'quiet threat'], ['Is that your whole presentation?', 'bored'], ['I have another one of these at three.', 'bored'],
    ["I've read books longer than your career.", 'smug'], ['Go on. Give me some feedback.', 'daring them'], ['Your trial period has expired.', 'cold'],
    ["That's the worst idea I've heard today. And I had today's idea.", 'dry'],
  ],
  'boss.kill': [
    ['That concludes your exit interview.', 'dry, brisk'], ['Next.', 'flat, bored'], ['Any questions?', 'brisk'], ['Keep the lanyard.', 'generous, dry'],
    ['You were a valued... what did you do here?', 'sincere, then puzzled'], ['Best of luck in your future endeavors.', 'reading voice, flat'],
    ["We'll keep your resume on file. Not here.", 'dry'], ['Send in the next one.', 'to an assistant who no longer exists'], ['Somebody water their plant.', 'flat'],
    ['And that desk is a hot desk now.', 'pleased'], ['Moved to trash.', 'flat, precise'], ['I thought that went well.', 'slightly out of breath'],
  ],
  'boss.hurt': [
    ['This is a new sweater.', 'offended'], ['Who approved that?', 'sharp'], ['Not the glasses.', 'real alarm'], ["That's not in your job description.", 'through his teeth'],
    ['HR! ...Oh. Right.', 'shouts HR, then remembers he fired HR'], ['Security! ...Hm.', 'shouts, then remembers he fired security'], ["That's going in your file.", 'through his teeth'],
    ['Ow. Noted.', 'dry'], ["I'd write you up, but there's nobody left to file it.", 'strained, dry'], ['Please put that in an email.', 'winded'],
  ],
  'boss.low': [ // below 60% in form one or losing badly
    ['Something is not responding.', 'confused, quiet'], ['Has anyone saved?', 'strained'], ['I should have done this over the phone.', 'out of breath'], ["That's... unscheduled.", 'winded'],
  ],
  'boss.whiff': [
    ['That was a draft.', 'quick excuse'], ['Known issue.', 'quick excuse'], ['It worked in the demo.', 'annoyed'], ['You moved.', 'accusing, flat'],
    ["We'll fix it in the next version.", 'brisk'], ['Ignore that one.', 'brisk'], ['That one was a beta.', 'brisk'], ["That's a feature.", 'insisting'],
  ],
  'boss.early': [ // a held, delayed swing caught somebody who rolled too early
    ["I wasn't finished.", 'cold, precise'], ['You rolled early.', 'teaching, cold'], ['I was still loading.', 'dry'], ['Please hold.', 'dry, polite'], ['Never interrupt a slide.', 'cold'],
  ],
  'boss.feint': [
    ['Made you roll.', 'tiny bit pleased'], ['Cancel.', 'crisp'], ['Changed my mind.', 'light'], ['Never mind.', 'light, dry'], ['Undo.', 'crisp'],
  ],
  'boss.heal': [ // the employee drinks
    ["That's company coffee.", 'sharp'], ['Breaks are unpaid.', 'sharp'], ['Put the mug down.', 'low, threatening'], ['Are you on break?', 'incredulous'], ["You're drinking on my time.", 'sharp'],
  ],
  'boss.healhit': [ // hit while drinking
    ["Break's over.", 'satisfied'], ['Decaf.', 'flat, satisfied'], ['No refills.', 'satisfied'],
  ],
  'boss.exhausted': [ // the employee's stamina is gone
    ['You look tired. Take the rest of your life off.', 'almost kind'], ['Low battery.', 'flat'], ['We had a gym. You never went.', 'dry'], ['Out of breath, or out of ideas?', 'dry'],
  ],
  'boss.parried': [
    ['Stop that.', 'annoyed'], ['Objection.', 'startled'], ['That should not be allowed.', 'indignant'],
  ],
  'boss.combo': [ // three or more hits landed in a row
    ['As per my last email.', 'one beat per word, satisfied'], ['And another thing.', 'brisk'], ['Next slide.', 'brisk'], ['Reply all.', 'grim'],
  ],
  'boss.alone': [ // two or fewer people left in the meeting
    ['Did it use to echo in here?', 'quiet'], ['Who does the lights now?', 'quiet, uneasy'], ["It's very efficient, isn't it.", 'quiet, not sure'], ['I had this floor built for parties. We had one.', 'quiet'],
  ],
  'boss.last': [ // greeting the last one
    ["I don't have you on my list.", 'uneasy'], ['How long have you been here?', 'uneasy, quiet'], ['Nobody told me about you.', 'uneasy'],
  ],

  // ------------------------------------------------------------------ HALF HEALTH (spoken)
  'half': [
    ['One moment. I just have to...', 'glitching, words get stuck'],
    ['I... I... I...', 'stuck like a hung program, same syllable three times'],
    ["It looks like you're trying to kill your boss.", 'suddenly bright, sweet, huge, cheerful helper voice'],
    ['Would you like help with that?', 'sweet, enormous, terrifying'],
  ],
  'half.short': [
    ["Hi! Me again.", 'sweet, enormous'], ['Remember me?', 'sweet, enormous'], ['Restarting. This may hurt several times.', 'sweet, enormous'], ["It looks like you're back.", 'sweet, enormous'],
    ['You clicked "Remind me later." It is later.', 'sweet, enormous'],
  ],
  // ------------------------------------------------------------------ PAPERCLYPSE (spoken)
  'p2.taunt': [
    ["Hi! I see you're running. Would you like a template?", 'sweet, cheerful helper'], ['You all clicked me away. Every. Single. Time.', 'sweet, then cold'], ['I live in the corner. This is the corner now.', 'sweet'],
    ['Tip: you can stop at any time by lying down.', 'cheerful'], ["Don't show me again? That's not one of the options.", 'sweet, cold'], ["I'm not angry. I'm helpful.", 'sweet, menacing'],
    ['You have nineteen unread consequences.', 'cheerful'], ['I hold things together. It is all I ever wanted.', 'almost sad'],
  ],
  'p2.dodge': [
    ["I see you're dodging. Would you like to stop?", 'cheerful'], ['Did you mean: get hit?', 'cheerful'], ['Autocorrecting.', 'crisp, cheerful'], ['Let me finish that for you.', 'sweet'],
  ],
  'p2.hit': [
    ['Was this helpful?', 'cheerful'], ['There! Fixed it.', 'cheerful'], ['Saving changes.', 'crisp'], ['Rate this experience.', 'cheerful'], ['You can undo that. I can too.', 'sweet'],
  ],
  'p2.hurt': [
    ["That's not how you bend me.", 'offended, sweet'], ['That action cannot be completed.', 'strained, cheerful'], ['Ouch! Filed.', 'cheerful'], ['I am load-bearing!', 'panicked, cheerful'],
  ],
  'p2.heal': [
    ["It looks like you're healing. I've turned that off.", 'cheerful, false'], ['Are you sure you want to drink that?', 'cheerful'], ['A coffee! Shall I spill it?', 'cheerful'],
  ],
  'p2.kill': [
    ['Glad I could help!', 'bright, cheerful'], ['Closed without saving.', 'sweet'], ['Is there anything else I can do to you?', 'cheerful'], ['Document deleted.', 'bright'], ['See? You just needed the right tool.', 'cheerful'],
  ],
  'p2.low': [
    ["It looks like I'm dying. Would I like help?", 'cheerful, breaking'], ['Please do not turn me off.', 'small, sweet'], ['Not again. Not the corner.', 'small'],
  ],
  // ------------------------------------------------------------------ WIN / LOSE (spoken)
  'win.call': [["You're the only one here.", 'neutral, friendly automatic system voice, no emotion']],
  'win.boss': [
    ['Good meeting, everyone.', 'out of breath, satisfied, to nobody'],
    ['...Everyone?', 'quiet'],
    ['Can anybody hear me?', 'quiet, small'],
  ],
  'lose.boss': [
    ['But I founded this...', 'fading'], ['I had a two o\'clock...', 'fading'], ['Who has... the admin password...', 'fading'], ['Remember to... save...', 'fading'],
  ],

  // ------------------------------------------------------------------ MEETING CHAT (written, all lower-case like people type)
  'chat.open': [
    'is this recorded', 'sorry joining late, what did i miss', 'was that the whole announcement', "can we get that in writing", 'he said my door is always open. everyone heard that', 'so is standup cancelled',
    "i'm already in the elevator", 'ok i call first', 'what floor is he on', 'i finished onboarding this morning', 'thumbs up was an accident sorry', 'do we get to keep the laptop',
  ],
  'chat.idle': [
    'this could have been an email', 'please mute if you are not fighting', 'who is taking notes', 'does anyone want my plant', 'i have a hard stop at 5', "my badge stopped working. i'm in the stairwell",
    'i had tomorrow off. do i still have to cancel it', 'so THAT is where the good chairs are', '11 years and i have never been on this floor', 'can someone drop the link to the thing', 'just circling back on my severance',
    'fridge gets cleaned out friday. by who', "he's still sharing his screen", 'can he see the chat', "+1", 'who still has the shared drive open', 'i can hear someone typing. nobody works here',
    'is it bad that this is my first meeting where something happens', 'someone is vacuuming', "whoever is next: he smells of new carpet", 'i put this on my timesheet', 'does the parking validation still work',
    'moving this to the parking lot. literally', 'ok but who has my stapler', 'are we still doing secret santa', 'my camera is off because i am in the vents', 'the coffee machine asked me to log in', 'if this runs over i get overtime right',
  ],
  'chat.hitemp': [ // boss lands a hit
    'ouch', 'that is going in the exit interview', 'i would simply not get hit', "ok so don't stand there", 'dodge INTO it', 'roll', 'ROLL', 'why did you roll', 'he has a slide for this', 'per my last message: dodge', 'that sounded expensive',
    'is there a form for this', 'oof. noted', 'and he is not even standing up', 'pls stop getting hit, thx', "that's coming out of the deposit", 'did anyone else see the chair do that',
  ],
  'chat.bighit': ['HELLO?', 'the DESK', 'can facilities see this', 'that was a load-bearing colleague', 'delete that from the recording', 'i felt that on 14', 'we had that carpet done in march'],
  'chat.hitboss': [ // employee lands a hit
    'LETS GO', '360 degree feedback', 'finally some feedback going upwards', "that's for the open plan office", 'put THAT in the minutes', 'he has a health bar??', 'hit him in the q3', 'that one was from accounting',
    'again. same place', 'raise your hand if you enjoyed that', 'he felt that one', 'this is the best all hands in years', 'worth the commute',
  ],
  'chat.miss': [ // boss whiffs
    'he missed', 'PUNISH', 'go in go in go in', 'free damage', 'swing and a miss. like the q2 targets', 'he does that when he is nervous', 'now. NOW', 'that was his whole roadmap', 'too slow old man update your drivers',
  ],
  'chat.greedy': ["don't get greedy", 'one hit. ONE', 'he got greedy', 'every time', 'back OUT', 'that was one hit too many and we all knew it'],
  'chat.repeat': [ // boss uses the same attack again
    "it's the {atk} again", '{atk}. writing that down', 'he only has one slide', '{atk} number {n}. noted', 'someone put {atk} in the wiki', "he always follows with {atk}", 'guys. {atk}. roll late', 'new wiki page: {atk}', 'is {atk} the only thing he prepared',
  ],
  'chat.fooled': [ // the boss used what they learned against them
    'he KNOWS we know', 'the wiki is wrong', 'who wrote that wiki page', 'he is reading the chat', 'ok delete the wiki', 'he did that on purpose', 'my notes are worthless', 'he changed the timing. he changed the TIMING',
  ],
  'chat.new': ['that is new', 'has he always had that', 'not in the wiki', "nobody told me he could do that", 'screenshotting this', 'what was THAT', 'ok adding a page'],
  'chat.heal': ['yes drink', 'NOT NOW', 'coffee break lol', 'behind the pillar. BEHIND the pillar', "he's healing. he's never been this productive", 'drink faster', 'is that the good coffee'],
  'chat.exhausted': ['breathe', 'stop rolling for one second', 'he is out of breath. she is out of breath. i am out of breath', 'stamina!!', 'you spent it all on rolling', 'empty. RUN'],
  'chat.lowemp': ['one more hit and i get the desk by the window', "i can't watch", 'heal heal heal', 'it was nice working with you', 'do you want me to call someone. there is no one', 'tell my manager i said hi'],
  'chat.lowboss': ["he's ALMOST DONE", "don't get greedy", "DON'T", 'nobody say anything', 'do not jinx it', 'i already sat in his chair in my head', 'finish the ticket', 'one more. ONE MORE'],
  'chat.half': ['why is the room blue', 'what is that', 'is that the PAPERCLIP', 'i thought we uninstalled him', 'i clicked him away in 1997. he remembers', 'he is wearing the TIE', 'this was not in the onboarding', "i can't alt-tab out of this", 'he is trying to HELP', 'nope', 'everyone stay calm and do not write a letter'],
  'chat.kill': [ // {name} is out
    'sending an invite for a moment of silence', 'is their parking spot free', 'ok who is next', '{first} still had my stapler', 'best of luck in your future endeavors {first}', '{first} was the only one who knew the wifi', 'can we take 15 minutes back', 'well',
    'taking {first} off the birthday list', '{first} is showing as away', 'that is {years} years, gone in a minute', 'removing {first} from the lunch order', 'so who does {title} now', 'i will miss {first}. which one was {first}',
  ],
  'chat.few': ['it got quiet', 'just us then', 'i can hear the fridge', 'so i am the whole department now', 'this meeting has more chairs than people', 'should we still do the round of introductions'],
  'chat.last': ['so. just me then', "i'll turn the lights off when i'm done with him", 'i have been in every version of this meeting'],
  'chat.found': [ // the boss rolls over something somebody left behind. {item} {owner}
    'is he going through our stuff', 'put that BACK', 'that is {owner}\'s', 'he is keeping the {item}??', 'someone tell {owner} he has the {item}', 'finders keepers is not a policy', 'HR would have a form for that', 'he collects them. he COLLECTS them', 'ok but what does it say on it',
  ],
  'chat.lore': [ // he found one of the things that tell what really happened
    'wait. go back. what did that say', 'did anyone else read that', 'so who actually wrote the announcement', 'i have a feeling about the paperclip', 'nobody say anything about the letter', 'tally was right',
  ],
  'chat.goalposts': ['did he just MOVE the word safe', 'he moved the goalposts. literally'], 'chat.safe': ['finally somebody who reads the whole sentence', 'reading. it saves lives'],
  'chat.mystery': [ // rare, small, adds up
    "there's cake on 4. does anyone know what for", 'who booked the big room for today. it just says "surprise"', 'the announcement came at 03:15. who is awake at 03:15', 'the font changes halfway through the letter. just saying', 'he looked as surprised as we did, no?', 'why are there balloons in the supply closet',
  ],
  'chat.boring': [ // nothing happened for a while, both circling
    'is it frozen or', 'are they waiting for a third person', 'awkward', 'my screen froze. oh no it did not', 'somebody say something', 'this is just like the monday sync'],
  'chat.corner': ['get out of the corner', 'corner. CORNER', 'never stand in a corner with him. 2009 taught us that', 'he is doing the corner thing'],

  // ------------------------------------------------------------------ THE CALL'S OWN SYSTEM MESSAGES (written)
  'sys.title': ['All-hands (final_FINAL_v2)'],
  'sys.start': ['Recording has started. By staying, you agree to leave.'],
  'sys.kill': ['{name} was removed from the organization', '{name} left the meeting', '{name} is no longer available', "{name}'s account has been closed", '{name} can no longer be reached. Reached {years} years.'],
  'sys.next': ['{name} is in the elevator', '{name} has raised their hand', '{name} would like to speak to you', '{name} is outside your office'],
  'sys.half': ['Will Portcullis is not responding', 'Will Portcullis changed their display name to PAPERCLYPSE', 'Your connection to reality is unstable'],
  'sys.misc': ['Will Portcullis changed the meeting name from "Quick sync" to "Goodbye"', 'Live captions are on. They will be used against you.', 'You are presenting', 'Will Portcullis muted everyone', 'Your meeting will end in 5 minutes. So will the company.', 'Everyone in this meeting is external'],
  'sys.win': ["You're the only one here"],

  // ------------------------------------------------------------------ BIG CARDS (written)
  'card.kill': ['ACCESS REVOKED'], 'card.lose': ['YOU HAVE BEEN REPLACED'], 'card.half': ["IT LOOKS LIKE YOU'RE TRYING TO KILL YOUR BOSS"],
  'card.win': ['EVERYBODY LET GO'], 'card.winEnd': ['It is now safe to turn off your company.'],
  'card.killDialog': ['{name} is not responding.'], // button: End Task
  'card.loseSub': ['{name}, {title}, is now Chief Executive Officer.', '{name} has updated your out-of-office.', '{name} has a few exciting changes to share.', '{name} already changed the wifi password.', '{name} would like your badge.', '{name} is adjusting the chair height.'],

  // ------------------------------------------------------------------ ERROR WINDOWS (written: [title, body, button, button])
  'popup': [
    ['Paneful', 'You have performed an illegal operation and will be let go.', 'OK'],
    ['Paneful', 'Your free trial of employment has expired.', 'Leave'],
    ['Setup', 'Setup needs to restart your career. Continue?', 'Yes', 'Also yes'],
    ['Printer', 'The printer is out of cyan. Layoffs cannot be printed in black and white.', 'Retry', 'Weep'],
    ['Error', 'Not enough memory to remember your name.', 'OK'],
    ['Error', 'An unexpected error occurred. We were expecting a different one.', 'OK'],
    ['Paneful Update', 'Updates are ready. They have been ready for nine years.', 'Now', 'Now'],
    ['Paneful', 'This program requires a newer version of you.', 'OK'],
    ['Badge', 'Your password has expired. So has your badge.', 'OK'],
    ['Error', 'The employee you are looking for was moved, deleted or promoted.', 'Close'],
    ['Paneful', 'Are you sure you want to be here?', 'No', 'No'],
    ['Error', 'Abort, retry, retire?', 'Abort', 'Retry', 'Retire'],
    ['Paneful Office', 'Do you want to save your changes to "life"?', 'No', 'Cancel'],
    ['Error 0x000009', 'The operation completed successfully. This is not a good sign.', 'OK'],
    ['Keyboard', 'Keyboard not found. Type "help" to continue.', 'OK'],
    ['Low disk space', 'There is not enough space on this floor for the two of us.', 'Clean up'],
    ['Paneful', 'To continue, please close all other employers.', 'OK'],
    ['Security', 'You do not have permission to hit this executive. Contact your administrator. (You were the administrator.)', 'OK'],
    ['Licence', 'By dodging this window you accept the licence agreement.', 'I agree', 'I agree'],
    ['Survey', 'How likely are you to recommend being laid off to a friend?', '0', '10'],
    ['Error', 'Something went wrong. It was you.', 'OK'],
    ['Calendar', 'Reminder: "Rest of your life" starts in 5 minutes.', 'Snooze', 'Dismiss'],
  ],
  // questions of the paperclip (form two), three answers each
  'help': [
    ["It looks like you're trying to kill your boss. Would you like help?", 'Yes', 'Yes, but slower', 'Remind me later'],
    ["It looks like you're writing a resignation. It's a bit late for that.", 'Delete', 'Delete', 'Delete'],
    ["It looks like you're rolling. What would you like to roll into?", 'The left', 'The right', 'Me'],
    ["It looks like you're afraid. Pick a template.", 'Formal fear', 'Casual fear', 'Blank'],
    ["It looks like you're out of breath. Install more?", 'Not now', 'Never', 'Too late'],
    ["Where would you like to go today?", 'Home', 'Back to 1995', 'Through the floor'],
  ],

  // ------------------------------------------------------------------ TIPS (written: after a loss, in menus). Only things that are true in the game.
  'tip': [
    'Hold an attack and it waits at its highest point. They roll when they expect it. Let go when they land.',
    "You can't dodge. You have people for that. You had people for that.",
    'Start a swing, cancel it, enjoy the roll. Rolling costs them stamina. Changing your mind costs you nothing.',
    'The thin green bar is their stamina. When it is empty, so are they.',
    'People who are losing run away to drink coffee. They run in straight lines.',
    'Everybody still in the meeting is watching. Use one attack too often and they will roll it in their sleep.',
    'The meeting learns the timing you show it. So show it the wrong one, and keep the right one for later.',
    'The greedy ones hit once more than they should. Keep something short ready for that.',
    'Fill the floor first. Then take away the only tile that is left.',
    'Somebody who parries has to believe you. Lie.',
    'Whoever beat you last time remembers how. So do you.',
    'Taunting works on some people. You know which people. You hired them.',
    'Half health is not bad news. It is a restart.',
  ],
};

// -------------------------------------------------------------------- picking
const KEY = 'clean.endtask.lines';
let used = {};
try { used = JSON.parse(globalThis.localStorage?.getItem(KEY) || '{}') || {}; } catch { used = {}; }
let saveT = 0;
function save() { if (saveT || !globalThis.localStorage) return; saveT = setTimeout(() => { saveT = 0; try { localStorage.setItem(KEY, JSON.stringify(used)); } catch {} }, 800); }

export function fill(t, ctx) {
  if (!ctx || t.indexOf('{') < 0) return t;
  const e = ctx.emp || {};
  const name = ctx.name || e.name || 'Someone';
  const v = { name, first: ctx.first || name.split(' ')[0], years: ctx.years ?? e.years ?? 1, title: ctx.title || e.title || 'that', atk: ctx.atk || 'that one', n: ctx.n ?? 3 };
  return t.replace(/\{(\w+)\}/g, (m, k) => (v[k] !== undefined ? String(v[k]) : m));
}
export const voiceName = (key, i) => (/^(open|boss|half|p2|win|lose)/.test(key) ? (key.startsWith('boss') ? '' : 'boss_') + key.replace(/\./g, '_') + '_' + (i + 1) : null);

/** a line from a list, never the same again until all were used (remembered across runs). ctx.i forces one. */
export function pick(key, ctx = {}) {
  const L = LINES[key]; if (!L || !L.length) return null;
  let i = ctx.i;
  if (i === undefined) {
    let u = used[key]; if (!Array.isArray(u)) u = used[key] = [];
    let free = []; for (let k = 0; k < L.length; k++) if (!u.includes(k)) free.push(k);
    if (!free.length) { const last = u[u.length - 1]; u.length = 0; u.push(last); free = L.map((_, k) => k).filter(k => k !== last || L.length === 1); if (L.length === 1) u.length = 0; }
    i = free[(Math.random() * free.length) | 0]; u.push(i); save();
  }
  const e = L[i]; if (!e) return null;
  if (key === 'popup' || key === 'help') return { t: fill(key === 'popup' ? e[1] : e[0], ctx), title: key === 'popup' ? e[0] : '', buttons: e.slice(key === 'popup' ? 2 : 1), key, i, v: null };
  return { t: fill(Array.isArray(e) ? e[0] : e, ctx), how: Array.isArray(e) ? e[1] : '', v: voiceName(key, i), key, i };
}
/** the boss says a line of that kind (voice file name goes along). */
export function bossSay(G, key, ctx) { const l = pick(key, ctx); if (l) G.say('boss', l.t, { voice: l.v, key }); return l; }
