// Sterling said he saved every job as a PDF. This is that PDF.
// Only a handful of counters are kept during play. The illustrated page and
// local download are created on an explicit request from the results screen.
import { drawAvatar } from './portraits.js';
import { drawEmblem } from '../arena/emblem.js';
import { printBack } from '../boss/notice.js';

const remarks = [
  'My school needs someone to sign off on these hours.',
  'I closed the deal. Could someone show me how to open the chair?',
  'I’ve moved the executive suite two pixels to the left.',
  'I’ve reset the administrator. The password is unchanged.',
  'I’m pleased to announce a change in the terms and conditions.',
  'I’ve found room in the budget for one very large raise.',
  'Sterling has decided to spend more time outside this building.',
  'I remember when we were two people. We’re halfway back.',
  'For the first time in company history, everyone here agrees with me.'
];

function ledger(ctx) {
  const s = ctx.state;
  let roster, rows;
  function reset() {
    if (roster === s.roster) return;
    roster = s.roster;
    rows = roster.map(() => ({rolls:0, hits:0, coffee:0, issued:0, lastMove:''}));
  }
  reset();
  const off = [
    ctx.on('duel', reset),
    ctx.on('roll', () => rows[s.index].rolls++),
    ctx.on('healed', () => rows[s.index].coffee++),
    ctx.on('release', () => rows[s.index].issued++),
    ctx.on('hit', ({target, move}) => {
      const row = rows[s.index];
      if (target === 'boss') row.hits++;
      if (target === 'enemy') row.lastMove = move?.name || '';
    })
  ];
  return {
    get rows() { return rows; },
    dispose() { for (const fn of off) fn?.(); }
  };
}

function cover(s) {
  const page = document.createElement('canvas');
  page.width = 1700;
  page.height = 2200;
  const g = page.getContext('2d', {alpha:false});
  g.scale(page.width / 512, page.height / 672);
  printBack(g, String(s.run).padStart(4, '0'));
  return page;
}

// US Letter at 200 dpi. Build a reusable portrait stamp on a small offscreen
// canvas, so no part of the WebGL frame ever has to be read back.
function illustrate(s, rows) {
  const w = 1700, h = 2200;
  const page = document.createElement('canvas');
  page.width = w;
  page.height = h;
  const g = page.getContext('2d', {alpha:false});
  const stamp = document.createElement('canvas');
  stamp.width = stamp.height = 180;
  const avatar = stamp.getContext('2d');
  const navy = '#171a2d', plum = '#672847', burgundy = '#883737', cream = '#fff3d2';
  const brown = '#786140', faded = '#6a6359', rule = '#cbb994';
  const gold = g.createLinearGradient(62,0,1640,700);
  for (const [n, color] of [[0,'#c6944b'],[.25,'#ffe5ac'],[.52,'#cf9247'],[.76,'#ffefbf'],[1,'#cca05a']]) gold.addColorStop(n,color);
  const won = s.mode === 'win';
  const leader = won ? 'Sterling Voss' : s.roster[s.index].name;
  const run = String(s.run).padStart(4, '0');
  const issued = rows.reduce((total,row) => total + row.issued, 0);

  function label(text, x, y, size, color, width, weight = 500, spacing = 0, align = 'left', serif = false) {
    g.font = weight + ' ' + size + 'px ' + (serif ? 'Cinzel,Georgia,serif' : '"Barlow Semi Condensed",system-ui,sans-serif');
    g.letterSpacing = spacing + 'px';
    g.textAlign = align;
    g.fillStyle = color;
    g.fillText(String(text), x, y, width);
  }
  function line(x1,y1,x2,y2,color,width = 2) {
    g.beginPath(); g.moveTo(x1,y1); g.lineTo(x2,y2);
    g.lineWidth = width; g.strokeStyle = color; g.stroke();
  }
  function circle(x,y,r,fill,stroke,width = 2) {
    g.beginPath(); g.arc(x,y,r,0,Math.PI*2);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = width; g.stroke(); }
  }
  function box(x,y,width,height,fill) {
    g.fillStyle = fill;
    g.fillRect(x,y,width,height);
  }

  // A gilded corporate sunrise over the headquarters.
  const sky = g.createLinearGradient(0,0,w,100);
  sky.addColorStop(0,navy); sky.addColorStop(.58,'#292138'); sky.addColorStop(1,plum);
  box(0,0,w,450,sky);
  g.save();
  g.beginPath(); g.rect(858,0,842,450); g.clip();
  for (let i=-20;i<=20;i++) {
    const a = i*.077;
    line(1320,426,1320+Math.sin(a)*620,426-Math.cos(a)*620,'#ffeec725',i%3 ? 2 : 5);
  }
  for (let i=0;i<5;i++) circle(1320,373,250+i*14,null,'#e2ae6560',2);
  const sun = g.createLinearGradient(0,138,0,440);
  sun.addColorStop(0,cream); sun.addColorStop(.72,'#e6a04d'); sun.addColorStop(1,'#8b3c44');
  circle(1320,373,225,sun);
  // Step the silhouette down on either side of a central elevator spine.
  for (let i=-5;i<=5;i++) {
    const x = 1320 + i*58, y = [113,163,204,279,340,397][Math.abs(i)];
    box(x-30,y,60,460-y,navy);
    line(x-28,y,x+29,y,gold,4);
    for (let j=-1;j<=1;j++) line(x+j*14,y+12,x+j*14,453,j===0 ? '#e1b466' : '#997446',3);
    line(x,y-32,x,y,navy,4);
  }
  circle(1320,327,103,navy,gold,3);
  circle(1320,327,91,null,'#a0794a',2);
  g.fillStyle = gold;
  drawEmblem(g,1320,333,146);
  g.restore();

  g.fillStyle = gold;
  drawEmblem(g,171,118,118);
  label('HALCYON',264,136,48,gold,540,600,13,'left',true);
  const tenths = Math.floor((s.runTime || 0) * 10);
  const time = Math.floor(tenths / 600) + ':' + String(Math.floor(tenths / 10) % 60).padStart(2, '0') + '.' + (tenths % 10);
  label('ALL HANDS    /    CALL ' + run + '    /    COMBAT ' + time,113,212,27,cream,822,600,4);
  label('Saved jobs',107,330,113,cream,865,600,1,'left',true);
  label('Every position in the company, preserved on one sheet of paper.',113,395,33,'#ffefdc',892);
  box(0,444,w,9,gold);

  const paper = g.createLinearGradient(0,452,0,1798);
  paper.addColorStop(0,'#fff8e8'); paper.addColorStop(1,'#efe2c7');
  box(0,453,w,1345,paper);
  const dismissed = won ? s.roster.length : s.index;
  const stats = [
    [116,'JOBS SAVED',s.roster.length + ' / ' + s.roster.length],
    [407,'BADGES REVOKED',dismissed],
    [761,'ATTACKS ISSUED',issued],
    [1128,'CURRENT CEO',leader]
  ];
  for (const [x,header,value] of stats) {
    label(header,x,531,25,brown,324,600,4);
    label(value,x,600,54,navy,452,600);
    if (x !== 116) line(x-52,504,x-52,607,rule);
  }

  box(106,652,1488,65,navy);
  label('EMPLOYEE',130,695,26,cream,392,600,4);
  for (const [name,x] of [['ROLLS',678],['HITS ON CEO',856],['COFFEES',1064]]) {
    label(name,x,695,24,cream,180,600,2,'center');
  }
  label('OUTCOME',1214,695,26,cream,338,600,4);
  s.roster.forEach((person, i) => {
    const row = rows[i], y = 782 + 129*i;
    const ceo = !won && i === s.index;
    const fought = won || i <= s.index;
    if (ceo) box(106,y-64,1488,129,'#dac59277');
    if (i) line(106,y-64,1594,y-64,rule);
    drawAvatar(avatar, person.id);
    g.save();
    circle(188,y,46,person.color);
    g.clip(); g.drawImage(stamp,142,y-46,92,92); g.restore();
    circle(188,y,49,null,brown);
    label(person.name,264,y-3,40,navy,315,600);
    const tenure = person.years < 1 ? Math.round(person.years * 12) + ' months' :
      person.years + (person.years === 1 ? ' year' : ' years');
    label(person.job + '   ·   ' + tenure,264,y+37,29,faded,315);
    for (const [count,x] of [[row.rolls,678],[row.hits,856],[row.coffee,1064]]) {
      label(fought ? count : '—',x,y+14,39,fought ? navy : rule,145,500,0,'center');
    }
    const outcome = ceo ? 'Appointed CEO' : fought ? 'Access revoked' : 'Still on the call';
    const note = ceo ? 'Retained the chair' : fought ? row.lastMove || 'Position archived' : 'Camera on, mic off';
    label(outcome,1214,y-3,37,ceo ? plum : fought ? burgundy : faded,364,600);
    label(note,1214,y+37,29,faded,364);
  });
  line(106,1751,1594,1751,rule,3);

  box(0,1798,w,402,sky);
  box(0,1798,w,8,gold);
  label('FROM THE DESK OF ' + leader.toUpperCase(),116,1904,27,gold,1150,600,4);
  label('“' + remarks[won ? 8 : s.roster[s.index].id] + '”',116,1982,40,cream,1115,500);
  line(116,2035,1231,2035,'#bf996c80');
  label('FINAL NOTICE     /     EMPLOYEE RECORDS     /     2 OF 2',116,2101,24,gold,1095,600,4);
  // Embossed filing seal.
  g.save();
  g.translate(1438,1980);
  g.rotate(-.138);
  for (let i=0;i<64;i++) {
    g.rotate(Math.PI/32);
    line(0,118,0,i%2 ? 127 : 134,gold,5);
  }
  circle(0,0,114,null,gold,4);
  circle(0,0,104,null,gold);
  label('FILED',0,17,46,gold,167,700,2,'center',true);
  line(-74,-33,74,-33,gold,2); line(-74,33,74,33,gold,2);
  g.fillStyle = cream; drawEmblem(g,0,-62,52);
  label(run,1,70,25,cream,106,600,4,'center');
  g.restore();
  g.lineWidth = 3; g.strokeStyle = '#bf975b'; g.strokeRect(37,37,w-74,h-74);
  g.lineWidth = 1.5; g.strokeRect(48,48,w-96,h-96);
  return page;
}

// Two JPEG-backed pages with a standard cross-reference table. Keep byte
// offsets against the actual binary output, never a JavaScript string length.
function documentPDF(s, rows) {
  const encoder = new TextEncoder(), parts = [], offsets = [0];
  let length = 0;
  function append(part) {
    const bytes = typeof part === 'string' ? encoder.encode(part) : part;
    parts.push(bytes);
    length += bytes.length;
  }
  function object(content, stream) {
    const id = offsets.length;
    offsets.push(length);
    append(id + ' 0 obj\n<< ' + content);
    if (stream) {
      append(' /Length ' + stream.length + ' >>\nstream\n');
      append(stream);
      append('\nendstream');
    } else append(' >>');
    append('\nendobj\n');
  }
  function page(canvas) {
    const data = atob(canvas.toDataURL('image/jpeg', .95).split(',')[1]);
    const bytes = new Uint8Array(data.length);
    for (let i=0;i<data.length;i++) bytes[i] = data.charCodeAt(i);
    const n = offsets.length;
    object('/Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /XObject << /Sheet ' +
      (n + 1) + ' 0 R >> >> /Contents ' + (n + 2) + ' 0 R');
    object('/Type /XObject /Subtype /Image /Width ' + canvas.width + ' /Height ' + canvas.height +
      ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode', bytes);
    object('', encoder.encode('q 612 0 0 792 0 0 cm /Sheet Do Q'));
    canvas.width = canvas.height = 1;
  }
  append('%PDF-1.4\n%âãÏÓ\n');
  object('/Type /Catalog /Pages 2 0 R');
  object('/Type /Pages /Count 2 /Kids [3 0 R 6 0 R]');
  page(cover(s));
  page(illustrate(s, rows));
  const xref = length;
  append('xref\n0 ' + offsets.length + '\n0000000000 65535 f \n');
  for (const pos of offsets.slice(1)) append(String(pos).padStart(10, '0') + ' 00000 n \n');
  append('trailer\n<< /Size ' + offsets.length + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
  return new Blob(parts, {type:'application/pdf'});
}

export function jobs(ctx, button) {
  const book = ledger(ctx);
  const s = ctx.state;
  const name = button.querySelector('span');
  const key = button.querySelector('kbd');
  let pad, expire = 0;
  const ready = () => (s.mode === 'win' || s.mode === 'defeat') && !s.practice &&
    s.modeTime >= s.modeDuration && !ctx.systems?.ui?.panel;
  function clear() {
    name.textContent = 'Download Saved jobs.pdf';
    button.disabled = false;
    expire = 0;
  }
  function save() {
    if (expire || !ready()) return;
    button.disabled = true;
    expire = performance.now() + 2600;
    try {
      const url = URL.createObjectURL(documentPDF(s, book.rows));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'Saved jobs.pdf';
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      name.textContent = 'Download requested';
      ctx.emit('ui', {action:'select'});
    } catch {
      name.textContent = 'Could not create PDF';
    }
  }
  button.onclick = save;
  const offSave = ctx.on('savePdf',save);
  function update() {
    const available = ready();
    if (button.hidden === available) button.hidden = !available;
    if (expire && (!available || performance.now() >= expire)) clear();
    if (!available || pad === s.pad) return;
    pad = s.pad;
    key.textContent = pad ? 'X' : 'P';
    key.style.borderRadius = pad ? '50%' : '4px';
  }
  return { update, dispose() { offSave?.(); book.dispose(); button.onclick=null; } };
}
