// Words of ATTACH (s38). Everything on the letter is readable if you freeze the frame.
export const STAMPS = ['DENIED', 'REDUNDANT', 'AS PER MY LAST', 'NOT A FIT', 'SENT'];
const REASONS = [
  ['Performance', 'Restructuring', 'Was standing in the way'],
  ['Budget', 'Synergy', 'Opened the wrong attachment'],
  ['Culture fit', 'Efficiency', 'Rolled to the left'],
  ['Attendance', 'Right-sizing', 'Replied to all'],
];
const BODY = [
  ['This decision is not personal. We checked:', 'we do not know you personally.', 'Your work has been archived in a folder', 'nobody has the password for.'],
  ['Please return your badge, your laptop', 'and any enthusiasm issued to you.', 'This letter was generated automatically', 'and is very sorry.'],
  ['We value your feedback. Please leave it', 'in the box. There is no box.', 'Your access ends when you finish', 'reading this senten'],
  ['You are eligible for one (1) reference.', 'It will say that you were here.', 'Do not reply to this letter.', 'Nobody has ever replied to this letter.'],
];
let n = 0;
export function LETTER(d = {}) {
  const i = n++, yrs = d.years ?? 1, r = REASONS[i % REASONS.length];
  const y = yrs < 1 ? Math.max(1, Math.round(yrs * 12)) + ' months' : yrs + (yrs === 1 ? ' year' : ' years');
  return {
    head: 'PANEFUL  ·  Human Resources', form: 'Form 404-B', title: ['Notice of', 'Termination'],
    rows: [['Name', d.name || 'Employee'], ['Position', d.title || 'Staff'], ['Served', y], ['Last day', 'Today']],
    boxes: r.map((t, k) => [k === 2, t]), body: BODY[(i * 3 + 1) % BODY.length], sign: 'W. Portcullis', under: 'signed automatically  ·  1 attachment: you',
  };
}
export const LINES = {
  windup: ['Please find me attached.'],
  caught: ["I've attached that for you."],
  sent: ['Sent.', 'And send.', 'Your message is on its way.'],
  again: ['Resending. Now with attachment.', 'Sorry. NOW with attachment.'],
};
