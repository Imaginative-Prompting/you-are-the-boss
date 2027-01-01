import { emblemPath } from '../arena/emblem.js';
import { createWardrobe } from './wardrobe.js';
import { dpad } from './frame.js';

const finish = new URL('title.webp', import.meta.url).href;
// Engraved capitals for the two-line title. The vertical strokes follow the
// tapered columns of the office. After changing the outlines or spacing, use
// notes/title.py to rebake the brushed finish from these paths.
const capitals = {
  F:'M0 0H77L80 19L70 9L60 6H25V46H56L65 40V58L56 52H25V94L37 100H0L9 94V6Z',
  I:'M0 0H37L27 6V94L37 100H0L10 94V6Z',
  N:'M0 0H25L81 73V6L70 0H97L88 6V104H86L16 14V94L27 100H0L9 94V7Z',
  A:'M-2 100L6 94L45 -5H48L88 94L97 100H60L70 94L61 71H23L14 94L25 100ZM26 64H58L42 22Z',
  L:'M0 0H38L26 6V94H57L69 91L80 78L75 100H0L9 94V6Z',
  O:'M51 -2C81 -2 102 16 102 49C102 81 81 102 51 102C21 102 0 83 0 51C0 19 21 -2 51 -2ZM48 4C28 4 19 19 19 46C19 75 31 96 54 96C74 96 83 81 83 54C83 24 71 4 48 4Z',
  T:'M2 0H86L89 21L79 9L70 6H52V94L64 100H24L36 94V6H18L9 9L-1 21Z',
  C:'M90 6L92 29L81 15C73 7 66 4 53 4C30 4 19 23 19 48C19 74 32 96 57 96C70 96 78 91 82 85L94 70L90 94Q74 102 54 102C23 102 0 83 0 50C0 19 21 -2 56 -2Q77 -2 90 6Z',
  E:'M0 0H76L79 19L69 9L59 6H25V45H54L64 39V57L54 51H25V94H58L70 91L81 78L76 100H0L9 94V6Z',
};
function word(name, x) {
  return [...name].map((letter, i) =>
    `<path fill-rule="evenodd" transform="translate(${x[i]},0)" d="${capitals[letter]}"/>`).join('');
}
function title() {
  return `<svg viewBox="0 0 850 408" role="img" aria-label="Final Notice">
    <defs>
      <linearGradient id="fn-type-gold" x2="0" y2="1">
        <stop stop-color="#fffce9"/><stop offset=".23" stop-color="#fff2c8"/>
        <stop offset=".57" stop-color="#e4bd7e"/><stop offset=".69" stop-color="#d6a45f"/>
        <stop offset=".92" stop-color="#ffe3a3"/><stop offset="1" stop-color="#ffd488"/>
      </linearGradient>
      <linearGradient id="fn-type-edge" x2=".32" y2="1">
        <stop stop-color="#fffdee"/><stop offset=".52" stop-color="#ffedc4"/>
        <stop offset="1" stop-color="#ba8242"/>
      </linearGradient>
      <linearGradient id="fn-trim">
        <stop stop-color="#ffc573" stop-opacity="0"/><stop offset=".75" stop-color="#ffc573"/>
        <stop offset="1" stop-color="#ffe8a3"/>
      </linearGradient>
      <g id="fn-type-crest" transform="translate(375,1)">
        <path d="${emblemPath}"/>
      </g>
      <g id="fn-type-body">
        <g transform="translate(132 89) scale(1.28)">${word('FINAL',[0,96,153,265,378])}</g>
        <g transform="translate(30 238) scale(1.43)">${word('NOTICE',[0,110,220,319,369,473])}</g>
      </g>
      <g id="fn-type-arm" fill="url(#fn-trim)">
        <path d="M28 30L342 28.4L352 30L342 31.6Z M134 38L351 37L361 39Z M334 21L342 22L220 23Z"/>
        <path d="M355 30L360 27L365 30L360 33Z"/>
      </g>
    </defs>
    <use href="#fn-type-arm"/><use href="#fn-type-arm" transform="translate(850 0) scale(-1 1)"/>
    <use href="#fn-type-crest" fill="url(#fn-type-gold)" stroke="url(#fn-type-edge)" stroke-width=".75"/>
    <use href="#fn-type-body" fill="#37212a" stroke="#2a161f" stroke-width="2.2" transform="translate(0,3)"/>
    <use href="#fn-type-body" fill="#a86b32" transform="translate(.5,2.2)"/>
    <use href="#fn-type-body" fill="url(#fn-type-gold)" stroke="url(#fn-type-edge)" stroke-width=".82"/>
    <image crossorigin="anonymous" href="${finish}" x="0" y="0" width="850" height="408"/>
  </svg>`;
}

const optionCSS = `
button.fn-option {
  --fn-option-inset: 75px;
  --fn-edge: linear-gradient(90deg, transparent, #efa65244 13%, #ffd899bb 38%, #ffe7ac 50%, #ffd899bb 62%, #efa65244 87%, transparent);
  position:relative; display:block; box-sizing:border-box;
  font:500 32px/1 var(--display); letter-spacing:.16em; text-indent:.16em;
  text-transform:uppercase; white-space:nowrap; text-align:center;
  padding:0 var(--fn-option-inset); margin:0; border:0; outline:0;
  color:#eedbc4; background:none; text-shadow: 0 1px 3px #05030d, 0 0 18px #0a0118;
  cursor:pointer; pointer-events:auto;
  transition:color .15s,text-shadow .15s;
}
button.fn-option::before,button.fn-option::after {
  content:''; position:absolute; top:50%; width:var(--fn-option-inset); height:30px;
  background:no-repeat center/contain url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 75 30'%3E%3Cpath fill='%23ffdf99' d='M1 15L44 14L50 15L44 16Z M51 15L59 10L68 15L59 20Z'/%3E%3Cpath fill='none' stroke='%23ffdf99' d='M46 6L62 6L74 15L62 24L46 24'/%3E%3C/svg%3E");
  transition:opacity .2s, transform .16s; opacity:0;
}
button.fn-option::before { left:0; transform:translate(10%,-50%); }
button.fn-option::after { right:0; transform:translate(-10%,-50%) scaleX(-1); }
button.fn-option.selected {
  color:#fff9df;
  text-shadow: 0 1px 3px #05030d,0 0 12px #efad5890,0 0 29px #e9a65070;
  background:var(--fn-edge) top/100% 1px no-repeat, var(--fn-edge) bottom/100% 1px no-repeat,
    linear-gradient(90deg,transparent,#c8752f28 25%,#ffa53d36 50%,#c8752f28 75%,transparent);
}
button.fn-option.selected::before { opacity:1; transform:translate(30%,-50%); }
button.fn-option.selected::after { opacity:1; transform:translate(-30%,-50%) scaleX(-1); }
button.fn-option:active { color:#ffc571; }
`;

const style = `
.fn-menu {
  position:absolute; inset:0; pointer-events:none;
  isolation:isolate; color:var(--ivory);
}
.fn-menu::before {
  content:''; position:absolute;
  top:calc(-1 * var(--bleed-y,0px)); bottom:calc(-1 * var(--bleed-y,0px));
  left:calc(-1 * var(--bleed-x,0px)); right:0;
  background:linear-gradient(90deg,
    #0a0818d9 var(--bleed-x,0px),
    #120e23b0 calc(var(--bleed-x,0px) + 557px),
    #120e2359 calc(var(--bleed-x,0px) + 883px),
    transparent calc(var(--bleed-x,0px) + 1171px)),
    radial-gradient(ellipse 740px 850px at calc(var(--bleed-x,0px) + 480px) calc(50% + 20px), #090813bc, transparent 83%);
}
.fn-menu[hidden] { display:none }
.fn-menu-in {
  position:absolute; width:850px; top:88px; left:70px; text-align:center;
}
.fn-menu-logo { position:relative; margin:0; line-height:0; filter:drop-shadow(0 7px 11px #0902139c) }
.fn-menu-logo svg { width:100%; height:auto; overflow:visible; }
.fn-menu-shine {
  position:absolute; inset:0; overflow:hidden;
  mask:url("${finish}") center/100% 100% no-repeat;
}
.fn-menu-shine::after {
  content:''; position:absolute; top:-50%; left:-50%; height:200%; width:360px;
  background:linear-gradient(90deg,transparent,#fff8d535 24%,transparent 36%,#fffdf0aa 51%,#fff6c726 58%,transparent);
  transform:translateX(-100px) skewX(-24deg);
  animation:fn-menu-glide 11s linear infinite;
}
@keyframes fn-menu-glide {
  0%,6% { transform:translateX(-100px) skewX(-24deg); }
  39%,100% { transform:translateX(1450px) skewX(-24deg); }
}
@media (prefers-reduced-motion:reduce) {
  .fn-menu-shine { display:none; }
}
.fns-reduced .fn-menu-shine { display:none; }
.fn-menu-tag {
  font:500 23px/30px var(--body); letter-spacing:.22em; text-indent:.22em; color:#ffedcc;
  margin:4px 0 61px 0; text-shadow:0 1px 7px #12091a,0 0 18px #110c19;
}
.fn-menu-list { display:grid; gap:5px; justify-content:center; }
.fn-menu-list .fn-option { width:610px; height:64px; }
.fn-menu-label {position:relative;}
.fn-menu-updated .fn-menu-label:after {
  content:''; position:absolute; right:-22px; top:4px; width:9px; height:9px;
  transform:rotate(45deg); background:#ffdf99; box-shadow:0 0 8px #ffaf245c;
}
.fn-menu-footer {
  position:absolute; display:flex; justify-content:center; left:70px; width:850px;
  bottom:58px; gap:36px; font:500 19px/1 var(--body);
  text-shadow:0 1px 6px #000; color:#f6e6d4;
}
.fn-menu-footer span { display:flex; align-items:center; gap:5px; }
.fn-menu-footer kbd {
  display:inline-grid; place-items:center; min-width:27px; height:27px; box-sizing:border-box;
  font:600 16px/1 var(--body); border:1px solid #ffe0b993; border-radius:4px;
  color:var(--ivory); background:#1414237a; padding:0 5px;
}
.fn-menu-footer kbd:last-of-type { margin-right:6px; }
.fn-menu-footer .fn-menu-pad { border-radius:50%; }
.fn-menu-footer svg { width:27px; height:27px; margin-right:6px; }
`;

const choices = ['Begin','Practice','Controls','Career','Settings'];
const panels = ['', 'practice', 'controls', 'career','settings'];

export function init(ctx, ui) {
  ui.style(optionCSS + style);
  const menu = document.createElement('section');
  menu.className = 'fn-menu';
  menu.hidden = true;
  menu.innerHTML = `
    <div class="fn-menu-in">
      <h1 class="fn-menu-logo">${title()}<i aria-hidden="true" class="fn-menu-shine"></i></h1>
      <p class="fn-menu-tag">YOU’RE THE BOSS. THEY’RE ALL FIRED.</p>
      <nav class="fn-menu-list" aria-label="Main menu">
      ${choices.map(label => `<button type="button" class="fn-option"><span class="fn-menu-label">${label}</span></button>`).join('')}
      </nav>
    </div>
    <div class="fn-menu-footer"></div>`;
  ui.root.append(menu);
  const buttons = [...menu.querySelectorAll('.fn-menu-list button')];
  const footer = menu.querySelector('.fn-menu-footer');
  const wardrobe = createWardrobe(ctx, ui, menu);
  let active = -1, pad, career;
  function focus(i, sound = true) {
    if (active === i) return;
    active = i;
    if (sound) ui.sound('move');
    buttons.forEach((button, j) => button.classList.toggle('selected', j === i));
  }
  function confirm(i) {
    if (ctx.state.mode !== 'menu' || ui.panel) return;
    focus(i,false);
    ui.sound('select');
    if (i === 0) ctx.action('announce');
    else ui.open(panels[i]);
  }
  buttons.forEach((button,i) => {
    button.addEventListener('pointermove', () => focus(i));
    button.addEventListener('focus', () => focus(i, false));
    button.addEventListener('click', () => confirm(i));
  });
  focus(0,false);
  function update() {
    const s = ctx.state;
    wardrobe.update();
    const hide = s.mode !== 'menu' || !!ui.panel;
    if (hide !== menu.hidden) menu.hidden = hide;
    if (hide) {
      if (s.mode !== 'menu' && active !== 0) focus(0,false);
      return;
    }
    if (career !== !!s.careerNew) {
      career = !!s.careerNew;
      buttons[3].classList.toggle('fn-menu-updated', career);
    }
    if (pad !== !!s.pad) {
      pad = !!s.pad;
      footer.innerHTML = pad
        ? '<span>' + dpad(true) + 'Navigate</span><span><kbd class="fn-menu-pad">A</kbd>Select</span>'
        : '<span><kbd>↑</kbd><kbd>↓</kbd>Navigate</span><span><kbd>ENTER</kbd>Select</span>';
    }
  }
  function nav(key) {
    if (key === 'up') focus((active + buttons.length - 1) % buttons.length);
    else if (key === 'down') focus((active + 1) % buttons.length);
    else if (key === 'left' || key === 'right') wardrobe.step(key === 'left' ? -1 : 1);
    else if (key === 'confirm' || key === 'start') confirm(active);
  }
  return {update, nav, dispose(){wardrobe.dispose(); menu.remove();}};
}
