// LOST & FOUND (s91): what people leave on the carpet. Item descriptions, the way soulslikes tell their story: nobody explains it, it only adds up.
// (What really happened: today is PANEFUL's 40th birthday. Will began a letter: "Dear all, today we are". The helper finished it for him, and he clicked Yes without reading.
//  The helper = the paperclip everybody clicked away. Doug lent Will the chair, for one night, forty years ago.)
// kind = 3D model in src/systems/lostfound_models.js. n = 1..3: found in this order, one per time you beat that person.
export const ITEMS = [
  // KEVIN, intern, day three
  { id: 'intern1', who: 'intern', n: 1, kind: 'visitor', name: 'Visitor Badge', text: 'Handed to Kevin on his first day, until the real one is printed.', more: 'The printer is out of cyan.' },
  { id: 'intern2', who: 'intern', n: 2, kind: 'names', name: 'List of Names', text: 'Everyone Kevin met in three days, each with a hint so he would not forget them.', more: '"Glasses. Big chair. Seems lonely."' },
  { id: 'intern3', who: 'intern', n: 3, kind: 'binder', name: 'Welcome Binder', text: '"Welcome to PANEFUL! Your journey starts on page two."', more: 'There is no page two. Budget.' },
  // BRADLEY CLOSE, sales
  { id: 'sales1', who: 'sales', n: 1, kind: 'club', name: "Closer's Driver", text: 'Awarded for selling four thousand licences in a single quarter.', more: 'None of them were installed.' },
  { id: 'sales2', who: 'sales', n: 2, kind: 'cards', name: 'Business Card Case', text: 'Two hundred cards, all his own. Gold edges.', more: 'Nobody ever gave him one back.' },
  { id: 'sales3', who: 'sales', n: 3, kind: 'napkin', name: 'Signed Napkin', text: 'The largest deal in company history, closed over lunch.', more: "The other signature is also Bradley's." },
  // RHONDA BOUT, project manager
  { id: 'rhonda1', who: 'rhonda', n: 1, kind: 'calendar', name: 'Full Calendar', text: 'Every hour is taken until March.', more: 'Each meeting is there to find a time for another one.' },
  { id: 'rhonda2', who: 'rhonda', n: 2, kind: 'skate', name: 'Left Skate', text: 'Rhonda took up skating between meetings, to win back time.', more: 'The time was used for meetings.' },
  { id: 'rhonda3', who: 'rhonda', n: 3, kind: 'actions', name: 'Open Action Items', text: 'Forty-one of them. Owner: to be decided.', more: 'The first one says: "Tell Will about the paperclip."', lore: true },
  // DALE TONE, help desk
  { id: 'helpdesk1', who: 'helpdesk', n: 1, kind: 'headset', name: 'Headset', text: 'The hold music still comes out of it. It is not plugged in.', more: 'You are number four in the queue.' },
  { id: 'helpdesk2', who: 'helpdesk', n: 2, kind: 'sticky', name: 'Sticky Note', text: '"Have you tried turning it off and on again?"', more: 'It was stuck to a mirror.' },
  { id: 'helpdesk3', who: 'helpdesk', n: 3, kind: 'ticket', name: 'Ticket Number One', text: '"The paperclip keeps talking after I close it."', more: 'Status: works as intended.', lore: true },
  // PAM PHLETT, HR
  { id: 'hr1', who: 'hr', n: 1, kind: 'ball', name: 'Stress Ball', text: 'Once had the shape of the company logo.', more: 'Four years of Human Resources gave it another one.' },
  { id: 'hr2', who: 'hr', n: 2, kind: 'exitform', name: 'Exit Interview', text: 'Printed for everybody, already filled in, before anyone in HR had heard of it.', more: 'Reason for leaving: "It looks like you\'re leaving."', lore: true },
  { id: 'hr3', who: 'hr', n: 3, kind: 'bday', name: 'Birthday Card', text: 'It has been passed around the building for years. Everybody signed. Some signed twice.', more: 'It says "Happy 40th". Nobody could remember whose.', lore: true },
  // marketing
  { id: 'marketing1', who: 'marketing', n: 1, kind: 'slogan', name: 'Foam Board', text: '"PANEFUL. You get used to it." The clear winner in every test.', more: 'The other slogan was "Sorry."' },
  { id: 'marketing2', who: 'marketing', n: 2, kind: 'tape', name: 'Focus Group Tape', text: 'Two hours of people being asked how the paperclip makes them feel. Towards the end, somebody cries.', more: 'It is the paperclip.', lore: true },
  { id: 'marketing3', who: 'marketing', n: 3, kind: 'balloon', name: 'Launch Balloon', text: 'From the night people queued around the block for a box with a disc in it.', more: 'It has been losing air since. So has everything.' },
  // TALLY UPTON, accounts receivable
  { id: 'accountant1', who: 'accountant', n: 1, kind: 'calc', name: 'Desk Calculator', text: 'The equals key is worn away.', more: 'She never liked the answer.' },
  { id: 'accountant2', who: 'accountant', n: 2, kind: 'receipt', name: 'Receipt, One Coffee', text: 'The only expense Tally ever claimed. Filed in triplicate.', more: 'Rejected: "Is this strictly necessary?"' },
  { id: 'accountant3', who: 'accountant', n: 3, kind: 'cell', name: 'One Cell', text: 'A printout of a single cell. PANEFUL made a profit. Every year, with everybody in it.', more: 'She sent it to him nine times. Read: 0.', lore: true },
  // COLLETTE STAPLER, copy room
  { id: 'copyroom1', who: 'copyroom', n: 1, kind: 'stapler', name: 'Stapler Number Eleven', text: 'Chained to the desk once. The chain is still on it.', more: 'The first ten were borrowed.' },
  { id: 'copyroom2', who: 'copyroom', n: 2, kind: 'facecopy', name: 'Photocopy of a Face', text: 'From the party in her first year. Big glasses, eyes shut, laughing.', more: 'She kept it, in case he ever asked.' },
  { id: 'copyroom3', who: 'copyroom', n: 3, kind: 'page2', name: 'Page 2 of 3', text: 'Page one says who is leaving. Page three says thank you. Page two, the reason, was jammed in the machine.', more: '"Reason: they clicked me away."', lore: true },
  // legal
  { id: 'legal1', who: 'legal', n: 1, kind: 'umbrella', name: 'Umbrella', text: 'It has never rained in this building.', more: 'There is a clause in case it does.' },
  { id: 'legal2', who: 'legal', n: 2, kind: 'define', name: 'The Word "Fired", Defined', text: 'Eleven pages, prepared for the witness stand.', more: 'From page nine on it is unclear who is firing whom.' },
  { id: 'legal3', who: 'legal', n: 3, kind: 'licence', name: 'Licence Agreement', text: 'Everybody who ever used PANEFUL has agreed to this. Including him.', more: 'Clause twenty: "The helper may finish any letter you begin."', lore: true },
  // CORA, sysadmin
  { id: 'sysadmin1', who: 'sysadmin', n: 1, kind: 'cable', name: 'Cable, Unlabelled', text: 'DO NOT UNPLUG. Nobody knows what it does.', more: 'The last sysadmin found out.' },
  { id: 'sysadmin2', who: 'sysadmin', n: 2, kind: 'postit', name: 'Note From Under the Keyboard', text: 'It lay there for nineteen years.', more: 'It says: "The password is not under the keyboard."' },
  { id: 'sysadmin3', who: 'sysadmin', n: 3, kind: 'log', name: 'Server Log, 03:14', text: '03:14  wportcullis types "Dear all, today we are"\n03:14  helper: "It looks like you\'re writing a letter."', more: '03:15  wportcullis clicks "Yes".', lore: true },
  // DESMOND, remote
  { id: 'remote1', who: 'remote', n: 1, kind: 'camtape', name: 'Webcam Cover', text: 'A strip of tape. Behind it, somebody had tidied the room, put on a tie and waved. Every morning.', more: 'Nobody ever mentioned the tape.' },
  { id: 'remote2', who: 'remote', n: 2, kind: 'frozen', name: 'Frozen Picture', text: 'His video stopped in the middle of a sentence. People agreed with it.', more: 'For two years.' },
  { id: 'remote3', who: 'remote', n: 3, kind: 'slippers', name: 'Slippers', text: 'Worn right through.', more: 'He walked to the office and back every day. In the kitchen.' },
  // CONSTANCE HOLD, assistant
  { id: 'assistant1', who: 'assistant', n: 1, kind: 'book', name: 'Appointment Book', text: 'One week a year is crossed out: "Will is thinking." She kept the whole world away from that door.', more: 'He was playing solitaire. She knew.' },
  { id: 'assistant2', who: 'assistant', n: 2, kind: 'stamp', name: 'His Signature, in Rubber', text: 'It has approved every raise, every hire and every birthday in this company.', more: 'He thinks he has neat handwriting.' },
  { id: 'assistant3', who: 'assistant', n: 3, kind: 'slip', name: 'Message Slip', text: 'WHILE YOU WERE OUT', more: 'Called: everyone.' },
  // THE NIGHT GUARD
  { id: 'nightguard1', who: 'nightguard', n: 1, kind: 'flashlight', name: 'Flashlight', text: 'For forty years he switched off your screen after you went home.', more: 'You thought it did that by itself.' },
  { id: 'nightguard2', who: 'nightguard', n: 2, kind: 'doug', name: 'Name Badge', text: 'It says DOUG. It has always said DOUG.', more: 'It was only ever turned around.' },
  { id: 'nightguard3', who: 'nightguard', n: 3, kind: 'chairslip', name: 'Receipt for One Chair', text: 'Leather, five wheels. Lent to a young man on the top floor who had nothing to sit on. "Just for tonight."', more: 'Forty years ago. Please return.', lore: true },

  // rare visitors: one each
  { id: 'consultant1', who: 'consultant', n: 1, kind: 'slide', name: 'Slide 1 of 1', text: 'It says "Fewer people."', more: 'The invoice has nineteen pages.' },
  { id: 'quiet1', who: 'quiet', n: 1, kind: 'ooo', name: 'Out-of-Office Reply', text: '"I am at my desk, but I am not available."', more: 'It had been on since spring. There were no questions.' },
  { id: 'kevin_again1', who: 'kevin_again', n: 1, kind: 'watch', name: 'Stopwatch', text: 'Kevin quit, came back and started over, to get a better time.', more: 'Still a personal best.' },
  { id: 'contractor1', who: 'contractor', n: 1, kind: 'score', name: 'Score Card', text: 'The window cleaner has watched every one of your fights through the glass, and gave each one a mark.', more: 'This one is for the chair.' },
  { id: 'board1', who: 'board', n: 1, kind: 'parachute', name: 'Golden Parachute', text: 'One size. Fits everybody on the board.', more: 'Only ever tested from the ground floor.' },
  { id: 'replacement1', who: 'replacement', n: 1, kind: 'chip', name: 'Training Data', text: 'Everything everybody here ever wrote, read in four minutes. It had one question.', more: '"Why so many meetings?"' },

  // appears when everything of the thirteen has been found
  { id: 'letter', who: null, n: 1, kind: 'letter', name: 'The Letter', text: '"Dear all, today we are" - that much he wrote himself. The rest is in another font. It was going to say: "forty years old. Thank you. There is cake."', more: 'He never reads before he clicks.', lore: true, last: true },
];
export const CONSOLATION = { id: 'coffee', kind: 'coffee', name: 'Cold Coffee', text: 'Left on a desk by somebody who thought they would be right back.', more: 'Restores one Focus.' };
export const byWho = who => ITEMS.filter(i => i.who === who);
export const byId = id => ITEMS.find(i => i.id === id);
