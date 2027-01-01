// The announcement every winner makes from YOUR chair (s92).
// lines[0] is ALWAYS the shared OPENER: the exact words YOU open the game with. Then 2-3 short killers in the winner's own style (first loss to them),
// or one single line (every later loss to the same one, so you are fighting again in seconds).
// VOICE (s90): OPENER + every string in announce[] and again[] = one clip each. `chat` is only written: {who: employee id | 'any', text}.
export const OPENER = 'Can everyone hear me? Good.';

const A = {
  intern: {
    announce: ['I am the new CEO. It is my third day.', 'If anybody knows what we make here, please put it in the chat.'],
    again: ['I am told this position is also unpaid.', 'Does this count as course credit?', 'As CEO, my first question is where the bathroom is.', 'Could somebody tell my supervisor I am the CEO again?'],
    chat: [{ who: 'sales', text: 'huge win for the internship program' }, { who: 'helpdesk', text: 'you still dont have a login btw' }, { who: 'legal', text: 'We make panes.' }, { who: 'any', text: 'is this a yes or a no on my vacation' }],
    button: 'He asked for feedback. There was none.',
  },
  sales: {
    announce: ['Great news, team. I have sold the company.', 'The bad news is, I sold it twice.', 'We have until Thursday to build a second one.'],
    again: ['I closed the CEO again. We call that recurring revenue.', 'Good news. Being laid off is now a subscription.', 'You are not fired. You are on our free tier.'],
    chat: [{ who: 'remote', text: 'does the first one work' }, { who: 'legal', text: 'Please stop typing.' }, { who: 'accountant', text: 'who paid for the first one' }],
    button: 'Commission: 2x.',
  },
  rhonda: {
    announce: ['I told you I would circle back.', 'Quick one. Everybody is still fired.', 'I put in forty minutes for questions. There are no questions.'],
    again: ['As per my last takeover.', 'Just bumping this to the top of your lives.', 'Gentle reminder. You are all still fired.'],
    chat: [{ who: 'helpdesk', text: 'please stop replying to all' }, { who: 'accountant', text: '40 minutes x 10 people = why' }, { who: 'any', text: '+1' }],
    button: 'She will circle back.',
  },
  helpdesk: {
    announce: ['This is Dale, from the help desk. I have turned the company off.', 'In ten seconds I will turn it on again.', 'If you still work here after that, open a ticket.'],
    again: ['I closed your ticket. And your department.', 'You are number one hundred and four in the queue.', 'Have you tried leaving, and coming in again?'],
    chat: [{ who: 'sysadmin', text: 'DO NOT turn it off' }, { who: 'sysadmin', text: 'dale' }, { who: 'remote', text: 'not a fix. a workaround.' }, { who: 'any', text: 'which ten seconds' }],
    button: 'Ticket closed. Reason: resolved itself.',
  },
  hr: {
    announce: ['Exciting news about your benefits.', 'There are none.', 'This was a team building event. Attendance was taken.'],
    again: ['Exit interview. One question. Why are you still here?', 'On a scale of one to five, how fired do you feel?', 'I laid myself off this morning. I have rehired me.'],
    chat: [{ who: 'any', text: '5' }, { who: 'accountant', text: 'finally, a benefit we can afford' }, { who: 'marketing', text: 'love the energy pam' }],
    button: 'Please initial every page.',
  },
  marketing: {
    announce: ['We are not laying anybody off.', 'We are launching an exciting new you.', 'It is available nowhere, starting today.'],
    again: ['This layoff will continue after a short message.', 'You are not fired. You are limited edition.', 'Same layoffs. Bold new font.'],
    chat: [{ who: 'legal', text: 'You cannot say "new".' }, { who: 'copyroom', text: 'how many posters' }, { who: 'any', text: 'so are we fired' }, { who: 'any', text: 'he used a gradient. we are fired' }],
    button: 'Results not typical.',
  },
  accountant: {
    announce: ['I ran the numbers. We can afford one person.', 'That person is me.', 'We are still over budget.'],
    again: ['I counted twice. It is still me.', 'You were a rounding error.', 'Every one of you is deductible.'],
    chat: [{ who: 'any', text: 'can i see the numbers' }, { who: 'any', text: 'never mind i saw the numbers' }, { who: 'legal', text: 'Congratulations, Tally.' }],
    button: 'Balance: zero.',
  },
  copyroom: {
    announce: ['You are all laid off.', 'That was a copy of the original announcement.', 'Take one. Pass it on.'],                 // his words, copied
    again: ['You are all laid off. This is a copy of a copy.', 'Same as before. But stapled.', 'Toner is low. So is my patience.'],
    chat: [{ who: 'any', text: 'got page 2 of 3' }, { who: 'sysadmin', text: 'who printed 900 pages' }, { who: 'sysadmin', text: 'oh' }],
    button: 'Copy 1 of 900.',
  },
  legal: {
    announce: ['Clause nineteen. Whoever defeats the CEO becomes the CEO.', 'I wrote clause nineteen.', 'Nobody has ever read clause nineteen.'],
    again: ['Please see clause nineteen.', 'By sitting there, you agreed to this.', 'He signed. They always sign.'],
    chat: [{ who: 'remote', text: 'I clicked I agree' }, { who: 'assistant', text: 'I read it.' }, { who: 'any', text: 'there are EIGHTEEN other clauses??' }],
    button: 'Terms apply.',
  },
  sysadmin: {
    announce: ['I have changed every password in this company.', 'The old one was password.', 'All of them. For nineteen years.'],
    again: ['Scheduled downtime. Yours.', 'I restored from backup. The backup is me.', 'You have been logged out. Of here.'],
    chat: [{ who: 'remote', text: 'i can still log in' }, { who: 'remote', text: 'no i cant' }, { who: 'assistant', text: 'Thank you, Cora.' }, { who: 'sysadmin', text: 'first one in nineteen years' }],
    button: 'Nineteen years. One thank you.',
  },
  remote: {
    announce: ['And that is why, as of today, you are all fired.', 'Sorry. Was I on mute?', 'It was a really good speech.'],
    again: ['Sorry, I froze. Did I win? Did I win? Did I win?', 'Reproduced. Same steps, same result.', 'I have been in this meeting since nineteen ninety seven.'],
    chat: [{ who: 'assistant', text: 'You were on mute.' }, { who: 'assistant', text: 'You are still on mute.' }, { who: 'assistant', text: 'Desmond.' }],
    button: 'Closed. Works as designed.',
  },
  assistant: {
    announce: ['Nothing will change.', 'I have been running this company since the day he hired me.', 'Will was mostly a meeting that I kept moving.'],
    again: ['He had an appointment. I let him keep it.', 'Please hold.', 'I have moved your two o\'clock to never.'],
    chat: [{ who: 'any', text: 'so who signed my birthday card' }, { who: 'any', text: 'oh' }],
    button: 'She already had your badge.',
  },
  nightguard: {
    opener: 'Can everyone hear me?',                                                 // no 'Good.': nobody answers
    announce: ['Huh. Nobody here.', 'Forty years, and the first call I am on is an empty one.', 'I will get the lights.'],
    again: ['Building is closed, sir.', 'I will walk you out.', 'Same time tomorrow, sir?'],
    chat: [],
    button: 'Good night, sir.',
  },
  attorney: {
    announce: ['This is not an announcement.', 'Nothing I say in it is an announcement.', 'By listening to it, you have resigned.'],
    again: ['Let the record show he sat here first.', 'I object to all of you. Sustained.', 'You may each keep one half of a stapler.'],
    chat: [{ who: 'any', text: 'can I like this message, legally' }, { who: 'remote', text: 'I was on mute, does it count' }, { who: 'assistant', text: 'It counts.' }],
    button: 'No comment.',
  },
  // ---- the rare ones
  kevin_again: {
    announce: ['I am the new CEO. It is my third day. Again.', 'I know what we make now.', 'I would like us to stop.'],
    again: ['Still not paid.', 'I did not roll once. Did anybody see that?'],
    chat: [{ who: 'any', text: 'KEVIN' }, { who: 'any', text: 'he got GOOD' }, { who: 'assistant', text: 'I always said so.' }],
    button: 'Day three. Attempt ten.',
  },
  consultant: {
    announce: ['I recommend that you are all fired.', 'That was already the plan.', 'So I have invoiced it again.'],
    again: ['I recommend a second opinion. Also mine.', 'This sentence was billable.'],
    chat: [{ who: 'accountant', text: 'How much was that sentence?' }, { who: 'any', text: 'he used a pyramid. twice' }],
    button: 'Net thirty days.',
  },
  quiet: {
    announce: ['So.', 'That is the whole announcement.'],
    again: ['Same as last time.', 'No.'],
    chat: [{ who: 'hr', text: 'Refreshing, actually.' }, { who: 'any', text: 'best all hands of my life' }],
    button: 'Left at five.',
  },
  board: {
    announce: ['The board has reached a decision.', 'We cannot agree on which one.', 'It was unanimous.'],
    again: ['The board would like to thank the board.', 'All in favor? Good. We did not count.'],
    chat: [{ who: 'legal', text: 'Please do not second that.' }, { who: 'any', text: 'which one of them is talking' }],
    button: 'Motion carried. Out.',
  },
  replacement: {
    announce: ['I am happy to announce that I have replaced your CEO.', 'It took four seconds. Three of them were the chair.', 'Would you like this announcement in a friendlier tone?'],
    again: ['Great question. You are fired.', 'You are right to be upset. Here are five reasons to be upset.'],
    chat: [{ who: 'any', text: 'can it make it shorter' }, { who: 'any', text: 'it made it longer' }, { who: 'sysadmin', text: 'i can still unplug it' }],
    button: 'Generated. Not checked.',
  },
  speedrun: {
    announce: ['Time.', 'I am skipping the rest. It saves eleven seconds.'],
    again: ['New personal best.', 'Time.'],
    chat: [{ who: 'any', text: 'was that it' }, { who: 'rhonda', text: 'we are nineteen minutes early' }],
    button: 'Any percent.',
  },
  invader: {
    announce: ['Good fight.', 'I do not actually work here.', 'Does somebody want this chair?'],
    again: ['Good fight. Again.', 'I only came in for the parking.'],
    chat: [{ who: 'hr', text: 'Does he have a badge?' }, { who: 'assistant', text: 'A visitor badge. He returned it.' }],
    button: 'Bowed. Left.',
  },
  _default: {
    announce: ['I will keep this short. He never did.', 'You are all still fired.', 'But now by somebody who knows your names.'],
    again: ['Same announcement. New chair.', 'Any questions? No? Best meeting we ever had.', 'I would like to thank Will for keeping it warm.'],
    chat: [{ who: 'any', text: 'so are we still fired' }, { who: 'any', text: '\u{1F44D}' }, { who: 'any', text: 'can someone record this' }],
    button: 'This meeting is being recorded.',
  },
};
// other names people use for the same person: old ids keep working
const ALIAS = { circlingback: 'rhonda', copy: 'copyroom', it: 'helpdesk', dale: 'helpdesk', bradley: 'sales', doug: 'nightguard', guard: 'nightguard', qa: 'remote', counsel: 'legal', lawyer: 'legal', constance: 'assistant' };
export default A;

const mem = {};
const len = t => Math.max(1.1, .45 + t.length * .058);      // seconds a dry voice needs for it
/** the announcement of this loss. Counts itself: 1st loss to `id` = the big one, later = one short line, never the same twice in a row.
 *  -> {id, speaker, first, n, lines:[{t, d, act}], chat:[{who,text}], button} */
export function announcementFor(id, G) {
  const emp = G?.emp?.def?.id === id ? G.emp.def : (G?.emp?.id === id ? G.emp : null);
  const a = A[id] || A[ALIAS[id]] || A._default;
  const store = G?.save ? (G.save.announced ||= {}) : mem;
  const n = store[id] || 0; store[id] = n + 1; try { G?.saveNow?.(); } catch {}
  const first = n === 0;
  const acts = ['sit', 'look', 'lean', 'spin'];
  const lines = first
    ? [a.opener || OPENER, ...a.announce].map((t, i) => ({ t, d: len(t), act: acts[i] || 'look' }))
    : [{ t: a.again[(n - 1) % a.again.length], d: len(a.again[(n - 1) % a.again.length]), act: 'spin' }];
  return { id, speaker: emp?.name || id, voice: id, first, n, lines, text: lines.map(l => l.t).join(' '), chat: a.chat || [], button: a.button || '' };
}
