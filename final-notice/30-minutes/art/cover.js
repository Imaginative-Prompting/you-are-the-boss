// Optional corporate annual report for the photographer. The freeze frame,
// current manoeuvre and surviving headcount all make it into the document.
import { drawEmblem } from '../arena/emblem.js';

const moves = [
  'Every employee gets a package. Some assembly required.',
  'A smaller company, effective immediately.',
  'A landmark year for unsolicited mail.',
  'Attendance is mandatory. Distance is negotiable.',
  'The board goes in circles for a second consecutive quarter.',
  'An executive safety net lands on the workforce.',
  'The first wave of layoffs has two follow-up meetings.',
  'Management takes a firm grip on employee relations.',
  'A second opinion from the other wing.',
  'A dividend in the form of a shock wave.',
  'An independent review finds everything on fire.',
  'The cloud takes a personal interest in staff data.',
  'Management earns a halo, according to management.',
  'The CEO signs off on every single departure.',
  'A forty-minute deck in under two seconds.',
  'Staff retention improves under extreme voltage.'
];
const people = [
  'An intern applies for the only position left.',
  'Sales takes one last swing at a senior role.',
  'Design requests a wider margin for error.',
  'IT has a plan to turn the company off.',
  'Legal finds a loophole in the seating chart.',
  'Finance presents a compelling case for succession.',
  'Human Resources makes a few cuts of its own.',
  'After fifteen years, a founder finally gets a one-on-one.'
];

function article(s, subject) {
  const staff = s.roster[s.index];
  if (subject===1) return [staff.name, people[staff.id]];
  if (subject===2) return ['BOARD MINUTES',
    s.enemy.action==='heal' ? 'A short coffee break interrupts the succession.' :
    s.phase===2 ? 'The cloud migration meets resistance on the top floor.' :
    'A close contest for the corner office and its only chair.'];
  if (s.boss.move && s.boss.action==='attack') return [s.boss.move.name,moves[s.boss.move.id]];
  if (s.phase===2) return ['THE CLOUD', 'A leaner company. Six new wings of management.'];
  if (s.enemy.action==='attack') return ['RISK REPORT','Employee feedback reaches the executive floor.'];
  return ['STERLING VOSS', 'One chair. Eight exit interviews. No plans to stand down.'];
}

export function makeCover(ctx, parent) {
  const canvas = document.createElement('canvas');
  canvas.className = 'vf-cover';
  canvas.hidden = true;
  parent.prepend(canvas);
  let current = -1;
  function draw(subject) {
    const w = ctx.canvas.width, h = ctx.canvas.height;
    if (current===subject && w===canvas.width && h===canvas.height) return;
    current = subject;
    canvas.hidden = false;
    canvas.width = w;
    canvas.height = h;
    const c = canvas.getContext('2d');
    const {state} = ctx;
    const [kicker,headline] = article(state,subject);
    const ink = '#0b1020', gold = '#edca8b', ivory = '#fff1d4';
    const shadow = c.createLinearGradient(0,0,w*.58,0);
    for (const [t,col] of [[0,'#070c18ee'],[.36,'#0a1121de'],[.61,'#0a1121aa'],[1,'#0a112100']])
      shadow.addColorStop(t,col);
    c.fillStyle = shadow;
    c.fillRect(0,0,w,h);
    // Design coordinates 1920 x 1080. Preserve the typography on 16:10 and
    // ultrawide displays by scaling uniformly inside the left third.
    const scale = Math.min(w/1920,h/1080);
    c.translate(w*.055,h*.5);
    c.scale(scale,scale);
    c.translate(0,-540);
    const font = (size,family='Barlow Semi Condensed',weight=500) => {
      c.font = weight+' '+size+'px "'+family+'", serif';
    };
    function tracked(text,x,y,tracking,color) {
      c.fillStyle = color;
      for (const letter of text) {
        c.fillText(letter,x,y);
        x += c.measureText(letter).width + tracking;
      }
    }
    function line(x,y,length,alpha=1) {
      c.fillStyle=gold;
      c.globalAlpha=alpha;
      c.fillRect(x,y,length,1.6);
      c.globalAlpha=1;
    }
    c.fillStyle=gold;
    drawEmblem(c,36,192,72);
    font(31,'Barlow Semi Condensed',600);
    tracked('HALCYON',99,203,10,gold);
    line(340,191,164,.75);
    font(128,'Cinzel',500);
    const foil = c.createLinearGradient(0,250,48,498);
    foil.addColorStop(0,'#d7a964');
    foil.addColorStop(.34,'#ffe3a4');
    foil.addColorStop(.72,'#fff0ce');
    foil.addColorStop(1,'#c89355');
    c.fillStyle=foil;
    for (const [text,y] of [['Annual',356],['Report',469]]) {
      c.save();
      c.scale(512/c.measureText(text).width,1);
      c.fillText(text,-2,y);
      c.restore();
    }
    line(3,508,506);
    line(3,514,506,.45);

    font(23,'Barlow Semi Condensed',600);
    tracked(kicker.toUpperCase(),3,580,5,gold);
    font(38,'Barlow Semi Condensed',500);
    c.fillStyle = ivory;
    let row = '', y = 631;
    for (const word of headline.split(' ')) {
      if (c.measureText(row+word).width>498) {
        c.fillText(row,3,y);
        row='';
        y+=45;
      }
      row+=word+' ';
    }
    c.fillText(row,3,y);
    const count=state.roster.length;
    const remaining=count-state.index;
    line(3,790,504,.75);
    font(20,'Barlow Semi Condensed',600);
    tracked('HEADCOUNT',3,838,2,ivory);
    for(let i=0;i<count;i++){
      c.fillStyle = i<remaining ? gold : '#d7bc914a';
      c.fillRect(164+i*25,817,18,22);
    }
    font(31,'Cinzel',500);
    c.fillStyle=ivory;
    c.fillText(String(remaining).padStart(2,'0')+' / '+String(count).padStart(2,'0'),406,839);
    line(3,866,504,.75);
    // Faint overprint gives the chart the look of stock on paper.
    c.globalAlpha=.11;
    c.fillStyle = ink;
    for(let y=818;y<840;y+=3) c.fillRect(163,y,200,1);
    c.globalAlpha=1;
  }
  function hide() {
    current=-1;
    canvas.hidden=true;
    canvas.width=canvas.height=1;
  }
  function composite() {
    if (canvas.hidden) return ctx.canvas;
    const out=document.createElement('canvas');
    out.width=canvas.width;
    out.height=canvas.height;
    const c=out.getContext('2d',{alpha:false});
    c.drawImage(ctx.canvas,0,0);
    c.drawImage(canvas,0,0);
    return out;
  }
  return { draw, hide, composite };
}
