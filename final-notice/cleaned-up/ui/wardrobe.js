// Every tailor receives the same numeric dye color. The suit, lining, tie and
// hosiery are shaded at their source, preserving trim, brasswork and shadows.
const looks = [
  { id:'founder', name:'Founder’s Plum', hex:0x562549, tie:'#541c3d',
    goal:'Appointed CEO.', own:() => true },
  { id:'blue', name:'Blue Chip', hex:0x183b68, tie:'#7a2433',
    goal:'Win your first duel.', own:(s,e) => s.best > 0 || e.exit },
  { id:'wine', name:'Red Tape', hex:0x822538, tie:'#151831',
    goal:'Become The Cloud.', own:(s,e) => e.cloud },
  { id:'green', name:'Bull Market', hex:0x115443, tie:'#904226',
    goal:'Collect six honors or incidents.', own:(s,e) => Object.keys(e).length >= 6 },
  { id:'ink', name:'After Hours', hex:0x202338, tie:'#7a4330',
    goal:'Face the co-founder or win an overtime duel.', own:(s,e) => e.board || e.extra },
  { id:'ivory', name:'Golden Handshake', hex:0xead7b3, tie:'#721b3b',
    goal:'Beat all eight in one call.', own:(s,e) => s.wins > 0 || e.alone },
];
function unlocked(s) {
  const earned = s.career?.earned || {};
  return looks.filter(l => l.own(s,earned));
}
export function attireCount(s) { return unlocked(s).length; }

// Six tailoring illustrations for the Career book.
function swatch(look) {
  const id = 'fnw-' + look.id;
  const color = '#' + look.hex.toString(16).padStart(6, '0');
  const side = `
    <path fill="url(#${id}-cloth)" d="M0 117L-54 112L-46 75L-57 112L-76 108L-66 38Q-65 29 -55 26L-14 12L0 74Z"/>
    <path fill="url(#${id}-cloth)" d="M0 86L-39 39L-31 35L-43 30L-23 8L-15 4Z"/>
    <path fill="#140e26" opacity=".56" d="M0 86L-39 39L-31 35L-43 30L-23 8L-15 4Z"/>
    <path fill="none" stroke="#ffda8f" stroke-width="1.4" d="M-39 39L0 86L-15 4M-39 39L-31 35L-42 30"/>
    <path fill="#fff2dc" d="M-15 4L-3 16L-8 37L-17 18Z"/>
    <path fill="#111626" opacity=".2" d="M-64 33L-46 74L-54 110L-57 112L-76 108L-64 57L-69 37Z"/>
  `;
  return `<svg viewBox="-80 0 160 120" class="fnw-jacket" aria-hidden="true">
    <defs>
      <linearGradient id="${id}-cloth" x2=".3" y2="1">
        <stop stop-color="#f6b889"/><stop offset=".34" stop-color="${color}"/>
        <stop offset=".79" stop-color="${color}"/><stop offset="1" stop-color="#23182e"/>
      </linearGradient>
    </defs>
    <path fill="#fff3dc" d="M-15 4H15L30 86H-30Z"/>
    <path fill="${look.tie}" d="M-5 11H5L8 17L3 24L8 60L0 86L-8 60L-3 24L-8 17Z"/>
    <path fill="#ffcf78" d="M-7 44H6V47H-7Z"/>
    <g>${side}</g><g transform="scale(-1 1)">${side}</g>
    <path fill="#ffe3a8" d="M17 34L25 36L26 42L21 39Z M37 34L30 36L28 42L34 39Z M27 34L29 37L27 44L25 37Z M23 56L42 52L42 55L23 59Z"/>
    <circle cx="-3" cy="93" r="2.5" fill="#ffdc96"/><circle cx="-3" cy="107" r="2.5" fill="#ffdc96"/>
  </svg>`;
}

export function attireCatalog(s) {
  const open = unlocked(s);
  return `<div class="fnw-catalog">
    <div class="fnw-help">${open.length === 1
      ? 'Earn more suits by reaching the career milestones below.'
      : '<span>↑</span><span>↓</span> Equip suit &nbsp; &nbsp; <span>←</span><span>→</span> on the title screen for a live fitting'}</div>
    ${looks.map(look => {
      const equipped = (s.attire || looks[0].id) === look.id;
      const owned = open.includes(look);
      return `<button type="button" data-equip="${look.id}" aria-pressed="${equipped}"
          class="${equipped ? 'fnw-worn' : owned ? 'fnw-perk' : 'fnw-locked'}" ${owned ? '' : 'disabled'}>
        <small>${equipped ? 'Equipped' : owned ? 'Unlocked' : 'Locked'}</small>
        ${swatch(look)}
        <b>${look.name}</b>
        <span>${look.goal}</span>
      </button>`;
    }).join('')}
  </div>`;
}

const storage = 'clean.halcyon.final-notice.attire.v1';
function savedLook() {
  try { return localStorage.getItem(storage); } catch { return null; }
}

export function createWardrobe(ctx, ui, menu) {
  ui.style(wardrobeStyle);
  const s = ctx.state;
  const view = document.createElement('section');
  view.className = 'fnw-closet';
  view.hidden = true;
  view.setAttribute('aria-label','Dress code');
  view.innerHTML = `
    <button type="button" aria-label="Previous suit" aria-keyshortcuts="ArrowLeft" data-dye="-1">←</button>
    <div aria-live="polite"><small></small><strong></strong></div>
    <button type="button" aria-label="Next suit" aria-keyshortcuts="ArrowRight" data-dye="1">→</button>
    <div class="fnw-swatches"></div>`;
  menu.append(view);
  const hint = view.querySelector('small');
  const label = view.querySelector('strong');
  const swatches = view.querySelector('.fnw-swatches');
  let previous, career, best, wins, options = [], worn, pending, saved = savedLook();
  function wear(look, remember) {
    if (!look) return;
    if (look !== worn) {
      // The first render is already in plum. Leave the artist's original
      // vertex data untouched until a different look is requested.
      if (worn || look !== looks[0]) {
        for (const dye of ctx.bossRig?.dyers || []) dye(look.hex);
      }
      worn = look;
      s.attire = look.id;
      s.attireHex = look.hex;
      if (remember) {
        saved = look.id;
        try { localStorage.setItem(storage, saved); } catch {}
        // Start the fitting only when the portrait is actually visible.
        pending = {id:look.id, hex:look.hex};
        fitting();
        ui.sound('move');
      }
    }
    hint.textContent = 'Dress code · ' + options.length + ' of ' + looks.length + ' unlocked';
    label.textContent = look.name;
    swatches.innerHTML = looks.map(l => {
      const available = options.includes(l);
      const color = '#' + l.hex.toString(16).padStart(6,'0');
      return `<button type="button" data-look="${l.id}" style="--color:${color}" aria-label="${l.name}" title="${available ? l.name : l.goal}" aria-pressed="${l === look}" ${available ? '' : 'disabled'}></button>`;
    }).join('');
  }
  function fitting() {
    if (!pending || ui.panel || s.mode !== 'menu') return;
    ctx.emit('tailor', pending);
    pending = undefined;
  }
  function update() {
    if (pending) fitting();
    if (previous === s.mode && career === s.career?.earned && best === s.best && wins === s.wins) return;
    career = s.career?.earned;
    best = s.best;
    wins = s.wins;
    previous = s.mode;
    if (s.mode !== 'menu') return;
    options = unlocked(s);
    view.hidden = options.length < 2;
    wear(options.find(look => look.id === saved) || looks[0], false);
  }
  function step(delta) {
    update();
    if (view.hidden) return;
    const index = options.indexOf(worn);
    wear(options[(index + delta + options.length) % options.length], true);
  }
  view.addEventListener('click', e => {
    if (s.mode !== 'menu' || ui.panel) return;
    const button = e.target.closest('button');
    if (button?.dataset.dye) step(Number(button.dataset.dye));
    if (button?.dataset.look) wear(options.find(l => l.id === button.dataset.look), true);
  });
  function equip(event) {
    if (s.mode !== 'menu' || ui.panel !== 'career') return;
    const card = event.target.closest('[data-equip]');
    if (!card || card.disabled || card.dataset.equip === worn.id) return;
    wear(options.find(l => l.id === card.dataset.equip), true);
    card.closest('.fnw-catalog').outerHTML = attireCatalog(s);
  }
  ui.root.addEventListener('click', equip);
  ui.changeSuit = step;
  return {update,step,dispose() { ui.root.removeEventListener('click',equip); }};
}

const wardrobeStyle = `
.fnw-catalog {
  height:620px; display:grid; gap:15px;
  grid-template-columns:repeat(3,1fr); grid-template-rows:44px repeat(2,1fr);
  text-align:center; font:400 22px/1.26 var(--body); color:#e3d8cb;
}
.fnw-help {grid-column:span 3}
.fnw-help span {
  display:inline-flex; height:30px; min-width:30px; justify-content:center;
  align-items:center; margin:0 3px; border:1px solid #ffe9bc90; border-radius:4px;
  color:var(--ivory);
}
.fnw-catalog button {
  position:relative; display:flex; align-items:center; flex-direction:column; gap:6px;
  padding:19px 12px; border:1px solid #ffdda83d;
  background:radial-gradient(ellipse at top,#e0cda914,transparent);
}
.fnw-catalog button:disabled {cursor:default}
.fnw-catalog button:enabled:hover {border-color:#ffdda888}
.fnw-jacket { width:146px; height:110px; margin-bottom:10px; filter:drop-shadow(0 6px 6px #060719aa); }
.fnw-catalog small {
  position:absolute; left:14px; top:13px; text-transform:uppercase;
  font:600 16px/1 var(--body); color:var(--gold); letter-spacing:.085em;
}
.fnw-catalog b {font:500 26px/1.25 var(--display); color:var(--ivory);}
.fnw-catalog button span {text-wrap:balance; width:96%}
.fnw-catalog .fnw-worn {
  border-color:var(--gold);
  background:radial-gradient(ellipse at top,#ffc87931,#be82320c);
}
.fnw-catalog .fnw-locked {border-color:#fff1d31a}
.fnw-locked small {color:#c1bcc5}
.fnw-locked .fnw-jacket {filter:saturate(.36); opacity:.58}

.fnw-closet {
  position:absolute; width:438px; bottom:39px; right:68px;
  display:grid; grid-template-columns:48px 1fr 48px;
  text-align:center; align-items:center;
  color:var(--ivory); text-shadow:0 2px 5px #0e0918,0 0 16px #11091f;
}
.fnw-closet[hidden] {display:none}
.fnw-closet::before {
  content:''; position:absolute; inset:-124px -180px -92px; z-index:-1;
  background:radial-gradient(ellipse 53% 53% at 50% 55%,#0c091ae0,#0c091a7a 52%,transparent);
}
.fnw-closet small {
  display:block; color:#f1cc90; font:600 17px/1 var(--body);
  text-transform:uppercase; letter-spacing:.2em; margin:0 auto 8px;
}
.fnw-closet strong {font:500 27px/1.2 var(--display)}
.fnw-closet [data-dye] {
  font:500 28px/1 var(--body); width:48px; height:48px; border-radius:5px;
  color:var(--ivory); border:1px solid #ffe4ac84; background:#160e2199;
}
.fnw-closet [data-dye]:hover {color:#ffdb82; border-color:currentColor}
.fnw-swatches { grid-column:span 3; display:flex; justify-content:center; margin-top:6px; }
.fnw-swatches button {display:grid; place-items:center; width:35px; height:34px}
.fnw-swatches button::before {
  content:''; width:15px; height:15px; border:1px solid #fff0c580;
  transform:rotate(45deg); background:var(--color);
}
.fnw-swatches button:disabled {cursor:default}
.fnw-swatches button:disabled::before {background:transparent; width:8px; height:8px}
.fnw-swatches button[aria-pressed=true]::before,.fnw-swatches button:enabled:hover::before {
  outline:1px solid #ffe4ac; outline-offset:2px; border-color:var(--ivory);
  box-shadow:0 0 12px #ffe28d99;
}
`;
