import { panelFrame, keycap, escapeKeys, dpad } from './frame.js';
import { moveIcon } from './attacks.js';
import { moves } from '../attacks/moves.js';
import { drawAvatar } from '../meeting/portraits.js';
import { honors, incidents, trackCareer } from './career.js';
import { attireCatalog, attireCount } from './wardrobe.js';

const pages = ['Honors', 'Personnel', 'Techniques', 'Incidents', 'Attire'];
const reports = [
  'Pip rolls at the first sign of trouble. Hold a sweep to catch the second tumble.',
  'Dex always has one more pitch. Start a heavy swing as the second hit lands.',
  'Iris commits to a straight line. Spin as the stylus comes forward.',
  'Strafe Omar’s beam. Sweep when he rushes in.',
  'Vera delays the second ruling. Interrupt it and expect a quicker reply.',
  'Cal blocks with his case. Grab through it before he can collect interest.',
  'Mae slips out of the first attack. Hold a sweep right after it to catch her.',
  'Noel keeps one roll in reserve. Strike quickly the moment his swing ends.',
];

// Hand-engraved symbols for the service medals, drawn on a 48-unit plate.
const marks = {
  exit: 'M4 4H28V14H24V8H8V40H24V34H28V44H4Z M13 21H33V15L45 24L33 33V27H13Z M11 11L20 14V36L11 38Z',
  late: 'M9 4H39V8H9Z M9 40H39V44H9Z M12 10H16V14Q16 18 24 22Q32 18 32 14V10H36V14Q36 19 28 24Q36 29 36 34V38H32V34Q32 30 24 26Q16 30 16 34V38H12V34Q12 29 20 24Q12 19 12 14Z M18 14H30L24 19Z M17 38L24 31L31 38Z',
  break: 'M4 10H32V15H41L44 18V27L39 31H31L28 35H10L5 29Z M32 19V27H37L40 25V19Z M3 38H41L37 42H7Z M14 16L19 21L24 16L27 19L22 24L27 29L24 32L19 27L14 32L11 29L16 24L11 19Z',
  grip: 'M4 12L17 4L21 9L8 22Z M27 9L31 4L44 12L40 22Z M11 23L22 12H28L19 21L22 24L29 19L41 30L38 34L32 29L30 31L36 36L32 39L26 34L24 36L29 41L24 44L7 27Z M26 18L31 13L40 23L37 24L30 16Z',
  clean: 'M24 3L42 10L40 26Q37 37 24 45Q11 37 8 26L6 10Z M24 8L11 13L13 25Q15 33 24 39Q33 33 35 25L37 13Z M24 11L27 20L34 22L27 25L24 35L21 25L14 22L21 20Z',
  skills: 'M24 1L31 12L24 20L17 12Z M24 47L31 36L24 28L17 36Z M1 24L12 17L20 24L12 31Z M47 24L36 17L28 24L36 31Z M24 21L27 24L24 27L21 24Z',
  cloud: 'M24 8L30 18L24 42L18 18Z M1 8L16 13L14 18L6 16Z M47 8L32 13L34 18L42 16Z M7 19L16 21L17 26L10 24Z M41 19L32 21L31 26L38 24Z M12 27L18 29L21 37L15 33Z M36 27L30 29L27 37L33 33Z M13 6L24 2L35 6L24 8Z',
  margin: 'M3 15L11 7H18L24 14L30 7H37L45 15V22H31L27 16L21 27L18 21H3Z M4 25H16L21 35L27 24L29 26H43L24 44Z',
  extra: 'M24 3A21 21 0 1 1 23.99 3Z M24 7A17 17 0 1 1 23.99 7Z M22 11H26V23L35 29L33 33L22 26Z M23 37H25V40H23Z M9 23H12V25H9Z M36 23H39V25H36Z',
  all: 'M4 15H44V39H4Z M8 19V35H40V19Z M16 12V6H32V12H28V10H20V12Z M10 21H19L22 25H26L29 21H38V24L33 29H15L10 24Z M20 31H28V33H20Z',
  board: 'M3 17L24 4L45 17Z M4 20H44V24H4Z M8 26H13V37H8Z M17 26H22V37H17Z M26 26H31V37H26Z M35 26H40V37H35Z M4 39H44L46 43H2Z M24 9L20 14H28Z',
  alone: 'M2 12L14 21L24 6L34 21L46 12L40 34H8Z M9 37H39V42H9Z M24 15L20 23L24 29L28 23Z M4 7L7 10L4 13L1 10Z M44 7L47 10L44 13L41 10Z',
  glass: 'M4 4H44V44H4Z M8 8H18L22 20L8 28Z M22 8H40L31 17L25 18Z M40 13V37L29 26Z M10 40L20 30L29 40Z M8 33L14 30L8 36Z M25 32L29 28L37 40H33Z',
  desks: 'M9 5H39V23H9Z M13 9H35V19H13Z M21 25H27V28H21Z M2 30H46V34H43V44H39V34H9V44H5V34H2Z M29 36H37V40H29Z',
  lift: 'M4 4H44V44H4Z M8 8V40H22V8Z M26 8V40H40V8Z M10 22L15 14L20 22H17V31H13V22Z M28 26L33 34L38 26H35V17H31V26Z',
  pine: 'M24 2L36 16H30L41 28H34L44 39H27V46H21V39H4L14 28H7L18 16H12Z M24 11L31 20L24 17L17 20Z M24 22L35 32L24 28L13 32Z',
  paper: 'M8 4H30L40 14V44H8Z M12 8V40H36V18H26V8Z M16 13H22V16H16Z M16 21H32V24H16Z M16 27H32V30H16Z M16 33H26V36H16Z',
  light: 'M22 2H26V11L30 15V21L26 24V27Q34 27 36 18H42Q40 28 35 29V33L32 39L29 33V31H19V33L16 39L13 33V29Q7 28 6 18H12Q14 27 22 27V24L18 21V15L22 11Z M20 34H28L24 46Z M6 14L9 7L12 14Z M36 14L39 7L42 14Z',
  button: 'M8 24V16L14 11H34L40 16V24Z M4 27H44V38H4Z M8 31V34H40V31Z M22 2H26V8H22Z M3 8L6 5L11 10L8 13Z M45 8L42 5L37 10L40 13Z',
  crash: 'M4 6H8V40H44V44H4Z M12 10L22 20L27 15L38 26L43 21V35H29L34 30L27 23L22 28L12 18Z',
  data: 'M4 10Q4 4 24 4Q44 4 44 10Q44 16 24 16Q4 16 4 10Z M4 14Q7 19 24 19Q41 19 44 14V23Q39 27 24 27Q9 27 4 23Z M4 27Q8 30 24 30Q40 30 44 27V38Q38 44 24 44Q10 44 4 38Z M12 34H20V38H12Z',
};

function medal(id, earned) {
  return `<svg class="fncr-seal" viewBox="0 0 100 110" fill="currentColor" aria-hidden="true">
    ${earned ? `<path d="M25 47V100L42 91L50 108L58 91L75 100V47Z" fill="#83354a"/>
     <path d="M30 65V93L44 85L50 99L56 85L70 93V65" stroke="currentColor" stroke-width="2" fill="none"/>` : ''}
    <g transform="translate(0 ${earned ? 0 : 8})">
      <path d="M50 0L86 20L92 57L69 86H31L8 57L14 20Z" fill="#13182a" stroke="currentColor" stroke-width="2"/>
      <path d="M50 1L86 20L73 25Z M86 20L92 57L81 51Z M92 57L69 86L64 72Z M69 86H31L36 72Z M31 86L8 57L19 51Z M8 57L14 20L27 25Z M14 20L50 1V14Z" opacity=".58"/>
      <circle cx="50" cy="45" r="33" opacity=".5" stroke="currentColor" stroke-width="2" fill="none"/>
      <circle cx="50" cy="45" r="29" opacity=".13"/>
      <path d="${marks[id] || marks.skills}" fill-rule="evenodd" transform="translate(26 21)"/>
    </g></svg>`;
}

function plaques(data) {
  return `<div class="fncr-plaques">${honors.map(([id, title, goal]) => {
    const earned = data.earned[id];
    const secret = id === 'extra' && !earned;
    const detail = secret ? 'Stay past the ninth call.' : goal;
    const label = earned ? '<small>' + (earned.fresh ? 'New &nbsp; / &nbsp; ' : '') + 'Call ' + earned.call + '</small>' : '';
    return `<article class="fncr-plaque ${earned ? 'fncr-earned' : ''} ${earned?.fresh ? 'fncr-new' : ''}">
      ${medal(id, !!earned)}<div>${label}<b>${secret ? 'Off the Clock' : title}</b><span>${detail}</span></div>
    </article>`;
  }).join('')}</div>`;
}

function facilities(data) {
  return `<div class="fncr-plaques fncr-incidents">${incidents.map(([id, title, goal, reply], index) => {
    const earned = data.earned[id];
    const status = earned ? (earned.fresh ? 'New &nbsp; / &nbsp; ' : '') + 'Call ' + earned.call : 'Open';
    return `<article class="fncr-report ${earned ? 'fncr-filed' : ''} ${earned?.fresh ? 'fncr-new' : ''}">
      <div>
        <svg width="44" height="44" viewBox="0 0 48 48" fill="currentColor" fill-rule="evenodd" aria-hidden="true">
          <path d="${marks[id] || marks.skills}"/>
        </svg>
        <div><small>Case 0${index + 1} &nbsp; / &nbsp; ${status}</small><b>${title}</b></div>
      </div>
      <span>${goal}</span>${earned ? `<q>${reply}</q>` : ''}
    </article>`;
  }).join('')}</div>`;
}

function personnel(data, roster) {
  return `<div class="fncr-roster">${roster.map(({name, job, color, weapon}, i) => {
    const stat = data.staff[i];
    const best = stat.best ? ' &nbsp; · &nbsp; Best ' + (stat.best / 1000).toFixed(2) + 's' : '';
    const dossier = stat.faced ? reports[i] : `Reach duel ${i + 1} to unlock the scouting report.`;
    return `<article class="fncr-file ${stat.faced ? 'fncr-met' : ''}" style="--agent:${stat.faced ? color : '#8d97ac'}">
      <div class="fncr-face">${stat.faced ? '<canvas data-person="' + i + '" width="160" height="168"></canvas>' : '0' + (i+1)}</div>
      <div><small>${job} &nbsp; / &nbsp; ${weapon}</small>
        <div class="fncr-name"><b>${name}</b><em>${stat.faced ? stat.wins + 'W &nbsp; ' + stat.losses + 'L' + best : ''}</em></div>
        <span>${dossier}</span></div>
    </article>`;
  }).join('')}</div>`;
}

function techniques(data) {
  const columns = [1, 2].map(phase => {
    const list = moves.filter(m => m.phase === phase);
    return `<div><div class="fncr-move fncr-legend"><b>Form ${phase === 1 ? 'I' : 'II'}</b><span>Casts</span><span>Landed</span><span>Accuracy</span></div>
      ${list.map(move => {
        const {casts, landed} = data.skills[move.id];
        const rate = casts ? Math.round(100 * landed / casts) : 0;
        return `<div class="fncr-move ${landed ? 'fncr-landed' : ''}">
          <div>${moveIcon(move.id)}${move.name}</div>
          <span>${casts}</span><span>${landed}</span>
          <span>${casts ? rate + '%' : '–'}<i style="--rate:${rate}%"></i></span>
        </div>`;
      }).join('')}</div>`;
  });
  return '<div class="fncr-skills">' + columns.join('') + '</div>';
}

function bestRun(state) {
  if (!(state.bestTime > 0)) return 'Best run &nbsp;' + state.best + ' / 8';
  const ticks = Math.floor(state.bestTime * 10);
  const minutes = Math.floor(ticks / 600);
  const seconds = String(Math.floor(ticks / 10) % 60).padStart(2, '0');
  return `Fastest &nbsp;${minutes}:${seconds}.${ticks % 10}`;
}

export function init(ctx, ui) {
  const { state } = ctx;
  ui.style(styles);
  const { root, header, body, footer } = panelFrame(ui, 'Career');
  root.style.display = 'none';
  const toast = document.createElement('aside');
  toast.className = 'fncr-toast';
  toast.setAttribute('aria-live', 'polite');
  ui.root.append(toast);
  function celebrate([id, title,, reply], count) {
    toast.innerHTML = `<div class="fncr-award">${medal(id, true)}
      <div><small>${reply ? 'Incident filed' : 'Career honor'}${count === 1 ? '' : ' &nbsp; + ' + (count - 1) + ' more'}</small><b>${title}</b></div>
    </div>`;
  }
  const career = trackCareer(ctx, celebrate);
  const { data } = career;
  let visible = false, current = 0, lastPad;
  const buttons = pages.map((label, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'fncr-tab';
    button.textContent = label;
    button.onclick = () => select(index);
    header.append(button);
    return button;
  });
  header.classList.add('fncr-tabs');
  const fresh = list => list.some(([id]) => data.earned[id]?.fresh);
  const tally = list => list.filter(([id]) => data.earned[id]).length + ' / ' + list.length;
  function controls() {
    lastPad = !!state.pad;
    const nav = lastPad ? keycap(dpad(false), true) : keycap('←') + keycap('→');
    const count = current === 0 ? tally(honors) + ' honors'
      : current === 1 ? data.staff.filter(r => r.faced).length + ' / 8 files'
      : current === 2 ? data.skills.filter(m => m.landed).length + ' / 16 moves landed'
      : current === 3 ? tally(incidents) + ' incidents'
      : attireCount(state) + ' / 6 suits';
    footer.innerHTML = `<span>${nav} Change page</span><span class="fncr-privacy">Practice is off the record.</span><div class="fncr-summary">
      <strong>${count}</strong><span>${bestRun(state)}</span><span>Wins &nbsp;${state.wins}</span></div>
      <button type="button" class="fncr-return">${lastPad ? keycap('B', true) : escapeKeys} Back</button>`;
    footer.lastElementChild.onclick = close;
  }
  function display() {
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', i === current ? 'true' : 'false'));
    body.innerHTML = current === 0 ? plaques(data)
      : current === 1 ? personnel(data, state.roster)
      : current === 2 ? techniques(data)
      : current === 3 ? facilities(data)
      : attireCatalog(state);
    if (current === 0) career.acknowledge(honors);
    if (current === 3) career.acknowledge(incidents);
    buttons[0].classList.toggle('fncr-unread', fresh(honors));
    buttons[3].classList.toggle('fncr-unread', fresh(incidents));
    if (current === 1) {
      body.querySelectorAll('canvas').forEach(canvas => {
        drawAvatar(canvas.getContext('2d'), +canvas.dataset.person, 'transparent');
      });
    }
    controls();
  }
  function close() {
    ui.sound('back');
    ui.open();
    update();
  }
  root.onclick = e => { if (e.target === root) close(); };
  function select(index) {
    if (index === current) return;
    ui.sound('move');
    current = (pages.length + index) % pages.length;
    display();
  }
  function nav(key) {
    // Input events can be dispatched before the next animation frame.
    if (!visible) update();
    if (root.contains(document.activeElement)) document.activeElement.blur();
    header.classList.add('fncr-keyboard');
    if (current === 4 && ui.changeSuit && (key === 'up' || key === 'down')) {
      if (attireCount(state) > 1) {
        ui.changeSuit(key === 'up' ? -1 : 1);
        display();
      }
      return;
    }
    if (key === 'back') close();
    if (key === 'left' || key === 'up') select(current - 1);
    if (key === 'confirm' || key === 'right' || key === 'down') select(current + 1);
  }
  header.onpointermove = () => header.classList.remove('fncr-keyboard');
  function update() {
    if (state.mode !== 'victory' && toast.firstChild) toast.replaceChildren();
    if (visible !== (ui.panel === 'career')) {
      visible = !visible;
      root.style.display = visible ? '' : 'none';
      if (visible) {
        current = !fresh(honors) && fresh(incidents) ? 3 : 0;
        display();
      }
    }
    if (visible && lastPad !== !!state.pad) controls();
  }
  return { nav, update, dispose() { career.dispose(); root.remove(); toast.remove(); } };
}

const styles = `
.fnf-header.fncr-tabs {display:flex; align-items:center; justify-content:flex-end; gap:12px; padding-top:14px; width:940px}
.fncr-tab {position:relative; min-width:132px; padding:17px 19px; color:#d2cad6; text-transform:uppercase;
  font:600 23px/1.15 var(--body); letter-spacing:.14em; transition:color .16s}
.fncr-tab.fncr-unread::after {content:""; position:absolute; top:16px; right:3px; width:8px; height:8px;
  transform:rotate(45deg); background:#ffcd89; box-shadow:0 0 9px #ffae37}
.fncr-tabs:not(.fncr-keyboard) .fncr-tab:hover, .fncr-tab[aria-pressed=true] {color:#ffe1a1; background:linear-gradient(0deg,#dda45a21,transparent)}
.fncr-tab[aria-pressed=true]::before {content:""; position:absolute; bottom:0; left:0; width:100%; height:2px;
  background:linear-gradient(to right,transparent,var(--gold),transparent)}
.fncr-tab[aria-pressed=true]::after {content:""; position:absolute; bottom:-4px; left:calc(50% - 5px); height:10px;
  width:10px; background:#ffe4ac; transform:rotate(45deg); box-shadow:0 0 14px #ffae37}
.fncr-plaques, .fncr-roster, .fncr-skills {display:grid; width:100%; height:100%; grid-template-columns:repeat(3,1fr);
  gap:14px; animation:fncr-open .2s ease-out both}
.fncr-plaques,.fncr-roster {grid-template-rows:repeat(4,1fr)}
.fncr-plaques.fncr-incidents {grid-template-rows:repeat(3,1fr)}
.fncr-report {position:relative; padding:17px 20px; background:linear-gradient(107deg,#8fa0c512,#7a83a508);
  border:1px solid #a9acc433; color:#959fb9; border-left:3px solid #8591a765}
.fncr-report.fncr-filed {border-color:#dcb46266; border-left-color:#f7c881; color:#f2ca86;
  background:linear-gradient(105deg,#cb92441d,#e3be8404)}
.fncr-report>div {display:flex; align-items:center; gap:15px}
.fncr-report small {display:block; font:600 17px/1.2 var(--body); text-transform:uppercase; letter-spacing:.14em}
.fncr-report b {display:block; font:600 23px/1.3 var(--display); color:#e8e2da}
.fncr-filed b {color:var(--ivory)}
.fncr-report span,.fncr-report q {display:block; margin-top:10px; font:400 21px/1.16 var(--body); color:#d0d0da}
.fncr-report q {margin-top:8px; color:#f4d9ae}
.fncr-roster {grid-template-columns:repeat(2,1fr); grid-auto-flow:column}
.fncr-plaque,.fncr-file {position:relative; display:flex; align-items:center; gap:14px; padding:0 18px 0 13px;
  border:1px solid #afadb533; background:linear-gradient(110deg,#a3afca0d,#a3afca05)}
.fncr-plaque b,.fncr-award b,.fncr-file b {display:block; font:600 23px/1.2 var(--display); color:#e8e2da}
.fncr-plaque span,.fncr-file span {display:block; color:#c2c3cd; font:400 21px/1.18 var(--body); margin-top:6px}
.fncr-plaque small,.fncr-award small,.fncr-file small {display:block; margin-bottom:5px; font:600 17px/1 var(--body);
  text-transform:uppercase; letter-spacing:.15em; color:#edc57d}
.fncr-seal {display:block; width:85px; height:96px; flex-shrink:0; color:#8790a7}
.fncr-earned {border-color:#dcb46266; background:linear-gradient(115deg,#dd964e26,#fff4d106)}
.fncr-earned b,.fncr-award b {color:var(--ivory)}
.fncr-earned span,.fncr-met span {color:#efdfce}
.fncr-earned .fncr-seal,.fncr-award .fncr-seal {color:#f9ce7d; filter:drop-shadow(0 1px 8px #f3933e44)}
.fncr-new::before {content:""; position:absolute; inset:0; background:linear-gradient(116deg,transparent 42%,#ffe7aa1f,transparent 58%);
  background-size:250% 100%; animation:fncr-glint 1.55s .18s ease-out both}
.fncr-face {display:flex; justify-content:center; align-items:center; width:108px; height:116px; flex-shrink:0;
  border:1px solid var(--agent); background:radial-gradient(circle at 50% 98%,color-mix(in srgb,var(--agent) 26%,transparent),transparent);
  color:var(--agent); overflow:hidden; font:500 38px var(--display)}
.fncr-face canvas {display:block; width:100%; height:100%; object-fit:cover}
.fncr-file>div:last-child {flex:1}
.fncr-file small {color:var(--agent)}
.fncr-name {display:flex; align-items:center; justify-content:space-between}
.fncr-name em {font:500 18px var(--body); color:#edc57d; font-variant-numeric:tabular-nums}
.fncr-skills {grid-template-columns:1fr 1fr; gap:50px; font:500 23px/1 var(--body)}
.fncr-move {display:grid; align-items:center; height:70px; grid-template-columns:1fr 75px 92px 123px;
  border-top:1px solid #dba85c38; color:#d8d5de}
.fncr-move>div {display:flex; align-items:center; gap:17px}
.fncr-move span {text-align:center; font-variant-numeric:tabular-nums}
.fncr-move svg {width:45px; height:45px; color:#8990a9}
.fncr-move.fncr-landed {color:var(--ivory)}
.fncr-landed svg {color:#f5c678; filter:drop-shadow(0 2px 6px #f3933e42)}
.fncr-move i {display:block; margin:5px 10px 0; height:4px;
  background:linear-gradient(to right,#f5c678 var(--rate),#ffffff16 var(--rate))}
.fncr-legend {height:54px; border:0; text-transform:uppercase; letter-spacing:.09em; color:var(--gold); font:600 18px/1 var(--body)}
.fncr-legend b {font:500 27px/1 var(--display); color:#ffdf9e}
.fncr-privacy,.fncr-summary,.fncr-return {white-space:nowrap}
.fnf-footer:has(.fncr-return) {gap:26px}
.fncr-return:hover,.fncr-return:hover .fnf-key {color:white; border-color:var(--gold)}
.fncr-privacy {color:#b8b8ca; font:400 20px var(--body)}
.fncr-summary {display:flex; align-items:center; margin-left:auto; font:600 20px/1.1 var(--body);
  letter-spacing:.09em; text-transform:uppercase; color:#e6d9ce; gap:26px}
.fncr-summary strong {font-weight:600; color:#f4c67c}
.fncr-summary span {padding-left:26px; border-left:1px solid #dca55b80}
.fncr-toast {position:absolute; left:52px; top:143px; z-index:7; pointer-events:none}
.fncr-award {display:flex; align-items:center; gap:14px; width:440px; padding:7px 14px;
  background:linear-gradient(90deg,#131728f7 50%,#131728cd 83%,transparent);
  border-block:1px solid transparent; border-image:linear-gradient(to right,var(--gold),transparent) 1;
  animation:fncr-celebrate 2.42s ease both}
.fncr-award .fncr-seal {width:67px; height:74px}
.fncr-award b {font-size:27px}
@keyframes fncr-open {from{opacity:0;transform:translateY(5px)} to{opacity:1;transform:none}}
@keyframes fncr-celebrate {0%,6%{opacity:0;transform:translateX(-30px)} 18%,86%{opacity:1;transform:none} 100%{opacity:0}}
@keyframes fncr-glint {from{background-position:100% 0} to{background-position:0 0}}
.fns-reduced :is(.fncr-plaques,.fncr-roster,.fncr-skills,.fncr-award) {animation:none}
.fns-reduced .fncr-new::before {display:none}
@media (prefers-reduced-motion:reduce) {.fncr-new::before,.fncr-plaques,.fncr-roster,.fncr-skills,.fncr-award{animation:none}}
`;
