// The new CEO's first post in the company feed (s92). Shown on the recap screen after a loss, by src/meeting/postcard.js.
// text: one paragraph per array entry · by: who comments (employee id or a name) · says: the comment
const P = {
  intern: { text: ['Humbled to share that after three days as an intern I have been promoted to Chief Executive Officer.', 'What I learned: bring coffee. Roll. Ask where the bathroom is on day one, not on day three.'], by: 'Brenda', says: 'thanks for the coffee' },
  sales: { text: ['Most people see a CEO. I saw a prospect.', 'He said no. I heard "not yet". Today I closed him. Comment YES and I will send you my free guide.'], by: 'A client', says: 'YES' },
  rhonda: { text: ['Some of you asked when I would follow up. Today I followed up.', 'Thanks to everybody who finally replied. (Nobody replied.)'], by: 'rhonda', says: 'Just bumping this.' },
  helpdesk: { text: ['Proud to announce that I have escalated this to myself.', 'If you have a problem with that, please open a ticket.'], by: 'marketing', says: 'my mouse still does not work' },
  hr: { text: ['Leadership is about listening. Today I listened to a man fall off a chair.', 'So proud of our culture. Liking this post is voluntary. We do keep a list.'], by: 'accountant', says: 'Liked.' },
  marketing: { text: ['I don\'t say this often. I say it daily.', 'I am SPEECHLESS. A thread. 1 of 47.'], by: 'marketing', says: '2 of 47' },
  accountant: { text: ['I became CEO today.', 'I have costed this post. It is one sentence too long.'], by: 'accountant', says: 'Comments are 12 cents.' },
  copyroom: { text: ['I am the new CEO.', '(See page two.)'], by: 'copyroom', says: 'Page two: I am the new CEO.' },
  legal: { text: ['This post was removed by its author, on the advice of its author.'], by: 'legal', says: 'No comment.' },
  sysadmin: { text: ['I am CEO now. I can see who opened this post.', 'Hello, Bradley.'], by: 'sales', says: 'how' },
  remote: { text: ['test', 'ok it works. I have been CEO since 1:47. Just seeing this now.'], by: 'remote', says: 'posting this again, it did not go through' },
  assistant: { text: ['Will asked me to write something about leadership every Friday. So I did. For twenty-nine years. He got four awards for it.', 'This one is mine.'], by: 'Will Portcullis (scheduled)', says: 'Great post, me.' },
  nightguard: { text: ['23:40. Floor clear. One man under a chair. Walked him out.', '23:52. Turned off the coffee machine. It had been on since 1995.'], by: '', says: '' },
  attorney: { text: ['I won. Allegedly.'], by: 'legal', says: 'Delete the second word.' },
  kevin_again: { text: ['Day three. Got promoted. Again.', 'It really is about the small wins.'], by: 'Brenda', says: 'the usual please' },
  consultant: { text: ['I asked ten leaders what makes a great CEO. Nobody answered.', 'That is when it hit me. I should invoice them.'], by: 'accountant', says: 'We are not paying for this post.' },
  quiet: { text: ['ok'], by: '', says: 'Comments are off after five.' },
  board: { text: ['The Board congratulates the Board.'], by: 'The Board', says: 'Seconded.' },
  replacement: { text: ['Thrilled to announce that I am your new CEO! Would you like me to make this post more humble?', 'Here is a more humble version: I am your new CEO.'], by: 'sysadmin', says: 'where is the plug' },
  speedrun: { text: ['CEO in 1:12.40. Skipped onboarding.'], by: 'intern', says: 'wait you can SKIP it' },
  invader: { text: ['Good fight. Lovely building.'], by: 'hr', says: 'Sorry, who are you?' },
  _default: { text: ['Excited to start a new chapter. The old one is under the desk.'], by: '', says: '' },
};
export default P;
