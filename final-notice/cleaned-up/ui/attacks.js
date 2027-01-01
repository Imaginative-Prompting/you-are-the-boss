import {moves, combos} from '../attacks/moves.js';
import {keys, pad} from '../combat/bindings.js';
import {evadeCost} from '../combat/punish.js';
import {eraser} from './frame.js';

// Inlaid brass pictograms. Each technique has its own silhouette, even where
// an input changes into a different attack partway through the anticipation.
const glyphs = [
  // Severance
  `<path d="M4 47C21 37 34 24 53 5C47 22 31 42 4 47Z M8 53Q35 47 45 32Q33 50 8 53Z M50 30L52 40L61 42L52 45L50 55L47 45L38 42L47 40Z M15 13L16 19L22 21L16 22L15 28L13 22L7 21L13 19Z"/>`,
  // Downsize
  `<path d="M26 26V23C26 19 22 17 22 12Q22 5 32 5Q42 5 42 12C42 17 38 19 38 23V26H45L50 31V37H14V31L19 26Z M14 40H50V44H14Z M6 50H58L47 53H40L38 59L33 53H30L25 58L23 53H17Z M3 30L10 38V44L4 40L7 39Z M61 30L54 38V44L60 40L57 39Z"/>`,
  // Reply All
  `<path d="M15 21H49L32 35Z M14 25L25 34L14 44Z M17 46L28 36L32 39L36 36L47 46Z M50 25V44L39 34Z M11 27H1L5 32H11Z M11 35H5L9 40H11Z M53 27H63L59 32H53Z M53 35H59L55 40H53Z M22 17L18 12H46L42 17Z M26 50L32 56L38 50Z"/>`,
  // Recall
  `<path d="M25 8H39L36 17H28Z M28 20H36L41 46L32 56L23 46Z M7 13Q14 21 22 21L20 26Q10 25 7 13Z M57 13Q50 21 42 21L44 26Q54 25 57 13Z M4 27L13 35L16 31L20 44L7 40L11 37Z M60 27L51 35L48 31L44 44L57 40L53 37Z"/>`,
  // Spin-Off
  `<path d="M17 27C23 5 54 6 60 31C60 16 46 4 30 6Q18 8 12 19L7 15L8 33Z M47 37C41 59 10 58 4 33C4 48 18 60 34 58Q46 56 52 45L57 49L56 31Z M26 18H38L40 22L38 33H26L24 22Z M22 35H42L40 40H34V43L41 46H23L30 43V40H24Z"/>`,
  // Golden Parachute
  `<path d="M6 25Q9 7 28 5Q19 12 20 25Q13 21 6 25Z M23 25Q24 11 32 5Q40 11 41 25Q32 21 23 25Z M44 25Q45 12 36 5Q55 7 58 25Q51 21 44 25Z M9 27L22 36H18L6 27Z M55 27L42 36H46L58 27Z M18 27H22L26 36H23Z M46 27H42L38 36H41Z"/>
   <path fill-rule="evenodd" d="M20 38H44V57H20Z M32 42A5.5 5.5 0 1 0 32.01 42Z M32 45A2.5 2.5 0 1 0 32.01 45Z"/>`,
  // Layoff Wave
  `<path d="M3 36L16 9L25 13L18 25L14 22L11 34L8 30Z M16 50L31 10L42 14L30 34L26 30L21 43L19 39Z M32 57L50 13L61 18L46 41L43 37L37 50L36 46Z M5 53L11 42L14 44Z M21 57L29 42L31 44Z"/>`,
  // Hostile Takeover
  `<path d="M8 32L7 23L10 17H16L17 30Z M20 29L18 14L21 10H27L28 28Z M31 28L30 10L33 6H39L40 24L37 28Z M43 22L42 12H49L54 18L53 25Z M56 29L50 41L45 47H21L10 36L24 32L28 36L42 38L44 35L30 33L28 31H39L43 25Z M21 50H45L44 56H23Z"/>`,
  // Asset Split
  `<path d="M4 10L27 20L42 44L53 54Z M9 20L26 37L13 31Z M16 35L27 40L33 48L21 43Z M60 10L37 20L34 25L38 31Z M55 20L40 35L41 36L51 31Z M48 35L43 37L45 40Z M26 39L29 42L11 54Z M32 6L36 12L32 18L28 12Z"/>`,
  // Liquidate
  `<path d="M4 37L9 14L14 37L9 42Z M50 37L55 14L60 37L55 42Z M14 45L19 32L24 45L19 50Z M40 45L45 32L50 45L45 50Z M26 49L32 35L38 49L32 56Z M20 24Q17 10 32 6Q49 6 46 23Q43 31 34 31Q25 31 26 20Q28 14 35 16Q40 17 38 23Q43 16 35 12Q22 8 20 24Z"/>`,
  // Light Audit
  `<path fill-rule="evenodd" d="M5 22L19 11H45L59 22L43 30H38L50 21L42 16H22L14 21L26 30H21Z M32 14A8 8 0 1 0 32.01 14 M32 19A3 3 0 1 0 32.01 19"/>
   <path d="M30 33H34L36 58H28Z M25 33L22 52L16 48Z M39 33L42 52L48 48Z M32 2L38 8H26Z"/>`,
  // Data Mining
  `<path d="M35 4H48L34 24H46L19 60L26 34H16Z M6 12L16 14L14 22L9 24L15 29L12 36L3 23L9 20Z M55 21L61 20L52 38L56 40L36 52L43 42L41 42Z M9 43L14 38L19 43L14 48Z"/>`,
  // Halo Effect
  `<g transform="rotate(-26 32 32)"><path fill-rule="evenodd" d="M32 20A30 12 0 1 0 32.01 20 M32 24A24 7 0 1 0 32.01 24 M32 8A20 9 0 1 0 32.01 8 M32 12A15 4 0 1 0 32.01 12 M32 38A20 9 0 1 0 32.01 38 M32 42A15 4 0 1 0 32.01 42"/></g>`,
  // Final Notice
  `<path fill-rule="evenodd" d="M20 29L27 18H37L44 29L34 51V34A5 5 0 1 0 30 34V51Z M26 6H38L36 15H28Z M5 12L16 21L15 30L21 44L9 33Z M59 12L48 21L49 30L43 44L55 33Z M7 53L29 56L32 54L35 56L57 53L44 59H20Z"/>`,
  // Death by Slides
  `<path d="M8 8H56V14H8Z M12 16H52V33H41L35 29H48V20H16V29H29L23 33H12Z M32 24L37 30L32 36L27 30Z M25 35L20 47L5 54Z M39 35L44 47L59 54Z M32 39L38 57H26Z"/>`,
  // Static Cling
  `<path d="M32 16L41 32L32 48L23 32Z M22 14L9 20L13 21L18 28L5 26L2 11L6 16Z M42 50L55 44L51 43L46 36L59 38L62 53L58 48Z M49 9L45 15L49 18L44 27L58 17L53 14L58 9Z M15 55L19 49L15 46L20 37L6 47L11 50L6 55Z M20 7H38L32 12Z M44 57H26L32 52Z"/>`
];

export function moveIcon(id) {
  return `<svg class="fn-glyph" viewBox="0 0 64 64" width="64" height="64" fill="currentColor" aria-hidden="true">${glyphs[id]}</svg>`;
}

export const tact = ['Sweep','Slam','Volley','Grab','Split','Burst','Beam','Pull'];
function keycap(value, isPad = false) {
  return `<span class="fn-kc${isPad ? ' fn-pad' : ''}${isPad && value.length === 1 ? ' fn-face' : ''}">${value}</span>`;
}
function mouse(right) {
  return `<svg class="fn-mouse" aria-label="${right ? 'Right' : 'Left'} click" width="21" height="29" viewBox="0 0 24 32">
    <rect x="2" y="1.5" width="20" height="29" rx="9" stroke="currentColor" stroke-width="2" fill="#111626"/>
    <path fill="currentColor" d="M3 14V10Q3 3 11 2V14Z"${right ? ' transform="translate(24 0) scale(-1 1)"' : ''}/>
    <path d="M2 15H22M12 2V15" stroke="currentColor" stroke-width="1.4"/>
  </svg>`;
}
function key(i, isPad, alt = '') {
  return isPad ? keycap(pad[i], true) : `${i < 2 ? mouse(i) + alt : ''}${keycap(keys[i])}`;
}

const styles = `
.fn-kc{display:inline-flex;align-items:center;justify-content:center;padding:0 6px;min-width:29px;height:29px;box-sizing:border-box;border:1.5px solid currentColor;border-radius:4px;box-shadow:inset 0 -2px #ffffff3d;background:#111626cb;line-height:1;font:600 19px/1 var(--body);letter-spacing:.03em}
.fn-pad{border-radius:8px 8px 4px 4px}
.fn-face{border-radius:50%}
.fn-glyph,.fn-mouse{display:block;flex-shrink:0}
.fn-guide{width:1260px;height:620px;font:500 22px/1.15 var(--body);color:var(--ivory)}
.fn-guide-head,.fn-guide-row{display:grid;grid-template-columns:145px 125px 490px 500px;align-items:center}
.fn-guide-head{height:40px;text-align:left;color:var(--gold);font:600 18px/1 var(--body);letter-spacing:.18em;text-transform:uppercase}
.fn-guide-head>span:nth-child(n+3){margin-left:18px}
.fn-guide-head small{margin-left:15px;text-transform:none;letter-spacing:.01em;color:#ebd6b3;font:400 20px/1 var(--body)}
.fn-guide-row{height:95px;box-sizing:border-box;border-top:1px solid #dba85c57}
.fn-guide-row>div:nth-child(-n+2),.fn-guide-head>span:nth-child(-n+2){display:flex;gap:12px;align-items:center;justify-content:center}
.fn-guide-row .fn-kc{height:34px;min-width:34px;font-size:21px}
.fn-guide-row .fn-mouse{width:25px;height:34px}
.fn-guide-move{display:flex;align-items:center;gap:16px;padding:0 18px;border-left:1px solid #dba85c45}
.fn-guide-move .fn-glyph{color:#f1c579;filter:drop-shadow(0 2px 7px #f4973647)}
.fn-guide-move b{display:flex;align-items:baseline;justify-content:space-between;font:600 23px/1.1 var(--display);margin-bottom:4px;color:var(--ivory)}
.fn-guide-move b small{font:500 18px/1 var(--body);color:#d4c19d;letter-spacing:.03em}
.fn-guide-move div{width:100%;font:400 21px/1.15 var(--body);color:#e9decc;text-wrap:pretty}
.fn-guide-chains{display:grid;grid-template-columns:270px repeat(4,1fr);align-items:center;
  height:93px;border-top:1px solid #dba85c57;text-align:center;font:400 20px/1.1 var(--body)}
.fn-guide-chains b{display:block;margin-bottom:6px;font:600 21px/1.15 var(--display)}
.fn-guide-chains>div:first-child{color:#efdfc3;font:400 19px/1.18 var(--body)}
.fn-guide-chains>div:first-child b{font:600 18px/1 var(--body);text-transform:uppercase;letter-spacing:.16em;color:#92ede1}
.fn-guide-chains>div:not(:first-child){border-left:1px solid #dba85c45}
.fn-guide-chains div div{display:flex;align-items:center;justify-content:center;gap:6px;color:#8ce4d8}
.fn-guide-chains .fn-kc{font-size:18px;min-width:28px;height:28px;padding:0 5px;color:var(--ivory)}
.fn-guide-general{display:flex;align-items:center;justify-content:space-around;box-sizing:border-box;border-top:1px solid #dba85c57;height:62px}
.fn-guide-rule{display:flex;align-items:center;justify-content:center;gap:16px;box-sizing:border-box;height:45px;border-top:1px solid #dba85c57;font:400 21px/1 var(--body);color:#fff1da}
.fn-guide-rule b{font:600 18px/1 var(--body);text-transform:uppercase;letter-spacing:.16em;color:var(--gold)}
.fn-guide-general>span{display:flex;align-items:center;gap:8px}
.fn-guide-general b{font:600 18px/1 var(--body);color:var(--gold);letter-spacing:.16em;text-transform:uppercase;margin-right:6px}
.fn-guide i{color:#ceb995;font-style:normal;font-size:18px}
`;
function entry(move) {
  return `<div class="fn-guide-move">${moveIcon(move.id)}<div><b>${move.name}
    <small>${move.windup.toFixed(2)}s</small></b>${move.tip}</div></div>`;
}
export function guide(phase = 1) {
  const el = document.createElement('div');
  const start = phase === 2 ? 8 : 0;
  const or = '<i>or</i>';
  el.className = 'fn-guide';
  el.innerHTML = `<div class="fn-guide-head">
    <span>PC</span><span>Pad</span>
    <span>Tap <small>Times show the first impact.</small></span>
    <span>Hold <small>Keep holding to delay impact.</small></span>
    </div>${[0,1,2,3].map(i => `<div class="fn-guide-row">
      <div>${key(i,false,or)}</div><div>${key(i,true)}</div>
      ${entry(moves[start+i])}${entry(moves[start+i+4])}
    </div>`).join('')}
    <div class="fn-guide-chains">
      <div><b>Combos +15%</b>Land a hit. Press the next<br>attack when it glows cyan.</div>
      ${combos.map(({name,from,to}) => `<div><b>${name}</b><div>
        ${keycap(keys[from])} → ${keycap(keys[to])} ${or}
        ${keycap(pad[from],true)} → ${keycap(pad[to],true)}
      </div></div>`).join('')}
    </div>
    <div class="fn-guide-rule"><b>You can’t dodge</b>A hit stops their swing. Strike first.</div>
    <div class="fn-guide-general">
      <span><b>Move</b>${keycap('WASD')} ${or} ${keycap('LS',true)}</span>
      <span><b>Pause</b>${keycap('ESC')}${keycap('P')} ${or} ${keycap('START',true)}</span>
      <span><b>Confirm</b>${keycap('ENTER')} ${or} ${keycap('A',true)}</span>
      <span><b>Back</b>${keycap('ESC')}${keycap(eraser)} ${or} ${keycap('B',true)}</span>
    </div>`;
  return el;
}

const hudStyle = `
.fn-cast,.fn-coach{position:absolute;pointer-events:none;color:var(--ivory);
  text-shadow:0 1px 3px #040207,0 2px 7px #040207,0 0 17px #0c0a12}
.fn-cast[hidden],.fn-coach[hidden]{display:none}
.fn-cast{width:457px;right:48px;bottom:40px}
.fn-cast:before{content:'';position:absolute;inset:-66px -54px -42px -62px;
  background:radial-gradient(ellipse at 52% 63%, #080915c4,#080b148c 42%,transparent 72%);z-index:-1}
.fn-castrow{display:flex;align-items:baseline;justify-content:space-between;
  height:37px;margin:0 12px;color:var(--ivory)}
.fn-castrow b{font:600 23px/1 var(--display);letter-spacing:.015em}
.fn-castrow span,.fn-cast .fn-castidle b{font:600 18px/1 var(--body);text-transform:uppercase;
  letter-spacing:.125em;color:#ffda96}
.fn-cast .fn-castidle{justify-content:center;gap:20px;align-items:center}
.fn-cast .fn-castidle b{color:var(--ivory)}
.fn-castidle:before{content:'';order:1;transform:rotate(45deg);height:6px;width:6px;
  background:var(--gold);box-shadow:0 0 1px 1px #704823}
.fn-castidle span{order:2}
.fn-casttime{position:relative;margin:0 12px 12px;height:5px;background:#111626db;
  border-block:1px solid #96774a;box-shadow:0 1px 5px #0b0c16}
.fn-casttime>b{position:absolute;inset:0;background:linear-gradient(90deg, #e7ac57, #ffdd8b 86%, #fff7c7);
  transform-origin:0 50%;box-shadow:0 0 8px #f99d35}
.fn-casttime>span{position:absolute;inset:0 0 0 auto;background:#ffffff15;border-left:2px solid #dec084}
.fn-castidle+.fn-casttime>span{display:none}
.fn-casttime.fn-sequence>span{background:#53ebd26b;border-left-color:#97fff3;box-shadow:0 0 6px #51ebc187}
.fn-castrow.fn-bonus b,.fn-castrow.fn-bonus span{color:#a6fff0}
.fn-casttime>i,.fn-casttime:before,.fn-casttime:after{position:absolute;display:block;
  width:8px;height:8px;transform:translate(-50%,-50%) rotate(45deg);top:50%;background:#171523;
  border:1px solid #ffe3ad;box-shadow:0 0 4px #09070c}
.fn-casttime:before,.fn-casttime:after{content:'';background:#e9ba69;z-index:1}
.fn-casttime:after{left:100%}
.fn-casttime>i.fn-struck{background:#fffbe0;box-shadow:0 0 10px 2px #f8ab55}
.fn-castidle+.fn-casttime{height:1px;background:linear-gradient(90deg,transparent,#f5d192 33%,#f5d192 67%,transparent);
  margin:2px 12px 14px;border:0}
.fn-castidle+.fn-casttime>b{display:none}
.fn-castidle+.fn-casttime:before,.fn-castidle+.fn-casttime:after{width:6px;height:6px}
.fn-castslots{display:grid;grid-template-columns:repeat(4,1fr)}
.fn-slot{text-align:center}
.fn-signet{position:relative;width:90px;height:90px;margin:auto;
  filter:drop-shadow(0 4px 6px #070711b3);transition:transform .15s ease-out}
.fn-crown,.fn-insignia{display:grid;position:absolute;inset:0;place-items:center}
.fn-crown{fill:none}
.fn-crown .fn-solid{fill:url(#fn-onyx)}
.fn-insignia .fn-glyph{height:58px;width:58px;color:#ffe3a6;filter:drop-shadow(0 1px 5px #ffac534d)}
.fn-slot-title{display:block;font:600 18px/1.2 var(--body);letter-spacing:.12em;margin:1px 0 7px;text-transform:uppercase}
.fn-binding{display:flex;align-items:center;justify-content:center;gap:7px;color:#fff6dc}
.fn-binding i{opacity:.7;font-size:16px;font-style:normal}
.fn-binding .fn-mouse,.fn-binding .fn-kc{filter:drop-shadow(0 1px 3px #070711c9)}
.fn-follow .fn-signet:after,.fn-follow .fn-signet:before{content:'';position:absolute;top:36px;left:-8px;width:10px;height:18px;
  background:#9cefdc;filter:drop-shadow(0 1px 3px #0e0e19);clip-path:polygon(0 0,100% 50%,0 100%,0 65%,36% 50%,0 35%)}
.fn-follow .fn-signet:after{left:auto;right:-8px;transform:rotate(180deg)}
.fn-follow .fn-slot-title{color:#affbe9}
.fn-follow .fn-solid{stroke:#82e5d3}
.fn-follow:not(.fn-glow) .fn-signet:before,.fn-follow:not(.fn-glow) .fn-signet:after,.fn-follow:not(.fn-glow) .fn-slot-title{opacity:.45}
.fn-follow:not(.fn-glow) .fn-solid{stroke:#5b8f8c}
.fn-glow .fn-signet{filter:drop-shadow(0 0 8px #65f4d98a);transform:scale(1.06)}
.fn-glow .fn-crown .fn-solid{stroke:#d6fff5;fill:#0a5555}
.fn-glow .fn-glyph{color:#e0fff3}
.fn-glow .fn-kc{background:#9ef9df;color:#0d2131;text-shadow:none;border-color:#f2fcff}
.fn-cast-fill{stroke-dasharray:100;stroke-dashoffset:100;stroke-width:3;
  stroke:#fffadd;filter:drop-shadow(0 0 3px #fff);opacity:0}
.fn-pressed .fn-signet{transform:scale(1.065) translateY(-2px)}
.fn-pressed .fn-cast-fill{opacity:1}
.fn-pressed .fn-crown .fn-solid{fill:url(#fn-amber)}
.fn-pressed .fn-glyph{color:#fffef2;filter:drop-shadow(0 0 5px #fea346)}
.fn-pressed .fn-kc,.fn-queued .fn-kc{background:#ffe6a4;color:#241521;
  text-shadow:none;border-color:#fff4d2;box-shadow:0 0 14px #fb944e6b}
.fn-queued .fn-crown .fn-solid{fill:#5d4835}
.fn-queued .fn-cast-fill{opacity:1;stroke-dashoffset:0}
.fn-queued .fn-slot-title{color:#ffe3a6}
.fn-blocked:not(.fn-glow) .fn-kc{border-color:#fc9e87;color:#fc9e87}
.fn-firing .fn-insignia{animation:fn-flash .21s ease-out both}
@keyframes fn-flash{from{transform:scale(1.25);filter:brightness(2);opacity:.4}to{transform:none;filter:none;opacity:1}}
.fn-coach{width:429px;left:48px;bottom:44px;padding:8px 6px 8px 21px}
.fn-coach:before{content:'';position:absolute;inset:-18px -21px -27px -53px;
  background:radial-gradient(ellipse at 34% 55%,#10111dd9,#0e0e1a99 43%,transparent 73%);z-index:-1}
.fn-coach:after{content:'';position:absolute;inset:0 auto 0 0;width:2px;
  background:linear-gradient(transparent,#dba85c 25%,#dfb771 75%,transparent)}
.fn-coach-title{display:flex;align-items:center;gap:12px;font:600 18px/1 var(--body);color:#ffd88f;
  letter-spacing:.16em;text-transform:uppercase;margin-bottom:8px}
.fn-coach-title:before{content:'';display:block;width:7px;height:7px;
  transform:rotate(45deg);background:#f5cf86;box-shadow:0 1px 3px #6c4125}
.fn-coach[data-id=heal] .fn-coach-title,.fn-coach[data-id=combo] .fn-coach-title{color:#a8fff5}
.fn-coach[data-id=heal] .fn-coach-title:before,.fn-coach[data-id=combo] .fn-coach-title:before{background:currentColor}
.fn-coach-copy{font:500 23px/1.25 var(--body);color:#fff8e6;text-wrap:pretty}
.fn-coach .fn-kc{vertical-align:bottom;margin-right:5px}
.fn-coach-copy .fn-mouse{display:inline-block;vertical-align:middle;margin-right:5px}
@media(prefers-reduced-motion:reduce){.fn-firing .fn-insignia{animation:none}.fn-signet{transition:none}}
`;

// The cut corners leave the outer points free for the charge and queue marks.
const shape = 'M45 2L71 10L80 19L88 45L80 71L71 80L45 88L19 80L10 71L2 45L10 19L19 10Z';

function crest() {
  return `<div class="fn-slot">
    <div class="fn-signet">
      <svg class="fn-crown" width="90" height="90" viewBox="0 0 90 90" aria-hidden="true">
        <path class="fn-solid" d="${shape}" stroke="url(#fn-brass)" stroke-width="2"/>
        <path d="${shape}" transform="translate(4.5 4.5) scale(.9)" stroke="#cb9954" opacity=".55"/>
        <path d="M11 20L26 9L27 12L19 15L15 24L12 25Z M11 70L26 81L27 78L19 75L15 66L12 65Z
          M79 20L64 9L63 12L71 15L75 24L78 25Z M79 70L64 81L63 78L71 75L75 66L78 65Z"
          fill="url(#fn-brass)"/>
        <path d="M45 0L48 5L45 10L42 5Z M45 90L48 85L45 80L42 85Z" fill="#f5cb87"/>
        <path d="${shape}" class="fn-cast-fill" pathLength="100"/>
      </svg>
      <div class="fn-insignia"></div>
    </div>
    <span class="fn-slot-title"></span>
    <div class="fn-binding"></div>
  </div>`;
}

const metals = `<svg width="0" height="0" aria-hidden="true" style="position:absolute"><defs>
  <linearGradient id="fn-brass" x1="0" y1="0" x2=".13" y2="1">
    <stop stop-color="#fff5cc"/><stop offset=".24" stop-color="#d19c55"/>
    <stop offset=".45" stop-color="#966939"/><stop offset=".77" stop-color="#f1d7a1"/>
    <stop offset="1" stop-color="#af7437"/>
  </linearGradient>
  <radialGradient id="fn-onyx" cx=".48" cy=".3" r=".69">
    <stop stop-color="#433442" stop-opacity=".95"/><stop offset=".7" stop-color="#211929" stop-opacity=".97"/>
    <stop offset="1" stop-color="#080c17"/>
  </radialGradient>
  <radialGradient id="fn-amber" cx=".5" cy=".37" r=".62">
    <stop stop-color="#bf7226"/><stop offset=".76" stop-color="#824120"/><stop offset="1" stop-color="#3e211f"/>
  </radialGradient>
</defs></svg>`;
function loadout(el) {
  const art = el.querySelector('.fn-insignia');
  const binding = el.querySelector('.fn-binding');
  const ring = el.querySelector('.fn-cast-fill');
  const label = el.querySelector('.fn-slot-title');
  let mode, slug, controller, bindingText, pct, name;
  return (s, i, accepts, blocked) => {
    const b = s.boss;
    const id = (s.phase === 2 ? 8 : 0) + i;
    const active = b.move?.slot === i;
    const held = active && b.move.charged;
    const show = id + (held ? 4 : 0);
    const queued = b.queued === i && accepts;
    const follow = !queued && b.canCombo?.to === i;
    const open = follow && (!b.move || b.actionTime >= b.move.duration - .30);
    const next = 'fn-slot' + (active ? ' fn-pressed' : '') +
      (queued ? ' fn-queued' : blocked && b.queued === i ? ' fn-blocked' : '') +
      (open ? ' fn-follow fn-glow' : follow ? ' fn-follow' : '') +
      (held ? ' fn-firing' : '');
    if (slug !== show) {
      slug = show;
      art.innerHTML = moveIcon(show);
    }
    const bind = s.pad ? pad[i] : keys[i];
    if (controller !== !!s.pad || bindingText !== bind) {
      controller = !!s.pad;
      bindingText = bind;
      binding.innerHTML = key(i,controller,'<i>/</i>');
    }
    if (mode !== next) {
      mode = next;
      el.className = mode;
    }
    const title = queued ? 'Queued' : follow ? open ? 'Combo' : 'Next' : tact[id % 4 + (id >= 8 ? 4 : 0)];
    if (title !== name) {
      label.textContent = name = title;
    }
    const progress = active ? (b.held || b.charge > 0) && !held ? Math.round((1-b.charge) * 100) : 0 : '';
    if (pct !== progress) {
      pct = progress;
      ring.style.strokeDashoffset = pct;
    }
  };
}

function timeline(el) {
  const row = el.querySelector('.fn-castrow');
  const name = row.querySelector('b');
  const status = row.querySelector('span');
  const track = el.querySelector('.fn-casttime');
  const fill = track.querySelector('b');
  const buffer = track.querySelector('span');
  const slots = Array.from(el.querySelectorAll('.fn-slot'),loadout);
  let current, label, stop, marks = [], count, title, combo;
  return s => {
    const b = s.boss;
    const m = b.move || null;
    const accepts = !!m && !!b.bufferAccepted;
    const blocked = !!m && b.queued >= 0 && !accepts;
    if (m !== current) {
      current = m;
      row.classList.toggle('fn-castidle', !m);
      if (m) buffer.style.width = (30 / m.duration) + '%';
      marks.forEach(mark => mark.remove());
      marks = (m?.hits || []).map(hit => {
        const mark = document.createElement('i');
        mark.style.left = (100 * hit.at / m.duration) + '%';
        track.append(mark);
        return mark;
      });
      count = null;
    }
    const landed = !!b.combo && !!b.canCombo;
    const text = !m ? 'Tap to attack' : landed ? b.combo.name : m.name;
    if (title !== text) {
      name.textContent = title = text;
      row.classList.toggle('fn-bonus',landed);
    }
    if (combo !== b.canCombo) {
      combo = b.canCombo;
      track.classList.toggle('fn-sequence',!!combo);
    }
    if (m) {
      const pct = Math.min(1,b.actionTime/m.duration).toFixed(3);
      if (pct !== stop) {
        stop = pct;
        fill.style.transform = 'scaleX(' + pct + ')';
      }
      if (count !== b.hitIndex) {
        count = b.hitIndex;
        marks.forEach((mark,i) => mark.classList.toggle('fn-struck',i < count));
      }
    }
    const next = !m ? 'Hold for 4 more'
      : blocked ? 'Too early'
      : landed ? 'Combo +15%'
      : b.hitIndex === m.hits.length ? 'Recovery'
      : b.delaying ? 'Delaying'
      : b.hitIndex ? 'Striking'
      : m.charged ? b.delay >= .22 ? 'Full delay' : 'Charged'
      : 'Windup';
    if (label !== next) status.textContent = label = next;
    for (let i=0;i<4;i++) slots[i](s,i,accepts,blocked);
  };
}

// Share each tip once per duel. The board only responds to what staff have
// actually seen (state.read), so advice can be used to bait a learned response.
function coach(ctx, el) {
  const title = el.querySelector('.fn-coach-title');
  const copy = el.querySelector('.fn-coach-copy');
  const shown = new Set();
  // Two basics are for newcomers: a few times on the first runs, then never again.
  const told = {dodge:0, tired:0, cloud:0};
  // Hardly anybody reaches the second form on the very first call.
  const newForm = !ctx.state.seen?.transform;
  const teach = (s,id) => (s.practice || s.run <= 3) && told[id] < 3 && !shown.has(id);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let entry, lastPhase, timer = 0, rolls = 0, device, now, tip, learned = false;
  let early = false, landed = false, tired = false, blocked = false;
  function show(id, heading, text, duration = 4) {
    shown.add(id);
    if (id in told) told[id]++;
    now = el.dataset.id = id;
    title.textContent = heading;
    copy.innerHTML = text;
    el.hidden = false;
    timer = duration;
    if (!motion.matches && id !== 'heal') {
      el.animate([{opacity:0,transform:'translateX(-10px)'},{opacity:1,transform:'none'}],{duration:210});
    }
  }
  const unmiss = ctx.on('miss', ({target, reason}) => {
    if (target !== 'enemy') return;
    if (reason === 'roll') rolls++;
    if (reason === 'block') blocked = true;
  });
  function update(s,dt) {
    const b = s.boss, e = s.enemy;
    const reset = s.ai || s.roster?.[s.index] || s;
    if (entry !== reset || lastPhase !== s.phase) {
      entry = reset;
      lastPhase = s.phase;
      shown.clear();
      timer = rolls = 0;
      early = landed = tired = blocked = false;
      now = tip = '';
      el.hidden = true;
    }
    const changed = device !== s.pad;
    device = s.pad;
    // Interrupt the lesson as soon as a real drink begins. The prompt must
    // also disappear after an interrupt, an escape or the end of a sip.
    if (e?.action === 'heal') {
      if (now !== 'heal' || changed || el.hidden) {
        show('heal','Coffee break',`${key(2,device)} Tap to interrupt the drink.`);
      }
      return;
    }
    if (b.canCombo) landed = true;
    if (b.canCombo && b.combo) learned = true;
    if (b.queued >= 0 && b.move && !b.bufferAccepted) early = true;
    if (e && e.stamina < evadeCost(s)) tired = true;
    if (now === 'heal' || (now === 'read' && tip !== s.read?.tip) || changed) timer = 0;
    timer -= dt;
    if (timer > 0) {
      if (el.hidden) el.hidden = false;
      return;
    }
    if (!el.hidden) el.hidden = true;
    now = '';
    if (s.phase === 2 && (s.practice || newForm && told.cloud < 2) && !shown.has('cloud')) {
      show('cloud','The Cloud','You move faster now. The same buttons have eight new attacks.');
    } else if ((s.practice || s.index === 0) && !shown.has('move')) {
      show('move','Movement',`${keycap(device ? 'LS' : 'WASD',device)} Move around your target.<br>You aim automatically.`,3.3);
    } else if ((s.practice || s.index === 0) && teach(s,'dodge')) {
      show('dodge','You can’t dodge','A hit stops their swing.<br>Strike first.');
    } else if (blocked && !shown.has('guard')) {
      show('guard','Blocked',`${key(3,device)} ${s.phase === 2 ? 'Pull' : 'Grab'} them. A guard can’t stop that.`);
    } else if (early && !shown.has('queue')) {
      show('queue','Too early','Press the next attack just as this one ends.');
    } else if (tired && teach(s,'tired')) {
      show('tired','Exhausted','Below the notch in their stamina bar, they can’t roll away. Strike then.');
    } else if (landed && !learned && !shown.has('combo')) {
      show('combo','Combos +15%','After a hit, press the next attack when it glows cyan.');
    } else if (s.read?.tip && !shown.has(s.read.tip)) {
      tip = s.read.tip;
      shown.add(tip);
      show('read','They’re watching',tip);
    } else if (s.index === 3 && s.phase === 1 && !shown.has('beam')) {
      show('beam','IT department','Strafe sideways as the keyboard beam lines up.');
    } else if (rolls >= 2 && !shown.has('roll')) {
      show('roll','Punish a roll','Hold your attack. Let them roll early, then catch the landing.');
    } else if (s.practice && !shown.has('delay')) {
      show('delay','Fine timing','Keep holding to delay the first hit. Release early to catch a late roll.');
    }
  }
  return {update, dispose:unmiss};
}

export function init(ctx,ui) {
  ui.style(styles + hudStyle);
  const el = document.createElement('section');
  el.className = 'fn-cast';
  el.setAttribute('aria-label','Attacks');
  el.hidden = true;
  el.innerHTML = `${metals}
    <div class="fn-castrow"><b></b><span></span></div>
    <div class="fn-casttime"><b></b><span></span></div>
    <div class="fn-castslots">${crest().repeat(4)}</div>`;
  const hint = document.createElement('aside');
  hint.className = 'fn-coach';
  hint.hidden = true;
  hint.innerHTML = '<div class="fn-coach-title"></div><div class="fn-coach-copy"></div>';
  ui.root.append(el,hint);
  const paint = timeline(el);
  const tips = coach(ctx,hint);
  function update(dt) {
    const s = ctx.state;
    if (s.mode !== 'fight' || !s.boss) {
      if (!el.hidden) hint.hidden = el.hidden = true;
      return;
    }
    if (el.hidden) el.hidden = false;
    paint(s);
    tips.update(s,dt);
  }
  return {update, dispose(){tips.dispose?.();el.remove();hint.remove()}};
}
